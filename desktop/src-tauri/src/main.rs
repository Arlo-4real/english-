#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod protocol;

use serde_json::{json, Value};
use std::{collections::{HashMap, HashSet}, path::Path, process::Stdio, sync::Arc, time::{SystemTime, UNIX_EPOCH}};
use tauri::{Emitter, Manager, State};
use tokio::{io::{AsyncBufReadExt, AsyncWriteExt, BufReader}, process::{Child, ChildStdin, Command}, sync::{mpsc, oneshot, Mutex}};

struct Bridge {
    connect_lock: Arc<Mutex<()>>,
    writer: Option<mpsc::Sender<String>>,
    child: Option<Child>,
    pending: Arc<Mutex<HashMap<String, oneshot::Sender<Value>>>>,
    approvals: Arc<Mutex<HashMap<String, (String, Value)>>>,
    submitted_task_ids: HashSet<String>,
    connection_generation: u64,
    next_id: u64,
    cwd: Option<String>,
    thread_id: Option<String>,
    busy: bool,
    submitting: bool,
}

impl Default for Bridge {
    fn default() -> Self {
        Self {
            connect_lock: Arc::new(Mutex::new(())),
            writer: None,
            child: None,
            pending: Arc::new(Mutex::new(HashMap::new())),
            approvals: Arc::new(Mutex::new(HashMap::new())),
            submitted_task_ids: HashSet::new(),
            connection_generation: 0,
            next_id: 0,
            cwd: None,
            thread_id: None,
            busy: false,
            submitting: false,
        }
    }
}

type Shared = Arc<Mutex<Bridge>>;

fn now_ms() -> u128 {
    SystemTime::now().duration_since(UNIX_EPOCH).unwrap_or_default().as_millis()
}

fn snapshot_json(bridge: &Bridge) -> Value {
    json!({
        "connected": bridge.writer.is_some(),
        "threadId": bridge.thread_id,
        "busy": bridge.busy || bridge.submitting,
        "approvals": [],
        "history": [],
        "cwd": bridge.cwd
    })
}

async fn rpc(shared: &Shared, method: &str, params: Value) -> Result<Value, String> {
    let (writer, id, pending) = {
        let mut bridge = shared.lock().await;
        let writer = bridge.writer.clone().ok_or("Codex App Server is not connected")?;
        bridge.next_id += 1;
        (writer, bridge.next_id, bridge.pending.clone())
    };
    let (tx, rx) = oneshot::channel();
    pending.lock().await.insert(id.to_string(), tx);
    let line = protocol::encode_line(&protocol::request(id, method, params)).map_err(|e| e.to_string())?;
    if writer.send(line).await.is_err() {
        pending.lock().await.remove(&id.to_string());
        return Err("Codex App Server stdin closed".into());
    }
    let response = match tokio::time::timeout(std::time::Duration::from_secs(45), rx).await {
        Ok(Ok(response)) => response,
        Ok(Err(_)) => {
            pending.lock().await.remove(&id.to_string());
            return Err("Codex App Server stopped before replying".into());
        }
        Err(_) => {
            pending.lock().await.remove(&id.to_string());
            return Err(format!("Timed out waiting for {method}"));
        }
    };
    if let Some(error) = response.get("error") {
        return Err(error.get("message").and_then(Value::as_str).unwrap_or("Codex App Server request failed").to_string());
    }
    Ok(response.get("result").cloned().unwrap_or(Value::Null))
}

#[tauri::command]
async fn default_workspace() -> String {
    std::env::current_dir().unwrap_or_default().to_string_lossy().into_owned()
}

#[tauri::command]
async fn snapshot(state: State<'_, Shared>) -> Result<Value, String> {
    let bridge = state.lock().await;
    Ok(snapshot_json(&bridge))
}

#[tauri::command]
async fn connect(app: tauri::AppHandle, state: State<'_, Shared>, cwd: String) -> Result<Value, String> {
    connect_inner(app, state.inner().clone(), cwd).await
}

async fn connect_inner(app: tauri::AppHandle, shared: Shared, cwd: String) -> Result<Value, String> {
    if !Path::new(&cwd).is_dir() {
        return Err("Рабочая папка не существует или недоступна.".into());
    }
    let connect_lock = shared.lock().await.connect_lock.clone();
    let _connect_guard = connect_lock.lock().await;
    if shared.lock().await.writer.is_some() {
        let bridge = shared.lock().await;
        return Ok(snapshot_json(&bridge));
    }

    let generation = {
        let mut bridge = shared.lock().await;
        bridge.connection_generation += 1;
        bridge.connection_generation
    };
    let mut server = Command::new("codex");
    server.args(["app-server", "--listen", "stdio://"])
        .current_dir(&cwd)
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::null())
        .kill_on_drop(true);
    if std::env::var_os("CODEX_HOME").is_none_or(|home| home.is_empty()) {
        if let Some(profile) = std::env::var_os("USERPROFILE").filter(|profile| !profile.is_empty()) {
            server.env("CODEX_HOME", Path::new(&profile).join(".codex"));
        }
    }
    let mut child = server.spawn()
        .map_err(|error| format!("Could not start `codex app-server`: {error}. Confirm Codex CLI is on PATH."))?;
    let stdin = child.stdin.take().ok_or("Failed to open App Server stdin")?;
    let stdout = child.stdout.take().ok_or("Failed to open App Server stdout")?;
    let (writer_tx, mut writer_rx) = mpsc::channel::<String>(64);
    let server_responses = writer_tx.clone();
    let pending = shared.lock().await.pending.clone();
    let approvals = shared.lock().await.approvals.clone();
    let reader_state = shared.clone();
    let reader_app = app.clone();

    tokio::spawn(async move {
        let mut lines = BufReader::new(stdout).lines();
        while let Ok(Some(line)) = lines.next_line().await {
            if reader_state.lock().await.connection_generation != generation { break; }
            let Ok(message) = protocol::parse_line(&line) else { continue; };
            if let Some(id) = protocol::message_id(&message) {
                let key = protocol::id_key(id);
                if let Some(tx) = pending.lock().await.remove(&key) {
                    let _ = tx.send(message);
                    continue;
                }
                if let Some(method) = protocol::message_method(&message) {
                    if protocol::is_supported_approval(method) {
                        approvals.lock().await.insert(key.clone(), (method.to_owned(), message.get("params").cloned().unwrap_or(Value::Null)));
                        let _ = reader_app.emit("codex:event", message);
                    } else {
                        let rejection = protocol::unsupported_request(id.clone(), method);
                        let _ = reader_app.emit("codex:event", protocol::notification("companion/unsupportedRequest", json!({ "method": method })));
                        if let Ok(line) = protocol::encode_line(&rejection) {
                            let _ = server_responses.send(line).await;
                        }
                    }
                    continue;
                }
            }
            if let Some(method) = protocol::message_method(&message) {
                let params = message.get("params").cloned().unwrap_or(Value::Null);
                if method == "serverRequest/resolved" {
                    if let Some(request_id) = params.get("requestId") {
                        approvals.lock().await.remove(&protocol::id_key(request_id));
                    }
                }
                if method == "turn/started" {
                    let mut bridge = reader_state.lock().await;
                    bridge.busy = true;
                } else if method == "turn/completed" {
                    let mut bridge = reader_state.lock().await;
                    bridge.busy = false;
                    if let Some(turn_id) = params.pointer("/turn/id").and_then(Value::as_str) {
                        let stale: Vec<String> = approvals.lock().await.iter().filter_map(|(id, (_, params))| {
                            (params.get("turnId").and_then(Value::as_str) == Some(turn_id)).then(|| id.clone())
                        }).collect();
                        for id in stale { approvals.lock().await.remove(&id); }
                    }
                } else if method == "thread/status/changed" {
                    let active = params.pointer("/status/type").and_then(Value::as_str) == Some("active");
                    reader_state.lock().await.busy = active;
                }
                let _ = reader_app.emit("codex:event", message);
            }
        }
        let is_current = {
            let mut bridge = reader_state.lock().await;
            if bridge.connection_generation == generation {
                bridge.writer = None;
                bridge.busy = false;
                if let Some(child) = bridge.child.as_mut() { let _ = child.start_kill(); }
                true
            } else { false }
        };
        if is_current {
            approvals.lock().await.clear();
            for (_, tx) in pending.lock().await.drain() {
                let _ = tx.send(json!({ "error": { "message": "Codex App Server disconnected" } }));
            }
            let _ = reader_app.emit("codex:event", protocol::notification("companion/disconnected", json!({ "at": now_ms() })));
        }
    });

    tokio::spawn(async move {
        let mut stdin: ChildStdin = stdin;
        while let Some(line) = writer_rx.recv().await {
            if stdin.write_all(line.as_bytes()).await.is_err() || stdin.flush().await.is_err() { break; }
        }
    });

    {
        let mut bridge = shared.lock().await;
        bridge.writer = Some(writer_tx.clone());
        bridge.child = Some(child);
        bridge.cwd = Some(cwd.clone());
    }

    let (tx, rx) = oneshot::channel();
    let initialize_id = {
        let mut bridge = shared.lock().await;
        bridge.next_id += 1;
        bridge.next_id
    };
    shared.lock().await.pending.lock().await.insert(protocol::id_key(&json!(initialize_id)), tx);
    let initialize = protocol::request(initialize_id, "initialize", json!({
        "clientInfo": { "name": "capybara_coding_companion", "title": "Capybara Coding Companion", "version": "0.1.0" },
        "capabilities": { "experimentalApi": false, "requestAttestation": false }
    }));
    let initialize_line = protocol::encode_line(&initialize).map_err(|e| e.to_string())?;
    if writer_tx.send(initialize_line).await.is_err() {
        abort_connect(&shared).await;
        return Err("Could not initialize Codex App Server".into());
    }
    let response = match tokio::time::timeout(std::time::Duration::from_secs(12), rx).await {
        Ok(Ok(response)) => response,
        Ok(Err(_)) => {
            abort_connect(&shared).await;
            return Err("Codex App Server exited during initialization".into());
        }
        Err(_) => {
            abort_connect(&shared).await;
            return Err("Codex App Server did not initialize in time".into());
        }
    };
    if let Some(error) = response.get("error") {
        let message = error.get("message").and_then(Value::as_str).unwrap_or("Initialize failed").to_string();
        abort_connect(&shared).await;
        return Err(message);
    }
    let initialized = protocol::encode_line(&protocol::notification("initialized", json!({}))).map_err(|e| e.to_string())?;
    if writer_tx.send(initialized).await.is_err() {
        abort_connect(&shared).await;
        return Err("Could not complete App Server initialization".into());
    }
    let snapshot = {
        let bridge = shared.lock().await;
        snapshot_json(&bridge)
    };
    let _ = app.emit("companion:snapshot", snapshot.clone());
    Ok(snapshot)
}

async fn abort_connect(shared: &Shared) {
    let mut bridge = shared.lock().await;
    bridge.writer = None;
    bridge.busy = false;
    bridge.submitting = false;
    if let Some(child) = bridge.child.as_mut() {
        let _ = child.start_kill();
    }
}

#[tauri::command]
async fn send_task(app: tauri::AppHandle, state: State<'_, Shared>, task_id: String, text: String, cwd: String) -> Result<Value, String> {
    let shared = state.inner().clone();
    if text.trim().is_empty() { return Err("Задача не может быть пустой.".into()); }
    if text.chars().count() > 8_000 { return Err("Задача превышает лимит 8 000 символов.".into()); }
    if !Path::new(&cwd).is_dir() { return Err("Рабочая папка не существует или недоступна.".into()); }
    {
        let mut bridge = shared.lock().await;
        if bridge.busy || bridge.submitting { return Err("В этом сеансе уже выполняется задача.".into()); }
        if bridge.submitted_task_ids.contains(&task_id) { return Err("Задача с таким идентификатором уже отправлялась.".into()); }
        bridge.submitting = true;
        bridge.submitted_task_ids.insert(task_id.clone());
    }
    let result = async {
        if shared.lock().await.writer.is_none() { connect_inner(app.clone(), shared.clone(), cwd.clone()).await?; }
        let thread_id = shared.lock().await.thread_id.clone();
        let thread_id = if let Some(thread_id) = thread_id { thread_id } else {
            let result = rpc(&shared, "thread/start", json!({ "cwd": cwd })).await?;
            let id = result.pointer("/thread/id").or_else(|| result.get("id")).and_then(Value::as_str).ok_or_else(|| format!("thread/start returned no thread id: {result}"))?.to_owned();
            shared.lock().await.thread_id = Some(id.clone());
            id
        };
        let result = rpc(&shared, "turn/start", protocol::turn_start_params(&thread_id, &task_id, &text, &cwd)).await?;
        let mut bridge = shared.lock().await;
        bridge.busy = result.pointer("/turn/status").and_then(Value::as_str).map(|status| status == "inProgress").unwrap_or(true);
        bridge.cwd = Some(cwd);
        Ok::<Value, String>(result)
    }.await;
    shared.lock().await.submitting = false;
    if result.is_err() { shared.lock().await.submitted_task_ids.remove(&task_id); }
    result
}

#[tauri::command]
async fn resume_thread(state: State<'_, Shared>, thread_id: String, cwd: String) -> Result<Value, String> {
    if !Path::new(&cwd).is_dir() { return Err("Рабочая папка не существует или недоступна.".into()); }
    let result = rpc(state.inner(), "thread/resume", json!({ "threadId": thread_id, "cwd": cwd })).await?;
    let mut bridge = state.lock().await;
    bridge.thread_id = Some(thread_id);
    bridge.cwd = Some(cwd);
    bridge.busy = result.pointer("/thread/status/type").and_then(Value::as_str) == Some("active");
    Ok(result)
}

#[tauri::command]
async fn forget_thread(state: State<'_, Shared>) -> Result<(), String> {
    let mut bridge = state.lock().await;
    if bridge.busy || bridge.submitting {
        return Err("Нельзя забыть сеанс, пока выполняется задача.".into());
    }
    bridge.thread_id = None;
    bridge.cwd = None;
    Ok(())
}

#[tauri::command]
async fn interrupt_turn(state: State<'_, Shared>) -> Result<Value, String> {
    let thread_id = state.lock().await.thread_id.clone().ok_or("No active Codex thread")?;
    rpc(state.inner(), "turn/interrupt", json!({ "threadId": thread_id })).await
}

#[tauri::command]
async fn respond_approval(state: State<'_, Shared>, id: Value, decision: String) -> Result<(), String> {
    let key = protocol::id_key(&id);
    let (method, params) = state.lock().await.approvals.lock().await.get(&key).cloned().ok_or("This is not an active approval request from Codex.")?;
    let response = protocol::approval_response(&method, &decision, &params)?;
    let writer = state.lock().await.writer.clone().ok_or("Codex App Server is not connected")?;
    writer.send(protocol::encode_line(&protocol::result(id, response)).map_err(|e| e.to_string())?).await.map_err(|_| "Could not send approval response".to_string())?;
    state.lock().await.approvals.lock().await.remove(&key);
    Ok(())
}

#[tauri::command]
async fn set_always_on_top(window: tauri::WebviewWindow, value: bool) -> Result<(), String> {
    window.set_always_on_top(value).map_err(|error| error.to_string())
}

#[tauri::command]
async fn start_dragging(window: tauri::WebviewWindow) -> Result<(), String> {
    window.start_dragging().map_err(|error| error.to_string())
}

#[tauri::command]
async fn close_window(window: tauri::WebviewWindow) -> Result<(), String> {
    window.close().map_err(|error| error.to_string())
}

fn main() {
    let bridge: Shared = Arc::new(Mutex::new(Bridge::default()));
    tauri::Builder::default()
        .manage(bridge.clone())
        .plugin(tauri_plugin_global_shortcut::Builder::new().with_handler(|app, _shortcut, event| {
            if event.state() == tauri_plugin_global_shortcut::ShortcutState::Pressed {
                if let Some(window) = app.get_webview_window("main") {
                    if window.is_visible().unwrap_or(true) {
                        let _ = window.hide();
                    } else {
                        let _ = window.show();
                        let _ = window.set_focus();
                    }
                }
            }
        }).build())
        .setup(|app| {
            use tauri_plugin_global_shortcut::GlobalShortcutExt;
            app.global_shortcut().register("CTRL+ALT+SHIFT+C")?;
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![default_workspace, snapshot, connect, send_task, resume_thread, forget_thread, interrupt_turn, respond_approval, set_always_on_top, start_dragging, close_window])
        .build(tauri::generate_context!())
        .expect("error while building companion")
        .run(move |_app, event| {
            if let tauri::RunEvent::Exit = event {
                tauri::async_runtime::block_on(async {
                    if let Some(child) = bridge.lock().await.child.as_mut() {
                        let _ = child.start_kill();
                    }
                });
            }
        });
}

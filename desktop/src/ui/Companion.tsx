import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { invoke, listen } from "../tauri";
import {
  initialEventsState,
  reduceServerMessage,
  type ActivityEntry,
  type ApprovalRequest,
  type CompanionEventsState,
  type ServerMessage,
} from "../protocol/events";
import {
  enqueueTask,
  nextQueuedTask,
  restoreTasks,
  serializeTasks,
  TASKS_KEY,
  transitionTask,
  type TaskRecord,
  type TaskStatus,
} from "../state/tasks";
import idle from "../../../capy-reference/previews/idle.gif";
import running from "../../../capy-reference/previews/running.gif";
import waiting from "../../../capy-reference/previews/waiting.gif";
import waving from "../../../capy-reference/previews/waving.gif";
import failed from "../../../capy-reference/previews/failed.gif";

type Snapshot = CompanionEventsState & {
  connected: boolean;
  threadId?: string;
  busy: boolean;
  cwd?: string;
};
const fresh: Snapshot = { ...initialEventsState, connected: false, busy: false };
const historyKey = "capy.companion.history.v2";
const requestKey = (id: unknown) => `${typeof id}:${String(id)}`;

function imageFor(state: Snapshot) {
  if (state.approvals.length || state.activity === "approval") return waiting;
  if (state.activity === "failed" || state.error) return failed;
  if (state.busy || state.activity === "working") return running;
  if (state.activity === "completed") return waving;
  return idle;
}

function approvalChoices(request: ApprovalRequest): string[] {
  if (request.method === "item/permissions/requestApproval") return ["accept", "decline"];
  const available = request.params.availableDecisions;
  if (Array.isArray(available)) {
    const choices = available.filter((choice): choice is string => typeof choice === "string");
    if (choices.length) return choices;
  }
  return ["accept", "acceptForSession", "decline", "cancel"];
}

function decisionTitle(decision: string) {
  if (decision === "accept") return "Разрешить";
  if (decision === "acceptForSession") return "Разрешить в этой сессии";
  if (decision === "decline") return "Отклонить";
  if (decision === "cancel") return "Отменить";
  return decision;
}

function taskStatusTitle(status: TaskStatus) {
  return {
    queued: "В очереди",
    submitting: "Отправляется",
    running: "Работает",
    completed: "Готово",
    failed: "Ошибка",
    cancelled: "Прервана",
    interrupted: "Нужна проверка",
  }[status];
}

function eventLabel(event: ActivityEntry): string {
  return event.label;
}

function persistTasks(tasks: TaskRecord[]) {
  try {
    localStorage.setItem(TASKS_KEY, serializeTasks(tasks));
  } catch {
    /* Keep the in-memory queue alive if storage is unavailable. */
  }
}

export default function Companion() {
  const [state, setState] = useState<Snapshot>(() => {
    try {
      const history = JSON.parse(localStorage.getItem(historyKey) ?? "[]") as ActivityEntry[];
      return { ...fresh, history };
    } catch {
      return fresh;
    }
  });
  const [tasks, setTasks] = useState<TaskRecord[]>(() => {
    const restored = restoreTasks(
      localStorage.getItem(TASKS_KEY),
      localStorage.getItem("capy.companion.queue.v1"),
    );
    persistTasks(restored);
    return restored;
  });
  const [input, setInput] = useState("");
  const [cwd, setCwd] = useState(() => localStorage.getItem("capy.companion.cwd.v1") ?? "");
  const [expanded, setExpanded] = useState(true);
  const [requesting, setRequesting] = useState(false);
  const [pinned, setPinned] = useState(
    () => localStorage.getItem("capy.companion.alwaysOnTop.v1") !== "false",
  );
  const [resolving, setResolving] = useState<string[]>([]);
  const [resumeFailed, setResumeFailed] = useState(false);
  const pumpLock = useRef(false);
  const tasksRef = useRef(tasks);

  useEffect(() => {
    tasksRef.current = tasks;
  }, [tasks]);

  useEffect(() => {
    persistTasks(tasks);
  }, [tasks]);
  useEffect(() => {
    try {
      localStorage.setItem(historyKey, JSON.stringify(state.history.slice(0, 80)));
    } catch {
      /* History remains available in memory. */
    }
  }, [state.history]);
  useEffect(() => {
    if (state.threadId) localStorage.setItem("capy.companion.thread.v1", state.threadId);
  }, [state.threadId]);
  useEffect(() => {
    localStorage.setItem("capy.companion.cwd.v1", cwd);
  }, [cwd]);
  useEffect(() => {
    localStorage.setItem("capy.companion.alwaysOnTop.v1", String(pinned));
    void invoke("set_always_on_top", { value: pinned }).catch((error) =>
      setState((current) => ({ ...current, error: String(error) })),
    );
  }, [pinned]);

  const connect = useCallback(async () => {
    const next = await invoke<Snapshot>("connect", { cwd });
    let restored = next;
    let restoreError: Error | undefined;
    const rememberedThread = localStorage.getItem("capy.companion.thread.v1");
    if (rememberedThread) {
      try {
        const resumed = await invoke<{ thread?: { id?: string }; threadId?: string }>(
          "resume_thread",
          { threadId: rememberedThread, cwd },
        );
        restored = {
          ...next,
          threadId: resumed.thread?.id ?? resumed.threadId ?? rememberedThread,
        };
      } catch {
        // Keep the ID for the next manual recovery attempt; never replay the last task.
        setResumeFailed(true);
        restoreError = new Error(
          "Не удалось восстановить прежний сеанс. Новые задачи не отправлены.",
        );
        restored = {
          ...next,
          threadId: rememberedThread,
          error: "Не удалось восстановить прежний сеанс. Новые задачи не отправлены.",
        };
      }
    }
    setState((s) => ({ ...s, ...restored, history: s.history, approvals: s.approvals }));
    if (restoreError) throw restoreError;
  }, [cwd]);

  useEffect(() => {
    const unlisten: Array<() => void> = [];
    let mounted = true;
    void listen<Snapshot>("companion:snapshot", (event) => {
      setState((s) => ({ ...s, ...event.payload, history: s.history, approvals: s.approvals }));
    }).then((off) => (mounted ? unlisten.push(off) : off()));
    void listen<ServerMessage>("codex:event", (event) => {
      const method = event.payload.method;
      const turn = event.payload.params?.turn as Record<string, unknown> | undefined;
      if (method === "turn/completed") {
        const terminalStatus: TaskStatus =
          turn?.status === "completed"
            ? "completed"
            : turn?.status === "interrupted"
              ? "cancelled"
              : "failed";
        const active = tasksRef.current.find(
          (task) => task.status === "running" || task.status === "submitting",
        );
        if (active)
          setTasks((current) => transitionTask(current, active.id, terminalStatus, Date.now()));
      } else if (method === "companion/disconnected" || method === "thread/closed") {
        const active = tasksRef.current.find(
          (task) => task.status === "running" || task.status === "submitting",
        );
        if (active)
          setTasks((current) => transitionTask(current, active.id, "interrupted", Date.now()));
      }
      setState((s) => {
        const next = reduceServerMessage(s, event.payload);
        const terminal = method === "turn/completed";
        return {
          ...s,
          ...next,
          connected:
            method === "companion/disconnected" || method === "thread/closed" ? false : s.connected,
          busy:
            method === "turn/started"
              ? true
              : terminal
                ? false
                : next.activity === "working"
                  ? true
                  : s.busy,
        };
      });
    }).then((off) => (mounted ? unlisten.push(off) : off()));
    void invoke<Snapshot>("snapshot")
      .then((next) =>
        setState((s) => ({ ...s, ...next, history: s.history, approvals: s.approvals })),
      )
      .catch(() => {});
    void invoke<string>("default_workspace")
      .then((defaultCwd) => setCwd((current) => current || defaultCwd))
      .catch(() => {});
    return () => {
      mounted = false;
      unlisten.forEach((off) => off());
    };
  }, []);

  useEffect(() => {
    if (state.activity !== "completed" && state.activity !== "cancelled") return;
    const timer = window.setTimeout(() => setState((s) => ({ ...s, activity: "idle" })), 1700);
    return () => window.clearTimeout(timer);
  }, [state.activity]);

  useEffect(() => {
    if (pumpLock.current || state.busy) return;
    const task = nextQueuedTask(tasks);
    if (!task) return;
    pumpLock.current = true;
    const submitting = transitionTask(tasks, task.id, "submitting");
    persistTasks(submitting);
    setTasks(submitting);
    void (async () => {
      try {
        let connected = state.connected;
        if (!connected) {
          await connect();
          connected = true;
        }
        await invoke("send_task", { taskId: task.id, text: task.text, cwd: task.cwd ?? cwd });
        setTasks((current) =>
          transitionTask(current, task.id, "running", Date.now(), state.threadId),
        );
        const snapshot = await invoke<Snapshot>("snapshot");
        setState((current) => ({
          ...current,
          ...snapshot,
          history: current.history,
          approvals: current.approvals,
        }));
      } catch (error) {
        const text = String(error);
        const uncertain = /timed out|stopped before replying|stdin closed|connection/i.test(text);
        setTasks((current) =>
          transitionTask(current, task.id, uncertain ? "interrupted" : "failed"),
        );
        setState((current) => ({ ...current, error: text }));
      } finally {
        pumpLock.current = false;
      }
    })();
  }, [tasks, state.connected, state.busy, cwd, connect, state.threadId]);

  const activeTask = tasks.find(
    (task) => task.status === "running" || task.status === "submitting",
  );
  const status = useMemo(() => {
    if (state.error) return state.error;
    if (state.approvals.length) return "Нужно разрешение";
    if (state.busy) return activeTask ? `Работает: ${activeTask.text}` : "Codex работает";
    if (state.activity === "completed") return "Задача завершена";
    if (state.activity === "cancelled") return "Задача прервана";
    if (!state.connected) return "Не подключён";
    return "Подключён · ожидание задачи";
  }, [state, activeTask]);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const result = enqueueTask(tasks, input, Date.now(), undefined, cwd);
    if (result.task && !result.duplicate) {
      persistTasks(result.tasks);
      setTasks(result.tasks);
      setInput("");
    } else if (result.duplicate) {
      setState((s) => ({ ...s, error: "Такая задача уже есть среди активных." }));
    }
  };

  const respond = async (request: ApprovalRequest, decision: string) => {
    const key = requestKey(request.id);
    setResolving((current) => [...current, key]);
    try {
      await invoke("respond_approval", { id: request.id, decision });
    } catch (error) {
      setState((s) => ({ ...s, error: String(error) }));
      setResolving((current) => current.filter((id) => id !== key));
    }
  };

  const setAlwaysOnTop = () => setPinned((current) => !current);

  const startDrag = () => {
    void invoke("start_dragging").catch(() => {});
  };
  const retryTask = (task: TaskRecord) => {
    const result = enqueueTask(tasks, task.text, Date.now(), undefined, task.cwd ?? cwd);
    if (result.task && !result.duplicate) {
      persistTasks(result.tasks);
      setTasks(result.tasks);
    }
  };

  return (
    <main className={expanded ? "shell open" : "shell"}>
      <header
        onMouseDown={(event) => {
          if ((event.target as HTMLElement).closest("button")) return;
          startDrag();
        }}
      >
        <span className="brand">
          CAPY <small>CODING COMPANION</small>
        </span>
        <div className="header-actions">
          <button
            title={pinned ? "Всегда поверх: да" : "Всегда поверх: нет"}
            onClick={() => void setAlwaysOnTop()}
          >
            {pinned ? "⌖" : "◇"}
          </button>
          <button title="Свернуть панель" onClick={() => setExpanded((value) => !value)}>
            {expanded ? "−" : "+"}
          </button>
          <button title="Закрыть Companion" onClick={() => void invoke("close_window")}>
            ×
          </button>
        </div>
      </header>
      <section className="pet-area" onClick={() => setExpanded((value) => !value)}>
        <img src={imageFor(state)} alt="Капибара" draggable="false" onMouseDown={startDrag} />
        <div className="speech">{state.assistantMessage.slice(-110) || status}</div>
      </section>
      {expanded && (
        <>
          <section className="connection">
            <span className={state.connected ? "dot online" : "dot"} />
            <span>{state.connected ? "Свой сеанс Codex" : "Сеанс не подключён"}</span>
            {state.threadId && (
              <code title={state.threadId}>thread {state.threadId.slice(0, 8)}</code>
            )}
            {!state.connected && (
              <button
                disabled={requesting}
                onClick={() => {
                  setRequesting(true);
                  void connect()
                    .catch((error) => setState((s) => ({ ...s, error: String(error) })))
                    .finally(() => setRequesting(false));
                }}
              >
                {requesting ? "Подключение…" : "Подключить"}
              </button>
            )}
            {resumeFailed && (
              <button
                onClick={() => {
                  void invoke("forget_thread")
                    .then(() => {
                      localStorage.removeItem("capy.companion.thread.v1");
                      setResumeFailed(false);
                      setState((s) => ({ ...s, threadId: undefined, error: undefined }));
                    })
                    .catch((error) => setState((s) => ({ ...s, error: String(error) })));
                }}
              >
                Забыть сеанс и начать новый
              </button>
            )}
          </section>
          <form className="composer" onSubmit={submit}>
            <textarea
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder={state.busy ? "Добавить следующую задачу…" : "Поручи Codex задачу…"}
              rows={2}
              maxLength={8000}
            />
            <div>
              <input
                aria-label="Рабочая папка"
                value={cwd}
                onChange={(event) => setCwd(event.target.value)}
                placeholder="Рабочая папка"
              />
              <button className="send" disabled={!input.trim() || input.length > 8000}>
                ➤
              </button>
            </div>
          </form>
          {state.busy && (
            <button
              className="interrupt"
              onClick={() =>
                invoke("interrupt_turn").catch((error) =>
                  setState((s) => ({ ...s, error: String(error) })),
                )
              }
            >
              Прервать текущую задачу
            </button>
          )}
          {state.approvals.map((request) => (
            <ApprovalCard
              key={requestKey(request.id)}
              request={request}
              busy={resolving.includes(requestKey(request.id))}
              onRespond={(decision) => void respond(request, decision)}
            />
          ))}
          <section className="list">
            <h3>
              Задачи{" "}
              <small>{tasks.filter((task) => task.status === "queued").length} в очереди</small>
            </h3>
            {tasks.length ? (
              tasks
                .slice(-12)
                .reverse()
                .map((task) => (
                  <div className="row task-row" key={task.id}>
                    <span title={task.text}>
                      <b>{taskStatusTitle(task.status)}</b> · {task.text}
                    </span>
                    {task.status === "queued" && (
                      <button
                        title="Отменить задачу в очереди"
                        onClick={() =>
                          setTasks((current) => {
                            const next = transitionTask(current, task.id, "cancelled");
                            persistTasks(next);
                            return next;
                          })
                        }
                      >
                        ×
                      </button>
                    )}
                    {(task.status === "interrupted" || task.status === "failed") && (
                      <button title="Создать новую попытку вручную" onClick={() => retryTask(task)}>
                        ↻
                      </button>
                    )}
                  </div>
                ))
            ) : (
              <p>Задач пока нет.</p>
            )}
          </section>
          <section className="list history">
            <h3>
              События Codex <small>актуальный сеанс</small>
            </h3>
            {state.history.length ? (
              state.history.slice(0, 12).map((event) => (
                <div className="row" key={event.id}>
                  <span>{eventLabel(event)}</span>
                  <time>
                    {new Date(event.at).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </time>
                </div>
              ))
            ) : (
              <p>События появятся после запуска задачи.</p>
            )}
          </section>
        </>
      )}
    </main>
  );
}

function ApprovalCard({
  request,
  busy,
  onRespond,
}: {
  request: ApprovalRequest;
  busy: boolean;
  onRespond: (decision: string) => void;
}) {
  const params = request.params;
  const command = typeof params.command === "string" ? params.command : undefined;
  const cwd = typeof params.cwd === "string" ? params.cwd : undefined;
  const reason = typeof params.reason === "string" ? params.reason : undefined;
  const grantRoot = typeof params.grantRoot === "string" ? params.grantRoot : undefined;
  const isPermissions = request.method === "item/permissions/requestApproval";
  const contextCommand =
    typeof request.context?.command === "string" ? request.context.command : undefined;
  const contextCwd = typeof request.context?.cwd === "string" ? request.context.cwd : undefined;
  const fileChanges = Array.isArray(request.context?.changes)
    ? (request.context.changes as Array<Record<string, unknown>>)
    : [];
  return (
    <section className="approvals">
      <h3>Запрос разрешения от Codex</h3>
      <article>
        <b>
          {request.method.replace("item/", "").replace("/requestApproval", "")}
          {typeof params.kind === "string" ? ` · ${params.kind}` : ""}
        </b>
        {(command ?? contextCommand) && <pre className="command">{command ?? contextCommand}</pre>}
        {(cwd ?? contextCwd) && (
          <p>
            Папка: <code>{cwd ?? contextCwd}</code>
          </p>
        )}
        {fileChanges.length > 0 && (
          <details>
            <summary>Изменения файлов ({fileChanges.length})</summary>
            {fileChanges.map((change, index) => (
              <div key={`${String(change.path)}-${index}`}>
                <b>
                  {String(change.kind)} · {String(change.path)}
                </b>
                {Boolean(change.diff) && <pre>{String(change.diff).slice(0, 12000)}</pre>}
              </div>
            ))}
          </details>
        )}
        {reason && <p>{reason}</p>}
        {grantRoot && (
          <p>
            Запрошенный корень: <code>{grantRoot}</code>
          </p>
        )}
        {isPermissions && <pre>{JSON.stringify(params.permissions, null, 2)}</pre>}
        {!command &&
          !contextCommand &&
          !reason &&
          !grantRoot &&
          !isPermissions &&
          fileChanges.length === 0 && <pre>{JSON.stringify(params, null, 2)}</pre>}
        {isPermissions && <small>Разрешение ограничено этим ходом Codex.</small>}
        <div>
          {approvalChoices(request).map((decision) => (
            <button
              key={decision}
              disabled={busy}
              className={decision.startsWith("accept") ? "allow" : ""}
              onClick={() => onRespond(decision)}
            >
              {busy ? "Отправка…" : decisionTitle(decision)}
            </button>
          ))}
        </div>
      </article>
    </section>
  );
}

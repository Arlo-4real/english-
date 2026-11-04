use serde_json::{json, Value};

pub fn parse_line(line: &str) -> Result<Value, serde_json::Error> {
    serde_json::from_str(line)
}

pub fn encode_line(message: &Value) -> Result<String, serde_json::Error> {
    let mut line = serde_json::to_string(message)?;
    line.push('\n');
    Ok(line)
}

pub fn request(id: u64, method: &str, params: Value) -> Value {
    json!({ "id": id, "method": method, "params": params })
}

pub fn notification(method: &str, params: Value) -> Value {
    json!({ "method": method, "params": params })
}

pub fn result(id: Value, result: Value) -> Value {
    json!({ "id": id, "result": result })
}

pub fn is_supported_approval(method: &str) -> bool {
    matches!(method,
        "item/commandExecution/requestApproval" |
        "item/fileChange/requestApproval" |
        "item/permissions/requestApproval")
}

pub fn unsupported_request(id: Value, method: &str) -> Value {
    json!({
        "id": id,
        "error": {
            "code": -32601,
            "message": format!("This companion does not implement the server request method: {method}")
        }
    })
}

pub fn message_id(message: &Value) -> Option<&Value> {
    message.get("id")
}

pub fn message_method(message: &Value) -> Option<&str> {
    message.get("method").and_then(Value::as_str)
}

pub fn id_key(id: &Value) -> String {
    serde_json::to_string(id).unwrap_or_default()
}

pub fn turn_start_params(thread_id: &str, task_id: &str, text: &str, cwd: &str) -> Value {
    json!({
        "threadId": thread_id,
        "clientUserMessageId": task_id,
        "input": [{ "type": "text", "text": text, "text_elements": [] }],
        "cwd": cwd
    })
}

pub fn approval_response(method: &str, decision: &str, params: &Value) -> Result<Value, String> {
    match method {
        "item/commandExecution/requestApproval" | "item/fileChange/requestApproval" => {
            let available = params.get("availableDecisions").and_then(Value::as_array);
            if !matches!(decision, "accept" | "acceptForSession" | "decline" | "cancel")
                || available.is_some_and(|choices| !choices.iter().any(|choice| choice.as_str() == Some(decision)))
            {
                return Err("This decision is not available for the pending request.".into());
            }
            Ok(json!({ "decision": decision }))
        }
        "item/permissions/requestApproval" => {
            if !matches!(decision, "accept" | "decline" | "cancel") {
                return Err("Unsupported permission decision".into());
            }
            let permissions = if decision == "accept" {
                params.get("permissions").and_then(Value::as_object).cloned().unwrap_or_default()
                    .into_iter()
                    .filter(|(_, value)| !value.is_null())
                    .collect::<serde_json::Map<String, Value>>()
            } else {
                serde_json::Map::new()
            };
            Ok(json!({ "permissions": permissions, "scope": "turn" }))
        }
        _ => Err("Unsupported Codex approval request.".into()),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn app_server_jsonl_omits_jsonrpc_header_and_round_trips_one_line() {
        let encoded = encode_line(&request(4, "thread/start", json!({ "cwd": "C:/test" }))).unwrap();
        assert!(encoded.ends_with('\n'));
        assert!(!encoded.contains("jsonrpc"));
        let parsed = parse_line(encoded.trim_end()).unwrap();
        assert_eq!(parsed["id"], 4);
        assert_eq!(parsed["method"], "thread/start");
    }

    #[test]
    fn notifications_and_responses_preserve_the_protocol_shape() {
        assert_eq!(notification("initialized", json!({}))["method"], "initialized");
        assert_eq!(result(json!("approval-1"), json!({ "decision": "decline" }))["id"], "approval-1");
    }

    #[test]
    fn approval_routing_is_limited_to_supported_protocol_requests() {
        assert!(is_supported_approval("item/commandExecution/requestApproval"));
        assert!(is_supported_approval("item/fileChange/requestApproval"));
        assert!(is_supported_approval("item/permissions/requestApproval"));
        assert!(!is_supported_approval("item/tool/call"));
    }

    #[test]
    fn request_id_correlation_keeps_numeric_and_string_ids_distinct() {
        assert_ne!(id_key(&json!(7)), id_key(&json!("7")));
        assert_eq!(id_key(&json!("approval-1")), "\"approval-1\"");
    }

    #[test]
    fn task_submission_uses_the_generated_turn_input_shape() {
        let params = turn_start_params("thread-1", "task-1", "Report only", "C:/scratch");
        assert_eq!(params["threadId"], "thread-1");
        assert_eq!(params["clientUserMessageId"], "task-1");
        assert_eq!(params["input"][0]["text_elements"], json!([]));
        assert_eq!(params["input"][0]["text"], "Report only");
        assert_eq!(params["cwd"], "C:/scratch");
    }

    #[test]
    fn permission_approval_grants_only_requested_non_null_fields_for_this_turn() {
        let params = json!({
            "permissions": { "fileSystem": { "read": ["C:/scratch"] }, "network": null }
        });
        let allowed = approval_response("item/permissions/requestApproval", "accept", &params).unwrap();
        assert_eq!(allowed, json!({ "permissions": { "fileSystem": { "read": ["C:/scratch"] } }, "scope": "turn" }));
        let denied = approval_response("item/permissions/requestApproval", "decline", &params).unwrap();
        assert_eq!(denied, json!({ "permissions": {}, "scope": "turn" }));
        assert!(approval_response("item/permissions/requestApproval", "acceptForSession", &params).is_err());
    }

    #[test]
    fn command_approval_obeys_protocol_choices_and_rejects_unavailable_decisions() {
        let params = json!({ "availableDecisions": ["accept", "decline"] });
        assert_eq!(approval_response("item/commandExecution/requestApproval", "accept", &params).unwrap(), json!({ "decision": "accept" }));
        assert!(approval_response("item/commandExecution/requestApproval", "acceptForSession", &params).is_err());
        assert!(approval_response("item/tool/call", "accept", &params).is_err());
    }
}

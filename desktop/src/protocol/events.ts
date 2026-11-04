export type RpcValue = null | boolean | number | string | RpcValue[] | { [key: string]: RpcValue };
export type ServerMessage = {
  id?: number | string;
  method?: string;
  params?: Record<string, RpcValue>;
  error?: { message?: string; [key: string]: RpcValue | undefined };
};
export type ApprovalRequest = {
  id: number | string;
  method: string;
  params: Record<string, RpcValue>;
  context?: Record<string, RpcValue>;
};
export type ItemContext = Record<string, RpcValue>;
export type ActivityEntry = {
  id: string;
  at: number;
  kind: "turn" | "command" | "file" | "message" | "approval" | "connection" | "notice";
  label: string;
  status?: "completed" | "failed" | "cancelled" | "working";
};
export type CompanionEventsState = {
  activity: "idle" | "working" | "approval" | "completed" | "failed" | "cancelled" | "disconnected";
  approvals: ApprovalRequest[];
  itemContexts: Record<string, ItemContext>;
  history: ActivityEntry[];
  assistantMessage: string;
  error?: string;
};

export const initialEventsState: CompanionEventsState = {
  activity: "idle",
  approvals: [],
  itemContexts: {},
  history: [],
  assistantMessage: "",
};

const asRecord = (value: RpcValue | undefined): Record<string, RpcValue> =>
  value !== null && typeof value === "object" && !Array.isArray(value) ? value : {};
const str = (record: Record<string, RpcValue>, key: string): string | undefined =>
  typeof record[key] === "string" ? (record[key] as string) : undefined;
const requestKey = (id: number | string) => `${typeof id}:${id}`;

function entry(
  kind: ActivityEntry["kind"],
  label: string,
  at: number,
  status?: ActivityEntry["status"],
): ActivityEntry {
  return { id: `${at}-${kind}-${label.slice(0, 20)}`, at, kind, label, status };
}

/** Map only verified App Server notification and request names to visible state. */
export function reduceServerMessage(
  previous: CompanionEventsState,
  message: ServerMessage,
  at = Date.now(),
): CompanionEventsState {
  const method = message.method;
  if (!method) return previous;
  const params = message.params ?? {};

  if (message.id !== undefined) {
    if (!isApprovalMethod(method)) return previous;
    const itemId = str(params, "itemId");
    const request: ApprovalRequest = {
      id: message.id,
      method,
      params,
      context: itemId ? previous.itemContexts[itemId] : undefined,
    };
    const approvals = previous.approvals.filter(
      (item) => requestKey(item.id) !== requestKey(request.id),
    );
    return {
      ...previous,
      activity: "approval",
      approvals: [...approvals, request],
      history: [entry("approval", approvalLabel(request), at), ...previous.history].slice(0, 80),
    };
  }

  if (method === "serverRequest/resolved") {
    const requestId = params.requestId;
    const approvals = previous.approvals.filter(
      (request) => requestKey(request.id) !== requestKey(requestId as string | number),
    );
    return {
      ...previous,
      approvals,
      activity: approvals.length
        ? "approval"
        : previous.activity === "approval"
          ? "working"
          : previous.activity,
    };
  }
  if (method === "companion/disconnected" || method === "thread/closed") {
    return {
      ...previous,
      activity: "disconnected",
      approvals: [],
      history: [entry("connection", "Соединение с Codex прервано", at), ...previous.history].slice(
        0,
        80,
      ),
    };
  }
  if (method === "thread/status/changed") {
    const status = asRecord(params.status);
    if (status.type === "active") return { ...previous, activity: "working" };
    if (status.type === "idle" && previous.activity === "disconnected")
      return { ...previous, activity: "idle" };
  }
  if (method === "turn/started") {
    return {
      ...previous,
      activity: "working",
      error: undefined,
      assistantMessage: "",
      history: [entry("turn", "Codex начал задачу", at, "working"), ...previous.history].slice(
        0,
        80,
      ),
    };
  }
  if (method === "turn/completed") {
    const turn = asRecord(params.turn);
    const status = str(turn, "status");
    const activity =
      status === "completed" ? "completed" : status === "interrupted" ? "cancelled" : "failed";
    const error = asRecord(turn.error);
    const messageText = str(error, "message");
    const label =
      status === "completed"
        ? "Задача завершена"
        : status === "interrupted"
          ? "Задача прервана"
          : (messageText ?? "Задача завершилась с ошибкой");
    return {
      ...previous,
      activity,
      approvals: [],
      itemContexts: {},
      error: activity === "failed" ? label : undefined,
      history: [
        entry("turn", label, at, activity === "cancelled" ? "cancelled" : activity),
        ...previous.history,
      ].slice(0, 80),
    };
  }
  if (method === "item/agentMessage/delta") {
    const delta = str(params, "delta");
    if (!delta) return previous;
    return {
      ...previous,
      activity: "working",
      assistantMessage: (previous.assistantMessage + delta).slice(-4000),
    };
  }
  if (method === "item/started" || method === "item/completed") {
    const item = asRecord(params.item);
    const itemType = str(item, "type");
    const completed = method === "item/completed";
    if (itemType === "agentMessage") {
      const text = str(item, "text");
      return text ? { ...previous, assistantMessage: text.slice(-4000) } : previous;
    }
    if (itemType === "commandExecution") {
      const command = str(item, "command") ?? "Команда Codex";
      const context = { type: "commandExecution", command, cwd: str(item, "cwd") ?? "" };
      return withHistory(
        {
          ...previous,
          itemContexts: { ...previous.itemContexts, [str(item, "id") ?? ""]: context },
        },
        entry(
          "command",
          command.slice(0, 180),
          at,
          completed ? commandStatus(str(item, "status")) : "working",
        ),
      );
    }
    if (itemType === "fileChange") {
      const changes = Array.isArray(item.changes) ? item.changes : [];
      const label = changes.length ? `Изменения файлов: ${changes.length}` : "Изменения файлов";
      const safeChanges = changes.map((value) => {
        const change = asRecord(value);
        return {
          path: str(change, "path") ?? "",
          kind: str(change, "kind") ?? "",
          diff: str(change, "diff") ?? "",
        };
      });
      const context = { type: "fileChange", changes: safeChanges } as unknown as ItemContext;
      return withHistory(
        {
          ...previous,
          itemContexts: { ...previous.itemContexts, [str(item, "id") ?? ""]: context },
        },
        entry("file", label, at, completed ? commandStatus(str(item, "status")) : "working"),
      );
    }
    if (itemType)
      return withHistory(
        previous,
        entry(
          "notice",
          `${completed ? "Завершено" : "Начато"}: ${itemType}`,
          at,
          completed ? "completed" : "working",
        ),
      );
  }
  if (method === "error") {
    const err = asRecord(params.error);
    const error = str(err, "message") ?? "Codex сообщил об ошибке";
    return {
      ...previous,
      activity: "failed",
      error,
      history: [entry("turn", error, at, "failed"), ...previous.history].slice(0, 80),
    };
  }
  if (method === "companion/unsupportedRequest") {
    const unsupported = str(params, "method") ?? "unknown server request";
    return {
      ...previous,
      history: [
        entry("notice", `Не поддерживается: ${unsupported}`, at),
        ...previous.history,
      ].slice(0, 80),
    };
  }
  if (method === "command/exec/outputDelta") {
    return { ...previous, activity: "working" };
  }
  return previous;
}

function withHistory(state: CompanionEventsState, item: ActivityEntry): CompanionEventsState {
  return {
    ...state,
    activity:
      item.status === "failed" ? "failed" : item.status === "working" ? "working" : state.activity,
    history: [item, ...state.history].slice(0, 80),
  };
}
function commandStatus(value?: string): ActivityEntry["status"] {
  return value === "failed"
    ? "failed"
    : value === "declined"
      ? "cancelled"
      : value === "completed"
        ? "completed"
        : undefined;
}
function isApprovalMethod(method: string): boolean {
  return [
    "item/commandExecution/requestApproval",
    "item/fileChange/requestApproval",
    "item/permissions/requestApproval",
  ].includes(method);
}
function approvalLabel(request: ApprovalRequest): string {
  const params = request.params;
  if (request.method.includes("commandExecution"))
    return str(params, "command") ?? "Codex запрашивает разрешение на команду";
  if (request.method.includes("fileChange"))
    return "Codex запрашивает разрешение на изменения файлов";
  if (request.method.includes("permissions")) return "Codex запрашивает дополнительные разрешения";
  return "Codex запрашивает подтверждение";
}

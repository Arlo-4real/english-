export type TaskStatus =
  "queued" | "submitting" | "running" | "completed" | "failed" | "cancelled" | "interrupted";
export type TaskRecord = {
  id: string;
  text: string;
  status: TaskStatus;
  createdAt: number;
  updatedAt: number;
  threadId?: string;
  cwd?: string;
};
export const TASKS_KEY = "capy.companion.tasks.v2";
const legacyQueueKey = "capy.companion.queue.v1";

export function createTask(
  text: string,
  at = Date.now(),
  id: string = globalThis.crypto?.randomUUID?.() ?? `${at}-${Math.random().toString(36).slice(2)}`,
): TaskRecord {
  return { id, text: text.trim(), status: "queued", createdAt: at, updatedAt: at };
}

export function restoreTasks(
  serialized: string | null,
  legacyQueue: string | null = null,
  at = Date.now(),
): TaskRecord[] {
  if (serialized !== null) {
    try {
      const parsed: unknown = JSON.parse(serialized);
      if (Array.isArray(parsed)) {
        return parsed
          .filter(isTask)
          .map((task) => ({
            ...task,
            status:
              task.status === "running" || task.status === "submitting"
                ? "interrupted"
                : task.status,
          }))
          .slice(-100);
      }
    } catch {
      // Invalid local state is ignored; no task is ever auto-resubmitted from it.
    }
  }
  try {
    const legacy: unknown = legacyQueue ? JSON.parse(legacyQueue) : [];
    if (Array.isArray(legacy))
      return legacy
        .filter((text): text is string => typeof text === "string" && !!text.trim())
        .map((text, i) => createTask(text, at + i, `legacy-${at}-${i}`));
  } catch {
    // Keep a clean task list when migrating malformed legacy state.
  }
  return [];
}

export function enqueueTask(
  tasks: TaskRecord[],
  text: string,
  at = Date.now(),
  id?: string,
  cwd?: string,
): { tasks: TaskRecord[]; task?: TaskRecord; duplicate: boolean } {
  const clean = text.trim();
  if (!clean) return { tasks, duplicate: false };
  const normalized = normalize(clean);
  const existing = tasks.find(
    (task) =>
      ["queued", "submitting", "running"].includes(task.status) &&
      normalize(task.text) === normalized &&
      task.cwd === cwd,
  );
  if (existing) return { tasks, task: existing, duplicate: true };
  const task = { ...createTask(clean, at, id), cwd };
  return { tasks: [...tasks, task].slice(-100), task, duplicate: false };
}

export function transitionTask(
  tasks: TaskRecord[],
  id: string,
  status: TaskStatus,
  at = Date.now(),
  threadId?: string,
): TaskRecord[] {
  return tasks.map((task) =>
    task.id === id ? { ...task, status, updatedAt: at, ...(threadId ? { threadId } : {}) } : task,
  );
}

export function nextQueuedTask(tasks: TaskRecord[]): TaskRecord | undefined {
  return tasks.find((task) => task.status === "queued");
}

export function serializeTasks(tasks: TaskRecord[]): string {
  return JSON.stringify(tasks.slice(-100));
}

function normalize(value: string) {
  return value.trim().replace(/\s+/g, " ").toLocaleLowerCase();
}
function isTask(value: unknown): value is TaskRecord {
  if (!value || typeof value !== "object") return false;
  const task = value as Partial<TaskRecord>;
  return (
    typeof task.id === "string" &&
    typeof task.text === "string" &&
    typeof task.createdAt === "number" &&
    typeof task.updatedAt === "number" &&
    ["queued", "submitting", "running", "completed", "failed", "cancelled", "interrupted"].includes(
      task.status ?? "",
    )
  );
}

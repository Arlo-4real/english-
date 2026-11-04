import { describe, expect, it } from "vitest";
import { enqueueTask, nextQueuedTask, restoreTasks, serializeTasks, transitionTask } from "./tasks";

describe("companion task persistence", () => {
  it("preserves order and migrates the prior string queue", () => {
    const tasks = restoreTasks(null, JSON.stringify(["first", "second"]), 10);
    expect(tasks.map((task) => task.text)).toEqual(["first", "second"]);
    expect(nextQueuedTask(tasks)?.text).toBe("first");
  });

  it("does not automatically rerun work whose submission was uncertain at restart", () => {
    const tasks = restoreTasks(
      JSON.stringify([
        { id: "a", text: "already sent", status: "running", createdAt: 1, updatedAt: 2 },
        { id: "b", text: "sent without ack", status: "submitting", createdAt: 2, updatedAt: 3 },
        { id: "c", text: "not sent", status: "queued", createdAt: 3, updatedAt: 3 },
      ]),
    );
    expect(tasks.map((task) => task.status)).toEqual(["interrupted", "interrupted", "queued"]);
    expect(nextQueuedTask(tasks)?.id).toBe("c");
  });

  it("deduplicates active work while retaining the user's queue order", () => {
    const first = enqueueTask([], "run tests", 1, "a");
    const duplicate = enqueueTask(first.tasks, "  RUN   TESTS ", 2, "b");
    const second = enqueueTask(first.tasks, "build", 3, "c");
    expect(duplicate.duplicate).toBe(true);
    expect(duplicate.task?.id).toBe("a");
    expect(second.tasks.map((task) => task.text)).toEqual(["run tests", "build"]);
    expect(transitionTask(second.tasks, "a", "submitting", 4)[0].status).toBe("submitting");
    expect(restoreTasks(serializeTasks(second.tasks)).map((task) => task.text)).toEqual([
      "run tests",
      "build",
    ]);
  });
});

import { describe, expect, it } from "vitest";
import { initialEventsState, reduceServerMessage } from "./events";

describe("Codex App Server event state", () => {
  it("tracks the documented initialize-independent JSONL event names and turn status", () => {
    const working = reduceServerMessage(
      initialEventsState,
      { method: "turn/started", params: { turn: { id: "t-1" } } },
      1,
    );
    expect(working.activity).toBe("working");
    const done = reduceServerMessage(
      working,
      { method: "turn/completed", params: { turn: { status: "interrupted" } } },
      2,
    );
    expect(done.activity).toBe("cancelled");
    expect(done.history[0].status).toBe("cancelled");
  });

  it("accumulates streamed agent text and records real command items", () => {
    const a = reduceServerMessage(
      initialEventsState,
      { method: "item/agentMessage/delta", params: { delta: "Fix " } },
      1,
    );
    const b = reduceServerMessage(
      a,
      { method: "item/agentMessage/delta", params: { delta: "the bug" } },
      2,
    );
    expect(b.assistantMessage).toBe("Fix the bug");
    const c = reduceServerMessage(
      b,
      {
        method: "item/started",
        params: { item: { type: "commandExecution", command: "npm test", cwd: "C:/test" } },
      },
      3,
    );
    expect(c.history[0]).toMatchObject({ kind: "command", label: "npm test", status: "working" });
  });

  it("routes genuine approvals by the JSON-RPC request ID and removes resolved requests", () => {
    const pending = reduceServerMessage(
      initialEventsState,
      {
        id: 42,
        method: "item/commandExecution/requestApproval",
        params: {
          itemId: "item-1",
          command: "npm test",
          cwd: "C:/test",
          availableDecisions: ["accept", "decline"],
        },
      },
      1,
    );
    expect(pending.activity).toBe("approval");
    expect(pending.approvals[0]).toMatchObject({
      id: 42,
      method: "item/commandExecution/requestApproval",
    });
    const resolved = reduceServerMessage(
      pending,
      { method: "serverRequest/resolved", params: { requestId: 42, threadId: "thread-1" } },
      2,
    );
    expect(resolved.approvals).toHaveLength(0);
    expect(
      reduceServerMessage(
        initialEventsState,
        { id: 7, method: "unsupported/request", params: {} },
        1,
      ),
    ).toEqual(initialEventsState);
  });

  it("uses the current App Server command approval shape and preserves available decisions", () => {
    const pending = reduceServerMessage(
      initialEventsState,
      {
        id: "approval-uuid",
        method: "item/commandExecution/requestApproval",
        params: {
          kind: "command",
          itemId: "item-2",
          threadId: "thread-1",
          turnId: "turn-1",
          command: "git status",
          cwd: "C:/scratch",
          reason: "The command requests approval",
        },
      },
      3,
    );
    expect(pending.approvals[0]).toMatchObject({
      id: "approval-uuid",
      params: { command: "git status", cwd: "C:/scratch", reason: "The command requests approval" },
    });
    expect(pending.history[0].label).toBe("git status");
  });

  it("does not manufacture approval UI for unsupported server methods", () => {
    const state = reduceServerMessage(
      initialEventsState,
      {
        id: 11,
        method: "item/tool/call",
        params: { tool: "unimplemented" },
      },
      4,
    );
    expect(state.approvals).toHaveLength(0);
    expect(state.history).toHaveLength(0);
  });

  it("records streamed command output as real work activity", () => {
    const state = reduceServerMessage(
      initialEventsState,
      {
        method: "command/exec/outputDelta",
        params: { delta: "verified output" },
      },
      5,
    );
    expect(state.activity).toBe("working");
  });

  it("does not treat stale turn notifications as success or cancellation", () => {
    const failed = reduceServerMessage(
      initialEventsState,
      {
        method: "turn/completed",
        params: { turn: { status: "failed", error: { message: "Sandbox error" } } },
      },
      1,
    );
    expect(failed.activity).toBe("failed");
    expect(failed.error).toBe("Sandbox error");
  });
});

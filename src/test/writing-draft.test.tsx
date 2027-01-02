import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { WritingPage } from "@/components/practice/WritingPage";

const TASK_1_KEY = "bandpilot.writing.task1";
const TASK_2_KEY = "bandpilot.writing.task2";

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  cleanup();
});

describe("Writing draft persistence", () => {
  it("starts with an empty draft on first visit and stores the existing key format", async () => {
    render(<WritingPage />);

    const draft = screen.getByRole("textbox", { name: "Ваш ответ" });
    await waitFor(() => expect(draft).toBeEnabled());
    expect(draft).toHaveValue("");
    expect(localStorage.getItem(TASK_2_KEY)).toBe("");
    expect(localStorage.getItem(TASK_1_KEY)).toBeNull();
  });

  it("restores an existing saved Task 2 draft before enabling persistence", async () => {
    localStorage.setItem(TASK_2_KEY, "Saved essay text");

    render(<WritingPage />);

    const draft = screen.getByRole("textbox", { name: "Ваш ответ" });
    await waitFor(() => expect(draft).toBeEnabled());
    expect(draft).toHaveValue("Saved essay text");
    expect(localStorage.getItem(TASK_2_KEY)).toBe("Saved essay text");
  });

  it("does not overwrite a newer draft from another tab on a task switch", async () => {
    localStorage.setItem(TASK_2_KEY, "First");
    render(<WritingPage />);
    await waitFor(() => expect(screen.getByRole("textbox")).toHaveValue("First"));
    fireEvent.click(screen.getByRole("button", { name: /Task 1/ }));
    localStorage.setItem(TASK_2_KEY, "Newer");
    fireEvent.click(screen.getByRole("button", { name: /Task 2/ }));
    expect(localStorage.getItem(TASK_2_KEY)).toBe("Newer");
  });
  it("retains text after a refresh", async () => {
    const first = render(<WritingPage />);
    const draft = screen.getByRole("textbox", { name: "Ваш ответ" });
    await waitFor(() => expect(draft).toBeEnabled());
    fireEvent.change(draft, { target: { value: "A response written in the editor." } });
    expect(localStorage.getItem(TASK_2_KEY)).toBe("A response written in the editor.");
    first.unmount();

    render(<WritingPage />);
    const refreshedDraft = screen.getByRole("textbox", { name: "Ваш ответ" });
    await waitFor(() => expect(refreshedDraft).toBeEnabled());
    expect(refreshedDraft).toHaveValue("A response written in the editor.");
    expect(localStorage.getItem(TASK_2_KEY)).toBe("A response written in the editor.");
  });

  it("keeps Task 1 and Task 2 drafts separate while switching tasks", async () => {
    localStorage.setItem(TASK_1_KEY, "Task 1 response");
    localStorage.setItem(TASK_2_KEY, "Task 2 response");
    render(<WritingPage />);

    const draft = screen.getByRole("textbox", { name: "Ваш ответ" });
    await waitFor(() => expect(draft).toBeEnabled());
    expect(draft).toHaveValue("Task 2 response");
    fireEvent.click(screen.getByRole("button", { name: "Task 1 · Academic" }));
    expect(draft).toHaveValue("Task 1 response");
    expect(localStorage.getItem(TASK_1_KEY)).toBe("Task 1 response");
    expect(localStorage.getItem(TASK_2_KEY)).toBe("Task 2 response");

    fireEvent.click(screen.getByRole("button", { name: "Task 2 · Essay" }));
    expect(draft).toHaveValue("Task 2 response");
    expect(localStorage.getItem(TASK_1_KEY)).toBe("Task 1 response");
    expect(localStorage.getItem(TASK_2_KEY)).toBe("Task 2 response");
  });

  it("persists an intentionally cleared draft and restores it as empty", async () => {
    localStorage.setItem(TASK_2_KEY, "Draft to clear");
    const first = render(<WritingPage />);
    const draft = screen.getByRole("textbox", { name: "Ваш ответ" });
    await waitFor(() => expect(draft).toBeEnabled());
    expect(draft).toHaveValue("Draft to clear");
    fireEvent.change(draft, { target: { value: "" } });
    expect(localStorage.getItem(TASK_2_KEY)).toBe("");
    first.unmount();

    render(<WritingPage />);
    const refreshedDraft = screen.getByRole("textbox", { name: "Ваш ответ" });
    await waitFor(() => expect(refreshedDraft).toBeEnabled());
    expect(refreshedDraft).toHaveValue("");
    expect(localStorage.getItem(TASK_2_KEY)).toBe("");
  });

  it("does not let the initial empty state overwrite a saved draft", async () => {
    localStorage.setItem(TASK_2_KEY, "Do not replace before restore");

    render(<WritingPage />);

    expect(localStorage.getItem(TASK_2_KEY)).toBe("Do not replace before restore");
    await waitFor(() => {
      expect(screen.getByRole("textbox", { name: "Ваш ответ" })).toHaveValue(
        "Do not replace before restore",
      );
    });
    expect(localStorage.getItem(TASK_2_KEY)).toBe("Do not replace before restore");
  });
});

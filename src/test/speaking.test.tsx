import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { loadAttempts } from "@/lib/storage";
import { Route } from "@/routes/practice.speaking";

const SpeakingPage = Route.options.component!;

beforeEach(() => localStorage.clear());
afterEach(() => cleanup());

describe("Speaking practice", () => {
  it("lets a learner practise a prompt, persist notes, self-review, and save an unscored attempt", async () => {
    render(<SpeakingPage />);

    fireEvent.click(screen.getByRole("button", { name: /Part 2/ }));
    expect(screen.getByText(/Describe a public place/)).toBeInTheDocument();

    const notes = screen.getByRole("textbox", { name: "Заметки после устного ответа" });
    await waitFor(() => expect(notes).toBeEnabled());
    fireEvent.change(notes, {
      target: { value: "A useful place near my home is the river park." },
    });
    expect(localStorage.getItem("bandpilot.speaking.notes")).toBe(
      "A useful place near my home is the river park.",
    );

    const saveButton = screen.getByRole("button", { name: "Сохранить self-review" });
    expect(saveButton).toBeDisabled();
    for (const checkbox of screen.getAllByRole("checkbox")) fireEvent.click(checkbox);
    expect(saveButton).toBeEnabled();
    fireEvent.click(saveButton);

    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Практика сохранена" })).toBeDisabled(),
    );
    expect(loadAttempts()).toEqual([
      expect.objectContaining({
        skill: "speaking",
        title: "Speaking · Part 2 self-review",
        note: "Self-review completed; no automatic speaking score or recording",
      }),
    ]);
    expect(loadAttempts()[0]).not.toHaveProperty("correct");
    expect(loadAttempts()[0]).not.toHaveProperty("total");
  });

  it("restores speaking notes after the component is remounted", async () => {
    localStorage.setItem("bandpilot.speaking.notes", "A saved speaking note.");
    const first = render(<SpeakingPage />);
    const notes = screen.getByRole("textbox", { name: "Заметки после устного ответа" });
    await waitFor(() => expect(notes).toBeEnabled());
    expect(notes).toHaveValue("A saved speaking note.");
    first.unmount();

    render(<SpeakingPage />);
    const restored = screen.getByRole("textbox", { name: "Заметки после устного ответа" });
    await waitFor(() => expect(restored).toBeEnabled());
    expect(restored).toHaveValue("A saved speaking note.");
  });
});

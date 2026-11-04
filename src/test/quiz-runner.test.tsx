import {
  act,
  cleanup,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { QuizRunner, type Mode } from "@/components/practice/QuizRunner";
import { READING_KEY } from "@/content/reading-key";
import { READING_QUESTIONS } from "@/content/reading";
import { useTimer } from "@/hooks/use-timer";

const passage = () => <div>Practice passage</div>;

beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("QuizRunner practice modes and session restore", () => {
  it("expires a timed session once and restores elapsed time on resume", () => {
    vi.useFakeTimers();
    const onExpire = vi.fn();
    const { result, unmount } = renderHook(() => useTimer(2, onExpire));
    act(() => result.current.start());
    act(() => vi.advanceTimersByTime(5000));
    expect(result.current.elapsed).toBe(2);
    expect(onExpire).toHaveBeenCalledTimes(1);
    unmount();
    vi.useRealTimers();

    const resumed = renderHook(() => useTimer(60));
    act(() => resumed.result.current.restore(12));
    expect(resumed.result.current.elapsed).toBe(12);
    expect(resumed.result.current.remaining).toBe(48);
    resumed.unmount();
  });

  it("shows question-level explanation immediately in a quick mode", () => {
    const modes: Mode[] = [
      {
        id: "quick-mcq",
        label: "Quick MCQ",
        description: "One item",
        seconds: 60,
        questionCount: 1,
        questionType: "mcq",
        immediateFeedback: true,
      },
    ];
    render(
      <QuizRunner
        skill="reading"
        title="quick-mode-test"
        questions={READING_QUESTIONS}
        answerKey={READING_KEY}
        modes={modes}
        material={passage}
      />,
    );

    expect(screen.getByText(/1 вопросов в выбранном режиме из 10 доступных/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Начать" }));
    fireEvent.click(
      screen.getByRole("radio", { name: /becomes weaker the further you move from it/i }),
    );
    expect(screen.getByRole("status")).toHaveTextContent("Верно");
    expect(screen.getByRole("status")).toHaveTextContent(READING_KEY["r1"]!.explanation);
  });

  it("restores in-progress answers and the current question after refresh", async () => {
    const modes: Mode[] = [
      { id: "resume", label: "Timed", description: "2 minutes", seconds: 120 },
    ];
    const props = {
      skill: "reading" as const,
      title: "session-restore-test",
      questions: READING_QUESTIONS.slice(0, 2),
      answerKey: READING_KEY,
      modes,
      material: passage,
    };
    const first = render(<QuizRunner {...props} />);
    fireEvent.click(screen.getByRole("button", { name: "Начать" }));
    fireEvent.click(
      screen.getByRole("radio", { name: /becomes weaker the further you move from it/i }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Следующий вопрос" }));
    expect(screen.getByText(/Вопрос 2 · Multiple choice/)).toBeInTheDocument();
    first.unmount();

    render(<QuizRunner {...props} />);
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /Вопрос 1, отвечен/ })).toBeInTheDocument();
      expect(screen.getByText("Отвечено 1 из 2")).toBeInTheDocument();
      expect(screen.getByText(/Вопрос 2 · Multiple choice/)).toBeInTheDocument();
    });
  });
});

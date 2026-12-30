import { act, renderHook, waitFor } from "@testing-library/react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it } from "vitest";
import { saveLearningProfile } from "@/lib/learning";
import { useLearningProfile } from "@/lib/useLearningProfile";

function ProfileValue() {
  const { profile, ready } = useLearningProfile();
  return <p>{ready ? profile.selectedLevel : "Loading profile"}</p>;
}

describe("useLearningProfile", () => {
  beforeEach(() => localStorage.clear());

  it("hydrates with the same initial profile, then loads the saved profile", async () => {
    saveLearningProfile({
      selectedLevel: "Upper-Intermediate",
      completedLessonIds: ["upper-intermediate-reading"],
    });

    const container = document.createElement("div");
    container.innerHTML = renderToString(<ProfileValue />);
    expect(container.textContent).toBe("Loading profile");

    const recoverableErrors: unknown[] = [];
    let root: Root;
    await act(async () => {
      root = hydrateRoot(container, <ProfileValue />, {
        onRecoverableError: (error) => recoverableErrors.push(error),
      });
    });

    await waitFor(() => expect(container.textContent).toBe("Upper-Intermediate"));
    expect(recoverableErrors).toEqual([]);
    await act(async () => root.unmount());
  });

  it("keeps profile updates available to the owning page", async () => {
    const { result } = renderHook(() => useLearningProfile());
    await waitFor(() => expect(result.current.ready).toBe(true));

    act(() => {
      result.current.setProfile({ selectedLevel: "Advanced", completedLessonIds: [] });
    });

    expect(result.current.profile.selectedLevel).toBe("Advanced");
  });
});

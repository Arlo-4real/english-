import { useEffect, useState } from "react";
import { loadLearningProfile, type LearningProfile } from "@/lib/learning";

/**
 * Read the browser-only learning profile after hydration so SSR and the first
 * client render use the same deterministic value.
 */
export function useLearningProfile() {
  const [profile, setProfile] = useState<LearningProfile>({
    schemaVersion: 2,
    selectedLevel: "Beginner",
    completedLessonIds: [],
  });
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setProfile(loadLearningProfile());
    setReady(true);
  }, []);

  return { profile, setProfile, ready };
}

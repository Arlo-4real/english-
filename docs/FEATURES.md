# Feature domains

## Current learning foundation

The `learn` route provides manual selection among six CEFR-referenced levels: Beginner (A1), Elementary (A2), Intermediate (B1), Upper-Intermediate (B2), Advanced (C1), and Proficient (C2). A short placement activity covers grammar, vocabulary, reading, and text-based listening items; the result is a practice recommendation, not official CEFR certification. Learning lessons include grammar, vocabulary, reading, browser-speech listening, writing prompts, and speaking prompts with self-reflection. Writing and speaking are not automatically scored.

Lessons use `LearningItemMetadata` with CEFR level, skill, topic, integer difficulty, objectives, and prerequisites. Completion and selected level are saved separately from IELTS attempts in `bandpilot.learning-profile.v1`; profile records include schema version 2. Legacy level labels and completion IDs are migrated when read, while unknown lesson IDs are retained.

The IELTS Listening practice route contains an original synthetic narration made for BandPilot using OpenAI Sound. Its WAV asset is shipped locally under `public/audio`; no third-party recording is used. The source is not public-domain audio or an official IELTS recording. Playback, replay, five comprehension questions, explanations, and a post-submission transcript are available.

## Current IELTS feedback

Quiz attempts record raw correct count, total, duration, and where available question-type/domain summaries. Answer keys provide correct answer, evidence, and explanation. IELTS raw-score anchors are references for a 40-item assessment only. Current Reading and Listening banks are shorter, so results remain practice accuracy. Writing feedback is heuristic, does not produce a band, and must remain labelled as such.

## Current boundaries

No full four-skill IELTS mock, official IELTS audio, adaptive SAT test, CEFR certification, AI examiner, account system, or cloud progress sync exists. New feedback and learning features must be computed only from recorded answers and content metadata, and must preserve compatibility with legacy attempt records.

# Feature domains

## English Learning

The `learn` route provides manual selection among six CEFR-referenced levels: Beginner (A1), Elementary (A2), Intermediate (B1), Upper-Intermediate (B2), Advanced (C1), and Proficient (C2). The diagnostic samples six questions per skill across grammar, vocabulary, reading and listening. The recommended level uses overall accuracy and is an informal starting point. Listening can be read instead of played. Any level can be selected manually.

Each level has 6 grammar exercises, 7 vocabulary exercises, 5 reading and 5 listening questions, plus two writing and two speaking prompts. A completed lesson records participation. Check accuracy and retry errors separately. The 36 flashcards can be saved, marked difficult, studied by level or reviewed when due. Writing and speaking have timers, drafts, scaffolds and self-review. Recording needs a secure context, permission and browser support.

Lessons use `LearningItemMetadata` with CEFR level, skill, topic, integer difficulty, objectives, and prerequisites. Completion and selected level are saved separately from IELTS attempts in `bandpilot.learning-profile.v1`; profile records include schema version 2. Legacy level labels and completion IDs are migrated when read, while unknown lesson IDs are retained.

## Audio provenance

CEFR playback uses the browser speech engine on original scripts. Voice availability and boundary events depend on the device. The provider may use a network voice. The text toggle remains available. No human recording or third-party audio license is claimed.

The IELTS Listening practice route contains an original synthetic narration made for BandPilot using OpenAI Sound. Its WAV asset is shipped locally under `public/audio`; no third-party recording is used. The source is not public-domain audio or an official IELTS recording. Playback, replay, five comprehension questions, explanations, and a revealable transcript are available.

## Current IELTS feedback

Quiz attempts record raw correct count, total, duration, and where available question-type/domain summaries. Answer keys provide correct answer, evidence, and explanation. IELTS raw-score anchors are references for a 40-item assessment only. Current Reading and Listening banks are shorter, so results remain practice accuracy. Writing feedback is heuristic, does not produce a band, and must remain labelled as such.

IELTS Mini runs five listening questions, ten reading questions, a short opinion paragraph and a spoken response. The final review shows accuracy, elapsed timer values, question types, evidence and retry links. It reuses standalone material. Separate SAT banks have 30 questions per section with difficulty filtering and domain breakdowns. Math accepts numeric responses where indicated.

## Current boundaries

No full-length IELTS mock, official IELTS audio, adaptive SAT test, CEFR certification, AI examiner, account system, or cloud progress sync exists. New feedback and learning features must be computed only from recorded answers and content metadata, and must preserve compatibility with legacy attempt records.

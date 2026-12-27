# Feature domains

## Current learning foundation

The `learn` route provides manual selection among six CEFR-referenced study labels, a short placement activity with grammar, vocabulary, reading, and listening-labelled items, and a starter Beginner grammar lesson. The placement result is a practice recommendation, not official CEFR certification. Listening items currently display a script and are not an audio assessment.

Lessons use `LearningItemMetadata` with CEFR level, skill, topic, integer difficulty, objectives, and prerequisites. Completion and selected level are saved separately from IELTS attempts in `bandpilot.learning-profile.v1`.

## Current IELTS feedback

Quiz attempts record raw correct count, total, duration, and where available question-type/domain summaries. Answer keys provide correct answer, evidence, and explanation. IELTS raw-score anchors are references for a 40-item assessment only. Current Reading and Listening banks are shorter, so results remain practice accuracy. Writing feedback is heuristic, does not produce a band, and must remain labelled as such.

## Current boundaries

No full four-skill IELTS mock, official audio, adaptive SAT test, CEFR certification, AI examiner, account system, or cloud progress sync exists. New feedback and learning features must be computed only from recorded answers and content metadata, and must preserve compatibility with legacy attempt records.

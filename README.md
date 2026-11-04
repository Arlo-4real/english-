# Welcome to your Lovable project

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Open your project in the [Lovable editor](https://lovable.dev) and keep building.

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: connect the project to GitHub and every change made in Lovable is committed straight to your repository.
- **Full ownership**: this code is yours. Push to your repository and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Built with

- TanStack Start
- TypeScript
- React
- Tailwind CSS

## BandPilot scoring and practice limits

- IELTS Reading and Listening results show scored raw answers and accuracy. The current Reading bank has 10 questions and Listening has 5; neither is a 40-question full test, so neither receives a band estimate.
- The IELTS reference module records only public average-score anchors from [IELTS scoring guidance](https://www.ielts.org/take-a-test/your-results/ielts-scoring-in-detail): Listening 16/23/30/35 for bands 5/6/7/8; Academic Reading 15/23/30/35 for bands 5/6/7/8; General Training Reading 15/23/30/35 for bands 4/5/6/7. It reports only an anchor or the interval between adjacent anchors. These are approximate references; the score boundary varies by test form. It does not interpolate a precise band.
- Listening playback uses browser speech synthesis and is labeled synthetic demo audio, not official IELTS audio.
- Writing feedback checks observable text signals and gives provisional guidance under the four criteria. It does not issue a band score or replace examiner assessment.
- SAT practice reports raw correct counts, accuracy and domain performance. It does not estimate the College Board's scaled score.
- Attempts remain in this browser's `localStorage`. New optional result fields are additive; older `bandpilot.attempts.v1` entries remain readable.

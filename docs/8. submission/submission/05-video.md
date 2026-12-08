# Video demonstration

## Link

https://youtu.be/939QgSY21tk (YouTube, unlisted, captions burned in)

## What the video shows

About 2 minutes 31 seconds, 1920 by 1080, narrated, captions on screen. Every phone shot is the live app at https://dakika.codewitheugene.top recorded on 7 and 8 December 2026 against the public Fiber testnet. Nothing in the phones is mocked up.

| Time | Scene | What is real |
|---|---|---|
| 0:00 | The tutor's problem | Fee figure from Preply's commission page |
| 0:25 | Dakika, lessons that cannot go unpaid | |
| 0:31 | A student books, a 10 minute deposit is held | Real booking, real hold invoice on the tutor's node, confirmed in about 5 seconds |
| 0:43 | Three fair endings for the deposit | Each outcome is implemented and covered by the smoke tests |
| 0:59 | A live lesson, paid every minute | Real paid minutes, tutor and student phones side by side, sped up 4.9 times and labelled |
| 1:12 | The call drops, the meter stops, then resumes | The student's page really closed for 25 seconds, sped up 6.2 times and labelled |
| 1:22 | A deposit paid from the student's own Fiber node | Real payment from a node the app does not run, over the internet to the public hub, terminal output shown as printed |
| 1:41 | Why it only works on Fiber | |
| 1:59 | Measured numbers | From `/health` and the build log, 7 December |
| 2:12 | The business model | |
| 2:20 | End card | |

## How it was made

The phones were recorded with Playwright through Chrome's screencast at full iPhone resolution. The narration uses a local KittenTTS 2 voice (Claire), the captions are timed to the words with Whisper, the scenes are a HyperFrames composition, and the music was generated locally with MusicGen. The project lives in `~/Tools/OpenMontage/projects/dakika-demo` on the founder's Mac, and the script is in `video/script.md` in this repository.

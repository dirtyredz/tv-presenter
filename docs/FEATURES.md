# Features

| Feature | Status |
|---|---|
| Sideloaded launcher with host-down retry screen | built (S1), TV check pending |
| Lesson picker: sections from `catalog.json` as rows of cards (Up/Down between sections, Left/Right within), visible focus, focus remembered, Exit as last row; Return stays on the picker | built (S2, sections S5), desktop-checked |
| Lessons: Alphabet (A-Z) and Numbers (1-10), ages 4-6 | built (S5) |
| Lessons: AI for Teens (6 lessons, ages 13-17, 13-14 slides each: AI basics, building with AI, mini project, honest use, safety/privacy, careers); ChatGPT Images illustrations plus own animated GIFs | built, deployed to ANU (health check OK); GIF playback on the TV unchecked |
| Lesson navigation: Right/Down/OK next, Left/Up/Return back, Return on slide 1 -> picker, "The End" slide | built (S2), desktop-checked |
| Slide types: text, image (uncropped), video (MP4 H.264/AAC, OK toggles, visible failure/refusal message) | built (S2) |
| 1920x1080 stage scaled to the screen, kid-sized type | built (S2) |
| Key-repeat suppression | built (S2) |
| Lesson: Counting & Shapes (ages 5-7, 11 slides + end) | built (S2) |
| Content validation (`npm test`): schema, media present, no external/traversal paths | built (S2) |
| LAN hosting on ANU with deploy, one-step rollback copy (`site.prev`), health check | built (S3), live at http://<build-host-ip>:8097/ |
| Local preview (`scripts/content/preview.ps1`) | built (S3) |
| Photo albums | planned (S4) |

TV matrix: family room UN65CU8000BXZA (2023, Chromium 94) - pending validator; parents UN43TU7000BXZA (2020, Chromium 69) - deferred.

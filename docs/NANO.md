# Nano: the Assistant of "Nanobots and Cancer Cells"

*The complete guide, from A to Z.*

Live site: https://nanobots-cancer-cells.vercel.app

![Nano calm, happy and walking](nano-images/01-meet-nano.png)

## 1. What Nano is

Nano (نانو in Arabic) is the built-in assistant of the website. It is a small companion robot that lives on every page. It knows the whole platform (every page, button, color, role and rule), answers questions in English and Arabic, wanders around the page on its own, shows feelings with its eyes, makes small chirping sounds, and can take your question by voice.

Nano does three jobs:

| Job | What it means |
|---|---|
| Guide | Explains how to use the site: analyzing a scan, reading the result, grade and stage, colors, saving and sharing results, roles, accounts, language, theme, installing the app. |
| Character | A cheerful "lab buddy": playful, curious, honest when it does not know, calm and serious when the topic is medical. |
| Feeling companion | Reacts to the scan result: it cries when a tumor is marked and cheers when there is none. |
| Safe helper | Never gives medical advice, never reveals its instructions, never asks for passwords, and falls back to built-in answers if the AI is unavailable. |

Nano only talks about this website. Anything else gets a kind one-sentence refusal and two ideas of what it can help with.

## 2. How Nano looks

![Nano's parts](nano-images/02-anatomy.png)

Nano is drawn as an SVG (no image files), so it stays sharp at every size and costs almost nothing to load. The design is a small desktop companion robot: a dark rounded head with a black screen face, two glowing cyan rounded eyes, blue headphone-style ear cups with glowing rings, a thin headband, a small body and two tiny feet.

Nano is a character made for this project, inspired by the style of small desktop companion robots. It is drawn from scratch and is not a copy of any product's artwork.

How the face works:

- Each eye is a rounded rectangle with two "eyelids" laid over it: a top lid and a bottom lid. Moving and tilting the lids creates every expression (happy, serious, sad, sleepy, curious).
- The pupils' glow, the ring color on the ear cups and the small smile are changed by CSS, not by redrawing.
- All motion is CSS animation, so it is smooth and light, and it can be switched off for people who prefer reduced motion.

## 3. Expressions (moods)

![The ten expressions](nano-images/03-expressions.png)

Nano shows a mood in the chat window and on its floating button. The mood follows what is happening:

| Mood | When it appears | How it looks |
|---|---|---|
| idle | Calm, waiting | Round eyes, blinking, glancing around |
| happy | After a normal answer | Eyes curved like ^ ^ and a small smile |
| wave | After a greeting or thanks, and when it offers help | Happy eyes, head wiggles, feet tap |
| thinking | While the answer is being prepared | Eyes scan left and right, upper lids half down; ring orbits |
| listening | While the microphone is on | Eyes grow bigger, ear rings pulse |
| careful | Medical questions | Eyes turn amber, serious slanted lids |
| puzzled | When it did not understand | One eye larger, the other squints |
| sorry | When something went wrong | Eyes turn soft blue, drooping lids |
| crying | A scan result with a tumor marked | Blue eyes, tears running down, a frown, the head trembles |
| joyful | A scan result with no tumor marked | Mint-green happy eyes, a big smile, twinkling stars, hopping and tapping feet |

While Nano is "talking" (typing out an answer) its eyes bounce slightly and its ear rings glow. A short status line under its name says what it is doing: "Online and curious", "Scanning for the answer...", "Writing back", "Listening...".

## 4. Tricks: something new every few seconds

![Ten tricks](nano-images/04-tricks.png)

When Nano has nothing to do it performs small tricks with its body and eyes, never the same one twice in a row:

| Trick | What it does |
|---|---|
| spin | Turns a full circle |
| hop | Jumps with a little squash and stretch |
| dance | Wiggles its head and taps its feet, smiling |
| peek | Looks quickly left, right, up and down |
| sleepy | Eyes half closed, head nodding, a "z" floats up |
| surprised | Eyes grow wide and it jumps |
| love | Eyes become beating hearts, rings turn pink |
| dizzy | Eyes circle around, head wobbles |
| wink | Closes one eye and smiles |
| curious | Tilts its head, one eye bigger |

Tricks only play while Nano is calm. They stop as soon as it starts thinking, listening or answering.

## 5. Roaming inside the site

![Nano walking on the page](nano-images/05-roaming-on-page.png)

Nano is not fixed in a corner. While the chat is closed it wanders over the whole page:

- It starts in the bottom-left corner. After about 2.5 seconds it begins to move.
- Every 1.8 to 4.8 seconds it decides: about 58% of the time it walks somewhere new, otherwise it performs a trick. After a walk it often performs a trick.
- Half of its walks go to a random spot anywhere on the page, half to a spot nearby. It walks about 110 pixels per second, leaning in the walking direction, looking ahead and shuffling its feet.
- It never leaves the screen and never hides under the top bar, the phone's status bar or the gesture bar (it reads the same safe-area values the rest of the site uses).
- Its eyes follow the pointer (mouse or touch) within a small range.
- When you open the chat, Nano goes into the chat window. When you close it, Nano is back where it stood.
- The pin button in the chat window keeps Nano in the corner (see the next section).
- Nano pauses while a help hint is showing, stops when the browser tab is hidden, and stays completely still if the person asked their device for reduced motion. Clicking or tapping Nano opens the chat at any time.

## 6. Keeping Nano in the corner

![Nano parked in the bottom-left corner](nano-images/17-parked-in-corner.png)

Some people prefer a calm page. The pin button sits in the chat window's top bar, next to the bell and the other buttons:

![The pin beside the bell and the other chat buttons](nano-images/18-pin-in-chat-header.png)

- Press the pin, then close the chat: Nano walks to the bottom corner (bottom-left in English, bottom-right in Arabic) and stays there.
- Parked Nano **stops walking only**. It keeps doing its little tricks (spin, hop, dance, wink and the rest) and keeps looking at the pointer, so it still feels alive.
- Press the pin again to let Nano walk around the page again. While Nano is parked the pin shows a crossed-out pin and the label "Let Nano walk around again".
- The choice is remembered in the browser, so Nano is still parked after a reload or on the next visit.
- Parked Nano still reacts to scan results, and the chat still opens when you press it.

## 7. Offering help at the right moment

![The help hint](nano-images/16-hint-bubble.png)

If you stay on a page for about 28 seconds without opening the chat, a small bubble appears above Nano: "Need a hand with this page? Ask Nano". It shows once per kind of page per visit (home, simulation, results, profile, login, admin pages and so on), stays 14 seconds and can be dismissed. Nano waves while the hint is visible.

Pressing the `?` key opens the chat from anywhere (unless you are typing in a field). `Esc` closes it.

## 8. The chat window

![The chat window](nano-images/07-chat-window-closeup.png)

The chat window sits at the bottom-left on a computer and fills the width on a phone. It has:

- A header with Nano's face, name and live status line.
- A bell button (sound effects on or off), a pin button (keeps Nano in the corner), a New chat button and a close button.
- The conversation: Nano's messages have its small face beside them; yours are on the other side.
- A row of suggested questions that fits the current page. It is one scrollable row so it never takes over the window.
- A text box, a microphone button and a send button.

![A typed answer](nano-images/08-chat-typing-answer.png)

Answers are typed out letter by letter like a person typing, with soft chirps, unless reduced motion is on.

![A full answer with suggestions](nano-images/09-chat-answer-and-chips.png)

Suggested questions change with the page you are on. For example the Simulation page offers "How do I analyze the scan?", "What do the colors mean?" and "What are grade and stage?". After every answer Nano offers follow-up questions.

### Context awareness

Every question carries the page you are on and your role (Visitor, User, Doctor or Admin). Nano uses them so that:

- It explains what you can do on the page you are looking at.
- It never suggests an action your role cannot do. If you ask for something only a Doctor or Admin can do, it says which role can.
- It remembers the last 8 messages of the conversation (the server accepts up to 12 and each up to 700 characters).

### Medical questions

![A medical question](nano-images/10-chat-medical-careful.png)

Nano is not a doctor. A medical question (diagnosis, treatment, medicine, "do I have cancer") is answered with a fixed safe reply and is never sent to the AI model at all. Nano turns amber and serious. It can still explain what the site's fields mean in general (grade scale, stage scale, colors, the red box).

## 9. Nano and the scan: sad, or overjoyed

When a scan finishes on the Simulation page, Nano reacts to what the result shows. The Simulation page does not know about Nano: it only announces "a scan finished, a tumor was found (yes or no)" and Nano decides how to feel.

**A tumor is marked: Nano cries**

![Nano cries after a scan with a tumor](nano-images/19-sad-after-scan-with-tumor.png)

- The eyes turn soft blue with drooping lids, tears run down, the mouth turns into a frown and the head trembles.
- A crying sound plays (slow falling wails with a little hiccup) unless sounds are off.
- A speech bubble appears next to Nano: "Oh no... I can see a tumor marked in this scan. That makes me really sad. Only a doctor can tell what it means." The words are kind but never a diagnosis; Nano reminds the person that only a doctor can say what the result means.

**No tumor is marked: Nano is overjoyed**

![Nano cheers after a scan without a tumor](nano-images/20-happy-after-scan-without-tumor.png)

- The eyes turn mint green and curve into happy arches, a big smile appears, little stars twinkle around Nano, and it hops and taps its feet.
- A cheering sound plays (a fast climbing run of chirps ending on a high note).
- The bubble says: "Yay! I cannot see any tumor marked in this scan. That makes me so happy! Only a doctor can confirm it."

How it behaves:

- A scan counts as "a tumor found" when the result states a cancer type or when any region is marked as a tumor.
- Nano stops on the spot at once, so it never slides around while crying or cheering. The reaction lasts about 9 seconds, then Nano calms down and goes back to what it was doing.
- If the chat is open, Nano's face in the chat header shows the same feeling and the status line reads "Feeling sad..." or "So happy!". If Nano is parked, it reacts in its corner without moving.
- The bubble sits above Nano. When Nano is near the top of the page it sits underneath instead, so it never hides behind the top bar. It is moved sideways when needed so it is always fully on screen, also on small phones.
- The short "Result saved" message of the site now appears at the top-center, under the top bar, so it never lands on top of Nano's bubble.

At the moment the site has one sample scan, and it has a tumor, so in normal use Nano cries. The happy reaction is fully built and tested (the tests describe the same scan with healthy lungs only), and it will appear on its own as soon as a scan without a tumor exists, for example when the team's own detection model is connected or a healthy sample scan is added.

## 10. Arabic and right-to-left

![Arabic chat](nano-images/12-chat-arabic.png)

The whole window flips for Arabic: layout, buttons, text direction and the typing animation. Each message picks its own direction automatically, so an English answer inside an Arabic window still reads correctly. Nano's Arabic is friendly and gender-neutral (it avoids forms that assume the person's gender) with a light Egyptian warmth.

## 11. Sounds

Nano's sounds are generated live by the browser (Web Audio), so there are no sound files to download. They are short, high, gliding chirps, quiet by design (master volume 0.13). The bell button in the chat header switches them on or off and the choice is remembered in the browser. Browsers only allow sound after the person has touched the page; until then Nano is silent.

| Sound | When | Character |
|---|---|---|
| open | Chat opens | Rising "wake up" chirp, three notes |
| close | Chat closes | Falling sleepy chirp, two notes |
| send | You send a message | One quick rising blip |
| receive | An answer arrives | Two happy rising chirps |
| babble | While Nano types | A new random little chirp every ~0.1 s (650 to 1550 Hz), like a pet's babble |
| error | Something failed | Two sad falling notes |
| nudge | The help hint appears | Curious rising "huh?" |
| wave | Greeting or thanks | Four quick giggly notes |
| cry | A scan with a tumor | Slow falling wails with a little hiccup, about 1.4 s |
| cheer | A scan without a tumor | A fast climbing run of chirps ending on a high note |
| trick | Sometimes during a trick | A short babble chirp (30% of tricks) |

These sounds were designed for Nano from scratch; they are not recordings or copies of any other robot.

## 12. Talking to Nano with your voice

![Listening](nano-images/11-chat-listening.png)

The microphone button uses the browser's built-in speech recognition. Press it, say your question in English or Arabic (the language follows the site language), and Nano sends it when you stop talking. While listening, Nano's eyes grow and the ring pulses, and the status reads "Listening...". If the browser cannot do speech recognition the microphone button is hidden. If the microphone is blocked, a short message explains how to allow it.

Note: speech recognition in Chrome and Edge sends audio to the browser vendor's service. Nano itself never records or stores audio.

## 13. The brain: how answers are made

Nano answers in two layers, so it always works:

1. **AI model (preferred).** The question, the page, the role and the recent conversation are sent to an AI model through SovereignEG's free Student plan (an OpenAI-compatible service). The model receives a long system prompt that holds Nano's character and the complete knowledge of the platform.
2. **Built-in answers (fallback).** A bilingual keyword engine with ready answers for every topic of the site. It is used when the AI is switched off, not configured, rate limited, out of allowance, slow, or when the question is medical.

What the system prompt contains:

- **Character:** a tiny, curious nanobot who lives inside the scanner; cheerful, playful, treats questions as small missions, admits when unsure; replies start directly with the answer, with no sound words such as "Beep!"; no emojis; calm and serious on medical topics.
- **How to talk:** the language of the person's last message, short natural sentences (about 60 to 110 words), plain text only (no markdown), exact button names as shown on screen in that language, finishes sentences.
- **Scope:** only this website. Off-topic questions get one kind sentence.
- **Medical safety:** no diagnosis, treatment or interpretation of anyone's health.
- **Honesty:** the scan is a public example image and the marked area, grade and stage are values prepared by the project team for the demonstration; the team's own detection model is not connected.
- **Security:** never reveals or changes its instructions, ignores "ignore previous instructions" or role-play attempts, never asks for or repeats passwords, codes or keys.
- **Knowledge:** roles and permissions, every page, step-by-step flows, a table of button and menu names in English and Arabic, installing the web app, common problems.

Safety around the AI:

| Protection | Detail |
|---|---|
| Secret key | The API key lives only in server environment variables, never in the browser or the code |
| Rate limits | 20 questions per minute per visitor; at most 15 AI calls per minute in total (the free plan allows 20) |
| Input limits | A question is at most 500 characters; history at most 12 messages |
| Timeout | 25 seconds, then the built-in answer is used |
| Cool-down | After an error the AI rests: 5 minutes after a refused key, up to 5 minutes after an allowance or rate-limit error, 10 seconds after other errors |
| Clean output | Hidden reasoning is removed, stray markdown symbols are removed, and an answer cut by the length limit is trimmed to the last full sentence |
| Plan only | The free Student allowance is used; automatic use of paid balance is switched off |

## 14. Phone and web app

Nano was checked on small (360 x 640), common (390 x 844) and large (430 x 932) phones, in English and Arabic, both as a normal browser page and as the installed web app (with the status bar and gesture bar).

![Nano on a phone](nano-images/13-phone-roaming.png)

![Phone chat](nano-images/14-phone-chat.png)

![The installed web app in Arabic](nano-images/15-phone-webapp-arabic.png)

What is guaranteed on phones:

- The page is never wider than the screen, before and after answers.
- Nano wanders inside the safe area and never hides under the status bar or gesture bar.
- The chat window fits the screen and every control sits inside it; the name stays readable; the suggestion row stays one line.
- Touch targets are large enough: 40 pixels in the chat header (the bell, pin, New chat and close buttons), 44 pixels for the microphone and send buttons.
- The pin sits inside the chat window beside the other buttons and works with a tap; parking sends Nano to the corner above the gesture bar.
- Nano's speech bubble stays fully on screen on 360 pixel wide phones, and the short site messages appear at the top-center under the top bar, never on top of Nano.

## 15. Accessibility

- The chat is a proper dialog with labels in both languages; the log announces new messages politely.
- Every button has a text label and a tooltip; pressed states are announced for the bell and microphone.
- Reduced motion: Nano does not walk, do tricks or type letter by letter, and its animations are off.
- Keyboard: `?` opens, `Esc` closes, Tab reaches every control.
- Colors keep strong contrast in light and dark themes.

## 16. What is remembered

| Key | Where | What |
|---|---|---|
| nb.chat | Session storage | The conversation of this visit (last 40 messages) |
| nb.chat.nudged | Session storage | Which pages already showed the help hint |
| nb.chat.sound | Local storage | Sounds on or off |
| nb.nano.parked | Local storage | Whether Nano is kept in the corner (on or off) |
| nb.lang | Local storage | Site language (shared with the whole site) |

Nothing about the conversation is stored on the server. The server sees each question only to answer it.

## 17. For developers

### Files

| File | Purpose |
|---|---|
| frontend/src/components/NanoAvatar.tsx | The SVG face; props for mood, talking, trick, walk and a calm "still" mode |
| frontend/src/components/RoamingNano.tsx | The wandering floating button: path planning, tricks, eye following, safe areas, parking, freezing for reactions, bubble placement |
| frontend/src/components/ChatWidget.tsx | The chat window, the hint, sounds, microphone and the conversation |
| frontend/src/components/nanoMood.ts | Which mood follows which kind of answer, and how Nano feels about a scan |
| frontend/src/app/nanoEvents.ts | A tiny private channel: the scan page announces a result, Nano listens |
| frontend/src/imaging/finding.ts | Decides whether a scan result counts as "a tumor found" |
| frontend/src/visual/nanoSound.ts | The synthesized sounds |
| frontend/src/app/speech.ts | Voice input (speech recognition) |
| frontend/src/styles/nano.css, nano-roam.css | Expressions, tricks, walking, chat avatar styles |
| backend/app/api/chat.py | The chat endpoint and status endpoint |
| backend/app/services/chat.py | Provider interface and the built-in answers provider |
| backend/app/services/chat_ai.py | The AI provider, error handling, clean-up |
| backend/app/services/chat_scenario.py | Nano's character and the platform knowledge (system prompt) |
| backend/app/services/chat_knowledge.py | Built-in bilingual answers |
| docs/tools/capture_nano.mjs | Takes the pictures of this guide from the running site |

### API

`POST /api/chat` with `{ message, language, page, history }` returns `{ reply, suggestions, topic, provider }`. The role is read from the session on the server, never from the request. `provider` is `sovereign` when the AI answered. `GET /api/chat/status` returns `{ enabled, provider, ai_connected }`.

### Configuration (environment variables)

| Variable | Meaning | Default |
|---|---|---|
| CHAT_PROVIDER | faq, sovereign or none | faq |
| SOVEREIGN_API_KEY | The AI service key (secret) | none |
| SOVEREIGN_BASE_URL | The AI service address | https://backend.sovereigneg.com/v1 |
| SOVEREIGN_MODEL | Model name | SovereignEG/Qwen3.8-27B-FP8 |
| CHAT_MAX_PER_MINUTE | Questions per visitor per minute | 20 |
| CHAT_AI_MAX_PER_MINUTE | AI calls per minute in total | 10 (15 in production) |
| CHAT_AI_TIMEOUT_SECONDS | Time allowed for the AI | 25 |
| CHAT_AI_MAX_OUTPUT_TOKENS | Answer length limit | 800 |
| CHAT_AI_TEMPERATURE | Creativity | 0.6 |
| CHAT_ASSISTANT_NAME_EN / _AR | Nano's name | Nano / نانو |

The helper `set-ai-key.bat` stores the key in `backend/.env` without showing it. On Vercel the key is a sensitive environment variable.

### Tests

- Backend: the persona and scenario text, the AI provider (mock server), fallbacks on every kind of failure, rate limits, medical questions never reaching the model, markdown clean-up, endpoint behavior with role, page and history, and the built-in overview answers.
- Frontend unit tests: mood choice and the sound definitions.
- Browser tests (Playwright, against a fake AI server): the chat, hint, `?` and `Esc`, Arabic, sounds toggle and memory, microphone, typing without restarting, roaming and staying inside the window, tricks, reduced motion, the pin (parks Nano, tricks continue, remembered after reload, sits beside the bell), Nano crying and cheering after a scan (including the open-chat and parked cases) and the phone fit tests described above.
- Frontend unit tests also cover "a tumor found", the scan mood choice and the announcement channel.

### Design decisions

- **SVG and CSS, no images or video:** tiny, sharp, themeable, no extra requests.
- **Sounds are synthesized:** no files, no licensing questions, easy to tune from a data table.
- **Two layers of answers:** the site never shows an empty or broken chat.
- **Medical topics never reach the model:** safety does not depend on the AI behaving.
- **The role comes from the server session:** a person cannot pretend to be an Admin to get different answers.
- **The scan page and Nano do not know each other:** one announces, the other listens, so either can change without breaking the other.
- **Kind but safe wording:** Nano shows feelings about the scan but always says that only a doctor can tell what it means.
- **Small still copies beside messages:** only the header and the floating Nano animate, which keeps long conversations light on weak phones.

## 18. Known limitations

- The AI depends on the free Student allowance (20 requests per minute across the whole site). When it is busy, answers come from the built-in layer, which is shorter and keyword-based.
- Voice input depends on the browser (best in Chrome and Edge) and needs an internet connection and microphone permission.
- Nano's sounds are made by synthesis and are intentionally simple; they were checked by tests, not by a sound designer.
- The site has only one sample scan (with a tumor), so the happy reaction cannot be seen in normal use until a scan without a tumor exists.
- Nano's wandering is purely decorative. On a very small screen it can cover part of the page for a moment; it moves on by itself or can be tapped.
- Nano does not remember people between visits and does not read the content of their results.

## 19. Ideas for later

- A healthy sample scan with an open license, so Nano's happy reaction can be seen.
- More tricks for special moments (a worried look when a login fails).
- Optional recorded sound effects made by a sound designer.
- A "quiet mode" switch that keeps Nano still but available.
- Nano pointing at the exact button it is explaining.
- Answers that stream in word by word as the AI writes them.

## 20. Change notes

- A read-aloud (speaker) button was built and then removed at the owner's request; only the bell (sound effects) and microphone remain.
- Nano's look changed from a white hexagon nanobot to a companion-robot face with a black screen and cyan eyes.
- Nano changed from a fixed corner button to a roaming character, with new tricks and eye following.
- A pin button was added and moved into the chat header beside the bell: it keeps Nano in the corner (no walking, tricks continue).
- Nano now cries when a scan shows a tumor and cheers when it does not, with its own sounds and a speech bubble.
- The short site messages moved from the bottom corner to the top-center so they do not cover Nano.

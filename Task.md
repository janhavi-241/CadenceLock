TASK_01 — CADENCE_LOCK.JS
EASY
—
□
×
HTML
CSS
JavaScript
Performance API
100 Points
CadenceLock (Lite) — Keystroke Rhythm Authenticator
Build a biometric-style keystroke dynamics authenticator in Vanilla JavaScript that verifies users not just by what passphrase they type, but by the exact timing rhythm between their keystrokes.

▣
—
01_GOALS.TXT
—
□
×
Understand high-resolution browser timing using performance.now() instead of coarse wall-clock timestamps.
Practice keyboard event handling, including edge cases like event.repeat, Backspace corrections, and clipboard paste blocking.
Learn array processing and simple similarity scoring in pure JavaScript.
Build real-time visual feedback synced to user input state.
▣
—
02_REQUIREMENTS.TXT
—
□
×
You should create a web application that enrolls a user's typing rhythm and authenticates subsequent attempts against that profile. The application should have the following features:

Enrollment Mode
User enters a passphrase (e.g., "script wars 2026") 3 consecutive times to compute an average inter-key latency profile saved in localStorage.

Unlock / Verification Mode
Compares a live typing attempt against the stored rhythm profile and grants or denies access based on a configurable tolerance slider.

Live Visual Cadence Bar
Displays expected vs. actual timing intervals for each character.

Strict Input Hygiene
Block copy-paste into the input field, ignore held-down key repeats (event.repeat), and cleanly pop/reset timing entries when Backspace is pressed.

▣
—
03_TECHNICAL_DETAILS.MD
—
□
×
For this project, you must use only Vanilla HTML, CSS, and JavaScript. Relying on Date.now() can introduce clock-drift inaccuracies; use performance.now() to capture precise inter-key flight times.

To compute inter-key intervals from raw keystroke timestamps, here is a basic pattern you can adapt:

TERMINAL · javascript

Copy
function getIntervals(timestamps) {
  const deltas = [];
  for (let i = 1; i < timestamps.length; i++) {
    deltas.push(timestamps[i] - timestamps[i - 1]);
  }
  return deltas;
}
External JavaScript frameworks and biometric/math libraries are not permitted. Focus on clean event state management and deterministic scoring.

▣
—
04_TECH_STACK.TXT
—
□
×
HTML5: Semantic structure using <main>, <section>, <form>, and <output>.
CSS3: Custom properties for dynamic match/mismatch states and smooth progress bar transitions.
JavaScript (ES6+): Keyboard Events (keydown, paste), High Resolution Time API (performance.now()), and localStorage for persisting enrolled profiles.
▣
—
05_README_QUESTIONS.MD
—
□
×
Include screenshots or a short screen recording of what you built in your repository's README.md, and answer the questions below (referencing your actual functions and code):
Question 01
If I type 5 letters, hit Backspace twice, and then hold Shift for a capital letter, how does your keydown handler keep the timestamps synced with the actual text? Show me where you handle that in your code.

Question 02
Open your scoring function. If the saved gap between two keys is 200ms and I type it in 300ms, what exact score does your code give me, and what changes when I drag the tolerance slider?

▣
—
USER_STORIES.CHK
12/12 DONE
—
☑
×

☑ Allow users to enroll a custom passphrase across 3 successful repetitions and persist the rhythm profile in localStorage.

☑ Capture inter-keystroke latencies using performance.now() while ignoring event.repeat events.

☑ Block copying, pasting, cutting, and dropping into enrollment and verification inputs.

☑ Handle Backspace, Delete, clearing, and selection changes without corrupting the timestamp array or causing off-by-one errors.

☑ Provide a configurable tolerance/threshold slider that updates verification strictness.

☑ Display a visual cadence comparison (expected vs. actual beat bars) after or during each attempt.

☑ Display clear, accessible unlocked/denied feedback with a numeric similarity percentage.

☑ Ensure the layout is responsive and keyboard-accessible across desktop screen sizes.

☑ (Optional) Add a toggle between Normalized Rhythm Mode (relative speed) and Strict Millisecond Mode.

☑ (Optional) Add an "Attempt History" log showing the last 5 unlock attempts and their rhythm match scores.

☑ Validate the HTML, CSS, and JS code with zero console errors.

☑ Document how the similarity algorithm works and include a screenshot in the README. The static site is also running at the local live URL `http://localhost:8080`. External public hosting requires a deployment provider/account.
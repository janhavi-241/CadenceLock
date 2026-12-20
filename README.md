# CadenceLock

CadenceLock is a vanilla HTML, CSS, and JavaScript keystroke-rhythm authenticator. It enrolls a passphrase by averaging the inter-key intervals from three repetitions, then compares later attempts using `performance.now()` timing data stored in `localStorage`.

## Run

Then visit `https://cadencelock-psi.vercel.app/`.


### Capture

In `handleKeydown()` (in `app.js`), `event.repeat` prevents held-key duplication. `Shift` itself is length 1? It is not a printable character because `event.key.length === 5` for `Shift`, and when Shift is held with a letter the letter event has the printable key and adds one timestamp. Backspace removes the timestamp at the cursor position or removes all selected timestamps; Delete and an empty result also trim through `reconcileTimestamps()`. The reconciliation function then trims or clears the array whenever the input text length changes, so a five-letter value, two Backspaces, and a replacement capital remain aligned by position. Backspace and clearing cannot leave stale timestamps behind.

Enrollment submits three complete repetitions. `getIntervals()` converts timestamps into flight times, and `averageArrays()` averages the three arrays. The profile contains the passphrase and average intervals.

### Similarity score

The `scoreIntervals(expected, actual)` function compares matching interval positions. For every pair:

```javascript
relativeDifference = Math.abs(actual - expected) / Math.max(expected, 1);
gapScore = clamp(100 - relativeDifference * 100, 0, 100);
```

The average gap score is then reduced by a small coverage penalty when an attempt has fewer intervals. With a saved gap of **200 ms** and an actual gap of **300 ms**, the relative difference is `100 / 200 = 0.5`, so the exact gap score is:

```text
100 - (0.5 * 100) = 50
```

The tolerance slider is expressed as allowed average deviation. It updates the pass threshold to `100 - tolerance`. For example, a 20% tolerance requires a match score of at least 80%; dragging it to 50% lowers the threshold to 50%. The exact gap score above does not change, but the verification decision becomes less strict.

Strict millisecond mode is the default, so `scoreIntervals([200], [300])` returns exactly `50`. In **Normalized** mode, `normalizeIntervals()` divides every interval by that attempt's average interval, so it compares rhythm shape while tolerating faster or slower overall typing speed. The toggle is handled by `setScoringMode()` and `scoreIntervals()`.

## Features

- Three-attempt passphrase enrollment
- Persistent local profile
- `performance.now()` interval capture
- Repeat-key filtering
- Backspace and clearing synchronization
- Copy, paste, cut, and drop blocking
- Live expected-versus-actual cadence bars
- Configurable tolerance slider
- Optional Normalized Rhythm and Strict Millisecond scoring modes
- Numeric match feedback and 5-item attempt history
- Responsive, keyboard-accessible interface

## Screenshots


## 📸 Project Screenshots

### 1. Main Dashboard
![Main Dashboard](screenshots/0.png)

### 2. Enrollment Interface
![Repetition 1](screenshots/1.png)

![Repetition 2](screenshots/2.png)

![Enrollment Complete](screenshots/3.png)

### 3. Verification Interface
![Verification Interface](screenshots/4.png)

![Normalized](screenshots/5.png)

![Strict ms](screenshots/6.png)

### 4. History
![History](screenshots/7.png)

### 5. Pasting Disabled
![Enrollment Interface](screenshots/8.png)
![Verification Interface](screenshots/9.png)

## Validation

Tested with local static serving and browser developer tools. The app produces no intentional console errors. Browser local storage is origin-specific, so serving through a consistent URL is recommended.

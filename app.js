"use strict";

const STORAGE_KEY = "cadenceLockProfileV1";

const state = {
  mode: "enroll",
  timestamps: [],
  enrollSamples: [],
  history: [],
  scoringMode: "strict",
  profile: loadProfile()
};

const $ = (selector) => document.querySelector(selector);
const enrollTab = $("#enrollTab");
const verifyTab = $("#verifyTab");
const enrollPanel = $("#enrollPanel");
const verifyPanel = $("#verifyPanel");
const enrollInput = $("#enrollPhrase");
const verifyInput = $("#verifyPhrase");
const feedback = $("#feedback");

function loadProfile() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return parsed && Array.isArray(parsed.intervals) ? parsed : null;
  } catch {
    return null;
  }
}

function saveProfile(profile) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  state.profile = profile;
  updateProfileStatus();
}

function updateProfileStatus() {
  const status = $("#profileStatus");
  $("#profileStatusText").textContent = state.profile ? "Profile ready" : "No profile";
  status.classList.toggle("ready", Boolean(state.profile));
}

function setMode(mode) {
  state.mode = mode;
  state.timestamps = [];
  enrollPanel.hidden = mode !== "enroll";
  verifyPanel.hidden = mode !== "verify";
  enrollTab.classList.toggle("active", mode === "enroll");
  verifyTab.classList.toggle("active", mode === "verify");
  enrollTab.setAttribute("aria-selected", String(mode === "enroll"));
  verifyTab.setAttribute("aria-selected", String(mode === "verify"));
  clearFeedback();
  resetActiveInput();
}

function resetActiveInput() {
  state.timestamps = [];
  const input = state.mode === "enroll" ? enrollInput : verifyInput;
  $("#captureState").textContent = "READY";
  $("#enrollKeyCount").textContent = "0";
  $("#verifyIntervalCount").textContent = "0";
  $("#liveScore").textContent = "—";
  renderCadenceChart([], []);
}

function getIntervals(timestamps) {
  const deltas = [];
  for (let i = 1; i < timestamps.length; i += 1) {
    deltas.push(timestamps[i] - timestamps[i - 1]);
  }
  return deltas;
}

function averageArrays(arrays) {
  if (!arrays.length) return [];
  const length = Math.max(...arrays.map((array) => array.length));
  const averages = [];
  for (let i = 0; i < length; i += 1) {
    const values = arrays.map((array) => array[i]).filter((value) => Number.isFinite(value));
    if (values.length) averages.push(values.reduce((sum, value) => sum + value, 0) / values.length);
  }
  return averages;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function normalizeIntervals(intervals) {
  if (!intervals.length) return [];
  const mean = intervals.reduce((sum, value) => sum + value, 0) / intervals.length;
  if (!mean) return intervals.map(() => 1);
  return intervals.map((value) => value / mean);
}

function scoreIntervals(expected, actual) {
  if (!expected.length || !actual.length) return 0;
  const expectedScore = state.scoringMode === "normalized" ? normalizeIntervals(expected) : expected;
  const actualScore = state.scoringMode === "normalized" ? normalizeIntervals(actual) : actual;
  const count = Math.min(expectedScore.length, actualScore.length);
  let total = 0;
  for (let i = 0; i < count; i += 1) {
    const relativeDifference = Math.abs(actualScore[i] - expectedScore[i]) / Math.max(expectedScore[i], 1);
    total += clamp(100 - relativeDifference * 100, 0, 100);
  }
  const coveragePenalty = 100 - (count / Math.max(expectedScore.length, actualScore.length)) * 100;
  return clamp((total / count) - coveragePenalty, 0, 100);
}

function averageSample(array) {
  return array.reduce((sum, value) => sum + value, 0) / array.length;
}

function handleKeydown(event, input) {
  if (event.repeat) {
    event.preventDefault();
    return;
  }

  const selectionStart = input.selectionStart ?? input.value.length;
  const selectionEnd = input.selectionEnd ?? selectionStart;
  const hasSelection = selectionEnd > selectionStart;

  if (event.key === "Backspace") {
    if (hasSelection) {
      state.timestamps.splice(selectionStart, selectionEnd - selectionStart);
    } else if (selectionStart > 0) {
      state.timestamps.splice(selectionStart - 1, 1);
    }
  } else if (event.key === "Delete") {
    if (hasSelection) {
      state.timestamps.splice(selectionStart, selectionEnd - selectionStart);
    } else {
      state.timestamps.splice(selectionStart, 1);
    }
  } else {
    const isTextKey = event.key.length === 1;
    if (isTextKey && !event.ctrlKey && !event.metaKey && !event.altKey) {
      if (hasSelection) {
        state.timestamps.splice(selectionStart, selectionEnd - selectionStart);
      }
      state.timestamps.splice(selectionStart, 0, performance.now());
      if (state.timestamps.length > input.value.length + 1) {
        state.timestamps = state.timestamps.slice(0, input.value.length + 1);
      }
    }
  }
}

function reconcileTimestamps(input) {
  if (input.value.length === 0) {
    state.timestamps = [];
  } else if (state.timestamps.length > input.value.length) {
    state.timestamps = state.timestamps.slice(0, input.value.length);
  }

  if (state.mode === "enroll") {
    $("#enrollKeyCount").textContent = String(state.timestamps.length);
  } else {
    const actual = getIntervals(state.timestamps);
    $("#verifyIntervalCount").textContent = String(actual.length);
    if (state.profile) {
      const score = scoreIntervals(state.profile.intervals, actual);
      $("#liveScore").textContent = actual.length ? `${Math.round(score)}%` : "—";
      renderCadenceChart(state.profile.intervals, actual);
    }
  }
}

function blockPaste(event) {
  event.preventDefault();
  showFeedback("Pasting is disabled. Type the passphrase naturally.", false);
}

function showFeedback(message, success) {
  feedback.textContent = message;
  feedback.className = `feedback show ${success ? "success" : "error"}`;
}

function clearFeedback() {
  feedback.textContent = "";
  feedback.className = "feedback";
}

function renderCadenceChart(expected, actual) {
  const chart = $("#cadenceChart");
  chart.innerHTML = "";
  if (!expected.length && !actual.length) {
    chart.innerHTML = '<div class="empty-chart" id="emptyChart"><span class="wave-icon" aria-hidden="true">⌁</span><p>Waiting for keystrokes</p></div>';
    return;
  }

  const length = Math.max(expected.length, actual.length);
  const maxValue = Math.max(300, ...expected, ...actual);
  for (let i = 0; i < length; i += 1) {
    const group = document.createElement("div");
    group.className = "cadence-group";
    const expectedValue = expected[i] ?? 0;
    const actualValue = actual[i] ?? 0;
    const mismatch = actualValue && expectedValue ? Math.abs(actualValue - expectedValue) / expectedValue > 0.25 : false;

    const expectedBar = document.createElement("i");
    expectedBar.className = "cadence-bar expected";
    expectedBar.style.height = `${expectedValue ? clamp(expectedValue / maxValue * 88, 3, 88) : 3}%`;

    const actualBar = document.createElement("i");
    actualBar.className = `cadence-bar actual${mismatch ? " mismatch" : ""}`;
    actualBar.style.height = `${actualValue ? clamp(actualValue / maxValue * 88, 3, 88) : 3}%`;

    group.append(expectedBar, actualBar);
    chart.appendChild(group);
  }
}

function updateRepetitionDots() {
  const count = state.enrollSamples.length;
  $("#repetitionCount").textContent = `${count} / 3`;
  $("#repetitionDots").setAttribute("aria-label", `${count} of 3 repetitions`);
  [...$("#repetitionDots").children].forEach((dot, index) => dot.classList.toggle("done", index < count));
}

function completeEnrollment(event) {
  event.preventDefault();
  const phrase = enrollInput.value.trim();
  if (!phrase) {
    showFeedback("Enter a passphrase to enroll.", false);
    enrollInput.focus();
    return;
  }
  if (enrollInput.value.length !== phrase.length) {
    showFeedback("Leading or trailing spaces are not allowed.", false);
    return;
  }
  const intervals = getIntervals(state.timestamps);
  if (intervals.length !== phrase.length - 1) {
    showFeedback(`Capture incomplete. Type all ${phrase.length} characters.`, false);
    return;
  }
  if (state.enrollSamples.length && state.enrollSamples[0].phrase !== phrase) {
    showFeedback("The passphrase changed. Reset enrollment to start again.", false);
    return;
  }

  state.enrollSamples.push({ phrase, intervals });
  updateRepetitionDots();

  if (state.enrollSamples.length < 3) {
    showFeedback(`Repetition ${state.enrollSamples.length} captured. Repeat again.`, true);
    enrollInput.value = "";
    state.timestamps = [];
    $("#enrollKeyCount").textContent = "0";
    renderCadenceChart([], []);
    enrollInput.focus();
    return;
  }

  const profile = {
    phrase,
    intervals: averageArrays(state.enrollSamples.map((sample) => sample.intervals)),
    capturedAt: new Date().toISOString()
  };
  saveProfile(profile);
  showFeedback("Enrollment complete. Your rhythm profile is saved.", true);
  $("#captureState").textContent = "SAVED";
  renderCadenceChart(profile.intervals, profile.intervals);
  state.enrollSamples = [];
  updateRepetitionDots();
}

function handleVerification(event) {
  event.preventDefault();
  if (!state.profile) {
    showFeedback("Enroll a profile before verification.", false);
    setMode("enroll");
    return;
  }
  if (verifyInput.value !== state.profile.phrase) {
    showFeedback("Passphrase does not match the enrolled profile.", false);
    addHistory(0, false);
    return;
  }

  const actual = getIntervals(state.timestamps);
  const expected = state.profile.intervals;
  if (actual.length !== expected.length) {
    showFeedback("Capture incomplete. Type the full passphrase.", false);
    return;
  }

  const score = scoreIntervals(expected, actual);
  const tolerance = Number($("#tolerance").value);
  const threshold = 100 - tolerance;
  const unlocked = score >= threshold;

  $("#liveScore").textContent = `${Math.round(score)}%`;
  showFeedback(unlocked ? `UNLOCKED — ${Math.round(score)}% rhythm match` : `DENIED — ${Math.round(score)}% rhythm match`, unlocked);
  renderCadenceChart(expected, actual);
  addHistory(score, unlocked);
}

function addHistory(score, unlocked) {
  state.history.unshift({ score: Math.round(score), unlocked, time: new Date() });
  state.history = state.history.slice(0, 5);
  const list = $("#attemptHistory");
  list.innerHTML = "";
  state.history.forEach((attempt) => {
    const item = document.createElement("li");
    item.innerHTML = `<span>${attempt.time.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} · ${attempt.unlocked ? "UNLOCKED" : "DENIED"}</span><strong>${attempt.score}%</strong>`;
    list.appendChild(item);
  });
}

enrollTab.addEventListener("click", () => setMode("enroll"));
verifyTab.addEventListener("click", () => setMode("verify"));
$("#enrollForm").addEventListener("submit", completeEnrollment);
$("#verifyForm").addEventListener("submit", handleVerification);
$("#resetEnrollment").addEventListener("click", () => {
  state.enrollSamples = [];
  state.timestamps = [];
  state.profile = null;
  localStorage.removeItem(STORAGE_KEY);
  updateProfileStatus();
  enrollInput.value = "script wars 2026";
  updateRepetitionDots();
  $("#enrollKeyCount").textContent = "0";
  $("#captureState").textContent = "READY";
  renderCadenceChart([], []);
  clearFeedback();
  enrollInput.focus();
});

[enrollInput, verifyInput].forEach((input) => {
  input.addEventListener("keydown", (event) => handleKeydown(event, input));
  input.addEventListener("input", () => reconcileTimestamps(input));
  input.addEventListener("paste", blockPaste);
  input.addEventListener("copy", (event) => event.preventDefault());
  input.addEventListener("drop", (event) => event.preventDefault());
  input.addEventListener("cut", (event) => event.preventDefault());
});

$("#tolerance").addEventListener("input", (event) => {
  $("#toleranceValue").textContent = `${event.target.value}%`;
});

function setScoringMode(mode) {
  state.scoringMode = mode;
  const normalized = $("#normalizedMode");
  const strict = $("#strictMode");
  normalized.classList.toggle("active", mode === "normalized");
  strict.classList.toggle("active", mode === "strict");
  normalized.setAttribute("aria-pressed", String(mode === "normalized"));
  strict.setAttribute("aria-pressed", String(mode === "strict"));
  if (verifyInput.value && state.profile) {
    reconcileTimestamps(verifyInput);
  }
}

$("#normalizedMode").addEventListener("click", () => setScoringMode("normalized"));
$("#strictMode").addEventListener("click", () => setScoringMode("strict"));

updateProfileStatus();
updateRepetitionDots();
resetActiveInput();

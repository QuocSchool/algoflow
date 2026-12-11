/* ==========================================================================
   ALGOFLOW — FRONTEND UI CONTROLLER, RENDERER & ROBOT ARM ANIMATION ENGINE
   Depends on: ../Backend/algorithms.js (loaded prior to this script)
   ========================================================================== */

const $ = (id) => document.getElementById(id);

const SVG_PLAY = `<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 3 20 12 6 21 6 3"></polygon></svg>`;
const SVG_PAUSE = `<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16"></rect><rect x="14" y="4" width="4" height="16"></rect></svg>`;
const SVG_SUN = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>`;
const SVG_MOON = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>`;
const THEME_STORAGE_KEY = "algoflow-theme";

let original = [42, 18, 35, 7, 29, 50, 12, 24];
let frames = [];
let frameIndex = 0;
let timer = null;
let currentAlgorithm = "bubble";
let finalTimeMs = null;
let searchCostBreakdown = null;
let speedMultiplier = 1;
let zoomLevel = 1;
let _renderSerial = 0;
let _robotSwapTimer = null;
let _robotActiveAnimations = [];
let simElapsedMs = 0;
let simRunStartedAt = null;
let simRafId = null;
let compareRunCount = 0;
let _isComparing = false;
let _compareSerial = 0;

let quizModeEnabled = false;
let quizCheckpoints = [];
let quizActiveCheckpoint = null;
let quizSelectedIndices = [];
let quizLockedResult = null;
let quizHintVisible = false;
let quizResumeAfterAnswer = false;
let quizStats = { correct: 0, wrong: 0, streak: 0 };
let _quizAdvanceTimer = null;

const BASE_STEP_MS = 560;

/* ==========================================================================
   LIVE SIMULATION CLOCK & TIME FORMATTING
   ========================================================================== */
function getTotalSimElapsedMs() {
  if (simRunStartedAt === null) return simElapsedMs;
  return simElapsedMs + Math.max(0, performance.now() - simRunStartedAt);
}

function formatMinutesAndSeconds(totalSeconds, secDecimals = 2) {
  const safeSec = Math.max(0, totalSeconds);
  const factor = 10 ** secDecimals;
  const roundedUnits = Math.round(safeSec * factor);
  const minuteUnits = 60 * factor;
  if (roundedUnits < minuteUnits) {
    return `${(roundedUnits / factor).toFixed(secDecimals)} giây`;
  }
  const mins = Math.floor(roundedUnits / minuteUnits);
  const remSec = (roundedUnits - mins * minuteUnits) / factor;
  const secStr = remSec.toFixed(secDecimals).padStart(secDecimals > 0 ? secDecimals + 3 : 2, "0");
  return `${mins} phút ${secStr} giây`;
}

function updateTopRuntimeDisplay() {
  const el = $("topRuntime");
  if (!el) return;
  el.textContent = formatMinutesAndSeconds(getTotalSimElapsedMs() / 1000, 2);
}

function tickSimClock() {
  if (simRunStartedAt === null) {
    simRafId = null;
    return;
  }
  updateTopRuntimeDisplay();
  simRafId = requestAnimationFrame(tickSimClock);
}

function startSimClock() {
  if (simRunStartedAt === null) {
    simRunStartedAt = performance.now();
  }
  if (simRafId === null) {
    simRafId = requestAnimationFrame(tickSimClock);
  }
}

function pauseSimClock() {
  if (simRunStartedAt !== null) {
    simElapsedMs += Math.max(0, performance.now() - simRunStartedAt);
    simRunStartedAt = null;
  }
  if (simRafId !== null) {
    cancelAnimationFrame(simRafId);
    simRafId = null;
  }
  updateTopRuntimeDisplay();
}

function resetSimClock() {
  simElapsedMs = 0;
  simRunStartedAt = null;
  if (simRafId !== null) {
    cancelAnimationFrame(simRafId);
    simRafId = null;
  }
  updateTopRuntimeDisplay();
}

function formatAlgoTimeMs(ms) {
  if (ms === null || !Number.isFinite(ms)) return "—";
  const microSeconds = Math.max(0, ms) * 1000;
  if (microSeconds < 1) return `${microSeconds.toFixed(3)} µs`;
  if (microSeconds < 100) return `${microSeconds.toFixed(2)} µs`;
  return `${microSeconds.toFixed(1)} µs`;
}

/* ==========================================================================
   HUD TOAST NOTIFICATION SYSTEM
   ========================================================================== */
function showToast(msg, type = "error") {
  const container = $("toastContainer");
  const toast = document.createElement("div");
  toast.className = `hud-toast${type === "info" ? " info" : ""}`;
  toast.setAttribute("role", "alert");

  const text = document.createElement("span");
  text.textContent = msg;

  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.className = "hud-toast-close";
  closeBtn.setAttribute("aria-label", "Đóng thông báo");
  closeBtn.textContent = "×";
  closeBtn.addEventListener("click", () => toast.remove());

  const bar = document.createElement("div");
  bar.className = "hud-toast-bar";

  toast.append(text, closeBtn, bar);
  container.appendChild(toast);

  setTimeout(() => {
    if (toast.isConnected) toast.remove();
  }, 4000);
}


function parseArray() {
  return parseArrayText($("arrayInput").value);
}

/* ==========================================================================
   RENDERING ENGINE (BARS, CODE TRACER, VARIABLES, TELEMETRY)
   ========================================================================== */
function renderCodePanel(algo) {
  const container = $("codeLines");
  container.innerHTML = "";
  const lines = algorithmInfo[algo].code;
  lines.forEach((text, idx) => {
    const row = document.createElement("div");
    row.className = "code-line";
    row.dataset.line = String(idx + 1);

    const ln = document.createElement("span");
    ln.className = "ln";
    ln.textContent = String(idx + 1).padStart(2, "0");

    const codeText = document.createElement("span");
    codeText.textContent = text;

    row.append(ln, codeText);
    container.appendChild(row);
  });
}

function getBarState(frame, i) {
  if (frame.found.includes(i)) return { cls: "found", label: "ĐÃ TÌM THẤY" };
  if (frame.swapping.includes(i)) return { cls: "swap", label: "HOÁN ĐỔI" };
  if (frame.comparing.includes(i)) return { cls: "compare", label: "SO SÁNH" };
  if (frame.pivot.includes(i)) return { cls: "pivot", label: "CHỐT / GIỮA" };
  if (frame.fixed.includes(i)) return { cls: "sorted", label: "CỐ ĐỊNH" };
  if (frame.pruned.includes(i)) return { cls: "pruned", label: "ĐÃ LOẠI BỎ" };
  return { cls: "", label: "CHỜ XỬ LÝ" };
}

function render() {
  const frame = frames[frameIndex];
  if (!frame) return;

  const serial = ++_renderSerial;
  clearRobotSwapOverlay();

  const barsEl = $("bars");
  barsEl.innerHTML = "";
  const hasOrigMap = Array.isArray(frame.origIndices) && frame.origIndices.length === frame.a.length;
  barsEl.classList.toggle("dense", frame.a.length > 22);
  barsEl.classList.toggle("has-orig-idx", hasOrigMap);

  const minVal = Math.min(...frame.a);
  const maxVal = Math.max(...frame.a);
  const span = Math.max(maxVal - Math.min(0, minVal), 1);

  frame.a.forEach((v, i) => {
    const state = getBarState(frame, i);
    const bar = document.createElement("div");
    bar.className = state.cls ? `bar ${state.cls}` : "bar";
    bar.dataset.index = String(i);
    bar.dataset.origIndex = hasOrigMap ? String(frame.origIndices[i]) : "";
    bar.dataset.value = String(v);
    bar.dataset.state = state.label;

    const normalized = minVal < 0 ? v - minVal + 1 : Math.abs(v);
    const heightPct = Math.max(8, Math.min(92, (normalized / span) * 84));
    bar.style.height = `${heightPct}%`;

    const valSpan = document.createElement("span");
    valSpan.className = "bar-val";
    valSpan.textContent = v;

    const idxSpan = document.createElement("span");
    idxSpan.className = "bar-idx";
    idxSpan.textContent = `#${i}`;

    if (hasOrigMap) {
      const origSpan = document.createElement("span");
      origSpan.className = "bar-orig-idx";
      origSpan.textContent = `g#${frame.origIndices[i]}`;
      bar.append(valSpan, idxSpan, origSpan);
    } else {
      bar.append(valSpan, idxSpan);
    }
    barsEl.appendChild(bar);
  });

  syncQuizBarStates();
  syncQuizBanner();

  // Robot Arm Pick-Lift-Swap Animation
  const prevFrame = frameIndex > 0 ? frames[frameIndex - 1] : null;
  if (frame.swapping.length > 0 && shouldAnimateRobotArms()) {
    const barEls = barsEl.children;
    if (frame.swapping.length === 2 && isMutualSwapFrame(frame, prevFrame)) {
      barEls[frame.swapping[0]]?.classList.add("robot-lifted");
      barEls[frame.swapping[1]]?.classList.add("robot-lifted");
    } else if (frame.swapping.length === 2) {
      barEls[frame.swapping[1]]?.classList.add("robot-lifted");
    } else if (frame.swapping.length === 1) {
      barEls[frame.swapping[0]]?.classList.add("robot-lifted");
    }
    requestAnimationFrame(() => {
      if (serial !== _renderSerial) return;
      animateRobotSwap(frame, prevFrame);
    });
  }

  // Step & Timeline Scrubber
  const maxStep = Math.max(frames.length - 1, 0);
  const pct = maxStep > 0 ? (frameIndex / maxStep) * 100 : 0;
  $("stepCount").innerHTML = `BƯỚC <strong>${frameIndex}</strong> / ${maxStep}`;
  $("timelineSlider").max = String(maxStep);
  $("timelineSlider").value = String(frameIndex);
  $("timelineFill").style.width = `${pct.toFixed(1)}%`;

  // Phase Ticker & Dot
  $("message").textContent = frame.message || "Đang mô phỏng.";
  const tickerDot = $("tickerDot");
  const isCompleted = frameIndex === maxStep && maxStep > 0;
  if (isCompleted) {
    tickerDot.className = "ticker-dot done";
  } else if (frame.swapping.length > 0) {
    tickerDot.className = "ticker-dot swap";
  } else {
    tickerDot.className = "ticker-dot";
  }

  // Stats & Top Telemetry
  $("arrayCount").textContent = hasOrigMap
    ? `${frame.a.length} phần tử · #i: đã sắp | g#: gốc`
    : `${frame.a.length} phần tử`;
  $("topArrayCount").textContent = String(frame.a.length);
  $("statSteps").textContent = String(frameIndex);
  $("statComparisons").textContent = String(frame.comparisons);
  $("statMoves").textContent = String(frame.moves);

  const showBinaryCost = currentAlgorithm === "binary" && Boolean(searchCostBreakdown);
  if ($("statTimeLabel")) {
    $("statTimeLabel").textContent = showBinaryCost ? "TÌM THUẦN" : "THUẬT TOÁN";
  }
  $("statTime").textContent = formatAlgoTimeMs(finalTimeMs);
  const costTile = $("searchCostTile");
  if (costTile) {
    costTile.classList.toggle("hidden", !showBinaryCost);
    if (showBinaryCost) {
      const badge = $("searchPreSortBadge");
      if (badge) {
        badge.textContent = searchCostBreakdown.wasPreSorted ? "ĐÃ TỰ SẮP XẾP" : "ĐÃ TĂNG SẴN";
        badge.classList.toggle("is-sorted", !searchCostBreakdown.wasPreSorted);
      }
      $("statSortCost").textContent = searchCostBreakdown.wasPreSorted
        ? formatAlgoTimeMs(searchCostBreakdown.sortMs)
        : "0 µs";
      $("statPureSearchCost").textContent = formatAlgoTimeMs(searchCostBreakdown.searchMs);
      $("statTotalSearchCost").textContent = formatAlgoTimeMs(searchCostBreakdown.totalMs);
    }
  }
  updateTopRuntimeDisplay();

  $("statusText").textContent = isCompleted ? "Mô phỏng đã hoàn tất" : `Đang ở bước ${frameIndex}`;
  const badgeText = isCompleted ? "HOÀN TẤT" : timer ? "ĐANG CHẠY" : "SẴN SÀNG";
  $("runBadge").textContent = badgeText;
  $("runBadge").className = "telemetry-val " + (timer ? "status-running" : isCompleted ? "status-done" : "status-ready");
  $("statusDot").className = "pulse-dot " + (timer ? "running" : isCompleted ? "done" : "ready");

  // Highlight Active Code Line
  const codeRows = $("codeLines").querySelectorAll(".code-line");
  codeRows.forEach((row) => {
    const isLineActive = Number(row.dataset.line) === frame.line;
    row.classList.toggle("active", isLineActive);
    if (isLineActive) {
      row.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  });

  // Render Variable Inspector
  const varGrid = $("variableGrid");
  varGrid.innerHTML = "";
  const varsToShow = frame.vars.length ? frame.vars : [["trạng_thái", "SẴN SÀNG", "teal"]];
  varsToShow.forEach(([name, val, colorClass]) => {
    const card = document.createElement("div");
    card.className = `var-card${colorClass ? " " + colorClass : ""}`;

    const nameEl = document.createElement("span");
    nameEl.className = "var-name";
    nameEl.textContent = name;

    const valEl = document.createElement("span");
    valEl.className = "var-val";
    valEl.textContent = String(val);

    card.append(nameEl, valEl);
    varGrid.appendChild(card);
  });

  $("stepBack").disabled = frameIndex === 0;
  $("stepForward").disabled = frameIndex === maxStep;
}

/* ==========================================================================
   PLAYBACK & DATA CONTROLS
   ========================================================================== */
function setPlayButtonState(isPlaying) {
  const playBtn = $("play");
  playBtn.classList.toggle("playing", isPlaying);
  $("playIcon").innerHTML = isPlaying ? SVG_PAUSE : SVG_PLAY;
  $("playLabel").textContent = isPlaying ? "TẠM DỪNG" : "CHẠY MÔ PHỎNG";
}

function getStepDelayMs(frame) {
  const base = Math.max(60, Math.round(BASE_STEP_MS / speedMultiplier));
  if (frame && frame.swapping.length === 2) {
    return Math.max(180, Math.round((BASE_STEP_MS * 1.55) / speedMultiplier));
  }
  if (frame && frame.swapping.length === 1) {
    return Math.max(140, Math.round((BASE_STEP_MS * 1.25) / speedMultiplier));
  }
  return base;
}

/* ==========================================================================
   INTERACTIVE QUIZ MODE ENGINE (ALL 6 ALGORITHMS)
   ========================================================================== */
function clearQuizAdvanceTimer() {
  if (_quizAdvanceTimer) {
    clearTimeout(_quizAdvanceTimer);
    _quizAdvanceTimer = null;
  }
}

function formatIndicesLabel(indices) {
  return indices.map((idx) => `#${idx}`).join(" và ");
}

function clearActiveQuizCheckpoint(clearResume = true) {
  clearQuizAdvanceTimer();
  quizActiveCheckpoint = null;
  quizSelectedIndices = [];
  quizLockedResult = null;
  quizHintVisible = false;
  if (clearResume) quizResumeAfterAnswer = false;
}

function resetQuizAttemptStates(resetScore = false) {
  clearActiveQuizCheckpoint(true);
  quizCheckpoints.forEach((cp) => {
    cp.answered = false;
    cp.outcome = null;
  });
  if (resetScore) {
    quizStats = { correct: 0, wrong: 0, streak: 0 };
  }
}

function getUnansweredCheckpointAt(idx) {
  return quizCheckpoints.find((cp) => cp.frameIdx === idx && !cp.answered) || null;
}

function activateQuizCheckpoint(cp, wasPlaying = false) {
  clearQuizAdvanceTimer();
  quizActiveCheckpoint = cp;
  quizSelectedIndices = [];
  quizLockedResult = null;
  quizHintVisible = false;
  quizResumeAfterAnswer = Boolean(wasPlaying);
}

function syncQuizCheckpointForCurrentFrame(wasPlaying = false) {
  if (!quizModeEnabled) return false;
  const cp = getUnansweredCheckpointAt(frameIndex);
  if (cp) {
    if (quizActiveCheckpoint !== cp) {
      activateQuizCheckpoint(cp, wasPlaying);
    } else if (wasPlaying) {
      quizResumeAfterAnswer = true;
    }
    return true;
  }
  if (!quizActiveCheckpoint || quizActiveCheckpoint.frameIdx !== frameIndex || !quizLockedResult) {
    clearActiveQuizCheckpoint(true);
  }
  return false;
}

function syncQuizBarStates() {
  const barEls = $("bars")?.children;
  if (!barEls) return;
  const hasActive = Boolean(quizModeEnabled && quizActiveCheckpoint);
  const canPick = Boolean(hasActive && !quizLockedResult);
  const ansSet = new Set(hasActive ? quizActiveCheckpoint.answerIndices : []);
  const wrongPickSet = new Set(
    hasActive && quizLockedResult === "wrong"
      ? quizSelectedIndices.filter((idx) => !ansSet.has(idx))
      : []
  );

  for (let k = 0; k < barEls.length; k++) {
    const el = barEls[k];
    const barIdx = Number(el.dataset.index);
    const pickPos = canPick ? quizSelectedIndices.indexOf(barIdx) : -1;

    el.classList.toggle("quiz-targetable", canPick);
    el.classList.toggle("quiz-pick", pickPos >= 0);
    if (pickPos >= 0) {
      el.dataset.quizPick = String(pickPos + 1);
    } else {
      delete el.dataset.quizPick;
    }
    el.classList.toggle("quiz-correct", hasActive && Boolean(quizLockedResult) && ansSet.has(barIdx));
    el.classList.toggle("quiz-wrong", hasActive && quizLockedResult === "wrong" && wrongPickSet.has(barIdx));
  }
}

function syncQuizBanner() {
  const banner = $("quizBanner");
  if (!banner) return;
  if (!quizModeEnabled) {
    banner.classList.add("hidden");
    return;
  }

  banner.classList.remove("hidden");
  $("quizCorrect").textContent = String(quizStats.correct);
  $("quizWrong").textContent = String(quizStats.wrong);
  $("quizStreak").textContent = String(quizStats.streak);

  const total = quizCheckpoints.length;
  const hintBtn = $("quizHintBtn");
  const skipBtn = $("quizSkipBtn");
  const continueBtn = $("quizContinueBtn");
  const feedbackEl = $("quizFeedback");

  if (total === 0) {
    $("quizProgressLabel").textContent = "0 câu hỏi";
    $("quizPrompt").textContent =
      "Mảng hiện tại không có điểm dừng đặc trưng cho thuật toán này — hãy nhấn Ngẫu nhiên hoặc Đảo ngược để luyện tập.";
    hintBtn.disabled = true;
    skipBtn.disabled = true;
    continueBtn.classList.add("hidden");
    feedbackEl.classList.add("hidden");
    feedbackEl.className = "quiz-feedback hidden";
    return;
  }

  if (quizActiveCheckpoint) {
    const qNumber = quizCheckpoints.indexOf(quizActiveCheckpoint) + 1;
    $("quizProgressLabel").textContent = `Câu ${qNumber}/${total}`;
    $("quizPrompt").textContent = quizActiveCheckpoint.prompt;

    if (quizLockedResult === "correct") {
      feedbackEl.textContent = `Chính xác! ${quizActiveCheckpoint.explanation}`;
      feedbackEl.className = "quiz-feedback is-correct";
      hintBtn.disabled = true;
      skipBtn.disabled = true;
      continueBtn.classList.remove("hidden");
    } else if (quizLockedResult === "wrong") {
      feedbackEl.textContent = `Chưa đúng! Đáp án đúng là ${formatIndicesLabel(
        quizActiveCheckpoint.answerIndices
      )}. ${quizActiveCheckpoint.explanation}`;
      feedbackEl.className = "quiz-feedback is-wrong";
      hintBtn.disabled = true;
      skipBtn.disabled = true;
      continueBtn.classList.remove("hidden");
    } else if (quizHintVisible) {
      feedbackEl.textContent = `Gợi ý: ${quizActiveCheckpoint.hint}`;
      feedbackEl.className = "quiz-feedback is-hint";
      hintBtn.disabled = true;
      skipBtn.disabled = false;
      continueBtn.classList.add("hidden");
    } else if (quizActiveCheckpoint.requiredCount === 2 && quizSelectedIndices.length === 1) {
      feedbackEl.textContent = `Đã chọn thanh đầu tiên (#${quizSelectedIndices[0]}). Hãy chọn thêm 1 thanh nữa (nhấp lại thanh #${quizSelectedIndices[0]} để bỏ chọn).`;
      feedbackEl.className = "quiz-feedback is-hint";
      hintBtn.disabled = false;
      skipBtn.disabled = false;
      continueBtn.classList.add("hidden");
    } else {
      feedbackEl.className = "quiz-feedback hidden";
      feedbackEl.textContent = "";
      hintBtn.disabled = false;
      skipBtn.disabled = false;
      continueBtn.classList.add("hidden");
    }
    return;
  }

  const answeredCount = quizCheckpoints.filter((cp) => cp.answered).length;
  $("quizProgressLabel").textContent =
    answeredCount >= total ? `Hoàn tất ${total}/${total} câu` : `Đã qua ${answeredCount}/${total} câu`;
  $("quizPrompt").textContent =
    answeredCount >= total
      ? "Đã hoàn thành toàn bộ câu hỏi của lượt này! Nhấn Chạy để xem hết mô phỏng hoặc Đặt lại / đổi mảng để thi tiếp."
      : "Nhấn Chạy (▶) hoặc Tiến (→) để đến điểm dừng trắc nghiệm tiếp theo.";
  hintBtn.disabled = true;
  skipBtn.disabled = true;
  continueBtn.classList.add("hidden");
  feedbackEl.className = "quiz-feedback hidden";
  feedbackEl.textContent = "";
}

function handleQuizBarClick(clickedIdx) {
  if (!quizModeEnabled || !quizActiveCheckpoint || quizLockedResult) return;
  const cp = quizActiveCheckpoint;

  if (cp.requiredCount > 1 && quizSelectedIndices.includes(clickedIdx)) {
    quizSelectedIndices = quizSelectedIndices.filter((idx) => idx !== clickedIdx);
    syncQuizBarStates();
    syncQuizBanner();
    return;
  }

  quizSelectedIndices.push(clickedIdx);
  if (quizSelectedIndices.length < cp.requiredCount) {
    syncQuizBarStates();
    syncQuizBanner();
    return;
  }

  const isCorrect = isQuizSelectionCorrect(cp, quizSelectedIndices, frames);
  cp.answered = true;
  cp.outcome = isCorrect ? "correct" : "wrong";
  quizLockedResult = isCorrect ? "correct" : "wrong";

  if (isCorrect) {
    quizStats.correct++;
    quizStats.streak++;
    syncQuizBarStates();
    syncQuizBanner();
    clearQuizAdvanceTimer();
    _quizAdvanceTimer = setTimeout(() => {
      continueAfterQuizResult(true);
    }, 700);
  } else {
    quizStats.wrong++;
    quizStats.streak = 0;
    syncQuizBarStates();
    syncQuizBanner();
  }
}

function showQuizHint() {
  if (!quizModeEnabled || !quizActiveCheckpoint || quizLockedResult) return;
  quizHintVisible = true;
  syncQuizBanner();
}

function skipQuizQuestion() {
  if (!quizModeEnabled || !quizActiveCheckpoint || quizLockedResult) return;
  quizActiveCheckpoint.answered = true;
  quizActiveCheckpoint.outcome = "skipped";
  const shouldPlay = quizResumeAfterAnswer;
  clearActiveQuizCheckpoint(true);
  if (frameIndex < frames.length - 1) {
    frameIndex++;
  }
  const nextCheckpointHit = syncQuizCheckpointForCurrentFrame(shouldPlay);
  render();
  if (!nextCheckpointHit && shouldPlay && frameIndex < frames.length - 1) {
    play();
  }
}

function continueAfterQuizResult(allowResumePlay = true) {
  clearQuizAdvanceTimer();
  if (!quizModeEnabled) return;
  const shouldPlay = allowResumePlay && quizResumeAfterAnswer;
  clearActiveQuizCheckpoint(true);
  if (frameIndex < frames.length - 1) {
    frameIndex++;
  }
  const nextCheckpointHit = syncQuizCheckpointForCurrentFrame(shouldPlay);
  render();
  if (!nextCheckpointHit && shouldPlay && frameIndex < frames.length - 1) {
    play();
  }
}

function toggleQuizMode(forceState) {
  const nextState = typeof forceState === "boolean" ? forceState : !quizModeEnabled;
  clearQuizAdvanceTimer();
  quizModeEnabled = nextState;

  const btn = $("quizModeBtn");
  if (btn) {
    btn.classList.toggle("quiz-active", quizModeEnabled);
    btn.setAttribute("aria-pressed", String(quizModeEnabled));
  }

  if (quizModeEnabled) {
    stopTimer();
    quizCheckpoints = buildQuizCheckpoints(frames, currentAlgorithm);
    resetQuizAttemptStates(true);
    const hasRemainingHereOrAhead = quizCheckpoints.some((cp) => !cp.answered && cp.frameIdx >= frameIndex);
    if (frameIndex >= frames.length - 1 || !hasRemainingHereOrAhead) {
      frameIndex = 0;
      resetSimClock();
    }
    syncQuizCheckpointForCurrentFrame(false);
    render();
    showToast(
      quizCheckpoints.length > 0
        ? `Đã bật Trắc nghiệm tại chỗ (${quizCheckpoints.length} câu hỏi). Nhấp trực tiếp lên các thanh để trả lời!`
        : "Đã bật Trắc nghiệm tại chỗ (mảng hiện tại chưa có điểm dừng để hỏi).",
      "info"
    );
  } else {
    clearActiveQuizCheckpoint(true);
    render();
    showToast("Đã tắt chế độ Trắc nghiệm tương tác.", "info");
  }
}

function stopTimer() {
  if (timer) {
    clearTimeout(timer);
    timer = null;
  }
  pauseSimClock();
  clearRobotSwapOverlay();
  setPlayButtonState(false);
}

function resetSimulation() {
  stopTimer();
  clearQuizAdvanceTimer();
  resetSimClock();
  frameIndex = 0;
  if (quizModeEnabled) {
    resetQuizAttemptStates(false);
    syncQuizCheckpointForCurrentFrame(false);
  }
  render();
}

function prepare() {
  stopTimer();
  clearQuizAdvanceTimer();
  resetSimClock();
  finalTimeMs = null;
  searchCostBreakdown = null;
  try {
    original = parseArray();
    const clampedSize = Math.min(40, Math.max(5, original.length));
    $("arraySize").value = String(clampedSize);
    $("arraySizeValue").textContent = String(original.length);

    currentAlgorithm = $("algorithm").value;
    const cat = $("category").value;
    const info = algorithmInfo[currentAlgorithm];

    $("activeAlgoBadge").textContent = info.badge;
    $("algorithmDescription").textContent = info.desc;
    $("timeComplexity").textContent = info.time;
    $("spaceComplexity").textContent = info.space;

    renderCodePanel(currentAlgorithm);

    const target = Number($("targetInput").value);
    frames =
      cat === "sort"
        ? buildSortFrames(original, currentAlgorithm)
        : buildSearchFrames(original, currentAlgorithm, target);

    if (cat === "sort") {
      searchCostBreakdown = null;
      finalTimeMs = measureSortRuntime(original, currentAlgorithm);
    } else {
      searchCostBreakdown = measureSearchBreakdown(original, currentAlgorithm, target);
      finalTimeMs = searchCostBreakdown.searchMs;
    }
    frameIndex = 0;
    quizCheckpoints = buildQuizCheckpoints(frames, currentAlgorithm);
    resetQuizAttemptStates(false);
    syncQuizCheckpointForCurrentFrame(false);
    render();
  } catch (err) {
    showToast(err.message, "error");
  }
}

function next() {
  if (quizModeEnabled && quizLockedResult) {
    continueAfterQuizResult(false);
    return;
  }
  if (frameIndex < frames.length - 1) {
    frameIndex++;
    syncQuizCheckpointForCurrentFrame(false);
    render();
  }
  if (frameIndex >= frames.length - 1) {
    stopTimer();
    render();
  }
}

function nextTick() {
  if (!timer) return;
  if (frameIndex < frames.length - 1) {
    frameIndex++;
    if (quizModeEnabled) {
      const cp = getUnansweredCheckpointAt(frameIndex);
      if (cp) {
        stopTimer();
        activateQuizCheckpoint(cp, true);
        render();
        return;
      }
      syncQuizCheckpointForCurrentFrame(true);
    }
    render();
  }
  if (frameIndex >= frames.length - 1) {
    stopTimer();
    render();
    return;
  }
  const delay = getStepDelayMs(frames[frameIndex]);
  timer = setTimeout(nextTick, delay);
}

function play() {
  if (timer) {
    stopTimer();
    render();
    return;
  }
  if (quizModeEnabled) {
    if (quizLockedResult) {
      continueAfterQuizResult(true);
      return;
    }
    if (quizActiveCheckpoint && !quizActiveCheckpoint.answered) {
      quizResumeAfterAnswer = true;
      showToast("Hãy chọn thanh trên sân khấu để trả lời (hoặc nhấn Bỏ qua).", "info");
      syncQuizBanner();
      return;
    }
  }
  if (frameIndex >= frames.length - 1) {
    resetSimClock();
    frameIndex = 0;
    if (quizModeEnabled) {
      resetQuizAttemptStates(false);
      if (syncQuizCheckpointForCurrentFrame(true)) {
        render();
        return;
      }
    }
  }
  setPlayButtonState(true);
  startSimClock();
  const delay = getStepDelayMs(frames[frameIndex]);
  timer = setTimeout(nextTick, delay);
  render();
}

function populateAlgorithmSelect(cat) {
  const select = $("algorithm");
  select.innerHTML = "";
  getCategoryAlgoKeys(cat).forEach((key) => {
    const o = document.createElement("option");
    o.value = key;
    o.textContent = algorithmInfo[key].name;
    select.appendChild(o);
  });
  $("targetWrap").classList.toggle("hidden", cat !== "search");
}

function updateCategory() {
  populateAlgorithmSelect($("category").value);
  prepare();
}

function applyGeneratedArray(values, msg) {
  $("arrayInput").value = values.join(", ");
  if ($("category").value === "search") {
    $("targetInput").value = String(values[Math.floor(Math.random() * values.length)]);
  }
  prepare();
  if (msg) showToast(msg, "info");
}

function randomize() {
  const n = Number($("arraySize").value) || 8;
  const values = Array.from({ length: n }, () => 6 + Math.floor(Math.random() * 90));
  applyGeneratedArray(values);
}

function makeReversed() {
  const n = Number($("arraySize").value) || 8;
  const values = Array.from({ length: n }, (_, i) => Math.round(92 - (i * 80) / Math.max(n - 1, 1)));
  applyGeneratedArray(values, "Đã tạo mảng giảm dần (trường hợp xấu).");
}

function makeNearlySorted() {
  const n = Number($("arraySize").value) || 8;
  const values = Array.from({ length: n }, (_, i) => Math.round(10 + (i * 82) / Math.max(n - 1, 1)));
  const swaps = Math.max(1, Math.floor(n / 4));
  for (let s = 0; s < swaps; s++) {
    const idx = Math.floor(Math.random() * (n - 1));
    [values[idx], values[idx + 1]] = [values[idx + 1], values[idx]];
  }
  applyGeneratedArray(values, "Đã tạo mảng gần như có thứ tự.");
}

/* ==========================================================================
   BENCHMARK MODAL (SO SÁNH 4 THUẬT TOÁN SẮP XẾP)
   ========================================================================== */
function setCompareLoadingState(loading) {
  const btn = $("compare");
  const label = $("compareBtnLabel");
  const wrap = $("compareResults");
  _isComparing = loading;
  if (btn) {
    btn.disabled = loading;
    btn.classList.toggle("is-measuring", loading);
  }
  if (label) {
    label.textContent = loading ? "Đang đo hiệu năng..." : "Chạy đo lại trên mảng hiện tại";
  }
  if (wrap) {
    wrap.classList.toggle("is-measuring", loading);
  }
}

function renderSearchComparisonTable(input, target) {
  const algos = ["linear", "binary"];
  const inputIsSorted = isSortedAscending(input);
  const rows = algos.map((algo) => {
    const f = buildSearchFrames(input, algo, target);
    const last = f[f.length - 1];
    const breakdown = measureSearchBreakdown(input, algo, target);
    const found = last.found || [];
    let posLabel = "Không thấy (−1)";
    if (found.length > 0) {
      const sortedStr = found.map((idx) => `#${idx}`).join(", ");
      if (algo === "binary" && last.origIndices) {
        const origStr = found
          .map((idx) => last.origIndices[idx])
          .sort((a, b) => a - b)
          .map((idx) => `#${idx}`)
          .join(", ");
        posLabel = `Sắp: ${sortedStr} | Gốc: ${origStr}`;
      } else {
        posLabel = `Gốc: ${sortedStr}`;
      }
    }
    return {
      algo,
      name: algorithmInfo[algo].name,
      comparisons: last.comparisons,
      sortMs: breakdown.sortMs,
      searchMs: breakdown.searchMs,
      totalMs: breakdown.totalMs,
      wasPreSorted: breakdown.wasPreSorted,
      posLabel
    };
  });

  const maxCmp = Math.max(...rows.map((r) => r.comparisons), 1);
  const minCmp = Math.min(...rows.map((r) => r.comparisons));
  const minSearch = Math.min(...rows.map((r) => r.searchMs));

  compareRunCount++;
  const previewVals = input.slice(0, 6).join(", ") + (input.length > 6 ? ", …" : "");
  const timeStamp = new Date().toLocaleTimeString("vi-VN", { hour12: false });
  if ($("compareModalTitle")) {
    $("compareModalTitle").textContent = "So sánh hiệu năng 2 thuật toán tìm kiếm";
  }
  if ($("compareModalDesc")) {
    $("compareModalDesc").textContent =
      "Tách riêng chi phí tiền xử lý sắp xếp O(n log n) và thời gian tìm kiếm thuần — phân biệt chỉ số sau sắp xếp & chỉ số gốc";
  }
  if ($("compareMeta")) {
    $("compareMeta").innerHTML = `
      <span class="compare-meta-pill">Mảng: <strong>n = ${input.length}</strong> [${previewVals}] · ${inputIsSorted ? "Đã tăng dần" : "Chưa sắp xếp"}</span>
      <span class="compare-meta-pill">Tìm: <strong>${target}</strong> · Lần đo <strong>#${compareRunCount}</strong> · ${timeStamp}</span>
    `;
  }

  const wrap = $("compareResults");
  wrap.classList.remove("refreshed");
  wrap.innerHTML = `
    <table class="result-table">
      <thead>
        <tr>
          <th>THUẬT TOÁN</th>
          <th class="num-col">SO SÁNH</th>
          <th class="num-col">SẮP XẾP TRƯỚC</th>
          <th class="num-col">TÌM THUẦN</th>
          <th class="num-col">TỔNG (1 LẦN)</th>
          <th>VỊ TRÍ TÌM THẤY</th>
        </tr>
      </thead>
      <tbody>
        ${rows
          .map((r) => {
            const cmpPct = Math.round((r.comparisons / maxCmp) * 100);
            const isBestCmp = r.comparisons === minCmp;
            const isFastestPure = Math.abs(r.searchMs - minSearch) < 1e-9;
            return `
            <tr class="${isBestCmp ? "best-ops-row" : ""}">
              <td>
                <div class="algo-cell">
                  <span>${r.name}</span>
                  ${isBestCmp ? '<span class="best-chip">Ít so sánh hơn</span>' : ""}
                </div>
              </td>
              <td class="num-col">
                <div class="cell-metric">
                  <span>${r.comparisons}</span>
                  <div class="mini-bar-bg"><div class="mini-bar-fill" style="width:${cmpPct}%"></div></div>
                </div>
              </td>
              <td class="num-col ${r.wasPreSorted ? "text-orange" : ""}">${r.wasPreSorted ? formatAlgoTimeMs(r.sortMs) : "0 µs"}</td>
              <td class="num-col ${isFastestPure ? "text-emerald" : ""}">${formatAlgoTimeMs(r.searchMs)}</td>
              <td class="num-col"><strong>${formatAlgoTimeMs(r.totalMs)}</strong></td>
              <td class="pos-col">${r.posLabel}</td>
            </tr>`;
          })
          .join("")}
      </tbody>
    </table>`;
  void wrap.offsetWidth;
  wrap.classList.add("refreshed");
}

function renderComparisonTable(input) {
  if ($("category")?.value === "search") {
    const targetVal = Number($("targetInput")?.value);
    renderSearchComparisonTable(input, Number.isFinite(targetVal) ? targetVal : input[0]);
    return;
  }
  if ($("compareModalTitle")) {
    $("compareModalTitle").textContent = "So sánh hiệu năng 4 thuật toán sắp xếp";
  }
  if ($("compareModalDesc")) {
    $("compareModalDesc").textContent = "Chạy thực tế trên cùng ma trận dữ liệu hiện tại trong trình duyệt";
  }
  const algos = ["bubble", "selection", "insertion", "quick"];
  const rows = algos.map((algo) => {
    const f = buildSortFrames(input, algo);
    const elapsed = measureSortRuntime(input, algo, 3, 8);
    const last = f[f.length - 1];
    const totalOps = last.comparisons + last.moves;
    return {
      algo,
      name: algorithmInfo[algo].name,
      comparisons: last.comparisons,
      moves: last.moves,
      totalOps,
      time: elapsed
    };
  });

  const maxCmp = Math.max(...rows.map((r) => r.comparisons), 1);
  const maxMoves = Math.max(...rows.map((r) => r.moves), 1);
  const minTotalOps = Math.min(...rows.map((r) => r.totalOps));
  const minTime = Math.min(...rows.map((r) => r.time));

  compareRunCount++;
  const previewVals = input.slice(0, 6).join(", ") + (input.length > 6 ? ", …" : "");
  const timeStamp = new Date().toLocaleTimeString("vi-VN", { hour12: false });
  if ($("compareMeta")) {
    $("compareMeta").innerHTML = `
      <span class="compare-meta-pill">Mảng: <strong>n = ${input.length}</strong> [${previewVals}]</span>
      <span class="compare-meta-pill">Lần đo <strong>#${compareRunCount}</strong> · ${timeStamp}</span>
    `;
  }

  const wrap = $("compareResults");
  wrap.classList.remove("refreshed");
  wrap.innerHTML = `
    <table class="result-table">
      <thead>
        <tr>
          <th>THUẬT TOÁN</th>
          <th class="num-col">SO SÁNH</th>
          <th class="num-col">HOÁN ĐỔI / DỊCH</th>
          <th class="num-col">TỔNG THAO TÁC</th>
          <th class="num-col">THỜI GIAN</th>
        </tr>
      </thead>
      <tbody>
        ${rows
          .map((r) => {
            const cmpPct = Math.round((r.comparisons / maxCmp) * 100);
            const movePct = Math.round((r.moves / maxMoves) * 100);
            const isBestOps = r.totalOps === minTotalOps;
            const isFastest = Math.abs(r.time - minTime) < 1e-9;
            return `
            <tr class="${isBestOps ? "best-ops-row" : ""}">
              <td>
                <div class="algo-cell">
                  <span>${r.name}</span>
                  ${isBestOps ? '<span class="best-chip">Tối ưu thao tác</span>' : ""}
                </div>
              </td>
              <td class="num-col">
                <div class="cell-metric">
                  <span>${r.comparisons}</span>
                  <div class="mini-bar-bg"><div class="mini-bar-fill" style="width:${cmpPct}%"></div></div>
                </div>
              </td>
              <td class="num-col">
                <div class="cell-metric">
                  <span>${r.moves}</span>
                  <div class="mini-bar-bg"><div class="mini-bar-fill moves" style="width:${movePct}%"></div></div>
                </div>
              </td>
              <td class="num-col"><strong>${r.totalOps}</strong></td>
              <td class="num-col ${isFastest ? "text-emerald" : ""}">${formatAlgoTimeMs(r.time)}</td>
            </tr>`;
          })
          .join("")}
      </tbody>
    </table>`;
  void wrap.offsetWidth;
  wrap.classList.add("refreshed");
}

function runComparison(options = {}) {
  const { asyncFeedback = false } = options;
  if (_isComparing) return;

  let input;
  try {
    input = parseArray();
  } catch (err) {
    setCompareLoadingState(false);
    if ($("compareResults")) {
      $("compareResults").innerHTML = `<div class="compare-error">${err.message}</div>`;
    }
    showToast(err.message, "error");
    return;
  }

  if (!asyncFeedback) {
    renderComparisonTable(input);
    return;
  }

  const serial = ++_compareSerial;
  setCompareLoadingState(true);
  requestAnimationFrame(() => {
    setTimeout(() => {
      if (serial !== _compareSerial) return;
      try {
        const freshInput = parseArray();
        renderComparisonTable(freshInput);
        showToast(`Đã đo lại hiệu năng lần #${compareRunCount} trên mảng ${freshInput.length} phần tử.`, "info");
      } catch (err) {
        if ($("compareResults")) {
          $("compareResults").innerHTML = `<div class="compare-error">${err.message}</div>`;
        }
        showToast(err.message, "error");
      } finally {
        setCompareLoadingState(false);
      }
    }, 45);
  });
}

function toggleCompareModal(show) {
  const modal = $("compareModal");
  modal.classList.toggle("hidden", !show);
  if (show) {
    runComparison({ asyncFeedback: false });
    $("closeCompareBtn").focus();
  } else {
    _compareSerial++;
    setCompareLoadingState(false);
  }
}

/* ==========================================================================
   CANVAS INTERACTIONS (ZOOM, TOOLTIP INSPECTOR, CLICK-TO-TARGET)
   ========================================================================== */
function setZoom(nextZoom) {
  zoomLevel = Math.min(1.25, Math.max(0.75, Number(nextZoom.toFixed(2))));
  $("barsStage").style.transform = `scale(${zoomLevel})`;
  $("zoomReset").textContent = `${Math.round(zoomLevel * 100)}%`;
  $("stageZoomHint").textContent = `KHUNG HÌNH // ${Math.round(zoomLevel * 100)}%`;
}

$("bars").addEventListener("mouseover", (e) => {
  const bar = e.target.closest(".bar");
  if (!bar) return;
  const hasOrig = bar.dataset.origIndex !== undefined && bar.dataset.origIndex !== "";
  if ($("ttIndexLabel")) {
    $("ttIndexLabel").textContent = hasOrig ? "CHỈ SỐ (ĐÃ SẮP)" : "CHỈ SỐ";
  }
  $("ttIndex").textContent = `#${bar.dataset.index}`;
  if ($("ttOrigRow") && $("ttOrigIndex")) {
    $("ttOrigRow").classList.toggle("hidden", !hasOrig);
    if (hasOrig) {
      $("ttOrigIndex").textContent = `#${bar.dataset.origIndex}`;
    }
  }
  $("ttValue").textContent = bar.dataset.value;
  $("ttState").textContent = bar.dataset.state;
  $("nodeTooltip").classList.remove("hidden");
});

$("bars").addEventListener("mouseleave", () => {
  $("nodeTooltip").classList.add("hidden");
});

$("bars").addEventListener("click", (e) => {
  const bar = e.target.closest(".bar");
  if (!bar) return;
  if (quizModeEnabled && quizActiveCheckpoint) {
    handleQuizBarClick(Number(bar.dataset.index));
    return;
  }
  if ($("category").value !== "search") return;
  $("targetInput").value = bar.dataset.value;
  prepare();
  showToast(`Đã chọn giá trị tìm kiếm: ${bar.dataset.value}`, "info");
});

/* ==========================================================================
   EVENT LISTENERS & KEYBOARD SHORTCUTS
   ========================================================================== */
$("category").addEventListener("change", updateCategory);
$("algorithm").addEventListener("change", prepare);
$("applyArray").addEventListener("click", prepare);
$("randomArray").addEventListener("click", randomize);
$("reverseArray").addEventListener("click", makeReversed);
$("nearlySortedArray").addEventListener("click", makeNearlySorted);
$("arraySize").addEventListener("input", () => {
  $("arraySizeValue").textContent = $("arraySize").value;
});
$("arraySize").addEventListener("change", randomize);
$("targetInput").addEventListener("change", prepare);

$("stepBack").addEventListener("click", () => {
  stopTimer();
  clearQuizAdvanceTimer();
  frameIndex = Math.max(0, frameIndex - 1);
  if (quizModeEnabled) {
    clearActiveQuizCheckpoint(true);
    syncQuizCheckpointForCurrentFrame(false);
  }
  render();
});

$("stepForward").addEventListener("click", () => {
  stopTimer();
  next();
});

$("play").addEventListener("click", play);

$("reset").addEventListener("click", resetSimulation);

$("timelineSlider").addEventListener("input", (e) => {
  stopTimer();
  clearQuizAdvanceTimer();
  frameIndex = Number(e.target.value);
  if (frameIndex === 0) resetSimClock();
  if (quizModeEnabled) {
    clearActiveQuizCheckpoint(true);
    syncQuizCheckpointForCurrentFrame(false);
  }
  render();
});

$("quizModeBtn").addEventListener("click", () => toggleQuizMode());
$("quizHintBtn").addEventListener("click", showQuizHint);
$("quizSkipBtn").addEventListener("click", skipQuizQuestion);
$("quizContinueBtn").addEventListener("click", () => continueAfterQuizResult(true));

function setActiveSpeed(nextSpeed) {
  const targetBtn = [...document.querySelectorAll(".speed-pill")].find(
    (p) => Number(p.dataset.speed) === nextSpeed
  );
  if (!targetBtn) return false;
  document.querySelectorAll(".speed-pill").forEach((p) => p.classList.remove("active"));
  targetBtn.classList.add("active");
  speedMultiplier = Number(targetBtn.dataset.speed);
  return true;
}

document.querySelectorAll(".speed-pill").forEach((pill) => {
  pill.addEventListener("click", (e) => {
    setActiveSpeed(Number(e.currentTarget.dataset.speed));
    if (timer) {
      stopTimer();
      play();
    }
  });
});

$("zoomIn").addEventListener("click", () => setZoom(zoomLevel + 0.1));
$("zoomOut").addEventListener("click", () => setZoom(zoomLevel - 0.1));
$("zoomReset").addEventListener("click", () => setZoom(1));

/* ==========================================================================
   THEME TOGGLE (DARK / LIGHT MODE)
   ========================================================================== */
function getCurrentTheme() {
  return document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
}

function applyTheme(theme) {
  const isLight = theme === "light";
  document.documentElement.setAttribute("data-theme", theme);
  const btn = $("themeToggle");
  if (btn) {
    btn.setAttribute("aria-pressed", String(isLight));
    btn.setAttribute("aria-label", isLight ? "Chuyển sang giao diện tối" : "Chuyển sang giao diện sáng");
  }
  if ($("themeIcon")) $("themeIcon").innerHTML = isLight ? SVG_MOON : SVG_SUN;
  if ($("themeLabel")) $("themeLabel").textContent = isLight ? "Tối" : "Sáng";
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch (e) {}
}

$("themeToggle").addEventListener("click", () => {
  applyTheme(getCurrentTheme() === "light" ? "dark" : "light");
});

$("openCompareBtn").addEventListener("click", () => toggleCompareModal(true));
$("closeCompareBtn").addEventListener("click", () => toggleCompareModal(false));
$("compareBackdrop").addEventListener("click", () => toggleCompareModal(false));
$("compare").addEventListener("click", () => runComparison({ asyncFeedback: true }));

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !$("compareModal").classList.contains("hidden")) {
    toggleCompareModal(false);
    return;
  }

  const tag = document.activeElement?.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

  if (e.code === "Space") {
    e.preventDefault();
    play();
  } else if (e.code === "ArrowRight") {
    e.preventDefault();
    stopTimer();
    next();
  } else if (e.code === "ArrowLeft") {
    e.preventDefault();
    stopTimer();
    clearQuizAdvanceTimer();
    frameIndex = Math.max(0, frameIndex - 1);
    if (quizModeEnabled) {
      clearActiveQuizCheckpoint(true);
      syncQuizCheckpointForCurrentFrame(false);
    }
    render();
  } else if (e.key === "r" || e.key === "R") {
    e.preventDefault();
    resetSimulation();
  } else if (e.key === "q" || e.key === "Q") {
    e.preventDefault();
    toggleQuizMode();
  } else if (e.key === "t" || e.key === "T") {
    e.preventDefault();
    applyTheme(getCurrentTheme() === "light" ? "dark" : "light");
  }
});

/* ==========================================================================
   ROBOT ARM SWAP ANIMATION ENGINE (DUAL GANTRY PICK-LIFT-SWAP)
   ========================================================================== */

function shouldAnimateRobotArms() {
  return typeof Element !== "undefined" && typeof Element.prototype.animate === "function";
}

function isMutualSwapFrame(frame, prevFrame) {
  if (!frame || frame.swapping.length !== 2 || !prevFrame) return false;
  const [i, j] = frame.swapping;
  return prevFrame.a[i] === frame.a[j] && prevFrame.a[j] === frame.a[i];
}

function clearRobotSwapOverlay() {
  if (_robotSwapTimer) {
    clearTimeout(_robotSwapTimer);
    _robotSwapTimer = null;
  }
  if (_robotActiveAnimations.length > 0) {
    _robotActiveAnimations.forEach((anim) => {
      try {
        anim.cancel();
      } catch (e) {}
    });
    _robotActiveAnimations = [];
  }
  document.querySelectorAll("#bars .bar.robot-lifted").forEach((bar) => {
    bar.classList.remove("robot-lifted");
  });
  const overlay = $("robotArmOverlay");
  if (overlay) overlay.innerHTML = "";
}

function createShuttleSVG() {
  return `
<svg width="100%" height="16" viewBox="0 0 36 16" fill="none" aria-hidden="true">
  <rect x="2" y="1" width="32" height="11" rx="3" fill="var(--bg-obsidian-deep)" stroke="var(--arm-accent)" stroke-width="1.6"/>
  <circle cx="9" cy="6.5" r="2.2" fill="var(--arm-accent)"/>
  <circle cx="27" cy="6.5" r="2.2" fill="var(--arm-accent)"/>
  <rect x="14" y="4.5" width="8" height="4" rx="1.5" fill="var(--arm-accent)"/>
  <rect x="13" y="12" width="10" height="4" rx="1" fill="var(--arm-accent)" fill-opacity="0.9"/>
</svg>`;
}

function createServoHubSVG() {
  return `
<svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
  <circle cx="9" cy="9" r="7.2" fill="var(--bg-obsidian-deep)" stroke="var(--arm-accent)" stroke-width="2"/>
  <circle cx="9" cy="9" r="3" fill="var(--arm-accent)"/>
</svg>`;
}

function createClawFingerSVG(side) {
  const path = side === "left" ? "M5 2 L2 8 L7.5 14" : "M5 2 L8 8 L2.5 14";
  const tipX = side === "left" ? "7.5" : "2.5";
  return `
<svg width="10" height="16" viewBox="0 0 10 16" fill="none" aria-hidden="true">
  <path d="${path}" stroke="var(--arm-accent)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="5" cy="2.2" r="1.8" fill="var(--arm-accent)"/>
  <circle cx="${tipX}" cy="13.8" r="1.6" fill="#FFFFFF" fill-opacity="0.92"/>
</svg>`;
}

/**
 * Builds and animates a single gantry robot arm + held bar clone.
 */
function animateRobotUnit({
  overlay,
  tone,
  fromX,
  toX,
  barWidth,
  barHeight,
  floorY,
  railY,
  value,
  liftPx,
  arcBias,
  zIndex,
  dur,
  dropOnly = false
}) {
  const railBottom = railY + 9;
  const shuttleTop = Math.max(0, railY - 5);
  const wristH = 12;
  const minWristTipY = railBottom + wristH + 6;
  const restTop = floorY - barHeight;
  const shuttleW = Math.max(24, Math.min(36, barWidth + 10));
  const clawSpan = Math.max(18, Math.min(barWidth + 6, 68));

  const liftedY = Math.max(minWristTipY, restTop - liftPx);
  const midPeakY = Math.max(minWristTipY, Math.min(floorY - barHeight - 8, restTop - liftPx - arcBias));
  const startArmY = Math.min(restTop, railBottom + 20);
  const midX = (fromX + toX) / 2;

  const unitClass = tone === "orange" ? "robot-unit-orange" : "robot-unit-teal";

  const shuttle = document.createElement("div");
  shuttle.className = `robot-shuttle ${unitClass}`;
  shuttle.style.width = `${shuttleW}px`;
  shuttle.style.top = `${shuttleTop}px`;
  shuttle.style.zIndex = String(zIndex + 2);
  shuttle.innerHTML = createShuttleSVG();

  const piston = document.createElement("div");
  piston.className = `robot-piston ${unitClass}`;
  piston.style.top = `${railBottom}px`;
  piston.style.zIndex = String(zIndex + 1);

  const wrist = document.createElement("div");
  wrist.className = `robot-wrist ${unitClass}`;
  wrist.style.width = `${clawSpan}px`;
  wrist.style.zIndex = String(zIndex + 3);
  wrist.innerHTML = `
    <div class="robot-claw-crossbar"></div>
    <div class="robot-servo-hub">${createServoHubSVG()}</div>
    <div class="robot-claw-finger robot-claw-finger--left">${createClawFingerSVG("left")}</div>
    <div class="robot-claw-finger robot-claw-finger--right">${createClawFingerSVG("right")}</div>
    <div class="robot-grip-spark"></div>
  `;

  const cargoBar = document.createElement("div");
  cargoBar.className = `robot-cargo-bar ${unitClass}${barHeight < 34 ? " compact-bar" : ""}`;
  cargoBar.style.width = `${barWidth}px`;
  cargoBar.style.height = `${barHeight}px`;
  cargoBar.style.zIndex = String(zIndex);

  const cargoVal = document.createElement("span");
  cargoVal.className = "robot-cargo-val";
  cargoVal.textContent = String(value);
  cargoBar.appendChild(cargoVal);

  overlay.append(cargoBar, piston, shuttle, wrist);

  const fingerL = wrist.querySelector(".robot-claw-finger--left");
  const fingerR = wrist.querySelector(".robot-claw-finger--right");
  const spark = wrist.querySelector(".robot-grip-spark");

  const track = (el, keyframes, opts = {}) => {
    const anim = el.animate(keyframes, { duration: dur, fill: "forwards", ...opts });
    _robotActiveAnimations.push(anim);
    return anim;
  };

  const pistonHeight = (wristTipY) => Math.max(4, wristTipY - wristH + 2 - railBottom);

  if (dropOnly) {
    const steps = [
      { o: 0.0, x: toX, wy: liftedY, by: liftedY, op: 0.2, open: 0 },
      { o: 0.14, x: toX, wy: liftedY, by: liftedY, op: 1, open: 0 },
      { o: 0.62, x: toX, wy: restTop, by: restTop, op: 1, open: 0 },
      { o: 0.78, x: toX, wy: restTop - 4, by: restTop, op: 1, open: 24 },
      { o: 1.0, x: toX, wy: startArmY, by: restTop, op: 0, open: 24 }
    ];

    track(
      shuttle,
      steps.map((s) => ({ offset: s.o, transform: `translateX(${s.x - shuttleW / 2}px)`, opacity: s.op }))
    );
    track(
      piston,
      steps.map((s) => ({
        offset: s.o,
        transform: `translateX(${s.x - 3}px)`,
        height: `${pistonHeight(s.wy)}px`,
        opacity: s.op
      }))
    );
    track(
      wrist,
      steps.map((s) => ({
        offset: s.o,
        transform: `translate(${s.x - clawSpan / 2}px, ${s.wy - wristH}px)`,
        opacity: s.op
      }))
    );
    track(
      fingerL,
      steps.map((s) => ({ offset: s.o, transform: `rotate(${s.open}deg)` }))
    );
    track(
      fingerR,
      steps.map((s) => ({ offset: s.o, transform: `rotate(${-s.open}deg)` }))
    );
    track(
      cargoBar,
      steps.map((s) => ({
        offset: s.o,
        transform: `translate(${s.x - barWidth / 2}px, ${s.by}px)`
      }))
    );
    return;
  }

  // Full 6-phase mechanical pick -> clamp -> lift -> cross-swap -> lower -> release
  const timeline = [
    { o: 0.0, x: fromX, wy: startArmY, by: restTop, op: 0.15, open: 25, ease: "cubic-bezier(0.22, 1, 0.36, 1)" },
    { o: 0.16, x: fromX, wy: restTop, by: restTop, op: 1, open: 22, ease: "ease-out" },
    { o: 0.23, x: fromX, wy: restTop, by: restTop, op: 1, open: 0, ease: "cubic-bezier(0.33, 1, 0.68, 1)" },
    { o: 0.38, x: fromX, wy: liftedY, by: liftedY, op: 1, open: 0, ease: "ease-in-out" },
    { o: 0.54, x: midX, wy: midPeakY, by: midPeakY, op: 1, open: 0, ease: "ease-in-out" },
    { o: 0.7, x: toX, wy: liftedY, by: liftedY, op: 1, open: 0, ease: "cubic-bezier(0.22, 1, 0.36, 1)" },
    { o: 0.84, x: toX, wy: restTop, by: restTop, op: 1, open: 0, ease: "ease-out" },
    { o: 0.91, x: toX, wy: restTop - 3, by: restTop, op: 1, open: 25, ease: "ease-in" },
    { o: 1.0, x: toX, wy: startArmY, by: restTop, op: 0, open: 25 }
  ];

  track(
    shuttle,
    timeline.map((s) => ({
      offset: s.o,
      transform: `translateX(${s.x - shuttleW / 2}px)`,
      opacity: s.op,
      ...(s.ease ? { easing: s.ease } : {})
    }))
  );

  track(
    piston,
    timeline.map((s) => ({
      offset: s.o,
      transform: `translateX(${s.x - 3}px)`,
      height: `${pistonHeight(s.wy)}px`,
      opacity: s.op,
      ...(s.ease ? { easing: s.ease } : {})
    }))
  );

  track(
    wrist,
    timeline.map((s) => ({
      offset: s.o,
      transform: `translate(${s.x - clawSpan / 2}px, ${s.wy - wristH}px)`,
      opacity: s.op,
      ...(s.ease ? { easing: s.ease } : {})
    }))
  );

  track(
    fingerL,
    timeline.map((s) => ({ offset: s.o, transform: `rotate(${s.open}deg)` }))
  );
  track(
    fingerR,
    timeline.map((s) => ({ offset: s.o, transform: `rotate(${-s.open}deg)` }))
  );

  track(
    cargoBar,
    timeline.map((s) => ({
      offset: s.o,
      transform: `translate(${s.x - barWidth / 2}px, ${s.by}px)`,
      ...(s.ease ? { easing: s.ease } : {})
    }))
  );

  track(spark, [
    { offset: 0.0, opacity: 0, transform: "translate(-50%, -50%) scale(0.4)" },
    { offset: 0.2, opacity: 0, transform: "translate(-50%, -50%) scale(0.5)" },
    { offset: 0.24, opacity: 0.95, transform: "translate(-50%, -50%) scale(1.15)" },
    { offset: 0.34, opacity: 0, transform: "translate(-50%, -50%) scale(1.6)" },
    { offset: 1.0, opacity: 0, transform: "translate(-50%, -50%) scale(1.6)" }
  ]);
}

/**
 * Animates robot arms picking up bars from the stage, swapping/moving them,
 * and placing them back down cleanly.
 */
function animateRobotSwap(frame, prevFrame) {
  const overlay = $("robotArmOverlay");
  const stageEl = $("barsStage");
  if (!overlay || !stageEl || !frame || frame.swapping.length === 0) {
    clearRobotSwapOverlay();
    return;
  }

  const barEls = document.querySelectorAll("#bars .bar");
  const stageRect = stageEl.getBoundingClientRect();
  const scale = zoomLevel || 1;
  if (stageRect.width <= 0 || stageRect.height <= 0) {
    clearRobotSwapOverlay();
    return;
  }

  const stepBudgetMs = timer
    ? getStepDelayMs(frame)
    : Math.max(360, Math.round(860 / speedMultiplier));
  const dur = Math.max(120, Math.round(stepBudgetMs * 0.9));

  // Position overhead gantry rail cleanly above the tallest bar in the stage
  let tallestTop = stageRect.height;
  barEls.forEach((el) => {
    const r = el.getBoundingClientRect();
    tallestTop = Math.min(tallestTop, (r.top - stageRect.top) / scale);
  });
  const railY = Math.max(6, Math.round(tallestTop - 92));
  const minBarTop = railY + 27;

  const rail = document.createElement("div");
  rail.className = "robot-gantry-rail";
  rail.style.top = `${railY}px`;
  overlay.appendChild(rail);

  const railAnim = rail.animate(
    [
      { offset: 0.0, opacity: 0 },
      { offset: 0.1, opacity: 1 },
      { offset: 0.9, opacity: 1 },
      { offset: 1.0, opacity: 0 }
    ],
    { duration: dur, fill: "forwards" }
  );
  _robotActiveAnimations.push(railAnim);

  const metrics = (idx) => {
    const el = barEls[idx];
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return {
      cx: (r.left + r.width / 2 - stageRect.left) / scale,
      w: r.width / scale,
      h: r.height / scale,
      floorY: (r.bottom - stageRect.top) / scale
    };
  };

  if (frame.swapping.length === 2 && isMutualSwapFrame(frame, prevFrame)) {
    const rawI = frame.swapping[0];
    const rawJ = frame.swapping[1];
    const [idxA, idxB] = rawI <= rawJ ? [rawI, rawJ] : [rawJ, rawI];
    const mA = metrics(idxA);
    const mB = metrics(idxB);
    if (!mA || !mB) {
      clearRobotSwapOverlay();
      return;
    }

    // frame.a already stores post-swap values:
    // original bar at idxA had value frame.a[idxB] and height mB.h
    // original bar at idxB had value frame.a[idxA] and height mA.h
    const hA = mB.h;
    const hB = mA.h;
    const valA = frame.a[idxB];
    const valB = frame.a[idxA];

    const restTopA = mA.floorY - hA;
    const restTopB = mB.floorY - hB;
    const liftA = Math.min(54, Math.max(14, restTopA - minBarTop - 10));
    const liftB = Math.min(54, Math.max(14, restTopB - minBarTop - 6));

    // Left arm (Teal) picks bar from idxA and arcs slightly higher to idxB
    animateRobotUnit({
      overlay,
      tone: "teal",
      fromX: mA.cx,
      toX: mB.cx,
      barWidth: mA.w,
      barHeight: hA,
      floorY: mA.floorY,
      railY,
      value: valA,
      liftPx: liftA,
      arcBias: 12,
      zIndex: 24,
      dur
    });

    // Right arm (Orange) picks bar from idxB and carries it back to idxA
    animateRobotUnit({
      overlay,
      tone: "orange",
      fromX: mB.cx,
      toX: mA.cx,
      barWidth: mB.w,
      barHeight: hB,
      floorY: mB.floorY,
      railY,
      value: valB,
      liftPx: liftB,
      arcBias: -4,
      zIndex: 28,
      dur
    });
  } else if (frame.swapping.length === 2) {
    // Insertion Sort right shift: copy element at swapping[0] onto swapping[1]
    const [fromIdx, toIdx] = frame.swapping;
    const mFrom = metrics(fromIdx);
    const mTo = metrics(toIdx);
    if (!mFrom || !mTo) {
      clearRobotSwapOverlay();
      return;
    }
    const lift = Math.min(50, Math.max(14, mTo.floorY - mTo.h - minBarTop));
    animateRobotUnit({
      overlay,
      tone: "teal",
      fromX: mFrom.cx,
      toX: mTo.cx,
      barWidth: mTo.w,
      barHeight: mTo.h,
      floorY: mTo.floorY,
      railY,
      value: frame.a[toIdx],
      liftPx: lift,
      arcBias: 8,
      zIndex: 26,
      dur
    });
  } else if (frame.swapping.length === 1) {
    // Insertion Sort key insert at swapping[0]
    const idx = frame.swapping[0];
    const m = metrics(idx);
    if (!m) {
      clearRobotSwapOverlay();
      return;
    }
    const lift = Math.min(54, Math.max(14, m.floorY - m.h - minBarTop));
    animateRobotUnit({
      overlay,
      tone: "orange",
      fromX: m.cx,
      toX: m.cx,
      barWidth: m.w,
      barHeight: m.h,
      floorY: m.floorY,
      railY,
      value: frame.a[idx],
      liftPx: lift,
      arcBias: 0,
      zIndex: 26,
      dur,
      dropOnly: true
    });
  }

  _robotSwapTimer = setTimeout(() => {
    clearRobotSwapOverlay();
  }, dur + 24);
}

/* ==========================================================================
   FILE IMPORT / EXPORT (.TXT / .CSV) & URL CONFIGURATION SHARING
   ========================================================================== */

async function importArrayFromFile(file) {
  if (!file) return;
  const isTextLike = /\.(txt|csv)$/i.test(file.name) || file.type.startsWith("text/") || file.type === "";
  if (!isTextLike) {
    showToast("Vui lòng chọn file văn bản định dạng .txt hoặc .csv.", "error");
    return;
  }
  if (file.size > 512 * 1024) {
    showToast("Dung lượng file quá lớn (tối đa 512 KB).", "error");
    return;
  }

  try {
    const content = await file.text();
    const values = extractArrayFromImportedText(content);
    $("arrayInput").value = values.join(", ");
    if ($("category").value === "search") {
      const currentTarget = Number($("targetInput").value);
      if (!Number.isInteger(currentTarget) || !values.includes(currentTarget)) {
        $("targetInput").value = String(values[Math.floor(values.length / 2)]);
      }
    }
    prepare();
    showToast(`Đã nhập ${values.length} phần tử từ "${file.name}".`, "info");
  } catch (err) {
    showToast(err.message || "Không thể đọc dữ liệu từ file.", "error");
  }
}

function getSortedExportValues(values) {
  const sorted = values.slice();
  if ($("category").value === "sort") {
    runSortKernel(sorted, $("algorithm").value);
  } else {
    sorted.sort((a, b) => a - b);
  }
  return sorted;
}

function exportArrayAsCsv() {
  let values;
  try {
    values = parseArray();
  } catch (err) {
    showToast(err.message, "error");
    return;
  }

  const sorted = getSortedExportValues(values);
  const blob = new Blob([sorted.join(", ") + "\n"], { type: "text/csv;charset=utf-8" });
  const blobUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = blobUrl;
  link.download = `algo-sorted-n${sorted.length}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
  showToast(`Đã xuất mảng đã sắp xếp (${sorted.length} phần tử) ra file .csv.`, "info");
}

function buildShareUrl() {
  const values = parseArray();
  const cat = $("category").value;
  const algo = $("algorithm").value;
  const url = new URL(window.location.href);
  url.searchParams.set("cat", cat);
  url.searchParams.set("algo", algo);
  url.searchParams.set("arr", values.join(","));

  if (cat === "search") {
    const targetVal = Number($("targetInput").value);
    if (!Number.isFinite(targetVal) || !Number.isInteger(targetVal)) {
      throw new Error("Giá trị cần tìm phải là một số nguyên hợp lệ.");
    }
    url.searchParams.set("target", String(targetVal));
  } else {
    url.searchParams.delete("target");
  }

  if (speedMultiplier !== 1) {
    url.searchParams.set("speed", String(speedMultiplier));
  } else {
    url.searchParams.delete("speed");
  }
  return { url, values, cat, algo };
}

async function copyTextToClipboard(text) {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (e) {}
  }

  const helper = document.createElement("textarea");
  helper.value = text;
  helper.setAttribute("readonly", "");
  helper.style.position = "fixed";
  helper.style.opacity = "0";
  helper.style.pointerEvents = "none";
  document.body.appendChild(helper);
  helper.select();
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch (e) {
    ok = false;
  }
  helper.remove();
  return ok;
}

let _shareFeedbackTimer = null;
async function shareCurrentConfig() {
  let shareInfo;
  try {
    shareInfo = buildShareUrl();
  } catch (err) {
    showToast(err.message, "error");
    return;
  }

  const urlStr = shareInfo.url.toString();
  try {
    window.history.replaceState(null, "", urlStr);
  } catch (e) {}

  const copied = await copyTextToClipboard(urlStr);
  const btn = $("shareUrlBtn");
  const label = $("shareUrlLabel");
  if (btn && label) {
    if (_shareFeedbackTimer) clearTimeout(_shareFeedbackTimer);
    btn.classList.add("is-copied");
    label.textContent = copied ? "Đã chép" : "Đã cập nhật";
    _shareFeedbackTimer = setTimeout(() => {
      btn.classList.remove("is-copied");
      label.textContent = "Chia sẻ";
    }, 1800);
  }

  showToast(
    copied
      ? "Đã sao chép đường dẫn cấu hình hiện tại (URL)."
      : "Đã cập nhật cấu hình trên thanh địa chỉ URL.",
    "info"
  );
}

function applyUrlConfigOnLoad() {
  const params = new URLSearchParams(window.location.search);
  const catParam = params.get("cat");
  const cat = catParam === "search" || catParam === "sort" ? catParam : $("category").value;
  $("category").value = cat;
  populateAlgorithmSelect(cat);

  const algoParam = params.get("algo");
  if (algoParam && getCategoryAlgoKeys(cat).includes(algoParam)) {
    $("algorithm").value = algoParam;
  }

  let hasValidUrlConfig = Boolean(
    (catParam === "search" || catParam === "sort") ||
      (algoParam && getCategoryAlgoKeys(cat).includes(algoParam))
  );
  let hasUrlError = false;
  const arrParam = params.get("arr");
  if (arrParam !== null) {
    try {
      const parsed = parseArrayText(arrParam);
      $("arrayInput").value = parsed.join(", ");
      hasValidUrlConfig = true;
    } catch (err) {
      hasUrlError = true;
      showToast(`Tham số mảng trong URL không hợp lệ (${err.message})`, "error");
    }
  }

  const targetParam = params.get("target");
  if (targetParam !== null && targetParam.trim() !== "") {
    const parsedTarget = Number(targetParam);
    if (Number.isFinite(parsedTarget) && Number.isInteger(parsedTarget)) {
      $("targetInput").value = String(parsedTarget);
      hasValidUrlConfig = true;
    }
  }

  const speedParam = Number(params.get("speed"));
  if ([0.5, 1, 2, 4].includes(speedParam)) {
    setActiveSpeed(speedParam);
  }

  prepare();
  if (!hasUrlError && hasValidUrlConfig) {
    showToast("Đã khôi phục cấu hình mô phỏng từ đường dẫn URL.", "info");
  }
}

$("importFileBtn").addEventListener("click", () => $("arrayFileInput").click());
$("arrayFileInput").addEventListener("change", (e) => {
  const file = e.target.files?.[0];
  importArrayFromFile(file);
  e.target.value = "";
});
$("exportFileBtn").addEventListener("click", exportArrayAsCsv);
$("shareUrlBtn").addEventListener("click", shareCurrentConfig);

const arrayInputEl = $("arrayInput");
arrayInputEl.addEventListener("dragover", (e) => {
  e.preventDefault();
  arrayInputEl.classList.add("is-dragover");
});
arrayInputEl.addEventListener("dragleave", () => {
  arrayInputEl.classList.remove("is-dragover");
});
arrayInputEl.addEventListener("drop", (e) => {
  e.preventDefault();
  arrayInputEl.classList.remove("is-dragover");
  const file = e.dataTransfer?.files?.[0];
  if (file) importArrayFromFile(file);
});

// Initialize theme & workspace after all engine helpers are ready
applyTheme(getCurrentTheme());
applyUrlConfigOnLoad();



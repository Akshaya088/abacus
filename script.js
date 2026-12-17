(() => {
  "use strict";

  const ROD_COUNT = 10;
  const BEADS_PER_ROD = 10;
  const BEST_SCORE_KEY = "g1573_cobalt_best_score";

  const PLACE_LABELS = [
    "1B",
    "100M",
    "10M",
    "1M",
    "100K",
    "10K",
    "1K",
    "100",
    "10",
    "1",
  ];

  // Application State
  const state = {
    rods: new Array(ROD_COUNT).fill(0),
    scale: "counting", // "counting" | "place"
    mode: "explorer", // "explorer" | "target" | "arithmetic" | "speed"
    soundEnabled: true,
    score: 0,
    streak: 0,
    best: Number(localStorage.getItem(BEST_SCORE_KEY) || 0),
    targetValue: null,
    promptText: "",
    speedTimeLeft: 60,
    speedTimerId: null,
    speedActive: false,
    locked: false,
  };

  // DOM References
  const dom = {
    rodsContainer: document.getElementById("rodsContainer"),
    abacusFrame: document.getElementById("abacusFrame"),
    abacusValue: document.getElementById("abacusValue"),
    readoutBreakdown: document.getElementById("readoutBreakdown"),
    scaleTag: document.getElementById("scaleTag"),
    scaleCountingBtn: document.getElementById("scaleCountingBtn"),
    scalePlaceBtn: document.getElementById("scalePlaceBtn"),
    soundToggleBtn: document.getElementById("soundToggleBtn"),
    helpBtn: document.getElementById("helpBtn"),
    helpModal: document.getElementById("helpModal"),
    closeHelpBtn: document.getElementById("closeHelpBtn"),
    gotItBtn: document.getElementById("gotItBtn"),
    modeTabs: document.querySelectorAll(".mode-tab"),
    challengeEyebrow: document.getElementById("challengeEyebrow"),
    challengePrompt: document.getElementById("challengePrompt"),
    challengeHint: document.getElementById("challengeHint"),
    challengeActions: document.getElementById("challengeActions"),
    checkAnswerBtn: document.getElementById("checkAnswerBtn"),
    skipChallengeBtn: document.getElementById("skipChallengeBtn"),
    timerPill: document.getElementById("timerPill"),
    scoreValue: document.getElementById("scoreValue"),
    streakValue: document.getElementById("streakValue"),
    bestValue: document.getElementById("bestValue"),
    resetAbacusBtn: document.getElementById("resetAbacusBtn"),
    randomAbacusBtn: document.getElementById("randomAbacusBtn"),
    stageFeedback: document.getElementById("stageFeedback"),
  };

  // Web Audio Synthesizer for tactile bead clacks
  let audioCtx = null;

  function ensureAudioContext() {
    if (!audioCtx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (AudioContextClass) {
        audioCtx = new AudioContextClass();
      }
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
  }

  function playBeadClack(count = 1) {
    if (!state.soundEnabled) return;
    ensureAudioContext();
    if (!audioCtx) return;

    const clicks = Math.min(count, 4);
    for (let i = 0; i < clicks; i++) {
      const startTime = audioCtx.currentTime + i * 0.022;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();

      osc.type = "triangle";
      const baseFreq = 520 + Math.random() * 160;
      osc.frequency.setValueAtTime(baseFreq, startTime);
      osc.frequency.exponentialRampToValueAtTime(140, startTime + 0.04);

      gain.gain.setValueAtTime(0.14, startTime);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.045);

      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(startTime);
      osc.stop(startTime + 0.05);
    }
  }

  function playTone(type) {
    if (!state.soundEnabled) return;
    ensureAudioContext();
    if (!audioCtx) return;

    const now = audioCtx.currentTime;
    if (type === "success") {
      [523.25, 659.25, 783.99].forEach((freq, idx) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + idx * 0.06);
        gain.gain.setValueAtTime(0.11, now + idx * 0.06);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.18);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now + idx * 0.06);
        osc.stop(now + idx * 0.06 + 0.2);
      });
    } else if (type === "error") {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(190, now);
      osc.frequency.linearRampToValueAtTime(140, now + 0.18);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.22);
    }
  }

  // Build 10x10 Abacus DOM
  function buildAbacusBoard() {
    dom.rodsContainer.innerHTML = "";

    for (let r = 0; r < ROD_COUNT; r++) {
      const row = document.createElement("div");
      row.className = "rod-row";
      row.setAttribute("role", "row");

      const label = document.createElement("span");
      label.className = "rod-label";
      label.id = `rodLabel-${r}`;

      const track = document.createElement("div");
      track.className = "rod-track";

      const bar = document.createElement("div");
      bar.className = "rod-bar";
      bar.setAttribute("aria-hidden", "true");

      const beadsArea = document.createElement("div");
      beadsArea.className = "rod-beads-area";

      for (let b = 0; b < BEADS_PER_ROD; b++) {
        const bead = document.createElement("button");
        bead.type = "button";
        bead.className = `bead ${b < 5 ? "cobalt" : "ice"}`;
        bead.dataset.rod = String(r);
        bead.dataset.bead = String(b);
        bead.setAttribute("aria-label", `Row ${r + 1}, Bead ${b + 1}`);
        bead.addEventListener("click", () => handleBeadClick(r, b));
        bead.addEventListener("keydown", (e) => handleBeadKeydown(e, r));
        beadsArea.appendChild(bead);
      }

      track.appendChild(bar);
      track.appendChild(beadsArea);

      const countBadge = document.createElement("span");
      countBadge.className = "rod-count";
      countBadge.id = `rodCount-${r}`;
      countBadge.textContent = "0";

      row.appendChild(label);
      row.appendChild(track);
      row.appendChild(countBadge);
      dom.rodsContainer.appendChild(row);
    }
  }

  function handleBeadClick(rodIndex, beadIndex) {
    if (state.locked) return;
    if (state.mode === "speed" && !state.speedActive) return;

    const currentActive = state.rods[rodIndex];
    const nextActive = beadIndex < currentActive ? beadIndex : beadIndex + 1;
    const delta = Math.abs(nextActive - currentActive);

    if (delta === 0) return;

    state.rods[rodIndex] = nextActive;
    playBeadClack(delta);
    renderAbacus();

    if (state.mode === "target" || (state.mode === "speed" && state.speedActive)) {
      if (getAbacusTotal() === state.targetValue) {
        handleCorrectAnswer();
      }
    }
  }

  function handleBeadKeydown(e, rodIndex) {
    if (state.locked) return;
    if (e.key === "ArrowRight") {
      e.preventDefault();
      if (state.rods[rodIndex] > 0) {
        state.rods[rodIndex] -= 1;
        playBeadClack(1);
        renderAbacus();
      }
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      if (state.rods[rodIndex] < BEADS_PER_ROD) {
        state.rods[rodIndex] += 1;
        playBeadClack(1);
        renderAbacus();
      }
    }
  }

  function getAbacusTotal() {
    if (state.scale === "counting") {
      return state.rods.reduce((sum, count) => sum + count, 0);
    }
    return state.rods.reduce((sum, count, idx) => {
      const power = ROD_COUNT - 1 - idx;
      return sum + count * Math.pow(10, power);
    }, 0);
  }

  function renderAbacus() {
    for (let r = 0; r < ROD_COUNT; r++) {
      const activeCount = state.rods[r];
      const labelEl = document.getElementById(`rodLabel-${r}`);
      const countEl = document.getElementById(`rodCount-${r}`);

      labelEl.textContent = state.scale === "counting" ? `R${r + 1}` : `×${PLACE_LABELS[r]}`;
      countEl.textContent = String(activeCount);

      const beads = dom.rodsContainer.querySelectorAll(`.bead[data-rod="${r}"]`);
      beads.forEach((bead, b) => {
        const isActive = b < activeCount;
        bead.classList.toggle("active", isActive);
        bead.setAttribute("aria-pressed", String(isActive));

        if (isActive) {
          bead.style.left = `calc(${b} * var(--bead-step))`;
        } else {
          const fromRight = BEADS_PER_ROD - b;
          bead.style.left = `calc(100% - ${fromRight} * var(--bead-step))`;
        }
      });
    }

    updateReadout();
  }

  function updateReadout() {
    const total = getAbacusTotal();
    dom.abacusValue.textContent = total.toLocaleString("en-US");

    if (state.scale === "counting") {
      dom.scaleTag.textContent = "MAX 100";
      const tens = Math.floor(total / 10);
      const ones = total % 10;
      dom.readoutBreakdown.textContent = `${tens} ${tens === 1 ? "ten" : "tens"} + ${ones} ${ones === 1 ? "one" : "ones"}`;
    } else {
      dom.scaleTag.textContent = "PLACE VALUE";
      const parts = [];
      for (let r = 0; r < ROD_COUNT; r++) {
        if (state.rods[r] > 0) {
          parts.push(`${state.rods[r]}×${PLACE_LABELS[r]}`);
        }
      }
      dom.readoutBreakdown.textContent = parts.length ? parts.join(" + ") : "All rods at zero";
    }
  }

  function updateStatsUI() {
    dom.scoreValue.textContent = String(state.score);
    dom.streakValue.textContent = String(state.streak);
    dom.bestValue.textContent = String(state.best);
  }

  function showFeedback(message, type = "") {
    dom.stageFeedback.textContent = message;
    dom.stageFeedback.className = `stage-feedback ${type}`.trim();

    if (type === "success" || type === "error") {
      const pulseClass = type === "success" ? "pulse-success" : "pulse-error";
      dom.abacusFrame.classList.add(pulseClass);
      setTimeout(() => {
        dom.abacusFrame.classList.remove(pulseClass);
      }, 450);
    }
  }

  function resetBeads(silent = false) {
    state.rods.fill(0);
    if (!silent) playBeadClack(2);
    renderAbacus();
  }

  function randomizeBeads() {
    if (state.mode !== "explorer") return;
    for (let r = 0; r < ROD_COUNT; r++) {
      state.rods[r] = Math.floor(Math.random() * (BEADS_PER_ROD + 1));
    }
    playBeadClack(4);
    renderAbacus();
    showFeedback("Randomized abacus state!", "");
  }

  // Challenge Generation
  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function generateTargetChallenge() {
    if (state.scale === "counting") {
      const maxVal = state.mode === "speed" ? 100 : Math.min(100, 25 + state.streak * 10);
      let next = randInt(1, maxVal);
      if (next === getAbacusTotal()) {
        next = (next % maxVal) + 1;
      }
      state.targetValue = next;
      state.promptText = `Set to ${next}`;
    } else {
      const maxDigits = Math.min(4, 2 + Math.floor(state.streak / 3));
      const maxVal = Math.pow(10, maxDigits) - 1;
      const next = randInt(10, maxVal);
      state.targetValue = next;
      state.promptText = `Build ${next.toLocaleString("en-US")}`;
    }

    dom.challengePrompt.textContent = state.promptText;
    dom.challengeHint.textContent =
      state.mode === "speed"
        ? "Match as many numbers as you can before time runs out!"
        : "Slide the beads to match the target number.";
  }

  function generateArithmeticChallenge() {
    const isAdd = Math.random() >= 0.4;
    let a, b, ans;

    if (state.scale === "counting") {
      if (isAdd) {
        a = randInt(5, 65);
        b = randInt(3, 99 - a);
        ans = a + b;
        state.promptText = `${a} + ${b} = ?`;
      } else {
        a = randInt(18, 98);
        b = randInt(4, a - 1);
        ans = a - b;
        state.promptText = `${a} − ${b} = ?`;
      }
    } else {
      if (isAdd) {
        a = randInt(15, 450);
        b = randInt(12, 499);
        ans = a + b;
        state.promptText = `${a} + ${b} = ?`;
      } else {
        a = randInt(50, 950);
        b = randInt(12, a - 10);
        ans = a - b;
        state.promptText = `${a} − ${b} = ?`;
      }
    }

    state.targetValue = ans;
    dom.challengePrompt.textContent = state.promptText;
    dom.challengeHint.textContent = "Solve the equation on the abacus, then click Check Answer.";
  }

  function handleCorrectAnswer() {
    state.locked = true;
    state.streak += 1;
    const points = 10 + Math.min(20, (state.streak - 1) * 2);
    state.score += points;

    if (state.score > state.best) {
      state.best = state.score;
      localStorage.setItem(BEST_SCORE_KEY, String(state.best));
    }

    updateStatsUI();
    playTone("success");
    showFeedback(`Correct! +${points} pts (Streak ${state.streak})`, "success");

    setTimeout(() => {
      state.locked = false;
      if (state.mode === "target") {
        resetBeads(true);
        generateTargetChallenge();
      } else if (state.mode === "arithmetic") {
        resetBeads(true);
        generateArithmeticChallenge();
      } else if (state.mode === "speed" && state.speedActive) {
        resetBeads(true);
        generateTargetChallenge();
      }
    }, 520);
  }

  function checkCurrentAnswer() {
    if (state.locked) return;
    if (state.mode === "explorer") return;

    const current = getAbacusTotal();
    if (current === state.targetValue) {
      handleCorrectAnswer();
    } else {
      state.streak = 0;
      updateStatsUI();
      playTone("error");
      showFeedback(
        `Not quite — abacus shows ${current.toLocaleString("en-US")}. Try again!`,
        "error"
      );
    }
  }

  // Speed Mode Timer
  function stopSpeedTimer() {
    if (state.speedTimerId) {
      clearInterval(state.speedTimerId);
      state.speedTimerId = null;
    }
    state.speedActive = false;
  }

  function startSpeedRound() {
    stopSpeedTimer();
    state.score = 0;
    state.streak = 0;
    state.speedTimeLeft = 60;
    state.speedActive = true;
    updateStatsUI();
    resetBeads(true);

    dom.timerPill.classList.remove("hidden", "urgent");
    dom.timerPill.textContent = "60s";
    dom.checkAnswerBtn.textContent = "Restart 60s";
    generateTargetChallenge();
    showFeedback("Go! Slide beads to match the target.", "");

    state.speedTimerId = setInterval(() => {
      state.speedTimeLeft -= 1;
      dom.timerPill.textContent = `${state.speedTimeLeft}s`;
      if (state.speedTimeLeft <= 10) {
        dom.timerPill.classList.add("urgent");
      }
      if (state.speedTimeLeft <= 0) {
        stopSpeedTimer();
        playTone("success");
        dom.challengePrompt.textContent = `Time's Up! Score: ${state.score}`;
        dom.challengeHint.textContent = "Click Restart 60s to play another round.";
        showFeedback(`Round complete! Final score: ${state.score}`, "success");
      }
    }, 1000);
  }

  // Mode & Scale Switching
  function setMode(newMode) {
    stopSpeedTimer();
    state.mode = newMode;
    state.locked = false;

    dom.modeTabs.forEach((tab) => {
      tab.classList.toggle("active", tab.dataset.mode === newMode);
    });

    dom.timerPill.classList.add("hidden");
    dom.randomAbacusBtn.disabled = newMode !== "explorer";
    dom.randomAbacusBtn.style.opacity = newMode === "explorer" ? "1" : "0.45";
    showFeedback("", "");

    if (newMode === "explorer") {
      dom.challengeEyebrow.textContent = "EXPLORER MODE";
      dom.challengePrompt.textContent = "Free Play Studio";
      dom.challengeHint.textContent =
        "Click any bead to slide it and its neighbors across the rod. Each row has 5 Cobalt + 5 Ice beads.";
      dom.challengeActions.classList.add("hidden");
    } else if (newMode === "target") {
      dom.challengeEyebrow.textContent = "TARGET MATCH";
      dom.challengeActions.classList.remove("hidden");
      dom.checkAnswerBtn.textContent = "Check Answer";
      resetBeads(true);
      generateTargetChallenge();
    } else if (newMode === "arithmetic") {
      dom.challengeEyebrow.textContent = "ARITHMETIC BLITZ";
      dom.challengeActions.classList.remove("hidden");
      dom.checkAnswerBtn.textContent = "Check Answer";
      resetBeads(true);
      generateArithmeticChallenge();
    } else if (newMode === "speed") {
      dom.challengeEyebrow.textContent = "SPEED 60s";
      dom.challengeActions.classList.remove("hidden");
      startSpeedRound();
    }
  }

  function setScale(newScale) {
    if (state.scale === newScale) return;
    state.scale = newScale;
    dom.scaleCountingBtn.classList.toggle("active", newScale === "counting");
    dom.scalePlaceBtn.classList.toggle("active", newScale === "place");
    resetBeads(true);
    setMode(state.mode);
  }

  function toggleSound() {
    state.soundEnabled = !state.soundEnabled;
    dom.soundToggleBtn.setAttribute("aria-pressed", String(state.soundEnabled));
    const icon = dom.soundToggleBtn.querySelector(".sound-icon");
    if (icon) icon.textContent = state.soundEnabled ? "🔊" : "🔇";
  }

  function openHelpModal() {
    dom.helpModal.classList.remove("hidden");
  }

  function closeHelpModal() {
    dom.helpModal.classList.add("hidden");
  }

  // Event Listeners
  function bindEvents() {
    dom.scaleCountingBtn.addEventListener("click", () => setScale("counting"));
    dom.scalePlaceBtn.addEventListener("click", () => setScale("place"));
    dom.soundToggleBtn.addEventListener("click", toggleSound);
    dom.helpBtn.addEventListener("click", openHelpModal);
    dom.closeHelpBtn.addEventListener("click", closeHelpModal);
    dom.gotItBtn.addEventListener("click", closeHelpModal);
    dom.helpModal.addEventListener("click", (e) => {
      if (e.target === dom.helpModal) closeHelpModal();
    });

    dom.modeTabs.forEach((tab) => {
      tab.addEventListener("click", () => setMode(tab.dataset.mode));
    });

    dom.resetAbacusBtn.addEventListener("click", () => {
      resetBeads(false);
      showFeedback("Beads reset to zero.", "");
    });

    dom.randomAbacusBtn.addEventListener("click", randomizeBeads);

    dom.checkAnswerBtn.addEventListener("click", () => {
      if (state.mode === "speed") {
        startSpeedRound();
      } else {
        checkCurrentAnswer();
      }
    });

    dom.skipChallengeBtn.addEventListener("click", () => {
      if (state.locked) return;
      state.streak = 0;
      updateStatsUI();
      resetBeads(true);
      if (state.mode === "arithmetic") {
        generateArithmeticChallenge();
      } else if (state.mode === "target" || (state.mode === "speed" && state.speedActive)) {
        generateTargetChallenge();
      }
      showFeedback("Skipped to next challenge.", "");
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !dom.helpModal.classList.contains("hidden")) {
        closeHelpModal();
      }
    });
  }

  // Initialize App
  function init() {
    buildAbacusBoard();
    renderAbacus();
    updateStatsUI();
    bindEvents();
    setMode("explorer");
  }

  init();
})();

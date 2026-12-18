(() => {
  "use strict";

  const ROD_COUNT = 10;
  const BEADS_PER_ROD = 10;
  const BEST_SCORE_KEY = "g1573_cobalt_best_score";
  const PROGRESSION_KEY = "g1573_cobalt_progression_v1";
  const AUDIO_SETTINGS_KEY = "g1573_audio_settings_v1";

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

  const LEVEL_CONFIG = {
    1: {
      name: "Level 1 — Surface Vein",
      mode: "target",
      scale: "counting",
      minTarget: 3,
      maxTarget: 16,
      moveBudget: 12,
      rodCount: 2,
      goal: 3,
      tremorsEnabled: false,
      instruction:
        "How to Slide & Balance: Drag or click beads left to add to the active total, and slide them right to subtract. Balance both columns to match the target sum!",
    },
    2: {
      name: "Level 2 — Crystal Cavern",
      mode: "target",
      scale: "counting",
      minTarget: 18,
      maxTarget: 48,
      moveBudget: 10,
      rodCount: 5,
      goal: 4,
      tremorsEnabled: true,
      instruction:
        "Crystal Cavern: Use 5 columns to hit targets (18–48) within a tight 10-move budget. Brace for Magnetic Ore Tremor warnings — tremors can shift a bead!",
    },
    3: {
      name: "Level 3 — Smelting Forge",
      mode: "arithmetic",
      scale: "counting",
      minTarget: 22,
      maxTarget: 52,
      moveBudget: 16,
      rodCount: 6,
      goal: 4,
      tremorsEnabled: true,
      tremorIntervalMs: 11000,
      requireExactColumns: true,
      instruction:
        "Smelting Forge: Solve the equation AND balance all 6 columns to their exact target sums within 16 moves. Periodic magnetic tremors will strike!",
    },
    4: {
      name: "Level 4 — Rune Vault",
      mode: "arithmetic",
      scale: "place",
      minTarget: 250,
      maxTarget: 9999,
      moveBudget: 16,
      rodCount: 8,
      goal: 4,
      tremorsEnabled: true,
      tremorIntervalMs: 10000,
      magneticFlux: true,
      instruction:
        "Rune Vault: 8 place-value columns (×1 to ×10M). Solve difficult multi-digit equations within 16 moves as magnetic conditions shift!",
    },
    5: {
      name: "Level 5 — Abyssal Core",
      mode: "arithmetic",
      scale: "place",
      minTarget: 10000,
      maxTarget: 999999,
      moveBudget: 20,
      rodCount: 10,
      goal: 5,
      tremorsEnabled: true,
      tremorIntervalMs: 8500,
      magneticFlux: true,
      advancedTremors: true,
      requireExactColumns: true,
      instruction:
        "Abyssal Core (FINAL): Master all 10 columns! Solve 5–6 digit equations and balance every column within 20 moves. Advanced magnetic tremors strike fast!",
    },
    0: {
      name: "Sandbox — Free Survey",
      mode: "explorer",
      scale: "counting",
      minTarget: 1,
      maxTarget: 100,
      moveBudget: null,
      rodCount: 10,
      goal: 5,
      tremorsEnabled: false,
      instruction: "",
    },
  };

  // Application State
  const state = {
    rods: new Array(ROD_COUNT).fill(0),
    activeRodCount: ROD_COUNT,
    tremorsEnabled: false,
    tremorIntervalMs: 14000,
    magneticFlux: false,
    magneticCondition: "normal", // "normal" | "surge" | "dampened"
    advancedTremors: false,
    requireExactColumns: false,
    scale: "counting", // "counting" | "place"
    mode: "explorer", // "explorer" | "target" | "arithmetic" | "speed"
    selectedLevel: 1,
    levelMaxTarget: null,
    levelMinTarget: 1,
    levelProgress: 0,
    levelGoal: 3,
    moveBudget: null,
    movesLeft: null,
    soundEnabled: true,
    musicEnabled: true,
    volume: 75,
    score: 0,
    streak: 0,
    chamber: 1,
    best: Number(localStorage.getItem(BEST_SCORE_KEY) || 0),
    progression: loadProgression(),
    targetValue: null,
    targetColumns: new Array(ROD_COUNT).fill(0),
    promptText: "",
    speedTimeLeft: 60,
    speedTimerId: null,
    speedActive: false,
    tremorIntervalId: null,
    tremorWarnTimeoutId: null,
    tremorCountdownId: null,
    isPaused: false,
    locked: false,
  };

  // DOM References
  const dom = {
    cavernCanvas: document.getElementById("cavernCanvas"),
    mainMenuOverlay: document.getElementById("mainMenuOverlay"),
    menuPrimaryView: document.getElementById("menuPrimaryView"),
    levelSelectView: document.getElementById("levelSelectView"),
    menuSelectedInfo: document.getElementById("menuSelectedInfo"),
    menuStatusMsg: document.getElementById("menuStatusMsg"),
    menuPlayBtn: document.getElementById("menuPlayBtn"),
    menuLevelsBtn: document.getElementById("menuLevelsBtn"),
    menuInstructionsBtn: document.getElementById("menuInstructionsBtn"),
    menuSoundBtn: document.getElementById("menuSoundBtn"),
    menuRestartBtn: document.getElementById("menuRestartBtn"),
    levelBackBtn: document.getElementById("levelBackBtn"),
    levelCards: document.querySelectorAll(".level-card"),
    openMenuBtn: document.getElementById("openMenuBtn"),
    inGameRestartBtn: document.getElementById("inGameRestartBtn"),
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
    tremorBadge: document.getElementById("tremorBadge"),
    challengePrompt: document.getElementById("challengePrompt"),
    challengeHint: document.getElementById("challengeHint"),
    tutorialBanner: document.getElementById("tutorialBanner"),
    challengeActions: document.getElementById("challengeActions"),
    checkAnswerBtn: document.getElementById("checkAnswerBtn"),
    skipChallengeBtn: document.getElementById("skipChallengeBtn"),
    levelProgressWrap: document.getElementById("levelProgressWrap"),
    levelProgressLabel: document.getElementById("levelProgressLabel"),
    levelProgressText: document.getElementById("levelProgressText"),
    levelProgressFill: document.getElementById("levelProgressFill"),
    moveBudgetBanner: document.getElementById("moveBudgetBanner"),
    tremorAlertBanner: document.getElementById("tremorAlertBanner"),
    movesPill: document.getElementById("movesPill"),
    movesValue: document.getElementById("movesValue"),
    gameOverModal: document.getElementById("gameOverModal"),
    gameOverReason: document.getElementById("gameOverReason"),
    goLevelValue: document.getElementById("goLevelValue"),
    goScoreValue: document.getElementById("goScoreValue"),
    goMovesValue: document.getElementById("goMovesValue"),
    retryLevelBtn: document.getElementById("retryLevelBtn"),
    gameOverMenuBtn: document.getElementById("gameOverMenuBtn"),
    victoryModal: document.getElementById("victoryModal"),
    victoryTitle: document.getElementById("victoryTitle"),
    victorySubtitle: document.getElementById("victorySubtitle"),
    vicUnlockBanner: document.getElementById("vicUnlockBanner"),
    vicLevelValue: document.getElementById("vicLevelValue"),
    vicScoreValue: document.getElementById("vicScoreValue"),
    vicMovesValue: document.getElementById("vicMovesValue"),
    nextLevelBtn: document.getElementById("nextLevelBtn"),
    victoryReplayBtn: document.getElementById("victoryReplayBtn"),
    victoryMenuBtn: document.getElementById("victoryMenuBtn"),
    pauseBtn: document.getElementById("pauseBtn"),
    pauseModal: document.getElementById("pauseModal"),
    resumeBtn: document.getElementById("resumeBtn"),
    pauseRestartBtn: document.getElementById("pauseRestartBtn"),
    pauseMenuBtn: document.getElementById("pauseMenuBtn"),
    hudLevelValue: document.getElementById("hudLevelValue"),
    hudTargetSum: document.getElementById("hudTargetSum"),
    hudCurrentSum: document.getElementById("hudCurrentSum"),
    settingsBtn: document.getElementById("settingsBtn"),
    settingsModal: document.getElementById("settingsModal"),
    closeSettingsBtn: document.getElementById("closeSettingsBtn"),
    saveSettingsBtn: document.getElementById("saveSettingsBtn"),
    volumeSlider: document.getElementById("volumeSlider"),
    volumeReadout: document.getElementById("volumeReadout"),
    musicToggleBtn: document.getElementById("musicToggleBtn"),
    settingsMuteBtn: document.getElementById("settingsMuteBtn"),
    timerPill: document.getElementById("timerPill"),
    chamberValue: document.getElementById("chamberValue"),
    scoreValue: document.getElementById("scoreValue"),
    streakValue: document.getElementById("streakValue"),
    bestValue: document.getElementById("bestValue"),
    resetAbacusBtn: document.getElementById("resetAbacusBtn"),
    randomAbacusBtn: document.getElementById("randomAbacusBtn"),
    stageFeedback: document.getElementById("stageFeedback"),
    expeditionLog: document.getElementById("expeditionLog"),
  };

  function loadProgression() {
    const fallback = { unlockedLevel: 1, completedLevels: [], levelBestScores: {} };
    try {
      const raw = localStorage.getItem(PROGRESSION_KEY);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      const unlocked = Math.max(1, Math.min(5, Number(parsed.unlockedLevel) || 1));
      const completed = Array.isArray(parsed.completedLevels)
        ? parsed.completedLevels.filter((n) => Number.isInteger(n) && n >= 1 && n <= 5)
        : [];
      const bestScores =
        parsed.levelBestScores && typeof parsed.levelBestScores === "object"
          ? parsed.levelBestScores
          : {};
      return { unlockedLevel: unlocked, completedLevels: completed, levelBestScores: bestScores };
    } catch (_) {
      return fallback;
    }
  }

  function saveProgression() {
    try {
      localStorage.setItem(PROGRESSION_KEY, JSON.stringify(state.progression));
    } catch (_) {}
  }

  function isLevelUnlocked(levelId) {
    if (levelId === 0) return true;
    return levelId >= 1 && levelId <= state.progression.unlockedLevel;
  }

  function isLevelCompleted(levelId) {
    return state.progression.completedLevels.includes(levelId);
  }

  function completeLevelProgress(levelId, score) {
    if (levelId < 1 || levelId > 5) return;
    if (!state.progression.completedLevels.includes(levelId)) {
      state.progression.completedLevels.push(levelId);
      state.progression.completedLevels.sort((a, b) => a - b);
    }
    if (levelId < 5 && state.progression.unlockedLevel < levelId + 1) {
      state.progression.unlockedLevel = levelId + 1;
    }
    const prevBest = Number(state.progression.levelBestScores[levelId] || 0);
    if (score > prevBest) {
      state.progression.levelBestScores[levelId] = score;
    }
    saveProgression();
  }

  // =========================================
  // 2D Underground Cobalt Mine Particle Canvas
  // =========================================
  function initCavernParticles() {
    const canvas = dom.cavernCanvas;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let rafId = null;
    const motes = [];
    const bursts = [];

    window.__triggerCobaltBurst = (kind = "answer") => {
      const colors =
        kind === "answer"
          ? ["56, 189, 248", "52, 211, 153", "147, 197, 253"]
          : ["56, 189, 248", "96, 165, 250", "251, 191, 36", "52, 211, 153"];
      const burstCount = kind === "final" ? 4 : kind === "level" ? 2 : 1;
      const perBurst = kind === "answer" ? 22 : 30;

      for (let b = 0; b < burstCount; b++) {
        const cx = kind === "answer" ? width * 0.56 : width * (0.2 + Math.random() * 0.6);
        const cy = kind === "answer" ? height * 0.5 : height * (0.2 + Math.random() * 0.4);
        const color = colors[b % colors.length];
        for (let p = 0; p < perBurst; p++) {
          const angle = Math.random() * Math.PI * 2;
          const speed = (kind === "answer" ? 1.2 : 1.5) + Math.random() * 4.2;
          bursts.push({
            x: cx,
            y: cy,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            radius: 2 + Math.random() * 2.5,
            alpha: 1,
            color: kind === "answer" ? colors[p % colors.length] : color,
          });
        }
      }
    };

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function createMote(randomY = true) {
      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : height + 10,
        radius: 1.2 + Math.random() * 2.4,
        speedY: 0.18 + Math.random() * 0.42,
        driftX: (Math.random() - 0.5) * 0.25,
        alpha: 0.25 + Math.random() * 0.55,
        hue: Math.random() > 0.35 ? "56, 189, 248" : "96, 165, 250",
        phase: Math.random() * Math.PI * 2,
      };
    }

    resize();
    const targetMotes = width < 640 ? 28 : 55;
    for (let i = 0; i < targetMotes; i++) {
      motes.push(createMote(true));
    }

    window.addEventListener("resize", resize, { passive: true });

    function animate() {
      if (document.hidden) {
        rafId = null;
        return;
      }

      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < motes.length; i++) {
        const m = motes[i];
        m.y -= m.speedY;
        m.phase += 0.02;
        m.x += m.driftX + Math.sin(m.phase) * 0.18;

        if (m.y < -12) {
          motes[i] = createMote(false);
          continue;
        }

        const pulseAlpha = m.alpha * (0.7 + 0.3 * Math.sin(m.phase * 1.5));
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.radius * 2.3, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${m.hue}, ${(pulseAlpha * 0.2).toFixed(3)})`;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(m.x, m.y, m.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${m.hue}, ${pulseAlpha.toFixed(3)})`;
        ctx.fill();
      }

      for (let i = bursts.length - 1; i >= 0; i--) {
        const p = bursts[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.06;
        p.alpha -= 0.018;
        if (p.alpha <= 0) {
          bursts.splice(i, 1);
          continue;
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius * 2, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${p.color}, ${(p.alpha * 0.24).toFixed(3)})`;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${p.color}, ${p.alpha.toFixed(3)})`;
        ctx.fill();
      }

      rafId = requestAnimationFrame(animate);
    }

    document.addEventListener("visibilitychange", () => {
      if (!document.hidden && !rafId) {
        rafId = requestAnimationFrame(animate);
      }
    });

    rafId = requestAnimationFrame(animate);
  }

  // =========================================
  // Complete Web Audio Engine (BGM + All SFX)
  // =========================================
  let audioCtx = null;
  let masterGain = null;
  let sfxGain = null;
  let musicGain = null;
  let bgmIntervalId = null;
  let bgmStep = 0;

  function loadAudioSettings() {
    try {
      const raw = localStorage.getItem(AUDIO_SETTINGS_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (typeof parsed.soundEnabled === "boolean") state.soundEnabled = parsed.soundEnabled;
      if (typeof parsed.musicEnabled === "boolean") state.musicEnabled = parsed.musicEnabled;
      if (Number.isFinite(parsed.volume)) state.volume = Math.max(0, Math.min(100, parsed.volume));
    } catch (_) {}
  }

  function saveAudioSettings() {
    try {
      localStorage.setItem(
        AUDIO_SETTINGS_KEY,
        JSON.stringify({
          soundEnabled: state.soundEnabled,
          musicEnabled: state.musicEnabled,
          volume: state.volume,
        })
      );
    } catch (_) {}
  }

  function applyAudioGains() {
    if (!audioCtx || !masterGain || !sfxGain || !musicGain) return;
    const vol = state.soundEnabled ? state.volume / 100 : 0;
    masterGain.gain.setTargetAtTime(vol, audioCtx.currentTime, 0.02);
    sfxGain.gain.setTargetAtTime(1.0, audioCtx.currentTime, 0.02);
    musicGain.gain.setTargetAtTime(state.musicEnabled ? 0.28 : 0, audioCtx.currentTime, 0.04);
  }

  function syncAudioUI() {
    if (dom.soundToggleBtn) {
      dom.soundToggleBtn.setAttribute("aria-pressed", String(state.soundEnabled));
      const icon = dom.soundToggleBtn.querySelector(".sound-icon");
      if (icon) icon.textContent = state.soundEnabled ? "🔊" : "🔇";
    }
    if (dom.menuSoundBtn) {
      dom.menuSoundBtn.setAttribute("aria-pressed", String(state.soundEnabled));
      dom.menuSoundBtn.textContent = state.soundEnabled ? "🔊 Sound: ON" : "🔇 Sound: OFF";
    }
    if (dom.volumeSlider) dom.volumeSlider.value = String(state.volume);
    if (dom.volumeReadout) dom.volumeReadout.textContent = `${state.volume}%`;
    if (dom.musicToggleBtn) {
      dom.musicToggleBtn.setAttribute("aria-pressed", String(state.musicEnabled));
      dom.musicToggleBtn.textContent = state.musicEnabled ? "🎵 Music: ON" : "🔇 Music: OFF";
    }
    if (dom.settingsMuteBtn) {
      dom.settingsMuteBtn.setAttribute("aria-pressed", String(!state.soundEnabled));
      dom.settingsMuteBtn.textContent = state.soundEnabled ? "🔊 Unmuted" : "🔇 Muted";
    }
  }

  function ensureAudioContext() {
    if (!audioCtx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (AudioContextClass) {
        audioCtx = new AudioContextClass();
        masterGain = audioCtx.createGain();
        sfxGain = audioCtx.createGain();
        musicGain = audioCtx.createGain();
        sfxGain.connect(masterGain);
        musicGain.connect(masterGain);
        masterGain.connect(audioCtx.destination);
        applyAudioGains();
      }
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
  }

  function startBackgroundMusic() {
    ensureAudioContext();
    if (!audioCtx || bgmIntervalId) return;

    const scaleNotes = [261.63, 311.13, 392.0, 466.16, 587.33, 392.0, 311.13, 196.0];
    bgmIntervalId = setInterval(() => {
      if (!state.soundEnabled || !state.musicEnabled || !audioCtx || audioCtx.state !== "running") return;
      const now = audioCtx.currentTime;
      const freq = scaleNotes[bgmStep % scaleNotes.length];
      bgmStep += 1;

      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.18, now + 0.25);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.65);

      osc.connect(gain);
      gain.connect(musicGain);
      osc.start(now);
      osc.stop(now + 1.7);
    }, 1750);
  }

  function playButtonClick() {
    if (!state.soundEnabled) return;
    ensureAudioContext();
    if (!audioCtx || !sfxGain) return;

    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.03);
    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
    osc.connect(gain);
    gain.connect(sfxGain);
    osc.start(now);
    osc.stop(now + 0.04);
  }

  function playBeadClack(count = 1) {
    if (!state.soundEnabled) return;
    ensureAudioContext();
    if (!audioCtx || !sfxGain) return;

    const clicks = Math.min(count, 4);
    for (let i = 0; i < clicks; i++) {
      const startTime = audioCtx.currentTime + i * 0.022;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();

      osc.type = "triangle";
      const baseFreq = 540 + Math.random() * 180;
      osc.frequency.setValueAtTime(baseFreq, startTime);
      osc.frequency.exponentialRampToValueAtTime(150, startTime + 0.042);

      gain.gain.setValueAtTime(0.14, startTime);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.046);

      osc.connect(gain);
      gain.connect(sfxGain);
      osc.start(startTime);
      osc.stop(startTime + 0.05);
    }
  }

  function playTone(type) {
    if (!state.soundEnabled) return;
    ensureAudioContext();
    if (!audioCtx || !sfxGain) return;

    const now = audioCtx.currentTime;
    if (type === "success") {
      [523.25, 659.25, 783.99].forEach((freq, idx) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + idx * 0.06);
        gain.gain.setValueAtTime(0.12, now + idx * 0.06);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.18);
        osc.connect(gain);
        gain.connect(sfxGain);
        osc.start(now + idx * 0.06);
        osc.stop(now + idx * 0.06 + 0.2);
      });
    } else if (type === "victory") {
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, now + idx * 0.09);
        gain.gain.setValueAtTime(0.15, now + idx * 0.09);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.09 + 0.34);
        osc.connect(gain);
        gain.connect(sfxGain);
        osc.start(now + idx * 0.09);
        osc.stop(now + idx * 0.09 + 0.36);
      });
    } else if (type === "error") {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(190, now);
      osc.frequency.linearRampToValueAtTime(130, now + 0.18);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.connect(gain);
      gain.connect(sfxGain);
      osc.start(now);
      osc.stop(now + 0.22);
    } else if (type === "gameover") {
      [349.23, 311.13, 261.63, 196.0].forEach((freq, idx) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(freq, now + idx * 0.11);
        gain.gain.setValueAtTime(0.08, now + idx * 0.11);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.11 + 0.26);
        osc.connect(gain);
        gain.connect(sfxGain);
        osc.start(now + idx * 0.11);
        osc.stop(now + idx * 0.11 + 0.28);
      });
    } else if (type === "warning") {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(660, now);
      osc.frequency.setValueAtTime(880, now + 0.08);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(gain);
      gain.connect(sfxGain);
      osc.start(now);
      osc.stop(now + 0.2);
    } else if (type === "tremor") {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(95, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.35);
      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      osc.connect(gain);
      gain.connect(sfxGain);
      osc.start(now);
      osc.stop(now + 0.4);
    }
  }

  // =========================================
  // Expedition Log & Strategy Progression
  // =========================================
  function addLog(text) {
    if (!dom.expeditionLog) return;
    const li = document.createElement("li");
    li.textContent = text;
    dom.expeditionLog.prepend(li);
    while (dom.expeditionLog.children.length > 6) {
      dom.expeditionLog.removeChild(dom.expeditionLog.lastChild);
    }
  }

  function initMoveBudget(budget) {
    state.moveBudget = budget;
    state.movesLeft = budget;
    updateMovesUI();
  }

  function updateMovesUI() {
    if (!dom.movesValue || !dom.movesPill || !dom.moveBudgetBanner) return;

    if (state.mode === "explorer" || state.movesLeft === null) {
      dom.movesValue.textContent = "∞";
      dom.movesPill.classList.remove("low-warn", "critical-warn");
      dom.moveBudgetBanner.classList.add("hidden");
      return;
    }

    dom.movesValue.textContent = String(state.movesLeft);
    dom.movesPill.classList.remove("low-warn", "critical-warn");
    dom.moveBudgetBanner.classList.remove("hidden", "low-warn", "critical-warn");

    if (state.movesLeft <= 2) {
      dom.movesPill.classList.add("critical-warn");
      dom.moveBudgetBanner.classList.add("critical-warn");
      dom.moveBudgetBanner.textContent = `⚠ CRITICAL: ${state.movesLeft} ${state.movesLeft === 1 ? "move" : "moves"} left!`;
    } else if (state.movesLeft <= 4) {
      dom.movesPill.classList.add("low-warn");
      dom.moveBudgetBanner.classList.add("low-warn");
      dom.moveBudgetBanner.textContent = `⚠ Low Move Budget: ${state.movesLeft} moves remaining`;
    } else {
      dom.moveBudgetBanner.textContent = `Move Budget: ${state.movesLeft} / ${state.moveBudget} moves remaining`;
    }
  }

  function updateStatsUI() {
    const newChamber = Math.floor(state.score / 50) + 1;
    if (newChamber > state.chamber) {
      state.chamber = newChamber;
      addLog(`Descended to Chamber ${state.chamber} — richer cobalt veins!`);
    }
    dom.chamberValue.textContent = `CH-${state.chamber}`;
    dom.scoreValue.textContent = String(state.score);
    dom.streakValue.textContent = String(state.streak);
    dom.bestValue.textContent = String(state.best);
  }

  // =========================================
  // 10x10 Ancient Cobalt Relic Abacus Board
  // =========================================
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
        bead.setAttribute("aria-label", `Row ${r + 1}, Crystal ${b + 1}`);
        bead.addEventListener("pointerdown", (e) => handleBeadPointerDown(e, r, b, beadsArea));
        bead.addEventListener("keydown", (e) => handleBeadKeydown(e, r));
        beadsArea.appendChild(bead);
      }

      track.appendChild(bar);
      track.appendChild(beadsArea);

      const metrics = document.createElement("div");
      metrics.className = "rod-metrics";

      const countBadge = document.createElement("span");
      countBadge.className = "rod-count";
      countBadge.id = `rodCount-${r}`;
      countBadge.textContent = "0";

      const targetBadge = document.createElement("span");
      targetBadge.className = "rod-target inactive";
      targetBadge.id = `rodTarget-${r}`;
      targetBadge.textContent = "—";

      metrics.appendChild(countBadge);
      metrics.appendChild(targetBadge);

      row.appendChild(label);
      row.appendChild(track);
      row.appendChild(metrics);
      dom.rodsContainer.appendChild(row);
    }
  }

  let activeDrag = null;

  function getBeadStepPx() {
    const raw = getComputedStyle(document.documentElement).getPropertyValue("--bead-step");
    return parseFloat(raw) || 35;
  }

  function clampRodCount(count) {
    const num = Number.isFinite(count) ? Math.round(count) : 0;
    return Math.max(0, Math.min(BEADS_PER_ROD, num));
  }

  function sanitizeAbacusState() {
    for (let r = 0; r < ROD_COUNT; r++) {
      state.rods[r] = clampRodCount(state.rods[r]);
    }
  }

  function applyRodChange(rodIndex, nextActive) {
    if (rodIndex < 0 || rodIndex >= ROD_COUNT) return;
    const clamped = clampRodCount(nextActive);
    const currentActive = state.rods[rodIndex];
    const delta = Math.abs(clamped - currentActive);
    if (delta === 0) {
      renderAbacus();
      return;
    }

    state.rods[rodIndex] = clamped;
    if (state.mode !== "explorer" && state.movesLeft !== null) {
      state.movesLeft = Math.max(0, state.movesLeft - 1);
      updateMovesUI();
    }
    playBeadClack(delta);
    renderAbacus(rodIndex);

    const matched =
      (state.mode === "target" || (state.mode === "speed" && state.speedActive)) &&
      getAbacusTotal() === state.targetValue;

    if (matched) {
      handleCorrectAnswer();
      return;
    }

    if (state.mode !== "explorer" && state.movesLeft !== null && state.movesLeft <= 0) {
      triggerGameOver();
    }
  }

  function handleBeadPointerDown(e, rodIndex, beadIndex, beadsArea) {
    if (state.locked) return;
    if (state.mode === "speed" && !state.speedActive) return;
    if (e.button !== undefined && e.button !== 0 && e.pointerType === "mouse") return;

    e.preventDefault();
    const bead = e.currentTarget;
    if (bead.setPointerCapture) {
      try {
        bead.setPointerCapture(e.pointerId);
      } catch (_) {}
    }

    const activeCount = state.rods[rodIndex];
    const wasActive = beadIndex < activeCount;
    const beadStep = getBeadStepPx();
    const areaWidth = beadsArea.getBoundingClientRect().width;
    const slideSpan = Math.max(24, areaWidth - BEADS_PER_ROD * beadStep);

    const allBeads = Array.from(beadsArea.querySelectorAll(".bead"));
    const movingBeads = wasActive
      ? allBeads.slice(beadIndex, activeCount)
      : allBeads.slice(activeCount, beadIndex + 1);

    activeDrag = {
      rodIndex,
      beadIndex,
      pointerId: e.pointerId,
      startX: e.clientX,
      currentDx: 0,
      isDragging: false,
      wasActive,
      slideSpan,
      movingBeads,
      beadEl: bead,
    };

    const onPointerMove = (moveEvent) => {
      if (!activeDrag || moveEvent.pointerId !== activeDrag.pointerId) return;
      const rawDx = moveEvent.clientX - activeDrag.startX;

      if (!activeDrag.isDragging && Math.abs(rawDx) >= 5) {
        activeDrag.isDragging = true;
        activeDrag.movingBeads.forEach((b) => b.classList.add("dragging"));
      }

      if (!activeDrag.isDragging) return;

      const minDx = activeDrag.wasActive ? 0 : -activeDrag.slideSpan;
      const maxDx = activeDrag.wasActive ? activeDrag.slideSpan : 0;
      const dx = Math.max(minDx, Math.min(maxDx, rawDx));
      activeDrag.currentDx = dx;

      activeDrag.movingBeads.forEach((bEl) => {
        const idx = Number(bEl.dataset.bead);
        if (activeDrag.wasActive) {
          bEl.style.left = `calc(${idx} * var(--bead-step) + ${dx}px)`;
        } else {
          const fromRight = BEADS_PER_ROD - idx;
          bEl.style.left = `calc(100% - ${fromRight} * var(--bead-step) + ${dx}px)`;
        }
      });
    };

    const finishDrag = (endEvent) => {
      if (!activeDrag || endEvent.pointerId !== activeDrag.pointerId) return;
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", finishDrag);
      window.removeEventListener("pointercancel", finishDrag);

      if (activeDrag.beadEl.releasePointerCapture) {
        try {
          activeDrag.beadEl.releasePointerCapture(activeDrag.pointerId);
        } catch (_) {}
      }

      activeDrag.movingBeads.forEach((b) => b.classList.remove("dragging"));

      const drag = activeDrag;
      activeDrag = null;

      if (!drag.isDragging) {
        const targetActive = drag.wasActive ? drag.beadIndex : drag.beadIndex + 1;
        applyRodChange(drag.rodIndex, targetActive);
        return;
      }

      const threshold = drag.slideSpan * 0.35;
      const movedEnough = drag.wasActive
        ? drag.currentDx >= threshold
        : drag.currentDx <= -threshold;

      if (movedEnough) {
        const targetActive = drag.wasActive ? drag.beadIndex : drag.beadIndex + 1;
        applyRodChange(drag.rodIndex, targetActive);
      } else {
        renderAbacus();
      }
    };

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", finishDrag);
    window.addEventListener("pointercancel", finishDrag);
  }

  function handleBeadKeydown(e, rodIndex) {
    if (state.locked) return;
    if (state.mode === "speed" && !state.speedActive) return;

    if (e.key === "ArrowRight") {
      e.preventDefault();
      applyRodChange(rodIndex, state.rods[rodIndex] - 1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      applyRodChange(rodIndex, state.rods[rodIndex] + 1);
    }
  }

  function getColumnValue(rodIndex) {
    const count = clampRodCount(state.rods[rodIndex]);
    if (state.scale === "counting") {
      return count;
    }
    const power = ROD_COUNT - 1 - rodIndex;
    return count * Math.pow(10, power);
  }

  function formatColumnValue(val) {
    if (val >= 1e9) return `${(val / 1e9).toFixed(val % 1e9 === 0 ? 0 : 1)}B`;
    if (val >= 1e6) return `${(val / 1e6).toFixed(val % 1e6 === 0 ? 0 : 1)}M`;
    if (val >= 1e3) return `${(val / 1e3).toFixed(val % 1e3 === 0 ? 0 : 1)}K`;
    return String(val);
  }

  function getVisibleRodBounds() {
    if (state.scale === "place") {
      return { start: ROD_COUNT - state.activeRodCount, end: ROD_COUNT };
    }
    return { start: 0, end: state.activeRodCount };
  }

  function getAbacusTotal() {
    const { start, end } = getVisibleRodBounds();
    let total = 0;
    for (let r = start; r < end; r++) {
      total += getColumnValue(r);
    }
    return total;
  }

  function computeTargetColumns(targetVal) {
    const cols = new Array(ROD_COUNT).fill(0);
    if (targetVal === null || targetVal === undefined || state.mode === "explorer") {
      return cols;
    }

    if (state.scale === "counting") {
      let rem = Math.max(0, Math.min(100, targetVal));
      for (let r = 0; r < ROD_COUNT; r++) {
        const take = Math.min(BEADS_PER_ROD, rem);
        cols[r] = take;
        rem -= take;
      }
    } else {
      let rem = Math.max(0, Math.floor(targetVal));
      for (let r = ROD_COUNT - 1; r >= 0; r--) {
        const digit = rem % 10;
        const power = ROD_COUNT - 1 - r;
        cols[r] = digit * Math.pow(10, power);
        rem = Math.floor(rem / 10);
      }
    }
    return cols;
  }

  function updateLevelProgressUI() {
    if (!dom.levelProgressWrap) return;
    const showProgress = state.mode === "target" || state.mode === "arithmetic";
    dom.levelProgressWrap.classList.toggle("hidden", !showProgress);
    if (!showProgress) return;

    const pct = Math.min(100, Math.round((state.levelProgress / state.levelGoal) * 100));
    dom.levelProgressLabel.textContent = `Level ${state.selectedLevel || 1} Progress`;
    dom.levelProgressText.textContent = `${state.levelProgress} / ${state.levelGoal} Seals`;
    dom.levelProgressFill.style.width = `${pct}%`;
  }

  function renderAbacus(updatedRod = -1) {
    sanitizeAbacusState();
    const hasTarget = state.mode !== "explorer" && state.targetValue !== null;

    for (let r = 0; r < ROD_COUNT; r++) {
      const activeCount = state.rods[r];
      const colValue = getColumnValue(r);
      const targetCol = state.targetColumns[r] || 0;
      const labelEl = document.getElementById(`rodLabel-${r}`);
      const countEl = document.getElementById(`rodCount-${r}`);
      const targetEl = document.getElementById(`rodTarget-${r}`);
      const rowEl = labelEl ? labelEl.parentElement : null;

      if (rowEl) {
        const { start, end } = getVisibleRodBounds();
        rowEl.classList.toggle("hidden", r < start || r >= end);
      }

      labelEl.textContent = state.scale === "counting" ? `R${r + 1}` : `×${PLACE_LABELS[r]}`;
      countEl.textContent = formatColumnValue(colValue);
      countEl.title = `Column ${r + 1} value: ${colValue.toLocaleString("en-US")}`;

      if (targetEl) {
        if (hasTarget) {
          targetEl.textContent = formatColumnValue(targetCol);
          targetEl.title = `Column ${r + 1} target: ${targetCol.toLocaleString("en-US")}`;
          targetEl.classList.remove("inactive");
          countEl.classList.toggle("match", colValue === targetCol && targetCol > 0);
        } else {
          targetEl.textContent = "—";
          targetEl.title = "Free Survey mode";
          targetEl.classList.add("inactive");
          countEl.classList.remove("match");
        }
      }

      if (r === updatedRod) {
        countEl.classList.remove("updated");
        void countEl.offsetWidth;
        countEl.classList.add("updated");
        setTimeout(() => countEl.classList.remove("updated"), 260);
      }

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
    const formattedTotal = total.toLocaleString("en-US");
    dom.abacusValue.textContent = formattedTotal;

    if (dom.hudCurrentSum) {
      dom.hudCurrentSum.textContent = formattedTotal;
    }
    if (dom.hudTargetSum) {
      const hasTarget = state.mode !== "explorer" && state.targetValue !== null;
      dom.hudTargetSum.textContent = hasTarget ? state.targetValue.toLocaleString("en-US") : "—";
    }

    if (state.scale === "counting") {
      dom.scaleTag.textContent = `MAX ${state.activeRodCount * BEADS_PER_ROD}`;
      const tens = Math.floor(total / 10);
      const ones = total % 10;
      dom.readoutBreakdown.textContent = `${tens} ${tens === 1 ? "ten" : "tens"} + ${ones} ${ones === 1 ? "one" : "ones"}`;
    } else {
      dom.scaleTag.textContent = "RUNE POWERS";
      const parts = [];
      for (let r = 0; r < ROD_COUNT; r++) {
        if (state.rods[r] > 0) {
          parts.push(`${state.rods[r]}×${PLACE_LABELS[r]}`);
        }
      }
      dom.readoutBreakdown.textContent = parts.length ? parts.join(" + ") : "All rods dormant";
    }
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
    showFeedback("Cobalt vein pulsed — relic attuned!", "");
  }

  // =========================================
  // Strategy Missions & Challenges
  // =========================================
  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function generateTargetChallenge() {
    if (state.scale === "counting") {
      const maxPossible = state.activeRodCount * BEADS_PER_ROD;
      const cap = Math.min(maxPossible, state.levelMaxTarget || maxPossible);
      const minVal = Math.min(cap, state.levelMinTarget || 1);
      const maxVal = state.mode === "speed" ? cap : Math.min(cap, Math.max(minVal, 16 + state.streak * 10));
      let next = randInt(minVal, maxVal);
      if (next === getAbacusTotal()) {
        next = minVal + ((next - minVal + 1) % (maxVal - minVal + 1));
      }
      state.targetValue = next;
      state.promptText = `Attune to ${next}`;
    } else {
      const maxDigits = Math.min(4, 2 + Math.floor(state.streak / 3));
      const maxVal = Math.pow(10, maxDigits) - 1;
      const next = randInt(10, maxVal);
      state.targetValue = next;
      state.promptText = `Forge ${next.toLocaleString("en-US")}`;
    }

    state.targetColumns = computeTargetColumns(state.targetValue);
    renderAbacus();

    dom.challengePrompt.textContent = state.promptText;
    dom.challengeHint.textContent =
      state.mode === "speed"
        ? "Stabilize the shaft! Match targets before the cavern collapses."
        : "Match the total (and column targets) to unlock the ancient seal.";
  }

  function generateArithmeticChallenge() {
    if (state.requireExactColumns && state.scale === "place") {
      // Level 5 master multi-column 5- to 6-digit place-value puzzle
      const cols = new Array(ROD_COUNT).fill(0);
      const rods = new Array(ROD_COUNT).fill(0);
      const activePlaces = [4, 5, 6, 7, 8, 9];
      let ans = 0;
      activePlaces.forEach((r) => {
        const digit = r === 4 ? randInt(1, 6) : randInt(1, 9);
        const power = ROD_COUNT - 1 - r;
        rods[r] = digit;
        cols[r] = digit * Math.pow(10, power);
        ans += cols[r];
      });

      const isAdd = Math.random() >= 0.4;
      if (isAdd) {
        const a = randInt(12500, Math.floor(ans * 0.65));
        const b = ans - a;
        state.promptText = `${a.toLocaleString("en-US")} + ${b.toLocaleString("en-US")} = ?`;
      } else {
        const b = randInt(12500, 48000);
        const a = ans + b;
        state.promptText = `${a.toLocaleString("en-US")} − ${b.toLocaleString("en-US")} = ?`;
      }

      state.rods.fill(0);
      for (let r = 0; r < ROD_COUNT; r++) state.rods[r] = rods[r];
      const perturb = activePlaces.slice().sort(() => Math.random() - 0.5).slice(0, 3);
      perturb.forEach((r) => {
        const shift = state.rods[r] >= 5 ? -randInt(2, 4) : randInt(2, 4);
        state.rods[r] = clampRodCount(state.rods[r] + shift);
      });

      state.targetValue = ans;
      state.targetColumns = cols;
      renderAbacus();
      dom.challengePrompt.textContent = state.promptText;
      dom.challengeHint.textContent =
        "Solve the master equation AND balance all 10 columns, then click Engage Lock.";
      return;
    }

    if (state.requireExactColumns && state.scale === "counting") {
      // Build guaranteed-solvable multi-target column sums
      const cols = new Array(ROD_COUNT).fill(0);
      let ans = 0;
      for (let r = 0; r < state.activeRodCount; r++) {
        const val = randInt(2, 9);
        cols[r] = val;
        ans += val;
      }

      const isAdd = Math.random() >= 0.4;
      if (isAdd) {
        const a = randInt(8, ans - 5);
        const b = ans - a;
        state.promptText = `${a} + ${b} = ?`;
      } else {
        const b = randInt(6, 28);
        const a = ans + b;
        state.promptText = `${a} − ${b} = ?`;
      }

      // Create complex starting arrangement differing on exactly 3 rods (3-move solution)
      state.rods.fill(0);
      for (let r = 0; r < state.activeRodCount; r++) {
        state.rods[r] = cols[r];
      }
      const indices = Array.from({ length: state.activeRodCount }, (_, i) => i)
        .sort(() => Math.random() - 0.5)
        .slice(0, 3);
      indices.forEach((idx) => {
        const shift = state.rods[idx] >= 5 ? -randInt(2, 4) : randInt(2, 4);
        state.rods[idx] = clampRodCount(state.rods[idx] + shift);
      });

      state.targetValue = ans;
      state.targetColumns = cols;
      renderAbacus();
      dom.challengePrompt.textContent = state.promptText;
      dom.challengeHint.textContent =
        "Balance every column to its yellow target sum AND match the equation total, then click Engage Lock.";
      return;
    }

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
      // Difficult 3- to 4-digit place-value calculations (guaranteed <= 4 non-zero digits -> <= 4 moves)
      const d1 = randInt(1, 4);
      const d2 = randInt(1, 9);
      const d3 = randInt(1, 9);
      const d4 = Math.random() >= 0.4 ? randInt(1, 9) : 0;
      ans = d1 * 1000 + d2 * 100 + d3 * 10 + d4;

      if (isAdd) {
        a = randInt(120, Math.floor(ans * 0.65));
        b = ans - a;
        state.promptText = `${a.toLocaleString("en-US")} + ${b.toLocaleString("en-US")} = ?`;
      } else {
        b = randInt(125, 1450);
        a = ans + b;
        state.promptText = `${a.toLocaleString("en-US")} − ${b.toLocaleString("en-US")} = ?`;
      }
    }

    state.targetValue = ans;
    state.targetColumns = computeTargetColumns(ans);
    renderAbacus();
    dom.challengePrompt.textContent = state.promptText;
    dom.challengeHint.textContent = "Calculate the ore yield on the relic, then click Engage Lock.";
  }

  function hasExactColumnMatch() {
    if (state.targetValue === null) return false;
    const { start, end } = getVisibleRodBounds();
    for (let r = start; r < end; r++) {
      if (getColumnValue(r) !== (state.targetColumns[r] || 0)) {
        return false;
      }
    }
    return true;
  }

  function showVictoryModal() {
    if (!dom.victoryModal) return;
    stopTremorLoop();
    playTone("victory");
    const cfg = LEVEL_CONFIG[state.selectedLevel] || LEVEL_CONFIG[1];
    const isFinal = state.selectedLevel === 5;
    const card = dom.victoryModal.querySelector(".victory-card");
    if (card) card.classList.toggle("final-victory", isFinal);

    if (isFinal) {
      dom.victoryTitle.textContent = "🏆 GRAND EXPEDITION COMPLETE!";
      dom.victorySubtitle.textContent =
        "You conquered the Abyssal Core and mastered the Ancient G1573 Cobalt Abacus!";
      if (window.__triggerCobaltBurst) {
        window.__triggerCobaltBurst("final");
      }
    } else {
      dom.victoryTitle.textContent = `${cfg.name} Complete!`;
      dom.victorySubtitle.textContent =
        state.selectedLevel === 1
          ? "Great job! You mastered the two-column cobalt abacus and unlocked all beginner seals."
          : "All ancient seals unlocked! Ready to descend deeper into the mine.";
      if (window.__triggerCobaltBurst) {
        window.__triggerCobaltBurst("level");
      }
    }

    if (dom.vicLevelValue) {
      dom.vicLevelValue.textContent =
        state.selectedLevel >= 1 && state.selectedLevel <= 5 ? `LVL ${state.selectedLevel}` : "SANDBOX";
    }
    if (dom.vicUnlockBanner) {
      if (state.selectedLevel >= 1 && state.selectedLevel < 5) {
        const nextCfg = LEVEL_CONFIG[state.selectedLevel + 1];
        dom.vicUnlockBanner.textContent = `🔓 Unlocked: ${nextCfg ? nextCfg.name : `Level ${state.selectedLevel + 1}`}!`;
        dom.vicUnlockBanner.classList.remove("hidden");
      } else {
        dom.vicUnlockBanner.classList.add("hidden");
      }
    }

    dom.vicScoreValue.textContent = String(state.score);
    dom.vicMovesValue.textContent = state.movesLeft !== null ? String(state.movesLeft) : "∞";
    dom.nextLevelBtn.classList.toggle("hidden", state.selectedLevel >= 5 || state.selectedLevel === 0);
    dom.victoryModal.classList.remove("hidden");
  }

  function hideVictoryModal() {
    if (dom.victoryModal) {
      dom.victoryModal.classList.add("hidden");
    }
  }

  function triggerGameOver(reason = "Out of moves! You reached 0 remaining moves before unlocking all cobalt seals.") {
    state.locked = true;
    stopSpeedTimer();
    stopTremorLoop();
    playTone("gameover");
    addLog("Excavation halted — Game Over.");
    showFeedback("Excavation Failed — Game Over!", "error");

    if (dom.gameOverModal) {
      if (dom.gameOverReason) {
        dom.gameOverReason.textContent = reason;
      }
      if (dom.goLevelValue) {
        dom.goLevelValue.textContent =
          state.selectedLevel >= 1 && state.selectedLevel <= 5 ? `LVL ${state.selectedLevel}` : "SANDBOX";
      }
      dom.goScoreValue.textContent = String(state.score);
      if (dom.goMovesValue) {
        dom.goMovesValue.textContent = state.movesLeft !== null ? String(state.movesLeft) : "0";
      }
      dom.gameOverModal.classList.remove("hidden");
    }
  }

  function hideGameOverModal() {
    if (dom.gameOverModal) {
      dom.gameOverModal.classList.add("hidden");
    }
  }

  function handleCorrectAnswer() {
    state.locked = true;
    state.streak += 1;
    let oreGain = 10 + Math.min(20, (state.streak - 1) * 2);
    let levelCompleted = false;
    const exactBonus = hasExactColumnMatch() || state.streak >= 2;
    let refundedMoves = 0;

    if (exactBonus && state.movesLeft !== null) {
      refundedMoves = 2;
      state.movesLeft = Math.min((state.moveBudget || 20) + 5, state.movesLeft + refundedMoves);
      updateMovesUI();
    }

    if (state.mode === "target" || (state.mode === "arithmetic")) {
      state.levelProgress += 1;
      if (state.levelProgress >= state.levelGoal) {
        levelCompleted = true;
        oreGain += state.selectedLevel === 5 ? 100 : 25;
      }
      updateLevelProgressUI();
    }

    state.score += oreGain;

    if (state.score > state.best) {
      state.best = state.score;
      localStorage.setItem(BEST_SCORE_KEY, String(state.best));
    }

    if (levelCompleted) {
      completeLevelProgress(state.selectedLevel, state.score);
    }

    updateStatsUI();
    playTone("success");
    if (window.__triggerCobaltBurst) {
      window.__triggerCobaltBurst("answer");
    }

    const refundText = refundedMoves > 0 ? ` • +${refundedMoves} Moves Refunded!` : "";
    if (levelCompleted) {
      showFeedback(
        `Level Complete! +${oreGain} Cobalt Ore (+25 Bonus)${refundText}`,
        "success"
      );
      addLog(`Level ${state.selectedLevel || 1} cleared! +25 Bonus Ore${refundText}`);
    } else {
      showFeedback(
        `Exact match! +${oreGain} Ore (Resonance ×${state.streak})${refundText}`,
        "success"
      );
      addLog(`Mined +${oreGain} Ore (Streak ${state.streak})${refundText}`);
    }

    setTimeout(() => {
      if (levelCompleted) {
        showVictoryModal();
        return;
      }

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
    }, 620);
  }

  function checkCurrentAnswer() {
    if (state.locked) return;
    if (state.mode === "explorer") return;

    const current = getAbacusTotal();
    const totalMatches = current === state.targetValue;
    const colsMatch = !state.requireExactColumns || hasExactColumnMatch();

    if (totalMatches && colsMatch) {
      handleCorrectAnswer();
    } else {
      state.streak = 0;
      updateStatsUI();
      playTone("error");
      if (state.tremorsEnabled && dom.abacusFrame) {
        dom.abacusFrame.classList.remove("tremor-shake");
        void dom.abacusFrame.offsetWidth;
        dom.abacusFrame.classList.add("tremor-shake");
        setTimeout(() => dom.abacusFrame.classList.remove("tremor-shake"), 400);
      }

      if (totalMatches && !colsMatch) {
        showFeedback(
          `Total matches (${current}), but balance every column to its yellow target sum!`,
          "error"
        );
      } else {
        const diff = Math.abs(state.targetValue - current).toLocaleString("en-US");
        const directionHint =
          current < state.targetValue
            ? `Too low by ${diff} — slide more crystals left!`
            : `Too high by ${diff} — return crystals right!`;
        showFeedback(
          `${directionHint} (Current: ${current.toLocaleString("en-US")})`,
          "error"
        );
      }
      if (state.movesLeft !== null && state.movesLeft <= 0) {
        triggerGameOver();
      }
    }
  }

  // =========================================
  // Magnetic Ore Tremor System
  // =========================================
  function stopTremorLoop() {
    if (state.tremorIntervalId) {
      clearInterval(state.tremorIntervalId);
      state.tremorIntervalId = null;
    }
    if (state.tremorWarnTimeoutId) {
      clearTimeout(state.tremorWarnTimeoutId);
      state.tremorWarnTimeoutId = null;
    }
    if (state.tremorCountdownId) {
      clearInterval(state.tremorCountdownId);
      state.tremorCountdownId = null;
    }
    if (dom.tremorAlertBanner) {
      dom.tremorAlertBanner.classList.add("hidden");
    }
    if (dom.abacusFrame) {
      dom.abacusFrame.classList.remove("tremor-warning");
    }
  }

  function triggerMagneticTremor() {
    if (!state.tremorsEnabled || state.locked || state.mode === "explorer") return;
    if (dom.mainMenuOverlay && !dom.mainMenuOverlay.classList.contains("hidden")) return;

    if (dom.tremorAlertBanner) {
      dom.tremorAlertBanner.classList.add("hidden");
    }
    if (dom.abacusFrame) {
      dom.abacusFrame.classList.remove("tremor-warning", "tremor-shake");
      void dom.abacusFrame.offsetWidth;
      dom.abacusFrame.classList.add("tremor-shake");
      setTimeout(() => dom.abacusFrame.classList.remove("tremor-shake"), 500);
    }

    const appShell = document.querySelector(".app-shell");
    const mineEnv = document.querySelector(".mine-environment");
    if (appShell) {
      appShell.classList.remove("screen-tremor");
      void appShell.offsetWidth;
      appShell.classList.add("screen-tremor");
      setTimeout(() => appShell.classList.remove("screen-tremor"), 480);
    }
    if (mineEnv) {
      mineEnv.classList.remove("tremor-flash");
      void mineEnv.offsetWidth;
      mineEnv.classList.add("tremor-flash");
      setTimeout(() => mineEnv.classList.remove("tremor-flash"), 500);
    }

    const { start, end } = getVisibleRodBounds();
    let shiftsCount =
      state.magneticFlux && state.magneticCondition === "surge"
        ? 2
        : state.magneticFlux && state.magneticCondition === "dampened"
        ? 0
        : 1;
    if (state.advancedTremors && shiftsCount > 0) {
      shiftsCount += 1;
    }

    if (shiftsCount === 0) {
      showFeedback("Dampened magnetic field absorbed the tremor!", "");
      addLog("Dampened field absorbed magnetic tremor.");
    } else {
      const shiftedRods = [];
      for (let s = 0; s < shiftsCount; s++) {
        const r = randInt(start, end - 1);
        const curr = state.rods[r];
        let shift = Math.random() < 0.5 ? 1 : -1;
        if (curr === 0) shift = 1;
        if (curr === BEADS_PER_ROD) shift = -1;
        state.rods[r] = clampRodCount(curr + shift);
        renderAbacus(r);
        shiftedRods.push(`R${r + 1} (${shift > 0 ? "+1" : "−1"})`);
      }
      playBeadClack(shiftsCount + 1);
      playTone("tremor");
      showFeedback(`Magnetic tremor shifted ${shiftedRods.join(", ")}!`, "");
      addLog(`Magnetic tremor shifted ${shiftedRods.join(", ")}.`);
    }

    if (state.magneticFlux) {
      const cycle = ["normal", "surge", "dampened"];
      const nextIdx = (cycle.indexOf(state.magneticCondition) + 1) % cycle.length;
      state.magneticCondition = cycle[nextIdx];
      updateLevelEnvironmentUI();
    }

    if ((state.mode === "target" || (state.mode === "speed" && state.speedActive)) && getAbacusTotal() === state.targetValue) {
      handleCorrectAnswer();
    }
  }

  function scheduleTremorWarning() {
    if (!state.tremorsEnabled || state.locked || state.mode === "explorer") return;
    if (dom.mainMenuOverlay && !dom.mainMenuOverlay.classList.contains("hidden")) return;

    let secondsLeft = 3;
    playTone("warning");
    if (dom.tremorAlertBanner) {
      dom.tremorAlertBanner.textContent = `⚠ Magnetic Ore Tremor in ${secondsLeft}s! Brace the rods!`;
      dom.tremorAlertBanner.classList.remove("hidden");
    }
    if (dom.abacusFrame) {
      dom.abacusFrame.classList.add("tremor-warning");
    }

    if (state.tremorCountdownId) clearInterval(state.tremorCountdownId);
    state.tremorCountdownId = setInterval(() => {
      secondsLeft -= 1;
      if (secondsLeft > 0 && dom.tremorAlertBanner) {
        dom.tremorAlertBanner.textContent = `⚠ Magnetic Ore Tremor in ${secondsLeft}s! Brace the rods!`;
      } else {
        clearInterval(state.tremorCountdownId);
        state.tremorCountdownId = null;
      }
    }, 1000);

    if (state.tremorWarnTimeoutId) clearTimeout(state.tremorWarnTimeoutId);
    state.tremorWarnTimeoutId = setTimeout(() => {
      triggerMagneticTremor();
    }, 3000);
  }

  function startTremorLoop() {
    stopTremorLoop();
    if (!state.tremorsEnabled || state.mode === "explorer") return;

    state.tremorIntervalId = setInterval(() => {
      scheduleTremorWarning();
    }, state.tremorIntervalMs || 14000);
  }

  // Shaft Collapse (60s) Timer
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
    state.chamber = 1;
    state.locked = false;
    state.speedTimeLeft = 60;
    state.speedActive = true;
    initMoveBudget(state.moveBudget || 32);
    updateStatsUI();
    resetBeads(true);

    dom.timerPill.classList.remove("hidden", "urgent");
    dom.timerPill.textContent = "60s";
    dom.checkAnswerBtn.textContent = "Restart 60s";
    generateTargetChallenge();
    showFeedback("Shaft destabilized! Match targets quickly!", "");
    addLog("Entered Shaft Collapse emergency run (60s).");

    state.speedTimerId = setInterval(() => {
      state.speedTimeLeft -= 1;
      dom.timerPill.textContent = `${state.speedTimeLeft}s`;
      if (state.speedTimeLeft <= 10) {
        dom.timerPill.classList.add("urgent");
      }
      if (state.speedTimeLeft <= 0) {
        stopSpeedTimer();
        playTone("success");
        dom.challengePrompt.textContent = `Extracted: ${state.score} Ore`;
        dom.challengeHint.textContent = "Click Restart 60s to launch another excavation.";
        showFeedback(`Escaped the cavern with ${state.score} Cobalt Ore!`, "success");
        addLog(`Shaft Collapse complete — extracted ${state.score} Ore.`);
      }
    }, 1000);
  }

  // Mode & Scale Switching
  function setMode(newMode) {
    stopSpeedTimer();
    stopTremorLoop();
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
      initMoveBudget(null);
      state.targetValue = null;
      state.targetColumns = new Array(ROD_COUNT).fill(0);
      renderAbacus();
      dom.challengeEyebrow.textContent = "FREE SURVEY";
      dom.challengePrompt.textContent = "Inspect the Relic";
      dom.challengeHint.textContent =
        "Slide glowing crystal beads left to attune the ancient lock. Each rod holds 5 Deep Cobalt + 5 Moonstone beads.";
      dom.challengeActions.classList.add("hidden");
    } else if (newMode === "target") {
      const cfg = LEVEL_CONFIG[state.selectedLevel];
      initMoveBudget(cfg && cfg.mode === "target" ? cfg.moveBudget : 15);
      dom.challengeEyebrow.textContent = "VEIN LOCK";
      dom.challengeActions.classList.remove("hidden");
      dom.checkAnswerBtn.textContent = "Engage Lock";
      resetBeads(true);
      generateTargetChallenge();
    } else if (newMode === "arithmetic") {
      const cfg = LEVEL_CONFIG[state.selectedLevel];
      initMoveBudget(cfg && cfg.mode === "arithmetic" ? cfg.moveBudget : 18);
      dom.challengeEyebrow.textContent = "ORE SMELTING";
      dom.challengeActions.classList.remove("hidden");
      dom.checkAnswerBtn.textContent = "Engage Lock";
      resetBeads(true);
      generateArithmeticChallenge();
    } else if (newMode === "speed") {
      const cfg = LEVEL_CONFIG[state.selectedLevel];
      initMoveBudget(cfg && cfg.mode === "speed" ? cfg.moveBudget : 32);
      dom.challengeEyebrow.textContent = "SHAFT COLLAPSE";
      dom.challengeActions.classList.remove("hidden");
      startSpeedRound();
    }
    updateLevelProgressUI();
    startTremorLoop();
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
    applyAudioGains();
    syncAudioUI();
    saveAudioSettings();
    if (state.soundEnabled) {
      startBackgroundMusic();
      playBeadClack(1);
    }
  }

  function toggleMusic() {
    state.musicEnabled = !state.musicEnabled;
    applyAudioGains();
    syncAudioUI();
    saveAudioSettings();
    if (state.soundEnabled && state.musicEnabled) {
      startBackgroundMusic();
    }
  }

  function openSettingsModal() {
    syncAudioUI();
    if (dom.settingsModal) dom.settingsModal.classList.remove("hidden");
  }

  function closeSettingsModal() {
    if (dom.settingsModal) dom.settingsModal.classList.add("hidden");
  }

  function renderLevelSelectionUI() {
    dom.levelCards.forEach((card) => {
      const lvl = Number(card.dataset.level);
      const unlocked = isLevelUnlocked(lvl);
      const completed = lvl >= 1 && isLevelCompleted(lvl);
      const badge = card.querySelector(".level-status-badge");
      const actionsWrap = card.querySelector(".level-card-actions");

      card.classList.toggle("is-locked", !unlocked);
      card.classList.toggle("is-completed", completed);
      card.classList.toggle("active", lvl === state.selectedLevel);
      card.setAttribute("aria-disabled", String(!unlocked));

      if (badge) {
        badge.className = "level-status-badge";
        if (lvl === 0) {
          badge.textContent = "∞ OPEN";
          badge.classList.add("status-unlocked");
        } else if (completed) {
          badge.textContent = "✓ COMPLETED";
          badge.classList.add("status-completed");
        } else if (unlocked) {
          badge.textContent = "◈ UNLOCKED";
          badge.classList.add("status-unlocked");
        } else {
          badge.textContent = "🔒 LOCKED";
          badge.classList.add("status-locked");
        }
      }

      if (actionsWrap) {
        if (completed) {
          actionsWrap.classList.remove("hidden");
          actionsWrap.innerHTML = "";

          const replayBtn = document.createElement("button");
          replayBtn.type = "button";
          replayBtn.className = "level-action-btn";
          replayBtn.textContent = "↺ Replay";
          replayBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            launchLevel(lvl);
          });

          const continueBtn = document.createElement("button");
          continueBtn.type = "button";
          continueBtn.className = "level-action-btn continue";
          const nextLvl = lvl < 5 ? lvl + 1 : 0;
          continueBtn.textContent = lvl < 5 ? "▶ Continue" : "▶ Sandbox";
          continueBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            launchLevel(nextLvl);
          });

          actionsWrap.appendChild(replayBtn);
          actionsWrap.appendChild(continueBtn);
        } else {
          actionsWrap.classList.add("hidden");
          actionsWrap.innerHTML = "";
        }
      }
    });
  }

  function showMenu(showLevels = false) {
    stopSpeedTimer();
    stopTremorLoop();
    renderLevelSelectionUI();
    dom.mainMenuOverlay.classList.remove("hidden");
    dom.menuStatusMsg.textContent = "";
    dom.menuPrimaryView.classList.toggle("hidden", showLevels);
    dom.levelSelectView.classList.toggle("hidden", !showLevels);
  }

  function hideMenu() {
    dom.mainMenuOverlay.classList.add("hidden");
  }

  function updateLevelEnvironmentUI() {
    const cfg = LEVEL_CONFIG[state.selectedLevel];
    if (dom.hudLevelValue) {
      dom.hudLevelValue.textContent =
        state.selectedLevel >= 1 && state.selectedLevel <= 5
          ? `LVL ${state.selectedLevel}/5`
          : "SANDBOX";
    }
    if (dom.tutorialBanner) {
      const instruction = cfg && state.mode !== "explorer" ? cfg.instruction : "";
      dom.tutorialBanner.classList.toggle("hidden", !instruction);
      if (instruction) {
        dom.tutorialBanner.textContent = instruction;
      }
    }
    if (dom.tremorBadge) {
      dom.tremorBadge.classList.remove("on", "off", "surge", "dampened");
      if (!state.tremorsEnabled) {
        dom.tremorBadge.textContent = "TREMORS: OFF";
        dom.tremorBadge.classList.add("off");
      } else if (state.magneticFlux) {
        if (state.magneticCondition === "surge") {
          dom.tremorBadge.textContent = "MAG: SURGE ⚡";
          dom.tremorBadge.classList.add("surge");
        } else if (state.magneticCondition === "dampened") {
          dom.tremorBadge.textContent = "MAG: DAMPENED";
          dom.tremorBadge.classList.add("dampened");
        } else {
          dom.tremorBadge.textContent = "MAG: NORMAL";
          dom.tremorBadge.classList.add("on");
        }
      } else {
        dom.tremorBadge.textContent = "TREMORS: ACTIVE";
        dom.tremorBadge.classList.add("on");
      }
    }
  }

  function selectLevel(levelId) {
    const cfg = LEVEL_CONFIG[levelId] || LEVEL_CONFIG[1];
    state.selectedLevel = levelId;
    state.levelMaxTarget = cfg.maxTarget;
    state.levelMinTarget = cfg.minTarget || 1;
    state.activeRodCount = cfg.rodCount || ROD_COUNT;
    state.levelGoal = cfg.goal || 5;
    state.tremorsEnabled = Boolean(cfg.tremorsEnabled);
    state.tremorIntervalMs = cfg.tremorIntervalMs || 14000;
    state.magneticFlux = Boolean(cfg.magneticFlux);
    state.magneticCondition = "normal";
    state.advancedTremors = Boolean(cfg.advancedTremors);
    state.requireExactColumns = Boolean(cfg.requireExactColumns);
    dom.menuSelectedInfo.textContent = `Unlocked: ${state.progression.completedLevels.length}/5 Cleared • ${cfg.name}`;
    renderLevelSelectionUI();
    updateLevelEnvironmentUI();
  }

  function launchLevel(levelId) {
    if (!isLevelUnlocked(levelId)) {
      if (dom.menuStatusMsg) {
        dom.menuStatusMsg.textContent = `Complete Level ${levelId - 1} to unlock Level ${levelId}!`;
      }
      playTone("error");
      return;
    }
    const cfg = LEVEL_CONFIG[levelId] || LEVEL_CONFIG[1];
    hideVictoryModal();
    hideGameOverModal();
    state.levelProgress = 0;
    state.locked = false;
    selectLevel(levelId);
    hideMenu();

    if (state.scale !== cfg.scale) {
      state.scale = cfg.scale;
      dom.scaleCountingBtn.classList.toggle("active", cfg.scale === "counting");
      dom.scalePlaceBtn.classList.toggle("active", cfg.scale === "place");
    }

    resetBeads(true);
    setMode(cfg.mode);
    updateLevelEnvironmentUI();
    playBeadClack(2);
    addLog(`Started ${cfg.name}.`);
  }

  function restartExpedition(fromMenu = false) {
    stopSpeedTimer();
    state.score = 0;
    state.streak = 0;
    state.chamber = 1;
    state.levelProgress = 0;
    state.locked = false;
    resetBeads(true);
    updateStatsUI();
    updateLevelProgressUI();

    if (dom.expeditionLog) {
      dom.expeditionLog.innerHTML = "";
    }
    addLog("Expedition restarted — entered Chamber 1.");
    playBeadClack(3);

    if (fromMenu) {
      dom.menuStatusMsg.textContent = "Expedition reset! Ready to delve.";
    } else {
      setMode(state.mode);
      showFeedback("Expedition restarted from Chamber 1!", "");
    }
  }

  function pauseGame() {
    if (state.isPaused) return;
    if (dom.mainMenuOverlay && !dom.mainMenuOverlay.classList.contains("hidden")) return;
    state.isPaused = true;
    state.locked = true;
    stopTremorLoop();
    if (state.speedTimerId) {
      clearInterval(state.speedTimerId);
      state.speedTimerId = null;
    }
    if (dom.pauseModal) {
      dom.pauseModal.classList.remove("hidden");
    }
  }

  function resumeGame() {
    if (!state.isPaused) return;
    state.isPaused = false;
    state.locked = false;
    if (dom.pauseModal) {
      dom.pauseModal.classList.add("hidden");
    }
    startTremorLoop();
    if (state.mode === "speed" && state.speedActive && state.speedTimeLeft > 0) {
      state.speedTimerId = setInterval(() => {
        state.speedTimeLeft -= 1;
        dom.timerPill.textContent = `${state.speedTimeLeft}s`;
        if (state.speedTimeLeft <= 10) {
          dom.timerPill.classList.add("urgent");
        }
        if (state.speedTimeLeft <= 0) {
          stopSpeedTimer();
          playTone("success");
          dom.challengePrompt.textContent = `Extracted: ${state.score} Ore`;
          dom.challengeHint.textContent = "Click Restart 60s to launch another excavation.";
          showFeedback(`Escaped the cavern with ${state.score} Cobalt Ore!`, "success");
          addLog(`Shaft Collapse complete — extracted ${state.score} Ore.`);
        }
      }, 1000);
    }
  }

  function openHelpModal() {
    dom.helpModal.classList.remove("hidden");
  }

  function closeHelpModal() {
    dom.helpModal.classList.add("hidden");
  }

  // Event Listeners
  function bindEvents() {
    // Main Menu Buttons
    dom.menuPlayBtn.addEventListener("click", () => launchLevel(state.selectedLevel));
    dom.menuLevelsBtn.addEventListener("click", () => showMenu(true));
    dom.levelBackBtn.addEventListener("click", () => showMenu(false));
    dom.menuInstructionsBtn.addEventListener("click", openHelpModal);
    dom.menuSoundBtn.addEventListener("click", toggleSound);
    dom.menuRestartBtn.addEventListener("click", () => restartExpedition(true));

    dom.levelCards.forEach((card) => {
      const handleSelect = () => {
        const lvl = Number(card.dataset.level);
        if (!isLevelUnlocked(lvl)) {
          playTone("error");
          return;
        }
        dom.menuPrimaryView.classList.remove("hidden");
        dom.levelSelectView.classList.add("hidden");
        launchLevel(lvl);
      };
      card.addEventListener("click", handleSelect);
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          handleSelect();
        }
      });
    });

    // In-Game Topbar & Controls
    if (dom.pauseBtn) {
      dom.pauseBtn.addEventListener("click", pauseGame);
    }
    if (dom.resumeBtn) {
      dom.resumeBtn.addEventListener("click", resumeGame);
    }
    if (dom.pauseRestartBtn) {
      dom.pauseRestartBtn.addEventListener("click", () => {
        resumeGame();
        restartExpedition(false);
      });
    }
    if (dom.pauseMenuBtn) {
      dom.pauseMenuBtn.addEventListener("click", () => {
        state.isPaused = false;
        state.locked = false;
        if (dom.pauseModal) dom.pauseModal.classList.add("hidden");
        showMenu(false);
      });
    }
    dom.openMenuBtn.addEventListener("click", () => {
      hideGameOverModal();
      showMenu(false);
    });
    dom.inGameRestartBtn.addEventListener("click", () => {
      hideGameOverModal();
      restartExpedition(false);
    });
    if (dom.retryLevelBtn) {
      dom.retryLevelBtn.addEventListener("click", () => {
        hideGameOverModal();
        if (state.selectedLevel >= 1 && state.selectedLevel <= 5) {
          launchLevel(state.selectedLevel);
        } else {
          restartExpedition(false);
        }
      });
    }
    if (dom.gameOverMenuBtn) {
      dom.gameOverMenuBtn.addEventListener("click", () => {
        hideGameOverModal();
        showMenu(false);
      });
    }
    if (dom.nextLevelBtn) {
      dom.nextLevelBtn.addEventListener("click", () => {
        const nextLevel = Math.min(5, (state.selectedLevel || 1) + 1);
        launchLevel(nextLevel);
      });
    }
    if (dom.victoryReplayBtn) {
      dom.victoryReplayBtn.addEventListener("click", () => {
        launchLevel(state.selectedLevel || 1);
      });
    }
    if (dom.victoryMenuBtn) {
      dom.victoryMenuBtn.addEventListener("click", () => {
        hideVictoryModal();
        showMenu(false);
      });
    }
    dom.scaleCountingBtn.addEventListener("click", () => setScale("counting"));
    dom.scalePlaceBtn.addEventListener("click", () => setScale("place"));
    dom.soundToggleBtn.addEventListener("click", toggleSound);
    if (dom.settingsBtn) dom.settingsBtn.addEventListener("click", openSettingsModal);
    if (dom.closeSettingsBtn) dom.closeSettingsBtn.addEventListener("click", closeSettingsModal);
    if (dom.saveSettingsBtn) dom.saveSettingsBtn.addEventListener("click", closeSettingsModal);
    if (dom.settingsModal) {
      dom.settingsModal.addEventListener("click", (e) => {
        if (e.target === dom.settingsModal) closeSettingsModal();
      });
    }
    if (dom.volumeSlider) {
      dom.volumeSlider.addEventListener("input", (e) => {
        state.volume = Number(e.target.value);
        applyAudioGains();
        syncAudioUI();
        saveAudioSettings();
      });
    }
    if (dom.musicToggleBtn) dom.musicToggleBtn.addEventListener("click", toggleMusic);
    if (dom.settingsMuteBtn) dom.settingsMuteBtn.addEventListener("click", toggleSound);

    if (dom.rodsContainer) {
      dom.rodsContainer.addEventListener(
        "touchmove",
        (e) => {
          if (activeDrag) e.preventDefault();
        },
        { passive: false }
      );
    }

    document.addEventListener("pointerdown", () => {
      if (state.soundEnabled && state.musicEnabled) {
        startBackgroundMusic();
      }
    }, { once: true });

    document.addEventListener("click", (e) => {
      const btn = e.target.closest("button");
      if (btn && !btn.classList.contains("bead")) {
        playButtonClick();
      }
    });
    dom.helpBtn.addEventListener("click", openHelpModal);
    dom.closeHelpBtn.addEventListener("click", closeHelpModal);
    dom.gotItBtn.addEventListener("click", closeHelpModal);
    dom.helpModal.addEventListener("click", (e) => {
      if (e.target === dom.helpModal) closeHelpModal();
    });

    dom.modeTabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        const mode = tab.dataset.mode;
        state.levelMaxTarget = null;
        state.levelMinTarget = 1;
        state.activeRodCount = mode === "target" && state.selectedLevel === 1 ? 2 : ROD_COUNT;
        state.tremorsEnabled = mode !== "explorer" && state.selectedLevel !== 1;
        state.levelProgress = 0;
        setMode(mode);
        updateLevelEnvironmentUI();
        renderAbacus();
      });
    });

    dom.resetAbacusBtn.addEventListener("click", () => {
      if (state.locked) return;
      resetBeads(false);
      showFeedback("All rods cleared to dormant.", "");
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
      showFeedback("Bypassed lock — new target acquired.", "");
    });

    document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && dom.settingsModal && !dom.settingsModal.classList.contains("hidden")) {
        closeSettingsModal();
      } else if (e.key === "Escape" && !dom.helpModal.classList.contains("hidden")) {
        closeHelpModal();
      } else if (e.key === "Escape" && state.isPaused) {
        resumeGame();
      } else if ((e.key === "p" || e.key === "P") && dom.mainMenuOverlay.classList.contains("hidden")) {
        const modalBlocking =
          (dom.victoryModal && !dom.victoryModal.classList.contains("hidden")) ||
          (dom.gameOverModal && !dom.gameOverModal.classList.contains("hidden")) ||
          (dom.helpModal && !dom.helpModal.classList.contains("hidden")) ||
          (dom.settingsModal && !dom.settingsModal.classList.contains("hidden"));
        if (modalBlocking) return;
        if (state.isPaused) resumeGame();
        else pauseGame();
      }
    });
  }

  // Initialize App
  function init() {
    loadAudioSettings();
    syncAudioUI();
    initCavernParticles();
    buildAbacusBoard();
    renderAbacus();
    updateStatsUI();
    bindEvents();
    selectLevel(1);
    setMode("explorer");
    showMenu(false);
  }

  init();
})();

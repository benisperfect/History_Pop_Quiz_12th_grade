/**
 * History Pop Quiz 12th Grade — Logic chính
 * - Trộn đề cố định số lượng (90 TN + 13 Đ/S) theo Seed bằng thuật toán cyrb128 + mulberry32 + Fisher–Yates
 * - Trộn thứ tự 4 đáp án A/B/C/D trong mỗi câu TN, giữ nguyên thứ tự a/b/c/d trong câu Đúng/Sai
 * - Hai engine song song: Giao diện danh sách 2 Tab (Luyện tập / Thi thử THPT 2025) & Game kiểu Blooket
 * - Lưu tiến độ & Bảng xếp hạng Top 10 bằng localStorage, âm thanh Web Audio API, pháo hoa Canvas
 */
(function () {
  'use strict';

  const STORAGE_KEYS = {
    SESSION: 'hpq_active_session_v1',
    LEADERBOARD: 'hpq_leaderboard_v1',
    PLAYER: 'hpq_player_v1',
    MUTED: 'hpq_muted_v1',
  };

  // Danh sách 12 nhân vật Blook tự thiết kế (emoji + màu gradient, không dùng ảnh bản quyền)
  const BLOOKS = [
    { id: 'owl', emoji: '🦉', name: 'Cú Mèo Sử Gia', bg: 'linear-gradient(135deg, #0ea5e9, #14b8a6)' },
    { id: 'dragon', emoji: '🐉', name: 'Rồng Thăng Long', bg: 'linear-gradient(135deg, #f59e0b, #ef4444)' },
    { id: 'phoenix', emoji: '🦅', name: 'Chim Lạc', bg: 'linear-gradient(135deg, #eab308, #d97706)' },
    { id: 'fox', emoji: '🦊', name: 'Cáo Thông Thái', bg: 'linear-gradient(135deg, #f97316, #e11d48)' },
    { id: 'cat', emoji: '🐱', name: 'Mèo Trạng Nguyên', bg: 'linear-gradient(135deg, #ec4899, #8b5cf6)' },
    { id: 'tiger', emoji: '🐯', name: 'Hổ Dũng Mãnh', bg: 'linear-gradient(135deg, #f59e0b, #b45309)' },
    { id: 'panda', emoji: '🐼', name: 'Gấu Trúc Học Bá', bg: 'linear-gradient(135deg, #10b981, #059669)' },
    { id: 'rabbit', emoji: '🐰', name: 'Thỏ Thần Tốc', bg: 'linear-gradient(135deg, #38bdf8, #6366f1)' },
    { id: 'bamboo', emoji: '🎋', name: 'Chiến Binh Tre', bg: 'linear-gradient(135deg, #22c55e, #15803d)' },
    { id: 'dog', emoji: '🐶', name: 'Cún Trung Thành', bg: 'linear-gradient(135deg, #fb923c, #ea580c)' },
    { id: 'penguin', emoji: '🐧', name: 'Cánh Cụt Khám Phá', bg: 'linear-gradient(135deg, #06b6d4, #2563eb)' },
    { id: 'star', emoji: '🌟', name: 'Sao Vàng Rực Rỡ', bg: 'linear-gradient(135deg, #dc2626, #f59e0b)' },
  ];

  const MODE_LABELS = {
    classic: 'Classic (Blooket)',
    gold: 'Gold Quest',
    survival: 'Tower of Doom / Survival',
    practice: 'Luyện tập',
    exam: 'Thi thử THPT 2025',
  };

  /* ========================================================================
     1. TIỆN ÍCH SEEDED PRNG & TRỘN ĐỀ FISHER–YATES
     ======================================================================== */

  function cyrb128(str) {
    let h1 = 1779033703, h2 = 3144134277, h3 = 1013904242, h4 = 2773480762;
    for (let i = 0; i < str.length; i++) {
      const k = str.charCodeAt(i);
      h1 = h2 ^ Math.imul(h1 ^ k, 597399067);
      h2 = h3 ^ Math.imul(h2 ^ k, 2869860233);
      h3 = h4 ^ Math.imul(h3 ^ k, 951274213);
      h4 = h1 ^ Math.imul(h4 ^ k, 2716044179);
    }
    h1 = Math.imul(h3 ^ (h1 >>> 18), 597399067);
    h2 = Math.imul(h4 ^ (h2 >>> 22), 2869860233);
    h3 = Math.imul(h1 ^ (h3 >>> 17), 951274213);
    h4 = Math.imul(h2 ^ (h4 >>> 19), 2716044179);
    return [(h1 ^ h2 ^ h3 ^ h4) >>> 0, (h2 ^ h1) >>> 0, (h3 ^ h1) >>> 0, (h4 ^ h1) >>> 0];
  }

  function mulberry32(a) {
    return function () {
      let t = (a += 0x6d2b79f5);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function createRng(seedStr) {
    const [s] = cyrb128(String(seedStr || 'SU12-DEFAULT'));
    return mulberry32(s);
  }

  /** Trộn mảng bất biến theo thuật toán Fisher–Yates */
  function shuffleArray(list, rng) {
    const arr = list.slice();
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  function generateSeedCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = 'SU12-';
    for (let i = 0; i < 4; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    return code;
  }

  /**
   * Tạo bộ đề đã trộn từ QUIZ_DATA dựa trên seed và questionSet ('both' | 'mc' | 'tf'):
   * - Giữ cố định số lượng (90 câu TN, 13 câu Đ/S)
   * - Trộn thứ tự câu hỏi TN và Đ/S bằng Fisher–Yates
   * - Trộn thứ tự 4 đáp án A/B/C/D của từng câu TN và gán lại nhãn A–D, bảo toàn đáp án đúng theo nội dung gốc
   * - KHÔNG trộn thứ tự các ý a, b, c, d trong câu Đúng/Sai
   */
  function buildShuffledDeck(quizData, seedStr, questionSet) {
    const rng = createRng(seedStr);
    const includeMc = questionSet === 'both' || questionSet === 'mc';
    const includeTf = questionSet === 'both' || questionSet === 'tf';

    const rawMc = includeMc ? shuffleArray(quizData.multipleChoice, rng) : [];
    const mcDeck = rawMc.map((q, idx) => {
      const origKeys = shuffleArray(['A', 'B', 'C', 'D'], rng);
      const displayLabels = ['A', 'B', 'C', 'D'];
      const shuffledOptions = {};
      let correctDisplayKey = 'A';
      const correctOriginalText = q.options[q.answer];

      origKeys.forEach((origKey, pos) => {
        const label = displayLabels[pos];
        shuffledOptions[label] = q.options[origKey];
        if (origKey === q.answer) {
          correctDisplayKey = label;
        }
      });

      return {
        id: q.id,
        originalNumber: q.number,
        displayNumber: idx + 1,
        question: q.question,
        options: shuffledOptions,
        correctKey: correctDisplayKey,
        correctText: correctOriginalText,
        explanation: q.explanation,
      };
    });

    const rawTf = includeTf ? shuffleArray(quizData.trueFalse, rng) : [];
    const tfDeck = rawTf.map((q, idx) => ({
      id: q.id,
      originalNumber: q.number,
      displayNumber: idx + 1,
      intro: q.intro,
      passage: q.passage,
      source: q.source,
      statements: q.statements.map((s) => ({ ...s })),
    }));

    return { mcDeck, tfDeck };
  }

  /* ========================================================================
     2. CHẤM ĐIỂM CHUẨN CẤU TRÚC THI TỐT NGHIỆP THPT 2025
     ======================================================================== */

  function calcTrueFalsePoints(correctSubCount) {
    switch (correctSubCount) {
      case 1: return 0.1;
      case 2: return 0.25;
      case 3: return 0.5;
      case 4: return 1.0;
      default: return 0;
    }
  }

  function gradeThpt2025(mcDeck, tfDeck, mcAnswers, tfAnswers) {
    let mcCorrect = 0;
    mcDeck.forEach((q) => {
      if (mcAnswers[q.id] && mcAnswers[q.id] === q.correctKey) {
        mcCorrect += 1;
      }
    });
    const mcScore = Number((mcCorrect * 0.25).toFixed(2));
    const mcMax = Number((mcDeck.length * 0.25).toFixed(2));

    let tfScore = 0;
    let tfSubCorrectTotal = 0;
    const tfBreakdown = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0 };

    tfDeck.forEach((q) => {
      const userMap = tfAnswers[q.id] || {};
      let subCorrect = 0;
      q.statements.forEach((s) => {
        if (typeof userMap[s.key] === 'boolean' && userMap[s.key] === s.answer) {
          subCorrect += 1;
        }
      });
      tfBreakdown[subCorrect] += 1;
      tfSubCorrectTotal += subCorrect;
      tfScore += calcTrueFalsePoints(subCorrect);
    });

    tfScore = Number(tfScore.toFixed(2));
    const tfMax = Number(tfDeck.length.toFixed(2));
    const totalScore = Number((mcScore + tfScore).toFixed(2));
    const maxScore = Number((mcMax + tfMax).toFixed(2));
    const totalItems = mcDeck.length + tfDeck.length * 4;
    const totalCorrectItems = mcCorrect + tfSubCorrectTotal;
    const accuracy = totalItems > 0 ? Math.round((totalCorrectItems / totalItems) * 100) : 0;
    const scale10 = maxScore > 0 ? Number(((totalScore / maxScore) * 10).toFixed(2)) : 0;

    return {
      mcCorrect,
      mcTotal: mcDeck.length,
      mcScore,
      mcMax,
      tfTotal: tfDeck.length,
      tfSubCorrectTotal,
      tfSubTotal: tfDeck.length * 4,
      tfBreakdown,
      tfScore,
      tfMax,
      totalScore,
      maxScore,
      scale10,
      accuracy,
    };
  }

  /* ========================================================================
     3. ÂM THANH WEB AUDIO API & PHÁO HOA CANVAS
     ======================================================================== */

  const AudioFX = {
    ctx: null,
    muted: false,
    init() {
      try {
        this.muted = localStorage.getItem(STORAGE_KEYS.MUTED) === '1';
      } catch (_) {}
      this.syncBtn();
    },
    toggleMute() {
      this.muted = !this.muted;
      try {
        localStorage.setItem(STORAGE_KEYS.MUTED, this.muted ? '1' : '0');
      } catch (_) {}
      this.syncBtn();
      return this.muted;
    },
    syncBtn() {
      const btn = document.getElementById('btn-sound-toggle');
      if (btn) {
        btn.textContent = this.muted ? '🔇 Đã tắt tiếng' : '🔊 Âm thanh';
      }
    },
    ensureCtx() {
      if (this.muted) return null;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    },
    tone(freq, duration, type = 'sine', delay = 0, volume = 0.14) {
      const ctx = this.ensureCtx();
      if (!ctx) return;
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration);
    },
    playCorrect() {
      this.tone(523.25, 0.12, 'triangle', 0, 0.15);
      this.tone(659.25, 0.12, 'triangle', 0.08, 0.15);
      this.tone(783.99, 0.22, 'triangle', 0.16, 0.16);
    },
    playWrong() {
      this.tone(240, 0.16, 'sawtooth', 0, 0.1);
      this.tone(175, 0.24, 'sawtooth', 0.12, 0.1);
    },
    playChest() {
      this.tone(587.33, 0.1, 'sine', 0, 0.15);
      this.tone(880, 0.18, 'sine', 0.09, 0.15);
      this.tone(1174.66, 0.25, 'triangle', 0.18, 0.15);
    },
    playVictory() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
        this.tone(f, 0.22, 'triangle', idx * 0.1, 0.16);
      });
    },
  };

  function launchConfetti(durationMs = 2600) {
    const canvas = document.getElementById('confetti-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const colors = ['#2dd4bf', '#38bdf8', '#facc15', '#4ade80', '#f43f5e', '#a855f7'];
    const particles = Array.from({ length: 130 }, () => ({
      x: Math.random() * canvas.width,
      y: -20 - Math.random() * 200,
      w: 6 + Math.random() * 6,
      h: 8 + Math.random() * 8,
      vx: (Math.random() - 0.5) * 4,
      vy: 3 + Math.random() * 4.5,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.2,
      color: colors[Math.floor(Math.random() * colors.length)],
    }));

    const start = performance.now();
    function frame(now) {
      const elapsed = now - start;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vrot;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      });
      if (elapsed < durationMs) {
        requestAnimationFrame(frame);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }
    requestAnimationFrame(frame);
  }

  /* ========================================================================
     4. QUẢN LÝ LOCALSTORAGE, TOAST & CHUẨN HÓA TIẾNG VIỆT
     ======================================================================== */

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function stripVietnameseTones(str) {
    return String(str || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .toLowerCase();
  }

  function showToast(message) {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    container.innerHTML = '';
    container.appendChild(toast);
    setTimeout(() => {
      if (toast.parentNode) toast.remove();
    }, 2400);
  }

  function getPlayerProfile() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.PLAYER);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.name && parsed.blookId) return parsed;
      }
    } catch (_) {}
    return { name: 'Sử Gia 12', blookId: BLOOKS[0].id };
  }

  function savePlayerProfile(profile) {
    try {
      localStorage.setItem(STORAGE_KEYS.PLAYER, JSON.stringify(profile));
    } catch (_) {}
  }

  function getBlook(blookId) {
    return BLOOKS.find((b) => b.id === blookId) || BLOOKS[0];
  }

  function loadLeaderboard() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.LEADERBOARD);
      const list = raw ? JSON.parse(raw) : [];
      return Array.isArray(list) ? list : [];
    } catch (_) {
      return [];
    }
  }

  function saveLeaderboardEntry(entry) {
    const list = loadLeaderboard();
    list.push({ ...entry, createdAt: Date.now() });
    list.sort((a, b) => {
      if (b.sortMetric !== a.sortMetric) return b.sortMetric - a.sortMetric;
      return b.accuracy - a.accuracy;
    });
    const top10 = list.slice(0, 10);
    try {
      localStorage.setItem(STORAGE_KEYS.LEADERBOARD, JSON.stringify(top10));
    } catch (_) {}
    return top10;
  }

  function formatDuration(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  /* ========================================================================
     5. TRANG CHỦ (index.html)
     ======================================================================== */

  function initHomePage() {
    const blookGrid = document.getElementById('blook-grid');
    const nameInput = document.getElementById('player-name');
    const badgeEl = document.getElementById('selected-blook-badge');
    const seedInput = document.getElementById('seed-input');
    const btnNewSeed = document.getElementById('btn-new-seed');
    const setSelector = document.getElementById('set-selector');
    const gameTimeSelect = document.getElementById('game-time-select');
    const examTimerSelect = document.getElementById('exam-timer-select');

    const profile = getPlayerProfile();
    let selectedBlookId = profile.blookId;
    let selectedSet = 'both';
    nameInput.value = profile.name;
    seedInput.value = generateSeedCode();

    function renderBlooks() {
      blookGrid.innerHTML = BLOOKS.map((b) => {
        const active = b.id === selectedBlookId ? 'selected' : '';
        return `
          <button type="button" class="blook-item ${active}" data-blook="${b.id}" role="radio" aria-checked="${b.id === selectedBlookId}">
            <span class="blook-avatar" style="background: ${b.bg};">${b.emoji}</span>
            <span class="blook-name">${escapeHtml(b.name)}</span>
          </button>
        `;
      }).join('');
      const current = getBlook(selectedBlookId);
      badgeEl.textContent = `${current.emoji} ${current.name}`;
    }
    renderBlooks();

    blookGrid.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-blook]');
      if (!btn) return;
      selectedBlookId = btn.dataset.blook;
      savePlayerProfile({ name: nameInput.value.trim() || 'Sử Gia 12', blookId: selectedBlookId });
      renderBlooks();
    });

    nameInput.addEventListener('input', () => {
      savePlayerProfile({ name: nameInput.value.trim() || 'Sử Gia 12', blookId: selectedBlookId });
    });

    btnNewSeed.addEventListener('click', () => {
      seedInput.value = generateSeedCode();
      showToast(`Đã tạo mã đề mới: ${seedInput.value}`);
    });

    setSelector.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-set]');
      if (!btn) return;
      selectedSet = btn.dataset.set;
      setSelector.querySelectorAll('.pill-btn').forEach((el) => el.classList.remove('active'));
      btn.classList.add('active');
    });

    // Khởi chạy chế độ khi bấm vào thẻ Mode
    document.querySelectorAll('.mode-card[data-mode]').forEach((card) => {
      card.addEventListener('click', () => {
        const mode = card.dataset.mode;
        const playerName = nameInput.value.trim() || 'Sử Gia 12';
        const seed = (seedInput.value.trim() || generateSeedCode()).toUpperCase();
        savePlayerProfile({ name: playerName, blookId: selectedBlookId });

        const params = new URLSearchParams({
          mode,
          set: selectedSet,
          seed,
          time: gameTimeSelect.value,
          timer: examTimerSelect.value,
        });
        window.location.href = `quiz.html?${params.toString()}`;
      });
    });

    // Kiểm tra bài làm dở dang trong localStorage
    const resumeBanner = document.getElementById('resume-banner');
    const resumeSummary = document.getElementById('resume-summary');
    const btnClearSession = document.getElementById('btn-clear-session');
    try {
      const savedRaw = localStorage.getItem(STORAGE_KEYS.SESSION);
      if (savedRaw) {
        const s = JSON.parse(savedRaw);
        if (s && s.mode && !s.finished) {
          resumeBanner.classList.remove('hidden');
          const modeName = MODE_LABELS[s.mode] || s.mode;
          const mcDone = Object.keys(s.mcAnswers || {}).length;
          const tfDone = Object.keys(s.tfAnswers || {}).length;
          resumeSummary.textContent = `Chế độ: ${modeName} • Mã đề: ${s.seed} • Đã trả lời: ${mcDone} câu TN, ${tfDone} câu Đ/S.`;
        }
      }
    } catch (_) {}

    if (btnClearSession) {
      btnClearSession.addEventListener('click', () => {
        try {
          localStorage.removeItem(STORAGE_KEYS.SESSION);
        } catch (_) {}
        resumeBanner.classList.add('hidden');
        showToast('Đã xóa tiến độ bài cũ.');
      });
    }

    // Bảng xếp hạng cục bộ
    const lbBody = document.getElementById('leaderboard-body');
    const lbFilter = document.getElementById('lb-filter');
    const btnClearLb = document.getElementById('btn-clear-lb');
    let lbMode = 'all';

    function renderLeaderboard() {
      const list = loadLeaderboard().filter((item) => lbMode === 'all' || item.mode === lbMode);
      if (list.length === 0) {
        lbBody.innerHTML = `
          <tr>
            <td colspan="7" style="text-align: center; color: var(--text-secondary); padding: 24px;">
              Chưa có lượt chơi nào cho mục này.
            </td>
          </tr>
        `;
        return;
      }
      lbBody.innerHTML = list.map((item, idx) => {
        const b = getBlook(item.blookId);
        const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `${idx + 1}`;
        return `
          <tr>
            <td><strong>${medal}</strong></td>
            <td>
              <span style="display: inline-flex; align-items: center; gap: 8px;">
                <span class="blook-avatar" style="width: 28px; height: 28px; font-size: 0.95rem; background: ${b.bg};">${b.emoji}</span>
                <strong>${escapeHtml(item.name)}</strong>
              </span>
            </td>
            <td><span class="badge">${escapeHtml(MODE_LABELS[item.mode] || item.mode)}</span></td>
            <td><strong style="color: var(--accent);">${escapeHtml(item.displayScore)}</strong></td>
            <td>${item.accuracy}%</td>
            <td>🔥 ${item.maxStreak || 0}</td>
            <td><code>${escapeHtml(item.seed)}</code></td>
          </tr>
        `;
      }).join('');
    }
    renderLeaderboard();

    lbFilter.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-lb-mode]');
      if (!btn) return;
      lbMode = btn.dataset.lbMode;
      lbFilter.querySelectorAll('.pill-btn').forEach((el) => el.classList.remove('active'));
      btn.classList.add('active');
      renderLeaderboard();
    });

    btnClearLb.addEventListener('click', () => {
      try {
        localStorage.removeItem(STORAGE_KEYS.LEADERBOARD);
      } catch (_) {}
      renderLeaderboard();
      showToast('Đã xóa bảng xếp hạng cục bộ.');
    });
  }

  /* ========================================================================
     6. TRANG LÀM BÀI & GAME BLOOKET (quiz.html)
     ======================================================================== */

  function initQuizPage() {
    if (!window.QUIZ_DATA) return;
    AudioFX.init();

    const btnSoundToggle = document.getElementById('btn-sound-toggle');
    if (btnSoundToggle) {
      btnSoundToggle.addEventListener('click', () => {
        const muted = AudioFX.toggleMute();
        showToast(muted ? 'Đã tắt âm thanh.' : 'Đã bật âm thanh.');
      });
    }

    const urlParams = new URLSearchParams(window.location.search);
    const shouldResume = urlParams.get('resume') === '1';

    let session = null;
    if (shouldResume) {
      try {
        const raw = localStorage.getItem(STORAGE_KEYS.SESSION);
        if (raw) session = JSON.parse(raw);
      } catch (_) {}
    }

    const profile = getPlayerProfile();
    if (!session) {
      const mode = urlParams.get('mode') || 'practice';
      const set = urlParams.get('set') || 'both';
      const seed = (urlParams.get('seed') || generateSeedCode()).toUpperCase();
      const timeLimit = Number(urlParams.get('time') ?? 60);
      const timerMode = urlParams.get('timer') || 'up';
      const isGameMode = ['classic', 'gold', 'survival'].includes(mode);

      session = {
        mode,
        questionSet: set,
        seed,
        timeLimit: Number.isNaN(timeLimit) ? 60 : timeLimit,
        timerMode,
        playerName: profile.name,
        blookId: profile.blookId,
        viewMode: isGameMode ? 'game' : 'list',
        activeTab: set === 'tf' ? 'tf' : 'mc',
        mcAnswers: {},
        tfAnswers: {},
        flagged: {},
        submitted: false,
        finished: false,
        elapsedSec: 0,
        // Dữ liệu cho Blooket game
        game: {
          round: set === 'tf' ? 'tf' : 'mc',
          mcIndex: 0,
          tfIndex: 0,
          tfSubIndex: 0,
          score: 0,
          gold: 0,
          streak: 0,
          maxStreak: 0,
          lives: 3,
          correctCount: 0,
          answeredCount: 0,
          wrongLog: [],
        },
      };
    }

    let deck = buildShuffledDeck(window.QUIZ_DATA, session.seed, session.questionSet);

    function persistSession() {
      try {
        localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(session));
      } catch (_) {}
    }
    persistSession();

    // Cập nhật header & thanh công cụ
    const modeSubtitle = document.getElementById('quiz-mode-subtitle');
    const modeBadge = document.getElementById('mode-badge');
    const seedDisplay = document.getElementById('seed-display');
    const practiceViewSwitch = document.getElementById('practice-view-switch');
    const btnSubmitExam = document.getElementById('btn-submit-exam');
    const examTimerBox = document.getElementById('exam-timer-box');
    const examTimerText = document.getElementById('exam-timer-text');

    function syncToolbar() {
      const label = MODE_LABELS[session.mode] || session.mode;
      modeSubtitle.textContent = `Chế độ: ${label}`;
      modeBadge.textContent = label;
      seedDisplay.textContent = session.seed;

      if (session.mode === 'practice') {
        practiceViewSwitch.classList.remove('hidden');
        practiceViewSwitch.querySelectorAll('[data-view]').forEach((b) => {
          b.classList.toggle('active', b.dataset.view === session.viewMode);
        });
      } else {
        practiceViewSwitch.classList.add('hidden');
      }

      if (session.mode === 'exam' && !session.submitted) {
        btnSubmitExam.classList.remove('hidden');
      } else {
        btnSubmitExam.classList.add('hidden');
      }
    }
    syncToolbar();

    // Nút sao chép mã đề
    document.getElementById('btn-copy-seed').addEventListener('click', () => {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(session.seed).then(
          () => showToast(`Đã sao chép mã đề: ${session.seed}`),
          () => showToast(`Mã đề hiện tại: ${session.seed}`)
        );
      } else {
        showToast(`Mã đề hiện tại: ${session.seed}`);
      }
    });

    // Nút trộn đề mới
    document.getElementById('btn-reshuffle').addEventListener('click', () => {
      const hasProgress =
        Object.keys(session.mcAnswers).length > 0 ||
        Object.keys(session.tfAnswers).length > 0 ||
        session.game.answeredCount > 0;
      if (hasProgress && !window.confirm('Trộn đề mới sẽ đặt lại bài làm hiện tại. Bạn chắc chắn muốn trộn đề mới?')) {
        return;
      }
      const newSeed = generateSeedCode();
      const params = new URLSearchParams({
        mode: session.mode,
        set: session.questionSet,
        seed: newSeed,
        time: String(session.timeLimit),
        timer: session.timerMode,
      });
      try { localStorage.removeItem(STORAGE_KEYS.SESSION); } catch (_) {}
      window.location.href = `quiz.html?${params.toString()}`;
    });

    /* --------------------------------------------------------------------
       PHẦN A: ENGINE DANH SÁCH 2 MỤC (Luyện tập & Thi thử THPT 2025)
       -------------------------------------------------------------------- */
    const listContainer = document.getElementById('list-mode-container');
    const blooketContainer = document.getElementById('blooket-mode-container');
    const panelMc = document.getElementById('panel-mc');
    const panelTf = document.getElementById('panel-tf');
    const tabMc = document.getElementById('tab-mc');
    const tabTf = document.getElementById('tab-tf');
    const navGridMc = document.getElementById('nav-grid-mc');
    const navGridTf = document.getElementById('nav-grid-tf');
    const chkOnlyWrong = document.getElementById('chk-only-wrong');
    const examResultPanel = document.getElementById('exam-result-panel');
    const btnSwitchSection = document.getElementById('btn-switch-section');

    let examClockHandle = null;
    let activeListFocusId = null;

    function startExamClock() {
      if (examClockHandle) clearInterval(examClockHandle);
      if (session.timerMode === 'off' || session.viewMode !== 'list' || session.submitted) {
        if (session.timerMode === 'off') examTimerBox.classList.add('hidden');
        return;
      }
      examTimerBox.classList.remove('hidden');

      const updateClockDisplay = () => {
        if (session.timerMode === 'down50') {
          const remain = Math.max(0, 50 * 60 - session.elapsedSec);
          examTimerText.textContent = formatDuration(remain);
          if (remain === 0 && session.mode === 'exam' && !session.submitted) {
            clearInterval(examClockHandle);
            finalizeExamSubmission(true);
          }
        } else {
          examTimerText.textContent = formatDuration(session.elapsedSec);
        }
      };

      updateClockDisplay();
      examClockHandle = setInterval(() => {
        session.elapsedSec += 1;
        updateClockDisplay();
        if (session.elapsedSec % 5 === 0) persistSession();
      }, 1000);
    }

    function updateProgressAndSidebar() {
      // Thanh tiến độ Phần I (Trắc nghiệm)
      const mcDone = deck.mcDeck.filter((q) => Boolean(session.mcAnswers[q.id])).length;
      const mcTotal = deck.mcDeck.length;
      document.getElementById('progress-mc-text').textContent = `${mcDone} / ${mcTotal}`;
      document.getElementById('progress-mc-fill').style.width = `${mcTotal ? Math.round((mcDone / mcTotal) * 100) : 0}%`;

      // Thanh tiến độ Phần II (Đúng/Sai)
      let tfDoneQuestions = 0;
      let tfDoneSubs = 0;
      deck.tfDeck.forEach((q) => {
        const map = session.tfAnswers[q.id] || {};
        const count = Object.keys(map).length;
        tfDoneSubs += count;
        if (count === 4) tfDoneQuestions += 1;
      });
      const tfTotal = deck.tfDeck.length;
      document.getElementById('progress-tf-text').textContent = `${tfDoneQuestions} / ${tfTotal} câu (${tfDoneSubs} / ${tfTotal * 4} ý)`;
      document.getElementById('progress-tf-fill').style.width = `${tfTotal ? Math.round((tfDoneSubs / (tfTotal * 4)) * 100) : 0}%`;

      // Lưới số câu Phần I
      navGridMc.innerHTML = deck.mcDeck.map((q) => {
        const picked = session.mcAnswers[q.id];
        const isFlagged = Boolean(session.flagged[q.id]);
        const reveal = session.submitted || (session.mode === 'practice' && Boolean(picked));
        let cls = 'nav-cell';
        if (reveal && picked) {
          cls += picked === q.correctKey ? ' correct' : ' wrong';
        } else if (reveal && !picked) {
          cls += ' wrong';
        } else if (isFlagged) {
          cls += ' flagged';
        } else if (picked) {
          cls += ' answered';
        }
        return `<button type="button" class="${cls}" data-jump-tab="mc" data-jump-id="${q.id}" title="Câu ${q.displayNumber} (Gốc #${q.originalNumber})">${q.displayNumber}</button>`;
      }).join('');

      // Lưới số câu Phần II
      navGridTf.innerHTML = deck.tfDeck.map((q) => {
        const map = session.tfAnswers[q.id] || {};
        const subCount = Object.keys(map).length;
        const isFlagged = Boolean(session.flagged[q.id]);
        let cls = 'nav-cell';

        if (session.submitted) {
          const allRight = q.statements.every((s) => map[s.key] === s.answer);
          cls += allRight ? ' correct' : ' wrong';
        } else if (session.mode === 'practice' && subCount === 4) {
          const allRight = q.statements.every((s) => map[s.key] === s.answer);
          cls += allRight ? ' correct' : ' wrong';
        } else if (isFlagged) {
          cls += ' flagged';
        } else if (subCount > 0) {
          cls += ' answered';
        }
        return `<button type="button" class="${cls}" data-jump-tab="tf" data-jump-id="${q.id}" title="Câu ${q.displayNumber} Đ/S (Gốc #${q.originalNumber})">${q.displayNumber}</button>`;
      }).join('');
    }

    function renderMcCardHtml(q) {
      const picked = session.mcAnswers[q.id];
      const isFlagged = Boolean(session.flagged[q.id]);
      const showFeedback = session.submitted || (session.mode === 'practice' && Boolean(picked));
      const isWrong = showFeedback && picked !== q.correctKey;

      if (chkOnlyWrong.checked && !isWrong) {
        return '';
      }

      const optsHtml = ['A', 'B', 'C', 'D'].map((key) => {
        let cls = 'option-card';
        if (showFeedback) {
          if (key === q.correctKey) cls += ' correct';
          else if (key === picked) cls += ' wrong';
        } else if (key === picked) {
          cls += ' selected';
        }
        const disabled = session.submitted ? 'disabled' : '';
        return `
          <button type="button" class="${cls}" data-mc-id="${q.id}" data-mc-opt="${key}" ${disabled} aria-pressed="${key === picked}">
            <span class="option-key">${key}</span>
            <span class="option-text">${escapeHtml(q.options[key])}</span>
          </button>
        `;
      }).join('');

      const expHtml = showFeedback ? `
        <div class="explanation-box ${picked === q.correctKey ? 'alert-success' : 'alert-error'}">
          <strong>${picked === q.correctKey ? '✅ Chính xác!' : `❌ Đáp án đúng: ${q.correctKey}.`}</strong>
          ${escapeHtml(q.explanation)}
        </div>
      ` : '';

      return `
        <article id="card-${q.id}" class="q-card ${isFlagged ? 'is-flagged' : ''}" data-card-id="${q.id}">
          <div class="q-header">
            <div class="q-title-row">
              <span class="q-num">Câu ${q.displayNumber}</span>
              <span class="badge">Câu gốc #${q.originalNumber}</span>
            </div>
            <button type="button" class="btn btn-ghost btn-sm" data-flag-id="${q.id}">
              ${isFlagged ? '🚩 Đã đánh dấu' : '🏳️ Xem lại'}
            </button>
          </div>
          <p class="q-stem">${escapeHtml(q.question)}</p>
          <div class="options-list">${optsHtml}</div>
          ${expHtml}
        </article>
      `;
    }

    function renderTfCardHtml(q) {
      const userMap = session.tfAnswers[q.id] || {};
      const isFlagged = Boolean(session.flagged[q.id]);

      const anyWrong = q.statements.some((s) => {
        const val = userMap[s.key];
        const showSub = session.submitted || (session.mode === 'practice' && typeof val === 'boolean');
        return showSub && val !== s.answer;
      });

      if (chkOnlyWrong.checked && !anyWrong) {
        return '';
      }

      const stmtsHtml = q.statements.map((s) => {
        const val = userMap[s.key];
        const showSub = session.submitted || (session.mode === 'practice' && typeof val === 'boolean');
        let rowCls = 'tf-row';
        if (showSub) {
          rowCls += val === s.answer ? ' correct' : ' wrong';
        }
        const disabled = session.submitted ? 'disabled' : '';
        return `
          <div class="${rowCls}">
            <div class="tf-row-top">
              <div class="tf-stmt-text"><strong>${s.key})</strong> ${escapeHtml(s.text)}</div>
              <div class="tf-toggle-group" role="group" aria-label="Nhận định ${s.key}">
                <button type="button" class="tf-toggle-btn ${val === true ? 'active-true' : ''}" data-tf-id="${q.id}" data-tf-key="${s.key}" data-tf-val="true" ${disabled}>Đúng</button>
                <button type="button" class="tf-toggle-btn ${val === false ? 'active-false' : ''}" data-tf-id="${q.id}" data-tf-key="${s.key}" data-tf-val="false" ${disabled}>Sai</button>
              </div>
            </div>
            ${showSub ? `
              <div class="explanation-box">
                <strong>${val === s.answer ? '✅ Chính xác!' : `❌ Đáp án đúng: ${s.answer ? 'ĐÚNG' : 'SAI'}.`}</strong>
                ${escapeHtml(s.explanation)}
              </div>
            ` : ''}
          </div>
        `;
      }).join('');

      let scoreBadge = '';
      if (session.submitted) {
        const subRight = q.statements.filter((s) => userMap[s.key] === s.answer).length;
        const pts = calcTrueFalsePoints(subRight);
        scoreBadge = `<span class="badge ${subRight === 4 ? 'badge-green' : 'badge-yellow'}">${subRight}/4 ý (+${pts} điểm)</span>`;
      }

      return `
        <article id="card-${q.id}" class="q-card ${isFlagged ? 'is-flagged' : ''}" data-card-id="${q.id}">
          <div class="q-header">
            <div class="q-title-row">
              <span class="q-num">Câu ${q.displayNumber} (Đúng/Sai)</span>
              <span class="badge">Câu gốc #${q.originalNumber}</span>
              ${scoreBadge}
            </div>
            <button type="button" class="btn btn-ghost btn-sm" data-flag-id="${q.id}">
              ${isFlagged ? '🚩 Đã đánh dấu' : '🏳️ Xem lại'}
            </button>
          </div>

          <div class="tf-passage-box">
            <p class="tf-intro">${escapeHtml(q.intro)}</p>
            <p class="tf-passage">${escapeHtml(q.passage)}</p>
            <p class="tf-source">${escapeHtml(q.source)}</p>
          </div>

          <div class="tf-statements">${stmtsHtml}</div>
        </article>
      `;
    }

    function renderListQuestions() {
      // Ẩn/hiện tab theo bộ câu hỏi đã chọn
      const hasMc = deck.mcDeck.length > 0;
      const hasTf = deck.tfDeck.length > 0;

      tabMc.classList.toggle('hidden', !hasMc);
      tabTf.classList.toggle('hidden', !hasTf);
      document.getElementById('progress-mc-wrap').classList.toggle('hidden', !hasMc);
      document.getElementById('progress-tf-wrap').classList.toggle('hidden', !hasTf);
      document.getElementById('sidebar-mc-section').classList.toggle('hidden', !hasMc);
      document.getElementById('sidebar-tf-section').classList.toggle('hidden', !hasTf);

      if (!hasMc) session.activeTab = 'tf';
      if (!hasTf) session.activeTab = 'mc';

      const mcHtml = deck.mcDeck.map(renderMcCardHtml).filter(Boolean).join('');
      const tfHtml = deck.tfDeck.map(renderTfCardHtml).filter(Boolean).join('');

      panelMc.innerHTML = mcHtml || '<div class="card"><p style="margin:0;color:var(--text-secondary);">Không có câu sai nào trong Phần I (hoặc bạn chưa làm câu nào).</p></div>';
      panelTf.innerHTML = tfHtml || '<div class="card"><p style="margin:0;color:var(--text-secondary);">Không có câu sai nào trong Phần II (hoặc bạn chưa làm câu nào).</p></div>';

      switchTab(session.activeTab);
      updateProgressAndSidebar();
      if (session.submitted) {
        renderExamResultSummary();
      } else {
        examResultPanel.classList.add('hidden');
      }
    }

    function switchTab(tab) {
      session.activeTab = tab;
      const isMc = tab === 'mc';
      tabMc.classList.toggle('active', isMc);
      tabTf.classList.toggle('active', !isMc);
      tabMc.setAttribute('aria-selected', String(isMc));
      tabTf.setAttribute('aria-selected', String(!isMc));
      panelMc.classList.toggle('hidden', !isMc);
      panelTf.classList.toggle('hidden', isMc);

      if (deck.mcDeck.length > 0 && deck.tfDeck.length > 0) {
        btnSwitchSection.classList.remove('hidden');
        btnSwitchSection.textContent = isMc ? 'Chuyển sang Phần II – Đúng/Sai →' : '← Quay lại Phần I – Trắc nghiệm';
      } else {
        btnSwitchSection.classList.add('hidden');
      }
      persistSession();
    }

    function renderExamResultSummary() {
      const g = gradeThpt2025(deck.mcDeck, deck.tfDeck, session.mcAnswers, session.tfAnswers);
      const b = getBlook(session.blookId);
      examResultPanel.classList.remove('hidden');
      examResultPanel.innerHTML = `
        <div class="podium-stand">
          <div style="font-size: 2.3rem;">${b.emoji}</div>
          <div style="font-weight: 800; font-size: 1rem;">${escapeHtml(session.playerName)}</div>
          <div style="font-size: 1.9rem; font-weight: 900;">${g.totalScore} / ${g.maxScore} điểm</div>
          <div style="font-size: 0.85rem; opacity: 0.92;">Quy đổi thang 10: <strong>${g.scale10} / 10</strong></div>
        </div>

        <div class="results-stats-grid">
          <div class="result-stat-box">
            <div class="result-stat-val">${g.mcCorrect} / ${g.mcTotal}</div>
            <div class="result-stat-label">Phần I Trắc nghiệm (${g.mcScore}/${g.mcMax} đ)</div>
          </div>
          <div class="result-stat-box">
            <div class="result-stat-val">${g.tfScore} / ${g.tfMax} đ</div>
            <div class="result-stat-label">Phần II Đúng/Sai (${g.tfSubCorrectTotal}/${g.tfSubTotal} ý đúng)</div>
          </div>
          <div class="result-stat-box">
            <div class="result-stat-val">${g.accuracy}%</div>
            <div class="result-stat-label">Độ chính xác chung</div>
          </div>
          <div class="result-stat-box">
            <div class="result-stat-val">${formatDuration(session.elapsedSec)}</div>
            <div class="result-stat-label">Thời gian làm bài</div>
          </div>
        </div>

        ${g.tfTotal > 0 ? `
          <p style="font-size: 0.88rem; color: var(--text-secondary); margin: 0 0 14px;">
            Chi tiết Phần II (THPT 2025): <strong>${g.tfBreakdown[4]}</strong> câu đúng 4/4 ý (1đ) •
            <strong>${g.tfBreakdown[3]}</strong> câu đúng 3/4 ý (0,5đ) •
            <strong>${g.tfBreakdown[2]}</strong> câu đúng 2/4 ý (0,25đ) •
            <strong>${g.tfBreakdown[1]}</strong> câu đúng 1/4 ý (0,1đ) •
            <strong>${g.tfBreakdown[0]}</strong> câu 0 ý (0đ).
          </p>
        ` : ''}

        <div style="display: flex; justify-content: center; gap: 10px; flex-wrap: wrap;">
          <button type="button" id="btn-exam-retry-new" class="btn btn-solid">🔀 Làm đề trộn mới</button>
          <a href="index.html" class="btn btn-outline">🏠 Về trang chủ</a>
        </div>
      `;

      const retryBtn = document.getElementById('btn-exam-retry-new');
      if (retryBtn) {
        retryBtn.addEventListener('click', () => document.getElementById('btn-reshuffle').click());
      }
    }

    function finalizeExamSubmission(autoTriggered = false) {
      session.submitted = true;
      session.finished = true;
      if (examClockHandle) clearInterval(examClockHandle);
      persistSession();
      syncToolbar();

      const g = gradeThpt2025(deck.mcDeck, deck.tfDeck, session.mcAnswers, session.tfAnswers);
      saveLeaderboardEntry({
        name: session.playerName,
        blookId: session.blookId,
        mode: 'exam',
        sortMetric: g.scale10,
        displayScore: `${g.totalScore}/${g.maxScore}đ (${g.scale10}/10)`,
        accuracy: g.accuracy,
        maxStreak: 0,
        seed: session.seed,
      });

      renderListQuestions();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      AudioFX.playVictory();
      if (g.accuracy >= 70) launchConfetti();
      showToast(autoTriggered ? 'Hết giờ! Hệ thống đã tự động nộp bài.' : `Đã nộp bài! Tổng điểm: ${g.totalScore}/${g.maxScore}`);
    }

    // Sự kiện Tabs & Chuyển phần
    tabMc.addEventListener('click', () => switchTab('mc'));
    tabTf.addEventListener('click', () => switchTab('tf'));
    btnSwitchSection.addEventListener('click', () => {
      switchTab(session.activeTab === 'mc' ? 'tf' : 'mc');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    document.getElementById('btn-scroll-top').addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    chkOnlyWrong.addEventListener('change', renderListQuestions);

    // Click chọn đáp án / Đánh dấu xem lại trên danh sách câu hỏi
    listContainer.addEventListener('click', (e) => {
      const mcBtn = e.target.closest('[data-mc-opt]');
      if (mcBtn && !session.submitted) {
        const id = mcBtn.dataset.mcId;
        const opt = mcBtn.dataset.mcOpt;
        activeListFocusId = id;
        session.mcAnswers[id] = opt;
        persistSession();

        if (session.mode === 'practice') {
          const qObj = deck.mcDeck.find((item) => item.id === id);
          if (qObj && qObj.correctKey === opt) AudioFX.playCorrect();
          else AudioFX.playWrong();
        }
        // Chỉ re-render card hiện tại để giữ vị trí cuộn mượt mà
        const qObj = deck.mcDeck.find((item) => item.id === id);
        const cardEl = document.getElementById(`card-${id}`);
        if (qObj && cardEl) {
          cardEl.outerHTML = renderMcCardHtml(qObj);
        }
        updateProgressAndSidebar();
        return;
      }

      const tfBtn = e.target.closest('[data-tf-val]');
      if (tfBtn && !session.submitted) {
        const id = tfBtn.dataset.tfId;
        const key = tfBtn.dataset.tfKey;
        const val = tfBtn.dataset.tfVal === 'true';
        activeListFocusId = id;
        if (!session.tfAnswers[id]) session.tfAnswers[id] = {};
        session.tfAnswers[id][key] = val;
        persistSession();

        const qObj = deck.tfDeck.find((item) => item.id === id);
        if (session.mode === 'practice' && qObj) {
          const st = qObj.statements.find((s) => s.key === key);
          if (st && st.answer === val) AudioFX.playCorrect();
          else AudioFX.playWrong();
        }
        const cardEl = document.getElementById(`card-${id}`);
        if (qObj && cardEl) {
          cardEl.outerHTML = renderTfCardHtml(qObj);
        }
        updateProgressAndSidebar();
        return;
      }

      const flagBtn = e.target.closest('[data-flag-id]');
      if (flagBtn) {
        const id = flagBtn.dataset.flagId;
        session.flagged[id] = !session.flagged[id];
        persistSession();
        const isMc = id.startsWith('mc-');
        const qObj = (isMc ? deck.mcDeck : deck.tfDeck).find((item) => item.id === id);
        const cardEl = document.getElementById(`card-${id}`);
        if (qObj && cardEl) {
          cardEl.outerHTML = isMc ? renderMcCardHtml(qObj) : renderTfCardHtml(qObj);
        }
        updateProgressAndSidebar();
        return;
      }

      const jumpBtn = e.target.closest('[data-jump-id]');
      if (jumpBtn) {
        const targetTab = jumpBtn.dataset.jumpTab;
        const id = jumpBtn.dataset.jumpId;
        if (chkOnlyWrong.checked) {
          chkOnlyWrong.checked = false;
          renderListQuestions();
        }
        switchTab(targetTab);
        activeListFocusId = id;
        const cardEl = document.getElementById(`card-${id}`);
        if (cardEl) {
          cardEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
        closeDrawer();
      }
    });

    // Drawer bảng câu hỏi trên mobile
    const sidebar = document.getElementById('exam-sidebar');
    const drawerBackdrop = document.getElementById('drawer-backdrop');
    const btnOpenDrawer = document.getElementById('btn-open-drawer');
    const btnCloseDrawer = document.getElementById('btn-close-drawer');

    function openDrawer() {
      sidebar.classList.add('open');
      drawerBackdrop.classList.add('open');
      btnCloseDrawer.classList.remove('hidden');
    }

    function closeDrawer() {
      sidebar.classList.remove('open');
      drawerBackdrop.classList.remove('open');
      btnCloseDrawer.classList.add('hidden');
    }

    btnOpenDrawer.addEventListener('click', openDrawer);
    btnCloseDrawer.addEventListener('click', closeDrawer);
    drawerBackdrop.addEventListener('click', closeDrawer);

    // Modal xác nhận nộp bài
    const submitModal = document.getElementById('submit-modal');
    const submitModalBody = document.getElementById('submit-modal-body');

    btnSubmitExam.addEventListener('click', () => {
      const mcDone = deck.mcDeck.filter((q) => Boolean(session.mcAnswers[q.id])).length;
      const tfDone = deck.tfDeck.filter((q) => Object.keys(session.tfAnswers[q.id] || {}).length === 4).length;
      const flaggedCount = Object.values(session.flagged).filter(Boolean).length;
      submitModalBody.innerHTML = `
        Bạn đã hoàn thành <strong>${mcDone}/${deck.mcDeck.length}</strong> câu Trắc nghiệm và
        <strong>${tfDone}/${deck.tfDeck.length}</strong> câu Đúng/Sai đủ 4 ý.<br />
        Số câu đang đánh dấu xem lại: <strong>${flaggedCount}</strong>.<br /><br />
        Sau khi nộp bài, hệ thống sẽ chấm điểm theo thang THPT 2025 và hiển thị toàn bộ giải thích.
      `;
      submitModal.classList.remove('hidden');
    });

    document.getElementById('btn-cancel-submit').addEventListener('click', () => {
      submitModal.classList.add('hidden');
    });

    document.getElementById('btn-confirm-submit').addEventListener('click', () => {
      submitModal.classList.add('hidden');
      finalizeExamSubmission(false);
    });

    /* --------------------------------------------------------------------
       PHẦN B: ENGINE GAME KIỂU BLOOKET (Classic, Gold Quest, Survival, Practice Game)
       -------------------------------------------------------------------- */
    const hudAvatar = document.getElementById('hud-blook-avatar');
    const hudPlayerName = document.getElementById('hud-player-name');
    const hudRoundLabel = document.getElementById('hud-round-label');
    const hudProgressPill = document.getElementById('hud-progress-pill');
    const hudScorePill = document.getElementById('hud-score-pill');
    const hudStreakPill = document.getElementById('hud-streak-pill');
    const hudLivesPill = document.getElementById('hud-lives-pill');
    const hudTimerPill = document.getElementById('hud-timer-pill');
    const gameTimerBar = document.getElementById('game-timer-bar');
    const gameTimerFill = document.getElementById('game-timer-fill');

    const gamePlayArea = document.getElementById('game-play-area');
    const gameQBadge = document.getElementById('game-q-badge');
    const gameOrigBadge = document.getElementById('game-orig-badge');
    const gameTfPassageBox = document.getElementById('game-tf-passage-box');
    const gameTfIntro = document.getElementById('game-tf-intro');
    const gameTfPassageText = document.getElementById('game-tf-passage-text');
    const gameTfSourceText = document.getElementById('game-tf-source-text');
    const gameTfPassageContent = document.getElementById('game-tf-passage-content');
    const btnTogglePassage = document.getElementById('btn-toggle-passage');
    const gameQText = document.getElementById('game-q-text');
    const gameMcGrid = document.getElementById('game-mc-grid');
    const gameTfGrid = document.getElementById('game-tf-grid');

    const gameFeedbackBanner = document.getElementById('game-feedback-banner');
    const gameFeedbackTitle = document.getElementById('game-feedback-title');
    const gameFeedbackAnswer = document.getElementById('game-feedback-answer');
    const gameFeedbackExp = document.getElementById('game-feedback-exp');
    const btnGameNext = document.getElementById('btn-game-next');
    const chkAutoNext = document.getElementById('chk-auto-next');

    const gameChestsPanel = document.getElementById('game-chests-panel');
    const chestsGrid = document.getElementById('chests-grid');
    const chestsSubtitle = document.getElementById('chests-subtitle');
    const chestsAfterBar = document.getElementById('chests-after-bar');
    const btnChestContinue = document.getElementById('btn-chest-continue');

    const gameIntermission = document.getElementById('game-intermission-panel');
    const intermissionStats = document.getElementById('intermission-stats');
    const gameResults = document.getElementById('game-results-panel');

    let qTimerInterval = null;
    let qTimeRemainMs = 0;
    let autoNextTimeout = null;
    let gameAwaitingNext = false;
    let gameAwaitingChest = false;
    let passageCollapsed = false;

    btnTogglePassage.addEventListener('click', () => {
      passageCollapsed = !passageCollapsed;
      gameTfPassageContent.classList.toggle('hidden', passageCollapsed);
      btnTogglePassage.textContent = passageCollapsed ? 'Mở rộng tư liệu ▼' : 'Thu gọn tư liệu ▲';
    });

    document.getElementById('btn-toggle-fullscreen').addEventListener('click', () => {
      const isFs = blooketContainer.classList.toggle('is-fullscreen');
      document.getElementById('btn-toggle-fullscreen').textContent = isFs ? '✕ Thu nhỏ' : '⛶ Toàn màn hình';
    });

    document.getElementById('btn-finish-game-early').addEventListener('click', () => {
      if (session.game.answeredCount === 0 || window.confirm('Kết thúc lượt chơi ngay và xem tổng kết?')) {
        finishGame(false);
      }
    });

    function clearGameTimers() {
      if (qTimerInterval) clearInterval(qTimerInterval);
      if (autoNextTimeout) clearTimeout(autoNextTimeout);
      qTimerInterval = null;
      autoNextTimeout = null;
    }

    function updateGameHud() {
      const g = session.game;
      const b = getBlook(session.blookId);
      hudAvatar.textContent = b.emoji;
      hudAvatar.style.background = b.bg;
      hudPlayerName.textContent = session.playerName;

      const isMcRound = g.round === 'mc';
      hudRoundLabel.textContent = isMcRound ? 'Vòng 1: Trắc nghiệm' : 'Vòng 2: Đúng / Sai';

      if (isMcRound) {
        hudProgressPill.textContent = `Câu ${Math.min(g.mcIndex + 1, deck.mcDeck.length)} / ${deck.mcDeck.length}`;
      } else {
        hudProgressPill.textContent = `Đ/S ${Math.min(g.tfIndex + 1, deck.tfDeck.length)}/${deck.tfDeck.length} (${['a', 'b', 'c', 'd'][g.tfSubIndex]})`;
      }

      if (session.mode === 'gold') {
        hudScorePill.textContent = `🪙 ${g.gold.toLocaleString('vi-VN')} vàng`;
      } else {
        hudScorePill.textContent = `⭐ ${g.score.toLocaleString('vi-VN')} điểm`;
      }

      const mult = Math.min(5, 1 + Math.floor(g.streak / 3));
      hudStreakPill.textContent = `🔥 x${mult} (${g.streak})`;

      if (session.mode === 'survival') {
        hudLivesPill.classList.remove('hidden');
        hudLivesPill.textContent = '❤️'.repeat(Math.max(0, g.lives)) + '🖤'.repeat(Math.max(0, 3 - g.lives));
      } else {
        hudLivesPill.classList.add('hidden');
      }
    }

    function startQuestionCountdown(onTimeout) {
      clearGameTimers();
      const useTimer = session.mode !== 'practice' && session.timeLimit > 0;
      if (!useTimer) {
        hudTimerPill.textContent = '∞ Không giới hạn';
        gameTimerBar.classList.add('hidden');
        return;
      }

      gameTimerBar.classList.remove('hidden');
      const totalMs = session.timeLimit * 1000;
      qTimeRemainMs = totalMs;
      gameTimerFill.style.width = '100%';
      hudTimerPill.textContent = `⏳ ${session.timeLimit}s`;

      qTimerInterval = setInterval(() => {
        qTimeRemainMs -= 100;
        if (qTimeRemainMs <= 0) {
          qTimeRemainMs = 0;
          gameTimerFill.style.width = '0%';
          hudTimerPill.textContent = '⏳ 0s';
          clearGameTimers();
          onTimeout();
        } else {
          gameTimerFill.style.width = `${(qTimeRemainMs / totalMs) * 100}%`;
          hudTimerPill.textContent = `⏳ ${Math.ceil(qTimeRemainMs / 1000)}s`;
        }
      }, 100);
    }

    function renderCurrentGameStep() {
      clearGameTimers();
      gameAwaitingNext = false;
      gameAwaitingChest = false;
      gameFeedbackBanner.classList.add('hidden');
      gameChestsPanel.classList.add('hidden');
      gameIntermission.classList.add('hidden');
      gameResults.classList.add('hidden');
      gamePlayArea.classList.remove('hidden');

      const g = session.game;
      if (g.round === 'mc' && g.mcIndex >= deck.mcDeck.length) {
        if (deck.tfDeck.length > 0) {
          // Chuyển vòng 1 -> vòng 2
          gamePlayArea.classList.add('hidden');
          gameIntermission.classList.remove('hidden');
          intermissionStats.textContent = `Bạn đã hoàn thành ${deck.mcDeck.length} câu Trắc nghiệm! Điểm hiện tại: ${session.mode === 'gold' ? `${g.gold} vàng` : `${g.score} điểm`} • Độ chính xác: ${g.answeredCount ? Math.round((g.correctCount / g.answeredCount) * 100) : 0}%.`;
          return;
        }
        finishGame(true);
        return;
      }

      if (g.round === 'tf' && g.tfIndex >= deck.tfDeck.length) {
        finishGame(true);
        return;
      }

      updateGameHud();

      if (g.round === 'mc') {
        const q = deck.mcDeck[g.mcIndex];
        gameQBadge.textContent = `Vòng 1 • Câu ${q.displayNumber}/${deck.mcDeck.length}`;
        gameOrigBadge.textContent = `Câu gốc #${q.originalNumber}`;
        gameTfPassageBox.classList.add('hidden');
        gameQText.textContent = q.question;

        gameMcGrid.classList.remove('hidden');
        gameTfGrid.classList.add('hidden');

        const tileColors = ['blook-tile-yellow', 'blook-tile-blue', 'blook-tile-green', 'blook-tile-red'];
        const keys = ['A', 'B', 'C', 'D'];
        gameMcGrid.innerHTML = keys.map((k, idx) => `
          <button type="button" class="blook-tile ${tileColors[idx]}" data-game-mc="${k}">
            <span class="blook-tile-key">${idx + 1}</span>
            <span><strong>${k}.</strong> ${escapeHtml(q.options[k])}</span>
          </button>
        `).join('');

        startQuestionCountdown(() => handleGameMcAnswer(null));
      } else {
        const q = deck.tfDeck[g.tfIndex];
        const stmt = q.statements[g.tfSubIndex];
        gameQBadge.textContent = `Vòng 2 • Câu Đ/S ${q.displayNumber}/${deck.tfDeck.length} • Ý ${stmt.key})`;
        gameOrigBadge.textContent = `Câu gốc #${q.originalNumber}`;

        gameTfPassageBox.classList.remove('hidden');
        gameTfIntro.textContent = q.intro;
        gameTfPassageText.textContent = q.passage;
        gameTfSourceText.textContent = q.source;
        gameTfPassageContent.classList.toggle('hidden', passageCollapsed);

        gameQText.textContent = `Nhận định ${stmt.key}) ${stmt.text}`;
        gameMcGrid.classList.add('hidden');
        gameTfGrid.classList.remove('hidden');

        gameTfGrid.innerHTML = `
          <button type="button" class="blook-tile blook-tile-green" data-game-tf="true">
            <span class="blook-tile-key">1</span>
            <span>✅ ĐÚNG</span>
          </button>
          <button type="button" class="blook-tile blook-tile-red" data-game-tf="false">
            <span class="blook-tile blook-tile-key">2</span>
            <span>❌ SAI</span>
          </button>
        `;

        startQuestionCountdown(() => handleGameTfAnswer(null));
      }
    }

    function applyGameOutcome(isCorrect, info) {
      const g = session.game;
      g.answeredCount += 1;

      let gained = 0;
      if (isCorrect) {
        g.correctCount += 1;
        g.streak += 1;
        if (g.streak > g.maxStreak) g.maxStreak = g.streak;
        const mult = Math.min(5, 1 + Math.floor(g.streak / 3));
        const speedRatio = session.timeLimit > 0 && session.mode !== 'practice'
          ? qTimeRemainMs / (session.timeLimit * 1000)
          : 0.5;
        gained = Math.round((100 + 100 * speedRatio) * mult);
        g.score += gained;
        AudioFX.playCorrect();
      } else {
        g.streak = 0;
        g.wrongLog.push(info);
        if (session.mode === 'survival') {
          g.lives = Math.max(0, g.lives - 1);
          blooketContainer.classList.add('animate-shake');
          setTimeout(() => blooketContainer.classList.remove('animate-shake'), 380);
        }
        AudioFX.playWrong();
      }

      updateGameHud();
      persistSession();

      // Hiển thị feedback tức thì
      gameFeedbackBanner.classList.remove('hidden', 'is-correct', 'is-wrong');
      gameFeedbackBanner.classList.add(isCorrect ? 'is-correct' : 'is-wrong');

      if (isCorrect) {
        gameFeedbackTitle.textContent = session.mode === 'gold'
          ? '✅ Chính xác! Chuẩn bị mở rương báu...'
          : `✅ Chính xác! +${gained} điểm`;
      } else {
        gameFeedbackTitle.textContent = info.timedOut
          ? '⏰ Hết giờ rồi!'
          : (session.mode === 'survival' ? '❌ Sai rồi! Mất 1 mạng ❤️' : '❌ Sai rồi!');
      }

      gameFeedbackAnswer.textContent = `Đáp án đúng: ${info.correctLabel}`;
      gameFeedbackExp.textContent = info.explanation;

      if (!isCorrect && session.mode === 'survival' && g.lives <= 0) {
        btnGameNext.textContent = 'Xem kết quả →';
      } else {
        btnGameNext.textContent = 'Tiếp tục →';
      }

      if (isCorrect && session.mode === 'gold') {
        openGoldChests();
      } else {
        gameAwaitingNext = true;
        if (chkAutoNext.checked && !(session.mode === 'survival' && g.lives <= 0)) {
          autoNextTimeout = setTimeout(advanceGameStep, 2600);
        }
      }
    }

    function handleGameMcAnswer(pickedKey) {
      if (gameAwaitingNext || gameAwaitingChest) return;
      clearGameTimers();
      const q = deck.mcDeck[session.game.mcIndex];
      if (pickedKey) {
        session.mcAnswers[q.id] = pickedKey;
      }

      // Hiệu ứng ô Blooket
      gameMcGrid.querySelectorAll('[data-game-mc]').forEach((btn) => {
        btn.disabled = true;
        const k = btn.dataset.gameMc;
        if (k === pickedKey) btn.classList.add('is-picked');
        if (k === q.correctKey) btn.classList.add('is-correct-reveal');
        else if (k !== pickedKey) btn.classList.add('is-dimmed');
      });

      const isCorrect = pickedKey === q.correctKey;
      applyGameOutcome(isCorrect, {
        timedOut: pickedKey === null,
        label: `Phần I – Câu gốc #${q.originalNumber}`,
        question: q.question,
        userLabel: pickedKey ? `${pickedKey}. ${q.options[pickedKey]}` : 'Hết giờ / Chưa chọn',
        correctLabel: `${q.correctKey}. ${q.options[q.correctKey]}`,
        explanation: q.explanation,
      });
    }

    function handleGameTfAnswer(pickedBool) {
      if (gameAwaitingNext || gameAwaitingChest) return;
      clearGameTimers();
      const q = deck.tfDeck[session.game.tfIndex];
      const stmt = q.statements[session.game.tfSubIndex];
      if (typeof pickedBool === 'boolean') {
        if (!session.tfAnswers[q.id]) session.tfAnswers[q.id] = {};
        session.tfAnswers[q.id][stmt.key] = pickedBool;
      }

      gameTfGrid.querySelectorAll('[data-game-tf]').forEach((btn) => {
        btn.disabled = true;
        const val = btn.dataset.gameTf === 'true';
        if (val === pickedBool) btn.classList.add('is-picked');
        if (val === stmt.answer) btn.classList.add('is-correct-reveal');
        else if (val !== pickedBool) btn.classList.add('is-dimmed');
      });

      const isCorrect = pickedBool === stmt.answer;
      applyGameOutcome(isCorrect, {
        timedOut: pickedBool === null,
        label: `Phần II – Câu gốc #${q.originalNumber} (ý ${stmt.key})`,
        question: stmt.text,
        userLabel: pickedBool === null ? 'Hết giờ / Chưa chọn' : (pickedBool ? 'Đúng' : 'Sai'),
        correctLabel: stmt.answer ? 'Đúng' : 'Sai',
        explanation: stmt.explanation,
      });
    }

    function openGoldChests() {
      gameAwaitingChest = true;
      gameChestsPanel.classList.remove('hidden');
      chestsAfterBar.classList.add('hidden');
      chestsSubtitle.innerHTML = 'Nhấn phím <strong>1, 2, 3</strong> hoặc bấm trực tiếp vào một rương!';

      const pool = [
        { label: '+150 Vàng', apply: (g) => g + 150, icon: '💰' },
        { label: '+300 Vàng', apply: (g) => g + 300, icon: '💎' },
        { label: '+500 Vàng', apply: (g) => g + 500, icon: '👑' },
        { label: 'Nhân đôi (x2)', apply: (g) => Math.max(200, g * 2), icon: '⚡' },
        { label: 'Nhân ba (x3)', apply: (g) => Math.max(300, g * 3), icon: '🌟' },
        { label: 'Mất 25% Vàng!', apply: (g) => Math.floor(g * 0.75), icon: '💣' },
        { label: 'Rương rỗng (+50)', apply: (g) => g + 50, icon: '📦' },
      ];

      // Chọn 3 phần thưởng ngẫu nhiên cho 3 rương
      const chosenRewards = [];
      for (let i = 0; i < 3; i++) {
        chosenRewards.push(pool[Math.floor(Math.random() * pool.length)]);
      }

      chestsGrid.innerHTML = chosenRewards.map((_, idx) => `
        <button type="button" class="chest-btn" data-chest-idx="${idx}">
          <span style="font-size: 2.8rem;">🧰</span>
          <strong>Rương #${idx + 1}</strong>
          <span class="badge">Phím ${idx + 1}</span>
        </button>
      `).join('');

      const pickChest = (idx) => {
        if (!gameAwaitingChest) return;
        gameAwaitingChest = false;
        const reward = chosenRewards[idx];
        session.game.gold = reward.apply(session.game.gold);
        AudioFX.playChest();
        updateGameHud();
        persistSession();

        chestsGrid.querySelectorAll('.chest-btn').forEach((btn, i) => {
          btn.disabled = true;
          const r = chosenRewards[i];
          if (i === idx) btn.classList.add('is-chosen');
          btn.innerHTML = `
            <span style="font-size: 2.5rem;">${r.icon}</span>
            <strong>${r.label}</strong>
            <span class="badge ${i === idx ? 'badge-yellow' : ''}">${i === idx ? 'Bạn đã chọn' : 'Rương còn lại'}</span>
          `;
        });
        chestsSubtitle.innerHTML = `Kết quả: <strong>${reward.icon} ${reward.label}</strong> — Tổng vàng hiện có: <strong>${session.game.gold.toLocaleString('vi-VN')} 🪙</strong>`;
        chestsAfterBar.classList.remove('hidden');
        gameAwaitingNext = true;
      };

      chestsGrid.onclick = (e) => {
        const btn = e.target.closest('[data-chest-idx]');
        if (btn) pickChest(Number(btn.dataset.chestIdx));
      };
    }

    function advanceGameStep() {
      clearGameTimers();
      const g = session.game;
      if (session.mode === 'survival' && g.lives <= 0) {
        finishGame(false);
        return;
      }

      if (g.round === 'mc') {
        g.mcIndex += 1;
      } else {
        g.tfSubIndex += 1;
        if (g.tfSubIndex >= 4) {
          g.tfSubIndex = 0;
          g.tfIndex += 1;
        }
      }
      persistSession();
      renderCurrentGameStep();
    }

    function finishGame(completedAll) {
      clearGameTimers();
      session.finished = true;
      persistSession();

      gamePlayArea.classList.add('hidden');
      gameIntermission.classList.add('hidden');
      gameResults.classList.remove('hidden');

      const g = session.game;
      const b = getBlook(session.blookId);
      const accuracy = g.answeredCount > 0 ? Math.round((g.correctCount / g.answeredCount) * 100) : 0;

      const sortMetric = session.mode === 'gold' ? g.gold : g.score;
      const displayScore = session.mode === 'gold'
        ? `${g.gold.toLocaleString('vi-VN')} 🪙`
        : `${g.score.toLocaleString('vi-VN')} điểm`;

      if (g.answeredCount > 0 && session.mode !== 'practice') {
        saveLeaderboardEntry({
          name: session.playerName,
          blookId: session.blookId,
          mode: session.mode,
          sortMetric,
          displayScore,
          accuracy,
          maxStreak: g.maxStreak,
          seed: session.seed,
        });
      }

      const lbTop = loadLeaderboard().filter((item) => item.mode === session.mode).slice(0, 5);
      const wrongHtml = g.wrongLog.length === 0
        ? '<p style="color: var(--green-400); font-weight: 700;">🎉 Tuyệt vời! Bạn không làm sai câu nào!</p>'
        : g.wrongLog.map((w, i) => `
            <div class="q-card" style="text-align: left; margin-bottom: 10px;">
              <div class="q-title-row" style="margin-bottom: 6px;">
                <span class="badge badge-red">Sai #${i + 1}</span>
                <span class="badge">${escapeHtml(w.label)}</span>
              </div>
              <p style="margin: 0 0 6px; font-weight: 700;">${escapeHtml(w.question)}</p>
              <p style="margin: 0 0 4px; font-size: 0.88rem; color: var(--red-400);">Bạn chọn: ${escapeHtml(w.userLabel)}</p>
              <p style="margin: 0 0 6px; font-size: 0.88rem; color: var(--green-400);">Đáp án đúng: ${escapeHtml(w.correctLabel)}</p>
              <p style="margin: 0; font-size: 0.86rem; color: var(--text-secondary);">${escapeHtml(w.explanation)}</p>
            </div>
          `).join('');

      const titleMsg = session.mode === 'survival' && g.lives <= 0
        ? '💀 Hết mạng rồi! Thử lại nhé!'
        : (completedAll ? '🏆 Hoàn thành xuất sắc!' : '🏁 Tổng kết lượt chơi');

      gameResults.innerHTML = `
        <div class="podium-card">
          <h2 style="margin: 0; font-size: 1.8rem; font-weight: 900;">${titleMsg}</h2>
          <div class="podium-stand">
            <div style="font-size: 2.8rem;">${b.emoji}</div>
            <div style="font-weight: 800;">${escapeHtml(session.playerName)}</div>
            <div style="font-size: 2rem; font-weight: 900;">${displayScore}</div>
          </div>

          <div class="results-stats-grid">
            <div class="result-stat-box">
              <div class="result-stat-val">${g.correctCount} / ${g.answeredCount}</div>
              <div class="result-stat-label">Số lượt đúng</div>
            </div>
            <div class="result-stat-box">
              <div class="result-stat-val">${accuracy}%</div>
              <div class="result-stat-label">Độ chính xác</div>
            </div>
            <div class="result-stat-box">
              <div class="result-stat-val">🔥 ${g.maxStreak}</div>
              <div class="result-stat-label">Chuỗi dài nhất</div>
            </div>
            <div class="result-stat-box">
              <div class="result-stat-val"><code>${escapeHtml(session.seed)}</code></div>
              <div class="result-stat-label">Mã đề</div>
            </div>
          </div>

          <div style="display: flex; justify-content: center; gap: 10px; flex-wrap: wrap;">
            <button type="button" id="btn-play-again" class="btn btn-solid btn-lg">🔄 Chơi lại (Trộn mới)</button>
            <a href="index.html" class="btn btn-outline btn-lg">🏠 Về trang chủ</a>
          </div>
        </div>

        ${lbTop.length > 0 ? `
          <div class="card" style="margin-top: 20px;">
            <h3 class="section-title" style="margin-bottom: 10px;">🏆 Top 5 bảng xếp hạng (${escapeHtml(MODE_LABELS[session.mode] || session.mode)})</h3>
            <div class="table-wrap">
              <table class="table">
                <thead><tr><th>#</th><th>Người chơi</th><th>Điểm / Vàng</th><th>Chính xác</th><th>Chuỗi</th></tr></thead>
                <tbody>
                  ${lbTop.map((row, i) => `
                    <tr>
                      <td>${i + 1}</td>
                      <td>${getBlook(row.blookId).emoji} <strong>${escapeHtml(row.name)}</strong></td>
                      <td><strong>${escapeHtml(row.displayScore)}</strong></td>
                      <td>${row.accuracy}%</td>
                      <td>🔥 ${row.maxStreak || 0}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>
        ` : ''}

        <div class="card" style="margin-top: 20px;">
          <h3 class="section-title" style="margin-bottom: 12px;">📝 Ôn lại các câu làm sai (${g.wrongLog.length})</h3>
          ${wrongHtml}
        </div>
      `;

      document.getElementById('btn-play-again').addEventListener('click', () => {
        document.getElementById('btn-reshuffle').click();
      });

      AudioFX.playVictory();
      if (accuracy >= 65 || g.gold >= 500 || g.score >= 1000) {
        launchConfetti();
      }
    }

    gameMcGrid.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-game-mc]');
      if (btn) handleGameMcAnswer(btn.dataset.gameMc);
    });

    gameTfGrid.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-game-tf]');
      if (btn) handleGameTfAnswer(btn.dataset.gameTf === 'true');
    });

    btnGameNext.addEventListener('click', advanceGameStep);
    btnChestContinue.addEventListener('click', advanceGameStep);

    document.getElementById('btn-start-round2').addEventListener('click', () => {
      session.game.round = 'tf';
      session.game.tfIndex = 0;
      session.game.tfSubIndex = 0;
      persistSession();
      renderCurrentGameStep();
    });

    // Chuyển đổi giữa Danh sách và Thẻ Blooket trong chế độ Luyện tập
    practiceViewSwitch.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-view]');
      if (!btn) return;
      session.viewMode = btn.dataset.view;
      persistSession();
      syncToolbar();
      activateCurrentView();
    });

    function activateCurrentView() {
      clearGameTimers();
      if (session.viewMode === 'game') {
        listContainer.classList.add('hidden');
        blooketContainer.classList.remove('hidden');
        examTimerBox.classList.add('hidden');
        renderCurrentGameStep();
      } else {
        blooketContainer.classList.add('hidden');
        listContainer.classList.remove('hidden');
        renderListQuestions();
        startExamClock();
      }
    }

    // Điều hướng bàn phím (1–4, A–D, ←/→, Enter, Escape)
    document.addEventListener('keydown', (e) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) return;

      if (e.key === 'Escape') {
        submitModal.classList.add('hidden');
        closeDrawer();
        return;
      }

      if (session.viewMode === 'game') {
        if (gameAwaitingChest) {
          if (['1', '2', '3'].includes(e.key)) {
            const chest = chestsGrid.querySelector(`[data-chest-idx="${Number(e.key) - 1}"]`);
            if (chest) chest.click();
          }
          return;
        }
        if (gameAwaitingNext) {
          if (e.key === 'Enter' || e.key === 'ArrowRight' || e.key === ' ') {
            e.preventDefault();
            advanceGameStep();
          }
          return;
        }
        if (session.game.round === 'mc') {
          const map = { '1': 'A', '2': 'B', '3': 'C', '4': 'D', a: 'A', b: 'B', c: 'C', d: 'D' };
          const key = map[e.key.toLowerCase()];
          if (key) handleGameMcAnswer(key);
        } else {
          const k = e.key.toLowerCase();
          if (k === '1' || k === 'd') handleGameTfAnswer(true);
          if (k === '2' || k === 's') handleGameTfAnswer(false);
        }
        return;
      }

      // Chế độ Danh sách: phím A–D / 1–4 chọn cho câu MC đang focus; ←/→ nhảy câu
      if (session.activeTab === 'mc' && deck.mcDeck.length > 0) {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          const curIdx = activeListFocusId
            ? deck.mcDeck.findIndex((q) => q.id === activeListFocusId)
            : -1;
          const nextIdx = e.key === 'ArrowRight'
            ? Math.min(deck.mcDeck.length - 1, curIdx + 1)
            : Math.max(0, curIdx - 1);
          const targetQ = deck.mcDeck[nextIdx];
          if (targetQ) {
            activeListFocusId = targetQ.id;
            const el = document.getElementById(`card-${targetQ.id}`);
            if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
          return;
        }
        const map = { '1': 'A', '2': 'B', '3': 'C', '4': 'D', a: 'A', b: 'B', c: 'C', d: 'D' };
        const chosen = map[e.key.toLowerCase()];
        if (chosen && activeListFocusId && !session.submitted) {
          const btn = document.querySelector(`[data-mc-id="${activeListFocusId}"][data-mc-opt="${chosen}"]`);
          if (btn) btn.click();
        }
      } else if (session.activeTab === 'tf' && deck.tfDeck.length > 0) {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          const curIdx = activeListFocusId
            ? deck.tfDeck.findIndex((q) => q.id === activeListFocusId)
            : -1;
          const nextIdx = e.key === 'ArrowRight'
            ? Math.min(deck.tfDeck.length - 1, curIdx + 1)
            : Math.max(0, curIdx - 1);
          const targetQ = deck.tfDeck[nextIdx];
          if (targetQ) {
            activeListFocusId = targetQ.id;
            const el = document.getElementById(`card-${targetQ.id}`);
            if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        }
      }
    });

    activateCurrentView();
  }

  /* ========================================================================
     7. TRANG TRA CỨU TOÀN BỘ 103 ĐÁP ÁN (answers.html)
     ======================================================================== */

  function initAnswersPage() {
    if (!window.QUIZ_DATA) return;
    const { multipleChoice, trueFalse } = window.QUIZ_DATA;

    const searchInput = document.getElementById('answers-search');
    const matchBadge = document.getElementById('answers-match-badge');
    const compactMcGrid = document.getElementById('compact-mc-grid');
    const compactTfGrid = document.getElementById('compact-tf-grid');
    const mcSection = document.getElementById('answers-mc-section');
    const tfSection = document.getElementById('answers-tf-section');
    const mcList = document.getElementById('answers-mc-list');
    const tfList = document.getElementById('answers-tf-list');
    const compactContainer = document.getElementById('compact-grid-container');
    const btnToggleCompact = document.getElementById('btn-toggle-compact');

    let currentTab = 'all';

    // Render bảng đáp án rút gọn
    compactMcGrid.innerHTML = multipleChoice.map((q) => `
      <a href="#ans-${q.id}" class="compact-cell" data-ans-jump="mc">
        ${q.number}-${q.answer}
      </a>
    `).join('');

    compactTfGrid.innerHTML = trueFalse.map((q) => {
      const summary = q.statements.map((s) => `${s.key}-${s.answer ? 'Đ' : 'S'}`).join(', ');
      return `
        <a href="#ans-${q.id}" class="compact-cell" data-ans-jump="tf" style="justify-content: flex-start; padding: 8px 10px;">
          Câu ${q.number}: ${summary}
        </a>
      `;
    }).join('');

    btnToggleCompact.addEventListener('click', () => {
      const hidden = compactContainer.classList.toggle('hidden');
      btnToggleCompact.textContent = hidden ? 'Mở bảng rút gọn ▼' : 'Thu gọn bảng ▲';
    });

    document.getElementById('btn-print-answers').addEventListener('click', () => {
      window.print();
    });

    document.querySelectorAll('[data-ans-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        currentTab = btn.dataset.ansTab;
        document.querySelectorAll('[data-ans-tab]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        renderAnswers();
      });
    });

    function renderAnswers() {
      const rawQuery = searchInput.value.trim();
      const normQuery = stripVietnameseTones(rawQuery);

      const filteredMc = multipleChoice.filter((q) => {
        if (currentTab === 'tf') return false;
        if (!normQuery) return true;
        const blob = stripVietnameseTones(
          `cau ${q.number} ${q.question} ${q.options.A} ${q.options.B} ${q.options.C} ${q.options.D} ${q.explanation}`
        );
        return blob.includes(normQuery);
      });

      const filteredTf = trueFalse.filter((q) => {
        if (currentTab === 'mc') return false;
        if (!normQuery) return true;
        const stText = q.statements.map((s) => `${s.text} ${s.explanation}`).join(' ');
        const blob = stripVietnameseTones(`cau ${q.number} ${q.passage} ${q.source} ${stText}`);
        return blob.includes(normQuery);
      });

      mcSection.classList.toggle('hidden', currentTab === 'tf' || filteredMc.length === 0);
      tfSection.classList.toggle('hidden', currentTab === 'mc' || filteredTf.length === 0);

      matchBadge.textContent = `${filteredMc.length + filteredTf.length} / 103 câu`;

      mcList.innerHTML = filteredMc.map((q) => `
        <article id="ans-${q.id}" class="q-card">
          <div class="q-header">
            <div class="q-title-row">
              <span class="q-num">Câu ${q.number}</span>
              <span class="badge badge-green">Đáp án: ${q.answer}</span>
            </div>
          </div>
          <p class="q-stem">${escapeHtml(q.question)}</p>
          <div class="options-list">
            ${['A', 'B', 'C', 'D'].map((k) => `
              <div class="option-card ${k === q.answer ? 'correct' : ''}">
                <span class="option-key">${k}</span>
                <span class="option-text">${escapeHtml(q.options[k])}</span>
              </div>
            `).join('')}
          </div>
          <div class="explanation-box">
            <strong>💡 Giải thích:</strong> ${escapeHtml(q.explanation)}
          </div>
        </article>
      `).join('');

      tfList.innerHTML = filteredTf.map((q) => `
        <article id="ans-${q.id}" class="q-card">
          <div class="q-header">
            <div class="q-title-row">
              <span class="q-num">Câu ${q.number} (Đúng / Sai)</span>
              <span class="badge badge-teal">${q.statements.map((s) => `${s.key}-${s.answer ? 'Đ' : 'S'}`).join(' • ')}</span>
            </div>
          </div>

          <div class="tf-passage-box">
            <p class="tf-intro">${escapeHtml(q.intro)}</p>
            <p class="tf-passage">${escapeHtml(q.passage)}</p>
            <p class="tf-source">${escapeHtml(q.source)}</p>
          </div>

          <div class="tf-statements">
            ${q.statements.map((s) => `
              <div class="tf-row ${s.answer ? 'correct' : 'wrong'}">
                <div class="tf-row-top">
                  <div class="tf-stmt-text"><strong>${s.key})</strong> ${escapeHtml(s.text)}</div>
                  <span class="badge ${s.answer ? 'badge-green' : 'badge-red'}">${s.answer ? 'ĐÚNG' : 'SAI'}</span>
                </div>
                <div class="explanation-box">
                  <strong>💡 Giải thích:</strong> ${escapeHtml(s.explanation)}
                </div>
              </div>
            `).join('')}
          </div>
        </article>
      `).join('');
    }

    searchInput.addEventListener('input', renderAnswers);
    renderAnswers();
  }

  /* ========================================================================
     8. KHỞI TẠO & EXPORT MODULE KIỂM THỬ
     ======================================================================== */

  if (typeof document !== 'undefined') {
    const boot = () => {
      const page = document.body ? document.body.dataset.page : '';
      if (page === 'home') initHomePage();
      else if (page === 'quiz') initQuizPage();
      else if (page === 'answers') initAnswersPage();
    };
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', boot);
    } else {
      boot();
    }
  }

  // Export các hàm thuần để script kiểm thử Node.js kiểm tra được logic trộn đề & chấm điểm
  if (typeof window !== 'undefined') {
    window.HPQCore = {
      buildShuffledDeck,
      calcTrueFalsePoints,
      gradeThpt2025,
      shuffleArray,
      createRng,
    };
  }
})();

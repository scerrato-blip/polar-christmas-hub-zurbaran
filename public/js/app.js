import { initSnowfall, spawnReaction, escapeHtml } from './snow.js';
import { SFX } from './audio.js';
import { RoomAPI, renderQrSvg } from './api-client.js';
import { COURSES_META, ALLOWED_COURSE_ORDER } from './pool.js';
import { renderHostHub } from './host-hub.js';
import { mountStudentClient } from './student-client.js';

const AVATARS = ['🦌', '🧝', '⛄', '🎅', '🍪', '🐧', '🎄', '⭐', '🦊', '🦉'];
const STORAGE_TEACHER_PW = 'polar_teacher_pw_v1';
const STORAGE_HOST_SESSION = 'polar_host_session_v1';
const STORAGE_STUDENT_SESSION = 'polar_student_session_v1';

function safeGet(storeName, key, fallback = '') {
  try {
    const s = storeName === 'local' ? window.localStorage : window.sessionStorage;
    const val = s ? s.getItem(key) : null;
    return val !== null ? val : fallback;
  } catch (_) {
    return fallback;
  }
}

function safeSet(storeName, key, value) {
  try {
    const s = storeName === 'local' ? window.localStorage : window.sessionStorage;
    if (s) s.setItem(key, value);
  } catch (_) { }
}

function safeRemove(storeName, key) {
  try {
    const s = storeName === 'local' ? window.localStorage : window.sessionStorage;
    if (s) s.removeItem(key);
  } catch (_) { }
}

const state = {
  view: 'landing', // 'landing' | 'host' | 'student'
  theme: safeGet('local', 'polar_theme', 'dark'),
  teacherPassword: safeGet('session', STORAGE_TEACHER_PW, ''),
  host: {
    mode: 'live', // 'live' | 'turn'
    pin: '',
    hostToken: '',
    course: '3ESO',
    unitScope: 'dec',
    includeChristmas: true,
    giftStealEnabled: true,
    grinchEnabled: true,
    phase: 'hub', // 'hub' | 'playing' | 'gift' | 'grinch' | 'podium'
    gameId: null,
    multiplier: 1,
    adventOpened: [],
    scores: {},
    streaks: {},
    snowballed: {},
    cupRoundCount: 0,
    livePlayers: [],
    turnTeams: [
      { id: 't_1', name: 'Reindeers', avatar: '🦌' },
      { id: 't_2', name: 'Polar Bears', avatar: '🐻‍❄️' },
      { id: 't_3', name: 'Snow Elves', avatar: '🧝' }
    ],
    pollTimer: null,
    hubListener: null,
    gameAnswerListener: null,
    latestAnswers: []
  },
  student: {
    pin: '',
    playerId: '',
    name: '',
    avatar: '🦌',
    stopPoll: null
  }
};

export function toast(msg) {
  const wrap = document.getElementById('toast-container');
  if (!wrap) return;
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  wrap.appendChild(el);
  setTimeout(() => el.remove(), 3400);
}

function applyTheme() {
  document.documentElement.setAttribute('data-theme', state.theme);
  safeSet('local', 'polar_theme', state.theme);
}

function saveHostSession() {
  safeSet('session', STORAGE_HOST_SESSION, JSON.stringify({
    mode: state.host.mode,
    pin: state.host.pin,
    hostToken: state.host.hostToken,
    course: state.host.course,
    unitScope: state.host.unitScope,
    includeChristmas: state.host.includeChristmas,
    giftStealEnabled: state.host.giftStealEnabled,
    grinchEnabled: state.host.grinchEnabled,
    turnTeams: state.host.turnTeams,
    scores: state.host.scores,
    streaks: state.host.streaks,
    adventOpened: state.host.adventOpened
  }));
}

function clearHostSession() {
  safeRemove('session', STORAGE_HOST_SESSION);
}

function stopHostPolling() {
  if (state.host.pollTimer) {
    clearTimeout(state.host.pollTimer);
    state.host.pollTimer = null;
  }
}

function stopStudentPolling() {
  if (state.student.stopPoll) {
    state.student.stopPoll();
    state.student.stopPoll = null;
  }
}

async function startHostPolling() {
  stopHostPolling();
  if (state.view !== 'host' || !state.host.pin || !state.host.hostToken) return;

  const tick = async () => {
    if (state.view !== 'host' || !state.host.pin || !state.host.hostToken) return;
    try {
      const res = await RoomAPI.hostPoll(state.host.pin, state.host.hostToken);
      state.host.livePlayers = res.players || [];
      state.host.latestAnswers = res.answers || [];
      (res.reactions || []).forEach(r => spawnReaction(r.emoji, r.name, r.nonce));
      if (state.host.phase === 'hub' && typeof state.host.hubListener === 'function') {
        try { state.host.hubListener(state.host.latestAnswers, state.host.livePlayers, res.meta); } catch (_) { }
      }
      if (typeof state.host.gameAnswerListener === 'function') {
        try { state.host.gameAnswerListener(state.host.latestAnswers, state.host.livePlayers, res.meta); } catch (_) { }
      }
      const countEl = document.getElementById('topbar-player-count');
      if (countEl) countEl.textContent = String(state.host.livePlayers.length);
    } catch (err) {
      // keep polling quietly unless unauthorized
    }
    state.host.pollTimer = setTimeout(tick, 1200);
  };
  tick();
}

export function hasLivePhones() {
  return state.host.mode === 'live' && state.host.livePlayers.length > 0;
}

export function getHostPlayers() {
  if (state.host.mode === 'live' && state.host.livePlayers.length > 0) {
    return state.host.livePlayers.map(p => ({
      id: p.id,
      name: p.name,
      avatar: p.avatar,
      score: Number(state.host.scores[p.id] || 0),
      streak: Number(state.host.streaks[p.id] || 0)
    }));
  }
  return state.host.turnTeams.map(t => ({
    id: t.id,
    name: t.name,
    avatar: t.avatar,
    score: Number(state.host.scores[t.id] || 0),
    streak: Number(state.host.streaks[t.id] || 0)
  }));
}

export async function syncHostMeta(patch = {}) {
  Object.assign(state.host, patch);
  saveHostSession();
  if (state.host.pin && state.host.hostToken) {
    try {
      await RoomAPI.hostUpdate(state.host.pin, state.host.hostToken, patch);
    } catch (err) {
      toast('Sync warning: ' + err.message);
    }
  }
}

export function showQrModal() {
  if (!state.host.pin) return;
  const joinUrl = `${window.location.origin}/?pin=${state.host.pin}`;
  const teacherUrl = `${window.location.origin}/?teacher=1&pin=${state.host.pin}`;
  const overlay = document.createElement('div');
  overlay.className = 'modal-backdrop';
  overlay.innerHTML = `
    <div class="modal-box" style="text-align:center;">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px;">
        <span class="eyebrow">📱 Join With Phone · No Login</span>
        <button class="btn btn-secondary btn-sm" id="qr-close">✕ Close</button>
      </div>
      <div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:center; gap:24px;">
        <div class="qr-box">${renderQrSvg(joinUrl, 6)}</div>
        <div style="flex:1; min-width:0; text-align:left;">
          <div style="color:var(--text-secondary); font-weight:700; font-size:0.9rem;">ROOM PIN</div>
          <div class="mono" style="font-size:3.2rem; font-weight:900; color:var(--gold); letter-spacing:0.12em; line-height:1.1;">${state.host.pin}</div>
          <p style="color:var(--text-secondary); font-size:0.92rem; margin:10px 0;">
            Scan the QR or go to <strong class="mono">${escapeHtml(window.location.host)}</strong>, type PIN + your name!
          </p>
          <div style="display:flex; flex-wrap:wrap; gap:8px; margin-top:12px;">
            <button class="btn btn-ice btn-sm" id="qr-copy-join">📋 Copy Student Link</button>
            <button class="btn btn-secondary btn-sm" id="qr-copy-teacher">👩‍🏫 Copy Teacher Remote Link</button>
          </div>
        </div>
      </div>
      <div class="card-compact" style="margin-top:18px; text-align:left;">
        <div style="font-weight:800; margin-bottom:8px;">Connected Students (<span id="qr-modal-count">${state.host.livePlayers.length}</span>)</div>
        <div class="players-wrap" id="qr-modal-players">
          ${state.host.livePlayers.length
            ? state.host.livePlayers.map(p => `<span class="player-chip">${escapeHtml(p.avatar)} ${escapeHtml(p.name)}</span>`).join('')
            : '<span style="color:var(--text-muted); font-size:0.9rem;">Waiting for students to scan or enter PIN...</span>'}
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);
  const close = () => {
    clearInterval(refreshInt);
    overlay.remove();
  };
  overlay.querySelector('#qr-close').onclick = close;
  overlay.onclick = e => { if (e.target === overlay) close(); };
  overlay.querySelector('#qr-copy-join').onclick = () => {
    navigator.clipboard?.writeText(joinUrl);
    toast('Student join link copied!');
  };
  overlay.querySelector('#qr-copy-teacher').onclick = () => {
    navigator.clipboard?.writeText(teacherUrl);
    toast('Teacher remote link copied (requires password zurbaran2026)!');
  };
  const refreshInt = setInterval(() => {
    const cnt = overlay.querySelector('#qr-modal-count');
    const wrap = overlay.querySelector('#qr-modal-players');
    if (!cnt || !wrap) return;
    cnt.textContent = String(state.host.livePlayers.length);
    wrap.innerHTML = state.host.livePlayers.length
      ? state.host.livePlayers.map(p => `<span class="player-chip">${escapeHtml(p.avatar)} ${escapeHtml(p.name)}</span>`).join('')
      : '<span style="color:var(--text-muted); font-size:0.9rem;">Waiting for students to scan or enter PIN...</span>';
  }, 1000);
}

async function activateLivePinIfNeeded() {
  if (state.host.pin && state.host.hostToken) {
    if (state.host.mode !== 'live') {
      state.host.mode = 'live';
      await syncHostMeta({ mode: 'live' });
      startHostPolling();
      renderCurrentHostView();
    }
    showQrModal();
    return;
  }
  try {
    const res = await RoomAPI.createRoom(state.teacherPassword || 'zurbaran2026', {
      mode: 'live',
      course: state.host.course,
      unitScope: state.host.unitScope,
      includeChristmas: state.host.includeChristmas,
      giftStealEnabled: state.host.giftStealEnabled,
      grinchEnabled: state.host.grinchEnabled
    });
    state.host.mode = 'live';
    state.host.pin = res.pin;
    state.host.hostToken = res.hostToken;
    saveHostSession();
    startHostPolling();
    renderCurrentHostView();
    showQrModal();
    toast(`Live Room ${res.pin} activated!`);
  } catch (err) {
    toast('Could not activate Live Room: ' + err.message);
  }
}

export function showTeacherPanelModal(onRerender) {
  const players = getHostPlayers().sort((a, b) => b.score - a.score);
  const overlay = document.createElement('div');
  overlay.className = 'modal-backdrop';
  overlay.innerHTML = `
    <div class="modal-box">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px;">
        <div>
          <span class="eyebrow">👩‍🏫 Teacher Control Panel</span>
          <h2 style="margin-top:4px;">Room &amp; Christmas Cup Manager</h2>
        </div>
        <button class="btn btn-secondary btn-sm" id="tp-close">✕ Close</button>
      </div>

      <div class="card-compact" style="display:flex; flex-wrap:wrap; gap:10px; align-items:center; justify-content:space-between; margin-bottom:14px;">
        <div>
          <strong>Mode:</strong> ${state.host.mode === 'live' ? '📱 Live Mobile Room' : '🖥️ Turn-Based Whiteboard'}
          ${state.host.pin ? ` · PIN <span class="mono" style="color:var(--gold); font-weight:800;">${state.host.pin}</span>` : ''}
        </div>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <button class="btn btn-ice btn-sm" id="tp-qr">${state.host.pin ? '📱 Show QR & PIN' : '📱 Activate QR & PIN'}</button>
          <button class="btn btn-secondary btn-sm" id="tp-toggle-mode">${state.host.mode === 'live' ? 'Switch to Turn-Based' : 'Switch to Live Mobile'}</button>
        </div>
      </div>

      <div class="card-compact" style="margin-bottom:14px;">
        <div style="font-weight:800; margin-bottom:8px;">Cup Players / Teams (${players.length})</div>
        <div id="tp-list" style="display:flex; flex-direction:column; gap:8px;">
          ${players.length ? players.map(p => `
            <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; padding:8px 10px; border-radius:10px; background:var(--surface);">
              <span style="font-weight:700;">${escapeHtml(p.avatar)} ${escapeHtml(p.name)}</span>
              <div style="display:flex; align-items:center; gap:6px;">
                <span class="mono" style="color:var(--gold); font-weight:800; min-width:72px; text-align:right;">${p.score} pts</span>
                <button class="btn btn-secondary btn-sm tp-adj" data-id="${escapeHtml(p.id)}" data-delta="100">+100</button>
                <button class="btn btn-secondary btn-sm tp-adj" data-id="${escapeHtml(p.id)}" data-delta="-100">-100</button>
                ${state.host.mode === 'live' ? `<button class="btn btn-ghost btn-sm tp-kick" data-id="${escapeHtml(p.id)}" title="Remove">✕</button>` : ''}
              </div>
            </div>
          `).join('') : '<div style="color:var(--text-muted); font-size:0.9rem;">No players joined yet.</div>'}
        </div>
      </div>

      <div style="display:flex; flex-wrap:wrap; gap:10px; justify-content:space-between;">
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <button class="btn btn-gold btn-sm" id="tp-podium">🏆 Show Cup Podium</button>
          <button class="btn btn-secondary btn-sm" id="tp-reset-scores">Reset Cup Scores</button>
        </div>
        <button class="btn btn-primary btn-sm" id="tp-lock">🔒 Lock Teacher Mode</button>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);
  const close = () => overlay.remove();
  overlay.querySelector('#tp-close').onclick = close;
  overlay.onclick = e => { if (e.target === overlay) close(); };

  overlay.querySelector('#tp-qr').onclick = async () => {
    close();
    await activateLivePinIfNeeded();
  };

  overlay.querySelector('#tp-toggle-mode').onclick = async () => {
    if (state.host.mode === 'turn') {
      close();
      await activateLivePinIfNeeded();
    } else {
      state.host.mode = 'turn';
      await syncHostMeta({ mode: 'turn' });
      close();
      onRerender();
      toast('Switched to Turn-Based Whiteboard mode.');
    }
  };

  overlay.querySelectorAll('.tp-adj').forEach(btn => {
    btn.onclick = async () => {
      const id = btn.dataset.id;
      const delta = Number(btn.dataset.delta || 0);
      const next = { ...state.host.scores };
      next[id] = Math.max(0, Number(next[id] || 0) + delta);
      await syncHostMeta({ scores: next });
      close();
      showTeacherPanelModal(onRerender);
      onRerender();
    };
  });

  overlay.querySelectorAll('.tp-kick').forEach(btn => {
    btn.onclick = async () => {
      const id = btn.dataset.id;
      try {
        await RoomAPI.kickPlayer(state.host.pin, state.host.hostToken, id);
        state.host.livePlayers = state.host.livePlayers.filter(p => p.id !== id);
        const next = { ...state.host.scores };
        delete next[id];
        state.host.scores = next;
        saveHostSession();
        close();
        showTeacherPanelModal(onRerender);
        onRerender();
      } catch (err) {
        toast(err.message);
      }
    };
  });

  overlay.querySelector('#tp-reset-scores').onclick = async () => {
    await syncHostMeta({ scores: {}, streaks: {} });
    close();
    onRerender();
    toast('Christmas Cup scores reset to 0.');
  };

  overlay.querySelector('#tp-podium').onclick = async () => {
    close();
    state.host.phase = 'podium';
    state.host.gameId = null;
    await syncHostMeta({ phase: 'podium', gameId: null, roundId: null, roundData: null });
    onRerender();
  };

  overlay.querySelector('#tp-lock').onclick = () => {
    close();
    stopHostPolling();
    safeRemove('session', STORAGE_TEACHER_PW);
    clearHostSession();
    state.teacherPassword = '';
    state.host.pin = '';
    state.host.hostToken = '';
    state.view = 'landing';
    renderApp();
    toast('Teacher Mode locked.');
  };
}

function renderHostTopbar() {
  const courseOpts = [
    ...ALLOWED_COURSE_ORDER.map(c => `<option value="${c}" ${state.host.course === c ? 'selected' : ''}>${COURSES_META[c].label} (${COURSES_META[c].cefr})</option>`),
    `<option value="MIX" ${state.host.course === 'MIX' ? 'selected' : ''}>All Levels (1º ESO–1º Bach)</option>`
  ].join('');

  return `
    <header class="topbar">
      <div class="topbar-left">
        <button class="pin-pill" id="tb-qr-btn" title="Show QR Code & Room PIN">
          ${state.host.pin
            ? `<span>📱 PIN</span> <span class="pin-code">${escapeHtml(state.host.pin)}</span> <span style="opacity:.85;">(👥 <span id="topbar-player-count">${state.host.livePlayers.length}</span>)</span>`
            : `<span>📱 Activate QR &amp; PIN</span>`}
        </button>

        <select class="ctrl" id="tb-course" style="width:auto; padding:8px 12px; font-size:0.88rem;">
          ${courseOpts}
        </select>

        <select class="ctrl" id="tb-scope" style="width:auto; padding:8px 12px; font-size:0.88rem;">
          <option value="dec" ${state.host.unitScope === 'dec' ? 'selected' : ''}>🎄 1st Term (Dec)</option>
          <option value="all" ${state.host.unitScope === 'all' ? 'selected' : ''}>📚 Full Course</option>
        </select>
      </div>

      <div class="topbar-right">
        ${isEmbeddedFrame() ? `<a class="btn btn-ice btn-sm" href="${escapeHtml(window.location.href)}" target="_blank" rel="noopener" style="text-decoration:none;">⛶ Full Screen</a>` : ''}
        <button class="btn btn-sm ${state.host.includeChristmas ? 'btn-ice' : 'btn-ghost'}" id="tb-xmas" title="Mix Christmas vocabulary & trivia">❄️ Xmas ${state.host.includeChristmas ? 'ON' : 'OFF'}</button>
        <button class="btn btn-sm ${state.host.giftStealEnabled ? 'btn-gold' : 'btn-ghost'}" id="tb-gifts" title="Gift Steal bonus after rounds">🎁 Gifts ${state.host.giftStealEnabled ? 'ON' : 'OFF'}</button>
        <button class="btn btn-sm ${SFX.musicEnabled ? 'btn-gold' : 'btn-secondary'}" id="tb-music" title="Toggle Winter Music Box">${SFX.musicEnabled ? '🎵 Music ON' : '🎵 Music'}</button>
        <button class="btn btn-sm btn-secondary" id="tb-sfx" title="Toggle Sound Effects">${SFX.sfxEnabled ? '🔊' : '🔇'}</button>
        <button class="btn btn-sm btn-secondary" id="tb-theme" title="Polar Night / Snow Day">${state.theme === 'dark' ? '☀️ Light' : '🌌 Aurora'}</button>
        <button class="btn btn-sm btn-primary" id="tb-teacher">👩‍🏫 Teacher</button>
      </div>
    </header>
  `;
}

function wireHostTopbar(root, onRerender) {
  root.querySelector('#tb-qr-btn').onclick = () => activateLivePinIfNeeded();
  root.querySelector('#tb-course').onchange = async e => {
    await syncHostMeta({ course: e.target.value });
    onRerender();
  };
  root.querySelector('#tb-scope').onchange = async e => {
    await syncHostMeta({ unitScope: e.target.value });
    onRerender();
  };
  root.querySelector('#tb-xmas').onclick = async () => {
    await syncHostMeta({ includeChristmas: !state.host.includeChristmas });
    onRerender();
  };
  root.querySelector('#tb-gifts').onclick = async () => {
    await syncHostMeta({ giftStealEnabled: !state.host.giftStealEnabled });
    onRerender();
  };
  const musicBtn = root.querySelector('#tb-music');
  musicBtn.onclick = () => {
    const on = SFX.toggleMusic();
    musicBtn.textContent = on ? '🎵 Music ON' : '🎵 Music';
    musicBtn.classList.toggle('btn-gold', on);
    musicBtn.classList.toggle('btn-secondary', !on);
  };
  const sfxBtn = root.querySelector('#tb-sfx');
  sfxBtn.onclick = () => {
    const on = SFX.toggleSfx();
    sfxBtn.textContent = on ? '🔊' : '🔇';
  };
  root.querySelector('#tb-theme').onclick = () => {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    applyTheme();
    onRerender();
  };
  root.querySelector('#tb-teacher').onclick = () => showTeacherPanelModal(onRerender);
}

let activeGameCleanup = null;

function renderCurrentHostView() {
  const app = document.getElementById('app');
  if (!app) return;
  if (typeof activeGameCleanup === 'function') {
    activeGameCleanup();
    activeGameCleanup = null;
  }
  state.host.hubListener = null;
  state.host.gameAnswerListener = null;

  app.innerHTML = `
    ${renderHostTopbar()}
    <div id="host-stage"></div>
  `;
  wireHostTopbar(app, renderCurrentHostView);

  const stage = app.querySelector('#host-stage');
  const ctx = {
    state: state.host,
    getPlayers: getHostPlayers,
    hasLivePhones,
    syncMeta: syncHostMeta,
    showQrModal,
    toast,
    setCleanup: fn => { activeGameCleanup = fn; },
    onHubPlayers: fn => { state.host.hubListener = fn; },
    onAnswers: fn => { state.host.gameAnswerListener = fn; },
    getLatestAnswers: () => state.host.latestAnswers,
    rerenderHub: () => {
      state.host.gameAnswerListener = null;
      state.host.phase = 'hub';
      state.host.gameId = null;
      state.host.multiplier = 1;
      syncHostMeta({
        phase: 'hub',
        gameId: null,
        roundId: null,
        roundData: null,
        secretPayload: null,
        secretTargetId: null,
        secretExcludeId: null
      });
      renderCurrentHostView();
    }
  };

  renderHostHub(stage, ctx);
}

function openTeacherQuickModal(prefillPin = '') {
  const overlay = document.createElement('div');
  overlay.className = 'modal-backdrop';
  overlay.innerHTML = `
    <div class="modal-box" style="max-width:460px;">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
        <span class="eyebrow">👩‍🏫 Teacher Access</span>
        <button class="btn btn-secondary btn-sm" id="tq-close">✕</button>
      </div>
      <h2>Unlock Teacher Mode</h2>
      <p style="color:var(--text-secondary); font-size:0.92rem; margin:8px 0 14px;">Enter the teacher password to host Live QR/PIN rooms, Turn-Based games, or reconnect to a classroom room.</p>
      <div style="display:flex; flex-direction:column; gap:10px;">
        <input id="tq-pw" class="ctrl" type="password" placeholder="Teacher password" value="${escapeHtml(state.teacherPassword)}" />
        <input id="tq-pin" class="ctrl mono" placeholder="Existing Room PIN (optional to reconnect)" value="${escapeHtml(prefillPin)}" />
        <div style="display:flex; flex-direction:column; gap:8px; margin-top:6px;">
          <button class="btn btn-primary btn-lg" id="tq-live">📱 Create Live Room (QR + PIN)</button>
          <button class="btn btn-ice" id="tq-turn">🖥️ Turn-Based Whiteboard (No Mobiles)</button>
          <button class="btn btn-secondary" id="tq-reconn">🔗 Reconnect to PIN</button>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);
  const close = () => overlay.remove();
  overlay.querySelector('#tq-close').onclick = close;
  overlay.onclick = e => { if (e.target === overlay) close(); };

  const getPw = () => overlay.querySelector('#tq-pw').value.trim();

  overlay.querySelector('#tq-live').onclick = async () => {
    const pw = getPw();
    try {
      const res = await RoomAPI.createRoom(pw, {
        mode: 'live',
        course: state.host.course,
        unitScope: state.host.unitScope,
        includeChristmas: state.host.includeChristmas
      });
      state.teacherPassword = pw;
      safeSet('session', STORAGE_TEACHER_PW, pw);
      state.host.mode = 'live';
      state.host.pin = res.pin;
      state.host.hostToken = res.hostToken;
      state.host.phase = 'hub';
      state.host.gameId = null;
      saveHostSession();
      close();
      stopStudentPolling();
      state.view = 'host';
      startHostPolling();
      renderCurrentHostView();
      showQrModal();
    } catch (err) {
      toast(err.message);
    }
  };

  overlay.querySelector('#tq-turn').onclick = async () => {
    const pw = getPw();
    try {
      await RoomAPI.verifyTeacher(pw);
      state.teacherPassword = pw;
      safeSet('session', STORAGE_TEACHER_PW, pw);
      state.host.mode = 'turn';
      state.host.pin = '';
      state.host.hostToken = '';
      state.host.phase = 'hub';
      state.host.gameId = null;
      saveHostSession();
      close();
      stopStudentPolling();
      state.view = 'host';
      renderCurrentHostView();
    } catch (err) {
      toast(err.message);
    }
  };

  overlay.querySelector('#tq-reconn').onclick = async () => {
    const pw = getPw();
    const pin = overlay.querySelector('#tq-pin').value.trim().toUpperCase();
    if (!pin) { toast('Enter the Room PIN to reconnect.'); return; }
    try {
      const res = await RoomAPI.teacherReconnect(pin, pw);
      state.teacherPassword = pw;
      safeSet('session', STORAGE_TEACHER_PW, pw);
      state.host.mode = 'live';
      state.host.pin = res.pin;
      state.host.hostToken = res.hostToken;
      state.host.course = res.meta.course || '3ESO';
      state.host.unitScope = res.meta.unitScope || 'dec';
      state.host.includeChristmas = res.meta.includeChristmas !== false;
      state.host.giftStealEnabled = res.meta.giftStealEnabled !== false;
      state.host.grinchEnabled = res.meta.grinchEnabled !== false;
      state.host.scores = res.meta.scores || {};
      state.host.streaks = res.meta.streaks || {};
      state.host.adventOpened = res.meta.adventOpened || [];
      state.host.phase = 'hub';
      state.host.gameId = null;
      saveHostSession();
      close();
      stopStudentPolling();
      state.view = 'host';
      startHostPolling();
      renderCurrentHostView();
      toast(`Reconnected to Room ${res.pin}!`);
    } catch (err) {
      toast(err.message);
    }
  };
}

function isEmbeddedFrame() {
  try {
    return window.self !== window.top;
  } catch (_) {
    return true;
  }
}

function isMobileOrTablet() {
  const minScreen = Math.min(window.screen?.width || 9999, window.screen?.height || 9999);
  return (navigator.maxTouchPoints > 0 && minScreen <= 1024) || window.innerWidth <= 900;
}

function tryEnterFullscreen() {
  if (!isMobileOrTablet()) return;
  try {
    if (document.fullscreenElement || document.webkitFullscreenElement) return;
    const el = document.documentElement;
    if (el.requestFullscreen) {
      el.requestFullscreen({ navigationUI: 'hide' }).catch(() => { });
    } else if (el.webkitRequestFullscreen) {
      el.webkitRequestFullscreen();
    }
  } catch (_) { }
}

let stayInSmallEmbed = false;

function renderLanding(prefillPin = '', autoOpenTeacher = false) {
  const app = document.getElementById('app');
  if (!app) return;
  let chosenAvatar = state.student.avatar || '🦌';
  const embedded = isEmbeddedFrame();

  if (embedded && isMobileOrTablet() && !stayInSmallEmbed && !autoOpenTeacher) {
    app.innerHTML = `
      <div class="card" style="text-align:center; max-width:440px; margin:8px auto; display:flex; flex-direction:column; gap:10px; padding:18px 16px;">
        <div class="eyebrow" style="justify-content:center;">❄️ 1º ESO → 1º Bachillerato</div>
        <h2 style="font-size:1.45rem; line-height:1.15;">Polar English Christmas Hub</h2>
        <p style="color:var(--text-secondary); font-size:0.88rem; margin:0;">
          Tap below to play full-screen on your phone or tablet.
        </p>
        <a class="btn btn-primary btn-lg" href="${escapeHtml(window.location.href)}" target="_blank" rel="noopener" style="width:100%; text-decoration:none;">⛶ Open Full Screen →</a>
        <button type="button" class="btn btn-ghost btn-sm" id="ld-stay-inline" style="margin:0 auto;">Continue inside this box ↓</button>
      </div>
    `;
    app.querySelector('#ld-stay-inline').onclick = () => {
      stayInSmallEmbed = true;
      renderLanding(prefillPin, autoOpenTeacher);
    };
    return;
  }

  app.innerHTML = `
    <div style="display:flex; flex-wrap:wrap; justify-content:flex-end; gap:8px; margin-bottom:8px;">
      ${embedded ? `<a class="btn btn-ice btn-sm" href="${escapeHtml(window.location.href)}" target="_blank" rel="noopener" style="text-decoration:none;">⛶ Full Screen</a>` : ''}
      <button class="btn btn-sm ${SFX.musicEnabled ? 'btn-gold' : 'btn-secondary'}" id="ld-music">${SFX.musicEnabled ? '🎵 Music ON' : '🎵 Music'}</button>
      <button class="btn btn-secondary btn-sm" id="ld-theme">${state.theme === 'dark' ? '☀️ Light' : '🌌 Aurora'}</button>
      <button class="btn btn-primary btn-sm" id="ld-teacher-btn">👩‍🏫 Teacher Mode</button>
    </div>

    <div class="landing-hero">
      <div class="eyebrow" style="justify-content:center; margin-bottom:4px;">❄️ 1º ESO → 1º Bachillerato</div>
      <h1>Polar English Christmas Hub</h1>
      <p style="color:var(--text-secondary); max-width:680px; margin:4px auto 0; font-size:0.94rem;">
        Play live from your phone with a <strong>QR &amp; PIN</strong> (name only!) or host on the classroom board in <strong>Turn-Based Mode</strong>.
      </p>
    </div>

    <div class="landing-grid">
      <!-- CARD 1: STUDENT JOIN (ZERO PASSWORD) -->
      <section class="card" style="display:flex; flex-direction:column; gap:10px;">
        <div>
          <span class="eyebrow">📱 Student · No Password Needed</span>
          <h2 style="margin-top:4px; font-size:1.3rem;">Join with Room PIN</h2>
        </div>

        <div class="form-row-pin">
          <div>
            <label style="display:block; font-size:0.76rem; font-weight:700; color:var(--text-secondary); margin-bottom:4px;">ROOM PIN</label>
            <input id="st-pin" class="ctrl mono" placeholder="4829" maxlength="6" inputmode="numeric" value="${escapeHtml(prefillPin)}" style="font-size:1.15rem; text-align:center; letter-spacing:0.14em;" />
          </div>
          <div>
            <label style="display:block; font-size:0.76rem; font-weight:700; color:var(--text-secondary); margin-bottom:4px;">YOUR NAME</label>
            <input id="st-name" class="ctrl" placeholder="e.g. Lucía" maxlength="24" value="${escapeHtml(state.student.name)}" />
          </div>
        </div>

        <div>
          <label style="display:block; font-size:0.76rem; font-weight:700; color:var(--text-secondary); margin-bottom:4px;">PICK YOUR AVATAR</label>
          <div class="avatar-grid" id="st-avatars">
            ${AVATARS.map(av => `<button type="button" class="avatar-btn ${av === chosenAvatar ? 'active' : ''}" data-av="${av}">${av}</button>`).join('')}
          </div>
        </div>

        <button type="button" class="btn btn-primary btn-lg" id="st-join" style="margin-top:auto;">Join Christmas Room →</button>
      </section>

      <!-- CARD 2: TEACHER MODE (PASSWORD zurbaran2026) -->
      <section class="card" style="display:flex; flex-direction:column; gap:10px;">
        <div>
          <span class="eyebrow">👩‍🏫 Teacher / Cover Lesson Mode</span>
          <h2 style="margin-top:4px; font-size:1.3rem;">Host on Whiteboard</h2>
        </div>

        <div>
          <label style="display:block; font-size:0.76rem; font-weight:700; color:var(--text-secondary); margin-bottom:4px;">TEACHER PASSWORD</label>
          <input id="tc-pw" class="ctrl" type="password" placeholder="Enter teacher password" value="${escapeHtml(state.teacherPassword)}" />
        </div>

        <div class="form-row-2">
          <div>
            <label style="display:block; font-size:0.76rem; font-weight:700; color:var(--text-secondary); margin-bottom:4px;">LEVEL</label>
            <select id="tc-course" class="ctrl">
              ${ALLOWED_COURSE_ORDER.map(c => `<option value="${c}" ${state.host.course === c ? 'selected' : ''}>${COURSES_META[c].label}</option>`).join('')}
              <option value="MIX" ${state.host.course === 'MIX' ? 'selected' : ''}>All Levels Mix</option>
            </select>
          </div>
          <div>
            <label style="display:block; font-size:0.76rem; font-weight:700; color:var(--text-secondary); margin-bottom:4px;">CONTENT</label>
            <select id="tc-scope" class="ctrl">
              <option value="dec" selected>1st Term (Dec)</option>
              <option value="all">Full Course</option>
            </select>
          </div>
        </div>

        <div class="form-row-2">
          <button type="button" class="btn btn-ice btn-lg" id="tc-start-live">📱 Live Room (QR + PIN)</button>
          <button type="button" class="btn btn-secondary btn-lg" id="tc-start-turn">🖥️ Turn-Based Board</button>
        </div>

        <div class="card-compact" style="display:flex; flex-wrap:wrap; gap:8px; align-items:center;">
          <input id="tc-reconn-pin" class="ctrl mono" placeholder="Room PIN" maxlength="6" style="flex:1 1 110px; min-width:100px; text-align:center;" value="${escapeHtml(prefillPin)}" />
          <button type="button" class="btn btn-ghost" id="tc-reconn-btn" style="flex:2 1 150px;">🔗 Reconnect to Room</button>
        </div>
      </section>
    </div>
  `;

  const ldMusic = app.querySelector('#ld-music');
  if (ldMusic) {
    ldMusic.onclick = () => {
      const on = SFX.toggleMusic();
      ldMusic.textContent = on ? '🎵 Music ON' : '🎵 Music';
      ldMusic.classList.toggle('btn-gold', on);
      ldMusic.classList.toggle('btn-secondary', !on);
    };
  }
  app.querySelector('#ld-theme').onclick = () => {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    applyTheme();
    renderLanding(prefillPin, false);
  };
  app.querySelector('#ld-teacher-btn').onclick = () => openTeacherQuickModal(prefillPin);

  app.querySelectorAll('#st-avatars .avatar-btn').forEach(btn => {
    btn.onclick = () => {
      chosenAvatar = btn.dataset.av;
      app.querySelectorAll('#st-avatars .avatar-btn').forEach(b => b.classList.toggle('active', b === btn));
    };
  });

  const joinStudent = async () => {
    tryEnterFullscreen();
    const pin = app.querySelector('#st-pin').value.trim().toUpperCase();
    const name = app.querySelector('#st-name').value.trim();
    if (!pin) { toast('Enter the Room PIN from the board!'); return; }
    if (!name) { toast('Enter your name!'); return; }
    try {
      const res = await RoomAPI.joinRoom(pin, name, chosenAvatar);
      state.student.pin = res.pin;
      state.student.playerId = res.playerId;
      state.student.name = res.player.name;
      state.student.avatar = res.player.avatar;
      safeSet('session', STORAGE_STUDENT_SESSION, JSON.stringify({
        pin: res.pin,
        playerId: res.playerId,
        name: res.player.name,
        avatar: res.player.avatar
      }));
      SFX.correct();
      state.view = 'student';
      renderStudentView();
    } catch (err) {
      toast(err.message);
    }
  };
  app.querySelector('#st-join').onclick = joinStudent;

  const getTeacherInputs = () => ({
    pw: app.querySelector('#tc-pw').value.trim(),
    course: app.querySelector('#tc-course').value,
    unitScope: app.querySelector('#tc-scope').value
  });

  app.querySelector('#tc-start-live').onclick = async () => {
    const { pw, course, unitScope } = getTeacherInputs();
    try {
      const res = await RoomAPI.createRoom(pw, {
        mode: 'live',
        course,
        unitScope,
        includeChristmas: true
      });
      state.teacherPassword = pw;
      safeSet('session', STORAGE_TEACHER_PW, pw);
      state.host.mode = 'live';
      state.host.pin = res.pin;
      state.host.hostToken = res.hostToken;
      state.host.course = course;
      state.host.unitScope = unitScope;
      state.host.phase = 'hub';
      state.host.gameId = null;
      saveHostSession();
      SFX.fanfare();
      state.view = 'host';
      startHostPolling();
      renderCurrentHostView();
      showQrModal();
    } catch (err) {
      toast(err.message);
    }
  };

  app.querySelector('#tc-start-turn').onclick = async () => {
    const { pw, course, unitScope } = getTeacherInputs();
    try {
      await RoomAPI.verifyTeacher(pw);
      state.teacherPassword = pw;
      safeSet('session', STORAGE_TEACHER_PW, pw);
      state.host.mode = 'turn';
      state.host.pin = '';
      state.host.hostToken = '';
      state.host.course = course;
      state.host.unitScope = unitScope;
      state.host.phase = 'hub';
      state.host.gameId = null;
      saveHostSession();
      state.view = 'host';
      renderCurrentHostView();
    } catch (err) {
      toast(err.message);
    }
  };

  app.querySelector('#tc-reconn-btn').onclick = async () => {
    const { pw } = getTeacherInputs();
    const pin = app.querySelector('#tc-reconn-pin').value.trim().toUpperCase();
    if (!pin) { toast('Enter the Room PIN to reconnect.'); return; }
    try {
      const res = await RoomAPI.teacherReconnect(pin, pw);
      state.teacherPassword = pw;
      safeSet('session', STORAGE_TEACHER_PW, pw);
      state.host.mode = 'live';
      state.host.pin = res.pin;
      state.host.hostToken = res.hostToken;
      state.host.course = res.meta.course || '3ESO';
      state.host.unitScope = res.meta.unitScope || 'dec';
      state.host.includeChristmas = res.meta.includeChristmas !== false;
      state.host.giftStealEnabled = res.meta.giftStealEnabled !== false;
      state.host.grinchEnabled = res.meta.grinchEnabled !== false;
      state.host.scores = res.meta.scores || {};
      state.host.streaks = res.meta.streaks || {};
      state.host.adventOpened = res.meta.adventOpened || [];
      state.host.phase = 'hub';
      state.host.gameId = null;
      saveHostSession();
      state.view = 'host';
      startHostPolling();
      renderCurrentHostView();
      toast(`Reconnected to Room ${res.pin}!`);
    } catch (err) {
      toast(err.message);
    }
  };

  if (prefillPin && !autoOpenTeacher) {
    setTimeout(() => app.querySelector('#st-name')?.focus(), 80);
  }
  if (autoOpenTeacher) {
    setTimeout(() => openTeacherQuickModal(prefillPin), 80);
  }
}

function renderStudentView() {
  const app = document.getElementById('app');
  if (!app) return;
  stopStudentPolling();

  state.student.stopPoll = mountStudentClient(app, {
    pin: state.student.pin,
    playerId: state.student.playerId,
    name: state.student.name,
    avatar: state.student.avatar,
    toast,
    onOpenTeacher: () => openTeacherQuickModal(state.student.pin),
    onToggleTheme: () => {
      state.theme = state.theme === 'dark' ? 'light' : 'dark';
      applyTheme();
    },
    onLeave: () => {
      stopStudentPolling();
      safeRemove('session', STORAGE_STUDENT_SESSION);
      state.student.pin = '';
      state.student.playerId = '';
      state.view = 'landing';
      renderLanding();
    }
  });
}

function renderApp() {
  if (state.view === 'host') {
    renderCurrentHostView();
  } else if (state.view === 'student') {
    renderStudentView();
  } else {
    renderLanding();
  }
}

function bootstrap() {
  applyTheme();
  initSnowfall();

  if (isMobileOrTablet() && !isEmbeddedFrame()) {
    window.addEventListener('pointerdown', () => tryEnterFullscreen(), { once: true, passive: true });
  }

  const qs = new URLSearchParams(window.location.search);
  const urlPin = (qs.get('pin') || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const isTeacherLink = qs.get('teacher') === '1';

  // Restore active Host session if teacher hasn't locked it and no explicit student ?pin= link
  if (!urlPin && state.teacherPassword) {
    try {
      const savedHost = JSON.parse(safeGet('session', STORAGE_HOST_SESSION, 'null'));
      if (savedHost && (savedHost.mode === 'turn' || (savedHost.pin && savedHost.hostToken))) {
        Object.assign(state.host, savedHost);
        state.view = 'host';
        if (state.host.mode === 'live' && state.host.pin && state.host.hostToken) {
          startHostPolling();
        }
        renderCurrentHostView();
        return;
      }
    } catch (_) { }
  }

  // Restore active Student session if same PIN or no URL override
  if (!isTeacherLink) {
    try {
      const savedSt = JSON.parse(safeGet('session', STORAGE_STUDENT_SESSION, 'null'));
      if (savedSt && savedSt.pin && savedSt.playerId && (!urlPin || urlPin === savedSt.pin)) {
        Object.assign(state.student, savedSt);
        state.view = 'student';
        renderStudentView();
        return;
      }
    } catch (_) { }
  }

  renderLanding(urlPin, isTeacherLink);
}

window.addEventListener('DOMContentLoaded', bootstrap);

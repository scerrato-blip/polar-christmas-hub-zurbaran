import { escapeHtml } from './snow.js';
import { SFX } from './audio.js';
import { getCatalogCounts, COURSES_META } from './pool.js';
import { ADVENT_DOORS } from '../data/christmas-bank.js';
import { mountVerboLab } from './games/verbolab.js';
import { mountPasapalabra } from './games/pasapalabra.js';
import { mountHiddenWord } from './games/hidden-word.js';
import { mountHotSeat } from './games/hot-seat.js';
import { mountVerbWheel } from './games/verb-wheel.js';
import { mountShowdown } from './games/showdown.js';
import { mountGiftSteal } from './games/gift-steal.js';
import { mountGrinchBoss } from './games/grinch-boss.js';

export const CHRISTMAS_GAMES = [
  {
    id: 'verbolab',
    icon: '⚡',
    title: 'VerboLab · Polar Sprint',
    badge: 'Verbs',
    desc: 'Fast irregular verbs quiz or 2-form typing with UK audio & Gift Steal.'
  },
  {
    id: 'pasapalabra',
    icon: '🔤',
    title: 'Pasapalabra · Polar Rosco',
    badge: 'A–Z Rosco',
    desc: '26-letter SVG Rosco with Mass Mobile, Buzzer, or Team turns.'
  },
  {
    id: 'hiddenword',
    icon: '🤫',
    title: 'Hidden Word · Secret Elf',
    badge: 'Speaking',
    desc: 'Secret word pushed to speaker’s phone + Suspect Radar voting.'
  },
  {
    id: 'hotseat',
    icon: '🔥',
    title: 'Hot Seat · Taboo Blizzard',
    badge: 'Teams',
    desc: 'Describe the word without Taboo clues on phones or board.'
  },
  {
    id: 'verbwheel',
    icon: '🎡',
    title: 'Polar Roulette',
    badge: 'Wheel',
    desc: 'Spinning wheel of Verbs, Unit Vocab & Christmas terms.'
  },
  {
    id: 'showdown',
    icon: '❄️',
    title: 'Christmas Showdown',
    badge: 'Arena Quiz',
    desc: 'Kahoot quiz mixing Tenses, Phrasals, False Friends & Xmas Trivia.'
  }
];

let activeHubTab = 'games'; // 'games' | 'advent'

function launchGameById(container, ctx, gameId, multiplier = 1) {
  ctx.state.phase = 'briefing';
  ctx.state.gameId = gameId;
  ctx.state.multiplier = multiplier;

  if (ctx.state.mode === 'live') {
    ctx.syncMeta({
      phase: 'briefing',
      gameId,
      roundId: `brief_${gameId}_${Date.now()}`,
      roundData: { gameId, multiplier }
    }).catch(() => {});
  }

  const gameCtx = {
    ...ctx,
    multiplier,
    awardPoints: async (playerId, delta, nextStreak = null) => {
      const nextScores = { ...ctx.state.scores };
      nextScores[playerId] = Math.max(0, Number(nextScores[playerId] || 0) + Math.round(delta * multiplier));
      const nextStreaks = { ...ctx.state.streaks };
      if (nextStreak !== null) nextStreaks[playerId] = nextStreak;
      await ctx.syncMeta({ scores: nextScores, streaks: nextStreaks });
    },
    setScores: async (nextScores, nextStreaks = null, extra = {}) => {
      const patch = { scores: nextScores, ...extra };
      if (nextStreaks) patch.streaks = nextStreaks;
      await ctx.syncMeta(patch);
    },
    openGiftSteal: (winnerIds, onDone) => {
      mountGiftSteal(container, gameCtx, winnerIds, onDone);
    }
  };

  if (gameId === 'grinch') {
    mountGrinchBoss(container, gameCtx, () => ctx.rerenderHub());
    return;
  }
  const map = {
    verbolab: mountVerboLab,
    pasapalabra: mountPasapalabra,
    hiddenword: mountHiddenWord,
    hotseat: mountHotSeat,
    verbwheel: mountVerbWheel,
    showdown: mountShowdown
  };
  const fn = map[gameId];
  if (fn) fn(container, gameCtx);
}

function renderStandingsCard(ctx) {
  const players = ctx.getPlayers().sort((a, b) => b.score - a.score);
  return `
    <div class="card" style="display:flex; flex-direction:column; gap:12px;">
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <div>
          <span class="eyebrow">🏆 Continuous Christmas Cup</span>
          <h3 style="margin-top:4px;">${ctx.state.mode === 'live' ? 'Live Class Leaderboard' : 'Whiteboard Teams'}</h3>
        </div>
        ${ctx.state.mode === 'live'
          ? `<button class="btn btn-ice btn-sm" id="hub-qr-inline">📱 QR / PIN</button>`
          : `<button class="btn btn-secondary btn-sm" id="hub-edit-teams">✏️ Edit Teams</button>`}
      </div>

      <div id="hub-players-list" class="standings-scroll">
        ${players.length ? players.map((p, idx) => `
          <div style="display:flex; align-items:center; justify-content:space-between; padding:10px 12px; border-radius:12px; background:var(--surface-soft); border:1px solid var(--border);">
            <div style="display:flex; align-items:center; gap:10px; font-weight:700;">
              <span class="mono" style="color:var(--gold); width:22px;">#${idx + 1}</span>
              <span style="font-size:1.3rem;">${escapeHtml(p.avatar)}</span>
              <span>${escapeHtml(p.name)}</span>
            </div>
            <span class="mono" style="font-weight:800; color:var(--aurora);">${p.score} pts</span>
          </div>
        `).join('') : `
          <div class="card-compact" style="color:var(--text-secondary); font-size:0.92rem;">
            Waiting for students to scan the QR or enter PIN <strong class="mono" style="color:var(--gold);">${escapeHtml(ctx.state.pin)}</strong>...
          </div>
        `}
      </div>

      ${ctx.state.grinchEnabled ? `
        <button class="btn btn-gold" id="hub-summon-grinch" style="margin-top:4px;">😈 Summon The Grinch (Co-op x2 Boss!)</button>
      ` : ''}
      ${players.length ? `
        <button class="btn btn-secondary btn-sm" id="hub-show-podium">🎉 Final Christmas Cup Podium</button>
      ` : ''}
    </div>
  `;
}

function openTurnTeamsEditor(ctx, onDone) {
  const presets = ['🦌', '🐻‍❄️', '🧝', '⛄', '🐧', '🦊'];
  const current = ctx.state.turnTeams;
  const overlay = document.createElement('div');
  overlay.className = 'modal-backdrop';
  overlay.innerHTML = `
    <div class="modal-box">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
        <h3>✏️ Turn-Based Teams / Students</h3>
        <button class="btn btn-secondary btn-sm" id="te-close">✕</button>
      </div>
      <p style="color:var(--text-secondary); font-size:0.9rem;">Enter comma-separated team or student names for Turn-Based play (Cup points are kept when you switch games!).</p>
      <input id="te-names" class="ctrl" value="${escapeHtml(current.map(t => t.name).join(', '))}" />
      <div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:12px;">
        <button class="btn btn-secondary btn-sm" id="te-preset-teams">🎄 4 Holiday Teams</button>
        <button class="btn btn-primary" id="te-save" style="margin-left:auto;">Save Roster</button>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);
  const close = () => overlay.remove();
  overlay.querySelector('#te-close').onclick = close;
  overlay.querySelector('#te-preset-teams').onclick = () => {
    overlay.querySelector('#te-names').value = 'Reindeers, Polar Bears, Snow Elves, Gingerbreads';
  };
  overlay.querySelector('#te-save').onclick = () => {
    const names = overlay.querySelector('#te-names').value.split(',').map(s => s.trim()).filter(Boolean).slice(0, 10);
    if (!names.length) return;
    ctx.state.turnTeams = names.map((name, i) => ({
      id: `t_${i + 1}`,
      name,
      avatar: presets[i % presets.length]
    }));
    close();
    onDone();
  };
}

function renderPodium(container, ctx) {
  SFX.fanfare();
  const ranked = ctx.getPlayers().sort((a, b) => b.score - a.score);
  const top3 = ranked.slice(0, 3);
  const rest = ranked.slice(3);
  const medals = ['🥇', '🥈', '🥉'];

  container.innerHTML = `
    <div class="card" style="text-align:center; padding:32px;">
      <span class="eyebrow">🏆 Grand Polar Finale</span>
      <h1 style="margin-top:8px; font-size:clamp(2rem, 4vw, 3rem);">Christmas Cup Champions!</h1>
      <p style="color:var(--text-secondary); margin-bottom:24px;">Course: ${escapeHtml(COURSES_META[ctx.state.course]?.label || ctx.state.course)}</p>

      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(190px, 1fr)); gap:16px; max-width:780px; margin:0 auto 24px;">
        ${top3.map((p, i) => `
          <div class="card-compact" style="padding:22px; border-color:${i === 0 ? 'var(--gold)' : 'var(--border-strong)'}; background:${i === 0 ? 'rgba(252,211,77,0.16)' : 'var(--surface-soft)'};">
            <div style="font-size:2.6rem;">${medals[i]}</div>
            <div style="font-size:2.2rem; margin:6px 0;">${escapeHtml(p.avatar)}</div>
            <div class="font-display" style="font-size:1.3rem; font-weight:800;">${escapeHtml(p.name)}</div>
            <div class="mono" style="font-size:1.45rem; font-weight:900; color:var(--gold); margin-top:6px;">${p.score} pts</div>
          </div>
        `).join('')}
      </div>

      ${rest.length ? `
        <div class="players-wrap" style="justify-content:center; margin-bottom:22px;">
          ${rest.map((p, i) => `<span class="player-chip">#${i + 4} ${escapeHtml(p.avatar)} ${escapeHtml(p.name)} · <strong class="mono">${p.score}</strong></span>`).join('')}
        </div>
      ` : ''}

      <button class="btn btn-primary btn-lg" id="pod-back">← Back to Christmas Hub</button>
    </div>
  `;
  container.querySelector('#pod-back').onclick = () => ctx.rerenderHub();
}

export function renderHostHub(container, ctx) {
  if (ctx.state.phase === 'podium') {
    renderPodium(container, ctx);
    return;
  }

  const counts = getCatalogCounts(ctx.state.course, ctx.state.unitScope, ctx.state.includeChristmas);
  const courseLabel = COURSES_META[ctx.state.course]?.label || ctx.state.course;
  const scopeLabel = ctx.state.unitScope === 'dec' ? '1st Term (Dec)' : 'Full Course';

  const openedCount = (ctx.state.adventOpened || []).length;

  container.innerHTML = `
    <div class="stage-grid">
      <div class="card">
        <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:8px; margin-bottom:12px;">
          <div>
            <span class="eyebrow">❄️ ${escapeHtml(courseLabel)} · ${scopeLabel}</span>
            <h2 style="margin-top:2px; font-size:1.25rem;">${activeHubTab === 'games' ? 'Choose Today’s Game' : 'Advent Challenge Calendar (Dec 13–24)'}</h2>
          </div>

          <div style="display:flex; flex-wrap:wrap; align-items:center; gap:8px;">
            <span class="pill pill-gold" style="font-size:0.76rem; padding:4px 10px;">
              ${counts.verbs}V · ${counts.vocab}W · ${counts.showdown}Q
            </span>
            <div class="hub-tabs">
              <button type="button" class="hub-tab ${activeHubTab === 'games' ? 'active' : ''}" data-tab="games">🎮 6 Star Games</button>
              <button type="button" class="hub-tab ${activeHubTab === 'advent' ? 'active' : ''}" data-tab="advent">🗓️ Advent (${openedCount}/12)</button>
            </div>
          </div>
        </div>

        ${activeHubTab === 'games' ? `
          <div class="games-grid">
            ${CHRISTMAS_GAMES.map(g => `
              <div class="game-card" data-game="${g.id}">
                <div>
                  <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
                    <div class="game-icon">${g.icon}</div>
                    <span class="pill" style="font-size:0.72rem; padding:3px 9px;">${escapeHtml(g.badge)}</span>
                  </div>
                  <h3 style="font-size:1rem;">${escapeHtml(g.title)}</h3>
                  <p style="color:var(--text-secondary); font-size:0.82rem; margin:5px 0 0; line-height:1.32;">${escapeHtml(g.desc)}</p>
                </div>
                <button type="button" class="btn btn-primary btn-sm" style="width:100%;">Play ${escapeHtml(g.title.split('·')[0].trim())} →</button>
              </div>
            `).join('')}
          </div>
        ` : `
          <div class="advent-grid">
            ${ADVENT_DOORS.map(d => {
              const isOpen = (ctx.state.adventOpened || []).includes(d.day);
              return `
                <button type="button" class="advent-door ${isOpen ? 'opened' : ''}" data-day="${d.day}">
                  <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
                    <span class="mono" style="font-weight:900; color:var(--gold);">DEC ${d.day}</span>
                    <span class="pill ${isOpen ? 'pill-gold' : ''}" style="padding:2px 7px; font-size:0.68rem;">${escapeHtml(d.badge)}</span>
                  </div>
                  <div style="font-weight:800; font-size:0.86rem;">${isOpen ? escapeHtml(d.title) : '🎁 Tap to Open'}</div>
                </button>
              `;
            }).join('')}
          </div>
        `}
      </div>

      <div id="hub-standings-slot">
        ${renderStandingsCard(ctx)}
      </div>
    </div>
  `;

  container.querySelectorAll('.hub-tab').forEach(tabBtn => {
    tabBtn.onclick = () => {
      activeHubTab = tabBtn.dataset.tab;
      renderHostHub(container, ctx);
    };
  });

  const wireStandings = () => {
    const qrBtn = container.querySelector('#hub-qr-inline');
    if (qrBtn) qrBtn.onclick = () => ctx.showQrModal();
    const editBtn = container.querySelector('#hub-edit-teams');
    if (editBtn) editBtn.onclick = () => openTurnTeamsEditor(ctx, () => renderHostHub(container, ctx));
    const grinchBtn = container.querySelector('#hub-summon-grinch');
    if (grinchBtn) grinchBtn.onclick = () => launchGameById(container, ctx, 'grinch', 2);
    const podBtn = container.querySelector('#hub-show-podium');
    if (podBtn) podBtn.onclick = async () => {
      ctx.state.phase = 'podium';
      await ctx.syncMeta({ phase: 'podium', gameId: null });
      renderPodium(container, ctx);
    };
  };
  wireStandings();

  container.querySelectorAll('.game-card').forEach(card => {
    card.onclick = () => {
      SFX.buzz();
      launchGameById(container, ctx, card.dataset.game, 1);
    };
  });

  container.querySelectorAll('.advent-door').forEach(btn => {
    btn.onclick = async () => {
      const day = Number(btn.dataset.day);
      const door = ADVENT_DOORS.find(d => d.day === day);
      if (!door) return;
      SFX.giftOpen();
      const opened = Array.from(new Set([...(ctx.state.adventOpened || []), day]));
      await ctx.syncMeta({ adventOpened: opened });
      ctx.toast(`🎄 Dec ${day}: ${door.title} (${door.badge})!`);
      launchGameById(container, ctx, door.gameId, door.multiplier);
    };
  });

  // Live refresh of lobby standings while on Hub
  if (ctx.state.mode === 'live' && typeof ctx.onHubPlayers === 'function') {
    let lastSig = '';
    ctx.onHubPlayers((_ans, players) => {
      const sig = players.map(p => `${p.id}:${ctx.state.scores[p.id] || 0}`).join('|');
      if (sig === lastSig) return;
      lastSig = sig;
      const slot = container.querySelector('#hub-standings-slot');
      if (slot) {
        slot.innerHTML = renderStandingsCard(ctx);
        wireStandings();
      }
    });
  }
}

import { escapeHtml } from '../snow.js';
import { SFX } from '../audio.js';
import { shuffle } from '../pool.js';

const GIFT_EFFECTS = [
  { id: 'bonus250', emoji: '🎁', label: '+250 Bonus Points!', apply: (id, scores) => { scores[id] = (scores[id] || 0) + 250; } },
  { id: 'bonus150', emoji: '⭐', label: '+150 Star Points!', apply: (id, scores) => { scores[id] = (scores[id] || 0) + 150; } },
  { id: 'double', emoji: '✨', label: 'x1.25 + 100 Score Boost!', apply: (id, scores) => { scores[id] = Math.round((scores[id] || 0) * 1.25) + 100; } },
  {
    id: 'steal',
    emoji: '🏴‍☠️',
    label: 'Steal 15% from the Leader!',
    apply: (id, scores, allPlayers) => {
      const others = allPlayers.filter(p => p.id !== id).sort((a, b) => (scores[b.id] || 0) - (scores[a.id] || 0));
      if (!others.length) { scores[id] = (scores[id] || 0) + 200; return; }
      const leader = others[0];
      const amt = Math.max(50, Math.round((scores[leader.id] || 0) * 0.15));
      scores[leader.id] = Math.max(0, (scores[leader.id] || 0) - amt);
      scores[id] = (scores[id] || 0) + amt;
    }
  },
  {
    id: 'charity',
    emoji: '🎅',
    label: 'Santa’s Charity! +100 pts for Everyone!',
    apply: (_id, scores, allPlayers) => {
      allPlayers.forEach(p => { scores[p.id] = (scores[p.id] || 0) + 100; });
    }
  },
  {
    id: 'snowball',
    emoji: '❄️',
    label: 'Snowball Freeze on the Leader! (+100 pts)',
    apply: (id, scores, allPlayers, snowballed) => {
      scores[id] = (scores[id] || 0) + 100;
      const others = allPlayers.filter(p => p.id !== id).sort((a, b) => (scores[b.id] || 0) - (scores[a.id] || 0));
      if (others.length && snowballed) {
        snowballed[others[0].id] = Date.now() + 10000;
      }
    }
  }
];

export async function mountGiftSteal(container, ctx, winnerIds = [], onDone) {
  const players = ctx.getPlayers();
  const eligible = winnerIds.length ? winnerIds : players.map(p => p.id);
  const boxes = shuffle(GIFT_EFFECTS).slice(0, 3);
  const roundId = `gift_${Date.now()}`;
  const isLive = typeof ctx.hasLivePhones === 'function'
    ? ctx.hasLivePhones()
    : (ctx.state.mode === 'live' && players.length > 0);

  if (isLive) {
    let timeLeft = 10;
    let done = false;
    const processed = new Set();
    const logs = [];
    let timer = null;

    const cleanupGift = () => {
      clearInterval(timer);
      timer = null;
      if (typeof ctx.onAnswers === 'function') ctx.onAnswers(null);
    };
    ctx.setCleanup(cleanupGift);

    await ctx.syncMeta({
      phase: 'gift',
      roundId,
      roundData: {
        eligibleIds: eligible,
        boxes: boxes.map(b => ({ id: b.id, label: b.label, emoji: b.emoji })),
        reveal: false
      }
    });

    const finish = () => {
      if (done) return;
      done = true;
      cleanupGift();
      onDone();
    };

    const renderLive = () => {
      container.innerHTML = `
        <div class="card" style="text-align:center;">
          <span class="eyebrow">🎁 Christmas Gift Steal!</span>
          <h2 style="margin-top:6px;">${eligible.length} Winner(s) Opening Gifts on Their Phones...</h2>
          <div class="mono" style="font-size:2rem; font-weight:900; color:var(--gold); margin:8px 0;">${timeLeft}s</div>
          <div class="gift-grid" style="max-width:560px; margin:14px auto;">
            ${boxes.map((b, i) => `
              <div class="gift-box">
                <span class="gift-emoji">🎁</span>
                <span>Box ${['A', 'B', 'C'][i]}</span>
              </div>
            `).join('')}
          </div>
          <div id="gs-logs" style="display:flex; flex-direction:column; gap:6px; max-width:560px; margin:12px auto;">
            ${logs.map(l => `<div class="card-compact">${escapeHtml(l)}</div>`).join('')}
          </div>
          <button class="btn btn-primary btn-lg" id="gs-done">Continue Game →</button>
        </div>
      `;
      container.querySelector('#gs-done').onclick = finish;
    };

    ctx.onAnswers(async (answers, _p, meta) => {
      if (done || (meta && meta.roundId && meta.roundId !== roundId)) return;
      let changed = false;
      const nextScores = { ...ctx.state.scores };
      const nextSnow = { ...(ctx.state.snowballed || {}) };
      for (const ans of answers) {
        if (ans.type !== 'gift' || processed.has(ans.playerId)) continue;
        if (!eligible.includes(ans.playerId)) continue;
        processed.add(ans.playerId);
        const box = boxes[Number(ans.value) % boxes.length] || boxes[0];
        box.apply(ans.playerId, nextScores, ctx.getPlayers(), nextSnow);
        SFX[box.id === 'steal' ? 'steal' : box.id === 'snowball' ? 'snowball' : 'giftOpen']();
        logs.push(`${ans.avatar || '🎁'} ${ans.name}: ${box.emoji} ${box.label}`);
        changed = true;
      }
      if (changed) {
        await ctx.setScores(nextScores, null, { snowballed: nextSnow });
        const logsEl = container.querySelector('#gs-logs');
        if (logsEl) logsEl.innerHTML = logs.map(l => `<div class="card-compact">${escapeHtml(l)}</div>`).join('');
      }
    });

    renderLive();
    timer = setInterval(() => {
      timeLeft--;
      const tEl = container.querySelector('.mono');
      if (tEl) tEl.textContent = `${Math.max(0, timeLeft)}s`;
      if (timeLeft <= 0) finish();
    }, 1000);
    return;
  }

  // Turn-based whiteboard Gift Steal
  const pickerId = eligible[0];
  const picker = players.find(p => p.id === pickerId) || players[0];
  let picked = false;

  container.innerHTML = `
    <div class="card" style="text-align:center;">
      <span class="eyebrow">🎁 Christmas Gift Steal!</span>
      <h2 style="margin-top:6px;">${picker ? `${escapeHtml(picker.avatar)} ${escapeHtml(picker.name)}` : 'Winner'}, Pick 1 Mystery Gift!</h2>
      <div class="gift-grid" style="max-width:560px; margin:20px auto;">
        ${boxes.map((b, i) => `
          <button type="button" class="gift-box gs-pick" data-idx="${i}">
            <span class="gift-emoji">🎁</span>
            <span>Gift ${['A', 'B', 'C'][i]}</span>
          </button>
        `).join('')}
      </div>
      <div id="gs-turn-res"></div>
    </div>
  `;

  container.querySelectorAll('.gs-pick').forEach(btn => {
    btn.onclick = async () => {
      if (picked) return;
      picked = true;
      const box = boxes[Number(btn.dataset.idx)];
      const nextScores = { ...ctx.state.scores };
      if (picker) box.apply(picker.id, nextScores, players, {});
      SFX[box.id === 'steal' ? 'steal' : 'giftOpen']();
      await ctx.setScores(nextScores);
      container.querySelector('#gs-turn-res').innerHTML = `
        <div class="card-compact" style="max-width:480px; margin:0 auto 14px; border-color:var(--gold);">
          <div style="font-size:2.2rem;">${box.emoji}</div>
          <h3>${escapeHtml(box.label)}</h3>
        </div>
        <button class="btn btn-primary btn-lg" id="gs-turn-next">Continue →</button>
      `;
      container.querySelector('#gs-turn-next').onclick = onDone;
    };
  });
}

import { escapeHtml } from '../snow.js';
import { SFX } from '../audio.js';
import { getVerbsPool, getVocabPool, getAllEligibleVerbs, getAllEligibleVocab, shuffle } from '../pool.js';

const SLICE_COLORS = ['#0c4a6e', '#164e63', '#1e3a8a', '#312e81', '#0f766e', '#9f1239'];

function buildWheelVerbDistractors(item, pool) {
  const correct = `${item.past} / ${item.participle}`;
  const base = String(item.base || '').toLowerCase().trim();
  const regEd = base.endsWith('e') ? `${base}d` : `${base}ed`;

  const candidates = [
    `${item.participle} / ${item.past}`,
    `${regEd} / ${regEd}`,
    `${item.past} / ${regEd}`,
    `${regEd} / ${item.participle}`,
    `${base} / ${item.participle}`,
    `${item.past} / ${base}`
  ];

  const decoys = [];
  const seen = new Set([correct.toLowerCase()]);
  for (const cand of candidates) {
    const lc = cand.toLowerCase();
    if (!seen.has(lc)) {
      seen.add(lc);
      decoys.push(cand);
    }
    if (decoys.length >= 3) break;
  }

  if (decoys.length < 3) {
    for (const v of shuffle(pool.filter(x => x.base !== item.base))) {
      const pair = `${v.past} / ${v.participle}`;
      if (!seen.has(pair.toLowerCase())) {
        seen.add(pair.toLowerCase());
        decoys.push(pair);
      }
      if (decoys.length >= 3) break;
    }
  }
  return decoys.slice(0, 3);
}

export function mountVerbWheel(container, ctx) {
  let contentMode = 'verbs'; // 'verbs' | 'vocab'
  let wheelItems = [];
  let rotation = 0;
  let spinning = false;
  let awaitingAnswer = false;
  let animId = null;
  let timer = null;
  let turnIdx = 0;
  let spinCount = 0;
  let roundId = '';
  let ansMap = new Map();
  let revealed = false;

  function cleanup() {
    cancelAnimationFrame(animId);
    clearInterval(timer);
    timer = null;
    if (typeof ctx.onAnswers === 'function') ctx.onAnswers(null);
  }
  ctx.setCleanup(cleanup);

  const hasLivePhones = () => (typeof ctx.hasLivePhones === 'function'
    ? ctx.hasLivePhones()
    : (ctx.state.mode === 'live' && ctx.getPlayers().length > 0));

  function renderSetup() {
    cleanup();
    container.innerHTML = `
      <div class="card" style="max-width:760px; margin:0 auto;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px;">
          <button class="btn btn-secondary btn-sm" id="vw-back">← Back to Hub</button>
          <span class="pill pill-gold">12-Slice Polar Wheel</span>
        </div>
        <span class="eyebrow">🎡 Polar Roulette</span>
        <h2 style="margin:6px 0 8px;">Spin the Wheel of Verbs &amp; Lexis!</h2>
        <p style="color:var(--text-secondary); margin-bottom:18px;">
          ${hasLivePhones()
            ? 'Spin the wheel on the board — as soon as it lands, every student races to answer on their phone!'
            : 'Teams take turns spinning the Polar Roulette and solving the landed verb or vocabulary item.'}
        </p>

        <div style="margin-bottom:18px;">
          <label style="display:block; font-size:0.8rem; font-weight:700; color:var(--text-secondary); margin-bottom:5px;">WHEEL CONTENT</label>
          <select id="vw-mode" class="ctrl" style="max-width:340px;">
            <option value="verbs" selected>⚡ Irregular Verbs</option>
            <option value="vocab">❄️ Unit Vocabulary + Christmas Lexis</option>
          </select>
        </div>

        <button class="btn btn-primary btn-xl" id="vw-start" style="width:100%;">Open Polar Roulette →</button>
      </div>
    `;
    container.querySelector('#vw-back').onclick = () => ctx.rerenderHub();
    container.querySelector('#vw-start').onclick = () => {
      contentMode = container.querySelector('#vw-mode').value;
      wheelItems = contentMode === 'verbs'
        ? getVerbsPool(ctx.state.course, ctx.state.unitScope, 12)
        : getVocabPool(ctx.state.course, ctx.state.unitScope, ctx.state.includeChristmas, 12);
      spinCount = 0;
      turnIdx = 0;
      awaitingAnswer = false;
      renderWheelStage();
    };
  }

  function drawWheel(canvas) {
    if (!canvas || !wheelItems.length) return;
    const dpr = window.devicePixelRatio || 1;
    const size = 400;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    const g = canvas.getContext('2d');
    g.scale(dpr, dpr);
    const cx = size / 2;
    const cy = size / 2;
    const r = 184;
    const n = wheelItems.length;
    const arc = (Math.PI * 2) / n;

    g.clearRect(0, 0, size, size);
    for (let i = 0; i < n; i++) {
      const start = rotation + i * arc;
      const end = start + arc;
      g.beginPath();
      g.moveTo(cx, cy);
      g.arc(cx, cy, r, start, end);
      g.closePath();
      g.fillStyle = SLICE_COLORS[i % SLICE_COLORS.length];
      g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.28)';
      g.lineWidth = 2;
      g.stroke();

      g.save();
      g.translate(cx, cy);
      g.rotate(start + arc / 2);
      g.textAlign = 'right';
      g.fillStyle = '#f8fafc';
      g.font = 'bold 14px Outfit, sans-serif';
      const label = (wheelItems[i].base || wheelItems[i].word || '').toUpperCase().slice(0, 14);
      g.fillText(label, r - 14, 5);
      g.restore();
    }

    g.beginPath();
    g.arc(cx, cy, 26, 0, Math.PI * 2);
    g.fillStyle = '#fcd34d';
    g.fill();
    g.lineWidth = 4;
    g.strokeStyle = '#ffffff';
    g.stroke();

    g.beginPath();
    g.moveTo(cx - 14, 4);
    g.lineTo(cx + 14, 4);
    g.lineTo(cx, 32);
    g.closePath();
    g.fillStyle = '#e11d48';
    g.fill();
    g.strokeStyle = '#ffffff';
    g.lineWidth = 2;
    g.stroke();
  }

  function getLandedIndex() {
    const n = wheelItems.length;
    const arc = (Math.PI * 2) / n;
    const rel = (((-Math.PI / 2 - rotation) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    return Math.floor(rel / arc) % n;
  }

  function updateTurnPill() {
    const pill = container.querySelector('#vw-turn-pill');
    if (!pill) return;
    if (hasLivePhones()) {
      pill.textContent = '📱 Live Wheel Challenge';
      return;
    }
    const players = ctx.getPlayers();
    const active = players[turnIdx % Math.max(1, players.length)];
    pill.textContent = `Turn: ${active ? `${active.avatar} ${active.name}` : 'Class'}`;
  }

  function renderWheelStage() {
    cleanup();
    awaitingAnswer = false;
    const players = ctx.getPlayers();
    const active = players[turnIdx % Math.max(1, players.length)];
    container.innerHTML = `
      <div class="stage-grid">
        <div class="card" style="text-align:center;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px; gap:6px;">
            <button class="btn btn-secondary btn-sm" id="vw-exit">← Hub</button>
            <span class="pill pill-gold" id="vw-turn-pill">${hasLivePhones() ? '📱 Live Wheel Challenge' : `Turn: ${active ? `${escapeHtml(active.avatar)} ${escapeHtml(active.name)}` : 'Class'}`}</span>
            <button class="btn btn-ice btn-sm" id="vw-reload">↻ New Slices</button>
          </div>
          <canvas id="vw-canvas" style="width:min(310px, 46vh, 84vw); height:min(310px, 46vh, 84vw); display:block; margin:0 auto;"></canvas>
          <button class="btn btn-primary btn-xl" id="vw-spin" style="margin-top:14px; width:100%;">🎡 SPIN THE POLAR WHEEL!</button>
        </div>

        <div class="card" id="vw-challenge-slot">
          <span class="eyebrow">Ready to Spin</span>
          <h2 style="margin-top:6px;">Hit Spin to draw a challenge!</h2>
          <p style="color:var(--text-secondary);">Every spin lands on a fresh curriculum item and launches an instant challenge.</p>
        </div>
      </div>
    `;

    const canvas = container.querySelector('#vw-canvas');
    const spinBtn = container.querySelector('#vw-spin');
    drawWheel(canvas);

    container.querySelector('#vw-exit').onclick = () => { cleanup(); ctx.rerenderHub(); };
    container.querySelector('#vw-reload').onclick = () => {
      if (spinning || awaitingAnswer) return;
      wheelItems = contentMode === 'verbs'
        ? getVerbsPool(ctx.state.course, ctx.state.unitScope, 12)
        : getVocabPool(ctx.state.course, ctx.state.unitScope, ctx.state.includeChristmas, 12);
      drawWheel(canvas);
    };

    spinBtn.onclick = () => {
      if (spinning || awaitingAnswer) return;
      spinning = true;
      spinBtn.disabled = true;
      const currentPlayers = ctx.getPlayers();
      const currentActive = currentPlayers[turnIdx % Math.max(1, currentPlayers.length)];

      let vel = 0.28 + Math.random() * 0.16;
      let lastSlice = getLandedIndex();

      const step = () => {
        rotation += vel;
        vel *= 0.985;
        drawWheel(canvas);
        const curSlice = getLandedIndex();
        if (curSlice !== lastSlice) {
          lastSlice = curSlice;
          SFX.wheelClick();
        }
        if (vel > 0.0025) {
          animId = requestAnimationFrame(step);
        } else {
          spinning = false;
          spinCount++;
          const landed = wheelItems[getLandedIndex()];
          SFX.buzz();
          launchLandedChallenge(landed, currentActive);
        }
      };
      animId = requestAnimationFrame(step);
    };
  }

  function buildLandedQuestion(item) {
    if (contentMode === 'verbs') {
      const pool = getAllEligibleVerbs(ctx.state.course, ctx.state.unitScope);
      const correct = `${item.past} / ${item.participle}`;
      const decoys = buildWheelVerbDistractors(item, pool);
      const options = shuffle([correct, ...decoys]);
      return {
        prompt: `Landed on "${item.base.toUpperCase()}" (${item.es}) — Choose Past & Participle:`,
        options,
        correctIdx: options.indexOf(correct),
        correct,
        speak: `${item.base}, ${item.past}, ${item.participle}`
      };
    }
    const pool = getAllEligibleVocab(ctx.state.course, ctx.state.unitScope, ctx.state.includeChristmas);
    const correct = item.word;
    const decoys = shuffle(pool.filter(v => v.word !== item.word)).slice(0, 3).map(v => v.word);
    const options = shuffle([correct, ...decoys]);
    return {
      prompt: `Which word matches: "${item.enDef}" (${item.es})?`,
      options,
      correctIdx: options.indexOf(correct),
      correct,
      speak: item.word
    };
  }

  async function launchLandedChallenge(item, active) {
    const slot = container.querySelector('#vw-challenge-slot');
    const spinBtn = container.querySelector('#vw-spin');
    if (!slot || !item) {
      if (spinBtn) spinBtn.disabled = false;
      return;
    }
    const q = buildLandedQuestion(item);
    revealed = false;
    awaitingAnswer = true;
    ansMap = new Map();
    const icons = ['❄️', '⭐', '🎄', '🔔'];

    if (hasLivePhones()) {
      let timeLeft = 15;
      roundId = `vw_${Date.now()}_${spinCount}`;
      await ctx.syncMeta({
        phase: 'playing',
        gameId: 'verbwheel',
        roundId,
        roundData: {
          type: 'choice',
          badge: `Polar Roulette · Spin #${spinCount}`,
          prompt: q.prompt,
          options: q.options,
          reveal: false
        }
      });

      ctx.onAnswers((answers, _p, meta) => {
        if (revealed || (meta && meta.roundId && meta.roundId !== roundId)) return;
        for (const a of answers) ansMap.set(a.playerId, a);
        const cntEl = slot.querySelector('#vw-cnt');
        const tot = ctx.getPlayers().length;
        if (cntEl) cntEl.textContent = `${ansMap.size} / ${tot} answered`;
        if (tot > 0 && ansMap.size >= tot) revealLiveWheel();
      });

      const revealLiveWheel = async () => {
        if (revealed) return;
        revealed = true;
        awaitingAnswer = false;
        clearInterval(timer);
        if (spinBtn) spinBtn.disabled = false;
        const winners = [];
        const nextScores = { ...ctx.state.scores };
        for (const p of ctx.getPlayers()) {
          const sub = ansMap.get(p.id);
          if (sub && Number(sub.value) === q.correctIdx) {
            nextScores[p.id] = (nextScores[p.id] || 0) + Math.round(180 * ctx.multiplier);
            winners.push(p.id);
          }
        }
        SFX[winners.length ? 'correct' : 'wrong']();
        SFX.speakUK(q.speak);
        await ctx.syncMeta({
          scores: nextScores,
          roundData: {
            type: 'choice',
            badge: 'Polar Roulette',
            prompt: q.prompt,
            options: q.options,
            correctIdx: q.correctIdx,
            reveal: true
          }
        });
        const res = slot.querySelector('#vw-res');
        if (res) {
          res.innerHTML = `
            <div class="card-compact" style="border-color:var(--emerald);">
              <strong style="color:var(--gold);">✅ ${escapeHtml(q.correct)}</strong> (${winners.length} right!)
              ${ctx.state.giftStealEnabled && winners.length && spinCount % 2 === 0
                ? `<button class="btn btn-gold btn-sm" id="vw-gift" style="margin-top:8px; width:100%;">🎁 Open Gift Steal!</button>`
                : ''}
            </div>
          `;
          const gBtn = res.querySelector('#vw-gift');
          if (gBtn) gBtn.onclick = () => ctx.openGiftSteal(winners, renderWheelStage);
        }
      };

      slot.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
          <span class="eyebrow">🎡 Landed Challenge</span>
          <span class="pill pill-crimson mono" id="vw-timer">${timeLeft}s</span>
        </div>
        <h3 style="margin-bottom:12px;">${escapeHtml(q.prompt)}</h3>
        <div class="pill" id="vw-cnt" style="margin-bottom:12px;">0 / ${ctx.getPlayers().length} answered</div>
        <button class="btn btn-primary" id="vw-rev-btn" style="width:100%;">Reveal Answer →</button>
        <div id="vw-res" style="margin-top:12px;"></div>
      `;
      slot.querySelector('#vw-rev-btn').onclick = revealLiveWheel;
      timer = setInterval(() => {
        timeLeft--;
        const tEl = slot.querySelector('#vw-timer');
        if (tEl) tEl.textContent = `${Math.max(0, timeLeft)}s`;
        if (timeLeft <= 0) revealLiveWheel();
      }, 1000);
    } else {
      slot.innerHTML = `
        <span class="eyebrow">🎡 ${active ? `${escapeHtml(active.avatar)} ${escapeHtml(active.name)}` : 'Team'}’s Spin</span>
        <h3 style="margin:8px 0 14px;">${escapeHtml(q.prompt)}</h3>
        <div style="display:flex; flex-direction:column; gap:8px;">
          ${q.options.map((opt, idx) => `
            <button type="button" class="choice-btn choice-${idx % 4} vw-t-opt" data-idx="${idx}" style="min-height:52px;">
              <span>${icons[idx % 4]}</span><span>${escapeHtml(opt)}</span>
            </button>
          `).join('')}
        </div>
        <div id="vw-t-res" style="margin-top:12px;"></div>
      `;
      slot.querySelectorAll('.vw-t-opt').forEach(btn => {
        btn.onclick = async () => {
          if (revealed) return;
          revealed = true;
          awaitingAnswer = false;
          if (spinBtn) spinBtn.disabled = false;
          const ok = Number(btn.dataset.idx) === q.correctIdx;
          SFX[ok ? 'correct' : 'wrong']();
          SFX.speakUK(q.speak);
          slot.querySelectorAll('.vw-t-opt').forEach((b, i) => {
            b.disabled = true;
            b.classList.add(i === q.correctIdx ? 'correct' : 'wrong');
          });
          if (ok && active) await ctx.awardPoints(active.id, 150);
          turnIdx++;
          updateTurnPill();
          const resEl = slot.querySelector('#vw-t-res');
          resEl.innerHTML = `
            <div class="card-compact" style="border-color:${ok ? 'var(--emerald)' : 'var(--danger)'};">
              <strong>${ok ? `✅ +${Math.round(150 * ctx.multiplier)} pts!` : `❌ Answer: ${escapeHtml(q.correct)}`}</strong>
              ${ctx.state.giftStealEnabled && ok && active && spinCount % 2 === 0
                ? `<button class="btn btn-gold btn-sm" id="vw-t-gift" style="margin-top:8px; width:100%;">🎁 Open Mystery Gift!</button>`
                : ''}
            </div>
          `;
          const gBtn = resEl.querySelector('#vw-t-gift');
          if (gBtn) gBtn.onclick = () => ctx.openGiftSteal([active.id], renderWheelStage);
        };
      });
    }
  }

  renderSetup();
}

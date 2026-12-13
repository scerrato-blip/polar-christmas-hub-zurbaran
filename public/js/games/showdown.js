import { escapeHtml } from '../snow.js';
import { SFX } from '../audio.js';
import { getShowdownPool, shuffle } from '../pool.js';
import { renderInstructionsBox, wireInstructionsBox } from './instructions.js';

const CATEGORIES = [
  { id: 'ALL', label: '🌟 Polar Grand Mix (+ Christmas Trivia)' },
  { id: 'CHRISTMAS', label: '🎄 Christmas Culture & Idioms Only' },
  { id: 'DB_PassedTenses', label: '⏱️ Passed Tenses & Grammar' },
  { id: 'DB_PhrasalVerbs', label: '🚀 Phrasal Verbs' },
  { id: 'DB_FalseFriends', label: '🎭 False Friends' },
  { id: 'DB_ErrorHunter', label: '🔍 Error Hunter' },
  { id: 'DB_Collocations', label: '🤝 Collocations & Prepositions' }
];

function formatPromptHtml(prompt) {
  const raw = String(prompt || '');
  const formatSegment = seg => {
    const escaped = escapeHtml(seg.trim());
    return escaped.replace(/\[([^\]]+)\]/g, '<span class="pill pill-crimson" style="padding:2px 8px; margin:0 2px;">$1</span>');
  };
  if (raw.includes('||')) {
    const [first, second] = raw.split('||');
    return `
      <div style="font-size:0.86em; color:var(--text-secondary); margin-bottom:6px;">${formatSegment(first)}</div>
      <div>→ ${formatSegment(second)}</div>
    `;
  }
  return formatSegment(raw);
}

export function mountShowdown(container, ctx) {
  let category = 'ALL';
  let totalRounds = 10;
  let questions = [];
  let qIdx = 0;
  let turnIdx = 0;
  let timer = null;
  let timeLeft = 18;
  let revealed = false;
  let roundId = '';
  let ansMap = new Map();
  let currentQ = null;

  function cleanup() {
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
    const isLive = hasLivePhones();
    container.innerHTML = `
      <div class="card" style="max-width:860px; margin:0 auto;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
          <button class="btn btn-secondary btn-sm" id="sd-back">← Back to Hub</button>
          <span class="pill pill-gold">Kahoot-Style Arena</span>
        </div>
        <span class="eyebrow">❄️ Christmas Showdown</span>
        <h2 style="margin:4px 0 10px;">Lightning Grammar &amp; Trivia</h2>

        ${renderInstructionsBox('showdown', isLive)}

        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:12px; margin-bottom:14px;">
          <div>
            <label style="display:block; font-size:0.8rem; font-weight:700; color:var(--text-secondary); margin-bottom:5px;">ARENA PACK</label>
            <select id="sd-cat" class="ctrl">
              ${CATEGORIES.map(c => `<option value="${c.id}">${c.label}</option>`).join('')}
            </select>
          </div>
          <div>
            <label style="display:block; font-size:0.8rem; font-weight:700; color:var(--text-secondary); margin-bottom:5px;">QUESTIONS</label>
            <select id="sd-count" class="ctrl">
              <option value="8">8 Questions</option>
              <option value="10" selected>10 Questions</option>
              <option value="15">15 Questions</option>
            </select>
          </div>
        </div>
        <button class="btn btn-primary btn-xl" id="sd-start" style="width:100%;">Launch Showdown →</button>
      </div>
    `;
    wireInstructionsBox(container);
    container.querySelector('#sd-back').onclick = () => ctx.rerenderHub();
    container.querySelector('#sd-start').onclick = () => {
      category = container.querySelector('#sd-cat').value;
      totalRounds = Number(container.querySelector('#sd-count').value) || 10;
      questions = getShowdownPool(ctx.state.course, ctx.state.unitScope, ctx.state.includeChristmas, totalRounds, category);
      if (!questions.length) {
        ctx.toast('No questions found for this pack. Try Polar Grand Mix!');
        return;
      }
      qIdx = 0;
      turnIdx = 0;
      SFX.buzz();
      nextQuestion();
    };
  }

  async function nextQuestion() {
    cleanup();
    if (qIdx >= questions.length) {
      renderSummary();
      return;
    }
    ansMap = new Map();
    revealed = false;
    const raw = questions[qIdx];
    const options = shuffle([raw.correct, ...(raw.distractors || []).slice(0, 3)]);
    currentQ = {
      ...raw,
      options,
      correctIdx: options.indexOf(raw.correct)
    };

    const maxTime = 18;
    timeLeft = maxTime;
    roundId = `sd_${Date.now()}_${qIdx}`;

    if (hasLivePhones()) {
      await ctx.syncMeta({
        phase: 'playing',
        gameId: 'showdown',
        roundId,
        roundData: {
          type: 'choice',
          badge: `${raw.isChristmas ? '🎄 ' : ''}${raw.category || 'Showdown'}`,
          progress: `${qIdx + 1}/${questions.length}`,
          prompt: raw.prompt,
          options,
          reveal: false
        }
      });

      ctx.onAnswers((answers, _p, meta) => {
        if (revealed || (meta && meta.roundId && meta.roundId !== roundId)) return;
        for (const a of answers) ansMap.set(a.playerId, a);
        const cntEl = container.querySelector('#sd-ans-cnt');
        const totalP = ctx.getPlayers().length;
        if (cntEl) cntEl.textContent = `${ansMap.size} / ${totalP} answered`;
        if (totalP > 0 && ansMap.size >= totalP) revealLive();
      });

      renderLiveBoard(maxTime);
      timer = setInterval(() => {
        timeLeft--;
        const tEl = container.querySelector('#sd-timer');
        const fill = container.querySelector('#sd-tfill');
        if (tEl) tEl.textContent = `${Math.max(0, timeLeft)}s`;
        if (fill) fill.style.width = `${Math.max(0, (timeLeft / maxTime) * 100)}%`;
        if (timeLeft <= 0) revealLive();
      }, 1000);
    } else {
      renderTurnBoard(ctx.state.mode === 'live');
    }
  }

  function renderLiveBoard(maxTime) {
    const q = currentQ;
    const totalP = ctx.getPlayers().length;
    const icons = ['❄️', '⭐', '🎄', '🔔'];
    container.innerHTML = `
      <div class="card">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; margin-bottom:10px;">
          <button class="btn btn-secondary btn-sm" id="sd-exit">← Hub</button>
          <span class="pill pill-gold">${q.isChristmas ? '🎄 ' : ''}${escapeHtml(q.category || 'Arena')} · ${qIdx + 1}/${questions.length}</span>
          <div style="display:flex; gap:8px; align-items:center;">
            <span class="pill" id="sd-ans-cnt">${ansMap.size} / ${totalP} answered</span>
            <span class="pill pill-crimson mono" id="sd-timer" style="font-size:1.1rem;">${timeLeft}s</span>
          </div>
        </div>
        <div class="timer-bar" style="margin-bottom:16px;"><div class="timer-fill" id="sd-tfill" style="width:${(timeLeft / maxTime) * 100}%;"></div></div>
        <div class="big-prompt" style="margin-bottom:18px;">${formatPromptHtml(q.prompt)}</div>
        <div class="choice-grid">
          ${q.options.map((opt, idx) => `
            <div class="choice-btn choice-${idx % 4}" style="cursor:default;">
              <span>${icons[idx % 4]}</span><span>${escapeHtml(opt)}</span>
            </div>
          `).join('')}
        </div>
        <div id="sd-reveal-slot" style="margin-top:16px; text-align:right;">
          <button class="btn btn-primary" id="sd-reveal-now">Reveal Answer →</button>
        </div>
      </div>
    `;
    container.querySelector('#sd-exit').onclick = () => { cleanup(); ctx.rerenderHub(); };
    container.querySelector('#sd-reveal-now').onclick = () => revealLive();
  }

  async function revealLive() {
    if (revealed) return;
    revealed = true;
    cleanup();
    const q = currentQ;
    const winners = [];
    const nextScores = { ...ctx.state.scores };
    const nextStreaks = { ...ctx.state.streaks };
    const counts = [0, 0, 0, 0];

    for (const p of ctx.getPlayers()) {
      const sub = ansMap.get(p.id);
      if (sub && Number.isInteger(Number(sub.value))) {
        const idx = Number(sub.value);
        if (idx >= 0 && idx < 4) counts[idx]++;
        if (idx === q.correctIdx) {
          const streak = Number(nextStreaks[p.id] || 0) + 1;
          nextStreaks[p.id] = streak;
          const pts = 140 + Math.max(0, timeLeft * 6) + Math.min(80, streak * 20);
          nextScores[p.id] = (nextScores[p.id] || 0) + Math.round(pts * ctx.multiplier);
          winners.push(p.id);
        } else {
          nextStreaks[p.id] = 0;
        }
      } else {
        nextStreaks[p.id] = 0;
      }
    }

    SFX[winners.length ? 'correct' : 'wrong']();
    await ctx.syncMeta({
      scores: nextScores,
      streaks: nextStreaks,
      roundData: {
        type: 'choice',
        badge: q.category || 'Showdown',
        prompt: q.prompt,
        options: q.options,
        correctIdx: q.correctIdx,
        explanation: q.explanation || '',
        reveal: true
      }
    });

    const icons = ['❄️', '⭐', '🎄', '🔔'];
    container.querySelectorAll('.choice-btn').forEach((el, idx) => {
      el.classList.add(idx === q.correctIdx ? 'correct' : 'wrong');
      el.innerHTML = `<span>${icons[idx % 4]}</span><span style="flex:1;">${escapeHtml(q.options[idx])}</span><span class="pill mono">${counts[idx]}</span>`;
    });

    const slot = container.querySelector('#sd-reveal-slot');
    if (slot) {
      slot.style.textAlign = 'left';
      slot.innerHTML = `
        <div class="card-compact" style="border-color:var(--emerald); display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:12px;">
          <div>
            <div style="font-weight:800; color:var(--gold);">✅ ${escapeHtml(q.correct)}</div>
            <div style="color:var(--text-secondary); font-size:0.9rem; margin-top:4px;">${escapeHtml(q.explanation || '')}</div>
          </div>
          <button class="btn btn-primary btn-lg" id="sd-next">Next Question →</button>
        </div>
      `;
      slot.querySelector('#sd-next').onclick = () => advanceAfterRound(winners);
    }
  }

  function advanceAfterRound(winners) {
    qIdx++;
    if (ctx.state.giftStealEnabled && winners.length && qIdx < questions.length && qIdx % 3 === 0) {
      ctx.openGiftSteal(winners, nextQuestion);
    } else {
      nextQuestion();
    }
  }

  function renderTurnBoard(noPhonesNotice = false) {
    const players = ctx.getPlayers();
    const active = players[turnIdx % Math.max(1, players.length)];
    const q = currentQ;
    const icons = ['❄️', '⭐', '🎄', '🔔'];

    container.innerHTML = `
      <div class="card">
        <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:8px; margin-bottom:14px;">
          <button class="btn btn-secondary btn-sm" id="sd-t-exit">← Hub</button>
          <span class="pill pill-gold">${active ? `${escapeHtml(active.avatar)} ${escapeHtml(active.name)}’s Turn` : 'Class'}</span>
          <div style="display:flex; gap:6px; align-items:center;">
            ${noPhonesNotice ? '<span class="pill" style="font-size:0.75rem;">0 phones · Board Play</span>' : ''}
            <span class="pill mono">${qIdx + 1} / ${questions.length}</span>
          </div>
        </div>
        <div class="eyebrow" style="margin-bottom:6px;">${q.isChristmas ? '🎄 ' : ''}${escapeHtml(q.category || 'Arena')}</div>
        <div class="big-prompt" style="margin-bottom:18px;">${formatPromptHtml(q.prompt)}</div>
        <div class="choice-grid">
          ${q.options.map((opt, idx) => `
            <button type="button" class="choice-btn choice-${idx % 4} sd-t-opt" data-idx="${idx}">
              <span>${icons[idx % 4]}</span><span>${escapeHtml(opt)}</span>
            </button>
          `).join('')}
        </div>
        <div id="sd-t-res" style="margin-top:14px;"></div>
      </div>
    `;

    container.querySelector('#sd-t-exit').onclick = () => { cleanup(); ctx.rerenderHub(); };
    container.querySelectorAll('.sd-t-opt').forEach(btn => {
      btn.onclick = async () => {
        if (revealed) return;
        revealed = true;
        const ok = Number(btn.dataset.idx) === q.correctIdx;
        SFX[ok ? 'correct' : 'wrong']();
        container.querySelectorAll('.sd-t-opt').forEach((b, i) => {
          b.disabled = true;
          b.classList.add(i === q.correctIdx ? 'correct' : 'wrong');
        });
        if (ok && active) await ctx.awardPoints(active.id, 150, (active.streak || 0) + 1);
        const resEl = container.querySelector('#sd-t-res');
        resEl.innerHTML = `
          <div class="card-compact" style="border-color:${ok ? 'var(--emerald)' : 'var(--danger)'}; display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:12px;">
            <div>
              <strong>${ok ? `✅ +${Math.round(150 * ctx.multiplier)} pts!` : `❌ Answer: ${escapeHtml(q.correct)}`}</strong>
              <div style="color:var(--text-secondary); font-size:0.9rem; margin-top:4px;">${escapeHtml(q.explanation || '')}</div>
            </div>
            <button class="btn btn-primary" id="sd-t-next">Next →</button>
          </div>
        `;
        resEl.querySelector('#sd-t-next').onclick = () => {
          turnIdx++;
          advanceAfterRound(ok && active ? [active.id] : []);
        };
      };
    });
  }

  function renderSummary() {
    cleanup();
    SFX.fanfare();
    const ranked = ctx.getPlayers().sort((a, b) => b.score - a.score).slice(0, 5);
    container.innerHTML = `
      <div class="card" style="text-align:center; max-width:640px; margin:0 auto;">
        <span class="eyebrow">❄️ Showdown Complete!</span>
        <h2 style="margin:8px 0 16px;">Updated Christmas Cup Standings</h2>
        <div style="display:flex; flex-direction:column; gap:8px; margin-bottom:18px;">
          ${ranked.map((p, i) => `
            <div class="card-compact" style="display:flex; justify-content:space-between; font-weight:800;">
              <span>#${i + 1} ${escapeHtml(p.avatar)} ${escapeHtml(p.name)}</span>
              <span class="mono" style="color:var(--gold);">${p.score} pts</span>
            </div>
          `).join('')}
        </div>
        <div style="display:flex; gap:10px; justify-content:center;">
          <button class="btn btn-ice" id="sd-again">Play Again</button>
          <button class="btn btn-primary" id="sd-hub">Back to Hub →</button>
        </div>
      </div>
    `;
    container.querySelector('#sd-again').onclick = renderSetup;
    container.querySelector('#sd-hub').onclick = () => ctx.rerenderHub();
  }

  renderSetup();
}

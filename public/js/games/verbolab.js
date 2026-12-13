import { escapeHtml } from '../snow.js';
import { SFX } from '../audio.js';
import { getVerbsPool, getAllEligibleVerbs, shuffle } from '../pool.js';

const FORM_META = {
  base: { key: 'base', label: 'Infinitive', placeholder: 'e.g. write' },
  past: { key: 'past', label: 'Past Simple', placeholder: 'e.g. wrote' },
  participle: { key: 'participle', label: 'Past Participle', placeholder: 'e.g. written' },
  ing: { key: 'ing', label: 'Gerund (-ING)', placeholder: 'e.g. writing' },
  es: { key: 'es', label: 'Spanish Meaning', placeholder: 'e.g. escribir' }
};

function normVerb(val) {
  return String(val || '').toLowerCase().trim().replace(/^to\s+/i, '').replace(/\s+/g, ' ');
}

function matchesVerb(input, expected) {
  const cleanIn = normVerb(input);
  if (!cleanIn) return false;
  const stripAcc = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const accepted = new Set();
  String(expected || '').toLowerCase().split('/').map(s => s.trim()).filter(Boolean).forEach(part => {
    accepted.add(part);
    accepted.add(stripAcc(part));
    part.split(',').map(x => x.trim()).filter(Boolean).forEach(sub => {
      accepted.add(sub);
      accepted.add(stripAcc(sub));
    });
  });
  return accepted.has(cleanIn) || accepted.has(stripAcc(cleanIn));
}

function buildVerbDistractors(verb, askKey, allPool) {
  const correctVal = String(verb[askKey] || verb.past).trim();
  const normCorrect = correctVal.toLowerCase();
  const base = String(verb.base || '').toLowerCase().trim();
  const regularEd = base.endsWith('e')
    ? `${base}d`
    : (/[^aeiou]y$/.test(base) ? `${base.slice(0, -1)}ied` : `${base}ed`);

  const candidates = [];
  if (askKey === 'past') {
    candidates.push(verb.participle, regularEd, `${base}ing`, base, `${base}en`, `${verb.participle}ed`);
  } else if (askKey === 'participle') {
    candidates.push(verb.past, regularEd, `${base}ing`, base, `${base}ed`, `${verb.past}en`);
  } else if (askKey === 'ing') {
    candidates.push(`${base}ing`, `${base}eing`, verb.past, verb.participle, `${base}ed`, `${base}s`);
  }

  // Vowel swap decoys for same-verb realism (e.g. sang/sung/sing)
  const swapSource = String(verb.past || base).split('/')[0].trim();
  ['a', 'e', 'i', 'o', 'u'].forEach(v => {
    if (/[aeiou]/.test(swapSource)) {
      candidates.push(swapSource.replace(/[aeiou]/, v));
    }
  });

  const distractors = [];
  const seen = new Set([normCorrect]);
  for (const cand of candidates) {
    const c = String(cand || '').trim();
    if (!c) continue;
    const lc = c.toLowerCase();
    if (seen.has(lc)) continue;
    seen.add(lc);
    distractors.push(c);
    if (distractors.length >= 3) break;
  }

  if (distractors.length < 3) {
    for (const other of shuffle(allPool.filter(v => v.base !== verb.base))) {
      const val = String(other[askKey] || '').trim();
      if (val && !seen.has(val.toLowerCase())) {
        seen.add(val.toLowerCase());
        distractors.push(val);
      }
      if (distractors.length >= 3) break;
    }
  }
  return distractors.slice(0, 3);
}

export function mountVerboLab(container, ctx) {
  let quizType = 'choice'; // 'choice' | 'type2'
  let totalRounds = 10;
  let verbs = [];
  let allPool = [];
  let qIdx = 0;
  let turnIdx = 0;
  let timer = null;
  let timeLeft = 15;
  let revealed = false;
  let roundId = '';
  let currentQuestion = null;
  let ansMap = new Map();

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
    const eligibleCount = getAllEligibleVerbs(ctx.state.course, ctx.state.unitScope).length;
    container.innerHTML = `
      <div class="card" style="max-width:760px; margin:0 auto;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px;">
          <button class="btn btn-secondary btn-sm" id="vl-back">← Back to Hub</button>
          <span class="pill pill-gold">${eligibleCount} Active Irregular Verbs</span>
        </div>
        <span class="eyebrow">⚡ VerboLab · Polar Sprint</span>
        <h2 style="margin:6px 0 8px;">Irregular Verbs Challenge</h2>
        <p style="color:var(--text-secondary); margin-bottom:18px;">
          ${hasLivePhones()
            ? 'Students answer simultaneously on their phones for speed points & Gift Steal!'
            : 'Teams/students take turns at the whiteboard with UK pronunciation.'}
        </p>

        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(210px, 1fr)); gap:12px; margin-bottom:18px;">
          <div>
            <label style="display:block; font-size:0.8rem; font-weight:700; color:var(--text-secondary); margin-bottom:5px;">MODE</label>
            <select id="vl-type" class="ctrl">
              <option value="choice" selected>⚡ 4-Option Speed Quiz (Kahoot)</option>
              <option value="type2">⌨️ Type 2 Random Forms</option>
            </select>
          </div>
          <div>
            <label style="display:block; font-size:0.8rem; font-weight:700; color:var(--text-secondary); margin-bottom:5px;">NUMBER OF VERBS</label>
            <select id="vl-count" class="ctrl">
              <option value="8">8 Verbs</option>
              <option value="10" selected>10 Verbs</option>
              <option value="15">15 Verbs</option>
            </select>
          </div>
        </div>

        <button class="btn btn-primary btn-xl" id="vl-start" style="width:100%;">Start VerboLab →</button>
      </div>
    `;
    container.querySelector('#vl-back').onclick = () => ctx.rerenderHub();
    container.querySelector('#vl-start').onclick = () => {
      quizType = container.querySelector('#vl-type').value;
      totalRounds = Number(container.querySelector('#vl-count').value) || 10;
      allPool = getAllEligibleVerbs(ctx.state.course, ctx.state.unitScope);
      verbs = getVerbsPool(ctx.state.course, ctx.state.unitScope, totalRounds);
      qIdx = 0;
      turnIdx = 0;
      SFX.buzz();
      nextQuestion();
    };
  }

  function buildQuestion(verb) {
    const keys = ['base', 'past', 'participle', 'ing', 'es'];
    if (quizType === 'choice') {
      const askKey = shuffle(['past', 'participle', 'ing'])[0];
      const correctVal = String(verb[askKey] || verb.past);
      const distractors = buildVerbDistractors(verb, askKey, allPool);
      const options = shuffle([correctVal, ...distractors]);
      return {
        type: 'choice',
        verb,
        askKey,
        prompt: `What is the ${FORM_META[askKey].label} of "${verb.base}" (${verb.es})?`,
        options,
        correctIdx: options.indexOf(correctVal),
        correctVal,
        explanation: `${verb.base} — ${verb.past} — ${verb.participle} (${verb.es})`
      };
    }

    const givenKey = shuffle(['base', 'past', 'participle', 'es'])[0];
    const askKeys = shuffle(keys.filter(k => k !== givenKey)).slice(0, 2);
    return {
      type: 'type2',
      verb,
      givenKey,
      givenLabel: FORM_META[givenKey].label,
      givenValue: verb[givenKey],
      askFields: askKeys.map(k => FORM_META[k]),
      expected: {
        [askKeys[0]]: verb[askKeys[0]],
        [askKeys[1]]: verb[askKeys[1]]
      },
      explanation: `${verb.base} · ${verb.past} · ${verb.participle} · ${verb.ing} (${verb.es})`
    };
  }

  async function nextQuestion() {
    cleanup();
    if (qIdx >= verbs.length) {
      renderSummary();
      return;
    }
    ansMap = new Map();
    revealed = false;
    roundId = `vl_${Date.now()}_${qIdx}`;
    const verb = verbs[qIdx];
    currentQuestion = buildQuestion(verb);

    const isLive = hasLivePhones();
    const maxTime = quizType === 'choice' ? 15 : 25;
    timeLeft = maxTime;

    if (isLive) {
      await ctx.syncMeta({
        phase: 'playing',
        gameId: 'verbolab',
        roundId,
        roundData: {
          type: currentQuestion.type,
          badge: `VerboLab · ${qIdx + 1}/${verbs.length}`,
          progress: `${qIdx + 1}/${verbs.length}`,
          prompt: currentQuestion.prompt || `Given ${currentQuestion.givenLabel}: ${currentQuestion.givenValue}`,
          options: currentQuestion.options,
          givenLabel: currentQuestion.givenLabel,
          givenValue: currentQuestion.givenValue,
          hint: `Verb meaning: ${verb.def || ''}`,
          askFields: currentQuestion.askFields,
          reveal: false
        }
      });

      ctx.onAnswers((answers, _players, meta) => {
        if (revealed || (meta && meta.roundId && meta.roundId !== roundId)) return;
        for (const a of answers) ansMap.set(a.playerId, a);
        const cntEl = container.querySelector('#vl-ans-cnt');
        const totalPlayers = ctx.getPlayers().length;
        if (cntEl) cntEl.textContent = `${ansMap.size} / ${totalPlayers} answered`;
        if (totalPlayers > 0 && ansMap.size >= totalPlayers) {
          revealLiveRound();
        }
      });

      renderLiveBoard(maxTime);
      timer = setInterval(() => {
        timeLeft--;
        const tEl = container.querySelector('#vl-timer');
        const fill = container.querySelector('#vl-tfill');
        if (tEl) tEl.textContent = `${Math.max(0, timeLeft)}s`;
        if (fill) fill.style.width = `${Math.max(0, (timeLeft / maxTime) * 100)}%`;
        if (timeLeft <= 0) revealLiveRound();
      }, 1000);
    } else {
      renderTurnBoard(ctx.state.mode === 'live');
    }
  }

  function renderLiveBoard(maxTime) {
    const q = currentQuestion;
    const totalPlayers = ctx.getPlayers().length;
    const icons = ['❄️', '⭐', '🎄', '🔔'];
    container.innerHTML = `
      <div class="card">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; margin-bottom:10px;">
          <button class="btn btn-secondary btn-sm" id="vl-exit">← Hub</button>
          <span class="pill pill-gold">Verb ${qIdx + 1} / ${verbs.length}${ctx.multiplier > 1 ? ` · x${ctx.multiplier} CUP` : ''}</span>
          <div style="display:flex; gap:8px; align-items:center;">
            <span class="pill" id="vl-ans-cnt">${ansMap.size} / ${totalPlayers} answered</span>
            <span class="pill pill-crimson mono" id="vl-timer" style="font-size:1.1rem;">${timeLeft}s</span>
          </div>
        </div>
        <div class="timer-bar" style="margin-bottom:16px;"><div class="timer-fill" id="vl-tfill" style="width:${(timeLeft / maxTime) * 100}%;"></div></div>

        <div style="display:flex; align-items:center; justify-content:space-between; gap:12px; margin-bottom:16px;">
          <h2 class="big-prompt">${q.type === 'choice'
            ? escapeHtml(q.prompt)
            : `Given ${escapeHtml(q.givenLabel)}: <span style="color:var(--gold);">${escapeHtml(q.givenValue)}</span>`}</h2>
          <button class="btn btn-ice btn-sm" id="vl-speak">🔊 UK</button>
        </div>

        ${q.type === 'choice' ? `
          <div class="choice-grid">
            ${q.options.map((opt, idx) => `
              <div class="choice-btn choice-${idx % 4}" style="cursor:default;">
                <span>${icons[idx % 4]}</span><span>${escapeHtml(opt)}</span>
              </div>
            `).join('')}
          </div>
        ` : `
          <div class="card-compact" style="text-align:center; padding:20px;">
            <div style="font-size:1.15rem; font-weight:700;">Students are typing: ${q.askFields.map(f => `<span class="pill">${escapeHtml(f.label)}</span>`).join(' + ')}</div>
          </div>
        `}

        <div id="vl-reveal-slot" style="margin-top:16px; text-align:right;">
          <button class="btn btn-primary" id="vl-reveal-now">Reveal Answer →</button>
        </div>
      </div>
    `;
    container.querySelector('#vl-exit').onclick = () => { cleanup(); ctx.rerenderHub(); };
    container.querySelector('#vl-speak').onclick = () => SFX.speakUK(`${q.verb.base}, ${q.verb.past}, ${q.verb.participle}`);
    container.querySelector('#vl-reveal-now').onclick = () => revealLiveRound();
  }

  async function revealLiveRound() {
    if (revealed) return;
    revealed = true;
    cleanup();
    const q = currentQuestion;
    const winners = [];
    const nextScores = { ...ctx.state.scores };
    const nextStreaks = { ...ctx.state.streaks };
    const counts = [0, 0, 0, 0];

    for (const p of ctx.getPlayers()) {
      const sub = ansMap.get(p.id);
      let ok = false;
      if (sub) {
        if (q.type === 'choice') {
          const idx = Number(sub.value);
          if (idx >= 0 && idx < 4) counts[idx]++;
          ok = idx === q.correctIdx;
        } else if (sub.value && typeof sub.value === 'object') {
          ok = q.askFields.every(f => matchesVerb(sub.value[f.key], q.expected[f.key]));
        }
      }
      if (ok) {
        const streak = Number(nextStreaks[p.id] || 0) + 1;
        nextStreaks[p.id] = streak;
        const speedPts = 140 + Math.max(0, timeLeft * 6) + Math.min(80, streak * 20);
        nextScores[p.id] = (nextScores[p.id] || 0) + Math.round(speedPts * ctx.multiplier);
        winners.push(p.id);
      } else {
        nextStreaks[p.id] = 0;
      }
    }

    SFX[winners.length ? 'correct' : 'wrong']();
    SFX.speakUK(`${q.verb.base}, ${q.verb.past}, ${q.verb.participle}`);

    await ctx.syncMeta({
      scores: nextScores,
      streaks: nextStreaks,
      roundData: {
        type: q.type,
        badge: `VerboLab · ${qIdx + 1}/${verbs.length}`,
        prompt: q.prompt || `Given ${q.givenLabel}: ${q.givenValue}`,
        options: q.options,
        correctIdx: q.correctIdx,
        askFields: q.askFields,
        expected: q.expected,
        explanation: q.explanation,
        reveal: true
      }
    });

    if (q.type === 'choice') {
      const icons = ['❄️', '⭐', '🎄', '🔔'];
      container.querySelectorAll('.choice-btn').forEach((el, idx) => {
        el.classList.add(idx === q.correctIdx ? 'correct' : 'wrong');
        el.innerHTML = `<span>${icons[idx % 4]}</span><span style="flex:1;">${escapeHtml(q.options[idx])}</span><span class="pill mono">${counts[idx]}</span>`;
      });
    }

    const slot = container.querySelector('#vl-reveal-slot');
    if (slot) {
      slot.style.textAlign = 'left';
      slot.innerHTML = `
        <div class="card-compact" style="border-color:var(--emerald); display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:12px;">
          <div>
            <div style="font-weight:800; color:var(--gold); font-size:1.15rem;">✅ ${escapeHtml(q.explanation)}</div>
            <div style="color:var(--text-secondary); font-size:0.9rem;">${winners.length} student(s) got it right!</div>
          </div>
          <button class="btn btn-primary btn-lg" id="vl-next">Next Verb →</button>
        </div>
      `;
      slot.querySelector('#vl-next').onclick = () => advanceAfterRound(winners);
    }
  }

  function advanceAfterRound(winners) {
    qIdx++;
    if (ctx.state.giftStealEnabled && winners.length && qIdx < verbs.length && qIdx % 3 === 0) {
      ctx.openGiftSteal(winners, nextQuestion);
    } else {
      nextQuestion();
    }
  }

  function renderTurnBoard(noPhonesNotice = false) {
    const players = ctx.getPlayers();
    const active = players[turnIdx % Math.max(1, players.length)];
    const q = currentQuestion;
    const icons = ['❄️', '⭐', '🎄', '🔔'];

    container.innerHTML = `
      <div class="card">
        <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:8px; margin-bottom:14px;">
          <button class="btn btn-secondary btn-sm" id="vl-t-exit">← Hub</button>
          <span class="pill pill-gold">${active ? `${escapeHtml(active.avatar)} ${escapeHtml(active.name)}’s Turn` : 'Practice'}</span>
          <div style="display:flex; gap:6px; align-items:center;">
            ${noPhonesNotice ? '<span class="pill" style="font-size:0.75rem;">0 phones · Board Play</span>' : ''}
            <span class="pill mono">${qIdx + 1} / ${verbs.length}</span>
          </div>
        </div>

        <div style="display:flex; justify-content:space-between; align-items:center; gap:12px; margin-bottom:16px;">
          <h2 class="big-prompt">${q.type === 'choice'
            ? escapeHtml(q.prompt)
            : `Given ${escapeHtml(q.givenLabel)}: <span style="color:var(--gold);">${escapeHtml(q.givenValue)}</span>`}</h2>
          <button class="btn btn-ice btn-sm" id="vl-t-speak">🔊 UK</button>
        </div>

        ${q.type === 'choice' ? `
          <div class="choice-grid">
            ${q.options.map((opt, idx) => `
              <button type="button" class="choice-btn choice-${idx % 4} vl-t-opt" data-idx="${idx}">
                <span>${icons[idx % 4]}</span><span>${escapeHtml(opt)}</span>
              </button>
            `).join('')}
          </div>
        ` : `
          <div class="form-row-2" style="margin-bottom:12px;">
            ${q.askFields.map(f => `
              <div>
                <label style="display:block; font-size:0.82rem; font-weight:700; color:var(--text-secondary); margin-bottom:4px;">${escapeHtml(f.label)}</label>
                <input class="ctrl vl-t-in" data-key="${escapeHtml(f.key)}" placeholder="${escapeHtml(f.placeholder)}" autocomplete="off" />
              </div>
            `).join('')}
          </div>
          <button class="btn btn-primary btn-lg" id="vl-t-check">Check Answer →</button>
        `}
        <div id="vl-t-res" style="margin-top:14px;"></div>
      </div>
    `;

    container.querySelector('#vl-t-exit').onclick = () => { cleanup(); ctx.rerenderHub(); };
    container.querySelector('#vl-t-speak').onclick = () => SFX.speakUK(`${q.verb.base}, ${q.verb.past}, ${q.verb.participle}`);

    const finishTurn = async (ok) => {
      if (revealed) return;
      revealed = true;
      SFX[ok ? 'correct' : 'wrong']();
      SFX.speakUK(`${q.verb.base}, ${q.verb.past}, ${q.verb.participle}`);
      if (ok && active) {
        await ctx.awardPoints(active.id, 150, (active.streak || 0) + 1);
      }
      const resEl = container.querySelector('#vl-t-res');
      resEl.innerHTML = `
        <div class="card-compact" style="border-color:${ok ? 'var(--emerald)' : 'var(--danger)'}; display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:12px;">
          <div>
            <strong>${ok ? `✅ +${Math.round(150 * ctx.multiplier)} pts!` : '❌ Not quite!'}</strong>
            <div style="color:var(--gold); font-weight:700;">${escapeHtml(q.explanation)}</div>
          </div>
          <button class="btn btn-primary" id="vl-t-next">Next Verb →</button>
        </div>
      `;
      resEl.querySelector('#vl-t-next').onclick = () => {
        turnIdx++;
        advanceAfterRound(ok && active ? [active.id] : []);
      };
    };

    container.querySelectorAll('.vl-t-opt').forEach(btn => {
      btn.onclick = () => {
        const ok = Number(btn.dataset.idx) === q.correctIdx;
        container.querySelectorAll('.vl-t-opt').forEach((b, idx) => {
          b.disabled = true;
          if (idx === q.correctIdx) b.classList.add('correct');
          else b.classList.add('wrong');
        });
        finishTurn(ok);
      };
    });

    const checkBtn = container.querySelector('#vl-t-check');
    if (checkBtn) {
      const submitType2 = () => {
        const inputs = Array.from(container.querySelectorAll('.vl-t-in'));
        const ok = inputs.every(inp => matchesVerb(inp.value, q.expected[inp.dataset.key]));
        inputs.forEach(inp => { inp.disabled = true; });
        checkBtn.disabled = true;
        finishTurn(ok);
      };
      checkBtn.onclick = submitType2;
      const inputs = Array.from(container.querySelectorAll('.vl-t-in'));
      if (inputs[0]) setTimeout(() => inputs[0].focus(), 50);
      inputs.forEach(inp => {
        inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); submitType2(); } };
      });
    }
  }

  function renderSummary() {
    cleanup();
    SFX.fanfare();
    const ranked = ctx.getPlayers().sort((a, b) => b.score - a.score).slice(0, 5);
    container.innerHTML = `
      <div class="card" style="text-align:center; max-width:640px; margin:0 auto;">
        <span class="eyebrow">⚡ VerboLab Complete!</span>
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
          <button class="btn btn-ice" id="vl-again">Play Again</button>
          <button class="btn btn-primary" id="vl-hub">Back to Hub →</button>
        </div>
      </div>
    `;
    container.querySelector('#vl-again').onclick = renderSetup;
    container.querySelector('#vl-hub').onclick = () => ctx.rerenderHub();
  }

  renderSetup();
}

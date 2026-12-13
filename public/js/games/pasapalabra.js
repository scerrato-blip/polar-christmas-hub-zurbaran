import { escapeHtml } from '../snow.js';
import { SFX } from '../audio.js';
import { buildRoscoSet, getPasapalabraMinis } from '../pool.js';

function normAns(s) {
  return String(s || '')
    .toLowerCase()
    .trim()
    .replace(/^(a |an |the |to )/i, '')
    .replace(/[^a-z0-9-]/g, '');
}

function renderRoscoSvg(rosco, activeIdx) {
  const cx = 200;
  const cy = 200;
  const r = 166;
  const nodes = rosco.map((item, i) => {
    const angle = ((i / rosco.length) * Math.PI * 2) - Math.PI / 2;
    const x = cx + r * Math.cos(angle);
    const y = cy + r * Math.sin(angle);
    let fill = '#0ea5e9';
    let stroke = '#bae6fd';
    if (item.status === 'correct') { fill = '#10b981'; stroke = '#a7f3d0'; }
    else if (item.status === 'wrong') { fill = '#e11d48'; stroke = '#fecdd3'; }
    else if (item.status === 'passed') { fill = '#f59e0b'; stroke = '#fde68a'; }
    const isCurrent = i === activeIdx;
    const clickable = item.status === 'pending' || item.status === 'passed';
    return `
      <g class="rosco-node" data-ridx="${i}" style="cursor:${clickable ? 'pointer' : 'default'};">
        <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${isCurrent ? 17 : 13.5}" fill="${fill}" stroke="${isCurrent ? '#fcd34d' : stroke}" stroke-width="${isCurrent ? 3.5 : 1.5}" />
        <text x="${x.toFixed(1)}" y="${(y + 4.5).toFixed(1)}" text-anchor="middle" fill="#fff" font-size="${isCurrent ? 13 : 11}" font-weight="800" font-family="Outfit, sans-serif">${item.letter}</text>
      </g>
    `;
  }).join('');

  return `<svg viewBox="0 0 400 400" style="width:100%; height:100%; display:block;">${nodes}</svg>`;
}

export function mountPasapalabra(container, ctx) {
  let submode = 'turn'; // 'mass' | 'buzzer' | 'turn'
  let warmupType = 'none'; // 'none' | 'lapista'
  let rosco = [];
  let activeIdx = 0;
  let teamIdx = 0;
  let roundId = '';
  let timer = null;
  let timeLeft = 18;
  let buzzedPlayer = null;
  let massAnswers = new Map();
  let revealed = false;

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
      <div class="card" style="max-width:760px; margin:0 auto;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px;">
          <button class="btn btn-secondary btn-sm" id="pp-back">← Back to Hub</button>
          <span class="pill pill-gold">26-Letter Polar Rosco A–Z</span>
        </div>
        <span class="eyebrow">🔤 Pasapalabra · Christmas Edition</span>
        <h2 style="margin:6px 0 8px;">Configure Polar Rosco</h2>
        <p style="color:var(--text-secondary); margin-bottom:18px;">
          ${isLive
            ? 'Choose whether every student types each letter on their phone (Mass Rosco) or races to hit the Buzzer!'
            : 'Teams take turns answering around the 26-letter wheel on the classroom board.'}
        </p>

        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:12px; margin-bottom:18px;">
          ${isLive ? `
            <div>
              <label style="display:block; font-size:0.8rem; font-weight:700; color:var(--text-secondary); margin-bottom:5px;">MOBILE INTERACTION</label>
              <select id="pp-sub" class="ctrl">
                <option value="mass" selected>⌨️ Mass Rosco (All Type on Phone)</option>
                <option value="buzzer">🔔 Buzzer Rosco (Fastest Finger)</option>
              </select>
            </div>
          ` : ''}
          <div>
            <label style="display:block; font-size:0.8rem; font-weight:700; color:var(--text-secondary); margin-bottom:5px;">WARM-UP ROUND</label>
            <select id="pp-warm" class="ctrl">
              <option value="none" selected>⚡ Straight to Final Rosco A–Z</option>
              <option value="lapista">🎵 Five Clues (La Pista) Warm-Up First</option>
            </select>
          </div>
        </div>

        <button class="btn btn-primary btn-xl" id="pp-start" style="width:100%;">Start Pasapalabra →</button>
      </div>
    `;

    container.querySelector('#pp-back').onclick = () => ctx.rerenderHub();
    container.querySelector('#pp-start').onclick = () => {
      if (isLive) submode = container.querySelector('#pp-sub')?.value || 'mass';
      else submode = 'turn';
      warmupType = container.querySelector('#pp-warm').value;
      rosco = buildRoscoSet(ctx.state.course, ctx.state.unitScope, ctx.state.includeChristmas);
      activeIdx = 0;
      teamIdx = 0;
      SFX.buzz();
      if (warmupType === 'lapista') startLaPistaWarmup();
      else startRoscoLetter();
    };
  }

  function startLaPistaWarmup() {
    const minis = getPasapalabraMinis(ctx.state.course, ctx.state.unitScope);
    const challenge = minis.laPista[Math.floor(Math.random() * Math.max(1, minis.laPista.length))];
    if (!challenge) { startRoscoLetter(); return; }
    let clueStep = 1;
    const renderWarm = () => {
      const players = ctx.getPlayers();
      container.innerHTML = `
        <div class="card" style="max-width:760px; margin:0 auto;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
            <button class="btn btn-secondary btn-sm" id="lp-skip">Skip to Rosco →</button>
            <span class="pill pill-gold">Warm-Up · Five Clues (${clueStep}/5)</span>
          </div>
          <h2>Guess the Secret Concept for Bonus Cup Points!</h2>
          <div style="display:flex; flex-direction:column; gap:8px; margin:16px 0;">
            ${challenge.clues.slice(0, clueStep).map((c, i) => `
              <div class="card-compact"><strong>Clue ${i + 1}:</strong> ${escapeHtml(c)}</div>
            `).join('')}
          </div>
          <div style="display:flex; gap:10px; flex-wrap:wrap;">
            ${clueStep < 5 ? `<button class="btn btn-ice" id="lp-more">Reveal Clue ${clueStep + 1} + 🔊</button>` : ''}
            <button class="btn btn-gold" id="lp-reveal">Reveal Answer</button>
          </div>
          <div id="lp-ans" style="margin-top:14px;"></div>
        </div>
      `;
      SFX.speakUK(challenge.clues[clueStep - 1]);
      container.querySelector('#lp-skip').onclick = startRoscoLetter;
      const moreBtn = container.querySelector('#lp-more');
      if (moreBtn) moreBtn.onclick = () => { clueStep++; renderWarm(); };
      container.querySelector('#lp-reveal').onclick = () => {
        SFX.correct();
        SFX.speakUK(challenge.answer);
        container.querySelector('#lp-ans').innerHTML = `
          <div class="card-compact" style="border-color:var(--emerald);">
            <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:10px; margin-bottom:10px;">
              <strong style="font-size:1.3rem; color:var(--gold);">✅ ${escapeHtml(challenge.answer)}</strong>
              <button class="btn btn-primary" id="lp-go">Launch Final Rosco A–Z →</button>
            </div>
            ${players.length ? `
              <div style="font-size:0.8rem; color:var(--text-secondary); margin-bottom:6px;">Award +200 bonus pts to winner (optional):</div>
              <div class="players-wrap">
                ${players.slice(0, 8).map(p => `<button type="button" class="btn btn-secondary btn-sm lp-award" data-id="${escapeHtml(p.id)}">+200 ${escapeHtml(p.avatar)} ${escapeHtml(p.name)}</button>`).join('')}
              </div>
            ` : ''}
          </div>
        `;
        container.querySelectorAll('.lp-award').forEach(b => {
          b.onclick = async () => {
            await ctx.awardPoints(b.dataset.id, 200);
            b.disabled = true;
            b.textContent = '✓ +200';
          };
        });
        container.querySelector('#lp-go').onclick = startRoscoLetter;
      };
    };
    renderWarm();
  }

  function findNextPending(fromIdx) {
    for (let offset = 0; offset < rosco.length; offset++) {
      const idx = (fromIdx + offset) % rosco.length;
      if (rosco[idx].status === 'pending' || rosco[idx].status === 'passed') {
        return idx;
      }
    }
    return -1;
  }

  async function startRoscoLetter() {
    cleanup();
    const next = findNextPending(activeIdx);
    if (next < 0) {
      renderSummary();
      return;
    }
    activeIdx = next;
    const item = rosco[activeIdx];
    buzzedPlayer = null;
    massAnswers = new Map();
    revealed = false;
    timeLeft = 18;
    roundId = `pp_${Date.now()}_${activeIdx}`;

    const isLive = hasLivePhones();
    if (!isLive) submode = 'turn';

    const players = ctx.getPlayers();
    const activeTeam = players[teamIdx % Math.max(1, players.length)];

    if (isLive) {
      await ctx.syncMeta({
        phase: 'playing',
        gameId: 'pasapalabra',
        roundId,
        roundData: {
          submode,
          letter: item.letter,
          clue: `${item.type === 'contains' ? 'Contains' : 'Starts with'} ${item.letter}: ${item.clue}`,
          activeTeamName: activeTeam ? activeTeam.name : 'Class',
          reveal: false
        }
      });

      ctx.onAnswers((answers, _p, meta) => {
        if (revealed || (meta && meta.roundId && meta.roundId !== roundId)) return;
        if (submode === 'mass') {
          for (const a of answers) massAnswers.set(a.playerId, a);
          const cnt = container.querySelector('#pp-mass-cnt');
          if (cnt) cnt.textContent = `${massAnswers.size} / ${players.length} answered`;
          if (players.length > 0 && massAnswers.size >= players.length) revealMassLetter();
        } else if (submode === 'buzzer' && !buzzedPlayer) {
          const first = answers.find(a => a.type === 'buzz');
          if (first) {
            buzzedPlayer = first;
            SFX.buzz();
            const bzEl = container.querySelector('#pp-buzz-slot');
            if (bzEl) {
              bzEl.innerHTML = `<div class="pill pill-gold" style="font-size:1.1rem;">🔔 ${escapeHtml(first.avatar || '')} ${escapeHtml(first.name)} BUZZED FIRST!</div>`;
            }
          }
        }
      });
    }

    renderRoscoBoard(item, activeTeam);

    if (isLive && submode === 'mass') {
      timer = setInterval(() => {
        timeLeft--;
        const tEl = container.querySelector('#pp-timer');
        if (tEl) tEl.textContent = `${Math.max(0, timeLeft)}s`;
        if (timeLeft <= 0) revealMassLetter();
      }, 1000);
    }
  }

  function renderRoscoBoard(item, activeTeam) {
    const okCount = rosco.filter(x => x.status === 'correct').length;
    const badCount = rosco.filter(x => x.status === 'wrong').length;
    const players = ctx.getPlayers();

    container.innerHTML = `
      <div class="stage-grid">
        <div class="card">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
            <button class="btn btn-secondary btn-sm" id="pp-exit">← Hub</button>
            <div style="display:flex; gap:8px;">
              <span class="pill" style="color:#6ee7b7;">✓ ${okCount}</span>
              <span class="pill pill-crimson">✗ ${badCount}</span>
            </div>
            ${submode === 'mass'
              ? `<span class="pill pill-crimson mono" id="pp-timer">${timeLeft}s</span>`
              : `<span class="pill pill-gold">${activeTeam ? `${escapeHtml(activeTeam.avatar)} ${escapeHtml(activeTeam.name)}` : 'Rosco'}</span>`}
          </div>

          <div class="rosco-wrap">
            ${renderRoscoSvg(rosco, activeIdx)}
            <div class="rosco-center">
              <div class="mono" style="font-size:2.4rem; font-weight:900; color:var(--gold);">${item.letter}</div>
              <div style="font-size:0.75rem; font-weight:800; color:var(--aurora); text-transform:uppercase;">
                ${item.type === 'contains' ? `Contains ${item.letter}` : `Starts with ${item.letter}`}
                ${item.isChristmas ? ' · 🎄' : ''}
              </div>
              <button class="btn btn-ice btn-sm" id="pp-speak" style="margin-top:8px;">🔊 Read Clue</button>
            </div>
          </div>
        </div>

        <div class="card" style="display:flex; flex-direction:column; gap:14px;">
          <span class="eyebrow">${submode === 'mass' ? '⌨️ Mass Mobile Rosco' : submode === 'buzzer' ? '🔔 Buzzer Rosco' : '🖥️ Team Turn Rosco'}</span>
          <h2 style="font-size:1.35rem; line-height:1.35;">${escapeHtml(item.clue)}</h2>

          ${submode === 'mass' ? `
            <div class="pill" id="pp-mass-cnt">${massAnswers.size} / ${players.length} answered</div>
            <div id="pp-reveal-box">
              <button class="btn btn-primary btn-lg" id="pp-mass-rev" style="width:100%;">Reveal Answer &amp; Score →</button>
            </div>
          ` : `
            <div id="pp-buzz-slot">
              ${submode === 'buzzer' ? '<div class="card-compact" style="color:var(--text-secondary);">Waiting for someone to hit 🔔 BUZZ on their phone...</div>' : ''}
            </div>

            ${submode === 'turn' ? `
              <div style="display:flex; gap:8px;">
                <input id="pp-turn-in" class="ctrl" placeholder="Type answer or judge aloud..." autocomplete="off" />
                <button class="btn btn-ice" id="pp-turn-check">Check</button>
              </div>
            ` : ''}

            <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:8px;" id="pp-judge-row">
              <button class="btn btn-ice" id="pp-mark-ok">✓ Correct</button>
              <button class="btn btn-gold" id="pp-mark-pass">↻ Pass</button>
              <button class="btn btn-primary" id="pp-mark-bad">✗ Wrong</button>
            </div>
            <div id="pp-turn-feedback"></div>
            <div class="card-compact" style="font-size:0.85rem; color:var(--text-muted);">
              Teacher Peek (Answer): <strong style="filter:blur(4px); cursor:pointer;" title="Click to unblur" onclick="this.style.filter='none'">${escapeHtml(item.answer)}</strong>
            </div>
          `}
        </div>
      </div>
    `;

    container.querySelector('#pp-exit').onclick = () => { cleanup(); ctx.rerenderHub(); };
    container.querySelector('#pp-speak').onclick = () => SFX.speakUK(item.clue);

    container.querySelectorAll('.rosco-node').forEach(node => {
      node.onclick = () => {
        const idx = Number(node.dataset.ridx);
        const st = rosco[idx]?.status;
        if (st === 'pending' || st === 'passed') {
          activeIdx = idx;
          startRoscoLetter();
        }
      };
    });

    if (submode === 'mass') {
      container.querySelector('#pp-mass-rev').onclick = () => revealMassLetter();
    } else {
      const judge = async (status) => {
        if (revealed) return;
        revealed = true;
        item.status = status;
        const targetId = buzzedPlayer?.playerId || activeTeam?.id;

        if (status === 'correct') {
          SFX.correct();
          if (targetId) await ctx.awardPoints(targetId, 160);
          activeIdx = (activeIdx + 1) % rosco.length;
          startRoscoLetter();
          return;
        }
        if (status === 'passed') {
          SFX.tick();
          teamIdx++;
          activeIdx = (activeIdx + 1) % rosco.length;
          startRoscoLetter();
          return;
        }

        // Wrong: show the actual answer before moving on!
        SFX.wrong();
        SFX.speakUK(item.answer);
        teamIdx++;
        container.querySelectorAll('#pp-judge-row button, #pp-turn-in, #pp-turn-check').forEach(el => { el.disabled = true; });
        const fb = container.querySelector('#pp-turn-feedback');
        if (fb) {
          fb.innerHTML = `
            <div class="card-compact" style="border-color:var(--danger); display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:10px;">
              <div>❌ Answer was: <strong style="color:var(--gold); font-size:1.1rem;">${escapeHtml(item.answer)}</strong></div>
              <button class="btn btn-primary btn-sm" id="pp-wrong-next">Next Letter →</button>
            </div>
          `;
          fb.querySelector('#pp-wrong-next').onclick = () => {
            activeIdx = (activeIdx + 1) % rosco.length;
            startRoscoLetter();
          };
        } else {
          activeIdx = (activeIdx + 1) % rosco.length;
          startRoscoLetter();
        }
      };

      container.querySelector('#pp-mark-ok').onclick = () => judge('correct');
      container.querySelector('#pp-mark-pass').onclick = () => judge('passed');
      container.querySelector('#pp-mark-bad').onclick = () => judge('wrong');

      const tCheck = container.querySelector('#pp-turn-check');
      const tInput = container.querySelector('#pp-turn-in');
      if (tCheck && tInput) {
        const submitTyped = () => {
          const val = tInput.value;
          if (!val.trim()) return;
          const ok = normAns(val) === normAns(item.answer);
          judge(ok ? 'correct' : 'wrong');
        };
        tCheck.onclick = submitTyped;
        tInput.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); submitTyped(); } };
      }
    }
  }

  async function revealMassLetter() {
    if (revealed) return;
    revealed = true;
    cleanup();
    const item = rosco[activeIdx];
    const targetNorm = normAns(item.answer);
    const winners = [];
    const nextScores = { ...ctx.state.scores };

    for (const p of ctx.getPlayers()) {
      const sub = massAnswers.get(p.id);
      if (sub && normAns(sub.value) === targetNorm) {
        nextScores[p.id] = (nextScores[p.id] || 0) + Math.round(180 * ctx.multiplier);
        winners.push(p.id);
      }
    }

    item.status = winners.length ? 'correct' : 'wrong';
    SFX[winners.length ? 'correct' : 'wrong']();
    SFX.speakUK(item.answer);

    await ctx.syncMeta({
      scores: nextScores,
      roundData: {
        submode,
        letter: item.letter,
        clue: item.clue,
        correctAnswer: item.answer,
        reveal: true
      }
    });

    const box = container.querySelector('#pp-reveal-box');
    if (box) {
      box.innerHTML = `
        <div class="card-compact" style="border-color:var(--emerald); margin-bottom:10px;">
          <div style="font-size:1.3rem; font-weight:900; color:var(--gold);">✅ ${escapeHtml(item.answer)}</div>
          <div style="color:var(--text-secondary); font-size:0.88rem;">${winners.length} student(s) solved ${item.letter}!</div>
        </div>
        <button class="btn btn-primary btn-lg" id="pp-mass-next" style="width:100%;">Next Letter →</button>
      `;
      box.querySelector('#pp-mass-next').onclick = () => {
        activeIdx = (activeIdx + 1) % rosco.length;
        startRoscoLetter();
      };
    }
  }

  function renderSummary() {
    cleanup();
    SFX.fanfare();
    const okCount = rosco.filter(x => x.status === 'correct').length;
    const ranked = ctx.getPlayers().sort((a, b) => b.score - a.score).slice(0, 5);
    container.innerHTML = `
      <div class="card" style="text-align:center; max-width:640px; margin:0 auto;">
        <span class="eyebrow">🔤 Polar Rosco Finished!</span>
        <h2 style="margin:8px 0;">${okCount} / 26 Letters Solved</h2>
        <div style="display:flex; flex-direction:column; gap:8px; margin:16px 0;">
          ${ranked.map((p, i) => `
            <div class="card-compact" style="display:flex; justify-content:space-between; font-weight:800;">
              <span>#${i + 1} ${escapeHtml(p.avatar)} ${escapeHtml(p.name)}</span>
              <span class="mono" style="color:var(--gold);">${p.score} pts</span>
            </div>
          `).join('')}
        </div>
        <div style="display:flex; gap:10px; justify-content:center;">
          <button class="btn btn-ice" id="pp-again">New Rosco</button>
          <button class="btn btn-primary" id="pp-hub">Back to Hub →</button>
        </div>
      </div>
    `;
    container.querySelector('#pp-again').onclick = renderSetup;
    container.querySelector('#pp-hub').onclick = () => ctx.rerenderHub();
  }

  renderSetup();
}

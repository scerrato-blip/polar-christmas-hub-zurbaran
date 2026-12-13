import { escapeHtml } from '../snow.js';
import { SFX } from '../audio.js';
import { getShowdownPool, shuffle } from '../pool.js';
import { renderInstructionsBox, wireInstructionsBox } from './instructions.js';

export function mountGrinchBoss(container, ctx, onDone) {
  const isLive = typeof ctx.hasLivePhones === 'function'
    ? ctx.hasLivePhones()
    : (ctx.state.mode === 'live' && ctx.getPlayers().length > 0);

  const rawPool = getShowdownPool(ctx.state.course, ctx.state.unitScope, true, 16, 'ALL');
  const questions = rawPool.map(q => {
    const opts = shuffle([q.correct, ...(q.distractors || []).slice(0, 3)]);
    return {
      prompt: q.prompt,
      options: opts,
      correctIdx: opts.indexOf(q.correct)
    };
  });

  function startLiveBattle() {
    const players = ctx.getPlayers();
    const target = Math.max(8, players.length * 3);
    let timeLeft = 28;
    let shield = 0;
    let ended = false;
    const hitMap = new Map();
    const roundId = `grinch_${Date.now()}`;
    let timer = null;

    const cleanupLive = () => {
      clearInterval(timer);
      timer = null;
      if (typeof ctx.onAnswers === 'function') ctx.onAnswers(null);
    };
    ctx.setCleanup(cleanupLive);

    ctx.syncMeta({
      phase: 'grinch',
      gameId: 'grinch',
      roundId,
      grinch: { shield: 0, target },
      roundData: { questions, timeLeft }
    });

    const render = () => {
      const pct = Math.min(100, Math.round((shield / target) * 100));
      container.innerHTML = `
        <div class="card grinch-stage" style="text-align:center;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
            <button class="btn btn-secondary btn-sm" id="gr-exit">← Back to Hub</button>
            <span class="eyebrow" style="color:#86efac;">😈 EMERGENCY CO-OP BOSS!</span>
            <span class="pill mono" id="gr-timer" style="font-size:1.2rem;">${timeLeft}s</span>
          </div>
          <div style="font-size:3.5rem;">😈🎄</div>
          <h2>Stop The Grinch From Stealing Class Points!</h2>
          <p style="color:#dcfce7; max-width:600px; margin:6px auto 16px;">
            Answer fast on your phones! Reach <strong>${target}</strong> class hits before time runs out to win <strong>+300 pts for EVERYONE</strong>!
          </p>
          <div class="shield-bar" style="max-width:680px; margin:0 auto;">
            <div class="shield-fill" id="gr-fill" style="width:${pct}%;"></div>
          </div>
          <div class="mono" id="gr-count" style="margin-top:10px; font-size:1.4rem; font-weight:900; color:var(--gold);">${shield} / ${target} HITS</div>
          <div id="gr-result" style="margin-top:18px;"></div>
        </div>
      `;
      container.querySelector('#gr-exit').onclick = () => { cleanupLive(); onDone(); };
    };

    const finishBoss = async (won) => {
      if (ended) return;
      ended = true;
      cleanupLive();
      const nextScores = { ...ctx.state.scores };
      if (won) {
        SFX.fanfare();
        ctx.getPlayers().forEach(p => { nextScores[p.id] = (nextScores[p.id] || 0) + 300; });
      } else {
        SFX.wrong();
      }
      await ctx.setScores(nextScores, null, { phase: 'hub', gameId: null, grinch: null });
      const resEl = container.querySelector('#gr-result');
      if (resEl) {
        resEl.innerHTML = `
          <div class="card-compact" style="max-width:500px; margin:0 auto; border-color:${won ? '#86efac' : 'var(--danger)'};">
            <h2>${won ? '🎉 GRINCH DEFEATED! +300 PTS FOR ALL!' : '😈 The Grinch escaped... next time!'}</h2>
            <button class="btn btn-gold btn-lg" id="gr-back" style="margin-top:12px;">Back to Hub →</button>
          </div>
        `;
        resEl.querySelector('#gr-back').onclick = onDone;
      }
    };

    ctx.onAnswers(async (answers, _p, meta) => {
      if (ended || (meta && meta.roundId && meta.roundId !== roundId)) return;
      let total = 0;
      for (const a of answers) {
        if (a.type === 'grinch_hit') {
          hitMap.set(a.playerId, Number(a.hits || 0));
        }
      }
      for (const v of hitMap.values()) total += v;
      if (total !== shield) {
        shield = total;
        const fill = container.querySelector('#gr-fill');
        const cnt = container.querySelector('#gr-count');
        if (fill) fill.style.width = `${Math.min(100, Math.round((shield / target) * 100))}%`;
        if (cnt) cnt.textContent = `${shield} / ${target} HITS`;
        await ctx.syncMeta({ grinch: { shield, target } });
        if (shield >= target) finishBoss(true);
      }
    });

    render();
    timer = setInterval(() => {
      timeLeft--;
      const tEl = container.querySelector('#gr-timer');
      if (tEl) tEl.textContent = `${Math.max(0, timeLeft)}s`;
      if (timeLeft <= 0) finishBoss(shield >= target);
    }, 1000);
  }

  function startTurnBattle() {
    let idx = 0;
    let hits = 0;
    const target = 6;
    let timeLeft = 35;
    let timer = null;

    const cleanupTurn = () => {
      clearInterval(timer);
      timer = null;
    };
    ctx.setCleanup(cleanupTurn);

    const paintTurn = () => {
      const q = questions[idx % questions.length];
      const pct = Math.min(100, Math.round((hits / target) * 100));
      container.innerHTML = `
        <div class="card grinch-stage">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
            <button class="btn btn-secondary btn-sm" id="gr-t-exit">← Back</button>
            <span class="eyebrow" style="color:#86efac;">😈 CLASS CO-OP VS THE GRINCH</span>
            <span class="pill mono" id="gr-t-time">${timeLeft}s</span>
          </div>
          <div class="shield-bar" style="margin-bottom:8px;"><div class="shield-fill" style="width:${pct}%;"></div></div>
          <div class="mono" style="text-align:center; color:var(--gold); font-weight:800; margin-bottom:14px;">${hits} / ${target} Correct Together = +300 pts for All Teams!</div>
          <h2 class="big-prompt" style="margin-bottom:16px;">${escapeHtml(q.prompt)}</h2>
          <div class="choice-grid">
            ${q.options.map((o, i) => `
              <button type="button" class="choice-btn choice-${i % 4} gr-t-opt" data-i="${i}"><span>❄️</span><span>${escapeHtml(o)}</span></button>
            `).join('')}
          </div>
        </div>
      `;
      container.querySelector('#gr-t-exit').onclick = () => { cleanupTurn(); onDone(); };
      container.querySelectorAll('.gr-t-opt').forEach(btn => {
        btn.onclick = async () => {
          if (Number(btn.dataset.i) === q.correctIdx) {
            hits++;
            SFX.correct();
          } else {
            SFX.wrong();
          }
          idx++;
          if (hits >= target) {
            cleanupTurn();
            SFX.fanfare();
            const nextScores = { ...ctx.state.scores };
            ctx.getPlayers().forEach(p => { nextScores[p.id] = (nextScores[p.id] || 0) + 300; });
            await ctx.setScores(nextScores);
            container.innerHTML = `
              <div class="card grinch-stage" style="text-align:center; padding:34px;">
                <h1>🎉 GRINCH DEFEATED!</h1>
                <p style="font-size:1.2rem;">+300 Bonus Points awarded to every team!</p>
                <button class="btn btn-gold btn-lg" id="gr-t-done">Back to Hub →</button>
              </div>
            `;
            container.querySelector('#gr-t-done').onclick = onDone;
          } else {
            paintTurn();
          }
        };
      });
    };

    paintTurn();
    timer = setInterval(() => {
      timeLeft--;
      const tEl = container.querySelector('#gr-t-time');
      if (tEl) tEl.textContent = `${Math.max(0, timeLeft)}s`;
      if (timeLeft <= 0) {
        cleanupTurn();
        SFX.wrong();
        container.innerHTML = `
          <div class="card grinch-stage" style="text-align:center; padding:34px;">
            <h1>😈 Time’s Up!</h1>
            <p>You scored ${hits}/${target} hits. Try again on the next Advent door!</p>
            <button class="btn btn-secondary btn-lg" id="gr-t-fail">Back to Hub →</button>
          </div>
        `;
        container.querySelector('#gr-t-fail').onclick = onDone;
      }
    }, 1000);
  }

  function renderBriefing() {
    ctx.setCleanup(() => {});
    container.innerHTML = `
      <div class="card grinch-stage" style="max-width:860px; margin:0 auto;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
          <button class="btn btn-secondary btn-sm" id="gr-brief-back">← Back to Hub</button>
          <span class="pill pill-gold">+300 Pts Co-op Challenge</span>
        </div>
        <span class="eyebrow" style="color:#86efac;">😈 EMERGENCY CO-OP BOSS!</span>
        <h2 style="margin:4px 0 10px;">The Grinch Boss Battle</h2>

        ${renderInstructionsBox('grinch', isLive)}

        <button class="btn btn-gold btn-xl" id="gr-start-battle" style="width:100%;">😈 Start Grinch Battle →</button>
      </div>
    `;
    wireInstructionsBox(container);
    container.querySelector('#gr-brief-back').onclick = onDone;
    container.querySelector('#gr-start-battle').onclick = () => {
      SFX.grinchAlarm();
      if (isLive) startLiveBattle();
      else startTurnBattle();
    };
  }

  renderBriefing();
}

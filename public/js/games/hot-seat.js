import { escapeHtml } from '../snow.js';
import { SFX } from '../audio.js';
import { getAllEligibleVocab, shuffle } from '../pool.js';

export function mountHotSeat(container, ctx) {
  let roundDuration = 60;
  let tabooEnabled = true;
  let deck = [];
  let deckIdx = 0;
  let turnIdx = 0;
  let timer = null;
  let timeLeft = 60;
  let paused = false;
  let roundScore = 0;
  let keyHandler = null;
  let lastTabooBuzz = 0;

  function cleanup() {
    clearInterval(timer);
    timer = null;
    if (keyHandler) {
      window.removeEventListener('keydown', keyHandler);
      keyHandler = null;
    }
  }
  ctx.setCleanup(cleanup);

  function renderSetup() {
    cleanup();
    const eligible = getAllEligibleVocab(ctx.state.course, ctx.state.unitScope, ctx.state.includeChristmas);
    container.innerHTML = `
      <div class="card" style="max-width:760px; margin:0 auto;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px;">
          <button class="btn btn-secondary btn-sm" id="hs-back">← Back to Hub</button>
          <span class="pill pill-gold">${eligible.length} Lexical Cards Ready</span>
        </div>
        <span class="eyebrow">🔥 Hot Seat · Taboo Blizzard</span>
        <h2 style="margin:6px 0 8px;">Group Definition Sprint</h2>
        <p style="color:var(--text-secondary); margin-bottom:18px;">
          ${ctx.state.mode === 'live'
            ? 'One student sits in the Hot Seat (their phone hides the word!). Everyone else sees the target + forbidden Taboo words on their phones and describes it in English!'
            : 'One teammate faces away from the board while teammates describe the word without saying the forbidden words!'}
        </p>

        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:12px; margin-bottom:18px;">
          <div>
            <label style="display:block; font-size:0.8rem; font-weight:700; color:var(--text-secondary); margin-bottom:5px;">SECONDS PER ROUND</label>
            <select id="hs-dur" class="ctrl">
              <option value="45">45 seconds</option>
              <option value="60" selected>60 seconds</option>
              <option value="90">90 seconds</option>
            </select>
          </div>
          <div style="display:flex; align-items:end;">
            <label style="display:flex; align-items:center; gap:8px; font-weight:700; cursor:pointer; padding:10px 0;">
              <input type="checkbox" id="hs-taboo" checked style="width:18px; height:18px;" />
              Show Taboo Forbidden Words
            </label>
          </div>
        </div>

        <button class="btn btn-primary btn-xl" id="hs-start" style="width:100%;">Start Hot Seat →</button>
      </div>
    `;

    container.querySelector('#hs-back').onclick = () => ctx.rerenderHub();
    container.querySelector('#hs-start').onclick = () => {
      roundDuration = Number(container.querySelector('#hs-dur').value) || 60;
      tabooEnabled = container.querySelector('#hs-taboo').checked;
      deck = shuffle(eligible);
      deckIdx = 0;
      turnIdx = 0;
      startRound();
    };
  }

  function currentCard() {
    if (!deck.length) return { word: 'reindeer', es: 'reno', enDef: 'Santa’s sleigh puller', taboo: ['Santa', 'snow', 'nose'] };
    return deck[deckIdx % deck.length];
  }

  async function pushLiveCard(guesser) {
    const card = currentCard();
    await ctx.syncMeta({
      phase: 'playing',
      gameId: 'hotseat',
      roundId: `hs_${Date.now()}_${deckIdx}`,
      secretExcludeId: guesser.id,
      secretPayload: {
        word: card.word,
        es: card.es,
        enDef: card.enDef,
        taboo: tabooEnabled ? (card.taboo || []) : []
      },
      roundData: {
        guesserName: guesser.name,
        reveal: false
      }
    });
  }

  async function startRound() {
    cleanup();
    const players = ctx.getPlayers();
    if (!players.length) {
      ctx.toast('Wait for students or add teams first!');
      ctx.rerenderHub();
      return;
    }
    const active = players[turnIdx % players.length];
    timeLeft = roundDuration;
    paused = false;
    roundScore = 0;
    lastTabooBuzz = 0;

    if (ctx.state.mode === 'live') {
      await pushLiveCard(active);
      ctx.onAnswers((answers) => {
        const buzzes = answers.filter(a => a.type === 'taboo_buzz' && Number(a.value) > lastTabooBuzz);
        if (buzzes.length) {
          lastTabooBuzz = Math.max(...buzzes.map(b => Number(b.value)));
          SFX.wrong();
          ctx.toast('🚨 Taboo word spotted by class!');
        }
      });
    }

    renderActiveStage(active);

    timer = setInterval(() => {
      if (paused) return;
      timeLeft--;
      const tEl = container.querySelector('#hs-timer');
      if (tEl) tEl.textContent = `${Math.max(0, timeLeft)}s`;
      if (timeLeft <= 0) {
        cleanup();
        SFX.fanfare();
        renderRoundEnd(active);
      }
    }, 1000);

    keyHandler = (e) => {
      if (e.code === 'Space') { e.preventDefault(); markCorrect(active); }
      else if (e.code === 'ArrowRight') { e.preventDefault(); passCard(active); }
      else if (e.key && e.key.toLowerCase() === 'p') { paused = !paused; renderActiveStage(active); }
    };
    window.addEventListener('keydown', keyHandler);
  }

  async function markCorrect(active) {
    SFX.correct();
    roundScore += Math.round(120 * ctx.multiplier);
    await ctx.awardPoints(active.id, 120);
    deckIdx++;
    if (ctx.state.mode === 'live') await pushLiveCard(active);
    renderActiveStage(active);
  }

  async function passCard(active) {
    SFX.tick();
    deckIdx++;
    if (ctx.state.mode === 'live') await pushLiveCard(active);
    renderActiveStage(active);
  }

  async function tabooPenalty(active) {
    SFX.wrong();
    roundScore = Math.max(0, roundScore - 50);
    await ctx.awardPoints(active.id, -50);
    deckIdx++;
    if (ctx.state.mode === 'live') await pushLiveCard(active);
    renderActiveStage(active);
  }

  function renderActiveStage(active) {
    const isLive = ctx.state.mode === 'live';
    const card = currentCard();

    container.innerHTML = `
      <div class="card" style="max-width:860px; margin:0 auto;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px;">
          <button class="btn btn-secondary btn-sm" id="hs-exit">← Hub</button>
          <span class="pill pill-gold">🔥 Hot Seat: ${escapeHtml(active.avatar)} ${escapeHtml(active.name)}</span>
          <div style="display:flex; gap:8px; align-items:center;">
            <span class="pill mono">Round +${roundScore}</span>
            <span class="pill pill-crimson mono" id="hs-timer" style="font-size:1.15rem;">${timeLeft}s</span>
          </div>
        </div>

        ${isLive ? `
          <div class="card-compact" style="text-align:center; padding:28px; border-color:var(--aurora); margin-bottom:16px;">
            <div class="eyebrow" style="justify-content:center;">📱 Card Sent to Classmates’ Phones!</div>
            <h2 style="margin:10px 0;">${escapeHtml(active.name)} is guessing!</h2>
            <p style="color:var(--text-secondary);">The word is hidden from ${escapeHtml(active.name)}’s phone and hidden from the board so they can face the class.</p>
          </div>
        ` : `
          <div class="card-compact" style="text-align:center; padding:24px; border-color:var(--gold); margin-bottom:16px;">
            <div style="font-size:0.8rem; color:var(--text-muted); font-weight:800;">GUSSER MUST FACE AWAY FROM BOARD</div>
            <div class="font-display" style="font-size:2.7rem; font-weight:900; color:var(--gold); margin:8px 0;">${escapeHtml(card.word)}</div>
            <div style="color:var(--text-secondary); margin-bottom:10px;">${escapeHtml(card.enDef)}</div>
            ${tabooEnabled && card.taboo?.length ? `
              <div class="players-wrap" style="justify-content:center;">
                ${card.taboo.map(t => `<span class="pill pill-crimson">🚫 ${escapeHtml(t)}</span>`).join('')}
              </div>
            ` : ''}
          </div>
        `}

        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(150px, 1fr)); gap:10px;">
          <button class="btn btn-ice btn-lg" id="hs-ok">✓ Guessed! (+120)</button>
          <button class="btn btn-secondary btn-lg" id="hs-pass">→ Pass Word</button>
          <button class="btn btn-primary btn-lg" id="hs-taboo-pen">🚨 Taboo (-50)</button>
          <button class="btn btn-gold btn-lg" id="hs-pause">${paused ? '▶ Resume' : '⏸ Pause'}</button>
        </div>
        <div style="color:var(--text-muted); font-size:0.82rem; margin-top:10px; text-align:center;">
          Shortcuts: <span class="mono">Space</span> = Guessed · <span class="mono">→</span> = Pass · <span class="mono">P</span> = Pause
        </div>
      </div>
    `;

    container.querySelector('#hs-exit').onclick = () => { cleanup(); ctx.rerenderHub(); };
    container.querySelector('#hs-ok').onclick = () => markCorrect(active);
    container.querySelector('#hs-pass').onclick = () => passCard(active);
    container.querySelector('#hs-taboo-pen').onclick = () => tabooPenalty(active);
    container.querySelector('#hs-pause').onclick = () => { paused = !paused; renderActiveStage(active); };
  }

  function renderRoundEnd(active) {
    container.innerHTML = `
      <div class="card" style="text-align:center; max-width:580px; margin:0 auto;">
        <span class="eyebrow">🔥 Time’s Up!</span>
        <h2 style="margin:8px 0;">${escapeHtml(active.avatar)} ${escapeHtml(active.name)} scored +${roundScore} pts!</h2>
        <div style="display:flex; gap:10px; justify-content:center; margin-top:18px;">
          <button class="btn btn-secondary" id="hs-end-hub">Back to Hub</button>
          <button class="btn btn-primary btn-lg" id="hs-next-player">Next Guesser →</button>
        </div>
      </div>
    `;
    container.querySelector('#hs-end-hub').onclick = () => ctx.rerenderHub();
    container.querySelector('#hs-next-player').onclick = () => {
      turnIdx++;
      startRound();
    };
  }

  renderSetup();
}

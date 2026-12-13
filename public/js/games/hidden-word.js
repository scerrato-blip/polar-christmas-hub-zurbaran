import { escapeHtml } from '../snow.js';
import { SFX } from '../audio.js';
import { getAllEligibleVocab, getSpeakingTopics, shuffle } from '../pool.js';

export function mountHiddenWord(container, ctx) {
  let duration = 60;
  let speakerIdx = 0;
  let timer = null;
  let timeLeft = 60;
  let currentTopic = '';
  let currentWord = null;
  let suspectOptions = [];
  let votesMap = new Map();
  let phase = 'ready'; // 'ready' | 'speaking' | 'score'

  function cleanup() {
    clearInterval(timer);
    timer = null;
  }
  ctx.setCleanup(cleanup);

  function renderSetup() {
    cleanup();
    const vocabCount = getAllEligibleVocab(ctx.state.course, ctx.state.unitScope, ctx.state.includeChristmas).length;
    container.innerHTML = `
      <div class="card" style="max-width:760px; margin:0 auto;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px;">
          <button class="btn btn-secondary btn-sm" id="hw-back">← Back to Hub</button>
          <span class="pill pill-gold">${vocabCount} Secret Words Ready</span>
        </div>
        <span class="eyebrow">🤫 Hidden Word · Secret Elf Speaking Studio</span>
        <h2 style="margin:6px 0 8px;">Embed the Secret Word Naturally!</h2>
        <p style="color:var(--text-secondary); margin-bottom:18px;">
          ${ctx.state.mode === 'live'
            ? 'The secret word is sent PRIVATELY to the speaker’s phone! Classmates listen and tap the word on their Suspect Radar when they catch it.'
            : 'The speaker peeks at the Privacy Shield on the board, then speaks naturally while classmates try to spot the secret word.'}
        </p>

        <div style="margin-bottom:18px;">
          <label style="display:block; font-size:0.8rem; font-weight:700; color:var(--text-secondary); margin-bottom:5px;">SPEAKING DURATION</label>
          <select id="hw-dur" class="ctrl" style="max-width:240px;">
            <option value="45">45 seconds</option>
            <option value="60" selected>60 seconds</option>
            <option value="90">90 seconds</option>
          </select>
        </div>

        <button class="btn btn-primary btn-xl" id="hw-start" style="width:100%;">Start Speaking Session →</button>
      </div>
    `;
    container.querySelector('#hw-back').onclick = () => ctx.rerenderHub();
    container.querySelector('#hw-start').onclick = () => {
      duration = Number(container.querySelector('#hw-dur').value) || 60;
      speakerIdx = 0;
      prepareTurn();
    };
  }

  async function prepareTurn() {
    cleanup();
    const players = ctx.getPlayers();
    if (!players.length) {
      ctx.toast('Wait for at least 1 student or add teams!');
      ctx.rerenderHub();
      return;
    }
    const speaker = players[speakerIdx % players.length];
    const pool = getAllEligibleVocab(ctx.state.course, ctx.state.unitScope, ctx.state.includeChristmas);
    const topics = getSpeakingTopics(ctx.state.includeChristmas);
    currentTopic = topics[Math.floor(Math.random() * topics.length)];
    currentWord = pool[Math.floor(Math.random() * pool.length)];

    const decoys = shuffle(pool.filter(v => v.word !== currentWord.word)).slice(0, 3).map(v => v.word);
    suspectOptions = shuffle([currentWord.word, ...decoys]);
    votesMap = new Map();
    timeLeft = duration;
    phase = 'ready';

    if (ctx.state.mode === 'live') {
      await ctx.syncMeta({
        phase: 'playing',
        gameId: 'hiddenword',
        roundId: `hw_${Date.now()}`,
        secretTargetId: speaker.id,
        secretPayload: {
          word: currentWord.word,
          es: currentWord.es,
          enDef: currentWord.enDef,
          topic: currentTopic
        },
        roundData: {
          submode: 'speaking',
          topic: currentTopic,
          speakerName: speaker.name,
          suspectOptions,
          reveal: false
        }
      });

      ctx.onAnswers((answers) => {
        for (const a of answers) {
          if (a.type === 'suspect_vote') votesMap.set(a.playerId, a.value);
        }
        const vEl = container.querySelector('#hw-votes-cnt');
        if (vEl) vEl.textContent = `${votesMap.size} suspect votes`;
      });
    }

    renderTurnBoard(speaker);
  }

  function renderTurnBoard(speaker) {
    const isLive = ctx.state.mode === 'live';
    container.innerHTML = `
      <div class="card" style="max-width:860px; margin:0 auto;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px;">
          <button class="btn btn-secondary btn-sm" id="hw-exit">← Hub</button>
          <span class="pill pill-gold">Speaker: ${escapeHtml(speaker.avatar)} ${escapeHtml(speaker.name)}</span>
          <span class="pill pill-crimson mono" id="hw-timer" style="font-size:1.15rem;">${timeLeft}s</span>
        </div>

        <div class="card-compact" style="margin-bottom:16px;">
          <div class="eyebrow">🗣️ Speaking Topic</div>
          <h2 class="big-prompt" style="margin-top:4px;">${escapeHtml(currentTopic)}</h2>
        </div>

        ${isLive ? `
          <div class="card-compact" style="border-color:var(--aurora); margin-bottom:16px;">
            <strong>📱 Secret word delivered privately to ${escapeHtml(speaker.name)}’s phone!</strong>
            <div style="color:var(--text-secondary); font-size:0.9rem; margin-top:4px;">Classmates see 4 words on their Suspect Radar and tap the one they hear.</div>
            <div class="pill" id="hw-votes-cnt" style="margin-top:8px;">${votesMap.size} suspect votes</div>
          </div>
        ` : `
          <div class="card-compact" style="border-color:var(--gold); margin-bottom:16px; text-align:center;">
            <div style="font-size:0.82rem; color:var(--text-secondary); margin-bottom:8px;">PRIVACY SHIELD — Only ${escapeHtml(speaker.name)} should peek!</div>
            <button class="btn btn-gold" id="hw-peek">👁️ Hold / Click to Peek Secret Word</button>
            <div id="hw-shield-word" style="display:none; margin-top:12px;">
              <div class="font-display" style="font-size:2rem; font-weight:900; color:var(--gold);">${escapeHtml(currentWord.word)}</div>
              <div style="color:var(--text-secondary);">(${escapeHtml(currentWord.es)}) — ${escapeHtml(currentWord.enDef)}</div>
            </div>
          </div>
        `}

        <div style="display:flex; gap:10px; flex-wrap:wrap;" id="hw-controls">
          <button class="btn btn-primary btn-lg" id="hw-go">▶ Start ${duration}s Timer</button>
          <button class="btn btn-ice btn-lg" id="hw-stop">Reveal &amp; Score →</button>
        </div>

        <div id="hw-score-slot" style="margin-top:16px;"></div>
      </div>
    `;

    container.querySelector('#hw-exit').onclick = () => { cleanup(); ctx.rerenderHub(); };

    const peekBtn = container.querySelector('#hw-peek');
    if (peekBtn) {
      peekBtn.onclick = () => {
        const box = container.querySelector('#hw-shield-word');
        const showing = box.style.display === 'block';
        box.style.display = showing ? 'none' : 'block';
        peekBtn.textContent = showing ? '👁️ Hold / Click to Peek Secret Word' : '🙈 Hide Secret Word';
      };
    }

    container.querySelector('#hw-go').onclick = () => {
      if (phase === 'speaking') return;
      phase = 'speaking';
      SFX.buzz();
      const box = container.querySelector('#hw-shield-word');
      if (box) box.style.display = 'none';
      timer = setInterval(() => {
        timeLeft--;
        const tEl = container.querySelector('#hw-timer');
        if (tEl) tEl.textContent = `${Math.max(0, timeLeft)}s`;
        if (timeLeft <= 0) {
          cleanup();
          SFX.fanfare();
          showScorePanel(speaker);
        }
      }, 1000);
    };

    container.querySelector('#hw-stop').onclick = () => {
      cleanup();
      showScorePanel(speaker);
    };
  }

  async function showScorePanel(speaker) {
    if (phase === 'score') return;
    phase = 'score';
    const isLive = ctx.state.mode === 'live';
    const spotters = [];
    for (const [pid, word] of votesMap.entries()) {
      if (pid !== speaker.id && String(word).toLowerCase() === currentWord.word.toLowerCase()) {
        spotters.push(pid);
      }
    }

    if (isLive) {
      await ctx.syncMeta({
        secretPayload: null,
        secretTargetId: null,
        roundData: {
          submode: 'reveal',
          topic: currentTopic,
          speakerName: speaker.name,
          secretWord: currentWord.word,
          reveal: true
        }
      });
    }

    const slot = container.querySelector('#hw-score-slot');
    if (!slot) return;
    slot.innerHTML = `
      <div class="card-compact" style="border-color:var(--gold);">
        <div style="font-size:1.35rem; font-weight:900; color:var(--gold); margin-bottom:6px;">
          Secret Word: ${escapeHtml(currentWord.word)} (${escapeHtml(currentWord.es)})
        </div>
        ${isLive ? `<div style="margin-bottom:10px; color:var(--text-secondary);">${spotters.length} listener(s) spotted it on the Suspect Radar!</div>` : ''}
        <div style="display:flex; flex-wrap:wrap; gap:10px;">
          <button class="btn btn-ice" id="hw-said-ok">✅ Speaker Embedded It! (Auto-Score)</button>
          <button class="btn btn-primary" id="hw-said-fail">❌ Forgot to Say It (-50 pts)</button>
        </div>
      </div>
    `;

    slot.querySelector('#hw-said-ok').onclick = async () => {
      const nextScores = { ...ctx.state.scores };
      const listenersCount = Math.max(1, ctx.getPlayers().length - 1);
      if (isLive) {
        if (spotters.length === 0) {
          nextScores[speaker.id] = (nextScores[speaker.id] || 0) + Math.round(300 * ctx.multiplier);
        } else if (spotters.length >= listenersCount) {
          ctx.getPlayers().forEach(p => { nextScores[p.id] = (nextScores[p.id] || 0) + Math.round(150 * ctx.multiplier); });
        } else {
          nextScores[speaker.id] = (nextScores[speaker.id] || 0) + Math.round(120 * ctx.multiplier);
          spotters.forEach(id => { nextScores[id] = (nextScores[id] || 0) + Math.round(140 * ctx.multiplier); });
        }
      } else {
        nextScores[speaker.id] = (nextScores[speaker.id] || 0) + Math.round(250 * ctx.multiplier);
      }
      SFX.correct();
      await ctx.setScores(nextScores);
      speakerIdx++;
      prepareTurn();
    };

    slot.querySelector('#hw-said-fail').onclick = async () => {
      SFX.wrong();
      await ctx.awardPoints(speaker.id, -50);
      speakerIdx++;
      prepareTurn();
    };
  }

  renderSetup();
}

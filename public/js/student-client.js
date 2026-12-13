import { RoomAPI } from './api-client.js';
import { escapeHtml } from './snow.js';
import { SFX } from './audio.js';
import { renderInstructionsBox, wireInstructionsBox, GAME_INSTRUCTIONS } from './games/instructions.js';

const REACTIONS = ['❄️', '🎄', '🎅', '🔔', '⭐', '🔥'];

export function mountStudentClient(container, ctx) {
  let stopped = false;
  let pollTimer = null;
  let lastRenderSig = '';
  let localSubmittedRound = null;
  let localChoiceIdx = null;
  let localGiftOutcome = null;
  let grinchIdx = 0;
  let grinchHits = 0;
  let lastSnowballSeen = 0;
  let snowballTaps = 0;
  let lastReactAt = 0;
  let briefingLang = 'en';
  let lastBriefingRoundId = '';

  let latestData = null;

  function renderHeader(data) {
    const score = data?.myScore ?? 0;
    const rank = data?.myRank ? `#${data.myRank}` : '—';
    let embedded = false;
    try { embedded = window.self !== window.top; } catch (_) { embedded = true; }
    return `
      <header class="topbar" style="padding:10px 14px; margin-bottom:14px;">
        <div class="topbar-left">
          <span class="pill" style="font-size:0.9rem;">${escapeHtml(ctx.avatar)} <strong>${escapeHtml(ctx.name)}</strong></span>
          <span class="pill pill-gold mono">${score} pts · ${rank}</span>
        </div>
        <div class="topbar-right">
          <span class="pill mono">PIN ${escapeHtml(ctx.pin)}</span>
          ${embedded ? `<a class="btn btn-ice btn-sm" href="${escapeHtml(window.location.origin + '/?pin=' + ctx.pin)}" target="_blank" rel="noopener" style="text-decoration:none;" title="Open Full Screen">⛶</a>` : ''}
          <button class="btn btn-secondary btn-sm" id="st-theme">🌓</button>
          <button class="btn btn-secondary btn-sm" id="st-teacher">👩‍🏫</button>
          <button class="btn btn-ghost btn-sm" id="st-leave">Leave</button>
        </div>
      </header>
    `;
  }

  function renderReactionBar() {
    return `
      <div class="card-compact" style="text-align:center; margin-top:14px;">
        <div style="font-size:0.75rem; font-weight:700; color:var(--text-muted); margin-bottom:6px;">SEND REACTION TO THE BOARD</div>
        <div class="reaction-bar" style="margin-top:0;">
          ${REACTIONS.map(em => `<button type="button" class="react-btn" data-emoji="${em}">${em}</button>`).join('')}
        </div>
      </div>
    `;
  }

  function wireHeaderAndReactions() {
    const tBtn = container.querySelector('#st-theme');
    if (tBtn) tBtn.onclick = () => ctx.onToggleTheme();
    const tcBtn = container.querySelector('#st-teacher');
    if (tcBtn) tcBtn.onclick = () => ctx.onOpenTeacher();
    const lvBtn = container.querySelector('#st-leave');
    if (lvBtn) lvBtn.onclick = () => ctx.onLeave();

    container.querySelectorAll('.react-btn').forEach(btn => {
      btn.onclick = async () => {
        const now = Date.now();
        if (now - lastReactAt < 800) return;
        lastReactAt = now;
        SFX.tick();
        try {
          await RoomAPI.sendReaction(ctx.pin, ctx.playerId, btn.dataset.emoji);
        } catch (_) { }
      };
    });
  }

  function renderWaitScreen(data, title, subtitle) {
    const top = data?.leaderboard || [];
    return `
      ${renderHeader(data)}
      <div class="card" style="text-align:center;">
        <div style="font-size:3rem; margin-bottom:8px;">${escapeHtml(ctx.avatar)}</div>
        <h2>${escapeHtml(title)}</h2>
        <p style="color:var(--text-secondary); margin:8px 0 16px;">${escapeHtml(subtitle)}</p>

        ${top.length ? `
          <div class="card-compact" style="text-align:left;">
            <div style="font-weight:800; font-size:0.85rem; color:var(--gold); margin-bottom:8px;">🏆 TOP PLAYERS</div>
            ${top.map((p, i) => `
              <div style="display:flex; justify-content:space-between; padding:6px 4px; font-weight:700; border-bottom:1px solid rgba(255,255,255,0.06);">
                <span>#${i + 1} ${escapeHtml(p.avatar)} ${escapeHtml(p.name)}</span>
                <span class="mono" style="color:var(--aurora);">${p.score}</span>
              </div>
            `).join('')}
          </div>
        ` : ''}

        ${renderReactionBar()}
      </div>
    `;
  }

  function renderChoiceController(data, rd) {
    const roundId = data.meta.roundId;
    const isSubmitted = localSubmittedRound === roundId || Boolean(data.mySubmission);
    const chosenVal = localChoiceIdx !== null ? localChoiceIdx : data.mySubmission?.value;
    const revealed = Boolean(rd.reveal);
    const icons = ['❄️', '⭐', '🎄', '🔔'];
    const options = rd.options || [];

    let statusHtml = '';
    if (revealed) {
      const ok = Number(chosenVal) === Number(rd.correctIdx);
      statusHtml = `
        <div class="card-compact" style="text-align:center; margin-bottom:12px; border-color:${ok ? 'var(--emerald)' : 'var(--danger)'};">
          <div style="font-size:1.5rem; font-weight:800;">${ok ? '✅ Correct!' : '❌ Nice try!'}</div>
          ${rd.explanation ? `<div style="font-size:0.88rem; color:var(--text-secondary); margin-top:6px;">${escapeHtml(rd.explanation)}</div>` : ''}
        </div>
      `;
    } else if (isSubmitted) {
      statusHtml = `
        <div class="card-compact" style="text-align:center; margin-bottom:12px; border-color:var(--gold);">
          <div style="font-weight:800; color:var(--gold);">⏳ Answer locked in! Watch the board...</div>
        </div>
      `;
    }

    return `
      ${renderHeader(data)}
      <div class="card">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
          <span class="eyebrow">${escapeHtml(rd.badge || 'LIVE QUESTION')}</span>
          <span class="pill mono">${escapeHtml(rd.progress || '')}</span>
        </div>
        <h3 style="margin-bottom:14px; font-size:1.15rem;">${escapeHtml(rd.prompt || 'Look at the board!')}</h3>
        ${statusHtml}
        <div class="choice-grid">
          ${options.map((opt, idx) => {
            let cls = `choice-btn choice-${idx % 4}`;
            if (revealed) {
              if (idx === rd.correctIdx) cls += ' correct';
              else cls += ' wrong';
            } else if (isSubmitted) {
              cls += Number(chosenVal) === idx ? ' selected' : ' dimmed';
            }
            return `
              <button type="button" class="${cls}" data-idx="${idx}" ${isSubmitted || revealed ? 'disabled' : ''}>
                <span style="font-size:1.3rem;">${icons[idx % 4]}</span>
                <span>${escapeHtml(opt)}</span>
              </button>
            `;
          }).join('')}
        </div>
        ${renderReactionBar()}
      </div>
    `;
  }

  function renderVerboLabTyping(data, rd) {
    const roundId = data.meta.roundId;
    const isSubmitted = localSubmittedRound === roundId || Boolean(data.mySubmission);
    const revealed = Boolean(rd.reveal);
    const fields = rd.askFields || [];

    return `
      ${renderHeader(data)}
      <div class="card">
        <span class="eyebrow">⚡ VerboLab · Type 2 Forms</span>
        <h2 style="margin:6px 0 4px;">Given (${escapeHtml(rd.givenLabel)}): <span style="color:var(--gold);">${escapeHtml(rd.givenValue)}</span></h2>
        <p style="color:var(--text-secondary); font-size:0.88rem; margin-bottom:14px;">${escapeHtml(rd.hint || '')}</p>

        ${revealed ? `
          <div class="card-compact" style="border-color:var(--aurora); margin-bottom:12px;">
            <strong>Answers:</strong> ${fields.map(f => `${escapeHtml(f.label)}: <span style="color:var(--gold);">${escapeHtml((rd.expected && rd.expected[f.key]) || '')}</span>`).join(' · ')}
          </div>
        ` : isSubmitted ? `
          <div class="card-compact" style="text-align:center; border-color:var(--gold); margin-bottom:12px;">
            ⏳ Submitted! Waiting for board reveal...
          </div>
        ` : `
          <div style="display:flex; flex-direction:column; gap:10px;">
            ${fields.map(f => `
              <div>
                <label style="display:block; font-size:0.8rem; font-weight:700; color:var(--text-secondary); margin-bottom:4px;">${escapeHtml(f.label)}</label>
                <input class="ctrl st-verb-in" data-key="${escapeHtml(f.key)}" placeholder="${escapeHtml(f.placeholder || '')}" autocomplete="off" autocapitalize="none" />
              </div>
            `).join('')}
            <button type="button" class="btn btn-primary btn-lg" id="st-verb-submit">Submit Verb →</button>
          </div>
        `}
        ${renderReactionBar()}
      </div>
    `;
  }

  function renderPasapalabra(data, rd) {
    const roundId = data.meta.roundId;
    const sub = rd.submode || 'turn';
    const isSubmitted = localSubmittedRound === roundId || Boolean(data.mySubmission);
    const revealed = Boolean(rd.reveal);

    return `
      ${renderHeader(data)}
      <div class="card" style="text-align:center;">
        <span class="eyebrow">🔤 Pasapalabra · Polar Rosco</span>
        <div class="mono" style="font-size:3.2rem; font-weight:900; color:var(--gold); margin:8px 0;">${escapeHtml(rd.letter || '?')}</div>
        <p style="font-size:1.05rem; font-weight:600; margin-bottom:14px;">${escapeHtml(rd.clue || 'Watch the Rosco on the board!')}</p>

        ${revealed ? `
          <div class="card-compact" style="border-color:var(--aurora);">
            Answer: <strong style="color:var(--gold); font-size:1.2rem;">${escapeHtml(rd.correctAnswer || '')}</strong>
          </div>
        ` : sub === 'mass' ? (isSubmitted ? `
          <div class="card-compact" style="border-color:var(--gold);">⏳ Answer sent! Wait for reveal...</div>
        ` : `
          <div style="display:flex; flex-direction:column; gap:10px;">
            <input id="st-rosco-in" class="ctrl" placeholder="Type the English word..." autocomplete="off" autocapitalize="none" />
            <button type="button" class="btn btn-primary btn-lg" id="st-rosco-send">Send Answer →</button>
          </div>
        `) : sub === 'buzzer' ? (isSubmitted ? `
          <div class="card-compact" style="border-color:var(--gold);">🔔 You buzzed! Watch the board!</div>
        ` : `
          <button type="button" class="btn btn-primary btn-xl" id="st-rosco-buzz" style="width:100%; min-height:92px; font-size:1.45rem;">🔔 BUZZ TO ANSWER!</button>
        `) : `
          <div class="card-compact" style="color:var(--text-secondary);">Active Team Turn: <strong>${escapeHtml(rd.activeTeamName || 'Board')}</strong></div>
        `}
        ${renderReactionBar()}
      </div>
    `;
  }

  function renderHiddenWord(data, rd) {
    const roundId = data.meta.roundId;
    const isSubmitted = localSubmittedRound === roundId || Boolean(data.mySubmission);
    const mySecret = data.mySecret;

    if (mySecret) {
      return `
        ${renderHeader(data)}
        <div class="card" style="text-align:center; border:2px solid var(--gold);">
          <span class="eyebrow">🤫 YOU ARE THE SPEAKER!</span>
          <h2 style="margin-top:6px;">Keep This Word Secret</h2>
          <p style="color:var(--text-secondary); font-size:0.9rem;">Talk naturally about <strong>${escapeHtml(rd.topic || 'the topic')}</strong> and slip your secret word in smoothly!</p>
          <div class="card-compact" style="margin:16px 0; background:rgba(252,211,77,0.16); border-color:var(--gold);">
            <div class="font-display" style="font-size:2.1rem; font-weight:900; color:var(--gold);">${escapeHtml(mySecret.word)}</div>
            <div style="font-weight:700; margin-top:4px;">(${escapeHtml(mySecret.es || '')})</div>
            <div style="font-size:0.86rem; color:var(--text-secondary); margin-top:6px;">${escapeHtml(mySecret.enDef || '')}</div>
          </div>
          <div class="pill">Don’t let anyone see your screen!</div>
        </div>
      `;
    }

    const opts = rd.suspectOptions || [];
    return `
      ${renderHeader(data)}
      <div class="card">
        <span class="eyebrow">🕵️ Suspect Radar · Listener</span>
        <h3 style="margin:6px 0 8px;">Speaker: <span style="color:var(--gold);">${escapeHtml(rd.speakerName || '')}</span></h3>
        <p style="color:var(--text-secondary); font-size:0.9rem; margin-bottom:14px;">Listen carefully! When you hear the hidden word inside their speech, tap it below:</p>
        ${rd.reveal ? `
          <div class="card-compact" style="border-color:var(--emerald); text-align:center;">
            The Secret Word was: <strong style="color:var(--gold); font-size:1.3rem;">${escapeHtml(rd.secretWord || '')}</strong>
          </div>
        ` : isSubmitted ? `
          <div class="card-compact" style="border-color:var(--gold); text-align:center;">🕵️ Vote locked in! Wait for the reveal...</div>
        ` : `
          <div class="choice-grid">
            ${opts.map((w, i) => `
              <button type="button" class="choice-btn choice-${i % 4} st-hw-vote" data-word="${escapeHtml(w)}">
                <span>🔍</span><span>${escapeHtml(w)}</span>
              </button>
            `).join('')}
          </div>
        `}
        ${renderReactionBar()}
      </div>
    `;
  }

  function renderHotSeat(data, rd) {
    const mySecret = data.mySecret;
    const isGuesser = data.meta.secretExcludeId === ctx.playerId;

    if (isGuesser || !mySecret) {
      return `
        ${renderHeader(data)}
        <div class="card" style="text-align:center; border:2px solid var(--crimson);">
          <div style="font-size:3.2rem;">🔥</div>
          <h2>YOU ARE IN THE HOT SEAT!</h2>
          <p style="color:var(--text-secondary); font-size:1rem; margin-top:8px;">
            Listen to your classmates’ clues in English and shout the word! Don’t peek at anyone’s phone.
          </p>
        </div>
      `;
    }

    return `
      ${renderHeader(data)}
      <div class="card" style="text-align:center;">
        <span class="eyebrow">🔥 Describe Without Taboo Words!</span>
        <div class="card-compact" style="margin:14px 0; border-color:var(--aurora);">
          <div style="font-size:0.78rem; color:var(--text-muted); font-weight:700;">TARGET WORD FOR ${escapeHtml((rd.guesserName || '').toUpperCase())}</div>
          <div class="font-display" style="font-size:2.2rem; font-weight:900; color:var(--gold); margin:4px 0;">${escapeHtml(mySecret.word)}</div>
          <div style="font-size:0.86rem; color:var(--text-secondary);">${escapeHtml(mySecret.enDef || '')}</div>
        </div>
        <div style="font-size:0.82rem; font-weight:800; color:var(--danger); margin-bottom:8px;">🚫 FORBIDDEN WORDS</div>
        <div class="players-wrap" style="justify-content:center; margin-bottom:14px;">
          ${(mySecret.taboo || []).map(t => `<span class="pill pill-crimson">${escapeHtml(t)}</span>`).join('')}
        </div>
        <button type="button" class="btn btn-primary btn-lg" id="st-taboo-buzz" style="width:100%;">🚨 TABOO! Someone said a forbidden word</button>
      </div>
    `;
  }

  function renderGiftSteal(data, rd) {
    const roundId = data.meta.roundId;
    const eligible = (rd.eligibleIds || []).includes(ctx.playerId);
    const already = localSubmittedRound === roundId || Boolean(data.mySubmission);

    return `
      ${renderHeader(data)}
      <div class="card" style="text-align:center;">
        <span class="eyebrow">🎁 Christmas Gift Steal!</span>
        ${eligible ? (already ? `
          <h2 style="margin:8px 0;">${escapeHtml(localGiftOutcome || '🎁 Gift Unwrapped!')}</h2>
          <p style="color:var(--text-secondary);">Watch the leaderboard on the board!</p>
        ` : `
          <h2 style="margin:6px 0;">You got it right! Pick 1 Gift Box:</h2>
          <div class="gift-grid" style="margin-top:16px;">
            <button type="button" class="gift-box st-gift" data-box="0"><span class="gift-emoji">🎁</span><span>Gift A</span></button>
            <button type="button" class="gift-box st-gift" data-box="1"><span class="gift-emoji">🎀</span><span>Gift B</span></button>
            <button type="button" class="gift-box st-gift" data-box="2"><span class="gift-emoji">🎄</span><span>Gift C</span></button>
          </div>
        `) : `
          <h2 style="margin:8px 0;">Gift winners are unwrapping!</h2>
          <p style="color:var(--text-secondary);">Send a reaction while you watch out for snowballs ❄️</p>
        `}
        ${renderReactionBar()}
      </div>
    `;
  }

  function renderGrinchBoss(data, rd) {
    const questions = rd.questions || [];
    const q = questions[grinchIdx % Math.max(1, questions.length)];
    const grinch = data.meta.grinch || { shield: 0, target: 15 };
    const pct = Math.min(100, Math.round((grinch.shield / Math.max(1, grinch.target)) * 100));

    return `
      ${renderHeader(data)}
      <div class="card grinch-stage">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
          <span class="eyebrow" style="color:#86efac;">😈 GRINCH CO-OP BOSS!</span>
          <span class="pill mono">Your Hits: ${grinchHits}</span>
        </div>
        <div class="shield-bar" style="margin-bottom:12px;">
          <div class="shield-fill" style="width:${pct}%;"></div>
        </div>
        ${q ? `
          <h3 style="margin-bottom:12px;">${escapeHtml(q.prompt)}</h3>
          <div class="choice-grid">
            ${q.options.map((opt, idx) => `
              <button type="button" class="choice-btn choice-${idx % 4} st-grinch-opt" data-idx="${idx}">
                <span>❄️</span><span>${escapeHtml(opt)}</span>
              </button>
            `).join('')}
          </div>
        ` : '<p>Fire snowballs together!</p>'}
      </div>
    `;
  }

  function renderFromData(data) {
    latestData = data;
    const meta = data.meta;
    const rd = meta.roundData || {};

    if (data.snowballUntil && data.snowballUntil > lastSnowballSeen && snowballTaps < 4) {
      lastSnowballSeen = data.snowballUntil;
      snowballTaps = 0;
    }

    const snowballActive = data.snowballUntil && data.snowballUntil > RoomAPI.now() && snowballTaps < 4;
    const sig = [
      meta.phase,
      meta.gameId,
      meta.roundId,
      rd.reveal ? '1' : '0',
      rd.submode || '',
      localSubmittedRound === meta.roundId ? 'sub' : 'nosub',
      data.mySubmission ? 'mysub' : 'nomysub',
      data.mySecret ? (data.mySecret.word || 'sec') : 'nosec',
      meta.phase === 'grinch' ? `g${grinchIdx}:${meta.grinch?.shield || 0}` : '',
      snowballActive ? `sb${snowballTaps}` : 'nosb',
      data.myScore
    ].join('|');

    if (sig === lastRenderSig) return;
    lastRenderSig = sig;

    if (localSubmittedRound && localSubmittedRound !== meta.roundId) {
      localSubmittedRound = null;
      localChoiceIdx = null;
      localGiftOutcome = null;
      grinchIdx = 0;
      grinchHits = 0;
    }

    let html = '';
    if (meta.phase === 'briefing') {
      if (meta.roundId && meta.roundId !== lastBriefingRoundId) {
        briefingLang = 'en';
        lastBriefingRoundId = meta.roundId;
      }
      const inst = GAME_INSTRUCTIONS[meta.gameId] || {};
      const title = `${inst.icon || '🎄'} ${(inst.en && inst.en.title) || 'Get Ready!'}`;
      html = `
        ${renderHeader(data)}
        <div class="card">
          <span class="eyebrow">📖 Pre-Game Briefing</span>
          <h2 style="margin:4px 0 6px;">${escapeHtml(title)}</h2>
          <p style="color:var(--text-secondary); font-size:0.9rem; margin:0 0 12px;">Read the rules while the teacher configures the round on the board.</p>
          ${renderInstructionsBox(meta.gameId, true, briefingLang)}
          ${renderReactionBar()}
        </div>
      `;
    } else if (meta.phase === 'lobby' || meta.phase === 'hub') {
      html = renderWaitScreen(data, 'You’re In! Watch the Board', 'The teacher will start the next Christmas game shortly.');
    } else if (meta.phase === 'podium') {
      html = renderWaitScreen(data, `Final Rank: #${data.myRank || 1} 🏆`, `Total Christmas Cup Score: ${data.myScore} points!`);
    } else if (meta.phase === 'gift') {
      html = renderGiftSteal(data, rd);
    } else if (meta.phase === 'grinch') {
      html = renderGrinchBoss(data, rd);
    } else if (meta.phase === 'playing') {
      if (meta.gameId === 'verbolab' && rd.type === 'type2') {
        html = renderVerboLabTyping(data, rd);
      } else if (meta.gameId === 'pasapalabra') {
        html = renderPasapalabra(data, rd);
      } else if (meta.gameId === 'hiddenword') {
        html = renderHiddenWord(data, rd);
      } else if (meta.gameId === 'hotseat') {
        html = renderHotSeat(data, rd);
      } else if (rd.type === 'choice') {
        html = renderChoiceController(data, rd);
      } else {
        html = renderWaitScreen(data, rd.title || 'Watch the Board!', rd.subtitle || 'Get ready for the next challenge...');
      }
    } else {
      html = renderWaitScreen(data, 'Polar Christmas Hub', 'Waiting for the teacher...');
    }

    if (snowballActive) {
      html += `
        <div class="snowball-overlay">
          <div style="font-weight:900; font-size:1.4rem;">❄️ SNOWBALLED BY A RIVAL!</div>
          <p>Tap the snowball ${4 - snowballTaps} more time(s) to wipe your screen!</p>
          <button type="button" class="snowball-splat-btn" id="st-melt-snow">☃️</button>
        </div>
      `;
    }

    container.innerHTML = html;
    wireHeaderAndReactions();
    wireRoundActions(data);
  }

  function wireRoundActions(data) {
    const meta = data.meta;
    const rd = meta.roundData || {};
    const roundId = meta.roundId;

    const meltBtn = container.querySelector('#st-melt-snow');
    if (meltBtn) {
      meltBtn.onclick = () => {
        SFX.snowball();
        snowballTaps++;
        lastRenderSig = '';
        if (latestData) renderFromData(latestData);
      };
    }

    wireInstructionsBox(container, nextLang => {
      briefingLang = nextLang;
    });

    // 4-Choice buttons
    container.querySelectorAll('.choice-btn[data-idx]').forEach(btn => {
      btn.onclick = async () => {
        const idx = Number(btn.dataset.idx);
        localSubmittedRound = roundId;
        localChoiceIdx = idx;
        SFX.tick();
        lastRenderSig = '';
        renderFromData(latestData);
        try {
          await RoomAPI.submitAnswer(ctx.pin, ctx.playerId, roundId, 'choice', idx);
        } catch (err) { ctx.toast(err.message); }
      };
    });

    // VerboLab 2-form typing
    const verbSend = container.querySelector('#st-verb-submit');
    if (verbSend) {
      const submitVerb = async () => {
        const payload = {};
        container.querySelectorAll('.st-verb-in').forEach(inp => {
          payload[inp.dataset.key] = inp.value.trim();
        });
        localSubmittedRound = roundId;
        SFX.tick();
        lastRenderSig = '';
        renderFromData(latestData);
        try {
          await RoomAPI.submitAnswer(ctx.pin, ctx.playerId, roundId, 'type2', payload);
        } catch (err) { ctx.toast(err.message); }
      };
      verbSend.onclick = submitVerb;
      container.querySelectorAll('.st-verb-in').forEach(inp => {
        inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); submitVerb(); } };
      });
    }

    // Pasapalabra mass answer
    const roscoSend = container.querySelector('#st-rosco-send');
    if (roscoSend) {
      const roscoIn = container.querySelector('#st-rosco-in');
      const submitRosco = async () => {
        const val = roscoIn?.value.trim() || '';
        if (!val) return;
        localSubmittedRound = roundId;
        SFX.tick();
        lastRenderSig = '';
        renderFromData(latestData);
        try {
          await RoomAPI.submitAnswer(ctx.pin, ctx.playerId, roundId, 'rosco', val);
        } catch (err) { ctx.toast(err.message); }
      };
      roscoSend.onclick = submitRosco;
      if (roscoIn) {
        roscoIn.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); submitRosco(); } };
      }
    }

    // Pasapalabra buzzer
    const roscoBuzz = container.querySelector('#st-rosco-buzz');
    if (roscoBuzz) {
      roscoBuzz.onclick = async () => {
        localSubmittedRound = roundId;
        SFX.buzz();
        lastRenderSig = '';
        renderFromData(latestData);
        try {
          await RoomAPI.submitAnswer(ctx.pin, ctx.playerId, roundId, 'buzz', true);
        } catch (err) { ctx.toast(err.message); }
      };
    }

    // Hidden Word Suspect Radar vote
    container.querySelectorAll('.st-hw-vote').forEach(btn => {
      btn.onclick = async () => {
        const word = btn.dataset.word;
        localSubmittedRound = roundId;
        SFX.tick();
        lastRenderSig = '';
        renderFromData(latestData);
        try {
          await RoomAPI.submitAnswer(ctx.pin, ctx.playerId, roundId, 'suspect_vote', word);
        } catch (err) { ctx.toast(err.message); }
      };
    });

    // Hot Seat Taboo Buzz
    const tabooBuzz = container.querySelector('#st-taboo-buzz');
    if (tabooBuzz) {
      tabooBuzz.onclick = async () => {
        SFX.wrong();
        try {
          await RoomAPI.submitAnswer(ctx.pin, ctx.playerId, roundId, 'taboo_buzz', Date.now(), { allowUpdate: true });
          ctx.toast('Taboo signal sent to board!');
        } catch (_) { }
      };
    }

    // Gift Steal box
    container.querySelectorAll('.st-gift').forEach(btn => {
      btn.onclick = async () => {
        const boxIdx = Number(btn.dataset.box);
        const effects = (rd.boxes && rd.boxes[boxIdx]) || { label: '+200 Bonus Points!', id: 'bonus200' };
        localSubmittedRound = roundId;
        localGiftOutcome = effects.label;
        SFX.giftOpen();
        lastRenderSig = '';
        renderFromData(latestData);
        try {
          await RoomAPI.submitAnswer(ctx.pin, ctx.playerId, roundId, 'gift', boxIdx);
        } catch (err) { ctx.toast(err.message); }
      };
    });

    // Grinch Co-op rapid questions
    container.querySelectorAll('.st-grinch-opt').forEach(btn => {
      btn.onclick = async () => {
        const idx = Number(btn.dataset.idx);
        const q = (rd.questions || [])[grinchIdx % Math.max(1, (rd.questions || []).length)];
        const isOk = q && idx === q.correctIdx;
        if (isOk) {
          grinchHits++;
          SFX.correct();
        } else {
          SFX.wrong();
        }
        grinchIdx++;
        lastRenderSig = '';
        renderFromData(latestData);
        try {
          await RoomAPI.submitAnswer(ctx.pin, ctx.playerId, roundId, 'grinch_hit', idx, { correct: isOk });
        } catch (_) { }
      };
    });
  }

  async function pollLoop() {
    if (stopped) return;
    try {
      const data = await RoomAPI.playerPoll(ctx.pin, ctx.playerId);
      renderFromData(data);
    } catch (err) {
      if (err && err.status === 404) {
        ctx.toast('Session ended or room closed.');
        ctx.onLeave();
        return;
      }
    }
    if (!stopped) {
      pollTimer = setTimeout(pollLoop, 1100);
    }
  }

  pollLoop();

  return () => {
    stopped = true;
    clearTimeout(pollTimer);
  };
}

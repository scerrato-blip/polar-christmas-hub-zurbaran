import crypto from 'node:crypto';

export const config = {
  path: '/api/room'
};

const NO_STORE_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store, no-cache, must-revalidate'
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: NO_STORE_HEADERS
  });
}

function getExpectedTeacherPassword() {
  try {
    if (typeof Netlify !== 'undefined' && Netlify.env && typeof Netlify.env.get === 'function') {
      const val = Netlify.env.get('TEACHER_PASSWORD');
      if (val) return String(val).trim();
    }
  } catch (_) { }
  return String(process.env.TEACHER_PASSWORD || 'zurbaran2026').trim();
}

function createMemoryStore() {
  if (!globalThis.__POLAR_MEM_STORE__) {
    globalThis.__POLAR_MEM_STORE__ = new Map();
  }
  const map = globalThis.__POLAR_MEM_STORE__;
  return {
    async get(key, opts = {}) {
      if (!map.has(key)) return null;
      const raw = map.get(key);
      if (opts && opts.type === 'json') {
        return JSON.parse(raw);
      }
      return raw;
    },
    async setJSON(key, value) {
      map.set(key, JSON.stringify(value));
      return { modified: true };
    },
    async delete(key) {
      map.delete(key);
    },
    async list({ prefix = '' } = {}) {
      const blobs = [];
      for (const k of map.keys()) {
        if (k.startsWith(prefix)) blobs.push({ key: k });
      }
      return { blobs };
    }
  };
}

let cachedMemStore = null;
async function getRoomStore() {
  if (process.env.POLAR_FORCE_MEM_STORE === '1') {
    if (!cachedMemStore) cachedMemStore = createMemoryStore();
    return cachedMemStore;
  }
  try {
    const { getStore } = await import('@netlify/blobs');
    return getStore({ name: 'christmas-rooms', consistency: 'strong' });
  } catch (_) {
    if (!cachedMemStore) cachedMemStore = createMemoryStore();
    return cachedMemStore;
  }
}

async function listJsonByPrefix(store, prefix) {
  const res = await store.list({ prefix });
  const keys = (res && res.blobs ? res.blobs : []).map(b => b.key);
  if (!keys.length) return [];
  const items = await Promise.all(
    keys.map(k => store.get(k, { type: 'json' }).catch(() => null))
  );
  return items.filter(Boolean);
}

function normalizePin(raw) {
  return String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
}

async function generateUniquePin(store) {
  for (let i = 0; i < 15; i++) {
    const pin = String(Math.floor(1000 + Math.random() * 9000));
    const existing = await store.get(`room/${pin}/meta`, { type: 'json' }).catch(() => null);
    if (!existing) return pin;
  }
  return String(Math.floor(10000 + Math.random() * 89999));
}

function sanitizeRoundData(roundData) {
  if (!roundData || typeof roundData !== 'object') return null;
  const clone = { ...roundData };
  if (!clone.reveal) {
    delete clone.correctAnswer;
    delete clone.correctIdx;
    delete clone.expected;
    delete clone.accepted;
    delete clone.secretWord;
    delete clone.explanation;
  }
  return clone;
}

export default async (req) => {
  const store = await getRoomStore();
  const url = new URL(req.url);
  const method = req.method.toUpperCase();

  try {
    if (method === 'GET') {
      const action = url.searchParams.get('action') || '';
      const pin = normalizePin(url.searchParams.get('pin'));
      if (!pin) return json({ error: 'Missing room PIN' }, 400);

      const meta = await store.get(`room/${pin}/meta`, { type: 'json' }).catch(() => null);
      if (!meta) return json({ error: 'Room not found' }, 404);

      if (action === 'host_poll') {
        const hostToken = String(url.searchParams.get('hostToken') || '');
        if (!hostToken || hostToken !== meta.hostToken) {
          return json({ error: 'Unauthorized host token' }, 403);
        }
        const [players, answers, rawReactions] = await Promise.all([
          listJsonByPrefix(store, `room/${pin}/player/`),
          meta.roundId ? listJsonByPrefix(store, `room/${pin}/ans/${meta.roundId}/`) : Promise.resolve([]),
          listJsonByPrefix(store, `room/${pin}/react/`)
        ]);
        const cutoff = Date.now() - 6000;
        const reactions = rawReactions.filter(r => Number(r.ts) >= cutoff);
        players.sort((a, b) => (a.joinedAt || 0) - (b.joinedAt || 0));
        answers.sort((a, b) => (a.ts || 0) - (b.ts || 0));
        return json({ ok: true, meta, players, answers, reactions, serverNow: Date.now() });
      }

      if (action === 'player_poll') {
        const playerId = String(url.searchParams.get('playerId') || '');
        if (!playerId) return json({ error: 'Missing playerId' }, 400);

        const [players, mySubmission] = await Promise.all([
          listJsonByPrefix(store, `room/${pin}/player/`),
          meta.roundId
            ? store.get(`room/${pin}/ans/${meta.roundId}/${playerId}`, { type: 'json' }).catch(() => null)
            : Promise.resolve(null)
        ]);

        const me = players.find(p => p.id === playerId);
        if (!me) {
          return json({ error: 'Player not in room', kicked: true }, 404);
        }

        const scoresMap = meta.scores || {};
        const streaksMap = meta.streaks || {};
        const leaderboardFull = players
          .map(p => ({
            id: p.id,
            name: p.name,
            avatar: p.avatar,
            score: Number(scoresMap[p.id] || 0),
            streak: Number(streaksMap[p.id] || 0)
          }))
          .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));

        const myRankIdx = leaderboardFull.findIndex(p => p.id === playerId);
        const myScore = Number(scoresMap[playerId] || 0);
        const myStreak = Number(streaksMap[playerId] || 0);

        let mySecret = null;
        if (meta.secretPayload) {
          if (meta.secretTargetId) {
            mySecret = playerId === meta.secretTargetId ? meta.secretPayload : null;
          } else if (meta.secretExcludeId) {
            mySecret = playerId !== meta.secretExcludeId ? meta.secretPayload : null;
          }
        }

        const safeMeta = {
          pin: meta.pin,
          course: meta.course,
          unitScope: meta.unitScope,
          includeChristmas: !!meta.includeChristmas,
          giftStealEnabled: !!meta.giftStealEnabled,
          grinchEnabled: !!meta.grinchEnabled,
          phase: meta.phase,
          gameId: meta.gameId,
          roundId: meta.roundId,
          roundData: sanitizeRoundData(meta.roundData),
          secretTargetId: meta.secretTargetId || null,
          secretExcludeId: meta.secretExcludeId || null,
          grinch: meta.grinch || null,
          adventOpened: meta.adventOpened || [],
          cupRoundCount: Number(meta.cupRoundCount || 0),
          updatedAt: meta.updatedAt
        };

        const snowballUntil = Number((meta.snowballed && meta.snowballed[playerId]) || 0);

        return json({
          ok: true,
          meta: safeMeta,
          mySecret,
          mySubmission,
          myScore,
          myStreak,
          myRank: myRankIdx >= 0 ? myRankIdx + 1 : null,
          leaderboard: leaderboardFull.slice(0, 5),
          playersCount: players.length,
          snowballUntil: snowballUntil > Date.now() ? snowballUntil : 0,
          serverNow: Date.now()
        });
      }

      return json({ error: 'Unknown GET action' }, 400);
    }

    if (method === 'POST') {
      const body = await req.json().catch(() => ({}));
      const action = String(body.action || '');
      const expectedPw = getExpectedTeacherPassword();

      if (action === 'verify_teacher') {
        const pw = String(body.teacherPassword || '').trim();
        if (pw !== expectedPw) {
          return json({ ok: false, error: 'Invalid teacher password' }, 403);
        }
        return json({ ok: true, serverNow: Date.now() });
      }

      if (action === 'create_room') {
        const pw = String(body.teacherPassword || '').trim();
        if (pw !== expectedPw) {
          return json({ error: 'Invalid teacher password' }, 403);
        }
        const pin = await generateUniquePin(store);
        const hostToken = crypto.randomBytes(16).toString('hex');
        const now = Date.now();
        const meta = {
          pin,
          hostToken,
          mode: body.mode === 'turn' ? 'turn' : 'live',
          course: String(body.course || '3ESO'),
          unitScope: body.unitScope === 'all' ? 'all' : 'dec',
          includeChristmas: body.includeChristmas !== false,
          giftStealEnabled: body.giftStealEnabled !== false,
          grinchEnabled: body.grinchEnabled !== false,
          phase: 'lobby',
          gameId: null,
          roundId: null,
          roundData: null,
          secretPayload: null,
          secretTargetId: null,
          secretExcludeId: null,
          scores: {},
          streaks: {},
          snowballed: {},
          adventOpened: [],
          grinch: null,
          cupRoundCount: 0,
          createdAt: now,
          updatedAt: now,
          expiresAt: now + 12 * 60 * 60 * 1000
        };
        await store.setJSON(`room/${pin}/meta`, meta);
        return json({ ok: true, pin, hostToken, meta, serverNow: now });
      }

      if (action === 'teacher_reconnect') {
        const pw = String(body.teacherPassword || '').trim();
        if (pw !== expectedPw) {
          return json({ error: 'Invalid teacher password' }, 403);
        }
        const pin = normalizePin(body.pin);
        if (!pin) return json({ error: 'Enter a Room PIN' }, 400);
        const meta = await store.get(`room/${pin}/meta`, { type: 'json' }).catch(() => null);
        if (!meta) return json({ error: 'Room PIN not found' }, 404);
        return json({ ok: true, pin, hostToken: meta.hostToken, meta, serverNow: Date.now() });
      }

      if (action === 'join_room') {
        const pin = normalizePin(body.pin);
        const name = String(body.name || '').trim().replace(/\s+/g, ' ').slice(0, 24);
        const avatar = String(body.avatar || '🦌').slice(0, 8);
        if (!pin) return json({ error: 'Enter the 4-digit Room PIN' }, 400);
        if (!name) return json({ error: 'Enter your name to join' }, 400);

        const meta = await store.get(`room/${pin}/meta`, { type: 'json' }).catch(() => null);
        if (!meta) return json({ error: 'Room PIN not found. Check the board!' }, 404);

        const playerId = 'p_' + crypto.randomBytes(6).toString('hex');
        const now = Date.now();
        const player = { id: playerId, name, avatar, joinedAt: now, lastSeen: now };
        await store.setJSON(`room/${pin}/player/${playerId}`, player);

        return json({
          ok: true,
          pin,
          playerId,
          player,
          roomSummary: {
            course: meta.course,
            phase: meta.phase,
            gameId: meta.gameId
          },
          serverNow: now
        });
      }

      if (action === 'host_update') {
        const pin = normalizePin(body.pin);
        const hostToken = String(body.hostToken || '');
        const meta = await store.get(`room/${pin}/meta`, { type: 'json' }).catch(() => null);
        if (!meta) return json({ error: 'Room not found' }, 404);
        if (!hostToken || hostToken !== meta.hostToken) {
          return json({ error: 'Unauthorized host token' }, 403);
        }
        const patch = body.patch && typeof body.patch === 'object' ? body.patch : {};
        const allowedKeys = [
          'mode',
          'course',
          'unitScope',
          'includeChristmas',
          'giftStealEnabled',
          'grinchEnabled',
          'phase',
          'gameId',
          'roundId',
          'roundData',
          'secretPayload',
          'secretTargetId',
          'secretExcludeId',
          'scores',
          'streaks',
          'snowballed',
          'adventOpened',
          'grinch',
          'cupRoundCount'
        ];
        const nextMeta = { ...meta };
        for (const k of allowedKeys) {
          if (Object.prototype.hasOwnProperty.call(patch, k)) {
            nextMeta[k] = patch[k];
          }
        }
        nextMeta.updatedAt = Date.now();
        await store.setJSON(`room/${pin}/meta`, nextMeta);
        return json({ ok: true, meta: nextMeta, serverNow: nextMeta.updatedAt });
      }

      if (action === 'kick_player') {
        const pin = normalizePin(body.pin);
        const hostToken = String(body.hostToken || '');
        const playerId = String(body.playerId || '');
        const meta = await store.get(`room/${pin}/meta`, { type: 'json' }).catch(() => null);
        if (!meta) return json({ error: 'Room not found' }, 404);
        if (!hostToken || hostToken !== meta.hostToken) {
          return json({ error: 'Unauthorized host token' }, 403);
        }
        if (playerId) {
          await store.delete(`room/${pin}/player/${playerId}`);
          if (meta.scores && Object.prototype.hasOwnProperty.call(meta.scores, playerId)) {
            const nextScores = { ...meta.scores };
            delete nextScores[playerId];
            meta.scores = nextScores;
            meta.updatedAt = Date.now();
            await store.setJSON(`room/${pin}/meta`, meta);
          }
        }
        return json({ ok: true, serverNow: Date.now() });
      }

      if (action === 'submit_answer') {
        const pin = normalizePin(body.pin);
        const playerId = String(body.playerId || '');
        const roundId = String(body.roundId || '');
        const type = String(body.type || 'choice');
        if (!pin || !playerId || !roundId) return json({ error: 'Missing required fields' }, 400);

        const [meta, player] = await Promise.all([
          store.get(`room/${pin}/meta`, { type: 'json' }).catch(() => null),
          store.get(`room/${pin}/player/${playerId}`, { type: 'json' }).catch(() => null)
        ]);
        if (!meta) return json({ error: 'Room not found' }, 404);
        if (!player) return json({ error: 'Player not in room' }, 404);
        if (meta.roundId !== roundId) {
          return json({ ok: false, stale: true, error: 'Round already changed' }, 200);
        }

        const ansKey = `room/${pin}/ans/${roundId}/${playerId}`;
        const existing = await store.get(ansKey, { type: 'json' }).catch(() => null);
        const now = Date.now();

        if (type === 'grinch_hit') {
          const prevHits = Number((existing && existing.hits) || 0);
          const payload = {
            playerId,
            name: player.name,
            avatar: player.avatar,
            type: 'grinch_hit',
            hits: prevHits + (body.correct ? 1 : 0),
            attempts: Number((existing && existing.attempts) || 0) + 1,
            ts: now
          };
          await store.setJSON(ansKey, payload);
          return json({ ok: true, submission: payload, serverNow: now });
        }

        if (existing && !body.allowUpdate) {
          return json({ ok: true, alreadySubmitted: true, submission: existing, serverNow: now });
        }

        const payload = {
          playerId,
          name: player.name,
          avatar: player.avatar,
          type,
          value: body.value ?? null,
          ts: now
        };
        await store.setJSON(ansKey, payload);
        return json({ ok: true, submission: payload, serverNow: now });
      }

      if (action === 'send_reaction') {
        const pin = normalizePin(body.pin);
        const playerId = String(body.playerId || '');
        const emoji = String(body.emoji || '❄️').slice(0, 8);
        if (!pin || !playerId) return json({ error: 'Missing fields' }, 400);

        const player = await store.get(`room/${pin}/player/${playerId}`, { type: 'json' }).catch(() => null);
        if (!player) return json({ error: 'Player not found' }, 404);

        const payload = {
          playerId,
          name: player.name,
          avatar: player.avatar,
          emoji,
          ts: Date.now(),
          nonce: Math.random().toString(36).slice(2, 8)
        };
        await store.setJSON(`room/${pin}/react/${playerId}`, payload);
        return json({ ok: true, serverNow: payload.ts });
      }

      return json({ error: 'Unknown POST action' }, 400);
    }

    return json({ error: 'Method not allowed' }, 405);
  } catch (err) {
    console.error('Room API Error:', err);
    return json({ error: err.message || 'Internal server error' }, 500);
  }
};

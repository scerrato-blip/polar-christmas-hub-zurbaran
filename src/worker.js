import { DurableObject } from 'cloudflare:workers';

const JSON_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type'
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: JSON_HEADERS });
}

function randomHex(byteCount) {
  const bytes = new Uint8Array(byteCount);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
}

function randomInt(min, maxInclusive) {
  const span = maxInclusive - min + 1;
  const arr = new Uint32Array(1);
  crypto.getRandomValues(arr);
  return min + (arr[0] % span);
}

async function timingSafeEqualStr(a, b) {
  const enc = new TextEncoder();
  const [hashA, hashB] = await Promise.all([
    crypto.subtle.digest('SHA-256', enc.encode(String(a || ''))),
    crypto.subtle.digest('SHA-256', enc.encode(String(b || '')))
  ]);
  if (typeof crypto.subtle.timingSafeEqual === 'function') {
    return crypto.subtle.timingSafeEqual(hashA, hashB);
  }
  const viewA = new Uint8Array(hashA);
  const viewB = new Uint8Array(hashB);
  let diff = 0;
  for (let i = 0; i < viewA.length; i++) diff |= viewA[i] ^ viewB[i];
  return diff === 0;
}

function normalizePin(raw) {
  return String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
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

const ALLOWED_UPDATE_KEYS = [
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

export class RoomDO extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => {
      this.ctx.storage.sql.exec(`
        CREATE TABLE IF NOT EXISTS meta_doc (
          id INTEGER PRIMARY KEY CHECK (id = 1),
          json TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS players (
          id TEXT PRIMARY KEY,
          json TEXT NOT NULL,
          joined_at INTEGER NOT NULL
        );
        CREATE TABLE IF NOT EXISTS answers (
          round_id TEXT NOT NULL,
          player_id TEXT NOT NULL,
          json TEXT NOT NULL,
          ts INTEGER NOT NULL,
          PRIMARY KEY (round_id, player_id)
        );
        CREATE TABLE IF NOT EXISTS reactions (
          player_id TEXT PRIMARY KEY,
          json TEXT NOT NULL,
          ts INTEGER NOT NULL
        );
      `);
    });
  }

  async _getMeta() {
    const rows = this.ctx.storage.sql.exec('SELECT json FROM meta_doc WHERE id = 1').toArray();
    if (!rows.length) return null;
    try {
      const meta = JSON.parse(rows[0].json);
      if (meta && meta.expiresAt && Number(meta.expiresAt) < Date.now()) {
        await this.ctx.storage.deleteAll();
        this._ensureTables();
        return null;
      }
      return meta;
    } catch (_) {
      return null;
    }
  }

  _ensureTables() {
    this.ctx.storage.sql.exec(`
      CREATE TABLE IF NOT EXISTS meta_doc (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        json TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS players (
        id TEXT PRIMARY KEY,
        json TEXT NOT NULL,
        joined_at INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS answers (
        round_id TEXT NOT NULL,
        player_id TEXT NOT NULL,
        json TEXT NOT NULL,
        ts INTEGER NOT NULL,
        PRIMARY KEY (round_id, player_id)
      );
      CREATE TABLE IF NOT EXISTS reactions (
        player_id TEXT PRIMARY KEY,
        json TEXT NOT NULL,
        ts INTEGER NOT NULL
      );
    `);
  }

  async hasRoom() {
    return Boolean(await this._getMeta());
  }

  async createRoom(meta) {
    this.ctx.storage.sql.exec('DELETE FROM players');
    this.ctx.storage.sql.exec('DELETE FROM answers');
    this.ctx.storage.sql.exec('DELETE FROM reactions');
    this.ctx.storage.sql.exec(
      'INSERT OR REPLACE INTO meta_doc (id, json) VALUES (1, ?)',
      JSON.stringify(meta)
    );
    if (meta.expiresAt) {
      await this.ctx.storage.setAlarm(meta.expiresAt);
    }
    return { status: 200, body: { ok: true, pin: meta.pin, hostToken: meta.hostToken, meta, serverNow: meta.createdAt } };
  }

  async getMetaForReconnect() {
    const meta = await this._getMeta();
    if (!meta) return { status: 404, body: { error: 'Room PIN not found' } };
    return { status: 200, body: { ok: true, pin: meta.pin, hostToken: meta.hostToken, meta, serverNow: Date.now() } };
  }

  async hostPoll(hostToken) {
    const meta = await this._getMeta();
    if (!meta) return { status: 404, body: { error: 'Room not found' } };
    if (!hostToken || !(await timingSafeEqualStr(hostToken, meta.hostToken))) {
      return { status: 403, body: { error: 'Unauthorized host token' } };
    }
    const players = this.ctx.storage.sql
      .exec('SELECT json FROM players ORDER BY joined_at ASC')
      .toArray()
      .map(r => JSON.parse(r.json));
    const answers = meta.roundId
      ? this.ctx.storage.sql
          .exec('SELECT json FROM answers WHERE round_id = ? ORDER BY ts ASC', meta.roundId)
          .toArray()
          .map(r => JSON.parse(r.json))
      : [];
    const cutoff = Date.now() - 6000;
    this.ctx.storage.sql.exec('DELETE FROM reactions WHERE ts < ?', cutoff);
    const reactions = this.ctx.storage.sql
      .exec('SELECT json FROM reactions WHERE ts >= ?', cutoff)
      .toArray()
      .map(r => JSON.parse(r.json));

    return {
      status: 200,
      body: { ok: true, meta, players, answers, reactions, serverNow: Date.now() }
    };
  }

  async playerPoll(playerId) {
    const meta = await this._getMeta();
    if (!meta) return { status: 404, body: { error: 'Room not found' } };

    const players = this.ctx.storage.sql
      .exec('SELECT json FROM players ORDER BY joined_at ASC')
      .toArray()
      .map(r => JSON.parse(r.json));
    const me = players.find(p => p.id === playerId);
    if (!me) {
      return { status: 404, body: { error: 'Player not in room', kicked: true } };
    }

    let mySubmission = null;
    if (meta.roundId) {
      const ansRows = this.ctx.storage.sql
        .exec('SELECT json FROM answers WHERE round_id = ? AND player_id = ?', meta.roundId, playerId)
        .toArray();
      if (ansRows.length) mySubmission = JSON.parse(ansRows[0].json);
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
    const now = Date.now();

    return {
      status: 200,
      body: {
        ok: true,
        meta: safeMeta,
        mySecret,
        mySubmission,
        myScore,
        myStreak,
        myRank: myRankIdx >= 0 ? myRankIdx + 1 : null,
        leaderboard: leaderboardFull.slice(0, 5),
        playersCount: players.length,
        snowballUntil: snowballUntil > now ? snowballUntil : 0,
        serverNow: now
      }
    };
  }

  async joinRoom(name, avatar) {
    const meta = await this._getMeta();
    if (!meta) return { status: 404, body: { error: 'Room PIN not found. Check the board!' } };

    const playerId = 'p_' + randomHex(6);
    const now = Date.now();
    const player = { id: playerId, name, avatar, joinedAt: now, lastSeen: now };
    this.ctx.storage.sql.exec(
      'INSERT INTO players (id, json, joined_at) VALUES (?, ?, ?)',
      playerId,
      JSON.stringify(player),
      now
    );

    return {
      status: 200,
      body: {
        ok: true,
        pin: meta.pin,
        playerId,
        player,
        roomSummary: {
          course: meta.course,
          phase: meta.phase,
          gameId: meta.gameId
        },
        serverNow: now
      }
    };
  }

  async hostUpdate(hostToken, patch) {
    const meta = await this._getMeta();
    if (!meta) return { status: 404, body: { error: 'Room not found' } };
    if (!hostToken || !(await timingSafeEqualStr(hostToken, meta.hostToken))) {
      return { status: 403, body: { error: 'Unauthorized host token' } };
    }

    const nextMeta = { ...meta };
    if (patch && typeof patch === 'object') {
      for (const k of ALLOWED_UPDATE_KEYS) {
        if (Object.prototype.hasOwnProperty.call(patch, k)) {
          nextMeta[k] = patch[k];
        }
      }
    }
    nextMeta.updatedAt = Date.now();
    this.ctx.storage.sql.exec(
      'INSERT OR REPLACE INTO meta_doc (id, json) VALUES (1, ?)',
      JSON.stringify(nextMeta)
    );
    return { status: 200, body: { ok: true, meta: nextMeta, serverNow: nextMeta.updatedAt } };
  }

  async kickPlayer(hostToken, playerId) {
    const meta = await this._getMeta();
    if (!meta) return { status: 404, body: { error: 'Room not found' } };
    if (!hostToken || !(await timingSafeEqualStr(hostToken, meta.hostToken))) {
      return { status: 403, body: { error: 'Unauthorized host token' } };
    }
    if (playerId) {
      this.ctx.storage.sql.exec('DELETE FROM players WHERE id = ?', playerId);
      if (meta.scores && Object.prototype.hasOwnProperty.call(meta.scores, playerId)) {
        const nextScores = { ...meta.scores };
        delete nextScores[playerId];
        meta.scores = nextScores;
        meta.updatedAt = Date.now();
        this.ctx.storage.sql.exec(
          'INSERT OR REPLACE INTO meta_doc (id, json) VALUES (1, ?)',
          JSON.stringify(meta)
        );
      }
    }
    return { status: 200, body: { ok: true, serverNow: Date.now() } };
  }

  async submitAnswer({ playerId, roundId, type, value, correct, allowUpdate }) {
    const meta = await this._getMeta();
    if (!meta) return { status: 404, body: { error: 'Room not found' } };

    const pRows = this.ctx.storage.sql.exec('SELECT json FROM players WHERE id = ?', playerId).toArray();
    if (!pRows.length) return { status: 404, body: { error: 'Player not in room' } };
    const player = JSON.parse(pRows[0].json);

    if (meta.roundId !== roundId) {
      return { status: 200, body: { ok: false, stale: true, error: 'Round already changed' } };
    }

    const existingRows = this.ctx.storage.sql
      .exec('SELECT json FROM answers WHERE round_id = ? AND player_id = ?', roundId, playerId)
      .toArray();
    const existing = existingRows.length ? JSON.parse(existingRows[0].json) : null;
    const now = Date.now();

    if (type === 'grinch_hit') {
      const prevHits = Number((existing && existing.hits) || 0);
      const payload = {
        playerId,
        name: player.name,
        avatar: player.avatar,
        type: 'grinch_hit',
        hits: prevHits + (correct ? 1 : 0),
        attempts: Number((existing && existing.attempts) || 0) + 1,
        ts: now
      };
      this.ctx.storage.sql.exec(
        'INSERT OR REPLACE INTO answers (round_id, player_id, json, ts) VALUES (?, ?, ?, ?)',
        roundId,
        playerId,
        JSON.stringify(payload),
        now
      );
      return { status: 200, body: { ok: true, submission: payload, serverNow: now } };
    }

    if (existing && !allowUpdate) {
      return { status: 200, body: { ok: true, alreadySubmitted: true, submission: existing, serverNow: now } };
    }

    const payload = {
      playerId,
      name: player.name,
      avatar: player.avatar,
      type,
      value: value ?? null,
      ts: now
    };
    this.ctx.storage.sql.exec(
      'INSERT OR REPLACE INTO answers (round_id, player_id, json, ts) VALUES (?, ?, ?, ?)',
      roundId,
      playerId,
      JSON.stringify(payload),
      now
    );
    return { status: 200, body: { ok: true, submission: payload, serverNow: now } };
  }

  async sendReaction(playerId, emoji) {
    const meta = await this._getMeta();
    if (!meta) return { status: 404, body: { error: 'Room not found' } };

    const pRows = this.ctx.storage.sql.exec('SELECT json FROM players WHERE id = ?', playerId).toArray();
    if (!pRows.length) return { status: 404, body: { error: 'Player not found' } };
    const player = JSON.parse(pRows[0].json);

    const payload = {
      playerId,
      name: player.name,
      avatar: player.avatar,
      emoji,
      ts: Date.now(),
      nonce: randomHex(3)
    };
    this.ctx.storage.sql.exec(
      'INSERT OR REPLACE INTO reactions (player_id, json, ts) VALUES (?, ?, ?)',
      playerId,
      JSON.stringify(payload),
      payload.ts
    );
    return { status: 200, body: { ok: true, serverNow: payload.ts } };
  }

  async alarm() {
    await this.ctx.storage.deleteAll();
  }
}

async function generateUniquePin(env) {
  for (let i = 0; i < 15; i++) {
    const pin = String(randomInt(1000, 9999));
    const stub = env.ROOMS.getByName(`room:${pin}`);
    if (!(await stub.hasRoom())) return pin;
  }
  return String(randomInt(10000, 99999));
}

async function handleRoomApi(request, env) {
  const method = request.method.toUpperCase();
  if (method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: JSON_HEADERS });
  }

  const url = new URL(request.url);
  const expectedPw = env.TEACHER_PASSWORD || 'zurbaran2026';

  try {
    if (method === 'GET') {
      const action = url.searchParams.get('action') || '';
      const pin = normalizePin(url.searchParams.get('pin'));
      if (!pin) return json({ error: 'Missing room PIN' }, 400);

      const stub = env.ROOMS.getByName(`room:${pin}`);

      if (action === 'host_poll') {
        const hostToken = String(url.searchParams.get('hostToken') || '');
        const res = await stub.hostPoll(hostToken);
        return json(res.body, res.status);
      }

      if (action === 'player_poll') {
        const playerId = String(url.searchParams.get('playerId') || '');
        if (!playerId) return json({ error: 'Missing playerId' }, 400);
        const res = await stub.playerPoll(playerId);
        return json(res.body, res.status);
      }

      return json({ error: 'Unknown GET action' }, 400);
    }

    if (method === 'POST') {
      const body = await request.json().catch(() => ({}));
      const action = String(body.action || '');

      if (action === 'verify_teacher') {
        const pw = String(body.teacherPassword || '').trim();
        if (!(await timingSafeEqualStr(pw, expectedPw))) {
          return json({ ok: false, error: 'Invalid teacher password' }, 403);
        }
        return json({ ok: true, serverNow: Date.now() });
      }

      if (action === 'create_room') {
        const pw = String(body.teacherPassword || '').trim();
        if (!(await timingSafeEqualStr(pw, expectedPw))) {
          return json({ error: 'Invalid teacher password' }, 403);
        }
        const pin = await generateUniquePin(env);
        const hostToken = randomHex(16);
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
        const stub = env.ROOMS.getByName(`room:${pin}`);
        const res = await stub.createRoom(meta);
        return json(res.body, res.status);
      }

      if (action === 'teacher_reconnect') {
        const pw = String(body.teacherPassword || '').trim();
        if (!(await timingSafeEqualStr(pw, expectedPw))) {
          return json({ error: 'Invalid teacher password' }, 403);
        }
        const pin = normalizePin(body.pin);
        if (!pin) return json({ error: 'Enter a Room PIN' }, 400);
        const stub = env.ROOMS.getByName(`room:${pin}`);
        const res = await stub.getMetaForReconnect();
        return json(res.body, res.status);
      }

      if (action === 'join_room') {
        const pin = normalizePin(body.pin);
        const name = String(body.name || '').trim().replace(/\s+/g, ' ').slice(0, 24);
        const avatar = String(body.avatar || '🦌').slice(0, 8);
        if (!pin) return json({ error: 'Enter the 4-digit Room PIN' }, 400);
        if (!name) return json({ error: 'Enter your name to join' }, 400);
        const stub = env.ROOMS.getByName(`room:${pin}`);
        const res = await stub.joinRoom(name, avatar);
        return json(res.body, res.status);
      }

      if (action === 'host_update') {
        const pin = normalizePin(body.pin);
        if (!pin) return json({ error: 'Room not found' }, 404);
        const hostToken = String(body.hostToken || '');
        const stub = env.ROOMS.getByName(`room:${pin}`);
        const res = await stub.hostUpdate(hostToken, body.patch);
        return json(res.body, res.status);
      }

      if (action === 'kick_player') {
        const pin = normalizePin(body.pin);
        if (!pin) return json({ error: 'Room not found' }, 404);
        const hostToken = String(body.hostToken || '');
        const playerId = String(body.playerId || '');
        const stub = env.ROOMS.getByName(`room:${pin}`);
        const res = await stub.kickPlayer(hostToken, playerId);
        return json(res.body, res.status);
      }

      if (action === 'submit_answer') {
        const pin = normalizePin(body.pin);
        const playerId = String(body.playerId || '');
        const roundId = String(body.roundId || '');
        const type = String(body.type || 'choice');
        if (!pin || !playerId || !roundId) return json({ error: 'Missing required fields' }, 400);
        const stub = env.ROOMS.getByName(`room:${pin}`);
        const res = await stub.submitAnswer({
          playerId,
          roundId,
          type,
          value: body.value ?? null,
          correct: Boolean(body.correct),
          allowUpdate: Boolean(body.allowUpdate)
        });
        return json(res.body, res.status);
      }

      if (action === 'send_reaction') {
        const pin = normalizePin(body.pin);
        const playerId = String(body.playerId || '');
        const emoji = String(body.emoji || '❄️').slice(0, 8);
        if (!pin || !playerId) return json({ error: 'Missing fields' }, 400);
        const stub = env.ROOMS.getByName(`room:${pin}`);
        const res = await stub.sendReaction(playerId, emoji);
        return json(res.body, res.status);
      }

      return json({ error: 'Unknown POST action' }, 400);
    }

    return json({ error: 'Method not allowed' }, 405);
  } catch (err) {
    console.error('Worker Room API Error:', err);
    return json({ error: err.message || 'Internal server error' }, 500);
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/room') {
      return handleRoomApi(request, env);
    }
    return env.ASSETS.fetch(request);
  }
};

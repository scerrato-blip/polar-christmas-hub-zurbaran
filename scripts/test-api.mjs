import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PORT = 8899;
const BASE = `http://127.0.0.1:${PORT}`;

async function waitForServer(timeoutMs = 8000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const r = await fetch(`${BASE}/`);
      if (r.ok) return;
    } catch (_) { }
    await new Promise(r => setTimeout(r, 150));
  }
  throw new Error('Timed out waiting for dev-server.mjs');
}

async function apiPost(body) {
  const res = await fetch(`${BASE}/api/room`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  return { status: res.status, data: await res.json() };
}

async function apiGet(params) {
  const qs = new URLSearchParams(params);
  const res = await fetch(`${BASE}/api/room?${qs.toString()}`);
  return { status: res.status, data: await res.json() };
}

async function runTests() {
  const child = spawn(process.execPath, [path.join(ROOT, 'dev-server.mjs')], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(PORT), POLAR_FORCE_MEM_STORE: '1' },
    stdio: ['ignore', 'pipe', 'pipe']
  });

  try {
    await waitForServer();

    // 1. Static HTML & Branding check
    const htmlRes = await fetch(`${BASE}/`);
    assert.equal(htmlRes.status, 200);
    const html = await htmlRes.text();
    assert.ok(html.includes('Santi Cerrato'), 'HTML must include Santi Cerrato');
    assert.ok(html.includes('cerrato-logo.jpg'), 'HTML must include cerrato-logo.jpg');

    const qrRes = await fetch(`${BASE}/js/vendor/qrcode.js`);
    assert.equal(qrRes.status, 200);
    const qrText = await qrRes.text();
    assert.ok(qrText.length > 5000, 'qrcode.js must not be empty');
    assert.ok(qrText.includes('qrcode'), 'qrcode.js must define qrcode');

    // 2. Teacher password enforcement
    const badVerify = await apiPost({ action: 'verify_teacher', teacherPassword: 'wrong' });
    assert.equal(badVerify.status, 403);
    const okVerify = await apiPost({ action: 'verify_teacher', teacherPassword: 'zurbaran2026' });
    assert.equal(okVerify.status, 200);
    assert.equal(okVerify.data.ok, true);

    const badCreate = await apiPost({ action: 'create_room', teacherPassword: 'nope' });
    assert.equal(badCreate.status, 403);

    const roomRes = await apiPost({
      action: 'create_room',
      teacherPassword: 'zurbaran2026',
      course: '3ESO',
      unitScope: 'dec'
    });
    assert.equal(roomRes.status, 200);
    const { pin, hostToken } = roomRes.data;
    assert.ok(pin && hostToken);

    // 3. Teacher reconnect
    const badReconn = await apiPost({ action: 'teacher_reconnect', pin, teacherPassword: 'bad' });
    assert.equal(badReconn.status, 403);
    const okReconn = await apiPost({ action: 'teacher_reconnect', pin, teacherPassword: 'zurbaran2026' });
    assert.equal(okReconn.status, 200);
    assert.equal(okReconn.data.hostToken, hostToken);

    // 4. Two students join with ONLY name + avatar
    const j1 = await apiPost({ action: 'join_room', pin, name: 'Lucía', avatar: '🦌' });
    const j2 = await apiPost({ action: 'join_room', pin, name: 'Mateo', avatar: '🐧' });
    assert.equal(j1.status, 200);
    assert.equal(j2.status, 200);
    const luciaId = j1.data.playerId;
    const mateoId = j2.data.playerId;

    const hp1 = await apiGet({ action: 'host_poll', pin, hostToken });
    assert.equal(hp1.status, 200);
    assert.equal(hp1.data.players.length, 2);

    // 5. Hidden Word secret privacy + answer leak guard
    await apiPost({
      action: 'host_update',
      pin,
      hostToken,
      patch: {
        phase: 'playing',
        gameId: 'hiddenword',
        roundId: 'hw_test_1',
        secretTargetId: luciaId,
        secretExcludeId: null,
        secretPayload: { word: 'reindeer', es: 'reno' },
        roundData: { submode: 'speaking', reveal: false, correctAnswer: 'reindeer' }
      }
    });

    const pLuciaHW = await apiGet({ action: 'player_poll', pin, playerId: luciaId });
    const pMateoHW = await apiGet({ action: 'player_poll', pin, playerId: mateoId });
    assert.equal(pLuciaHW.data.mySecret?.word, 'reindeer', 'Speaker must receive secret word');
    assert.equal(pMateoHW.data.mySecret, null, 'Listener must NOT receive secret word');
    assert.equal(pMateoHW.data.meta.roundData.correctAnswer, undefined, 'Must not leak correctAnswer before reveal');

    // 6. Hot Seat exclusion privacy
    await apiPost({
      action: 'host_update',
      pin,
      hostToken,
      patch: {
        phase: 'playing',
        gameId: 'hotseat',
        roundId: 'hs_test_1',
        secretTargetId: null,
        secretExcludeId: luciaId,
        secretPayload: { word: 'mistletoe', taboo: ['kiss', 'plant', 'green'] },
        roundData: { guesserName: 'Lucía', reveal: false }
      }
    });

    const pLuciaHS = await apiGet({ action: 'player_poll', pin, playerId: luciaId });
    const pMateoHS = await apiGet({ action: 'player_poll', pin, playerId: mateoId });
    assert.equal(pLuciaHS.data.mySecret, null, 'Guesser in Hot Seat must NOT see card');
    assert.equal(pMateoHS.data.mySecret?.word, 'mistletoe', 'Classmate must see Hot Seat card');

    // 7. Answer submission, reaction, score update, and game switch keeping same PIN
    await apiPost({
      action: 'host_update',
      pin,
      hostToken,
      patch: {
        phase: 'playing',
        gameId: 'showdown',
        roundId: 'sd_test_1',
        secretTargetId: null,
        secretExcludeId: null,
        secretPayload: null,
        roundData: { type: 'choice', options: ['A', 'B', 'C', 'D'], reveal: false }
      }
    });

    const subRes = await apiPost({
      action: 'submit_answer',
      pin,
      playerId: mateoId,
      roundId: 'sd_test_1',
      type: 'choice',
      value: 2
    });
    assert.equal(subRes.status, 200);

    const reactRes = await apiPost({
      action: 'send_reaction',
      pin,
      playerId: luciaId,
      emoji: '❄️'
    });
    assert.equal(reactRes.status, 200);

    await apiPost({
      action: 'host_update',
      pin,
      hostToken,
      patch: {
        scores: { [mateoId]: 250, [luciaId]: 150 },
        gameId: 'verbolab'
      }
    });

    const hp2 = await apiGet({ action: 'host_poll', pin, hostToken });
    assert.equal(hp2.data.answers.length, 1);
    assert.equal(hp2.data.reactions.length, 1);
    assert.equal(hp2.data.meta.scores[mateoId], 250);
    assert.equal(hp2.data.meta.gameId, 'verbolab');
    assert.equal(hp2.data.meta.pin, pin);

    console.log('✅ All API, Teacher Auth (zurbaran2026), Privacy Shield & Cup Persistence tests passed!');
  } finally {
    child.kill('SIGTERM');
  }
}

runTests().catch(err => {
  console.error('❌ API tests failed:', err);
  process.exit(1);
});

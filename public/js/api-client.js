/* ============================================================================
 * REAL-TIME ROOM API CLIENT (/api/room)
 * Handles Host & Student calls, Teacher Password auth, and server clock sync.
 * ============================================================================ */

class RoomApiClient {
  constructor() {
    this.clockOffsetMs = 0;
  }

  now() {
    return Date.now() + this.clockOffsetMs;
  }

  _syncClock(serverNow) {
    if (typeof serverNow === 'number' && serverNow > 0) {
      this.clockOffsetMs = serverNow - Date.now();
    }
  }

  async _post(payload) {
    const res = await fetch('/api/room', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      cache: 'no-store',
      body: JSON.stringify(payload)
    });
    const data = await res.json().catch(() => ({}));
    if (data && data.serverNow) this._syncClock(data.serverNow);
    if (!res.ok) {
      const err = new Error(data.error || `Request failed (${res.status})`);
      err.status = res.status;
      throw err;
    }
    return data;
  }

  async _get(params) {
    const qs = new URLSearchParams(params);
    const res = await fetch(`/api/room?${qs.toString()}`, {
      method: 'GET',
      cache: 'no-store'
    });
    const data = await res.json().catch(() => ({}));
    if (data && data.serverNow) this._syncClock(data.serverNow);
    if (!res.ok) {
      const err = new Error(data.error || `Request failed (${res.status})`);
      err.status = res.status;
      err.data = data;
      throw err;
    }
    return data;
  }

  verifyTeacher(teacherPassword) {
    return this._post({ action: 'verify_teacher', teacherPassword });
  }

  createRoom(teacherPassword, settings = {}) {
    return this._post({ action: 'create_room', teacherPassword, ...settings });
  }

  teacherReconnect(pin, teacherPassword) {
    return this._post({ action: 'teacher_reconnect', pin, teacherPassword });
  }

  joinRoom(pin, name, avatar) {
    return this._post({ action: 'join_room', pin, name, avatar });
  }

  hostUpdate(pin, hostToken, patch) {
    return this._post({ action: 'host_update', pin, hostToken, patch });
  }

  kickPlayer(pin, hostToken, playerId) {
    return this._post({ action: 'kick_player', pin, hostToken, playerId });
  }

  submitAnswer(pin, playerId, roundId, type, value, extra = {}) {
    return this._post({
      action: 'submit_answer',
      pin,
      playerId,
      roundId,
      type,
      value,
      ...extra
    });
  }

  sendReaction(pin, playerId, emoji) {
    return this._post({ action: 'send_reaction', pin, playerId, emoji });
  }

  hostPoll(pin, hostToken) {
    return this._get({ action: 'host_poll', pin, hostToken });
  }

  playerPoll(pin, playerId) {
    return this._get({ action: 'player_poll', pin, playerId });
  }
}

export const RoomAPI = new RoomApiClient();

export function renderQrSvg(urlText, cellSize = 6) {
  if (typeof window === 'undefined' || typeof window.qrcode !== 'function') {
    return `<div style="padding:18px; color:#0f172a; font-weight:700;">${urlText}</div>`;
  }
  const qr = window.qrcode(0, 'M');
  qr.addData(String(urlText));
  qr.make();
  return qr.createSvgTag(cellSize, 2);
}

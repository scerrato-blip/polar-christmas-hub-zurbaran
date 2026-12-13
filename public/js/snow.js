/* ============================================================================
 * 60FPS POLAR SNOWFALL CANVAS + FLOATING MOBILE REACTION SPAWNER
 * ============================================================================ */

export function initSnowfall() {
  const canvas = document.getElementById('snow-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let w = 0;
  let h = 0;
  const flakes = [];
  const COUNT = window.innerWidth < 640 ? 38 : 75;

  function resize() {
    w = canvas.width = window.innerWidth;
    h = canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener('resize', resize);

  for (let i = 0; i < COUNT; i++) {
    flakes.push({
      x: Math.random() * (w || 1200),
      y: Math.random() * (h || 800),
      r: 1.2 + Math.random() * 2.8,
      vy: 0.4 + Math.random() * 1.1,
      vx: (Math.random() - 0.5) * 0.45,
      alpha: 0.25 + Math.random() * 0.55
    });
  }

  function frame() {
    ctx.clearRect(0, 0, w, h);
    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    for (const f of flakes) {
      f.y += f.vy;
      f.x += f.vx + Math.sin(f.y * 0.01) * 0.25;
      if (f.y > h + 6) {
        f.y = -6;
        f.x = Math.random() * w;
      }
      if (f.x > w + 6) f.x = -6;
      if (f.x < -6) f.x = w + 6;

      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fillStyle = isLight ? `rgba(2, 132, 199, ${f.alpha * 0.45})` : `rgba(255, 255, 255, ${f.alpha})`;
      ctx.fill();
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

const seenReactionNonces = new Set();

export function spawnReaction(emoji, name = '', nonce = '') {
  if (nonce) {
    if (seenReactionNonces.has(nonce)) return;
    seenReactionNonces.add(nonce);
    if (seenReactionNonces.size > 160) {
      const first = seenReactionNonces.values().next().value;
      seenReactionNonces.delete(first);
    }
  }
  const layer = document.getElementById('reactions-layer');
  if (!layer) return;
  const el = document.createElement('div');
  el.className = 'floating-reaction';
  const left = 10 + Math.random() * 76;
  el.style.left = `${left}%`;
  el.innerHTML = `<span class="rx-emoji">${emoji}</span>${name ? `<span class="rx-name">${escapeHtml(name)}</span>` : ''}`;
  layer.appendChild(el);
  setTimeout(() => el.remove(), 3300);
}

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

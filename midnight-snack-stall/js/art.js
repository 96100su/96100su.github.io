// 그림: 모두 코드로 직접 그린 원본이에요. All art is drawn in code (original).
(function () {
  const ART = {};
  const TAU = Math.PI * 2;
  const C = {
    night1: '#0a1230', night2: '#1c2b63', lantern: '#ff9a3c', lanternHi: '#ffd37a',
    tent: '#d8342f', tentDark: '#9d1f23', wood: '#8a5432', woodDark: '#5e3620', woodHi: '#b0744a',
    ink: '#fff6e6', coin: '#f7c845', coinDark: '#b8862a',
    dok: '#2fb3a3', dokDark: '#1d7f74', egg: '#f3efff', eggDark: '#b9addf',
    fox: '#f4b23c', foxDark: '#c9821e', sauce: '#e5462f', cake: '#fff3e3'
  };
  ART.C = C;

  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  ART.rr = rr;

  // 고정 난수 (같은 그림이 늘 같게)
  function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

  // ---------- 배경 (미리 그려 두는 부분) ----------
  const COUNTERS = [['#b0744a', '#8a5432'], ['#d2553f', '#9b2f27'], ['#c9b26a', '#9c8540']];
  ART.buildBackground = function (W, H, L, deco) {
    deco = deco || {};
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const c = cv.getContext('2d');
    const g = c.createLinearGradient(0, 0, 0, L.groundY);
    g.addColorStop(0, C.night1); g.addColorStop(1, C.night2);
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    const r = rng(7);
    // 별
    for (let i = 0; i < 90; i++) {
      c.fillStyle = `rgba(255,245,220,${0.25 + r() * 0.6})`;
      const s = r() < 0.1 ? 2.2 : 1.2;
      c.fillRect(r() * W, r() * L.groundY * 0.6, s, s);
    }
    // 달
    const mx = W * 0.82, my = L.groundY * 0.2;
    const mg = c.createRadialGradient(mx, my, 10, mx, my, 110);
    mg.addColorStop(0, 'rgba(255,240,200,0.35)'); mg.addColorStop(1, 'rgba(255,240,200,0)');
    c.fillStyle = mg; c.fillRect(mx - 120, my - 120, 240, 240);
    c.fillStyle = '#fff1c9'; c.beginPath(); c.arc(mx, my, 30, 0, TAU); c.fill();
    c.fillStyle = C.night1; c.beginPath(); c.arc(mx + 12, my - 6, 27, 0, TAU); c.fill();
    // 먼 건물 (기와 지붕 실루엣)
    function row(baseY, col, winCol, hMin, hMax, seed) {
      const rr2 = rng(seed); let x = -20;
      while (x < W + 40) {
        const w = 70 + rr2() * 110, h = hMin + rr2() * (hMax - hMin);
        c.fillStyle = col;
        c.fillRect(x, baseY - h, w, h + 4);
        if (rr2() < 0.45) { // 기와 지붕
          c.beginPath(); c.moveTo(x - 14, baseY - h); c.quadraticCurveTo(x + w / 2, baseY - h - 26, x + w + 14, baseY - h);
          c.lineTo(x + w + 4, baseY - h + 8); c.lineTo(x - 4, baseY - h + 8); c.closePath(); c.fill();
        }
        for (let wy = baseY - h + 18; wy < baseY - 14; wy += 22)
          for (let wx = x + 10; wx < x + w - 14; wx += 20)
            if (rr2() < 0.35) { c.fillStyle = winCol; c.fillRect(wx, wy, 9, 11); c.fillStyle = col; }
        x += w + 4 + rr2() * 10;
      }
    }
    row(L.groundY - 20, '#121c45', 'rgba(255,190,110,0.55)', 90, 200, 3);
    row(L.groundY, '#0c1434', 'rgba(255,170,90,0.8)', 50, 120, 11);
    // 골목 바닥
    const gg = c.createLinearGradient(0, L.groundY, 0, L.counterY);
    gg.addColorStop(0, '#2a2438'); gg.addColorStop(1, '#3b2f3e');
    c.fillStyle = gg; c.fillRect(0, L.groundY, W, L.counterY - L.groundY + 2);
    c.strokeStyle = 'rgba(0,0,0,0.18)'; c.lineWidth = 2;
    for (let y = L.groundY + 14; y < L.counterY; y += 18) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
    // 먼 포장마차 불빛
    const rr3 = rng(21);
    for (let i = 0; i < 6; i++) {
      const x = rr3() * W, y = L.groundY - 8;
      const lg = c.createRadialGradient(x, y, 4, x, y, 70);
      lg.addColorStop(0, 'rgba(255,150,70,0.45)'); lg.addColorStop(1, 'rgba(255,150,70,0)');
      c.fillStyle = lg; c.fillRect(x - 70, y - 70, 140, 140);
      c.fillStyle = i % 2 ? '#a82a2a' : '#c4552a';
      c.beginPath(); c.moveTo(x - 26, y - 10); c.quadraticCurveTo(x, y - 34, x + 26, y - 10); c.closePath(); c.fill();
    }
    // 카운터 (우리 쪽)
    const cy = L.counterY;
    const cc = COUNTERS[deco.counter >= 0 ? deco.counter : 0];
    c.fillStyle = cc[0]; c.fillRect(0, cy - 14, W, 16);
    c.fillStyle = cc[1]; c.fillRect(0, cy, W, H - cy);
    c.fillStyle = 'rgba(0,0,0,0.12)';
    if (deco.counter === 2) { for (let y = cy + 30; y < H; y += 46) c.fillRect(0, y, W, 4); }
    for (let x = 0; x < W; x += 90) c.fillRect(x, cy, 3, H - cy);
    const sg = c.createLinearGradient(0, cy, 0, cy + 40);
    sg.addColorStop(0, 'rgba(0,0,0,0.35)'); sg.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = sg; c.fillRect(0, cy, W, 40);
    return cv;
  };

  // 천막 앞 가장자리와 등불 줄 (조금씩 흔들림)
  const TENTS = [['#9d1f23', '#d8342f', '#ef5a3a'], ['#16234d', '#2d4a9a', '#e9eefc'], ['#8a4a12', '#e0852b', '#f3b04a']];
  ART.drawCanopy = function (ctx, W, L, t, deco) {
    deco = deco || {};
    const y0 = L.canopyY, tp = TENTS[deco.tent >= 0 ? deco.tent : 0];
    const top = Math.max(0, y0 - 120); // 세로로 긴 화면에선 천막 위로 밤하늘이 보여요
    if (top > 0) { // 포장마차 기둥과 지붕 나무
      ctx.fillStyle = '#3a2418'; ctx.fillRect(6, top, 16, L.counterY - top); ctx.fillRect(W - 22, top, 16, L.counterY - top);
      ctx.fillStyle = '#2b1b12'; ctx.fillRect(0, top - 10, W, 12);
    }
    ctx.fillStyle = tp[0]; ctx.fillRect(0, top, W, y0 + 6 - top);
    const n = Math.ceil(W / 80);
    for (let i = 0; i < n; i++) {
      const x = i * 80;
      ctx.fillStyle = i % 2 ? tp[1] : tp[2];
      ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x + 80, top); ctx.lineTo(x + 80, y0);
      ctx.quadraticCurveTo(x + 40, y0 + 26, x, y0); ctx.closePath(); ctx.fill();
    }
    // 등불 줄
    const sway = Math.sin(t * 1.3) * 3;
    ctx.strokeStyle = '#2b1b12'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, y0 + 20);
    ctx.quadraticCurveTo(W / 2, y0 + 70 + sway, W, y0 + 20); ctx.stroke();
    const count = Math.max(5, Math.round(W / 170));
    for (let i = 0; i < count; i++) {
      const u = (i + 0.5) / count, x = u * W;
      const y = (1 - u) * (1 - u) * (y0 + 20) + 2 * u * (1 - u) * (y0 + 70 + sway) + u * u * (y0 + 20);
      const lx = x + Math.sin(t * 1.7 + i) * 2;
      if (deco.lantern === 1) fishLantern(ctx, lx, y + 4, t + i);
      else if (deco.lantern === 2) starLantern(ctx, lx, y + 4, t + i);
      else lantern(ctx, lx, y + 4, t + i);
    }
    if (deco.sign >= 0) sign(ctx, W / 2, y0 + 8, deco.sign, t);
  };
  function glow(ctx, x, y, col) {
    const g = ctx.createRadialGradient(x, y, 4, x, y, 60);
    g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(x - 60, y - 60, 120, 120);
  }
  function fishLantern(ctx, x, y, t) {
    glow(ctx, x, y + 20, 'rgba(120,200,255,0.45)');
    ctx.fillStyle = '#2b1b12'; ctx.fillRect(x - 1, y - 6, 2, 10);
    ctx.save(); ctx.translate(x, y + 22); ctx.rotate(Math.sin(t * 1.5) * 0.12);
    ctx.fillStyle = '#7fd0ff'; ctx.beginPath(); ctx.ellipse(0, 0, 20, 12, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(30, -10); ctx.lineTo(30, 10); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8f7ff'; ctx.beginPath(); ctx.ellipse(-4, -3, 10, 5, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#1b2a4a'; ctx.beginPath(); ctx.arc(-11, -2, 2.5, 0, TAU); ctx.fill();
    ctx.restore();
  }
  function starLantern(ctx, x, y, t) {
    glow(ctx, x, y + 20, 'rgba(255,230,120,0.5)');
    ctx.fillStyle = '#2b1b12'; ctx.fillRect(x - 1, y - 6, 2, 10);
    ctx.save(); ctx.translate(x, y + 22); ctx.rotate(Math.sin(t) * 0.2);
    ctx.fillStyle = '#ffe27a'; ctx.beginPath();
    for (let i = 0; i < 10; i++) { const r = i % 2 ? 8 : 19, a = -Math.PI / 2 + i * Math.PI / 5; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    ctx.closePath(); ctx.fill(); ctx.restore();
  }
  function sign(ctx, x, y, kind, t) {
    const sw = Math.sin(t * 1.2) * 0.03;
    ctx.save(); ctx.translate(x, y); ctx.rotate(sw);
    ctx.strokeStyle = '#2b1b12'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-40, -14); ctx.lineTo(-40, 6); ctx.moveTo(40, -14); ctx.lineTo(40, 6); ctx.stroke();
    ctx.fillStyle = kind === 2 ? '#1c2b63' : '#6b3d22'; rr(ctx, -62, 4, 124, 46, 10); ctx.fill();
    ctx.strokeStyle = kind === 2 ? '#ffe27a' : '#e9c48a'; ctx.lineWidth = 3; rr(ctx, -58, 8, 116, 38, 8); ctx.stroke();
    if (kind === 0) { ART.food(ctx, 'tteok', -28, 30, 0.9); ART.food(ctx, 'eomuk', 4, 30, 0.7); ART.food(ctx, 'hotteok', 32, 32, 0.7); }
    else if (kind === 1) { ctx.save(); ctx.translate(0, 62); ctx.scale(0.28, 0.28); ART.customer(ctx, 'dokkaebi', 0, 0, 1, 'happy', t); ctx.restore(); }
    else { ctx.fillStyle = '#fff1c9'; ctx.beginPath(); ctx.arc(0, 27, 14, 0, TAU); ctx.fill(); ctx.fillStyle = '#1c2b63'; ctx.beginPath(); ctx.arc(6, 23, 12, 0, TAU); ctx.fill();
      for (let i = 0; i < 4; i++) { ctx.globalAlpha = 0.5 + Math.sin(t * 3 + i) * 0.5; ART.sparkle(ctx, -40 + i * 26 + (i > 1 ? 14 : 0), 18 + (i % 2) * 16, 5); } ctx.globalAlpha = 1; }
    ctx.restore();
  }
  ART.decoPreview = function (ctx, slot, idx, w, h) {
    // 작은 그림 (가게 창에서 씀)
    ctx.save();
    if (slot === 'tent') { const tp = TENTS[idx]; for (let i = 0; i < 4; i++) { ctx.fillStyle = i % 2 ? tp[1] : tp[2]; ctx.beginPath(); ctx.moveTo(i * w / 4, 0); ctx.lineTo((i + 1) * w / 4, 0); ctx.lineTo((i + 1) * w / 4, h * 0.55); ctx.quadraticCurveTo((i + 0.5) * w / 4, h * 0.85, i * w / 4, h * 0.55); ctx.fill(); } }
    else if (slot === 'lantern') { if (idx === 1) fishLantern(ctx, w / 2 - 6, h * 0.15, 0); else if (idx === 2) starLantern(ctx, w / 2, h * 0.15, 0); else lantern(ctx, w / 2, h * 0.15, 0); }
    else if (slot === 'counter') { const cc = COUNTERS[idx]; ctx.fillStyle = cc[0]; ctx.fillRect(0, h * 0.3, w, h * 0.15); ctx.fillStyle = cc[1]; ctx.fillRect(0, h * 0.45, w, h * 0.55); }
    else if (slot === 'sign') { ctx.translate(w / 2, h * 0.12); ctx.scale(0.62, 0.62); sign(ctx, 0, 0, idx, 0); }
    ctx.restore();
  };
  function lantern(ctx, x, y, t) {
    const glow = ctx.createRadialGradient(x, y + 20, 4, x, y + 20, 60);
    glow.addColorStop(0, 'rgba(255,170,80,0.45)'); glow.addColorStop(1, 'rgba(255,170,80,0)');
    ctx.fillStyle = glow; ctx.fillRect(x - 60, y - 40, 120, 120);
    ctx.fillStyle = '#2b1b12'; ctx.fillRect(x - 1, y - 6, 2, 8);
    ctx.fillStyle = '#5a2a12'; rr(ctx, x - 10, y, 20, 5, 2); ctx.fill();
    const lg = ctx.createLinearGradient(x - 16, 0, x + 16, 0);
    lg.addColorStop(0, '#e2662a'); lg.addColorStop(0.5, C.lanternHi); lg.addColorStop(1, '#e2662a');
    ctx.fillStyle = lg; ctx.beginPath(); ctx.ellipse(x, y + 20, 17, 16, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(120,40,10,0.35)'; ctx.lineWidth = 1.2;
    for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.ellipse(x, y + 20, Math.abs(k) * 10 + 3, 16, 0, 0, TAU); ctx.stroke(); }
    ctx.fillStyle = '#5a2a12'; rr(ctx, x - 9, y + 34, 18, 5, 2); ctx.fill();
    ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y + 39); ctx.lineTo(x + Math.sin(t) * 2, y + 50); ctx.stroke();
  }

  // ---------- 엽전 ----------
  ART.coin = function (ctx, x, y, r) {
    ctx.fillStyle = C.coinDark; ctx.beginPath(); ctx.arc(x, y + r * 0.15, r, 0, TAU); ctx.fill();
    ctx.fillStyle = C.coin; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    ctx.strokeStyle = C.coinDark; ctx.lineWidth = Math.max(1, r * 0.12);
    ctx.beginPath(); ctx.arc(x, y, r * 0.78, 0, TAU); ctx.stroke();
    ctx.fillStyle = '#3a2410'; const h = r * 0.34; ctx.fillRect(x - h, y - h, h * 2, h * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.arc(x - r * 0.45, y - r * 0.45, r * 0.18, 0, TAU); ctx.fill();
  };

  // ---------- 음식 아이콘 ----------
  // 재료 표시 (치즈·계란·씨앗): 음식 옆에 붙는 작은 동그라미
  ART.topping = function (ctx, tp, x, y, s, noBadge) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    if (!noBadge) { ctx.fillStyle = '#fff8ea'; ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#6b3a1f'; ctx.lineWidth = 2; ctx.stroke(); }
    if (tp === 'cheese') {
      ctx.fillStyle = '#ffcb2f'; ctx.beginPath(); ctx.moveTo(-8, 5); ctx.lineTo(8, 5); ctx.lineTo(7, -6); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#e8a514'; ctx.beginPath(); ctx.arc(2, 1, 1.8, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(5, -3, 1.2, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffcb2f'; ctx.beginPath(); ctx.ellipse(-3, 6, 2, 3.5, 0, 0, 7); ctx.fill();
    } else if (tp === 'egg') {
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(0, 0, 8, 6.5, -0.3, 0, 7); ctx.fill(); ctx.strokeStyle = '#d9cbb5'; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = '#ffb21f'; ctx.beginPath(); ctx.arc(0.5, 0, 3.6, 0, 7); ctx.fill();
    } else if (tp === 'seed') {
      ctx.fillStyle = '#c98b4a'; ctx.beginPath(); ctx.arc(0, 0, 7.5, 0, 7); ctx.fill();
      ctx.fillStyle = '#4a2a14';
      [[-3, -2, 0.5], [2, -3, -0.4], [3, 2, 0.9], [-2, 3, -1], [0, 0, 0.2]].forEach(([sx, sy, r]) => { ctx.save(); ctx.translate(sx, sy); ctx.rotate(r); ctx.beginPath(); ctx.ellipse(0, 0, 1.3, 2.4, 0, 0, 7); ctx.fill(); ctx.restore(); });
    }
    ctx.restore();
  };
  ART.foodTop = function (ctx, m, tp, x, y, s) { ART.food(ctx, m, x, y, s); if (tp) ART.topping(ctx, tp, x + 19 * s, y - 15 * s, 1.4 * s); };
  ART.food = function (ctx, kind, x, y, s) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    if (kind === 'tteok') {
      // 종이 그릇 + 빨간 떡볶이
      ctx.fillStyle = '#f3e1c4'; ctx.beginPath(); ctx.moveTo(-20, -4); ctx.lineTo(20, -4); ctx.lineTo(14, 16); ctx.lineTo(-14, 16); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#d14b3a'; ctx.fillRect(-19, 0, 38, 4);
      ctx.fillStyle = C.sauce; ctx.beginPath(); ctx.ellipse(0, -5, 21, 8, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = C.cake;
      for (const [cx, cy, a] of [[-9, -8, 0.4], [4, -10, -0.3], [10, -5, 0.6], [-2, -3, -0.2]]) {
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(a); rr(ctx, -7, -2.5, 14, 5, 2.5); ctx.fill(); ctx.restore();
      }
      ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.ellipse(-12, -6, 3, 2, 0, 0, TAU); ctx.fill();
    } else if (kind === 'eomuk') {
      // 꼬치 어묵: 접힌 어묵 세 겹
      ctx.strokeStyle = '#d9b27a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 24); ctx.lineTo(0, -26); ctx.stroke();
      for (let i = 0; i < 3; i++) {
        const yy = -16 + i * 11, xx = i % 2 ? 4 : -4;
        ctx.fillStyle = '#e9b870'; rr(ctx, xx - 13, yy - 6, 26, 12, 6); ctx.fill();
        ctx.strokeStyle = '#b07a3a'; ctx.lineWidth = 1.5; rr(ctx, xx - 13, yy - 6, 26, 12, 6); ctx.stroke();
        ctx.fillStyle = 'rgba(255,240,200,0.6)'; rr(ctx, xx - 8, yy - 4, 12, 3, 1.5); ctx.fill();
      }
    } else if (kind === 'sikhye') {
      // 놋그릇 식혜
      ctx.fillStyle = '#b8862a'; ctx.beginPath(); ctx.moveTo(-18, -6); ctx.quadraticCurveTo(-16, 14, 0, 14); ctx.quadraticCurveTo(16, 14, 18, -6); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#e0b04a'; ctx.beginPath(); ctx.ellipse(0, -6, 18, 6, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#fbf3de'; ctx.beginPath(); ctx.ellipse(0, -6, 15, 4.5, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#e8dcc0'; for (const [a, b] of [[-6, -6], [2, -7], [7, -5], [-1, -4]]) { ctx.beginPath(); ctx.ellipse(a, b, 2, 1, 0.5, 0, TAU); ctx.fill(); }
      ctx.fillStyle = '#d8342f'; ctx.beginPath(); ctx.arc(9, -7, 1.6, 0, TAU); ctx.fill();
    } else if (kind === 'hotteok') {
      ctx.fillStyle = '#f3e1c4'; rr(ctx, -20, -2, 40, 20, 4); ctx.fill();
      ctx.fillStyle = '#c7782e'; ctx.beginPath(); ctx.ellipse(0, -2, 19, 14, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#e39a45'; ctx.beginPath(); ctx.ellipse(-2, -4, 15, 10, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#7a3c12'; ctx.beginPath(); ctx.ellipse(3, 0, 6, 3, 0.3, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.ellipse(-8, -8, 5, 2.5, -0.4, 0, TAU); ctx.fill();
    } else if (kind === 'sundae') {
      // 종이 접시에 썬 순대 + 소금
      ctx.fillStyle = '#f3e1c4'; ctx.beginPath(); ctx.ellipse(0, 6, 23, 11, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#e2cca6'; ctx.beginPath(); ctx.ellipse(0, 8, 19, 7, 0, 0, TAU); ctx.fill();
      for (const [sx, sy] of [[-12, 0], [-3, -4], [7, -1], [-6, 5], [4, 5], [13, 4]]) {
        ctx.fillStyle = '#3b2230'; ctx.beginPath(); ctx.ellipse(sx, sy, 6.5, 5, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#5c3346'; ctx.beginPath(); ctx.ellipse(sx, sy, 4.8, 3.6, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#e8d6c4'; for (const [dx, dy] of [[-2, -1], [1.5, 0.5], [0, 1.6]]) { ctx.beginPath(); ctx.arc(sx + dx, sy + dy, 0.9, 0, TAU); ctx.fill(); }
        ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.beginPath(); ctx.ellipse(sx - 2, sy - 2.5, 2.5, 1, -0.3, 0, TAU); ctx.fill();
      }
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(18, -6, 4, 0, TAU); ctx.fill(); ctx.fillStyle = '#c9b89a'; ctx.beginPath(); ctx.arc(18, -6, 2.2, 0, TAU); ctx.fill();
    }
    ctx.restore();
  };

  // ---------- 조리대 ----------
  ART.station = function (ctx, kind, cx, cy, w, h, st, t) {
    ctx.save();
    // 받침 그림자
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(cx, cy + h * 0.38, w * 0.48, h * 0.14, 0, 0, TAU); ctx.fill();
    if (st.locked) {
      // 천 덮은 조리대
      ctx.fillStyle = '#4a3a55'; rr(ctx, cx - w * 0.44, cy - h * 0.28, w * 0.88, h * 0.62, 14); ctx.fill();
      ctx.fillStyle = '#6b557a';
      ctx.beginPath(); ctx.moveTo(cx - w * 0.46, cy - h * 0.22);
      ctx.quadraticCurveTo(cx, cy - h * 0.5, cx + w * 0.46, cy - h * 0.22);
      ctx.lineTo(cx + w * 0.42, cy + h * 0.3); ctx.quadraticCurveTo(cx, cy + h * 0.2, cx - w * 0.42, cy + h * 0.3); ctx.closePath(); ctx.fill();
      ART.food(ctx, kind, cx, cy - h * 0.08, 1.1 * (h / 130));
      ctx.globalAlpha = 0.5; ctx.fillStyle = '#231a2b'; rr(ctx, cx - w * 0.44, cy - h * 0.28, w * 0.88, h * 0.62, 14); ctx.fill(); ctx.globalAlpha = 1;
      // 자물쇠
      const ly = cy + h * 0.05;
      ctx.strokeStyle = '#e9d7a6'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(cx, ly - 14, 10, Math.PI, 0); ctx.stroke();
      ctx.fillStyle = '#e9d7a6'; rr(ctx, cx - 15, ly - 14, 30, 24, 5); ctx.fill();
      ctx.fillStyle = '#4a3a55'; ctx.beginPath(); ctx.arc(cx, ly - 4, 3.5, 0, TAU); ctx.fill();
      ctx.restore(); return;
    }
    const s = h / 130;
    if (kind === 'tteok') {
      // 넓은 철판
      ctx.fillStyle = '#2b2b30'; ctx.beginPath(); ctx.ellipse(cx, cy + 6 * s, w * 0.46, h * 0.34, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#4a4a52'; ctx.beginPath(); ctx.ellipse(cx, cy, w * 0.44, h * 0.3, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = C.sauce; ctx.beginPath(); ctx.ellipse(cx, cy, w * 0.38, h * 0.24, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#f06a3c'; ctx.beginPath(); ctx.ellipse(cx - w * 0.06, cy - h * 0.04, w * 0.24, h * 0.12, 0, 0, TAU); ctx.fill();
      const r = rng(5);
      ctx.fillStyle = C.cake;
      for (let i = 0; i < 16; i++) {
        const a = r() * TAU, d = Math.sqrt(r());
        const x = cx + Math.cos(a) * d * w * 0.32, y = cy + Math.sin(a) * d * h * 0.18;
        ctx.save(); ctx.translate(x, y); ctx.rotate(r() * 3); rr(ctx, -9 * s, -3 * s, 18 * s, 6.5 * s, 3 * s); ctx.fill(); ctx.restore();
      }
      if (st.cooking) bubbles(ctx, cx, cy, w * 0.3, h * 0.16, t, '#ff8a5c');
    } else if (kind === 'eomuk') {
      // 네모난 어묵 통
      ctx.fillStyle = '#9aa3ad'; rr(ctx, cx - w * 0.44, cy - h * 0.26, w * 0.88, h * 0.62, 10); ctx.fill();
      ctx.fillStyle = '#c3cbd3'; rr(ctx, cx - w * 0.44, cy - h * 0.26, w * 0.88, h * 0.1, 8); ctx.fill();
      ctx.fillStyle = '#c99250'; rr(ctx, cx - w * 0.4, cy - h * 0.16, w * 0.8, h * 0.44, 6); ctx.fill();
      ctx.fillStyle = 'rgba(255,220,160,0.4)'; rr(ctx, cx - w * 0.36, cy - h * 0.12, w * 0.5, h * 0.08, 4); ctx.fill();
      // 칸막이
      ctx.fillStyle = '#8a939c'; ctx.fillRect(cx - 2, cy - h * 0.16, 4, h * 0.44);
      const nSk = Math.min(6, st.stock || 0); // 남은 만큼만 꽂혀 있어요
      for (let i = 0; i < nSk; i++) {
        const x = cx - w * 0.3 + (i % 3) * w * 0.12 + (i > 2 ? w * 0.36 : 0);
        ctx.save(); ctx.translate(x, cy + h * 0.04); ctx.rotate(-0.25 + (i % 2) * 0.2);
        ART.food(ctx, 'eomuk', 0, -h * 0.12, 0.85 * s); ctx.restore();
      }
      if (st.cooking) bubbles(ctx, cx, cy + h * 0.06, w * 0.34, h * 0.14, t, '#ffe2a8');
    } else if (kind === 'sundae') {
      // 김 나는 찜솥 위 도마에 순대
      ctx.fillStyle = '#7d858e'; rr(ctx, cx - w * 0.4, cy - h * 0.06, w * 0.8, h * 0.4, 12); ctx.fill();
      ctx.fillStyle = '#a9b2bb'; rr(ctx, cx - w * 0.43, cy - h * 0.12, w * 0.86, h * 0.1, 6); ctx.fill();
      ctx.fillStyle = '#5c646c'; for (const sx of [-1, 1]) { rr(ctx, cx + sx * w * 0.44 - 8, cy + h * 0.02, 16, 10, 4); ctx.fill(); }
      ctx.fillStyle = '#c69058'; rr(ctx, cx - w * 0.36, cy - h * 0.3, w * 0.72, h * 0.2, 8); ctx.fill();
      ctx.fillStyle = '#d9a66c'; rr(ctx, cx - w * 0.34, cy - h * 0.3, w * 0.68, h * 0.06, 4); ctx.fill();
      // 긴 순대 한 줄 (구울 때) 또는 썬 순대 (다 됐을 때)
      if (!st.stock) {
        ctx.strokeStyle = '#3b2230'; ctx.lineWidth = 13 * s; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(cx - w * 0.28, cy - h * 0.2); ctx.quadraticCurveTo(cx, cy - h * 0.3, cx + w * 0.28, cy - h * 0.2); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 3 * s; ctx.beginPath(); ctx.moveTo(cx - w * 0.24, cy - h * 0.23); ctx.quadraticCurveTo(cx, cy - h * 0.32, cx + w * 0.24, cy - h * 0.23); ctx.stroke(); ctx.lineCap = 'butt';
      } else {
        const n = Math.min(8, st.stock * 2 + 2);
        for (let i = 0; i < n; i++) { const x = cx - w * 0.26 + i * (w * 0.52 / Math.max(1, n - 1)), y = cy - h * 0.2 + (i % 2) * 4 * s; ctx.fillStyle = '#3b2230'; ctx.beginPath(); ctx.ellipse(x, y, 8 * s, 6.5 * s, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#5c3346'; ctx.beginPath(); ctx.ellipse(x, y, 6 * s, 4.6 * s, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#e8d6c4'; ctx.beginPath(); ctx.arc(x - 1.5 * s, y, 1.1 * s, 0, TAU); ctx.arc(x + 1.5 * s, y + 1 * s, 1.1 * s, 0, TAU); ctx.fill(); }
      }
      if (st.cooking) steam(ctx, cx, cy - h * 0.28, w * 0.6, t);
    } else if (kind === 'sikhye') {
      // 옹기 항아리와 국자
      ctx.fillStyle = '#5a3520'; ctx.beginPath(); ctx.ellipse(cx, cy + h * 0.02, w * 0.3, h * 0.36, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#7a4a2a'; ctx.beginPath(); ctx.ellipse(cx - w * 0.05, cy - h * 0.04, w * 0.22, h * 0.26, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#3c2414'; ctx.beginPath(); ctx.ellipse(cx, cy - h * 0.26, w * 0.2, h * 0.08, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#fbf3de'; ctx.beginPath(); ctx.ellipse(cx, cy - h * 0.26, w * 0.16, h * 0.055, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#c99250'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(cx + w * 0.05, cy - h * 0.26); ctx.lineTo(cx + w * 0.22, cy - h * 0.55); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.beginPath(); ctx.ellipse(cx - w * 0.14, cy - h * 0.06, w * 0.04, h * 0.14, 0.2, 0, TAU); ctx.fill();
      // 찬 식혜: 얼음과 시원한 기운
      ctx.fillStyle = 'rgba(220,240,255,0.95)';
      [[-0.07, -0.27], [0.05, -0.29], [-0.01, -0.24]].forEach(([a, b2], i) => { ctx.save(); ctx.translate(cx + w * a, cy + h * b2); ctx.rotate(0.3 * i - 0.2); rr(ctx, -6, -4, 12, 9, 2); ctx.fill(); ctx.restore(); });
      ctx.strokeStyle = `rgba(160,220,255,${0.35 + Math.sin(t * 3) * 0.2})`; ctx.lineWidth = 3;
      for (let i = 0; i < 3; i++) { const sx = cx - w * 0.18 + i * w * 0.14; ctx.beginPath(); ctx.moveTo(sx, cy - h * 0.4); ctx.lineTo(sx + 5, cy - h * 0.46); ctx.moveTo(sx + 5, cy - h * 0.4); ctx.lineTo(sx, cy - h * 0.46); ctx.stroke(); }
      ART.food(ctx, 'sikhye', cx + w * 0.34, cy + h * 0.18, 0.8);
    } else if (kind === 'hotteok') {
      // 번철
      ctx.fillStyle = '#26262b'; rr(ctx, cx - w * 0.46, cy - h * 0.24, w * 0.92, h * 0.58, 12); ctx.fill();
      ctx.fillStyle = '#3d3d45'; rr(ctx, cx - w * 0.42, cy - h * 0.2, w * 0.84, h * 0.48, 10); ctx.fill();
      const n = Math.min(4, Math.max(2, st.batch));
      for (let i = 0; i < n; i++) {
        const x = cx - w * 0.3 + i * (w * 0.6 / (n - 1 || 1));
        const raw = st.cooking && !st.flipped;
        ctx.fillStyle = raw ? '#f1d9a6' : '#c7782e';
        ctx.beginPath(); ctx.ellipse(x, cy + 4 * s, w * 0.1, h * 0.13, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = raw ? '#fbe9c4' : '#e39a45';
        ctx.beginPath(); ctx.ellipse(x - 2, cy + 1 * s, w * 0.075, h * 0.09, 0, 0, TAU); ctx.fill();
      }
      if (st.cooking) bubbles(ctx, cx, cy, w * 0.34, h * 0.1, t, 'rgba(255,255,255,0.5)');
    }
    // 김 (조리 중 또는 완성)
    if (st.cooking || st.stock > 0) steam(ctx, cx, cy - h * 0.2, w, t);
    ctx.restore();
  };
  function bubbles(ctx, cx, cy, rx, ry, t, col) {
    ctx.fillStyle = col;
    for (let i = 0; i < 9; i++) {
      const p = (t * 1.7 + i * 0.37) % 1;
      const a = i * 2.39, x = cx + Math.cos(a) * rx * ((i * 0.31) % 1), y = cy + Math.sin(a) * ry * ((i * 0.53) % 1);
      ctx.globalAlpha = 1 - p; ctx.beginPath(); ctx.arc(x, y, 2 + p * 5, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  function steam(ctx, cx, cy, w, t) {
    ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const p = (t * 0.5 + i / 3) % 1, x = cx + (i - 1) * w * 0.2;
      ctx.globalAlpha = Math.sin(p * Math.PI) * 0.9;
      ctx.beginPath(); ctx.moveTo(x, cy - p * 40);
      ctx.bezierCurveTo(x + 10, cy - p * 40 - 12, x - 10, cy - p * 40 - 22, x, cy - p * 40 - 34); ctx.stroke();
    }
    ctx.globalAlpha = 1; ctx.lineCap = 'butt';
  }

  // ---------- 손님 ----------
  // (x, y) = 발 위치, s = 크기, mood = 'base' | 'happy' | 'angry'
  ART.customer = function (ctx, type, x, y, s, mood, t) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.beginPath(); ctx.ellipse(0, 2, 34, 8, 0, 0, TAU); ctx.fill();
    if (type === 'dokkaebi') dokkaebi(ctx, mood, t);
    else if (type === 'egg') egg(ctx, mood, t);
    else if (type === 'rabbit') rabbit(ctx, mood, t);
    else fox(ctx, mood, t);
    ctx.restore();
  };
  function eyes(ctx, lx, rx, y, mood, r, col) {
    ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 3; ctx.lineCap = 'round';
    if (mood === 'happy') {
      for (const ex of [lx, rx]) { ctx.beginPath(); ctx.arc(ex, y + 2, r * 1.3, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
    } else {
      for (const ex of [lx, rx]) { ctx.beginPath(); ctx.arc(ex, y, r, 0, TAU); ctx.fill(); }
      ctx.fillStyle = '#fff'; for (const ex of [lx, rx]) { ctx.beginPath(); ctx.arc(ex - r * 0.3, y - r * 0.35, r * 0.35, 0, TAU); ctx.fill(); }
      if (mood === 'angry') {
        ctx.beginPath(); ctx.moveTo(lx - 7, y - 11); ctx.lineTo(lx + 5, y - 6); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(rx + 7, y - 11); ctx.lineTo(rx - 5, y - 6); ctx.stroke();
      }
    }
    ctx.lineCap = 'butt';
  }
  function dokkaebi(ctx, mood, t) {
    // 다리
    ctx.fillStyle = C.dokDark; rr(ctx, -20, -18, 14, 20, 6); ctx.fill(); rr(ctx, 6, -18, 14, 20, 6); ctx.fill();
    // 몸 + 호랑이 무늬 바지
    ctx.fillStyle = C.dok; rr(ctx, -28, -62, 56, 50, 20); ctx.fill();
    ctx.fillStyle = '#f29a2e'; rr(ctx, -28, -34, 56, 20, 8); ctx.fill();
    ctx.fillStyle = '#3a2410';
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-22 + i * 14, -34); ctx.lineTo(-16 + i * 14, -34); ctx.lineTo(-19 + i * 14, -22); ctx.closePath(); ctx.fill(); }
    // 팔
    ctx.fillStyle = C.dok; const wave = mood === 'happy' ? Math.sin(t * 14) * 0.5 - 0.8 : 0;
    ctx.save(); ctx.translate(-27, -54); ctx.rotate(0.5 + wave); rr(ctx, -7, 0, 14, 26, 7); ctx.fill(); ctx.restore();
    ctx.save(); ctx.translate(27, -54); ctx.rotate(-0.5); rr(ctx, -7, 0, 14, 26, 7); ctx.fill(); ctx.restore();
    // 머리
    ctx.fillStyle = C.dok; ctx.beginPath(); ctx.arc(0, -96, 36, 0, TAU); ctx.fill();
    // 뿔
    ctx.fillStyle = '#ffd55a'; ctx.beginPath(); ctx.moveTo(-9, -126); ctx.quadraticCurveTo(0, -158, 6, -150); ctx.quadraticCurveTo(4, -136, 10, -126); ctx.closePath(); ctx.fill();
    // 머리털
    ctx.fillStyle = '#173f3a';
    for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.arc(i * 11, -128, 8, 0, TAU); ctx.fill(); }
    if (mood === 'angry') { ctx.fillStyle = 'rgba(230,60,40,0.3)'; ctx.beginPath(); ctx.arc(0, -96, 36, 0, TAU); ctx.fill(); }
    // 볼
    ctx.fillStyle = 'rgba(255,120,140,0.5)'; ctx.beginPath(); ctx.ellipse(-22, -86, 7, 4, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(22, -86, 7, 4, 0, 0, TAU); ctx.fill();
    eyes(ctx, -13, 13, -100, mood, 6, '#10211f');
    // 입
    ctx.fillStyle = '#5b1a1a';
    if (mood === 'angry') { ctx.strokeStyle = '#10211f'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, -72, 10, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke(); }
    else {
      ctx.beginPath(); ctx.moveTo(-14, -84); ctx.quadraticCurveTo(0, mood === 'happy' ? -62 : -70, 14, -84); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(6, -83); ctx.lineTo(11, -83); ctx.lineTo(8.5, -76); ctx.closePath(); ctx.fill();
    }
  }
  function egg(ctx, mood, t) {
    const f = Math.sin(t * 3) * 5 - 14;
    ctx.translate(0, f);
    // 꼬리
    ctx.fillStyle = C.eggDark;
    ctx.beginPath(); ctx.moveTo(-26, -40); ctx.quadraticCurveTo(-10, 0 + Math.sin(t * 5) * 4, 4, 8); ctx.quadraticCurveTo(14, -10, 26, -40); ctx.closePath(); ctx.fill();
    // 달걀 몸
    const g = ctx.createRadialGradient(-12, -100, 8, 0, -76, 60);
    g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#d9d0f5');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(0, -140);
    ctx.bezierCurveTo(32, -140, 42, -70, 38, -52); ctx.bezierCurveTo(34, -28, -34, -28, -38, -52); ctx.bezierCurveTo(-42, -70, -32, -140, 0, -140); ctx.fill();
    // 긴 머리 한 가닥
    ctx.strokeStyle = '#2a2540'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-6, -139); ctx.quadraticCurveTo(-30, -120, -36, -80 + Math.sin(t * 2) * 3); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(4, -139); ctx.quadraticCurveTo(30, -124, 34, -92); ctx.stroke(); ctx.lineCap = 'butt';
    // 팔
    ctx.fillStyle = '#e8e1fb';
    ctx.beginPath(); ctx.ellipse(-38, -66, 8, 14, 0.6 + (mood === 'happy' ? Math.sin(t * 14) * 0.4 : 0), 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(38, -66, 8, 14, -0.6, 0, TAU); ctx.fill();
    if (mood === 'angry') { ctx.fillStyle = 'rgba(230,60,60,0.22)'; ctx.beginPath(); ctx.ellipse(0, -86, 38, 52, 0, 0, TAU); ctx.fill(); }
    ctx.fillStyle = 'rgba(255,130,170,0.55)'; ctx.beginPath(); ctx.ellipse(-20, -80, 7, 4, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(20, -80, 7, 4, 0, 0, TAU); ctx.fill();
    eyes(ctx, -12, 12, -92, mood, 4.5, '#2a2540');
    ctx.strokeStyle = '#2a2540'; ctx.lineWidth = 2.5; ctx.beginPath();
    if (mood === 'angry') ctx.arc(0, -70, 6, Math.PI * 1.2, Math.PI * 1.8); else ctx.arc(0, -80, 5, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
  }
  function rabbit(ctx, mood, t) {
    // 달토끼: 달 무늬 한복, 긴 귀, 큰 주문
    const ear = Math.sin(t * 3) * 0.06;
    for (const sg of [-1, 1]) { ctx.save(); ctx.translate(sg * 14, -122); ctx.rotate(sg * (0.18 + ear));
      ctx.fillStyle = '#f7f3ff'; ctx.beginPath(); ctx.ellipse(0, -34, 11, 36, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#f6b8c8'; ctx.beginPath(); ctx.ellipse(0, -32, 5.5, 27, 0, 0, TAU); ctx.fill(); ctx.restore(); }
    ctx.fillStyle = '#e8e2f5'; rr(ctx, -16, -20, 13, 22, 6); ctx.fill(); rr(ctx, 3, -20, 13, 22, 6); ctx.fill();
    ctx.fillStyle = '#3a4a8a'; rr(ctx, -27, -66, 54, 52, 18); ctx.fill();
    ctx.fillStyle = '#f3c14a'; ctx.beginPath(); ctx.arc(8, -44, 9, 0, TAU); ctx.fill(); ctx.fillStyle = '#3a4a8a'; ctx.beginPath(); ctx.arc(12, -47, 8, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff3df'; ctx.beginPath(); ctx.moveTo(-10, -66); ctx.lineTo(0, -48); ctx.lineTo(10, -66); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#d8342f'; rr(ctx, -6, -56, 12, 6, 3); ctx.fill();
    ctx.fillStyle = '#f7f3ff'; ctx.beginPath(); ctx.ellipse(0, -96, 33, 30, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(200,190,230,0.5)'; ctx.beginPath(); ctx.ellipse(0, -76, 26, 10, 0, 0, Math.PI); ctx.fill();
    if (mood === 'angry') { ctx.fillStyle = 'rgba(230,60,40,0.25)'; ctx.beginPath(); ctx.ellipse(0, -96, 33, 30, 0, 0, TAU); ctx.fill(); }
    eyes(ctx, -12, 12, -100, mood, 5, '#3a2a4a');
    ctx.fillStyle = '#f6a0b8'; ctx.beginPath(); ctx.ellipse(-20, -88, 6, 3.5, 0, 0, TAU); ctx.ellipse(20, -88, 6, 3.5, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#e07090'; ctx.beginPath(); ctx.moveTo(-4, -90); ctx.lineTo(4, -90); ctx.lineTo(0, -85); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#3a2a4a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -85); ctx.lineTo(0, -81);
    if (mood === 'angry') { ctx.moveTo(-6, -76); ctx.quadraticCurveTo(0, -81, 6, -76); } else { ctx.moveTo(-6, -81); ctx.quadraticCurveTo(-3, -77, 0, -81); ctx.quadraticCurveTo(3, -77, 6, -81); }
    ctx.stroke();
    ctx.fillStyle = '#fff'; rr(ctx, -3, -82, 6, 5, 1.5); ctx.fill();
  }
  function fox(ctx, mood, t) {
    // 꼬리 아홉 개
    for (let i = 0; i < 9; i++) {
      const a = -Math.PI / 2 + (i - 4) * 0.28 + Math.sin(t * 2 + i) * 0.05;
      ctx.save(); ctx.translate(0, -48); ctx.rotate(a + Math.PI / 2);
      ctx.fillStyle = C.foxDark; ctx.beginPath(); ctx.ellipse(0, -46, 13, 40, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = C.fox; ctx.beginPath(); ctx.ellipse(0, -44, 10, 36, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#fff6e0'; ctx.beginPath(); ctx.ellipse(0, -76, 7, 10, 0, 0, TAU); ctx.fill();
      ctx.restore();
    }
    // 몸 (한복 느낌 저고리)
    ctx.fillStyle = C.foxDark; rr(ctx, -18, -20, 14, 22, 6); ctx.fill(); rr(ctx, 4, -20, 14, 22, 6); ctx.fill();
    ctx.fillStyle = '#b8323a'; rr(ctx, -26, -64, 52, 50, 18); ctx.fill();
    ctx.fillStyle = '#fff3df'; ctx.beginPath(); ctx.moveTo(-10, -64); ctx.lineTo(0, -44); ctx.lineTo(10, -64); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f3c14a'; rr(ctx, -26, -40, 52, 8, 4); ctx.fill();
    // 머리
    ctx.fillStyle = C.fox;
    ctx.beginPath(); ctx.moveTo(-30, -112); ctx.lineTo(-22, -146); ctx.lineTo(-6, -124); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(30, -112); ctx.lineTo(22, -146); ctx.lineTo(6, -124); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#3a2410';
    ctx.beginPath(); ctx.moveTo(-25, -124); ctx.lineTo(-22, -140); ctx.lineTo(-13, -126); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(25, -124); ctx.lineTo(22, -140); ctx.lineTo(13, -126); ctx.closePath(); ctx.fill();
    ctx.fillStyle = C.fox; ctx.beginPath(); ctx.ellipse(0, -96, 34, 30, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff6e0'; ctx.beginPath(); ctx.ellipse(0, -84, 20, 14, 0, 0, TAU); ctx.fill();
    if (mood === 'angry') { ctx.fillStyle = 'rgba(230,60,40,0.3)'; ctx.beginPath(); ctx.ellipse(0, -96, 34, 30, 0, 0, TAU); ctx.fill(); }
    // 눈: 가늘고 길게
    ctx.strokeStyle = '#3a2410'; ctx.fillStyle = '#3a2410'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    if (mood === 'happy') { for (const ex of [-13, 13]) { ctx.beginPath(); ctx.arc(ex, -98, 6, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); } }
    else {
      for (const sgn of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sgn * 13, -100, 6, 3.5, sgn * -0.3, 0, TAU); ctx.fill(); }
      if (mood === 'angry') { ctx.beginPath(); ctx.moveTo(-20, -110); ctx.lineTo(-7, -105); ctx.stroke(); ctx.beginPath(); ctx.moveTo(20, -110); ctx.lineTo(7, -105); ctx.stroke(); }
    }
    ctx.lineCap = 'butt';
    ctx.fillStyle = '#3a2410'; ctx.beginPath(); ctx.ellipse(0, -88, 4, 3, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#3a2410'; ctx.lineWidth = 2; ctx.beginPath();
    if (mood === 'angry') ctx.arc(0, -74, 5, Math.PI * 1.2, Math.PI * 1.8); else { ctx.moveTo(-6, -81); ctx.quadraticCurveTo(0, -77, 6, -81); }
    ctx.stroke();
    // 반짝이
    for (let i = 0; i < 3; i++) {
      const p = (t * 0.8 + i / 3) % 1, a = i * 2.1 + t;
      ctx.globalAlpha = Math.sin(p * Math.PI);
      sparkle(ctx, Math.cos(a) * 50, -90 + Math.sin(a) * 50 - p * 20, 6);
    }
    ctx.globalAlpha = 1;
  }
  function sparkle(ctx, x, y, r) {
    ctx.fillStyle = '#fff3b0'; ctx.beginPath();
    ctx.moveTo(x, y - r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.quadraticCurveTo(x, y, x, y + r);
    ctx.quadraticCurveTo(x, y, x - r, y); ctx.quadraticCurveTo(x, y, x, y - r); ctx.fill();
  }
  ART.sparkle = sparkle;


  // ---------- 주인 (포장마차 사장님) ----------
  // (x, y) = 발 위치, face: 'down'(우리 쪽을 봄) | 'up'(손님 쪽을 봄), dir: -1 왼쪽 / 1 오른쪽
  ART.owner = function (ctx, x, y, s, face, t, walking, dir, carrying) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    const step = walking ? Math.sin(t * 16) : 0;
    const bob = walking ? -Math.abs(step) * 6 : Math.sin(t * 2) * 1.2;
    ctx.translate(0, bob); ctx.rotate(walking ? dir * 0.06 : 0);
    const skin = '#f6d2b5', hair = '#2a1d1a', band = '#d8342f', apron = '#2f3f7a', shirt = '#fff6ea';
    // 다리
    ctx.fillStyle = '#3a2f3a';
    rr(ctx, -16, -22 + step * 3, 12, 22, 5); ctx.fill(); rr(ctx, 4, -22 - step * 3, 12, 22, 5); ctx.fill();
    // 몸
    ctx.fillStyle = shirt; rr(ctx, -25, -74, 50, 56, 18); ctx.fill();
    ctx.fillStyle = apron;
    if (face === 'up') { ctx.fillRect(-25, -52, 50, 7); ctx.beginPath(); ctx.ellipse(-6, -48, 8, 5, 0.4, 0, TAU); ctx.ellipse(6, -48, 8, 5, -0.4, 0, TAU); ctx.fill(); }
    else { rr(ctx, -20, -60, 40, 44, 10); ctx.fill(); ctx.fillStyle = '#ffd37a'; rr(ctx, -9, -44, 18, 10, 3); ctx.fill(); }
    // 팔
    ctx.fillStyle = skin;
    if (carrying) {
      ctx.save(); ctx.translate(-22, -66); ctx.rotate(-2.75); rr(ctx, -6, 0, 12, 100, 6); ctx.fill(); ctx.restore();
      ctx.save(); ctx.translate(22, -66); ctx.rotate(2.75); rr(ctx, -6, 0, 12, 100, 6); ctx.fill(); ctx.restore();
    } else {
      ctx.save(); ctx.translate(-24, -66); ctx.rotate(0.35 + step * 0.4); rr(ctx, -6, 0, 12, 28, 6); ctx.fill(); ctx.restore();
      ctx.save(); ctx.translate(24, -66); ctx.rotate(-0.35 - step * 0.4); rr(ctx, -6, 0, 12, 28, 6); ctx.fill(); ctx.restore();
    }
    // 머리
    ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(0, -104, 30, 0, TAU); ctx.fill();
    ctx.fillStyle = hair;
    if (face === 'up') {
      ctx.beginPath(); ctx.arc(0, -104, 31, 0, TAU); ctx.fill();
    } else {
      ctx.beginPath(); ctx.arc(0, -108, 31, Math.PI * 1.02, Math.PI * 1.98); ctx.fill();
      ctx.beginPath(); ctx.ellipse(-24, -100, 8, 14, 0.2, 0, TAU); ctx.ellipse(24, -100, 8, 14, -0.2, 0, TAU); ctx.fill();
    }
    ctx.beginPath(); ctx.arc(0, -140, 12, 0, TAU); ctx.fill(); // 올림머리
    // 머리띠 + 매듭
    ctx.fillStyle = band; ctx.fillRect(-31, -122, 62, 8);
    const flap = Math.sin(t * (walking ? 14 : 3)) * (walking ? 5 : 2);
    ctx.beginPath(); ctx.moveTo(28, -120); ctx.lineTo(46, -126 + flap); ctx.lineTo(44, -114 + flap); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(28, -118); ctx.lineTo(42, -108 - flap); ctx.lineTo(36, -102 - flap); ctx.closePath(); ctx.fill();
    if (face !== 'up') {
      ctx.fillStyle = '#2a1d1a';
      ctx.beginPath(); ctx.arc(-11, -100, 3.6, 0, TAU); ctx.arc(11, -100, 3.6, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,120,130,0.5)'; ctx.beginPath(); ctx.ellipse(-18, -91, 6, 3.5, 0, 0, TAU); ctx.ellipse(18, -91, 6, 3.5, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#7a3a2a'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(0, -92, 6, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke(); ctx.lineCap = 'butt';
    }
    ctx.restore();
  };
  ART.tray = function (ctx, x, y, s) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = '#8a5432'; ctx.beginPath(); ctx.ellipse(0, 4, 34, 8, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#b0744a'; ctx.beginPath(); ctx.ellipse(0, 0, 34, 8, 0, 0, TAU); ctx.fill();
    ctx.restore();
  };

  // ---------- 다 먹은 자리 (그릇 + 동전) ----------
  ART.dirty = function (ctx, x, y, t, s) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = '#f3e1c4'; ctx.beginPath(); ctx.moveTo(-26, -10); ctx.lineTo(-4, -10); ctx.lineTo(-8, 4); ctx.lineTo(-22, 4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#d14b3a'; ctx.beginPath(); ctx.ellipse(-15, -10, 11, 4, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#d9b27a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-20, -12); ctx.lineTo(-6, -26); ctx.stroke();
    const b = Math.abs(Math.sin(t * 5)) * 4;
    ART.coin(ctx, 12, -6 - b, 9); ART.coin(ctx, 22, -2 - b * 0.6, 8); ART.coin(ctx, 16, -16 - b * 1.2, 8);
    ctx.restore();
  };
  ART.heart = function (ctx, x, y, r, on) {
    ctx.fillStyle = on ? '#ff5a6e' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.moveTo(x, y + r * 0.9);
    ctx.bezierCurveTo(x - r * 1.6, y - r * 0.2, x - r * 0.6, y - r * 1.3, x, y - r * 0.4);
    ctx.bezierCurveTo(x + r * 0.6, y - r * 1.3, x + r * 1.6, y - r * 0.2, x, y + r * 0.9); ctx.fill();
  };
  ART.star = function (ctx, x, y, r, on) {
    ctx.fillStyle = on ? '#ffd24a' : 'rgba(255,255,255,0.22)'; ctx.beginPath();
    for (let i = 0; i < 10; i++) { const rr2 = i % 2 ? r * 0.45 : r, a = -Math.PI / 2 + i * Math.PI / 5; ctx.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2); }
    ctx.closePath(); ctx.fill();
    if (on) { ctx.strokeStyle = '#b8862a'; ctx.lineWidth = Math.max(1.5, r * 0.12); ctx.stroke(); }
  };

  // ---------- 말풍선 ----------
  ART.bubble = function (ctx, x, y, w, h) {
    ctx.fillStyle = '#fffaf0';
    rr(ctx, x - w / 2, y - h, w, h, 14); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x - 8, y - 1); ctx.lineTo(x + 8, y - 1); ctx.lineTo(x, y + 10); ctx.closePath(); ctx.fill();
  };

  // ---------- 손가락 (튜토리얼) ----------
  ART.hand = function (ctx, x, y, t, scale) {
    const b = Math.abs(Math.sin(t * 5)) * 14;
    ctx.save(); ctx.translate(x, y - b); ctx.scale(scale || 1, scale || 1);
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(4, 6 + b, 14 - b * 0.4, 5, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#3a2410'; ctx.lineWidth = 3; ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, -4); ctx.lineTo(-6, -46); ctx.arc(0, -46, 6, Math.PI, 0); ctx.lineTo(6, -28);
    ctx.quadraticCurveTo(12, -36, 17, -30); ctx.quadraticCurveTo(22, -36, 27, -28); ctx.quadraticCurveTo(33, -32, 36, -24);
    ctx.lineTo(36, -8); ctx.quadraticCurveTo(34, 6, 20, 8); ctx.lineTo(4, 8); ctx.quadraticCurveTo(-10, 2, -6, -4);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  };

  // ---------- 작은 아이콘 ----------
  ART.iconSound = function (ctx, x, y, on) {
    ctx.fillStyle = C.ink; ctx.beginPath();
    ctx.moveTo(x - 12, y - 5); ctx.lineTo(x - 5, y - 5); ctx.lineTo(x + 3, y - 12); ctx.lineTo(x + 3, y + 12); ctx.lineTo(x - 5, y + 5); ctx.lineTo(x - 12, y + 5); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = C.ink; ctx.lineWidth = 2.5;
    if (on) { ctx.beginPath(); ctx.arc(x + 4, y, 8, -0.8, 0.8); ctx.stroke(); ctx.beginPath(); ctx.arc(x + 4, y, 14, -0.8, 0.8); ctx.stroke(); }
    else { ctx.beginPath(); ctx.moveTo(x + 8, y - 6); ctx.lineTo(x + 18, y + 6); ctx.moveTo(x + 18, y - 6); ctx.lineTo(x + 8, y + 6); ctx.stroke(); }
  };
  ART.iconGear = function (ctx, x, y) {
    ctx.fillStyle = C.ink;
    for (let i = 0; i < 8; i++) { ctx.save(); ctx.translate(x, y); ctx.rotate(i * Math.PI / 4); ctx.fillRect(-3, -14, 6, 7); ctx.restore(); }
    ctx.beginPath(); ctx.arc(x, y, 9, 0, TAU); ctx.fill();
    ctx.fillStyle = '#3b1c14'; ctx.beginPath(); ctx.arc(x, y, 4, 0, TAU); ctx.fill();
  };
  ART.jar = function (ctx, x, y, s, t, active) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    if (active) { const g = ctx.createRadialGradient(0, -20, 5, 0, -20, 60); g.addColorStop(0, 'rgba(255,210,90,0.6)'); g.addColorStop(1, 'rgba(255,210,90,0)'); ctx.fillStyle = g; ctx.fillRect(-60, -80, 120, 120); }
    ctx.fillStyle = '#6b3d22'; ctx.beginPath(); ctx.moveTo(-16, -40); ctx.lineTo(16, -40); ctx.quadraticCurveTo(34, -20, 24, 0); ctx.lineTo(-24, 0); ctx.quadraticCurveTo(-34, -20, -16, -40); ctx.fill();
    ctx.fillStyle = '#8a5432'; rr(ctx, -19, -46, 38, 8, 4); ctx.fill();
    ctx.fillStyle = '#e8d3a0'; ctx.fillRect(-10, -30, 20, 16);
    ctx.fillStyle = '#b8323a'; ctx.font = 'bold 12px Jua, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('福', 0, -22);
    for (let i = 0; i < 3; i++) ART.coin(ctx, -10 + i * 10, -48 - (i % 2) * 5 + Math.sin(t * 3 + i) * 1.5, 6);
    ctx.restore();
  };

  window.ART = ART;
})();

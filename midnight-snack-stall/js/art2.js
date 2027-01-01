// 장사 준비 소품 그림 (도형 대신 그림자·윤기·질감을 넣어 그려요)
(function () {
  const ART = window.ART, TAU = Math.PI * 2;
  const rr = (c, x, y, w, h, r) => ART.rr(c, x, y, w, h, r);
  const lg = (c, x0, y0, x1, y1, stops) => { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, col]) => g.addColorStop(o, col)); return g; };
  const rg = (c, x, y, r0, r1, stops, fx, fy) => { const g = c.createRadialGradient(fx == null ? x : fx, fy == null ? y : fy, r0, x, y, r1); stops.forEach(([o, col]) => g.addColorStop(o, col)); return g; };
  const P = ART.prop = {};
  function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

  // 나무 작업대
  P.bench = function (c, x, y, w, h) {
    c.save();
    c.fillStyle = 'rgba(0,0,0,0.35)'; rr(c, x + 4, y + 8, w, h, 22); c.fill();
    c.fillStyle = lg(c, x, y, x, y + h, [[0, '#8a5a36'], [1, '#5e3a20']]); rr(c, x, y, w, h, 20); c.fill();
    c.save(); rr(c, x, y, w, h, 20); c.clip();
    const n = 6, ph = h / n, r = rng(11);
    for (let k = 0; k < n; k++) {
      const py = y + k * ph;
      c.fillStyle = lg(c, x, py, x, py + ph, [[0, k % 2 ? '#9a6a42' : '#93623b'], [1, k % 2 ? '#80522f' : '#7a4c2b']]); c.fillRect(x, py, w, ph - 2);
      c.fillStyle = 'rgba(40,20,8,0.5)'; c.fillRect(x, py + ph - 2, w, 2);
      c.strokeStyle = 'rgba(60,32,14,0.22)'; c.lineWidth = 1.4;
      for (let g = 0; g < 4; g++) { const gy = py + ph * (0.2 + g * 0.2) + r() * 4; c.beginPath(); c.moveTo(x, gy); for (let gx = 0; gx <= w; gx += 40) c.lineTo(x + gx, gy + Math.sin(gx * 0.02 + k + g) * 2.5); c.stroke(); }
      if (r() < 0.7) { const kx = x + r() * w, ky = py + ph * 0.5; c.fillStyle = 'rgba(60,30,12,0.35)'; c.beginPath(); c.ellipse(kx, ky, 9, 4, 0, 0, TAU); c.fill(); c.strokeStyle = 'rgba(60,30,12,0.25)'; c.beginPath(); c.ellipse(kx, ky, 15, 7, 0, 0, TAU); c.stroke(); }
    }
    c.fillStyle = lg(c, x, y, x, y + 60, [[0, 'rgba(255,220,170,0.16)'], [1, 'rgba(255,220,170,0)']]); c.fillRect(x, y, w, 60);
    c.restore();
    c.strokeStyle = '#ff9a3c'; c.lineWidth = 3; rr(c, x, y, w, h, 20); c.stroke();
    c.restore();
  };

  // 가래떡 한 토막 (양념이 묻으면 빨갛게 윤이 나요)
  P.riceCake = function (c, x, y, rot, s, sauced) {
    c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s);
    c.fillStyle = 'rgba(0,0,0,0.22)'; c.beginPath(); c.ellipse(1, 5, 15, 4, 0, 0, TAU); c.fill();
    c.fillStyle = sauced ? lg(c, 0, -6, 0, 6, [[0, '#ff8a6a'], [0.45, '#e5462f'], [1, '#a82a1c']]) : lg(c, 0, -6, 0, 6, [[0, '#ffffff'], [0.5, '#f6efe2'], [1, '#d9cdb8']]);
    rr(c, -15, -6, 30, 12, 6); c.fill();
    c.fillStyle = sauced ? '#c9382a' : '#ece2cf'; c.beginPath(); c.ellipse(13, 0, 3, 5.6, 0, 0, TAU); c.fill();
    c.fillStyle = sauced ? 'rgba(255,235,220,0.75)' : 'rgba(255,255,255,0.9)'; rr(c, -11, -4.5, 17, 2.6, 1.3); c.fill();
    if (sauced) { c.fillStyle = 'rgba(120,20,10,0.5)'; c.beginPath(); c.arc(-4, 2, 1, 0, TAU); c.arc(5, 3, 0.9, 0, TAU); c.fill(); }
    c.restore();
  };

  // 사각 철판
  P.griddle = function (c, p) {
    c.save();
    c.fillStyle = 'rgba(0,0,0,0.4)'; rr(c, p.x - 8, p.y - 2, p.w + 26, p.h + 26, 16); c.fill();
    for (const sx of [-1, 1]) { const hx = sx < 0 ? p.x - 30 : p.x + p.w + 6; c.fillStyle = lg(c, hx, 0, hx + 24, 0, [[0, '#3a2a1c'], [0.5, '#6a4a2e'], [1, '#3a2a1c']]); rr(c, hx, p.cy - 14, 24, 28, 8); c.fill(); }
    c.fillStyle = lg(c, p.x, p.y - 12, p.x, p.y + p.h + 12, [[0, '#5a5a64'], [0.1, '#2c2c33'], [0.9, '#1e1e24'], [1, '#4a4a52']]); rr(c, p.x - 12, p.y - 12, p.w + 24, p.h + 24, 14); c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.25)'; c.lineWidth = 2; rr(c, p.x - 11, p.y - 11, p.w + 22, p.h + 22, 13); c.stroke();
    c.fillStyle = rg(c, p.cx, p.cy, 10, Math.max(p.w, p.h) * 0.7, [[0, '#4a4650'], [0.7, '#34323a'], [1, '#26252b']]); rr(c, p.x, p.y, p.w, p.h, 6); c.fill();
    c.save(); rr(c, p.x, p.y, p.w, p.h, 6); c.clip();
    c.strokeStyle = 'rgba(255,255,255,0.05)'; c.lineWidth = 1; for (let k = -p.h; k < p.w; k += 14) { c.beginPath(); c.moveTo(p.x + k, p.y + p.h); c.lineTo(p.x + k + p.h, p.y); c.stroke(); }
    c.fillStyle = lg(c, p.x, p.y, p.x + p.w * 0.4, p.y + p.h * 0.5, [[0, 'rgba(255,255,255,0.12)'], [1, 'rgba(255,255,255,0)']]); c.fillRect(p.x, p.y, p.w, p.h);
    c.restore();
    c.restore();
  };

  // 철판 위 양념 (국자 수와 저은 만큼 퍼져요)
  P.sauce = function (c, p, scoops, mix, t) {
    if (scoops <= 0) return;
    c.save(); rr(c, p.x, p.y, p.w, p.h, 6); c.clip();
    const blobs = [];
    for (let k = 0; k < scoops; k++) blobs.push({ x: p.x + p.w * (0.25 + 0.25 * k), y: p.cy + (k % 2 ? 1 : -1) * p.h * 0.12 });
    const spread = 0.2 + 0.6 * mix;
    for (const b of blobs) { c.fillStyle = rg(c, b.x, b.y, 4, p.w * spread, [[0, '#f0543a'], [0.7, '#d33a26'], [1, 'rgba(180,40,25,0.0)']]); c.beginPath(); c.ellipse(b.x, b.y, p.w * spread, p.h * (spread + 0.1), 0, 0, TAU); c.fill(); }
    if (mix > 0.5) { c.globalAlpha = (mix - 0.5) * 2 * (scoops / 3); c.fillStyle = rg(c, p.cx, p.cy, 10, p.w * 0.7, [[0, '#ee4e34'], [1, '#c2321f']]); c.fillRect(p.x, p.y, p.w, p.h); c.globalAlpha = 1; }
    // 보글보글 거품과 윤기
    const r = rng(7);
    for (let k = 0; k < 10 + scoops * 4; k++) { const bx = p.x + r() * p.w, by = p.y + r() * p.h, ph = (t * 0.9 + r()) % 1; c.fillStyle = `rgba(255,190,160,${0.5 * Math.sin(ph * Math.PI)})`; c.beginPath(); c.arc(bx, by, 2 + ph * 4, 0, TAU); c.fill(); }
    c.fillStyle = 'rgba(255,220,200,0.18)'; c.beginPath(); c.ellipse(p.x + p.w * 0.3, p.y + p.h * 0.25, p.w * 0.18, p.h * 0.05, -0.2, 0, TAU); c.fill();
    c.restore();
  };

  // 떡 봉지 (비닐 + 인쇄 라벨)
  P.riceBag = function (c, w, h, open, label) {
    const top = open ? h * 0.12 : 0;
    c.fillStyle = 'rgba(0,0,0,0.25)'; rr(c, -w / 2 + 5, -h / 2 + top + 8, w, h - top, 12); c.fill();
    c.fillStyle = lg(c, -w / 2, 0, w / 2, 0, [[0, 'rgba(210,225,240,0.95)'], [0.3, 'rgba(250,252,255,0.97)'], [0.75, 'rgba(228,236,246,0.95)'], [1, 'rgba(190,205,222,0.95)']]);
    rr(c, -w / 2, -h / 2 + top, w, h - top, 12); c.fill();
    // 안에 든 떡
    c.save(); rr(c, -w / 2 + 6, -h / 2 + top + 6, w - 12, h - top - 12, 8); c.clip();
    const r = rng(3);
    for (let k = 0; k < 14; k++) P.riceCake(c, -w * 0.36 + (k % 4) * w * 0.24 + r() * 6, -h * 0.15 + Math.floor(k / 4) * h * 0.13 + r() * 4, (r() - 0.5) * 0.8, w / 150, false);
    c.restore();
    // 비닐 반짝임·주름
    c.fillStyle = 'rgba(255,255,255,0.55)'; rr(c, -w * 0.4, -h / 2 + top + 10, w * 0.08, h * 0.6, 4); c.fill();
    c.strokeStyle = 'rgba(150,170,195,0.5)'; c.lineWidth = 1.5; for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(w * (0.1 + k * 0.1), -h / 2 + top + 8); c.quadraticCurveTo(w * (0.16 + k * 0.1), 0, w * (0.08 + k * 0.1), h / 2 - 8); c.stroke(); }
    // 라벨
    c.fillStyle = lg(c, 0, h * 0.16, 0, h * 0.42, [[0, '#ee4a3a'], [1, '#b8281d']]); rr(c, -w * 0.4, h * 0.16, w * 0.8, h * 0.24, 10); c.fill();
    c.fillStyle = '#ffe27a'; c.beginPath(); c.arc(-w * 0.28, h * 0.28, h * 0.07, 0, TAU); c.fill();
    c.fillStyle = '#b8281d'; c.font = `${Math.round(h * 0.07)}px sans-serif`;
    c.fillStyle = '#fff6e6'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `${Math.round(h * 0.1)}px "Jua", sans-serif`; c.fillText(label, w * 0.06, h * 0.285);
    // 윗부분 (뜯기 전엔 톱니 모양 봉합선)
    if (!open) {
      c.fillStyle = lg(c, 0, -h / 2, 0, -h / 2 + h * 0.1, [[0, '#cfdbe8'], [1, '#e9f0f7']]); rr(c, -w / 2, -h / 2, w, h * 0.1, 6); c.fill();
      c.fillStyle = '#b7c6d6'; c.beginPath(); c.moveTo(-w / 2, -h / 2); for (let k = 0; k <= 16; k++) c.lineTo(-w / 2 + w * k / 16, -h / 2 + (k % 2 ? 6 : 0)); c.lineTo(w / 2, -h / 2); c.fill();
      c.fillStyle = '#8aa0b8'; c.beginPath(); c.moveTo(-w / 2, -h / 2 + h * 0.12 - 7); c.lineTo(-w / 2 + 10, -h / 2 + h * 0.12); c.lineTo(-w / 2, -h / 2 + h * 0.12 + 7); c.fill();
    } else {
      c.strokeStyle = 'rgba(150,170,195,0.9)'; c.lineWidth = 2; c.beginPath(); c.moveTo(-w / 2, -h / 2 + top); for (let k = 0; k <= 10; k++) c.lineTo(-w / 2 + w * k / 10, -h / 2 + top + (k % 2 ? -4 : 3)); c.stroke();
    }
  };

  // 양념 솥 (스테인리스 + 고추장 양념)
  P.saucePot = function (c, x, y, r, t) {
    c.save();
    c.fillStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); c.ellipse(x + 4, y + r * 0.95, r * 1.15, r * 0.3, 0, 0, TAU); c.fill();
    c.fillStyle = lg(c, x - r * 1.05, 0, x + r * 1.05, 0, [[0, '#6e747c'], [0.2, '#d8dde3'], [0.45, '#9aa1a9'], [0.7, '#e4e8ec'], [1, '#6a7078']]);
    c.beginPath(); c.moveTo(x - r * 1.05, y); c.lineTo(x - r * 0.95, y + r * 0.85); c.quadraticCurveTo(x, y + r * 1.1, x + r * 0.95, y + r * 0.85); c.lineTo(x + r * 1.05, y); c.closePath(); c.fill();
    for (const sx of [-1, 1]) { c.strokeStyle = '#8a9098'; c.lineWidth = 6; c.beginPath(); c.arc(x + sx * r * 1.12, y + r * 0.2, r * 0.18, sx < 0 ? Math.PI * 0.5 : -Math.PI * 0.5, sx < 0 ? Math.PI * 1.5 : Math.PI * 0.5); c.stroke(); }
    c.fillStyle = lg(c, x, y - r * 0.35, x, y + r * 0.35, [[0, '#f2f4f6'], [1, '#8d949c']]); c.beginPath(); c.ellipse(x, y, r * 1.05, r * 0.36, 0, 0, TAU); c.fill();
    c.fillStyle = rg(c, x, y, 2, r, [[0, '#f05a3e'], [0.7, '#c9311e'], [1, '#8a1f14']], x - r * 0.3, y - r * 0.1); c.beginPath(); c.ellipse(x, y + 2, r * 0.92, r * 0.29, 0, 0, TAU); c.fill();
    const rn = rng(5); c.fillStyle = 'rgba(120,20,10,0.6)'; for (let k = 0; k < 14; k++) { c.beginPath(); c.ellipse(x + (rn() - 0.5) * r * 1.5, y + 2 + (rn() - 0.5) * r * 0.4, 2, 1, rn() * 3, 0, TAU); c.fill(); }
    for (let k = 0; k < 4; k++) { const ph = (t * 0.7 + k * 0.25) % 1, bx = x + Math.sin(k * 2.3) * r * 0.5, by = y + 2 + Math.cos(k * 1.7) * r * 0.12; c.strokeStyle = `rgba(255,200,170,${0.7 * Math.sin(ph * Math.PI)})`; c.lineWidth = 1.5; c.beginPath(); c.arc(bx, by, 2 + ph * 5, 0, TAU); c.stroke(); }
    c.fillStyle = 'rgba(255,230,210,0.35)'; c.beginPath(); c.ellipse(x - r * 0.35, y - 1, r * 0.25, r * 0.06, -0.15, 0, TAU); c.fill();
    c.restore();
  };

  // 국자 (손잡이는 위로)
  P.ladle = function (c, x, y, s, full) {
    c.save(); c.translate(x, y); c.scale(s, s);
    c.strokeStyle = lg(c, 0, 0, 60, -80, [[0, '#8a9098'], [0.5, '#eef1f4'], [1, '#8a9098']]); c.lineWidth = 7; c.lineCap = 'round';
    c.beginPath(); c.moveTo(6, -8); c.quadraticCurveTo(20, -40, 52, -78); c.stroke(); c.lineCap = 'butt';
    c.fillStyle = '#4a3020'; rr(c, 44, -96, 14, 24, 5); c.fill();
    c.fillStyle = 'rgba(0,0,0,0.25)'; c.beginPath(); c.ellipse(2, 14, 20, 6, 0, 0, TAU); c.fill();
    c.fillStyle = lg(c, -20, 0, 20, 0, [[0, '#7a8088'], [0.35, '#e6eaee'], [1, '#6e747c']]); c.beginPath(); c.arc(0, 0, 20, 0, Math.PI); c.closePath(); c.fill();
    c.fillStyle = lg(c, 0, -6, 0, 6, [[0, '#f6f8fa'], [1, '#a8afb6']]); c.beginPath(); c.ellipse(0, 0, 20, 6, 0, 0, TAU); c.fill();
    if (full) { c.fillStyle = rg(c, 0, 0, 1, 18, [[0, '#f25a3e'], [1, '#b82a1a']], -5, -1); c.beginPath(); c.ellipse(0, 1, 17, 4.6, 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,230,210,0.5)'; c.beginPath(); c.ellipse(-6, 0, 5, 1.2, 0, 0, TAU); c.fill(); }
    c.restore();
  };

  // 어묵 판 (물결 모양으로 접힌 납작 어묵)
  P.fishSheet = function (c, x, y, w, h) {
    c.fillStyle = 'rgba(0,0,0,0.3)'; rr(c, x + 5, y + 8, w, h, 12); c.fill();
    c.fillStyle = lg(c, x, y, x, y + h, [[0, '#f0c27a'], [0.5, '#e2a65a'], [1, '#c98a40']]); rr(c, x, y, w, h, 12); c.fill();
    c.save(); rr(c, x, y, w, h, 12); c.clip();
    for (let k = 0; k < 5; k++) { const yy = y + h * (k + 0.5) / 5; c.fillStyle = 'rgba(120,70,20,0.22)'; c.beginPath(); c.moveTo(x, yy); for (let xx = 0; xx <= w; xx += 18) c.lineTo(x + xx, yy + Math.sin(xx * 0.18 + k) * 4); c.lineTo(x + w, yy + 6); c.lineTo(x, yy + 6); c.fill();
      c.strokeStyle = 'rgba(255,235,190,0.55)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, yy - 4); for (let xx = 0; xx <= w; xx += 18) c.lineTo(x + xx, yy - 4 + Math.sin(xx * 0.18 + k) * 4); c.stroke(); }
    const r = rng(9); c.fillStyle = 'rgba(150,90,30,0.35)'; for (let k = 0; k < 60; k++) { c.beginPath(); c.arc(x + r() * w, y + r() * h, 0.8 + r(), 0, TAU); c.fill(); }
    c.restore();
    c.strokeStyle = '#a86e2e'; c.lineWidth = 3; rr(c, x, y, w, h, 12); c.stroke();
  };
  // 나무 꼬치
  P.stick = function (c, x, y0, y1, wid) {
    c.fillStyle = lg(c, x - wid / 2, 0, x + wid / 2, 0, [[0, '#c79a5e'], [0.5, '#f0d6a2'], [1, '#b88a50']]);
    c.beginPath(); c.moveTo(x - wid / 2, y0); c.lineTo(x + wid / 2, y0); c.lineTo(x + wid / 2, y1 - wid); c.lineTo(x, y1); c.lineTo(x - wid / 2, y1 - wid); c.closePath(); c.fill();
  };
  // 꼬치에 꿴 어묵 한 겹
  P.fishFold = function (c, x, y, w, flip) {
    c.save(); c.translate(x, y);
    c.fillStyle = lg(c, 0, -w * 0.22, 0, w * 0.22, [[0, '#f4ca86'], [1, '#c98a40']]); rr(c, -w / 2, -w * 0.2, w, w * 0.4, w * 0.2); c.fill();
    c.strokeStyle = '#a86e2e'; c.lineWidth = 2; rr(c, -w / 2, -w * 0.2, w, w * 0.4, w * 0.2); c.stroke();
    c.fillStyle = 'rgba(255,240,210,0.6)'; rr(c, -w * 0.3 + (flip ? 6 : 0), -w * 0.13, w * 0.4, w * 0.07, 3); c.fill();
    c.restore();
  };

  // 호떡 반죽 (눌리면 납작해져요)
  P.dough = function (c, x, y, rx, ry, filled) {
    c.fillStyle = 'rgba(0,0,0,0.28)'; c.beginPath(); c.ellipse(x + 4, y + ry * 0.8, rx * 1.02, ry * 0.35, 0, 0, TAU); c.fill();
    c.fillStyle = rg(c, x, y, 2, Math.max(rx, ry), [[0, '#fff8ea'], [0.6, '#f4e2c2'], [1, '#d9bf94']], x - rx * 0.3, y - ry * 0.35); c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill();
    const r = rng(4); c.fillStyle = 'rgba(255,255,255,0.7)'; for (let k = 0; k < 18; k++) { c.beginPath(); c.arc(x + (r() - 0.5) * rx * 1.4, y + (r() - 0.5) * ry * 1.2, 0.8 + r() * 1.4, 0, TAU); c.fill(); }
    c.fillStyle = 'rgba(190,150,100,0.18)'; c.beginPath(); c.ellipse(x + rx * 0.25, y + ry * 0.3, rx * 0.5, ry * 0.3, 0.3, 0, TAU); c.fill();
    if (filled) P.filling(c, x, y, Math.min(rx, ry) * 0.5);
  };
  // 흑설탕·계피·견과 속
  P.filling = function (c, x, y, r) {
    c.fillStyle = rg(c, x, y, 1, r, [[0, '#8e4a1a'], [1, '#5e2c0c']], x - r * 0.3, y - r * 0.3); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
    const rn = rng(8);
    for (let k = 0; k < 16; k++) { const a = rn() * TAU, d = Math.sqrt(rn()) * r * 0.85; c.fillStyle = k % 3 ? '#c9843e' : '#fff0c8'; c.beginPath(); c.ellipse(x + Math.cos(a) * d, y + Math.sin(a) * d, k % 3 ? 1.6 : 2.6, k % 3 ? 1.6 : 1.4, a, 0, TAU); c.fill(); }
    c.fillStyle = 'rgba(255,220,170,0.35)'; c.beginPath(); c.ellipse(x - r * 0.35, y - r * 0.4, r * 0.35, r * 0.12, -0.5, 0, TAU); c.fill();
  };
  // 설탕 그릇 (도자기)
  P.sugarBowl = function (c, x, y, r) {
    c.fillStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); c.ellipse(x + 4, y + r * 0.75, r * 1.05, r * 0.3, 0, 0, TAU); c.fill();
    c.fillStyle = lg(c, x - r, 0, x + r, 0, [[0, '#2d4a7a'], [0.35, '#5f86c0'], [1, '#243c66']]); c.beginPath(); c.moveTo(x - r, y); c.quadraticCurveTo(x - r * 0.9, y + r * 0.85, x, y + r * 0.85); c.quadraticCurveTo(x + r * 0.9, y + r * 0.85, x + r, y); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - r * 0.6, y + r * 0.35); c.quadraticCurveTo(x, y + r * 0.5, x + r * 0.6, y + r * 0.35); c.stroke();
    c.fillStyle = '#eef2f8'; c.beginPath(); c.ellipse(x, y, r, r * 0.3, 0, 0, TAU); c.fill();
    c.save(); c.beginPath(); c.ellipse(x, y + 1, r * 0.88, r * 0.24, 0, 0, TAU); c.clip(); P.filling(c, x, y + 1, r * 0.95); c.restore();
  };
  // 숟가락에 뜬 속
  P.spoon = function (c, x, y) {
    c.strokeStyle = lg(c, x, y, x + 40, y + 60, [[0, '#9aa1a9'], [0.5, '#f0f3f6'], [1, '#8a9098']]); c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(x + 8, y + 10); c.lineTo(x + 34, y + 62); c.stroke(); c.lineCap = 'butt';
    c.fillStyle = lg(c, x - 16, y, x + 16, y, [[0, '#8a9098'], [0.4, '#f0f3f6'], [1, '#7a8088']]); c.beginPath(); c.ellipse(x, y, 17, 12, -0.4, 0, TAU); c.fill();
    c.save(); c.beginPath(); c.ellipse(x, y - 1, 13, 8, -0.4, 0, TAU); c.clip(); P.filling(c, x, y - 1, 13); c.restore();
  };

  // 도마
  P.board = function (c, b) {
    c.fillStyle = 'rgba(0,0,0,0.35)'; rr(c, b.x + 6, b.y + 10, b.w, b.h, 18); c.fill();
    c.fillStyle = lg(c, b.x, b.y, b.x, b.y + b.h, [[0, '#e2b27a'], [1, '#c08a52']]); rr(c, b.x, b.y, b.w, b.h, 16); c.fill();
    c.save(); rr(c, b.x, b.y, b.w, b.h, 16); c.clip();
    const r = rng(21); c.strokeStyle = 'rgba(140,90,40,0.28)'; c.lineWidth = 1.5;
    for (let k = 0; k < 9; k++) { const yy = b.y + b.h * (k + 0.5) / 9; c.beginPath(); c.moveTo(b.x, yy); for (let xx = 0; xx <= b.w; xx += 30) c.lineTo(b.x + xx, yy + Math.sin(xx * 0.015 + k * 1.3) * 3); c.stroke(); }
    c.strokeStyle = 'rgba(120,70,30,0.25)'; c.lineWidth = 1; for (let k = 0; k < 14; k++) { const xx = b.x + r() * b.w, yy = b.y + r() * b.h; c.beginPath(); c.moveTo(xx, yy); c.lineTo(xx + 8 + r() * 14, yy + (r() - 0.5) * 4); c.stroke(); }
    c.fillStyle = 'rgba(255,240,210,0.2)'; c.fillRect(b.x, b.y, b.w, 8);
    c.restore();
    c.fillStyle = lg(c, b.x, b.y + b.h - 12, b.x, b.y + b.h + 4, [[0, '#a87440'], [1, '#7e5228']]); rr(c, b.x, b.y + b.h - 12, b.w, 16, 8); c.fill();
    c.fillStyle = '#5e3a1c'; c.beginPath(); c.arc(b.x + b.w - 24, b.y + 22, 8, 0, TAU); c.fill();
  };
  // 순대 한 토막 (겉은 윤기, 단면은 당면·채소 점)
  P.sundaeSeg = function (c, a, b, y, r, roundL, roundR) {
    c.fillStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); c.ellipse((a + b) / 2 + 3, y + r * 0.95, (b - a) / 2, r * 0.25, 0, 0, TAU); c.fill();
    c.fillStyle = lg(c, 0, y - r, 0, y + r, [[0, '#6e3e56'], [0.35, '#4a2638'], [1, '#22101a']]);
    c.beginPath();
    if (roundL) { c.moveTo(a + r, y - r); c.arc(a + r, y, r, -Math.PI / 2, Math.PI / 2, true); } else { c.moveTo(a, y - r); c.lineTo(a, y + r); }
    if (roundR) { c.lineTo(b - r, y + r); c.arc(b - r, y, r, Math.PI / 2, -Math.PI / 2, true); } else { c.lineTo(b, y + r); c.lineTo(b, y - r); }
    c.closePath(); c.fill();
    c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 1; for (let xx = a + 10; xx < b - 6; xx += 14) { c.beginPath(); c.moveTo(xx, y - r * 0.9); c.quadraticCurveTo(xx + 3, y, xx, y + r * 0.9); c.stroke(); }
    c.fillStyle = 'rgba(255,220,235,0.3)'; rr(c, a + (roundL ? r * 0.6 : 4), y - r * 0.7, Math.max(4, b - a - (roundL ? r * 0.6 : 4) - (roundR ? r * 0.6 : 4)), r * 0.28, r * 0.14); c.fill();
  };
  P.sundaeFace = function (c, x, y, r) {
    c.fillStyle = '#3a1c2a'; c.beginPath(); c.ellipse(x, y, r * 0.32, r, 0, 0, TAU); c.fill();
    c.fillStyle = rg(c, x, y, 1, r, [[0, '#7a4a60'], [1, '#4e2a3c']]); c.beginPath(); c.ellipse(x, y, r * 0.26, r * 0.86, 0, 0, TAU); c.fill();
    const rn = rng(Math.round(x)); for (let k = 0; k < 7; k++) { c.fillStyle = k % 3 === 0 ? '#9ac46a' : '#efe0cc'; c.beginPath(); c.arc(x + (rn() - 0.5) * r * 0.3, y + (rn() - 0.5) * r * 1.4, 1.5 + rn(), 0, TAU); c.fill(); }
  };
  // 식칼
  P.knife = function (c, x, y, rot) {
    c.save(); c.translate(x, y); c.rotate(rot);
    c.fillStyle = 'rgba(0,0,0,0.25)'; c.beginPath(); c.moveTo(-2, -66); c.lineTo(16, -66); c.lineTo(16, 12); c.quadraticCurveTo(6, 20, -2, 10); c.fill();
    c.fillStyle = lg(c, -8, 0, 12, 0, [[0, '#f8fafc'], [0.5, '#cfd6de'], [1, '#9aa3ad']]); c.beginPath(); c.moveTo(-8, -72); c.lineTo(12, -72); c.lineTo(12, 6); c.quadraticCurveTo(2, 16, -8, 4); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-8, -70); c.lineTo(-8, 3); c.stroke();
    c.fillStyle = '#b8c0c8'; rr(c, -10, -80, 24, 9, 3); c.fill();
    c.fillStyle = lg(c, -10, 0, 14, 0, [[0, '#4a2c16'], [0.5, '#7a4e2a'], [1, '#4a2c16']]); rr(c, -9, -124, 22, 46, 7); c.fill();
    c.fillStyle = '#d8dde3'; for (const ry of [-114, -100, -88]) { c.beginPath(); c.arc(2, ry, 2.4, 0, TAU); c.fill(); }
    c.restore();
  };
})();

// 음식 그림 (말풍선·쟁반·탭에 쓰는 작은 그림)
(function () {
  const ART = window.ART, TAU = Math.PI * 2, PR = ART.prop, rr = (c, x, y, w, h, r) => ART.rr(c, x, y, w, h, r);
  const lg = (c, x0, y0, x1, y1, stops) => { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, col]) => g.addColorStop(o, col)); return g; };
  const rg = (c, x, y, r0, r1, stops, fx, fy) => { const g = c.createRadialGradient(fx == null ? x : fx, fy == null ? y : fy, r0, x, y, r1); stops.forEach(([o, col]) => g.addColorStop(o, col)); return g; };
  const old = ART.food;
  ART.food = function (c, kind, x, y, s) {
    c.save(); c.translate(x, y); c.scale(s, s);
    if (kind === 'tteok') {
      // 종이컵 그릇 + 윤기 나는 떡볶이 + 어묵 한 조각
      c.fillStyle = 'rgba(0,0,0,0.2)'; c.beginPath(); c.ellipse(1, 17, 15, 3.5, 0, 0, TAU); c.fill();
      c.fillStyle = lg(c, -20, 0, 20, 0, [[0, '#e8d3ae'], [0.4, '#fbf0dc'], [1, '#d9c29a']]); c.beginPath(); c.moveTo(-20, -4); c.lineTo(20, -4); c.lineTo(14, 16); c.lineTo(-14, 16); c.closePath(); c.fill();
      c.fillStyle = '#d14b3a'; c.beginPath(); c.moveTo(-19, 1); c.lineTo(19, 1); c.lineTo(18.2, 4); c.lineTo(-18.2, 4); c.closePath(); c.fill();
      c.fillStyle = rg(c, 0, -6, 2, 22, [[0, '#f4583c'], [1, '#b92c1c']], -5, -8); c.beginPath(); c.ellipse(0, -5, 21, 8, 0, 0, TAU); c.fill();
      c.fillStyle = lg(c, 0, -14, 0, -4, [[0, '#f4c27a'], [1, '#c98a40']]); c.beginPath(); c.moveTo(-15, -10); c.lineTo(-5, -12); c.lineTo(-7, -5); c.lineTo(-16, -4); c.closePath(); c.fill();
      for (const [cx, cy, a] of [[-6, -8, 0.4], [5, -10, -0.3], [11, -5, 0.6], [0, -3, -0.2]]) PR.riceCake(c, cx, cy, a, 0.5, true);
      c.fillStyle = '#4caf50'; c.beginPath(); c.ellipse(-12, -6, 3, 1.4, 0.4, 0, TAU); c.ellipse(8, -12, 2.6, 1.2, -0.3, 0, TAU); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.45)'; c.beginPath(); c.ellipse(-4, -10, 6, 1.5, -0.2, 0, TAU); c.fill();
    } else if (kind === 'eomuk') {
      PR.stick(c, 0, -28, 26, 4);
      for (let i = 0; i < 3; i++) PR.fishFold(c, i % 2 ? 4 : -4, -16 + i * 11, 26, i % 2);
      c.fillStyle = 'rgba(255,255,255,0.35)'; for (let k = 0; k < 2; k++) { c.beginPath(); c.arc(-10 + k * 18, -26 + k * 3, 1.6, 0, TAU); c.fill(); }
    } else if (kind === 'sikhye') {
      c.fillStyle = 'rgba(0,0,0,0.2)'; c.beginPath(); c.ellipse(1, 15, 15, 3.5, 0, 0, TAU); c.fill();
      c.fillStyle = lg(c, -18, 0, 18, 0, [[0, '#9c6e1e'], [0.35, '#f0c65a'], [0.7, '#c8942e'], [1, '#8a5e18']]); c.beginPath(); c.moveTo(-18, -6); c.quadraticCurveTo(-16, 14, 0, 14); c.quadraticCurveTo(16, 14, 18, -6); c.closePath(); c.fill();
      c.fillStyle = lg(c, 0, -12, 0, 0, [[0, '#f8dc86'], [1, '#c8942e']]); c.beginPath(); c.ellipse(0, -6, 18, 6, 0, 0, TAU); c.fill();
      c.fillStyle = rg(c, 0, -6, 1, 15, [[0, '#fffbef'], [1, '#e9dcbc']]); c.beginPath(); c.ellipse(0, -6, 15, 4.5, 0, 0, TAU); c.fill();
      c.fillStyle = '#efe4c8'; for (const [a, b] of [[-6, -6], [2, -7], [7, -5], [-1, -4], [-9, -5]]) { c.beginPath(); c.ellipse(a, b, 2, 1, 0.5, 0, TAU); c.fill(); }
      c.fillStyle = 'rgba(200,235,255,0.8)'; rr(c, -10, -9, 6, 4, 1.5); c.fill(); rr(c, 3, -8, 5, 3.5, 1.5); c.fill();
      c.fillStyle = '#d8342f'; c.beginPath(); c.arc(9, -7, 1.6, 0, TAU); c.fill();
    } else if (kind === 'hotteok') {
      c.fillStyle = 'rgba(0,0,0,0.2)'; c.beginPath(); c.ellipse(1, 17, 17, 3.5, 0, 0, TAU); c.fill();
      c.fillStyle = lg(c, 0, -2, 0, 18, [[0, '#fbf0dc'], [1, '#d9c29a']]); rr(c, -20, -2, 40, 20, 4); c.fill();
      c.fillStyle = rg(c, 0, -3, 2, 20, [[0, '#f0b060'], [0.7, '#cf7f30'], [1, '#9a5518']], -5, -7); c.beginPath(); c.ellipse(0, -3, 19, 14, 0, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(120,60,15,0.35)'; c.lineWidth = 1; c.beginPath(); c.ellipse(0, -3, 14, 10, 0, 0.3, 2.6); c.stroke();
      c.fillStyle = '#6a300c'; c.beginPath(); c.ellipse(4, 1, 6, 2.6, 0.3, 0, TAU); c.fill();
      c.fillStyle = 'rgba(255,245,220,0.55)'; c.beginPath(); c.ellipse(-8, -9, 6, 2.4, -0.4, 0, TAU); c.fill();
    } else if (kind === 'sundae') {
      c.fillStyle = 'rgba(0,0,0,0.2)'; c.beginPath(); c.ellipse(1, 14, 21, 4, 0, 0, TAU); c.fill();
      c.fillStyle = lg(c, 0, -4, 0, 16, [[0, '#fbf0dc'], [1, '#d9c29a']]); c.beginPath(); c.ellipse(0, 6, 23, 11, 0, 0, TAU); c.fill();
      for (const [sx, sy] of [[-12, 1], [-3, -4], [7, -1], [-6, 6], [4, 6], [13, 4]]) {
        c.fillStyle = '#22101a'; c.beginPath(); c.ellipse(sx, sy, 6.5, 5, 0, 0, TAU); c.fill();
        c.fillStyle = rg(c, sx, sy, 1, 5, [[0, '#7a4a60'], [1, '#4a2638']]); c.beginPath(); c.ellipse(sx, sy, 5, 3.8, 0, 0, TAU); c.fill();
        c.fillStyle = '#efe0cc'; for (const [dx, dy] of [[-2, -1], [1.5, 0.5], [0, 1.6]]) { c.beginPath(); c.arc(sx + dx, sy + dy, 0.8, 0, TAU); c.fill(); }
        c.fillStyle = '#9ac46a'; c.beginPath(); c.arc(sx + 2, sy - 1.5, 0.7, 0, TAU); c.fill();
      }
      c.fillStyle = '#fff'; c.beginPath(); c.arc(18, -6, 4, 0, TAU); c.fill(); c.fillStyle = '#b89a7a'; c.beginPath(); c.arc(18, -6, 2.4, 0, TAU); c.fill();
    } else { c.restore(); return old(c, kind, x, y, s); }
    c.restore();
  };
})();

// 장사 화면 떡볶이 자리: 장사 준비와 같은 사각 철판
(function () {
  const ART = window.ART, PR = ART.prop, TAU = Math.PI * 2;
  const old = ART.station;
  ART.station = function (c, kind, cx, cy, w, h, st, t) {
    if (kind !== 'tteok' || st.locked) return old(c, kind, cx, cy, w, h, st, t);
    c.save();
    c.fillStyle = 'rgba(0,0,0,0.25)'; c.beginPath(); c.ellipse(cx, cy + h * 0.38, w * 0.48, h * 0.14, 0, 0, TAU); c.fill();
    const p = { x: cx - w * 0.38, y: cy - h * 0.26, w: w * 0.76, h: h * 0.5 }; p.cx = cx; p.cy = p.y + p.h / 2;
    PR.griddle(c, p);
    PR.sauce(c, p, 3, 1, t);
    const s = h / 130, n = Math.min(18, 6 + (st.stock || 0) * 2);
    c.save(); ART.rr(c, p.x, p.y, p.w, p.h, 6); c.clip();
    for (let k = 0; k < n; k++) { const fx = (k * 0.618) % 1, fy = (k * 0.382 + (k % 3) * 0.29) % 1; PR.riceCake(c, p.x + p.w * (0.1 + 0.8 * fx), p.y + p.h * (0.15 + 0.7 * fy), ((k * 37) % 7 - 3) * 0.35, 0.75 * s, true); }
    c.restore();
    if (st.cooking) for (let k = 0; k < 3; k++) { const ph = (t * 0.6 + k / 3) % 1; c.strokeStyle = `rgba(255,255,255,${0.3 * Math.sin(ph * Math.PI)})`; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(p.x + p.w * (0.25 + k * 0.25), p.y - ph * 20); c.quadraticCurveTo(p.x + p.w * (0.3 + k * 0.25), p.y - 20 - ph * 30, p.x + p.w * (0.24 + k * 0.25), p.y - 40 - ph * 40); c.stroke(); c.lineCap = 'butt'; }
    c.restore();
  };
})();

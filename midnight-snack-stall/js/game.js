// 야시장 포장마차 (Midnight Snack Stall) - 스테이지 방식 게임 본체
(function () {
  'use strict';
  const B = window.BALANCE, ART = window.ART, SFX = window.SFX, SDK = window.SDK;
  const ALL = ['tteok', 'eomuk', 'sikhye', 'hotteok'];
  const SLOTS = ['tent', 'lantern', 'counter', 'sign'];
  const SAVE_KEY = 'mss_save_v2';
  const FONT = '"Jua", "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", sans-serif';

  // ---------- 글자 ----------
  let lang = 'en', T = window.LANG.en;
  function tr(key, vars) {
    let s = T[key] != null ? T[key] : (window.LANG.en[key] != null ? window.LANG.en[key] : key);
    if (vars) for (const k in vars) s = s.split('{' + k + '}').join(vars[k]);
    return s;
  }
  function setLang(l) { lang = window.LANG[l] ? l : 'en'; T = window.LANG[lang]; document.documentElement.lang = lang; document.title = tr('title'); }
  const mName = m => tr('menu_' + m);
  const fmt = n => Math.floor(n).toLocaleString('en-US');

  // ---------- 저장 ----------
  function freshSave() {
    return { v: 2, coins: 0, best: [], unlocked: 0, deco: { tent: -1, lantern: -1, counter: -1, sign: -1 },
      up: { fast: 0, more: 0, shoes: 0, tray: 0, cushion: 0 }, tut: 0, muted: false, lang: null };
  }
  let S = freshSave();
  function save() { SDK.save(SAVE_KEY, JSON.stringify(S)); }
  function load() {
    const raw = SDK.load(SAVE_KEY); if (!raw) return;
    try {
      const d = JSON.parse(raw), f = freshSave();
      S = Object.assign(f, d);
      S.deco = Object.assign(f.deco, d.deco || {}); S.up = Object.assign(f.up, d.up || {});
      if (!Array.isArray(S.best)) S.best = [];
    } catch (e) {}
  }
  const starsTotal = () => S.best.reduce((a, b) => a + (b || 0), 0);
  const starsSpent = () => SLOTS.reduce((a, k) => a + (S.deco[k] >= 0 ? B.deco[k].cost : 0), 0);
  const starsFree = () => starsTotal() - starsSpent();
  const decoBonus = () => SLOTS.reduce((a, k) => a + (S.deco[k] >= 0 ? B.deco[k].bonus : 0), 0);

  // ---------- 숫자 ----------
  const U = B.upgrades;
  const cookTime = m => B.menus[m].cook * Math.pow(U.fast.mult, S.up.fast);
  const batch = m => B.menus[m].batch + S.up.more * U.more.add;
  const ownerSpeed = () => B.owner.speed * Math.pow(U.shoes.mult, S.up.shoes) * (W / 1280); // 화면 폭에 맞춰 걸리는 시간은 같게
  const trayCap = () => B.owner.tray + S.up.tray * U.tray.add;
  const patMult = () => Math.pow(U.cushion.mult, S.up.cushion);
  const upCost = k => U[k].costs[S.up[k]];

  // ---------- 화면 ----------
  const cv = document.getElementById('game'), ctx = cv.getContext('2d');
  const ui = document.getElementById('ui');
  let W = 1280, H = 720, portrait = false, scale = 1, offX = 0, offY = 0, dpr = 1, F = 1;
  let L = {}, bg = null;

  function layout() {
    const cfg = G.cfg || B.stages[0];
    const menus = cfg.menus.filter(m => !B.menus[m].self), nS = Math.max(1, menus.length), nSeat = cfg.seats; // 어묵통은 손님 앞 카운터에 따로
    if (!portrait) {
      const sW = nS >= 4 ? 210 : 240, step = Math.min(290, (W - 200) / nS);
      L = { top: 66, hudY: 33, canopyY: 92, groundY: 300, counterY: 410, sY: 555, sW, sH: 118, ownerY: 560, pot: { x: 86, y: 458, w: 132, h: 82 },
        goalBar: { x: 96, y: 104, w: 460 } }; // 굽는 자리 밑에 재료 칸이 생겨서 목표 막대는 위로
      L.stations = menus.map((m, i) => W / 2 + (i - (nS - 1) / 2) * step); L.step = step;
      const x0 = 190, x1 = W - 270, seatStep = nSeat > 1 ? (x1 - x0) / (nSeat - 1) : 0;
      L.seats = Array.from({ length: nSeat }, (_, i) => ({ x: nSeat > 1 ? x0 + i * seatStep : W / 2, y: 417, s: 1.08 }));
      L.line = [{ x: W - 130, y: 385, s: 0.9 }, { x: W - 50, y: 375, s: 0.86 }];
    } else {
      // 위는 시간·목표 두 줄, 굽는 자리는 엄지가 닿는 아래쪽
      const d = H - 1010;
      const sW = nS >= 4 ? 166 : 206, step = (W - 30) / nS;
      L = { top: 146, hudY: 42, canopyY: Math.max(170, 70 + d), groundY: 370 + d, counterY: 600 + d, sY: 800 + d, sW, sH: nS >= 4 ? 126 : 140, ownerY: 805 + d, pot: { x: 250, y: 662 + d, w: 150, h: 96 },
        goalBar: { x: 110, y: 106, w: 560 } };
      L.stations = menus.map((m, i) => 15 + step * (i + 0.5)); L.step = step;
      const front = [{ x: 140, y: 616 + d, s: 1.1 }, { x: 360, y: 616 + d, s: 1.1 }, { x: 580, y: 616 + d, s: 1.1 }];
      const back = [{ x: 250, y: 480 + d, s: 0.9 }, { x: 470, y: 480 + d, s: 0.9 }];
      L.seats = front.concat(back).slice(0, nSeat);
      L.line = [{ x: 630, y: 410 + d, s: 0.78 }, { x: 90, y: 410 + d, s: 0.78 }];
    }
    // 메뉴마다 자리(가운데 x, y, 크기): 어묵통은 카운터 위, 나머지는 아래 줄
    L.sx = {}; L.sy = {}; L.sw = {}; L.sh = {};
    cfg.menus.forEach(m => {
      if (B.menus[m].self) { L.sx[m] = L.pot.x; L.sy[m] = L.pot.y; L.sw[m] = L.pot.w; L.sh[m] = L.pot.h; }
      else { const i = menus.indexOf(m); L.sx[m] = L.stations[i]; L.sy[m] = L.sY; L.sw[m] = L.sW; L.sh[m] = L.sH; }
    });
  }

  function resize() {
    const cw = window.innerWidth, ch = window.innerHeight, oldW = W, oldPortrait = portrait;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    portrait = ch > cw * 1.05;
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    if (portrait) { W = 720; H = Math.round(clamp(720 * ch / cw, 1120, 1600)); }
    else { H = 720; W = Math.round(clamp(720 * cw / ch, 1100, 1600)); }
    F = portrait ? 1.3 : 1;
    scale = Math.min(cw / W, ch / H);
    offX = (cw - W * scale) / 2; offY = (ch - H * scale) / 2;
    cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr);
    cv.style.width = cw + 'px'; cv.style.height = ch + 'px';
    Object.assign(ui.style, { left: offX + 'px', top: offY + 'px', width: W * scale + 'px', height: H * scale + 'px' });
    ui.style.setProperty('--s', scale * (portrait ? 1.35 : 1));
    layout();
    bg = ART.buildBackground(W, H, L, S.deco);
    G.customers.forEach(c => { const p = spotOf(c); if (p && c.state !== 'in' && c.state !== 'out') { c.x = p.x; c.y = p.y; } });
    if (oldPortrait !== portrait && G.cfg) G.owner.x = L.stations[0]; else G.owner.x = G.owner.x * W / oldW;
    G.owner.x = Math.max(60, Math.min(W - 60, G.owner.x));
  }

  // ---------- 한 판 상태 ----------
  const G = {
    t: 0, stageIdx: 0, cfg: null, mode: 'play', timeLeft: 60, spawned: 0, spawnT: 0.8, customers: [], seats: [], st: {},
    owner: { x: 300, queue: [], cur: null, carry: [], busyT: 0, walking: false, dir: 1, face: 'down', faceT: 0 },
    keys: { l: false, r: false }, fx: [], flyers: [], coinsFly: [], earned: 0, served: 0, lost: 0, combo: 0, lastAct: -9,
    introT: 0, endT: 0, endMsg: '', overlay: null, taps: [], press: {}, adPause: false, paused: false, hits: [], nextId: 1, shake: {}, hudPulse: 0,
    toast: null, usedTouch: false, doubled: false, flipHinted: false
  };

  // ---------- 매일 밤 장사 (날짜마다 이벤트) ----------
  const EVENTS = ['rain', 'festival', 'rabbits', 'hurry', 'cheese'];
  function dayKey() { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function todayEvent() { const d = new Date(), n = Math.floor(new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() / 864e5); return EVENTS[((n % 5) + 5) % 5]; }
  const dailyOpen = () => (S.best[B.stages.length - 1] || 0) > 0;
  const dailyBest = () => (S.daily && S.daily.key === dayKey()) ? S.daily.best : 0;
  function buildDaily() {
    const D = B.daily, ev = todayEvent(), e = D.events[ev], c = JSON.parse(JSON.stringify(D.base));
    c.ev = ev; c.intro = 'ev_' + ev + '_d'; c.tipMult = e.tipMult || 1; c.topMult = e.topMult || null;
    if (e.countMult) c.count = Math.round(c.count * e.countMult);
    if (e.gapMult) c.gap = c.gap.map(g => g * e.gapMult);
    if (e.mix) c.mix = e.mix; if (e.topChance) c.topChance = e.topChance;
    if (e.goalMult) c.goals = c.goals.map(g => Math.round(g * e.goalMult));
    if (e.countMult && e.countMult < 1) c.goals = c.goals.map(g => Math.round(g * 0.85));
    return c;
  }
  const stageName = () => G.daily ? tr('daily_title', { e: tr('ev_' + G.cfg.ev) }) : tr('stage', { n: G.stageIdx + 1 });
  function startStage(i) {
    G.daily = i >= B.stages.length; G.stageIdx = G.daily ? B.stages.length : i; G.cfg = G.daily ? buildDaily() : B.stages[i]; G.dailyNew = false;
    G.timeLeft = G.cfg.time; G.spawned = 0; G.spawnT = 0.8; G.customers = []; G.fx = []; G.flyers = []; G.coinsFly = [];
    G.earned = 0; G.served = 0; G.lost = 0; G.combo = 0; G.lastAct = -9; G.introT = 0; G.endT = 0; G.endMsg = ''; G.mode = 'prep'; G.doubled = false; G.dough = 0;
    G.prep = newPrep(); G.drag = null;
    G.seats = Array.from({ length: G.cfg.seats }, () => ({ c: null, dirty: 0 }));
    G.st = {}; G.cfg.menus.forEach(m => { G.st[m] = { stock: 0, cook: -1, phase: 0, flipNeed: false, tp: null, readyT: 0 }; });
    Object.assign(G.owner, { queue: [], cur: null, carry: [], busyT: 0, walking: false, face: 'down' });
    closeOverlay();
    layout(); bg = ART.buildBackground(W, H, L, S.deco);
    G.owner.x = L.stations[0];
    SDK.gameplayStart();
  }
  // ---------- 장사 준비 (스테이지 전): 손으로 직접 만들기 ----------
  // 떡볶이: 떡 끌어다 넣기 → 양념 통 누르고 있다 적당히 떼기 → 동그랗게 휘젓기
  // 어묵: 어묵 판을 위에서 아래로 쓸어내려 꼬치에 꿰기
  // 호떡: 반죽 꾹 누르기 → 설탕 속 숟가락 끌어 넣기 → 위로 쓸어 오므리기
  const JOB_MENU = { pan: 'tteok', skewer: 'eomuk', dough: 'hotteok', cut: 'sundae' };
  const prepJobs = () => ['pan', 'skewer', 'dough', 'cut'].filter(j => G.cfg.menus.includes(JOB_MENU[j]));
  const jobCount = (P, j) => j === 'pan' ? P.pans : j === 'skewer' ? P.skewers : j === 'dough' ? P.dough : P.plates;
  const jobMax = j => j === 'pan' ? B.prep.maxPans : j === 'skewer' ? B.prep.skewerMax : j === 'dough' ? B.prep.doughMax : B.prep.plateMax;
  const CUT_N = 4; // 순대 한 줄을 4번 썰면 한 접시
  function newPrep() {
    const jobs = prepJobs();
    return { t: B.prep.time, job: jobs[0], servings: 0, pans: 0, skewers: 0, dough: 0, plates: 0, acts: 0, ct: { cuts: [], t0: 0 }, shake: {}, msg: null,
      pan: { step: 0, rice: 0, scoops: 0, stir: 0, t0: 0 }, // 떡볶이: 0 봉지 뜯기 → 1 떡 쏟기 → 2 국자로 양념 → 3 젓기
      sk: { anim: 0 }, dg: { step: 0, press: 0, pressing: false } };
  }
  function prepFull(job) { return jobCount(G.prep, job) >= jobMax(job); }
  function prepMsg(text, col) { G.prep.msg = { text, col: col || '#ffe27a', t: 1.1 }; }
  function prepUnit(job, perfect) { // 한 개 완성
    const P = G.prep; if (!P || prepFull(job)) return;
    if (job === 'pan') { P.pans++; P.servings += B.prep.panServings + (perfect ? B.prep.perfectBonus : 0); P.pan = { step: 0, rice: 0, scoops: 0, stir: 0, t0: 0 }; }
    else if (job === 'skewer') { P.skewers++; P.sk.anim = 0.35; }
    else if (job === 'dough') { P.dough++; P.dg = { step: 0, press: 0, pressing: false }; }
    else { P.plates++; P.ct = { cuts: [], t0: 0 }; }
    P.acts++; SFX.ding(); buzz(20);
    prepMsg(perfect ? tr('perfect') : tr('good'), perfect ? '#7fe0ff' : '#ffe27a');
    // 다 찼으면 다음 일로
    if (prepFull(job)) { const nx = prepJobs().find(j => !prepFull(j)); if (nx) P.job = nx; }
  }
  function endPrep() {
    const P = G.prep; if (!P || G.mode !== 'prep') return;
    if (G.st.tteok) { G.st.tteok.stock = P.servings; G.st.tteok.touched = true; }
    if (G.st.eomuk) G.st.eomuk.stock = P.skewers;
    if (G.st.sundae) { G.st.sundae.stock = P.plates; G.st.sundae.touched = true; }
    G.dough = P.dough;
    if (!S.prepTut) { S.prepTut = 1; save(); }
    G.mode = 'play'; G.introT = 3.2; G.prep = null; G.drag = null; SFX.bell();
  }
  function updatePrep(dt) {
    const P = G.prep; P.t -= dt;
    for (const k in P.shake) { P.shake[k] -= dt; if (P.shake[k] <= 0) delete P.shake[k]; }
    if (P.msg) { P.msg.t -= dt; if (P.msg.t <= 0) P.msg = null; }
    if (P.sk.anim > 0) P.sk.anim -= dt;
    // 뜯은 봉지를 판 위에 대고 있으면 떡이 쏟아져요
    const D0 = G.drag, pn0 = P.pan;
    if (D0 && D0.kind === 'bag' && pn0.step === 1 && G.prepWS && inPan({ x: D0.x, y: D0.y }, 30)) {
      const was = pn0.rice; pn0.rice = Math.min(1, pn0.rice + dt * 0.85);
      if (Math.floor(was * 8) !== Math.floor(pn0.rice * 8)) SFX.tap();
      if (pn0.rice >= 1) { pn0.step = 2; G.drag = null; SFX.serve(); prepMsg(tr('good')); }
    }
    if (P.dg.pressing) { P.dg.press = Math.min(1, P.dg.press + dt / 0.55); if (P.dg.press >= 1) { P.dg.pressing = false; P.dg.step = 1; SFX.flip(); prepMsg(tr('pressed')); } }
    if (P.t <= 0) endPrep();
  }
  // 작업대 위치 (drawPrep에서 정해요)
  const inCirc = (p, c, r) => Math.hypot(p.x - c.x, p.y - c.y) <= r;
  const inRect = (p, r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
  const inPan = (p, m) => { const r = G.prepWS.pan; return r && p.x >= r.x - m && p.x <= r.x + r.w + m && p.y >= r.y - m && p.y <= r.y + r.h + m; };
  function prepDown(p) {
    const P = G.prep, WS = G.prepWS; if (!P || !WS || prepFull(P.job)) return;
    if (P.job === 'pan') {
      const pn = P.pan;
      if (!pn.t0) pn.t0 = G.t;
      const bag = WS.bag;
      if (pn.step === 0 && inRect(p, { x: bag.x - 30, y: bag.y - 40, w: bag.w + 60, h: bag.h * 0.45 + 40 })) G.drag = { kind: 'tear', x0: p.x, x: p.x, y: p.y };
      else if (pn.step === 1 && inRect(p, { x: bag.x - 20, y: bag.y - 20, w: bag.w + 40, h: bag.h + 40 })) { G.drag = { kind: 'bag', x: p.x, y: p.y }; SFX.tap(); }
      else if (pn.step === 2 && inCirc(p, WS.pot, WS.pot.r * 1.25)) { G.drag = { kind: 'ladle', x: p.x, y: p.y }; SFX.pour(); }
      else if (pn.step === 3 && inPan(p, 40)) G.drag = { kind: 'stir', a: Math.atan2(p.y - WS.pan.cy, p.x - WS.pan.cx) };
      else P.shake.pan = 0.25;
    } else if (P.job === 'cut') {
      if (inRect(p, { x: WS.board.x, y: WS.board.y - 60, w: WS.board.w, h: WS.board.h + 60 })) G.drag = { kind: 'knife', x: p.x, y: p.y, y0: p.y, x0: p.x, done: false };
      else P.shake.cut = 0.25;
    } else if (P.job === 'skewer') {
      if (inRect(p, WS.sheet) || inRect(p, WS.stick)) G.drag = { kind: 'skewer', y0: p.y, x0: p.x, t0: G.t, maxY: p.y };
      else P.shake.skewer = 0.25;
    } else {
      const dg = P.dg;
      if (dg.step === 0 && inCirc(p, WS.doughC, WS.doughC.r * 1.2)) { dg.pressing = true; SFX.tap(); }
      else if (dg.step === 1 && inCirc(p, WS.sugar, WS.sugar.r * 1.3)) { G.drag = { kind: 'spoon', x: p.x, y: p.y }; SFX.tap(); }
      else if (dg.step === 2 && inCirc(p, WS.doughC, WS.doughC.r * 1.3)) { G.drag = { kind: 'fold', y0: p.y, x: p.x, y: p.y }; }
      else P.shake.dough = 0.25;
    }
  }
  function prepMove(p) {
    const D = G.drag, WS = G.prepWS, P = G.prep; if (!D || !P) return;
    D.x = p.x; D.y = p.y;
    if (D.kind === 'stir') {
      const a = Math.atan2(p.y - WS.pan.cy, p.x - WS.pan.cx); let da = a - D.a;
      if (da > Math.PI) da -= Math.PI * 2; if (da < -Math.PI) da += Math.PI * 2;
      D.a = a; if (inPan(p, 60)) P.pan.stir += Math.abs(da);
      if (P.pan.stir >= Math.PI * 4) { G.drag = null; prepUnit('pan', G.t - P.pan.t0 <= B.prep.panPerfectTime); } // 빨리 끝내면 완벽
    } else if (D.kind === 'skewer') D.maxY = Math.max(D.maxY, p.y);
    else if (D.kind === 'knife' && !D.done) { // 칼로 위에서 아래로 순대를 지나가면 한 번 썰려요
      const sd = WS.sd;
      if (D.y0 < sd.y && p.y - D.y0 > sd.r * 1.2 && p.y > sd.y + sd.r * 0.6 && p.x > sd.x0 - 20 && p.x < sd.x1 + 20) {
        D.done = true; const ct = P.ct; if (!ct.t0) ct.t0 = G.t;
        const marks = WS.marks.map((mx, k) => ({ mx, k })).filter(o => !ct.cuts.includes(o.k));
        if (marks.length) { marks.sort((a, b) => Math.abs(a.mx - p.x) - Math.abs(b.mx - p.x)); ct.cuts.push(marks[0].k); SFX.flip(); buzz(18); }
        if (ct.cuts.length >= CUT_N) prepUnit('cut', G.t - ct.t0 <= B.prep.cutPerfectTime);
      }
    }
    else if (D.kind === 'tear' && P.pan.step === 0 && Math.abs(p.x - D.x0) >= WS.bag.w * 0.55) { P.pan.step = 1; G.drag = null; SFX.flip(); buzz(25); prepMsg(tr('torn')); }
  }
  function prepUp(p) {
    const D = G.drag, WS = G.prepWS, P = G.prep; G.drag = null;
    if (!P) return;
    if (P.dg.pressing) { P.dg.pressing = false; if (P.dg.press < 1) { P.dg.press = 0; prepMsg(tr('hold_longer'), '#ff9a8a'); } }
    if (!D || !WS) return;
    if (D.kind === 'ladle') {
      if (inPan(p, 30)) { P.pan.scoops++; SFX.serve(); buzz(15); if (P.pan.scoops >= 3) { P.pan.step = 3; prepMsg(tr('good')); } }
      else P.shake.pan = 0.25;
    } else if (D.kind === 'tear') prepMsg(tr('swipe_side'), '#ff9a8a');
    else if (D.kind === 'knife' && !D.done) prepMsg(tr('swipe_cut'), '#ff9a8a'); else if (D.kind === 'skewer') {
      if (D.maxY - D.y0 >= WS.sheet.h * 0.6) prepUnit('skewer', G.t - D.t0 < 0.4); else prepMsg(tr('swipe_down'), '#ff9a8a');
    } else if (D.kind === 'spoon') {
      if (inCirc(p, WS.doughC, WS.doughC.r * 1.2)) { P.dg.step = 2; SFX.serve(); } else P.shake.dough = 0.25;
    } else if (D.kind === 'fold') {
      if (D.y0 - p.y >= WS.doughC.r * 0.8) prepUnit('dough', false); else prepMsg(tr('swipe_up'), '#ff9a8a');
    }
  }

  // ---------- 손님 ----------
  function spotOf(c) { return c.seat != null ? L.seats[c.seat] : L.line[c.line]; }
  function freeSeat() { for (let i = 0; i < G.seats.length; i++) if (!G.seats[i].c && !G.seats[i].dirty) return i; return -1; }
  function freeLine() { for (let i = 0; i < B.waitSpots; i++) if (!G.customers.some(c => c.line === i && c.seat == null && c.state !== 'out')) return i; return -1; }
  function pickType() {
    const mix = G.cfg.mix; let sum = 0; for (const k in mix) sum += mix[k];
    let r = Math.random() * sum; for (const k in mix) { if ((r -= mix[k]) < 0) return k; }
    return 'dokkaebi';
  }
  function spawn() {
    let seat = freeSeat(), line = -1;
    if (seat < 0) { line = freeLine(); if (line < 0) return false; }
    const type = G.spawned === 0 ? 'dokkaebi' : pickType(), def = B.customers[type], menus = G.cfg.menus;
    const items = [];
    for (let i = 0; i < def.items; i++) {
      const m = G.spawned === 0 ? menus[0] : menus[Math.floor(Math.random() * menus.length)];
      const opts = topsFor(m); let tp = null;
      if (opts.length && G.spawned > 0 && Math.random() < (G.cfg.topChance || 0)) tp = opts[Math.floor(Math.random() * opts.length)];
      items.push({ m, tp, sent: false, done: false, bad: false });
    }
    const pat = def.patience * patMult() * (G.cfg.easy ? 1.5 : 1);
    const c = { id: G.nextId++, type, seat: seat >= 0 ? seat : null, line: seat >= 0 ? null : line, x: W + 70, y: 0, state: 'in', items,
      pat, maxPat: pat, mood: 'base', pay: def.pay, eatT: 0, bobP: Math.random() * 6, hearts: 3 };
    if (seat >= 0) G.seats[seat].c = c;
    c.y = spotOf(c).y;
    G.customers.push(c); G.spawned++;
    return true;
  }
  const needs = (c, m) => c.state === 'wait' && c.items.some(it => it.m === m && !it.sent);
  const topsFor = m => (G.cfg.tops || []).filter(t => B.tops[t].menu === m);

  function updateCustomers(dt) {
    // 줄 선 손님이 빈자리로
    for (const c of G.customers) {
      if (c.seat == null && (c.state === 'line' || c.state === 'in') && c.state !== 'out') {
        const s = freeSeat(); if (s >= 0) { c.seat = s; c.line = null; G.seats[s].c = c; c.state = 'in'; }
      }
    }
    for (const c of G.customers) {
      const p = spotOf(c);
      if (c.state === 'in') {
        c.y += (p.y - c.y) * Math.min(1, dt * 8);
        const dx = p.x - c.x, step = 340 * dt;
        if (Math.abs(dx) <= step) { c.x = p.x; c.y = p.y; c.state = c.seat != null ? 'wait' : 'line'; } else c.x += Math.sign(dx) * step;
      } else if (c.state === 'wait' || c.state === 'line') {
        const rate = G.coach ? 0 : c.state === 'line' ? 0.6 : (S.tut === 0 && G.stageIdx === 0 ? 0.35 : 1); // 안내 중엔 손님이 기다려 줘요
        c.pat = Math.max(0, c.pat - dt * rate);
        const r = c.pat / c.maxPat;
        c.hearts = Math.ceil(r * 3);
        c.mood = r < 0.3 ? 'angry' : 'base';
        if (c.state === 'wait') selfServe(c, dt);
        if (c.pat <= 0 && !c.items.some(it => it.sent && !it.done)) leave(c, true);
        else if (c.state === 'wait' && c.items.every(it => it.done)) { c.state = 'eat'; c.eatT = B.customers[c.type].eat; c.mood = 'happy'; SFX.happy(); }
      } else if (c.state === 'eat') {
        c.eatT -= dt;
        if (c.eatT <= 0) {
          let amount = 0; c.items.forEach(it => { const v = B.menus[it.m].price + (it.tp ? B.tops[it.tp].price * ((G.cfg.topMult && G.cfg.topMult[it.tp]) || 1) : 0); amount += it.bad ? v * B.badPay : v; });
          amount = Math.round(amount);
          amount = amount * c.pay + c.hearts * B.tipPerHeart * (G.cfg.tipMult || 1) + decoBonus();
          G.seats[c.seat].dirty = amount; G.seats[c.seat].c = null;
          c.state = 'out'; G.served++;
        }
      } else if (c.state === 'out') {
        c.x += (c.angry ? 1 : -1) * 380 * dt;
      }
    }
    G.customers = G.customers.filter(c => !(c.state === 'out' && (c.x < -140 || c.x > W + 140)));
  }
  function selfServe(c, dt) {
    c.selfT = (c.selfT || 0) + dt; if (c.selfT < 0.5) return;
    for (const it of c.items) {
      if (it.sent || !B.menus[it.m].self) continue;
      const st = G.st[it.m]; if (!st || st.stock <= 0) continue;
      st.stock--; it.sent = true; c.selfT = 0.15;
      G.flyers.push({ m: it.m, x0: L.sx[it.m], y0: L.sy[it.m] - L.sh[it.m] * 0.3, c, it, t: 0, dur: 0.45 });
      SFX.serve(); return;
    }
  }
  function leave(c, angry) {
    if (c.seat != null) G.seats[c.seat].c = null;
    c.state = 'out'; c.mood = 'angry'; c.angry = angry; c.seat = null; c.line = null;
    G.lost++; SFX.angry(); G.combo = 0;
  }

  function updateSpawns(dt) {
    if (G.mode !== 'play' || G.spawned >= G.cfg.count || G.coach) return;
    G.spawnT -= dt;
    if (G.spawnT <= 0) {
      if (spawn()) { const [a, b] = G.cfg.gap; G.spawnT = a + Math.random() * (b - a); if (S.tut === 0 && G.stageIdx === 0 && G.spawned < 3) G.spawnT += 3; }
      else G.spawnT = 0.5;
    }
  }

  // ---------- 조리 ----------
  function startCook(m, tp) {
    const st = G.st[m]; if (st.cook >= 0 || st.knead > 0 || (B.menus[m].self ? st.stock >= batch(m) : st.stock > 0)) return;
    if (B.menus[m].dough) { // 호떡: 준비한 반죽이 있으면 바로 튀기고, 없으면 반죽부터 만들어요
      if (G.dough > 0) G.dough--;
      else { st.knead = B.prep.doughMake; SFX.tap(); return; }
    }
    st.cook = 0; st.phase = 0; st.flipNeed = false; st.readyT = 0; SFX.sizzle();
  }
  function updateStations(dt) {
    for (const m of G.cfg.menus) {
      const st = G.st[m];
      if (st.knead > 0) { st.knead -= dt; if (st.knead <= 0) { st.knead = 0; st.cook = 0; st.phase = 0; st.flipNeed = false; st.readyT = 0; SFX.sizzle(); } }
      if (st.cook >= 0 && !st.flipNeed) {
        st.cook += dt;
        if (st.cook >= cookTime(m)) {
          if (B.menus[m].flip && st.phase === 0) { st.flipNeed = true; st.cook = cookTime(m); }
          else { st.cook = -1; st.phase = 0; st.stock = batch(m); st.readyT = 0; st.touched = false; SFX.ding(); if (B.menus[m].self) G.shake[m] = 0.25; }
        }
      }
      // 다 익은 걸 오래 두면 타요 (첫 스테이지는 안 타요)
      if (st.stock > 0 && B.menus[m].burn && !G.cfg.easy && !st.touched) { // 하나라도 집어 가면 남은 건 따뜻하게 보관돼요
        if (!G.coach) st.readyT += dt;
        const was = st.readyT - dt;
        if (was <= B.burnTime - 3 && st.readyT > B.burnTime - 3) { SFX.warn(); buzz(70); }
        if (st.readyT > B.burnTime) {
          st.stock = 0; st.readyT = 0; G.shake[m] = 0.4; SFX.angry(); buzz([90, 50, 90]);
          floatText(L.sx[m], L.sy[m] - L.sh[m] * 0.7, tr('burnt'), '#ff8a7a');
          for (let k = 0; k < 6; k++) G.fx.push({ x: L.sx[m] + (k - 2.5) * 14, y: L.sy[m] - 20, text: '·', col: '#888', t: k * 0.05, life: 1 });
        }
      }
    }
  }

  function buzz(p) { if (G.usedTouch && !S.muted && navigator.vibrate) { try { navigator.vibrate(p); } catch (e) {} } }
  // ---------- 사장님 ----------
  const PRESS = 0.16;
  function enqueue(a) { const o = G.owner; if (o.queue.length >= B.owner.queueMax) { SFX.nope(); return false; } o.queue.push(a); SFX.tap(); G.press[a.k === 'seat' ? 'seat' + a.i : 'st' + a.m] = PRESS; if (a.k === 'top') G.press['tp' + a.m + a.tp] = PRESS; return true; }
  function dropCarry() { const o = G.owner; if (!o.carry.length) return; o.carry.length = 0; SFX.flip(); floatText(o.x, L.ownerY - 170, '×', '#ff8a7a'); }
  function stationAct(m, canWait, tp) {
    const st = G.st[m], o = G.owner;
    if (B.menus[m].pour) { // 식혜는 찬 음료: 항아리에서 바로 따라요
      if (trayCap() - o.carry.length <= 0) { floatText(o.x, L.ownerY - 170, tr('full'), '#ffb03c'); SFX.nope(); return 'done'; }
      o.carry.push({ m, tp: null }); SFX.pour ? SFX.pour() : SFX.serve(); G.shake[m] = 0.15; return 'done';
    }
    if (B.menus[m].self) { // 어묵은 손님이 알아서 집어 먹어요. 사장님은 통만 채워요
      if (st.cook < 0 && st.stock < batch(m)) startCook(m);
      else if (st.cook < 0) { floatText(L.sx[m], L.sy[m] - L.sh[m] * 0.7, tr('self_full'), '#7fe0ff'); SFX.nope(); }
      return 'done';
    }
    if (st.flipNeed) { st.flipNeed = false; st.phase = 1; st.cook = 0; SFX.flip(); G.flipHinted = true; return canWait ? 'wait' : 'done'; }
    if (st.stock > 0) {
      const free = trayCap() - o.carry.length;
      if (free <= 0) { floatText(o.x, L.ownerY - 170, tr('full'), '#ffb03c'); SFX.nope(); return 'done'; }
      const n = 1; // 한 번 누르면 하나만 집어요 (남은 건 그대로 놓여 있어요)
      // 재료는 지금 집는 한 그릇에만 얹어요 (재료 칸을 눌렀을 때만)
      for (let i = 0; i < n; i++) o.carry.push({ m, tp: tp || null });
      if (tp) floatText(o.x, L.ownerY - 200, tr('top_added', { t: tr('top_' + tp) }), '#ffe27a');
      st.stock -= n; st.touched = true; if (st.stock <= 0) st.readyT = 0; SFX.serve(); return 'done';
    }
    if (st.cook < 0) { startCook(m, null); return canWait ? 'wait' : 'done'; }
    return canWait ? 'wait' : 'done';
  }
  function comboHit(x, y) {
    if (G.t - G.lastAct <= B.comboWindow) G.combo++; else G.combo = 1;
    G.lastAct = G.t;
    if (G.combo >= 2) {
      const bonus = Math.min(G.combo - 1, B.comboMax) * B.comboBonus; // 콤보가 길어져도 한 번에 너무 많이 안 붙게
      G.earned += bonus; floatText(x, y - 40, tr('combo', { n: G.combo }) + '  +' + bonus, '#7fe0ff');
    }
  }
  function seatAct(i) {
    const seat = G.seats[i], o = G.owner, p = L.seats[i];
    if (seat.dirty) {
      const amount = seat.dirty; seat.dirty = 0;
      G.earned += amount; SFX.coin();
      floatText(p.x, p.y - 80, '+' + fmt(amount), '#ffe27a');
      const n = Math.min(7, 3 + Math.floor(amount / 10));
      for (let k = 0; k < n; k++) G.coinsFly.push({ x0: p.x + (Math.random() - 0.5) * 40, y0: p.y - 10, t: -k * 0.05, dur: 0.55 });
      comboHit(p.x, p.y - 80);
      if (S.tut === 0) { S.tut = 1; save(); }
      return true;
    }
    const c = seat.c;
    if (c && c.state === 'wait') {
      let n = 0, bad = 0;
      // 먼저 주문과 똑같은 것, 그다음 메뉴만 같은 것(재료가 다르면 반값)
      for (const exact of [true, false]) {
        for (let k = o.carry.length - 1; k >= 0; k--) {
          const ci = o.carry[k];
          const it = c.items.find(x => !x.sent && x.m === ci.m && (!exact || (x.tp || null) === (ci.tp || null)));
          if (!it) continue;
          if (!exact) { it.bad = true; bad++; }
          it.sent = true; o.carry.splice(k, 1); n++;
          G.flyers.push({ m: ci.m, tp: ci.tp, x0: o.x, y0: L.ownerY - 185, c, it, t: -n * 0.06, dur: 0.22 });
        }
      }
      if (n) {
        SFX.serve(); o.face = 'up'; o.faceT = 0.45;
        if (bad) { G.combo = 0; c.pat = Math.max(0.5, c.pat - c.maxPat * 0.34); floatText(c.x, c.y - 200, tr('bad_order'), '#ff9a8a'); SFX.angry(); }
        else comboHit(c.x, c.y - 150);
        return true;
      }
    }
    SFX.nope();
    return false;
  }
  function updateOwner(dt) {
    const o = G.owner, sp = ownerSpeed();
    if (o.faceT > 0) { o.faceT -= dt; if (o.faceT <= 0) o.face = 'down'; }
    const man = (G.keys.r ? 1 : 0) - (G.keys.l ? 1 : 0);
    if (man) { o.queue.length = 0; o.cur = null; o.busyT = 0; o.x = Math.max(50, Math.min(W - 50, o.x + man * sp * dt)); o.dir = man; o.walking = true; return; }
    if (o.busyT > 0) { o.busyT -= dt; o.walking = false; return; }
    if (!o.cur) { o.cur = o.queue.shift() || null; if (!o.cur) { o.walking = false; return; } }
    const a = o.cur;
    const tx = a.k !== 'seat' ? L.sx[a.m] : L.seats[a.i].x;
    const dx = tx - o.x, step = sp * dt;
    if (Math.abs(dx) > step) { o.x += Math.sign(dx) * step; o.dir = Math.sign(dx); o.walking = true; return; }
    o.x = tx; o.walking = false;
    if (a.k !== 'seat') {
      // 다음에 누른 게 이 음식을 기다리는 손님이면, 다 익을 때까지 기다렸다 들고 가요
      const nx = o.queue[0], seatC = nx && nx.k === 'seat' && G.seats[nx.i].c;
      // 사장님이 혼자 집어 가지 않게: 손님을 이어서 눌렀거나, 이미 굽는 중인 걸 눌렀을 때만 기다렸다 들어요
      // 호떡(타는 메뉴)은 뒤집기·집기 모두 직접 눌러야 해요
      const st0 = G.st[a.m];
      if (!a.arrived) { a.arrived = true; a.waitOK = st0.cook >= 0 && !st0.flipNeed; }
      // 재료 칸을 누른 건 '재료 얹어 한 그릇 가져와'라서 익을 때까지 기다려요 (호떡은 빼고)
      const canWait = !B.menus[a.m].burn && (a.k === 'top' || (seatC && needs(seatC, a.m)) || (!nx && a.waitOK));
      const r = stationAct(a.m, canWait, a.k === 'top' ? a.tp : undefined);
      if (r === 'wait' && canWait) return;
      o.cur = null; o.busyT = B.owner.actPause;
    } else {
      const wasDirty = G.seats[a.i].dirty > 0;
      seatAct(a.i); o.cur = null; o.busyT = wasDirty ? B.owner.clearTime : B.owner.actPause;
    }
  }
  function interact() {
    const o = G.owner; o.queue.length = 0; o.cur = null;
    let bi = -1, bd = 90;
    L.seats.forEach((p, i) => {
      const seat = G.seats[i], d = Math.abs(p.x - o.x);
      const useful = seat.dirty || (seat.c && seat.c.state === 'wait' && o.carry.some(ci => needs(seat.c, ci.m)));
      if (useful && d < bd) { bd = d; bi = i; }
    });
    if (bi >= 0) { seatAct(bi); o.busyT = B.owner.actPause; return; }
    let si = null; bd = L.sW * 0.6;
    G.cfg.menus.forEach(m => { const d = Math.abs(L.sx[m] - o.x); if (d < bd) { bd = d; si = m; } });
    if (!si) { SFX.nope(); return; }
    stationAct(si, false); o.busyT = B.owner.actPause;
  }

  // ---------- 판 끝 ----------
  function starsFor(coins) { const g = G.cfg.goals; return coins >= g[2] ? 3 : coins >= g[1] ? 2 : coins >= g[0] ? 1 : 0; }
  // ---------- 따라 하는 안내 (재료·타는 것 처음 나올 때) ----------
  function updateCoach(dt) {
    S.coached = S.coached || {};
    const K = G.coach;
    if (!K) {
      if (G.introT > 0.4) return;
      for (const tp of (G.cfg.tops || [])) {
        if (S.coached[tp]) continue;
        const c = G.customers.find(q => q.state === 'wait' && q.items.some(it => it.tp === tp && !it.sent));
        if (c) { G.coach = { kind: 'top', tp, m: B.tops[tp].menu, c, step: 1, t: 0 }; SFX.ding(); return; }
      }
      if (!G.cfg.easy && !S.coached.burn) {
        const m = G.cfg.menus.find(m2 => B.menus[m2].burn && G.st[m2].stock > 0 && !G.st[m2].touched && G.st[m2].readyT > 1.2);
        if (m) { G.coach = { kind: 'burn', m, step: 1, t: 0 }; SFX.warn(); }
      }
      return;
    }
    K.t += dt;
    const st = G.st[K.m], o = G.owner;
    const finish = () => { S.coached[K.kind === 'top' ? K.tp : 'burn'] = 1; save(); G.coach = null; };
    if (K.kind === 'top') {
      if (K.c.state === 'out' && K.step < 4) return finish();
      const carrying = o.carry.some(ci => ci.m === K.m && ci.tp === K.tp);
      if (K.step === 1 && (carrying || o.queue.concat(o.cur ? [o.cur] : []).some(a => a.k === 'top' && a.tp === K.tp))) { K.step = 2; K.t = 0; }
      if (K.step === 2 && carrying) { K.step = 3; K.t = 0; }
      if (K.step === 3 && K.c.items.some(it => it.tp === K.tp && it.sent)) { K.step = 4; K.t = 0; SFX.happy(); }
      if (K.step === 4 && K.t > 2.2) finish();
    } else {
      if (K.step === 1 && (st.touched || st.stock <= 0)) { K.step = 2; K.t = 0; SFX.happy(); }
      if (K.step === 2 && K.t > 1.8) finish();
    }
  }
  function updateStage(dt) {
    if (G.mode === 'play') {
      if (G.introT > 0 && !G.coach) G.introT -= dt;
      if (!(S.tut === 0 && G.stageIdx === 0) && !G.coach) G.timeLeft -= dt; // 처음 배우는 동안은 시간이 안 가요
      const allDone = G.spawned >= G.cfg.count && !G.customers.some(c => c.state !== 'out') && !G.seats.some(s => s.dirty);
      if (G.timeLeft <= 0 || allDone) {
        G.timeLeft = Math.max(0, G.timeLeft);
        // 남은 자리 동전은 챙겨 줘요
        G.seats.forEach(s => { if (s.dirty) { G.earned += s.dirty; s.dirty = 0; } });
        G.customers.forEach(c => { if (c.state !== 'out') { c.state = 'out'; c.angry = false; if (c.seat != null) G.seats[c.seat].c = null; } });
        G.endMsg = allDone ? tr('all_done') : tr('time_up');
        if (allDone) { const bonus = Math.floor(G.timeLeft); if (bonus > 0) { G.earned += bonus; floatText(W / 2, H * 0.35, '+' + bonus, '#ffe27a'); } }
        G.mode = 'end'; G.endT = 1.6; SFX.bell(); SDK.gameplayStop();
      }
    } else if (G.mode === 'end') {
      G.endT -= dt;
      if (G.endT <= 0) { G.mode = 'result'; finishStage(); }
    }
  }
  function finishStage() {
    const stars = starsFor(G.earned), i = G.stageIdx;
    G.resultStars = stars;
    if (G.daily) { // 매일 밤 장사: 별·해금 대신 오늘 최고 기록, 동전은 1.5배
      S.coins += Math.round(G.earned * B.daily.rewardMult);
      if (G.earned > dailyBest()) { S.daily = { key: dayKey(), best: G.earned }; G.dailyNew = true; }
      save(); showResult(); return;
    }
    S.coins += G.earned;
    if (stars > (S.best[i] || 0)) S.best[i] = stars;
    if (stars > 0) S.unlocked = Math.max(S.unlocked, Math.min(B.stages.length - 1, i + 1));
    save();
    showResult();
  }

  // ---------- 효과 ----------
  function floatText(x, y, text, col) { G.fx.push({ x, y, text, col, t: 0, life: 1.1 }); }
  function toast(text, sec) { G.toast = { text, t: sec || 2.2 }; }
  function updateFx(dt) {
    G.fx.forEach(f => { f.t += dt; }); G.fx = G.fx.filter(f => f.t < f.life);
    for (const f of G.flyers) { f.t += dt; if (f.t >= f.dur && !f.done) { f.done = true; f.it.done = true; } }
    G.flyers = G.flyers.filter(f => !f.done);
    let pinged = false;
    for (const k of G.coinsFly) { k.t += dt; if (k.t >= k.dur && !k.done) { k.done = true; G.hudPulse = 0.25; if (!pinged) { SFX.coin(); pinged = true; } } }
    G.coinsFly = G.coinsFly.filter(k => !k.done);
    for (const m in G.shake) { G.shake[m] -= dt; if (G.shake[m] <= 0) delete G.shake[m]; }
    for (const k in G.press) { G.press[k] -= dt; if (G.press[k] <= 0) delete G.press[k]; }
    G.taps.forEach(p => { p.t += dt; }); G.taps = G.taps.filter(p => p.t < 0.4);
    if (G.hudPulse > 0) G.hudPulse -= dt;
    if (G.toast) { G.toast.t -= dt; if (G.toast.t <= 0) G.toast = null; }
  }

  // ---------- 광고 ----------
  function rewarded(fn) { SDK.ad('rewarded', ok => { if (ok) fn(); else toast(tr('ad_fail')); }); }
  SDK.onPause = () => { G.adPause = true; SFX.pause(true); };
  SDK.onResume = () => { G.adPause = false; SFX.pause(false); };
  SDK.onFake = () => toast(tr('fake_ad'), 1.6);

  // ---------- DOM 창 ----------
  const icons = {};
  function makeIcons() {
    const mk = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d')); return c.toDataURL(); };
    icons.coin = mk(40, 40, c => ART.coin(c, 20, 19, 15));
    icons.star = mk(40, 40, c => ART.star(c, 20, 21, 17, true));
    icons.starOff = mk(40, 40, c => ART.star(c, 20, 21, 17, false));
    icons.up = {
      fast: mk(80, 80, c => ART.food(c, 'tteok', 40, 46, 1.5)),
      more: mk(80, 80, c => { ART.food(c, 'eomuk', 28, 44, 1.1); ART.food(c, 'eomuk', 52, 44, 1.1); }),
      shoes: mk(80, 80, c => { c.fillStyle = '#d8342f'; ART.rr(c, 14, 36, 50, 22, 10); c.fill(); c.fillStyle = '#fff'; c.fillRect(14, 52, 54, 8); }),
      tray: mk(80, 80, c => { ART.tray(c, 40, 56, 1); ART.food(c, 'tteok', 28, 44, 0.8); ART.food(c, 'sikhye', 54, 46, 0.8); }),
      cushion: mk(80, 80, c => { c.fillStyle = '#c23b2e'; ART.rr(c, 12, 30, 56, 26, 12); c.fill(); c.fillStyle = '#ffd37a'; c.beginPath(); c.arc(40, 43, 5, 0, 7); c.fill(); })
    };
    icons.deco = {};
    SLOTS.forEach(k => { icons.deco[k] = [0, 1, 2].map(i => mk(120, 80, c => { c.fillStyle = '#1c2b63'; c.fillRect(0, 0, 120, 80); ART.decoPreview(c, k, i, 120, 80); })); });
  }
  const esc = s => String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const coinImg = () => `<img class="ci" src="${icons.coin}" alt="">`;
  const starImg = on => `<img class="ci" src="${on ? icons.star : icons.starOff}" alt="">`;
  // 창이 뜰 때 게임 화면을 누르던 손가락이 창의 버튼을 바로 누르지 않게 막아요
  let overlayAt = 0, uiDown = false;
  function openOverlay(name) {
    if (G.overlay !== name) { overlayAt = performance.now(); uiDown = false; }
    G.overlay = name; ui.classList.add('on');
  }
  ui.addEventListener('pointerdown', () => { if (performance.now() - overlayAt > 350) uiDown = true; });
  function closeOverlay() { G.overlay = null; ui.classList.remove('on'); ui.innerHTML = ''; }

  function showResult() {
    openOverlay('result');
    const i = G.stageIdx, stars = G.resultStars, g = G.cfg.goals;
    const starsHtml = [0, 1, 2].map(k => `<img class="bigstar${k < stars ? ' on' : ''}" style="animation-delay:${k * 0.25}s" src="${k < stars ? icons.star : icons.starOff}" alt="">`).join('');
    const hasNext = i + 1 < B.stages.length && S.unlocked > i;
    ui.innerHTML = `<div class="card result"><h2>${esc(G.daily ? (G.dailyNew ? tr('daily_new') : stageName()) : stars ? tr('res_clear', { n: i + 1 }) : tr('res_fail'))}</h2>
      <div class="stars">${starsHtml}</div>
      ${G.daily ? `<p>${esc(tr('daily_best', { n: fmt(dailyBest()) }))} · ${esc(tr('daily_reward'))}<br>${esc(tr('tomorrow'))}</p>` : stars ? '' : `<p>${esc(tr('res_need', { c: g[0] }))}</p>`}
      <div class="stats"><div><small>${esc(tr('res_coins'))}</small><b>${coinImg()}${fmt(G.doubled ? G.earned * 2 : G.earned)}</b></div><div><small>${esc(tr('res_served'))}</small><b>${G.served}</b></div><div><small>${esc(tr('res_left'))}</small><b>${G.lost}</b></div></div>
      ${G.earned > 0 && !G.doubled ? `<button class="big ad" data-act="double">${esc(tr('res_double'))} <em>${esc(tr('ad_tag'))}</em></button>` : ''}
      ${hasNext ? `<button class="big go" data-act="next">${esc(tr('res_next'))}</button>` : ''}
      ${!G.daily && i === B.stages.length - 1 && dailyOpen() ? `<button class="big go" data-act="daily">🌙 ${esc(tr('daily_btn'))}</button>` : ''}
      ${canUp() && !S.upHint ? `<div class="hint">${esc(tr('up_hint'))}</div>` : ''}
      <div class="row2"><button class="big mid" data-act="retry">${esc(tr('res_retry'))}</button><button class="big shopb${canBuy() ? ' dot' : ''}" data-act="upmenu">${esc(tr('res_up'))}</button></div></div>`;
  }

  const canUp = () => Object.keys(U).some(k => upCost(k) != null && S.coins >= upCost(k));
  const canDeco = () => SLOTS.some(k => S.deco[k] < 0 && starsFree() >= B.deco[k].cost);
  const canBuy = () => canUp() || canDeco();
  let menuTab = 'stages';
  function dailyBtn() {
    const ev = todayEvent();
    if (!dailyOpen()) return `<button class="big daily lock" disabled>🌙 ${esc(tr('daily_btn'))}<small>${esc(tr('daily_lock'))}</small></button>`;
    const b = dailyBest();
    return `<button class="big daily" data-act="daily">🌙 ${esc(tr('daily_btn'))} · ${esc(tr('ev_' + ev))}<small>${esc(tr('ev_' + ev + '_d'))} · ${esc(tr('daily_reward'))}${b ? ' · ' + esc(tr('daily_best', { n: fmt(b) })) : ''}</small></button>`;
  }
  function showMenu(tab) {
    if (tab) menuTab = tab;
    openOverlay('menu'); SDK.gameplayStop();
    const tabs = ['stages', 'deco', 'up'].map(k => `<button class="tab${menuTab === k ? ' sel' : ''}${(k === 'up' && canUp()) || (k === 'deco' && canDeco()) ? ' dot' : ''}" data-tab="${k}">${esc(tr('tab_' + k))}</button>`).join('');
    let body = '';
    if (menuTab === 'stages') {
      body = '<div class="grid">' + B.stages.map((st, i) => {
        const open = i <= S.unlocked, b = S.best[i] || 0;
        return `<button class="stg${open ? '' : ' lock'}" data-stage="${i}" ${open ? '' : 'disabled'}><b>${i + 1}</b><span>${[0, 1, 2].map(k => starImg(k < b)).join('')}</span></button>`;
      }).join('') + '</div>' + dailyBtn();
    } else if (menuTab === 'deco') {
      body = '<div class="list">' + SLOTS.map(k => {
        const d = B.deco[k], own = S.deco[k] >= 0;
        const head = `<div class="sec"><span>${esc(tr('deco_' + k))}</span><small>${esc(tr('deco_bonus', { n: d.bonus }))}</small></div>`;
        if (!own) {
          const ok = starsFree() >= d.cost;
          return head + `<div class="decos">${[0, 1, 2].map(i => `<img class="dp dim" src="${icons.deco[k][i]}" alt="">`).join('')}</div><button class="buy wide${ok ? ' ok' : ''}" data-open="${k}">${starImg(true)}${esc(tr('deco_open', { n: d.cost }))}</button>`;
        }
        return head + `<div class="decos">${[0, 1, 2].map(i => `<button class="dpb${S.deco[k] === i ? ' sel' : ''}" data-deco="${k}:${i}"><img class="dp" src="${icons.deco[k][i]}" alt=""><small>${esc(tr('d_' + k + '_' + i))}</small></button>`).join('')}</div>`;
      }).join('') + '</div>';
    } else {
      body = '<div class="list">' + Object.keys(U).map(k => {
        const c = upCost(k), ok = c != null && S.coins >= c;
        const btn = c == null ? `<span class="maxed">${esc(tr('max'))}</span>` : `<button class="buy${ok ? ' ok' : ''}" data-up="${k}">${coinImg()}${fmt(c)}</button>`;
        return `<div class="row"><img class="ic" src="${icons.up[k]}" alt=""><div class="tx"><b>${esc(tr('up_' + k))}</b><small>${esc(tr('upd_' + k))} · ${esc(tr('lv', { n: S.up[k] }))}</small></div>${btn}</div>`;
      }).join('') + '</div>';
    }
    const list = ui.querySelector('.list,.grid'), sc = list ? list.scrollTop : 0;
    ui.innerHTML = `<div class="sheet"><div class="head"><h2>${esc(tr('shop_title'))}</h2><div class="money">${starImg(true)}${starsFree()} &nbsp;${coinImg()}${fmt(S.coins)}</div></div>
      <div class="tabs">${tabs}</div>${body}
      <button class="big go" data-act="playnext">${esc(tr('play'))} · ${esc(tr('stage', { n: Math.min(S.unlocked, B.stages.length - 1) + 1 }))}</button></div>`;
    const nl = ui.querySelector('.list,.grid'); if (nl) nl.scrollTop = sc;
  }
  function showPause() {
    openOverlay('pause'); SDK.gameplayStop();
    ui.innerHTML = `<div class="card"><h2>${esc(tr('settings'))}</h2>
      <div class="opt"><span>${esc(tr('sound'))}</span><button class="tog" data-act="mute">${S.muted ? 'OFF' : 'ON'}</button></div>
      <div class="opt"><span>${esc(tr('lang'))}</span><button class="tog${lang === 'ko' ? ' sel' : ''}" data-act="ko">한국어</button><button class="tog${lang === 'en' ? ' sel' : ''}" data-act="en">English</button></div>
      <button class="big go" data-act="resume">${esc(tr('resume'))}</button>
      <div class="row2"><button class="big mid" data-act="retry">${esc(tr('res_retry'))}</button><button class="big shopb" data-act="menu">${esc(tr('res_shop'))}</button></div>
      <button class="small" data-act="reset">${esc(tr('reset'))}</button></div>`;
  }

  ui.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    if (e.detail !== 0 && (!uiDown || performance.now() - overlayAt < 500)) return; // 창이 뜨기 전에 시작된 터치는 무시 (키보드로 누른 건 통과)
    SFX.unlock();
    const d = b.dataset;
    if (d.tab) { SFX.tap(); showMenu(d.tab); return; }
    if (d.stage) { SFX.tap(); startStage(+d.stage); return; }
    if (d.open) { const k = d.open; if (starsFree() >= B.deco[k].cost) { S.deco[k] = 0; SFX.buy(); save(); bg = ART.buildBackground(W, H, L, S.deco); } else SFX.nope(); showMenu(); return; }
    if (d.deco) { const [k, i] = d.deco.split(':'); S.deco[k] = +i; SFX.tap(); save(); bg = ART.buildBackground(W, H, L, S.deco); showMenu(); return; }
    if (d.up) { const k = d.up, c = upCost(k); if (c != null && S.coins >= c) { S.coins -= c; S.up[k]++; SFX.buy(); save(); } else SFX.nope(); showMenu(); return; }
    const a = d.act;
    if (a === 'next') { const n = G.stageIdx + 1; if (n >= 3) SDK.ad('midgame', () => startStage(n)); else startStage(n); }
    else if (a === 'retry') { startStage(G.stageIdx); }
    else if (a === 'daily') { SFX.tap(); startStage(B.stages.length); }
    else if (a === 'menu') { showMenu('stages'); }
    else if (a === 'upmenu') { SFX.tap(); if (!S.upHint) { S.upHint = 1; save(); } showMenu(canUp() || !canDeco() ? 'up' : 'deco'); }
    else if (a === 'playnext') { startStage(Math.min(S.unlocked, B.stages.length - 1)); }
    else if (a === 'double') { b.disabled = true; rewarded(() => { S.coins += G.earned; G.doubled = true; SFX.buy(); save(); showResult(); }); }
    else if (a === 'resume') { closeOverlay(); SDK.gameplayStart(); }
    else if (a === 'mute') { S.muted = !S.muted; SFX.setMuted(S.muted); save(); showPause(); }
    else if (a === 'ko' || a === 'en') { setLang(a); S.lang = a; save(); makeIcons(); showPause(); }
    else if (a === 'reset') {
      if (b.dataset.armed) { SDK.remove(SAVE_KEY); const l = lang; S = freshSave(); S.lang = l; save(); startStage(0); }
      else { b.dataset.armed = '1'; b.textContent = tr('reset_confirm'); }
    }
  });

  // ---------- 그리기 도구 ----------
  function txt(s, x, y, size, col, align, maxW) {
    ctx.font = `${Math.round(size)}px ${FONT}`; ctx.fillStyle = col || '#fff6e6';
    ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle';
    if (maxW) { const w = ctx.measureText(s).width; if (w > maxW) ctx.font = `${Math.round(size * maxW / w)}px ${FONT}`; }
    ctx.fillText(s, x, y);
  }
  function outlined(s, x, y, size, col, align) {
    ctx.font = `${Math.round(size)}px ${FONT}`; ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = Math.max(3, size * 0.18); ctx.strokeStyle = 'rgba(40,14,8,0.85)'; ctx.lineJoin = 'round';
    ctx.strokeText(s, x, y); ctx.fillStyle = col; ctx.fillText(s, x, y);
  }
  function pill(x, y, w, h, fill) { ctx.fillStyle = fill; ART.rr(ctx, x, y, w, h, h / 2); ctx.fill(); }
  function hit(x, y, w, h, fn) { G.hits.push({ x, y, w, h, fn }); }

  // ---------- 그리기 ----------
  function draw() {
    const t = G.t;
    G.hits = [];
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#0a1230'; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.setTransform(scale * dpr, 0, 0, scale * dpr, offX * dpr, offY * dpr);
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
    ctx.drawImage(bg, 0, 0);

    const cs = G.customers.slice().sort((a, b) => a.y - b.y);
    for (const c of cs) {
      const p = spotOf(c) || { s: 1 };
      const walking = c.state === 'in' || c.state === 'out';
      const eating = c.state === 'eat';
      const bob = walking ? -Math.abs(Math.sin(t * 11 + c.bobP)) * 10 : eating ? -Math.abs(Math.sin(t * 9)) * 4 : Math.sin(t * 2.2 + c.bobP) * 1.5;
      ART.customer(ctx, c.type, c.x, c.y + bob, p.s || 1, c.mood, t + c.bobP);
    }
    const cyTop = L.counterY - 16;
    ctx.drawImage(bg, 0, cyTop, W, H - cyTop, 0, cyTop, W, H - cyTop);
    // 다 먹은 자리
    G.seats.forEach((seat, i) => {
      const p = L.seats[i];
      if (seat.dirty) ART.dirty(ctx, p.x, L.counterY - 4, t + i, portrait ? 1.3 : 1.15);
      const sp = G.press['seat' + i]; if (sp) { const q = sp / PRESS; ctx.strokeStyle = `rgba(255,211,122,${q})`; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(p.x, L.counterY + 4, 70 * p.s * (1.25 - q * 0.25), 18 * p.s, 0, 0, Math.PI * 2); ctx.stroke(); }
      hit(p.x - 75 * p.s, p.y - 230 * p.s, 150 * p.s, 230 * p.s + (L.counterY - p.y) + 20, () => enqueue({ k: 'seat', i }));
    });
    drawStations(t, true); // 카운터 위 어묵통은 사장님보다 뒤
    drawOwner(t);
    drawStations(t, false);
    ART.drawCanopy(ctx, W, L, t, S.deco);
    drawCustomerUI(t);
    for (const f of G.flyers) {
      if (f.t < 0) continue;
      const p = Math.min(1, f.t / f.dur), x1 = f.c.x, y1 = f.c.y - 170 * (spotOf(f.c) || { s: 1 }).s;
      ART.foodTop(ctx, f.m, f.tp, f.x0 + (x1 - f.x0) * p, f.y0 + (y1 - f.y0) * p - Math.sin(p * Math.PI) * 60, 1.1);
    }
    const gb = L.goalBar;
    for (const k of G.coinsFly) {
      if (k.t < 0) continue;
      const p = k.t / k.dur, e = p * p, tx = gb.x + 20, ty = gb.y;
      ART.coin(ctx, k.x0 + (tx - k.x0) * e, k.y0 + (ty - k.y0) * e - Math.sin(p * Math.PI) * 80, 11);
    }
    for (const f of G.fx) { const p = f.t / f.life; ctx.globalAlpha = 1 - p * p; outlined(f.text, f.x, f.y - p * 50, 30 * F, f.col); ctx.globalAlpha = 1; }
    for (const r of G.taps) { // 누른 자리에 동그라미
      const q = r.t / 0.4; ctx.globalAlpha = (1 - q) * (r.ok ? 0.9 : 0.45); ctx.strokeStyle = r.ok ? '#ffd37a' : '#ffffff'; ctx.lineWidth = (r.ok ? 7 : 4) * (1 - q * 0.6);
      ctx.beginPath(); ctx.arc(r.x, r.y, (r.ok ? 16 : 12) + q * (r.ok ? 46 : 26), 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1;
    }
    drawQueue();
    drawHUD(t);
    drawTutorial(t);
    drawCoach(t);
    drawPrep(t);
    if (G.toast) {
      ctx.globalAlpha = Math.min(1, G.toast.t * 3);
      ctx.font = `${Math.round(20 * F)}px ${FONT}`;
      const w = Math.min(W - 40, ctx.measureText(G.toast.text).width + 50);
      pill(W / 2 - w / 2, L.top + 80 * F, w, 44 * F, 'rgba(20,10,30,0.88)');
      txt(G.toast.text, W / 2, L.top + 80 * F + 22 * F, 20 * F, '#fff6e6', 'center', w - 30);
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  function drawOwner(t) {
    const o = G.owner, s = portrait ? 1.15 : 1.05, carrying = o.carry.length > 0;
    ART.owner(ctx, o.x, L.ownerY, s, o.face, t, o.walking, o.dir, carrying);
    if (carrying) G.hits.unshift({ x: o.x - 40, y: L.ownerY - 200 * s, w: 80, h: 60 * s, fn: () => dropCarry() }); // 손님 자리를 누르려던 손가락이 쟁반을 버리지 않게 가장 나중에 봐요
    if (carrying) {
      const ty = L.ownerY - 176 * s;
      ART.tray(ctx, o.x, ty + 14, 0.9 + o.carry.length * 0.12);
      o.carry.forEach((ci, i) => ART.foodTop(ctx, ci.m, ci.tp, o.x + (i - (o.carry.length - 1) / 2) * 34, ty - 4 - (i % 2) * 4, 0.85));
    }
  }
  function drawQueue() {
    const o = G.owner, list = (o.cur ? [o.cur] : []).concat(o.queue), seen = {};
    list.forEach((a, i) => {
      let x, y;
      if (a.k !== 'seat') { x = L.sx[a.m] - L.sw[a.m] * 0.38; y = L.sy[a.m] - L.sh[a.m] * 0.52; }
      else { const p = L.seats[a.i]; x = p.x - 56 * p.s; y = p.y - 190 * p.s; }
      const key = Math.round(x) + ':' + Math.round(y), k = seen[key] = (seen[key] || 0) + 1;
      x += (k - 1) * 26;
      ctx.fillStyle = i === 0 ? '#ffd37a' : 'rgba(255,211,122,0.75)'; ctx.beginPath(); ctx.arc(x, y, 14 * F, 0, Math.PI * 2); ctx.fill();
      txt(String(i + 1), x, y + 1, 17 * F, '#3a1a08');
    });
  }
  function drawStations(t, selfOnly) {
    if (!selfOnly) G.chips = [];
    G.cfg.menus.forEach((m, i) => {
      if (!!B.menus[m].self !== !!selfOnly) return;
      const st = G.st[m];
      let cx = L.sx[m]; const cy = L.sy[m], w = L.sw[m], h = L.sh[m];
      if (G.shake[m]) cx += Math.sin(G.shake[m] * 60) * 6;
      const burning = st.stock > 0 && B.menus[m].burn && !G.cfg.easy && !st.touched && st.readyT > B.burnTime - 3;
      if (st.stock > 0 && !B.menus[m].self) {
        const a = 0.35 + Math.sin(t * (burning ? 14 : 6)) * 0.15, g = ctx.createRadialGradient(cx, cy, 10, cx, cy, w * 0.6), col = burning ? '255,110,60' : '255,210,110';
        g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`);
        ctx.fillStyle = g; ctx.fillRect(cx - w * 0.6, cy - w * 0.6, w * 1.2, w * 1.2);
      }
      const self = B.menus[m].self, pr = G.press['st' + m];
      if (pr) { const q = Math.sin(Math.PI * (1 - pr / PRESS)); ctx.save(); ctx.translate(cx, cy + h / 2); ctx.scale(1 + 0.07 * q, 1 - 0.11 * q); ctx.translate(-cx, -cy - h / 2); }
      ART.station(ctx, m, cx, cy, w, h, { cooking: st.cook >= 0, flipped: st.phase === 1, stock: st.stock, batch: batch(m) }, t + i);
      if (pr) { ctx.globalAlpha = 0.25 * (pr / PRESS); ctx.fillStyle = '#fff3c4'; ART.rr(ctx, cx - w / 2, cy - h / 2, w, h, 18); ctx.fill(); ctx.globalAlpha = 1; ctx.restore(); }
      if (self) {
        const k = F * 0.85;
        pill(cx - 32 * k, cy - h * 0.62, 64 * k, 26 * k, '#7fe0ff'); txt(tr('self_tag'), cx, cy - h * 0.62 + 13 * k, 16 * k, '#10304a');
        if (st.stock <= 0 && st.cook < 0 && G.customers.some(c => needs(c, m))) {
          const a = 0.55 + Math.sin(t * 8) * 0.35; ctx.strokeStyle = `rgba(255,90,74,${a})`; ctx.lineWidth = 6; ART.rr(ctx, cx - w / 2 - 4, cy - h / 2 - 4, w + 8, h + 8, 20); ctx.stroke();
          outlined(tr('empty'), cx, cy - h * 0.62 - 24 - Math.abs(Math.sin(t * 5)) * 6, 24 * k, '#ff8a7a');
        }
      }
      const labY = cy + h * 0.5 + 4;
      pill(cx - 70, labY - 15, 140, 30, 'rgba(40,20,14,0.75)');
      txt(mName(m) + '  ' + B.menus[m].price, cx - 8, labY + 1, 17 * F * 0.85, '#fff6e6', 'center', 110);
      ART.coin(ctx, cx + 56, labY, 8);
      const fresh = st.stock > 0 && B.menus[m].burn && !G.cfg.easy && !st.touched;
      if (fresh) { // 다 익은 음식: 솥 위 큰 고리가 줄어들어요. 다 줄면 타요
        const left = Math.max(0, 1 - st.readyT / B.burnTime), col = left > 0.55 ? '#5fd37a' : left > 0.3 ? '#ffc94a' : '#ff5a4a';
        const R = 32 * F, rx = cx + w * 0.34 + (burning ? Math.sin(t * 40) * 3 : 0), ry = cy - h * 0.5 - R * 0.6 - (burning ? 0 : Math.abs(Math.sin(t * 4)) * 4); // 사장님 얼굴을 안 가리게 솥 오른쪽 위
        ctx.strokeStyle = col; ctx.lineWidth = burning ? 8 : 5; ctx.globalAlpha = burning ? 0.6 + Math.sin(t * 16) * 0.4 : 0.9;
        ART.rr(ctx, cx - w / 2 - 5, cy - h / 2 - 5, w + 10, h + 10, 20); ctx.stroke(); ctx.globalAlpha = 1;
        ctx.fillStyle = 'rgba(20,10,20,0.85)'; ctx.beginPath(); ctx.arc(rx, ry, R + 7, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.15)'; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(rx, ry, R, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = col; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(rx, ry, R, -Math.PI / 2, -Math.PI / 2 + left * Math.PI * 2); ctx.stroke(); ctx.lineCap = 'butt';
        ART.food(ctx, m, rx, ry + 2, 0.85 * F);
        outlined(tr(burning ? 'grab_now' : 'grab'), Math.max(110, Math.min(W - 110, rx)), ry - R - 20 * F, (burning ? 24 : 20) * F, burning ? (Math.sin(t * 14) > 0 ? '#ff5a4a' : '#fff6e6') : col);
        if (burning) for (let k = 0; k < 3; k++) { const q = (t * 0.8 + k / 3) % 1; ctx.fillStyle = `rgba(90,90,90,${0.5 * (1 - q)})`; ctx.beginPath(); ctx.arc(cx - 20 + k * 20, cy - h * 0.2 - q * 40, 8 + q * 10, 0, Math.PI * 2); ctx.fill(); }
      }
      const bx = cx + w * 0.38, by = cy - h * 0.36;
      if (st.knead > 0) {
        const p = 1 - st.knead / B.prep.doughMake;
        ctx.fillStyle = 'rgba(20,10,20,0.75)'; ctx.beginPath(); ctx.arc(bx, by, 20, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#f3e1c4'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(bx, by, 14, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2); ctx.stroke();
        outlined(tr('kneading'), cx, cy - h * 0.62, 18 * F * 0.85, '#f3e1c4');
      }
      if (B.menus[m].dough && G.mode === 'play') { pill(cx - w * 0.5, cy + h * 0.5 - 40, 96 * F * 0.85, 28 * F * 0.85, 'rgba(243,225,196,0.92)'); txt(tr('dough_n', { n: G.dough }), cx - w * 0.5 + 48 * F * 0.85, cy + h * 0.5 - 40 + 14 * F * 0.85, 15 * F * 0.85, '#5a3520'); }
      if (st.cook >= 0 && !st.flipNeed) {
        const p = st.cook / cookTime(m);
        ctx.fillStyle = 'rgba(20,10,20,0.75)'; ctx.beginPath(); ctx.arc(bx, by, 20, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#ffd37a'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(bx, by, 14, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2); ctx.stroke();
      }
      if (st.stock > 0 && !fresh) { pill(bx - 28, by - 18, 56, 36, '#ffd37a'); txt('×' + st.stock, bx, by + 1, 22 * F * 0.85, '#3a1a08'); }
      if (st.flipNeed) {
        const yy = cy - h * 0.55 - Math.abs(Math.sin(t * 6)) * 10;
        ctx.strokeStyle = '#ffd37a'; ctx.lineWidth = 6; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(cx, yy + 14, 22, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
        ctx.fillStyle = '#ffd37a'; ctx.beginPath(); ctx.moveTo(cx + 24, yy + 2); ctx.lineTo(cx + 26, yy + 18); ctx.lineTo(cx + 12, yy + 10); ctx.closePath(); ctx.fill();
        ctx.lineCap = 'butt';
      }
      if (B.menus[m].self) hit(cx - w / 2 - 10, cy - h / 2 - 20, w + 20, h + 40, () => enqueue({ k: 'st', m }));
      else { const hw = Math.max(w, Math.min(L.step, w * 1.25)), hy = cy - h / 2 - 16; hit(cx - hw / 2, hy, hw, portrait ? H - hy : h + 50, () => enqueue({ k: 'st', m })); }
      // 재료 칸: 누르면 사장님이 가서 재료를 넣어요 (비었으면 재료 넣고 새로 구워요)
      const tops = topsFor(m);
      if (tops.length) {
        const chH = portrait ? 78 : 48, gap = 10, chW = Math.min(portrait ? 112 : 86, (Math.min(L.step, w * 1.3) - gap * (tops.length - 1)) / tops.length);
        const y0 = labY + 22, x0 = cx - (tops.length * chW + (tops.length - 1) * gap) / 2;
        tops.forEach((tp, j) => {
          const x = x0 + j * (chW + gap), pz = G.press['tp' + m + tp], on = !!pz; // 누른 순간만 빛나요 (계속 켜져 있지 않아요)
          const q = pz ? Math.sin(Math.PI * (1 - pz / PRESS)) : 0;
          ctx.save(); ctx.translate(x + chW / 2, y0 + chH / 2); ctx.scale(1 - 0.08 * q, 1 - 0.08 * q);
          ctx.fillStyle = on ? '#ffd37a' : 'rgba(40,20,14,0.82)'; ART.rr(ctx, -chW / 2, -chH / 2, chW, chH, 12); ctx.fill();
          ctx.strokeStyle = on ? '#fff3c4' : 'rgba(255,211,122,0.55)'; ctx.lineWidth = 3; ART.rr(ctx, -chW / 2, -chH / 2, chW, chH, 12); ctx.stroke();
          ART.topping(ctx, tp, 0, portrait ? -12 : -7, portrait ? 2.1 : 1.35, true);
          txt(tr('top_' + tp), 0, chH / 2 - (portrait ? 14 : 9), (portrait ? 17 : 13) * F * 0.85, on ? '#3a1a08' : '#fff6e6', 'center', chW - 6);
          ctx.restore();
          G.chips.push({ m, tp, x: x + chW / 2, y: y0 + chH / 2 });
          hit(x - 4, y0 - 4, chW + 8, chH + 8, () => enqueue({ k: 'top', m, tp }));
        });
      }
    });
  }
  function drawCustomerUI(t) {
    for (const c of G.customers) {
      if (c.state !== 'wait' && c.state !== 'line') continue; // 걸어오는 중엔 말풍선을 안 띄워요
      const p = spotOf(c); if (!p) continue;
      const s = p.s, topY = c.y - 168 * s;
      const n = c.items.length, bw = 40 + n * 62, bh = 62, by = topY - 14;
      const k = Math.max(0.85, s) * (portrait ? 1.05 : 1);
      ctx.save(); ctx.translate(c.x, by); ctx.scale(k, k);
      if (c.state === 'line') ctx.globalAlpha = 0.75;
      ART.bubble(ctx, 0, 0, bw, bh);
      c.items.forEach((it, i) => {
        const ix = -bw / 2 + 46 + i * 62;
        ctx.globalAlpha = it.done ? 0.3 : (c.state === 'line' ? 0.75 : 1);
        ART.foodTop(ctx, it.m, it.tp, ix, -bh / 2 + 2, 0.95);
        ctx.globalAlpha = 1;
        if (it.done && it.bad) { ctx.strokeStyle = '#e0483a'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(ix - 10, -bh / 2 - 10); ctx.lineTo(ix + 10, -bh / 2 + 10); ctx.moveTo(ix + 10, -bh / 2 - 10); ctx.lineTo(ix - 10, -bh / 2 + 10); ctx.stroke(); ctx.lineCap = 'butt'; }
        else if (it.done) { ctx.strokeStyle = '#2fae5f'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(ix - 10, -bh / 2); ctx.lineTo(ix - 2, -bh / 2 + 9); ctx.lineTo(ix + 13, -bh / 2 - 10); ctx.stroke(); ctx.lineCap = 'butt'; }
      });
      if (c.pay > 1) txt('×' + c.pay, bw / 2 + 6, -bh - 2, 22, '#ffd37a');
      if (c.state !== 'in') for (let h = 0; h < 3; h++) ART.heart(ctx, -22 + h * 22, 14, 8, h < c.hearts);
      ctx.restore();
    }
  }

  function drawHUD(t) {
    ctx.fillStyle = 'rgba(12,8,24,0.72)'; ctx.fillRect(0, 0, W, L.top);
    // 스테이지 이름
    outlined(G.daily ? '🌙 ' + tr('ev_' + G.cfg.ev) : stageName(), 24, L.hudY + 1, (G.daily ? 20 : 26) * F, '#ffe27a', 'left');
    // 시간
    const tx = portrait ? 250 : W / 2 - 160, tw = portrait ? 230 : 320, ty = L.hudY;
    const frac = Math.max(0, G.timeLeft / G.cfg.time), low = G.timeLeft < 10 && G.mode === 'play';
    pill(tx, ty - 9 * F, tw, 18 * F, 'rgba(255,255,255,0.15)');
    pill(tx, ty - 9 * F, Math.max(18 * F, tw * frac), 18 * F, low ? (Math.sin(t * 12) > 0 ? '#ff5a4a' : '#ff9a3c') : '#5fd37a');
    txt(Math.ceil(G.timeLeft) + '', tx + tw + 30 * F, ty + 1, 24 * F, low ? '#ff8a7a' : '#fff6e6');
    // 설정 (멈춤)
    const gx = W - 40 * F;
    ART.iconGear(ctx, gx, L.hudY);
    hit(gx - 34, 0, 68, L.top, () => showPause());
    // 목표 막대 (별 3개)
    const gb = L.goalBar, goals = G.cfg.goals, max = goals[2] * 1.08, gh = 22 * F;
    const pz = 1 + Math.max(0, G.hudPulse) * 0.4;
    ctx.fillStyle = 'rgba(20,10,30,0.8)'; ART.rr(ctx, gb.x - 60 * F, gb.y - 26 * F, gb.w + 84 * F, 52 * F, 26 * F); ctx.fill();
    ctx.save(); ctx.translate(gb.x - 28 * F, gb.y); ctx.scale(pz, pz); ART.coin(ctx, 0, 0, 16 * F); ctx.restore();
    pill(gb.x, gb.y - gh / 2, gb.w, gh, 'rgba(255,255,255,0.14)');
    const fw = Math.min(1, G.earned / max) * gb.w;
    if (fw > 0) pill(gb.x, gb.y - gh / 2, Math.max(gh, fw), gh, '#ffc94a');
    goals.forEach((g, i) => { const x = gb.x + gb.w * g / max; ART.star(ctx, x, gb.y, 15 * F, G.earned >= g); });
    outlined(fmt(G.earned), gb.x + 10, gb.y + 1, 18 * F, '#fff6e6', 'left');
    // 콤보
    if (G.combo >= 2 && G.t - G.lastAct <= B.comboWindow) {
      const a = 1 - (G.t - G.lastAct) / B.comboWindow;
      ctx.globalAlpha = 0.4 + a * 0.6;
      outlined(tr('combo', { n: G.combo }), W - 24, portrait ? L.top + 34 : 150, 26 * F, '#7fe0ff', 'right');
      ctx.globalAlpha = 1;
    }
    // PC 키 안내
    if (!portrait && !G.usedTouch && G.stageIdx <= 1) txt(tr('keys_help'), W - 24, H - 14, 15, 'rgba(255,246,230,0.7)', 'right');
    // 스테이지 시작 안내
    if (G.introT > 0 && G.mode === 'play') {
      const a = Math.min(1, G.introT * 2, (3.2 - G.introT) * 4);
      ctx.globalAlpha = a;
      const bw2 = Math.min(W - 40, 760), by2 = portrait ? L.top + 90 : 150;
      ctx.fillStyle = 'rgba(20,10,30,0.88)'; ART.rr(ctx, W / 2 - bw2 / 2, by2, bw2, 96 * F, 20); ctx.fill();
      ctx.strokeStyle = '#ffd37a'; ctx.lineWidth = 3; ART.rr(ctx, W / 2 - bw2 / 2, by2, bw2, 96 * F, 20); ctx.stroke();
      txt(stageName(), W / 2, by2 + 28 * F, 26 * F, '#ffd37a');
      txt(tr(G.cfg.intro), W / 2, by2 + 66 * F, 21 * F, '#fff6e6', 'center', bw2 - 40);
      ctx.globalAlpha = 1;
    }
    if (G.mode === 'end') {
      ctx.fillStyle = 'rgba(10,6,20,0.45)'; ctx.fillRect(0, 0, W, H);
      outlined(G.endMsg, W / 2, H * 0.4, 56 * F, '#ffe27a');
    }
  }

  function wrapText(s2, x, y, size, col, maxW, lineH) {
    ctx.font = `${Math.round(size)}px ${FONT}`;
    const words = s2.split(' '), lines = []; let cur = '';
    for (const w of words) { const test = cur ? cur + ' ' + w : w; if (ctx.measureText(test).width > maxW && cur) { lines.push(cur); cur = w; } else cur = test; }
    if (cur) lines.push(cur);
    lines.forEach((ln, i) => txt(ln, x, y + (i - (lines.length - 1) / 2) * lineH, size, col, 'center', maxW));
    return lines.length;
  }
  function drawPrep(t) {
    const P = G.prep; if (G.mode !== 'prep' || !P || G.overlay) return;
    G.hits = []; // 준비 중엔 뒤쪽 가게를 못 눌러요
    const jobs = prepJobs();
    ctx.fillStyle = 'rgba(6,4,18,0.7)'; ctx.fillRect(0, 0, W, H);
    const hy = portrait ? L.top + 10 : 74;
    outlined(tr('prep_title'), W / 2, hy + 24 * F, 34 * F, '#ffe27a');
    const bw = Math.min(460, W - 140), frac = Math.max(0, P.t / B.prep.time);
    pill(W / 2 - bw / 2, hy + 52 * F, bw, 14 * F, 'rgba(255,255,255,0.15)'); pill(W / 2 - bw / 2, hy + 52 * F, Math.max(14 * F, bw * frac), 14 * F, frac < 0.3 ? '#ff9a3c' : '#5fd37a');
    txt(Math.ceil(P.t) + '', W / 2 + bw / 2 + 30 * F, hy + 59 * F, 22 * F, '#fff6e6');
    // 일 고르기 탭
    const tabY = hy + 78 * F, tabH = (portrait ? 64 : 50), tw = Math.min(230, (W - 40 - 10 * (jobs.length - 1)) / jobs.length), tx0 = W / 2 - (jobs.length * tw + (jobs.length - 1) * 10) / 2;
    jobs.forEach((j, i) => {
      const x = tx0 + i * (tw + 10), sel = P.job === j, full = prepFull(j);
      ctx.fillStyle = sel ? '#ffd37a' : '#3b2740'; ART.rr(ctx, x, tabY, tw, tabH, 14); ctx.fill();
      const icon = JOB_MENU[j];
      ART.food(ctx, icon, x + 30, tabY + tabH / 2, portrait ? 0.95 : 0.8);
      const cnt = j === 'pan' ? tr('prep_pan_n', { n: P.servings }) : j === 'skewer' ? tr('prep_skewer_n', { n: P.skewers }) : j === 'dough' ? tr('prep_dough_n', { n: P.dough }) : tr('prep_cut_n', { n: P.plates });
      txt(cnt, x + 56 + (tw - 66) / 2, tabY + tabH / 2 + 1, 17 * F * 0.9, sel ? '#3a1a08' : '#fff6e6', 'center', tw - 66);
      hit(x, tabY, tw, tabH, () => { P.job = j; G.drag = null; SFX.tap(); });
    });
    // 작업대
    const btnH = portrait ? 92 : 64, sy = H - btnH - (portrait ? 34 : 12);
    const wx = portrait ? 20 : W / 2 - 430, ww = portrait ? W - 40 : 860, wy = tabY + tabH + 12, wh = sy - 14 - wy;
    const shx = P.shake[P.job] ? Math.sin(P.shake[P.job] * 60) * 6 : 0;
    ctx.save(); ctx.translate(shx, 0);
    ctx.fillStyle = '#5a3a22'; ART.rr(ctx, wx, wy, ww, wh, 20); ctx.fill();
    ctx.fillStyle = '#6e4a2c'; for (let k = 0; k < 6; k++) ctx.fillRect(wx + 12, wy + 70 + k * (wh - 80) / 6, ww - 24, 3);
    ctx.strokeStyle = '#ff9a3c'; ctx.lineWidth = 3; ART.rr(ctx, wx, wy, ww, wh, 20); ctx.stroke();
    const cy0 = wy + 70, ch = wh - 80, S2 = Math.min(ww, ch);
    const WS = G.prepWS = {};
    let step = '', hand = null;
    const full = prepFull(P.job);
    if (P.job === 'pan') {
      // 사각 철판 한 판에 대용량으로: 봉지 뜯기 → 떡 쏟기 → 국자로 양념 → 젓기
      const pn = P.pan, RS = Math.max(1.2, S2 / 300);
      const pan = WS.pan = { x: wx + ww * 0.36, y: cy0 + ch * 0.2, w: ww * 0.58, h: ch * 0.6 };
      pan.cx = pan.x + pan.w / 2; pan.cy = pan.y + pan.h / 2;
      const bag = WS.bag = { x: wx + ww * 0.05, y: cy0 + ch * 0.04, w: ww * 0.24, h: ch * 0.38 };
      const pot = WS.pot = { x: wx + ww * 0.17, y: cy0 + ch * 0.72, r: Math.min(ww * 0.13, ch * 0.2) };
      // 철판
      ctx.fillStyle = '#1d1d22'; ART.rr(ctx, pan.x - 10, pan.y - 10, pan.w + 20, pan.h + 20, 14); ctx.fill();
      ctx.fillStyle = '#3c3c44'; ART.rr(ctx, pan.x, pan.y, pan.w, pan.h, 8); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.08)'; ctx.lineWidth = 2; for (let k = 1; k < 5; k++) { ctx.beginPath(); ctx.moveTo(pan.x + 6, pan.y + pan.h * k / 5); ctx.lineTo(pan.x + pan.w - 6, pan.y + pan.h * k / 5); ctx.stroke(); }
      const sauce = pn.scoops / 3, mix = Math.min(1, pn.stir / (Math.PI * 4));
      if (pn.scoops > 0) { // 국자로 부은 자리에서 판 전체로 번져요
        ctx.save(); ctx.beginPath(); ctx.rect(pan.x, pan.y, pan.w, pan.h); ctx.clip();
        ctx.fillStyle = `rgba(210,48,40,${0.55 + 0.4 * sauce})`;
        for (let k = 0; k < pn.scoops; k++) { const bx = pan.x + pan.w * (0.25 + 0.25 * k), by = pan.cy + (k % 2 ? 1 : -1) * pan.h * 0.12; ctx.beginPath(); ctx.ellipse(bx, by, pan.w * (0.18 + 0.5 * mix), pan.h * (0.25 + 0.5 * mix), 0, 0, Math.PI * 2); ctx.fill(); }
        if (mix > 0.5) { ctx.globalAlpha = (mix - 0.5) * 2; ctx.fillRect(pan.x, pan.y, pan.w, pan.h); ctx.globalAlpha = 1; }
        ctx.restore();
      }
      // 떡 (쏟은 만큼)
      const nR = Math.floor(pn.rice * 30);
      for (let k = 0; k < nR; k++) {
        const fx = ((k * 0.618) % 1), fy = ((k * 0.382 + (k % 3) * 0.29) % 1), sw2 = mix * Math.sin(k + pn.stir) * 0.04;
        const x = pan.x + pan.w * (0.08 + 0.84 * ((fx + sw2 + 1) % 1)), y = pan.y + pan.h * (0.1 + 0.8 * fy);
        ctx.save(); ctx.translate(x, y); ctx.rotate(((k * 37) % 7 - 3) * 0.35 + pn.stir * 0.15); ctx.scale(RS, RS);
        ctx.fillStyle = pn.scoops > 0 && mix > 0.3 ? '#f6cdb4' : '#fbf6ea'; ART.rr(ctx, -15, -6, 30, 12, 6); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,0.15)'; ctx.lineWidth = 1; ctx.stroke(); ctx.restore();
      }
      if (pn.step === 3) { ctx.strokeStyle = '#7fe0ff'; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(pan.cx, pan.cy, Math.min(pan.w, pan.h) * 0.62, -Math.PI / 2, -Math.PI / 2 + mix * Math.PI * 2); ctx.stroke(); ctx.lineCap = 'butt'; }
      // 떡 봉지 (뜯은 뒤엔 손가락 따라 와요)
      const drawBag = (x, y, rot, open) => {
        ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
        const w = bag.w, h = bag.h;
        ctx.fillStyle = 'rgba(235,240,248,0.92)'; ART.rr(ctx, -w / 2, -h / 2 + (open ? h * 0.12 : 0), w, h - (open ? h * 0.12 : 0), 10); ctx.fill();
        ctx.fillStyle = '#fbf6ea'; for (let k = 0; k < 7; k++) { ctx.save(); ctx.translate(-w * 0.28 + (k % 3) * w * 0.28, -h * 0.05 + Math.floor(k / 3) * h * 0.16); ctx.rotate(0.4 * (k % 2 ? 1 : -1)); ctx.scale(RS * 0.9, RS * 0.9); ART.rr(ctx, -13, -4, 26, 8, 4); ctx.fill(); ctx.restore(); }
        ctx.fillStyle = '#d8342f'; ART.rr(ctx, -w * 0.38, h * 0.22, w * 0.76, h * 0.18, 8); ctx.fill();
        txt(tr('bag_label'), 0, h * 0.31, 17 * F * 0.9, '#fff6e6', 'center', w * 0.7);
        if (!open) { ctx.strokeStyle = '#8aa0b8'; ctx.setLineDash([8, 6]); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-w / 2 + 6, -h / 2 + h * 0.12); ctx.lineTo(w / 2 - 6, -h / 2 + h * 0.12); ctx.stroke(); ctx.setLineDash([]); }
        ctx.restore();
      };
      const Db = G.drag && G.drag.kind === 'bag' ? G.drag : null;
      if (pn.step <= 1) {
        if (Db) {
          const over = inPan({ x: Db.x, y: Db.y }, 30);
          drawBag(Db.x, Db.y - bag.h * 0.3, over ? 2.2 : 0.5, true);
          if (over) for (let k = 0; k < 4; k++) { const q = ((t * 3 + k * 0.25) % 1); ctx.save(); ctx.translate(Db.x + 10 - k * 6, Db.y + q * 60); ctx.rotate(k + t * 5); ctx.scale(RS, RS); ctx.fillStyle = '#fbf6ea'; ART.rr(ctx, -13, -4, 26, 8, 4); ctx.fill(); ctx.restore(); }
        } else drawBag(bag.x + bag.w / 2, bag.y + bag.h / 2, 0, pn.step === 1);
        if (pn.step === 0 && G.drag && G.drag.kind === 'tear') { ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(G.drag.x0, bag.y + bag.h * 0.12); ctx.lineTo(G.drag.x, bag.y + bag.h * 0.12); ctx.stroke(); }
      }
      // 양념 솥과 국자
      ctx.fillStyle = '#6b6b74'; ctx.beginPath(); ctx.ellipse(pot.x, pot.y + pot.r * 0.15, pot.r * 1.1, pot.r * 0.8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#b3262a'; ctx.beginPath(); ctx.ellipse(pot.x, pot.y, pot.r * 0.95, pot.r * 0.6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,180,150,0.5)'; ctx.beginPath(); ctx.ellipse(pot.x - pot.r * 0.3, pot.y - pot.r * 0.15, pot.r * 0.25, pot.r * 0.1, -0.3, 0, Math.PI * 2); ctx.fill();
      const Dl = G.drag && G.drag.kind === 'ladle' ? G.drag : null;
      const lx = Dl ? Dl.x : pot.x + pot.r * 0.35, ly = Dl ? Dl.y : pot.y - pot.r * 0.05;
      ctx.strokeStyle = '#c8c8d0'; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx + pot.r * 0.9, ly - pot.r * 1.1); ctx.stroke(); ctx.lineCap = 'butt';
      ctx.fillStyle = '#c8c8d0'; ctx.beginPath(); ctx.arc(lx, ly, 22 * RS * 0.7, 0, Math.PI * 2); ctx.fill();
      if (Dl || pn.step === 2) { ctx.fillStyle = '#d8342f'; ctx.beginPath(); ctx.arc(lx, ly, 16 * RS * 0.7, 0, Math.PI * 2); ctx.fill(); }
      if (pn.step >= 2) { for (let k = 0; k < 3; k++) { ctx.fillStyle = k < pn.scoops ? '#ff6a4a' : 'rgba(255,255,255,0.2)'; ctx.beginPath(); ctx.arc(pot.x - 30 + k * 30, pot.y + pot.r * 1.15, 10, 0, Math.PI * 2); ctx.fill(); } }
      step = tr(['pstep_tear', 'pstep_pour', 'pstep_ladle', 'pstep_stir'][pn.step]);
      const k = (t * 0.8) % 1;
      if (!G.drag) {
        if (pn.step === 0) hand = { x: bag.x + bag.w * (0.1 + 0.8 * k), y: bag.y + bag.h * 0.12 };
        else if (pn.step === 1) hand = { x: bag.x + bag.w / 2 + (pan.cx - bag.x - bag.w / 2) * k, y: bag.y + bag.h / 2 + (pan.cy - bag.y - bag.h / 2) * k };
        else if (pn.step === 2) hand = { x: pot.x + (pan.cx - pot.x) * k, y: pot.y + (pan.cy - pot.y) * k };
        else hand = { x: pan.cx + Math.cos(t * 4) * pan.w * 0.25, y: pan.cy + Math.sin(t * 4) * pan.h * 0.25 };
      }
    } else if (P.job === 'cut') {
      // 도마 위 긴 순대를 칼로 썰어요
      const ct = P.ct, board = WS.board = { x: wx + ww * 0.08, y: cy0 + ch * 0.3, w: ww * 0.84, h: ch * 0.4 };
      const sd = WS.sd = { x0: board.x + board.w * 0.1, x1: board.x + board.w * 0.9, y: board.y + board.h * 0.5, r: Math.min(34, board.h * 0.18) * Math.max(1, S2 / 420) };
      WS.marks = [1, 2, 3, 4].map(k => sd.x0 + (sd.x1 - sd.x0) * k / 5);
      ctx.fillStyle = '#c69058'; ART.rr(ctx, board.x, board.y, board.w, board.h, 16); ctx.fill();
      ctx.fillStyle = '#b07a44'; ART.rr(ctx, board.x, board.y + board.h - 14, board.w, 14, 8); ctx.fill();
      ctx.strokeStyle = 'rgba(120,70,30,0.35)'; ctx.lineWidth = 2; for (let k = 1; k < 5; k++) { ctx.beginPath(); ctx.moveTo(board.x + 14, board.y + board.h * k / 5); ctx.lineTo(board.x + board.w - 14, board.y + board.h * k / 5 + 3); ctx.stroke(); }
      // 순대 조각: 썬 자리마다 살짝 벌어져요
      const edges = [sd.x0].concat(WS.marks, [sd.x1]);
      for (let k = 0; k < 5; k++) {
        const gapL = k > 0 && ct.cuts.includes(k - 1) ? 6 : 0, gapR = k < 4 && ct.cuts.includes(k) ? 6 : 0;
        const a = edges[k] + gapL, b = edges[k + 1] - gapR;
        ctx.fillStyle = '#3b2230'; ART.rr(ctx, a, sd.y - sd.r, b - a, sd.r * 2, k === 0 || k === 4 ? sd.r : 6); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.16)'; ART.rr(ctx, a + 4, sd.y - sd.r * 0.75, b - a - 8, sd.r * 0.35, 4); ctx.fill();
        if (gapR) { ctx.fillStyle = '#5c3346'; ctx.beginPath(); ctx.ellipse(b, sd.y, 4, sd.r * 0.9, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#e8d6c4'; ctx.beginPath(); ctx.arc(b, sd.y - sd.r * 0.3, 1.6, 0, 7); ctx.arc(b, sd.y + sd.r * 0.25, 1.6, 0, 7); ctx.fill(); }
      }
      // 썰 자리 점선
      ctx.strokeStyle = 'rgba(255,240,200,0.75)'; ctx.setLineDash([6, 6]); ctx.lineWidth = 3;
      WS.marks.forEach((mx, k) => { if (ct.cuts.includes(k)) return; ctx.beginPath(); ctx.moveTo(mx, sd.y - sd.r - 26); ctx.lineTo(mx, sd.y + sd.r + 26); ctx.stroke(); });
      ctx.setLineDash([]);
      // 칼
      const Dk = G.drag && G.drag.kind === 'knife' ? G.drag : null;
      const kx = Dk ? Dk.x : board.x + board.w - 40, ky = Dk ? Dk.y : board.y - 20;
      ctx.save(); ctx.translate(kx, ky); ctx.rotate(Dk ? 0 : -0.6);
      ctx.fillStyle = '#dfe4ea'; ctx.beginPath(); ctx.moveTo(-6, -70); ctx.lineTo(10, -70); ctx.lineTo(10, 6); ctx.quadraticCurveTo(2, 14, -6, 4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fillRect(-3, -66, 3, 60);
      ctx.fillStyle = '#5a3a22'; ART.rr(ctx, -8, -112, 20, 44, 6); ctx.fill();
      ctx.restore();
      step = tr('pstep_cut', { n: CUT_N - ct.cuts.length });
      if (!Dk) { const nx = WS.marks.find((mx, k) => !ct.cuts.includes(k)); if (nx != null) { const k = (t * 1.1) % 1; hand = { x: nx, y: sd.y - sd.r - 30 + (sd.r * 2 + 70) * k }; } }
    } else if (P.job === 'skewer') {
      const sheet = WS.sheet = { x: wx + ww * 0.3, y: cy0 + ch * 0.38, w: ww * 0.4, h: ch * 0.36 };
      WS.stick = { x: sheet.x + sheet.w / 2 - 40, y: cy0 + ch * 0.04, w: 80, h: sheet.y - cy0 - ch * 0.04 };
      // 어묵 판
      ctx.fillStyle = '#d9a35a'; ART.rr(ctx, sheet.x, sheet.y, sheet.w, sheet.h, 12); ctx.fill();
      ctx.strokeStyle = '#b57e3a'; ctx.lineWidth = 3; for (let k = 1; k < 4; k++) { ctx.beginPath(); ctx.moveTo(sheet.x + 10, sheet.y + sheet.h * k / 4); for (let xx = 0; xx <= sheet.w - 20; xx += 20) ctx.lineTo(sheet.x + 10 + xx, sheet.y + sheet.h * k / 4 + (xx / 20 % 2 ? 5 : -5)); ctx.stroke(); }
      // 꼬치 (끌어내리면 같이 내려가요)
      const D = G.drag && G.drag.kind === 'skewer' ? G.drag : null, tipY = D ? Math.max(WS.stick.y + 20, D.y) : WS.stick.y + WS.stick.h - 6;
      ctx.strokeStyle = '#e8d2a6'; ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(sheet.x + sheet.w / 2, tipY - ch * 0.28); ctx.lineTo(sheet.x + sheet.w / 2, tipY); ctx.stroke(); ctx.lineCap = 'butt';
      if (D && D.y > sheet.y) { const d2 = Math.min(1, (D.y - sheet.y) / sheet.h); for (let k = 0; k < Math.floor(d2 * 3); k++) { ctx.fillStyle = '#e8b36a'; ART.rr(ctx, sheet.x + sheet.w / 2 - 26 + (k % 2 ? 8 : -8), tipY - 30 - k * 26, 52, 20, 8); ctx.fill(); } }
      if (P.sk.anim > 0) outlined(tr('skewered'), sheet.x + sheet.w / 2, sheet.y - 20, 26 * F, '#7fe0ff');
      step = tr('pstep_skewer');
      if (!D) { const k = (t * 0.9) % 1; hand = { x: sheet.x + sheet.w / 2, y: WS.stick.y + 20 + (sheet.y + sheet.h - WS.stick.y) * k }; }
    } else {
      const dg = P.dg, dc = WS.doughC = { x: wx + ww * 0.58, y: cy0 + ch * 0.52, r: S2 * 0.26 };
      WS.sugar = { x: wx + ww * 0.17, y: cy0 + ch * 0.72, r: S2 * 0.12 };
      const flat = dg.step >= 1 ? 1 : dg.press, rx = dc.r * (0.6 + 0.4 * flat), ry = dc.r * (0.75 - 0.2 * flat);
      if (dg.step < 3) { ctx.fillStyle = '#f3e1c4'; ctx.beginPath(); ctx.ellipse(dc.x, dc.y, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.beginPath(); ctx.ellipse(dc.x - rx * 0.35, dc.y - ry * 0.35, rx * 0.25, ry * 0.15, -0.4, 0, Math.PI * 2); ctx.fill(); }
      if (dg.step === 0) { ctx.strokeStyle = '#7fe0ff'; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(dc.x, dc.y, dc.r * 1.1, -Math.PI / 2, -Math.PI / 2 + dg.press * Math.PI * 2); ctx.stroke(); }
      if (dg.step >= 2) { ctx.fillStyle = '#7a3c12'; ctx.beginPath(); ctx.arc(dc.x, dc.y, dc.r * 0.35, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#fff3c4'; for (let k = 0; k < 6; k++) { ctx.beginPath(); ctx.arc(dc.x + Math.cos(k) * dc.r * 0.2, dc.y + Math.sin(k * 2) * dc.r * 0.15, 3, 0, 7); ctx.fill(); } }
      // 설탕 그릇
      const sg = WS.sugar; ctx.fillStyle = '#c99250'; ctx.beginPath(); ctx.arc(sg.x, sg.y, sg.r, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#7a3c12'; ctx.beginPath(); ctx.arc(sg.x, sg.y, sg.r * 0.75, 0, Math.PI * 2); ctx.fill();
      if (G.drag && G.drag.kind === 'spoon') { ctx.strokeStyle = '#c0c0c8'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(G.drag.x + 20, G.drag.y + 40); ctx.lineTo(G.drag.x, G.drag.y); ctx.stroke(); ctx.fillStyle = '#7a3c12'; ctx.beginPath(); ctx.ellipse(G.drag.x, G.drag.y, 14, 9, 0, 0, 7); ctx.fill(); }
      if (G.drag && G.drag.kind === 'fold') { const k = Math.max(0, Math.min(1, (G.drag.y0 - G.drag.y) / (dc.r * 0.8))); ctx.fillStyle = 'rgba(243,225,196,0.95)'; ctx.beginPath(); ctx.ellipse(dc.x, dc.y + rx * (1 - k) * 0.2, rx * (1 - 0.35 * k), ry * (1 - 0.5 * k) + 4, 0, Math.PI, Math.PI * 2); ctx.fill(); }
      step = tr(['pstep_press', 'pstep_fill', 'pstep_fold'][dg.step]);
      if (dg.step === 0 && !dg.pressing) hand = { x: dc.x, y: dc.y };
      else if (dg.step === 1 && !G.drag) { const k = (t * 0.8) % 1; hand = { x: sg.x + (dc.x - sg.x) * k, y: sg.y + (dc.y - sg.y) * k }; }
      else if (dg.step === 2 && !G.drag) { const k = (t * 0.9) % 1; hand = { x: dc.x, y: dc.y + dc.r * 0.6 - dc.r * 1.2 * k }; }
    }
    // 만든 것 줄 (아래)
    const cnt = jobCount(P, P.job), max = jobMax(P.job);
    const rst = Math.min(42, (ww - 40) / max);
    for (let k = 0; k < max; k++) { ctx.globalAlpha = k < cnt ? 1 : 0.2; ART.food(ctx, JOB_MENU[P.job], wx + 20 + rst * (k + 0.5), wy + wh - 24, 0.72); }
    ctx.globalAlpha = 1;
    txt(full ? tr('prep_full') : step, wx + ww / 2, wy + 36, 24 * F * 0.9, full ? '#7fe0a0' : '#fff6e6', 'center', ww - 30);
    if (P.msg) { const a = Math.min(1, P.msg.t * 3); ctx.globalAlpha = a; outlined(P.msg.text, wx + ww / 2, wy + wh * 0.45 - (1.1 - P.msg.t) * 30, 40 * F, P.msg.col); ctx.globalAlpha = 1; }
    if (hand && !full) ART.hand(ctx, hand.x + 8, hand.y + 8, t, portrait ? 1.3 : 1.1);
    ctx.restore();
    // 장사 시작
    const sw = Math.min(460, W - 80), sx = W / 2 - sw / 2;
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ART.rr(ctx, sx, sy + 6, sw, btnH, 18); ctx.fill();
    ctx.fillStyle = '#ff9a3c'; ART.rr(ctx, sx, sy, sw, btnH, 18); ctx.fill();
    txt(tr('prep_start'), W / 2, sy + btnH / 2 + 2, 28 * F * 0.9, '#3a1a08');
    hit(sx, sy, sw, btnH, () => endPrep());
  }
  function drawCoach(t) {
    const K = G.coach; if (!K || G.overlay || G.mode !== 'play') return;
    const holes = []; let hand = null, text = '';
    const stRect = m => ({ x: L.sx[m] - L.sw[m] / 2 - 10, y: L.sy[m] - L.sh[m] / 2 - 14, w: L.sw[m] + 20, h: L.sh[m] + 30 });
    const custRect = c => { const p = spotOf(c) || { s: 1 }; return { x: c.x - 95 * p.s, y: c.y - 250 * p.s, w: 190 * p.s, h: 250 * p.s + 10 }; };
    const tn = K.tp ? tr('top_' + K.tp) : '';
    if (K.kind === 'top') {
      const ch = (G.chips || []).find(c => c.m === K.m && c.tp === K.tp);
      if (K.step === 1) {
        text = tr('coach_top1', { t: tn, m: mName(K.m) });
        holes.push(custRect(K.c));
        if (ch) { const cw = portrait ? 124 : 96, chh = portrait ? 92 : 62; holes.push({ x: ch.x - cw / 2, y: ch.y - chh / 2, w: cw, h: chh }); hand = { x: ch.x + 12, y: ch.y + 12 }; }
      } else if (K.step === 2) {
        const st = G.st[K.m];
        const idle = !G.owner.cur && !G.owner.queue.length;
        text = tr(st.stock > 0 && idle ? 'coach_top2b' : B.menus[K.m].burn ? 'coach_top2h' : 'coach_top2', { t: tn, m: mName(K.m) });
        holes.push(stRect(K.m));
        if (st.stock > 0 && idle && ch) { const cw = portrait ? 124 : 96, chh = portrait ? 92 : 62; holes.push({ x: ch.x - cw / 2, y: ch.y - chh / 2, w: cw, h: chh }); hand = { x: ch.x + 12, y: ch.y + 12 }; }
      } else if (K.step === 3) {
        text = tr('coach_top3', { t: tn, m: mName(K.m) }); holes.push(custRect(K.c)); hand = { x: K.c.x + 10, y: K.c.y - 40 };
      } else text = tr('coach_top4');
    } else {
      text = tr(K.step === 1 ? 'coach_burn1' : 'coach_burn2');
      if (K.step === 1) { const r = stRect(K.m); r.y -= 90 * F; r.h += 90 * F; holes.push(r); hand = { x: L.sx[K.m] + 10, y: L.sy[K.m] + 10 }; }
    }
    if (holes.length) { // 나머지를 어둡게 해서 누를 곳만 보이게
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H);
      holes.forEach(r => { const q = Math.min(16, r.w / 2, r.h / 2); ctx.moveTo(r.x + q, r.y); ctx.arcTo(r.x + r.w, r.y, r.x + r.w, r.y + r.h, q); ctx.arcTo(r.x + r.w, r.y + r.h, r.x, r.y + r.h, q); ctx.arcTo(r.x, r.y + r.h, r.x, r.y, q); ctx.arcTo(r.x, r.y, r.x + r.w, r.y, q); ctx.closePath(); });
      ctx.fillStyle = 'rgba(6,4,18,0.55)'; ctx.fill('evenodd'); ctx.restore();
      const a = 0.6 + Math.sin(t * 6) * 0.4;
      holes.forEach(r => { ctx.strokeStyle = `rgba(255,211,122,${a})`; ctx.lineWidth = 5; ART.rr(ctx, r.x, r.y, r.w, r.h, 16); ctx.stroke(); });
      if (K.kind === 'top' && K.step === 1 && holes.length > 1) { // 말풍선 재료 그림과 재료 칸을 점선으로 이어요
        const a1 = holes[0], b1 = holes[1]; ctx.setLineDash([10, 10]); ctx.lineDashOffset = -t * 30; ctx.strokeStyle = '#ffd37a'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(a1.x + a1.w / 2, a1.y + a1.h); ctx.lineTo(b1.x + b1.w / 2, b1.y); ctx.stroke(); ctx.setLineDash([]);
      }
    }
    // 설명 한 줄(두 줄까지)
    const bw = Math.min(W - 30, 680), by = portrait ? L.top + 14 : 140, bh = (portrait ? 96 : 70) * (F > 1 ? 1 : 1);
    ctx.fillStyle = 'rgba(25,12,30,0.95)'; ART.rr(ctx, W / 2 - bw / 2, by, bw, bh, 18); ctx.fill();
    ctx.strokeStyle = '#ffd37a'; ctx.lineWidth = 3; ART.rr(ctx, W / 2 - bw / 2, by, bw, bh, 18); ctx.stroke();
    if (K.tp) ART.topping(ctx, K.tp, W / 2 - bw / 2 + 44, by + bh / 2, portrait ? 2.0 : 1.5);
    wrapText(text, W / 2 + (K.tp ? 30 : 0), by + bh / 2 + 2, 22 * F, '#fff6e6', bw - (K.tp ? 120 : 40), 28 * F);
    if (hand) ART.hand(ctx, hand.x, hand.y, t, portrait ? 1.3 : 1.1);
  }
  function drawTutorial(t) {
    if (G.overlay || G.mode !== 'play') return;
    if (G.stageIdx === 1 && G.st.eomuk && G.st.eomuk.stock <= 0 && G.st.eomuk.cook < 0 && G.customers.some(c => needs(c, 'eomuk'))) { ART.hand(ctx, L.sx.eomuk + 10, L.sy.eomuk + 10, t, portrait ? 1.4 : 1.2); return; }
    // 재료 처음 나오는 스테이지: 재료 칸 가리키기
    const firstTop = G.cfg.tops && G.cfg.tops.find(tp => !B.stages.slice(0, G.stageIdx).some(s2 => (s2.tops || []).includes(tp)));
    if (firstTop && G.chips && !G.coach) {
      const m = B.tops[firstTop].menu, st = G.st[m];
      const want = G.customers.some(c => c.state === 'wait' && c.items.some(it => !it.sent && it.m === m && it.tp === firstTop));
      const have = G.owner.carry.some(ci => ci.tp === firstTop) || G.owner.queue.some(a => a.tp === firstTop) || (G.owner.cur && G.owner.cur.tp === firstTop);
      const ch = G.chips.find(c => c.m === m && c.tp === firstTop);
      if (want && !have && ch) { ART.hand(ctx, ch.x + 10, ch.y + 10, t, portrait ? 1.3 : 1.1); return; }
    }
    if (S.tut > 0 || G.stageIdx !== 0) return;
    const o = G.owner; let hx = null, hy = null;
    const dirtyI = G.seats.findIndex(s => s.dirty);
    if (dirtyI >= 0) { hx = L.seats[dirtyI].x; hy = L.counterY - 20; }
    else {
      const c = G.customers.find(q => q.state === 'wait' && o.carry.some(ci => needs(q, ci.m)));
      if (c) { hx = c.x; hy = c.y - 40; }
      else if (!o.cur && !o.queue.length && G.customers.some(q => q.state === 'wait' && q.items.some(it => !it.sent))) { hx = L.sx[G.cfg.menus[0]]; hy = L.sY - 10; }
    }
    if (hx == null && G.st.hotteok && G.st.hotteok.flipNeed && !G.flipHinted) { hx = L.sx.hotteok; hy = L.sY - 10; }
    if (hx != null) ART.hand(ctx, hx + 10, hy + 20, t, portrait ? 1.4 : 1.2);
  }

  // ---------- 입력 ----------
  function toLogical(e) { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left - offX) / scale, y: (e.clientY - r.top - offY) / scale }; }
  cv.addEventListener('pointerdown', e => {
    e.preventDefault(); SFX.unlock();
    if (e.pointerType === 'touch') G.usedTouch = true;
    if (G.overlay || G.adPause || (G.mode !== 'play' && G.mode !== 'prep')) return;
    const p = toLogical(e);
    if (G.mode === 'prep') { try { cv.setPointerCapture(e.pointerId); } catch (err) {} }
    for (let i = G.hits.length - 1; i >= 0; i--) {
      const h = G.hits[i];
      if (p.x >= h.x && p.x <= h.x + h.w && p.y >= h.y && p.y <= h.y + h.h) {
        const ok = h.fn() !== false; G.taps.push({ x: p.x, y: p.y, t: 0, ok });
        if (ok && e.pointerType === 'touch' && navigator.vibrate && !S.muted) { try { navigator.vibrate(12); } catch (err) {} }
        return;
      }
    }
    if (G.mode === 'prep') { prepDown(p); return; }
    G.taps.push({ x: p.x, y: p.y, t: 0, ok: false });
  });
  cv.addEventListener('pointermove', e => { if (G.mode === 'prep' && G.prep) { e.preventDefault(); prepMove(toLogical(e)); } });
  const pUp = e => { if (G.mode === 'prep' && G.prep) prepUp(toLogical(e)); };
  cv.addEventListener('pointerup', pUp); cv.addEventListener('pointercancel', pUp);
  const keyDir = k => (k === 'arrowleft' || k === 'a') ? 'l' : (k === 'arrowright' || k === 'd') ? 'r' : null;
  window.addEventListener('keyup', e => { const d = keyDir(e.key.toLowerCase()); if (d) G.keys[d] = false; });
  window.addEventListener('blur', () => { G.keys.l = G.keys.r = false; });
  window.addEventListener('keydown', e => {
    if (e.key === ' ' || e.key.startsWith('Arrow')) e.preventDefault();
    SFX.unlock();
    const k = e.key.toLowerCase(), d = keyDir(k);
    if (!G.overlay && !G.adPause && G.mode === 'prep') { // 준비 중 키: 1 떡볶이, 2 어묵, 3 호떡, 스페이스/엔터 장사 시작
      if (e.repeat) return;
      if (k === ' ' || k === 'enter') endPrep();
      else if (k >= '1' && k <= '4') { const j = prepJobs()[+k - 1]; if (j) { G.prep.job = j; prepUnit(j, false); } } // PC: 숫자 키로 한 개씩
      return;
    }
    if (G.overlay || G.adPause || G.mode !== 'play') { G.keys.l = G.keys.r = false; return; }
    if (d) { G.keys[d] = true; return; }
    if (e.repeat) return;
    if (k >= '1' && k <= '4') { const m = G.cfg.menus[+k - 1]; if (m) enqueue({ k: 'st', m }); }
    else if (k === ' ' || k === 'enter' || k === 'arrowup' || k === 'arrowdown' || k === 'w' || k === 'e') interact();
    else if (k === 'x' || k === 'q') dropCarry();
    else if (k === 'p') showPause();
    else if (k === 'm') { S.muted = !S.muted; SFX.setMuted(S.muted); save(); }
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { save(); if (G.mode === 'play' && !G.overlay) showPause(); } });
  window.addEventListener('pagehide', save);
  window.addEventListener('resize', resize);
  document.addEventListener('contextmenu', e => e.preventDefault());

  // ---------- 반복 ----------
  let last = performance.now();
  function frame(now) {
    let dt = (now - last) / 1000; last = now;
    if (dt > 0.1) dt = 0.1;
    G.t += dt;
    const running = !G.adPause && !G.overlay && (G.mode === 'play' || G.mode === 'end' || G.mode === 'prep');
    if (running && G.mode === 'prep') updatePrep(dt);
    if (running) {
      if (G.mode === 'play') { updateCoach(dt); updateSpawns(dt); updateStations(dt); updateOwner(dt); }
      updateCustomers(dt); updateStage(dt);
    }
    updateFx(running ? dt : dt * 0.5);
    if (!window.__noDraw) draw();
    requestAnimationFrame(frame);
  }

  // ---------- 시작 ----------
  async function boot() {
    SDK.loadingStart();
    G.cfg = B.stages[0];
    resize();
    await SDK.init();
    load();
    setLang(S.lang || ((SDK.locale || navigator.language || 'en').toLowerCase().startsWith('ko') ? 'ko' : 'en'));
    SFX.muted = !!S.muted;
    try { await Promise.race([document.fonts.load('24px Jua'), new Promise(r => setTimeout(r, 1500))]); } catch (e) {}
    makeIcons();
    const ld = document.getElementById('loading'); if (ld) ld.remove();
    SDK.loadingStop();
    startStage(Math.min(S.unlocked, B.stages.length - 1));
    last = performance.now();
    requestAnimationFrame(frame);
  }
  window.__mss = { G, S: () => S, L: () => L, enqueue, startStage, prepUnit, prepJobs, prepDown, prepMove, prepUp, endPrep, toLogical, get W() { return W; }, get H() { return H; } };
  boot();
})();

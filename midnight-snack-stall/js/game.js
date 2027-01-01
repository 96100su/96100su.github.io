// 야시장 포장마차 (Midnight Snack Stall) - 게임 본체
(function () {
  'use strict';
  const B = window.BALANCE, ART = window.ART, SFX = window.SFX, SDK = window.SDK;
  const MENUS = ['tteok', 'eomuk', 'hotteok'];
  const SAVE_KEY = 'mss_save_v1';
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
  function fmt(n) {
    n = Math.floor(n);
    if (n < 100000) return n.toLocaleString('en-US');
    if (n < 1e6) return (n / 1000).toFixed(n < 1e5 ? 1 : 0) + 'K';
    return (n / 1e6).toFixed(1) + 'M';
  }

  // ---------- 저장되는 상태 ----------
  function freshSave() {
    const menus = {};
    MENUS.forEach(m => { menus[m] = { u: B.menus[m].unlockCost === 0 ? 1 : 0, p: 1, s: 1, b: 1, h: 0 }; });
    return { v: 1, coins: 0, night: 1, seats: B.startSeats, menus, owner: { s: 1, t: 1 }, tut: 0, goal: 0, muted: false, lang: null, last: Date.now(), served: 0 };
  }
  let S = freshSave();

  // ---------- 숫자 계산 ----------
  const M = m => B.menus[m];
  const price = m => M(m).price + M(m).priceInc * (S.menus[m].p - 1);
  const cookTime = m => M(m).cook * Math.pow(M(m).speedMult, S.menus[m].s - 1);
  const batch = m => M(m).batch + (S.menus[m].b - 1);
  const costP = m => Math.round(M(m).priceCost * Math.pow(M(m).priceGrowth, S.menus[m].p - 1));
  const costS = m => Math.round(M(m).speedCost * Math.pow(M(m).speedGrowth, S.menus[m].s - 1));
  const costB = m => Math.round(M(m).batchCost * Math.pow(M(m).batchGrowth, S.menus[m].b - 1));
  const seatCost = () => B.seatCosts[S.seats - B.startSeats];
  const ownerSpeed = () => B.owner.speed * Math.pow(B.owner.speedMult, S.owner.s - 1);
  const trayCap = () => B.owner.tray + (S.owner.t - 1);
  const costWalk = () => Math.round(B.owner.speedCost * Math.pow(B.owner.speedGrowth, S.owner.s - 1));
  const costTray = () => B.owner.trayCosts[S.owner.t - 1];

  // ---------- 화면 ----------
  const cv = document.getElementById('game'), ctx = cv.getContext('2d');
  const ui = document.getElementById('ui');
  let W = 1280, H = 720, portrait = false, scale = 1, offX = 0, offY = 0, dpr = 1, F = 1;
  let L = {}, bg = null;

  function layout() {
    if (!portrait) {
      const dx = (W - 1280) / 2;
      L = { top: 66, canopyY: 92, groundY: 330, counterY: 445, sY: 543, sW: 250, sH: 124,
        stations: [330 + dx, 640 + dx, 950 + dx],
        slots: [552, 728, 376, 904, 200, 1080].map(x => ({ x: x + dx, y: 452, s: 1.12 })),
        ownerY: 548, rec: { x: 600 + dx, y: 675, w: 500, h: 72 }, shop: { x: W - 170, y: 675, w: 250, h: 72 },
        jar: { x: 95, y: 705 }, rush: { x: W / 2, y: 215, w: 330, h: 66 }, goal: { x: 14, y: 100, w: 470 } };
    } else {
      const e = H - 1280, d = e * 0.75; // 남는 높이는 주로 하늘과 골목에
      L = { top: 84, canopyY: 108, groundY: 430 + e * 0.4, counterY: 660 + d, sY: 800 + d, sW: 220, sH: 140,
        stations: [125, 360, 595],
        slots: [{ x: 360, y: 676 + d, s: 1.15 }, { x: 140, y: 676 + d, s: 1.15 }, { x: 580, y: 676 + d, s: 1.15 },
          { x: 250, y: 520 + d, s: 0.92 }, { x: 470, y: 520 + d, s: 0.92 }, { x: 650, y: 520 + d, s: 0.92 }],
        ownerY: 800 + d, rec: { x: 360, y: 1010 + d, w: 670, h: 100 }, shop: { x: 300, y: 1140 + d, w: 440, h: 88 },
        jar: { x: 630, y: 1215 + d }, rush: { x: 360, y: 300 + e * 0.3, w: 380, h: 76 }, goal: { x: 14, y: 118, w: 692 } };
    }
  }

  function resize() {
    const cw = window.innerWidth, ch = window.innerHeight;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    const wasPortrait = portrait;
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
    bg = ART.buildBackground(W, H, L);
    G.owner.x = Math.max(60, Math.min(W - 60, G.owner.x || W / 2));
    if (G.customers) G.customers.forEach(c => { const sl = L.slots[c.slot]; if (sl && c.state === 'wait') { c.x = sl.x; c.y = sl.y; } });
    if (wasPortrait !== portrait && G.overlay === 'shop') renderShop();
  }

  // ---------- 실행 중 상태 ----------
  const G = {
    t: 0, nightT: 0, closeT: 0, phase: 'night', customers: [], spawnT: 0.8, st: {}, fx: [], flyers: [], coinsFly: [],
    earn: 0, served: 0, lost: 0, boostT: 0, rushLeft: 0, rushT: 0, overlay: null, adPause: false,
    owner: { x: 640, queue: [], cur: null, carry: [], busyT: 0, walking: false, dir: 1, face: 'down', faceT: 0 }, keys: { l: false, r: false },
    tutT: 0, gumihoForced: false, toast: null, hudPulse: 0, shake: {}, hits: [], nextId: 1, goalPop: 0, flipHinted: false, doubled: false
  };
  function resetStations() { MENUS.forEach(m => { G.st[m] = { stock: 0, cook: -1, phase: 0, flipNeed: false, helperT: 0, serveT: 0 }; }); }
  resetStations();

  // ---------- 손님 ----------
  function freeSlot() {
    for (let i = 0; i < S.seats; i++) if (!G.customers.some(c => c.slot === i && c.state !== 'out')) return i;
    return -1;
  }
  function unlockedMenus() { return MENUS.filter(m => S.menus[m].u); }
  function pickType() {
    if (S.tut < 4) return 'dokkaebi';
    const pool = [['dokkaebi', B.customers.dokkaebi.weight], ['egg', B.customers.egg.weight]];
    if (!G.customers.some(c => c.type === 'gumiho' && c.state !== 'out')) pool.push(['gumiho', B.customers.gumiho.weight]);
    let sum = pool.reduce((a, p) => a + p[1], 0), r = Math.random() * sum;
    for (const p of pool) { if ((r -= p[1]) < 0) return p[0]; }
    return 'dokkaebi';
  }
  function spawn(type, rush) {
    const slot = freeSlot(); if (slot < 0) return false;
    const def = B.customers[type], menus = S.tut < 4 ? ['tteok'] : unlockedMenus();
    const items = [];
    for (let i = 0; i < def.items; i++) items.push({ m: menus[Math.floor(Math.random() * menus.length)], sent: false, done: false });
    const sl = L.slots[slot];
    const pat = def.patience * (rush ? 1.4 : 1);
    G.customers.push({ id: G.nextId++, type, slot, x: W + 70 + Math.random() * 40, y: sl.y, state: 'in', items,
      pat, maxPat: pat, mood: 'base', held: false, leaveT: 0, pay: def.pay, bobP: Math.random() * 6 });
    return true;
  }
  function custNeeds(c, m) { return c.state === 'wait' && c.items.some(it => it.m === m && !it.sent); }
  function anyoneWants(m) { return G.customers.some(c => custNeeds(c, m)); }

  // ---------- 조리 ----------
  function startCook(m) {
    const st = G.st[m]; if (st.cook >= 0 || st.stock > 0) return false;
    st.cook = 0; st.phase = 0; st.flipNeed = false; SFX.sizzle(); return true;
  }
  function serve(m, fromHelper) {
    const st = G.st[m]; if (st.stock <= 0) return false;
    let best = null, bestR = 9;
    for (const c of G.customers) if (custNeeds(c, m)) { const r = c.pat / c.maxPat; if (r < bestR) { bestR = r; best = c; } }
    if (!best) return false;
    const it = best.items.find(i => i.m === m && !i.sent); it.sent = true;
    st.stock--;
    const x0 = L.stations[MENUS.indexOf(m)], y0 = L.sY - 20;
    G.flyers.push({ m, x0, y0, x1: best.x, y1: best.y - 170 * L.slots[best.slot].s, t: 0, dur: 0.32, c: best, it });
    SFX.serve();
    return true;
  }
  function tapStation(m) {
    const st = G.st[m];
    if (!S.menus[m].u) {
      const cost = M(m).unlockCost;
      if (S.coins >= cost) { S.coins -= cost; S.menus[m].u = 1; SFX.buy(); floatText(L.stations[MENUS.indexOf(m)], L.sY - 60, mName(m) + '!', '#ffe27a'); save(); }
      else { SFX.nope(); G.shake[m] = 0.3; }
      return;
    }
    enqueue({ k: 'st', m });
  }

  // ---------- 주인 ----------
  function enqueue(a) {
    const o = G.owner;
    if (o.queue.length >= B.owner.queueMax) { SFX.nope(); return; }
    o.queue.push(a); SFX.tap();
  }
  function dropCarry() {
    const o = G.owner; if (!o.carry.length) return;
    o.carry.length = 0; SFX.flip(); floatText(o.x, L.ownerY - 160, '×', '#ff8a7a');
  }
  function tapCustomer(c) { enqueue({ k: 'cu', id: c.id }); }
  // 조리대에서 하는 일: 뒤집기 > 집기 > 굽기 시작. 'wait'이면 그 자리에서 기다림
  function stationAct(m, canWait) {
    const st = G.st[m], o = G.owner;
    if (st.flipNeed) { st.flipNeed = false; st.phase = 1; st.cook = 0; SFX.flip(); G.flipHinted = true; return canWait ? 'wait' : 'done'; }
    if (st.stock > 0) {
      const free = trayCap() - o.carry.length;
      if (free <= 0) { floatText(o.x, L.ownerY - 150, tr('full'), '#ffb03c'); SFX.nope(); return 'done'; }
      const n = Math.min(free, st.stock);
      for (let i = 0; i < n; i++) o.carry.push(m);
      st.stock -= n; SFX.serve();
      return 'done';
    }
    if (st.cook < 0) { startCook(m); return canWait ? 'wait' : 'done'; }
    return canWait ? 'wait' : 'done';
  }
  function deliverTo(c) {
    const o = G.owner; let n = 0;
    for (let i = o.carry.length - 1; i >= 0; i--) {
      const m = o.carry[i];
      const it = c.items.find(x => x.m === m && !x.sent);
      if (!it) continue;
      it.sent = true; o.carry.splice(i, 1); n++;
      G.flyers.push({ m, x0: o.x, y0: L.ownerY - 185, x1: c.x, y1: c.y - 170 * L.slots[c.slot].s, t: -n * 0.06, dur: 0.22, c, it });
    }
    if (n) { SFX.serve(); o.face = 'up'; o.faceT = 0.45; } else { SFX.nope(); floatText(c.x, c.y - 60, '?', '#fff6e6'); }
    return n;
  }
  function updateOwner(dt) {
    const o = G.owner, sp = ownerSpeed();
    if (o.faceT > 0) { o.faceT -= dt; if (o.faceT <= 0) o.face = 'down'; }
    const man = (G.keys.r ? 1 : 0) - (G.keys.l ? 1 : 0);
    if (man) { o.queue.length = 0; o.cur = null; o.busyT = 0; o.x = Math.max(50, Math.min(W - 50, o.x + man * sp * dt)); o.dir = man; o.walking = true; return; }
    if (o.busyT > 0) { o.busyT -= dt; o.walking = false; return; }
    if (!o.cur) { o.cur = o.queue.shift() || null; if (!o.cur) { o.walking = false; return; } }
    const a = o.cur; let tx, c = null;
    if (a.k === 'st') tx = L.stations[MENUS.indexOf(a.m)];
    else { c = G.customers.find(x => x.id === a.id && x.state === 'wait'); if (!c) { o.cur = null; return; } tx = c.x; }
    const dx = tx - o.x, step = sp * dt;
    if (Math.abs(dx) > step) { o.x += Math.sign(dx) * step; o.dir = Math.sign(dx); o.walking = true; return; }
    o.x = tx; o.walking = false;
    if (a.k === 'st') {
      const r = stationAct(a.m, o.queue.length === 0);
      if (r === 'wait' && o.queue.length === 0) return; // 다 될 때까지 기다렸다가 집어요
      o.cur = null; o.busyT = B.owner.actPause;
    } else { deliverTo(c); o.cur = null; o.busyT = B.owner.actPause; }
  }
  // 키보드: 지금 선 자리에서 일하기
  function interact() {
    const o = G.owner; o.queue.length = 0; o.cur = null;
    let best = null, bd = 80;
    for (const c of G.customers) if (c.state === 'wait' && o.carry.some(m => custNeeds(c, m))) { const d = Math.abs(c.x - o.x); if (d < bd) { bd = d; best = c; } }
    if (best) { deliverTo(best); o.busyT = B.owner.actPause; return; }
    let si = -1; bd = L.sW * 0.55;
    L.stations.forEach((x, i) => { const d = Math.abs(x - o.x); if (d < bd) { bd = d; si = i; } });
    if (si < 0) { SFX.nope(); return; }
    const m = MENUS[si];
    if (!S.menus[m].u) { tapStation(m); return; }
    stationAct(m, false); o.busyT = B.owner.actPause;
  }

  function updateStations(dt) {
    for (const m of MENUS) {
      if (!S.menus[m].u) continue;
      const st = G.st[m], mm = M(m);
      if (st.cook >= 0 && !st.flipNeed) {
        st.cook += dt;
        if (st.cook >= cookTime(m)) {
          if (mm.flip && st.phase === 0) { st.flipNeed = true; st.cook = cookTime(m); }
          else { st.cook = -1; st.phase = 0; st.stock = batch(m); SFX.ding(); }
        }
      }
      if (S.menus[m].h) { // 알바생
        if (st.flipNeed) { st.helperT += dt; if (st.helperT > B.helperCookDelay) { st.helperT = 0; st.flipNeed = false; st.phase = 1; st.cook = 0; SFX.flip(); } }
        else if (st.cook < 0 && st.stock === 0) { st.helperT += dt; if (st.helperT > B.helperCookDelay) { st.helperT = 0; startCook(m); } }
        if (st.stock > 0) { st.serveT += dt; if (st.serveT > B.helperServeDelay) { st.serveT = 0; serve(m, true); } }
      }
    }
  }

  // ---------- 손님 움직임 ----------
  function pay(c) {
    let amount = 0; c.items.forEach(it => { amount += price(it.m); });
    amount *= c.pay;
    const ratio = c.pat / c.maxPat;
    const tip = ratio >= B.happyTipRatio ? Math.max(1, Math.ceil(amount * B.tipRate)) : 0;
    let total = amount + tip; if (G.boostT > 0) total *= 2;
    S.coins += total; G.earn += total; G.served++; S.served++;
    c.mood = 'happy'; c.state = 'paid'; c.leaveT = 0.7;
    SFX.happy();
    const hy = c.y - 150 * L.slots[c.slot].s;
    floatText(c.x, hy, '+' + fmt(total), tip ? '#ffe27a' : '#fff6e6');
    const n = Math.min(8, 3 + Math.floor(total / 15));
    for (let i = 0; i < n; i++) G.coinsFly.push({ x0: c.x + (Math.random() - 0.5) * 50, y0: hy + (Math.random() - 0.5) * 30, t: -i * 0.05, dur: 0.6 });
    if (S.tut === 0) { S.tut = 1; G.tutT = 0; G.spawnT = 0.6; }
  }
  function updateCustomers(dt) {
    for (const c of G.customers) {
      const sl = L.slots[c.slot];
      if (c.state === 'in') {
        c.y = sl.y;
        const dx = sl.x - c.x, step = 330 * dt;
        if (Math.abs(dx) <= step) { c.x = sl.x; c.state = 'wait'; } else c.x += Math.sign(dx) * step;
      } else if (c.state === 'wait') {
        const rate = (S.tut < 2 && S.night === 1) ? 0.3 : 1;
        c.pat = Math.max(0, c.pat - dt * rate);
        const r = c.pat / c.maxPat;
        c.mood = r < 0.25 ? 'angry' : 'base';
        if (c.pat <= 0 && S.night >= 2) {
          if (c.items.some(it => it.sent && !it.done)) continue; // 음식이 날아가는 중
          c.state = 'out'; c.mood = 'angry'; G.lost++; SFX.angry();
        }
        if (c.items.every(it => it.done)) pay(c);
      } else if (c.state === 'paid') {
        c.leaveT -= dt; if (c.leaveT <= 0) c.state = 'out';
      } else if (c.state === 'out') {
        c.x -= 360 * dt;
      }
    }
    G.customers = G.customers.filter(c => !(c.state === 'out' && c.x < -120));
  }

  function updateSpawns(dt) {
    if (G.phase !== 'night') return;
    // 튜토리얼
    if (S.tut === 0) {
      if (!G.customers.length) { G.spawnT -= dt; if (G.spawnT <= 0) { spawn('dokkaebi'); G.spawnT = 99; } }
      return;
    }
    if (S.tut === 1 || S.tut === 2) {
      G.spawnT -= dt;
      const waiting = G.customers.filter(c => c.state !== 'out' && c.state !== 'paid').length;
      if (G.spawnT <= 0 && waiting < 3) { spawn('dokkaebi'); G.spawnT = 2.6; }
      return;
    }
    if (S.tut === 3) {
      G.tutT += dt;
      if (!G.gumihoForced && G.tutT > 2.5) { if (spawn('gumiho')) G.gumihoForced = true; }
      if (G.tutT > 22 || (G.gumihoForced && !G.customers.some(c => c.type === 'gumiho'))) { S.tut = 4; G.goalPop = 2.5; save(); }
      G.spawnT -= dt; if (G.spawnT <= 0) { spawn('dokkaebi'); G.spawnT = 3.5; }
      return;
    }
    if (G.rushLeft > 0) {
      G.rushT -= dt;
      if (G.rushT <= 0 && freeSlot() >= 0) { spawn(pickType(), true); G.rushLeft--; G.rushT = 0.45; }
      return;
    }
    G.spawnT -= dt;
    if (G.spawnT <= 0) {
      if (freeSlot() >= 0) spawn(pickType());
      const base = B.spawnBase * B.startSeats / S.seats / (1 + (B.spawnNightBoost || 0) * (S.night - 1));
      G.spawnT = base * (1 - B.spawnJitter + Math.random() * B.spawnJitter * 2);
    }
  }

  function updateNight(dt) {
    if (G.phase === 'night') {
      if (S.tut >= 4) G.nightT += dt;
      if (G.nightT >= B.nightLength) { G.phase = 'closing'; G.closeT = 0; G.rushLeft = 0; SFX.bell(); }
    } else if (G.phase === 'closing') {
      G.closeT += dt;
      const active = G.customers.filter(c => c.state !== 'out');
      if (G.closeT > B.closingGrace) active.forEach(c => { if (c.state === 'wait') { c.state = 'out'; } });
      if (!G.customers.length) { G.phase = 'dawn'; SDK.gameplayStop(); G.doubled = false; showDawn(); save(); }
    }
  }

  // ---------- 효과 ----------
  function floatText(x, y, text, col) { G.fx.push({ x, y, text, col, t: 0, life: 1.1 }); }
  function updateFx(dt) {
    G.fx.forEach(f => { f.t += dt; }); G.fx = G.fx.filter(f => f.t < f.life);
    for (const f of G.flyers) {
      f.t += dt;
      if (f.t >= f.dur && !f.done) { f.done = true; f.it.done = true; f.x1 = f.c.x; }
    }
    G.flyers = G.flyers.filter(f => !f.done);
    let pinged = false;
    for (const k of G.coinsFly) { k.t += dt; if (k.t >= k.dur && !k.done) { k.done = true; G.hudPulse = 0.25; if (!pinged) { SFX.coin(); pinged = true; } } }
    G.coinsFly = G.coinsFly.filter(k => !k.done);
    for (const m in G.shake) { G.shake[m] -= dt; if (G.shake[m] <= 0) delete G.shake[m]; }
    if (G.hudPulse > 0) G.hudPulse -= dt;
    if (G.boostT > 0) G.boostT -= dt;
    if (G.goalPop > 0) G.goalPop -= dt;
    if (G.toast) { G.toast.t -= dt; if (G.toast.t <= 0) G.toast = null; }
  }
  function toast(text, sec) { G.toast = { text, t: sec || 2.2 }; }

  // ---------- 목표 ----------
  function goalInfo() {
    const g = B.goals[S.goal];
    if (!g) return { text: tr('goal_done'), p: 1, done: false, last: true };
    if (g.type === 'unlock') { const c = M(g.menu).unlockCost; return { text: tr('goal_unlock', { c: fmt(c), m: mName(g.menu) }), p: S.coins / c, done: !!S.menus[g.menu].u }; }
    if (g.type === 'helper') { const c = Math.min(...unlockedMenus().map(m => M(m).helperCost)); return { text: tr('goal_helper'), p: S.coins / c, done: MENUS.some(m => S.menus[m].h) }; }
    if (g.type === 'seats') return { text: tr('goal_seats', { n: g.n }), p: S.seats >= g.n ? 1 : S.coins / (seatCost() || 1), done: S.seats >= g.n };
    if (g.type === 'night') return { text: tr('goal_night', { n: g.n }), p: (S.night - 1) / (g.n - 1), done: S.night >= g.n };
    if (g.type === 'bank') return { text: tr('goal_bank', { n: fmt(g.n) }), p: S.coins / g.n, done: S.coins >= g.n };
    return { text: '', p: 0, done: false };
  }
  function checkGoal() {
    if (S.tut < 4) return;
    let guard = 0;
    while (guard++ < 10) { const gi = goalInfo(); if (gi.done && !gi.last) { S.goal++; G.goalPop = 2.5; SFX.buy(); } else break; }
  }

  // ---------- 업그레이드 목록 ----------
  function upgrades() {
    const list = [];
    for (const m of MENUS) {
      const s = S.menus[m], mm = M(m);
      if (!s.u) {
        if (!list.some(u => u.kind === 'unlock')) list.push({ id: 'unlock:' + m, kind: 'unlock', m, cost: mm.unlockCost, label: tr('up_unlock', { m: mName(m) }), buy: () => { s.u = 1; } });
        continue;
      }
      list.push({ id: 'price:' + m, kind: 'price', m, cost: costP(m), label: tr('up_price', { m: mName(m) }), buy: () => { s.p++; } });
      if (s.s < mm.speedMax) list.push({ id: 'speed:' + m, kind: 'speed', m, cost: costS(m), label: tr('up_speed', { m: mName(m) }), buy: () => { s.s++; } });
      if (s.b < mm.batchMax) list.push({ id: 'batch:' + m, kind: 'batch', m, cost: costB(m), label: tr('up_batch', { m: mName(m) }), buy: () => { s.b++; } });
      if (!s.h) list.push({ id: 'helper:' + m, kind: 'helper', m, cost: mm.helperCost, label: tr('up_helper', { m: mName(m) }), buy: () => { s.h = 1; } });
    }
    if (S.owner.s < B.owner.speedMax) list.push({ id: 'walk', kind: 'walk', cost: costWalk(), label: tr('up_walk'), buy: () => { S.owner.s++; } });
    if (S.owner.t - 1 < B.owner.trayCosts.length) list.push({ id: 'tray', kind: 'tray', cost: costTray(), label: tr('up_tray'), buy: () => { S.owner.t++; } });
    if (S.seats - B.startSeats < B.seatCosts.length) list.push({ id: 'seat', kind: 'seat', cost: seatCost(), label: tr('up_seat'), buy: () => { S.seats++; } });
    return list;
  }
  function recommended() {
    const list = upgrades();
    if (S.tut < 3) return list.find(u => u.id === 'price:tteok');
    // 지금 목표에 해당하는 걸 살 수 있으면 먼저 보여 줘요
    const g = B.goals[S.goal];
    if (g) {
      const gu = g.type === 'unlock' ? list.find(u => u.id === 'unlock:' + g.menu)
        : g.type === 'helper' ? list.filter(u => u.kind === 'helper').sort((a, b) => a.cost - b.cost)[0]
        : g.type === 'seats' ? list.find(u => u.kind === 'seat') : null;
      if (gu && S.coins >= gu.cost) return gu;
    }
    list.sort((a, b) => a.cost - b.cost);
    return list[0] || null;
  }
  function buyUpgrade(u) {
    if (!u) return false;
    if (S.coins < u.cost) { SFX.nope(); return false; }
    S.coins -= u.cost; u.buy(); SFX.buy();
    if (S.tut === 2 && u.id === 'price:tteok') { S.tut = 3; G.tutT = 0; }
    save(); checkGoal();
    return true;
  }

  // ---------- 광고 ----------
  function rewarded(fn) {
    SDK.ad('rewarded', ok => { if (ok) fn(); else toast(tr('ad_fail')); });
  }
  SDK.onPause = () => { G.adPause = true; SFX.pause(true); };
  SDK.onResume = () => { G.adPause = false; SFX.pause(false); };
  SDK.onFake = () => toast(tr('fake_ad'), 1.6);

  // ---------- 저장 ----------
  function save() { S.last = Date.now(); SDK.save(SAVE_KEY, JSON.stringify(S)); }
  function load() {
    const raw = SDK.load(SAVE_KEY);
    if (!raw) return;
    try {
      const d = JSON.parse(raw), f = freshSave();
      S = Object.assign(f, d);
      MENUS.forEach(m => { S.menus[m] = Object.assign(f.menus[m], (d.menus || {})[m] || {}); });
      S.owner = Object.assign(f.owner, d.owner || {});
    } catch (e) {}
  }
  function offlineRate() {
    let r = 0;
    for (const m of MENUS) if (S.menus[m].u && S.menus[m].h) r += price(m) * batch(m) / (cookTime(m) * (M(m).flip ? 2 : 1) + batch(m) * B.helperServeDelay);
    const arrivals = S.seats / (B.spawnBase * B.startSeats);
    return Math.min(r, arrivals * 1.5 * 12 + r * 0.2) * B.offlineRate;
  }

  // ---------- DOM 창 (가게, 새벽, 다시 왔을 때, 설정) ----------
  const icons = {};
  function makeIcons() {
    const mk = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d')); return c.toDataURL(); };
    icons.coin = mk(40, 40, c => ART.coin(c, 20, 19, 15));
    MENUS.forEach(m => { icons[m] = mk(80, 80, c => ART.food(c, m, 40, 44, 1.5)); });
    icons.seat = mk(80, 80, c => {
      c.fillStyle = '#c23b2e'; ART.rr(c, 16, 22, 48, 14, 7); c.fill();
      c.fillStyle = '#8a5432'; c.fillRect(22, 34, 7, 34); c.fillRect(51, 34, 7, 34); c.fillRect(22, 52, 36, 5);
    });
    icons.owner = mk(80, 80, c => ART.owner(c, 40, 160, 0.5, 'down', 0, false, 1, false));
    icons.walk = mk(80, 80, c => { c.fillStyle = '#d8342f'; ART.rr(c, 14, 36, 50, 22, 10); c.fill(); c.fillStyle = '#fff'; c.fillRect(14, 52, 54, 8); c.fillStyle = '#ffd37a'; c.fillRect(30, 40, 4, 10); c.fillRect(40, 40, 4, 10); });
    icons.tray = mk(80, 80, c => { ART.tray(c, 40, 56, 1); ART.food(c, 'tteok', 28, 44, 0.8); ART.food(c, 'hotteok', 54, 46, 0.7); });
    icons.helper = mk(80, 80, c => {
      c.fillStyle = '#fff'; c.beginPath(); c.arc(28, 34, 13, 0, 7); c.arc(40, 26, 15, 0, 7); c.arc(53, 34, 13, 0, 7); c.fill();
      c.fillRect(26, 36, 29, 18); c.fillStyle = '#ddd'; c.fillRect(26, 50, 29, 6);
    });
  }
  const esc = s => String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const coinImg = () => `<img class="ci" src="${icons.coin}" alt="">`;

  function openOverlay(name) { G.overlay = name; ui.classList.add('on'); }
  function closeOverlay() { G.overlay = null; ui.classList.remove('on'); ui.innerHTML = ''; }

  function shopRow(icon, title, sub, u, lvText) {
    const can = u && S.coins >= u.cost;
    const btn = u ? `<button class="buy${can ? ' ok' : ''}" data-up="${esc(u.id)}">${coinImg()}${fmt(u.cost)}</button>` : `<span class="maxed">${esc(tr('max'))}</span>`;
    return `<div class="row"><img class="ic" src="${icon}" alt=""><div class="tx"><b>${esc(title)}</b><small>${esc(sub)}${lvText ? ' · ' + esc(lvText) : ''}</small></div>${btn}</div>`;
  }
  function renderShop() {
    const ups = upgrades(), find = id => ups.find(u => u.id === id);
    let h = `<div class="sheet"><div class="head"><h2>${esc(tr('shop_title'))}</h2><div class="money">${coinImg()}<span id="shopCoins">${fmt(S.coins)}</span></div></div><div class="list">`;
    for (const m of MENUS) {
      const s = S.menus[m];
      h += `<div class="sec"><img src="${icons[m]}" alt=""><span>${esc(mName(m))}</span></div>`;
      if (!s.u) { h += shopRow(icons[m], tr('up_unlock', { m: mName(m) }), tr('locked'), find('unlock:' + m) || { id: 'unlock:' + m, cost: M(m).unlockCost }); continue; }
      h += shopRow(icons.coin, tr('up_price', { m: mName(m) }), tr('price_now', { v: price(m) }), find('price:' + m), tr('lv', { n: s.p }));
      h += shopRow(icons[m], tr('up_speed', { m: mName(m) }), tr('speed_now', { v: cookTime(m).toFixed(1) }), find('speed:' + m), tr('lv', { n: s.s }));
      h += shopRow(icons[m], tr('up_batch', { m: mName(m) }), tr('batch_now', { v: batch(m) }), find('batch:' + m), tr('lv', { n: s.b }));
      h += shopRow(icons.helper, tr('up_helper', { m: mName(m) }), s.h ? tr('hired') : tr('helper_desc'), find('helper:' + m));
    }
    h += `<div class="sec"><img src="${icons.owner}" alt=""><span>${esc(tr('owner_row'))}</span></div>`;
    h += shopRow(icons.walk, tr('up_walk'), tr('walk_now'), find('walk'), tr('lv', { n: S.owner.s }));
    h += shopRow(icons.tray, tr('up_tray'), tr('tray_now', { v: trayCap() }), find('tray'));
    h += `<div class="sec"><img src="${icons.seat}" alt=""><span>${esc(tr('seats_row'))}</span></div>`;
    h += shopRow(icons.seat, tr('up_seat'), tr('seats_now', { v: S.seats }), find('seat'));
    h += `</div><button class="big close" data-act="close">${esc(tr('shop_close'))}</button></div>`;
    const list = ui.querySelector('.list'), sc = list ? list.scrollTop : 0;
    ui.innerHTML = h;
    const nl = ui.querySelector('.list'); if (nl) nl.scrollTop = sc;
  }
  function openShop() { openOverlay('shop'); renderShop(); SDK.gameplayStop(); }

  function showDawn() {
    openOverlay('dawn');
    const adBtn = G.earn > 0 && !G.doubled ? `<button class="big ad" data-act="double">${esc(tr('dawn_double'))} <em>${esc(tr('ad_tag'))}</em></button>` : '';
    ui.innerHTML = `<div class="card dawn"><h2>${esc(tr('dawn_title', { n: S.night }))}</h2>
      <div class="stats"><div><small>${esc(tr('dawn_served'))}</small><b>${G.served}</b></div><div><small>${esc(tr('dawn_lost'))}</small><b>${G.lost}</b></div><div><small>${esc(tr('dawn_earned'))}</small><b>${coinImg()}${fmt(G.doubled ? G.earn * 2 : G.earn)}</b></div></div>
      ${adBtn}<button class="big go" data-act="next">${esc(tr('dawn_next'))}</button></div>`;
  }
  function nextNight() {
    const finished = S.night;
    const go = () => {
      S.night++; G.nightT = 0; G.phase = 'night'; G.earn = 0; G.served = 0; G.lost = 0; G.spawnT = 1; G.rushLeft = 0; G.owner.carry = []; G.owner.queue = []; G.owner.cur = null;
      resetStations(); closeOverlay(); save(); checkGoal(); SDK.gameplayStart();
    };
    if (finished >= 2) SDK.ad('midgame', go); else go();
  }

  function showOffline(amount) {
    openOverlay('offline');
    ui.innerHTML = `<div class="card"><h2>${esc(tr('offline_title'))}</h2><p>${esc(tr('offline_body'))}</p>
      <div class="bigcoin">${coinImg()}${fmt(amount)}</div>
      <button class="big ad" data-act="off2">${esc(tr('offline_double'))} <em>${esc(tr('ad_tag'))}</em></button>
      <button class="big go" data-act="off1">${esc(tr('offline_take'))}</button></div>`;
    G.offAmount = amount;
  }
  function showSettings() {
    openOverlay('settings'); SDK.gameplayStop();
    ui.innerHTML = `<div class="card"><h2>${esc(tr('settings'))}</h2>
      <div class="opt"><span>${esc(tr('sound'))}</span><button class="tog" data-act="mute">${S.muted ? 'OFF' : 'ON'}</button></div>
      <div class="opt"><span>${esc(tr('lang'))}</span><button class="tog${lang === 'ko' ? ' sel' : ''}" data-act="ko">한국어</button><button class="tog${lang === 'en' ? ' sel' : ''}" data-act="en">English</button></div>
      <button class="small" data-act="reset">${esc(tr('reset'))}</button>
      <button class="big go" data-act="close">${esc(tr('shop_close'))}</button></div>`;
  }

  ui.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    SFX.unlock();
    const up = b.getAttribute('data-up');
    if (up) { const u = upgrades().find(x => x.id === up); if (u && buyUpgrade(u)) renderShop(); else SFX.nope(); return; }
    const a = b.getAttribute('data-act');
    if (a === 'close') { closeOverlay(); SFX.tap(); if (G.phase !== 'dawn') SDK.gameplayStart(); }
    else if (a === 'double') { b.disabled = true; rewarded(() => { S.coins += G.earn; G.doubled = true; SFX.buy(); save(); showDawn(); }); }
    else if (a === 'next') { nextNight(); }
    else if (a === 'off1' || a === 'off2') {
      const give = mult => { S.coins += G.offAmount * mult; SFX.buy(); save(); closeOverlay(); SDK.gameplayStart(); };
      if (a === 'off2') rewarded(() => give(2)); else give(1);
    }
    else if (a === 'mute') { S.muted = !S.muted; SFX.setMuted(S.muted); save(); showSettings(); }
    else if (a === 'ko' || a === 'en') { setLang(a); S.lang = a; save(); showSettings(); }
    else if (a === 'reset') {
      if (b.dataset.armed) { SDK.remove(SAVE_KEY); S = freshSave(); S.lang = lang; G.customers = []; resetStations(); G.owner.carry = []; G.owner.queue = []; G.owner.cur = null; G.nightT = 0; G.phase = 'night'; G.spawnT = 0.8; G.earn = 0; G.served = 0; G.lost = 0; G.gumihoForced = false; closeOverlay(); save(); SDK.gameplayStart(); }
      else { b.dataset.armed = '1'; b.textContent = tr('reset_confirm'); }
    }
  });

  // ---------- 그리기 도구 ----------
  function txt(s, x, y, size, col, align, maxW) {
    ctx.font = `${Math.round(size)}px ${FONT}`; ctx.fillStyle = col || '#fff6e6';
    ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle';
    if (maxW) { const w = ctx.measureText(s).width; if (w > maxW) { ctx.font = `${Math.round(size * maxW / w)}px ${FONT}`; } }
    ctx.fillText(s, x, y);
  }
  function outlined(s, x, y, size, col, align) {
    ctx.font = `${Math.round(size)}px ${FONT}`; ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = Math.max(3, size * 0.18); ctx.strokeStyle = 'rgba(40,14,8,0.85)'; ctx.lineJoin = 'round';
    ctx.strokeText(s, x, y); ctx.fillStyle = col; ctx.fillText(s, x, y);
  }
  function pill(x, y, w, h, fill) { ctx.fillStyle = fill; ART.rr(ctx, x, y, w, h, h / 2); ctx.fill(); }
  function hit(x, y, w, h, fn) { G.hits.push({ x, y, w, h, fn }); }
  function adTag(x, y) {
    pill(x - 24, y - 11, 48, 22, '#2b1b12');
    txt(tr('ad_tag'), x, y + 1, 15 * F, '#ffd37a');
  }

  // ---------- 그리기 ----------
  function draw() {
    const t = G.t;
    G.hits = [];
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#0a1230'; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.setTransform(scale * dpr, 0, 0, scale * dpr, offX * dpr, offY * dpr);
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
    ctx.drawImage(bg, 0, 0);

    // 손님 (뒤쪽 줄 먼저)
    const cs = G.customers.slice().sort((a, b) => a.y - b.y);
    for (const c of cs) {
      const sl = L.slots[c.slot];
      const walking = c.state === 'in' || c.state === 'out';
      const bob = walking ? -Math.abs(Math.sin(t * 11 + c.bobP)) * 10 : Math.sin(t * 2.2 + c.bobP) * 1.5;
      if (c.y < L.counterY - 20) { ctx.globalAlpha = 1; }
      ART.customer(ctx, c.type, c.x, c.y + bob, sl.s, c.mood, t + c.bobP);
    }
    // 카운터가 발을 가림
    const cyTop = L.counterY - 16;
    ctx.drawImage(bg, 0, cyTop, W, H - cyTop, 0, cyTop, W, H - cyTop);
    drawOwner(t);

    // 새벽 빛
    if (G.phase === 'dawn' || G.phase === 'closing') {
      const a = G.phase === 'dawn' ? 0.35 : Math.min(0.25, G.closeT / 40);
      const g = ctx.createLinearGradient(0, 0, 0, L.counterY);
      g.addColorStop(0, `rgba(255,140,120,${a * 0.4})`); g.addColorStop(1, `rgba(255,190,120,${a})`);
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, L.counterY);
    }

    drawStations(t);
    ART.drawCanopy(ctx, W, L, t);
    drawCustomerUI(t);
    drawQueue();

    // 날아가는 음식
    for (const f of G.flyers) {
      const p = Math.min(1, f.t / f.dur), x = f.x0 + (f.c.x - f.x0) * p, y = f.y0 + (f.y1 - f.y0) * p - Math.sin(p * Math.PI) * 80;
      ART.food(ctx, f.m, x, y, 1.1);
    }
    // 날아가는 동전
    const hudX = 52, hudY = L.top / 2;
    for (const k of G.coinsFly) {
      if (k.t < 0) continue;
      const p = k.t / k.dur, e = p * p;
      ART.coin(ctx, k.x0 + (hudX - k.x0) * e, k.y0 + (hudY - k.y0) * e - Math.sin(p * Math.PI) * 60, 11);
    }
    for (const f of G.fx) {
      const p = f.t / f.life; ctx.globalAlpha = 1 - p * p;
      outlined(f.text, f.x, f.y - p * 50, 30 * F, f.col);
      ctx.globalAlpha = 1;
    }

    drawHUD(t);
    drawTutorial(t);
    if (G.toast) {
      ctx.globalAlpha = Math.min(1, G.toast.t * 3);
      ctx.font = `${Math.round(20 * F)}px ${FONT}`;
      const w = Math.min(W - 40, ctx.measureText(G.toast.text).width + 50);
      pill(W / 2 - w / 2, L.top + 74 * F, w, 44 * F, 'rgba(20,10,30,0.88)');
      txt(G.toast.text, W / 2, L.top + 74 * F + 22 * F, 20 * F, '#fff6e6', 'center', w - 30);
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  function drawOwner(t) {
    const o = G.owner, s = portrait ? 1.15 : 1.05;
    const carrying = o.carry.length > 0;
    ART.owner(ctx, o.x, L.ownerY, s, o.face, t, o.walking, o.dir, carrying);
    hit(o.x - 40, L.ownerY - 165 * s, 80, 75 * s, () => dropCarry());
    if (carrying) {
      const ty = L.ownerY - 176 * s;
      ART.tray(ctx, o.x, ty + 14, 0.9 + o.carry.length * 0.12);
      o.carry.forEach((m, i) => ART.food(ctx, m, o.x + (i - (o.carry.length - 1) / 2) * 30, ty - 4 - (i % 2) * 4, 0.85));
    }
  }
  function drawQueue() {
    const o = G.owner, list = (o.cur ? [o.cur] : []).concat(o.queue);
    const seen = {};
    list.forEach((a, i) => {
      let x, y;
      if (a.k === 'st') { const si = MENUS.indexOf(a.m); x = L.stations[si] - L.sW * 0.36; y = L.sY - L.sH * 0.52; }
      else { const c = G.customers.find(q => q.id === a.id); if (!c) return; x = c.x - 52; y = c.y - 178 * L.slots[c.slot].s; }
      const key = Math.round(x) + ':' + Math.round(y); const k = seen[key] = (seen[key] || 0) + 1;
      x += (k - 1) * 26;
      ctx.fillStyle = i === 0 ? '#ffd37a' : 'rgba(255,211,122,0.75)'; ctx.beginPath(); ctx.arc(x, y, 14 * F, 0, Math.PI * 2); ctx.fill();
      txt(String(i + 1), x, y + 1, 17 * F, '#3a1a08');
    });
  }

  function drawStations(t) {
    for (let i = 0; i < 3; i++) {
      const m = MENUS[i], st = G.st[m], s = S.menus[m];
      let cx = L.stations[i]; const cy = L.sY, w = L.sW, h = L.sH;
      if (G.shake[m]) cx += Math.sin(G.shake[m] * 60) * 6;
      const state = { locked: !s.u, cooking: st.cook >= 0, flipped: st.phase === 1, stock: st.stock, batch: batch(m) };
      // 완성되면 빛
      if (s.u && st.stock > 0) {
        const a = 0.35 + Math.sin(t * 6) * 0.15;
        const g = ctx.createRadialGradient(cx, cy, 10, cx, cy, w * 0.6);
        g.addColorStop(0, `rgba(255,210,110,${a})`); g.addColorStop(1, 'rgba(255,210,110,0)');
        ctx.fillStyle = g; ctx.fillRect(cx - w * 0.6, cy - w * 0.6, w * 1.2, w * 1.2);
      }
      ART.station(ctx, m, cx, cy, w, h, state, t + i);
      // 이름표
      const labY = cy + h * 0.5 + 6;
      if (!s.u) {
        const cost = M(m).unlockCost, ok = S.coins >= cost;
        pill(cx - 100, labY - 18, 200, 36, ok ? '#ff9a3c' : 'rgba(30,18,30,0.8)');
        txt(mName(m), cx - 30, labY + 1, 19 * F * 0.85, ok ? '#3a1a08' : '#e9d7a6', 'center', 100);
        ART.coin(ctx, cx + 32, labY, 10);
        txt(fmt(cost), cx + 46, labY + 1, 20 * F * 0.85, ok ? '#3a1a08' : '#fff6e6', 'left');
        if (ok) { ctx.globalAlpha = 0.5 + Math.sin(t * 5) * 0.5; ART.sparkle(ctx, cx + 92, labY - 20, 9); ctx.globalAlpha = 1; }
      } else {
        pill(cx - 74, labY - 16, 148, 32, 'rgba(40,20,14,0.7)');
        txt(mName(m) + '  ' + price(m), cx - 8, labY + 1, 19 * F * 0.85, '#fff6e6', 'center', 118);
        ART.coin(ctx, cx + 60, labY, 9);
      }
      // 조리 진행 / 남은 개수 / 뒤집기
      const bx = cx + w * 0.36, by = cy - h * 0.34;
      if (s.u && st.cook >= 0 && !st.flipNeed) {
        const p = st.cook / cookTime(m);
        ctx.fillStyle = 'rgba(20,10,20,0.75)'; ctx.beginPath(); ctx.arc(bx, by, 20, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#ffd37a'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(bx, by, 14, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2); ctx.stroke();
      }
      if (s.u && st.stock > 0) {
        pill(bx - 28, by - 18, 56, 36, '#ffd37a');
        txt('×' + st.stock, bx, by + 1, 24 * F * 0.85, '#3a1a08');
      }
      if (st.flipNeed) {
        const yy = cy - h * 0.55 - Math.abs(Math.sin(t * 6)) * 10;
        ctx.strokeStyle = '#ffd37a'; ctx.lineWidth = 6; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(cx, yy + 14, 22, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
        ctx.fillStyle = '#ffd37a'; ctx.beginPath(); ctx.moveTo(cx + 24, yy + 2); ctx.lineTo(cx + 26, yy + 18); ctx.lineTo(cx + 12, yy + 10); ctx.closePath(); ctx.fill();
        ctx.lineCap = 'butt';
      }
      if (s.h) { // 알바생 모자
        const hx = cx - w * 0.38, hy = cy - h * 0.36;
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(hx - 8, hy, 8, 0, 7); ctx.arc(hx, hy - 6, 10, 0, 7); ctx.arc(hx + 8, hy, 8, 0, 7); ctx.fill();
        ctx.fillRect(hx - 10, hy, 20, 12);
        if (st.cook >= 0 || st.stock > 0) { ctx.globalAlpha = 0.6 + Math.sin(t * 8) * 0.4; ART.sparkle(ctx, hx + 18, hy - 12, 6); ctx.globalAlpha = 1; }
      }
      hit(cx - w / 2, cy - h / 2 - 20, w, h + 50, () => tapStation(m));
    }
  }

  function drawCustomerUI(t) {
    for (const c of G.customers) {
      if (c.state !== 'wait' && c.state !== 'in') continue;
      const s = L.slots[c.slot].s, topY = c.y - 165 * s;
      // 말풍선
      const n = c.items.length, bw = 30 + n * 52, bh = 60;
      const by = topY - 14;
      ctx.save(); ctx.translate(c.x, by); ctx.scale(Math.max(0.85, s) * (portrait ? 1.05 : 1), Math.max(0.85, s) * (portrait ? 1.05 : 1));
      ART.bubble(ctx, 0, 0, bw, bh);
      c.items.forEach((it, i) => {
        const ix = -bw / 2 + 41 + i * 52;
        ctx.globalAlpha = it.done ? 0.3 : 1;
        ART.food(ctx, it.m, ix, -bh / 2 + 2, 0.95);
        ctx.globalAlpha = 1;
        if (it.done) { ctx.strokeStyle = '#2fae5f'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(ix - 10, -bh / 2); ctx.lineTo(ix - 2, -bh / 2 + 9); ctx.lineTo(ix + 13, -bh / 2 - 10); ctx.stroke(); ctx.lineCap = 'butt'; }
      });
      if (c.pay > 1) { txt('×' + c.pay, bw / 2 + 4, -bh - 2, 22, '#ffd37a'); }
      // 인내심
      if (c.state === 'wait') {
        const r = c.pat / c.maxPat;
        pill(-bw / 2 + 8, 8, bw - 16, 10, 'rgba(0,0,0,0.45)');
        if (r > 0) pill(-bw / 2 + 8, 8, Math.max(10, (bw - 16) * r), 10, r > 0.5 ? '#5fd37a' : r > 0.25 ? '#ffb03c' : '#ff5a4a');
      }
      ctx.restore();
      if (c.state === 'wait') { const hw = 70 * Math.max(0.9, s); hit(c.x - hw, by - 80, hw * 2, c.y - by + 70, () => tapCustomer(c)); }
      // 붙잡기 (광고)
      if (c.type === 'gumiho' && c.state === 'wait' && S.night >= 2 && !c.held && c.pat / c.maxPat < 0.4 && c.pat > 0) {
        const hw = 170 * F, hh = 46 * F, hx = c.x - hw / 2, hy = c.y - 40 * s - hh;
        pill(hx, hy, hw, hh, '#ff9a3c');
        txt(tr('hold'), hx + hw * 0.38, hy + hh / 2 + 1, 20 * F, '#3a1a08', 'center', hw * 0.6);
        adTag(hx + hw - 32 * F, hy + hh / 2);
        hit(hx, hy, hw, hh, () => rewarded(() => { c.held = true; c.pat = c.maxPat; SFX.happy(); }));
      }
    }
  }

  function drawHUD(t) {
    // 위 띠
    ctx.fillStyle = 'rgba(12,8,24,0.72)'; ctx.fillRect(0, 0, W, L.top);
    // 돈
    const pz = 1 + Math.max(0, G.hudPulse) * 0.8;
    ctx.save(); ctx.translate(52, L.top / 2); ctx.scale(pz, pz); ART.coin(ctx, 0, 0, 18 * F); ctx.restore();
    outlined(fmt(S.coins), 80 + 6 * F, L.top / 2 + 1, 32 * F, '#ffe27a', 'left');
    // 밤 진행 막대
    const nx = portrait ? 330 : W / 2 - 150, nw = portrait ? 230 : 300, ny = L.top / 2;
    txt(G.phase === 'night' ? tr('night', { n: S.night }) : G.phase === 'closing' ? tr('closing') : tr('dawn'), nx + nw / 2, ny - 12 * F, 19 * F, '#fff6e6');
    pill(nx, ny + 8 * F, nw, 12 * F, 'rgba(255,255,255,0.15)');
    const p = Math.min(1, G.nightT / B.nightLength);
    pill(nx, ny + 8 * F, Math.max(12 * F, nw * p), 12 * F, '#ff9a3c');
    ctx.fillStyle = '#fff1c9'; ctx.beginPath(); ctx.arc(nx + nw * p, ny + 14 * F, 9 * F, 0, Math.PI * 2); ctx.fill();
    // 소리, 설정
    const gx = W - 40 * F, sx = W - 100 * F;
    ART.iconSound(ctx, sx, L.top / 2, !S.muted);
    hit(sx - 30, 0, 60, L.top, () => { S.muted = !S.muted; SFX.setMuted(S.muted); save(); });
    ART.iconGear(ctx, gx, L.top / 2);
    hit(gx - 30, 0, 60, L.top, () => showSettings());
    // PC 키 안내
    if (!portrait && !G.usedTouch && S.night <= 2 && S.tut >= 1) txt(tr('keys_help'), W - 24, L.top + 20, 16, 'rgba(255,246,230,0.75)', 'right');
    // 돈 2배 중
    if (G.boostT > 0) {
      const bx = portrait ? W / 2 : W / 2 + 190, by2 = L.top + 20;
      const bt = Math.ceil(G.boostT), label = `${tr('tipjar_on')} ${Math.floor(bt / 60)}:${String(bt % 60).padStart(2, '0')}`;
      pill(bx - 95 * F, by2, 190 * F, 34 * F, '#ffd37a'); txt(label, bx, by2 + 17 * F, 18 * F, '#3a1a08');
    }

    // 목표
    if (S.tut >= 3) {
      const gi = goalInfo(), g = L.goal;
      const gh = 56 * F, pop = G.goalPop > 0 ? 1 + Math.sin(Math.min(1, G.goalPop) * Math.PI) * 0.06 : 1;
      ctx.save(); ctx.translate(g.x, g.y); ctx.scale(pop, pop);
      ctx.fillStyle = 'rgba(20,10,30,0.78)'; ART.rr(ctx, 0, 0, g.w, gh, 14); ctx.fill();
      if (G.goalPop > 0) { ctx.strokeStyle = '#ffd37a'; ctx.lineWidth = 3; ART.rr(ctx, 0, 0, g.w, gh, 14); ctx.stroke(); }
      pill(12, 10 * F, 64 * F, 22 * F, '#ff9a3c'); txt(tr('goal'), 12 + 32 * F, 21 * F + 1, 15 * F, '#3a1a08');
      txt(gi.text, 24 + 64 * F, 21 * F + 1, 18 * F, '#fff6e6', 'left', g.w - 40 - 64 * F);
      if (!gi.last) {
        pill(12, 40 * F, g.w - 24, 8 * F, 'rgba(255,255,255,0.15)');
        pill(12, 40 * F, Math.max(8 * F, (g.w - 24) * Math.min(1, gi.p)), 8 * F, gi.p >= 1 ? '#5fd37a' : '#ffd37a');
      }
      ctx.restore();
    }

    if (G.phase === 'dawn') return;
    // 추천 업그레이드 버튼
    const u = recommended();
    if (u && (S.tut >= 1)) {
      const r = L.rec, ok = S.coins >= u.cost;
      const pul = ok ? 1 + Math.sin(t * 6) * 0.03 : 1;
      ctx.save(); ctx.translate(r.x, r.y); ctx.scale(pul, pul);
      if (ok) { ctx.shadowColor = '#ffb347'; ctx.shadowBlur = 24; }
      ctx.fillStyle = ok ? '#ff9a3c' : '#4a3040'; ART.rr(ctx, -r.w / 2, -r.h / 2, r.w, r.h, 18); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = ok ? '#ffbb6a' : '#5b3b4d'; ART.rr(ctx, -r.w / 2 + 6, -r.h / 2 + 5, r.w - 12, r.h * 0.42, 14); ctx.fill();
      const ic = u.m ? u.m : null;
      if (ic) ART.food(ctx, ic, -r.w / 2 + 44, 2, portrait ? 1.3 : 1);
      else { ctx.drawImage(iconImgs[u.kind] || iconImgs.seat, -r.w / 2 + 14, -r.h / 2 + 4, r.h - 8, r.h - 8); }
      txt(u.label, -r.w / 2 + 84 * (portrait ? 1.2 : 1), 1, 24 * F, ok ? '#3a1a08' : '#e6cfd6', 'left', r.w - 250 * (portrait ? 1.2 : 1));
      pill(r.w / 2 - 140 * (portrait ? 1.25 : 1), -20 * F, 128 * (portrait ? 1.25 : 1), 40 * F, ok ? '#3a1a08' : 'rgba(0,0,0,0.35)');
      ART.coin(ctx, r.w / 2 - 116 * (portrait ? 1.25 : 1), 0, 12 * F);
      txt(fmt(u.cost), r.w / 2 - 96 * (portrait ? 1.25 : 1), 1, 22 * F, '#ffe27a', 'left');
      ctx.restore();
      hit(r.x - r.w / 2, r.y - r.h / 2, r.w, r.h, () => buyUpgrade(recommended()));
    }
    // 가게 키우기 버튼
    if (S.tut >= 3) {
      const r = L.shop;
      ctx.fillStyle = '#c8322c'; ART.rr(ctx, r.x - r.w / 2, r.y - r.h / 2, r.w, r.h, 18); ctx.fill();
      ctx.fillStyle = '#e24a3a'; ART.rr(ctx, r.x - r.w / 2 + 6, r.y - r.h / 2 + 5, r.w - 12, r.h * 0.42, 14); ctx.fill();
      txt(tr('shop'), r.x, r.y + 1, 24 * F, '#fff6e6', 'center', r.w - 30);
      hit(r.x - r.w / 2, r.y - r.h / 2, r.w, r.h, () => { SFX.tap(); openShop(); });
    }
    // 팁 항아리
    if (S.tut >= 4 && G.phase === 'night') {
      const j = L.jar;
      ART.jar(ctx, j.x, j.y - 20, portrait ? 1.3 : 1, t, G.boostT > 0);
      if (G.boostT <= 0) adTag(j.x, j.y - 6);
      hit(j.x - 50, j.y - 100, 100, 100, () => { if (G.boostT > 0) return; rewarded(() => { G.boostT = B.tipJarSeconds; SFX.buy(); }); });
    }
    // 손님 부르기
    const busy = G.customers.some(c => c.state === 'wait' || c.state === 'in');
    if (S.tut >= 4 && G.phase === 'night' && !busy && G.rushLeft <= 0 && G.nightT > 3) {
      const r = L.rush;
      ctx.fillStyle = 'rgba(20,10,30,0.82)'; ART.rr(ctx, r.x - r.w / 2, r.y - r.h / 2, r.w, r.h, r.h / 2); ctx.fill();
      ctx.strokeStyle = '#ffd37a'; ctx.lineWidth = 3; ART.rr(ctx, r.x - r.w / 2, r.y - r.h / 2, r.w, r.h, r.h / 2); ctx.stroke();
      txt(tr('rush') + ' ×' + B.rushCount, r.x - 24 * F, r.y + 1, 22 * F, '#ffe27a', 'center', r.w - 110);
      adTag(r.x + r.w / 2 - 44 * F, r.y);
      hit(r.x - r.w / 2, r.y - r.h / 2, r.w, r.h, () => rewarded(() => { G.rushLeft = B.rushCount; G.rushT = 0; }));
    }
  }

  function drawTutorial(t) {
    if (G.overlay) return;
    let hx = null, hy = null;
    const o = G.owner;
    const guide = () => {
      const c = G.customers.find(q => q.state === 'wait' && o.carry.some(m => custNeeds(q, m)));
      if (c) { hx = c.x; hy = c.y - 40; return; }
      if (o.cur || o.queue.length) return;
      if (G.customers.some(q => q.state === 'wait')) { hx = L.stations[0]; hy = L.sY - 10; }
    };
    if (S.tut === 0) guide();
    else if (S.tut === 1) {
      const c0 = costP('tteok');
      if (S.coins >= c0) { S.tut = 2; }
      else if (G.served < 2) guide();
    }
    if (S.tut === 2) { hx = L.rec.x - L.rec.w * 0.15; hy = L.rec.y - 4; }
    // 처음 뒤집기
    if (hx == null && G.st.hotteok.flipNeed && !G.flipHinted && !S.menus.hotteok.h) { hx = L.stations[2]; hy = L.sY - 10; }
    if (hx != null) ART.hand(ctx, hx + 10, hy + 20, t, portrait ? 1.4 : 1.2);
  }

  // ---------- 입력 ----------
  function toLogical(e) { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left - offX) / scale, y: (e.clientY - r.top - offY) / scale }; }
  cv.addEventListener('pointerdown', e => {
    e.preventDefault();
    SFX.unlock();
    if (e.pointerType === 'touch') G.usedTouch = true;
    if (G.overlay || G.adPause) return;
    const p = toLogical(e);
    for (let i = G.hits.length - 1; i >= 0; i--) {
      const h = G.hits[i];
      if (p.x >= h.x && p.x <= h.x + h.w && p.y >= h.y && p.y <= h.y + h.h) {
        h.fn(); return;
      }
    }
  });
  const keyDir = k => (k === 'arrowleft' || k === 'a') ? 'l' : (k === 'arrowright' || k === 'd') ? 'r' : null;
  window.addEventListener('keyup', e => { const d = keyDir(e.key.toLowerCase()); if (d) G.keys[d] = false; });
  window.addEventListener('blur', () => { G.keys.l = G.keys.r = false; });
  window.addEventListener('keydown', e => {
    if (e.key === ' ' || e.key.startsWith('Arrow')) e.preventDefault();
    SFX.unlock();
    const k = e.key.toLowerCase(), d = keyDir(k);
    if (G.overlay || G.adPause) { G.keys.l = G.keys.r = false; return; }
    if (d) { G.keys[d] = true; G.usedKeys = true; return; }
    if (e.repeat) return;
    if (k === '1' || k === '2' || k === '3') tapStation(MENUS[+k - 1]);
    else if (k === ' ' || k === 'enter' || k === 'arrowup' || k === 'arrowdown' || k === 'w' || k === 'e') { G.usedKeys = true; interact(); }
    else if (k === 'u') buyUpgrade(recommended());
    else if (k === 'x' || k === 'q') dropCarry();
    else if (k === 's' && S.tut >= 3) openShop();
    else if (k === 'm') { S.muted = !S.muted; SFX.setMuted(S.muted); save(); }
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
  window.addEventListener('pagehide', save);
  window.addEventListener('resize', resize);
  document.addEventListener('contextmenu', e => e.preventDefault());

  // ---------- 반복 ----------
  let last = performance.now(), saveT = 0, shopT = 0;
  function frame(now) {
    let dt = (now - last) / 1000; last = now;
    if (dt > 0.1) dt = 0.1;
    G.t += dt;
    const running = !G.adPause && !G.overlay;
    if (running) {
      updateSpawns(dt); updateStations(dt); updateOwner(dt); updateCustomers(dt); updateNight(dt);
      checkGoal();
    }
    updateFx(running ? dt : dt * 0.5);
    if (G.overlay === 'shop') { shopT += dt; if (shopT > 0.4) { shopT = 0; const el = document.getElementById('shopCoins'); if (el && el.textContent !== fmt(S.coins)) renderShop(); } }
    saveT += dt; if (saveT > 5) { saveT = 0; save(); }
    if (!window.__noDraw) draw();
    requestAnimationFrame(frame);
  }

  // ---------- 시작 ----------
  const iconImgs = {};
  async function boot() {
    SDK.loadingStart();
    resize();
    await SDK.init();
    load();
    const l = S.lang || ((SDK.locale || navigator.language || 'en').toLowerCase().startsWith('ko') ? 'ko' : 'en');
    setLang(l);
    SFX.muted = !!S.muted;
    try { await Promise.race([document.fonts.load('24px Jua'), new Promise(r => setTimeout(r, 1500))]); } catch (e) {}
    makeIcons();
    for (const k of ['seat', 'walk', 'tray']) { iconImgs[k] = new Image(); iconImgs[k].src = icons[k]; }
    G.owner.x = L.stations[0];
    // 다시 왔을 때 보상
    const away = (Date.now() - (S.last || Date.now())) / 1000;
    if (away > 60 && MENUS.some(m => S.menus[m].h)) {
      const amt = Math.floor(offlineRate() * Math.min(away, B.offlineMaxSeconds));
      if (amt > 0) showOffline(amt);
    }
    if (S.tut > 0 && S.tut < 4) S.tut = Math.max(1, Math.min(S.tut, 2));
    G.spawnT = S.tut === 0 ? 0.8 : 1;
    checkGoal();
    const ld = document.getElementById('loading'); if (ld) ld.remove();
    SDK.loadingStop();
    if (!G.overlay) SDK.gameplayStart();
    last = performance.now();
    requestAnimationFrame(frame);
  }
  window.__mss = { G, S: () => S, L: () => L, tapStation, tapCustomer, enqueue, buyUpgrade, recommended, upgrades, openShop, get W() { return W; }, get H() { return H; } };
  boot();
})();

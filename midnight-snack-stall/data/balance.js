// 숫자 표 (Balance table)
// 코드를 건드리지 않고 여기 값만 바꿔서 게임 균형을 맞춰요.
window.BALANCE = {
  // 메뉴: cook=굽는 시간(초), batch=한 번에 만드는 수, flip=중간에 뒤집기
  menus: {
    tteok:   { price: 6, cook: 1.5, batch: 1, flip: false },
    eomuk:   { price: 7, cook: 2.6, batch: 5, flip: false, self: true },
    sikhye:  { price: 4, cook: 0.7, batch: 1, flip: false, pour: true }, // 찬 음료: 항아리에서 바로 따라요
    hotteok: { price: 10, cook: 1.2, batch: 2, flip: true, burn: true, dough: true } // 철판에 굽는 호떡만 타요 (떡볶이는 큰 판에서 계속 데워져서 안 타요)
  },
  // 재료: 손님이 말풍선으로 주문해요. menu=넣을 수 있는 메뉴, price=더 받는 값
  tops: {
    cheese: { menu: 'tteok', price: 3 },
    egg:    { menu: 'tteok', price: 3 },
    seed:   { menu: 'hotteok', price: 4 }
  },
  // 장사 준비: time=준비 시간(초), 떡볶이 한 판=panServings그릇(최대 maxPans판), 어묵 꼬치 최대 skewerMax, 호떡 반죽 최대 doughMax(반죽 하나=한 번 굽기), doughMake=장사 중 반죽 새로 만드는 시간
  prep: { time: 25, panServings: 8, perfectBonus: 2, panPerfectTime: 9, maxPans: 1, skewerMax: 10, doughMax: 6, doughMake: 1.4 }, // 사각 판 한 판 = 8그릇, 9초 안에 끝내면 +2
  burnTime: 8,           // 다 익은 호떡을 이 시간(초) 넘게 두면 타요
  badPay: 0.5,           // 주문과 다른 걸 주면 이만큼만 받아요
  // 손님: pay=값 배수, patience=기다리는 시간(초), items=주문 수, eat=먹는 시간
  customers: {
    dokkaebi: { pay: 1, patience: 24, items: 1, eat: 2.2 },
    egg:      { pay: 1, patience: 28, items: 2, eat: 2.6 },
    gumiho:   { pay: 3, patience: 12, items: 1, eat: 1.6 }
  },
  tipPerHeart: 2,        // 하트 하나 남을 때마다 팁
  comboWindow: 3.0,      // 이 시간 안에 다음 일을 하면 콤보
  comboBonus: 1,         // 콤보 한 단계마다 동전 +1
  comboMax: 4,           // 콤보 덤은 한 번에 최대 +4
  waitSpots: 2,          // 자리가 없을 때 서서 기다리는 손님 수
  owner: { speed: 480, tray: 2, actPause: 0.12, clearTime: 0.25, queueMax: 6 },
  extraTime: 15,         // 광고 보고 늘리는 시간(초)

  // 스테이지: time=제한 시간, seats=자리 수, count=손님 수, gap=손님 오는 간격(초),
  // mix=손님 종류 비율, goals=별 1·2·3개 목표 동전, intro=새로 나오는 것
  stages: [
    { time: 60, seats: 3, menus: ['tteok'], mix: { dokkaebi: 1 }, count: 7, gap: [4.5, 6], goals: [35, 55, 80], intro: 'intro1', easy: true },
    { time: 70, seats: 3, menus: ['tteok', 'eomuk'], mix: { dokkaebi: 3, egg: 1 }, count: 10, gap: [3.6, 5], goals: [70, 105, 140], intro: 'intro2' },
    { time: 75, seats: 4, menus: ['tteok', 'eomuk'], tops: ['cheese'], topChance: 0.5, mix: { dokkaebi: 3, egg: 2 }, count: 13, gap: [3.2, 4.4], goals: [90, 135, 180], intro: 'intro3' },
    { time: 80, seats: 4, menus: ['tteok', 'eomuk', 'sikhye'], tops: ['cheese'], topChance: 0.4, mix: { dokkaebi: 4, egg: 2, gumiho: 1 }, count: 15, gap: [3, 4.2], goals: [120, 170, 230], intro: 'intro4' },
    { time: 85, seats: 4, menus: ['tteok', 'eomuk', 'sikhye', 'hotteok'], tops: ['cheese'], topChance: 0.4, mix: { dokkaebi: 3, egg: 2, gumiho: 1 }, count: 16, gap: [3, 4], goals: [140, 210, 290], intro: 'intro5' },
    { time: 90, seats: 5, menus: ['tteok', 'eomuk', 'sikhye', 'hotteok'], tops: ['cheese', 'egg'], topChance: 0.55, mix: { dokkaebi: 3, egg: 3, gumiho: 1 }, count: 19, gap: [2.6, 3.6], goals: [170, 260, 360], intro: 'intro6' },
    { time: 90, seats: 5, menus: ['tteok', 'eomuk', 'sikhye', 'hotteok'], tops: ['cheese', 'egg', 'seed'], topChance: 0.6, mix: { dokkaebi: 2, egg: 3, gumiho: 2 }, count: 20, gap: [2.5, 3.4], goals: [200, 290, 400], intro: 'intro7' },
    { time: 100, seats: 5, menus: ['tteok', 'eomuk', 'sikhye', 'hotteok'], tops: ['cheese', 'egg', 'seed'], topChance: 0.6, mix: { dokkaebi: 3, egg: 3, gumiho: 2 }, count: 22, gap: [2.3, 3.2], goals: [230, 340, 480], intro: 'intro8' }
  ],

  // 코인 업그레이드: costs=단계별 값
  upgrades: {
    fast:   { costs: [60, 150, 320], mult: 0.85 },     // 모든 조리 빨리
    more:   { costs: [120, 300], add: 1 },              // 한 번에 하나 더
    shoes:  { costs: [50, 130, 280], mult: 1.15 },     // 사장님 빨리 걷기
    tray:   { costs: [90, 260], add: 1 },               // 쟁반 하나 더
    cushion:{ costs: [70, 180, 360], mult: 1.15 }      // 손님 인내심
  },

  // 별로 꾸미기: 칸마다 별 cost개로 열고, 3가지 디자인 중 골라요. 연 칸마다 팁 +bonus
  deco: {
    tent:    { cost: 2, bonus: 1 },
    lantern: { cost: 3, bonus: 1 },
    counter: { cost: 4, bonus: 1 },
    sign:    { cost: 5, bonus: 2 }
  }
};

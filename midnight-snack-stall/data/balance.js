// 숫자 표 (Balance table)
// 코드를 건드리지 않고 여기 값만 바꿔서 게임 균형을 맞춰요.
// Change only the values here to tune the game.
window.BALANCE = {
  nightLength: 150,          // 하룻밤 길이(초) / seconds per night
  closingGrace: 20,          // 영업 끝난 뒤 남은 손님 기다리는 시간(초)
  startSeats: 3,
  seatCosts: [120, 400, 1000], // 의자 4·5·6번째 값
  spawnBase: 3.0,            // 손님 오는 간격(초), 의자 3개 기준
  spawnJitter: 0.35,
  spawnNightBoost: 0.08,     // 밤이 지날수록 손님이 조금씩 더 자주 와요
  happyTipRatio: 0.5,        // 인내심이 이만큼 남으면 팁
  tipRate: 0.2,
  tipJarSeconds: 120,        // 팁 항아리 보상: 번 돈 2배 시간
  rushCount: 10,
  offlineMaxSeconds: 7200,   // 안 쓰는 시간 보상 최대 2시간
  offlineRate: 0.35,         // 알바생 효율(자리 비웠을 때)
  helperServeDelay: 0.55,
  helperCookDelay: 0.35,

  // 주인 (직접 걸어 다니며 굽고 내주기)
  owner: {
    speed: 470,               // 걷는 속도 (화면 점/초)
    speedMult: 1.12, speedMax: 6, speedCost: 50, speedGrowth: 1.8,
    tray: 2, trayMax: 4, trayCosts: [140, 480], // 한 번에 드는 개수와 쟁반 키우기 값
    actPause: 0.12,           // 굽기·집기·내주기 한 번에 걸리는 시간(초)
    queueMax: 6               // 미리 눌러 둘 수 있는 일 수
  },

  menus: {
    tteok: {
      unlockCost: 0, price: 5, priceInc: 3, cook: 1.5, batch: 1, flip: false,
      priceCost: 15, priceGrowth: 1.55,
      speedCost: 40, speedGrowth: 1.7, speedMult: 0.88, speedMax: 8,
      batchCost: 90, batchGrowth: 2.3, batchMax: 4,
      helperCost: 300
    },
    eomuk: {
      unlockCost: 100, price: 8, priceInc: 4, cook: 3.0, batch: 3, flip: false,
      priceCost: 60, priceGrowth: 1.55,
      speedCost: 110, speedGrowth: 1.7, speedMult: 0.88, speedMax: 8,
      batchCost: 220, batchGrowth: 2.3, batchMax: 4,
      helperCost: 650
    },
    hotteok: {
      unlockCost: 250, price: 15, priceInc: 6, cook: 1.2, batch: 2, flip: true,
      priceCost: 150, priceGrowth: 1.55,
      speedCost: 260, speedGrowth: 1.7, speedMult: 0.88, speedMax: 8,
      batchCost: 450, batchGrowth: 2.3, batchMax: 4,
      helperCost: 1200
    }
  },

  customers: {
    dokkaebi: { pay: 1, patience: 18, items: 1, weight: 70 },
    egg:      { pay: 1, patience: 22, items: 2, weight: 26 },
    gumiho:   { pay: 5, patience: 9, items: 1, weight: 6 }
  },

  goals: [
    { type: 'unlock', menu: 'eomuk' },
    { type: 'unlock', menu: 'hotteok' },
    { type: 'helper' },
    { type: 'seats', n: 4 },
    { type: 'night', n: 5 },
    { type: 'bank', n: 5000 }
  ]
};

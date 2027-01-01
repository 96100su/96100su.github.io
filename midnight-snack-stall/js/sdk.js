// CrazyGames SDK 감싸기 (SDK wrapper)
// CrazyGames 안에서는 진짜 SDK를 쓰고, 그 밖(폰 미리보기 등)에서는 조용히 대신해요.
(function () {
  const S = {
    ready: false, env: 'none', locale: null,
    onPause: null, onResume: null,
    _playing: false
  };
  const sdk = () => (window.CrazyGames && window.CrazyGames.SDK) || null;

  S.init = function () {
    return new Promise(resolve => {
      let done = false;
      const finish = () => { if (!done) { done = true; resolve(); } };
      setTimeout(finish, 2500); // 늦어도 게임은 시작
      // CrazyGames(또는 내 컴퓨터 테스트)에서만 SDK를 불러와요
      const h = location.hostname;
      if (!/crazygames/i.test(h) && h !== 'localhost' && h !== '127.0.0.1') { finish(); return; }
      const sc = document.createElement('script');
      sc.src = 'https://sdk.crazygames.com/crazygames-sdk-v3.js';
      sc.onload = async () => {
        try {
          await sdk().init();
          S.env = sdk().environment;
          S.ready = S.env === 'crazygames' || S.env === 'local';
          try { S.locale = sdk().user.systemInfo.locale || null; } catch (e) {}
        } catch (e) { S.ready = false; }
        finish();
      };
      sc.onerror = finish;
      document.head.appendChild(sc);
    });
  };

  S.loadingStart = () => { try { S.ready && sdk().game.loadingStart(); } catch (e) {} };
  S.loadingStop = () => { try { S.ready && sdk().game.loadingStop(); } catch (e) {} };
  S.gameplayStart = () => {
    if (S._playing) return; S._playing = true;
    try { S.ready && sdk().game.gameplayStart(); } catch (e) {}
  };
  S.gameplayStop = () => {
    if (!S._playing) return; S._playing = false;
    try { S.ready && sdk().game.gameplayStop(); } catch (e) {}
  };

  // kind: 'rewarded' | 'midgame'. cb(ok)
  S.ad = function (kind, cb) {
    if (!S.ready || S.env !== 'crazygames') {
      // 시제품: 광고 대신 바로 보상 (midgame은 그냥 지나감)
      if (kind === 'rewarded') { S.onFake && S.onFake(); setTimeout(() => cb(true), 700); }
      else cb(true);
      return;
    }
    let started = false;
    try {
      sdk().ad.requestAd(kind, {
        adStarted: () => { started = true; S.onPause && S.onPause(); },
        adFinished: () => { S.onResume && S.onResume(); cb(true); },
        adError: () => { if (started) S.onResume && S.onResume(); cb(kind === 'midgame'); }
      });
    } catch (e) { cb(kind === 'midgame'); }
  };

  // 저장: SDK Data 모듈, 없으면 브라우저 저장소
  S.save = function (key, str) {
    try { if (S.ready) { sdk().data.setItem(key, str); return; } } catch (e) {}
    try { localStorage.setItem(key, str); } catch (e) {}
  };
  S.load = function (key) {
    try { if (S.ready) { const v = sdk().data.getItem(key); if (v != null) return v; } } catch (e) {}
    try { return localStorage.getItem(key); } catch (e) { return null; }
  };
  S.remove = function (key) {
    try { if (S.ready) sdk().data.removeItem(key); } catch (e) {}
    try { localStorage.removeItem(key); } catch (e) {}
  };

  window.SDK = S;
})();

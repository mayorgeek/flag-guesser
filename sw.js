const CACHE_NAME = flagguesser-v1;
const ASSETS = [
  /,
  /index.html,
  /src/css/styles.css,
  /src/js/main.js,
  /src/js/game.js,
  /src/js/chat.js,
  /src/js/wallet.js,
  /src/js/leaderboard.js,
  /src/js/audio.js,
  /src/js/flags.js,
  /assets/flags/placeholder.svg,
  /assets/flags/US.svg,
  /assets/flags/GB.svg,
  /assets/flags/CA.svg,
  /assets/flags/JP.svg,
  /assets/flags/IN.svg,
  /assets/flags/BR.svg,
  /assets/flags/FR.svg,
  /assets/flags/DE.svg,
  /assets/flags/NG.svg,
  /assets/flags/ZA.svg
];
self.addEventListener(install, (e)=>{
  e.waitUntil(caches.open(CACHE_NAME).then(cache=>cache.addAll(ASSETS)));
});
self.addEventListener(activate, (e)=>{
  e.waitUntil(caches.keys().then(keys=>Promise.all(keys.map(k=>k===CACHE_NAME?null:caches.delete(k)))));
});
self.addEventListener(fetch, (e)=>{
  const url = new URL(e.request.url);
  if(url.origin === location.origin){
    e.respondWith(caches.match(e.request).then(res=> res || fetch(e.request)));
  }
});

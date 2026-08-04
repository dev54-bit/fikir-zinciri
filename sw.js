/* Fikir Zinciri — çevrimdışı çalışma.
   Notlar localStorage'da, yani burada sadece uygulamanın kendisi önbelleğe alınıyor.
   Strateji: önce önbellekten ver (anında açılsın), arka planda tazele. */

const SURUM = "fikir-zinciri-v1";
const KABUK = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-180.png"
];

self.addEventListener("install", e=>{
  e.waitUntil(
    caches.open(SURUM)
      // tek bir dosya 404 olursa addAll tamamen çöker; tek tek ekliyoruz
      .then(c => Promise.all(KABUK.map(u => c.add(u).catch(()=>{}))))
      .then(()=> self.skipWaiting())
  );
});

self.addEventListener("activate", e=>{
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== SURUM).map(k => caches.delete(k))))
      .then(()=> self.clients.claim())
  );
});

self.addEventListener("fetch", e=>{
  const istek = e.request;
  if(istek.method !== "GET") return;

  // Sayfa açılışları: ağ önce, olmazsa önbellekteki uygulama
  if(istek.mode === "navigate"){
    e.respondWith(
      fetch(istek)
        .then(y=>{
          const kopya = y.clone();
          caches.open(SURUM).then(c=>c.put("./index.html", kopya)).catch(()=>{});
          return y;
        })
        .catch(()=> caches.match("./index.html").then(y=> y || caches.match("./")))
    );
    return;
  }

  // Diğer dosyalar: önbellekten ver, arka planda güncelle
  e.respondWith(
    caches.match(istek).then(onbellek=>{
      const ag = fetch(istek).then(y=>{
        if(y && y.status === 200 && y.type === "basic"){
          const kopya = y.clone();
          caches.open(SURUM).then(c=>c.put(istek, kopya)).catch(()=>{});
        }
        return y;
      }).catch(()=> onbellek);
      return onbellek || ag;
    })
  );
});

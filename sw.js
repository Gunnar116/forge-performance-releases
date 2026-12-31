// The build substitutes a content hash and the complete asset manifest.
// Installation is transactional: a failed download leaves the old worker live.
const cacheName = 'forge-web-app-2407914bb937756bcb6ecd25';
const manifest = {"forge-2a1d7e76e0d04c6b.js":"2a1d7e76e0d04c6b066c91e8f4be1e2e3163bb90156304a46c8a8be2ecb37d79","forge-4d4eee918b21aea4.css":"4d4eee918b21aea4036f8e07c9aa35789301a20751dfebeccce012cf7ec9f5a7","index.html":"5c452778f144e666aa0c07906957ba42277c9adb931118ca923c8331967e7713","app.webmanifest":"2b0ef2acb91dac671f88e85a25ae10bed952f7caf119c7f0d9716b67a7ffbda8","assets/rest-bell.wav":"c0869e480c9052abdb4dcf418da9b5ab03e33123144341a86515f0fffe3eef6b","assets/barbell-row.mp4":"5705b81f38bb81d444bf81fb99c175c203c328ce3f8fe0dd15b3d9decfe34c20","assets/gym-hero.jpg":"be0be1f606f1fddd78ff1ef2c4eefaeffc1a380be8b82ee64c3ad390e7a284ee","assets/forge-logo.png":"ba6558320935d6a527e1ed829118cba37ce6c52779bdffda0e7def0940475728","assets/icon-192.png":"303703c95dac2478e6cd34bb9f847952bd375914bddb6fdae738150ceb99b0d9","assets/icon-512.png":"37bd844c50419698e1f5fbe0fb3d3c7e8c9ef376441d9e8bbfe1642d80a0876b","assets/foods-cnf.json":"101a7205d8a4f793f9e0c3c7a1c7bf48ac4a92aa8d460f2eb97af9fb8b641674","assets/foods-fi.json":"77d47b028c1fa6e2a2c5d99401041b2966bcfb181b1ea3239842b6ad534f2603","assets/foods-fr.json":"08b2d428a75ec17baf796c1213d9afd3ed35efdeb2a92fa0c0428b1a4dc1e4b9","assets/foods-au.json":"be535dc2b46d3246ccc92fac4b444ac242ccf46eff8506527cf3ca490e791c7a","assets/foods-uk.json":"2bc35d579fb98419b9624709a010cc83c6328ccaf35f3a0d631d702114c5a19a","assets/foods-no.json":"17cde4ccf07a81995667090b7842035369df929326814cdd4e7ac13f11fb941e","assets/supplements.json":"f78819bf32fd2335292d5b0c49c2a295458fbe4a259a0dfd6afd696faa5b2c1c","assets/food-credits.json":"9c20cae6cb290e3f108c007ba7dc9273ddc3eaf792f70b4999af96d926203900","THIRD-PARTY-LICENSES.txt":"fc15b3118c4cf016330446d1bf5f5af780e53630c9a26cb381cdb34af7db5ac0",".nojekyll":"e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"};
const scope = self.registration.scope;
const assetURLs = new Map(Object.entries(manifest).map(([path,hash]) => [new URL(path, scope).href,hash]));
self.addEventListener('install', event => event.waitUntil((async () => {
  const cache = await caches.open(cacheName);
  try {
    await Promise.all([...assetURLs].map(async ([url, hash]) => {
      const response = await fetch(url, {cache:'reload', credentials:'omit'});
      if (!response.ok) throw Error('Could not cache ' + url);
      const digest = await crypto.subtle.digest('SHA-256', await response.clone().arrayBuffer());
      const actual = [...new Uint8Array(digest)].map(n=>n.toString(16).padStart(2,'0')).join('');
      if (actual !== hash) throw Error('App file changed during download');
      await cache.put(url,response);
    }));
  } catch (error) { await caches.delete(cacheName); throw error; }
})()));
self.addEventListener('message', event => {
  if (event.data?.type === 'ACTIVATE') self.skipWaiting();
});
self.addEventListener('activate', event => event.waitUntil((async () => {
  await self.clients.claim();
  const names = await caches.keys();
  await Promise.all(names.filter(name => name.startsWith('forge-web-app-') && name!==cacheName).map(name=>caches.delete(name)));
})()));
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(scope)) return;
  if (request.mode === 'navigate') {
    event.respondWith(caches.open(cacheName).then(cache=>cache.match(new URL('index.html',scope))).then(result=>result || fetch(request)));
    return;
  }
  if (!assetURLs.has(request.url)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    const response = await cache.match(request.url);
    if (!response) return fetch(request);
    const range = request.headers.get('Range');
    if (!range) return response;
    const match = /^bytes=(\d*)-(\d*)$/.exec(range);
    if (!match || (!match[1] && !match[2])) return response;
    const bytes = await response.arrayBuffer(), total = bytes.byteLength;
    const start = match[1] ? Number(match[1]) : Math.max(0,total-Number(match[2]));
    const end = match[1] && match[2] ? Math.min(total-1,Number(match[2])) : total-1;
    if (start>=total || end<start) return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+total}});
    return new Response(bytes.slice(start,end+1),{status:206,headers:{
      'Content-Type':response.headers.get('Content-Type')||'application/octet-stream',
      'Content-Range':`bytes ${start}-${end}/${total}`,'Content-Length':String(end-start+1),'Accept-Ranges':'bytes'
    }});
  })());
});

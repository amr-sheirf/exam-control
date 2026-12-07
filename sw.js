var C="exam-control-v47";
var F=["./","index.html","fonts.css","theme.css","style.css","fonts/cairo-400.woff","fonts/cairo-600.woff","fonts/cairo-700.woff","fonts/cairo-800.woff","core.js","excel.js","views.js","print.js","pub.js","auth.js","vendor/xlsx.mini.min.js","vendor/qrcode.min.js","assets/praise-frame.jpg","icon.svg","manifest.webmanifest"];
self.addEventListener("install",function(e){e.waitUntil(caches.open(C).then(function(c){return c.addAll(F)}));self.skipWaiting()});
self.addEventListener("activate",function(e){e.waitUntil(caches.keys().then(function(k){return Promise.all(k.filter(function(n){return n!==C}).map(function(n){return caches.delete(n)}))}));self.clients.claim()});
self.addEventListener("fetch",function(e){e.respondWith(fetch(e.request).then(function(r){var c=r.clone();caches.open(C).then(function(x){x.put(e.request,c)});return r}).catch(function(){return caches.match(e.request)}))});

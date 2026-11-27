/* fms_sw.js  -  Nexora3D / FacialMocapSuite
 *
 * El service worker de la pagina de licencias del movil.
 *
 * PARA QUE ESTA
 *   Para que la pagina abra SIN INTERNET. Ese es el motivo entero de hacerla:
 *   emitir licencias con el PC apagado y, si hace falta, en modo avion. Sin
 *   service worker, que Safari conserve la pagina en cache es cuestion de
 *   suerte, y el dia que la necesites fuera de casa igual no abre.
 *
 * QUE NO HACE
 *   No guarda ninguna clave ni ninguna licencia: solo la pagina. La clave vive
 *   en el archivo cifrado que guardas tu, no aqui.
 *
 * COMO SE ACTUALIZA
 *   Si cambio la pagina, sube VERSION. El navegador vera un worker distinto,
 *   lo instalara y tirara las caches viejas. Sin cambiar VERSION te quedarias
 *   con la pagina antigua sin enterarte.
 *
 * HACE FALTA HTTPS
 *   Los service workers solo funcionan sobre https (o localhost). Por eso la
 *   pagina tiene que servirse desde una direccion https de verdad -tu web, o
 *   GitHub Pages-, y no desde el PC por IP local.
 */
const VERSION = "fms-lic-2";
const ARCHIVOS = ["./", "./index.html"];

self.addEventListener("install", (e) => {
  /* Uno a uno, y no con addAll. addAll es ATOMICO: si una sola direccion da
     404 -por ejemplo "./" cuando la pagina no se llama index.html- no cachea
     NINGUNA, la instalacion parece ir bien, y te quedas sin modo sin conexion
     sin que nada lo diga. Asi cada archivo va por su cuenta y lo que se pueda
     guardar, se guarda. */
  e.waitUntil(
    caches.open(VERSION).then(async (c) => {
      for (const a of ARCHIVOS) {
        try { await c.add(a); } catch (err) { /* ese no, los demas si */ }
      }
      await self.skipWaiting();
    }).catch(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== VERSION)
                                  .map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  /* Primero la red, y si no hay, la cache. Asi una version nueva de la pagina
     llega en cuanto haya conexion, pero sin conexion sigue abriendo. */
  e.respondWith(
    fetch(e.request)
      .then((r) => {
        const copia = r.clone();
        caches.open(VERSION).then((c) => c.put(e.request, copia)).catch(() => {});
        return r;
      })
      .catch(() => caches.match(e.request).then((r) => r || caches.match("./")))
  );
});

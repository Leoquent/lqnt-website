/* grund.js
   Gemeinsames Werkzeug: Rechnen, Scroll-Takt, WebGL-Helfer. Wird als Erstes geladen. */
(function () {
  'use strict';
  const LQ = (window.LQ = window.LQ || {});
  LQ.ruhig = window.matchMedia('(prefers-reduced-motion: reduce)');
  LQ.teile = {}; // Jede Datei trägt hier ein, was seite.js starten soll

  const klemme = (w, a = 0, b = 1) => Math.min(b, Math.max(a, w));
  LQ.klemme = klemme;
  LQ.stufe = (w, a = 0, b = 1) => { const t = klemme((w - a) / (b - a)); return t * t * (3 - 2 * t); };
  LQ.misch = (a, b, t) => a + (b - a) * t;
  LQ.zufall = (a, b) => a + Math.random() * (b - a);
  // Wiederholbarer Zufall: gleiche Saat, gleiches Bild
  LQ.wuerfel = (saat) => () => { saat = (saat * 16807) % 2147483647; return (saat - 1) / 2147483646; };

  // Zu lange Namen brechen an der Lücke, die der Mitte am nächsten liegt
  LQ.inZeilen = (text, jeZeile = 0) => {
    if (text.length <= jeZeile) return [text];
    const stellen = [...text.matchAll(/[ -]/g)].map((m) => m.index).filter((i) => i > 1 && i < text.length - 2);
    if (!stellen.length) return [text];
    const mitte = stellen.reduce((a, b) => (Math.abs(b - text.length / 2) < Math.abs(a - text.length / 2) ? b : a));
    const strich = text[mitte] === '-' ? 1 : 0;
    return [text.slice(0, mitte + strich).trim(), text.slice(mitte + strich).trim()];
  };
  // Text so groß wie möglich in einen Kasten setzen, ein- oder zweizeilig, mit „vier“ auch in bis zu vier Zeilen
  LQ.setzeEin = (el, text, w, h, { zeile = 0.9, max = 400, vier = false } = {}) => {
    let best = null;
    const halb = LQ.inZeilen(text);
    for (const zeilen of [[text], halb, ...(vier ? [halb.flatMap((z) => LQ.inZeilen(z))] : [])]) {
      el.replaceChildren(...zeilen.flatMap((z, i) => (i ? [document.createElement('br'), z] : [z])));
      el.style.fontSize = '100px';
      const fs = Math.min(max, (w / Math.max(1, el.offsetWidth)) * 100, h / (zeilen.length * zeile));
      if (!best || fs > best.fs * 1.08) best = { fs, kinder: [...el.childNodes] };
    }
    el.replaceChildren(...best.kinder);
    el.style.fontSize = best.fs.toFixed(1) + 'px';
    return best.fs;
  };

  /* ---------- Scrollen: ein Takt für alle ---------- */
  const takte = [];
  let bestellt = false, gesprungen = false;
  const takt = () => {
    bestellt = false;
    const h = window.innerHeight;
    for (const t of takte) if (t.wo === document.body || t.wo.offsetParent !== null) t.tu(h);
    gesprungen = false;
  };
  const bestelle = () => { if (!bestellt) { bestellt = true; requestAnimationFrame(takt); } };
  LQ.beimScrollen = (wo, tu) => { takte.push({ wo, tu }); bestelle(); };
  LQ.neuMessen = bestelle;
  addEventListener('scroll', bestelle, { passive: true });
  addEventListener('resize', bestelle);
  document.addEventListener('sprung', () => { gesprungen = true; });

  /* ---------- Güte: Wird es auf einem Gerät zäh, rechnen die Bilder gröber ----------
     Nach je 45 Bildern: unter 40 Bildern pro Sekunde eine Stufe gröber.
     Hilft das nicht (etwa im Stromsparmodus), geht es zurück auf fein.                     */
  LQ.guete = 1;
  const tempo = { summe: 0, zahl: 0, davor: 0, alt: 1, fest: false };
  const messeTakt = (ms) => {
    if (tempo.fest) return;
    tempo.summe += Math.min(ms, 100);
    if (++tempo.zahl < 45) return;
    const mittel = tempo.summe / tempo.zahl;
    tempo.summe = tempo.zahl = 0;
    if (tempo.davor && mittel > tempo.davor * 0.88) { LQ.guete = tempo.alt; tempo.fest = true; return; }
    tempo.davor = 0;
    if (mittel < 25) return;
    if (LQ.guete <= 0.5) { tempo.fest = true; return; }
    tempo.davor = mittel;
    tempo.alt = LQ.guete;
    LQ.guete = Math.max(0.5, LQ.guete * 0.75);
  };

  /* ---------- Farbe eines Abschnitts, für das Menü ---------- */
  LQ.grundfarbe = (el) => {
    if (el && el.dataset.grund === 'idee') return '#050505'; // Entwurf eines Kunden, das Menü gehört leoquent
    for (let e = el; e; e = e.parentElement) {
      const f = getComputedStyle(e).backgroundColor;
      if (/^rgb\(/.test(f)) return f;
    }
    return '#050505';
  };

  /* ---------- Akt: bildschirmfüllende Szene, die beim Scrollen stehen bleibt ----------
     Die Bühne klebt am Bildschirm, solange el durchläuft (position: sticky). Bei den vier Beispielen schiebt sich danach das nächste über sie.
     lauf(p, dt, t) läuft nur, solange die Szene wirklich zu sehen ist.
     p folgt dem Scrollen weich, vorwärts wie rückwärts.                                   */
  LQ.akt = (el, lauf, buehne = el.firstElementChild) => {
    const s = { p: 0, ziel: 0, sichtbar: false, laeuft: false, el, buehne, strecke: 0 }; // strecke: feste Länge in Bühnenhöhen, sonst zählt die Höhe von el
    let t0 = 0, n = 0;
    const naechster = el.nextElementSibling && el.nextElementSibling.classList.contains('akt') ? el.nextElementSibling : null;
    const schritt = (t) => {
      // Nach einem Seitenwechsel ist die Bühne ausgeblendet und hat keine Größe. Wer dann noch misst, rechnet mit 0 und findet nie zurück.
      if (!s.sichtbar || !buehne.offsetHeight) { s.sichtbar = s.laeuft = false; return; }
      const dt = klemme((t - t0) / 1000, 0.001, 0.05);
      if (++n > 12) messeTakt(t - t0);
      t0 = t;
      s.p += (s.ziel - s.p) * (1 - Math.exp(-dt * 9));
      if (Math.abs(s.ziel - s.p) < 0.0004) s.p = s.ziel;
      lauf(s.p, dt, t / 1000);
      requestAnimationFrame(schritt);
    };
    LQ.beimScrollen(el, (h) => {
      const { b, oben, weg, spiel } = LQ.lage(s);
      s.ziel = LQ.ruhig.matches ? 1 : klemme(weg / Math.max(1, s.strecke ? s.strecke * b : spiel));
      const war = s.sichtbar;
      s.sichtbar = oben - weg < h * 0.98 && (naechster ? naechster.getBoundingClientRect().top > oben + 3 : el.getBoundingClientRect().bottom > oben);
      // Wer wieder ganz davor ist, für den beginnt sie von vorn. Wer mitten hineinspringt, sieht sie gleich so weit, wie sie dort ist.
      if (LQ.ruhig.matches || (!s.sichtbar && weg < 0) || (!war && s.sichtbar && (gesprungen || weg - oben > h))) s.p = s.ziel;
      if (s.sichtbar && !s.laeuft) { s.laeuft = true; n = 0; t0 = performance.now(); requestAnimationFrame(schritt); }
    });
    return s;
  };
  // Wo eine Szene gerade steht, in Pixeln: b Höhe der Bühne · oben die Kante, an der sie klebt · weg so viel ist schon vorbei ·
  // spiel nach so viel ist sie zu Ende. Dann läuft die Seite weiter, oder die nächste Szene schiebt sich eine Bühnenhöhe lang über sie.
  LQ.lage = ({ el, buehne }) => {
    const b = buehne.offsetHeight, oben = parseFloat(getComputedStyle(buehne).top) || 0, r = el.getBoundingClientRect(), danach = el.nextElementSibling;
    return { b, oben, weg: oben - r.top, spiel: r.height - (danach && danach.classList.contains('akt') ? 2 : 1) * b };
  };

  /* Wie lange ein Beispiel steht, sagt --lauf (css/webdesign.css). Die beiden Helfer hier ändern das unterwegs. Zu sehen ist davon nichts,
     weil die Bühne gerade steht und nur wächst oder schrumpft, was unter dem Bildschirm liegt.

     Wer eine Idee selbst zu Ende gespielt hat, muss nicht mehr warten: Der Rest der Strecke entfällt, und beim nächsten Scrollen kommt schon die nächste.
     Erst wenn jemand wieder ganz vor die Idee scrollt, ist alles wie am Anfang.                          */
  LQ.abkuerzen = (el, buehne, vonVorn) => {
    let kurz = false, gespielt = false;
    LQ.beimScrollen(el, (h) => {
      const davor = el.getBoundingClientRect().top >= h;
      if (davor && gespielt) { kurz = false; el.style.removeProperty('--lauf'); vonVorn(); }
      gespielt = !davor;
    });
    return {
      get kurz() { return kurz; },
      los() {
        const { weg, spiel } = LQ.lage({ el, buehne });
        if (kurz || LQ.ruhig.matches || weg >= spiel) return;
        kurz = true;
        el.style.setProperty('--lauf', Math.ceil(Math.max(0, weg)) + 'px');
        LQ.neuMessen();
      },
    };
  };

  /* Umgekehrt: Solange eine Idee noch etwas zu zeigen hat, kommt die nächste nicht herein, egal wie schnell jemand scrollt.
     Die Strecke wächst dann mit und wird danach wieder kurz.
     Sprünge über einen Link oder die Ende-Taste hält das nicht auf, sonst kämen sie am falschen Ort an.
     Ist die Idee ganz verdeckt und ruht die Seite, wird die Strecke wieder so lang wie am Anfang, damit der Rückweg kurz bleibt. */
  let springt = false, finger = false;
  addEventListener('click', (e) => { if (e.target.closest && e.target.closest('a[href*="#"]')) springt = true; }, true);
  addEventListener('keydown', (e) => { springt = e.key === 'End' || e.key === 'Home'; }, true);
  for (const was of ['wheel', 'touchstart', 'scrollend']) addEventListener(was, () => { springt = false; }, { passive: true, capture: true });
  addEventListener('touchstart', () => { finger = true; }, { passive: true });
  for (const was of ['touchend', 'touchcancel']) addEventListener(was, (e) => { finger = e.touches.length > 0; }, { passive: true });
  LQ.abwarten = (szene, strecke, offen) => {
    const RESERVE = 0.6, RUHE = 0.1; // in Bühnenhöhen: so weit bleibt das Ende weg · so lange steht das fertige Bild
    const { el } = szene, naechster = el.nextElementSibling;
    let lang = 0, grund = 0; // so lange steht sie gerade und üblicherweise, ebenso in Bühnenhöhen. 0 heißt wie im CSS
    const setze = (n) => { lang = n; if (n) el.style.setProperty('--lauf', `calc(${n.toFixed(3)} * var(--b))`); else el.style.removeProperty('--lauf'); LQ.neuMessen(); };
    const pruefe = () => {
      if (LQ.ruhig.matches || springt) return;
      if (el.getBoundingClientRect().top >= window.innerHeight) { if (lang !== grund) { szene.strecke = strecke; setze(grund); } return; }
      const { b, weg, spiel } = LQ.lage(szene);
      if (weg > spiel + 1) return; // die nächste ist schon zu sehen, jetzt darf sich nichts mehr verschieben
      const w = Math.max(0, weg) / b;
      if (offen()) { if (spiel / b < w + RESERVE) setze(w + RESERVE + 0.5); }
      else if (lang && lang !== szene.strecke + RUHE) { szene.strecke = Math.max(szene.strecke, w); setze(szene.strecke + RUHE); }
    };
    const kuerze = () => {
      if (lang === grund || finger || springt || !el.offsetHeight || naechster.getBoundingClientRect().top > LQ.lage(szene).oben + 0.5) return;
      const y = window.scrollY, davor = el.getBoundingClientRect().height;
      szene.strecke = strecke;
      setze(grund);
      const um = el.getBoundingClientRect().height - davor;
      window.scrollTo({ top: y + um, behavior: 'instant' });
      document.dispatchEvent(new CustomEvent('versetzt', { detail: um })); // das ist kein Hochscrollen
    };
    let uhr = 0;
    addEventListener('scroll', () => { if (lang !== grund) { clearTimeout(uhr); uhr = setTimeout(kuerze, 240); } }, { passive: true });
    szene.strecke = strecke;
    LQ.beimScrollen(el, pruefe);
    // Von jetzt an genügt weniger Weg
    pruefe.kuerzer = (fuer) => {
      const { b, weg, spiel } = LQ.lage(szene), n = fuer(Math.max(0, weg) / b);
      if (n >= szene.strecke || weg > spiel) return;
      szene.strecke = strecke = n;
      setze(grund = n + RUHE);
    };
    return pruefe;
  };

  /* ---------- WebGL ---------- */
  const uebersetze = (gl, vs, fs) => {
    const p = gl.createProgram();
    for (const [art, text] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(art);
      gl.shaderSource(s, text);
      gl.compileShader(s);
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    return p;
  };
  LQ.programm = (gl, vs, fs) => {
    const p = uebersetze(gl, vs, fs);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      const w = gl.getAttachedShaders(p).map((s) => gl.getShaderInfoLog(s)).join('\n');
      throw new Error((gl.getProgramInfoLog(p) || 'Shader') + '\n' + w);
    }
    const orte = {};
    const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) {
      const u = gl.getActiveUniform(p, i);
      orte[u.name.replace('[0]', '')] = gl.getUniformLocation(p, u.name);
    }
    return { p, u: orte };
  };

  // Ein Bildschirm voller Pixel: Dreieck ohne Daten
  LQ.VS_FLAECHE = `#version 300 es
  out vec2 uv;
  void main(){ vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.); uv = vec2(p.x, -p.y) * .5 + .5; gl_Position = vec4(p, 0., 1.); }`;

  // Kachelbares Rauschen in drei Feinheiten. Alle Flächen teilen sich ein Bild.
  let rauschbild = null;
  const maleRauschen = (seite) => {
    const w = LQ.wuerfel(4711);
    const lage = (n) => {
      const g = Float32Array.from({ length: n * n }, w);
      return (x, y) => {
        const u = (x / seite) * n, v = (y / seite) * n;
        const i = Math.floor(u), j = Math.floor(v);
        let a = u - i, b = v - j;
        a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b);
        const q = (k, l) => g[((l + n) % n) * n + ((k + n) % n)];
        return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b;
      };
    };
    const l = [8, 16, 32, 64, 128, 256].map(lage);
    const d = new Uint8Array(seite * seite * 4);
    for (let y = 0; y < seite; y++) for (let x = 0; x < seite; x++) {
      const o = (y * seite + x) * 4;
      d[o] = 255 * (l[0](x, y) * 0.55 + l[1](x, y) * 0.3 + l[2](x, y) * 0.15);
      d[o + 1] = 255 * (l[2](x, y) * 0.6 + l[3](x, y) * 0.4);
      d[o + 2] = 255 * (l[4](x, y) * 0.55 + l[5](x, y) * 0.45);
      d[o + 3] = 255;
    }
    return d;
  };

  LQ.flaeche = (canvas, fs, hell = 1.5) => {
    const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, depth: false, powerPreference: 'high-performance' });
    if (!gl) return null;
    const p = LQ.programm(gl, LQ.VS_FLAECHE, fs);
    gl.useProgram(p.p);
    gl.bindVertexArray(gl.createVertexArray());
    const f = { gl, u: p.u, w: 0, h: 0 };
    f.groesse = () => {
      const r = canvas.getBoundingClientRect();
      const d = Math.min(window.devicePixelRatio || 1, hell) * LQ.guete;
      f.guete = LQ.guete;
      f.w = r.width;
      f.h = r.height;
      const w = Math.max(2, Math.round(r.width * d));
      const h = Math.max(2, Math.round(r.height * d));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, w, h);
    };
    f.male = () => gl.drawArrays(gl.TRIANGLES, 0, 3);
    f.rauschen = (platz) => {
      const seite = 256;
      gl.activeTexture(gl.TEXTURE0 + platz);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, seite, seite, 0, gl.RGBA, gl.UNSIGNED_BYTE, rauschbild || (rauschbild = maleRauschen(seite)));
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    };
    f.bild = (platz) => {
      const t = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + platz);
      gl.bindTexture(gl.TEXTURE_2D, t);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      return (quelle) => {
        gl.activeTexture(gl.TEXTURE0 + platz);
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, quelle);
      };
    };
    return f;
  };

  /* Mehrere Szenen, eine Grafikfläche: Mehr als acht nimmt ein Android-Browser auf einer Seite nicht an.
     Gerechnet wird neben der Seite, auf der Leinwand einer Szene landet nur ihr fertiges Bild.
     Wer malt, bindet Programm und Bilder jedes Mal neu, denn die andere Szene war vielleicht dazwischen.       */
  const FORMATE = { RGBA8: ['RGBA', 'UNSIGNED_BYTE'], RGBA16F: ['RGBA', 'FLOAT'], R8: ['RED', 'UNSIGNED_BYTE'] };
  let werk = null;
  LQ.werk = () => {
    if (werk !== null) return werk;
    const wahl = { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' };
    let flaeche = window.OffscreenCanvas ? new OffscreenCanvas(2, 2) : null;
    let gl = flaeche && flaeche.transferToImageBitmap && window.ImageBitmapRenderingContext ? flaeche.getContext('webgl2', wahl) : null;
    const direkt = !!gl; // fertige Bilder werden übergeben, nicht kopiert
    if (!gl) { flaeche = document.createElement('canvas'); gl = flaeche.getContext('webgl2', wahl); }
    if (!gl) return (werk = false);
    // Außerhalb der Seite erreicht das Ereignis niemanden, seite.js wartet aber darauf
    flaeche.addEventListener('webglcontextlost', () => document.dispatchEvent(new Event('webglcontextlost')));
    gl.bindVertexArray(gl.createVertexArray());
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    werk = { gl };
    werk.programm = (fs, vs = LQ.VS_FLAECHE) => LQ.programm(gl, vs, fs);
    // Ein Bild aus Zahlen, aus einer Leinwand oder leer, dann kann man hineinmalen
    werk.bild = (art, w, h, daten = null, { kachel = false, stufen = false, alt = null } = {}) => {
      const t = alt || gl.createTexture(), [form, typ] = FORMATE[art];
      gl.bindTexture(gl.TEXTURE_2D, t);
      if (daten && daten.getContext) gl.texImage2D(gl.TEXTURE_2D, 0, gl[art], gl[form], gl[typ], daten);
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl[art], w, h, 0, gl[form], gl[typ], daten);
      if (stufen) gl.generateMipmap(gl.TEXTURE_2D);
      const rand = kachel ? gl.REPEAT : gl.CLAMP_TO_EDGE;
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, stufen ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, rand], [gl.TEXTURE_WRAP_T, rand]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      return t;
    };
    let rauschen = null;
    werk.rauschen = () => rauschen || (rauschen = werk.bild('RGBA8', 256, 256, rauschbild || (rauschbild = maleRauschen(256)), { kachel: true, stufen: true }));
    werk.binde = (prog, bilder) => {
      gl.useProgram(prog.p);
      Object.entries(bilder).forEach(([name, t], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(prog.u[name], i); });
      gl.activeTexture(gl.TEXTURE0 + 15); // hier darf jeder etwas ablegen, ohne ein gebundenes Bild zu verlieren
    };
    werk.setze = (prog, werte) => { for (const [name, v] of Object.entries(werte)) if (prog.u[name]) { if (typeof v === 'number') gl.uniform1f(prog.u[name], v); else gl[`uniform${v.length}fv`](prog.u[name], v); } };
    // Malt in ein Bild statt auf die Fläche
    let rahmen = null;
    werk.inBild = (t, w, h, tu) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, rahmen || (rahmen = gl.createFramebuffer()));
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      gl.viewport(0, 0, w, h);
      tu();
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    };
    werk.flaeche = () => gl.drawArrays(gl.TRIANGLES, 0, 3);
    // Die sichtbare Leinwand einer Szene
    werk.leinwand = (canvas, hell) => {
      const ziel = canvas.getContext(direkt ? 'bitmaprenderer' : '2d');
      const f = { w: 2, h: 2, guete: 0 };
      f.groesse = () => {
        f.guete = LQ.guete;
        f.dichte = Math.min(window.devicePixelRatio || 1, hell) * LQ.guete;
        f.w = Math.max(2, Math.round(canvas.clientWidth * f.dichte));
        f.h = Math.max(2, Math.round(canvas.clientHeight * f.dichte));
        if (canvas.width !== f.w || canvas.height !== f.h) { canvas.width = f.w; canvas.height = f.h; }
      };
      f.beginne = () => {
        if (flaeche.width !== f.w || flaeche.height !== f.h) { flaeche.width = f.w; flaeche.height = f.h; }
        gl.viewport(0, 0, f.w, f.h);
      };
      f.zeige = () => { if (direkt) ziel.transferFromImageBitmap(flaeche.transferToImageBitmap()); else ziel.drawImage(flaeche, 0, 0); };
      return f;
    };
    return werk;
  };

  /* ---------- Aufbau der Unterseiten ----------
     Eine Grafikkarte braucht für die Programme der Szenen manchmal über eine Sekunde, und wer darauf wartet, hält
     die ganze Seite an. Deshalb übersetzt der Browser sie einmal vorab nebenher, während noch die Startseite zu sehen
     ist. Danach liegen sie in seinem Speicher, und die Szenen selbst bekommen sie sofort.                          */
  LQ.vorab = []; // [vs, fs] aller Szenen
  let vorbereitet = null;
  LQ.bereiteVor = () => vorbereitet || (vorbereitet = new Promise((fertig) => {
    for (const f of document.fonts || []) if (f.status === 'unloaded') f.load().catch(() => {});
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) { fertig(); return; }
    const schluss = () => { // Die Fläche zählt zu den acht erlaubten, also gleich wieder hergeben
      const frei = gl.getExtension('WEBGL_lose_context');
      if (frei) frei.loseContext();
      fertig();
    };
    const neben = gl.getExtension('KHR_parallel_shader_compile');
    if (!neben) { schluss(); return; } // geht hier nicht nebenher: Dann übersetzt jede Szene selbst, hinter der Tür
    const alle = LQ.vorab.map(([vs, fs]) => uebersetze(gl, vs, fs));
    gl.flush();
    const bis = performance.now() + 8000;
    const schau = () => {
      if (performance.now() < bis && !gl.isContextLost() && !alle.every((p) => gl.getProgramParameter(p, neben.COMPLETION_STATUS_KHR))) setTimeout(schau, 30);
      else schluss();
    };
    schau();
  }));

  // Was eine Seite braucht, wird erst gebaut, wenn sie zum ersten Mal gezeigt wird: eine Szene nach der anderen, damit nichts stockt
  const plan = {}; // je Seite { liste, laeuft, anteil }
  LQ.wenn = (welt, tu) => {
    const p = plan[welt] || (plan[welt] = { liste: [], laeuft: null, anteil: 0 });
    p.liste.push(tu);
  };
  LQ.baue = (welt) => {
    const p = plan[welt];
    if (!p) return Promise.resolve();
    const atme = () => new Promise((r) => setTimeout(r, 24));
    return p.laeuft || (p.laeuft = (async () => {
      await LQ.bereiteVor();
      p.anteil = 0.4;
      for (const [i, tu] of p.liste.entries()) {
        await atme();
        while (document.getElementById(welt).hidden) await new Promise((r) => document.addEventListener('welt', r, { once: true })); // Messen geht nur, was zu sehen ist
        try { tu(); } catch (e) { console.error(welt, e); }
        bestelle();
        p.anteil = 0.4 + (0.6 * (i + 1)) / p.liste.length;
      }
    })());
  };
  LQ.gebaut = (welt) => (plan[welt] ? plan[welt].anteil : 1); // 0 bis 1

  LQ.leinwand = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
})();

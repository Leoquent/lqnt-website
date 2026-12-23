/* faden.js
   „Vom ersten Gespräch bis zur fertigen Seite.“ als eine einzige Bewegung.
   Der Punkt springt aus der Überschrift und zieht einen Faden durch ein Gespräch. Der Faden strafft sich,
   das Beiläufige fällt herunter, der beste Satz bleibt stehen. Was nur nebenbei gesagt war, wird durchgestrichen
   und in eine Botschaft übersetzt. Daran rollt sich die Website ab, das Dach wird gedeckt, und der letzte Ziegel
   kommt, nachdem jemand den Knopf gedrückt hat.
   Alles hängt am Scrollen und läuft rückwärts genauso. Nur das Schwingen hat eine eigene Zeit.           */
(function () {
  'use strict';
  const LQ = window.LQ;
  const { klemme, stufe, misch } = LQ;
  const $ = (s, w = document) => w.querySelector(s);
  const $$ = (s, w = document) => [...w.querySelectorAll(s)];

  const LIME = '#ccff00';
  const teil = (s, a, b) => klemme((s - a) / (b - a));
  const raus = (t) => 1 - Math.pow(1 - t, 3);
  const rein = (t) => t * t * t;
  const ueber = (t, c = 1.5) => { const q = t - 1; return 1 + (c + 1) * q * q * q + c * q * q; };

  // Was in eckigen Klammern steht, hebt der Faden auf
  const REDE = 'Also, Dächer halt. [Neu decken]. [Dämmen]. [Gauben]. Alles. [Mein Opa hat damit angefangen]. Und: [Wir kommen auch für einen Ziegel]. Da sagen ja die meisten, lohnt sich nicht. Wie man das schreibt? Keine Ahnung. Ich kann Dach, nicht Werbung.';

  /* Wann passiert was? In Bildschirmen, die gescrollt sind. */
  const WEITE = 5.7; // dazu passt die Höhe von .ab-bahn in webdesign.css
  const Z = {
    los: 0.14, rede: 0.46, stille: 1.4, zug: [1.48, 1.78], satz: [1.53, 1.94], punkt: [1.92, 2.18],
    streich: [2.16, 2.32], wandel: [2.32, 2.66],
    hoch: [2.84, 3.08], roll: [2.92, 3.4], flug: [2.9, 3.38], wisch: [3.46, 3.76], knopf: [3.76, 3.86],
    ziegel: [3.78, 4.36], handy: [4.42, 4.64], druck: 4.7, post: [4.72, 4.88], nachricht: 4.89, antwort: 5, letzter: [5.02, 5.3],
  };
  const EILE = 1.4; // So viel schneller als die Seite geht die Überschrift hinaus
  const SCHRITT = [Z.rede - 0.08, 1.5, 2.88, 4.4, 5.4];

  const BILD = `
    <div class="ab-rede"><p class="ab-notiz">So kann ein erstes Gespräch klingen.</p><p class="ab-worte"></p></div>
    <div class="ab-satz"><p class="as-gross">Wir kommen auch für einen Ziegel</p><p class="as-klein"><span>Neu decken</span><span>Dämmen</span><span>Gauben</span><span class="as-wandel"><span class="as-alt">Mein Opa hat damit angefangen</span><span class="as-neu">Familienbetrieb. <br>Seit drei Generationen auf dem Dach.</span></span></p></div>
    <div class="ab-fenster">
      <div class="af-leiste"><i></i><i></i><i></i><b>Ihre Website</b></div>
      <div class="af-seite">
        <svg class="af-roh"><path/></svg>
        <div class="af-fertig">
          <b class="af-logo">Dachdeckerei Muster</b>
          <p class="af-nav"><span>Neu decken</span><span>Dämmen</span><span>Gauben</span></p>
          <p class="af-titel">Wir kommen auch für einen Ziegel<span class="af-punkt">.</span></p>
          <p class="af-zeile">Familienbetrieb. <br>Seit drei Generationen auf dem Dach.</p>
        </div>
      </div>
    </div>
    <canvas class="ab-dach"></canvas>
    <div class="ab-vorn"><span class="af-knopf">Foto vom Dach schicken</span></div>
    <div class="ab-rolle"></div>
    <div class="ab-handy">
      <div class="ah-schirm">
        <p class="ah-leiste"><span></span><i class="ah-insel"></i><svg viewBox="0 0 46 14"><path d="M1 13V9h3v4Zm5 0V6h3v7Zm5 0V3h3v10Zm5 0V0h3v13Z"/><path d="M25 1.700h16.500v10.600H25Zm18 3.600h2v3.400h-2Z" fill="none" stroke="currentColor" stroke-width="1.400"/><path d="M27 3.700h10v6.600H27Z"/></svg></p>
        <p class="ah-uhr">7:12</p>
        <div class="ah-post"><p class="ah-kopf"><b>Neue Anfrage</b><i>1</i></p><canvas></canvas><p>Bei uns fehlt ein Ziegel. Kommen Sie?</p></div>
        <p class="ah-antwort">Klar.</p>
        <i class="ah-griff"></i>
      </div>
    </div>
    <div class="ab-fliegt"></div>
    <canvas class="ab-faden"></canvas>`;

  LQ.teile.Faden = function () {
    const ort = $('#ablauf');
    const bahn = $('.ab-bahn', ort);
    const buehne = $('.ab-buehne', ort);
    const kopf = $('.ab-kopf', ort);
    const punktimKopf = $('.ab-punkt', ort);
    const bild = $('.ab-bild', ort);
    const schritte = $$('.ab-schritte li', ort);
    bild.innerHTML = BILD;
    ort.classList.add('lebt');

    const rede = $('.ab-rede', bild), worte = $('.ab-worte', bild), satz = $('.ab-satz', bild);
    const fenster = $('.ab-fenster', bild), seite = $('.af-seite', bild), fertig = $('.af-fertig', bild), rohPfad = $('.af-roh path', bild);
    const vorn = $('.ab-vorn', bild), knopf = $('.af-knopf', bild), rolle = $('.ab-rolle', bild);
    const handy = $('.ab-handy', bild), marke = $('.ah-kopf i', bild), post = $('.ah-post', bild), foto = $('canvas', post), antwort = $('.ah-antwort', bild);
    const fliegt = $('.ab-fliegt', bild);
    const canvas = $('.ab-faden', bild), c = canvas.getContext('2d');

    /* ---------- Worte aufteilen ---------- */
    const inWorte = (el, klasse) => {
      const liste = [];
      for (const k of [...el.childNodes]) {
        if (k.nodeType !== 3) continue;
        const neu = [];
        k.data.split(/( )/).forEach((w) => {
          if (!w || w === ' ') { if (w) neu.push(' '); return; }
          const s = document.createElement('span');
          s.className = klasse;
          s.textContent = w;
          liste.push(s);
          neu.push(s);
        });
        k.replaceWith(...neu);
      }
      return liste;
    };
    // Das Gespräch: Füllworte fallen später herunter, die anderen fliegen weiter
    const wort = []; // { el, wahl: null | [gruppe, nr] }
    let gruppe = -1;
    for (const st of REDE.split(/(\[[^\]]+\][.,:?]?)/)) {
      if (!st.trim()) continue;
      if (st[0] === '[') {
        gruppe++;
        const innen = st.slice(1, st.indexOf(']')).split(' ');
        const rest = st.slice(st.indexOf(']') + 1);
        innen.forEach((w, i) => {
          const nb = document.createElement('span');
          nb.className = 'nb';
          const s = document.createElement('span');
          s.className = 'w wahl';
          s.textContent = w;
          nb.append(s);
          wort.push({ el: s, wahl: [gruppe, i] });
          if (i === innen.length - 1 && rest) {
            const p = document.createElement('span');
            p.className = 'w';
            p.textContent = rest;
            nb.append(p);
            wort.push({ el: p, wahl: null, zeichen: true });
          }
          worte.append(nb, ' ');
        });
      } else for (const w of st.trim().split(' ')) {
        const s = document.createElement('span');
        s.className = 'w';
        s.textContent = w;
        wort.push({ el: s, wahl: null });
        worte.append(s, ' ');
      }
    }
    // Wo jedes gewählte Wort im Satz (B) und auf der Website (C) landet, nach Gruppen: decken, dämmen, gauben, opa, satz.
    // Der Opa kommt nicht bis auf die Website: An seine Stelle tritt die Botschaft, die in seinem Satz steckt.
    const inB = [...$$('.as-klein > span:not(.as-wandel)', bild), $('.as-alt', bild), $('.as-gross', bild)].map((e) => inWorte(e, 'z'));
    const inC = [...$$('.af-nav span', bild), null, $('.af-titel', bild)].map((e) => e && inWorte(e, 'z'));
    const fluegge = (text, mehr) => {
      const s = document.createElement('span');
      s.textContent = text;
      fliegt.append(s);
      return { el: s, ...mehr };
    };
    const OPA = 3;
    const flieger = wort.filter((w) => w.wahl).map((w, nr) => { const [g, i] = w.wahl; return fluegge(w.el.textContent, { wort: w, g, i, nr, b: inB[g][i], c: inC[g] && inC[g][i] }); });
    const opa = flieger.filter((f) => f.g === OPA);
    const neuC = inWorte($('.af-zeile', bild), 'z');
    const botschaft = inWorte($('.as-neu', bild), 'z').map((b, i) => fluegge(b.textContent, { g: OPA, i, nr: OPA + i, b, c: neuC[i], neu: true }));
    botschaft.forEach((f) => { f.el.className = 'ab-neu'; });
    const worteAlle = [...flieger, ...botschaft];
    const zettel = $$('.as-klein > span', bild);

    /* ---------- Messen ---------- */
    let W = 0, H = 0, handyklein = false, d = 1;
    let AUF = 1, AB = 0.26; // Ober- und Unterlänge der Schrift
    const m = {};
    let weg = null; // Fadenweg durch das Gespräch
    let dach = null;

    function miss() {
      W = buehne.clientWidth; H = buehne.clientHeight;
      if (!W) return false;
      handyklein = W < 760;
      buehne.classList.add('misst');
      const r0 = buehne.getBoundingClientRect();
      c.font = '600 100px Outfit';
      const mt = c.measureText('Hg.');
      if (mt.fontBoundingBoxAscent) { AUF = mt.fontBoundingBoxAscent / 100; AB = mt.fontBoundingBoxDescent / 100; }
      const lage = (el) => {
        const r = el.getBoundingClientRect(), fs = parseFloat(getComputedStyle(el).fontSize);
        return { x: r.left - r0.left, y: r.top - r0.top, w: r.width, h: r.height, fs, b: r.top - r0.top + (r.height - (AUF + AB) * fs) / 2 + AUF * fs };
      };
      // Der Punkt der Überschrift
      const hp = lage(punktimKopf);
      const pm = (() => { c.font = `600 ${hp.fs}px Outfit`; return c.measureText('.'); })();
      m.r = Math.max(4, (pm.actualBoundingBoxAscent + pm.actualBoundingBoxDescent) / 2);
      m.kopf = { x: hp.x + (pm.actualBoundingBoxRight - pm.actualBoundingBoxLeft) / 2, y: hp.b - m.r };
      for (const w of wort) w.a = lage(w.el);
      for (const f of worteAlle) {
        f.B = lage(f.b); f.A = f.neu ? f.B : f.wort.a; f.C = f.c ? lage(f.c) : f.B;
        f.fs = Math.max(f.A.fs, f.B.fs, f.C.fs);
        f.el.style.fontSize = f.fs + 'px';
        f.hoehe = 0.5 + (AUF - AB) / 2;
        // Die Schrift der Website läuft schmaler: Das Wort kommt so groß an, dass es an seine Stelle passt
        f.passt = Math.min(1, (f.C.w / f.C.fs) / (f.B.w / f.B.fs));
      }
      const letztes = flieger[flieger.length - 1];
      m.linie = Math.max(...flieger.filter((f) => f.g === 4).map((f) => f.B.b)) + Math.max(2, letztes.B.fs * 0.03);
      m.rSatz = Math.max(4, letztes.B.fs * 0.079);
      m.satzEnde = { x: letztes.B.x + letztes.B.w + m.rSatz * 1.7, y: m.linie - m.rSatz - 2 };
      m.zettel = zettel.map((e) => { const l = lage(e); return { x: l.x + l.w / 2, y: l.y, w: l.w, h: l.h }; });
      // Auf dem Handy hängt die Botschaft unter einem anderen Zettel: Dann beginnt ihre Schnur an dessen Unterkante
      m.haken = m.zettel.findIndex((z, i) => i < OPA && z.y + z.h < m.zettel[OPA].y && Math.abs(z.x - m.zettel[OPA].x) < z.w / 2 + 6);
      const fl = lage(fenster), sl = lage(seite), kl = lage(knopf), hl = lage(handy);
      const zl = lage($('.af-zeile', bild));
      m.zeileUnten = zl.y + zl.h;
      m.fenster = fl; m.seite = sl; m.knopf = kl; m.handy = hl;
      m.oben = fl.y - (handyklein ? 14 : 22); // hier hängt am Ende alles
      const ml = lage(marke), ol = lage(foto);
      m.foto = { x: ol.x + ol.w / 2, y: ol.y + ol.h / 2 };
      m.marke = { x: ml.x + ml.w / 2, y: ml.y + ml.h / 2, r: ml.w / 2 };
      m.rand = parseFloat(getComputedStyle(rede).left);
      buehne.classList.remove('misst');
      vorn.style.clipPath = '';

      d = Math.min(window.devicePixelRatio || 1, W * H > 1.6e6 ? 1.5 : 2);
      canvas.width = Math.round(W * d); canvas.height = Math.round(H * d);
      foto.width = Math.round(post.clientWidth * Math.min(2, window.devicePixelRatio || 1)) || 2;
      foto.height = Math.round(foto.width * 0.62);
      foto.gemalt = false;
      legeWeg();
      if (dach) { dach.b.groesse(); dach.kamera(); rohPfad.setAttribute('d', dach.skizze()); dach.alt = ''; }
      return true;
    }

    /* Der Weg des Fadens: unter Füllworten in losen Stichen, unter den guten Worten straff,
       am Zeilenende im Bogen zurück. Als Punkte mit Art (0 lose, 1 straff) und Dauer.       */
    function legeWeg() {
      const P = [];
      const fs = wort[0].a.fs, ab = fs * 0.17;
      const dazu = (x, y, art, tempo) => P.push({ x, y, art, tempo });
      const bogen = (a, b1, b2, b, n, art, tempo) => { for (let i = 1; i <= n; i++) { const t = i / n, u = 1 - t; dazu(u * u * u * a[0] + 3 * u * u * t * b1[0] + 3 * u * t * t * b2[0] + t * t * t * b[0], u * u * u * a[1] + 3 * u * u * t * b1[1] + 3 * u * t * t * b2[1] + t * t * t * b[1], art, tempo); } };
      let vor = null;
      wort.forEach((w, i) => {
        const y = w.a.b + ab, l = w.a.x, r = w.a.x + w.a.w;
        const nach = wort[i + 1], gleich = nach && Math.abs(nach.a.b - w.a.b) < fs * 0.5;
        const ende = gleich ? (r + nach.a.x) / 2 : r;
        if (!vor) { dazu(l, y, 0, 1); m.anfang = { x: l, y }; }
        else if (Math.abs(vor.b - w.a.b) > fs * 0.5) {
          const a = P[P.length - 1], k = Math.min(fs * 1.1, W - a.x - 6), kl = Math.min(fs * 1.1, l - 5), my = a.y + fs * 0.34;
          bogen([a.x, a.y], [a.x + k, a.y], [a.x + k, my], [a.x - fs * 0.2, my], 12, 0, 0.3);
          dazu(l + fs * 0.4, my, 0, 0.13);
          bogen([l + fs * 0.4, my], [l - kl, my], [l - kl, y], [l, y], 12, 0, 0.3);
        }
        const a = P[P.length - 1];
        if (w.wahl) { dazu(l, y, 0, 1); dazu(r, y, 1, 1); if (ende !== r) dazu(ende, y, nach.wahl && nach.wahl[0] === w.wahl[0] ? 1 : 0, 1); }
        else bogen([a.x, a.y], [misch(a.x, ende, 0.3), y + fs * 0.15], [misch(a.x, ende, 0.7), y + fs * 0.15], [ende, y], 7, 0, 1);
        w.anfang = P.length;
        vor = w.a;
      });
      let l = 0, z = 0;
      P.forEach((p, i) => { if (i) { const s = Math.hypot(p.x - P[i - 1].x, p.y - P[i - 1].y); l += s; z += s * p.tempo; } p.l = l; p.z = z; });
      for (const w of wort) w.zeit = P[w.anfang - 1].z / z - (w.a.w * 0.8) / z;
      weg = { P, lang: l, zeit: z };
    }
    const aufWeg = (q) => {
      const z = klemme(q) * weg.zeit, P = weg.P;
      let a = 0, b = P.length - 1;
      while (b - a > 1) { const n = (a + b) >> 1; if (P[n].z <= z) a = n; else b = n; }
      const t = klemme((z - P[a].z) / Math.max(1e-6, P[b].z - P[a].z));
      return { i: a, x: misch(P[a].x, P[b].x, t), y: misch(P[a].y, P[b].y, t) };
    };

    /* ---------- Die gespannte Schnur schwingt ---------- */
    const N = 90;
    const ys = new Float32Array(N + 1), vs = new Float32Array(N + 1);
    let ruheZeit = 0;
    const zupfe = (x, kraft, breit = 0.07) => { const u = x / W; for (let i = 1; i < N; i++) vs[i] += kraft * Math.exp(-Math.pow((i / N - u) / breit, 2)); ruheZeit = 0; };
    const schwinge = (dt) => {
      const n = 4, h = dt / n;
      for (let k = 0; k < n; k++) {
        for (let i = 1; i < N; i++) vs[i] += ((ys[i - 1] + ys[i + 1] - 2 * ys[i]) * 5200 - ys[i] * 46 - vs[i] * 3.4) * h;
        for (let i = 1; i < N; i++) ys[i] += vs[i] * h;
      }
    };
    const durchhang = (u, s) => { const g = teil(s, Z.roll[0], Z.roll[1]); return g * (handyklein ? 5 : 9) * Math.sin(Math.PI * u); };
    const linieBei = (x, s, y0) => { const u = klemme(x / W) * N, i = Math.min(N - 1, Math.floor(u)); return y0 + misch(ys[i], ys[i + 1], u - i) + durchhang(x / W, s); };
    // Pendel: Fenster und Handy
    const pendel = { f: { w: 0, v: 0 }, h: { w: 0, v: 0 } };

    /* ---------- Staub ---------- */
    const staub = [];
    const puste = (x, y, zahl, kraft, breit = 0) => { if (LQ.ruhig.matches) return; for (let i = 0; i < zahl && staub.length < 420; i++) { const w = Math.random() * 6.28, k = kraft * (0.2 + Math.random()); staub.push({ x: x + (Math.random() - 0.5) * breit, y, vx: Math.cos(w) * k * 0.8, vy: Math.sin(w) * k - kraft * 0.3, l: 0, d: 0.5 + Math.random() * 0.9, g: Math.random() < 0.8 ? 1 : 2 }); } };

    /* ---------- Ereignisse: ein Ruck beim Überschreiten, vorwärts wie rückwärts ---------- */
    let davor = -1;
    const ruck = (s, bei, tu) => { if (davor >= 0 && (davor < bei) !== (s < bei)) tu(s >= bei ? 1 : -1); };

    /* ---------- Zeiger ---------- */
    let mx = -1e4, my = -1e4, mv = 0;
    ort.addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; const r = buehne.getBoundingClientRect(); const ny = e.clientY - r.top; mv = ny - my; mx = e.clientX - r.left; my = ny; });
    ort.addEventListener('pointerleave', () => { mx = my = -1e4; });

    /* ---------- Zeichnen ---------- */
    const strich = (punkte, breit, deck = 1) => {
      if (punkte.length < 2) return;
      c.beginPath();
      c.moveTo(punkte[0][0], punkte[0][1]);
      for (let i = 1; i < punkte.length; i++) c.lineTo(punkte[i][0], punkte[i][1]);
      c.lineWidth = breit;
      c.globalAlpha = deck;
      c.stroke();
      c.globalAlpha = 1;
    };
    const kugel = (x, y, r, sx = 1, sy = 1) => { c.beginPath(); c.ellipse(x, y, Math.max(0.1, r * sx), Math.max(0.1, r * sy), 0, 0, 6.2832); c.fill(); };
    const setze = (el, t) => { if (el.stil !== t) { el.stil = t; el.style.transform = t; } };
    const deck = (el, o) => { o = o < 0.004 ? 0 : o > 0.996 ? 1 : o; if (el.deck !== o) { el.deck = o; el.style.opacity = o.toFixed(3); } };
    const zeige = (el, ja) => { if (el.zeigt !== ja) { el.zeigt = ja; el.style.visibility = ja ? '' : 'hidden'; } };

    function lauf(p, dt, t) {
      if (W !== buehne.clientWidth || H !== buehne.clientHeight) { if (!miss()) return; davor = -1; }
      const s = p * WEITE;
      const vorwaerts = s > davor;
      const oben = m.oben;

      /* Schritte unten */
      let jetzt = -1;
      schritte.forEach((li, i) => {
        const da = s >= SCHRITT[i];
        if (da) jetzt = i;
        if (li.da !== da) { li.da = da; li.classList.toggle('da', da); }
        const an = teil(s, SCHRITT[i], SCHRITT[i + 1]).toFixed(3);
        if (li.an !== an) { li.an = an; li.style.setProperty('--an', an); }
      });
      if (buehne.jetzt !== jetzt) { buehne.jetzt = jetzt; schritte.forEach((li, i) => li.classList.toggle('jetzt', i === Math.max(0, jetzt))); }

      /* Überschrift geht mit dem Scrollen hinaus */
      if (!LQ.ruhig.matches) zeige(kopf, s < 1.15);
      if (s < 1.15) setze(kopf, `translate3d(0,${(-s * H * EILE).toFixed(1)}px,0)`);

      /* Das Gespräch */
      const q = teil(s, Z.rede, Z.stille);
      const redeDa = s > 0.28 && s < Z.zug[1] + 0.18;
      zeige(rede, redeDa);
      if (redeDa) {
        deck(rede.firstElementChild, Math.min(stufe(s, 0.34, 0.44), 1 - stufe(s, Z.zug[0], Z.zug[0] + 0.1)));
        for (let i = 0; i < wort.length; i++) {
          const w = wort[i];
          const da = klemme((q - w.zeit) * 26);
          if (w.wahl) continue;
          const f = teil(s, Z.zug[0] + 0.02 + (w.a.x / W) * -0.03 + 0.03 * ((i * 7) % 5) / 5, Z.zug[1] + 0.12);
          const dreh = (((i * 37) % 17) / 8.5 - 1) * 70;
          deck(w.el, da * (1 - stufe(f, 0.55, 1)));
          setze(w.el, f ? `translate3d(${((((i * 23) % 11) / 5.5 - 1) * 26 * f).toFixed(1)}px,${(f * f * H * 0.62).toFixed(1)}px,0) rotate(${(dreh * f * f).toFixed(1)}deg)` : da < 1 ? `translate3d(0,${((1 - da) * 9).toFixed(1)}px,0)` : 'none');
        }
      }

      /* Die Schnur: Höhe im jetzigen Moment */
      const hochT = teil(s, Z.hoch[0], Z.hoch[1]);
      const yL = misch(m.linie, oben, hochT < 1 ? ueber(raus(hochT) * 0.5 + stufe(hochT, 0, 1) * 0.5, 0.7) : 1);

      /* Gute Worte: Gespräch, Satz, Website */
      const fliegtDa = s > 0.3 && s < Z.wisch[1] + 0.02;
      zeige(fliegt, fliegtDa);
      const zettelDa = stufe(s, Z.satz[1] - 0.16, Z.satz[1] + 0.04) * (1 - stufe(s, Z.hoch[0], Z.hoch[0] + 0.1));
      const zettelY = m.zettel.map((z, i) => { const da = stufe(s, Z.satz[0] + 0.16 + i * 0.03, Z.satz[1] + 0.02 + i * 0.03); return linieBei(z.x, s, yL) - m.linie - (1 - ueber(da, 1.1)) * 30; });
      if (fliegtDa) for (const f of worteAlle) {
        const v = f.nr * 0.012;
        const e1 = f.neu ? 1 : teil(s, Z.satz[0] + v, Z.satz[0] + v + 0.24);
        const e2 = f.c ? teil(s, Z.flug[0] + 0.02 + v * 0.9, Z.flug[0] + v * 0.9 + 0.3) : 0;
        const a = f.A, b = f.B, z = f.C;
        const k1 = e1 < 1 ? ueber(raus(e1), 0.55) : 1, k2 = stufe(e2, 0, 1) * 0.35 + ueber(raus(e2), 0.35) * 0.65;
        const lose = f.g === 4 ? linieBei(b.x + b.w / 2, s, yL) - m.linie : zettelY[f.g];
        let x = misch(a.x, b.x, k1), y = misch(a.b, b.b + lose, k1), g = misch(a.fs, b.fs, k1);
        y -= Math.sin(Math.PI * e1) * H * 0.05 * (1 + (f.nr % 3) * 0.5);
        if (e2 > 0) {
          x = misch(x, z.x, k2); y = misch(misch(b.b, y, 1 - klemme(e2 * 6)), z.b, k2); g = misch(g, z.fs * (f.passt || 1), k2);
          y -= Math.sin(Math.PI * e2) * H * 0.05;
          x += Math.sin(Math.PI * e2) * ((f.nr % 2) - 0.5) * 40;
        }
        const da = f.neu ? 1 : klemme((q - f.wort.zeit) * 26);
        let sicht = da, kipp = 0;
        if (f.g === OPA) {
          // Die alten Worte fallen durchgestrichen herunter, die neuen klappen an ihrer Stelle auf
          const e = f.neu ? teil(s, Z.wandel[0] + 0.1 + f.i * 0.02, Z.wandel[1] - 0.12 + f.i * 0.02) : teil(s, Z.wandel[0] + f.i * 0.01, Z.wandel[0] + 0.15 + f.i * 0.01);
          if (f.neu) { sicht = stufe(e, 0, 0.5); y -= (1 - ueber(raus(e), 1.4)) * f.B.fs * 0.9; }
          else { sicht = da * (1 - stufe(e, 0.35, 1)); y += e * e * H * 0.2; kipp = e * e * (f.i % 2 ? 24 : -30); }
        }
        deck(f.el, sicht);
        const k = g / f.fs;
        const dreh = (kipp + Math.sin(Math.PI * e1) * ((f.nr * 5) % 7 - 3) * 2.4 + Math.sin(Math.PI * e2) * ((f.nr * 3) % 5 - 2) * 3).toFixed(2);
        setze(f.el, `translate3d(${x.toFixed(2)}px,${(y - f.hoehe * f.fs * k + (1 - da) * 9).toFixed(2)}px,0) scale(${k.toFixed(4)}) rotate(${dreh}deg)`);
      }

      /* Fenster rollt sich ab */
      const rollT = teil(s, Z.roll[0], Z.roll[1]);
      const auf = stufe(rollT, 0, 1);
      const F = m.fenster;
      const fensterDa = s > Z.roll[0] && rollT > 0;
      for (const e of [fenster, vorn, rolle]) zeige(e, fensterDa);
      const wT = teil(s, Z.wisch[0], Z.wisch[1]);
      const wisch = stufe(wT, 0, 1) * 0.7 + wT * 0.3;
      const xW = misch(m.seite.x, m.seite.x + m.seite.w, wisch);
      const fensterY = fensterDa ? linieBei(F.x + F.w / 2, s, yL) - oben - durchhang(0.5, s) : 0;
      const fT = `translate3d(0,${fensterY.toFixed(2)}px,0) rotate(${pendel.f.w.toFixed(4)}rad)`;
      if (fensterDa) {
        const tief = Math.max(0, F.h * auf);
        const zu = auf < 1 ? `inset(0 0 ${(F.h - tief).toFixed(1)}px 0)` : 'none';
        if (fenster.zu !== zu) { fenster.zu = zu; fenster.style.clipPath = zu; }
        setze(fenster, fT);
        setze(vorn, fT);
        deck(rolle, 1 - stufe(s, Z.wisch[0] - 0.05, Z.wisch[0] + 0.02));
        setze(rolle, `translate3d(${F.x - 4}px,${(F.y + tief - rolle.offsetHeight / 2 + fensterY).toFixed(1)}px,0)`);
        const wi = `inset(0 ${(m.seite.w * (1 - wisch)).toFixed(1)}px 0 0)`;
        if (fertig.wi !== wi) { fertig.wi = wi; fertig.style.clipPath = wisch < 1 ? wi : 'none'; fliegt.style.clipPath = wisch > 0 ? `inset(0 0 0 ${xW.toFixed(1)}px)` : 'none'; }
        // Der Punkt wird zum Knopf
        const kT = teil(s, Z.knopf[0] + 0.04, Z.knopf[1] + 0.03);
        const K = m.knopf;
        const kr = misch(m.r, Math.hypot(K.w, K.h) / 2 + 4, stufe(kT, 0, 1));
        const kz = kT <= 0 ? 'circle(0px)' : kT < 1 ? `circle(${kr.toFixed(1)}px at 50% 50%)` : 'none';
        if (knopf.zu !== kz) { knopf.zu = kz; knopf.style.clipPath = kz; }
        const druck = Math.max(0, 1 - Math.abs(s - Z.druck) / 0.05);
        setze(knopf, druck ? `scale(${(1 - druck * 0.07).toFixed(3)})` : 'none');
      }

      /* Handy fällt an seiner Schnur herein */
      const hT = teil(s, Z.handy[0], Z.handy[1]);
      const handyDa = hT > 0;
      zeige(handy, handyDa);
      let hy = 0;
      if (handyDa) {
        hy = (1 - ueber(raus(hT), 1.2)) * -(m.handy.y + m.handy.h + 60) + linieBei(m.handy.x + m.handy.w / 2, s, yL) - oben;
        setze(handy, `translate3d(0,${hy.toFixed(2)}px,0) rotate(${pendel.h.w.toFixed(4)}rad)`);
        post.classList.toggle('da', s >= Z.nachricht);
        antwort.classList.toggle('da', s >= Z.antwort);
      }

      /* Ereignisse */
      ruck(s, Z.zug[1], (r) => { zupfe(W * 0.8, 900 * r, 0.05); zupfe(W * 0.35, -520 * r, 0.09); puste(W / 2, m.linie, 170, 120, W); LQ.klang && LQ.klang.schnur(0.9); });
      ruck(s, Z.streich[1], (r) => { zupfe(m.zettel[OPA].x, 340 * r, 0.04); LQ.klang && LQ.klang.schnur(0.4); });
      ruck(s, Z.wandel[1], (r) => { zupfe(m.zettel[OPA].x, -620 * r, 0.05); puste(m.zettel[OPA].x, m.linie, 40, 70, m.zettel[OPA].w); LQ.klang && LQ.klang.holz(0.5, 1.2); });
      ruck(s, Z.punkt[1] - 0.09, () => zupfe(m.satzEnde.x, 420, 0.03));
      ruck(s, Z.punkt[1], () => { zupfe(m.satzEnde.x, 220, 0.03); puste(m.satzEnde.x, m.linie, 26, 60); LQ.klang && LQ.klang.holz(0.4, 1.4); });
      ruck(s, Z.hoch[1], (r) => { zupfe(W * 0.5, -700 * r, 0.12); puste(W / 2, oben, 90, 90, W); LQ.klang && LQ.klang.schnur(0.6); });
      ruck(s, Z.roll[1], () => { zupfe(F.x + F.w * 0.1, 260, 0.05); zupfe(F.x + F.w * 0.9, 260, 0.05); });
      ruck(s, Z.handy[0] + 0.13, () => { zupfe(m.handy.x + m.handy.w / 2, 760, 0.05); pendel.h.v += 0.9; puste(m.handy.x + m.handy.w / 2, oben, 40, 80, 60); LQ.klang && LQ.klang.schnur(0.5); });
      ruck(s, Z.druck, () => LQ.klang && LQ.klang.klick(true));
      ruck(s, Z.nachricht, (r) => { pendel.h.v -= 0.5 * r; });
      ruck(s, Z.letzter[1], () => { pendel.f.v += 0.05; zupfe(F.x + F.w * 0.5, 160, 0.1); LQ.klang && LQ.klang.holz(0.9, 0.9); });

      if (mx > 0 && my > -100) {
        const yl = s > Z.zug[1] ? linieBei(mx, s, yL) : -1e4;
        if (Math.abs(my - yl) < 26 && Math.abs(mv) > 1) { zupfe(mx, klemme(mv, -26, 26) * 22, 0.035); if (Math.abs(mv) > 5) { puste(mx, yl, 6, 50); LQ.klang && LQ.klang.schnur(klemme(Math.abs(mv) / 40, 0.1, 0.6)); } }
        if (handyDa && hT === 1 && mx > m.handy.x && mx < m.handy.x + m.handy.w && my > m.handy.y) pendel.h.v += klemme(mv, -20, 20) * 0.002;
        mv = 0;
      }
      schwinge(dt);
      for (const [o, feder, daempf] of [[pendel.f, 30, 2.4], [pendel.h, 34, 1.5]]) { o.v += (-o.w * feder - o.v * daempf) * dt; o.w += o.v * dt; }

      /* Dach */
      if (dach && fensterDa) {
        // Wer schnell scrollt, überspringt den Moment, in dem das Foto entsteht: dann wird er kurz nachgeholt
        if (!foto.gemalt && s >= Z.letzter[0]) dach.zeichne(Z.letzter[0] - 0.01, t, false, fT, 1, hy);
        dach.zeichne(s, t, vorwaerts, fT, wisch, hy);
      }

      /* ---------- Faden und Punkt ---------- */
      c.setTransform(d, 0, 0, d, 0, 0);
      c.clearRect(0, 0, W, H);
      c.strokeStyle = c.fillStyle = LIME;
      c.lineCap = c.lineJoin = 'round';
      const dick = handyklein ? 2.4 : 3;
      let px = 0, py = 0, pr = m.r, psx = 1, psy = 1, punktDa = true;
      const kopfY = m.kopf.y - s * H * EILE;

      if (s < Z.zug[1]) {
        const start = [m.kopf.x, Math.max(-40, kopfY)];
        const zugT = teil(s, Z.zug[0], Z.zug[1]);
        if (s <= Z.los) { px = m.kopf.x; py = kopfY; }
        else {
          // Vom Punkt der Überschrift herunter zum ersten Wort
          const a = [m.anfang.x, m.anfang.y];
          const e = teil(s, Z.los, Z.rede);
          const y0 = start[1];
          const c1 = [start[0] + W * 0.04, Math.max(y0 + H * 0.2, misch(y0, a[1], 0.62))], c2 = [a[0] - Math.min(W * 0.09, a[0] - 6), a[1] - H * 0.09];
          const anlauf = [];
          const bis = e * e * (1.7 - 0.7 * e);
          for (let i = 0; i <= 40; i++) { const u = (i / 40) * bis, v = 1 - u; anlauf.push([v * v * v * start[0] + 3 * v * v * u * c1[0] + 3 * v * u * u * c2[0] + u * u * u * a[0], v * v * v * y0 + 3 * v * v * u * c1[1] + 3 * v * u * u * c2[1] + u * u * u * a[1]]); }
          if (zugT <= 0) {
            strich(anlauf, dick * 0.6, 0.55);
            [px, py] = anlauf[40];
            if (e >= 1) {
              const h = aufWeg(q), P = weg.P;
              let lose = [[P[0].x, P[0].y]], art = 0;
              const los2 = () => { strich(lose, art ? dick * 1.25 : dick * 0.6, art ? 1 : 0.55); lose = [lose[lose.length - 1]]; };
              for (let i = 1; i <= h.i; i++) { if (P[i].art !== art) { los2(); art = P[i].art; } lose.push([P[i].x, P[i].y]); }
              const an = P[Math.min(P.length - 1, h.i + 1)].art;
              if (an !== art) { los2(); art = an; }
              lose.push([h.x, h.y]);
              los2();
              px = h.x; py = h.y;
              // hüpft unter den Füllworten, liegt unter den guten Worten an
              if (!art && q < 1) py -= Math.abs(Math.sin(h.x * 0.045)) * pr * 0.9;
              if (q >= 1) py -= Math.max(0, Math.sin(t * 5)) * pr * 0.35;
            }
          } else {
            // Straff ziehen: Jeder Punkt sucht seinen Platz auf der Linie, hinten zuerst
            const P = weg.P, zz = rein(zugT) * 0.75 + stufe(zugT, 0, 1) * 0.25;
            px = misch(P[P.length - 1].x, W + 60, zz);
            py = misch(P[P.length - 1].y, m.linie, raus(klemme(zugT * 1.25)));
            const voll = [];
            const alle = [...anlauf.map(([x, y], i) => ({ x, y, f: (i / 40) * 0.12 })), ...P.map((o) => ({ x: o.x, y: o.y, f: 0.12 + (o.l / weg.lang) * 0.88 }))];
            for (const o of alle) { const e2 = stufe(zugT, 0.05 + (1 - o.f) * 0.32, 0.6 + (1 - o.f) * 0.4); voll.push([misch(o.x, misch(-30, px, o.f), e2), misch(o.y, misch(m.linie, py, o.f), e2)]); }
            strich(voll, dick, misch(0.6, 1, zugT));
          }
        }
      } else {
        // Gespannte Linie über die ganze Breite
        const linie = [];
        for (let i = 0; i <= N; i++) { const x = (i / N) * W; linie.push([i === 0 ? -4 : i === N ? W + 4 : x, yL + ys[i] + durchhang(i / N, s)]); }
        // Schnüre: Zettel, Fenster, Handy
        if (zettelDa > 0.01) m.zettel.forEach((z, i) => { const an = i === OPA && m.haken >= 0 ? m.haken : -1; const y = an < 0 ? linieBei(z.x, s, yL) : m.zettel[an].y + m.zettel[an].h + zettelY[an]; const e = z.y + zettelY[i]; if (e > y) strich([[z.x, y], [z.x, e - 1]], dick * 0.6, zettelDa); });
        // Der Faden streicht durch, was nur nebenbei gesagt war. Der Strich fällt mit den Worten.
        const st = teil(s, Z.streich[0], Z.streich[1]), weg2 = teil(s, Z.wandel[0], Z.wandel[0] + 0.12);
        if (st > 0 && weg2 < 1) {
          const a = opa[0].B, b2 = opa[opa.length - 1].B, x0 = a.x - a.fs * 0.2, x1 = b2.x + b2.w + a.fs * 0.2, y = a.b - a.fs * 0.26 + zettelY[OPA] + weg2 * weg2 * H * 0.1;
          strich([[x0, y + a.fs * 0.06], [misch(x0, x1, stufe(st, 0, 1)), y - a.fs * 0.06 * st]], dick * 1.1, 1 - weg2);
        }
        if (fensterDa) for (const u of [0.08, 0.92]) { const x = F.x + F.w * u; strich([[x, linieBei(x, s, yL)], [x - Math.sin(pendel.f.w) * 20, F.y + fensterY + (u - 0.5) * F.w * Math.sin(pendel.f.w) + 1]], dick * 0.7); }
        if (handyDa) { const x = m.handy.x + m.handy.w / 2; strich([[x, linieBei(x, s, yL)], [x, m.handy.y + hy + 1]], dick * 0.7); }
        strich(linie, dick);

        const bodenY = (x) => linieBei(x, s, yL) - pr - dick / 2;
        if (s < Z.punkt[0]) { px = W + 60; py = m.linie; punktDa = false; }
        else if (s < Z.hoch[0] + 0.04) {
          // Zurückgeschleudert, zweimal aufgesetzt, sitzt als Punkt hinter dem Satz
          const e = teil(s, Z.punkt[0], Z.punkt[1]);
          pr = m.rSatz;
          px = misch(W + 60, m.satzEnde.x, raus(e));
          const huepf = e < 0.52 ? Math.sin((e / 0.52) * Math.PI) * H * 0.17 : e < 0.82 ? Math.sin(((e - 0.52) / 0.3) * Math.PI) * H * 0.055 : Math.sin(((e - 0.82) / 0.18) * Math.PI) * H * 0.014;
          py = bodenY(px) - huepf;
          const st = Math.max(0, 1 - Math.abs(e - 0.52) / 0.05) * 0.3; psx = 1 + st; psy = 1 - st; py += pr * st;
        } else if (s < Z.wisch[0] - 0.04) {
          // Springt an die Walze und zieht das Fenster herunter
          const e = teil(s, Z.hoch[0] + 0.04, Z.roll[0] + 0.09);
          const zx = F.x + F.w / 2, zy = F.y + F.h * auf + fensterY + rolle.offsetHeight / 2 + 16;
          pr = misch(m.rSatz, m.r, stufe(e, 0, 1));
          px = misch(m.satzEnde.x, zx, stufe(e, 0, 1));
          py = misch(bodenY(m.satzEnde.x), zy, stufe(e, 0, 1)) - Math.sin(Math.PI * e) * H * 0.1;
          if (e >= 1) strich([[zx, zy - 16], [zx, zy - pr]], dick * 0.7);
        } else if (s < Z.knopf[0]) {
          // Zieht die Farbe über die Seite
          const S = m.seite, e = teil(s, Z.wisch[0] - 0.04, Z.wisch[0] + 0.01);
          const vx = F.x + F.w / 2, vy = F.y + F.h + fensterY + rolle.offsetHeight / 2 + 16;
          pr = m.r;
          px = misch(vx, xW, stufe(e, 0, 1)); py = misch(vy, S.y + S.h, stufe(e, 0, 1)) - Math.sin(Math.PI * e) * 40;
          if (e >= 1) { py = S.y + S.h; strich([[xW, S.y], [xW, S.y + S.h]], dick); }
          else if (e > 0.6) strich([[xW, S.y], [xW, misch(S.y, S.y + S.h, (e - 0.6) / 0.4)]], dick);
        } else if (s < Z.knopf[1]) {
          const S = m.seite, K = m.knopf, e = teil(s, Z.knopf[0], Z.knopf[0] + 0.06);
          px = misch(S.x + S.w, K.x + K.w / 2, stufe(e, 0, 1)); py = misch(S.y + S.h, K.y + K.h / 2 + fensterY, stufe(e, 0, 1)) - Math.sin(Math.PI * e) * H * 0.12;
          punktDa = e < 1;
        } else if (s >= Z.post[0] && s < Z.nachricht) {
          // Der Knopf ist gedrückt: Die Anfrage fliegt aufs Handy
          const K = m.knopf, e = teil(s, Z.post[0], Z.post[1]), M = m.marke;
          const a = [K.x + K.w / 2, K.y + K.h / 2 + fensterY], b = [M.x, M.y + hy], o = [misch(a[0], b[0], 0.45), Math.min(a[1], b[1]) - H * 0.16];
          const wo = (u) => { const v = 1 - u; return [v * v * a[0] + 2 * v * u * o[0] + u * u * b[0], v * v * a[1] + 2 * v * u * o[1] + u * u * b[1]]; };
          const kopfT = stufe(e, 0, 0.92), schwanz = stufe(e, 0.35, 1), sp = [];
          for (let i = 0; i <= 26; i++) sp.push(wo(misch(schwanz, kopfT, i / 26)));
          strich(sp, dick);
          [px, py] = wo(kopfT);
          pr = misch(m.r, M.r, e);
        } else punktDa = false;
      }
      if (punktDa) kugel(px, py, pr, psx, psy);

      for (let i = staub.length - 1; i >= 0; i--) {
        const k = staub[i];
        k.l += dt / k.d;
        if (k.l >= 1) { staub[i] = staub[staub.length - 1]; staub.pop(); continue; }
        k.vx *= 1 - 2.2 * dt; k.vy += (60 - k.vy * 1.6) * dt;
        k.x += k.vx * dt; k.y += k.vy * dt;
        c.globalAlpha = (1 - k.l) * 0.8;
        c.fillRect(k.x, k.y, k.g, k.g);
      }
      c.globalAlpha = 1;
      davor = s;
    }

    /* =====================================================================
       Das Dach: Latten, Biberschwänze, First. Reihe für Reihe von der Traufe nach oben.
       ===================================================================== */
    function baueDach(flaeche) {
      const V = LQ.V;
      const klein = W < 760;
      const A = (44 * Math.PI) / 180, SP = klein ? 17 : 28, R = 13, B = 0.43, REIHE = 0.375, L = 0.49;
      const S0 = R * REIHE;
      const hoch = [0, Math.sin(A), -Math.cos(A)], raus3 = [0, Math.cos(A), Math.sin(A)];
      const P = (u, s, n) => [u, s * hoch[1] + n * raus3[1], s * hoch[2] + n * raus3[2]];
      const wz = LQ.wuerfel(77);
      const teile = [], nr = {};
      const neu = (g, o) => { (nr[g] = nr[g] || []).push(teile.length); teile.push(o); };
      const breit = SP * B;
      neu('bahn', { b: breit + 2, h: 0.02, l: S0 + 0.6, stoff: 6, saat: 1 });
      const SPARREN = Math.ceil((breit + 1.4) / 0.78);
      for (let i = 0; i < SPARREN; i++) neu('sparren', { b: 0.075, h: 0.06, l: S0 + 0.6, saat: 3 + i * 1.7 });
      for (let r = 0; r < R; r++) neu('latte', { b: 0.055, h: 0.04, l: breit + 2, saat: 40 + r * 2.3 });
      const ziegel = [];
      for (let r = 0; r < R; r++) for (let k = 0; k < SP; k++) {
        ziegel.push({ r, k, u: (k - (SP - 1) / 2 + (r % 2 ? 0.5 : 0)) * B, z: [wz(), wz(), wz(), wz()], saat: 1 + wz() * 800, luecke: false });
        neu('ziegel', { b: B - 0.008, h: 0.036, l: L, stoff: 5, saat: ziegel[ziegel.length - 1].saat, kante: 0.006 });
      }
      const FIRST = Math.ceil(breit / 0.36) + 1;
      for (let k = 0; k < FIRST; k++) { const sa = 1 + wz() * 800; for (let j = 0; j < 4; j++) neu('first', { b: 0.105, h: 0.03, l: 0.4, stoff: 7, saat: sa, kante: 0.004 }); }
      const b = new LQ.Buehne(flaeche, teile, { schatten: klein ? 1024 : 2048, umfang: klein ? 4.4 : 5.6, dichteMax: klein ? 2 : 1.6 });
      b.setze(nr.bahn[0], LQ.strecke(P(0, S0 + 0.3, -0.13), P(0, -0.3, -0.13), raus3));
      nr.sparren.forEach((i, k) => { const u = (k - (SPARREN - 1) / 2) * 0.78; b.setze(i, LQ.strecke(P(u, S0 + 0.3, -0.09), P(u, -0.3, -0.09), raus3)); });

      const D = { b, alt: '', heb: new Float32Array(ziegel.length) };
      let bk = null, rechts, auf3, vor3, auge, fovF, versatz = [0, 0], fov, sicht;
      D.kamera = () => {
        const S = m.seite, hochkant = S.w / S.h < 1.15;
        const yaw = hochkant ? -0.26 : -0.32, ab = hochkant ? 7.6 : 7.4, neig = 0.3;
        // In einem flachen Fenster rückt die Kamera näher, damit links und rechts nie der Rand des Daches zu sehen ist
        fovF = hochkant ? 0.66 : 2 * Math.atan(Math.tan(0.3) * Math.min(1, (1.86 * S.h) / S.w));
        const ziel = P(hochkant ? 0.1 : -0.5, S0 * 0.62, 0);
        auge = [ziel[0] + Math.sin(yaw) * Math.cos(neig) * ab, ziel[1] + Math.sin(neig) * ab, ziel[2] + Math.cos(yaw) * Math.cos(neig) * ab];
        fov = 2 * Math.atan((Math.tan(fovF / 2) * H) / S.h);
        const vx = hochkant ? 0 : 0.02, vy = hochkant ? -0.56 : -0.72;
        versatz = [((S.x + S.w / 2) / W) * 2 - 1 + (vx * S.w) / W, 1 - ((S.y + S.h / 2) / H) * 2 + (vy * S.h) / H];
        const z = V.eins(V.minus(auge, ziel));
        rechts = V.eins(V.kreuz([0, 1, 0], z)); auf3 = V.kreuz(z, rechts); vor3 = V.mal ? V.mal(z, -1) : [-z[0], -z[1], -z[2]];
        bk = { auge, ziel, fov, versatz, boden: false, sonne: [-0.78, 0.46, 0.14], schattenMitte: P(0, S0 * 0.5, 0), sonneFarbe: [2.3, 1.88, 1.33], himmel: [0.29, 0.35, 0.44], grund: [0.2, 0.15, 0.1] };
        b.kamera(bk);
        // Der First bleibt unter der letzten Zeile Text
        let first = 1e4;
        for (let u = -breit / 2; u <= breit / 2; u += 0.3) { const [x, y] = b.wo(P(u, S0 + 0.12, 0.16)); if (x > S.x && x < S.x + S.w) first = Math.min(first, y); }
        const zuHoch = m.zeileUnten + S.h * 0.025 - first;
        if (zuHoch > 0) { versatz[1] -= (2 * zuHoch) / H; b.kamera(bk); }
        // Wo auf dem Bild liegt jeder Ziegel? Für den Zeiger, und um die Lücke an eine gute Stelle zu setzen
        const hier = [S.x + S.w * (hochkant ? 0.36 : 0.72), S.y + S.h * (hochkant ? 0.82 : 0.84)];
        let nah = 1e9, l = 0;
        ziegel.forEach((o, i) => {
          o.bild = b.wo(P(o.u, o.r * REIHE + L * 0.4, 0.05));
          o.luecke = false;
          const w = Math.hypot(o.bild[0] - hier[0], (o.bild[1] - hier[1]) * 1.6);
          if (w < nah) { nah = w; l = i; }
        });
        ziegel[l].luecke = true;
        // Der neue Ziegel ist heller als die alten
        ziegel.forEach((o, i) => { b.daten[nr.ziegel[i] * 20 + 13] = o.luecke ? 950 : o.saat; });
        sicht = { rechts: (1 + versatz[0]) * 0.5 * W, fx: Math.tan(fov / 2) * (W / H), fy: Math.tan(fov / 2) };
      };
      // Punkt im Raum hinter einer Stelle auf der Bühne, in dieser Entfernung vor der Kamera
      const hinter = (x, y, weit) => { const nx = (x / W) * 2 - 1 - versatz[0], ny = 1 - (y / H) * 2 - versatz[1]; const v = [0, 1, 2].map((i) => vor3[i] + rechts[i] * nx * sicht.fx + auf3[i] * ny * sicht.fy); return [auge[0] + v[0] * weit, auge[1] + v[1] * weit, auge[2] + v[2] * weit]; };

      // Die Kreideskizze, bevor die Farbe kommt: Umriss und Reihen
      D.skizze = () => {
        const S = m.seite, zu = (p) => { const [x, y] = b.wo(p); return `${(x - S.x).toFixed(1)} ${(y - S.y).toFixed(1)}`; };
        const l = -breit / 2, r = breit / 2 + 0.2;
        let t = `M${zu(P(l, 0, 0))}L${zu(P(l, S0, 0))}L${zu(P(r, S0, 0))}L${zu(P(r, 0, 0))}`;
        for (let i = 1; i < R; i++) t += `M${zu(P(l, i * REIHE, 0))}L${zu(P(r, i * REIHE, 0))}`;
        return t;
      };

      const lerne = (a, c2, t) => V.eins(V.misch(a, c2, t));
      const runter = V.eins(V.minus(P(0, 0, 0.052), P(0, L, 0)));
      let ausloeser = -1;
      D.zeichne = (s, zeit, vorwaerts, fT, wisch, hy) => {
        // Latten schieben sich mit der Farbe herein, dann fliegen die Ziegel
        let lebt = b.stoesse.length > 0;
        let hebt = 0;
        const zeigerDa = s > Z.ziegel[1] && mx > m.seite.x && mx < m.seite.x + m.seite.w && my > m.seite.y && my < m.seite.y + m.seite.h;
        const weite = klein ? 60 : 92;
        for (let i = 0; i < ziegel.length; i++) {
          const o = ziegel[i];
          const zu = zeigerDa ? Math.exp(-(Math.pow(o.bild[0] - mx, 2) + Math.pow(o.bild[1] - my, 2)) / (weite * weite)) : 0;
          D.heb[i] += (zu - D.heb[i]) * 0.14;
          if (D.heb[i] < 0.002) D.heb[i] = 0; else hebt++;
        }
        const stand = `${s.toFixed(4)}|${fT}|${wisch.toFixed(3)}|${b.guete}|${hy.toFixed(1)}`;
        if (stand === D.alt && !lebt && !hebt && !D.hob) return;
        D.alt = stand; D.hob = hebt;
        if (LQ.guete !== b.guete) b.groesse();
        setze(flaeche, fT);
        const da = wisch > 0;
        zeige(flaeche, da);
        if (!da) return;

        nr.latte.forEach((i, r) => { const e = raus(teil(s, Z.wisch[0] + 0.05 + r * 0.014, Z.wisch[0] + 0.22 + r * 0.014)); const x = (1 - e) * 9; b.setze(i, LQ.strecke(P(-breit / 2 - 1 + x, r * REIHE + 0.36, -0.04), P(breit / 2 + 1 + x, r * REIHE + 0.36, -0.04), raus3), e > 0 ? 1 : 0); });

        const [z0, z1] = Z.ziegel, spanne = z1 - z0 - 0.15;
        nr.ziegel.forEach((i, k) => {
          const o = ziegel[k];
          const s0 = o.r * REIHE;
          const wackel = (o.z[0] - 0.5) * 0.006, schief = (o.z[1] - 0.5) * 0.012;
          let q, von, d0, n0;
          if (o.luecke) {
            q = teil(s, Z.letzter[0], Z.letzter[1]);
            von = hinter(m.foto.x, m.foto.y + hy, 4.1);
            d0 = V.eins([0.3, -0.9, 0.3]); n0 = V.eins([0.1, 0.3, 1]);
          } else {
            const reihe = (o.r + (o.k / SP) * 0.9 + o.z[2] * 0.5) / (R + 1.4);
            q = teil(s, z0 + reihe * spanne, z0 + reihe * spanne + 0.15 + o.z[3] * 0.02);
            von = hinter(W * (1.06 + o.z[0] * 0.3), H * (0.02 + o.z[1] * 0.5), 3.4 + o.z[2] * 2.2);
            d0 = V.eins([o.z[0] - 0.5, o.z[1] - 0.5, o.z[2] - 0.5]); n0 = V.eins([o.z[1] - 0.5, 0.4 - o.z[2], o.z[3] - 0.3]);
          }
          if (q <= 0) { b.setze(i, LQ.strecke([0, -9, 0], [0, -9, 1], [0, 1, 0]), 0, 0); return; }
          if (q >= 1) {
            const h = D.heb[k];
            const n = h * 0.34;
            b.setze(i, LQ.strecke(P(o.u + schief, s0 + L, wackel + h * 0.05), P(o.u - schief, s0 + h * 0.06, 0.052 + wackel + n), raus3), 1, 0);
            return;
          }
          // Anflug, dann von oben auf die Latte rutschen und einhängen
          const e = Math.min(1, q / 0.78), fl = 1 - Math.pow(1 - e, 2.3), sitz = stufe(q, 0.78, 1);
          const ruhe = P(o.u, s0 + L / 2 + 0.16 * (1 - sitz), 0.026 + wackel + 0.16 * (1 - sitz));
          const mitte = V.misch(von, ruhe, fl);
          mitte[1] += Math.sin(Math.PI * e) * (o.luecke ? 0.5 : 0.7);
          const dr = lerne(d0, runter, stufe(e, 0.1, 1)), n = lerne(n0, raus3, stufe(e, 0.05, 0.95));
          b.setze(i, LQ.strecke(V.plus(mitte, dr, -L / 2), V.plus(mitte, dr, L / 2), n), 1, e < 0.97 && o.bild[1] < m.seite.y + m.seite.h && o.bild[0] > m.seite.x ? 1 : 0);
        });
        nr.first.forEach((i, j) => {
          const k = j >> 2, w = ((j % 4) - 1.5) * 0.62, u = (k - (FIRST - 1) / 2) * 0.36;
          const e = teil(s, z1 - 0.1 + (k / FIRST) * 0.05, z1 - 0.03 + (k / FIRST) * 0.05);
          const c0 = P(0, S0 + 0.12, -0.02), o = [0, Math.cos(w), Math.sin(w)], ho = (1 - raus(e)) * 1.1;
          b.setze(i, LQ.strecke([u - 0.2, c0[1] + o[1] * 0.125 + ho, c0[2] + o[2] * 0.125], [u + 0.2, c0[1] + o[1] * 0.143 + ho, c0[2] + o[2] * 0.143], o), e > 0 ? 1 : 0, 0);
        });

        // Klack: Beim Einhängen staubt es, und das Holz klingt
        const reiheJetzt = Math.floor(teil(s, z0, z1) * R);
        if (vorwaerts && davor >= 0 && reiheJetzt !== ausloeser && s < z1) { LQ.klang && LQ.klang.holz(0.35, 1.25 + Math.random() * 0.4); }
        ausloeser = reiheJetzt;
        if (davor >= 0 && davor < Z.letzter[1] && s >= Z.letzter[1]) { const o = ziegel.find((x) => x.luecke); b.stoss(P(o.u, o.r * REIHE + 0.05, 0.1), { wucht: 0.5, spreiz: [0.2, 0.04, 0.04], ton: [0.86, 0.5, 0.3], zahl: 160, korn: 0.8 }, zeit); }

        const S = m.seite, g = b.dichte;
        const links = S.x, re = S.x + S.w * wisch;
        bk.fenster = [links * g, (H - S.y - S.h) * g, re * g, (H - S.y) * g];
        bk.zeit = zeit;
        b.zeichne(bk);

        // Das Foto, das der Kunde schickt, ist das Loch im Dach
        if (s > z1 && s < Z.letzter[0] && !foto.gemalt) {
          const o = ziegel.find((x) => x.luecke), [x, y] = b.wo(P(o.u, o.r * REIHE + 0.24, 0)), w = (klein ? 96 : 150);
          const f2 = foto.getContext('2d');
          f2.drawImage(flaeche, (x - w / 2) * g, (y - w * 0.31) * g, w * g, w * 0.62 * g, 0, 0, foto.width, foto.height);
          foto.gemalt = true;
        }
      };
      return D;
    }

    /* Los, sobald die Seite zum ersten Mal zu sehen ist. Das Dach entsteht erst, wenn man in die Nähe kommt. */
    const decke = () => {
      if (!W) miss();
      const probe = document.createElement('canvas').getContext('webgl2');
      if (probe) {
        try {
          dach = baueDach($('.ab-dach', bild));
          dach.kamera();
          rohPfad.setAttribute('d', dach.skizze());
        } catch (e) { console.warn('Dach', e.message); dach = null; }
        const frei = probe.getExtension('WEBGL_lose_context');
        if (frei) frei.loseContext();
      }
      buehne.classList.toggle('ohne3d', !dach);
    };
    // Ohne Bewegung steht nur das Schlussbild da: Überschrift darüber, alle vier Schritte darunter
    if (LQ.ruhig.matches) { bahn.before(kopf); bahn.after($('.ab-schritte', ort)); }
    const akt = LQ.akt(bahn, lauf, buehne);
    const neu = () => { W = 0; };
    if (LQ.ruhig.matches) akt.p = 1;
    LQ.wenn('webdesign', () => {
      miss();
      const seher = new IntersectionObserver((e) => { if (!e.some((x) => x.isIntersecting)) return; seher.disconnect(); decke(); neu(); LQ.neuMessen(); }, { rootMargin: '150% 0px' });
      seher.observe(bahn);
      Promise.all([document.fonts.load('600 40px Outfit', 'Ihr'), document.fonts.load('800 40px First', 'Ihr')]).then(neu, neu);
    });
    LQ.faden = { akt, miss, m, lauf, springe() { davor = -1; }, get dach() { return dach; } };
  };
})();

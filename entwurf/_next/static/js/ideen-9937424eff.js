/* ideen.js
   Idee 4: Zimmerei (ein Haus richtet sich auf). Dazu die Leiste zu allen vier Beispielen.
   Die anderen drei stehen in maler.js, elektro.js und heizung.js.                                    */
(function () {
  'use strict';
  const LQ = window.LQ;
  const { klemme, stufe, misch, V } = LQ;
  const $ = (s, w = document) => w.querySelector(s);

  /* =====================================================================
     Idee 4: Zimmerei. Vom Riss auf dem Boden bis zum Richtbaum.
     ===================================================================== */
  function hausplan() {
    const L = 3.1, Q = 2.05, W = 2.3, S = 0.14; // halbe Länge, halbe Tiefe, Wandhöhe, Balkenmaß
    const FIRST = W + S + Q * 1.0;
    const teile = [];
    const neu = (gruppe, a, b, m = {}) => teile.push({ gruppe, a, b, ...m });
    const xs = [-L, -L / 3, L / 3, L];

    // Schwellen
    for (const z of [-Q, Q]) neu('schwelle', [-L - S / 2, S / 2, z], [L + S / 2, S / 2, z]);
    for (const x of [-L, L]) neu('schwelle', [x, S / 2, -Q + S / 2], [x, S / 2, Q - S / 2]);
    // Ständer
    for (const x of xs) for (const z of [-Q, Q]) neu('staender', [x, S, z], [x, W, z], { oben: [1, 0, 0] });
    neu('staender', [-L, S, 0], [-L, W, 0], { oben: [1, 0, 0] });
    neu('staender', [L, S, 0], [L, W, 0], { oben: [1, 0, 0] });
    // Rähm und Deckenbalken
    for (const z of [-Q, Q]) neu('raehm', [-L - S / 2, W + S / 2, z], [L + S / 2, W + S / 2, z]);
    for (const x of xs) neu('balken', [x, W + S * 1.5, -Q - S / 2], [x, W + S * 1.5, Q + S / 2]);
    // Streben in Lime: Sie halten alles gerade
    const k = 0.62;
    for (const z of [-Q, Q]) {
      neu('strebe', [-L + S / 2, W - k, z], [-L + k, W, z]); neu('strebe', [-L + S / 2, S + k, z], [-L + k, S, z]);
      neu('strebe', [L - S / 2, W - k, z], [L - k, W, z]); neu('strebe', [L - S / 2, S + k, z], [L - k, S, z]);
    }
    for (const x of [-L, L]) {
      neu('strebe', [x, W - k, -Q + S / 2], [x, W + S, -Q + k + S], {}); neu('strebe', [x, W - k, Q - S / 2], [x, W + S, Q - k - S], {});
      neu('strebe', [x, S + k, -Q + S / 2], [x, S, -Q + k], {}); neu('strebe', [x, S + k, Q - S / 2], [x, S, Q - k], {});
    }
    // Firstpfosten, First, Sparren, Latten
    for (const x of [-L, L]) neu('first', [x, W + S * 2, 0], [x, FIRST - S * 0.7, 0], { oben: [1, 0, 0] });
    neu('first', [-L - 0.42, FIRST - S * 0.2, 0], [L + 0.42, FIRST - S * 0.2, 0]);
    const n = 7;
    const ueber = 0.42;
    for (let i = 0; i < n; i++) {
      const x = -L - 0.3 + (i / (n - 1)) * (2 * L + 0.6);
      for (const s of [-1, 1]) neu('sparren', [x, W + S * 1.6 - ueber, s * (Q + ueber)], [x, FIRST + S * 0.55, s * 0.02], { oben: [0, 1, s], reihe: i });
    }
    const latten = 7;
    for (let i = 0; i < latten; i++) for (const s of [-1, 1]) {
      const t = 0.05 + (i / (latten - 1)) * 0.9;
      const y = misch(W + S * 1.6 - ueber, FIRST + S * 0.55, t) + S * 0.62, zz = misch(Q + ueber, 0.02, t) + S * 0.62;
      neu('latte', [-L - 0.46, y, s * zz], [L + 0.46, y, s * zz], { oben: [0, 1, s], reihe: i, seite: s });
    }
    // Richtbaum mit Bändern
    neu('baum', [L * 0.62, FIRST + 0.02, 0], [L * 0.62, FIRST + 1.25, 0], { oben: [1, 0, 0] });
    return { teile, L, Q, W, S, FIRST };
  }

  LQ.teile.Zimmerei = function () {
    const akt = $('#idee-zimmerei');
    const ort = $('.idee', akt);
    const canvas = $('.haus', ort);
    let b = null, plan = null, lagen = [], baum = [];
    let dreh = 0, dv = 0, zieht = null, B = 0, H = 0, gelandet = [];
    let bohle = 0, hoch = 100, unscharf = 3, neu = false, seit = -9, funke = 0, front0 = 0;

    // Der Firmenname als Vorlage fürs Einbrennen, weiß auf schwarz, so groß wie er auf die Bohle passt
    function schablone() {
      const d = Math.min(2, window.devicePixelRatio || 1);
      const c = LQ.leinwand(B * d, hoch * d), g = c.getContext('2d');
      const name = LQ.betrieb || 'Ihr Betrieb';
      g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height);
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      let best = null;
      for (const zeilen of [[name], LQ.inZeilen(name)]) {
        g.font = '100px Klotz, Rockwell, serif';
        const breit = Math.max(...zeilen.map((z) => g.measureText(z).width));
        const fs = Math.min((c.width * (B < 760 ? 0.89 : 0.8) / breit) * 100, (c.height * (zeilen.length > 1 ? 0.88 : 0.92)) / zeilen.length);
        if (!best || fs > best.fs * 1.05) best = { zeilen, fs };
      }
      g.font = best.fs.toFixed(1) + 'px Klotz, Rockwell, serif';
      const schritt = best.fs * 0.98, n = best.zeilen.length;
      best.zeilen.forEach((z, i) => g.fillText(z, c.width / 2, c.height / 2 + best.fs * 0.33 + (i - (n - 1) / 2) * schritt));
      unscharf = Math.max(1, Math.log2(best.fs * 0.10));
      b.tafel(c);
    }
    document.addEventListener('betrieb', () => { if (b && B) { schablone(); neu = true; } });

    // Ohne 3D: das fertige Wort und eine einfache Bohle mit dem Firmennamen
    function einfach() {
      const brett = document.createElement('p'), wort = document.createElement('span');
      brett.className = 'brett';
      brett.setAttribute('aria-hidden', 'true');
      wort.dataset.name = 'Ihr Betrieb';
      wort.textContent = LQ.betrieb || 'Ihr Betrieb';
      brett.append(wort);
      ort.append(brett);
      ort.classList.add('ohne-3d');
      const passe = () => { wort.style.fontSize = ''; const k = (ort.clientWidth * 0.9) / Math.max(1, wort.offsetWidth); if (k < 1) wort.style.fontSize = (k * 100).toFixed(1) + '%'; };
      document.fonts.load('60px Klotz', 'Ihr').then(passe, passe);
      addEventListener('resize', passe);
      document.addEventListener('betrieb', () => setTimeout(passe));
    }

    // Zeitfenster der Gruppen im Film
    const FILM = { riss: [0.02, 0.16], schwelle: [0.12, 0.24], staender: [0.2, 0.4], raehm: [0.36, 0.46], balken: [0.42, 0.52], strebe: [0.48, 0.66], first: [0.6, 0.7], sparren: [0.66, 0.84], latte: [0.78, 0.92], baum: [0.9, 0.98] };

    LQ.wenn('webdesign', () => {
      plan = hausplan();
      const { S } = plan;
      const balken = [];
      const zaehler = {};
      plan.teile.forEach((t) => {
        const l = V.lang(V.minus(t.b, t.a));
        const mass = { schwelle: [S, S], staender: [S, S], raehm: [S, S], balken: [S * 0.85, S], strebe: [S * 0.62, S * 0.8], first: [S, S * 1.1], sparren: [S * 0.6, S * 1.05], latte: [S * 0.42, S * 0.3], baum: [0.05, 0.05] }[t.gruppe];
        t.nr = zaehler[t.gruppe] = (zaehler[t.gruppe] || 0) + 1;
        t.m = LQ.strecke(t.a, t.b, t.oben || [0, 1, 0]);
        balken.push({ b: mass[0], h: mass[1], l, stoff: t.gruppe === 'strebe' ? 1 : 0, saat: balken.length * 1.93 + 0.7, kante: Math.min(mass[0], mass[1]) * 0.08 });
      });
      for (const t of plan.teile) t.zahl = zaehler[t.gruppe];
      // Tanne aus kurzen Zweigen und Bändern
      const mitte = [plan.L * 0.62, plan.FIRST + 0.05, 0];
      const w = LQ.wuerfel(5);
      for (let i = 0; i < 54; i++) {
        const h = i / 53, a = i * 2.39996;
        const r = 0.36 * (1 - h) + 0.05;
        const von = V.plus(mitte, [0, 0.28 + h * 0.95, 0]);
        const bis = V.plus(von, [Math.cos(a) * r, -r * 0.42 - 0.02, Math.sin(a) * r]);
        baum.push({ m: LQ.strecke(von, bis), t: 0.92 + h * 0.03 });
        balken.push({ b: 0.05 + 0.03 * w(), h: 0.045, l: V.lang(V.minus(bis, von)), stoff: 2, saat: i, kante: 0.004 });
      }
      for (let i = 0; i < 7; i++) {
        const a = i * 0.9 + 0.3, y = 0.42 + i * 0.11, r = 0.3 * (1 - i / 8) + 0.06;
        const von = V.plus(mitte, [Math.cos(a) * r, y, Math.sin(a) * r]);
        const bis = V.plus(von, [Math.cos(a) * 0.05, -0.3, Math.sin(a) * 0.05]);
        baum.push({ m: LQ.strecke(von, bis), t: 0.955 });
        balken.push({ b: 0.035, h: 0.006, l: 0.3, stoff: 3, saat: i, kante: 0.001 });
      }
      // Ganz vorn im Bild: die Bohle für den Firmennamen
      bohle = balken.length;
      balken.push({ b: 0.17, h: 0.2, l: 5, stoff: 4, saat: 21.4, kante: 0.006 });
      lagen = plan.teile;
      try { b = new LQ.Buehne(canvas, balken, { schatten: 1536, umfang: 5.6, dichteMax: 1.75 }); } catch (e) { einfach(); return; }
      gelandet = lagen.map(() => false);
      document.fonts.load('60px Klotz', 'Ihr').then(() => { B = 0; }, () => {});
    });

    ort.addEventListener('pointerdown', (e) => { if (e.target.closest('.i-kopf, input, a, button')) return; zieht = { id: e.pointerId, x: e.clientX }; });
    addEventListener('pointermove', (e) => { if (!zieht || zieht.id !== e.pointerId) return; const d = (e.clientX - zieht.x) / Math.max(320, B) * 3.4; zieht.x = e.clientX; dreh += d; dv = d * 40; ort.classList.add('gedreht'); });
    for (const t of ['pointerup', 'pointercancel']) addEventListener(t, (e) => { if (zieht && zieht.id === e.pointerId) zieht = null; });

    let p0 = -1, still = 0;
    LQ.akt(akt, (p, dt, t) => {
      if (!b) return;
      if (B !== ort.clientWidth || H !== ort.clientHeight || b.guete !== LQ.guete) {
        B = ort.clientWidth; H = ort.clientHeight; still = 0;
        b.groesse();
        hoch = B < 760 ? klemme(canvas.clientHeight * 0.165, 70, 104) : klemme(canvas.clientHeight * 0.178, 60, 176);
        ort.style.setProperty('--bohle', hoch.toFixed(0) + 'px');
        schablone();
      }
      if (neu) { neu = false; seit = t; }
      if (!zieht) { dreh += dv * dt; dv *= Math.exp(-dt * 2.6); }
      const vor = p >= p0;
      const ruhig = Math.abs(p - p0) < 1e-5 && Math.abs(dv) < 0.002 && !zieht && !b.stoesse.length && t - seit > 2.6;
      still = ruhig ? still + 1 : 0;
      p0 = p;
      if (still > 4) return;

      const { L, Q, W, FIRST } = plan;
      lagen.forEach((s, i) => {
        const [v, n] = FILM[s.gruppe];
        const einer = (n - v) * 0.42;
        const start = v + (n - v - einer) * ((s.nr - 1) / Math.max(1, s.zahl - 1));
        const k = klemme((p - start) / einer);
        if (k <= 0) { b.setze(i, s.m, 0); gelandet[i] = false; return; }
        const e = 1 - Math.pow(1 - k, 3);
        const rest = 1 - e;
        const r = [0, 0, 0], w = s.nr * 2.4;
        let achse = [0, 0, 1], winkel = 0;
        if (s.gruppe === 'schwelle') { r[1] = rest * 1.6; winkel = rest * 0.12; } else if (s.gruppe === 'staender') { r[1] = rest * 2.6; achse = [Math.sin(w), 0, Math.cos(w)]; winkel = rest * 0.5; } else if (s.gruppe === 'strebe') { r[0] = Math.sign(s.a[0]) * rest * 1.6; r[2] = Math.sign(s.a[2]) * rest * 1.6; achse = [Math.sin(w), 1, Math.cos(w)]; winkel = rest * 2.2; } else if (s.gruppe === 'latte') { r[0] = (s.nr % 2 ? 1 : -1) * rest * 7; r[1] = rest * 0.3; } else if (s.gruppe === 'baum') { r[1] = rest * 2; } else { r[1] = rest * 2.4; r[0] = Math.sin(w) * rest * 0.6; achse = [0, 0, 1]; winkel = Math.sin(w) * rest * 0.25; }
        b.setze(i, k < 1 ? LQ.gekippt(s.m, V.misch(s.a, s.b, 0.5), achse, winkel, r) : s.m, 1);
        if (k >= 1 && !gelandet[i]) {
          gelandet[i] = true;
          if (vor && s.gruppe === 'strebe' && !LQ.ruhig.matches) b.stoss(s.a, { wucht: 1.1, spreiz: [0.05, 0.05, 0.05], ton: [0.68, 0.86, 0] }, t);
        }
      });
      baum.forEach((z, i) => b.setze(lagen.length + i, z.m, p > z.t ? 1 : 0));

      const schmal = B / Math.max(H, canvas.clientHeight * (B < 760 ? 1.52 : 1.3)); // so groß wie sonst auch dann, wenn die Bühne bei reduzierter Bewegung kürzer ist
      const wink = 0.52 + p * 0.42 + dreh;
      const fov = 0.5;
      const hc = b.c.height / b.dichte, unten = (hoch * 1.14) / hc; // Anteil der Bohle am Bild
      // Abstand so, dass Haus und Richtbaum immer ganz im Bild sind
      const nah = Math.max((B < 760 ? 7.3 : 7.8) / Math.max(schmal, 0.2), 7.4 / (1.06 - unten)) / (2 * Math.tan(fov / 2)) * 0.98;
      const weg = nah * (1.16 - 0.05 * stufe(p, 0.1, 0.9));
      const hoehe = 1.9 + 3.4 * (1 - stufe(p, 0.05, 0.75)) + (schmal < 0.8 ? 1.2 : 0);
      const licht = stufe(p, 0.9, 1);
      const r4 = [];
      const zieh = (i) => stufe(p, FILM.riss[0] + i * 0.016, FILM.riss[0] + 0.05 + i * 0.016);
      const u = 0.55;
      const blass = 1 - stufe(p, 0.5, 0.7) * 0.6;
      [[-L - u, -Q, L + u, -Q], [L + u, Q, -L - u, Q], [-L, -Q - u, -L, Q + u], [L, Q + u, L, -Q - u], [-L, -Q, L, Q], [-L, Q, L, -Q]].forEach((l, i) => r4.push({ linie: l, bis: zieh(i), staerke: (i > 3 ? 0.5 : 1) * blass }));
      const schatten = Math.min(1, stufe(p, 0.12, 0.22));
      const auge = [Math.sin(wink) * weg, hoehe + 0.4, Math.cos(wink) * weg];
      const ziel = [0, (schmal < 0.8 ? 3.5 : 2.42), 0];
      const heben = schmal < 0.8 ? (B < 760 ? 0.02 : 0.06) + unten * 0.6 : unten;

      // Die Bohle liegt immer unten vor der Kamera, egal wohin sich das Haus dreht
      const hinten = V.eins(V.minus(auge, ziel)), rechts = V.eins(V.kreuz([0, 1, 0], hinten)), auf = V.kreuz(hinten, rechts);
      const fern = 3, sicht = 2 * fern * Math.tan(fov / 2);
      const k = ((hoch / hc) * sicht) / 0.2;
      const mi = V.plus(V.plus(auge, hinten, -(fern + 0.085 * k)), auf, (((hoch - 7) / hc - 1 - heben) * sicht) / 2);
      b.setze(bohle, [0, 1, 2].flatMap((i) => [-hinten[i] * k, auf[i] * k, rechts[i] * k, mi[i]]), 1);
      const zeitig = LQ.ruhig.matches ? 9 : t - seit;
      const front = Math.min(klemme((p - 0.6) / 0.27) * 1.35, Math.max(0, zeitig - 0.45) * 1.05);
      const weite = (sicht * b.seite) / 2 / k;
      if (front > front0 && front < 1 && front > 0.06 && t - funke > 0.11 && !LQ.ruhig.matches) {
        funke = t;
        b.stoss(V.plus(V.plus(mi, hinten, 0.1 * k), rechts, (front * 2 - 1) * weite * k), { wucht: 0.62, spreiz: [0.01, 0.05 * k, 0.01], ton: [1, 0.66, 0.24], zahl: 11, korn: 0.42 }, t);
      }
      front0 = front;
      ort.classList.toggle('steht', p > 0.94);
      b.zeichne({
        auge, ziel, fov,
        versatz: [0, heben],
        brand: [front, weite, front < 1.3 ? 0.9 + 0.1 * Math.sin(t * 23) : 0, unscharf],
        anriss: Math.min(klemme((p - 0.03) / 0.16), Math.max(0, zeitig) * 2.4),
        zeit: t,
        sonne: [Math.sin(wink - 0.95) * 0.9, 1.05, Math.cos(wink - 0.95) * 0.9],
        schattenMitte: [0, FIRST * 0.4, 0],
        sonneFarbe: [1.62, 1.42, 1.16], himmel: [0.56, 0.56, 0.54], grund: [0.44, 0.37, 0.28],
        lampe: [0, W * 0.62, 0], lampeFarbe: [licht * 1.5, licht * 0.95, licht * 0.4],
        dunkel: 0.55, fuesse: schatten ? [[0, Q, L, 0.07], [0, -Q, L, 0.07], [L, 0, 0.07, Q], [-L, 0, 0.07, Q]] : [],
        risse: r4, kreide: [0.42, 0.60, 0],
      });
    }, ort);
  };

  /* ---------- Die Menüs der Beispiele am Computer ----------
     Kulisse, die mitspielt: Steht die Maus auf einem Wort, klappt das Fach darunter auf und zeigt, was dazugehört. Ein Klick tut nichts, nur „Anfragen“ führt zum Formular.
     Hier steht, was gerade gemeint ist. Wie es aussieht, steht in css/webdesign.css.                                                                                        */
  LQ.teile.Menues = function () {
    const breit = matchMedia('(min-width: 900px) and (min-height: 481px)'), ideen = $('#ideen');
    let mx = -1, my = -1, ruht = false;
    // Beim Scrollen meldet der Browser die ruhende Maus noch einmal. Davon soll kein Menü aufgehen.
    addEventListener('pointermove', (e) => { ruht = e.clientX === mx && e.clientY === my; mx = e.clientX; my = e.clientY; }, { capture: true, passive: true });
    for (const kopf of document.querySelectorAll('.i-kopf')) {
      const wahl = $('.i-wahl', kopf), worte = [...wahl.children], fach = $('.i-fach', kopf), bleibt = 'bleibt' in fach.dataset;
      const teile = [...fach.querySelectorAll('[data-fuer]')].map((el) => ({ el, fuer: el.dataset.fuer.split(' ').map(Number) })); // fuer: die Wörter, zu denen er gehört
      let wort = -1, teil = null, plan = 'weg', uhr = 0, von = 0, geladen = false;
      // Gemeint ist dieses Wort (-1: keines) und im Fach dieser Teil, sonst alles, was zum Wort gehört
      const zeige = (n, t = null) => {
        von = scrollY;
        if (n === wort && t === teil) return;
        if (n >= 0 && n !== wort) {
          wahl.style.setProperty('--mx', worte[n].offsetLeft + 'px');
          wahl.style.setProperty('--mb', worte[n].offsetWidth + 'px');
          if (wort < 0) void wahl.offsetWidth; // Die Markierung erscheint hier und kommt nicht von dort, wo sie zuletzt war
        }
        worte.forEach((w, i) => w.classList.toggle('i-hier', i === n));
        kopf.classList.toggle('i-wach', n >= 0);
        for (const x of teile) x.el.classList.toggle('i-an', (t ? x === t : x.fuer.includes(n)) || (bleibt && n >= 0 && x.el.classList.contains('i-an')));
        wort = n; teil = t;
      };
      // auf: Fach offen · zu: nur das Wort markiert · weg: nichts von beidem. Wer bloß vorbeikommt, öffnet nichts, und auf dem Weg ins Fach darf man kurz danebenkommen.
      const plane = (was, ms = was === 'auf' ? 90 : 180) => {
        if (was === plan && ms) return;
        plan = was;
        clearTimeout(uhr);
        const tu = () => { kopf.classList.toggle('i-auf', was === 'auf'); if (was === 'weg') zeige(-1); };
        if (ms) uhr = setTimeout(tu, ms); else tu();
      };
      const meint = (ziel) => {
        const n = worte.indexOf(ziel.closest('.i-wahl > span')), t = teile.find((x) => x.el.contains(ziel));
        if (n >= 0) { zeige(n); return teile.some((x) => x.fuer.includes(n)) ? 'auf' : 'zu'; }
        if (t) zeige(t.fuer[0], t);
        return fach.contains(ziel) ? 'auf' : 'weg';
      };
      kopf.addEventListener('pointermove', (e) => { if (breit.matches && e.pointerType !== 'touch' && !ruht) plane(meint(e.target)); });
      kopf.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') plane('weg'); });
      // Auf dem Tablet öffnet ein Tipp auf ein Wort, der nächste schließt
      kopf.addEventListener('pointerup', (e) => { if (breit.matches && e.pointerType === 'touch') plane(wort >= 0 && worte[wort].contains(e.target) ? 'weg' : meint(e.target), 0); });
      document.addEventListener('pointerdown', (e) => { if (wort >= 0 && !kopf.contains(e.target)) plane('weg', 0); });
      addEventListener('keydown', (e) => { if (wort >= 0 && e.key === 'Escape') plane('weg', 0); });
      LQ.beimScrollen(kopf, (h) => {
        if (wort >= 0 && Math.abs(scrollY - von) > 6) plane('weg', 0);
        // Die Fotos sollen da sein, bevor das Fach zum ersten Mal aufgeht. Solange es zu ist, lädt der Browser sie nicht von selbst.
        if (!geladen && breit.matches && ideen.classList.contains('mit-fotos') && kopf.getBoundingClientRect().top < h * 1.5) { geladen = true; for (const b of fach.querySelectorAll('img')) b.loading = 'eager'; }
      });
    }
  };

  /* ---------- Leiste: welches Beispiel gerade läuft ---------- */
  LQ.teile.Leiste = function () {
    const ideen = $('#ideen'), leiste = $('#leiste');
    const akte = [...ideen.querySelectorAll('.akt')], reiter = [...$('.l-reiter', leiste).children];
    const nr = $('.l-nr', leiste), text = $('.l-text', leiste), weiter = $('#weiter');
    const SAETZE = ['Ihr Name entsteht beim Streichen.', 'Erst im Dunkeln merkt man, wofür man Sie braucht.', 'Man fühlt es, bevor man es liest.', 'Ihr Name, ins Holz gebrannt.'];
    let jetzt = 0, offen = null, von = 0;
    // Das Menü in den Beispielen: Am Handy klappt es auf. Ein Tipp auf ein Wort oder daneben schließt es wieder, Weiterscrollen auch.
    const klappe = (kopf) => {
      if (offen) offen.classList.remove('i-offen');
      offen = kopf === offen ? null : kopf;
      if (offen) { offen.classList.add('i-offen'); von = scrollY; }
    };
    ideen.addEventListener('click', (e) => {
      const knopf = e.target.closest('.i-menue');
      if (knopf || offen) klappe(knopf ? knopf.parentNode : null);
    });
    // Die Fotos in den Sektionen kommen erst, wenn Schriften und Skripte da sind
    LQ.wenn('webdesign', () => { document.fonts.ready.then(() => ideen.classList.add('mit-fotos')); });
    LQ.beimScrollen(ideen, (h) => {
      if (offen && Math.abs(scrollY - von) > 40) klappe(null);
      let n = 0;
      akte.forEach((a, i) => { if (a.getBoundingClientRect().top < h * 0.5) n = i; });
      // Der Strich am Reiter ist voll, wenn die Idee zu Ende gespielt ist und die nächste kommt
      const { weg, spiel } = LQ.lage({ el: akte[n], buehne: akte[n].firstElementChild });
      reiter[n].style.setProperty('--stand', klemme(weg / Math.max(1, spiel)).toFixed(3));
      if (n === jetzt) return;
      reiter[jetzt].removeAttribute('aria-current');
      reiter[n].setAttribute('aria-current', 'true');
      jetzt = n;
      nr.textContent = `Idee ${n + 1} von 4`;
      text.textContent = SAETZE[n];
      weiter.href = '#' + (akte[n + 1] ? akte[n + 1].id : 'fuenfte');
    });
  };
})();

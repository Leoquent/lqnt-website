/* domino.js
   Abläufe als Dominokette: Eine Nachricht stößt sie an, und alles läuft bis zum letzten Stein.
   Auf dem steht „JA?“. Er fällt erst, wenn der Mensch Ja sagt, und zeigt dann „JA.“
   Daneben entsteht im selben Takt die Antwort an die Kundin.                                */
(function () {
  'use strict';
  const LQ = window.LQ;
  const { klemme, stufe, misch, V } = LQ;
  const $ = (s, w = document) => w.querySelector(s);

  const ZAHL = 31;
  const STATIONEN = [3, 8, 13, 18, 24, 30]; // Lime-Steine, je einer pro Schritt in der Liste

  LQ.teile.Kette = function () {
    const cv = $('#domino');
    const knopf = $('#anstossen');
    const wort = $('span', knopf);
    const schritte = [...$('#k-schritte').children];
    const blatt = $('#vorgang'), aendern = $('#aendern'), stand = $('#v-stand'), warten = $('#v-warten'), termin = $('#v-termin');
    const TERMINE = ['Donnerstag um 8 Uhr', 'Freitag um 14 Uhr', 'Donnerstag um 16 Uhr'];
    let wahl = 0, uhr = 0, sekunden = 0;
    let b = null;
    let phase = 'steht'; // steht, laeuft, wartet, ja, fertig, zurueck
    let zeit = 0, W = 0, H = 0, sichtbar = false, laeuft = false, t0 = 0, blick = 0, dreh = 0, selbst = false, still = 0;

    /* ---------- Steine werden zum Ende hin größer ---------- */
    const steine = [];
    let s = 0;
    for (let i = 0; i < ZAHL; i++) {
      const k = i / (ZAHL - 1);
      const g = misch(0.5, 1.12, k * k) * (i === ZAHL - 1 ? 1.95 : 1);
      const lime = STATIONEN.indexOf(i);
      const st = { h: 0.62 * g, d: 0.12 * Math.min(g, 1.5), b: (i === ZAHL - 1 ? 0.4 : 0.34) * g, lime, w: 0, ende: 0 };
      if (i) { const v = steine[i - 1]; s += v.d / 2 + st.d / 2 + Math.min(v.h * 0.44, st.h * 0.44); }
      st.s = s;
      steine.push(st);
    }
    const lang = s;
    // Der Weg schlängelt sich über den Boden
    const ort = (x) => { const u = x / lang; return [misch(-5, 5, u), 0, Math.sin(u * Math.PI * 2.1 + 0.35) * 1.15 * (1 - u * 0.35) + 0.2]; };
    { // gleichmäßige Abstände entlang der Kurve
      const n = 400, laenge = [0];
      for (let i = 1; i <= n; i++) laenge.push(laenge[i - 1] + V.lang(V.minus(ort((i / n) * lang), ort(((i - 1) / n) * lang))));
      const ges = laenge[n];
      let j = 0;
      for (const st of steine) {
        const soll = (st.s / lang) * ges;
        while (j < n - 1 && laenge[j + 1] < soll) j++;
        const x = ((j + (soll - laenge[j]) / (laenge[j + 1] - laenge[j])) / n) * lang;
        st.p = ort(x);
        st.r = V.eins(V.minus(ort(Math.min(lang * 1.001, x + 0.02)), ort(x - 0.02)));
        st.mass = ges / lang;
      }
    }
    // Wann wird welcher Stein getroffen? Ab welchem Winkel berührt er den nächsten?
    let t = 0;
    steine.forEach((st, i) => {
      const n = steine[i + 1];
      const luft = n ? V.lang(V.minus(n.p, st.p)) - n.d / 2 - st.d / 2 : st.h;
      st.luft = luft;
      st.kontakt = n ? Math.asin(klemme(luft / st.h, 0, 1)) : Math.PI / 2;
      st.t = t;
      st.dauer = 0.105 * Math.sqrt(st.h / 0.4) * (i === 0 ? 2.2 : 1);
      t += st.dauer;
    });
    const DAUER = t - steine[ZAHL - 1].dauer;

    /* ---------- Schrift auf dem letzten Stein: vorn die Frage, hinten der Punkt ---------- */
    function beschrifte() {
      const st = steine[ZAHL - 1], B = 512, H = Math.round((B * st.h) / st.b);
      const c = LQ.leinwand(B * 2, H), g = c.getContext('2d');
      g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height);
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      g.font = '700 100px Outfit, sans-serif';
      const gross = (B * 0.8 * 100) / g.measureText('JA?').width;
      g.font = `700 ${gross.toFixed(1)}px Outfit, sans-serif`;
      g.fillText('JA?', B * 0.5, H * 0.42 + gross * 0.35);
      g.fillText('JA.', B * 1.5, H * 0.5 + gross * 0.35);
      b.tafel(c);
    }

    // Winkel, bei dem ein Stein mit der oberen Kante an der Rückseite des nächsten lehnt
    const lehnt = (st, n) => {
      const c = Math.cos(n.w), si = Math.sin(n.w);
      const px = st.luft + n.d;                    // Kippkante des nächsten, gemessen von der eigenen
      const bx = px - n.d * c, by = n.d * si;
      let u = 0, o = Math.PI / 2;
      for (let i = 0; i < 16; i++) {
        const m = (u + o) / 2;
        const f = (st.h * Math.sin(m) - bx) * c - (st.h * Math.cos(m) - by) * si;
        if (f > 0) o = m; else u = m;
      }
      return u;
    };

    function winkel() {
      const letzter = steine[ZAHL - 1];
      if (phase === 'zurueck') { for (const st of steine) st.w = st.ende * (1 - stufe(zeit * 1.5 - (1 - st.s / lang) * 0.5, 0, 0.6)); return; }
      letzter.w = 0;
      if (phase === 'ja' || phase === 'fertig') {
        const k = klemme(zeit / 0.62);
        const auf = Math.max(0, zeit - 0.62);
        letzter.w = (Math.PI / 2) * (k < 1 ? k * k * k * 0.75 + k * k * 0.25 : 1 - 0.045 * Math.exp(-auf * 9) * Math.abs(Math.sin(auf * 17)));
      }
      const lauf = phase === 'steht' ? -1 : phase === 'laeuft' ? zeit : 99;
      for (let i = ZAHL - 2; i >= 0; i--) {
        const st = steine[i], n = steine[i + 1];
        const k = (lauf - st.t) / st.dauer;
        if (k <= 0) st.w = 0;
        else if (k < 1) st.w = st.kontakt * Math.pow(k, 1.9);
        else st.w = Math.max(st.kontakt, lehnt(st, n));
      }
    }

    /* ---------- Das Blatt daneben ---------- */
    const zeit2 = () => Math.floor(sekunden / 60) + ':' + String(sekunden % 60).padStart(2, '0');
    const zeigeWarten = (t) => { warten.textContent = (t || (sekunden < 8 ? 'Wartet auf Ihr Ja.' : sekunden < 20 ? 'Immer noch nicht verschickt.' : 'Es wartet. Sie entscheiden.')) + ' ' + zeit2(); };
    function ticke(an) {
      clearInterval(uhr);
      if (an) { sekunden = 0; zeigeWarten(); uhr = setInterval(() => { sekunden++; if (sichtbar) zeigeWarten(); }, 1000); }
    }
    const blattAuf = (n) => { blatt.dataset.schritt = n; }; // 0 bis 6: so viele Schritte sind getan
    aendern.addEventListener('click', () => {
      if (phase !== 'wartet') return;
      wahl = (wahl + 1) % TERMINE.length;
      termin.textContent = TERMINE[wahl];
      termin.classList.remove('neu');
      void termin.offsetWidth;
      termin.classList.add('neu');
      sekunden = 0;
      zeigeWarten('Geändert. Wartet auf Ihr Ja.');
      LQ.klang && LQ.klang.holz(0.3, 1.6);
    });

    const setze = (p, i) => { if (!schritte[i]) return; schritte[i].classList.toggle('an', p === 1); schritte[i].classList.toggle('wartet', p === 2); const da = schritte.filter((e) => e.classList.contains('an') || e.classList.contains('wartet')).pop(); schritte.forEach((e) => e.classList.toggle('jetzt', e === da)); };
    for (const e of schritte) e.dataset.text = e.textContent;
    function geheIn(p) {
      phase = p;
      zeit = 0;
      still = 0;
      ticke(p === 'wartet');
      if (p !== 'wartet') warten.textContent = '';
      aendern.hidden = p !== 'wartet';
      if (p === 'steht') { wort.textContent = 'Anstoßen'; schritte.forEach((_, i) => setze(0, i)); blattAuf(0); stand.textContent = 'Entwurf'; }
      if (p === 'laeuft') { wort.textContent = 'Läuft …'; steine.forEach((st) => { st.laut = false; }); wahl = 0; termin.textContent = TERMINE[0]; termin.classList.remove('neu'); }
      if (p === 'wartet') { wort.textContent = 'Ja, abschicken'; schritte.forEach((_, i) => setze(i < 5 ? 1 : 2, i)); blattAuf(5); stand.textContent = 'Entwurf'; }
      if (p === 'fertig') { wort.textContent = 'Noch mal'; blattAuf(6); stand.textContent = 'Verschickt'; warten.textContent = 'Sie haben Ja gesagt.'; }
      if (p === 'zurueck') { steine.forEach((st) => { st.ende = st.w; }); schritte.forEach((_, i) => setze(0, i)); wort.textContent = 'Anstoßen'; blattAuf(0); stand.textContent = 'Entwurf'; }
      starte();
    }
    knopf.addEventListener('click', () => {
      selbst = true;
      if (phase === 'steht') geheIn('laeuft');
      else if (phase === 'wartet') geheIn('ja');
      else if (phase === 'fertig') geheIn('zurueck');
    });

    LQ.wenn('ki', () => {
      try {
        b = new LQ.Buehne(cv, steine.map((st, i) => ({ b: st.b, h: st.d, l: st.h, stoff: st.lime >= 0 ? 1 : 0, saat: i * 2.3 + 0.4, kante: 0.012 * (st.h / 0.62) + 0.004 })), { schatten: 1536, umfang: 6.4, dichteMax: 1.75 });
        beschrifte();
        document.fonts && document.fonts.load('700 100px Outfit', 'JA?.').then(() => { beschrifte(); still = 0; starte(); });
      } catch (e) { cv.parentNode.classList.add('flach'); } // ohne 3D läuft nur das Blatt durch
      winkel();
      starte();
    });

    function zeichne(tt, dt) {
      if (W !== cv.clientWidth || H !== cv.clientHeight || b.guete !== LQ.guete) { W = cv.clientWidth; H = cv.clientHeight; b.groesse(); }
      steine.forEach((st, i) => {
        const c = Math.cos(st.w), si = Math.sin(st.w);
        const an = (x, y) => [st.p[0] + st.r[0] * x, y, st.p[2] + st.r[2] * x];
        const fuss = an(st.d / 2 - (st.d / 2) * c, (st.d / 2) * si);
        const kopf = V.plus(fuss, [st.r[0] * si, c, st.r[2] * si], st.h);
        const liegt = phase === 'ja' || phase === 'fertig' || phase === 'zurueck';
        b.setze(i, LQ.strecke(fuss, kopf, [st.r[0] * c, -si, st.r[2] * c]), 1, i < ZAHL - 1 ? -99 : liegt ? 1 : 0);
      });
      // Die Kamera läuft mit
      const vorn = phase === 'steht' || phase === 'zurueck' ? 0 : phase === 'laeuft' ? klemme(zeit / DAUER) : 1;
      blick += (vorn - blick) * (1 - Math.exp(-dt * (phase === 'laeuft' ? 3.4 : 2)));
      const seite = W / H;
      const breit = seite > 1.4;
      const u = stufe(blick, 0, 1);
      // Am Ende fährt sie um den letzten Stein herum, bis man ihn von vorn lesen kann
      const vornSein = phase === 'wartet' || phase === 'ja' || phase === 'fertig' || (phase === 'laeuft' && zeit > DAUER * 0.72) ? 1 : 0;
      dreh += (vornSein - dreh) * (LQ.ruhig.matches ? 1 : 1 - Math.exp(-dt * 2.6));
      const v = stufe(dreh, 0, 1);
      const letzter = steine[ZAHL - 1].p;
      const weit = misch(breit ? misch(11.2, 8.6, u) : misch(5.4, 6.4, u) / Math.min(1, seite * 0.95), breit ? 4.7 : 3.8, v);
      const wi = misch(misch(-0.34, 0.30, u), 0.86, v);
      const ziel = V.misch([breit ? misch(-0.35, 2.2, u) : misch(-3.5, 4.2, u), breit ? 0.3 : 0.3, 0.1], [letzter[0] - 0.05, 0.52, letzter[2]], v);
      b.zeichne({
        auge: [ziel[0] + Math.sin(wi) * weit, misch(misch(2.7, 2.3, u) * (breit ? 1 : 1.15), 1.55, v), ziel[2] + Math.cos(wi) * weit],
        ziel,
        versatz: [breit ? -0.34 : 0, 0],
        fov: 0.6, zeit: tt,
        sonne: [misch(-0.7, 0.42, v), 0.85, misch(0.35, 0.8, v)], schattenMitte: [0, 0.2, 0],
        sonneFarbe: [1.75, 1.5, 1.18], himmel: [0.20, 0.23, 0.26], grund: [0.10, 0.10, 0.075],
        dunkel: 0.9, buehne: 1, buehneFarbe: [0.027, 0.029, 0.021],
        fuesse: [],
      });
    }

    const lauf = (jetzt) => {
      if (!sichtbar) { laeuft = false; return; }
      const dt = klemme((jetzt - t0) / 1000, 0.001, 0.034);
      t0 = jetzt;
      zeit += dt;
      const tt = jetzt / 1000;
      winkel();
      if (phase === 'laeuft') {
        for (const [i, st] of steine.entries()) if (!st.laut && zeit > st.t + st.dauer * 0.4) {
          st.laut = true;
          if (LQ.klang && i < ZAHL - 1) LQ.klang.holz(0.22 + 0.4 * (i / ZAHL), 1.7 - 0.8 * (i / ZAHL));
          if (st.lime >= 0 && i < ZAHL - 1) { setze(1, st.lime); blattAuf(st.lime + 1); if (b && !LQ.ruhig.matches) b.stoss([st.p[0], 0.05, st.p[2]], { wucht: 1.1, spreiz: [st.b * 0.5, 0.02, st.b * 0.5], ton: [0.8, 1, 0] }, tt); }
        }
        if (zeit > DAUER + 0.25) geheIn('wartet');
      }
      if (phase === 'ja' && zeit > 0.62) {
        const l = steine[ZAHL - 1];
        if (b && !LQ.ruhig.matches) for (const k of [0.4, 1]) b.stoss([l.p[0] + l.r[0] * l.h * k, 0.04, l.p[2] + l.r[2] * l.h * k], { wucht: 2.4, spreiz: [l.b * 0.6, 0.02, l.b * 0.6], ton: [0.8, 1, 0] }, tt);
        LQ.klang && LQ.klang.holz(1, 0.5);
        setze(1, 5);
        const z = zeit;
        geheIn('fertig');
        zeit = z;
      }
      if (phase === 'zurueck' && zeit > 1.1) geheIn('steht');
      if (b) zeichne(tt, dt);
      // In Ruhe wird nicht weiter gezeichnet
      const ruhe = phase === 'steht' || phase === 'wartet' || phase === 'fertig';
      const ziel = phase === 'steht' ? 0 : 1;
      still = ruhe && zeit > 1.2 && (!b || (!b.stoesse.length && Math.abs(blick - ziel) < 0.002 && Math.abs(dreh - ziel) < 0.002)) ? still + 1 : 0;
      if (still > 3) { laeuft = false; return; }
      requestAnimationFrame(lauf);
    };
    function starte() { if (laeuft || !sichtbar) return; laeuft = true; t0 = performance.now(); requestAnimationFrame(lauf); }

    new IntersectionObserver((e) => { sichtbar = e[0].isIntersecting; if (sichtbar) { still = 0; starte(); } }, { rootMargin: '80px' }).observe(cv);
    if (LQ.ruhig.matches) { selbst = true; geheIn('wartet'); } // ohne Bewegung liegt die Antwort gleich bereit
    // Kommt die Kette ganz ins Bild, stößt sie sich einmal selbst an
    new IntersectionObserver((e) => {
      if (!e[0].isIntersecting || selbst || LQ.ruhig.matches) return;
      setTimeout(() => { if (!selbst && phase === 'steht' && sichtbar) { selbst = true; geheIn('laeuft'); } }, 700);
    }, { threshold: [0.8] }).observe(blatt);
    addEventListener('resize', () => { still = 0; starte(); });
    LQ.kette = { geheIn: (p) => geheIn(p), steine, get phase() { return phase; } };
  };
})();

/* domino.js
   Abläufe als Dominokette: Eine Nachricht stößt sie an, und alles läuft bis zum letzten Stein.
   Der fällt erst, wenn der Mensch Ja sagt.                                                    */
(function () {
  'use strict';
  const LQ = window.LQ;
  const { klemme, stufe, misch, V } = LQ;
  const $ = (s, w = document) => w.querySelector(s);

  const ZAHL = 31;
  const STATIONEN = [3, 8, 13, 18, 24, 30]; // Lime-Steine, je einer pro Schritt in der Liste

  const ZAHL_SCHRITTE = STATIONEN.length;

  LQ.teile.Kette = function () {
    const cv = $('#domino');
    const knopf = $('#anstossen');
    const wort = $('span', knopf);
    const schritte = [...$('#k-schritte').children];
    let b = null;
    let phase = 'steht'; // steht, laeuft, wartet, ja, fertig, zurueck
    let zeit = 0, W = 0, H = 0, sichtbar = false, laeuft = false, t0 = 0, blick = 0, selbst = false, still = 0;
    let tempo = 1, wackelt = 9; // Wer weiterscrollen will, bekommt die Kette schneller zu Ende und den letzten Stein ins Wackeln (halt.js)

    /* ---------- Steine werden zum Ende hin größer ---------- */
    const steine = [];
    let s = 0;
    for (let i = 0; i < ZAHL; i++) {
      const k = i / (ZAHL - 1);
      const g = misch(0.5, 1.12, k * k) * (i === ZAHL - 1 ? 1.42 : 1);
      const lime = STATIONEN.indexOf(i);
      const st = { h: 0.62 * g, d: 0.12 * Math.min(g, 1.25), b: 0.34 * g, lime, w: 0, ende: 0 };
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
      letzter.w = phase === 'wartet' && wackelt < 1.2 ? 0.15 * Math.exp(-3.4 * wackelt) * Math.abs(Math.sin(wackelt * 10)) : 0;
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

    const setze = (p, i) => { if (!schritte[i]) return; schritte[i].classList.toggle('an', p === 1); schritte[i].classList.toggle('wartet', p === 2); schnur(); };
    // Am Handy hängen die Schritte an einer Schnur, sie färbt sich bis zum letzten erledigten Knoten
    const schnur = () => { const n = schritte.filter((s) => s.classList.contains('an')).length; schritte[0].parentNode.style.setProperty('--fort', n ? n === ZAHL_SCHRITTE ? 100 : (8 + ((n - 0.5) / ZAHL_SCHRITTE) * 92).toFixed(1) : 0); };
    function geheIn(p) {
      phase = p;
      zeit = 0;
      still = 0;
      tempo = 1;
      if (p === 'steht') { wort.textContent = 'Anstoßen'; schritte.forEach((_, i) => setze(0, i)); }
      if (p === 'laeuft') { wort.textContent = 'Läuft …'; steine.forEach((st) => { st.laut = false; }); }
      if (p === 'wartet') { wort.textContent = 'Ja, abschicken'; schritte.forEach((_, i) => setze(i < 5 ? 1 : 2, i)); }
      if (p === 'fertig') wort.textContent = 'Noch mal';
      if (p === 'zurueck') { steine.forEach((st) => { st.ende = st.w; }); schritte.forEach((_, i) => setze(0, i)); wort.textContent = 'Anstoßen'; }
      starte();
      document.dispatchEvent(new CustomEvent('kette', { detail: p }));
    }
    knopf.addEventListener('click', () => {
      selbst = true;
      if (phase === 'steht') geheIn('laeuft');
      else if (phase === 'wartet') geheIn('ja');
      else if (phase === 'fertig') geheIn('zurueck');
    });

    // Rollt die Seite am iPhone noch aus, verschluckt es den Klick. Der Finger auf dem Knopf zählt trotzdem.
    let tipp = null;
    knopf.addEventListener('touchstart', (e) => { tipp = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null; }, { passive: true });
    knopf.addEventListener('touchend', (e) => {
      const p = e.changedTouches[0];
      if (tipp && e.cancelable && Math.hypot(p.clientX - tipp.x, p.clientY - tipp.y) < 14) { e.preventDefault(); knopf.click(); }
      tipp = null;
    }, { passive: false });

    LQ.wenn('ki', () => {
      try {
        b = new LQ.Buehne(cv, steine.map((st, i) => ({ b: st.b, h: st.d, l: st.h, stoff: st.lime >= 0 ? 1 : 0, saat: i * 2.3 + 0.4, kante: 0.012 * (st.h / 0.62) + 0.004 })), { schatten: 1536, umfang: 6.4, dichteMax: 1.75 });
      } catch (e) { cv.parentNode.classList.add('flach'); } // ohne 3D laufen nur die sechs Schritte durch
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
        b.setze(i, LQ.strecke(fuss, kopf, [st.r[0] * c, -si, st.r[2] * c]));
      });
      // Die Kamera läuft mit
      const vorn = phase === 'steht' || phase === 'zurueck' ? 0 : phase === 'laeuft' ? klemme(zeit / DAUER) : 1;
      blick += (vorn - blick) * (1 - Math.exp(-dt * (phase === 'laeuft' ? 3.4 : 2)));
      const seite = W / H;
      const breit = seite > 1.4;
      const u = stufe(blick, 0, 1);
      const zielX = breit ? misch(-1.4, 2.7, u) : misch(-3.5, 4.5, u);
      const weit = breit ? misch(7.4, 6.9, u) : misch(5.4, 6.4, u) / Math.min(1, seite * 0.95);
      const wi = misch(-0.34, 0.30, u);
      b.zeichne({
        auge: [zielX + Math.sin(wi) * weit, misch(2.7, 2.3, u) * (breit ? 1 : 1.15), Math.cos(wi) * weit + 0.4],
        ziel: [zielX, breit ? 0.22 : 0.3, 0.1],
        fov: 0.6, zeit: tt,
        sonne: [-0.7, 0.85, 0.35], schattenMitte: [0, 0.2, 0],
        sonneFarbe: [1.75, 1.5, 1.18], himmel: [0.20, 0.23, 0.26], grund: [0.10, 0.10, 0.075],
        dunkel: 0.9, buehne: 1, buehneFarbe: [0.027, 0.029, 0.021],
        fuesse: [],
      });
    }

    const lauf = (jetzt) => {
      if (!sichtbar) { laeuft = false; return; }
      const dt = klemme((jetzt - t0) / 1000, 0.001, 0.034);
      t0 = jetzt;
      zeit += dt * tempo;
      wackelt += dt;
      const tt = jetzt / 1000;
      winkel();
      if (phase === 'laeuft') {
        for (const [i, st] of steine.entries()) if (!st.laut && zeit > st.t + st.dauer * 0.4) {
          st.laut = true;
          if (LQ.klang && i < ZAHL - 1) LQ.klang.holz(0.22 + 0.4 * (i / ZAHL), 1.7 - 0.8 * (i / ZAHL));
          if (st.lime >= 0 && i < ZAHL - 1) { setze(1, st.lime); if (b && !LQ.ruhig.matches) b.stoss([st.p[0], 0.05, st.p[2]], { wucht: 1.1, spreiz: [st.b * 0.5, 0.02, st.b * 0.5], ton: [0.8, 1, 0] }, tt); }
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
      still = ruhe && zeit > 1.2 && wackelt > 1.2 && (!b || (!b.stoesse.length && Math.abs(blick - ziel) < 0.002)) ? still + 1 : 0;
      if (still > 3) { laeuft = false; return; }
      requestAnimationFrame(lauf);
    };
    function starte() { if (laeuft || !sichtbar) return; laeuft = true; t0 = performance.now(); requestAnimationFrame(lauf); }

    new IntersectionObserver((e) => { sichtbar = e.at(-1).isIntersecting; if (sichtbar) { still = 0; starte(); } }, { rootMargin: '80px' }).observe(cv);
    if (LQ.ruhig.matches) { selbst = true; geheIn('wartet'); } // ohne Bewegung liegt die Antwort gleich bereit
    // Kommt die Kette ganz ins Bild, stößt sie sich einmal selbst an
    new IntersectionObserver((e) => {
      if (!e.at(-1).isIntersecting || selbst || LQ.ruhig.matches) return;
      setTimeout(() => { if (!selbst && phase === 'steht' && sichtbar) { selbst = true; geheIn('laeuft'); } }, 700);
    }, { threshold: 0.85 }).observe(cv);
    addEventListener('resize', () => { still = 0; starte(); });
    LQ.kette = {
      steine,
      get phase() { return phase; },
      geheIn(p) { selbst = true; geheIn(p); },
      eile() { tempo = 2; },
      wackle() { wackelt = 0; still = 0; LQ.klang && LQ.klang.holz(0.5, 0.7); starte(); },
    };
  };
})();

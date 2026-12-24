/* domino.js
   Abläufe als Dominokette: Eine Nachricht stößt sie an, und alles läuft bis zum letzten Stein.
   Der fällt erst, wenn der Mensch Ja sagt.

   Die Bühne bleibt stehen, solange man scrollt. Jedes Stück Weg lässt die Kette bis zum nächsten grünen Stein fallen,
   dann ist Ruhe, und darüber steht groß, was gerade passiert ist. Wer schnell wischt, sieht trotzdem jeden Schritt:
   Das Scrollen sagt nur, wie weit es geht, nicht wie schnell. Hochscrollen stellt alles wieder auf.
   Mit dem Ja ist entschieden: Dann bleibt alles liegen, und die Bühne scrollt wie jeder andere Abschnitt.

   Wer „Anstoßen“ drückt, sieht die ganze Kette von selbst bis zum Ja. Die Seite rollt dabei unsichtbar mit, darum kann man
   jederzeit selbst weiterscrollen: Weg und Kette sind immer am selben Punkt.                                         */
(function () {
  'use strict';
  const LQ = window.LQ;
  const { klemme, stufe, misch, V } = LQ;
  const $ = (s, w = document) => w.querySelector(s);

  const ZAHL = 31;
  const STATIONEN = [3, 8, 13, 18, 24, 30]; // Lime-Steine, je einer pro Schritt in der Liste

  const ZAHL_SCHRITTE = STATIONEN.length;

  LQ.teile.Kette = function () {
    const cv = $('#domino'), bahn = $('#k-bahn'), buehne = $('.k-buehne');
    const text = $('.k-text'), amRechner = matchMedia('(min-width: 1000px)');
    // Am Computer stehen Überschrift und Text mit auf der Bühne, dann ist alles auf einen Blick zu sehen. Schmal scrollen sie vorher durch.
    const stelle = () => { if (amRechner.matches) buehne.prepend(text); else bahn.before(text); LQ.neuMessen(); };
    amRechner.addEventListener('change', stelle);
    stelle();
    const knopf = $('#anstossen');
    const aufKnopf = $('span', knopf);
    const wort = $('#k-wort'), faden = $('#k-faden');
    const schritte = [...$('#k-schritte').children];
    const namen = schritte.map((s) => s.textContent);
    let b = null;
    let phase = ''; // steht, laeuft, wartet, ja, fertig
    let soll = 0;   // so viele Schritte weit hat man gescrollt
    let q = 0;      // Stand der Kette in ihrer eigenen Zeit
    let fall = 0;   // und der des letzten Steins, in Sekunden
    let ja = false; // Ist entschieden?
    let fertigeS = -1, pause = 0, geruht = 9; // erledigte Schritte, Lesepause, Zeit seit dem Halt
    let W = 0, H = 0, sichtbar = false, laeuft = false, t0 = 0, blick = 0, dreh = 0, still = 0;
    let gefaltet = false, gespart = 0, uhr = 0, finger = false; // Ist der Weg der Bühne nach dem Ja wieder weg?
    let selbst = false, zurueck = false, weit = 0, gesetzt = 0; // Läuft sie von selbst? Erst noch zurück an den Anfang? Wo steht die Seite dabei?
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

    // Hier ruht die Kette: Ein grüner Stein ist gefallen und lehnt am nächsten, der noch steht
    const HALTE = [0, ...STATIONEN.slice(0, 4).map((i) => steine[i].t + steine[i].dauer), DAUER + 0.02];
    const AB = [0.05, 0.25, 0.45, 0.65, 0.85]; // ab diesem Anteil des Wegs fällt der nächste Abschnitt
    const TEMPO = 0.6, ZURUECK = 0.95, LESEZEIT = 0.55, RUHE = 1.05, FALL = 0.62; // RUHE: Lesezeit, wenn sie von selbst läuft

    function winkel() {
      const letzter = steine[ZAHL - 1], k0 = klemme(fall / FALL), auf = Math.max(0, fall - FALL);
      letzter.w = (Math.PI / 2) * (k0 < 1 ? k0 * k0 * k0 * 0.75 + k0 * k0 * 0.25 : 1 - 0.045 * Math.exp(-auf * 9) * Math.abs(Math.sin(auf * 17)));
      if (phase === 'wartet' && wackelt < 1.2) letzter.w = 0.15 * Math.exp(-3.4 * wackelt) * Math.abs(Math.sin(wackelt * 10));
      for (let i = ZAHL - 2; i >= 0; i--) {
        const st = steine[i], n = steine[i + 1];
        const k = (q - st.t) / st.dauer;
        // Wer beim Halt angestoßen wird, zittert kurz und bleibt stehen
        if (k <= 0) st.w = i && q > 0 && geruht < 1 && Math.abs(q - st.t) < 1e-6 ? 0.05 * Math.exp(-5 * geruht) * Math.abs(Math.sin(geruht * 15)) : 0;
        else if (k < 1) st.w = st.kontakt * Math.pow(k, 1.9);
        else st.w = Math.max(st.kontakt, lehnt(st, n));
      }
    }

    // Am Handy hängen die Schritte an einer Schnur, sie färbt sich bis zum letzten erledigten Knoten
    const schnur = (n) => schritte[0].parentNode.style.setProperty('--fort', n ? n === ZAHL_SCHRITTE ? 100 : (8 + ((n - 0.5) / ZAHL_SCHRITTE) * 92).toFixed(1) : 0);
    // Was erledigt ist, bleibt unten stehen. Was gerade passiert ist, steht groß über der Kette.
    function schreibe() {
      const n = ja && fall >= FALL ? 6 : STATIONEN.slice(0, 5).filter((i) => q > steine[i].t + steine[i].dauer * 0.55).length;
      schritte.forEach((s, i) => { s.classList.toggle('an', i < n); s.classList.toggle('wartet', i === 5 && phase === 'wartet'); });
      if (n === fertigeS) return;
      const vor = n > fertigeS;
      fertigeS = n;
      schnur(n);
      wort.textContent = n === 6 ? 'Abgeschickt.' : n ? namen[n - 1] : '';
      faden.classList.remove('da');
      if (n && !LQ.ruhig.matches) wort.animate([{ opacity: 0, transform: `translateY(${vor ? 26 : -16}px)` }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2, .8, .25, 1)' });
      if (n && n < 6) { faden.offsetWidth; faden.classList.add('da'); }
    }
    function melde() {
      const p = ja ? (fall >= FALL ? 'fertig' : 'ja') : q >= HALTE[5] && soll === 5 ? 'wartet' : q <= 0 && !soll ? 'steht' : 'laeuft';
      const w = selbst && p === 'laeuft' ? 'Läuft …' : { steht: 'Anstoßen', laeuft: 'Anstoßen', wartet: 'Ja, abschicken', ja: 'Ja, abschicken', fertig: 'Noch mal ansehen' }[p];
      if (aufKnopf.textContent !== w) aufKnopf.textContent = w;
      if (p === phase) return;
      phase = p;
      if (p !== 'laeuft') tempo = 1;
      knopf.classList.toggle('leise', p === 'laeuft' || p === 'fertig');
      knopf.classList.toggle('kaum', p === 'fertig');
      document.dispatchEvent(new CustomEvent('kette', { detail: p }));
      if (p === 'fertig') falteBald();
    }

    /* ---------- Der Weg: Scrollen sagt, wie weit die Kette fallen darf ---------- */
    let fest = LQ.ruhig.matches; // ohne Bewegung oder ohne 3D liegt die Antwort gleich bereit
    const weg = () => Math.max(1, bahn.offsetHeight - buehne.offsetHeight);
    const wo = () => (fest ? 1 : -bahn.getBoundingClientRect().top / weg());
    function lies() {
      if (gefaltet) return;
      const u = wo();
      dreh = klemme(u);
      if (selbst || ja) return;
      let n = soll;
      while (n < 5 && u >= AB[n]) n++;
      while (n > 0 && u < AB[n - 1] - 0.025) n--;
      if (n !== soll) { soll = n; pause = 0; }
      starte();
    }

    /* ---------- Von selbst: Die Seite rollt mit, damit Weg und Kette zusammenpassen ---------- */
    const oben = () => window.scrollY + bahn.getBoundingClientRect().top;
    function vonSelbst(vomAnfang) {
      selbst = true;
      zurueck = vomAnfang;
      soll = vomAnfang ? 0 : 5;
      ja = false;
      pause = 0;
      weit = wo();
      gesetzt = window.scrollY;
      starte();
      melde();
    }
    /* Nach dem Ja passiert beim Scrollen nichts mehr, also braucht die Bühne auch keinen Weg mehr. Er verschwindet, sobald die Seite ruht, im Bild bewegt sich dabei nichts. */
    const falte = () => {
      if (gefaltet || fest || finger || phase !== 'fertig') return;
      const y = window.scrollY, d = klemme(wo()) * weg();
      gespart = weg();
      gefaltet = true;
      bahn.classList.add('gefaltet');
      window.scrollTo({ top: y - d, behavior: 'instant' });
      document.dispatchEvent(new CustomEvent('versetzt', { detail: -d }));
      LQ.neuMessen();
    };
    // Gemerkte Stellen auf der Seite (seite.js) gelten immer für den ganzen Weg
    LQ.stelle = {
      merken: (y) => (gefaltet && bahn.offsetParent && y >= oben() ? y + gespart : y),
      finden: (y) => (gefaltet && bahn.offsetParent && y > oben() ? Math.max(oben(), y - gespart) : y),
    };
    const falteBald = () => { clearTimeout(uhr); if (!gefaltet && phase === 'fertig') uhr = setTimeout(falte, 260); };
    addEventListener('scroll', falteBald, { passive: true });
    addEventListener('touchstart', () => { finger = true; }, { passive: true });
    for (const was of ['touchend', 'touchcancel']) addEventListener(was, (e) => { finger = e.touches.length > 0; falteBald(); }, { passive: true });
    function nochMal() {
      const d = Math.max(0, -bahn.getBoundingClientRect().top);
      if (gefaltet) {
        gefaltet = false;
        bahn.classList.remove('gefaltet');
        if (d > 1) buehne.animate([{ transform: `translateY(${-Math.min(d, buehne.offsetHeight)}px)` }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.3, 0, .2, 1)' });
      }
      vonSelbst(true);
    }
    const vonHand = () => { if (!selbst) return; selbst = zurueck = false; lies(); melde(); };
    function rolleMit(dt) {
      if (Math.abs(window.scrollY - gesetzt) > 40) { vonHand(); return; } // jemand anderes hat gescrollt
      let ziel = 0;
      if (zurueck) {
        if (q <= 0 && !fall && weit < 0.02) { zurueck = false; soll = 5; pause = 0.5; }
      } else {
        const n = HALTE.filter((z) => z <= q + 1e-6).length - 1, bald = AB[n + 1] || 1;
        const ende = document.documentElement.classList.contains('halt') ? (document.documentElement.scrollHeight - window.innerHeight - oben()) / weg() : 1;
        ziel = n === 5 ? ende : pause > 0 ? AB[n] - 0.02 : misch(AB[n] + 0.012, bald - 0.03, (q - HALTE[n]) / (HALTE[n + 1] - HALTE[n]));
        ziel = Math.max(ziel, weit); // nie rückwärts
        if (n === 5 && ziel - weit < 0.002) { selbst = false; return; }
      }
      weit += (ziel - weit) * (1 - Math.exp(-dt * (zurueck ? 3 : 7)));
      gesetzt = Math.round(oben() + weit * weg());
      window.scrollTo({ top: gesetzt, behavior: 'instant' });
    }
    for (const was of ['wheel', 'touchmove']) addEventListener(was, vonHand, { passive: true });
    addEventListener('keydown', (e) => { if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', 'Tab'].includes(e.key) || (e.key === ' ' && e.target !== knopf)) vonHand(); });

    knopf.addEventListener('click', () => {
      if (phase === 'wartet') { selbst = false; ja = true; starte(); melde(); }
      else if (phase === 'fertig') { if (fest) { ja = false; fall = 0; melde(); schreibe(); starte(); } else nochMal(); }
      else if (!selbst && !fest) vonSelbst(false);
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
      } catch (e) { bahn.classList.add('flach'); fest = true; soll = 5; q = HALTE[5]; } // ohne 3D stehen die Schritte da, das Ja bleibt
      melde(); schreibe(); winkel();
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
      // Die Kamera geht mit dem Stein mit, der gerade fällt. Am Ende tritt sie zurück vor den letzten.
      const seite = W / H, breit = seite > 1.4;
      blick += (q - blick) * (1 - Math.exp(-dt * 2.6));
      let i = 0;
      while (i < ZAHL - 2 && steine[i + 1].t < blick) i++;
      const f = klemme((blick - steine[i].t) / steine[i].dauer), vorn = V.misch(steine[i].p, steine[i + 1].p, f);
      const u = klemme(blick / DAUER), ende = stufe(u, 0.72, 1);
      const zielX = vorn[0] + misch(breit ? 0.35 : 0.1, breit ? -0.75 : -0.35, ende), zielZ = misch(vorn[2] * 0.75, vorn[2] * 0.4, ende);
      const belegt = klemme((wort.offsetTop + wort.offsetHeight) / H, 0, breit ? 0.55 : 0.5); // so viel vom Bild brauchen Text und Wort. Auf niedrigen Bildschirmen rückt die Kette weiter weg und nach unten
      const weit = (breit ? misch(4.3, 6.3, u * u) : misch(2.0, 3.1, u * u) / (0.619 * seite)) * klemme(0.78 / (1 - belegt), 1, breit ? 1.6 : 1.5);
      const wi = misch(-0.42, 0.34, u) + (dreh - 0.5) * 0.16;
      b.zeichne({
        auge: [zielX + Math.sin(wi) * weit, weit * misch(0.44, 0.34, u) * (breit ? 1 : 1.05), zielZ + Math.cos(wi) * weit],
        ziel: [zielX, weit * (breit ? 0.085 : 0.06), zielZ],
        fov: 0.6, versatz: [0, (breit ? -0.95 : -0.8) * Math.max(0, belegt - 0.2)], zeit: tt,
        sonne: [-0.7, 0.85, 0.35], schattenMitte: [klemme(zielX, -2.4, 2.4), 0.2, 0],
        sonneFarbe: [1.75, 1.5, 1.18], himmel: [0.20, 0.23, 0.26], grund: [0.10, 0.10, 0.075],
        dunkel: 0.9, buehne: 1, buehneFarbe: [0.027, 0.029, 0.021],
        fuesse: [],
      });
      // Die Schnur führt vom Wort hinunter zu seinem Stein
      if (fertigeS < 1 || fertigeS > 5) return;
      const st = steine[STATIONEN[fertigeS === 5 ? 5 : fertigeS - 1]], c = Math.cos(st.w), si = Math.sin(st.w);
      const [x, y] = b.wo([st.p[0] + st.r[0] * (st.h * si), st.h * c + st.d * si, st.p[2] + st.r[2] * (st.h * si)]);
      const y0 = wort.offsetTop + wort.offsetHeight + 6, x0 = W / 2, dx = x - x0, dy = Math.max(10, y - y0);
      faden.style.height = Math.hypot(dx, dy).toFixed(1) + 'px';
      faden.style.transform = `translate(${x0.toFixed(1)}px, ${y0}px) rotate(${Math.atan2(-dx, dy).toFixed(4)}rad)`;
    }

    const lauf = (jetzt) => {
      if (!sichtbar) { laeuft = false; return; }
      const dt = klemme((jetzt - t0) / 1000, 0.001, 0.034), tt = jetzt / 1000;
      t0 = jetzt;
      wackelt += dt;
      geruht += dt;
      const vorher = q;
      if (selbst) rolleMit(dt);
      // Der letzte Stein
      if (ja) {
        const alt = fall;
        fall += dt;
        if (alt < FALL && fall >= FALL) {
          const l = steine[ZAHL - 1];
          if (b && !LQ.ruhig.matches) for (const k of [0.4, 1]) b.stoss([l.p[0] + l.r[0] * l.h * k, 0.04, l.p[2] + l.r[2] * l.h * k], { wucht: 2.4, spreiz: [l.b * 0.6, 0.02, l.b * 0.6], ton: [0.8, 1, 0] }, tt);
        }
      } else if (fall > 0) fall = Math.max(0, Math.min(fall, FALL) - dt * 1.15);
      // Die Kette fällt von Halt zu Halt, dazwischen bleibt Zeit zum Lesen
      if (fest) q = HALTE[5];
      else if (q < HALTE[soll]) {
        if (pause > 0) pause -= dt * tempo * tempo;
        else {
          const halt = HALTE.find((z) => z > q + 1e-6);
          q = Math.min(halt, q + dt * TEMPO * tempo);
          if (q === halt) { geruht = 0; pause = selbst ? RUHE : LESEZEIT; }
        }
      } else if (q > HALTE[soll] && fall < 0.25) { q = Math.max(HALTE[soll], q - dt * ZURUECK * (zurueck ? 1.8 : 1)); if (!selbst) pause = 0; }
      for (const [i, st] of steine.entries()) {
        const z = st.t + st.dauer * 0.55;
        if (i === ZAHL - 1 || vorher > z || q <= z) continue;
        if (st.lime >= 0 && b && !LQ.ruhig.matches) b.stoss([st.p[0], 0.05, st.p[2]], { wucht: 1.1, spreiz: [st.b * 0.5, 0.02, st.b * 0.5], ton: [0.8, 1, 0] }, tt);
      }
      melde();
      schreibe();
      winkel();
      if (b) zeichne(tt, dt);
      // In Ruhe wird nicht weiter gezeichnet
      const ruhe = !selbst && q === HALTE[soll] && (ja ? fall > 1.8 : !fall) && geruht > 1 && wackelt > 1.2;
      still = ruhe && (!b || (!b.stoesse.length && Math.abs(blick - q) < 0.002)) ? still + 1 : 0;
      if (still > 3) { laeuft = false; return; }
      requestAnimationFrame(lauf);
    };
    function starte() { still = 0; if (laeuft || !sichtbar) return; laeuft = true; t0 = performance.now(); requestAnimationFrame(lauf); }

    new IntersectionObserver((e) => { sichtbar = e.at(-1).isIntersecting; if (sichtbar) starte(); }, { rootMargin: '80px' }).observe(cv);
    if (fest) { bahn.classList.add('ohne-weg'); soll = 5; q = blick = HALTE[5]; }
    LQ.beimScrollen(bahn, lies);
    melde();
    schreibe();
    LQ.kette = {
      steine,
      get phase() { return phase; },
      get stand() { return { soll, q, fall, schritte: fertigeS }; },
      eile() { tempo = 2; },
      wackle() { wackelt = 0; starte(); },
    };
  };
})();

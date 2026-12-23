/* seite.js
   Verbindet die Teile: Kopf, Seitenwechsel, Startseite, Name des Betriebs, kleine Bedienelemente.  */
(function () {
  'use strict';
  const LQ = window.LQ;
  const $ = (s, w = document) => w.querySelector(s);
  const $$ = (s, w = document) => [...w.querySelectorAll(s)];
  const { klemme, stufe } = LQ;
  const bestelle = LQ.neuMessen;

  /* ---------- Kopf ---------- */
  function kopf() {
    const k = $('#kopf');
    const menue = $('#menue');
    let y0 = window.scrollY;
    let weg = 0;
    let still = 0; // Ein neuer Firmenname verschiebt die Seite ein paar Pixel, das ist kein Hochscrollen
    document.addEventListener('betrieb', () => { still = performance.now() + 600; });
    document.addEventListener('versetzt', (e) => { y0 += e.detail; });
    let unter = null; // der Abschnitt hinter dem Kopf
    const schalte = (auf) => {
      if (auf) k.style.setProperty('--menuegrund', LQ.grundfarbe(unter));
      k.classList.toggle('offen', auf);
      menue.setAttribute('aria-expanded', auf);
      document.body.style.overflow = auf ? 'hidden' : '';
      for (const e of $$('main, .fuss')) e.inert = auf; // Solange das Menü offen ist, bleibt der Fokus darin
    };
    const zu = () => schalte(false);
    menue.addEventListener('click', () => {
      if (k.classList.contains('offen')) return zu();
      schalte(true);
      $('#wege a').focus({ preventScroll: true });
    });
    matchMedia('(min-width: 1000px)').addEventListener('change', zu);
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && k.classList.contains('offen')) { zu(); menue.focus(); } });
    $('#wege').addEventListener('click', (e) => { if (e.target.closest('a')) zu(); });

    // Beim Runterscrollen macht der Kopf Platz, beim Hochscrollen ist er wieder da.
    LQ.beimScrollen(document.body, () => {
      const y = Math.max(0, window.scrollY);
      const d = y - y0;
      y0 = y;
      weg = performance.now() < still ? 0 : Math.sign(d) === Math.sign(weg) ? weg + d : d;
      if (y < 80) k.classList.remove('weg');
      else if (weg > 14) k.classList.add('weg');
      else if (weg < -14) k.classList.remove('weg');
      k.classList.toggle('fest', y > 80);
      if (k.classList.contains('offen')) return; // Das Menü behält die Farbe, auf der es aufging
      unter = document.elementsFromPoint(innerWidth / 2, k.offsetHeight / 2 + 1).map((e) => e.closest('[data-grund]')).find(Boolean);
      k.classList.toggle('auf-hell', !!unter && unter.dataset.grund === 'hell');
    });
  }

  /* ---------- Seitenwechsel: Das angeklickte Schild geht als Tür auf ---------- */
  const welten = $$('.welt');
  const farben = { start: ['#0e0f0c', '#eaeaea', ''], webdesign: ['#ccff00', '#050505', 'Können zeigen.'], ki: ['#e3e6d9', '#192016', 'Mehr können.'] };
  let jetzt = 'start';
  let gang = 0; // zählt jeden Wechsel. Wer während der Tür „Zurück“ drückt, überholt sie damit.

  function zeigeWelt(id) {
    jetzt = id;
    document.documentElement.dataset.welt = id;
    for (const w of welten) w.hidden = w.id !== id;
    for (const e of $$('[data-auf]')) e.hidden = !e.dataset.auf.split(' ').includes(id);
    // „Preise“ führt auf der KI-Seite zur Antwort dort
    for (const a of $$('[data-ki]')) { a.dataset.sonst = a.dataset.sonst || a.hash; a.href = id === 'ki' ? a.dataset.ki : a.dataset.sonst; }
    for (const a of $$('.wege a')) { if (a.hash === '#' + id) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }
    document.dispatchEvent(new CustomEvent('welt', { detail: id }));
    LQ.baue(id);
    bestelle();
  }
  // Die Seite ist zu sehen, keine Tür mehr davor
  const offen = () => document.dispatchEvent(new CustomEvent('offen', { detail: jetzt }));
  const weltVon = (ziel) => {
    const w = ziel && ziel.closest('.welt, [data-auf]');
    if (!w) return null;
    if (w.id && w.classList.contains('welt')) return w.id;
    const auf = w.dataset.auf.split(' ');
    return auf.includes(jetzt) ? jetzt : auf[0];
  };
  const springe = (ziel, art) => {
    if (ziel.tagName === 'DETAILS') ziel.open = true;
    document.dispatchEvent(new CustomEvent('sprung', { detail: { ziel } })); // halt.js gibt den Weg frei
    const oben = ziel.classList.contains('welt') ? 0 : ziel.getBoundingClientRect().top + window.scrollY - (parseFloat(getComputedStyle(ziel).scrollMarginTop) || 0);
    window.scrollTo({ top: Math.max(0, oben), behavior: art });
  };
  // Nach einem Seitenwechsel lesen Vorleseprogramme und Tastatur bei der neuen Überschrift weiter
  const fokus = (ziel) => {
    const h = ziel.querySelector('h1, h2, summary') || ziel;
    if (!h.matches('summary') && !h.hasAttribute('tabindex')) h.tabIndex = -1;
    h.focus({ preventScroll: true });
  };

  /* Die Zurück-Taste führt genau dorthin, wo man war */
  const merke = () => { try { history.replaceState({ ...history.state, y: Math.round(window.scrollY) }, ''); } catch { /* nicht erlaubt */ } };
  function erinnere() {
    try { history.scrollRestoration = 'manual'; } catch { return; }
    let uhr = 0;
    addEventListener('scroll', () => { clearTimeout(uhr); uhr = setTimeout(merke, 400); }, { passive: true });
    addEventListener('popstate', () => clearTimeout(uhr));
  }

  // An dieselbe Stelle zurück. Darüber richten sich gerade noch Szenen ein, deshalb zweimal nachfassen, außer es scrollt schon jemand.
  function anStelle(y) {
    let frei = true;
    document.dispatchEvent(new CustomEvent('sprung', { detail: { y } }));
    const los = () => { frei = false; };
    for (const e of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(e, los, { once: true, passive: true });
    const setze = () => { if (frei && Math.abs(scrollY - y) > 2) window.scrollTo({ top: y, behavior: 'instant' }); };
    setze();
    requestAnimationFrame(() => requestAnimationFrame(setze));
    setTimeout(setze, 160);
    setTimeout(setze, 420);
  }

  async function geheZu(hash, von, hoehe) {
    const ziel = document.getElementById(hash.slice(1) || 'start');
    if (!ziel) return;
    const welt = weltVon(ziel);
    const meiner = ++gang;
    if (hoehe !== undefined) { // zurück oder vor im Verlauf
      if (welt && welt !== jetzt) { zeigeWelt(welt); fokus(ziel); offen(); }
      anStelle(hoehe);
      return;
    }
    if (!welt || welt === jetzt) { springe(ziel, LQ.ruhig.matches ? 'instant' : 'smooth'); return; }
    if (LQ.ruhig.matches || !von || !Element.prototype.animate) { zeigeWelt(welt); springe(ziel, 'instant'); fokus(ziel); offen(); return; }

    const tor = $('#tor');
    const [oben, unten] = $$('i', tor);
    const lader = $('.lader', tor);
    const [f, t, text] = farben[welt];
    const r = von.getBoundingClientRect();
    const walze = $('.walze', von); // Ist die Karte ausgerollt, wächst die Tür aus der ganzen Karte
    const unterkante = walze ? walze.getBoundingClientRect().bottom : r.bottom;
    tor.style.setProperty('--tor', f);
    tor.style.color = t;
    for (const b of $$('b', lader)) b.textContent = text;
    // Der Satz füllt sich, während die Seite dahinter entsteht. Das läuft auf der Grafikkarte weiter, auch wenn der Rechner gerade viel zu tun hat.
    const fuelle = (p, ms) => { lader.style.setProperty('--dauer', ms + 'ms'); lader.style.setProperty('--p', p); };
    lader.hidden = !text;
    fuelle(0, 0);
    tor.classList.add('auf', 'zu');
    lader.getBoundingClientRect();
    fuelle(0.3, 620);
    const W = innerWidth;
    const H = innerHeight;
    LQ.klang && LQ.klang.holz(0.5, 0.7);
    await tor.animate([
      { clipPath: `inset(${Math.max(0, r.top)}px ${Math.max(0, W - r.right)}px ${Math.max(0, H - unterkante)}px ${Math.max(0, r.left)}px)` },
      { clipPath: 'inset(0px 0px 0px 0px)' },
    ], { duration: 460, easing: 'cubic-bezier(.7,0,.15,1)', fill: 'both' }).finished;
    if (meiner === gang) { zeigeWelt(welt); springe(ziel, 'instant'); fokus(ziel); }
    const ruh = (ms) => new Promise((q) => setTimeout(q, ms));
    if (text && meiner === gang) {
      let fertig = false;
      LQ.baue(welt).then(() => { fertig = true; });
      for (const bis = performance.now() + 6000; !fertig && meiner === gang && performance.now() < bis;) {
        fuelle(Math.min(0.94, 0.42 + 0.5 * LQ.gebaut(welt)), 700);
        await ruh(70);
      }
      fuelle(1, 300);
      await ruh(360);
    } else await ruh(160);
    tor.classList.remove('zu');
    const takt = { duration: 620, easing: 'cubic-bezier(.75,0,.2,1)', fill: 'both' };
    lader.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'both' });
    const auf = oben.animate([{ transform: 'none' }, { transform: 'translateY(-101%)' }], takt);
    const zu = unten.animate([{ transform: 'none' }, { transform: 'translateY(101%)' }], takt);
    offen();
    await auf.finished;
    tor.classList.remove('auf');
    for (const a of [...tor.getAnimations({ subtree: true }), auf, zu]) a.cancel();
  }

  function wege() {
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[href^="#"]');
      if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || a.classList.contains('sprung')) return;
      e.preventDefault();
      if ($('#tor').classList.contains('zu')) return; // Es geht schon eine Tür auf
      if (a.dataset.anliegen) waehleAnliegen(a.dataset.anliegen, a.dataset.paket);
      const gleich = location.hash === a.hash;
      if (!gleich) merke();
      geheZu(a.hash, a);
      if (!gleich) { nurHash = true; location.hash = a.hash; }
    });
    let nurHash = false;
    addEventListener('hashchange', () => {
      if (nurHash) { nurHash = false; return; }
      const y = history.state && history.state.y;
      geheZu(location.hash || '#start', null, typeof y === 'number' ? y : undefined);
    });
    const ziel = document.getElementById(location.hash.slice(1));
    const y = history.state && history.state.y;
    zeigeWelt(weltVon(ziel) || 'start');
    if (y > 0) anStelle(y); // neu geladen: wieder an derselben Stelle
    else if (ziel && !ziel.classList.contains('welt')) requestAnimationFrame(() => springe(ziel, 'instant'));
    const wurzel = document.documentElement;
    if (wurzel.classList.contains('sucht')) requestAnimationFrame(() => requestAnimationFrame(() => {
      wurzel.classList.remove('sucht');
      if (!LQ.ruhig.matches && document.body.animate) document.body.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, easing: 'ease-out' });
    }));
    erinnere();
  }

  /* Liegt die Seite lange im Hintergrund, nimmt das Handy den Szenen manchmal ihre Grafikfläche weg, und sie blieben leer.
     Dann lädt die Seite beim Zurückkommen einmal neu, an derselben Stelle und mit dem eingetippten Namen.
     Wer schon etwas ins Formular geschrieben hat, behält es: Dann bleibt alles, wie es ist.                        */
  function frischeBilder() {
    let leer = false, geschrieben = false;
    $('#anfrage').addEventListener('input', () => { geschrieben = true; });
    const pruefe = () => {
      if (!leer || geschrieben || document.hidden) return;
      const war = (history.state && history.state.frisch) || 0;
      if (Date.now() - war < 60000) return;
      try { history.replaceState({ y: Math.round(window.scrollY), name: LQ.betrieb, frisch: Date.now() }, ''); } catch { return; }
      location.reload();
    };
    document.addEventListener('webglcontextlost', () => { leer = true; setTimeout(pruefe, 300); }, true);
    document.addEventListener('visibilitychange', () => setTimeout(pruefe, 300));
  }

  /* ---------- Schlussbild: Beide Namen hängen an einer Schnur. Wer zieht, macht daraus ein Schild. ---------- */
  function strang() {
    const ort = $('#strang');
    const satz = $('.pointe', ort);
    const mit = $('.mit', ort);
    const name = $('.haupt strong', ort);
    let schnur = null, uhr = 0, anteil = 0;
    const setze = () => {
      const s = name.parentNode, stil = getComputedStyle(s);
      const w = s.clientWidth - 2 * parseFloat(stil.paddingLeft);
      LQ.setzeEin(name, LQ.betrieb || name.dataset.name, w, s.clientHeight * 0.62, { zeile: 1, max: Math.min(s.clientHeight * 0.46, w * 0.3), vier: true });
    };
    const eins = () => {
      ort.classList.add('eins');
      if (document.activeElement === mit) $('.anhang a', ort).focus({ preventScroll: true });
    };
    const baue = () => {
      if (schnur || !ort.offsetWidth) return;
      ort.classList.add('da');
      setze();
      const text = satz.textContent;
      schnur = new LQ.Schnur({
        ort, canvas: $('.staub', ort), text: satz, schilder: $$('.schild', ort), anhang: $('.anhang', ort),
        auftritt: true, haelt: true,
        wende: { locker: text, straff: text.replace('?', '!') },
        gerissen() { clearTimeout(uhr); ort.classList.add('zieht-an'); schnur.verbinde(); },
        eins,
      });
      if (LQ.ruhig.matches) schnur.stehend();
      LQ.strang = schnur;
    };
    const ziehe = () => {
      if (!schnur || schnur.griff || schnur.automat) return;
      clearTimeout(uhr);
      if (schnur.bund) schnur.zupfe(schnur.breite / 2, 900);
      else if (LQ.ruhig.matches) { ort.classList.add('zieht-an'); schnur.verbinde(); schnur.stehend(); }
      else schnur.zieheSelbst(0.5);
    };
    // Der Satz fällt erst auf die Schnur, wenn man ihn auch sieht. Zieht dann niemand, zieht sie sich selbst.
    const pruefe = () => {
      if (!schnur || LQ.ruhig.matches || anteil < 0.4 || !schnur.los()) return;
      uhr = setTimeout(() => { if (schnur.sichtbar && schnur.ist === 'locker' && !schnur.griff) schnur.zieheSelbst(0.5); }, 5200);
    };
    new IntersectionObserver((e) => { if (e[e.length - 1].isIntersecting) { baue(); pruefe(); } }, { rootMargin: '70% 0px' }).observe(ort);
    new IntersectionObserver((e) => { anteil = e[e.length - 1].intersectionRatio; pruefe(); }, { threshold: [0, 0.2, 0.41, 0.6] }).observe(ort);
    // Ein Klick irgendwo auf ein Schild zieht an der Schnur. Dicht an der Schnur landet der Klick beim Abschnitt, deshalb zählt, was unter dem Zeiger liegt.
    ort.addEventListener('click', (e) => {
      if (e.target.closest('a')) return;
      const wo = e.target.closest('.mit') || document.elementFromPoint(e.clientX, e.clientY);
      if (wo && wo.closest('.mit, .schild')) ziehe();
    });
    document.addEventListener('betrieb', () => { if (schnur) setze(); });
    // Meldet auch, wenn die Seite nach einem Wechsel wieder zu sehen ist. Ausgeblendet gäbe es nichts zu messen.
    new ResizeObserver(() => { if (schnur && ort.offsetWidth) setze(); }).observe(ort);
  }

  /* ---------- Name des Betriebs: einmal eintippen, überall eingesetzt ---------- */
  LQ.betrieb = '';
  function name() {
    const feld = $('#betrieb');
    const klein = $('#betrieb-klein');
    const masz = $('#masz');
    const titel = $('#wd-titel');

    // Beim Ankommen tippt sich „Ihr Betrieb“ vor, damit jeder sieht: Hier kann ich selbst tippen.
    const rahmen = feld.closest('.feld');
    let getippt = 0; // so viele Buchstaben stehen schon da
    let uhr = 0;
    const zeige = () => { const w = feld.value || feld.placeholder; masz.textContent = w.slice(0, getippt) || '\u200b'; };
    const fertig = () => {
      clearTimeout(uhr);
      getippt = Infinity;
      rahmen.classList.remove('tippt');
      rahmen.classList.add('fertig');
      zeige();
    };
    const tippe = () => {
      rahmen.classList.add('tippt');
      getippt++;
      zeige();
      const w = feld.placeholder;
      uhr = getippt < w.length ? setTimeout(tippe, 65 + Math.random() * 80 + (w[getippt] === ' ' ? 90 : 0)) : setTimeout(fertig, 480);
    };
    document.addEventListener('welt', (e) => {
      if (feld.value || LQ.ruhig.matches || e.detail !== 'webdesign') { fertig(); return; }
      clearTimeout(uhr);
      getippt = 0;
      rahmen.classList.remove('tippt', 'fertig');
      zeige();
    });
    document.addEventListener('offen', (e) => { if (getippt === 0 && e.detail === 'webdesign') { clearTimeout(uhr); uhr = setTimeout(tippe, 620); } });
    feld.addEventListener('focus', fertig); // Wer selbst tippen will, wartet nicht
    if (LQ.ruhig.matches) fertig();

    const passe = () => {
      masz.textContent = feld.value || feld.placeholder;
      masz.classList.toggle('vorgabe', !feld.value);
      titel.style.setProperty('--eng', 1); titel.style.setProperty('--luft', 0);
      const platz = titel.clientWidth;
      const braucht = masz.offsetWidth + 0.6 * parseFloat(getComputedStyle(titel).fontSize); // dahinter blinkt noch der Block
      if (platz && braucht > platz) { // Lange Namen werden kleiner, aber nie kleiner als 17 Pixel. Dann stehen auch die Buchstaben weiter auseinander.
        const gross = parseFloat(getComputedStyle(titel).fontSize), luft = klemme((1 - platz / braucht) * 1.6);
        titel.style.setProperty('--luft', luft.toFixed(2));
        titel.style.setProperty('--eng', Math.max(17 / gross, platz / (braucht + 0.035 * luft * gross * masz.textContent.length)).toFixed(3));
      }
      zeige();
    };
    const setze = (w, von) => {
      LQ.betrieb = w.trim();
      for (const e of $$('[data-name]')) e.textContent = LQ.betrieb || e.dataset.name;
      document.documentElement.style.setProperty('--wort', Math.max(1, ...LQ.betrieb.split(/[\s-]+/).map((x) => x.length)));
      if (von !== feld) feld.value = w;
      if (von !== klein) klein.value = w;
      fertig();
      passe();
      document.dispatchEvent(new CustomEvent('betrieb', { detail: LQ.betrieb }));
    };
    feld.addEventListener('input', () => setze(feld.value, feld));
    klein.addEventListener('input', () => setze(klein.value, klein));
    klein.addEventListener('keydown', (e) => { if (e.key === 'Enter') klein.blur(); });
    addEventListener('resize', passe);
    if (history.state && history.state.name) setze(history.state.name);
    document.addEventListener('welt', () => requestAnimationFrame(passe));
    $('#betrieb-form').addEventListener('submit', (e) => {
      e.preventDefault();
      feld.blur();
      springe($('#ideen'), LQ.ruhig.matches ? 'instant' : 'smooth');
    });
    passe();
  }

  /* ---------- Echte Arbeiten: hängen an der Leine und schwingen nach ---------- */
  function arbeiten() {
    const bahn = $('#bahn');
    const werke = $$('.werk', bahn);
    const lage = werke.map(() => ({ w: 0, v: 0 }));
    let x0 = bahn.scrollLeft;
    let y0 = window.scrollY;
    let laeuft = false;
    let t0 = 0;
    const lauf = (t) => {
      const dt = Math.min(0.034, (t - t0) / 1000 || 0.016);
      t0 = t;
      let unruhe = 0;
      lage.forEach((l, i) => {
        l.v += (-34 * l.w - 2.1 * l.v) * dt;
        l.w = klemme(l.w + l.v * dt, -0.16, 0.16);
        unruhe = Math.max(unruhe, Math.abs(l.v), Math.abs(l.w) * 4);
        werke[i].style.setProperty('--dreh', l.w.toFixed(4) + 'rad');
      });
      if (unruhe > 0.006) requestAnimationFrame(lauf); else laeuft = false;
    };
    const stoss = (d) => {
      if (LQ.ruhig.matches || !d) return;
      lage.forEach((l, i) => { l.v += klemme(d, -60, 60) * 0.0035 * (1 + (i % 2) * 0.3); });
      if (!laeuft) { laeuft = true; t0 = performance.now(); requestAnimationFrame(lauf); }
    };
    bahn.addEventListener('scroll', () => { const d = bahn.scrollLeft - x0; x0 = bahn.scrollLeft; stoss(d * 1.6); }, { passive: true });
    LQ.beimScrollen(bahn, (h) => { const d = window.scrollY - y0; y0 = window.scrollY; const r = bahn.getBoundingClientRect(); if (r.top < h && r.bottom > 0) stoss(d * 0.35); });
    werke.forEach((w, i) => w.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { lage[i].v += 0.5; stoss(0.001); } }));
    const blaettere = (r) => bahn.scrollBy({ left: r * (werke[1].offsetLeft - werke[0].offsetLeft), behavior: LQ.ruhig.matches ? 'instant' : 'smooth' });
    for (const b of $$('.blaettern button')) b.addEventListener('click', () => blaettere(+b.dataset.weg));
    bahn.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') { e.preventDefault(); blaettere(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); blaettere(-1); } });
  }

  /* ---------- Die Stufen auf der KI-Seite wachsen nacheinander mit ---------- */
  function stufen() {
    for (const l of $$('.stufen')) {
      const s = [...l.children];
      LQ.beimScrollen(l, (h) => s.forEach((e) => { const o = e.getBoundingClientRect().top; e.style.setProperty('--an', LQ.ruhig.matches ? 1 : stufe((h * 0.86 - o) / (h * 0.34), 0, 1).toFixed(3)); }));
    }
  }

  /* ---------- Anfrage ---------- */
  function waehleAnliegen(was, paket) {
    const r = $$('#anfrage input[name=anliegen]').find((i) => i.value === was);
    if (r) { r.checked = true; document.dispatchEvent(new Event('anliegen')); }
    const g = $('#gewaehlt');
    g.hidden = !paket;
    g.textContent = paket ? 'Paket: ' + paket : '';
  }
  function anfrage() {
    // Wer von der KI-Seite kommt, fragt meist nach KI. Eine eigene Wahl bleibt stehen.
    let gewaehlt = false;
    for (const r of $$('#anfrage input[name=anliegen]')) r.addEventListener('change', () => { gewaehlt = true; if (r.value !== 'Website') $('#gewaehlt').hidden = true; });
    const stelleEin = () => { if (!gewaehlt && $('#gewaehlt').hidden) waehleAnliegen(jetzt === 'ki' ? 'KI im Betrieb' : 'Website'); };
    document.addEventListener('welt', stelleEin);
    stelleEin();
  }

  /* ---------- Ton ---------- */
  function ton() {
    const b = $('#ton');
    if (!LQ.klang) { b.hidden = true; return; }
    b.addEventListener('click', () => {
      const an = b.getAttribute('aria-pressed') !== 'true';
      b.setAttribute('aria-pressed', an);
      LQ.klang.schalte(an);
      if (an) { LQ.klang.schnur(0.8); if (LQ.start && jetzt === 'start') LQ.start.zupfe(LQ.start.breite * 0.5, 900); }
    });
  }

  const jedes = (n, f) => { try { f(); } catch (e) { console.error(n, e); } };
  function los() {
    jedes('Kopf', kopf);
    jedes('Wege', wege);
    jedes('Bilder', frischeBilder);
    jedes('Schlussbild', strang);
    const einstieg = () => LQ.einstieg(() => jetzt === 'start'); // start.js
    if (jetzt === 'start') jedes('Einstieg', einstieg);
    else document.addEventListener('welt', function spaeter() { if (jetzt === 'start') { document.removeEventListener('welt', spaeter); jedes('Einstieg', einstieg); } });
    document.documentElement.classList.add('bereit');
    jedes('Name', name);
    for (const [n, f] of Object.entries(LQ.teile)) jedes(n, f);
    jedes('Arbeiten', arbeiten);
    jedes('Stufen', stufen);
    jedes('Anfrage', anfrage);
    jedes('Ton', ton);
    LQ.baue(jetzt);
    offen();
    setTimeout(LQ.bereiteVor, 1200);
  }
  const schrift = document.fonts ? Promise.race([document.fonts.load('700 80px Outfit', 'hängt?sitzt!'), new Promise((r) => setTimeout(r, 1500))]) : Promise.resolve();
  schrift.then(los, los);
})();

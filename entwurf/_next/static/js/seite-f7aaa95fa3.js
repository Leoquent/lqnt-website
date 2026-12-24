/* seite.js
   Verbindet die Teile: Kopf, Seitenwechsel, Startseite, Name des Betriebs, kleine Bedienelemente.  */
(function () {
  'use strict';
  const LQ = window.LQ;
  const $ = (s, w = document) => w.querySelector(s);
  const $$ = (s, w = document) => [...w.querySelectorAll(s)];
  const { klemme } = LQ;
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
    let bleibt = false; // Wer über einen Link von einem Beispiel zum anderen springt, will dort bleiben, auch wenn es nach oben geht
    document.addEventListener('sprung', (e) => { bleibt = !!e.detail.ziel && !!e.detail.ziel.closest('.ideen'); });
    for (const was of ['wheel', 'touchstart', 'keydown']) addEventListener(was, () => { bleibt = false; }, { passive: true });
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
    k.addEventListener('click', (e) => { if (e.target.closest('.wege a, .marke') && k.classList.contains('offen')) zu(); });

    // Beim Runterscrollen macht der Kopf Platz, beim Hochscrollen ist er wieder da.
    LQ.beimScrollen(document.body, () => {
      const y = Math.max(0, window.scrollY);
      const d = y - y0;
      y0 = y;
      weg = performance.now() < still ? 0 : Math.sign(d) === Math.sign(weg) ? weg + d : d;
      if (y < 80) k.classList.remove('weg');
      else if (weg > 14 || bleibt) k.classList.add('weg');
      else if (weg < -14) k.classList.remove('weg');
      k.classList.toggle('fest', y > 80);
      if (k.classList.contains('offen')) return; // Das Menü behält die Farbe, auf der es aufging
      unter = document.elementsFromPoint(innerWidth / 2, k.offsetHeight / 2 + 1).map((e) => e.closest('[data-grund]')).find(Boolean);
      k.classList.toggle('auf-hell', !!unter && unter.dataset.grund === 'hell');
      k.classList.toggle('knapp', !!unter && unter.dataset.grund === 'idee'); // über den Beispielen so hoch wie die Leiste mit den Reitern, die es dann verdeckt
    });
  }

  /* ---------- Seitenwechsel: Das angeklickte Schild geht als Tür auf ---------- */
  const farben = LQ.farben; // seiten/tuer.js
  /* Auf dem Server hat jede Seite ihre eigene Adresse und enthält nur, was dort zu sehen ist (werkzeug/bau.mjs schreibt sie nach LQ.adressen).
     Beim Wechsel kommt der Rest von der anderen Adresse dazu, neu geladen wird nichts. Im Quelltext liegt alles in einer Datei, dort genügt #. */
  const adressen = LQ.adressen || null; // { start: '/', webdesign: '/webdesign/', ki: '/ki/' }
  const weltAn = (pfad) => Object.keys(adressen).find((w) => adressen[w] === pfad);
  const adresse = (welt, id = welt) => (adressen ? adressen[welt] + (id && id !== welt ? '#' + id : '') : '#' + (id || welt));
  let jetzt = adressen ? document.documentElement.dataset.welt : 'start';
  let gang = 0; // zählt jeden Wechsel. Wer während der Tür „Zurück“ drückt, überholt sie damit.

  function zeigeWelt(id) {
    jetzt = id;
    document.documentElement.dataset.welt = id;
    for (const w of $$('.welt')) w.hidden = w.id !== id;
    for (const e of $$('[data-auf]')) e.hidden = !e.dataset.auf.split(' ').includes(id);
    // „Preise“ führt auf der KI-Seite zur Antwort dort
    for (const a of $$('[data-ki]')) { a.dataset.sonst = a.dataset.sonst || a.getAttribute('href'); a.href = id === 'ki' ? a.dataset.ki : a.dataset.sonst; }
    for (const a of $$('.wege a')) { if (a.getAttribute('href') === adresse(id)) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }
    if (koepfe[id]) koepfe[id]();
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
  // Wohin ein Link führt. Was schon auf dieser Seite steht, bleibt hier, etwa „Über mich“ auf beiden Unterseiten.
  const wohin = (a) => {
    const id = a.hash.slice(1), ziel = document.getElementById(id);
    return { welt: ziel ? weltVon(ziel) || jetzt : (adressen && weltAn(a.pathname)) || 'start', id };
  };
  const wo = () => {
    const id = location.hash.slice(1), ziel = document.getElementById(id);
    return { welt: adressen ? weltAn(location.pathname) || jetzt : (ziel && weltVon(ziel)) || (id ? jetzt : 'start'), id };
  };

  /* Eine andere Seite dazuholen: Ihr Text wird früh geladen, aber erst eingesetzt, wenn jemand wirklich hinwill */
  const geholt = {};
  const koepfe = {}; // je Seite: Titel und Angaben im Kopf setzen
  const merkeKopf = (welt, blatt) => {
    const titel = blatt.title;
    const angaben = ['link[rel=canonical]', 'meta[name=description]'].map((s) => [s, blatt.querySelector(s)]).filter(([, e]) => e).map(([s, e]) => [s, e.cloneNode()]);
    koepfe[welt] = () => {
      document.title = titel;
      for (const [s, e] of angaben) { const da = $(s); if (da) da.replaceWith(e.cloneNode()); }
    };
  };
  const hole = (welt) => geholt[welt] || (geholt[welt] = fetch(adressen[welt]).then(async (r) => {
    if (!r.ok) throw new Error(welt + ': ' + r.status);
    const blatt = new DOMParser().parseFromString(await r.text(), 'text/html');
    // Ist inzwischen eine neue Fassung online, passen die Teile nicht mehr zusammen. Dann lädt die Seite ganz normal.
    if (blatt.documentElement.dataset.fassung !== document.documentElement.dataset.fassung) throw new Error(welt + ': neue Fassung');
    return blatt;
  }).catch((e) => { delete geholt[welt]; throw e; }));
  async function setzeEin(welt) {
    if (!adressen || document.getElementById(welt)) return;
    const blatt = await hole(welt);
    if (document.getElementById(welt)) return;
    merkeKopf(welt, blatt);
    const main = $('#inhalt'), da = [...main.children];
    for (const e of [...blatt.querySelectorAll('#inhalt > [data-nr]')]) {
      if (da.some((x) => x.dataset.nr === e.dataset.nr)) continue;
      if (LQ.betrieb) for (const n of e.querySelectorAll('[data-name]')) n.textContent = LQ.betrieb;
      e.hidden = true;
      main.insertBefore(e, da.find((x) => +x.dataset.nr > +e.dataset.nr) || null);
    }
    starteTeile();
  }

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
  const merke = () => { try { history.replaceState({ ...history.state, y: Math.round(LQ.stelle ? LQ.stelle.merken(window.scrollY) : window.scrollY) }, ''); } catch { /* nicht erlaubt */ } };
  let uhrMerke = 0;
  function erinnere() {
    try { history.scrollRestoration = 'manual'; } catch { return; }
    addEventListener('scroll', () => { clearTimeout(uhrMerke); uhrMerke = setTimeout(merke, 400); }, { passive: true });
    addEventListener('popstate', () => clearTimeout(uhrMerke));
  }

  // An dieselbe Stelle zurück. Darüber richten sich gerade noch Szenen ein, deshalb zweimal nachfassen, außer es scrollt schon jemand.
  function anStelle(y) {
    let frei = true;
    if (LQ.stelle) y = Math.round(LQ.stelle.finden(y));
    document.dispatchEvent(new CustomEvent('sprung', { detail: { y } }));
    const los = () => { frei = false; };
    for (const e of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(e, los, { once: true, passive: true });
    const setze = () => { if (frei && Math.abs(scrollY - y) > 2) window.scrollTo({ top: y, behavior: 'instant' }); };
    setze();
    requestAnimationFrame(() => requestAnimationFrame(setze));
    setTimeout(setze, 160);
    setTimeout(setze, 420);
  }

  // Zurück auf die Startseite kommt man wie beim ersten Besuch: oben, an der durchhängenden Schnur.
  // Nur wer weiter unten war, etwa am Formular, landet wieder dort.
  const startHoehe = (welt, y) => {
    const b = welt === 'start' && $('#einstieg').parentNode;
    return b && y < b.offsetTop + b.offsetHeight - innerHeight * 0.4 ? 0 : y;
  };

  async function geheZu({ welt, id }, von, hoehe) {
    const meiner = ++gang;
    const ziel = () => document.getElementById(id) || document.getElementById(welt);
    if (welt === jetzt) {
      if (hoehe !== undefined) { anStelle(hoehe); return; }
      const reiter = von && von.closest('.l-reiter'); // wie im Browser: Ein Reiter ist sofort da
      // Am Handy deckt eine grüne Fläche weite Wege ab, sonst liefen alle Szenen dazwischen im Zeitraffer durch
      if (von && !reiter && !LQ.ruhig.matches && innerWidth < 1000 && Math.abs(ziel().getBoundingClientRect().top) > innerHeight * 2.2) LQ.decke(von, () => { if (meiner === gang) { springe(ziel(), 'instant'); fokus(ziel()); } });
      else springe(ziel(), LQ.ruhig.matches || reiter ? 'instant' : 'smooth');
      if (ziel().id === 'start') document.dispatchEvent(new CustomEvent('heim')); // Logo auf der Startseite: von vorn
      return;
    }
    const da = setzeEin(welt);
    if (hoehe !== undefined || LQ.ruhig.matches || !von || !Element.prototype.animate) { // zurück oder vor im Verlauf, oder ohne Bewegung
      try { await da; } catch { if (von) location.href = adresse(welt, id); else location.reload(); return; }
      if (meiner !== gang) return;
      zeigeWelt(welt);
      if (hoehe === undefined) springe(ziel(), 'instant');
      fokus(ziel());
      offen();
      if (hoehe !== undefined) anStelle(startHoehe(welt, hoehe));
      return;
    }
    da.catch(() => {}); // wird unten behandelt, sobald die Tür zu ist

    const tor = $('#tor');
    const lader = $('.lader', tor);
    const [f, t, text] = farben[welt];
    const r = von.getBoundingClientRect();
    const walze = $('.walze', von); // Ist die Karte ausgerollt, wächst die Tür aus der ganzen Karte
    const unterkante = walze ? walze.getBoundingClientRect().bottom : r.bottom;
    tor.style.setProperty('--tor', f);
    tor.style.color = t;
    for (const b of $$('b', lader)) b.textContent = text;
    const fuelle = fuellt(lader);
    lader.hidden = !text;
    fuelle(0, 0);
    tor.classList.add('auf', 'zu');
    lader.getBoundingClientRect();
    fuelle(0.3, 620);
    const W = innerWidth;
    const H = innerHeight;
    await tor.animate([
      { clipPath: `inset(${Math.max(0, r.top)}px ${Math.max(0, W - r.right)}px ${Math.max(0, H - unterkante)}px ${Math.max(0, r.left)}px)` },
      { clipPath: 'inset(0px 0px 0px 0px)' },
    ], { duration: 460, easing: 'cubic-bezier(.7,0,.15,1)', fill: 'both' }).finished;
    try { await da; } catch { if (meiner === gang) { location.replace(adresse(welt, id)); return; } } // nicht zu bekommen: ganz normal hingehen
    if (meiner === gang) { zeigeWelt(welt); springe(ziel(), 'instant'); fokus(ziel()); }
    await oeffne(tor, welt, meiner);
  }

  // Der Satz auf der Tür füllt sich, während die Seite dahinter entsteht. Das läuft auf der Grafikkarte weiter, auch wenn der Rechner gerade viel zu tun hat.
  const fuellt = (lader) => (p, ms) => { lader.style.setProperty('--dauer', ms + 'ms'); lader.style.setProperty('--p', p); };

  // Die Tür ist zu, dahinter steht die richtige Seite: warten, bis sie fertig gebaut ist, dann aufmachen
  async function oeffne(tor, welt, meiner) {
    const [oben, unten] = $$('i', tor), lader = $('.lader', tor), text = farben[welt][2], fuelle = fuellt(lader);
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
    let nurHash = false;
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[href]');
      if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || a.target || a.classList.contains('sprung')) return;
      if (!(adressen ? a.origin === location.origin && weltAn(a.pathname) : a.getAttribute('href').startsWith('#'))) return;
      e.preventDefault();
      if ($('#tor').classList.contains('zu')) return; // Es geht schon eine Tür auf
      if (a.dataset.anliegen) waehleAnliegen(a.dataset.anliegen, a.dataset.paket);
      const { welt, id } = wohin(a), neu = adresse(welt, id);
      const gleich = neu === (adressen ? location.pathname : '') + location.hash;
      if (!gleich) merke();
      geheZu({ welt, id }, a);
      if (gleich) return;
      clearTimeout(uhrMerke);
      if (adressen) history.pushState(null, '', neu);
      else { nurHash = true; location.hash = neu; }
    });
    addEventListener(adressen ? 'popstate' : 'hashchange', () => {
      if (nurHash) { nurHash = false; return; }
      const y = history.state && history.state.y;
      geheZu(wo(), null, typeof y === 'number' ? y : undefined);
    });
    if (adressen) {
      merkeKopf(jetzt, document);
      addEventListener('pageshow', (e) => {
        if (!e.persisted) return;
        if ($('#tor').classList.contains('zu')) { location.reload(); return; } // hinter der Tür verlassen
        if (jetzt !== 'start') return;
        const oben = startHoehe(jetzt, scrollY); // von einer Unterseite zurück, der Browser hat die Seite aufgehoben
        if (oben !== scrollY) window.scrollTo({ top: oben, behavior: 'instant' });
        document.dispatchEvent(new CustomEvent('heim', { detail: true }));
      });
    }
    const ziel = document.getElementById(location.hash.slice(1));
    const y = history.state && history.state.y;
    zeigeWelt(wo().welt);
    if (y > 0) anStelle(startHoehe(jetzt, y)); // neu geladen: wieder an derselben Stelle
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

  /* ---------- Schlussbild: Beide Namen hängen an einer Schnur. Wer zieht, macht daraus ein Schild. ----------
     Sobald die Stelle der Schnur ins Bild kommt, spannt sie sich herüber, und der Satz fällt Buchstabe für Buchstabe darauf.
     Dann hängt sie durch, bis jemand selbst zieht und loslässt. Durch Scrollen passiert nichts. Alle paar Sekunden zupft es
     am Hinweis leicht an der Schnur, als Einladung: Sie spannt sich dabei nicht.
     Wer nur halb herunterscrollt, bleibt genau da stehen, wo er aufhört. Ist das Bild ganz da, geht es für einen Moment nicht weiter
     und danach bleibt es noch eine kurze Strecke stehen. So überscrollt es niemand. */
  function strang() {
    const ort = $('#strang');
    const bahn = ort.parentNode;
    const satz = $('.pointe', ort);
    const mit = $('.mit', ort);
    const name = $('.haupt strong', ort);
    const wurzel = document.documentElement;
    let schnur = null;
    let y0 = window.scrollY, t0 = 0, uhr = 0;
    let finger = false, rad = -1e4, wisch = -1e4; // Liegt ein Finger auf? · letztes Mausrad, letzter Wisch
    let da = false, fest = null, seit = 0;        // Stand das Bild schon einmal? · hier fängt es gerade Schwung ab, und seit wann
    const messe = () => { if (ort.offsetHeight) bahn.style.setProperty('--strang-hoch', ort.offsetHeight + 'px'); };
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
        ort, canvas: $('.staub', ort), text: satz, schilder: $$('.schild', ort), anhang: $('.anhang', ort), zug: mit,
        auftritt: true, haelt: true, staubt: true,
        wende: { locker: text, straff: text.replace('?', '!') },
        gerissen() { ort.classList.add('zieht-an'); schnur.verbinde(); },
        eins,
      });
      if (LQ.ruhig.matches) schnur.stehend();
      LQ.strang = schnur;
      LQ.neuMessen();
    };
    const ziehe = () => {
      if (!schnur || schnur.griff || schnur.automat) return;
      if (schnur.bund) schnur.zupfe(schnur.breite / 2, 900);
      else if (LQ.ruhig.matches) { ort.classList.add('zieht-an'); schnur.verbinde(); schnur.stehend(); }
      else schnur.zieheSelbst(0.5);
    };
    // Erst liegt der Satz, dann zupft es, solange der Hinweis im Bild ist und niemand selbst Hand anlegt
    let zupft = 0;
    const lade = () => {
      if ((schnur && schnur.bund) || LQ.ruhig.matches) return;
      const r = mit.getBoundingClientRect(), los = schnur && !finger && schnur.ladeEin((r.left + r.width / 2 - ort.getBoundingClientRect().left) / schnur.breite);
      zupft = setTimeout(lade, los ? 6000 : 500);
    };
    new IntersectionObserver((e) => { clearTimeout(zupft); if (e[e.length - 1].isIntersecting) zupft = setTimeout(lade, 900); }, { threshold: 0.9 }).observe(mit);
    /* Anhalten, einmal bei jeder Ankunft von oben und erst, wenn das Bild ganz da ist: fange() nimmt Rad und Wisch den Schwung,
       solange das Bild ohnehin steht. Zu sehen ist nur, dass es stehen bleibt. Hineingezogen oder zurückgeholt wird nichts.
       Das Rad geht weiter, sobald der Satz liegt, spätestens nach einer Sekunde. Der nächste Wisch, Hochscrollen und jeder Link gehen sofort. */
    const liegt = () => schnur.zeichen.every((z) => !z.start && !z.frei);
    const fange = (t, ziel) => {
      da = true; seit = t; fest = ziel;
      if (t - rad < 300) return;
      wurzel.style.overflow = 'hidden'; // hält am Handy den Schwung an, zwei Bilder genügen
      requestAnimationFrame(() => requestAnimationFrame(() => { wurzel.style.overflow = ''; }));
    };
    addEventListener('touchstart', () => { finger = true; fest = null; }, { passive: true });
    for (const art of ['touchend', 'touchcancel']) addEventListener(art, (e) => { finger = e.touches.length > 0; wisch = performance.now(); }, { passive: true });
    addEventListener('wheel', (e) => { const t = performance.now(); if (e.deltaY < 0 || (t - rad > 140 && t - seit > 700)) fest = null; rad = t; }, { passive: true });
    document.addEventListener('sprung', () => { rad = wisch = -1e4; fest = null; });

    LQ.beimScrollen(bahn, (h) => {
      const t = performance.now(), y = window.scrollY, tempo = klemme((y - y0) / Math.max(8, t - t0), 0, 4); // Pixel je Millisekunde, abwärts
      y0 = y; t0 = t;
      if (!schnur) return;
      const oben = bahn.getBoundingClientRect().top, strecke = bahn.offsetHeight - ort.offsetHeight;
      const weit = parseFloat(getComputedStyle(ort).top) - oben; // so weit ist das Bild schon stehen geblieben
      if (oben > h * 0.5) da = false;
      clearTimeout(uhr);
      if (weit > -2) uhr = setTimeout(() => { da = true; }, 160);
      if (!schnur.bund && !LQ.ruhig.matches && !da && !finger && tempo > 0.3 && (t - rad < 300 || t - wisch < 3500) && weit > 0 && weit < strecke + h * 0.3) fange(t, Math.round(y - weit + (t - rad < 300 ? 4 : strecke * 0.5)));
      if (fest !== null && (t - seit > 1000 || (t - seit > 400 && liegt()))) fest = null;
      if (fest !== null && y !== fest) {
        document.dispatchEvent(new CustomEvent('versetzt', { detail: fest - y }));
        window.scrollTo({ top: y0 = fest, behavior: 'instant' });
      }
      if (!schnur.haelt) return;
      // Die Schnur muss im Bild sein, sonst fiele der Satz ungesehen. Nur wer schnell kommt, für den beginnt es etwas früher und fällt dichter.
      const linie = ort.getBoundingClientRect().top + schnur.basis;
      if (linie > 0 && linie < h * 0.88 + Math.max(0, tempo - 1) * 300) { ort.classList.add('beginnt'); schnur.los(1 - 0.4 * klemme((tempo - 0.4) / 1.6)); }
    });
    messe();
    new IntersectionObserver((e) => { if (e[e.length - 1].isIntersecting) baue(); }, { rootMargin: '150% 0px' }).observe(ort);
    // Ein Klick irgendwo auf ein Schild zieht an der Schnur. Dicht an der Schnur landet der Klick beim Abschnitt, deshalb zählt, was unter dem Zeiger liegt.
    ort.addEventListener('click', (e) => {
      if (e.target.closest('a')) return;
      const wo = e.target.closest('.mit') || document.elementFromPoint(e.clientX, e.clientY);
      if (wo && wo.closest('.mit, .schild')) ziehe();
    });
    document.addEventListener('betrieb', () => { if (schnur) setze(); });
    // Meldet auch, wenn die Seite nach einem Wechsel wieder zu sehen ist. Ausgeblendet gäbe es nichts zu messen.
    new ResizeObserver(() => { messe(); if (schnur && ort.offsetWidth) setze(); }).observe(ort);
    // Auf jeder Seite beginnt das Schlussbild von vorn
    document.addEventListener('welt', () => {
      da = false;
      if (!schnur || !ort.offsetWidth) return;
      ort.classList.remove('eins', 'zieht-an', 'beginnt');
      schnur.vonVorn();
      if (LQ.ruhig.matches) schnur.stehend();
    });
  }

  /* ---------- Name des Betriebs: einmal eintippen, überall eingesetzt ---------- */
  LQ.betrieb = '';
  function nenne(w, davor) {
    LQ.betrieb = w.trim();
    for (const e of $$('[data-name]')) e.textContent = LQ.betrieb || e.dataset.name;
    document.documentElement.style.setProperty('--wort', Math.max(1, ...LQ.betrieb.split(/[\s-]+/).map((x) => x.length)));
    if (davor) davor();
    document.dispatchEvent(new CustomEvent('betrieb', { detail: LQ.betrieb }));
  }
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
      if (von !== feld) feld.value = w;
      if (von !== klein) klein.value = w;
      nenne(w, () => { fertig(); passe(); });
    };
    feld.addEventListener('input', () => setze(feld.value, feld));
    klein.addEventListener('input', () => setze(klein.value, klein));
    klein.addEventListener('keydown', (e) => { if (e.key === 'Enter') klein.blur(); });
    addEventListener('resize', passe);
    if (LQ.betrieb) setze(LQ.betrieb);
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
    const pendel = werke.map((w) => w.firstElementChild);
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
        pendel[i].style.transform = `rotate(${l.w.toFixed(4)}rad)`;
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
    // Blättern zielt auf eine feste Karte, nicht auf eine Strecke: So zählt auch jeder schnelle Doppelklick.
    let ziel = -1;
    let ruhe = 0;
    const vergiss = () => { ziel = -1; };
    const spaeter = () => { clearTimeout(ruhe); ruhe = setTimeout(vergiss, 160); };
    const stelle = (i) => {
      const w = werke[i];
      const letzte = werke[werke.length - 1];
      const rand = werke[0].offsetLeft - bahn.offsetLeft;
      const ende = letzte.offsetLeft - bahn.offsetLeft + letzte.offsetWidth + rand - bahn.clientWidth;
      return klemme(w.offsetLeft - bahn.offsetLeft + (w.offsetWidth - bahn.clientWidth) / 2, 0, Math.max(0, ende));
    };
    const naechste = () => {
      const weit = werke.map((_, i) => Math.abs(stelle(i) - bahn.scrollLeft));
      return weit.indexOf(Math.min(...weit));
    };
    const blaettere = (r) => {
      ziel = klemme((ziel < 0 ? naechste() : ziel) + r, 0, werke.length - 1);
      bahn.scrollTo({ left: stelle(ziel), behavior: LQ.ruhig.matches ? 'instant' : 'smooth' });
      spaeter();
    };
    bahn.addEventListener('scroll', spaeter, { passive: true });
    for (const art of ['pointerdown', 'wheel']) bahn.addEventListener(art, vergiss, { passive: true });
    for (const b of $$('.blaettern button')) b.addEventListener('click', () => blaettere(+b.dataset.weg));
    bahn.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') { e.preventDefault(); blaettere(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); blaettere(-1); } });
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

  const jedes = (n, f) => { try { f(); } catch (e) { console.error(n, e); } };
  /* Jeder Teil startet einmal, sobald seine Stelle auf der Seite ist. Auf dem Server kommen die Stellen der anderen Seiten erst beim Wechsel dazu. */
  const STELLE = {
    Schlussbild: '#strang', Einstieg: '#einstieg', Name: '#betrieb', Arbeiten: '#bahn',
    Maler: '#idee-maler', Elektro: '#idee-elektro', Heizung: '#idee-heizung', Zimmerei: '#idee-zimmerei', Menues: '#ideen', Leiste: '#leiste', Fuenfte: '#fuenfte',
    Faden: '#ablauf', Texte: '#texte', Kacheln: '#preise', Lehrling: '#lehre', Kette: '#domino', Halt: '#kette', Zopf: '#zopf', Walze: '.kw-bahn',
    Netz: '#netz', Rechner: '#rechner', Ich: '#ich', Hoehe: '#ms-bahn',
  };
  const einstieg = () => {
    const los = () => LQ.einstieg(() => jetzt === 'start'); // start.js
    if (jetzt === 'start') los();
    else document.addEventListener('welt', function spaeter() { if (jetzt === 'start') { document.removeEventListener('welt', spaeter); jedes('Einstieg', los); } });
  };
  const gestartet = new Set();
  function starteTeile() {
    const { Aufbau, ...teile } = LQ.teile;
    const reihe = { Schlussbild: strang, Einstieg: einstieg, Name: name, ...teile, Arbeiten: arbeiten };
    for (const [n, f] of Object.entries(reihe)) if (!gestartet.has(n) && (!STELLE[n] || $(STELLE[n]))) { gestartet.add(n); jedes(n, f); }
    jedes('Aufbau', Aufbau); // nimmt sich nur vor, was neu ist
  }
  function los() {
    jedes('Kopf', kopf);
    jedes('Wege', wege);
    jedes('Bilder', frischeBilder);
    if (history.state && history.state.name) nenne(history.state.name);
    starteTeile();
    document.documentElement.classList.add('bereit');
    jedes('Anfrage', anfrage);
    LQ.baue(jetzt);
    // Wer von einer Unterseite kommt, steht noch vor der geschlossenen Tür
    const tuer = LQ.ankunft;
    LQ.ankunft = null;
    if (tuer) oeffne(tuer, jetzt, gang).finally(() => tuer.remove()); else offen();
    setTimeout(LQ.bereiteVor, 1200);
    if (adressen) setTimeout(() => { for (const w of Object.keys(adressen)) if (w !== jetzt) hole(w).catch(() => {}); }, 1500);
  }
  const schrift = document.fonts ? Promise.race([document.fonts.load('700 80px Outfit', 'hängt?sitzt!'), new Promise((r) => setTimeout(r, 1500))]) : Promise.resolve();
  schrift.then(los, los);
})();

/* start.js
   Die Startseite ist ein einziges Fenster: ein Satz auf der Schnur und zwei Karten daran.
   Der erste Klick auf eine Karte rollt sie aus, und die durchhängende Schnur schnappt dabei hoch: Aus „hängt?“ wird ein
   „sitzt!“. Der zweite Klick führt hinein. Beide Karten dürfen zugleich offen sein, und sie bleiben es, bis jemand sie schließt:
   ein Klick auf die Walze oder den Ring unten, die Walze von Hand hochschieben, mit dem Finger ein Tipp daneben, oder „Noch mal“ für alles.
   Die Schnur lässt sich auch von Hand hochreißen. Scrollen löst hier nichts aus und hält niemanden auf.
   Steht die Maus auf einer geschlossenen Karte, lugt der Bogen ein Stück hervor, und oben steht ihre Zeile.
   Sobald die Schnur straff ist, setzt sich aus dem Kreidestaub des Rucks der letzte Satz zusammen.
   Hängt sie wieder durch, verweht er. Auf niedrigen Handys steht er zwischen Karten und Vorstellung. Dort macht
   er einer offenen Karte Platz, und wer nur an der Schnur zieht, bekommt erst den Satz.
   Wer zurückkommt, findet alles wie beim ersten Besuch: Karten eingerollt, Schnur durchgehängt, Satz weg.

   Stand der Szene
   thema     Welche Zeile oben steht und welche Karte sich beim Hochreißen ausrollt: 0 Website, 1 Ablauf
   offen     Karten, die ausgerollt sind */
(function () {
  'use strict';

  const LQ = window.LQ;
    const $ = (s, w = document) => w.querySelector(s);
  const $$ = (s, w = document) => [...w.querySelectorAll(s)];

  const DOPPELT = 450; // Wer aus Gewohnheit doppelt klickt, soll nicht gleich durch die Tür fallen, in Millisekunden

  LQ.einstieg = function (istStart) {
    const ort = $('#einstieg');
    const wink = $('#wink');
    const rolle = $('.rolle', ort);
    const fazit = $('#fazit');
    const karten = $$('.schild', ort);
    const offen = [false, false];
    const seit = [0, 0];        // wann die Karte zuletzt aufging
    let thema = 0;
    let maus = -1;              // Karte, auf der die Maus steht
    let geschrieben = false;
    let vorgefuehrt = false;    // zieht die Schnur gerade von allein, um sich zu zeigen?
    let finger = false;
    let regung = 0;             // wann sich zuletzt eine Maus, ein Finger oder eine Taste gerührt hat
    let uhr = 0, uhrSatz = 0, uhrFrage = 0, uhrMaus = 0;
    let schnur = null;
    const niedrig = { get matches() { return document.documentElement.classList.contains('bis740'); } };

    // Der letzte Satz besteht aus einzelnen Wörtern, die nacheinander auftauchen
    fazit.replaceChildren(...fazit.textContent.trim().split(/\s+/).flatMap((w, i) => {
      const s = document.createElement('span');
      s.className = 'wo';
      s.textContent = w;
      return i ? [' ', s] : [s];
    }));

    const eineOffen = () => offen[0] || offen[1];
    const inHand = () => !!schnur.griff;
    const locker = () => schnur.ist === 'locker';
    const sagt = (lang, kurz) => { $('.lang', wink).textContent = lang; $('.kurz', wink).textContent = kurz || lang; };

    /* Alles, was sich aus dem Stand der Szene ergibt */
    function richte() {
      const sitzt = !locker() && !(niedrig.matches && eineOffen());
      rolle.style.setProperty('--n', thema);
      karten.forEach((k, i) => {
        k.classList.toggle('auf', offen[i]);
        k.classList.toggle('dran', locker() && !eineOffen() && thema === i);
        k.setAttribute('aria-expanded', offen[i]);
        const r = schnur.schilder[i].rollo;
        r.offen = offen[i];
        r.lugt = maus === i;
      });
      ort.classList.toggle('offen', eineOffen());
      wink.classList.toggle('fertig', !locker());
      if (locker()) sagt('An der Schnur ziehen', 'Schnur ziehen'); else sagt('Noch mal');
      if (sitzt !== geschrieben) {
        geschrieben = sitzt;
        clearTimeout(uhrSatz);
        if (sitzt) uhrSatz = setTimeout(() => schnur.schreibe(fazit), 300);
        else schnur.verwische();
      }
      schnur.wecke();
    }

    /* Eine Karte ausrollen oder einrollen. Die andere bleibt, wie sie ist. */
    function stelle(i, auf) {
      if (auf && !offen[i]) seit[i] = performance.now();
      if (auf) thema = i;
      offen[i] = auf;
      richte();
    }

    /* Hängt die Schnur noch durch, reißt die Karte sie beim Ausrollen hoch */
    function oeffne(i, ruck = 0.28) {
      clearTimeout(uhr);
      stelle(i, true);
      if (locker()) schnur.zieheSelbst(schnur.schilder[i].x / schnur.breite, ruck);
    }

    /* Erster Klick: ausrollen. Zweiter Klick: hinein (seite.js macht die Tür auf), auf Walze oder Ring: wieder einrollen. */
    function waehle(i, e) {
      if (LQ.ruhig.matches || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const rolltEin = e.target.closest('.walze, .zug');
      if (offen[i] && !rolltEin && (!e.detail || e.timeStamp - seit[i] > DOPPELT)) return; // detail 0: Eingabetaste
      e.preventDefault();
      if (!offen[i]) oeffne(i);
      else if (rolltEin) stelle(i, false);
    }

    /* Noch mal von vorn: Karten einrollen, Satz verwischen, Schnur durchhängen lassen */
    function zurueck() {
      clearTimeout(uhr);
      offen[0] = offen[1] = false;
      if (window.scrollY > 8) window.scrollTo({ top: 0, behavior: 'smooth' });
      thema = 0;
      schnur.lockere();
      richte();
    }

    /* Dasselbe ohne Übergang, während die Startseite noch hinter der Tür liegt. Mit los() fällt das Wort auf die Schnur. */
    function vonVorn() {
      if (LQ.ruhig.matches) return;
      for (const u of [uhr, uhrSatz, uhrMaus]) clearTimeout(u);
      vorgefuehrt = finger = geschrieben = false;
      offen[0] = offen[1] = false;
      thema = 0;
      maus = -1;
      schnur.verwische();
      schnur.vonVorn();
      richte();
      beginne();
    }

    // Wer eine Weile nichts tut, sieht einmal, was die Schnur kann. Danach hängt sie wieder durch und wartet.
    const warte = (ms, tu) => {
      clearTimeout(uhr);
      uhr = setTimeout(() => {
        if (!istStart() || LQ.ruhig.matches) return;
        if (!schnur.sichtbar || window.scrollY > 8 || inHand() || document.hidden || performance.now() - regung < 2200) warte(1200, tu);
        else tu();
      }, ms);
    };
    const zeigeVor = () => {
      schnur.zieheSelbst();
      vorgefuehrt = true;
    };
    for (const art of ['pointermove', 'touchstart', 'keydown']) ort.addEventListener(art, () => { regung = performance.now(); }, { passive: true });

    // Solange die Schnur durchhängt, fragt die Überschrift abwechselnd nach Website und Ablauf.
    const wechsle = (ms) => {
      clearTimeout(uhrFrage);
      uhrFrage = setTimeout(() => {
        if (locker() && maus < 0 && !inHand() && schnur.sichtbar && !eineOffen()) { thema = 1 - thema; richte(); }
        wechsle(2900);
      }, ms);
    };

    const messe = () => {
      // Reicht der Platz unter einer ausgerollten Karte nicht für den Ring, verschwindet er
      const k = schnur && schnur.schilder[0];
      const unten = k ? schnur.basis + k.faden + schnur.latte.offsetHeight + k.el.offsetHeight + k.rollo.lang + 34 : 0;
      ort.classList.toggle('knapp', Math.max(ort.offsetHeight, unten) > innerHeight);
      ort.style.setProperty('--wer', $('.wer', ort).offsetHeight + 'px');
      if (schnur) ort.style.setProperty('--basis', schnur.basis.toFixed(0) + 'px');
    };

    schnur = new LQ.Schnur({
      ort,
      canvas: $('.staub', ort),
      text: $('#pointe'),
      schilder: karten,
      auftritt: window.scrollY < 40 && istStart(),
      wende: { locker: 'hängt?', straff: 'sitzt!' },
      gerissen(kraft, gewendet) {
        clearTimeout(uhr);
        const nurGezeigt = vorgefuehrt;
        vorgefuehrt = false;
        if (gewendet) {
          // Der Ruck reißt die Karten hoch. Zog eine Hand, rollt sich die passende dabei ab.
          if (!nurGezeigt && !eineOffen() && !niedrig.matches) stelle(thema, true);
          const s = schnur.schilder[thema];
          s.kv -= 1.6;
          s.wv += 0.6;
        }
        richte();
        if (nurGezeigt) warte(5200, () => { if (!eineOffen() && !inHand()) { schnur.lockere(); richte(); } });
      },
      // Jemand hat eine Karte losgelassen. War der Zug zu schwach für die Schnur, spannt sie sich von selbst.
      gezogen(i, geoeffnet) {
        stelle(i, geoeffnet);
        if (geoeffnet) setTimeout(() => { if (locker()) oeffne(i, 0.3); }, 0);
      },
    });
    LQ.start = schnur;
    schnur.auftrittsort = true;
    messe();
    new ResizeObserver(messe).observe(ort);
    addEventListener('resize', messe);
    let weg = false; // war jemand inzwischen auf einer anderen Seite?
    document.addEventListener('welt', () => {
      if (!istStart()) { weg = true; return; }
      requestAnimationFrame(messe);
      if (weg) vonVorn();
      weg = false;
    });
    document.addEventListener('offen', () => { if (istStart()) schnur.los(); });
    document.addEventListener('heim', (e) => { if (LQ.ruhig.matches) return; if (e.detail) { vonVorn(); schnur.los(); } else zurueck(); });

    wink.addEventListener('click', () => {
      if (LQ.ruhig.matches || inHand()) return;
      if (locker()) schnur.zieheSelbst(); else zurueck();
    });

    karten.forEach((k, i) => {
      // Wer mit der Maus nur darüber hinwegfährt, löst nichts aus
      k.addEventListener('pointerenter', (e) => {
        if (e.pointerType !== 'mouse') return;
        clearTimeout(uhrMaus);
        uhrMaus = setTimeout(() => { if (!inHand()) { maus = thema = i; richte(); } }, 90);
      });
      k.addEventListener('pointerleave', (e) => {
        if (e.pointerType !== 'mouse') return;
        clearTimeout(uhrMaus);
        maus = -1;
        richte();
      });
      k.addEventListener('focus', () => { if (k.matches(':focus-visible') && !LQ.ruhig.matches) oeffne(i); }); // Taste: Die Eingabe führt dann gleich hinein
      k.addEventListener('click', (e) => waehle(i, e));
    });
    // Ein Tipp daneben rollt beide Karten wieder ein
    ort.addEventListener('pointerdown', (e) => { finger = e.pointerType === 'touch'; });
    ort.addEventListener('click', (e) => {
      if (!finger || LQ.ruhig.matches || !eineOffen() || e.target.closest('a, button')) return;
      offen[0] = offen[1] = false;
      richte();
    });

    // Ohne Bewegung steht alles fertig da
    const steh = () => {
      offen[0] = offen[1] = true;
      for (const s of schnur.schilder) s.rollo.offen = true;
      ort.classList.add('offen');
      karten.forEach((k) => { k.classList.add('auf'); k.removeAttribute('aria-expanded'); });
      fazit.classList.add('da');
      schnur.stehend('sitzt!');
    };
    LQ.ruhig.addEventListener('change', () => { if (LQ.ruhig.matches) { clearTimeout(uhr); clearTimeout(uhrFrage); steh(); } });
    if (LQ.ruhig.matches) { steh(); return; }
    function beginne() {
      wechsle(4300);
      warte(9000, () => { if (locker() && !eineOffen()) zeigeVor(); });
    }
    richte();
    beginne();
  };
})();

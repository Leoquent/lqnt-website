/* start.js
   Die Startseite ist ein einziges Fenster: ein Satz auf der Schnur und zwei Karten daran.
   Fährt man über eine Karte, rollt sie sich aus, und oben steht ihre Zeile. Die Schnur bleibt dabei, wie sie ist.
   Straff wird sie nur, wenn jemand zieht (an der Schnur, an einer Karte, am Knopf), auf eine Karte klickt oder
   scrollt. Dann wird aus „hängt?“ ein „sitzt!“, und danach wechselt auch dort die Zeile mit der Karte.
   Mit dem Finger spannt schon der erste Tipp die Schnur und rollt die Karte aus: Während man liest, schreibt sich der
   letzte Satz, und der zweite Tipp geht ohne Warten hinein. An der durchhängenden Schnur passte die Karte auch nicht aufs Handy.
   Beim Scrollen zieht die Seite die Schnur erst sichtbar mit nach unten. Ab einer Schwelle schnappt sie hoch,
   wer vorher anhält oder umkehrt, sieht sie wieder nachgeben.
   Sobald sie straff ist, setzt sich aus dem Kreidestaub des Rucks der letzte Satz zusammen.
   Hängt sie wieder durch, verweht er. Auf niedrigen Handys steht er zwischen Karten und Vorstellung. Dort macht
   er einer offenen Karte Platz, und wer nur an der Schnur zieht, bekommt erst den Satz.
   Durch eine Karte geht es erst, wenn der letzte Satz zu lesen war: Der Klick spannt die Schnur, aus „hängt?“ wird
   „sitzt!“, der Satz schreibt sich, und dann geht die Tür auf. Ein zweiter Klick geht sofort hinein.
   Wer zurückkommt, findet alles wie beim ersten Besuch: Karten eingerollt, Schnur durchgehängt, Satz weg.

   Stand der Szene
   frage     Welche Zeile oben steht, solange keine Karte offen ist und die Schnur durchhängt: 0 Website, 1 Ablauf
   offen     Karten, die gerade jemand offen hält
   stand     Karten, die das Scrollen ausrollt, 0 bis 1. Zurückscrollen rollt sie wieder ein. */
(function () {
  'use strict';

  const LQ = window.LQ;
  const { stufe, klemme } = LQ;
  const $ = (s, w = document) => w.querySelector(s);
  const $$ = (s, w = document) => [...w.querySelectorAll(s)];

  const LESEN = 850;            // So lange steht der fertige Satz mindestens, bevor die Tür aufgeht, in Millisekunden
  const STRECKE = 0.2;          // So weit zieht das Scrollen die Schnur mit, bis sie schnappt, als Anteil der Fensterhöhe

  LQ.einstieg = function (istStart) {
    const ort = $('#einstieg');
    const bahn = ort.parentNode;
    const wink = $('#wink');
    const rolle = $('.rolle', ort);
    const fazit = $('#fazit');
    const karten = $$('.schild', ort);
    const offen = [false, false];
    const stand = [0, 0];
    let frage = 0;
    let antwort = 0;            // Karte, die zuletzt aufging
    let zeile = 0;              // Zeile, die gerade oben steht
    const war = [false, false];
    let naechste = null;        // Karte, die mit dem nächsten Schnappen aufgeht
    let vomScrollen = false;    // hat das Scrollen die Schnur gespannt?
    let geschrieben = false;
    let vorgefuehrt = false;    // zieht die Schnur gerade von allein, um sich zu zeigen?
    let finger = false;
    let bleibt = 0;             // von Hand ausgezogen: So lange bleibt die Karte offen, auch ohne Maus darauf
    let regung = 0;             // wann sich zuletzt eine Maus, ein Finger oder eine Taste gerührt hat
    let uhr = 0, uhrSatz = 0, uhrFrage = 0, uhrMaus = 0, uhrZu = 0;
    let gewaehlt = null;        // angeklickte Karte, durch die es gleich hineingeht
    let gelesen = false;        // Der letzte Satz stand schon einmal lange genug da
    let hinein = false;         // Dieser Klick darf durch
    let uhrTuer = 0;
    let schnur = null;
    const niedrig = { get matches() { return document.documentElement.classList.contains('bis740'); } };

    // Der letzte Satz besteht aus einzelnen Wörtern, die nacheinander auftauchen
    fazit.replaceChildren(...fazit.textContent.trim().split(/\s+/).flatMap((w, i) => {
      const s = document.createElement('span');
      s.className = 'wo';
      s.textContent = w;
      return i ? [' ', s] : [s];
    }));

    const auf = (i) => offen[i] || stand[i] > 0.55;
    const inHand = () => !!schnur.griff && !schnur.griff.mit; // Das Scrollen hält sie nur lose
    const locker = () => schnur.ist === 'locker';
    const sagt = (lang, kurz) => { $('.lang', wink).textContent = lang; $('.kurz', wink).textContent = kurz || lang; };

    /* Alles, was sich aus dem Stand der Szene ergibt */
    function richte() {
      const [a, b] = [auf(0), auf(1)];
      if (a !== b) antwort = b ? 1 : 0;
      else if (a) antwort = war[1] ? (war[0] ? antwort : 0) : 1; // beide offen: die, die dazukam
      war[0] = a; war[1] = b;
      const sitzt = !locker() && !(niedrig.matches && (a || b));
      const n = locker() && !a && !b ? frage : antwort;
      if (n !== zeile) { zeile = n; rolle.style.setProperty('--n', n); }
      karten.forEach((k, i) => {
        k.classList.toggle('auf', auf(i));
        k.classList.toggle('dran', locker() && !a && !b && frage === i);
        const r = schnur.schilder[i].rollo;
        r.offen = offen[i];
        r.stand = stand[i];
      });
      ort.classList.toggle('offen', a || b);
      wink.classList.toggle('fertig', !locker());
      if (locker()) sagt('An der Schnur ziehen', 'Schnur ziehen'); else sagt('Noch mal');
      if (sitzt !== geschrieben) {
        geschrieben = sitzt;
        clearTimeout(uhrSatz);
        const eilig = !!gewaehlt; // Wer schon geklickt hat, soll nicht lange warten
        if (sitzt) uhrSatz = setTimeout(() => schnur.schreibe(fazit, eilig ? 1.6 : 1), eilig ? 160 : 300);
        else { gelesen = gelesen || lasSatz(); schnur.verwische(); }
      }
      schnur.wecke();
    }

    const lasSatz = () => !!schnur.satz && schnur.satz.fertig > 0 && performance.now() - schnur.satz.fertig > LESEN;

    /* Klick auf eine Karte. Steht der letzte Satz schon da, geht es sofort hinein (seite.js macht die Tür auf).
       Sonst kommt erst er: Die Schnur schnappt hoch, der Satz schreibt sich, und danach klickt die Karte noch einmal. */
    function waehle(k, i, e) {
      if (hinein || LQ.ruhig.matches || e.metaKey || e.ctrlKey || e.shiftKey) return;
      if (gewaehlt) { lassSein(); return; } // zweiter Klick: ohne zu warten
      if (finger && !auf(i)) { e.preventDefault(); oeffne(i, 0.24); return; } // Finger: Der erste Tipp rollt die Karte aus
      const versperrt = niedrig.matches && Math.max(...stand) > 0.55; // auf niedrigen Handys ist dann kein Platz für den Satz
      if (!locker() && (versperrt || (geschrieben ? lasSatz() : gelesen))) return;
      e.preventDefault();
      gewaehlt = k;
      ort.classList.add('waehlt');
      k.classList.add('hindurch');
      if (niedrig.matches) offen[0] = offen[1] = false;
      if (locker()) oeffne(i, 0.28); else richte();
      const y = window.scrollY, spaetestens = performance.now() + 5500;
      uhrTuer = setInterval(() => {
        if (!istStart() || Math.abs(window.scrollY - y) > 60 || (inHand() && !schnur.automat)) { lassSein(); return; } // hat es sich anders überlegt
        if (!lasSatz() && performance.now() < spaetestens) return;
        lassSein();
        hinein = true;
        k.click();
        hinein = false;
      }, 50);
    }
    function lassSein() {
      clearInterval(uhrTuer);
      if (gewaehlt) gewaehlt.classList.remove('hindurch');
      ort.classList.remove('waehlt');
      gewaehlt = null;
    }

    /* Eine Karte ausrollen. Mit ruck zieht sie die durchhängende Schnur dabei straff. */
    function oeffne(i, ruck = 0) {
      if (LQ.ruhig.matches) { rolle.style.setProperty('--n', i); return; }
      clearTimeout(uhr);
      clearTimeout(uhrZu);
      if (locker() && ruck) {
        frage = naechste = i;
        richte();
        schnur.zieheSelbst(schnur.schilder[i].x / schnur.breite, ruck);
        return;
      }
      if (offen[i]) return;
      offen[1 - i] = false;
      offen[i] = true;
      frage = i;
      richte();
    }

    /* Niemand hält die Karte mehr: Sie rollt sich wieder ein. Die Schnur bleibt, wie sie ist. */
    function schliesse(ms = 260, danach) {
      clearTimeout(uhrZu);
      uhrZu = setTimeout(() => {
        if (gewaehlt || inHand() || schnur.karte || performance.now() < bleibt) { schliesse(400, danach); return; }
        naechste = null;
        offen[0] = offen[1] = false;
        richte();
        wechsle(4300);
        if (danach) danach();
      }, ms);
    }

    /* Noch mal von vorn: Karten einrollen, Satz verwischen, Schnur durchhängen lassen */
    function zurueck() {
      for (const u of [uhr, uhrZu]) clearTimeout(u);
      naechste = null;
      vomScrollen = gelesen = false;
      offen[0] = offen[1] = false;
      if (window.scrollY > 8) window.scrollTo({ top: 0, behavior: 'smooth' });
      frage = 0;
      schnur.gibNach();
      schnur.lockere();
      richte();
    }

    /* Dasselbe ohne Übergang, während die Startseite noch hinter der Tür liegt. Mit los() fällt das Wort auf die Schnur. */
    function vonVorn() {
      if (LQ.ruhig.matches) return;
      for (const u of [uhr, uhrSatz, uhrMaus, uhrZu, uhrNach]) clearTimeout(u);
      lassSein();
      naechste = null;
      vomScrollen = vorgefuehrt = finger = gelesen = geschrieben = false;
      offen[0] = offen[1] = war[0] = war[1] = false;
      stand[0] = stand[1] = frage = antwort = bleibt = 0;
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
        if (!schnur.sichtbar || inHand() || document.hidden || performance.now() - regung < 2200) warte(1200, tu);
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
        if (locker() && naechste === null && !schnur.griff && schnur.sichtbar && !auf(0) && !auf(1)) { frage = 1 - frage; richte(); }
        wechsle(2900);
      }, ms);
    };

    const messe = () => {
      ort.style.setProperty('--start-oben', Math.min(0, innerHeight - ort.offsetHeight) + 'px');
      bahn.style.setProperty('--start-hoch', ort.offsetHeight + 'px');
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
        if (gewendet) {
          // Der Ruck reißt die Karten hoch, und die passende rollt sich dabei ab
          const i = naechste !== null ? naechste : frage;
          if (gewaehlt ? !niedrig.matches : naechste !== null || !(niedrig.matches || vomScrollen || auf(0) || auf(1))) offen[i] = true;
          antwort = i;
          naechste = null;
          schnur.schilder[i].kv -= 1.6;
          schnur.schilder[i].wv += 0.6;
        }
        richte();
        // Wer an der Schnur gezogen hat und nicht auf der Karte steht, sieht sie kurz und dann rollt sie sich ein
        const nurGezeigt = vorgefuehrt;
        vorgefuehrt = false;
        if (gewaehlt || vomScrollen || finger || karten.some((k) => k.matches(':hover, :focus-visible'))) return;
        warte(5200, () => schliesse(0, () => { if (nurGezeigt && !vomScrollen) setTimeout(() => { if (!auf(0) && !auf(1) && !schnur.griff) { schnur.lockere(); richte(); } }, 900); }));
      },
      // Jemand hat eine Karte losgelassen. War der Zug zu schwach für die Schnur, spannt sie sich von selbst.
      gezogen(i, geoeffnet) {
        offen[i] = geoeffnet;
        if (geoeffnet) { offen[1 - i] = false; bleibt = performance.now() + 4500; }
        richte();
        if (geoeffnet) setTimeout(() => { if (locker()) schnur.zieheSelbst(schnur.schilder[i].x / schnur.breite, 0.3); }, 0);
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
      lassSein();
      if (locker()) schnur.zieheSelbst(); else zurueck();
    });

    karten.forEach((k, i) => {
      // Maus: Solange sie auf der Karte steht, bleibt der Bogen unten. Wer nur darüber hinwegfährt, löst nichts aus.
      k.addEventListener('pointerenter', (e) => {
        if (e.pointerType !== 'mouse') return;
        clearTimeout(uhrMaus);
        clearTimeout(uhrZu);
        uhrMaus = setTimeout(() => { if (!inHand() && !gewaehlt) oeffne(i); }, 90);
      });
      k.addEventListener('pointerleave', (e) => {
        if (e.pointerType !== 'mouse') return;
        clearTimeout(uhrMaus);
        schliesse();
      });
      k.addEventListener('focus', () => { if (k.matches(':focus-visible') && !gewaehlt) oeffne(i); });
      k.addEventListener('blur', () => { if (offen[i] && !finger) schliesse(); });
      k.addEventListener('pointerdown', (e) => { finger = e.pointerType === 'touch'; });
      k.addEventListener('click', (e) => waehle(k, i, e));
    });
    // Ein Tipp daneben rollt die Karte wieder ein
    ort.addEventListener('click', (e) => { if (finger && (offen[0] || offen[1]) && !e.target.closest('.schild, .wink')) schliesse(0); });

    /* Scrollen erzählt dieselbe Szene Schritt für Schritt, vorwärts wie rückwärts */
    let vorher = 0, uhrNach = 0, haelt = false; // haelt: Der Finger liegt noch auf dem Bild
    const nach = () => { clearTimeout(uhrNach); uhrNach = setTimeout(() => { if (!haelt) schnur.gibNach(); }, 500); };
    ort.addEventListener('touchstart', () => { haelt = true; }, { passive: true });
    for (const art of ['touchend', 'touchcancel']) ort.addEventListener(art, () => { haelt = false; nach(); });
    LQ.beimScrollen(ort, (h) => {
      if (LQ.ruhig.matches) return;
      const y = window.scrollY;
      const zone = bahn.offsetHeight - ort.offsetHeight;
      const ueber = Math.max(0, ort.offsetHeight - h);
      const p = (y - ueber) / Math.max(1, zone);
      const hinunter = y > vorher;
      vorher = y;
      if (y > 8) clearTimeout(uhr);
      if (locker() && naechste === null && !gewaehlt && !inHand() && !schnur.automat && (hinunter || schnur.griff)) {
        const zug = klemme((y - 4) / (ueber + h * STRECKE));
        vomScrollen = zug > 0;
        schnur.zieheMit(zug);
        nach();
      }
      if (vomScrollen && y < 4 && !locker() && !offen[0] && !offen[1] && !schnur.griff) { vomScrollen = false; schnur.lockere(); richte(); }
      const a = stufe(p, 0.26, 0.52); // erst, wenn sie hochgeschnappt ist
      const b = stufe(p, 0.54, 0.8);
      if (a === stand[0] && b === stand[1]) return;
      stand[0] = a;
      stand[1] = b;
      richte();
    });

    // Ohne Bewegung steht alles fertig da
    const steh = () => {
      offen[0] = offen[1] = true;
      for (const s of schnur.schilder) s.rollo.offen = true;
      ort.classList.add('offen');
      karten.forEach((k) => k.classList.add('auf'));
      fazit.classList.add('da');
      schnur.stehend('sitzt!');
    };
    LQ.ruhig.addEventListener('change', () => { if (LQ.ruhig.matches) { clearTimeout(uhr); clearTimeout(uhrFrage); steh(); } });
    if (LQ.ruhig.matches) { steh(); return; }
    function beginne() {
      wechsle(4300);
      warte(9000, () => { if (locker() && !auf(0) && !auf(1)) zeigeVor(); });
    }
    richte();
    beginne();
  };
})();

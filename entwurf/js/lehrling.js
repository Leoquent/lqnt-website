/* lehrling.js
   KI-Seite: Der Lehrling lernt in vier Schritten eine Aufgabe aus dem gewählten Betrieb.
   Jeder Schritt macht aus einem Stück Notizzettel ein fertiges Ergebnis und schlägt zwei Streben
   in einen wackeligen Holzrahmen. Nach vier Schritten steht er.
   Beim Scrollen kommen die Schritte von selbst. Wer einen Betrieb antippt, sieht alles sofort ablaufen. */
(function () {
  'use strict';
  const LQ = window.LQ;
  const { klemme, stufe, misch, V } = LQ;
  const $ = (s, w = document) => w.querySelector(s);

  /* ---------- Texte: hier lässt sich alles ändern ---------- */
  const STAND = ['Wackelt.', 'Hm.', 'Wird.', 'Fast.', 'Sitzt.'];

  // Je Betrieb: von = womit es anfängt, sagt = die vier Schritte,
  // zettel = was heute auf dem Zettel steht, fertig = was der Lehrling daraus macht,
  // gewinn = was der Betrieb davon hat, wer = wer es macht. Alle Beispiele sind erfunden.
  const LERNT = 'Das lernt Ihr Team bei mir.', BAUE = 'Das baue ich für Sie.';
  const BETRIEBE = [
    { name: 'Solar', bild: 'solar', von: 'Zettel vom Dach, per WhatsApp geschickt',
      sagt: ['Schau dir das Dach an.', 'Lies meinen Zettel.', 'Rechne mit unseren Preisen.', 'Schreib das Angebot.'],
      zettel: ['Fam. Brandt, Musterweg 4', '9,20 x 5,40, Gaube!', 'Module? Speicher?', 'Angebot bis Freitag!!'],
      fertig: ['Die Adresse reicht für Umriss, Richtung und Sonnenstunden.', '9,20 × 5,40 m, die Gaube bleibt frei.', '19 Module, Wechselrichter, Speicher. Preise aus Ihrer Liste.', 'Fertig. Das PDF liegt in Ihrem WhatsApp.'],
      gewinn: 'Das Angebot ist da, bevor Sie zurück im Betrieb sind.', wer: BAUE },
    { name: 'Heizung', bild: 'heizung', von: 'Foto vom Typenschild, direkt aus dem Heizungskeller',
      sagt: ['Lies das Typenschild.', 'Such im richtigen Handbuch.', 'Sag, was ich prüfen soll.', 'Schreib den Bericht mit.'],
      zettel: ['Therme im Keller, Fehler E12', 'Handbuch liegt im Büro', 'Elektrode? Gasventil?', 'Bericht heute Abend noch'],
      fertig: ['Gerät, Baujahr und Seriennummer erkannt.', 'E12 steht im Handbuch auf Seite 48.', 'Erst Stecker und Zündelektrode, dann das Gasventil.', 'Der Einsatzbericht steht. Sie lesen nur noch drüber.'],
      gewinn: 'Der Monteur hat die Antwort im Keller und nicht erst im Büro.', wer: LERNT },
    { name: 'Elektro', bild: 'elektro', von: 'Sprachnotiz vor dem offenen Sicherungskasten',
      sagt: ['Hör mir zu.', 'Ordne alles nach Räumen.', 'Frag, wenn etwas fehlt.', 'Mach es druckfertig.'],
      zettel: ['F1 Herd, F2 F3 Küche', 'F4 F5 Bad, F6 Flur', 'F7 weiß ich grad nicht', 'Beschriftung fehlt noch'],
      fertig: ['12 Sicherungen verstanden.', 'Küche, Bad, Flur, Wohnen, Keller: sauber sortiert.', 'Frage an Sie: Was hängt an F7?', 'Liste und Klebestreifen sind fertig zum Drucken.'],
      gewinn: 'Die Liste ist fertig, bevor der Kasten wieder zu ist.', wer: LERNT },
    { name: 'Dach', bild: 'dach', von: '60 Handyfotos nach dem Sturm',
      sagt: ['Sortier die Fotos.', 'Zeig mir die Schäden.', 'Trag sie im Dach ein.', 'Schreib den Bericht.'],
      zettel: ['IMG_2041 bis IMG_2100', '3 Ziegel? First auch?', 'welche Seite war das', 'Versicherung wartet!!'],
      fertig: ['60 Fotos, nach Dachseiten geordnet.', '3 Stellen gefunden. Sie schauen über jede drüber.', 'First, Ortgang, Nordseite: im Plan markiert.', 'Schadensbericht mit Fotos, fertig für die Versicherung.'],
      gewinn: 'Aus 60 Fotos wird ein Bericht, den die Versicherung versteht.', wer: LERNT },
    { name: 'Maler', bild: 'maler', von: 'Sprachnachricht vom Gesellen auf der Baustelle',
      sagt: ['Schau ins Angebot.', 'Finde, was extra ist.', 'Rechne es aus.', 'Schreib den Nachtrag.'],
      zettel: ['Wohnzimmer + Flur fertig', 'Kellertür auch gemacht', '3 Std, Lack von uns', 'wer schreibt das auf??'],
      fertig: ['Wohnzimmer und Flur stehen im Angebot.', 'Die Kellertür steht nicht drin. Sie ist extra.', '3 Stunden und Lack, zu Ihren Preisen.', 'Nachtrag geschrieben. Raus geht er, wenn Sie Ja sagen.'],
      gewinn: 'Was extra war, steht auch auf der Rechnung.', wer: LERNT },
    { name: 'Tischlerei', bild: 'tischler', von: 'Foto von der Skizze auf einem Stück Karton',
      sagt: ['Lies meine Skizze.', 'Mach eine Stückliste.', 'Plan den Zuschnitt.', 'Bereite die Bestellung vor.'],
      zettel: ['Schrank 240 x 200, t 60', '3 Türen, 6 Böden', 'Eiche, 19er', 'Platten bestellen!!'],
      fertig: ['Schrank, 240 × 200 × 60 cm, drei Türen.', 'Alle Teile mit Maß und Kante aufgelistet.', 'So auf die Platten gelegt, dass wenig übrig bleibt.', 'Die Bestellung liegt bereit. Sie sagen Ja.'],
      gewinn: 'Abends gezeichnet, morgens bestellt.', wer: 'Das Tool dafür bauen wir zusammen.' },
    { name: 'Bau', bild: 'bau', von: 'Vier Sprachnachrichten von der Baustelle',
      sagt: ['Hör alle Nachrichten ab.', 'Schreib das Wetter dazu.', 'Frag nach, was fehlt.', 'Leg den Tag ab.'],
      zettel: ['Decke EG betoniert, 4 Mann', 'Regen ab Mittag', 'Lieferschein weg?', 'Bautagebuch seit Di offen'],
      fertig: ['Decke EG betoniert. 4 Mann, 7 bis 16 Uhr.', 'Regen ab 12 Uhr, 6 Grad.', 'Frage an den Polier: Wo ist der Lieferschein?', 'Der Dienstag ist fertig, mit Fotos.'],
      gewinn: 'Das Bautagebuch schreibt sich auf der Heimfahrt.', wer: BAUE },
    { name: 'Nachlasspflege', bild: 'nachlass', von: '50 Münzen auf zwei Fotos, vorne und hinten',
      sagt: ['Schneid jede Münze aus.', 'Finde heraus, was es ist.', 'Rechne den Metallwert.', 'Sortier alles in eine Liste.'],
      zettel: ['Kiste 3, ca. 50 Münzen', 'DM? Silber? Gold?', 'Gewicht?? Kurs??', 'Liste bis Montag'],
      fertig: ['50 Münzen, jede mit eigenem Bild.', 'Land, Jahr, Metall und Gewicht in Datenbanken nachgeschlagen.', 'Gold und Silber zum Kurs von heute, dazu der Sammlerwert.', 'Eine Liste nach Wert. Sie prüfen, was auffällt.'],
      gewinn: 'Eine Kiste Münzen, zwei Fotos, eine fertige Liste.', wer: BAUE },
    { name: 'Hausverwaltung', bild: 'haus', von: 'Das Postfach am Montagmorgen',
      sagt: ['Zeig mir, was brennt.', 'Leg den Vorgang an.', 'Schlag Handwerker vor.', 'Schreib die Antworten vor.'],
      zettel: ['16 neue Mails', 'Wasser tropft! 3. OG', 'wer kann heute?', '16 mal antworten...'],
      fertig: ['2 dringend, 5 diese Woche, 9 können warten.', 'Wasserschaden im 3. OG: angelegt, Fotos dabei.', 'Vorschlag: Ihr Installateur, heute um 14 Uhr.', '16 Entwürfe. Raus geht nur, was Sie freigeben.'],
      gewinn: 'Um acht ist das Postfach sortiert.', wer: BAUE },
  ];

  // Die eine Anweisung zum Mitnehmen: etwas Leichtes, das jeder sofort ausprobieren kann
  const ANWEISUNG = (name) => [
    `Du arbeitest für ${name}. Du machst aus meinen Notizen vom Termin ein Angebot.`,
    '',
    '1. Ordne die Arbeiten in der Reihenfolge, in der wir sie machen.',
    '2. Nimm nur Preise aus unserer Liste. Was dort fehlt, markierst du mit OFFEN.',
    '3. Stell mir höchstens drei Fragen, bevor du schreibst.',
    '4. Schreib freundlich und einfach, so wie wir reden. Keine Floskeln.',
    '',
    'Zeig mir immer erst den Entwurf. Verschickt wird nur, was ich freigebe.',
    '',
    'Unsere Preisliste: [hier einfügen]',
    'Meine Notizen: [hier einfügen, Namen und Adressen weglassen]',
  ].join('\n');

  LQ.teile.Lehrling = function () {
    const akt = $('#lehre');
    const buehneEl = $('#werkstatt');
    const standEl = $('#stand');
    const brief = $('#brief');
    const auswahl = $('#auswahl');
    let g = BETRIEBE[0], spielt = 0;
    const an = [false, false, false, false];
    let zone = 0, W = 0, Ho = 0, zuletzt = -1; // Regeln durch Scrollen, Bühnenmaß, letzte Scrolltiefe

    /* ---------- Blatt: links beginnt es als Notizzettel ---------- */
    const bild = LQ.Skizze($('#skizze'));
    const absatz = [0, 1, 2, 3].map((i) => {
      const p = document.createElement('p');
      const alt = document.createElement('span');
      const neu = document.createElement('span');
      p.className = 'b' + i;
      alt.className = 'alt';
      neu.className = 'neu';
      p.append(alt, neu);
      brief.append(p);
      return { p, alt, neu, uhr: 0 };
    });
    function fuelle() {
      $('#p-von').textContent = g.von;
      absatz.forEach((a, i) => { a.alt.textContent = g.zettel[i]; a.neu.textContent = g.fertig[i]; });
      $('#gewinn').textContent = g.gewinn;
      $('#wer').textContent = g.wer;
      knoepfe.forEach((b, i) => { b.lastChild.textContent = g.sagt[i]; });
      bild.nimm(g.bild);
      passe();
    }

    /* ---------- Betrieb wählen: Das Blatt wird getauscht, die Streben fallen, und es geht sofort von vorn los ---------- */
    const wahl = BETRIEBE.map((x) => {
      const k = document.createElement('button');
      k.type = 'button';
      k.textContent = x.name;
      k.setAttribute('aria-pressed', x === g);
      k.addEventListener('click', () => waehle(x));
      auswahl.append(k);
      return k;
    });
    const eigener = document.createElement('a');
    eigener.href = '#kontakt';
    eigener.dataset.anliegen = 'KI im Betrieb';
    eigener.textContent = 'Ihr Betrieb?';
    auswahl.append(eigener);
    function halt() { clearTimeout(spielt); spielt = 0; }
    function waehle(x) {
      halt();
      g = x;
      wahl.forEach((k, i) => k.setAttribute('aria-pressed', BETRIEBE[i] === g));
      const k = wahl[BETRIEBE.indexOf(g)];
      auswahl.scrollTo({ left: k.offsetLeft - (auswahl.clientWidth - k.offsetWidth) / 2, behavior: LQ.ruhig.matches ? 'instant' : 'smooth' });
      LQ.klang && LQ.klang.klick && LQ.klang.klick();
      if (LQ.ruhig.matches) { fuelle(); for (let i = 0; i < 4; i++) bild.schritt(i, true, true); return; }
      for (let i = 0; i < 4; i++) regel(i, false, false, true);
      fuelle();
      const blatt = $('.arbeitsblatt', buehneEl);
      if (blatt.animate) blatt.animate([{ transform: 'translate(34px, 26px) rotate(2.4deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' });
      schubse(1);
      let i = 0;
      const naechster = () => { if (i > 3) { spielt = 0; return; } regel(i++, true); spielt = setTimeout(naechster, 1250); };
      spielt = setTimeout(naechster, 800);
    }
    // Schrift so groß, dass der Brief in jedem Zustand aufs Blatt passt
    function passe() {
      const tisch = $('.schreibtisch', buehneEl), blatt = $('.arbeitsblatt', buehneEl);
      if (!tisch.clientHeight) return;
      const hoch = innerWidth < 640 || innerWidth < innerHeight;
      // Erst messen, was außer Zeichnung und Text gebraucht wird, dann die Zeichnung, dann die Schrift
      const rest = tisch.clientHeight - $('.post', buehneEl).offsetHeight - $('.ergebnis', buehneEl).offsetHeight - 14;
      if (rest < 60) return;
      const breite = blatt.clientWidth;
      let wunsch = Math.min(breite * 0.35, rest * (hoch ? 0.42 : 0.46));
      const probe = brief.cloneNode(true);
      probe.removeAttribute('id');
      probe.classList.add('mass');
      brief.parentNode.append(probe);
      const zeilen = [...probe.children];
      const groesse = () => {
        let fs = innerWidth < 640 ? 17 : hoch ? 24 : klemme(19 + (innerWidth - 1280) * 0.0094, 17, 28);
        for (; fs > 12; fs -= 0.5) {
          probe.style.fontSize = fs + 'px';
          const hoehe = (neu) => { zeilen.forEach((p) => p.classList.toggle('gut', neu)); return zeilen.map((p) => p.offsetHeight); };
          const alt = hoehe(false), neu = hoehe(true), rand = probe.offsetHeight - neu.reduce((a, h) => a + h, 0);
          if (rand + alt.reduce((a, h, i) => a + Math.max(h, neu[i]), 0) <= rest - wunsch) break;
        }
        return fs;
      };
      // Auf kleinen Handys geht die Lesbarkeit vor: lieber die Zeichnung kleiner
      let fs = groesse();
      while (fs < 14 && wunsch > rest * 0.29) { wunsch -= rest * 0.04; fs = groesse(); }
      buehneEl.style.setProperty('--skizze', wunsch.toFixed(0) + 'px');
      probe.remove();
      brief.style.fontSize = fs + 'px';
      bild.miss();
    }

    function wechsle(i, neu, sofort) {
      const a = absatz[i];
      clearTimeout(a.uhr);
      const tausche = () => {
        const h0 = a.p.offsetHeight;
        a.p.classList.toggle('gut', neu);
        a.p.classList.remove('streich');
        const h1 = a.p.offsetHeight;
        if (!sofort && a.p.animate && !LQ.ruhig.matches && h0 !== h1) a.p.animate([{ height: h0 + 'px' }, { height: h1 + 'px' }], { duration: 320, easing: 'cubic-bezier(.3,.8,.3,1)' });
      };
      if (neu && !sofort && !LQ.ruhig.matches) { a.p.classList.add('streich'); a.uhr = setTimeout(tausche, 430); } else tausche();
    }

    /* ---------- Schritte ---------- */
    const knoepfe = [0, 1, 2, 3].map((i) => {
      const b = document.createElement('button');
      const nr = document.createElement('i');
      b.type = 'button';
      nr.textContent = i + 1;
      nr.setAttribute('aria-hidden', 'true');
      b.append(nr, document.createElement('span'));
      b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', () => { halt(); regel(i, !an[i]); });
      $('#regeln').append(b);
      return b;
    });
    const zahl = () => an.filter(Boolean).length;
    function regel(i, ja, sofort, still) {
      if (an[i] === ja) return;
      an[i] = ja;
      knoepfe[i].setAttribute('aria-pressed', ja);
      wechsle(i, ja, sofort || still);
      bild.schritt(i, ja, sofort);
      if (!sofort) schlage(i, ja);
      else streben.forEach((s) => { if (s.regel === i) { s.k = ja ? 1 : 0; s.ab = 0; } });
      const wort = STAND[zahl()];
      if (standEl.textContent !== wort) {
        const tu = () => { standEl.textContent = STAND[zahl()]; messeWort(); };
        if (sofort || still || LQ.ruhig.matches || !standEl.animate) tu(); else { setTimeout(tu, 420); }
      }
      buehneEl.classList.toggle('fest', zahl() === 4);
      wach = true;
    }

    /* ---------- Arbeitsanweisung zum Mitnehmen ---------- */
    const zettel = $('#zettel');
    const schreibeZettel = () => { zettel.textContent = ANWEISUNG(LQ.betrieb || 'unseren Betrieb'); };
    $('#kopieren').addEventListener('click', () => {
      const melde = (t) => { $('#kopiert').textContent = t; };
      const fertig = () => melde('Kopiert. In Claude, ChatGPT oder Gemini einfügen und ausprobieren.');
      // Manche eingebetteten Ansichten sperren die Zwischenablage: dann markieren und auf dem alten Weg kopieren
      const markiere = () => {
        const s = getSelection(), b = document.createRange();
        b.selectNodeContents(zettel); s.removeAllRanges(); s.addRange(b);
        let ging = false;
        try { ging = document.execCommand('copy'); } catch (e) { /* dann von Hand */ }
        if (ging) fertig(); else melde('Der Text ist markiert. Jetzt noch kopieren.');
      };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(zettel.textContent).then(fertig, markiere);
      else markiere();
    });
    document.addEventListener('betrieb', schreibeZettel);
    schreibeZettel();

    /* ---------- Der Rahmen in 3D ---------- */
    const L = 1.45, Q = 1.0, H = 2.15, S = 0.17, K = 0.66;
    const ecken = [[-L, S, Q], [L, S, Q], [L, S, -Q], [-L, S, -Q]];
    const streben = [];
    const strebe = (r, e, richtung) => streben.push({ regel: r, e, r: richtung, k: 0, ab: 0, tempo: 0 });
    strebe(0, 0, [1, 0, 0]); strebe(0, 1, [-1, 0, 0]);
    strebe(1, 2, [-1, 0, 0]); strebe(1, 3, [1, 0, 0]);
    strebe(2, 0, [0, 0, -1]); strebe(2, 3, [0, 0, 1]);
    strebe(3, 1, [0, 0, -1]); strebe(3, 2, [0, 0, 1]);
    let b = null, wach = true, still = 0;
    const lage = { x: 0.34, vx: 0, z: 0.14, vz: 0 };
    const balken = [];
    const NR = {};
    const neuer = (n, m) => { NR[n] = NR[n] || []; NR[n].push(balken.length); balken.push({ saat: balken.length * 2.17 + 1.1, ...m }); };
    for (let i = 0; i < 4; i++) neuer('schwelle', { b: S, h: S, l: (i % 2 ? 2 * Q - S : 2 * L + S) });
    for (let i = 0; i < 4; i++) neuer('staender', { b: S, h: S, l: H, marke: H / 2 - K });
    for (let i = 0; i < 4; i++) neuer('raehm', { b: S, h: S, l: (i % 2 ? 2 * Q - S : 2 * L + S * 2.4) });
    for (let i = 0; i < 2; i++) neuer('balken', { b: S * 0.8, h: S, l: 2 * Q + S * 2.4 });
    for (let i = 0; i < 8; i++) neuer('strebe', { b: S * 0.6, h: S * 0.85, l: K * Math.SQRT2 + 0.05, stoff: 1 });

    function schlage(i, ja) {
      if (!b) return;
      let n = 0;
      for (const s of streben) if (s.regel === i) { if (ja) { s.k = 0.0001; s.ab = 0; s.warte = 0.28 + 0.16 * n++; } else { s.ab = 0.0001; } }
    }
    function schubse(d = 1) {
      const n = zahl();
      lage.vx += d * [2.1, 2.0, 1.9, 1.7, 1.5][n];
      lage.vz += 0.5 * d * (Math.random() < 0.5 ? 1 : -1);
      LQ.klang && LQ.klang.holz(0.4, n === 4 ? 1.25 : 0.62);
      wach = true;
    }
    $('#schubs').addEventListener('click', () => schubse(Math.random() < 0.5 ? 1 : -1));
    let zieht = null;
    const cv = $('#rahmen');
    cv.addEventListener('pointerdown', (e) => { zieht = { id: e.pointerId, x: e.clientX, weg: 0 }; });
    addEventListener('pointermove', (e) => { if (!zieht || zieht.id !== e.pointerId) return; const d = e.clientX - zieht.x; zieht.x = e.clientX; zieht.weg += Math.abs(d); lage.vx += klemme(d * 0.03, -0.6, 0.6) * (zahl() === 4 ? 0.6 : 1); wach = true; });
    for (const t of ['pointerup', 'pointercancel']) addEventListener(t, (e) => { if (zieht && zieht.id === e.pointerId) { if (t === 'pointerup' && zieht.weg < 6) schubse(e.clientX > innerWidth / 2 ? -1 : 1); zieht = null; } });

    LQ.wenn('ki', () => {
      try { b = new LQ.Buehne(cv, balken, { schatten: 1024, umfang: 3.3, dichteMax: 1.75 }); } catch (e) { buehneEl.classList.add('flach'); } // ohne 3D bleiben Wort, Brief und Regeln
      LQ.lehrling = { szene, b, lage, waehle, BETRIEBE, bild };
    });
    // Wer mit der Tab-Taste bei den Regeln ankommt, wird an den Arbeitsplatz gebracht
    buehneEl.addEventListener('focusin', () => {
      if (LQ.ruhig.matches || buehneEl.classList.contains('dabei')) return;
      scrollTo({ top: scrollY + akt.getBoundingClientRect().top + 2.16 * buehneEl.offsetHeight, behavior: 'instant' });
    });
    fuelle();
    addEventListener('resize', () => { passe(); wach = true; });
    document.addEventListener('welt', () => requestAnimationFrame(passe));
    document.fonts.ready.then(() => { bild.male(); if (document.fonts.load) document.fonts.load('400 20px Zettel').then(passe); });

    if (LQ.ruhig.matches) for (let i = 0; i < 4; i++) regel(i, true, true);

    const FOV = 0.46;
    const auge = (g, wi) => { const d = g / (2 * Math.tan(FOV / 2)); return [Math.sin(wi) * d, 1.7 + 0.24 * d * 0.55, Math.cos(wi) * d]; };
    const ZIEL = [0, 1.18, 0];

    // „Wackelt.“ ist länger als „Sitzt.“: Das Wort wird so groß, dass es neben den Brief passt
    const quer = () => W >= 560 && Ho <= W;
    const wort = { b: 0, h: 0, links: 0, rechts: 0 };
    function messeWort() {
      if (!W) return;
      const p = standEl.parentNode;
      const rand = $('#regeln').offsetLeft;
      wort.links = quer() ? rand * 0.6 : 10;
      wort.rechts = quer() ? W * 0.55 - 26 : W - 10;
      p.style.setProperty('--klein', 1);
      const f = Math.min(1, ((wort.rechts - wort.links) * (quer() ? 0.9 : 0.96)) / standEl.offsetWidth);
      p.style.setProperty('--klein', f.toFixed(4));
      wort.b = standEl.offsetWidth;
      wort.h = parseFloat(getComputedStyle(p).fontSize);
    }

    // Am Arbeitsplatz passt der Rahmen genau zwischen das Wort oben und die Wasserwaage unten
    const platz = { x: 0, y: 0, g: 8 };
    const start = { x: 0.46, y: -0.3, g: 6 };   // neben oder unter der Überschrift
    const mitte = { x: 0.47, y: -0.08, g: 8 };  // beim zweiten Text
    // Rahmen so groß wie möglich in einen Kasten stellen (in Pixeln, von der Oberkante der Bühne)
    function stelleRein(q, winkel, k, rechts) {
      const punkte = [];
      for (const [x, , z] of ecken) punkte.push([x * 1.08, 0, z * 1.1], [x * 1.1 + 0.34, H + S * 2, z * 1.2 + 0.14]);
      for (let i = 0; i < 9; i++) {
        b.kamera({ auge: auge(q.g, winkel), ziel: ZIEL, fov: FOV, versatz: [q.x, q.y] });
        const p = punkte.map((e) => b.wo(e)), xs = p.map((e) => e[0]), ys = p.map((e) => e[1]);
        const l = Math.min(...xs), r = Math.max(...xs), o = Math.min(...ys), u = Math.max(...ys);
        const luft = Math.max(0, k.unten - k.oben - (u - o));
        q.g *= Math.max((u - o) / (k.unten - k.oben), (r - l) / (k.rechts - k.links));
        q.x += rechts ? ((k.rechts - r) * 2) / W : (k.links + k.rechts - l - r) / W;
        q.y += ((u - k.unten + (rechts ? 0 : luft * 0.45)) * 2) / Ho;
      }
    }
    function stelle(hochkant) {
      const o = buehneEl.getBoundingClientRect().top;
      messeWort();
      const schrift = wort.h / (parseFloat(standEl.parentNode.style.getPropertyValue('--klein')) || 1);
      const oben = $('.betriebswahl', buehneEl).offsetTop + $('.betriebswahl', buehneEl).offsetHeight + (hochkant ? 4 : Ho * 0.02) + schrift * 0.72;
      const unten = $('.waage', buehneEl).getBoundingClientRect().top - o - (hochkant ? 7 : 16);
      const breit = hochkant ? W * 0.74 : W * 0.41;
      platz.x = hochkant ? 0 : -0.425;
      platz.y = 0;
      platz.g = (3 * Ho) / (unten - oben);
      for (let i = 0; i < 5; i++) {
        b.kamera({ auge: auge(platz.g, 0.12), ziel: ZIEL, fov: FOV, versatz: [platz.x, platz.y] });
        const a = b.wo([0, H + S * 2, -Q])[1], u = b.wo([L, 0, Q + S])[1];
        const w = b.wo([L + S, 0, Q])[0] - b.wo([-L - S, 0, Q])[0];
        platz.g *= Math.max((u - a) / (unten - oben), w / breit);
        platz.y += (((a + u) / 2 - unten + (u - a) / 2) * 2) / Ho;
      }
      // Vorher steht er rechts neben oder unter dem Text, ohne ihn zu berühren
      const unterkante = (s) => $(s).getBoundingClientRect().bottom - akt.getBoundingClientRect().top;
      if (hochkant) {
        const boden = innerHeight * 0.965, seite = { links: W * 0.05, rechts: W * 0.95 };
        stelleRein(start, 0.62, { oben: Math.min(boden - Ho * 0.26, unterkante('.ki-start .knopf') + 16), unten: boden, ...seite });
        stelleRein(mitte, 0.73, { oben: Math.min(boden - Ho * 0.26, unterkante('#lektion p') - Ho + 30), unten: boden, ...seite });
      } else {
        stelleRein(start, 0.62, { oben: unterkante('#ki-titel') + Ho * 0.012, unten: innerHeight - Ho * 0.055, links: W * 0.53, rechts: W * 0.968 }, true);
        Object.assign(mitte, { x: 0.47, y: -0.08, g: Math.max(4.4, (9.6 * Ho) / W) });
      }
    }
    document.fonts.ready.then(() => { W = 0; }); // mit der fertigen Schrift noch einmal messen
    const TAKTE = [2.3, 2.72, 3.14, 3.56]; // bei welcher Scrolltiefe (in Bildschirmen) welche Regel kommt
    const szene = LQ.akt(akt, (p, dt, t) => {
      if (W !== cv.clientWidth || Ho !== cv.clientHeight || (b && b.guete !== LQ.guete)) {
        W = cv.clientWidth;
        Ho = cv.clientHeight;
        passe();
        if (b) { b.groesse(); stelle(!quer()); } else messeWort();
        wach = true;
      }
      const weg = LQ.ruhig.matches ? 4.1 : p * (akt.offsetHeight / buehneEl.offsetHeight - 1);

      // Beim Scrollen kommt eine Regel nach der anderen, rückwärts gehen sie wieder
      if (!LQ.ruhig.matches) {
        const soll = TAKTE.filter((x) => weg >= x).length;
        if (zone !== soll && spielt && zone > soll) halt();
        while (zone < soll) regel(zone++, true);
        while (zone > soll) regel(--zone, false);
      }
      const tisch = stufe(weg, 1.72, 2.08);
      buehneEl.style.setProperty('--tisch', tisch.toFixed(4));
      buehneEl.style.setProperty('--da', klemme(tisch * 2.4 - 1.4).toFixed(3));
      buehneEl.classList.toggle('dabei', tisch > 0.5);

      // Wackeln: ohne Streben weich und schief, mit acht Streben steif
      const n = zahl();
      const k = [8, 17, 42, 105, 620][n], c = [0.55, 0.9, 1.7, 3.8, 15][n];
      const wind = LQ.ruhig.matches ? 0 : [1.5, 0.95, 0.5, 0.2, 0][n];
      // Neben dem Brief kippt er zur anderen Seite, damit alles lesbar bleibt
      const lx = [0.34, 0.21, 0.11, 0.045, 0][n] * (quer() ? 1 - 1.7 * stufe(tisch, 0.2, 0.9) : 1), lz = [0.14, 0.08, 0.04, 0.02, 0][n];
      const teil = Math.max(1, Math.ceil(dt / 0.006));
      for (let i = 0; i < teil; i++) {
        const h = dt / teil;
        lage.vx += (-k * (lage.x - lx) - c * lage.vx + wind * Math.sin(t * 2.7 + Math.sin(t * 0.9) * 1.6)) * h;
        lage.vz += (-k * 1.2 * (lage.z - lz) - c * lage.vz + wind * 0.6 * Math.sin(t * 2.1 + 1.3)) * h;
        lage.x = klemme(lage.x + lage.vx * h, -0.95, 0.95);
        lage.z = klemme(lage.z + lage.vz * h, -0.6, 0.6);
      }
      const bewegt = Math.abs(lage.vx) + Math.abs(lage.vz) + Math.abs(lage.x - lx) * 4;
      buehneEl.style.setProperty('--schief', (-Math.atan2(lage.x, H)).toFixed(4) + 'rad');
      buehneEl.style.setProperty('--blase', klemme(-lage.x * 2.6, -1, 1).toFixed(3));

      // Das Wort steht auf dem hinteren Balken und geht mit, aber nie aus dem Bild oder in den Brief
      const setzeWort = (x, y) => {
        const mitte = W * (quer() ? 0.275 : 0.5), halb = wort.b / 2, neigt = Math.abs(lage.x / H) * wort.h * 0.8;
        const neben = klemme(x, wort.links + halb + (lage.x < 0 ? neigt : 0), wort.rechts - halb - (lage.x > 0 ? neigt : 0)) - mitte;
        buehneEl.style.setProperty('--neben', neben.toFixed(1) + 'px');
        if (y) buehneEl.style.setProperty('--balken', y.toFixed(1) + 'px');
      };
      if (!b) { if (tisch > 0) setzeWort(W * (quer() ? 0.275 : 0.5)); return; }

      let fliegt = false;
      const hy = Math.sqrt(H * H - lage.x * lage.x - lage.z * lage.z);
      const oben = ecken.map((e) => [e[0] + lage.x, e[1] + hy, e[2] + lage.z]);
      ecken.forEach((e, i) => {
        const f = ecken[(i + 1) % 4], o = oben[i], u = oben[(i + 1) % 4];
        const runter = [0, -S / 2, 0], hoch = [0, S / 2, 0];
        b.setze(NR.schwelle[i], LQ.strecke(V.plus(e, runter), V.plus(f, runter)));
        b.setze(NR.staender[i], LQ.strecke(e, o, [0, 0, 1]));
        b.setze(NR.raehm[i], LQ.strecke(V.plus(o, hoch), V.plus(u, hoch)));
      });
      for (let i = 0; i < 2; i++) { const x = (i ? 1 : -1) * L * 0.36 + lage.x; const y = S * 2 + hy; b.setze(NR.balken[i], LQ.strecke([x, y, -Q - S + lage.z], [x, y, Q + S + lage.z])); }

      streben.forEach((s, i) => {
        const e = ecken[s.e], o = oben[s.e];
        const unten = V.misch(e, o, 1 - K / H);
        const dran = V.plus(V.plus(o, s.r, K), [0, S * 0.12, 0]);
        const mi = V.misch(unten, dran, 0.5);
        const m = LQ.strecke(unten, dran, s.r[0] ? [0, 0, 1] : [1, 0, 0]);
        if (s.k <= 0) { b.setze(NR.strebe[i], m, 0); return; }
        if (s.ab > 0) { // Regel zurückgenommen: Strebe fällt
          s.ab += dt * 1.6;
          fliegt = true;
          if (s.ab >= 1) { s.ab = 0; s.k = 0; b.setze(NR.strebe[i], m, 0); return; }
          b.setze(NR.strebe[i], dreh(m, mi, [Math.sin(i), 0.4, Math.cos(i)], s.ab * 1.7, [Math.sign(e[0]) * s.ab * 0.6, -s.ab * s.ab * mi[1], Math.sign(e[2]) * s.ab * 0.6]), 1);
          return;
        }
        if (s.k < 1) {
          fliegt = true;
          if (s.warte > 0) { s.warte -= dt; b.setze(NR.strebe[i], m, 0); return; }
          s.k = Math.min(1, s.k + dt * 2.7);
          const r = 1 - s.k * s.k;
          b.setze(NR.strebe[i], dreh(m, mi, [Math.sin(i * 2.1), 0.7, Math.cos(i * 1.7)], r * 2.6, [Math.sign(e[0]) * r * 2.1, r * 0.9, Math.sign(e[2]) * r * 1.7]), 1);
          if (s.k >= 1) {
            if (!LQ.ruhig.matches) for (const q of [unten, dran]) b.stoss(q, { wucht: 1.5, spreiz: [0.06, 0.06, 0.06], ton: [0.66, 0.84, 0] }, t);
            lage.vx += Math.sign(e[0]) * -0.42;
            LQ.klang && LQ.klang.holz(0.75, 0.86 + s.regel * 0.09);
          }
          return;
        }
        b.setze(NR.strebe[i], m, 1);
      });

      // Zeichnen nur, solange sich etwas rührt
      const ruhig = bewegt < 0.004 && !fliegt && !b.stoesse.length && Math.abs(p - zuletzt) < 1e-5 && !wach;
      still = ruhig ? still + 1 : 0;
      wach = false;
      zuletzt = p;
      if (still > 3) return;

      // Der Rahmen steht erst neben der Überschrift und rückt dann an den Arbeitsplatz
      const a = stufe(weg, 0.2, 1);
      const v = (q) => misch(misch(start[q], mitte[q], a), platz[q], tisch);
      b.zeichne({
        auge: auge(v('g'), 0.62 - 0.5 * tisch + 0.14 * Math.sin(weg * 0.9)),
        ziel: ZIEL,
        fov: FOV, versatz: [v('x'), v('y')], zeit: t,
        sonne: [-0.62, 0.95, 0.55], schattenMitte: [0, 0.9, 0],
        sonneFarbe: [1.62, 1.5, 1.28], himmel: [0.56, 0.59, 0.56], grund: [0.42, 0.43, 0.36],
        dunkel: 0.5,
        fuesse: [[0, Q, L, S * 0.5], [0, -Q, L, S * 0.5], [L, 0, S * 0.5, Q], [-L, 0, S * 0.5, Q]],
      });
      if (tisch > 0) setzeWort(...b.wo([lage.x, hy + S * 2, -Q + lage.z]));
    }, buehneEl);
    const dreh = (m, mi, achse, winkel, weg) => {
      const m0 = m.slice();
      m0[3] = m0[7] = m0[11] = 0;
      return LQ.versetzt(m0, achse, winkel, [mi[0] + weg[0], mi[1] + weg[1], mi[2] + weg[2]]);
    };
  };
})();

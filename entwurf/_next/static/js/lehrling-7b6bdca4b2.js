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

  // Überall dieselben vier Schritte
  const SCHRITTE = ['Verstehen', 'Nachschlagen', 'Ausarbeiten', 'Vorlegen'];

  // Je Betrieb: frage = worum es geht, heute = wie es jetzt läuft,
  // sagt = was der Betrieb der KI beibringt, zettel = die Handgriffe von heute, fertig = was die KI erledigt,
  // kurz = dasselbe für die Liste am Handy, dort hat jeder Punkt eine Zeile,
  // nachher = was für Menschen übrig bleibt, gewinn = was der Betrieb davon hat, wer = wer es einrichtet.
  // Alle Beispiele sind erfunden. Bewusst keine Minuten: Es gibt noch keine gemessenen Zeiten.
  const LERNT = 'Das lernt Ihr Team bei mir.', BAUE = 'Das baue ich für Sie.';
  const FREI = 'Raus geht nur, was ich freigebe.';
  const BETRIEBE = [
    { name: 'Elektro', bild: 'elektro', frage: '„Was kostet bei Ihnen eine Wallbox?“',
      heute: 'Der Kunde schreibt nur diesen einen Satz. Bis alle Angaben da sind, gehen mehrere Mails hin und her.',
      sagt: ['Das muss ich für ein Angebot wissen.', 'Hier stehen unsere Preise.', 'So schreiben wir unseren Kunden.', FREI],
      zettel: ['nachfragen, warten ...', 'Preise suchen', 'Angebot tippen', 'heute Abend abschicken?'],
      fertig: ['Merkt: Die Kabellänge fehlt noch.', 'Findet die passenden Preise.', 'Schreibt Rückfrage und Angebot.', 'Legt Ihnen beides zum Abschicken hin.'],
      nachher: 'Zweimal prüfen und abschicken.',
      gewinn: 'Anfrage rein, Angebot raus.', wer: LERNT },
    { name: 'Hausverwaltung', bild: 'haus', frage: 'Welche der 16 Mails brennt?',
      heute: 'Der Wasserschaden steckt zwischen Nebenkosten und Schlüsselfragen. Wer ihn finden will, muss alles lesen.',
      sagt: ['Das ist bei uns dringend.', 'Hier sind unsere Häuser und Handwerker.', 'So antworten wir.', FREI],
      zettel: ['16 Mails lesen, sortieren', 'Welches Haus? Wer kommt?', '16-mal antworten', 'Wasserschaden war Nr. 12!!'],
      fertig: ['Sortiert: 2 sofort, 5 diese Woche, 9 können warten.', 'Findet das Haus und den passenden Installateur.', 'Schreibt alle 16 Antworten vor.', 'Zeigt Ihnen das Dringende zuerst.'],
      kurz: ['2 sofort, 5 diese Woche, 9 später.', 'Findet Haus und Installateur.', 'Schreibt alle 16 Antworten vor.', 'Zeigt Ihnen das Dringende zuerst.'],
      nachher: '16 Entwürfe prüfen, die dringenden zuerst.',
      gewinn: 'Der Wasserschaden steht ganz oben.', wer: BAUE },
    { name: 'Heizung', bild: 'heizung', frage: 'Wer trägt den Beleg vom Baumarkt ein?',
      heute: 'Beim Kunden fehlt ein Teil, der Monteur kauft es schnell nach. Der Beleg fährt tagelang im Auto mit, bis ihn im Büro jemand abtippt.',
      sagt: ['So sehen unsere Belege aus.', 'Hier stehen unsere Aufträge.', 'So buchen wir Ausgaben.', 'Gebucht wird, was das Büro freigibt.'],
      zettel: ['Beleg aufheben, mitbringen', 'Für welchen Kunden war das?', 'im Büro abtippen', 'Wo ist der Beleg hin??'],
      fertig: ['Liest den Beleg vom Foto.', 'Weiß, zu welchem Kunden er gehört.', 'Bereitet die Ausgabe vor und setzt das Material auf die Rechnung.', 'Das Büro sagt nur noch Ja.'],
      kurz: ['Liest den Beleg vom Foto.', 'Weiß, zu welchem Kunden er gehört.', 'Setzt das Material auf die Rechnung.', 'Das Büro sagt nur noch Ja.'],
      nachher: 'Ein Foto per WhatsApp, einmal freigeben.',
      gewinn: 'Ein Foto, und der Beleg ist im System.', wer: BAUE },
    { name: 'Maler', bild: 'maler', frage: 'Wer schreibt eigentlich die Kellertür auf?',
      heute: 'Der Kunde möchte noch schnell die Kellertür gestrichen haben. Der Geselle macht es, im Büro erfährt es keiner, und auf der Rechnung fehlt sie.',
      sagt: ['So reden meine Leute auf der Baustelle.', 'Hier liegen unsere Angebote.', 'Das sind unsere Preise.', FREI],
      zettel: ['dran denken, im Büro melden', 'altes Angebot suchen', 'Nachtrag schreiben', 'steht das auf der Rechnung?'],
      fertig: ['Hört die Nachricht vom Gesellen ab: Kellertür extra, etwa 3 Stunden, Lack von uns.', 'Merkt: Die Kellertür steht nicht im Angebot.', 'Schreibt dem Kunden eine kurze Nachricht mit dem Preis.', 'Sie geben sie frei, der Kunde antwortet mit Ja, und die Kellertür kommt auf die Rechnung.'],
      kurz: ['Hört ab: Kellertür extra, 3 Stunden.', 'Merkt: Steht nicht im Angebot.', 'Schreibt dem Kunden den Preis.', 'Kunde sagt Ja, kommt auf die Rechnung.'],
      nachher: 'Eine Sprachnachricht, einmal freigeben.',
      gewinn: 'Was extra war, steht auch auf der Rechnung.', wer: BAUE },
    { name: 'Dach', bild: 'dach', frage: 'Wer schreibt den Sturmbericht?',
      heute: 'Oben auf dem Dach entstehen 60 Fotos. Abends weiß keiner mehr genau, welches Bild wo war. Die Versicherung wartet auf Fotos und Kostenvoranschlag.',
      sagt: ['Ich sage zu jedem Schaden einen Satz.', 'Hier stehen unsere Preise.', 'So sehen unsere Berichte aus.', 'Raus geht nur, was ich geprüft habe.'],
      zettel: ['60 Fotos sortieren. Wo war das?', 'Kosten rechnen', 'Bericht tippen', 'Versicherung wartet!!'],
      fertig: ['„Nordseite, drei Ziegel gebrochen“: Schreibt mit, direkt zum Foto.', 'Rechnet aus, was die Reparatur kostet.', 'Schreibt Bericht und Kostenvoranschlag, mit Fotos.', 'Legt Ihnen jede Stelle zum Abhaken vor.'],
      kurz: ['Schreibt mit, direkt zum Foto.', 'Rechnet aus, was es kostet.', 'Schreibt Bericht und Kostenvoranschlag.', 'Legt Ihnen jede Stelle zum Abhaken vor.'],
      nachher: 'Beim Fotografieren sprechen, einmal prüfen.',
      gewinn: 'Aus 60 Fotos wird ein klarer Bericht.', wer: BAUE },
    { name: 'Bau', bild: 'bau', frage: 'Wer war heute wo und wie lange?',
      heute: 'Die Stunden stehen auf Zetteln oder nur im Kopf. Am Freitag überlegt jeder, wo er am Dienstag war. Und im Büro tippt es jemand ab.',
      sagt: ['So melden sich unsere Leute nach Feierabend.', 'Hier stehen unsere Baustellen und Mitarbeiter.', 'So sehen Stundenzettel und Tagesbericht aus.', 'Es zählt nur, was der Mitarbeiter bestätigt.'],
      zettel: ['Dienstag? Wo war ich da?', 'Zettel ausfüllen', 'im Büro abtippen', 'Zettel einsammeln!!'],
      fertig: ['Hört ab: „Sieben bis vier, Decke bei Familie Brandt betoniert.“', 'Weiß, welche Baustelle das ist, und fragt nach der Pause.', 'Füllt den Stundenzettel aus und schreibt den Tagesbericht.', 'Ein Ja vom Mitarbeiter, und alles ist im Büro.'],
      kurz: ['Hört ab: „Sieben bis vier, Brandt.“', 'Kennt die Baustelle, fragt nach der Pause.', 'Füllt Stundenzettel und Tagesbericht aus.', 'Ein Ja vom Mitarbeiter genügt.'],
      nachher: 'Eine Sprachnachricht, einmal bestätigen.',
      gewinn: 'Einmal sprechen, Stunden erfasst.',
      wer: 'Zeiterfassung ist Pflicht. Das Tool dafür baue ich Ihnen.' },
    { name: 'Tischlerei', bild: 'tischler', frage: 'Stimmt die Bestätigung vom Lieferanten?',
      heute: 'Bestellt sind 12 Eichenplatten. Zurück kommt eine lange Bestätigung, und keiner hat Zeit, sie genau zu lesen. Der Fehler zeigt sich erst beim Auspacken.',
      sagt: ['So sieht unsere Bestellung aus.', 'Das hat der Lieferant bestätigt.', 'Darauf kommt es uns an.', FREI],
      zettel: ['Bestellung raussuchen', 'beide Listen nebeneinander', 'jede Zeile vergleichen', 'wird schon stimmen ...'],
      fertig: ['Liest Ihre Bestellung.', 'Vergleicht beides Zeile für Zeile.', 'Findet: 19 mm bestellt, 16 mm bestätigt. Schreibt die Mail an den Lieferanten vor.', 'Zeigt Ihnen nur die Abweichungen.'],
      kurz: ['Liest Ihre Bestellung.', 'Vergleicht Zeile für Zeile.', 'Findet: 16 statt 19 mm. Schreibt die Mail.', 'Zeigt Ihnen nur die Abweichungen.'],
      nachher: 'Beide Dateien hochladen, Abweichungen ansehen.',
      gewinn: 'Der Fehler fällt vor der Lieferung auf.', wer: LERNT },
    { name: 'Solar', bild: 'solar', frage: 'Muss der Zettel erst ins Büro?',
      heute: 'Sie messen das Dach aus und schreiben alles auf einen Zettel. Der fährt mit zurück ins Büro, und dort rechnet jemand das Angebot.',
      sagt: ['So sehen unsere Zettel aus.', 'Hier stehen Dachdaten und Preise.', 'So rechnen wir.', FREI],
      zettel: ['Zettel mitnehmen, übergeben', 'Dach und Preise raussuchen', 'rechnen lassen', 'Angebot tippen'],
      fertig: ['Liest den Zettel vom Foto.', 'Findet Dachrichtung, Sonnenstunden und Preise.', 'Plant die Module und schreibt das Angebot.', 'Schickt es Ihnen per WhatsApp zum Prüfen.'],
      kurz: ['Liest den Zettel vom Foto.', 'Findet Dachrichtung, Sonne und Preise.', 'Plant Module, schreibt das Angebot.', 'Schickt es Ihnen zum Prüfen.'],
      nachher: 'Ein Foto, einmal prüfen.',
      gewinn: 'Das Angebot ist da, bevor Sie zurück im Betrieb sind.', wer: BAUE },
    { name: 'Nachlasspflege', bild: 'nachlass', frage: 'Was ist diese Kiste Münzen wert?',
      heute: 'In einer Wohnung steht eine Kiste mit Münzen. Der Nachlasspfleger kümmert sich um das Erbe und schlägt jede Münze einzeln nach.',
      sagt: ['Wir fotografieren 50 Münzen auf einmal.', 'Diesen Quellen vertrauen wir.', 'So rechnen wir, lieber vorsichtig.', 'Wertvolles prüfen wir selbst.'],
      zettel: ['jede Münze einzeln anschauen', '50-mal nachschlagen', 'rechnen', 'in die Liste eintragen'],
      fertig: ['Macht daraus ein eigenes Bild pro Münze, vorne und hinten.', 'Findet heraus, was für eine Münze es ist.', 'Rechnet mit dem Gold- und Silberpreis von heute.', 'Sortiert die Liste nach Wert und markiert Unsicheres.'],
      kurz: ['Macht ein Bild pro Münze.', 'Findet heraus, welche es ist.', 'Rechnet mit Gold- und Silberpreis.', 'Sortiert nach Wert, markiert Unsicheres.'],
      nachher: 'Zwei Fotos, dann nur die auffälligen Stücke prüfen.',
      gewinn: 'Sie wissen, wo ein zweiter Blick lohnt.', wer: BAUE },
  ];

  LQ.teile.Lehrling = function () {
    const akt = $('#lehre');
    const buehneEl = $('#werkstatt');
    const standEl = $('#stand');
    const brief = $('#brief');
    const auswahl = $('#auswahl');
    let g = BETRIEBE[0], spielt = 0, knapp = false;
    const an = [false, false, false, false];
    let zone = 0, karte = 0, W = 0, Ho = 0, zuletzt = -1; // Regeln durch Scrollen, Bühnenmaß, letzte Scrolltiefe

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
    // Am Handy steht unter der Liste, was der Betrieb ihm in diesem Schritt beibringt
    const saetze = [0, 1, 2, 3].map((i) => {
      const p = document.createElement('p'), nr = document.createElement('i'), text = document.createElement('span'), art = document.createElement('small'), sag = document.createElement('span');
      p.className = 'lehrsatz';
      nr.textContent = i + 1;
      art.textContent = SCHRITTE[i];
      text.append(art, ' ', sag);
      p.append(nr, text);
      $('.schreibtisch', buehneEl).append(p);
      return { p, sag };
    });
    // Schreibt einen Betrieb auf ein Blatt, auf das echte oder auf eines zum Ausmessen
    function trage(blatt, x) {
      const setze = (s, t) => { $(s, blatt).textContent = t; };
      setze('.fallkopf h3', x.frage);
      setze('.w-heute span', x.heute);
      setze('.w-nachher span', x.nachher);
      setze('.w-gewinn', x.gewinn);
      setze('.w-wer', x.wer);
      blatt.querySelectorAll('.brief .alt').forEach((e, i) => { e.textContent = x.zettel[i]; });
      blatt.querySelectorAll('.brief .neu').forEach((e, i) => { e.textContent = ((knapp && x.kurz) || x.fertig)[i]; });
      blatt.querySelectorAll('.lehrsatz span span').forEach((e, i) => { e.textContent = x.sagt[i]; });
    }
    function fuelle() {
      trage($('.schreibtisch', buehneEl), g);
      knoepfe.forEach((b, i) => { b.lastChild.lastChild.textContent = g.sagt[i]; });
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
    // Der gewählte Betrieb bleibt in der Reihe zu sehen, auch wenn sie unter der Kopfzeile schmaler wird
    const zurWahl = (art) => { const k = wahl[BETRIEBE.indexOf(g)]; auswahl.scrollTo({ left: k.offsetLeft - (auswahl.clientWidth - k.offsetWidth) / 2, behavior: art }); };
    new ResizeObserver(() => zurWahl('instant')).observe(auswahl);
    function halt() { clearTimeout(spielt); spielt = 0; }
    function waehle(x) {
      halt();
      g = x;
      wahl.forEach((k, i) => k.setAttribute('aria-pressed', BETRIEBE[i] === g));
      zurWahl(LQ.ruhig.matches ? 'instant' : 'smooth');
      if (LQ.ruhig.matches) { fuelle(); if (knapp) geheZu(0); else for (let i = 0; i < 4; i++) bild.schritt(i, true, true); return; }
      for (let i = 0; i < 4; i++) regel(i, false, false, true);
      zeige(0);
      fuelle();
      const blatt = $('.arbeitsblatt', buehneEl);
      if (blatt.animate) blatt.animate([{ transform: 'translate(34px, 26px) rotate(2.4deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' });
      schubse(1);
      // Am Handy steht unter der Liste immer nur ein Satz, also braucht jeder genug Zeit zum Lesen
      let i = 0;
      const ende = knapp ? 5 : 4;
      const naechster = () => { if (i >= ende) { spielt = 0; return; } if (i < 4) regel(i, true); zeige(++i); spielt = setTimeout(naechster, knapp ? 2500 : 1250); };
      spielt = setTimeout(naechster, knapp ? 3600 : 1100);
    }
    // Schrift so groß, dass der Brief in jedem Zustand aufs Blatt passt
    const fest = document.createElement('i'); // so hoch wie der Bildschirm mit Browserleiste
    fest.className = 'hoehenmass';
    buehneEl.append(fest);
    // Am Handy teilen sich alle Betriebe dieselben Plätze: Der längste Text aller Betriebe bestimmt, wie viel jede Zeile bekommt.
    // So bleibt beim Wechseln alles stehen, wo es ist.
    let vermessen = '';
    function teileEin(tisch, hoch) {
      const blaetter = BETRIEBE.map((x) => {
        const m = tisch.cloneNode(true);
        m.classList.add('mass');
        m.setAttribute('aria-hidden', 'true');
        $('canvas', m).remove();
        for (const e of m.querySelectorAll('[id], [style]')) { e.removeAttribute('id'); e.removeAttribute('style'); }
        trage(m, x);
        return m;
      });
      buehneEl.append(...blaetter);
      const hoechste = (s) => Math.max(...blaetter.flatMap((m) => [...m.querySelectorAll(s)].map((e) => e.offsetHeight)));
      const setze = (n, w) => buehneEl.style.setProperty(n, w);
      const wunsch = tisch.clientWidth * 0.35;
      const normal = innerWidth < 640 ? 17.5 : klemme(Math.min(innerWidth, innerHeight) * 0.028, 17.5, 26);
      const klein = normal * 0.74;
      let gross = normal, kopf = 0, zeile = 0, liste = 0;
      const schreibe = (fs) => setze('--kartenschrift', fs.toFixed(1) + 'px');
      // Jeder Punkt der Liste steht in genau einer Zeile. Bricht einer um, rutscht sein Text unter das Kästchen und die Abstände stimmen nicht mehr.
      schreibe(gross);
      const punkt = $('.brief p', blaetter[0]), platzFuer = punkt.clientWidth - parseFloat(getComputedStyle(punkt).paddingLeft);
      const breit = Math.max(...blaetter.flatMap((m) => [...m.querySelectorAll('.brief p > span')].map((e) => e.getBoundingClientRect().width)));
      if (breit > platzFuer - 2) gross = Math.floor((gross * (punkt.clientWidth - 2) / (breit + punkt.clientWidth - platzFuer)) * 2) / 2;
      const probiere = (fs) => {
        schreibe(fs);
        kopf = hoechste('.fallkopf h3');
        zeile = hoechste('.brief p');
        const b = $('.brief', blaetter[0]);
        liste = b.offsetHeight + [...b.children].reduce((a, p) => a + zeile - p.offsetHeight, 0);
        return hoch - kopf - liste - hoechste('.w-heute, .ergebnis, .lehrsatz');
      };
      const suche = (soll, ab = klein) => { let fs = gross, platz = probiere(fs); while (platz < soll && fs > ab) platz = probiere(fs -= 0.5); return platz; };
      let platz = suche(Math.min(72, wunsch), normal * 0.86); // lesbar geht vor: erst wird die Zeichnung kleiner, dann die Schrift
      if (platz < 56) platz = suche(48);
      if (platz < 44) { suche(0, normal * 0.7); platz = 0; } // Handy quer: Da geht der Text vor der Zeichnung
      setze('--frage', kopf + 'px');
      setze('--liste', liste + 'px');
      setze('--satz', hoechste('.lehrsatz') + 'px');
      setze('--skizze', Math.min(platz, wunsch).toFixed(0) + 'px');
      for (const a of absatz) a.p.style.minHeight = zeile + 'px';
      for (const m of blaetter) m.remove();
    }
    function passe() {
      const hochkant = innerWidth < innerHeight;
      knapp = hochkant || innerWidth < 640 || innerHeight < 700;
      buehneEl.classList.toggle('knapp', knapp);
      absatz.forEach((a, i) => { a.neu.textContent = ((knapp && g.kurz) || g.fertig)[i]; });
      const tisch = $('.schreibtisch', buehneEl), blatt = $('.arbeitsblatt', buehneEl);
      if (!tisch.clientHeight) return;
      buehneEl.style.setProperty('--regelhoch', $('#regeln').offsetHeight + 'px'); // lange Schritte dürfen höher werden, das Blatt rückt dann mit
      if (knapp) { // Die Liste steht immer ganz da, darunter wechselt ein Text. Was übrig bleibt, bekommt die Zeichnung.
        brief.style.fontSize = '';
        const hoch = fest.offsetHeight - tisch.offsetTop - $('#zeitleiste').offsetHeight - 22; // immer für den kleinen Bildschirm gerechnet, sonst springt die Schrift, wenn die Browserleiste geht
        const fuer = `${tisch.clientWidth} ${hoch}`;
        if (fuer !== vermessen) { vermessen = fuer; teileEin(tisch, hoch); }
        bild.miss();
        return;
      }
      vermessen = '';
      absatz.forEach((a) => { a.p.style.minHeight = ''; });
      // Erst messen, was außer Zeichnung und Text gebraucht wird, dann die Zeichnung, dann die Schrift
      const rest = tisch.clientHeight - $('.fallkopf', buehneEl).offsetHeight - $('.ergebnis', buehneEl).offsetHeight - 14;
      if (rest < 60) return;
      const breite = blatt.clientWidth;
      let wunsch = Math.min(breite * 0.35, rest * 0.46);
      const probe = brief.cloneNode(true);
      probe.removeAttribute('id');
      probe.classList.add('mass');
      brief.parentNode.append(probe);
      const zeilen = [...probe.children];
      const groesse = () => {
        let fs = klemme(19 + (innerWidth - 1280) * 0.0094, 17, 28);
        for (; fs > 12; fs -= 0.5) {
          probe.style.fontSize = fs + 'px';
          const hoehe = (neu) => { zeilen.forEach((p) => p.classList.toggle('gut', neu)); return zeilen.map((p) => p.offsetHeight); };
          const alt = hoehe(false), neu = hoehe(true), rand = probe.offsetHeight - neu.reduce((a, h) => a + h, 0);
          if (rand + alt.reduce((a, h, i) => a + Math.max(h, neu[i]), 0) <= rest - wunsch) break;
        }
        return fs;
      };
      // Bei wenig Platz geht die Lesbarkeit vor: lieber die Zeichnung kleiner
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
      if (neu && !sofort && !LQ.ruhig.matches) { a.p.classList.add('streich'); a.uhr = setTimeout(tausche, knapp ? 650 : 430); } else tausche();
    }

    /* ---------- Schritte ---------- */
    const knoepfe = [0, 1, 2, 3].map((i) => {
      const b = document.createElement('button');
      const nr = document.createElement('i'), text = document.createElement('span'), art = document.createElement('small');
      b.type = 'button';
      nr.textContent = i + 1;
      nr.setAttribute('aria-hidden', 'true');
      art.textContent = SCHRITTE[i];
      text.append(art, ' ', document.createElement('span'));
      b.append(nr, text);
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

    /* ---------- Zeitleiste am Handy: Heute, vier Schritte, Nachher ---------- */
    const marken = ['Heute', 1, 2, 3, 4, 'Nachher'].map((n, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = n;
      if (i % 5) { const art = document.createElement('span'); art.textContent = SCHRITTE[i - 1]; b.append(' ', art); b.setAttribute('aria-label', `Schritt ${n}: ${SCHRITTE[i - 1]}`); }
      b.addEventListener('click', () => { halt(); geheZu(i); });
      $('#zeitleiste').append(b);
      return b;
    });
    function zeige(n) { // 0 = Heute, 1 bis 4 = Schritte, 5 = Nachher
      buehneEl.dataset.karte = n;
      for (const teil of [absatz, saetze]) teil.forEach((a, i) => a.p.classList.toggle('jetzt', i === n - 1));
      marken.forEach((b, i) => { b.setAttribute('aria-pressed', i === n); b.classList.toggle('durch', i < n); });
    }
    function geheZu(n) {
      for (let i = 3; i >= 0; i--) regel(i, i < n);
      zeige(n);
    }
    zeige(0);

    /* ---------- Der eine Satz zum Mitnehmen, daneben Zettel und Liste ---------- */
    const zettel = $('#zettel');
    $('#kopieren').addEventListener('click', () => {
      const melde = (t) => { $('#kopiert').textContent = t; };
      const fertig = () => { const w = $('#kopieren span'); w.textContent = 'Kopiert'; setTimeout(() => { w.textContent = 'Satz kopieren'; }, 2600); melde('Jetzt in Gemini, ChatGPT oder Claude einfügen, Foto dazu, fertig.'); };
      // Manche eingebetteten Ansichten sperren die Zwischenablage: dann markieren und auf dem alten Weg kopieren
      const markiere = () => {
        const s = getSelection(), b = document.createRange();
        b.selectNodeContents(zettel); s.removeAllRanges(); s.addRange(b);
        let ging = false;
        try { ging = document.execCommand('copy'); } catch (e) { /* dann von Hand */ }
        if (ging) fertig(); else melde('Der Satz ist markiert. Jetzt noch kopieren.');
      };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(zettel.textContent).then(fertig, markiere);
      else markiere();
    });
    // Die Liste schreibt sich, sobald sie zu sehen ist, und beim nächsten Vorbeikommen noch einmal
    const zuruf = $('#zuruf');
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      zuruf.classList.add('wartet');
      new IntersectionObserver((e) => { const n = e.at(-1).intersectionRatio; if (n > 0.5) zuruf.classList.add('da'); else if (!n) zuruf.classList.remove('da'); }, { threshold: [0, 0.55] }).observe(zuruf);
    }

    /* ---------- Der Rahmen in 3D ---------- */
    const L = 1.45, Q = 1.0, H = 2.15, S = 0.17, K = 0.66;
    const ecken = [[-L, S, Q], [L, S, Q], [L, S, -Q], [-L, S, -Q]];
    const streben = [];
    const strebe = (r, e, richtung) => streben.push({ regel: r, e, r: richtung, k: 0, ab: 0, warte: 0 });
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
      for (const s of streben) if (s.regel === i) { if (ja) { s.k = 0.0001; s.ab = 0; s.warte = 0.28 + 0.16 * n++; } else if (s.warte > 0) s.k = s.warte = 0; else s.ab = 0.0001; } // was noch gar nicht da war, kann nicht fallen
    }
    function schubse(d = 1) {
      const n = zahl();
      lage.vx += d * [2.1, 2.0, 1.9, 1.7, 1.5][n];
      lage.vz += 0.5 * d * (Math.random() < 0.5 ? 1 : -1);
      wach = true;
    }
    $('#schubs').addEventListener('click', () => schubse(Math.random() < 0.5 ? 1 : -1));
    let zieht = null;
    const cv = $('#rahmen');
    cv.addEventListener('pointerdown', (e) => { zieht = { id: e.pointerId, x: e.clientX, weg: 0 }; });
    addEventListener('pointermove', (e) => { if (!zieht || zieht.id !== e.pointerId) return; const d = e.clientX - zieht.x; zieht.x = e.clientX; zieht.weg += Math.abs(d); lage.vx += klemme(d * 0.03, -0.6, 0.6) * (zahl() === 4 ? 0.6 : 1); wach = true; });
    for (const t of ['pointerup', 'pointercancel']) addEventListener(t, (e) => { if (zieht && zieht.id === e.pointerId) { if (t === 'pointerup' && zieht.weg < 6) schubse(e.clientX > innerWidth / 2 ? -1 : 1); zieht = null; } });

    LQ.wenn('ki', () => {
      try { b = new LQ.Buehne(cv, balken, { schatten: 1024, umfang: 3.3, dichteMax: 1.75 }); W = 0; } catch (e) { buehneEl.classList.add('flach'); } // ohne 3D bleiben Wort, Brief und Regeln
      LQ.lehrling = { szene, b, lage, waehle, BETRIEBE, bild };
    });
    // Wer mit der Tab-Taste bei den Regeln ankommt, wird an den Arbeitsplatz gebracht
    buehneEl.addEventListener('focusin', () => {
      if (LQ.ruhig.matches || buehneEl.classList.contains('dabei')) return;
      scrollTo({ top: scrollY + akt.getBoundingClientRect().top + (Z.erst - 0.08) * buehneEl.offsetHeight, behavior: 'instant' });
    });
    fuelle();
    addEventListener('resize', () => { passe(); wach = true; });
    document.addEventListener('welt', () => requestAnimationFrame(passe));
    document.fonts.ready.then(() => { bild.male(); document.fonts.load('400 20px Zettel').then(() => { vermessen = ''; passe(); }); });

    if (LQ.ruhig.matches && !knapp) for (let i = 0; i < 4; i++) regel(i, true, true);

    const FOV = 0.46;
    const auge = (g, wi) => { const d = g / (2 * Math.tan(FOV / 2)); return [Math.sin(wi) * d, 1.7 + 0.24 * d * 0.55, Math.cos(wi) * d]; };
    const ZIEL = [0, 1.18, 0];

    // „Wackelt.“ ist länger als „Sitzt.“: Das Wort wird so groß, dass es neben den Brief passt
    const quer = () => W >= 560 && Ho <= W;
    const wort = { b: 0, h: 0, links: 0, rechts: 0 };
    function messeWort() {
      if (!W) return;
      const p = standEl.parentNode;
      const rand = $(knapp ? '#zeitleiste' : '#regeln').offsetLeft;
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
      if (!W || !Ho) return;
      const o = buehneEl.getBoundingClientRect().top;
      Object.assign(start, { x: 0.46, y: -0.3, g: 6 }); // jedes Mal von vorn gesucht, nie vom letzten Ergebnis aus
      Object.assign(mitte, { x: 0.47, y: -0.08, g: 8 });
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
    document.fonts.ready.then(() => { W = 0; vermessen = ''; }); // mit der fertigen Schrift noch einmal messen
    // Wann was kommt, in Bildschirmen Scrolltiefe. Alles hängt daran, wann der zweite Text oben aus dem Bild ist (raus):
    // Der Rahmen macht sich auf den Weg, solange der Text noch geht, und das Blatt kommt von unten nach. So ist nie eine Hälfte leer.
    const Z = { rahmen: [0, 0], blatt: [0, 0], erst: 0 };
    const TAKTE = [0, 0.38, 0.76, 1.14, 1.5]; // ab erst: die vier Regeln, zuletzt das Ergebnis
    function zeiten() {
      const raus = klemme(($('#lektion p').getBoundingClientRect().bottom - akt.getBoundingClientRect().top) / Ho, 1.2, 1.6);
      const [r0, r1, b0, b1, e] = quer() ? [-0.42, 0.28, -0.19, 0.47, 0.62] : [-0.38, 0.24, -0.27, 0.38, 0.6];
      Z.rahmen = [raus + r0, raus + r1];
      Z.blatt = [raus + b0, raus + b1];
      Z.erst = raus + e;
    }
    const szene = LQ.akt(akt, (p, dt, t) => {
      if (W !== cv.clientWidth || Ho !== cv.clientHeight || (b && b.guete !== LQ.guete)) {
        W = cv.clientWidth;
        Ho = cv.clientHeight;
        passe();
        zeiten();
        if (b) { b.groesse(); stelle(!quer()); } else messeWort();
        wach = true;
      }
      const weg = LQ.ruhig.matches ? 9 : p * (akt.offsetHeight / buehneEl.offsetHeight - 1);

      // Beim Scrollen kommt eine Regel nach der anderen, rückwärts gehen sie wieder
      if (!LQ.ruhig.matches) {
        const soll = TAKTE.filter((x, i) => i < 4 && weg >= Z.erst + x).length;
        if (zone !== soll && spielt && zone > soll) halt();
        while (zone < soll) regel(zone++, true);
        while (zone > soll) regel(--zone, false);
        const k = soll + (weg >= Z.erst + TAKTE[4]);
        if (k !== karte) { karte = k; if (!spielt) zeige(k); }
      }
      const reise = stufe(weg, ...Z.rahmen), tisch = stufe(weg, ...Z.blatt); // der Rahmen auf dem Weg zum Arbeitsplatz, das Blatt auf dem Weg nach oben
      buehneEl.style.setProperty('--tisch', tisch.toFixed(4));
      buehneEl.style.setProperty('--wort', stufe(reise, 0.62, 0.94).toFixed(3));
      buehneEl.style.setProperty('--da', stufe(reise, 0.9, 1).toFixed(3));
      buehneEl.classList.toggle('dabei', tisch > 0.5);

      // Wackeln: ohne Streben weich und schief, mit acht Streben steif
      const n = zahl();
      const k = [8, 17, 42, 105, 620][n], c = [0.55, 0.9, 1.7, 3.8, 15][n];
      const wind = LQ.ruhig.matches ? 0 : [1.5, 0.95, 0.5, 0.2, 0][n];
      // Neben dem Brief kippt er zur anderen Seite, damit alles lesbar bleibt
      const lx = [0.34, 0.21, 0.11, 0.045, 0][n] * (quer() ? 1 - 1.7 * stufe(reise, 0.2, 0.9) : 1), lz = [0.14, 0.08, 0.04, 0.02, 0][n];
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
      if (!b) { if (reise > 0) setzeWort(W * (quer() ? 0.275 : 0.5)); return; }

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
          b.setze(NR.strebe[i], LQ.gekippt(m, mi, [Math.sin(i), 0.4, Math.cos(i)], s.ab * 1.7, [Math.sign(e[0]) * s.ab * 0.6, -s.ab * s.ab * mi[1], Math.sign(e[2]) * s.ab * 0.6]), 1);
          return;
        }
        if (s.k < 1) {
          fliegt = true;
          if (s.warte > 0) { s.warte -= dt; b.setze(NR.strebe[i], m, 0); return; }
          s.k = Math.min(1, s.k + dt * 2.7);
          const r = 1 - s.k * s.k;
          b.setze(NR.strebe[i], LQ.gekippt(m, mi, [Math.sin(i * 2.1), 0.7, Math.cos(i * 1.7)], r * 2.6, [Math.sign(e[0]) * r * 2.1, r * 0.9, Math.sign(e[2]) * r * 1.7]), 1);
          if (s.k >= 1) {
            if (!LQ.ruhig.matches) for (const q of [unten, dran]) b.stoss(q, { wucht: 1.5, spreiz: [0.06, 0.06, 0.06], ton: [0.66, 0.84, 0] }, t);
            lage.vx += Math.sign(e[0]) * -0.42;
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
      const v = (q) => misch(misch(start[q], mitte[q], a), platz[q], reise);
      b.zeichne({
        auge: auge(v('g'), 0.62 - 0.5 * reise + 0.14 * Math.sin(weg * 0.9)),
        ziel: ZIEL,
        fov: FOV, versatz: [v('x'), v('y')], zeit: t,
        sonne: [-0.62, 0.95, 0.55], schattenMitte: [0, 0.9, 0],
        sonneFarbe: [1.62, 1.5, 1.28], himmel: [0.56, 0.59, 0.56], grund: [0.42, 0.43, 0.36],
        dunkel: 0.5,
        fuesse: [[0, Q, L, S * 0.5], [0, -Q, L, S * 0.5], [L, 0, S * 0.5, Q], [-L, 0, S * 0.5, Q]],
      });
      if (reise > 0) setzeWort(...b.wo([lage.x, hy + S * 2, -Q + lage.z]));
    }, buehneEl);
  };
})();

/* kontakt.js
   Das Formular: freiwillige Fragen passend zum Anliegen, Wunschtermin, Prüfung.
   Im Entwurf sind die Zeiten Beispiele. Später liefert der Kalender „Erstgespräche“ die Zeiträume,
   die Seite macht daraus halbe Stunden und zeigt nur, was frei ist. Dafür muss frei(tag) die echten
   Uhrzeiten eines Tages zurückgeben, leer heißt ausgebucht. */
(function () {
  'use strict';
  const LQ = window.LQ;
  const $ = (s, w = document) => w.querySelector(s);
  const $$ = (s, w = document) => [...w.querySelectorAll(s)];

  const FRAGEN = {
    'Website': ['Was soll die Website für Sie erreichen?', ['Passende Anfragen', 'Angebot verständlich zeigen', 'Mitarbeitende gewinnen', 'Buchungen erleichtern']],
    'KI im Betrieb': ['Wo geht bei Ihnen Zeit verloren?', ['Angebote und Berichte', 'Dokumentation', 'Immer gleiche Anfragen', 'Abstimmung im Team']],
    'Automatisierung': ['Wo geht bei Ihnen Zeit verloren?', ['Daten abtippen', 'Rechnungen und Belege', 'Termine abstimmen', 'Veraltete Software']],
    'Weiß ich noch nicht': null,
  };
  // Beispiel: Zeiträume je Wochentag (1 = Montag), so wie sie später im Kalender eingetragen sind
  const ZEITRAEUME = { 1: [[8, 10]], 2: [[14, 17]], 3: [[8, 9.5], [17, 18.5]], 4: [[14, 17]], 5: [[9, 11]] };
  const uhr = (h) => `${Math.floor(h)}:${h % 1 ? '30' : '00'}`;
  const halbe = ([von, bis]) => Array.from({ length: (bis - von) * 2 }, (_, i) => uhr(von + i / 2));
  const FEIERTAGE = ['1.1.', '1.5.', '3.10.', '24.12.', '25.12.', '26.12.', '31.12.'];
  const WOCHEN = 4; // So weit im Voraus kann man buchen
  // Beispiel: Jeder Tag hat andere Lücken, damit man sieht, wie es mit echten Terminen wirkt
  const frei = (tag) => (FEIERTAGE.includes(`${tag.getDate()}.${tag.getMonth() + 1}.`) || tag.getDate() % 11 === 2 ? [] : (ZEITRAEUME[tag.getDay()] || []).flatMap(halbe).filter((z, i) => (tag.getDate() * 7 + i * 3) % 5 > 1));
  const plus = (tag, n) => new Date(tag.getFullYear(), tag.getMonth(), tag.getDate() + n);
  const montag = (tag) => plus(tag, -((tag.getDay() + 6) % 7));
  // Kalenderwoche nach ISO: Der Donnerstag entscheidet, zu welchem Jahr die Woche gehört
  const kw = (mo) => { const d = plus(mo, 3), e = new Date(d.getFullYear(), 0, 4); return 1 + Math.round((d - plus(montag(e), 3)) / 6048e5); };

  LQ.teile.Kontakt = function () {
    const form = $('#anfrage'), antwort = $('#anfrage-antwort');

    /* ---------- Freiwillige Frage ---------- */
    const mehr = $('#mehr'), wahl = $('#mehr-wahl');
    let gezeigt = '';
    const frage = () => {
      const f = FRAGEN[$$('input[name=anliegen]', form).find((r) => r.checked).value];
      mehr.hidden = !f;
      if (!f || gezeigt === f[1][0]) return;
      gezeigt = f[1][0];
      $('#mehr-frage').textContent = f[0];
      wahl.replaceChildren(...f[1].map((t, i) => {
        const l = document.createElement('label'), e = document.createElement('input'), s = document.createElement('span');
        e.type = 'checkbox'; e.id = 'mehr-' + i; e.value = t; s.textContent = t;
        l.append(e, s);
        return l;
      }));
    };
    form.addEventListener('change', (e) => { if (e.target.name === 'anliegen') frage(); });
    document.addEventListener('anliegen', frage);
    frage();

    /* ---------- Aktuelle Website ---------- */
    const web = $('#kontakt-web'), keine = $('#kontakt-keine');
    keine.addEventListener('change', () => { web.disabled = keine.checked; if (keine.checked) web.value = ''; $('.web', form).classList.toggle('keine', keine.checked); });

    /* Wer oben seinen Namen ausprobiert hat, muss ihn hier nicht noch einmal tippen */
    const firma = $('#kontakt-firma');
    let vorher = '';
    const nimmName = () => { if (firma.value === vorher) { firma.value = LQ.betrieb || ''; vorher = firma.value; } };
    document.addEventListener('betrieb', nimmName);
    nimmName();

    /* ---------- Wunschtermin ---------- */
    const wochen = $('#wochen'), tage = $('#tage'), zeiten = $('#zeiten'), satz = $('#termin-satz');
    const heute = new Date();
    const buchbar = (t) => t > heute && t.getDay() % 6 !== 0 && frei(t).length > 0;
    let start = plus(heute, 1);
    while (!buchbar(start)) start = plus(start, 1);
    start = montag(start); // Die erste Woche ist die, in der noch etwas frei ist
    let woche = -1, tag = null, zeit = '';
    const lang = (t) => t.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
    const kurz = (t, was) => t.toLocaleDateString('de-DE', was).replace('.', '');
    const neu = (art, text) => { const e = document.createElement(art); e.textContent = text; return e; };
    const melde = () => { satz.textContent = tag && zeit ? `Ich rufe Sie am ${lang(tag)}, um ${zeit} Uhr an. ${$('#kontakt-mail').value.trim() ? 'Die Einladung kommt per E-Mail.' : 'Mit E-Mail-Adresse bekommen Sie dazu eine Einladung.'}` : ''; };

    const zeigeZeiten = () => {
      const da = tag && +montag(tag) === +plus(start, woche * 7);
      zeiten.replaceChildren(...(da ? frei(tag).map((u, i) => {
        const k = neu('button', u);
        k.type = 'button'; k.style.setProperty('--i', i);
        k.setAttribute('aria-pressed', u === zeit);
        k.addEventListener('click', () => { zeit = zeit === u ? '' : u; $$('button', zeiten).forEach((x) => x.setAttribute('aria-pressed', x.textContent === zeit)); stand(); });
        return k;
      }) : [neu('p', 'Erst den Tag antippen, dann die Uhrzeit.')]));
    };
    /* Welcher Tag gewählt ist, und in welcher Woche er liegt */
    const stand = () => {
      for (const b of $$('.blatt', tage)) b.setAttribute('aria-pressed', !!tag && +b.tag === +tag);
      wochenK.forEach((k, i) => { k.setAttribute('aria-pressed', i === woche); k.classList.toggle('dabei', !!(tag && zeit) && +montag(tag) === +plus(start, i * 7)); });
      melde(); LQ.neuMessen();
    };
    const blatt = (t) => {
      const b = document.createElement('button'), ja = buchbar(t);
      b.type = 'button'; b.className = 'blatt'; b.tag = t; b.disabled = !ja; b.setAttribute('aria-pressed', !!tag && +t === +tag);
      b.append(neu('small', kurz(t, { weekday: 'short' })), neu('b', t.getDate()), neu('small', kurz(t, { month: 'short' })));
      b.setAttribute('aria-label', lang(t) + (ja ? '' : ', nichts frei'));
      b.addEventListener('click', () => { tag = tag && +tag === +t ? null : t; zeit = ''; zeigeZeiten(); stand(); }); // Noch einmal antippen nimmt den Tag zurück
      return b;
    };
    /* Wie beim Abreißkalender: Vorwärts fallen die alten Blätter herunter, zurück fliegen sie wieder hinauf */
    const zeigeWoche = (n) => {
      if (n === woche || n < 0 || n >= WOCHEN) return;
      const vor = n > woche, erst = woche < 0;
      woche = n;
      if (tag && !zeit) tag = null;
      const alt = $$('.blatt', tage);
      tage.replaceChildren(...[0, 1, 2, 3, 4].map((i) => {
        const platz = document.createElement('div'), b = blatt(plus(start, n * 7 + i));
        platz.style.setProperty('--i', vor ? i : 4 - i);
        platz.append(b);
        if (erst || LQ.ruhig.matches) return platz;
        // Das lose Blatt ist nur Bild: vorwärts das alte, zurück das neue
        const lose = (vor ? alt[i] : b).cloneNode(true);
        lose.className = 'lose ' + (vor ? 'ab' : 'an');
        lose.setAttribute('aria-hidden', 'true'); lose.tabIndex = -1;
        if (!vor) platz.append(Object.assign(alt[i].cloneNode(true), { className: 'lose', tabIndex: -1 }));
        platz.append(lose);
        lose.addEventListener('animationend', () => $$('.lose', platz).forEach((e) => e.remove()));
        return platz;
      }));
      if (!erst) LQ.klang && LQ.klang.klick(false);
      zeigeZeiten(); stand();
    };
    const wochenK = Array.from({ length: WOCHEN }, (_, i) => {
      const mo = plus(start, i * 7), k = document.createElement('button');
      k.type = 'button';
      k.append(neu('b', 'KW ' + kw(mo)), neu('small', 'ab ' + kurz(mo, { day: 'numeric' }) + '. ' + kurz(mo, { month: 'short' })));
      k.setAttribute('aria-label', `Kalenderwoche ${kw(mo)}, ab ${lang(mo)}`);
      k.addEventListener('click', () => zeigeWoche(i));
      wochen.append(k);
      return k;
    });
    zeigeWoche(0);
    // Auf dem Handy auch mit Wischen
    let wo = null;
    tage.addEventListener('touchstart', (e) => { const t = e.touches[0]; wo = [t.clientX, t.clientY]; }, { passive: true });
    tage.addEventListener('touchend', (e) => { const t = e.changedTouches[0], x = t.clientX - wo[0], y = t.clientY - wo[1]; if (Math.abs(x) > 44 && Math.abs(x) > 1.6 * Math.abs(y)) zeigeWoche(woche + (x < 0 ? 1 : -1)); }, { passive: true });

    /* ---------- Abschicken ---------- */
    const fehlt = (el, text) => { antwort.textContent = text; antwort.classList.add('fehlt'); el.focus(); };
    form.addEventListener('input', () => { antwort.classList.remove('fehlt'); melde(); });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const wert = (id) => $('#kontakt-' + id).value.trim();
      if (!wert('web') && !keine.checked) return fehlt(web, 'Bitte noch Ihre aktuelle Website eintragen, dann schaue ich sie mir vorher an. Sie haben keine? Dann tippen Sie auf „Ich habe noch keine“.');
      if (!wert('tel') && !wert('mail')) return fehlt($('#kontakt-tel'), 'Bitte noch Telefon oder E-Mail eintragen, damit ich Sie erreiche.');
      if (wert('mail') && !/^\S+@\S+\.\S+$/.test(wert('mail'))) return fehlt($('#kontakt-mail'), 'Bei der E-Mail-Adresse fehlt noch etwas. Schauen Sie kurz drüber?');
      if (tag && !zeit) return fehlt($('button', zeiten), 'Den Tag habe ich. Welche Uhrzeit passt Ihnen?');
      if (zeit && !wert('tel')) return fehlt($('#kontakt-tel'), 'Für den Anruf brauche ich noch Ihre Telefonnummer.');
      const wer = wert('name');
      antwort.classList.remove('fehlt');
      antwort.textContent = `Danke${wer ? ', ' + wer : ''}. Im Entwurf geht noch nichts raus. Auf der fertigen Seite landet Ihre Anfrage direkt bei mir.`;
    });
  };
})();

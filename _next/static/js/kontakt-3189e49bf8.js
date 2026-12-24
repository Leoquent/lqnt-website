/* kontakt.js
   Das Formular: freiwillige Fragen passend zum Anliegen, Wunschtermin, Prüfung, Absenden.

   LQ.anfrage   Adresse des Formular-Dienstes. Fehlt sie (Quelltext, Entwurf), geht nichts raus.
   LQ.termine   Adresse des Kalender-Dienstes (server/termine). Er nennt nur, was frei ist, und trägt den Termin ein.
                Fehlt er oder antwortet nicht, gelten die Sprechzeiten unten, und der Termin ist ein Wunsch, den Leonid bestätigt. */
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
  const SPRECHZEITEN = { 1: [11, 12.5], 2: [18, 20], 3: [11, 12.5], 4: [18, 20], 5: [11, 12.5] }; // je Wochentag (1 = Montag), von und bis, 12.5 ist 12:30. Wie in server/termine/dienst.mjs
  const FEIERTAGE = ['1.1.', '1.5.', '3.10.', '1.11.', '24.12.', '25.12.', '26.12.', '31.12.'];
  // Tage ab Ostersonntag: Karfreitag, Ostermontag, Himmelfahrt, Pfingstmontag, Fronleichnam (NRW). Die Osterformel gilt bis 2048.
  const UM_OSTERN = [-2, 1, 39, 50, 60];
  const ostern = (j) => { const d = (19 * (j % 19) + 24) % 30; return new Date(j, 2, 22 + d + (2 * (j % 4) + 4 * (j % 7) + 6 * d + 5) % 7); };
  const feiertag = (t) => FEIERTAGE.includes(`${t.getDate()}.${t.getMonth() + 1}.`) || UM_OSTERN.includes(Math.round((t - ostern(t.getFullYear())) / 864e5));
  const WOCHEN = 4; // So weit im Voraus kann man buchen
  const zwei = (n) => String(n).padStart(2, '0');
  const iso = (tag) => `${tag.getFullYear()}-${zwei(tag.getMonth() + 1)}-${zwei(tag.getDate())}`;
  let kalender = null; // Antwort des Kalender-Dienstes: { '2027-01-11': ['11:00', '11:30'] }
  let laedt = !!LQ.termine;
  const frei = (tag) => {
    if (laedt) return [];
    if (kalender) return kalender[iso(tag)] || [];
    const [von, bis] = (!feiertag(tag) && SPRECHZEITEN[tag.getDay()]) || [0, 0];
    return Array.from({ length: (bis - von) * 2 }, (_, i) => `${von + Math.floor(i / 2)}:${i % 2 ? '30' : '00'}`);
  };
  const plus = (tag, n) => new Date(tag.getFullYear(), tag.getMonth(), tag.getDate() + n);
  const montag = (tag) => plus(tag, -((tag.getDay() + 6) % 7));
  // Kalenderwoche nach ISO: Der Donnerstag entscheidet, zu welchem Jahr die Woche gehört
  const kw = (mo) => { const d = plus(mo, 3), e = new Date(d.getFullYear(), 0, 4); return 1 + Math.round((d - plus(montag(e), 3)) / 6048e5); };

  // Mit Angaben: abschicken. Ohne: nachfragen.
  const hole = (adresse, angaben, frist = 25000) => {
    const halt = new AbortController(), uhr = setTimeout(() => halt.abort(), frist);
    const senden = Object.keys(angaben).length ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(angaben) } : {};
    return fetch(adresse, { ...senden, signal: halt.signal, credentials: 'omit' }).finally(() => clearTimeout(uhr));
  };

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
    let start = null, woche = -1, tag = null, zeit = '', wochenK = [];
    const lang = (t) => t.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
    const kurz = (t, was) => t.toLocaleDateString('de-DE', was).replace('.', '');
    const neu = (art, text) => { const e = document.createElement(art); e.textContent = text; return e; };
    const termin = () => (tag && zeit ? `${lang(tag)}, um ${zeit} Uhr` : '');
    const wie = $('#wie');
    const meet = () => $('#wie-meet').checked;
    const melde = () => {
      const wann = termin();
      wie.hidden = !wann;
      satz.textContent = !wann ? '' : !kalender ? `Ihr Wunschtermin: ${wann}. Ich melde mich kurz und bestätige ihn.`
        : meet() ? `Wir sprechen am ${wann} über Google Meet. Der Link kommt per E-Mail, eine Kamera brauchen Sie nicht.` : `Ich rufe Sie am ${wann} an. Die Einladung kommt per E-Mail.`;
    };
    wie.addEventListener('change', () => { melde(); LQ.neuMessen(); });

    const zeigeZeiten = () => {
      const da = tag && +montag(tag) === +plus(start, woche * 7);
      zeiten.replaceChildren(...(da ? frei(tag).map((u, i) => {
        const k = neu('button', u);
        k.type = 'button'; k.style.setProperty('--i', i);
        k.setAttribute('aria-pressed', u === zeit);
        k.addEventListener('click', () => { zeit = zeit === u ? '' : u; $$('button', zeiten).forEach((x) => x.setAttribute('aria-pressed', x.textContent === zeit)); stand(); });
        return k;
      }) : [neu('p', laedt ? 'Ich schaue gerade nach, was frei ist.' : 'Erst den Tag antippen, dann die Uhrzeit.')]));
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
      zeigeZeiten(); stand();
    };
    const richteEin = () => {
      start = plus(heute, 1);
      for (let i = 0; i < 7 * WOCHEN && !buchbar(start); i++) start = plus(start, 1);
      start = montag(buchbar(start) ? start : plus(heute, 1)); // Die erste Woche ist die, in der noch etwas frei ist
      woche = -1; tag = null; zeit = '';
      wochenK = Array.from({ length: WOCHEN }, (_, i) => {
        const mo = plus(start, i * 7), k = document.createElement('button');
        k.type = 'button';
        k.append(neu('b', 'KW ' + kw(mo)), neu('small', 'ab ' + kurz(mo, { day: 'numeric' }) + '. ' + kurz(mo, { month: 'short' })));
        k.setAttribute('aria-label', `Kalenderwoche ${kw(mo)}, ab ${lang(mo)}`);
        k.addEventListener('click', () => zeigeWoche(i));
        return k;
      });
      wochen.replaceChildren(...wochenK);
      zeigeWoche(0);
    };
    richteEin();
    const ladeKalender = async () => {
      try {
        const r = await hole(LQ.termine, {}, 6000);
        const { tage: liste } = await r.json();
        kalender = r.ok && liste && Object.keys(liste).length ? liste : null;
      } catch { kalender = null; }
      laedt = false;
      richteEin();
    };
    // Gefragt wird erst, wenn jemand dem Formular näher kommt
    if (LQ.termine) new IntersectionObserver((e, wache) => { if (e.some((x) => x.isIntersecting)) { wache.disconnect(); ladeKalender(); } }, { rootMargin: '150% 0px' }).observe(form);
    // Auf dem Handy auch mit Wischen
    let wo = null;
    tage.addEventListener('touchstart', (e) => { const t = e.touches[0]; wo = [t.clientX, t.clientY]; }, { passive: true });
    tage.addEventListener('touchend', (e) => { const t = e.changedTouches[0], x = t.clientX - wo[0], y = t.clientY - wo[1]; if (Math.abs(x) > 44 && Math.abs(x) > 1.6 * Math.abs(y)) zeigeWoche(woche + (x < 0 ? 1 : -1)); }, { passive: true });

    /* ---------- Abschicken ---------- */
    // Was fehlt, steht direkt unter dem Feld, um das es geht. Alles andere steht unter dem Knopf.
    const fehlt = (el, text) => { (el.closest('.web, .paarweise, fieldset') || knopf).after(antwort); antwort.textContent = text; antwort.classList.add('fehlt'); el.focus(); };
    const sage = (...teile) => { knopf.after(antwort); antwort.replaceChildren(...teile); if (teile.length) antwort.scrollIntoView({ block: 'nearest', behavior: LQ.ruhig.matches ? 'instant' : 'smooth' }); };
    form.addEventListener('input', () => { antwort.classList.remove('fehlt'); melde(); });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const wert = (id) => $('#kontakt-' + id).value.trim();
      if (!wert('web') && !keine.checked) return fehlt(web, 'Bitte noch Ihre aktuelle Website eintragen, dann schaue ich sie mir vorher an. Sie haben keine? Dann tippen Sie auf „Ich habe noch keine“.');
      if (!wert('tel') && !wert('mail')) return fehlt($('#kontakt-tel'), 'Bitte noch Telefon oder E-Mail eintragen, damit ich Sie erreiche.');
      if (wert('mail') && !/^\S+@\S+\.\S+$/.test(wert('mail'))) return fehlt($('#kontakt-mail'), 'Bei der E-Mail-Adresse fehlt noch etwas. Schauen Sie kurz drüber?');
      if (tag && !zeit) return fehlt($('button', zeiten), 'Den Tag habe ich. Welche Uhrzeit passt Ihnen?');
      if (zeit && !wert('mail')) return fehlt($('#kontakt-mail'), `Wohin darf ich die Einladung${meet() ? ' mit dem Link' : ''} schicken? Bitte noch Ihre E-Mail-Adresse eintragen.`);
      if (zeit && !meet() && !wert('tel')) return fehlt($('#kontakt-tel'), 'Für den Anruf brauche ich noch Ihre Telefonnummer.');
      if (unterwegs) return;
      antwort.classList.remove('fehlt');
      const name = wert('name');
      if (!LQ.anfrage) { sage(`Danke${name ? ', ' + name : ''}. Das hier ist der Entwurf, deshalb geht nichts raus.`); return; }
      schicke({ name, tel: wert('tel'), mail: wert('mail'), satz: wert('satz'), firma: wert('firma'), web: wert('web') || 'Noch keine' });
    });

    const knopf = $('button[type=submit]', form), aufschrift = $('span', knopf), sonst = aufschrift.textContent;
    let unterwegs = false, gebucht = ''; // gebucht: dieser Termin steht schon im Kalender, auch wenn danach etwas schiefging
    const setzeKnopf = (text) => { unterwegs = text !== sonst; aufschrift.textContent = text; knopf.setAttribute('aria-disabled', unterwegs); };
    async function schicke({ name, tel, mail, satz: nachricht, firma: betrieb, web: seite }) {
      setzeKnopf('Einen Moment');
      sage();
      const wann = termin(), video = meet();
      let steht = !!wann && gebucht === wann; // fest eingetragen, kein Wunsch mehr
      if (wann && kalender && !steht) {
        try {
          const r = await hole(LQ.termine, { tag: iso(tag), zeit, art: video ? 'meet' : 'telefon', name, tel, mail });
          if (r.status === 409) {
            await ladeKalender();
            setzeKnopf(sonst);
            return fehlt($('button:enabled', tage) || knopf, 'Diese Uhrzeit wurde gerade vergeben. Suchen Sie sich bitte eine andere aus?');
          }
          if (r.ok) { steht = true; gebucht = wann; }
        } catch { /* dann eben als Wunsch */ }
      }
      const paket = $('#gewaehlt').hidden ? '' : $('#gewaehlt').textContent;
      const angaben = {
        Name: name, 'E-Mail': mail, Telefon: tel, Website: seite,
        Ziel: [$$('input[name=anliegen]', form).find((r) => r.checked).value, paket].filter(Boolean).join(', '),
        Nachricht: nachricht,
        Betrieb: betrieb, // „firma“ wäre beim Dienst die Falle für Werbe-Roboter
        Angekreuzt: $$('input:checked', wahl).map((e) => e.value).join(', '),
        [steht ? 'Termin, steht im Kalender' : 'Wunschtermin, bitte bestätigen']: wann,
        ...(wann ? { 'Gespräch': video ? 'Google Meet' : 'Telefon' } : {}),
        ...(wann && !steht ? { 'Mit einem Klick in den Kalender': einladung(name || betrieb, tel, mail) } : {}),
      };
      try {
        const r = await hole(LQ.anfrage, Object.fromEntries(Object.entries(angaben).filter(([, w]) => w)));
        if (!r.ok || !(await r.json()).ok) throw new Error(r.status);
        for (const e of form.children) e.inert = e !== knopf && !e.matches('.klein');
        knopf.disabled = true;
        form.classList.add('raus');
        aufschrift.textContent = 'Ist angekommen';
        sage(`Danke${name ? ', ' + name : ''}. ${steht ? (video ? `Wir sprechen am ${wann}. Die Einladung mit dem Link ist unterwegs.` : `Ich rufe Sie am ${wann} an. Die Einladung ist unterwegs.`) : wann ? 'Ihre Anfrage ist bei mir. Ich melde mich und bestätige den Termin.' : 'Ihre Anfrage ist bei mir. Ich melde mich.'}`);
      } catch (e) {
        setzeKnopf(sonst);
        antwort.classList.add('fehlt');
        const mailweg = document.createElement('a');
        mailweg.href = `mailto:hi@lqnt.de?subject=${encodeURIComponent('Anfrage über lqnt.de')}&body=${encodeURIComponent(Object.entries(angaben).filter(([k, w]) => w && !k.startsWith('Mit einem')).map(([k, w]) => `${k}: ${w}`).join('\n'))}`;
        mailweg.textContent = 'als E-Mail';
        sage(steht ? `Der Termin am ${wann} steht. Nur Ihre übrigen Angaben kamen gerade nicht durch. Schicken Sie sie mir ` : e.message === '429' ? 'Gerade kamen mehrere Anfragen hintereinander. Versuchen Sie es in zehn Minuten noch einmal, oder schicken Sie mir alles ' : 'Das ist gerade nicht durchgegangen, Ihre Angaben stehen aber noch hier. Versuchen Sie es noch einmal, oder schicken Sie mir alles ', mailweg, '. Sie erreichen mich auch unter 0176\u00a047\u00a0177\u00a0623.');
      }
    }
    // Solange der Kalender nicht verbunden ist: ein fertig ausgefüllter Termin, den Leonid nur noch speichert. Google verschickt dann die Einladung.
    function einladung(wer, tel, mail) {
      const [h, m] = zeit.split(':').map(Number), am = iso(tag).replaceAll('-', '');
      const q = new URLSearchParams({ action: 'TEMPLATE', text: 'Erstgespräch' + (wer ? ' mit ' + wer : ''), dates: `${am}T${zwei(h)}${zwei(m)}00/${am}T${zwei(m ? h + 1 : h)}${m ? '00' : '30'}00`, ctz: 'Europe/Berlin', details: meet() ? 'Wir sprechen über Google Meet.' : 'Ich rufe Sie an unter ' + tel });
      if (mail) q.set('add', mail);
      return 'https://calendar.google.com/calendar/render?' + q;
    }
  };
})();

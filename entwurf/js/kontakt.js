/* kontakt.js
   Das Formular: freiwillige Fragen passend zum Anliegen, Wunschtermin, Prüfung.
   Im Entwurf sind die Zeiten Beispiele. Später liefert der Kalender die freien Termine:
   Dafür muss nur frei(tag) die echten Uhrzeiten eines Tages zurückgeben.                    */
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
  const ZEITEN = ['8:00', '10:30', '13:00', '16:30', '18:00'];
  const FEIERTAGE = ['1.1.', '1.5.', '3.10.', '24.12.', '25.12.', '26.12.', '31.12.'];
  // Beispiel: Jeder Tag hat andere Lücken, damit man sieht, wie es mit echten Terminen wirkt
  const frei = (tag) => ZEITEN.filter((z, i) => (tag.getDate() * 7 + i * 3) % 5 > 1);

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
    const tage = $('#tage'), zeiten = $('#zeiten'), satz = $('#termin-satz');
    const liste = [], heute = new Date();
    for (let i = 1; liste.length < 5 && i < 30; i++) {
      const t = new Date(heute.getFullYear(), heute.getMonth(), heute.getDate() + i);
      if (t.getDay() % 6 === 0 || FEIERTAGE.includes(`${t.getDate()}.${t.getMonth() + 1}.`)) continue;
      liste.push(t);
    }
    let tag = null, zeit = '';
    const lang = (t) => t.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
    const melde = () => { satz.textContent = tag && zeit ? `Ich rufe Sie am ${lang(tag)}, um ${zeit} Uhr an. ${$('#kontakt-mail').value.trim() ? 'Die Einladung kommt per E-Mail.' : 'Mit E-Mail-Adresse bekommen Sie dazu eine Einladung.'}` : ''; };
    const tagK = liste.map((t) => {
      const b = document.createElement('button'), a = document.createElement('small'), z = document.createElement('b'), m = document.createElement('small');
      b.type = 'button';
      a.textContent = t.toLocaleDateString('de-DE', { weekday: 'short' }).replace('.', '');
      z.textContent = t.getDate();
      m.textContent = t.toLocaleDateString('de-DE', { month: 'short' }).replace('.', '');
      b.append(a, z, m);
      b.setAttribute('aria-label', lang(t));
      b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', () => { // Noch einmal antippen nimmt den Tag zurück
        tag = tag === t ? null : t; zeit = '';
        tagK.forEach((k, i) => k.setAttribute('aria-pressed', liste[i] === tag));
        zeiten.replaceChildren(...(tag ? frei(tag).map((u, i) => {
          const k = document.createElement('button');
          k.type = 'button'; k.textContent = u; k.style.setProperty('--i', i);
          k.setAttribute('aria-pressed', 'false');
          k.addEventListener('click', () => { zeit = zeit === u ? '' : u; $$('button', zeiten).forEach((x) => x.setAttribute('aria-pressed', x.textContent === zeit)); melde(); LQ.neuMessen(); });
          return k;
        }) : []));
        melde(); LQ.neuMessen();
      });
      tage.append(b);
      return b;
    });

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

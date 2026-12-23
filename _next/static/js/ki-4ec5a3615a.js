/* ki.js
   Der Rest der KI-Seite: der Ablauf mit der Walze (Wir, Ich, Sie, Ich),
   die Software, die Platz macht, und der Rechner. Alles hängt am Scrollen und läuft rückwärts mit. */
(function () {
  'use strict';
  const LQ = window.LQ;
  const { stufe, klemme, misch } = LQ;
  const $ = (s, w = document) => w.querySelector(s);
  const $$ = (s, w = document) => [...w.querySelectorAll(s)];
  const LIME = '#ccff00', TINTE = '#192016';
  const weich = (k) => k * k * (3 - 2 * k);

  /* Zeichenfläche, die am Scrollen hängt: male(c, b, h, q) mit q von 0 bis 1 */
  function rolle(ort, von, bis, male) {
    const cv = document.createElement('canvas'), c = cv.getContext('2d');
    ort.append(cv);
    let b = 0, h = 0, q = -1, ziel = 0, laeuft = false;
    const zeichne = () => {
      const d = Math.min(2, devicePixelRatio || 1);
      if (cv.clientWidth !== b || cv.clientHeight !== h) { b = cv.clientWidth; h = cv.clientHeight; cv.width = Math.round(b * d); cv.height = Math.round(h * d); }
      if (!b) return;
      c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, b, h); c.lineJoin = 'miter';
      male(c, b, h, q);
    };
    const schritt = () => {
      q += (ziel - q) * 0.16;
      if (Math.abs(ziel - q) < 0.002) q = ziel;
      zeichne();
      if (q !== ziel) requestAnimationFrame(schritt); else laeuft = false;
    };
    LQ.beimScrollen(ort, (hoch) => {
      const r = ort.getBoundingClientRect();
      ziel = LQ.ruhig.matches ? 1 : klemme((hoch * von - r.top - r.height * 0.5) / (hoch * (von - bis)));
      if (q < 0 || LQ.ruhig.matches) q = ziel;
      if (cv.clientWidth !== b || cv.clientHeight !== h) zeichne();
      if (r.bottom < -80 || r.top > hoch + 80) { if (q !== ziel) { q = ziel; zeichne(); } return; }
      if (!laeuft && q !== ziel) { laeuft = true; requestAnimationFrame(schritt); }
    });
    document.fonts.ready.then(zeichne);
    return zeichne;
  }
  const feld = (c, x, y, b, h, f, s, d = 2) => { c.beginPath(); c.rect(x, y, b, h); if (f) { c.fillStyle = f; c.fill(); } if (s) { c.strokeStyle = s; c.lineWidth = d; c.stroke(); } };
  const satz = (c, t, x, y, g, f, max, w = 600) => { // Wort in die Mitte, passt sich der Breite an
    c.font = `${w} ${g}px Outfit, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = f;
    const m = c.measureText(t).width, k = Math.min(1, max / m);
    if (k < 0.12) return;
    c.save(); c.translate(x, y + g * 0.04); c.scale(k, 1); c.fillText(t, 0, 0); c.restore();
  };

  /* ---------- Ablauf: Wir, Ich, Sie, Ich ---------- */
  LQ.teile.Walze = function () {
    const bahn = $('.kw-bahn'), buehne = $('.kw-buehne'), walze = $('.kw-walze'), li = $$('.kw-schritte li');
    const stand = document.createElement('div');
    stand.className = 'kw-stand'; stand.setAttribute('aria-hidden', 'true');
    const balken = li.map(() => { const i = document.createElement('i'); stand.append(i); return i; });
    buehne.append(stand);
    const N = li.length;
    LQ.akt(bahn, (p) => {
      if (LQ.ruhig.matches) return;
      const lage = klemme(p * 1.04) * N;                       // welcher Schritt, mit Nachkommastelle
      let w = 0;
      for (let i = 1; i < N; i++) w += weich(stufe(lage, i - 0.16, i + 0.2)); // dreht sich nur zwischen den Schritten
      walze.style.setProperty('--w', w.toFixed(4));
      li.forEach((e, i) => {
        const d = w - i, a = klemme(1 - Math.abs(d) * 2.1);
        e.style.setProperty('--da', a.toFixed(3));
        e.style.setProperty('--y', (-d).toFixed(3));
        e.style.visibility = a > 0 ? '' : 'hidden';
        balken[i].style.setProperty('--k', klemme(lage - i).toFixed(3));
      });
    }, buehne);
  };

  /* ---------- Die Software macht Platz ---------- */
  LQ.teile.Netz = function () {
    const ort = $('#netz');
    // Anfang: Programme drücken den Betrieb zu einem schmalen Streifen. Ende: Sie stehen um ihn herum. (x, y, Breite, Höhe von 0 bis 1)
    const QUER = [
      ['Buchhaltung', 0, 0, 0.27, 0.55, 0.04, 0.02, 0.17, 0.2], ['Kalender', 0.27, 0, 0.2, 0.34, 0.29, 0.02, 0.17, 0.2], ['Zeiterfassung', 0.53, 0, 0.24, 0.42, 0.54, 0.02, 0.17, 0.2], ['E-Mail', 0.77, 0, 0.23, 0.6, 0.79, 0.02, 0.17, 0.2],
      ['Lager', 0, 0.55, 0.19, 0.45, 0.04, 0.78, 0.17, 0.2], ['Angebote', 0.19, 0.55, 0.28, 0.45, 0.29, 0.78, 0.17, 0.2], ['WhatsApp', 0.53, 0.42, 0.24, 0.58, 0.54, 0.78, 0.17, 0.2], ['Tabellen', 0.77, 0.6, 0.23, 0.4, 0.79, 0.78, 0.17, 0.2], ['Vorlagen', 0.27, 0.34, 0.2, 0.21, 0.79, 0.4, 0.17, 0.2], ['Fotos', 0, 0, 0, 0, 0.04, 0.4, 0.17, 0.2]];
    // Hochkant: links und rechts je vier, dazwischen der Betrieb. Am Ende hängen alle an derselben Schnur in der Mitte.
    const HOCH = [
      ['Buchhaltung', 0, 0, 0.42, 0.3, 0, 0, 0.44, 0.13], ['Kalender', 0, 0.3, 0.42, 0.2, 0, 0.17, 0.44, 0.13], ['Lager', 0, 0.5, 0.42, 0.24, 0, 0.7, 0.44, 0.13], ['Angebote', 0, 0.74, 0.42, 0.26, 0, 0.87, 0.44, 0.13],
      ['Zeiterfassung', 0.58, 0, 0.42, 0.22, 0.56, 0, 0.44, 0.13], ['E-Mail', 0.58, 0.22, 0.42, 0.33, 0.56, 0.17, 0.44, 0.13], ['WhatsApp', 0.58, 0.55, 0.42, 0.2, 0.56, 0.7, 0.44, 0.13], ['Tabellen', 0.58, 0.75, 0.42, 0.25, 0.56, 0.87, 0.44, 0.13]];
    const mal = rolle(ort, 0.88, 0.42, (c, b, h, q) => {
      const hoch = b < 600, teile = hoch ? HOCH : QUER, k = weich(stufe(q, 0.12, 0.92)), rand = 2, B = b - 2 * rand, H = h - 2 * rand;
      const druck = Math.sin(q * 60) * (1 - stufe(q, 0.05, 0.3)) * 1.6 * (q > 0 ? 1 : 0);
      const von = hoch ? [0.42, 0, 0.16, 1] : [0.47, 0, 0.06, 1], nach = hoch ? [0, 0.35, 1, 0.3] : [0.29, 0.32, 0.42, 0.36];
      const ich = von.map((v, i) => misch(v, nach[i], k)), mx = rand + (ich[0] + ich[2] / 2) * B, my = rand + (ich[1] + ich[3] / 2) * H;
      const g = klemme(b / 58, 12.5, 21);
      const kaesten = teile.map((t) => { const u = weich(stufe(q, 0.1, 0.9)); return { n: t[0], x: rand + misch(t[1], t[5], u) * B, y: rand + misch(t[2], t[6], u) * H, b: misch(t[3], t[7], u) * B, h: misch(t[4], t[8], u) * H }; });
      const linie = stufe(q, 0.72, 1);
      if (linie > 0 && hoch) for (const e of kaesten) { // erst die Mitte hinauf und hinunter, dann zu jedem Programm
        const y = e.y + e.h / 2, innen = e.x < mx ? e.x + e.b - 2 : e.x + 2, auf = klemme(linie * 1.6), quer = klemme(linie * 2.6 - 1.6);
        c.beginPath(); c.moveTo(mx, my); c.lineTo(mx, misch(my, y, auf)); if (quer) c.lineTo(misch(mx, innen, quer), y); c.strokeStyle = LIME; c.lineWidth = 2.5; c.stroke();
        if (quer === 1) { c.beginPath(); c.arc(innen, y, 4.5, 0, 7); c.fillStyle = LIME; c.fill(); }
      } else if (linie > 0) for (const e of kaesten) { const x = e.x + e.b / 2, y = e.y + e.h / 2; c.beginPath(); c.moveTo(mx, my); c.lineTo(misch(mx, x, linie), misch(my, y, linie)); c.strokeStyle = LIME; c.lineWidth = 2.5; c.stroke(); }
      for (const e of kaesten) { if (e.b < 6) continue; feld(c, e.x + 2, e.y + 2, e.b - 4, e.h - 4, '#1a1c17', '#63655a', 1.5); if (e.b > 40 && e.h > 18) satz(c, e.n, e.x + e.b / 2, e.y + e.h / 2, g, '#d6d7cc', e.b - 18, 500); }
      const x = rand + ich[0] * B + 3 + druck, y = rand + ich[1] * H + 3, w = ich[2] * B - 6, hh = ich[3] * H - 6;
      feld(c, x, y, w, hh, LIME, null);
      const name = LQ.betrieb && LQ.betrieb.length < 22 ? LQ.betrieb : 'Ihr Betrieb';
      satz(c, name, x + w / 2, y + hh / 2, Math.min(hoch ? 40 : b * 0.058, hh * 0.6), '#050505', w - (hoch ? 14 : 26) * Math.min(1, k + 0.2), 700);
    });
    document.addEventListener('betrieb', mal);
  };

  /* ---------- Was kostet die Aufgabe heute? ---------- */
  LQ.teile.Rechner = function () {
    const st = $('#r-stunden'), sa = $('#r-satz'), kreise = $('.r-jahr'), WOCHEN = 46;
    const felder = Array.from({ length: WOCHEN }, () => { const i = document.createElement('i'); kreise.append(i); return i; });
    const zahl = (n) => Math.round(n).toLocaleString('de-DE');
    const rechne = () => {
      const h = +st.value, e = +sa.value, voll = (h * WOCHEN) / 40;
      $('#r-stunden-wert').textContent = h === 1 ? '1 Stunde' : h + ' Stunden';
      $('#r-satz-wert').textContent = e + ' €';
      $('#r-jahr').textContent = zahl(h * e * WOCHEN) + ' €';
      $('#r-woche').textContent = zahl(h * e) + ' €';
      const v = Math.round(voll);
      $('#r-voll').textContent = 'rund ' + (v === 1 ? 'eine volle Arbeitswoche' : v + ' volle Arbeitswochen');
      felder.forEach((f, i) => f.style.setProperty('--v', klemme(voll - i).toFixed(3)));
      for (const r of [st, sa]) r.style.setProperty('--k', ((r.value - r.min) / (r.max - r.min)).toFixed(4));
    };
    for (const r of [st, sa]) r.addEventListener('input', rechne);
    $('#rechner').addEventListener('submit', (e) => e.preventDefault());
    rechne();
  };
})();

/* zopf.js
   Drei Dinge aus dem Betrieb, drei Schnüre, ein Zopf.
   Das Handy, die Karte und die Preisliste schicken ihre Angaben an Schnüren in „Ihr Tool“. Unten kommen
   die drei Schnüre geflochten wieder heraus, und daran rollt sich das fertige Angebot aus.

   Aufbau
   1  Faser      Schnur und Zopf, Pixel für Pixel vorgerechnet, danach nur noch gestempelt
   2  Dinge      Handy, Faltkarte, Preisliste, Etiketten, Tool
   3  Angebot    der Bogen, der sich mit jeder Angabe füllt
   4  Szene      Schnüre schwingen, das Tool hängt daran, der Bogen pendelt. Alles folgt dem Scrollen,
                 aber nie schneller als TEMPO, und läuft auch rückwärts                              */
(function () {
  'use strict';
  const LQ = window.LQ;
  const { klemme, misch, leinwand } = LQ;
  const TAU = Math.PI * 2;
  const LIME = '#ccff00', TINTE = '#192016', PAPIER = '#fcfcf6', LEISE = '#4d5647', MATT = '#c9cfb8';
  const FASERN = [[244, 243, 232], [44, 56, 38], [196, 246, 0]]; // Handy hell, Karte dunkel, Preisliste lime
  const weich = (k) => k * k * (3 - 2 * k);
  const phase = (q, a, e) => weich(klemme((q - a) / (e - a)));
  const korn = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };

  /* ---------- 1  Faser ---------- */

  // Helligkeit einer gedrehten Litze. quer: -1 (rechts) bis 1 (links), lage: Umdrehungen entlang der Schnur
  const litze = (quer, lage) => {
    const f = lage + quer * 0.36, g = f - Math.floor(f);
    const rund = Math.sqrt(Math.max(0, 1 - quer * quer)), wulst = Math.pow(Math.sin(Math.PI * g), 0.55);
    return (0.42 + 0.44 * rund + 0.24 * quer) * (0.55 + 0.52 * wulst) * (0.94 + 0.12 * korn(Math.floor(g * 7), Math.floor(quer * 5)));
  };
  // Malt ein Muster, das sich entlang der Schnur wiederholt. punkt(s, v) gibt [Farbe, Licht] oder nichts
  const muster = (periode, hoch, d, punkt) => {
    const B = Math.round(periode * d), H = Math.round(hoch * d), bild = leinwand(B + Math.ceil(8 * d), H), c = bild.getContext('2d');
    const daten = c.createImageData(bild.width, H), p = daten.data;
    for (let y = 0; y < H; y++) for (let x = 0; x < bild.width; x++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let k = 0; k < 9; k++) {
        const e = punkt(((x % B) + (k % 3) / 3 + 0.17) / d, (y + Math.floor(k / 3) / 3 + 0.17) / d - hoch / 2);
        if (e) { r += e[0][0] * e[1]; g += e[0][1] * e[1]; b += e[0][2] * e[1]; a++; }
      }
      if (!a) continue;
      const i = (y * bild.width + x) * 4;
      p[i] = r / a; p[i + 1] = g / a; p[i + 2] = b / a; p[i + 3] = (a / 9) * 255;
    }
    c.putImageData(daten, 0, 0);
    return { bild, periode: B / d, hoch };
  };
  const schnurMuster = (w, d, farbe) => muster(w * 1.15, w + 2, d, (s, v) => {
    const quer = v / (w / 2);
    return Math.abs(quer) < 1 ? [farbe, litze(quer, s / (Math.round(w * 1.15 * d) / d))] : null;
  });
  // Dreisträhniger Zopf: Jede Strähne pendelt quer und taucht dabei zweimal je Runde unter den anderen durch
  const zopfMuster = (w, d) => {
    const r = w * 0.6, A = r * 1.3, T = r * 0.95, P = Math.round(w * 4.6 * d) / d;
    return muster(P, 2 * (A + r) + 2, d, (s, v) => {
      let oben = -9, zweite = -9, wer = -1, quer = 0, lage = 0;
      for (let i = 0; i < 3; i++) {
        const t = (s / P + i / 3) * TAU, neigung = (A * Math.cos(t) * TAU) / P, e = (v - A * Math.sin(t)) / Math.sqrt(1 + neigung * neigung);
        if (Math.abs(e) >= r * 1.5) continue;
        const z = T * Math.sin(2 * t) + (Math.abs(e) < r ? Math.sqrt(r * r - e * e) : 0);
        if (Math.abs(e) < r) { if (z > oben) { zweite = Math.max(zweite, oben); oben = z; wer = i; quer = e / r; lage = t / TAU * 5; } else zweite = Math.max(zweite, z); } else zweite = Math.max(zweite, z - (Math.abs(e) - r) * 1.6);
      }
      if (wer < 0) return null;
      const tief = klemme((oben + T) / (2 * T + r)), nah = klemme((zweite - oben + r * 0.9) / r); // Schatten in der Tiefe und neben der oberen Strähne
      return [FASERN[wer], litze(quer, lage) * (0.62 + 0.42 * tief) * (1 - 0.3 * nah)];
    });
  };

  /* ---------- 2  Dinge ---------- */

  // Bild auf Vorrat: male(c) zeichnet um die Mitte herum, in Grundmaßen b × h
  const vorrat = (b, h, d, mass, schatten, umriss, male) => {
    const rand = 54, bild = leinwand((b * mass + 2 * rand) * d, (h * mass + 2 * rand) * d), c = bild.getContext('2d');
    c.setTransform(d * mass, 0, 0, d * mass, bild.width / 2, bild.height / 2);
    if (schatten) { // zwei Schatten: einer eng am Ding, einer weit und weich
      for (const [y, breit, a] of [[3, 6, 0.2], [11, 27, 0.25]]) { // die Form selbst liegt außerhalb, nur ihr Schatten fällt ins Bild
        c.save(); c.translate(-4000, 0); c.shadowColor = `rgba(40,48,30,${a})`; c.shadowBlur = breit * d; c.shadowOffsetX = 4000 * d * mass; c.shadowOffsetY = y * d; c.fillStyle = '#000'; umriss(c); c.fill(); c.restore();
      }
    }
    c.lineJoin = 'round';
    male(c);
    return { bild, b: bild.width / d, h: bild.height / d };
  };
  const eck = (c, x, y, b, h, r = 0) => { c.beginPath(); if (r && c.roundRect) c.roundRect(x, y, b, h, r); else c.rect(x, y, b, h); };
  const flaeche = (c, x, y, b, h, f, r) => { eck(c, x, y, b, h, r); c.fillStyle = f; c.fill(); };
  const wort = (c, t, x, y, g, f = TINTE, w = 600, an = 'left', schrift = 'Outfit') => { c.font = `${w} ${g}px ${schrift}, sans-serif`; c.textAlign = an; c.textBaseline = 'middle'; c.fillStyle = f; c.fillText(t, x, y); };
  const strich = (c, punkte, f, d) => { c.beginPath(); punkte.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.strokeStyle = f; c.lineWidth = d; c.stroke(); };
  const haken = (c, x, y, g, k, f, d) => { // Haken, der sich zieht
    const p = [[x - g * 0.5, y], [x - g * 0.12, y + g * 0.38], [x + g * 0.56, y - g * 0.44]], a = klemme(k / 0.35), e = klemme((k - 0.35) / 0.65);
    if (k > 0) strich(c, [p[0], [misch(p[0][0], p[1][0], a), misch(p[0][1], p[1][1], a)], ...(e > 0 ? [[misch(p[1][0], p[2][0], e), misch(p[1][1], p[2][1], e)]] : [])], f, d);
  };
  const spring = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : 1 - Math.cos(k * 9) * Math.exp(-k * 5.5)); // schnappt herein und federt aus

  const HANDY = {
    b: 92, h: 168, neig: -0.045,
    umriss(c) { eck(c, -46, -84, 92, 168, 13); },
    male(c) {
      flaeche(c, -46, -84, 92, 168, '#12150f', 13);
      eck(c, -45, -83, 90, 166, 12); c.strokeStyle = '#4a5143'; c.lineWidth = 1; c.stroke();
      c.save(); eck(c, -41, -79, 82, 158, 9); c.clip();
      flaeche(c, -41, -79, 82, 158, '#dde2cd');
      flaeche(c, -41, -79, 82, 25, '#2b3526');
      c.beginPath(); c.arc(-28, -66, 7.5, 0, TAU); c.fillStyle = LIME; c.fill();
      c.beginPath(); c.arc(-28, -68, 2.6, 0, TAU); c.fillStyle = '#2b3526'; c.fill(); c.beginPath(); c.arc(-28, -60.4, 4.7, Math.PI, 0); c.fill();
      wort(c, 'Baustelle', -16, -66.4, 9.6, '#fcfcf6', 500);
      flaeche(c, -36, -48, 47, 21, '#fcfcf6', 5); flaeche(c, -31, -42.5, 36, 2.8, MATT, 1.4); flaeche(c, -31, -36, 23, 2.8, MATT, 1.4);
      flaeche(c, -36, 58, 55, 15, '#fcfcf6', 7.5); c.beginPath(); c.arc(29, 65.5, 7.5, 0, TAU); c.fillStyle = LIME; c.fill();
      flaeche(c, 27.4, 60.8, 3.2, 6, TINTE, 1.6); c.beginPath(); c.arc(29, 65.4, 3.4, 0, Math.PI); c.strokeStyle = TINTE; c.lineWidth = 1; c.stroke(); strich(c, [[29, 68.8], [29, 70.4]], TINTE, 1);
      c.restore();
    },
    // Foto vom Zettel und Sprachnachricht gehen raus
    lebt(c, k) {
      const f = spring(klemme(k / 0.6)), s = spring(klemme((k - 0.4) / 0.6)), blase = '#e6ff8c';
      if (f > 0.01) {
        c.save(); c.translate(36, 25); c.scale(f, f);
        flaeche(c, -62, -48, 62, 48, blase, 5); c.beginPath(); c.moveTo(-6, -5); c.lineTo(4, 0); c.lineTo(-10, 0); c.fillStyle = blase; c.fill();
        c.save(); eck(c, -59, -45, 56, 42, 3); c.clip(); flaeche(c, -59, -45, 56, 42, '#a98a63'); for (let i = 0; i < 5; i++) flaeche(c, -59, -40 + i * 9.4, 56, 1, 'rgba(70,45,20,.28)');
        c.translate(-31, -24); c.rotate(-0.08); flaeche(c, -20, -17, 42, 38, 'rgba(30,20,8,.3)'); flaeche(c, -22, -19, 42, 38, PAPIER);
        strich(c, [[-16, 1], [-9, -12], [9, -12], [15, 1], [-16, 1]], '#2f3a8c', 1.3);
        wort(c, '9,20 × 5,40', -1, 10.5, 9.6, '#2f3a8c', 400, 'center', 'Zettel');
        c.restore(); c.restore();
      }
      if (s > 0.01) {
        c.save(); c.translate(36, 51); c.scale(s, s);
        flaeche(c, -66, -21, 66, 21, blase, 5); c.beginPath(); c.moveTo(-6, -5); c.lineTo(4, 0); c.lineTo(-10, 0); c.fillStyle = blase; c.fill();
        c.beginPath(); c.moveTo(-60, -15.5); c.lineTo(-60, -5.5); c.lineTo(-52, -10.5); c.fillStyle = TINTE; c.fill();
        for (let i = 0; i < 12; i++) { const a = (2.4 + 9 * Math.abs(Math.sin(i * 1.7 + 0.6) * Math.cos(i * 0.6))) * klemme(k * 2.6 - 1 - i * 0.05); if (a > 0) flaeche(c, -47 + i * 3.1, -10.5 - a / 2, 1.7, a, TINTE, 0.8); }
        haken(c, -6.6, -4.6, 4.4, klemme(k * 6 - 4.8), '#5a7a00', 1.1); haken(c, -4, -4.6, 4.4, klemme(k * 6 - 5), '#5a7a00', 1.1);
        c.restore();
      }
    },
  };

  const FELD = 46; // Breite eines Kartenfelds
  const falte = (c, i, tu) => { c.save(); c.translate(-1.5 * FELD + i * FELD, i % 2 ? 6 : 0); c.transform(1, i % 2 ? -0.13 : 0.13, 0, 1, 0, 0); tu(); c.restore(); };
  const DACH = { x: 69, y: 47, b: 40, h: 29, w: -0.16 };
  const KARTE = {
    b: 138, h: 116, neig: 0.03,
    umriss(c) { c.beginPath(); [[0, 0], [1, 6], [2, 0], [3, 6]].forEach(([i, y], n) => (n ? c.lineTo(i * FELD - 69, y - 58) : c.moveTo(i * FELD - 69, y - 58))); [[3, 6], [2, 0], [1, 6], [0, 0]].forEach(([i, y]) => c.lineTo(i * FELD - 69, y + 52)); c.closePath(); },
    flach(c) { // Luftbild, 138 × 110
      const haus = (x, y, b, h, w, hell, dunkel) => {
        c.save(); c.translate(x, y); c.rotate(w);
        flaeche(c, -b / 2 + 3, -h / 2 + 4, b, h, 'rgba(25,32,22,.3)'); flaeche(c, -b / 2, -h / 2, b, h / 2, hell); flaeche(c, -b / 2, 0, b, h / 2, dunkel);
        for (let i = 1; i < h / 3.4; i++) flaeche(c, -b / 2, -h / 2 + i * 3.4, b, 0.7, 'rgba(25,20,12,.16)');
        flaeche(c, -b / 2, -0.8, b, 1.6, 'rgba(255,250,235,.55)'); c.restore();
      };
      const baum = (x, y, r) => { c.beginPath(); c.arc(x + 2, y + 2.6, r, 0, TAU); c.fillStyle = 'rgba(25,32,22,.26)'; c.fill(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = '#6b7c4e'; c.fill(); c.beginPath(); c.arc(x - r * 0.28, y - r * 0.3, r * 0.58, 0, TAU); c.fillStyle = '#86986a'; c.fill(); };
      const weg = (tu, b) => { for (const [f, d] of [['#98a183', b + 2.4], ['#f1f2e8', b]]) { c.beginPath(); tu(); c.strokeStyle = f; c.lineWidth = d; c.stroke(); } };
      flaeche(c, 0, 0, 138, 110, '#c2caa9');
      c.beginPath(); c.moveTo(88, 0); c.lineTo(138, 0); c.lineTo(138, 66); c.quadraticCurveTo(108, 60, 100, 30); c.fillStyle = '#b1bb93'; c.fill();
      c.beginPath(); c.moveTo(0, 96); c.quadraticCurveTo(40, 104, 58, 112); c.lineTo(0, 112); c.fillStyle = '#aab48c'; c.fill();
      weg(() => { c.moveTo(29, -4); c.bezierCurveTo(26, 30, 36, 52, 27, 80); }, 7);
      weg(() => { c.moveTo(-4, 76); c.bezierCurveTo(40, 92, 84, 70, 142, 88); }, 12);
      c.beginPath(); c.moveTo(-4, 76); c.bezierCurveTo(40, 92, 84, 70, 142, 88); c.setLineDash([6, 6]); c.strokeStyle = '#c4c9b4'; c.lineWidth = 1.2; c.stroke(); c.setLineDash([]);
      haus(12, 26, 21, 17, 0.1, '#a5a89a', '#84887a'); haus(12, 55, 18, 20, 0.06, '#b0856c', '#93674f'); haus(117, 30, 26, 19, 0.2, '#a5a89a', '#84887a'); haus(114, 62, 20, 16, 0.1, '#9a9d8f', '#7a7e70'); haus(80, 101, 24, 15, -0.03, '#b0856c', '#93674f'); haus(24, 102, 20, 13, 0.16, '#a5a89a', '#84887a');
      baum(43, 20, 6); baum(50, 12, 4.6); baum(43, 64, 5); baum(97, 14, 6.4); baum(100, 52, 4.4); baum(51, 97, 5); baum(110, 102, 6.4); baum(120, 98, 4.4); baum(3, 40, 4);
      haus(DACH.x, DACH.y, DACH.b, DACH.h, DACH.w, '#b4603f', '#8d432a');
    },
    male(c, d) {
      const bild = leinwand(138 * d * 1.3, 110 * d * 1.3), g = bild.getContext('2d'); g.scale(d * 1.3, d * 1.3); this.flach(g);
      for (let i = 0; i < 3; i++) falte(c, i, () => {
        flaeche(c, 0, -58, FELD + 0.3, 110, PAPIER);
        c.drawImage(bild, ((i * FELD + (i ? 0 : 4)) / 138) * bild.width, (4 / 110) * bild.height, ((FELD - (i === 1 ? 0 : 4)) / 138) * bild.width, (102 / 110) * bild.height, i ? 0 : 4, -54, FELD - (i === 1 ? 0 : 4) + (i < 2 ? 0.3 : 0), 102);
        const v = c.createLinearGradient(0, 0, FELD, 0); v.addColorStop(0, i % 2 ? 'rgba(25,32,22,.26)' : 'rgba(255,255,255,.2)'); v.addColorStop(1, i % 2 ? 'rgba(25,32,22,.05)' : 'rgba(255,255,255,0)');
        flaeche(c, 0, -58, FELD + 0.3, 110, v);
      });
    },
    // Das Dach wird umfahren, die Nadel setzt sich
    lebt(c, k) {
      falte(c, 1, () => {
        c.translate(DACH.x - FELD, DACH.y - 58);
        c.save(); c.rotate(DACH.w);
        const b = DACH.b / 2 + 2, h = DACH.h / 2 + 2, l = 4 * (b + h), u = weich(klemme(k / 0.7));
        if (u > 0) for (const [f, d] of [['rgba(25,32,22,.55)', 5], [LIME, 3]]) { eck(c, -b, -h, 2 * b, 2 * h); c.setLineDash([l * u, l]); c.strokeStyle = f; c.lineWidth = d; c.lineJoin = 'miter'; c.stroke(); }
        c.restore();
        const hoch = 13 * (1 - spring(klemme((k - 0.35) / 0.65)));
        c.beginPath(); c.ellipse(hoch * 0.6 + 1, 1 + hoch * 0.25, 5.4, 2.4, 0, 0, TAU); c.fillStyle = 'rgba(20,16,8,.42)'; c.fill();
        c.translate(0, -hoch); c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-4, -9, -11, -13, -11, -21.5); c.arc(0, -21.5, 11, Math.PI, 0); c.bezierCurveTo(11, -13, 4, -9, 0, 0); c.fillStyle = TINTE; c.fill(); c.strokeStyle = PAPIER; c.lineWidth = 1.4; c.stroke();
        c.beginPath(); c.arc(0, -21.5, 4.8, 0, TAU); c.fillStyle = LIME; c.fill();
      });
    },
  };

  const POSTEN = [['Module', 21], ['Speicher', 26], ['Kabel', 13], ['Gerüst', 17], ['Montage', 23]];
  const LISTE = {
    b: 108, h: 138, neig: 0.05,
    umriss(c) { eck(c, -54, -69, 108, 138); },
    male(c) {
      flaeche(c, -54, -69, 108, 138, PAPIER);
      const v = c.createLinearGradient(-54, -69, 54, 69); v.addColorStop(0, 'rgba(255,255,255,.6)'); v.addColorStop(1, 'rgba(150,158,130,.2)'); flaeche(c, -54, -69, 108, 138, v);
      wort(c, 'Preisliste', -44, -43, 17, TINTE, 600); flaeche(c, -44, -29, 88, 1.6, TINTE);
      POSTEN.forEach(([n, l], i) => { const y = -14 + i * 17; wort(c, n, -44, y, 11, TINTE, 500); flaeche(c, 34 - l, y - 1.8, l, 3.6, '#9aa189'); wort(c, '€', 44, y + 0.4, 11, TINTE, 600, 'right'); if (i < 4) flaeche(c, -44, y + 8.2, 88, 0.7, MATT); });
      flaeche(c, -15, -76, 30, 13, '#2b3526', 2); flaeche(c, -15, -76, 30, 4, '#56604c', 2); // Klammer
    },
    lebt(c, k) { // Textmarker, Zeile für Zeile
      c.save(); c.globalCompositeOperation = 'multiply';
      [0, 4].forEach((i, n) => { const u = weich(klemme(k * 2 - n)); if (u > 0) flaeche(c, -48, -21.6 + i * 17, 96 * u, 14.6, LIME); });
      c.restore();
    },
  };

  const etikett = (text, d, mass, sonne) => {
    const pr = leinwand(1, 1).getContext('2d'); pr.font = '600 13px Outfit, sans-serif';
    const b = pr.measureText(text).width + 20 + (sonne ? 17 : 0), h = 25;
    return { ...vorrat(b, h, d, mass, true, (c) => eck(c, -b / 2, -h / 2, b, h), (c) => {
      flaeche(c, -b / 2, -h / 2, b, h, PAPIER); flaeche(c, -b / 2, -h / 2, b, 2.6, LIME);
      if (sonne) { const x = -b / 2 + 15; c.beginPath(); c.arc(x, 1.4, 3.6, 0, TAU); c.fillStyle = TINTE; c.fill(); for (let i = 0; i < 8; i++) { const w = (i / 8) * TAU; strich(c, [[x + Math.cos(w) * 5.4, 1.4 + Math.sin(w) * 5.4], [x + Math.cos(w) * 7.4, 1.4 + Math.sin(w) * 7.4]], TINTE, 1.4); } }
      wort(c, text, (sonne ? 8.5 : 0), 1.6, 13, TINTE, 600, 'center');
    }), breit: b * mass, hoch: h * mass };
  };

  /* ---------- 3  Angebot ---------- */

  // Bogen in Grundmaßen b × 232. q ist der Stand der ganzen Szene
  const HOCH = 232;
  function bogen(c, b, q) {
    const r = 18, B = b - 2 * r, name = LQ.betrieb && LQ.betrieb.length < 24 ? LQ.betrieb : 'Ihr Betrieb';
    flaeche(c, 0, 0, b, HOCH, PAPIER);
    wort(c, name, r, 25, 12.5, LEISE, 500);
    wort(c, 'Angebot', r - 1, 48, 27, TINTE, 600);
    // Das Dach aus Maßen und Karte, darauf die Module
    const zug = phase(q, 0.34, 0.45), voll = klemme((q - 0.5) / 0.15), dx = r, db = Math.min(B * 0.66, 172), dy = 70, dh = 50;
    const P = (u, v) => [dx + db * misch(misch(0.12, 0.88, u), u, v), dy + dh * v];
    const rand = [P(0, 0), P(1, 0), P(1, 1), P(0, 1), P(0, 0)];
    if (zug > 0) {
      c.beginPath(); rand.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.fillStyle = `rgba(227,230,217,${zug})`; c.fill();
      let rest = zug * 4; const weg = [rand[0]]; for (let i = 0; i < 4 && rest > 0; i++, rest--) { const u = Math.min(1, rest); weg.push([misch(rand[i][0], rand[i + 1][0], u), misch(rand[i][1], rand[i + 1][1], u)]); }
      strich(c, weg, TINTE, 2);
    }
    for (let y = 0; y < 3; y++) for (let x = 0; x < 6; x++) {
      const k = weich(klemme(voll * 2.6 - (x + y * 1.4) * 0.17)); if (k <= 0) continue;
      const u0 = 0.05 + x * 0.152, v0 = 0.09 + y * 0.29, mu = 0.07 * (1 - k), mv = 0.13 * (1 - k);
      c.beginPath(); [P(u0 + mu, v0 + mv), P(u0 + 0.138 - mu, v0 + mv), P(u0 + 0.138 - mu, v0 + 0.255 - mv), P(u0 + mu, v0 + 0.255 - mv)].forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.closePath();
      c.fillStyle = (x + y * 2) % 7 === 2 ? LIME : TINTE; c.fill();
    }
    const s = spring(klemme((q - 0.5) / 0.12));
    if (s > 0) { const x = r + B - 15, y = 88; c.beginPath(); c.arc(x, y, 9 * s, 0, TAU); c.fillStyle = LIME; c.fill(); c.strokeStyle = TINTE; c.lineWidth = 1.8; c.stroke(); for (let i = 0; i < 8; i++) { const w = (i / 8) * TAU + 0.2; strich(c, [[x + Math.cos(w) * 12.5, y + Math.sin(w) * 12.5], [x + Math.cos(w) * (12.5 + 4 * s), y + Math.sin(w) * (12.5 + 4 * s)]], TINTE, 1.8); } }
    // Zeilen: Jede Angabe vom Etikett steht wieder da
    const zeile = (i, k, links, rechts, balken) => {
      const y = 137 + i * 17; if (k <= 0) return;
      c.save(); c.globalAlpha = klemme(k * 2); wort(c, links, r, y, 12.5, TINTE, 500);
      if (rechts) wort(c, rechts, r + B, y, 12.5, TINTE, 600, 'right');
      else { wort(c, '€', r + B, y + 0.4, 12.5, TINTE, 600, 'right'); flaeche(c, r + B - 13 - balken, y - 2, balken * k, 4, '#8f967e'); }
      c.restore(); flaeche(c, r, y + 8.2, B * k, 0.8, MATT);
    };
    zeile(0, phase(q, 0.46, 0.53), 'Dach', '9,20 × 5,40 m');
    zeile(1, phase(q, 0.56, 0.63), 'Ausrichtung', 'Süd');
    zeile(2, phase(q, 0.68, 0.74), 'Module', '', 48);
    zeile(3, phase(q, 0.72, 0.78), 'Montage', '', 36);
    const k = phase(q, 0.78, 0.87);
    if (k > 0) { flaeche(c, r - 7, 197, (B + 14) * k, 23, LIME); c.save(); c.globalAlpha = klemme(k * 2 - 0.6); wort(c, 'Summe', r, 209, 13.5, TINTE, 600); wort(c, '€', r + B, 209.4, 13.5, TINTE, 600, 'right'); flaeche(c, r + B - 15 - 58, 206.4, 58 * klemme(k * 2 - 1), 5, TINTE); c.restore(); }
  }

  /* ---------- 4  Szene ---------- */

  const TEMPO = 0.3;
  const PLAN = [ // Schnur strafft sich, das Ding meldet sich, das Etikett läuft
    { fest: [0, 0.12], tut: [0.02, 0.15], lauf: [0.13, 0.35] },
    { fest: [0.05, 0.17], tut: [0.17, 0.31], lauf: [0.29, 0.51] },
    { fest: [0.1, 0.22], tut: [0.33, 0.46], lauf: [0.44, 0.66] }];
  const rolle = (q) => 0.51 * phase(q, 0.33, 0.45) + 0.15 * phase(q, 0.5, 0.6) + 0.34 * phase(q, 0.66, 0.85);

  LQ.teile.Zopf = function () {
    const ort = document.querySelector('#zopf');
    const cv = document.createElement('canvas'), c = cv.getContext('2d');
    ort.append(cv);
    const N = 26;
    let b = 0, h = 0, d = 1, m = null, q = -1, vq = 0, ziel = 0, nah = false, laeuft = false, t0 = 0, ruhe = 0, blattStand = -1;
    const tool = { y: 0, vy: 0, w: 0, vw: 0, s: 0, vs: 0 };           // Höhe, Neigung, Stauchung
    const last = { w: 0, vw: 0, b: 0, vb: 0, k: 0, vk: 0, y: 0, vy: 0 }; // Seil, Bogen, Biegung, Ruck
    const staub = [];
    const straenge = PLAN.map((p, i) => ({
      p, i, X: new Float32Array(N), Y: new Float32Array(N), bx: new Float32Array(N), by: new Float32Array(N), ox: new Float32Array(N), oy: new Float32Array(N), vx: new Float32Array(N), vy: new Float32Array(N),
      neu: true, u: 0, w: 0, vw: 0, ex: 0, dy: 0, vdy: 0, war: 0,
    }));

    function baue() {
      b = cv.clientWidth; h = cv.clientHeight;
      if (!b || !h) return false;
      d = Math.min(2, devicePixelRatio || 1);
      cv.width = Math.round(b * d); cv.height = Math.round(h * d);
      const fo = klemme(Math.min(b / 440, h / 650), 0.62, 1.12), fs = klemme(Math.min(b / 354, h / 600), 0.88, 1.1);
      const th = klemme(b * 0.15, 50, 62), tb = klemme(b * 0.36, 136, 212), w = klemme(5.4 + b * 0.0042, 6.4, 8.8);
      const sb = Math.round(klemme(b * 0.6, 186, 316)), sh = Math.round(HOCH * fs), seil = klemme(h * 0.115, 54, 88);
      const ty = h - 38 - sh - seil - th / 2 - 8, dinge = [HANDY, KARTE, LISTE], weit = Math.min(b * 0.31, h * 0.34), xs = [Math.max(46 * fo + 8, b / 2 - weit), b / 2, b - Math.max(54 * fo + 8, b / 2 - weit)], me = klemme(b / 430, 1, 1.2);
      m = {
        fo, fs, th, tb, w, sb, sh, seil, tx: b / 2, ty,
        dinge: dinge.map((o, i) => ({ o, x: xs[i], y: 12 + 84 * fo - (i === 1 ? 10 * fo : 0), bild: vorrat(o.b, o.h, d, fo, true, o.umriss, (g) => o.male(g, d * fo)) })),
        muster: FASERN.map((f) => schnurMuster(w, d, f)), zopf: zopfMuster(w, d),
        schilder: [etikett('9,20 × 5,40 m', d, me), etikett('Süd', d, me, true), etikett('Ihre Preise', d, me)],
        tool: vorrat(tb, th, d, 1, true, (g) => eck(g, -tb / 2, -th / 2, tb, th + 8), (g) => {
          for (const x of [-0.28, 0, 0.28]) flaeche(g, x * tb - w * 1.15, -th / 2 - 5, w * 2.3, 8, TINTE, 1.5);
          flaeche(g, -w * 2.1, th / 2 + 4, w * 4.2, 9, TINTE, 1.5);
          const u = g.createLinearGradient(0, th / 2, 0, th / 2 + 8); u.addColorStop(0, '#9cc200'); u.addColorStop(1, '#7d9c00'); flaeche(g, -tb / 2, th / 2 - 0.5, tb, 8.5, u);
          const v = g.createLinearGradient(0, -th / 2, 0, th / 2); v.addColorStop(0, '#d6ff33'); v.addColorStop(0.5, LIME); v.addColorStop(1, '#c2f200'); flaeche(g, -tb / 2, -th / 2, tb, th, v);
          flaeche(g, -tb / 2, -th / 2, tb, 1.6, 'rgba(255,255,255,.6)');
          wort(g, 'Ihr Tool', 0, 1.5, klemme(th * 0.4, 21, 28), TINTE, 600, 'center');
        }),
        blatt: leinwand(sb * d, sh * d),
        schatten: vorrat(sb, 60, d, 1, true, (g) => eck(g, -sb / 2, -30, sb, 60), () => {}),
      };
      for (const s of straenge) s.neu = true;
      blattStand = -1;
      return true;
    }

    // Punkt am Tool, mit Neigung und Stauchung
    const amTool = (x, y) => { const co = Math.cos(tool.w), si = Math.sin(tool.w), yy = y * (1 - tool.s); return [m.tx + x * co - yy * si, m.ty + tool.y + x * si + yy * co]; };

    function rechne(dt) {
      const fest = straenge.map((s) => phase(q, ...s.p.fest)), mittel = (fest[0] + fest[1] + fest[2]) / 3, n = Math.max(1, Math.ceil(dt / 0.0042)), e = dt / n;
      let unruhe = 0;
      for (let k = 0; k < n; k++) {
        tool.vy += (120 * (24 * (1 - mittel) - tool.y) - 9 * tool.vy) * e; tool.y += tool.vy * e;
        tool.vw += (110 * (0.1 * (fest[0] - fest[2]) - 0.035 * (1 - mittel) - tool.w) - 6.5 * tool.vw) * e; tool.w += tool.vw * e;
        tool.vs += (520 * -tool.s - 17 * tool.vs) * e; tool.s += tool.vs * e;
        const aus = -tool.vw * 0.1;
        last.vw += (-14 * last.w - 1.9 * last.vw + aus) * e; last.w += last.vw * e;
        last.vb += (34 * (last.w * 1.2 - last.b) - 3 * last.vb) * e; last.b += last.vb * e;
        last.vk += (62 * (-last.vb * 0.1 - last.k) - 4.2 * last.vk) * e; last.k += last.vk * e;
        last.vy += (-330 * last.y - 9 * last.vy) * e; last.y += last.vy * e;
      }
      straenge.forEach((s, i) => {
        const g = m.dinge[i], o = g.o, lose = 1 - fest[i], seite = [1, -1, -1][i];
        s.vdy += (150 * (4 * fest[i] - s.dy) - 8 * s.vdy) * dt; s.dy += s.vdy * dt;
        const x0 = g.x, y0 = g.y + s.dy + (o.h / 2) * m.fo - 14, [x1, y1] = amTool([-0.28, 0, 0.28][i] * m.tb, -m.th / 2 - 2), dx = x1 - x0, dy = y1 - y0;
        for (let j = 0; j < N; j++) {
          const u = j / (N - 1), x = x0 + dx * u * u * (3 - 2 * u) + lose * Math.sin(u * TAU) * dy * 0.2 * seite, y = y0 + dy * u + lose * Math.sin(u * Math.PI) * dy * 0.24;
          if (!s.neu) { s.ox[j] -= (x - s.bx[j]) * 0.8; s.oy[j] -= (y - s.by[j]) * 0.8; } // Die Schnur ist träge
          s.bx[j] = x; s.by[j] = y;
        }
        s.neu = false;
        const lauf = klemme((q - s.p.lauf[0]) / (s.p.lauf[1] - s.p.lauf[0])), u = lauf * lauf * (1.7 - 0.7 * lauf);
        s.u = u; const zug = 3600 + 2600 * fest[i], stelle = u * (N - 1);
        for (let k = 0; k < n; k++) {
          for (let j = 1; j < N - 1; j++) {
            const gewicht = u > 0 && u < 0.97 ? 620 * Math.exp(-((j - stelle) ** 2) / 5) : 0;
            s.vx[j] += (zug * (s.ox[j - 1] + s.ox[j + 1] - 2 * s.ox[j]) - 46 * s.ox[j] - 5.2 * s.vx[j]) * e;
            s.vy[j] += (zug * (s.oy[j - 1] + s.oy[j + 1] - 2 * s.oy[j]) - 46 * s.oy[j] - 5.2 * s.vy[j] + gewicht) * e;
          }
          for (let j = 1; j < N - 1; j++) { s.ox[j] += s.vx[j] * e; s.oy[j] += s.vy[j] * e; }
        }
        s.ox[0] = s.oy[0] = s.ox[N - 1] = s.oy[N - 1] = 0;
        for (let j = 0; j < N; j++) { s.X[j] = s.bx[j] + s.ox[j]; s.Y[j] = s.by[j] + s.oy[j]; unruhe = Math.max(unruhe, Math.abs(s.vx[j]) + Math.abs(s.vy[j])); }
        // Das Etikett baumelt
        const [ex] = punkt(s, u); s.vw += (-70 * s.w - 3.4 * s.vw - klemme((ex - s.ex) / dt, -400, 400) * 0.05) * dt; s.w += s.vw * dt; s.ex = ex;
        // Angekommen
        if (s.war < 0.98 && u >= 0.98 && vq > 0) treffer(i);
        s.war = u;
      });
      for (let i = staub.length - 1; i >= 0; i--) { const s = staub[i]; s.t += dt; if (s.t > s.l) { staub.splice(i, 1); continue; } s.vx *= 1 - 2.6 * dt; s.vy = s.vy * (1 - 2.6 * dt) + 130 * dt; s.x += s.vx * dt; s.y += s.vy * dt; }
      return Math.max(unruhe, Math.abs(tool.vy), Math.abs(tool.vw) * 90, Math.abs(last.vw) * 160, Math.abs(last.vb) * 160, Math.abs(last.vy), staub.length ? 9 : 0);
    }
    const puste = (x, y, n, wucht, breit = 8) => { for (let i = 0; i < n; i++) { const w = Math.random() * TAU, v = wucht * (0.25 + Math.random()); staub.push({ x: x + (Math.random() - 0.5) * breit, y: y + (Math.random() - 0.5) * 5, vx: Math.cos(w) * v, vy: Math.sin(w) * v - wucht * 0.4, t: 0, l: 0.5 + Math.random() * 0.8, g: 1 + Math.random() * 1.5, f: Math.random() < 0.7 ? '156,196,0' : '70,82,56' }); } };
    function treffer(i) {
      if (LQ.ruhig.matches) return;
      tool.vy += 95; tool.vs += 1.5; tool.vw += [-0.6, 0.1, 0.6][i]; last.vw += [0.13, -0.09, -0.13][i]; last.vy += 46;
      const [x, y] = amTool([-0.28, 0, 0.28][i] * m.tb, -m.th / 2 - 4); puste(x, y, 16, 90);
      LQ.klang && LQ.klang.holz(0.45, 0.8 + i * 0.14);
    }
    const punkt = (s, u) => { const k = klemme(u) * (N - 1), j = Math.min(N - 2, Math.floor(k)), r = k - j; return [misch(s.X[j], s.X[j + 1], r), misch(s.Y[j], s.Y[j + 1], r)]; };

    /* Schnur in kurzen Stücken entlang der Linie stempeln */
    const seil = (X, Y, n, art, versatz) => {
      const ds = 2.4, p = art.periode, t = (j) => { const a = Math.max(0, j - 1), e = Math.min(n - 1, j + 1), x = X[e] - X[a], y = Y[e] - Y[a], l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
      let weg = 0, rest = 0, T0 = t(0);
      for (let j = 0; j < n - 1; j++) {
        const dx = X[j + 1] - X[j], dy = Y[j + 1] - Y[j], l = Math.hypot(dx, dy) || 1e-6, T1 = t(j + 1);
        for (; rest < l; rest += ds) {
          const u = rest / l, tx = misch(T0[0], T1[0], u), ty = misch(T0[1], T1[1], u), g = (((weg + rest - versatz) % p) + p) % p;
          c.setTransform(d * tx, d * ty, -d * ty, d * tx, d * (X[j] + dx * u), d * (Y[j] + dy * u));
          c.drawImage(art.bild, g * d, 0, (ds + 1) * d, art.bild.height, -0.5, -art.hoch / 2, ds + 1, art.hoch);
        }
        rest -= l; weg += l; T0 = T1;
      }
    };
    const stempel = (v, x, y, w = 0, sx = 1, sy = sx) => { const co = Math.cos(w), si = Math.sin(w); c.setTransform(d * co * sx, d * si * sx, -d * si * sy, d * co * sy, d * x, d * y); c.drawImage(v.bild, -v.b / 2, -v.h / 2, v.b, v.h); };

    function zeichne() {
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height);
      c.setTransform(d, 0, 0, d, 0, 0); c.lineCap = 'round'; c.lineJoin = 'round';
      // Schatten der Schnüre an der Wand
      c.strokeStyle = 'rgba(40,48,30,.034)';
      for (const s of straenge) { c.beginPath(); for (let j = 0; j < N; j++) c.lineTo(s.X[j] + 5, s.Y[j] + 10); for (const w of [2.9, 2.4, 1.9, 1.4, 0.9]) { c.lineWidth = m.w * w; c.stroke(); } }
      malLast();
      straenge.forEach((s) => seil(s.X, s.Y, N, m.muster[s.i], s.u * 90));
      m.dinge.forEach((g, i) => {
        const s = straenge[i], k = klemme((q - s.p.tut[0]) / (s.p.tut[1] - s.p.tut[0])), w = g.o.neig + s.vdy * 0.0006, y = g.y + s.dy;
        stempel(g.bild, g.x, y, w);
        const co = Math.cos(w) * d * m.fo, si = Math.sin(w) * d * m.fo; c.save(); c.setTransform(co, si, -si, co, d * g.x, d * y); g.o.lebt(c, k); c.restore();
      });
      c.setTransform(d, 0, 0, d, 0, 0);
      for (const s of staub) { c.fillStyle = `rgba(${s.f},${(0.9 * (1 - s.t / s.l)).toFixed(2)})`; c.fillRect(s.x, s.y, s.g, s.g); }
      stempel(m.tool, m.tx, m.ty + tool.y, tool.w, 1 + tool.s * 0.4, 1 - tool.s);
      straenge.forEach((s, i) => {
        if (s.u <= 0 || s.u >= 1) return;
        const v = m.schilder[i], [x, y] = punkt(s, 0.17 + 0.83 * s.u), kommt = weich(klemme(s.u * 9)), g = kommt * (1 - weich(klemme((s.u - 0.7) / 0.3)) * 0.97); // am Ende zieht das Tool es ein
        const co = Math.cos(s.w), si = Math.sin(s.w), faden = 8 * g, tief = faden + (v.hoch / 2) * g;
        c.setTransform(d, 0, 0, d, 0, 0); c.beginPath(); c.moveTo(x, y); c.lineTo(x - si * (faden + 2), y + co * (faden + 2)); c.strokeStyle = TINTE; c.lineWidth = 1.6; c.stroke();
        c.beginPath(); c.arc(x, y, (m.w * 0.5 + 2.2) * kommt, 0, TAU); c.fillStyle = TINTE; c.fill(); c.beginPath(); c.arc(x, y, (m.w * 0.5 - 0.8) * kommt, 0, TAU); c.fillStyle = LIME; c.fill();
        stempel(v, x - si * tief, y + co * tief, s.w, g);
      });
    }

    // Zopf und Angebot
    const zx = new Float32Array(6), zy = new Float32Array(6);
    function malLast() {
      const [x0, y0] = amTool(0, m.th / 2 + 8), lang = 8 + (m.seil - 8) * phase(q, 0.24, 0.5) + last.y, sin = Math.sin(last.w), cos = Math.cos(last.w), k = rolle(q), hp = m.sh * k, dick = 12.5 * m.fs * Math.sqrt(1 - k) + (k < 0.999 ? 1.5 : 0);
      for (let i = 0; i < 6; i++) { const u = i / 5; zx[i] = x0 + sin * lang * u; zy[i] = y0 + cos * lang * u; }
      const x1 = zx[5], y1 = zy[5];
      if (blattStand !== q) { const g = m.blatt.getContext('2d'); g.setTransform(m.blatt.height / HOCH, 0, 0, m.blatt.height / HOCH, 0, 0); bogen(g, (m.sb / m.sh) * HOCH, q); blattStand = q; }
      const w = (y) => last.b + last.k * (y / m.sh) * (y / m.sh) * 2.4;
      // Schatten
      { const v = m.schatten, ganz = hp + dick * 2 + 10, wi = w(ganz / 2), si = Math.sin(wi), co = Math.cos(wi), R = 54; c.setTransform(d * co, -d * si, d * si, d * co, d * x1, d * y1);
        const Q = v.bild.height, t = R * d; c.drawImage(v.bild, 0, 0, v.bild.width, t + 8 * d, -v.b / 2, -R, v.b, R + 8); c.drawImage(v.bild, 0, t + 8 * d, v.bild.width, Q - 2 * t - 16 * d, -v.b / 2, 8, v.b, Math.max(0, ganz - 16)); c.drawImage(v.bild, 0, Q - t - 8 * d, v.bild.width, t + 8 * d, -v.b / 2, ganz - 8, v.b, R + 8); }
      c.setTransform(d, 0, 0, d, 0, 0); c.strokeStyle = 'rgba(40,48,30,.034)'; c.beginPath(); for (let i = 0; i < 6; i++) c.lineTo(zx[i] + 5, zy[i] + 10); for (const w of [4.2, 3.6, 3, 2.4, 1.8]) { c.lineWidth = m.w * w; c.stroke(); }
      seil(zx, zy, 6, m.zopf, lang);
      // Der Bogen in Streifen, damit er sich biegen kann
      let x = x1, y = y1 + 2; const st = 9, faktor = m.blatt.height / m.sh;
      if (hp > 1) { // durchgehender Grund, damit zwischen den Streifen nichts durchscheint
        const li = [], re = []; let gx = x, gy = y;
        for (let s = 0; ; s = Math.min(hp, s + st)) { const wi = w(s), si = Math.sin(wi), co = Math.cos(wi), l = Math.min(st, hp - s); li.push([gx - (co * m.sb) / 2, gy + (si * m.sb) / 2]); re.unshift([gx + (co * m.sb) / 2, gy - (si * m.sb) / 2]); if (s >= hp) break; gx += si * l; gy += co * l; }
        c.setTransform(d, 0, 0, d, 0, 0); c.beginPath(); [...li, ...re].forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.fillStyle = PAPIER; c.fill();
      }
      for (let s = 0; s < hp; s += st) {
        const l = Math.min(st, hp - s), wi = w(s), si = Math.sin(wi), co = Math.cos(wi);
        c.setTransform(d * co, -d * si, d * si, d * co, d * x, d * y);
        c.drawImage(m.blatt, 0, s * faktor, m.blatt.width, Math.max(1, Math.min((l + 0.6) * faktor, m.blatt.height - s * faktor)), -m.sb / 2, 0, m.sb, l + 0.6);
        x += si * l; y += co * l;
      }
      const wi = w(hp), si = Math.sin(wi), co = Math.cos(wi); c.setTransform(d * co, -d * si, d * si, d * co, d * x, d * y);
      if (hp > 20) { // Wo der Bogen sich biegt, fällt weniger Licht hin. Unten wölbt er sich leicht
        const a = klemme(Math.abs(wi - w(0)) * 1.3, 0, 0.16), v = c.createLinearGradient(0, -hp, 0, 0); v.addColorStop(0, 'rgba(25,32,22,0)'); v.addColorStop(0.55, `rgba(25,32,22,${a * 0.35})`); v.addColorStop(0.94, `rgba(25,32,22,${a})`); v.addColorStop(1, `rgba(25,32,22,${a + 0.05})`);
        c.fillStyle = v; c.fillRect(-m.sb / 2 + 1, -hp + 6, m.sb - 2, hp - 6);
      }
      if (dick > 0) { // die Walze, die noch aufgerollt ist
        if (hp > 4) { const s = c.createLinearGradient(0, -dick * 1.6, 0, 0); s.addColorStop(0, 'rgba(25,32,22,0)'); s.addColorStop(1, 'rgba(25,32,22,.2)'); c.fillStyle = s; c.fillRect(-m.sb / 2, -Math.min(hp, dick * 1.6), m.sb, Math.min(hp, dick * 1.6)); }
        const v = c.createLinearGradient(0, 0, 0, dick * 2); v.addColorStop(0, '#c7ccb6'); v.addColorStop(0.28, '#ffffff'); v.addColorStop(0.62, '#dfe2d2'); v.addColorStop(1, '#8f967e'); c.fillStyle = v; c.fillRect(-m.sb / 2 - 1.5, 0, m.sb + 3, dick * 2);
        c.fillStyle = 'rgba(25,32,22,.28)'; const naht = ((hp / (dick + 3)) % 2) / 2; c.fillRect(-m.sb / 2 - 1.5, dick * 2 * (0.5 - 0.5 * Math.cos(naht * Math.PI)), m.sb + 3, 0.8);
      }
      // Leiste, an der er hängt
      { const wo = w(0), s = Math.sin(wo), o = Math.cos(wo); c.setTransform(d * o, -d * s, d * s, d * o, d * x1, d * y1); flaeche(c, -m.sb / 2 - 5, -5, m.sb + 10, 11, '#9cc200'); flaeche(c, -m.sb / 2 - 5, -5, m.sb + 10, 8.5, LIME); flaeche(c, -m.w * 2.1, -9, m.w * 4.2, 9, TINTE, 1.5); }
      // Fertig: der Haken neben der Überschrift
      const f = klemme((q - 0.88) / 0.1);
      if (f > 0) { const g = 15 * m.fs * spring(f), t = 43 * m.fs, wt = w(t), s = Math.sin(wt), o = Math.cos(wt), l = m.sb / 2 - 18 * m.fs - 15 * m.fs; c.setTransform(d * o, -d * s, d * s, d * o, d * (x1 + s * t + o * l), d * (y1 + o * t - s * l)); c.rotate(-0.07); flaeche(c, -g, -g, 2 * g, 2 * g, TINTE); haken(c, 0, 0, g * 1.05, klemme(f * 1.8 - 0.6), LIME, 3.6 * m.fs); }
    }

    let ruck = false;
    const lauf = (jetzt) => {
      if (!nah || !m) { laeuft = false; return; }
      const dt = klemme((jetzt - t0) / 1000, 0.001, 0.034);
      t0 = jetzt;
      const soll = klemme((ziel - q) * 6, -TEMPO * 2.4, TEMPO);
      vq += (soll - vq) * Math.min(1, dt * 9);
      const alt = q; q = klemme(q + vq * dt);
      if (Math.abs(ziel - q) < 0.0015 && Math.abs(vq) < 0.01) { q = ziel; vq = 0; }
      if (alt < 0.85 && q >= 0.85) { last.vy += 130; last.vw += 0.13; tool.vy += 60; ruck = true; const [x, y] = amTool(0, m.th / 2 + 10); puste(x, y, 26, 120, 26); LQ.klang && LQ.klang.schnur(0.5); }
      const unruhe = rechne(dt);
      zeichne();
      ruhe = q === ziel && unruhe < 1.2 ? ruhe + 1 : 0;
      if (ruhe > 12) { laeuft = false; return; }
      requestAnimationFrame(lauf);
    };
    const starte = () => { ruhe = 0; if (laeuft || !nah || !m) return; laeuft = true; t0 = performance.now(); requestAnimationFrame(lauf); };
    // Ohne Bewegung oder von außen gestellt: alles sofort in Ruhelage
    const stell = (wert) => { q = ziel = wert; vq = 0; if (!m && !baue()) return; staub.length = 0; for (const s of straenge) { s.neu = true; s.ox.fill(0); s.oy.fill(0); s.vx.fill(0); s.vy.fill(0); } for (let i = 0; i < 240; i++) rechne(0.016); zeichne(); };

    LQ.beimScrollen(ort, (hoch) => {
      const r = ort.getBoundingClientRect();
      if (cv.clientWidth !== b || cv.clientHeight !== h || !m) { if (!baue()) return; if (LQ.ruhig.matches) { stell(1); return; } }
      if (LQ.ruhig.matches) { if (q !== 1) stell(1); return; }
      // Beginnt, wenn die Szene hereinkommt, und ist fertig, sobald sie ganz zu sehen ist
      const von = hoch * 0.8, bis = Math.min(hoch * 0.22, hoch * 1.02 - r.height);
      ziel = klemme((von - r.top) / (von - bis));
      nah = r.bottom > -60 && r.top < hoch + 60;
      if (q < 0) q = nah ? 0 : ziel;
      if (!nah) { if (q !== ziel) { q = ziel; vq = 0; for (const s of straenge) { s.neu = true; s.war = 1; } } return; }
      starte();
    });
    // Zupfen und anstoßen
    let zx0 = 0, zy0 = 0, zt = 0;
    ort.addEventListener('pointermove', (e) => {
      if (!m || LQ.ruhig.matches) return;
      const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, dt = Math.max(0.008, (e.timeStamp - zt) / 1000), vx = klemme((x - zx0) / dt, -1400, 1400), frisch = dt < 0.12;
      if (frisch) {
        for (const s of straenge) for (let j = 1; j < N - 1; j++) if ((s.X[j] - x) * (s.X[j] - zx0) < 0 && Math.abs(s.Y[j] - y) < 14) { for (let k = 1; k < N - 1; k++) s.vx[k] += vx * 0.42 * Math.exp(-((k - j) ** 2) / 14); LQ.klang && LQ.klang.schnur(0.22); break; }
        const hp = m.sh * rolle(q), oben = m.ty + m.th / 2 + 8;
        if (y > oben && y < oben + m.seil + hp && Math.abs(x - m.tx) < m.sb / 2) last.vw = klemme(last.vw + vx * 0.0003, -0.5, 0.5);
      }
      zx0 = x; zy0 = y; zt = e.timeStamp;
      starte();
    });
    // Am Rechner bleibt die Arbeitsanweisung links stehen, während rechts das Angebot herunterkommt
    const links = ort.closest('.anweisung').querySelector('.a-leicht');
    const halte = () => { links.style.top = Math.min(88, innerHeight - links.offsetHeight - 28) + 'px'; };
    new ResizeObserver(halte).observe(links);
    addEventListener('resize', halte);
    document.addEventListener('betrieb', () => { blattStand = -1; if (m && !laeuft) zeichne(); });
    Promise.all([document.fonts.load('600 16px Outfit'), document.fonts.load('400 16px Zettel')]).then(() => { m = null; LQ.neuMessen(); });
    LQ.zopf = { stell, get q() { return q; } };
  };
})();

/* skizzen.js
   Zu jedem Betrieb eine kleine Zeichnung, die mit den vier Schritten fertig wird:
   Wallbox, Postfach, Beleg, Kellertür, Sturmfotos, Stundenzettel, zwei Listen, Dach mit Modulen, Münzen.
   Jede Zeichnung bekommt c (Zeichenfläche, 400 × 140 Einheiten) und s, den Fortschritt der vier Schritte (0 bis 1). */
(function () {
  'use strict';
  const LQ = window.LQ;
  const { klemme, misch, stufe } = LQ;
  const T = '#192016', L = '#ccff00', M = '#c5ccb4', H = '#e3e6d9', W = '#fcfcf6', R = '#c2321c';
  const zufall = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

  /* ---------- Stift ---------- */
  const zug = (c, punkte, { zu, k = 1, zit = 0, f, s = T, d = 2, dash } = {}) => {
    let p = zu ? [...punkte, punkte[0]] : punkte;
    if (zit > 0.01) { // unruhige Hand: Linien unterteilen und versetzen
      const q = [];
      p.forEach((a, i) => { const b = p[i + 1]; if (!b) { q.push(a); return; } for (let j = 0; j < 5; j++) { const u = j / 5; q.push([misch(a[0], b[0], u) + (zufall(i * 9 + j + a[0]) - 0.5) * 7 * zit, misch(a[1], b[1], u) + (zufall(i * 7 + j + 40 + a[1]) - 0.5) * 7 * zit]); } });
      p = q;
    }
    if (k < 1) { // nur ein Stück des Weges
      let ges = 0; const l = p.slice(1).map((b, i) => { const x = Math.hypot(b[0] - p[i][0], b[1] - p[i][1]); ges += x; return x; });
      let rest = ges * klemme(k); const q = [p[0]];
      for (let i = 0; i < l.length && rest > 0; i++) { const u = Math.min(1, rest / (l[i] || 1)); q.push([misch(p[i][0], p[i + 1][0], u), misch(p[i][1], p[i + 1][1], u)]); rest -= l[i]; }
      p = q;
    }
    c.beginPath(); p.forEach((a, i) => (i ? c.lineTo(a[0], a[1]) : c.moveTo(a[0], a[1])));
    if (zu && k >= 1) c.closePath();
    if (f) { c.fillStyle = f; c.fill(); }
    if (s) { c.strokeStyle = s; c.lineWidth = d; if (dash) c.setLineDash(dash); c.stroke(); c.setLineDash([]); }
  };
  const kasten = (c, x, y, b, h, o) => zug(c, [[x, y], [x + b, y], [x + b, y + h], [x, y + h]], { zu: 1, ...o });
  const kreis = (c, x, y, r, { f, s = T, d = 2, k = 1 } = {}) => { c.beginPath(); c.arc(x, y, Math.max(0, r), -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k); if (f) { c.fillStyle = f; c.fill(); } if (s) { c.strokeStyle = s; c.lineWidth = d; c.stroke(); } };
  const wort = (c, t, x, y, g = 12, o = {}) => { c.font = `${o.w || 600} ${g}px ${o.hand ? 'Zettel' : 'Outfit'}, sans-serif`; c.textAlign = o.an || 'left'; c.textBaseline = 'middle'; c.fillStyle = o.f || T; c.fillText(t, x, y); };
  const blass = (c, a, tu) => { if (a <= 0.004) return; const v = c.globalAlpha; c.globalAlpha = v * klemme(a); tu(); c.globalAlpha = v; };
  const haken = (c, x, y, g, k = 1, o = {}) => zug(c, [[x - g * 0.5, y], [x - g * 0.12, y + g * 0.38], [x + g * 0.56, y - g * 0.44]], { k, d: 3, ...o });
  const siegel = (c, x, y, k) => { if (k <= 0) return; const g = 13 * (1 + 0.5 * Math.sin(k * Math.PI)) * Math.min(1, k * 2); kasten(c, x - g, y - g, g * 2, g * 2, { f: L }); haken(c, x, y, g, stufe(k, 0.4, 1)); };
  const zeilen = (c, x, y, b, n, k, ab = 9, s = M) => { for (let i = 0; i < n; i++) { const q = klemme(k * n - i); if (q > 0) zug(c, [[x, y + i * ab], [x + b * (i === n - 1 ? 0.6 : 0.92 + 0.08 * zufall(i + x))  * q, y + i * ab]], { s, d: 2.5 }); } };
  const blatt = (c, x, y, b, h, o = {}) => { c.fillStyle = 'rgb(40 48 30 / .14)'; c.fillRect(x + 3, y + 4, b, h); kasten(c, x, y, b, h, { f: W, ...o }); };
  const welle = (c, x, y, b, h, k, s = T) => { const n = Math.floor(b / 5); for (let i = 0; i < n; i++) { const a = h * (0.2 + 0.8 * Math.abs(Math.sin(i * 1.3 + x) * Math.cos(i * 0.47 + y))) * k; zug(c, [[x + i * 5, y - a / 2 - 0.8], [x + i * 5, y + a / 2 + 0.8]], { s, d: 2.4 }); } };
  const gedreht = (c, x, y, w, tu) => { c.save(); c.translate(x, y); c.rotate(w); tu(); c.restore(); };
  const weich = (k) => k * k * (3 - 2 * k);
  const nach = (k, i, n, breit = 0.45) => weich(klemme((k - (i / n) * (1 - breit)) / breit)); // einer nach dem anderen

  const sprich = (c, x, y, b, h, o) => { kasten(c, x, y, b, h, { f: H, ...o }); zug(c, [[x + 8, y + h], [x + 8, y + h + 11], [x + 21, y + h]], { f: H }); c.fillStyle = H; c.fillRect(x + 9, y + h - 2, 11, 3); };
  const frage = (c, x, y, k, r = 10) => blass(c, k, () => { kreis(c, x, y, r + 4 * Math.sin(k * Math.PI), { f: W, s: R, d: 2.5 }); wort(c, '?', x, y + 0.8, r * 1.4, { an: 'center', f: R }); });
  const ja = (c, x, y, k, r = 9) => blass(c, k, () => { kreis(c, x, y, r + 4 * Math.sin(k * Math.PI), { f: L, d: 2 }); haken(c, x, y, r, stufe(k, 0.3, 1), { d: 2.4 }); });

  const Z = {};

  /* Solar: Maße vom Zettel, Dachdaten aus der Karte, Module, Angebot im Chat */
  Z.solar = (c, schritte) => {
    const s = [schritte[1], schritte[0], schritte[2], schritte[3]]; // zuerst der Zettel mit den Maßen, dann die Dachdaten
    const zit = 1 - s[0], A = [22, 112], B = [246, 112], C = [212, 34], D = [56, 34];
    const f = (u, v) => [misch(misch(D[0], C[0], u), misch(A[0], B[0], u), v), misch(D[1], A[1], v)];
    const bogen = Math.PI * (1.08 + 0.5 * s[0]), sx = 134 + Math.cos(bogen) * 128, sy = 112 + Math.sin(bogen) * 100;
    blass(c, s[0], () => { c.beginPath(); c.arc(134, 112, 1, 0, 0); for (let i = 0; i <= 40; i++) { const w = Math.PI * (1.08 + (0.84 * i) / 40); const p = [134 + Math.cos(w) * 128, 112 + Math.sin(w) * 100]; i ? c.lineTo(...p) : c.moveTo(...p); } c.strokeStyle = M; c.lineWidth = 2; c.setLineDash([3, 5]); c.stroke(); c.setLineDash([]); });
    zug(c, [A, B, C, D], { zu: 1, zit: zit * 0.7, f: s[0] > 0.5 ? H : null });
    for (let r = 0; r < 3; r++) for (let q = 0; q < 7; q++) {
      if (r === 2 && (q === 1 || q === 2)) continue;
      const k = nach(s[2], r * 7 + q, 21, 0.3); if (k <= 0) continue;
      const u = 0.025 + q * 0.137, v = 0.06 + r * 0.31, m = 0.5 - 0.5 * k;
      zug(c, [f(u + 0.128 * m, v + 0.28 * m), f(u + 0.128 * (1 - m), v + 0.28 * m), f(u + 0.128 * (1 - m), v + 0.28 * (1 - m)), f(u + 0.128 * m, v + 0.28 * (1 - m))], { zu: 1, f: (q + r) % 5 === 1 ? L : T, s: W, d: 1 });
    }
    zug(c, [f(0.2, 0.96), f(0.2, 0.76), f(0.29, 0.64), f(0.38, 0.76), f(0.38, 0.96)], { zu: 1, zit: zit * 0.3, f: W });
    blass(c, s[0], () => { kreis(c, sx, sy, 9, { f: L }); wort(c, 'Süd', 134, 132, 12, { an: 'center' }); });
    blass(c, s[1], () => {
      zug(c, [[22, 122], [22 + 90 * s[1], 122]], { d: 1.5 }); zug(c, [[246, 122], [246 - 90 * s[1], 122]], { d: 1.5 }); zug(c, [[22, 117], [22, 127]], { d: 1.5 }); zug(c, [[246, 117], [246, 127]], { d: 1.5 });
      wort(c, '5,40 m', 238, 70, 12); wort(c, '9,20 m', 60, 132, 12);
    });
    const k = s[3], x = 318, y = 24 + 14 * (1 - weich(k));
    blass(c, 0.25 + k, () => { kasten(c, x - 12, 10, 88, 122, { s: k > 0 ? T : M, f: k > 0 ? H : null }); zug(c, [[x + 20, 17], [x + 44, 17]], { s: k > 0 ? T : M }); });
    blass(c, k, () => { blatt(c, x, y + 6, 58, 66, { f: W }); wort(c, 'Angebot', x + 7, y + 19, 11); zeilen(c, x + 7, y + 32, 44, 4, k, 8); siegel(c, x + 50, y + 74, stufe(k, 0.4, 1)); });
  };

  /* Heizung: Beleg lesen, dem Kunden zuordnen, buchen und berechnen, freigeben */
  Z.heizung = (c, s) => {
    const a = s[0], b = weich(s[1]);
    gedreht(c, 58, 68, -0.045 * (1 - weich(a)), () => {
      const z = [[-34, 58], [-34, -58], [34, -58], [34, 58]]; for (let i = 1; i < 8; i++) z.push([34 - i * 8.5, i % 2 ? 51 : 58]);
      c.fillStyle = 'rgb(40 48 30 / .14)'; c.fillRect(-31, -54, 68, 108); zug(c, z, { zu: 1, f: W });
      const mark = (y, b1, i) => { const k = nach(a, i, 4); kasten(c, -28, y - 7.5, b1 * k, 15, { f: L, s: null }); };
      mark(-44, 56, 0); mark(-28, 40, 1); mark(-4, 48, 2); mark(33, 56, 3);
      wort(c, 'Baumarkt', 0, -43.5, 12, { an: 'center' }); wort(c, '15.12.', -25, -27.5, 11); wort(c, '2 Ventile', -25, -3.5, 11); zug(c, [[-26, 12], [22, 12]], { s: M, d: 2.4 }); zug(c, [[-26, 20], [24, 20]], { s: T, d: 1.4 }); wort(c, 'Summe', -25, 33.5, 11); zug(c, [[14, 34], [25, 34]], { d: 2.5 });
    });
    ['Weber', 'Brandt', 'Klein'].forEach((n, i) => { const j = i === 1; kasten(c, 142, 12 + i * 42, 82, 30, { f: j && b > 0.5 ? L : W, s: b > 0 ? (j ? T : M) : M, d: j ? 2.4 : 1.8 }); wort(c, 'Fam. ' + n, 151, 27.5 + i * 42, 12, { f: j || b === 0 ? T : '#7d846c' }); });
    if (b > 0) zug(c, [[96, 66], [120, 69], [140, 69]], { k: b, d: 2.4 }), b > 0.9 && zug(c, [[132, 62], [141, 69], [132, 76]], { d: 2.4 });
    const k = s[2];
    if (k > 0) { zug(c, [[224, 69], [240, 69], [240, 34], [256, 34]], { k, d: 2.4 }); zug(c, [[240, 69], [240, 102], [256, 102]], { k, d: 2.4 }); }
    [['Ausgabe', 8], ['Rechnung', 76]].forEach(([n, y], i) => { const q = nach(k, i, 2); blass(c, 0.3 + q, () => blatt(c, 258, y, 126, 54, { s: q > 0 ? T : M })); blass(c, q, () => { wort(c, n, 268, y + 15, 13); if (i) { kasten(c, 266, y + 26, 82 * q, 18, { f: L, s: null }); wort(c, '+ 2 Ventile', 270, y + 35.5, 12); } else zeilen(c, 268, y + 32, 84, 2, q, 11, T); }); });
    siegel(c, 372, 66, s[3]);
  };

  /* Elektro: Was fehlt noch? Preisliste, Angebot, abschicken */
  Z.elektro = (c, s) => {
    const da = s[2], lampe = s[3] > 0.5;
    zug(c, [[10, 126], [214, 126]], { d: 2 });
    // Zählerschrank, Leitung, Wallbox
    kasten(c, 18, 46, 34, 58, { f: H }); zug(c, [[24, 60], [46, 60]]); for (let i = 0; i < 4; i++) kasten(c, 25 + i * 5.4, 66, 3.4, 9, { f: T, d: 0.8 }); zug(c, [[24, 88], [46, 88]], { s: M });
    zug(c, [[35, 46], [35, 24], [132, 24], [132, 58]], { dash: da > 0.5 ? null : [5, 6], s: s[0] > 0 && da < 0.5 ? R : T, d: 2.4 });
    kasten(c, 119, 58, 26, 36, { f: W, d: 2.4 }); kreis(c, 132, 70, 5, { f: lampe ? L : H, d: 1.6 }); zug(c, [[126, 84], [138, 84]], { d: 1.6 });
    // Auto am Kabel
    zug(c, [[132, 94], [132, 108], [143, 114], [152, 108]], { d: 2.4 });
    zug(c, [[152, 118], [152, 104], [163, 100], [174, 86], [198, 86], [208, 100], [212, 104], [212, 118]], { zu: 1, f: W }); zug(c, [[168, 100], [177, 90], [187, 90], [187, 100]], { zu: 1, f: H, d: 1.6 }); zug(c, [[191, 100], [191, 90], [197, 90], [203, 100]], { zu: 1, f: H, d: 1.6 });
    for (const x of [166, 198]) { kreis(c, x, 118, 8, { f: T }); kreis(c, x, 118, 3, { f: W, d: 0 }); }
    // Das fehlt: Foto vom Schrank und Länge vom Kabel
    const e = (k, f) => blass(c, k, () => { for (const [x, y, dx, dy] of [[12, 40, 1, 1], [58, 40, -1, 1], [12, 110, 1, -1], [58, 110, -1, -1]]) zug(c, [[x + dx * 9, y], [x, y], [x, y + dy * 9]], { d: 3, s: f }); });
    e(s[0] * (1 - da), R); e(da, T);
    frage(c, 84, 24, s[0] * (1 - da), 12); frage(c, 35, 76, stufe(s[0], 0.4, 1) * (1 - da), 12);
    blass(c, da, () => { kasten(c, 62, 13, 46, 21, { f: L }); wort(c, '14 m', 85, 24.5, 13, { an: 'center' }); }); ja(c, 35, 76, da, 10);
    // Preisliste
    blass(c, 0.3 + s[1], () => blatt(c, 230, 12, 68, 104, { s: s[1] > 0 ? T : M }));
    blass(c, s[1], () => { wort(c, 'Preise', 239, 27, 13); ['Wallbox', 'Kabel', 'Arbeit'].forEach((n, i) => { const k = nach(s[1], i, 3); kasten(c, 236, 40 + i * 24, 56 * k, 18, { f: L, s: null }); blass(c, k, () => wort(c, n, 240, 49.5 + i * 24, 12)); }); });
    // Angebot
    blass(c, 0.3 + s[2], () => blatt(c, 316, 6, 70, 118, { s: s[2] > 0 ? T : M }));
    blass(c, s[2], () => { wort(c, 'Angebot', 324, 22, 13); zeilen(c, 324, 40, 54, 5, s[2], 11, T); zug(c, [[324, 98], [324 + 54 * s[2], 98]], { d: 2.5 }); });
    siegel(c, 376, 118, s[3]);
  };

  /* Dach: Satz zum Foto, Preise, Bericht mit Dachplan, jede Stelle abhaken */
  Z.dach = (c, s) => {
    const schaden = [2, 7, 9], ziel = [[290, 66], [318, 90], [262, 100]], a = s[2];
    blass(c, 0.28 + a, () => { const f = a > 0 ? T : M; blatt(c, 226, 6, 122, 126, { s: f }); zug(c, [[236, 114], [258, 48], [316, 48], [338, 114]], { zu: 1, s: f, f: a > 0 ? H : null }); for (let i = 1; i < 4; i++) zug(c, [[258 - i * 5.5, 48 + i * 16.5], [316 + i * 5.5, 48 + i * 16.5]], { s: M, d: 1.5 }); });
    blass(c, a, () => wort(c, 'Schadensbericht', 236, 24, 13));
    for (let i = 0; i < 12; i++) {
      const j = schaden.indexOf(i), k = nach(s[0], i, 12), x = misch(48 + zufall(i) * 120, 34 + (i % 4) * 47, k), y = misch(38 + zufall(i + 20) * 62, 24 + Math.floor(i / 4) * 44, k), w = (zufall(i + 40) - 0.5) * 1.5 * (1 - k);
      gedreht(c, x, y, w, () => {
        kasten(c, -20, -16, 40, 32, { f: W, d: j >= 0 && s[0] > 0.6 ? 2.6 : 1.6, s: s[0] > 0.6 && j < 0 ? M : T }); c.save(); c.beginPath(); c.rect(-17, -13, 34, 26); c.clip(); c.fillStyle = H; c.fillRect(-17, -13, 34, 26); for (let q = -3; q < 5; q++) zug(c, [[-22, q * 8 + (i % 3) * 2], [22, q * 8 - 7]], { s: M, d: 2 }); if (j >= 0) zug(c, [[-6, -6], [2, 0], [-2, 6]], { d: 3 }); c.restore();
        // Der gesprochene Satz klebt am Foto, danach der Preis
        if (j >= 0) { const q = stufe(s[0], 0.6, 1), e = nach(s[1], j, 3); blass(c, q, () => { kasten(c, -20, 9, 40, 13, { f: L, d: 1.6 }); welle(c, -15, 15.5, 30, 8, 1); }); blass(c, e, () => { kreis(c, 19, -14, 9 + 3 * Math.sin(e * Math.PI), { f: T }); wort(c, '€', 19, -13.5, 12, { an: 'center', f: L }); }); }
      });
    }
    schaden.forEach((i, j) => {
      const k = nach(a, j, 3); if (k <= 0) return;
      const [x, y] = ziel[j], px = misch(34 + (i % 4) * 47, x, k), py = misch(24 + Math.floor(i / 4) * 44, y, k) - Math.sin(k * Math.PI) * 18;
      zug(c, [[px, py], [px - 7, py - 13], [px + 7, py - 13]], { zu: 1, f: L }); kreis(c, px, py - 18, 9, { f: L }); wort(c, String(j + 1), px, py - 17.5, 12, { an: 'center' });
      const q = nach(s[3], j, 3); kasten(c, 362, 18 + j * 38, 22, 22, { f: q > 0.3 ? L : W, s: k > 0.8 ? T : M }); haken(c, 373, 29 + j * 38, 17, q);
    });
  };

  /* Maler: Sprachnachricht, Blick ins Angebot, Zusatzangebot, zweimal Ja, dann wird gestrichen */
  Z.maler = (c, s) => {
    const tuer = (x, y, g, f) => { kasten(c, x, y, 26 * g, 48 * g, { f }); kasten(c, x + 5 * g, y + 6 * g, 16 * g, 15 * g, { d: 1.5 }); kasten(c, x + 5 * g, y + 26 * g, 16 * g, 15 * g, { d: 1.5 }); };
    sprich(c, 12, 16, 104, 40); blass(c, 1 - s[0], () => welle(c, 22, 36, 86, 22, 1)); blass(c, s[0], () => { wort(c, 'Kellertür,', 22, 28, 13); wort(c, '3 Std., Lack', 22, 44, 13); });
    blatt(c, 130, 8, 112, 122); wort(c, 'Angebot', 140, 24, 13);
    ['Wohnzimmer', 'Flur'].forEach((n, i) => { const y = 48 + i * 24, k = nach(s[1], i, 3); kasten(c, 140, y - 7, 14, 14, { d: 1.8, f: k > 0.5 ? H : null }); haken(c, 147, y, 13, k); wort(c, n, 160, y + 1, 12); });
    const f = nach(s[1], 2, 3); blass(c, f, () => { kasten(c, 137, 85, 96, 24, { s: R, dash: [4, 4], d: 1.8 }); wort(c, 'Kellertür?', 144, 97.5, 13, { f: R }); });
    const k = weich(s[2]), zu = stufe(s[3], 0.45, 1);
    if (s[2] > 0) zug(c, [[234, 97], [262, 74]], { k, d: 2.4 });
    blass(c, 0.3 + k, () => blatt(c, 262, 8, 122, 122, { s: k > 0 ? T : M }));
    blass(c, k, () => { wort(c, 'Extra', 272, 24, 13); tuer(misch(250, 274, k), 42, 1.45, W); });
    if (zu > 0) { c.save(); c.beginPath(); c.rect(272, 40, 42, 74 * zu); c.clip(); tuer(274, 42, 1.45, L); c.restore(); }
    blass(c, k, () => { wort(c, '3 Std.', 324, 54, 13); wort(c, '+ Lack', 324, 72, 13); });
    ja(c, 334, 100, stufe(s[3], 0, 0.4)); ja(c, 360, 100, stufe(s[3], 0.25, 0.65));
  };

  /* Tischlerei: Bestellung und Bestätigung Zeile für Zeile */
  Z.tischler = (c, s) => {
    const zeile = [['12 Platten', '12 Platten'], ['Eiche', 'Eiche'], ['19 mm', '16 mm'], ['geölt', 'geölt']], y = (i) => 42 + i * 24;
    const ruhe = s[3], b = weich(s[1]);
    blatt(c, 14, 6, 104, 126); wort(c, 'Bestellung', 24, 21, 13);
    const x2 = misch(156, 138, b); blass(c, 0.3 + b, () => blatt(c, x2, 6, 104, 126, { s: b > 0 ? T : M })); blass(c, 0.3 + b, () => wort(c, 'Bestätigung', x2 + 10, 21, 13));
    zeile.forEach(([l, r], i) => {
      const k = nach(s[0], i, 4), q = nach(s[1], i, 4), falsch = i === 2, matt = falsch ? 1 : 1 - 0.72 * ruhe;
      blass(c, matt, () => {
        if (falsch && s[2] > 0) kasten(c, 18, y(i) - 11, (x2 + 100 - 18) * weich(s[2]), 22, { f: '#ffe1d6', s: R, d: 2 });
        else kasten(c, 20, y(i) - 9, 92 * k, 18, { f: k > 0 ? L : null, s: null });
        if (k < 1) blass(c, 1 - k, () => zug(c, [[24, y(i)], [24 + 60, y(i)]], { s: M, d: 2.5 }));
        blass(c, k, () => wort(c, l, 24, y(i) + 0.5, 13)); blass(c, q, () => wort(c, r, x2 + 24, y(i) + 0.5, 13, { f: falsch && s[2] > 0.4 ? R : T }));
        if (!falsch) haken(c, x2 + 14, y(i), 11, q, { d: 2.4 }); else if (q > 0.5) blass(c, 1, () => wort(c, '≠', x2 + 14, y(i) + 0.5, 15, { an: 'center', f: s[2] > 0.2 ? R : T }));
      });
    });
    // Zwei Platten im Schnitt: So sieht der Unterschied aus. Darunter die Mail.
    const k = s[2];
    blass(c, k, () => { kasten(c, 268, 16, 74, 19, { f: '#e9d7b4' }); wort(c, '19', 352, 26, 14); kasten(c, 268, 42, 74 * weich(k), 13, { f: '#e9d7b4', s: R }); wort(c, '16', 352, 49, 14, { f: R }); });
    blass(c, 0.3 + k, () => { kasten(c, 264, 72, 110, 58, { f: W, s: k > 0 ? T : M }); zug(c, [[264, 72], [319, 106], [374, 72]], { s: k > 0 ? T : M }); });
    siegel(c, 372, 124, s[3]);
  };

  /* Bau: Feierabendnachricht wird zur Uhr, Baustelle und Pause, Stundenzettel, Ja */
  Z.bau = (c, s) => {
    const mx = 66, my = 72, r = 50, a = weich(s[0]), w = (h) => ((h % 12) / 12) * Math.PI * 2 - Math.PI / 2;
    blass(c, 1 - a, () => { sprich(c, 14, 44, 104, 42); welle(c, 24, 65, 86, 26, 1); });
    blass(c, a, () => {
      kreis(c, mx, my, r, { f: W });
      c.beginPath(); c.moveTo(mx, my); c.arc(mx, my, r - 5, w(7), w(7) + (Math.PI * 1.5) * a); c.closePath(); c.fillStyle = L; c.fill();
      if (s[2] > 0) { c.beginPath(); c.moveTo(mx, my); c.arc(mx, my, r - 5, w(12), w(12) + (Math.PI / 12) * s[2]); c.closePath(); c.fillStyle = W; c.fill(); }
      for (let i = 0; i < 12; i++) zug(c, [[mx + Math.cos(w(i)) * (r - 5), my + Math.sin(w(i)) * (r - 5)], [mx + Math.cos(w(i)) * r, my + Math.sin(w(i)) * r]], { d: 2 });
      for (const h of [7, 16]) zug(c, [[mx, my], [mx + Math.cos(w(h)) * (r - 9), my + Math.sin(w(h)) * (r - 9)]], { d: 3 });
      kreis(c, mx, my, 3, { f: T });
      wort(c, '7', mx + Math.cos(w(7)) * (r + 10), my + Math.sin(w(7)) * (r + 10), 14, { an: 'center' }); wort(c, '16', mx + Math.cos(w(16)) * (r + 12), my + Math.sin(w(16)) * (r + 10), 14, { an: 'center' });
    });
    frage(c, mx + 13, my - 45, stufe(s[1], 0.5, 1) * (1 - s[2]), 11);
    const b = weich(s[1]);
    ['Halle', 'Brandt', 'Schule'].forEach((n, i) => { const j = i === 1, y = 12 + i * 42; zug(c, [[148, y + 14], [148, y], [166, y - 1], [184, y], [184, y]], { s: null }); kasten(c, 146, y, 80, 30, { f: j && b > 0.5 ? L : W, s: j && b > 0 ? T : M, d: j ? 2.4 : 1.8 }); zug(c, [[153, y + 22], [153, y + 14], [160, y + 8], [167, y + 14], [167, y + 22]], { zu: 1, d: 1.6, s: j || !b ? T : '#7d846c' }); wort(c, n, 174, y + 15.5, 13, { f: j || !b ? T : '#7d846c' }); });
    if (b > 0) zug(c, [[120, 69], [143, 69]], { k: b, d: 2.4 });
    const k = s[2]; if (k > 0) zug(c, [[226, 69], [250, 69]], { k, d: 2.4 });
    blass(c, 0.3 + k, () => blatt(c, 252, 6, 132, 126, { s: k > 0 ? T : M }));
    blass(c, k, () => {
      [['Beginn', '7:00'], ['Ende', '16:00'], ['Pause', '0:30']].forEach(([n, z], i) => { const q = nach(k, i, 5), y = 22 + i * 19; blass(c, q, () => { wort(c, n, 262, y, 13, { w: 500 }); kasten(c, 322, y - 8.5, 48, 16, { f: H, s: null }); wort(c, z, 366, y + 0.5, 13, { an: 'right' }); }); });
      zug(c, [[262, 74], [374, 74]], { s: M, d: 1.5 }); blass(c, stufe(k, 0.5, 0.8), () => wort(c, 'Bericht vom Tag', 262, 86, 12)); zeilen(c, 262, 100, 104, 3, stufe(k, 0.6, 1), 10, T);
    });
    siegel(c, 374, 122, s[3]);
  };

  /* Nachlass: fünfzig Münzen, ein Haufen, dann eine Liste */
  const muenzen = [...Array(50)].map((_, i) => ({ r: 7 + zufall(i + 3) * 5, w: zufall(i + 90) * 6.28, d: Math.sqrt(zufall(i + 60)), g: zufall(i + 7) > 0.8 ? 1 : 0 }));
  const rang = muenzen.map((m, i) => i).sort((a, b) => muenzen[b].g - muenzen[a].g || muenzen[b].r - muenzen[a].r);
  const platz = []; rang.forEach((i, j) => { platz[i] = j; });
  Z.nachlass = (c, s) => {
    const kurs = [[230, 112], [252, 98], [270, 104], [292, 78], [312, 84], [336, 52], [356, 58], [384, 26]];
    blass(c, s[2] * (1 - s[3]), () => { zug(c, kurs, { k: s[2], d: 3 }); wort(c, 'Kurs von heute', 230, 128, 12); if (s[2] > 0.9) kreis(c, 384, 26, 5, { f: L }); });
    muenzen.forEach((m, i) => {
      const a = nach(s[0], i, 50), z = nach(s[3], platz[i], 50), j = platz[i];
      const x = misch(misch(108 + Math.cos(m.w) * m.d * 78, 17 + (i % 10) * 21.4, a), 21 + (j % 17) * 22.4, z);
      const y = misch(misch(70 + Math.sin(m.w) * m.d * 50, 17 + Math.floor(i / 10) * 26, a), 24 + Math.floor(j / 17) * 42, z);
      const k = nach(s[1], i, 50), r = misch(m.r, 8.4, a * 0.6);
      if (a > 0.6 && z < 0.4) blass(c, (a - 0.6) * 2.5 * (1 - z * 2.5), () => kasten(c, x - 10, y - 11.5, 20, 23, { d: 1.1, s: '#8f957f' }));
      kreis(c, x, y, r, { f: k > 0.5 ? (m.g ? L : '#d5dac8') : W, d: 1.7 }); kreis(c, x, y, r * 0.66, { d: 1, k: Math.max(0.55, k) });
      if (z > 0.6) blass(c, (z - 0.6) * 2.5, () => { zug(c, [[x - 8, y + 15], [x + 8, y + 15]], { s: T, d: 2 }); zug(c, [[x - 8, y + 20], [x + 3, y + 20]], { s: M, d: 2 }); });
    });
    [1, 6, 23].forEach((j) => { const a = stufe(s[3], 0.75, 1); blass(c, a, () => { const x = 21 + (j % 17) * 22.4 + 8, y = 24 + Math.floor(j / 17) * 42 - 9; kreis(c, x, y, 6.5, { f: W, s: R, d: 1.8 }); wort(c, '?', x, y + 0.5, 9.5, { an: 'center', f: R }); }); });
    siegel(c, 384, 124, stufe(s[3], 0.7, 1));
  };

  /* Hausverwaltung: Post sortieren, Haus und Handwerker finden, Antworten vorschreiben, Dringendes zuerst */
  Z.haus = (c, s) => {
    const brief = (x, y, w, f, d = 1.8, g = 1) => gedreht(c, x, y, w, () => { kasten(c, -17 * g, -11 * g, 34 * g, 22 * g, { f, d }); zug(c, [[-17 * g, -11 * g], [0, 3 * g], [17 * g, -11 * g]], { d }); });
    const kopf = [['sofort', 40], ['diese Woche', 112], ['kann warten', 184]];
    blass(c, s[0], () => kopf.forEach(([n, x]) => { zug(c, [[x - 30, 22], [x + 30, 22]], { d: 2 }); wort(c, n, x, 11, 11, { an: 'center' }); }));
    if (s[1] > 0) zug(c, [[58, 40], [60 + 170 * weich(s[1]), 40]], { dash: [4, 5], d: 1.8 });
    const faecher = [2, 5, 9]; let nr = 0;
    faecher.forEach((z, f) => { for (let i = 0; i < z; i++, nr++) { const k = nach(s[0], nr, 16); brief(misch(46 + zufall(nr + 5) * 140, kopf[f][1], k), misch(28 + zufall(nr + 33) * 86, 40 + i * (f === 2 ? 10 : f ? 17 : 34), k), (zufall(nr + 70) - 0.5) * 1.6 * (1 - k), f === 0 && k > 0.6 ? L : W); } });
    const haus = stufe(s[1], 0, 0.6), wer = stufe(s[1], 0.45, 1);
    blass(c, haus, () => { const k = weich(haus); kasten(c, 236, 14, 52, 14, { f: L }); blatt(c, 236, 26, 148, 46); zug(c, [[262, 36], [270, 50], [262, 60], [254, 50]], { zu: 1, f: T, d: 1 }); wort(c, 'Wasser, 3. OG', 280, 42, 13); zeilen(c, 280, 57, 90, 1, k); });
    blass(c, wer, () => { const k = weich(wer); zug(c, [[262, 72], [262, 72 + 16 * k]], { d: 2 }); kasten(c, 236, 88, 148, 36, { f: H }); zug(c, [[250, 114], [264, 100]], { d: 5 }); kreis(c, 268, 97, 6, { f: H, d: 3 }); wort(c, 'Installateur', 284, 107, 13); });
    // Jede Mail bekommt ihre Antwort, abgehakt wird zuerst das Dringende
    nr = 0;
    faecher.forEach((z, f) => { for (let i = 0; i < z; i++, nr++) { const k = nach(s[2], nr, 16); if (k <= 0 || (f === 2 && i < z - 1)) continue; const x = kopf[f][1] + 20, y = 40 + i * (f === 2 ? 10 : f ? 17 : 34), r = 7; blass(c, k, () => { kreis(c, x, y, r, { f: W, d: 1.5 }); zug(c, [[x + 3.5, y - 2.5], [x + 3.5, y + 1.5], [x - 3, y + 1.5]], { d: 1.6 }); zug(c, [[x - 0.5, y - 1.2], [x - 3.4, y + 1.5], [x - 0.5, y + 4.2]], { d: 1.6 }); }); if (f === 0) ja(c, x, y, nach(s[3], i, 2), 9); } });
    siegel(c, 378, 124, stufe(s[3], 0.5, 1));
  };

  /* ---------- Zeichenfläche ---------- */
  LQ.Skizze = function (cv) {
    const c = cv.getContext('2d'), ist = [0, 0, 0, 0], soll = [0, 0, 0, 0];
    let art = 'solar', W0 = 0, H0 = 0, laeuft = false, t0 = 0;
    const male = () => {
      if (!W0) return;
      const d = cv.width / W0, g = Math.min(W0 / 400, H0 / 140);
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height);
      c.setTransform(d * g, 0, 0, d * g, ((W0 - 400 * g) / 2) * d, ((H0 - 140 * g) / 2) * d);
      c.lineJoin = 'miter'; c.lineCap = 'butt';
      Z[art](c, ist);
    };
    const lauf = (t) => {
      const dt = Math.min(0.05, (t - t0) / 1000); t0 = t;
      let noch = false;
      for (let i = 0; i < 4; i++) if (ist[i] !== soll[i]) { ist[i] = soll[i] > ist[i] ? Math.min(1, ist[i] + dt / 0.95) : Math.max(0, ist[i] - dt / 0.4); if (ist[i] !== soll[i]) noch = true; }
      male();
      if (noch) requestAnimationFrame(lauf); else laeuft = false;
    };
    const an = () => { if (!laeuft) { laeuft = true; t0 = performance.now(); requestAnimationFrame(lauf); } };
    return {
      miss() { const r = cv.getBoundingClientRect(), b = cv.clientWidth, h = cv.clientHeight; if (!b || !r.width) return; const d = Math.min(2, devicePixelRatio || 1) * (b < 420 ? 1.25 : 1); if (b !== W0 || h !== H0) { W0 = b; H0 = h; cv.width = Math.round(b * d); cv.height = Math.round(h * d); } male(); },
      nimm(n) { art = n; ist.fill(0); soll.fill(0); male(); },
      schritt(i, ja, sofort) { soll[i] = ja ? 1 : 0; if (sofort || LQ.ruhig.matches) { ist[i] = soll[i]; male(); } else an(); },
      male, ist,
    };
  };
})();

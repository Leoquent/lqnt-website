/* skizzen.js
   Zu jedem Betrieb eine kleine Zeichnung, die mit den vier Schritten fertig wird:
   Dach mit Modulen, Typenschild, Sicherungskasten, Sturmfotos, Nachtrag, Stückliste, Bautagebuch, Münzen, Postfach.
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

  const Z = {};

  /* Solar: Dach aus der Karte, Maße vom Zettel, Module, Angebot im Chat */
  Z.solar = (c, s) => {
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

  /* Heizung: Typenschild lesen, Seite finden, Teile zeigen, Bericht */
  Z.heizung = (c, s) => {
    kasten(c, 18, 10, 92, 100, { f: H }); for (const x of [34, 56, 78, 96]) zug(c, [[x, 110], [x, 130]]);
    kasten(c, 36, 22, 56, 22, { f: T }); wort(c, 'E12', 64, 34, 15, { an: 'center', f: L });
    kasten(c, 32, 90, 64, 13, { f: W, d: 1.5 }); zeilen(c, 37, 94.5, 50, 2, 1, 4.5, M);
    // Suchrahmen
    const a = weich(s[0]), o = 10 * (1 - a) + 4;
    blass(c, s[0], () => { for (const [x, y, dx, dy] of [[32 - o, 90 - o, 1, 1], [96 + o, 90 - o, -1, 1], [32 - o, 103 + o, 1, -1], [96 + o, 103 + o, -1, -1]]) zug(c, [[x + dx * 9, y], [x, y], [x, y + dy * 9]], { d: 3 }); });
    blass(c, a, () => { const x = misch(60, 136, a), y = misch(88, 78, a); zug(c, [[100, 96], [x, y + 20]], { d: 1.5 }); blatt(c, x, y, 92 * a, 46 * a); if (a > 0.7) { wort(c, 'Gerät', x + 8, y + 12, 10); wort(c, 'Baujahr', x + 8, y + 24, 10); wort(c, 'Serie', x + 8, y + 36, 10); for (let i = 0; i < 3; i++) zug(c, [[x + 52, y + 12 + i * 12], [x + 82, y + 12 + i * 12]], { s: L, d: 7 }); } });
    // Handbuch
    const b = s[1], bx = 254, by = 16;
    blass(c, 0.28 + b, () => { const g = b > 0 ? T : M; zug(c, [[bx, by + 6], [bx + 64, by], [bx + 128, by + 6], [bx + 128, by + 98], [bx + 64, by + 92], [bx, by + 98]], { zu: 1, f: W, s: g }); zug(c, [[bx + 64, by], [bx + 64, by + 92]], { s: g }); });
    blass(c, b, () => {
      zeilen(c, bx + 10, by + 20, 44, 7, b, 10); zeilen(c, bx + 74, by + 38, 44, 2, b, 10);
      const u = b < 1 ? Math.abs(Math.cos(b * Math.PI * 3)) : 0; if (b < 0.98) zug(c, [[bx + 64, by], [bx + 64 + 60 * Math.cos(b * Math.PI * 3), by + 5 - 14 * (1 - u)], [bx + 64 + 60 * Math.cos(b * Math.PI * 3), by + 95 - 14 * (1 - u)], [bx + 64, by + 92]], { zu: 1, f: H, d: 1.5 });
      if (b > 0.7) { kasten(c, bx + 72, by + 13, 48 * stufe(b, 0.7, 1), 14, { f: L, s: null }); wort(c, 'E12', bx + 76, by + 20.5, 11); }
      wort(c, 'S. 48', bx + 86, by + 87, 10);
    });
    blass(c, s[2], () => { const k = weich(s[2]); kasten(c, 130, 12, 100, 52, { f: W }); zug(c, [[110, 54], [130, 40]], { d: 1.5 }); zug(c, [[146, 38], [152, 24], [158, 38], [164, 24], [170, 38]], { k, d: 3.5 }); kreis(c, 206, 32, 10, { k }); zug(c, [[206, 42], [206, 50]], { k }); wort(c, '1', 150, 53, 12); wort(c, '2', 192, 53, 12); kasten(c, 140, 18, 38, 26, { s: L, d: 4 }); });
    siegel(c, bx + 122, by + 100, s[3]);
    blass(c, s[3], () => { blatt(c, bx + 74, by + 50, 44, 30, { d: 1.5 }); zeilen(c, bx + 80, by + 58, 32, 3, s[3], 7, T); });
  };

  /* Elektro: Sicherungskasten, der sich selbst beschriftet */
  Z.elektro = (c, s) => {
    const raum = [['Küche', 0, 3], ['Bad', 3, 2], ['Flur', 5, 1], ['Wohnen', 7, 3], ['Keller', 10, 2]];
    kasten(c, 14, 8, 372, 88, { f: H }); zug(c, [[22, 40], [378, 40]], { s: M, d: 4 });
    for (let i = 0; i < 12; i++) {
      const x = 24 + i * 29.6, k = nach(s[0], i, 12), frage = i === 6;
      kasten(c, x, 18, 24, 44, { f: W }); kasten(c, x + 8, 28 + (frage && s[2] < 1 ? 8 : 0), 8, 14, { f: T, d: 1 });
      blass(c, k, () => wort(c, 'F' + (i + 1), x + 12, 74, 11, { an: 'center' }));
      if (frage && s[2] > 0) { kasten(c, x - 3, 14, 30, 68, { s: s[3] > 0 ? T : R, d: 3 }); }
    }
    blass(c, 1 - s[0], () => welle(c, 128, 118, 146, 30, 1 - s[0] * 0.8));
    raum.forEach(([n, i, z], j) => {
      const k = nach(s[1], j, 5), x = 24 + i * 29.6, b = z * 29.6 - 5.6; if (k <= 0) return;
      blass(c, k, () => { zug(c, [[x, 98], [x, 103], [x + b, 103], [x + b, 98]], { k }); wort(c, n, x + b / 2, 117 + 8 * (1 - k), n === 'Flur' ? 11 : 13, { an: 'center' }); });
      if (s[3] > 0) { const q = nach(s[3], j, 5); c.save(); c.beginPath(); c.rect(x, 106, b * q, 24); c.clip(); kasten(c, x, 106, b, 24, { f: L }); wort(c, n, x + b / 2, 118.5, n === 'Flur' ? 11 : 13, { an: 'center' }); c.restore(); }
    });
    blass(c, s[2], () => { const g = 10 + 5 * Math.sin(s[2] * Math.PI), x = 24 + 6 * 29.6 + 12; const da = s[3] > 0.6; kreis(c, x, 117, g, { f: da ? L : W, s: da ? T : R, d: 2.5 }); if (da) haken(c, x, 117, 10, stufe(s[3], 0.6, 1), { d: 2.4 }); else wort(c, '?', x, 118, 14, { an: 'center', f: R }); });
  };

  /* Dach: Fotos ordnen, Schäden finden, im Dach eintragen, Bericht */
  Z.dach = (c, s) => {
    const schaden = [2, 7, 9], ziel = [[296, 60], [346, 80], [262, 98]];
    const a = s[2];
    blass(c, 0.28 + a, () => { const f = a > 0 ? T : M; blatt(c, 232, 6, 152, 126, { s: s[3] > 0 ? T : f }); zug(c, [[244, 108], [270, 34], [348, 34], [374, 108]], { zu: 1, s: f, f: a > 0 ? H : null }); for (let i = 1; i < 5; i++) zug(c, [[270 - i * 5.2, 34 + i * 14.8], [348 + i * 5.2, 34 + i * 14.8]], { s: M, d: 1.5 }); });
    for (let i = 0; i < 12; i++) {
      const k = nach(s[0], i, 12), x = misch(50 + zufall(i) * 130, 34 + (i % 4) * 48, k), y = misch(38 + zufall(i + 20) * 66, 28 + Math.floor(i / 4) * 42, k), w = (zufall(i + 40) - 0.5) * 1.5 * (1 - k), j = schaden.indexOf(i);
      gedreht(c, x, y, w, () => {
        kasten(c, -20, -16, 40, 32, { f: W, d: 1.8 }); c.save(); c.beginPath(); c.rect(-17, -13, 34, 26); c.clip(); c.fillStyle = H; c.fillRect(-17, -13, 34, 26); for (let q = -3; q < 5; q++) { zug(c, [[-22, q * 8 + (i % 3) * 2], [22, q * 8 - 7]], { s: M, d: 2 }); } if (j >= 0) zug(c, [[-6, -4], [2, 2], [-2, 8]], { d: 3 }); c.restore();
        if (j >= 0 && s[1] > 0) kreis(c, 0, 1, 11, { s: R, d: 3, k: nach(s[1], j, 3) });
      });
    }
    schaden.forEach((i, j) => {
      const k = nach(s[2], j, 3); if (k <= 0) return;
      const x0 = 34 + (i % 4) * 48, y0 = 28 + Math.floor(i / 4) * 42, [x, y] = ziel[j], px = misch(x0, x, k), py = misch(y0, y, k) - Math.sin(k * Math.PI) * 18;
      zug(c, [[px, py], [px - 7, py - 14], [px + 7, py - 14]], { zu: 1, f: L }); kreis(c, px, py - 19, 9, { f: L }); wort(c, String(j + 1), px, py - 18.5, 12, { an: 'center' });
    });
    blass(c, s[3], () => { wort(c, 'Schadensbericht', 242, 20, 12); zeilen(c, 244, 119, 90, 2, s[3], 7, T); });
    siegel(c, 370, 120, s[3]);
  };

  /* Maler: Was steht im Angebot, was ist extra? */
  Z.maler = (c, s) => {
    const tuer = (x, y, g, f) => { kasten(c, x, y, 26 * g, 48 * g, { f }); kasten(c, x + 5 * g, y + 6 * g, 16 * g, 15 * g, { d: 1.5 }); kasten(c, x + 5 * g, y + 26 * g, 16 * g, 15 * g, { d: 1.5 }); };
    blatt(c, 16, 10, 112, 118); wort(c, 'Angebot', 26, 25, 12);
    ['Wohnzimmer', 'Flur'].forEach((n, i) => { const y = 50 + i * 26, k = nach(s[0], i, 2); kasten(c, 26, y - 7, 14, 14, { d: 1.8, f: k > 0.5 ? H : null }); haken(c, 33, y, 13, k); wort(c, n, 47, y + 1, 12); });
    zeilen(c, 26, 102, 88, 2, 1, 10);
    // Sprachnachricht
    kasten(c, 146, 24, 98, 38, { f: H }); zug(c, [[152, 62], [152, 74], [166, 62]], { f: H }); welle(c, 156, 43, 80, 22, 1);
    const k = weich(s[1]), x = misch(182, 290, k), y = misch(40, 44, weich(s[1]));
    if (s[1] > 0) { zug(c, [[244, 43], [284, 60]], { k, dash: [4, 5], d: 1.8 }); }
    blatt(c, 262, 10, 122, 118, { s: s[3] > 0 ? T : M });
    blass(c, k, () => { tuer(x, y, 1.05, L); });
    blass(c, stufe(s[1], 0.6, 1), () => gedreht(c, 296, 27, -0.05, () => { kasten(c, -24, -10, 50, 20, { f: L }); wort(c, 'extra', 1, 1, 13, { an: 'center' }); }));
    blass(c, s[2], () => { wort(c, '3 Std.', 328, 56, 13); wort(c, '+ Lack', 328, 74, 13); zug(c, [[328, 86], [328 + 44 * s[2], 86]], { d: 2.5 }); });
    blass(c, s[3], () => { wort(c, 'Nachtrag', 290, 112, 13); });
    siegel(c, 372, 118, s[3]);
  };

  /* Tischlerei: Skizze, Stückliste, Zuschnitt */
  Z.tischler = (c, s) => {
    const zit = 1 - s[0], x0 = 22, y0 = 16, teile = [];
    for (let i = 0; i < 3; i++) teile.push([x0 + 3 + i * 40, y0 + 3, 37, 94, 176 + i * 21, 14, 17, 92, 270 + i * 34, 16, 31, 78]);
    for (let i = 0; i < 4; i++) teile.push([x0 + i * 40 - (i === 3 ? 3 : 0), y0, 5, 100, 243, 14 + i * 12, 0, 0, 270 + i * 0, 98 + 0, 0, 0]);
    for (let i = 0; i < 6; i++) teile.push([x0 + 5 + (i % 3) * 40, y0 + 34 + Math.floor(i / 3) * 32, 34, 5, 178 + (i % 3) * 21, 112 + Math.floor(i / 3) * 10, 16, 6, 270 + (i % 3) * 34, 98 + Math.floor(i / 3) * 13, 31, 10]);
    kasten(c, x0, y0, 123, 100, { zit, f: null, s: T });
    zug(c, [[x0 + 41, y0], [x0 + 41, y0 + 100]], { zit }); zug(c, [[x0 + 82, y0], [x0 + 82, y0 + 100]], { zit });
    for (let i = 0; i < 6; i++) zug(c, [[x0 + (i % 3) * 41, y0 + 36 + Math.floor(i / 3) * 32], [x0 + 41 + (i % 3) * 41, y0 + 36 + Math.floor(i / 3) * 32]], { zit, d: 1.6, s: s[0] > 0.6 ? T : '#8f957f' });
    blass(c, s[0], () => { zug(c, [[x0, 125], [x0 + 123, 125]], { d: 1.5, k: s[0] }); wort(c, '240', x0 + 62, 134, 11, { an: 'center' }); wort(c, '200', x0 + 130, 66, 11); });
    blass(c, 0.28 + s[2], () => kasten(c, 264, 10, 114, 118, { s: s[2] > 0 ? T : M, f: s[2] > 0 ? H : null }));
    teile.forEach((t, i) => {
      if (i >= 3 && i < 7) return;
      const k = nach(s[1], i, teile.length), q = nach(s[2], i, teile.length); if (k <= 0) return;
      const m = (a, b, d) => misch(misch(a, b, k), d, q);
      blass(c, Math.min(1, k * 2), () => kasten(c, m(t[0], t[4], t[8]), m(t[1], t[5], t[9]), m(t[2], t[6], t[10]), m(t[3], t[7], t[11]), { f: q > 0.5 ? L : W, d: 1.6 }));
    });
    siegel(c, 372, 122, s[3]);
  };

  /* Bau: Aus Sprachnachrichten wird das Bautagebuch */
  Z.bau = (c, s) => {
    for (let i = 0; i < 4; i++) {
      const k = nach(s[0], i, 4), y = 8 + i * 32, x = misch(16 + (i % 2) * 14, 118, k * 0.8);
      blass(c, 1 - k * 0.9, () => { kasten(c, x, y, 96, 25, { f: H, d: 1.8 }); welle(c, x + 10, y + 12.5, 76, 15, 1 - k * 0.6); });
    }
    blatt(c, 160, 6, 124, 126); wort(c, 'Dienstag', 170, 22, 13);
    zeilen(c, 170, 44, 104, 4, s[0], 11, T);
    blass(c, s[1], () => { const k = weich(s[1]); c.save(); c.translate(256, 20 - 10 * (1 - k)); kreis(c, -6, 0, 6, { f: W }); kreis(c, 4, -3, 8, { f: W }); c.fillStyle = W; c.fillRect(-10, -1, 20, 7); zug(c, [[-10, 6], [12, 6]]); for (let i = 0; i < 3; i++) zug(c, [[-6 + i * 7, 9], [-9 + i * 7, 9 + 7 * k]], { s: T, d: 1.8 }); c.restore(); wort(c, '6 Grad', 170, 90, 11); });
    blass(c, s[2], () => { const g = 9 + 5 * Math.sin(s[2] * Math.PI); kasten(c, 170, 104, 104, 18, { s: R, d: 1.8, dash: [4, 4] }); wort(c, 'Lieferschein', 178, 113.5, 11); kreis(c, 262, 113, g, { f: s[3] > 0 ? L : W, s: s[3] > 0 ? T : R }); if (s[3] > 0) haken(c, 262, 113, 9, s[3]); else wort(c, '?', 262, 114, 12, { an: 'center', f: R }); });
    ['Mo', 'Di', 'Mi', 'Do', 'Fr'].forEach((n, i) => { const x = 306, y = 8 + i * 25; kasten(c, x, y, 76, 20, { s: i < 2 ? T : M, f: i === 0 || (i === 1 && s[3] > 0) ? (i ? L : H) : null, d: 1.8 }); wort(c, n, x + 8, y + 11, 11, { f: i < 2 ? T : '#7d846c' }); if (i === 0) haken(c, x + 62, y + 10, 10); if (i === 1) haken(c, x + 62, y + 10, 10, s[3]); });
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
    siegel(c, 384, 124, stufe(s[3], 0.7, 1));
  };

  /* Hausverwaltung: Post sortieren, Vorgang, Handwerker, Antworten */
  Z.haus = (c, s) => {
    const brief = (x, y, w, f, d = 1.8, g = 1) => gedreht(c, x, y, w, () => { kasten(c, -17 * g, -11 * g, 34 * g, 22 * g, { f, d }); zug(c, [[-17 * g, -11 * g], [0, 3 * g], [17 * g, -11 * g]], { d }); });
    const kopf = [['brennt', 40], ['diese Woche', 112], ['kann warten', 184]];
    blass(c, s[0], () => kopf.forEach(([n, x]) => { zug(c, [[x - 30, 22], [x + 30, 22]], { d: 2 }); wort(c, n, x, 11, 11, { an: 'center' }); }));
    if (s[1] > 0) zug(c, [[58, 40], [60 + 170 * weich(s[1]), 40]], { dash: [4, 5], d: 1.8 });
    const faecher = [2, 5, 9]; let nr = 0;
    faecher.forEach((z, f) => { for (let i = 0; i < z; i++, nr++) { const k = nach(s[0], nr, 16); brief(misch(46 + zufall(nr + 5) * 140, kopf[f][1], k), misch(28 + zufall(nr + 33) * 86, 40 + i * (f === 2 ? 10 : f ? 17 : 34), k), (zufall(nr + 70) - 0.5) * 1.6 * (1 - k), f === 0 && k > 0.6 ? L : W); } });
    blass(c, s[1], () => { const k = weich(s[1]); kasten(c, 236, 14, 52, 14, { f: L }); blatt(c, 236, 26, 148, 46); zug(c, [[262, 36], [270, 50], [262, 60], [254, 50]], { zu: 1, f: T, d: 1 }); wort(c, 'Wasser, 3. OG', 280, 42, 12); zeilen(c, 280, 57, 90, 1, k); });
    blass(c, s[2], () => { const k = weich(s[2]); zug(c, [[262, 72], [262, 72 + 16 * k]], { d: 2 }); kasten(c, 236, 88, 148, 38, { f: H }); zug(c, [[250, 114], [264, 100]], { d: 5 }); kreis(c, 268, 97, 6, { f: H, d: 3 }); wort(c, 'Installateur', 284, 102, 12); wort(c, 'heute, 14 Uhr', 284, 116, 11); });
    if (s[3] > 0) { nr = 0; faecher.forEach((z, f) => { for (let i = 0; i < z; i++, nr++) { const k = nach(s[3], nr, 16); if (i === z - 1 || f < 2) blass(c, k, () => { const x = kopf[f][1] + 20, y = 40 + i * (f === 2 ? 10 : f ? 17 : 34); kreis(c, x, y, 6.5, { f: L, d: 1.5 }); haken(c, x, y, 7, k, { d: 2 }); }); } }); }
    siegel(c, 380, 126, stufe(s[3], 0.5, 1));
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

/* buehnen.js
   Der Einstieg jeder Unterseite: Die Schnur tut, wovon die Überschrift spricht.
   knaeuel  Gebrüder Ross   Ein wirres Knäuel zieht sich glatt, die Buchstaben sortieren sich: Klarheit.
   platz    Rümpelross      Zu viel Zeug drückt die Schnur durch und die Überschrift in die Ecke. Weg damit.
   waage    Andreas Moll    Bewährtes und Klareres kommen ins Gleichgewicht.
   lupe     SEO, KI-Suche   Die Schnur legt sich zur Lupe, wie das Q im Logo, und macht Gekritzel lesbar.
   zahlen   Fehlerseite     4 0 4 hängen schief an der Schnur. Ziehen und loslassen, dann sitzen sie.
   Alles hängt am Scrollen und läuft rückwärts genauso.                                                     */
(function () {
  'use strict';
  const LQ = window.LQ;
  const { klemme, stufe, misch } = LQ;
  const LIME = '#ccff00', NACHT = '#050505';
  const held = document.querySelector('.u-held');
  if (!held) return;
  const ort = held.firstElementChild, canvas = ort.querySelector('canvas');
  let c = canvas.getContext('2d'); // wechselt nur, wenn etwas über der ganzen Seite fliegt
  const h1 = ort.querySelector('h1'), spannen = [...h1.children], letzte = spannen[spannen.length - 1];
  // Auf sehr flachen Bildschirmen (Handy quer) fehlt der Platz zum Spielen: Dort steht gleich das Ergebnis
  const flach = matchMedia('(max-height: 479.98px)');
  let ruhig = LQ.ruhig.matches || flach.matches;
  const maus = { x: -999, y: -999, vx: 0, vy: 0 };
  let W = 0, H = 0, d = 1, S = null, vorn = 0, hebung = 0; // vorn: Unterkante des Vorspanns, darüber beginnt keine Szene

  ort.addEventListener('pointermove', (e) => { const r = ort.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; if (maus.x > -900) { maus.vx = x - maus.x; maus.vy = y - maus.y; } maus.x = x; maus.y = y; });
  ort.addEventListener('pointerleave', () => { maus.x = maus.y = -999; });

  /* Eine Kordel. Mit Schatten liegt sie sichtbar über sich selbst, wo sie sich kreuzt. */
  const DICK = () => klemme(W / 420, 2.6, 4);
  function seil(p, { dick = DICK(), kreuzt = false, von = 0, bis = p.length - 1 } = {}) {
    c.lineJoin = c.lineCap = 'round';
    const zug = (a, b) => { c.beginPath(); c.moveTo(p[a][0], p[a][1]); for (let i = a + 1; i <= b; i++) c.lineTo(p[i][0], p[i][1]); };
    const male = (a, b) => {
      c.strokeStyle = LIME; c.lineWidth = dick; zug(a, b); c.stroke();
      c.save(); c.lineCap = 'butt'; c.setLineDash([1.4, 3.6]); c.strokeStyle = 'rgba(70,92,0,.55)'; c.lineWidth = dick; c.stroke(); c.restore();
    };
    if (!kreuzt) return male(von, bis);
    const st = 7;
    for (let a = von; a < bis; a += st) {
      const b = Math.min(bis, a + st);
      c.lineCap = 'butt'; c.strokeStyle = NACHT; c.lineWidth = dick + 7; zug(a, b); c.stroke();
      male(Math.max(von, a - 1), Math.min(bis, b + 1));
    }
  }

  /* Grundlinie und Buchstaben der letzten Zeile, wie der Browser sie gesetzt hat */
  function zeile() {
    const stil = getComputedStyle(h1), gr = parseFloat(stil.fontSize), o = ort.getBoundingClientRect();
    const lot = document.createElement('i');
    lot.style.cssText = 'display:inline-block;width:0;height:0';
    letzte.append(lot);
    const alt = h1.style.transform;
    h1.style.transform = 'none';
    const grund = lot.getBoundingClientRect().bottom - o.top;
    const buch = [], text = letzte.firstChild, r = document.createRange();
    for (let i = 0; i < text.length; i++) {
      if (text.data[i] === ' ') continue;
      r.setStart(text, i); r.setEnd(text, i + 1);
      const k = r.getBoundingClientRect();
      buch.push({ z: text.data[i], x: k.left - o.left + k.width / 2, w: k.width, wort: text.data.slice(0, i).split(' ').length });
    }
    lot.remove();
    h1.style.transform = alt;
    return { grund, buch, gr, font: `${stil.fontWeight} ${gr}px Outfit, sans-serif` };
  }
  const setzeSchrift = (z) => { c.font = z.font; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = '#eaeaea'; };

  const ARTEN = {
    /* ---------- Vom Knäuel zur Klarheit ---------- */
    knaeuel() {
      const N = 900, P = Array.from({ length: N }, () => [0, 0]), aus = Array.from({ length: N }, () => [0, 0, 0, 0]);
      // Fünf Schwingungen übereinander ergeben das Knäuel. Beim Scrollen löst sich eine nach der anderen.
      const WIRR = [[5, 1, .1, .56, .4], [8.3, -1, 1.9, .46, .44], [12.7, 1, 4, .3, .3], [17, -1, 2.6, .17, .2], [3.1, 1, 5.2, .5, .26]];
      let z, mitte;
      ort.classList.add('gemalt');
      return {
        miss() { z = zeile(); mitte = klemme((z.buch[0].x + z.buch.at(-1).x) / 2 / W + 0.06, 0.3, 0.6); if (!ruhig) hebung = Math.round(Math.max(-H * 0.33, Math.min(0, vorn + 8 - h1.offsetTop - H + 3 + z.grund))); },
        lauf(p, dt, t) {
          const a = WIRR.map((_, k) => 1 - stufe(p, 0.06 + k * 0.1, 0.4 + k * 0.115));
          const A = Math.max(...a), rest = a.reduce((s, x) => s + x, 0) / 5;
          const grund = H - 2 + hebung;
          h1.style.transform = `translateY(${(H - 3 - z.grund + hebung).toFixed(1)}px)`;
          const R = Math.min(W * 0.4, H * 0.22), cx = W * misch(mitte, 0.5, 0.7), tief = Math.max(0, R - z.gr);
          for (let i = 0; i < N; i++) {
            const u = i / (N - 1), e = Math.exp(-Math.pow((u - mitte) / 0.23, 4));
            let x = u * W * 1.04 - W * 0.02, y = grund + e * A * tief;
            x = misch(x, cx + (x - cx) * 0.42, e * stufe(A, 0, 1));
            WIRR.forEach(([f, s, ph, rx, ry], k) => {
              const w = u * f * 6.283 * 1.6 + ph + Math.sin(t * 0.5 + k * 2) * 0.07;
              x += a[k] * e * R * rx * Math.cos(w) * 0.9;
              y += a[k] * e * R * ry * Math.sin(w * s);
            });
            // Wer mit der Maus hineinfährt, wühlt darin
            const o = aus[i], dx = x + o[0] - maus.x, dy = y + o[1] - maus.y, n = dx * dx + dy * dy;
            if (n < 8100) { const k = (1 - Math.sqrt(n) / 90) * 130; o[2] += maus.vx * k * dt * 1.4; o[3] += maus.vy * k * dt * 1.4; }
            for (const q of [0, 1]) { o[q + 2] += (-90 * o[q] - 7 * o[q + 2]) * dt; o[q] = klemme(o[q] + o[q + 2] * dt, -70, 70); }
            P[i][0] = x + o[0]; P[i][1] = y + o[1];
          }
          for (let i = 1; i < N - 1; i++) for (const q of [0, 1]) aus[i][q] += (aus[i - 1][q] + aus[i + 1][q] - 2 * aus[i][q]) * 0.3;
          seil(P, { kreuzt: A > 0.02 });
          setzeSchrift(z);
          for (const b of z.buch) {
            const i = klemme(Math.round(((b.x + W * 0.02) / (W * 1.04)) * (N - 1)), 2, N - 3);
            let w = Math.atan2(P[i + 2][1] - P[i - 2][1], P[i + 2][0] - P[i - 2][0]);
            const gr = misch(1, 0.62, stufe(rest, 0, 0.75));
            c.save(); c.translate(misch(b.x, P[i][0], stufe(A, 0, 0.06)), P[i][1]); c.rotate(w); c.scale(gr, gr);
            if (A > 0.02) { c.strokeStyle = NACHT; c.lineWidth = z.gr * 0.09; c.lineJoin = 'round'; c.strokeText(b.z, 0, -DICK() / 2 - 1); }
            c.fillText(b.z, 0, -DICK() / 2 - 1);
            c.restore();
          }
        },
      };
    },

    /* ---------- Platz schaffen ---------- */
    platz() {
      const G = '#f2c800', G2 = '#b89600', B = '#eaeaea', S1 = '#1c1c17', X = NACHT;
      const kasten = (x, y, w, h, f) => { c.fillStyle = f; c.fillRect(x, y, w, h); };
      const linie = (f, b, ...p) => { c.strokeStyle = f; c.lineWidth = b; c.lineCap = c.lineJoin = 'round'; c.beginPath(); p.forEach((q, i) => (i ? c.lineTo(...q) : c.moveTo(...q))); c.stroke(); };
      const rund = (x, y, w, h, r, f) => { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
      // Jedes Teil steht mit der Unterkante auf 0, die Mitte ist x = 0. Einheit: 1.
      const DING = {
        sofa: [2.7, 1.12, () => { rund(-1.2, -1.12, 2.4, .8, .16, G2); rund(-1.35, -.8, .42, .68, .14, G); rund(.93, -.8, .42, .68, .14, G); rund(-.95, -.62, .93, .36, .09, G); rund(.02, -.62, .93, .36, .09, G); kasten(-1, -.28, 2, .16, G2); linie(B, .07, [-1.1, -.1], [-1.1, -.03]); linie(B, .07, [1.1, -.1], [1.1, -.03]); }],
        karton: [1.15, .92, () => { kasten(-.575, -.92, 1.15, .92, '#c9a24a'); kasten(-.575, -.92, 1.15, .2, '#a98434'); kasten(-.1, -.92, .2, .52, '#ecd9a6'); linie(X, .035, [.2, -.2], [.42, -.2]); linie(X, .035, [.2, -.12], [.36, -.12]); }],
        kommode: [1.35, 1.5, () => { kasten(-.675, -1.5, 1.35, 1.4, B); for (const y of [-1.38, -.95, -.52]) { kasten(-.58, y, 1.16, .36, S1); rund(-.13, y + .14, .26, .07, .035, G); } linie(B, .08, [-.55, -.1], [-.55, -.04]); linie(B, .08, [.55, -.1], [.55, -.04]); }],
        fernseher: [1.3, 1.25, () => { linie(B, .045, [-.3, -1.22], [0, -.95], [.36, -1.25]); rund(-.65, -.97, 1.3, .9, .1, G); rund(-.55, -.87, .84, .7, .14, S1); linie('#5b5c52', .035, [-.42, -.6], [-.2, -.72]); for (const y of [-.72, -.5]) { c.fillStyle = X; c.beginPath(); c.arc(.46, y, .075, 0, 7); c.fill(); } linie(X, .03, [.38, -.27], [.54, -.27]); linie(G, .07, [-.4, -.07], [-.44, -.03]); linie(G, .07, [.4, -.07], [.44, -.03]); }],
        lampe: [.95, 2.1, () => { linie(B, .06, [0, -1.5], [0, -.05]); rund(-.3, -.09, .6, .09, .04, B); c.fillStyle = G; c.beginPath(); c.moveTo(-.24, -2.1); c.lineTo(.24, -2.1); c.lineTo(.47, -1.42); c.lineTo(-.47, -1.42); c.fill(); linie(G2, .03, [.2, -1.42], [.2, -1.18]); }],
        stuhl: [.9, 1.45, () => { linie(G, .09, [-.36, -1.4], [-.36, -.05]); linie(G, .09, [.36, -.66], [.36, -.05]); linie(G, .09, [-.36, -1.3], [-.36, -1.3]); kasten(-.42, -.74, .84, .13, B); linie(G, .09, [-.36, -.3], [.36, -.3]); rund(-.43, -1.45, .15, .5, .05, B); }],
        rolle: [2.3, .44, () => { rund(-1.15, -.44, 2.3, .44, .22, '#8d3b2c'); for (const x of [-.6, 0, .6]) kasten(x - .04, -.44, .08, .44, G); c.fillStyle = '#d9b48f'; c.beginPath(); c.ellipse(1.0, -.22, .13, .21, 0, 0, 7); c.fill(); c.strokeStyle = '#8d3b2c'; c.lineWidth = .035; c.beginPath(); c.ellipse(1.0, -.22, .06, .11, 0, 0, 7); c.stroke(); }],
        pflanze: [.9, 1.2, () => { for (const [x, y] of [[-.4, -.85], [-.2, -1.15], [.12, -1.2], [.4, -.9], [0, -.8]]) { c.strokeStyle = '#6f8f2a'; c.lineWidth = .1; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -.4); c.quadraticCurveTo(x * .3, y, x, y + .06); c.stroke(); } c.fillStyle = B; c.beginPath(); c.moveTo(-.3, -.46); c.lineTo(.3, -.46); c.lineTo(.21, 0); c.lineTo(-.21, 0); c.fill(); }],
        bild: [1.2, .95, () => { kasten(-.6, -.95, 1.2, .95, G); kasten(-.5, -.85, 1, .75, S1); c.fillStyle = '#4b5a3a'; c.beginPath(); c.moveTo(-.5, -.1); c.lineTo(-.12, -.58); c.lineTo(.12, -.3); c.lineTo(.26, -.46); c.lineTo(.5, -.1); c.fill(); c.fillStyle = B; c.beginPath(); c.arc(.28, -.68, .08, 0, 7); c.fill(); }],
        radio: [1.05, .72, () => { linie(B, .04, [.3, -.6], [.5, -.72]); rund(-.52, -.6, 1.04, .6, .1, '#8d3b2c'); c.fillStyle = '#d9b48f'; c.beginPath(); c.arc(-.22, -.3, .19, 0, 7); c.fill(); kasten(.08, -.46, .34, .12, G); linie(B, .05, [.1, -.18], [.4, -.18]); }],
      };
      // Reihenfolge: Was zuletzt steht, geht zuerst
      const HAUFEN = { breit: [['karton', .955], ['fernseher', .845], ['karton', .738], ['sofa', .572], ['kommode', .395], ['rolle', .555], ['radio', .4], ['karton', .725], ['lampe', .945], ['bild', .85], ['stuhl', .6], ['pflanze', .5], ['radio', .735]], schmal: [['karton', .9], ['kommode', .68], ['sofa', .3], ['fernseher', .17], ['karton', .43], ['pflanze', .9], ['bild', .68], ['radio', .43], ['stuhl', .19]] };
      let z, T = [], U = 1, sack = 0, sackV = 0, welle = 0, frei = ruhig ? 1 : 0, schmal = false, last = 1, dachY = null, p0 = 0, eng = 0;
      const hinweis = document.createElement('p');
      hinweis.className = 'u-hinweis';
      hinweis.textContent = 'Anklicken schafft Platz';
      ort.append(hinweis);
      const linieY = (x, basis) => { const q = klemme(x / W); return basis + sack * 4 * q * (1 - q) + welle * Math.sin(q * Math.PI * 2); };
      const treffer = (x, y) => { for (let i = T.length - 1; i >= 0; i--) { const o = T[i]; if (!o.weg && Math.abs(x - o.x) < o.w / 2 && y < o.y + 4 && y > o.y - o.h) return o; } return null; };
      const lebt = () => T.filter((o) => !o.weg).length;
      const wirf = (o, wucht = 1) => { o.weg = true; o.vy = -U * (5 + Math.random() * 3) * wucht; o.vx = (o.x > W * 0.6 ? 1 : 0.4) * U * (1 + Math.random() * 3); o.vr = (Math.random() - 0.3) * 5; welle += (Math.random() - 0.5) * 22; };
      /* Wer schnell scrollt, ist an der Szene vorbei, bevor ein Teil nach dem anderen geflogen ist.
         Dann spannt sich die Schnur einmal kräftig und fetzt alles auf einmal weg. Die Teile fliegen
         über der ganzen Seite, damit man sie noch sieht, wenn die Bühne schon nach oben wandert.      */
      const SPANNT = 0.15;
      let zug = -1, spitze = 0, t0 = 0, federt = 0; // zug: Sekunden seit dem Anspannen, -1 heißt: es ist nichts gespannt
      const fetze = () => {
        const oben = ort.getBoundingClientRect().top, BW = innerWidth, BH = innerHeight, BT = BH + 120, g = U * 44;
        const flug = T.filter((o) => !o.weg || o.y < H).map((o, i) => {
          const y = o.y + oben, mitte = (o.x - W / 2) / (W / 2), seite = Math.abs(mitte) < 0.3 ? (i % 2 ? 1 : -1) : Math.sign(mitte), hoch = klemme(y - BH * 0.12, BH * 0.14, BH * 0.7) * (0.65 + Math.random() * 0.4);
          const f = { n: o.n, x: o.x, y, r: o.r, h: o.h, w: o.w, vx: seite * (1.3 + Math.random() * 0.7) * Math.min(BW, 1100), vy: -Math.sqrt(2 * g * hoch), vr: seite * (3 + Math.random() * 8) };
          o.weg = o.ruck = true; o.y = H + 401;
          return f;
        });
        const staub = Array.from({ length: schmal ? 60 : 110 }, () => { const x = Math.random() * W; return { x, y: linieY(x, H - 2 + hebung) + oben, vx: (Math.random() - 0.5) * 260, vy: -Math.random() * 620, r: 0.8 + Math.random() * 1.8, t: 0.4 + Math.random() * 0.6 }; });
        const blatt = document.createElement('canvas'), f = blatt.getContext('2d');
        blatt.className = 'u-flug'; blatt.setAttribute('aria-hidden', 'true');
        blatt.width = Math.round(BW * d); blatt.height = Math.round(BT * d);
        blatt.style.cssText = `width:${BW}px;height:${BT}px`; // feste Größe: Die Browserleiste klappt oft mitten im Flug ein
        document.body.append(blatt);
        let vorher = performance.now();
        const male = (t) => {
          const dt = klemme((t - vorher) / 1000, 0.001, 0.05);
          vorher = t;
          f.setTransform(d, 0, 0, d, 0, 0);
          f.clearRect(0, 0, BW, BT);
          let da = 0;
          const buehne = c;
          c = f;
          for (const o of flug) {
            o.vy += g * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.r += o.vr * dt;
            if (o.y - o.h > BT || o.x < -o.w - 40 || o.x > BW + o.w + 40) continue;
            da++;
            f.save(); f.translate(o.x, o.y); f.rotate(o.r); f.scale(U, U); DING[o.n][2](); f.restore();
          }
          c = buehne;
          f.fillStyle = LIME;
          for (const s of staub) { if ((s.t -= dt) <= 0) continue; da++; s.vy += 700 * dt; s.x += s.vx * dt; s.y += s.vy * dt; f.globalAlpha = klemme(s.t * 2.4); f.beginPath(); f.arc(s.x, s.y, s.r, 0, 7); f.fill(); }
          f.globalAlpha = 1;
          if (da) requestAnimationFrame(male); else blatt.remove();
        };
        requestAnimationFrame(male);
      };
      ort.addEventListener('click', (e) => { if (e.target.closest('a')) return; const r = ort.getBoundingClientRect(), o = treffer(e.clientX - r.left, e.clientY - r.top); if (o) { o.hand = true; wirf(o, 1.35); hinweis.classList.add('fertig'); } });
      ort.addEventListener('pointermove', (e) => { const r = ort.getBoundingClientRect(); ort.style.cursor = treffer(e.clientX - r.left, e.clientY - r.top) ? 'pointer' : ''; });
      return {
        miss() {
          z = zeile();
          schmal = W < 760;
          U = schmal ? Math.min(W * 0.155, H * 0.085) : Math.min(W * 0.083, H * 0.14);
          const alt = T;
          T = HAUFEN[schmal ? 'schmal' : 'breit'].map(([n, x], i) => ({ n, x: x * W, x0: x * W, w: DING[n][0] * U, h: DING[n][1] * U, y: -1, vy: 0, vx: 0, r: 0, vr: 0, i, weg: ruhig, hand: alt[i]?.hand }));
          dachY = null;
          if (!ruhig) hebung = -Math.round(H * (schmal ? 0.21 : 0.16));
        },
        lauf(p, dt, t) {
          const n = T.length;
          const r = held.getBoundingClientRect(), roh = klemme(-r.top / Math.max(1, r.height - H)); // wo der Finger schon ist, p kommt weich nach
          const pause = t - t0 > 0.3;
          t0 = t;
          if (pause) zug = -1;
          if (!ruhig && !pause && zug < 0 && roh - p > 0.09 && lebt() > 3) { zug = 0; spitze = roh; hinweis.classList.add('weg'); }
          if (zug >= 0 && (zug += roh < 1 ? dt : dt * 1.6) >= SPANNT) { fetze(); zug = -1; federt = 1; sackV = -H * 1.6; welle = H * 0.03; }
          spitze = Math.max(spitze, roh);
          if (roh < spitze - 0.08) { spitze = roh; for (const o of T) o.ruck = false; } // zurück: Alles kommt wieder
          if (p < 0.02 && p0 >= 0.02) for (const o of T) o.hand = false; // ganz oben fängt es von vorn an
          p0 = p;
          T.forEach((o, i) => {
            const soll = ruhig || o.hand || o.ruck || p > 0.07 + ((n - 1 - i) / n) * 0.66;
            if (soll && !o.weg && zug < 0) wirf(o);
            if (!soll && o.weg) { o.weg = false; o.x = o.x0; o.vx = 0; o.r = 0; o.vr = 0; o.y = Math.min(o.y, -10 - i * 14); o.vy = 0; }
          });
          last = lebt() / n;
          federt *= Math.exp(-dt * 1.6);
          if (zug >= 0) { sackV = 0; sack += (H * 0.18 - sack) * (1 - Math.exp(-dt * 22)); } // sie zieht nach unten an, dann schnalzt sie hoch
          else for (let k = 0; k < 2; k++) { sackV += ((last * H * 0.115 - sack) * (130 + federt * 420) - sackV * 9) * dt / 2; sack += sackV * dt / 2; }
          welle *= Math.exp(-dt * 5);
          if (ruhig) { sack = 0; frei = 1; }
          frei += (1 - last - frei) * (1 - Math.exp(-dt * 5));
          const basis = H - 2 + hebung;
          const P = Array.from({ length: 90 }, (_, i) => { const x = (i / 89) * (W + 20) - 10; return [x, linieY(x, basis)]; });
          // Wer worauf steht
          let dach = H;
          for (const o of T) {
            if (!o.weg) {
              let boden = Math.min(linieY(o.x - o.w * 0.3, basis), linieY(o.x + o.w * 0.3, basis)) + 1;
              for (const u of T) if (u.i < o.i && !u.weg && Math.abs(u.x - o.x) < (u.w + o.w) * 0.34) boden = Math.min(boden, u.y - u.h + 1);
              if (o.y === -1 || zug >= 0) { o.y = boden; o.vy = 0; }
              o.vy += U * 26 * dt;
              o.y += o.vy * dt;
              if (o.y >= boden) { if (o.vy > U * 6) sackV += o.vy * 0.05; o.y = boden; o.vy = o.vy > U * 6 ? -o.vy * 0.2 : 0; }
              const steig = Math.atan2(linieY(o.x + 40, basis) - linieY(o.x - 40, basis), 80);
              o.r += (steig - o.r) * Math.min(1, dt * 12);
              dach = Math.min(dach, o.y - o.h);
            } else if (o.y < H + 400) { o.vy += U * 26 * dt; o.y += o.vy * dt; o.x += o.vx * dt; o.r += o.vr * dt; }
          }
          // Die Überschrift nimmt sich den Platz, der frei wird
          const links = h1.offsetLeft, weite = h1.offsetWidth;
          let s = misch(schmal ? 0.62 : 0.3, 1, stufe(frei, 0.15, 1));
          if (!schmal) { const kante = Math.min(W * 2, ...T.filter((o) => !o.weg).map((o) => o.x - o.w / 2)); s = Math.min(s, Math.max(0.2, (kante - links - 24) / weite)); }
          eng = eng ? eng + (s - eng) * (ruhig ? 1 : 1 - Math.exp(-dt * 5)) : s;
          s = eng;
          const yl = linieY(links, basis), yr = linieY(links + weite * s, basis);
          let fuss = schmal ? Math.min(yl, linieY(W / 2, basis)) : yl;
          if (schmal && last > 0) fuss = Math.min(fuss, dach - 8);
          dachY = dachY === null || ruhig || !schmal ? fuss : dachY + (fuss - dachY) * (1 - Math.exp(-dt * 11));
          const w = schmal ? 0 : Math.atan2(yr - yl, weite * s);
          h1.style.transformOrigin = `0 ${z.grund - h1.offsetTop}px`;
          h1.style.transform = `translateY(${(dachY - 3 - z.grund).toFixed(1)}px) rotate(${w.toFixed(4)}rad) scale(${s.toFixed(4)})`;
          seil(P);
          for (const o of T) {
            if (ruhig || (o.weg && o.y >= H + 400)) continue;
            c.save(); c.translate(o.x, o.y); c.rotate(o.r); c.scale(U, U); DING[o.n][2](); c.restore();
          }
          hinweis.classList.toggle('weg', last < 0.7 || zug >= 0);
        },
      };
    },

    /* ---------- Die Waage ---------- */
    waage() {
      let w = 0, v = 0, y0 = 0, karten = [], griff = null, schmal = false;
      ort.classList.add('waagt');
      for (const [i, s] of spannen.entries()) {
        s.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return; griff = { i, y: e.clientY, w }; s.setPointerCapture(e.pointerId); });
        s.addEventListener('pointermove', (e) => { if (griff) griff.ziel = klemme(griff.w + ((e.clientY - griff.y) / (W * 0.27)) * (griff.i ? 1 : -1), -0.3, 0.3); });
        for (const n of ['pointerup', 'pointercancel']) s.addEventListener(n, () => { griff = null; });
      }
      return {
        miss() {
          schmal = W < 760;
          y0 = parseFloat(getComputedStyle(ort).getPropertyValue('--balken')) / 100 * H;
          y0 = Math.max(y0, vorn + 12 + (ruhig ? 0 : (W / 2) * (schmal ? 0.24 : 0.17)));
          h1.style.marginTop = '0px';
          h1.style.marginTop = Math.max(0, y0 + 34 - h1.offsetTop) + 'px';
          karten = spannen.map((s) => ({ s, x: s.offsetLeft + h1.offsetLeft + s.offsetWidth / 2, oben: s.offsetTop + h1.offsetTop, w: 0, v: 0, y: null }));
          if (!w && !ruhig) w = schmal ? 0.24 : 0.17;
        },
        lauf(p, dt) {
          const ziel = griff && griff.ziel !== undefined ? griff.ziel : (schmal ? 0.24 : 0.17) * (1 - stufe(p, 0.12, 0.72));
          if (ruhig) w = 0; else for (let k = 0; k < 2; k++) { v += ((ziel - w) * (griff ? 160 : 34) - v * (griff ? 16 : 3.2)) * dt / 2; w += v * dt / 2; }
          const y = (x) => y0 + (x - W / 2) * Math.tan(w);
          const drueck = (x) => y(x) + Math.sin((x / W) * Math.PI) * 2;
          seil(Array.from({ length: 60 }, (_, i) => { const x = (i / 59) * (W + 20) - 10; return [x, drueck(x)]; }));
          // Der Ständer in der Mitte
          seil([[W / 2, y0], [W / 2, H + 10]], { dick: DICK() * 0.7 });
          c.fillStyle = LIME; c.beginPath(); c.arc(W / 2, y0, DICK() * 2.6, 0, 7); c.fill();
          c.fillStyle = NACHT; c.beginPath(); c.arc(W / 2, y0, DICK() * 1.1, 0, 7); c.fill();
          karten.forEach((k, i) => {
            const yk = drueck(k.x), neu = yk - y0, faden = k.oben - y0;
            const va = k.y === null ? 0 : (neu - k.y) / dt; k.y = neu;
            k.v += (-30 * k.w - 2.4 * k.v + klemme(va, -900, 900) * 0.0022 * (i ? -1 : 1)) * dt; k.w += k.v * dt;
            if (ruhig) k.w = 0;
            const mx = k.x, my = yk + faden;
            const px = mx - Math.sin(k.w) * faden, py = yk + Math.cos(k.w) * faden;
            seil([[mx, yk], [px, py + 14]], { dick: DICK() * 0.7 });
            k.s.style.transform = `translate(${(px - mx).toFixed(1)}px, ${(py - k.oben).toFixed(1)}px) rotate(${k.w.toFixed(4)}rad)`;
          });
        },
      };
    },

    /* ---------- Die Lupe ---------- */
    lupe() {
      let z, worte = [], R = 0;
      ort.classList.add('gemalt');
      return {
        miss() {
          z = zeile();
          worte = [];
          for (const b of z.buch) { const w = worte[b.wort] || (worte[b.wort] = { l: 1e9, r: 0 }); w.l = Math.min(w.l, b.x - b.w / 2); w.r = Math.max(w.r, b.x + b.w / 2); }
          worte = worte.filter(Boolean);
          R = klemme(z.gr * 0.98, 44, 150);
          if (!ruhig) hebung = Math.round(Math.max(-Math.max(H * 0.2, R * 1.1), Math.min(0, vorn + 8 - h1.offsetTop - H + 3 + z.grund)));
        },
        lauf(p, dt, t) {
          const q = stufe(p, 0.04, 0.86), grund = H - 2 + hebung;
          h1.style.transform = `translateY(${(H - 3 - z.grund + hebung).toFixed(1)}px)`;
          const xa = z.buch[0].x + R * 0.1, xb = W + R * 2.4;
          const x = misch(xa, xb, q), y = grund - z.gr * 0.34 + Math.sin(t * 1.1) * 3;
          // Noch nicht verstanden: Gekritzel
          c.strokeStyle = '#6b6c61'; c.lineWidth = Math.max(1.6, z.gr * 0.035); c.lineJoin = c.lineCap = 'round';
          c.save(); c.beginPath(); c.rect(x, 0, W, H); c.arc(x, y, R, 0, 7, true); c.clip('evenodd');
          worte.forEach((w, k) => {
            c.beginPath();
            for (let xx = w.l; xx <= w.r; xx += 2) { const s = (xx - w.l) / z.gr; const yy = grund - z.gr * (0.3 + 0.24 * Math.sin(s * 21 + k) * (0.6 + 0.4 * Math.sin(s * 5 + k * 2)) + 0.1 * Math.sin(s * 9.7)); const vor = xx + Math.cos(s * 21 + k) * z.gr * 0.09; if (xx === w.l) c.moveTo(vor, yy); else c.lineTo(vor, yy); }
            c.stroke();
          });
          c.restore();
          setzeSchrift(z);
          const text = () => { for (const b of z.buch) c.fillText(b.z, b.x, grund - DICK() / 2 - 1); };
          c.save(); c.beginPath(); c.rect(-10, 0, x - R * 0.6 + 10, H); c.clip(); text(); c.restore();
          // Unter dem Glas: größer und klar
          c.save(); c.beginPath(); c.arc(x, y, R, 0, 7); c.clip();
          c.fillStyle = '#11120d'; c.fillRect(x - R, y - R, 2 * R, 2 * R); c.fillStyle = LIME;
          c.translate(x, y); c.scale(1.22, 1.22); c.translate(-x, -y); text(); c.restore();
          // Schnur: unter dem Verstandenen entlang, dann rund um das Glas, wie beim Q
          const kreis = [], w0 = Math.PI * 0.72;
          for (let i = 0; i <= 90; i++) { const w = w0 + (i / 90) * Math.PI * 2; kreis.push([x + Math.cos(w) * R, y + Math.sin(w) * R]); }
          const an = kreis[0], P = [];
          for (let i = 0; i <= 40; i++) { const u = i / 40, xx = misch(-10, an[0], u); P.push([xx, misch(grund, an[1], stufe(u, 1 - Math.min(0.9, (R * 1.4) / Math.max(1, an[0] + 10)), 1))]); }
          seil(P); seil(kreis, { dick: DICK() * 1.9 });
          const st = [x + Math.cos(0.8) * R * 0.78, y + Math.sin(0.8) * R * 0.78], en = [x + Math.cos(0.8) * R * 1.42, y + Math.sin(0.8) * R * 1.42];
          c.strokeStyle = LIME; c.lineCap = 'butt'; c.lineWidth = R * 0.17; c.beginPath(); c.moveTo(...st); c.lineTo(...en); c.stroke();
        },
      };
    },

    /* ---------- 4 0 4 an der Schnur ----------
       Die Schnur hängt durch, die Zahlen hängen schief. Wer an einer zieht und loslässt, spannt alles gerade.
       Vier Schnurstücke zwischen fünf Punkten, an jedem inneren Punkt hängt an einem Faden eine Zahl.        */
    zahlen() {
      const NEIGUNG = [0.13, 0.08, -0.17], ZUGABE = [0.42, 0.1, 0.3, 0.18], ERDE = 2600, WEIT = 46;
      const knopf = ort.querySelector('.u-ziehen');
      let Z = [], EM = 0, faden = 0, y0 = 0, laengen = [], extra = [], m = 0, mv = 0, fest = false, griff = null, staub = [], warte = 1.8;
      // Von der Öse aus gesehen: Wo auf der Zahl liegt dieser Punkt?
      const drauf = (z, x, y) => { const dx = x - z.x, dy = y - z.y, k = Math.cos(-z.w), s = Math.sin(-z.w); return [dx * k - dy * s, dx * s + dy * k]; };
      const treffer = (x, y) => Z.find((z) => { const [a, b] = drauf(z, x, y); return a > z.links - 14 && a < z.links + z.breit + 14 && b > -faden - 14 && b < z.hoch + 14; });
      const xy = (e) => { const r = ort.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
      function spanne() {
        if (fest) return;
        fest = true;
        ort.classList.add('sitzt');
        const alle = [[-10, y0], ...Z.map((z) => [z.nx, z.ny]), [W + 10, y0]];
        for (let i = 0; i < 70; i++) { const u = Math.random() * 4, k = Math.min(3, Math.floor(u)), v = u - k; staube(misch(alle[k][0], alle[k + 1][0], v), misch(alle[k][1], alle[k + 1][1], v), -130); }
      }
      const staube = (x, y, hoch) => staub.push({ x, y, vx: LQ.zufall(-50, 50), vy: LQ.zufall(hoch, 30), t: LQ.zufall(0.5, 1.3), r: LQ.zufall(0.7, 1.9) });
      const lasse = () => {
        if (!griff) return;
        const g = griff; griff = null;
        if (g.weit > WEIT) { g.z.vy = Math.max(g.z.vy, -120); spanne(); }
      };
      // Antippen oder der Knopf: Die Zahl zieht sich selbst einmal nach unten
      const zupfe = (z) => { griff = { z, von: [z.x, z.y], zu: [0, 0], weit: 0, selbst: 0 }; };
      // Einladung: Alle paar Sekunden zupft es zweimal leicht an der Null. Eine Hand geht vor, und sobald alles sitzt, ist Schluss.
      function ladeEin(dt) {
        if (fest || (griff && !griff.leicht)) return;
        if (!griff) {
          if ((warte -= dt) > 0 || treffer(maus.x, maus.y)) return;
          const z = Z[1];
          griff = { z, von: [z.x, z.y], zu: [0, 0], weit: 0, leicht: true, frei: true, t: 0 };
          warte = 5;
        }
        const g = griff, t = g.t += dt, zug = [[0, 0.4, 0.75], [0.74, 1.2, 1]].find(([von, bis]) => t >= von && t < bis);
        if (zug) { g.frei = false; g.zu = [0, 34 * zug[2] * stufe(t, zug[0], zug[0] + (zug[1] - zug[0]) * 0.8)]; return; }
        if (!g.frei) { g.frei = true; for (let i = 0; i < 9; i++) staube(g.z.nx + LQ.zufall(-1, 1) * EM * 0.3, g.z.ny, -20); }
        if (t > 1.2) griff = null;
      }
      canvas.addEventListener('pointerdown', (e) => {
        const p = xy(e), z = treffer(...p);
        if (!z || ruhig || e.button) return;
        griff = { z, von: [z.x, z.y], ab: p, zu: [0, 0], weit: 0, max: 0 };
        canvas.setPointerCapture(e.pointerId);
      });
      canvas.addEventListener('pointermove', (e) => {
        const p = xy(e);
        if (griff && griff.ab) { griff.zu = [p[0] - griff.ab[0], p[1] - griff.ab[1]]; griff.weit = Math.hypot(...griff.zu); griff.max = Math.max(griff.max, griff.weit); }
        canvas.style.cursor = ruhig ? '' : griff && !griff.leicht ? 'grabbing' : treffer(...p) ? 'grab' : '';
      });
      canvas.addEventListener('pointerup', () => { if (griff && griff.ab && griff.max < 8) zupfe(griff.z); else if (griff && griff.ab) lasse(); });
      canvas.addEventListener('pointercancel', () => { if (griff && griff.ab) griff = null; });
      // Am Handy: Auf einer Zahl zieht der Finger, daneben scrollt er
      canvas.addEventListener('touchstart', (e) => { const t = e.touches[0], r = ort.getBoundingClientRect(); if (!ruhig && treffer(t.clientX - r.left, t.clientY - r.top)) e.preventDefault(); }, { passive: false });
      if (knopf) knopf.addEventListener('click', () => { if (!griff || griff.leicht) zupfe(Z[1]); });

      // Wo hängt man eine Zahl auf? An ihrer höchsten Stelle.
      function oese(zeichen) {
        const l = document.createElement('canvas'), g = l.getContext('2d', { willReadFrequently: true });
        l.width = l.height = 200;
        g.font = '700 200px Outfit, sans-serif'; g.textBaseline = 'alphabetic';
        g.fillText(zeichen, 20, 180);
        const b = g.getImageData(0, 0, 200, 200).data, zeile = (y) => { let a = -1, e = -1; for (let x = 0; x < 200; x++) if (b[(y * 200 + x) * 4 + 3] > 120) { if (a < 0) a = x; e = x; } return a < 0 ? null : [a, e]; };
        let oben = 0, unten = 199, li = 200, re = 0;
        while (oben < 199 && !zeile(oben)) oben++;
        while (unten > oben && !zeile(unten)) unten--;
        for (let y = oben; y <= unten; y++) { const q = zeile(y); if (q) { li = Math.min(li, q[0]); re = Math.max(re, q[1]); } }
        const q = zeile(oben + 10) || [li, re], x = (q[0] + q[1]) / 2;
        return { x: (x - 20) / 200, y: (oben + 11 - 180) / 200, links: (li - x) / 200, breit: (re - li) / 200, hoch: (unten - oben - 11) / 200 };
      }

      function stelle() { // Ruhelage ohne Einschwingen
        const k = fest || ruhig;
        m = k ? 1 : 0; mv = 0; griff = null; staub = [];
        for (const z of Z) { z.nx = z.ax = z.mitte; z.ny = z.ay = y0 + (k ? 0 : EM * 0.12); z.x = z.mitte; z.y = z.ny + faden; z.vx = z.vy = z.nvx = z.nvy = 0; z.w = k ? 0 : z.neigung; z.wv = 0; }
        if (!k) for (let i = 0; i < 400; i++) takt(1 / 240);
      }

      function takt(h) {
        // Beim Loslassen strafft sich die Schnur und federt kurz nach
        mv += (((fest || ruhig ? 1 : 0) - m) * 420 - mv * 26) * h; m += mv * h;
        const g = griff && !griff.frei ? griff : null;
        let ziel = null;
        if (g) {
          const zug = Math.hypot(...g.zu) || 1, k = (Math.min(EM * 0.5, 130) * (1 - Math.exp(-zug / 150))) / zug;
          ziel = [g.von[0] + g.zu[0] * k * 0.5, g.von[1] + g.zu[1] * k];
        }
        for (const z of Z) {
          z.ox = z.x; z.oy = z.y; z.onx = z.nx; z.ony = z.ny;
          z.vy += ERDE * h; z.nvy += ERDE * 0.3 * h;
          const b = Math.exp(-h * 2.1), bn = Math.exp(-h * 5);
          z.vx *= b; z.vy *= b; z.nvx *= bn; z.nvy *= bn;
          z.x += z.vx * h; z.y += z.vy * h; z.nx += z.nvx * h; z.ny += z.nvy * h;
          if (g && g.z === z) { z.x = misch(z.ox, ziel[0], 0.16); z.y = misch(z.oy, ziel[1], 0.16); }
        }
        for (let r = 0; r < 26; r++) {
          // Fäden: Zahl schwer, Knoten leicht
          for (const z of Z) { const dx = z.x - z.nx, dy = z.y - z.ny, l = Math.hypot(dx, dy) || 1; if (l > faden) { const q = (l - faden) / l, s = g && g.z === z ? 0 : 0.14; z.x -= dx * q * s; z.y -= dy * q * s; z.nx += dx * q * (1 - s); z.ny += dy * q * (1 - s); } }
          for (let i = 0; i < 4; i++) {
            const a = Z[i - 1], b = Z[i], ax = a ? a.nx : -10, ay = a ? a.ny : y0, bx = b ? b.nx : W + 10, by = b ? b.ny : y0;
            const soll = laengen[i] + extra[i] * (1 - m), dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy) || 1;
            if (l <= soll) continue;
            const q = (l - soll) / l / (a && b ? 2 : 1);
            if (a) { a.nx += dx * q; a.ny += dy * q; }
            if (b) { b.nx -= dx * q; b.ny -= dy * q; }
          }
          // Die Zahlen schieben sich an, statt sich zu durchdringen
          for (let i = 0; i < 2; i++) { const a = Z[i], b = Z[i + 1], nah = (a.links + a.breit - b.links) + EM * 0.03 - (b.x - a.x); if (nah > 0 && Math.abs(a.y - b.y) < a.hoch) { const s = g && g.z === a ? 0 : g && g.z === b ? 1 : 0.5; a.x -= nah * s; b.x += nah * (1 - s); } }
        }
        for (const z of Z) { z.ny = Math.max(z.ny, y0 - 6); z.y = Math.max(z.y, z.ny + faden * 0.45); } // Nichts fliegt über die Schnur
        for (const z of Z) {
          const vx = (z.x - z.ox) / h, vy = (z.y - z.oy) / h, stoss = klemme((vx - z.vx) / h, -9000, 9000);
          z.vx = klemme(vx, -2400, 2400); z.vy = klemme(vy, -EM * 2.2, 2400);
          z.nvx = klemme((z.nx - z.onx) / h, -2400, 2400); z.nvy = klemme((z.ny - z.ony) / h, -EM * 3, 2400);
          z.wv += ((z.neigung * (1 - m) - z.w) * 62 - z.wv * 2.6 + (stoss / EM) * 0.35) * h;
          z.w = klemme(z.w + z.wv * h, -0.7, 0.7);
        }
      }

      return {
        miss() {
          const kopf = document.querySelector('.kopf'), oben = Math.max(kopf ? kopf.offsetHeight : 0, 40), unten = knopf && knopf.offsetTop < h1.offsetTop ? knopf.offsetTop : h1.offsetTop, platz = Math.max(120, unten - oben);
          const O = ['4', '0', '4'].map(oese), luecke = 0.12;
          const weite = O.reduce((s, o) => s + o.breit, 0) + luecke * 2;
          const hoch = Math.max(...O.map((o) => o.hoch));
          EM = Math.min((W - Math.max(64, W * 0.1)) / weite, (platz * 0.6) / hoch);
          faden = klemme(platz * 0.09, 16, 60);
          y0 = oben + platz * 0.07 + Math.max(0, platz * 0.71 - faden - hoch * EM) * 0.35; // Bleibt am Handy viel Platz, hängt alles etwas tiefer
          let x = W / 2 - (weite * EM) / 2;
          Z = O.map((o, i) => { const mitte = x - o.links * EM; x += (o.breit + luecke) * EM; return { zeichen: '404'[i], mitte, links: o.links * EM, breit: o.breit * EM, hoch: o.hoch * EM, ox0: o.x * EM, oy0: o.y * EM, neigung: NEIGUNG[i] }; });
          const p = [-10, ...Z.map((z) => z.mitte), W + 10], D = W + 20, sack = platz * 0.13;
          laengen = [0, 1, 2, 3].map((i) => (p[i + 1] - p[i]) * 1.0004);
          extra = ZUGABE.map((q) => q * D * 2.6 * (sack / D) ** 2 + 0.2);
          ort.classList.toggle('sitzt', fest || ruhig);
          stelle();
        },
        lauf(p, dt) {
          if (!ruhig) {
            ladeEin(dt);
            const g = griff;
            if (g && !g.ab && !g.leicht) { g.selbst += dt; const q = klemme(g.selbst / 0.34); g.zu = [0, 150 * q * (2 - q)]; g.weit = g.zu[1]; if (q === 1) lasse(); }
            const n = Math.max(1, Math.round(dt * 240));
            for (let i = 0; i < n; i++) takt(dt / n);
          }
          // Schnur: Stücke unter Zug sind fast gerade, lose hängen sie leicht durch
          const P = [[-10, y0], ...Z.map((z) => [z.nx, z.ny]), [W + 10, y0]], L = [];
          for (let i = 0; i < 4; i++) {
            const [a, b] = [P[i], P[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), soll = laengen[i] + extra[i] * (1 - m), lose = Math.sqrt(Math.max(0, soll - l) * l * 0.375) + l * 0.012 * (1 - klemme(m));
            for (let k = i ? 1 : 0; k <= 16; k++) { const u = k / 16; L.push([misch(a[0], b[0], u), misch(a[1], b[1], u) + 4 * lose * u * (1 - u)]); }
          }
          for (const z of Z) seil([[z.nx, z.ny], [z.x, z.y]], { dick: DICK() * 0.8 });
          seil(L, { dick: DICK() * 1.2 });
          const hell = klemme(m), ton = `rgb(${misch(234, 204, hell) | 0},${misch(234, 255, hell) | 0},${misch(234, 0, hell) | 0})`;
          c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.font = `700 ${EM}px Outfit, sans-serif`;
          for (const z of Z) {
            c.save(); c.translate(z.x, z.y); c.rotate(z.w);
            c.fillStyle = ton; c.fillText(z.zeichen, -z.ox0, -z.oy0);
            c.fillStyle = NACHT; c.beginPath(); c.arc(0, 0, klemme(EM * 0.022, 4, 9), 0, 7); c.fill();
            c.restore();
            // Der Faden geht durch die Öse, oben sitzt ein Knoten
            seil([[misch(z.nx, z.x, 0.6), misch(z.ny, z.y, 0.6)], [z.x, z.y]], { dick: DICK() * 0.8 });
            c.fillStyle = LIME;
            for (const [x, y, r] of [[z.nx, z.ny, 1.5], [z.x, z.y, 0.9]]) { c.beginPath(); c.arc(x, y, DICK() * r, 0, 7); c.fill(); }
          }
          staub = staub.filter((s) => (s.t -= dt) > 0);
          c.fillStyle = LIME;
          for (const s of staub) { s.vy += 260 * dt; s.x += s.vx * dt; s.y += s.vy * dt; c.globalAlpha = klemme(s.t * 1.6); c.beginPath(); c.arc(s.x, s.y, s.r, 0, 7); c.fill(); }
          c.globalAlpha = 1;
        },
      };
    },
  };

  function miss() {
    const r = ort.getBoundingClientRect();
    if (!r.width || !S) return;
    W = r.width; H = r.height;
    d = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(W * d); canvas.height = Math.round(H * d);
    const v = ort.querySelector('.u-vorspann');
    vorn = v ? v.offsetTop + v.offsetHeight : 0;
    // Die Linie unter der Überschrift bleibt stehen, wo sie ist. Der nächste Abschnitt rückt bis zu ihr hoch.
    hebung = 0;
    S.miss();
    const danach = held.nextElementSibling; // auf der 404-Seite folgt nichts mehr
    if (danach) danach.style.marginTop = hebung ? hebung.toFixed(1) + 'px' : '';
  }
  const los = () => {
    S = ARTEN[held.dataset.buehne]();
    miss();
    let b0 = W, h0 = H;
    new ResizeObserver(() => { if (Math.abs(ort.clientWidth - b0) < 1 && Math.abs(ort.clientHeight - h0) < 1) return; b0 = ort.clientWidth; h0 = ort.clientHeight; miss(); }).observe(ort);
    LQ.akt(held, (p, dt, t) => {
      c.setTransform(d, 0, 0, d, 0, 0);
      c.clearRect(0, 0, W, H);
      S.lauf(ruhig ? 1 : p, dt, t);
      maus.vx *= 0.8; maus.vy *= 0.8;
    }, ort);
    flach.addEventListener('change', () => { ruhig = LQ.ruhig.matches || flach.matches; miss(); LQ.neuMessen(); });
    ort.classList.add('spielt');
    LQ.neuMessen();
  };
  const schrift = document.fonts ? Promise.race([document.fonts.load('600 80px Outfit', 'Klarheit'), new Promise((r) => setTimeout(r, 1500))]) : Promise.resolve();
  schrift.then(los, los).catch((e) => { console.error('Bühne', e); ort.classList.remove('gemalt'); });
})();

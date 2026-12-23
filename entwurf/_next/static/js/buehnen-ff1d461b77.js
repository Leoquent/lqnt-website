/* buehnen.js
   Der Einstieg jeder Unterseite: Die Schnur tut, wovon die Überschrift spricht.
   knaeuel  Gebrüder Ross   Ein wirres Knäuel zieht sich glatt, die Buchstaben sortieren sich: Klarheit.
   platz    Rümpelross      Zu viel Zeug drückt die Schnur durch und die Überschrift in die Ecke. Weg damit.
   waage    Andreas Moll    Bewährtes und Klareres kommen ins Gleichgewicht.
   lupe     SEO, KI-Suche   Die Schnur legt sich zur Lupe, wie das Q im Logo, und macht Gekritzel lesbar.
   riss     Fehlerseite     Die Schnur ist gerissen und lässt sich wieder verbinden.
   Alles hängt am Scrollen und läuft rückwärts genauso.                                                     */
(function () {
  'use strict';
  const LQ = window.LQ;
  const { klemme, stufe, misch } = LQ;
  const LIME = '#ccff00', NACHT = '#050505';
  const held = document.querySelector('.u-held');
  if (!held) return;
  const ort = held.firstElementChild, canvas = ort.querySelector('canvas'), c = canvas.getContext('2d');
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
        lauf(p, dt) {
          const n = T.length;
          if (p < 0.02 && p0 >= 0.02) for (const o of T) o.hand = false; // ganz oben fängt es von vorn an
          p0 = p;
          T.forEach((o, i) => {
            const soll = ruhig || o.hand || p > 0.07 + ((n - 1 - i) / n) * 0.66;
            if (soll && !o.weg) wirf(o);
            if (!soll && o.weg) { o.weg = false; o.x = o.x0; o.vx = 0; o.r = 0; o.vr = 0; o.y = Math.min(o.y, -10 - i * 14); o.vy = 0; }
          });
          last = lebt() / n;
          sackV += ((last * H * 0.115 - sack) * 130 - sackV * 9) * dt;
          sack += sackV * dt;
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
              if (o.y === -1) o.y = boden;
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
          hinweis.classList.toggle('weg', last < 0.7);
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

    /* ---------- Gerissen ---------- */
    riss() {
      const N = 26;
      let A = [], ganz = false, L = 0, griff = null, y0 = 0, nagel = [0, 0], halb = 0;
      const satz = ort.querySelector('.u-ganz');
      const enden = () => [A[0][N - 1], A[1][N - 1]];
      const naechstes = (x, y) => { let b = null, m = 70; for (const s of A) for (let i = 4; i < N; i++) { const q = Math.hypot(s[i].x - x, s[i].y - y) - (i === N - 1 ? 30 : 0); if (q < m) { m = q; b = s[i]; } } return b; };
      const xy = (e) => { const r = ort.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
      canvas.addEventListener('pointerdown', (e) => { const g = naechstes(...xy(e)); if (!g) return; griff = { k: g, seite: A[0].includes(g) ? 0 : 1, xy: xy(e) }; canvas.setPointerCapture(e.pointerId); e.preventDefault(); });
      canvas.addEventListener('pointermove', (e) => { if (griff) griff.xy = xy(e); canvas.style.cursor = griff ? 'grabbing' : naechstes(...xy(e)) ? 'grab' : ''; });
      for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, () => { griff = null; });
      return {
        miss() { y0 = H * 0.1 + 70; halb = Math.min(W * 0.17, H * 0.25); nagel = [W / 2 - halb, W / 2 + halb]; L = klemme(Math.max(halb * 1.12, 120), 50, Math.max(50, h1.offsetTop - y0 - 22)) / (N - 1);
          halb = Math.min(halb, (L * (N - 1)) / 1.12); nagel = [W / 2 - halb, W / 2 + halb]; ganz = false; ort.classList.remove('ganz'); A = [0, 1].map((s) => Array.from({ length: N }, (_, i) => { const x = nagel[s] + (s ? -1 : 1) * i * L * 0.35, y = y0 + i * L * 0.94; return { x, y, ax: x, ay: y }; })); },
        lauf(p, dt) {
          const h = 1 / 120, zahl = ruhig ? 4 : klemme(Math.round(dt / h), 1, 5);
          for (let z = 0; z < zahl; z++) {
            for (const s of A) for (let i = 1; i < N; i++) { const k = s[i], x = k.x, y = k.y; k.x += (k.x - k.ax) * 0.99; k.y += (k.y - k.ay) * 0.992 + 1500 * h * h; k.ax = x; k.ay = y; }
            if (griff) { griff.k.x += (griff.xy[0] - griff.k.x) * 0.5; griff.k.y += (griff.xy[1] - griff.k.y) * 0.5; }
            if (griff && !ganz) { // Das andere Ende kommt entgegen, sonst reicht keine der beiden Hälften
              const e = enden(), a = e[griff.seite], b = e[1 - griff.seite], g = Math.hypot(a.x - b.x, a.y - b.y) || 1;
              const zug = 9000 * h * h * klemme(1.25 - g / (halb * 2), 0, 1);
              b.x += ((a.x - b.x) / g) * zug; b.y += ((a.y - b.y) / g) * zug;
            }
            for (let r = 0; r < 22; r++) {
              A.forEach((s, n) => { s[0].x = nagel[n]; s[0].y = y0; for (let i = 1; i < N; i++) { const a = s[i - 1], b = s[i], dx = b.x - a.x, dy = b.y - a.y, g = Math.hypot(dx, dy) || 1, q = (g - L) / g / 2; if (i > 1) { a.x += dx * q; a.y += dy * q; b.x -= dx * q; b.y -= dy * q; } else { b.x -= dx * q * 2; b.y -= dy * q * 2; } } });
              if (ganz) { const [a, b] = enden(), x = (a.x + b.x) / 2, y = (a.y + b.y) / 2; a.x = b.x = x; a.y = b.y = y; }
            }
            const [a, b] = enden();
            if (!ganz && griff && Math.hypot(a.x - b.x, a.y - b.y) < 60) { ganz = true; ort.classList.add('ganz'); if (satz) satz.textContent = 'Hält wieder. Und jetzt weiter:'; }
          }
          if (ganz) L += ((halb / (N - 1)) * 1.03 - L) * Math.min(1, dt * 3);
          A.forEach((s, n) => {
            const rand = n ? W + 10 : -10;
            const zu = Array.from({ length: 16 }, (_, i) => { const u = i / 15; return [misch(rand, nagel[n], u), y0 + Math.sin(u * Math.PI) * 10]; });
            seil([...zu, ...s.map((k) => [k.x, k.y])], { dick: DICK() * 1.3 });
            c.fillStyle = '#eaeaea'; c.beginPath(); c.arc(nagel[n], y0, DICK() * 1.9, 0, 7); c.fill();
          });
          const [a, b] = enden();
          if (ganz) { c.fillStyle = LIME; c.beginPath(); c.arc(a.x, a.y, 9, 0, 7); c.fill(); }
          else [[a, A[0][N - 2]], [b, A[1][N - 2]]].forEach(([e, v]) => { const w = Math.atan2(e.y - v.y, e.x - v.x); c.strokeStyle = LIME; c.lineWidth = 1.5; for (const f of [-0.6, -0.25, 0.1, 0.45, 0.7]) { c.beginPath(); c.moveTo(e.x, e.y); c.quadraticCurveTo(e.x + Math.cos(w) * 9, e.y + Math.sin(w) * 9, e.x + Math.cos(w + f) * 20, e.y + Math.sin(w + f) * 20); c.stroke(); } });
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

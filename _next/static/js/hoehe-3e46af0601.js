/* hoehe.js
   Warum ich das mache: Eine Schnur liegt über zwei Namen. Beim Scrollen läuft eine Welle durch die Schnur,
   von den Großen hinüber zum eigenen Betrieb, und hebt dort Buchstabe für Buchstabe an.
   Am Ende ist die Schnur straff, und beide Namen sind gleich groß.                                          */
(function () {
  'use strict';
  const LQ = window.LQ;
  const { klemme, misch, stufe } = LQ;

  const KAPPE = 0.7;            // Großbuchstabe im Verhältnis zur Schriftgröße
  const KLEIN = 0.2;            // so klein fängt der eigene Betrieb an
  const LUECKE = 0.34;          // zwischen den Namen, in Geviert
  const UMWEG = 1.1;            // so weit läuft die Welle neben dem Bild, wenn die Namen untereinander stehen
  const FRONT = 3;              // Länge der Welle, in Geviert
  const OBEN = 60, UNTEN = 160; // so weit ragt die Leinwand für den Staub über das Feld hinaus
  const KNOTEN = 90;            // Stützstellen der Schnur je Zeile
  const TON = 5;                // Schwingungen pro Sekunde
  const ENDE = 0.8;             // hier ist die Welle durch, und die Schnur spannt sich
  const GRUND = 0.82;           // Oberkante der Zeile bis zur Grundlinie, bei einer Zeilenhöhe von .92
  const GRAU = [109, 110, 101], HELL = [243, 243, 236], LIME = [204, 255, 0];

  /* Der Hang der Welle, von unten (0) nach oben (1). Er ist im Bild eine weiche S-Kurve. Weil kleine Buchstaben
     wenig Platz brauchen, liegen unten mehr davon auf demselben Stück Schnur. Das rechnet diese Tabelle um. */
  const hang = (() => {
    const n = 240, weg = [0], h = (x) => KLEIN + (1 - KLEIN) * stufe(x, 0, 1);
    for (let i = 0; i < n; i++) weg.push(weg[i] + 1 / h((i + 0.5) / n));
    const tafel = new Float32Array(n + 1);
    for (let i = 0, j = 0; i <= n; i++) {
      while (j < n - 1 && weg[j + 1] < (i / n) * weg[n]) j++;
      tafel[i] = h((j + ((i / n) * weg[n] - weg[j]) / (weg[j + 1] - weg[j])) / n);
    }
    return (a) => { const x = klemme(a) * n, i = Math.min(n - 1, Math.floor(x)); return tafel[i] + (tafel[i + 1] - tafel[i]) * (x - i); };
  })();

  LQ.teile.Hoehe = function () {
    const bahn = document.getElementById('ms-bahn');
    const feld = bahn.querySelector('.ms-hoehe');
    const [gross, klein] = feld.querySelectorAll('span');
    const leinwand = feld.querySelector('canvas');
    const c = leinwand.getContext('2d');
    let W = 0, H = 0, rand = 0, d = 1;
    let zeilen = [], buchstaben = [], la = 0, lb = 0;
    let u, v, soll, still = 0, front = 0, laenge = FRONT, luecke = LUECKE, war = -1;
    const staub = [];

    /* Den Namen in Buchstaben zerlegen. Die Abstände kommen aus dem ganzen Wort, damit die Schrift sauber läuft. */
    const zerlege = (el, name, eigen) => {
      el.textContent = name;
      const text = el.firstChild, r = document.createRange(), links = el.getBoundingClientRect().left;
      const liste = [...name].map((z, i) => {
        r.setStart(text, i); r.setEnd(text, i + 1);
        const q = r.getBoundingClientRect();
        return { z, e: (q.left - links) / 100, b: q.width / 100, eigen };
      }).filter((x) => x.z.trim());
      const breit = el.offsetWidth / 100;
      el.replaceChildren(...liste.map((x) => { x.el = document.createElement('i'); x.el.textContent = x.z; return x.el; }));
      buchstaben.push(...liste);
      return breit;
    };

    const miss = () => {
      W = feld.clientWidth; H = feld.clientHeight;
      if (!W) return;
      rand = parseFloat(getComputedStyle(bahn.querySelector('h2')).paddingLeft);
      buchstaben = [];
      la = zerlege(gross, 'Die Großen', false);
      const nutz = W - 2 * rand;
      lb = zerlege(klein, LQ.betrieb || klein.dataset.name, true);
      if (lb > 14 || nutz / lb < 40) { buchstaben = buchstaben.filter((x) => !x.eigen); lb = zerlege(klein, klein.dataset.name, true); } // Sehr lange Namen würden beide zu klein machen
      const kappe = KAPPE + (buchstaben.some((b) => b.eigen && /[ÄÖÜ]/.test(b.z)) ? 0.19 : 0); // Punkte über Großbuchstaben brauchen Platz unter der Schnur
      const eine = nutz / (la + LUECKE + lb), zwei = Math.min((nutz / Math.max(la, lb)) * 0.84, H * 0.36);
      zeilen = [];
      luecke = LUECKE;
      if (zwei > eine * 1.15) { // Meist steht jeder Name in seiner Zeile. Die Schnur läuft rechts hinaus und darunter wieder herein.
        luecke = UMWEG;
        const gleich = zwei, abstand = gleich * (kappe + 0.74), darunter = gleich * (kappe + 0.44); // so viel braucht die untere Zeile samt Schnur
        const anfang = Math.min(nutz / la, (H * 0.94 - darunter) / KAPPE);
        const block = Math.max(anfang * KAPPE + darunter, gleich * KAPPE + abstand), oben = (H - block) * 0.5;
        zeilen.push(
          { ab: 0, bis: la, richtung: 1, g: [anfang, gleich], grund: [oben + anfang * KAPPE, oben + block - abstand] },
          { ab: la + luecke, bis: la + luecke + lb, richtung: -1, g: [gleich, gleich], grund: [oben + block, oben + block] },
        );
      } else {
        zeilen.push({ ab: 0, bis: la + luecke + lb, richtung: 1, g: null, grund: [H * 0.78, H * 0.7] });
      }
      zeilen.forEach((z, i) => { z.kappe = i === zeilen.length - 1 ? kappe : KAPPE; });
      for (const b of buchstaben) {
        b.zeile = b.eigen ? zeilen.length - 1 : 0;
        if (b.eigen) b.e = zeilen.length > 1 ? la + luecke + (lb - b.e - b.b) : la + luecke + b.e; // in der zweiten Zeile zählt der Weg von rechts
        b.m = b.e + b.b / 2;
      }
      const n = zeilen.length * KNOTEN;
      u = new Float32Array(n); v = new Float32Array(n); soll = new Float32Array(n);
      d = Math.min(window.devicePixelRatio || 1, 2);
      leinwand.width = Math.round(W * d); leinwand.height = Math.round((H + OBEN + UNTEN) * d);
      staub.length = 0;
      war = -1; still = 0;
    };

    /* Wie hoch die Schnur an der Stelle e des Weges liegt, im Verhältnis zur vollen Größe */
    const hoch = (e) => {
      const kamm = Math.exp(-Math.pow((e - front + FRONT * 0.5) / (FRONT * 0.3), 2)) * 0.1 * klemme((front - la - 1) / 1.5) * klemme((la + luecke + lb + FRONT * 0.6 - front) / 1.2);
      return hang((front - e) / laenge + 0.5) + kamm;
    };

    /* Aus der Welle folgt alles andere: Wo die Buchstaben stehen und wo die Schnur verläuft */
    const richte = (p) => {
      const ganz = la + luecke + lb, q = klemme(p / ENDE);
      const nutz = W - 2 * rand, S = 160, letzte = zeilen[zeilen.length - 1], w = stufe(q, 0, 1);
      const hinaus = letzte.g ? (W - rand) / letzte.g[1] - lb : rand / (nutz / ganz); // am Ende ist die Welle aus dem Bild
      laenge = misch(FRONT * 0.5, FRONT, klemme(q * 5)); // am Anfang kürzer, damit die Großen ganz oben stehen und der Betrieb ganz unten
      front = misch(la + (zeilen.length > 1 ? 0.95 : 0.5), ganz + hinaus + FRONT * 0.6, q);
      zeilen.forEach((z, nr) => {
        const lang = z.bis - z.ab, de = lang / S;
        let summe = 0;
        const weg = [0];
        for (let i = 0; i < S; i++) weg.push(summe += hoch(z.ab + (i + 0.5) * de) * de);
        z.mass = z.g ? misch(z.g[0], z.g[1], w) : Math.min(nutz / summe, (H * 0.62) / z.kappe);
        z.boden = misch(z.grund[0], z.grund[1], w);
        z.luft = zeilen.length > 1 ? klemme(z.mass * 0.17, 11, 26) : klemme(z.mass * 0.075, 6, 14);
        const x0 = z.richtung > 0 ? rand : W - rand;
        z.x = (e) => { // Stelle auf dem Weg → Stelle im Bild
          const i = klemme((e - z.ab) / de, 0, S), k = Math.min(S - 1, Math.floor(i));
          return x0 + z.richtung * z.mass * (weg[k] + (weg[k + 1] - weg[k]) * (i - k) + (e < z.ab ? (e - z.ab) * hoch(z.ab) : e > z.bis ? (e - z.bis) * hoch(z.bis) : 0));
        };
        // Schnur an jeder Stützstelle: rückwärts nachsehen, welche Stelle des Weges dort liegt
        let e = z.ab - 40;
        for (let j = 0; j < KNOTEN; j++) {
          const xj = (j / (KNOTEN - 1)) * (W + 40) - 20, ziel = z.richtung > 0 ? xj : W - xj;
          let unten = e, oben = z.bis + 40;
          for (let t = 0; t < 18; t++) { const m = (unten + oben) / 2; if ((z.x(m) - ziel) * z.richtung < 0) unten = m; else oben = m; }
          e = unten;
          const y = z.boden - z.mass * hoch(e) * z.kappe - z.luft, k = nr * KNOTEN + j;
          if (war >= 0 && k && k < u.length - 1) u[k] -= klemme(y - soll[k], -40, 40) * 0.5; // die Schnur ist träge und kommt etwas später nach
          soll[k] = y;
        }
      });
    };

    const xVon = (k) => { const j = k % KNOTEN, x = (j / (KNOTEN - 1)) * (W + 40) - 20; return zeilen[Math.floor(k / KNOTEN)].richtung > 0 ? x : W - x; };
    const bei = (nr, x) => { // Höhe der schwingenden Schnur an einer Stelle im Bild
      const s = klemme(((zeilen[nr].richtung > 0 ? x : W - x) + 20) / (W + 40)) * (KNOTEN - 1), j = Math.min(KNOTEN - 2, Math.floor(s)), k = nr * KNOTEN + j;
      return misch(soll[k] + u[k], soll[k + 1] + u[k + 1], s - j);
    };

    const schwinge = (dt) => {
      const n = u.length, tempo = 2 * n * TON, schritte = Math.ceil(dt * tempo * 1.15), h = dt / schritte, feder = tempo * tempo;
      for (let s = 0; s < schritte; s++) {
        for (let i = 1; i < n - 1; i++) v[i] += (feder * (u[i - 1] - 2 * u[i] + u[i + 1]) + 30 * (v[i - 1] - 2 * v[i] + v[i + 1]) - 5.5 * v[i]) * h;
        for (let i = 1; i < n - 1; i++) u[i] += v[i] * h;
      }
      let unruhe = 0;
      for (let i = 0; i < n; i++) unruhe = Math.max(unruhe, Math.abs(u[i]), Math.abs(v[i]) / 60);
      return unruhe;
    };
    const zupfe = (nr, x, kraft) => {
      const m = nr * KNOTEN + klemme(((zeilen[nr].richtung > 0 ? x : W - x) + 20) / (W + 40)) * (KNOTEN - 1);
      for (let i = 1; i < u.length - 1; i++) v[i] += kraft * Math.exp(-Math.pow((i - m) / 5, 2));
      still = 0;
    };

    /* Staub läuft auf der Schnur mit der Welle mit und rieselt dort herunter, wo die Buchstaben wachsen */
    const zufall = (a, b) => a + Math.random() * (b - a);
    const knotenVon = (e) => { const nr = zeilen.length > 1 && e > la + luecke / 2 ? 1 : 0, z = zeilen[nr], x = z.x(e); return nr * KNOTEN + klemme(((z.richtung > 0 ? x : W - x) + 20) / (W + 40)) * (KNOTEN - 1); };
    const streue = (menge, sinn) => {
      const vorn = knotenVon(front - FRONT * 0.15);
      for (let i = 0; i < menge && staub.length < 900; i++) {
        const weit = zufall(4, KNOTEN * 0.55);
        staub.push({ k: sinn > 0 ? vorn - weit : vorn + zufall(-6, 12), ziel: sinn > 0 ? vorn + zufall(-5, 7) : vorn - weit, t: sinn * zufall(45, 130), a: zufall(-5, 3), l: 0, d: zufall(0.7, 1.5), g: Math.random() < 0.8, r: zufall(1, W < 700 ? 2 : 3.2) });
      }
    };
    const wolke = (menge) => {
      for (let i = 0; i < menge && staub.length < 900; i++) {
        const k = zufall(0, u.length - 1.01), nr = Math.floor(k / KNOTEN), x = xVon(k);
        staub.push({ frei: true, x, y: bei(nr, x), vx: zufall(-40, 40), vy: zufall(-190, 60), l: 0, d: zufall(0.6, 1.5), g: Math.random() < 0.8, r: zufall(1, W < 700 ? 2 : 3.2) });
      }
    };

    const male = (dt) => {
      c.setTransform(d, 0, 0, d, 0, OBEN * d);
      c.clearRect(0, -OBEN, W, H + OBEN + UNTEN);
      for (let i = staub.length - 1; i >= 0; i--) {
        const s = staub[i];
        s.l += dt / s.d;
        if (s.l >= 1) { staub.splice(i, 1); continue; }
        if (!s.frei) {
          s.k += s.t * dt;
          s.a += zufall(-26, 22) * dt;
          const nr = Math.floor(s.k / KNOTEN);
          if (s.k < 0 || nr >= zeilen.length) { staub.splice(i, 1); continue; }
          s.x = xVon(s.k); s.y = bei(nr, s.x) + s.a;
          if ((s.k - s.ziel) * s.t > 0) { s.frei = true; s.vx = zufall(10, 90) * Math.sign(s.t) * zeilen[nr].richtung; s.vy = zufall(-70, 20); }
        } else {
          s.vy += 380 * dt; s.vx *= 1 - 1.6 * dt;
          s.x += s.vx * dt; s.y += s.vy * dt;
        }
        c.globalAlpha = Math.min(1, (1 - s.l) * 1.6);
        c.fillStyle = s.g ? '#cf0' : '#f3f3ec';
        c.fillRect(s.x, s.y, s.r, s.r);
      }
      c.globalAlpha = 1;
      c.strokeStyle = '#cf0';
      c.lineWidth = 3;
      c.lineJoin = 'round';
      zeilen.forEach((z, nr) => {
        c.beginPath();
        for (let j = 0, vx = 0, vy = 0; j < KNOTEN; j++) { // durch die Mitten gezogen, damit nirgends eine Ecke steht
          const k = nr * KNOTEN + j, x = xVon(k), y = soll[k] + u[k];
          if (j) c.quadraticCurveTo(vx, vy, (vx + x) / 2, (vy + y) / 2); else c.moveTo(x, y);
          vx = x; vy = y;
        }
        c.stroke();
      });
      for (const b of buchstaben) {
        const z = zeilen[b.zeile], x = z.x(b.m), halb = (b.b / 2) * z.mass * hoch(b.m) * 0.8;
        // Ein Buchstabe reicht genau bis unter die Schnur, auch wenn sie schwingt oder schräg verläuft
        const frei = z.boden - z.luft - Math.max(bei(b.zeile, x - halb), bei(b.zeile, x), bei(b.zeile, x + halb));
        const s = Math.max(6, frei / z.kappe);
        b.el.style.transform = `translate(${(x - (b.b / 2) * s).toFixed(2)}px,${(z.boden - s * GRUND).toFixed(2)}px) scale(${(s / 100).toFixed(4)})`;
        const glut = b.eigen ? Math.exp(-Math.pow((b.m - front + FRONT * 0.22) / 1.15, 2)) * klemme((front - la - 0.6) / 0.6) : 0;
        const ton = b.eigen ? HELL.map((w, i) => Math.round(misch(w, LIME[i], glut))).join() : GRAU.join();
        if (ton !== b.ton) { b.ton = ton; b.el.style.color = `rgb(${ton})`; }
      }
    };

    const akt = LQ.akt(bahn, (p, dt) => {
      if (W !== feld.clientWidth || H !== feld.clientHeight) miss();
      if (!W) return;
      if (p !== war) {
        const vorher = front;
        richte(p);
        if (war >= 0 && !LQ.ruhig.matches) {
          const weg = front - vorher;
          if (Math.abs(weg) > 0.0005) streue(Math.min(60, Math.ceil(Math.abs(weg) * (W < 700 ? 130 : 340))), Math.sign(weg));
          if (war < ENDE && p >= ENDE) { // straff
            for (let i = 1; i < v.length - 1; i++) v[i] -= Math.sin((i / (v.length - 1)) * Math.PI) * 420;
            wolke(W < 700 ? 160 : 320);
            LQ.klang && LQ.klang.schnur(0.4);
          }
        }
        war = p; still = 0;
      } else if (still > 4) return;
      if (schwinge(Math.min(dt, 0.034)) < 0.15 && !staub.length) still++; else still = 0;
      male(dt);
    });

    // Wer mit der Maus über die Schnur streicht, zupft sie. Die Buchstaben federn mit.
    let vor = null;
    feld.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch' || !W || LQ.ruhig.matches) return;
      const r = feld.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      if (vor !== null) zeilen.forEach((z, nr) => {
        const h = bei(nr, x);
        if ((vor - h) * (y - h) < 0) { zupfe(nr, x, klemme((y - vor) * 45, -1300, 1300)); LQ.klang && LQ.klang.schnur(0.12); }
      });
      vor = y;
    });
    feld.addEventListener('pointerleave', () => { vor = null; });

    const neu = () => { W = 0; }; // beim nächsten Bild wird neu gemessen
    document.addEventListener('betrieb', neu);
    document.fonts.ready.then(neu);
    LQ.hoehe = { akt, zupfe };
  };
})();

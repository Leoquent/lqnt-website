/* aufbau.js
   Ruhige Bewegung für alles, was keine eigene Szene hat. Sie hängt am Scrollen und läuft rückwärts mit.

   data-baut="worte"   Der Text steht blass da und wird Wort für Wort kräftig.
   data-baut="reihe"   Die Teile kommen nacheinander, jedes bekommt seinen Fortschritt als --an (0 bis 1).

   Dazu drei kleine Szenen: die Strichliste mit der fünften Idee, der durchgestrichene Satz zu den Texten
   und die Kacheln, die sich zur Maus neigen.                                                              */
(function () {
  'use strict';

  const LQ = window.LQ;
  const { stufe, klemme, misch } = LQ;
  const $ = (s, w = document) => w.querySelector(s);
  const $$ = (s, w = document) => [...w.querySelectorAll(s)];
  const BLASS = 0.14;

  /* Text in Wörter zerlegen. Was ein eigenes Element mit data-name ist, bleibt ganz, weil sich sein Inhalt ändert. */
  const inWorte = (el, liste = []) => {
    for (const k of [...el.childNodes]) {
      if (k.nodeType === 1) {
        if (k.dataset.name !== undefined) { k.classList.add('bw'); liste.push(k); } else inWorte(k, liste);
      } else if (k.nodeType === 3 && k.data.trim()) {
        k.replaceWith(...k.data.split(/([ \n]+)/).filter(Boolean).map((w) => {
          if (/^[ \n]+$/.test(w)) return document.createTextNode(' ');
          const s = document.createElement('span');
          s.className = 'bw';
          s.textContent = w;
          liste.push(s);
          return s;
        }));
      }
    }
    return liste;
  };
  const blende = (worte, q) => { // q: 0 bis 1 über alle Wörter
    const n = worte.length, weich = Math.min(5, n);
    worte.forEach((w, i) => {
      const a = klemme((q * (n + weich) - i) / weich);
      const wert = (BLASS + (1 - BLASS) * a).toFixed(3);
      if (w.wert !== wert) { w.wert = wert; w.style.opacity = wert; }
    });
  };

  LQ.teile.Aufbau = function () {
    for (const el of $$('[data-baut=worte]')) {
      const worte = inWorte(el);
      LQ.beimScrollen(el, (h) => {
        const r = el.getBoundingClientRect();
        blende(worte, LQ.ruhig.matches ? 1 : klemme((h * 0.88 - r.top) / (h * 0.3 + r.height * 0.55)));
      });
    }
    for (const el of $$('[data-baut=reihe]')) {
      const teile = [...el.children];
      el.classList.add('baut');
      LQ.beimScrollen(el, (h) => {
        const oben = el.getBoundingClientRect().top;
        teile.forEach((t, i) => {
          // Nebeneinander kommen sie der Reihe nach, untereinander jedes für sich
          const eigen = t.offsetTop - el.offsetTop, neben = teile.filter((x, k) => k < i && Math.abs(x.offsetTop - t.offsetTop) < 40).length;
          const an = LQ.ruhig.matches ? 1 : stufe((h * 0.9 - oben - eigen - neben * h * 0.11) / (h * 0.26), 0, 1);
          const wert = an.toFixed(3);
          if (t.wert !== wert) { t.wert = wert; t.style.setProperty('--an', wert); }
        });
      });
    }
  };

  /* ---------- Vier Striche, und der fünfte geht quer ---------- */
  LQ.teile.Fuenfte = function () {
    const ort = $('#fuenfte'), bahn = $('.fu-bahn', ort), buehne = $('.fu-buehne', ort);
    const saetze = $$('.fu-satz', ort).map((e) => inWorte(e));
    const frage = inWorte($('.fu-frage p', ort));
    const fragen = $$('.fu-frage li', ort);
    const canvas = $('canvas', ort), c = canvas.getContext('2d');
    const NAMEN = ['Maler', 'Elektro', 'Heizung', 'Zimmerei'];
    ort.classList.add('lebt5');
    if (!LQ.ruhig.matches) { for (const w of [...saetze, frage]) blende(w, 0); for (const li of fragen) li.style.setProperty('--an', 0); }

    let B = 0, H = 0, d = 1, striche = [], alt = '';
    // Ein Kreidestrich besteht aus vielen Körnern. Er wird einmal gemalt und danach nur noch aufgedeckt.
    const male = (von, bis, dick, farbe, saat) => {
      const w = LQ.wuerfel(saat);
      const lang = Math.hypot(bis[0] - von[0], bis[1] - von[1]);
      const rand = dick * 1.6;
      const x0 = Math.min(von[0], bis[0]) - rand, y0 = Math.min(von[1], bis[1]) - rand;
      const bild = LQ.leinwand((Math.abs(bis[0] - von[0]) + rand * 2) * d, (Math.abs(bis[1] - von[1]) + rand * 2) * d);
      const g = bild.getContext('2d');
      g.scale(d, d);
      g.translate(-x0, -y0);
      g.fillStyle = farbe;
      const nx = -(bis[1] - von[1]) / lang, ny = (bis[0] - von[0]) / lang;
      const bauch = (w() - 0.5) * dick * 1.3;
      const druck = [w() * 6, w() * 6, 2 + w() * 3];
      const zahl = Math.round(lang * dick * 2.3);
      for (let i = 0; i < zahl; i++) {
        const u = w(), v = (w() + w() + w()) / 1.5 - 1; // zur Mitte hin dichter
        const kraft = 0.72 + 0.28 * Math.sin(u * 7 + druck[0]) * Math.sin(u * 19 + druck[1]);
        const streifen = Math.sin(v * 13 + u * druck[2]);
        if (w() > kraft * (0.72 + 0.3 * streifen)) continue;
        const breit = dick * 0.6 * (0.86 + 0.14 * Math.sin(u * 11 + druck[1]));
        const q = v * breit + Math.sin(u * Math.PI) * bauch;
        const k = 0.5 + w() * 1.15;
        g.globalAlpha = 0.5 + w() * 0.5;
        g.fillRect(misch(von[0], bis[0], u) + nx * q, misch(von[1], bis[1], u) + ny * q, k, k);
      }
      return { bild, x: x0, y: y0, von, bis, wackel: 0 };
    };

    function miss() {
      const r = canvas.parentNode.getBoundingClientRect();
      if (!r.width) return false;
      B = r.width; H = r.height;
      d = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(B * d); canvas.height = Math.round(H * d);
      const fuss = 30, oben = H * 0.05, unten = H - fuss - 12;
      const dick = klemme(B * 0.052, 12, 34);
      const abstand = Math.min(B * 0.205, (unten - oben) * 0.36), links = (B - abstand * 3) / 2;
      const w = LQ.wuerfel(11);
      striche = [0, 1, 2, 3].map((i) => { const x = links + i * abstand; return male([x + (w() - 0.3) * 16, oben + w() * 16], [x + (w() - 0.7) * 16, unten - w() * 14], dick, '#eaeaea', 40 + i); });
      striche.push(male([links - abstand * 0.62, unten - H * 0.14], [links + abstand * 3.62, oben + H * 0.13], dick * 1.12, '#ccff00', 90));
      striche.namen = NAMEN.map((n, i) => ({ n, x: links + i * abstand }));
      alt = '';
      return true;
    }

    const staub = [];
    let war = -1, ruhe = 0, s = -1;
    const rahmen = LQ.akt(bahn, (p, dt) => {
      const h = window.innerHeight;
      const ziel = LQ.ruhig.matches ? 9 : (h * 0.7 - bahn.getBoundingClientRect().top) / h;
      s = s < 0 || LQ.ruhig.matches ? ziel : s + (ziel - s) * (1 - Math.exp(-dt * 9));
      const st = LQ.ruhig.matches ? 9 : s;

      blende(saetze[0], stufe(st, 0.1, 0.62));
      blende(saetze[1], stufe(st, 1.12, 1.62));
      blende(frage, stufe(st, 1.72, 2.05));
      fragen.forEach((li, i) => { const an = stufe(st, 1.9 + i * 0.16, 2.12 + i * 0.16).toFixed(3); if (li.wert !== an) { li.wert = an; li.style.setProperty('--an', an); } });

      if (Math.abs(B - canvas.parentNode.clientWidth) > 1 || Math.abs(H - canvas.parentNode.clientHeight) > 1) { if (!miss()) return; }
      const auf = [0, 1, 2, 3].map((i) => stufe(st, 0.38 + i * 0.19, 0.55 + i * 0.19));
      const quer = klemme((st - 1.46) / 0.2);
      auf.push(quer * quer * (3 - 2 * quer));

      // Der fünfte Strich trifft die vier anderen: Sie zittern, und Kreide rieselt
      const [a5, b5] = [striche[4].von, striche[4].bis];
      const spitze = misch(a5[0], b5[0], auf[4]);
      const davor = war < 0 ? spitze : misch(a5[0], b5[0], war);
      war = auf[4];
      for (let i = 0; i < 4; i++) {
        const x = (striche[i].von[0] + striche[i].bis[0]) / 2;
        if ((davor < x) !== (spitze < x)) {
          striche[i].wackel = 1;
          ruhe = 0;
          const u = (x - a5[0]) / (b5[0] - a5[0]), y = misch(a5[1], b5[1], u);
          for (let k = 0; k < 26 && staub.length < 260; k++) staub.push({ x: x + (Math.random() - 0.5) * 22, y: y + (Math.random() - 0.5) * 22, vx: (Math.random() - 0.35) * 120, vy: (Math.random() - 0.7) * 110, l: 0, d: 0.5 + Math.random() * 0.8, f: Math.random() < 0.55 ? '#ccff00' : '#eaeaea' });
          LQ.klang && LQ.klang.holz(0.45, 1.1 + i * 0.12);
        }
      }
      let lebt = staub.length > 0;
      for (const z of striche) if (z.wackel > 0.004) { z.wackel *= Math.exp(-dt * 4.2); lebt = true; } else z.wackel = 0;
      const stand = auf.map((x) => x.toFixed(3)).join();
      if (stand === alt && !lebt) return;
      alt = lebt ? '' : stand;
      ruhe += dt;

      c.setTransform(d, 0, 0, d, 0, 0);
      c.clearRect(0, 0, B, H);
      striche.forEach((z, i) => {
        const q = auf[i];
        if (q <= 0) return;
        const w = z.bild.width, hh = z.bild.height;
        const dx = z.x + Math.sin(ruhe * 62 + i) * z.wackel * 5;
        if (i < 4) c.drawImage(z.bild, 0, 0, w, Math.max(1, hh * q), dx, z.y, w / d, (hh / d) * q);
        else c.drawImage(z.bild, 0, 0, Math.max(1, w * q), hh, dx, z.y, (w / d) * q, hh / d);
      });
      c.font = `500 ${klemme(B * 0.032, 13, 17)}px Outfit`;
      c.textAlign = 'center';
      c.fillStyle = '#b4b4ac';
      striche.namen.forEach((n, i) => { c.globalAlpha = stufe(auf[i], 0.6, 1); c.fillText(n.n, n.x, H - 8); });
      for (let i = staub.length - 1; i >= 0; i--) {
        const o = staub[i];
        o.l += dt / o.d;
        if (o.l >= 1) { staub.splice(i, 1); continue; }
        o.vy += 260 * dt; o.vx *= 1 - 1.5 * dt;
        o.x += o.vx * dt; o.y += o.vy * dt;
        c.globalAlpha = 1 - o.l;
        c.fillStyle = o.f;
        c.fillRect(o.x, o.y, 1.6, 1.6);
      }
      c.globalAlpha = 1;
    }, buehne);
    document.fonts.ready.then(() => { alt = ''; });
    LQ.fuenfte = { rahmen, springe(wert) { s = wert; war = -1; } };
  };

  /* ---------- „Schicken Sie mir noch Ihre Texte.“ ---------- */
  LQ.teile.Texte = function () {
    const titel = $('#texte-titel'), zitat = $('.zitat', titel), antwort = $('.antwort', titel);
    const [zeile1, zeile2] = zitat.children;
    const worte = inWorte(zitat);
    LQ.beimScrollen(titel, (h) => {
      const r = titel.getBoundingClientRect();
      const p = LQ.ruhig.matches ? 1 : klemme((h * 0.9 - r.top) / (h * 0.42 + r.height * 0.5));
      zitat.classList.toggle('eins', zeile1.offsetTop === zeile2.offsetTop);
      blende(worte, klemme(p / 0.42));
      zitat.style.setProperty('--strich', stufe(p, 0.46, 0.66).toFixed(4));
      antwort.style.setProperty('--an', stufe(p, 0.64, 0.96).toFixed(4));
    });
  };

  /* ---------- Warum ich das mache: Zwei Namen kommen auf dieselbe Höhe, die Schnur darüber wird gerade ---------- */
  LQ.teile.Mission = function () {
    const bahn = $('#ms-bahn'), feld = $('.ms-hoehe', bahn), schnur = $('path', feld);
    const a = $('.ms-gross', feld), b = $('.ms-klein', feld);
    const ZEILE = 0.92, KAPPE = 0.7; // Zeilenabstand und Großbuchstabe im Verhältnis zur Schriftgröße
    let W = 0, H = 0, la = 0, lb = 0, rand = 0, schmal = false;
    const miss = () => {
      W = feld.clientWidth; H = feld.clientHeight;
      if (!W) return;
      schmal = W < 700 || innerHeight > innerWidth * 1.1; // Hochkant stehen beide Namen zweizeilig, sonst wären sie am Ende winzig
      rand = parseFloat(getComputedStyle($('h2', bahn)).paddingLeft);
      a.textContent = schmal ? 'Die\nGroßen' : 'Die Großen';
      b.textContent = schmal ? 'Ihr\nBetrieb' : LQ.betrieb || b.dataset.name;
      if (b.offsetWidth > 900) b.textContent = b.dataset.name; // Sehr lange Namen würden beide zu klein machen
      la = a.offsetWidth / 100; lb = b.offsetWidth / 100;
    };
    const setze = (p) => {
      if (W !== feld.clientWidth || H !== feld.clientHeight || !la) miss();
      if (!W || !la) return;
      const q = stufe(p, 0.12, 0.8), nutz = W - 2 * rand, luft = nutz * 0.055;
      const mehr = schmal ? ZEILE : 0, fuss = 0.82 + mehr, kappe = KAPPE + mehr; // von oben bis zur letzten Grundlinie, von dort bis zur Schnur
      const gleich = Math.min((nutz - luft) / (la + lb), (H * 0.62) / kappe);
      const klein = gleich * 0.2;
      const gross = Math.min((nutz - luft - klein * lb) / la, (H * 0.8) / kappe);
      const ga = misch(gross, gleich, q), gb = misch(klein, gleich, q);
      const grund = schmal ? Math.min(H * 0.9, H * 0.16 + gross * kappe) : misch(H * 0.86, H * 0.74, q);
      const xb = Math.min(W - rand - gb * lb, rand + ga * la + luft);
      a.style.transform = `translate(${rand}px, ${grund - ga * fuss}px) scale(${ga / 100})`;
      b.style.transform = `translate(${xb}px, ${grund - gb * fuss}px) scale(${gb / 100})`;
      const ya = grund - ga * kappe - misch(10, 14, q), yb = grund - gb * kappe - misch(6, 14, q);
      const xa = rand + ga * la;
      schnur.setAttribute('d', `M-10 ${ya}L${xa} ${ya}L${xb} ${yb}L${W + 10} ${yb}`);
    };
    LQ.akt(bahn, (p) => setze(p));
    const neu = () => { W = 0; setze(LQ.ruhig.matches ? 1 : stand.p); };
    const stand = { p: 0 };
    LQ.beimScrollen(bahn, (h) => { const r = bahn.getBoundingClientRect(); stand.p = klemme(-r.top / Math.max(1, r.height - h)); });
    document.addEventListener('betrieb', () => requestAnimationFrame(neu));
    document.addEventListener('welt', () => requestAnimationFrame(neu));
    document.fonts && document.fonts.ready.then(neu);
    addEventListener('resize', neu);
  };

  /* ---------- Pakete: Die Kachel neigt sich zur Maus, und ein Licht folgt ihr ---------- */
  LQ.teile.Kacheln = function () {
    for (const k of $$('.paket')) {
      $$('li', k).forEach((li, i) => li.style.setProperty('--i', i));
      k.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse') return;
        const r = k.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        k.style.setProperty('--gx', (x * 100).toFixed(1) + '%');
        k.style.setProperty('--gy', (y * 100).toFixed(1) + '%');
        if (LQ.ruhig.matches) return;
        k.style.setProperty('--ry', ((x - 0.5) * 5).toFixed(2) + 'deg');
        k.style.setProperty('--rx', ((0.5 - y) * 4).toFixed(2) + 'deg');
      });
      k.addEventListener('pointerleave', () => { k.style.setProperty('--rx', '0deg'); k.style.setProperty('--ry', '0deg'); });
    }
  };

  /* ---------- Mein Foto: ein paar Sätze, beim Darüberfahren oder per Knopf ---------- */
  LQ.teile.Ich = function () {
    const bild = $('#ich'), knopf = $('.ich-mehr', bild);
    const auf = (ja) => { bild.classList.toggle('auf', ja); knopf.setAttribute('aria-expanded', ja); };
    let maus = false;
    bild.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { maus = true; auf(true); } });
    bild.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') { maus = false; auf(false); } });
    knopf.addEventListener('click', () => { if (!maus) auf(!bild.classList.contains('auf')); });
    knopf.addEventListener('blur', () => { if (!maus) auf(false); });
  };
})();

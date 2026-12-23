/* ideen.js
   Idee 2 bis 4: Elektro (Licht an), Heizung (von Brrr. zu Ahhh.), Zimmerei (ein Haus richtet sich auf).
   Dazu die Leiste unter den Ideen.                                                                     */
(function () {
  'use strict';
  const LQ = window.LQ;
  const { klemme, stufe, misch, V } = LQ;
  const $ = (s, w = document) => w.querySelector(s);

  /* =====================================================================
     Idee 2: Elektro. Im Dunkeln hat man nur die Taschenlampe.
     ===================================================================== */
  LQ.teile.Elektro = function () {
    const akt = $('#idee-elektro');
    const ort = $('.idee', akt);
    const hell = $('.lage.hell', ort);
    const dunkel = $('.lage.dunkel', ort);
    const knopf = $('.schalter', ort);
    dunkel.append(...[...hell.children].map((e) => e.cloneNode(true)));
    for (const a of dunkel.querySelectorAll('a')) a.tabIndex = -1;
    for (const e of dunkel.querySelectorAll('[data-name]')) e.textContent = LQ.betrieb || e.dataset.name;

    // Der Firmenname leuchtet, sein Stecker steckt in der Dose von „STROM“
    const dose = $('.dose', hell);
    function verlege() {
      const o = ort.getBoundingClientRect();
      if (!o.width) return;
      const schild = $('.leucht', hell);
      const name = LQ.betrieb || 'Ihr Betrieb';
      for (const l of [hell, dunkel]) LQ.setzeEin($('.leucht b', l), name, schild.clientWidth * 0.84, schild.clientHeight * 0.66, { zeile: 0.94 });
      const d = dose.getBoundingClientRect(), s = schild.getBoundingClientRect();
      const r = Math.min(d.width, d.height) / 2;
      const x = d.left - o.left + d.width / 2, y = d.top - o.top + d.height / 2;
      const drunter = s.top - o.top < y - r * 3; // Schild über der Schrift (Handy) oder rechts daneben
      const zx = s.left - o.left + s.width * (drunter ? 0.86 : 0.1), zy = s.bottom - o.top - 3;
      // Rechts am Punkt von „DRAUF.“ vorbei, damit jeder Buchstabe lesbar bleibt
      const zeile = document.createRange();
      zeile.selectNodeContents($('h2 [aria-hidden]', hell).lastChild);
      const px = zeile.getBoundingClientRect().right - o.left + r * 0.5, py = y + r * 0.9 + parseFloat(getComputedStyle($('h2', hell)).fontSize) * 0.83;
      const weg = drunter
        ? `M${x} ${y}C${x + r * 2.6} ${y - r * 0.4} ${zx + r * 1.6} ${zy + r * 2.4} ${zx} ${zy}`
        : `M${x} ${y}C${x + r * 1.2} ${y + r * 1.4} ${px} ${py - r * 2.3} ${px} ${py - r * 0.5}S${zx} ${py + r * 1.5} ${zx} ${zy}`;
      for (const l of [hell, dunkel]) {
        for (const p of l.querySelectorAll('.leitung path')) p.setAttribute('d', weg);
        $('.stecker', l).setAttribute('transform', `translate(${x} ${y}) scale(${(r / 50).toFixed(3)})`);
        $('.leitung', l).style.setProperty('--dick', klemme(r * 0.15, 5, 13).toFixed(1) + 'px');
      }
    }
    document.addEventListener('betrieb', verlege);
    LQ.wenn('webdesign', () => { verlege(); document.fonts.load('800 40px Schild', 'Ihr').then(verlege, verlege); });

    let an = false;      // Licht
    let vonHand = false; // zuletzt am Schalter geändert?
    let zone = 0;        // Scrollbereich: 0 vor, 1 nach dem Einschalten
    let weit = 0;        // 0 Taschenlampe, 1 ganzer Raum
    let flacker = 9;
    let x = 0, y = 0, zx = 0, zy = 0, maus = 0, letzte = -9;
    let w = 0.05, wv = 0; // Pendel der Lampe
    let B = 0, H = 0;

    const schalte = (neu, hand) => {
      if (neu === an) return;
      an = neu;
      vonHand = hand;
      knopf.setAttribute('aria-pressed', an);
      knopf.setAttribute('aria-label', an ? 'Licht ausschalten' : 'Licht einschalten');
      ort.classList.toggle('an', an);
      flacker = 0;
      wv += an ? 0.5 : -0.3;
      if (an && knopf.animate && !LQ.ruhig.matches) for (const s of ort.querySelectorAll('.strom')) s.animate([{ strokeDashoffset: 0.2, opacity: 1 }, { strokeDashoffset: -1, opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.35,0,.75,1)' });
      LQ.klang && LQ.klang.klick(an);
    };
    // Licht von Hand an: Ab hier geht es beim Scrollen direkt weiter
    const strecke = LQ.abkuerzen(akt, () => { zone = 0; vonHand = false; schalte(false, false); });
    knopf.addEventListener('click', () => { schalte(!an, true); if (an) strecke.los(); });
    ort.addEventListener('pointermove', (e) => {
      const r = ort.getBoundingClientRect();
      const nx = e.clientX - r.left, ny = e.clientY - r.top;
      if (letzte > 0 && Math.abs(nx - lampeX()) < B * 0.1 && ny < H * 0.4) wv += klemme((nx - zx) * 0.004, -0.2, 0.2);
      zx = nx; zy = ny;
      maus = 1;
      letzte = performance.now() / 1000;
    });
    const lampeX = () => { const r = $('.lampe', hell).getBoundingClientRect(); return r.left + r.width / 2 - ort.getBoundingClientRect().left; };

    if (LQ.ruhig.matches) schalte(true, false);
    LQ.akt(akt, (p, dt, t) => {
      if (B !== ort.clientWidth || H !== ort.clientHeight) {
        if (!B) { x = ort.clientWidth * 0.3; y = ort.clientHeight * 0.45; }
        B = ort.clientWidth; H = ort.clientHeight;
        verlege();
      }
      const z = strecke.kurz ? zone : p > 0.56 ? 1 : p < 0.5 ? 0 : zone;
      if (z !== zone) { zone = z; if (!vonHand || (z === 1) !== an) schalte(z === 1, false); vonHand = false; }

      // Die Taschenlampe sucht selbst, bis jemand sie in die Hand nimmt
      const frei = t - letzte > 3.2 || !maus;
      const sx = frei ? B * (0.4 + 0.3 * Math.sin(t * 0.52 + p * 5)) : zx;
      const sy = frei ? H * (0.47 + 0.2 * Math.sin(t * 0.83 + 1 + p * 3)) : zy;
      const k = 1 - Math.exp(-dt * (frei ? 2.4 : 13));
      x += (sx - x) * k;
      y += (sy - y) * k;

      flacker += dt;
      const ziel = an && flacker > 0.98 ? 1 : 0;
      weit += (ziel - weit) * (1 - Math.exp(-dt * (ziel ? 5.2 : 9)));
      if (Math.abs(ziel - weit) < 0.002) weit = ziel;
      const lx = lampeX(), ly = H * 0.22;
      const klein = klemme(Math.min(B, H) * 0.23, 84, 205) * (1 + 0.012 * Math.sin(t * 9));
      const gross = Math.hypot(Math.max(lx, B - lx), Math.max(ly, H - ly)) + 40;
      const e = weit * weit;
      hell.style.setProperty('--r', misch(klein, gross, e).toFixed(1) + 'px');
      hell.style.setProperty('--x', misch(x, lx, stufe(weit, 0, 0.5)).toFixed(1) + 'px');
      hell.style.setProperty('--y', misch(y, ly, stufe(weit, 0, 0.5)).toFixed(1) + 'px');
      dunkel.style.setProperty('--x', x.toFixed(1) + 'px');
      dunkel.style.setProperty('--y', y.toFixed(1) + 'px');
      dunkel.style.setProperty('--r', klein.toFixed(1) + 'px');
      // Erst leuchtet im Dunkeln der Name, dann zündet die Birne: zweimal kurz, dann steht sie
      const birne = an && (flacker > 0.96 || (flacker > 0.68 && flacker < 0.74) || (flacker > 0.84 && flacker < 0.89)) ? 1 : 0;
      ort.style.setProperty('--birne', birne);
      ort.classList.toggle('brennt', an && (flacker > 0.44 || (flacker > 0.3 && flacker < 0.36)));

      wv += (-6.2 * w - 0.5 * wv) * dt + Math.sin(t * 0.7) * 0.004 * dt;
      w = klemme(w + wv * dt, -0.5, 0.5);
      ort.style.setProperty('--w', w.toFixed(4) + 'rad');
    });
  };

  /* =====================================================================
     Idee 3: Heizung. Die Schrift friert, dann taut sie auf.
     ===================================================================== */
  const FS_LUFT = `#version 300 es
  precision highp float;
  in vec2 uv; out vec4 farbe;
  uniform sampler2D tR, tE;
  uniform vec2 uG; uniform float uT, uZeit;
  float N(vec2 p, int k){ vec4 t = texture(tR, p); return k == 0 ? t.r : k == 1 ? t.g : t.b; }
  vec3 warm(vec2 p, float t){
    float m = min(uG.x, uG.y);
    vec2 q = p / m;
    vec2 v = vec2(N(q * .16 + vec2(0., t * .012), 0), N(q * .16 + vec2(.37, t * .016), 0)) - .5;
    float a = N(q * vec2(.20, .115) + v * .34 + vec2(0., t * .022), 0);
    float b = N(q * vec2(.42, .20) - v * .26 + vec2(.2, t * .038), 0);
    float h = 1. - uv.y;                              // 0 unten, 1 oben
    float glut = clamp(1.10 - h * .74 + (a - .5) * 1.35 + (b - .5) * .5, 0., 1.);
    vec3 c = mix(vec3(.62, .10, .045), vec3(.95, .29, .07), smoothstep(.0, .45, glut));
    c = mix(c, vec3(1., .56, .13), smoothstep(.36, .78, glut));
    return mix(c, vec3(1., .80, .38), smoothstep(.72, 1.05, glut));
  }
  vec3 kalt(vec2 p){
    float m = min(uG.x, uG.y);
    float a = N(p / m * .13, 0), b = N(p / m * .4, 1);
    return mix(vec3(.50, .66, .78), vec3(.83, .905, .95), clamp(uv.y * .75 + (a - .5) * .9 + .1 + (b - .5) * .1, 0., 1.));
  }
  float eis(vec2 u){ return texture(tE, u).r; }
  void main(){
    vec2 p = uv * uG;
    vec2 px = 1.25 / uG;
    float grenze = 1.04 * (1. - smoothstep(.0, .74, uT));
    float e = eis(uv);
    vec2 g = vec2(eis(uv + vec2(px.x, 0.)) - eis(uv - vec2(px.x, 0.)), eis(uv + vec2(0., px.y)) - eis(uv - vec2(0., px.y)));
    float da = smoothstep(grenze + .012, grenze - .05, e) * step(.0001, grenze);
    vec2 zur = min(uv, 1. - uv) * uG / min(uG.x, uG.y);
    float randnah = min(zur.x, zur.y) * 2.;
    float reif = smoothstep(grenze * 1.1 + .06, grenze * 1.1 - .42, randnah * .9 + (N(p / 520., 1) - .5) * .5) * smoothstep(0., .08, grenze);
    vec2 bruch = -g * da * 26.;
    // Von Eisblau über einen hellen Morgen ins Warme, damit dazwischen nichts vergraut
    vec3 morgen = mix(vec3(.99, .80, .66), vec3(1., .93, .82), clamp(uv.y + (N(p / 1400., 0) - .5) * .8, 0., 1.));
    vec3 c = mix(mix(kalt(p + bruch), morgen, smoothstep(.20, .50, uT)), warm(p + bruch, uZeit), smoothstep(.50, .86, uT));
    float korn = N(p / 90., 2);
    c = mix(c, vec3(.90, .955, .985), reif * (.42 + .34 * korn));
    // Kristalle: heller Grat, blauer Schatten
    float grat = clamp(dot(g, normalize(vec2(-.6, -.8))) * 9., -1., 1.);
    vec3 k = mix(vec3(.88, .95, .99), vec3(1.), clamp(grat, 0., 1.));
    k = mix(k, vec3(.40, .60, .76), clamp(-grat, 0., 1.) * .85);
    c = mix(c, k, da * (.62 + .3 * korn));
    // Schmelzkante: ein dünner Wasserfilm
    float saum = da * smoothstep(grenze - .10, grenze, e) * smoothstep(.02, .12, uT);
    c = mix(c, c * vec3(.72, .84, .92) + vec3(.10), saum * .7);
    farbe = vec4(c + (fract(sin(dot(gl_FragCoord.xy, vec2(12.99, 78.23))) * 43758.5) - .5) / 160., 1.);
  }`;

  // Eisblumen: verzweigte Kristalle, die vom Rand nach innen wachsen. Der Grauwert merkt sich, wann.
  function eisblumen(W, H) {
    const m = 1100 / Math.max(W, H);
    const c = LQ.leinwand(W * m, H * m);
    const g = c.getContext('2d', { willReadFrequently: true }); // viele kurze Striche mit „darken“: Das malt der Prozessor schneller als die Grafikkarte
    const w = LQ.wuerfel(2024);
    const kurz = Math.min(c.width, c.height);
    g.fillStyle = '#fff';
    g.fillRect(0, 0, c.width, c.height);
    g.globalCompositeOperation = 'darken';
    g.lineCap = 'round';
    let zahl = 0;
    const strich = (x, y, a, l, d, t, tempo, tiefe) => {
      // Ein Zweig aus kurzen Stücken, leicht gebogen, mit Seitenästen im 60-Grad-Winkel
      const st = Math.max(3, Math.min(13, l / 7));
      const n = Math.max(1, Math.round(l / st));
      const bieg = (w() - 0.5) * 0.05;
      let seite = w() < 0.5 ? 1 : -1;
      for (let i = 0; i < n && zahl < 26000; i++) {
        const rest = 1 - i / n;
        const nx = x + Math.cos(a) * st, ny = y + Math.sin(a) * st;
        const v = Math.round(klemme(t, 0, 1) * 235);
        g.strokeStyle = `rgb(${v},${v},${v})`;
        g.lineWidth = Math.max(0.7, d * (0.35 + 0.65 * rest));
        g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke();
        zahl++;
        x = nx; y = ny; t += st * tempo; a += bieg + (w() - 0.5) * 0.05;
        if (t > 1) return;
        if (tiefe > 0 && i > 0) for (const s of tiefe > 1 ? [1, -1] : [seite]) {
          if (w() < 0.86) strich(x, y, a + s * (1.02 + (w() - 0.5) * 0.12), l * rest * (tiefe > 1 ? 0.42 : 0.4) * (0.6 + 0.6 * w()), d * 0.58, t + 0.012, tempo * 1.35, tiefe - 1);
        }
        seite = -seite;
      }
    };
    const umfang = 2 * (c.width + c.height);
    const keime = Math.round(umfang / (kurz * 0.105));
    for (let i = 0; i < keime; i++) {
      let s = ((i + w() * 0.8) / keime) * umfang;
      let x, y, a;
      if (s < c.width) { x = s; y = c.height; a = -Math.PI / 2; } else if ((s -= c.width) < c.height) { x = c.width; y = s; a = Math.PI; } else if ((s -= c.height) < c.width) { x = s; y = 0; a = Math.PI / 2; } else { x = 0; y = s - c.width; a = 0; }
      strich(x, y, a + (w() - 0.5) * 1.25, kurz * (0.2 + 0.42 * w() * w() + 0.08), kurz * 0.0062, 0.02 + w() * 0.1, 1.18 / kurz, 2);
    }
    return c;
  }

  LQ.vorab.push([LQ.VS_FLAECHE, FS_LUFT]);

  LQ.teile.Heizung = function () {
    const akt = $('#idee-heizung');
    const ort = $('.idee', akt);
    const laut = $('.laut', ort);
    const name = $('.h-name b', ort);
    const regler = $('#temperatur');
    const grad = $('.grad', ort);
    const KALT = 'Brrr.', WARM = 'Ahhh.';
    const z = [...KALT].map((c, i) => {
      const e = document.createElement('span');
      const g = document.createElement('i');
      g.textContent = c;
      e.append(g);
      laut.append(e);
      return { e, g, i, warm: false, jx: 0, jy: 0 };
    });
    let T = 8, ziel = 8, pHand = -1, vonHand = 8, p = 0; // pHand: bei welcher Scrolltiefe zuletzt jemand am Regler war
    let max = 151, maxName = 151, fs = 100, streck = 1, B = 0, H = 0, vorher = '', frostig = '';
    let f = null, eis = null, bereit = false;

    // Der Regler bleibt, wo man ihn hinstellt. Wer schon bei Ahhh. ist, kann direkt weiterscrollen.
    const strecke = LQ.abkuerzen(akt, () => { pHand = -1; });
    regler.addEventListener('input', () => { pHand = p; vonHand = ziel = +regler.value; });
    regler.addEventListener('change', () => { if (vonHand >= 23.5) strecke.los(); });

    function passe() {
      const w = laut.clientWidth;
      if (!w) return;
      B = ort.clientWidth; H = ort.clientHeight;
      const probe = document.createElement('span');
      probe.className = 'probe';
      ort.append(probe);
      // Der Name taut mit auf: warm füllt er die Breite, lange Namen stehen in zwei Zeilen
      const satz = LQ.betrieb || 'Ihr Betrieb';
      const setze = (zeilen, soll) => {
        let r;
        for (const b of [151, 136, 122, 108, 96, 84, 72, 62, 52]) {
          probe.style.fontVariationSettings = `"wght" 1000, "wdth" ${b}`;
          const breit = Math.max(...zeilen.map((s) => { probe.textContent = s.toUpperCase(); return probe.getBoundingClientRect().width; }));
          r = { zeilen, b, fs: Math.min(soll, (w * 0.985 / breit) * 100) };
          if (r.fs >= soll * 0.92) break;
        }
        return r;
      };
      const soll = klemme(H * 0.125, 44, 128);
      const zwei = LQ.inZeilen(satz);
      let n = setze([satz], soll);
      if (n.b < 84 && zwei.length > 1) n = setze(zwei, soll * 0.8);
      maxName = n.b;
      name.replaceChildren(...n.zeilen.flatMap((s, i) => (i ? [document.createElement('br'), s] : [s])));
      name.parentNode.classList.toggle('zwei', n.zeilen.length > 1);
      name.parentNode.style.fontSize = n.fs.toFixed(1) + 'px';
      const h = laut.clientHeight;
      probe.textContent = WARM;
      for (const b of [151, 136, 122, 108, 96, 84]) {
        probe.style.fontVariationSettings = `"wght" 1000, "wdth" ${b}`;
        max = b;
        fs = (w * 0.985 / probe.getBoundingClientRect().width) * 100;
        if (fs * 0.74 >= h * 0.5) break;
      }
      probe.remove();
      fs = Math.min(fs, h * 1.02);
      streck = klemme((h * 0.8) / (fs * 0.74), 1, 2.5);
      laut.style.fontSize = fs.toFixed(1) + 'px';
      vorher = '';
      if (f) f.groesse();
    }
    // Eisblumen passend zum Format. Das dauert einen Moment, deshalb nicht bei jedem Schritt, wenn jemand das Fenster zieht.
    let uhrEis = 0;
    function vereise() { if (f && B && frostig !== B + 'x' + H) { frostig = B + 'x' + H; eis(eisblumen(B, H)); } }

    LQ.wenn('webdesign', () => {
      document.fonts.load('1000 100px Dehnung', 'BrAh.').then(passe, passe);
      f = LQ.flaeche($('.luft', ort), FS_LUFT, 1);
      if (!f) { ort.classList.add('ohne-gl'); return; } // ohne 3D wechselt nur die Farbe
      f.rauschen(0);
      eis = f.bild(1);
      f.gl.uniform1i(f.u.tR, 0); f.gl.uniform1i(f.u.tE, 1);
      passe();
      vereise();
      bereit = true;
    });
    document.addEventListener('betrieb', () => { if (B) passe(); });

    LQ.akt(akt, (tiefe, dt, t) => {
      p = tiefe;
      if (B !== ort.clientWidth || H !== ort.clientHeight) { passe(); clearTimeout(uhrEis); uhrEis = setTimeout(vereise, 150); }
      if (f && f.guete !== LQ.guete) f.groesse();
      if (pHand < 0) { ziel = misch(8, 24, stufe(p, 0.1, 0.86)); regler.value = ziel; }
      else if (!strecke.kurz) { // Von der eingestellten Temperatur aus wärmt das Scrollen nur noch weiter, es springt nie zurück
        const neu = misch(vonHand, 24, stufe(p, pHand + 0.02, Math.max(0.86, pHand + 0.12)));
        if (Math.abs(neu - ziel) > 0.01) { ziel = neu; regler.value = ziel; }
      }
      T += (ziel - T) * (1 - Math.exp(-dt * 5));
      const w = klemme((T - 8) / 15);
      regler.style.setProperty('--w', klemme((+regler.value - 8) / 16).toFixed(3));
      const text = Math.round(T) + '°';
      if (text !== vorher) { grad.textContent = text; vorher = text; ort.classList.toggle('warm', w > 0.55); }

      // Kalt: schmal, dünn, zittert. Warm: breit, satt, atmet.
      const frost = 1 - stufe(w, 0.12, 0.5);
      name.style.fontVariationSettings = `"wght" ${misch(230, 1000, stufe(w, 0.12, 0.9)).toFixed(0)}, "wdth" ${misch(25, maxName, stufe(w, 0.2, 0.96)).toFixed(1)}`;
      name.style.transform = LQ.ruhig.matches ? '' : `translate(${((Math.random() - 0.5) * 0.05 * frost).toFixed(4)}em, ${((Math.random() - 0.5) * 0.04 * frost).toFixed(4)}em)`;
      for (const c of z) {
        const lokal = klemme((w - 0.03 * c.i) / 0.88);
        const atem = LQ.ruhig.matches ? 0 : Math.sin(t * 1.25 - c.i * 0.55) * stufe(w, 0.7, 1);
        const b = misch(25, max, stufe(lokal, 0.18, 0.96)) * (1 + atem * 0.045);
        const g = misch(210, 1000, stufe(lokal, 0.1, 0.9)) - Math.max(0, atem) * 40;
        c.e.style.fontVariationSettings = `"wght" ${g.toFixed(0)}, "wdth" ${klemme(b, 25, 151).toFixed(1)}`;
        const r = LQ.ruhig.matches ? 0 : frost;
        c.jx += ((Math.random() - 0.5) * 0.05 - c.jx) * 0.6;
        c.jy += ((Math.random() - 0.5) * 0.028 - c.jy) * 0.6;
        c.e.style.transform = `translate(${(c.jx * r).toFixed(4)}em, ${(c.jy * r).toFixed(4)}em) scaleY(${(streck * (0.94 + 0.06 * stufe(w, 0.5, 1)) * (1 + atem * 0.014)).toFixed(3)})`;
        const warm = w > (c.warm ? 0.5 : 0.53);
        if (warm !== c.warm) {
          c.warm = warm;
          const neu = (warm ? WARM : KALT)[c.i];
          if (c.g.textContent !== neu) {
            if (LQ.ruhig.matches || !c.g.animate) c.g.textContent = neu;
            else c.g.animate([{ transform: 'scaleY(1)' }, { transform: 'scaleY(0)' }], { duration: 90, delay: c.i * 55, easing: 'ease-in' }).onfinish = () => {
              c.g.textContent = (c.warm ? WARM : KALT)[c.i];
              c.g.animate([{ transform: 'scaleY(0)' }, { transform: 'scaleY(1.16)', offset: 0.6 }, { transform: 'scaleY(1)' }], { duration: 260, easing: 'ease-out' });
            };
          }
        }
      }
      if (bereit) {
        f.gl.uniform2f(f.u.uG, B, H);
        f.gl.uniform1f(f.u.uT, w);
        f.gl.uniform1f(f.u.uZeit, t);
        f.male();
      }
    });
  };

  /* =====================================================================
     Idee 4: Zimmerei. Vom Riss auf dem Boden bis zum Richtbaum.
     ===================================================================== */
  function hausplan() {
    const L = 3.1, Q = 2.05, W = 2.3, S = 0.14; // halbe Länge, halbe Tiefe, Wandhöhe, Balkenmaß
    const FIRST = W + S + Q * 1.0;
    const teile = [];
    const neu = (gruppe, a, b, m = {}) => teile.push({ gruppe, a, b, ...m });
    const xs = [-L, -L / 3, L / 3, L];

    // Schwellen
    for (const z of [-Q, Q]) neu('schwelle', [-L - S / 2, S / 2, z], [L + S / 2, S / 2, z]);
    for (const x of [-L, L]) neu('schwelle', [x, S / 2, -Q + S / 2], [x, S / 2, Q - S / 2]);
    // Ständer
    for (const x of xs) for (const z of [-Q, Q]) neu('staender', [x, S, z], [x, W, z], { oben: [1, 0, 0] });
    neu('staender', [-L, S, 0], [-L, W, 0], { oben: [1, 0, 0] });
    neu('staender', [L, S, 0], [L, W, 0], { oben: [1, 0, 0] });
    // Rähm und Deckenbalken
    for (const z of [-Q, Q]) neu('raehm', [-L - S / 2, W + S / 2, z], [L + S / 2, W + S / 2, z]);
    for (const x of xs) neu('balken', [x, W + S * 1.5, -Q - S / 2], [x, W + S * 1.5, Q + S / 2]);
    // Streben in Lime: Sie halten alles gerade
    const k = 0.62;
    for (const z of [-Q, Q]) {
      neu('strebe', [-L + S / 2, W - k, z], [-L + k, W, z]); neu('strebe', [-L + S / 2, S + k, z], [-L + k, S, z]);
      neu('strebe', [L - S / 2, W - k, z], [L - k, W, z]); neu('strebe', [L - S / 2, S + k, z], [L - k, S, z]);
    }
    for (const x of [-L, L]) {
      neu('strebe', [x, W - k, -Q + S / 2], [x, W + S, -Q + k + S], {}); neu('strebe', [x, W - k, Q - S / 2], [x, W + S, Q - k - S], {});
      neu('strebe', [x, S + k, -Q + S / 2], [x, S, -Q + k], {}); neu('strebe', [x, S + k, Q - S / 2], [x, S, Q - k], {});
    }
    // Firstpfosten, First, Sparren, Latten
    for (const x of [-L, L]) neu('first', [x, W + S * 2, 0], [x, FIRST - S * 0.7, 0], { oben: [1, 0, 0] });
    neu('first', [-L - 0.42, FIRST - S * 0.2, 0], [L + 0.42, FIRST - S * 0.2, 0]);
    const n = 7;
    const ueber = 0.42;
    for (let i = 0; i < n; i++) {
      const x = -L - 0.3 + (i / (n - 1)) * (2 * L + 0.6);
      for (const s of [-1, 1]) neu('sparren', [x, W + S * 1.6 - ueber, s * (Q + ueber)], [x, FIRST + S * 0.55, s * 0.02], { oben: [0, 1, s], reihe: i });
    }
    const latten = 7;
    for (let i = 0; i < latten; i++) for (const s of [-1, 1]) {
      const t = 0.05 + (i / (latten - 1)) * 0.9;
      const y = misch(W + S * 1.6 - ueber, FIRST + S * 0.55, t) + S * 0.62, zz = misch(Q + ueber, 0.02, t) + S * 0.62;
      neu('latte', [-L - 0.46, y, s * zz], [L + 0.46, y, s * zz], { oben: [0, 1, s], reihe: i, seite: s });
    }
    // Richtbaum mit Bändern
    neu('baum', [L * 0.62, FIRST + 0.02, 0], [L * 0.62, FIRST + 1.25, 0], { oben: [1, 0, 0] });
    return { teile, L, Q, W, S, FIRST };
  }

  LQ.teile.Zimmerei = function () {
    const akt = $('#idee-zimmerei');
    const ort = $('.idee', akt);
    const canvas = $('.haus', ort);
    let b = null, plan = null, lagen = [], baum = [];
    let dreh = 0, dv = 0, zieht = null, B = 0, H = 0, gelandet = [];
    let bohle = 0, hoch = 100, unscharf = 3, neu = false, seit = -9, funke = 0, front0 = 0;

    // Der Firmenname als Vorlage fürs Einbrennen, weiß auf schwarz, so groß wie er auf die Bohle passt
    function schablone() {
      const d = Math.min(2, window.devicePixelRatio || 1);
      const c = LQ.leinwand(B * d, hoch * d), g = c.getContext('2d');
      const name = LQ.betrieb || 'Ihr Betrieb';
      g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height);
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      let best = null;
      for (const zeilen of [[name], LQ.inZeilen(name)]) {
        g.font = '100px Klotz, Rockwell, serif';
        const breit = Math.max(...zeilen.map((z) => g.measureText(z).width));
        const fs = Math.min((c.width * (B < 760 ? 0.89 : 0.8) / breit) * 100, (c.height * (zeilen.length > 1 ? 0.88 : 0.92)) / zeilen.length);
        if (!best || fs > best.fs * 1.05) best = { zeilen, fs };
      }
      g.font = best.fs.toFixed(1) + 'px Klotz, Rockwell, serif';
      const schritt = best.fs * 0.98, n = best.zeilen.length;
      best.zeilen.forEach((z, i) => g.fillText(z, c.width / 2, c.height / 2 + best.fs * 0.33 + (i - (n - 1) / 2) * schritt));
      unscharf = Math.max(1, Math.log2(best.fs * 0.10));
      b.tafel(c);
    }
    document.addEventListener('betrieb', () => { if (b && B) { schablone(); neu = true; } });

    // Ohne 3D: das fertige Wort und eine einfache Bohle mit dem Firmennamen
    function einfach() {
      const brett = document.createElement('p'), wort = document.createElement('span');
      brett.className = 'brett';
      brett.setAttribute('aria-hidden', 'true');
      wort.dataset.name = 'Ihr Betrieb';
      wort.textContent = LQ.betrieb || 'Ihr Betrieb';
      brett.append(wort);
      ort.append(brett);
      ort.classList.add('ohne-3d');
      const passe = () => { wort.style.fontSize = ''; const k = (ort.clientWidth * 0.9) / Math.max(1, wort.offsetWidth); if (k < 1) wort.style.fontSize = (k * 100).toFixed(1) + '%'; };
      document.fonts.load('60px Klotz', 'Ihr').then(passe, passe);
      addEventListener('resize', passe);
      document.addEventListener('betrieb', () => setTimeout(passe));
    }

    // Zeitfenster der Gruppen im Film
    const FILM = { riss: [0.02, 0.16], schwelle: [0.12, 0.24], staender: [0.2, 0.4], raehm: [0.36, 0.46], balken: [0.42, 0.52], strebe: [0.48, 0.66], first: [0.6, 0.7], sparren: [0.66, 0.84], latte: [0.78, 0.92], baum: [0.9, 0.98] };

    LQ.wenn('webdesign', () => {
      plan = hausplan();
      const { S } = plan;
      const balken = [];
      const zaehler = {};
      plan.teile.forEach((t) => {
        const l = V.lang(V.minus(t.b, t.a));
        const mass = { schwelle: [S, S], staender: [S, S], raehm: [S, S], balken: [S * 0.85, S], strebe: [S * 0.62, S * 0.8], first: [S, S * 1.1], sparren: [S * 0.6, S * 1.05], latte: [S * 0.42, S * 0.3], baum: [0.05, 0.05] }[t.gruppe];
        t.nr = zaehler[t.gruppe] = (zaehler[t.gruppe] || 0) + 1;
        t.m = LQ.strecke(t.a, t.b, t.oben || [0, 1, 0]);
        balken.push({ b: mass[0], h: mass[1], l, stoff: t.gruppe === 'strebe' ? 1 : 0, saat: balken.length * 1.93 + 0.7, kante: Math.min(mass[0], mass[1]) * 0.08 });
      });
      for (const t of plan.teile) t.zahl = zaehler[t.gruppe];
      // Tanne aus kurzen Zweigen und Bändern
      const mitte = [plan.L * 0.62, plan.FIRST + 0.05, 0];
      const w = LQ.wuerfel(5);
      for (let i = 0; i < 54; i++) {
        const h = i / 53, a = i * 2.39996;
        const r = 0.36 * (1 - h) + 0.05;
        const von = V.plus(mitte, [0, 0.28 + h * 0.95, 0]);
        const bis = V.plus(von, [Math.cos(a) * r, -r * 0.42 - 0.02, Math.sin(a) * r]);
        baum.push({ m: LQ.strecke(von, bis), t: 0.92 + h * 0.03 });
        balken.push({ b: 0.05 + 0.03 * w(), h: 0.045, l: V.lang(V.minus(bis, von)), stoff: 2, saat: i, kante: 0.004 });
      }
      for (let i = 0; i < 7; i++) {
        const a = i * 0.9 + 0.3, y = 0.42 + i * 0.11, r = 0.3 * (1 - i / 8) + 0.06;
        const von = V.plus(mitte, [Math.cos(a) * r, y, Math.sin(a) * r]);
        const bis = V.plus(von, [Math.cos(a) * 0.05, -0.3, Math.sin(a) * 0.05]);
        baum.push({ m: LQ.strecke(von, bis), t: 0.955 });
        balken.push({ b: 0.035, h: 0.006, l: 0.3, stoff: 3, saat: i, kante: 0.001 });
      }
      // Ganz vorn im Bild: die Bohle für den Firmennamen
      bohle = balken.length;
      balken.push({ b: 0.17, h: 0.2, l: 5, stoff: 4, saat: 21.4, kante: 0.006 });
      lagen = plan.teile;
      try { b = new LQ.Buehne(canvas, balken, { schatten: 1536, umfang: 5.6, dichteMax: 1.75 }); } catch (e) { einfach(); return; }
      gelandet = lagen.map(() => false);
      document.fonts.load('60px Klotz', 'Ihr').then(() => { B = 0; }, () => {});
    });

    ort.addEventListener('pointerdown', (e) => { if (e.target.closest('input, a, button')) return; zieht = { id: e.pointerId, x: e.clientX }; });
    addEventListener('pointermove', (e) => { if (!zieht || zieht.id !== e.pointerId) return; const d = (e.clientX - zieht.x) / Math.max(320, B) * 3.4; zieht.x = e.clientX; dreh += d; dv = d * 40; ort.classList.add('gedreht'); });
    for (const t of ['pointerup', 'pointercancel']) addEventListener(t, (e) => { if (zieht && zieht.id === e.pointerId) zieht = null; });

    let p0 = -1, still = 0;
    LQ.akt(akt, (p, dt, t) => {
      if (!b) return;
      if (B !== ort.clientWidth || H !== ort.clientHeight || b.guete !== LQ.guete) {
        B = ort.clientWidth; H = ort.clientHeight; still = 0;
        b.groesse();
        hoch = B < 760 ? klemme(H * 0.135, 74, 104) : klemme(H * 0.165, 64, 176);
        ort.style.setProperty('--bohle', hoch.toFixed(0) + 'px');
        schablone();
      }
      if (neu) { neu = false; seit = t; }
      if (!zieht) { dreh += dv * dt; dv *= Math.exp(-dt * 2.6); }
      const vor = p >= p0;
      const ruhig = Math.abs(p - p0) < 1e-5 && Math.abs(dv) < 0.002 && !zieht && !b.stoesse.length && t - seit > 2.6;
      still = ruhig ? still + 1 : 0;
      p0 = p;
      if (still > 4) return;

      const { L, Q, W, FIRST } = plan;
      lagen.forEach((s, i) => {
        const [v, n] = FILM[s.gruppe];
        const einer = (n - v) * 0.42;
        const start = v + (n - v - einer) * ((s.nr - 1) / Math.max(1, s.zahl - 1));
        const k = klemme((p - start) / einer);
        if (k <= 0) { b.setze(i, s.m, 0); gelandet[i] = false; return; }
        const e = 1 - Math.pow(1 - k, 3);
        const rest = 1 - e;
        const r = [0, 0, 0], w = s.nr * 2.4;
        let achse = [0, 0, 1], winkel = 0;
        if (s.gruppe === 'schwelle') { r[1] = rest * 1.6; winkel = rest * 0.12; } else if (s.gruppe === 'staender') { r[1] = rest * 2.6; achse = [Math.sin(w), 0, Math.cos(w)]; winkel = rest * 0.5; } else if (s.gruppe === 'strebe') { r[0] = Math.sign(s.a[0]) * rest * 1.6; r[2] = Math.sign(s.a[2]) * rest * 1.6; achse = [Math.sin(w), 1, Math.cos(w)]; winkel = rest * 2.2; } else if (s.gruppe === 'latte') { r[0] = (s.nr % 2 ? 1 : -1) * rest * 7; r[1] = rest * 0.3; } else if (s.gruppe === 'baum') { r[1] = rest * 2; } else { r[1] = rest * 2.4; r[0] = Math.sin(w) * rest * 0.6; achse = [0, 0, 1]; winkel = Math.sin(w) * rest * 0.25; }
        b.setze(i, k < 1 ? drehe(s, achse, winkel, r) : s.m, 1);
        if (k >= 1 && !gelandet[i]) {
          gelandet[i] = true;
          if (vor && s.gruppe === 'strebe' && !LQ.ruhig.matches) b.stoss(s.a, { wucht: 1.1, spreiz: [0.05, 0.05, 0.05], ton: [0.68, 0.86, 0] }, t);
          if (vor && LQ.klang && s.gruppe !== 'latte') LQ.klang.holz(0.35, 0.8 + (s.nr % 4) * 0.12);
        }
      });
      baum.forEach((z, i) => b.setze(lagen.length + i, z.m, p > z.t ? 1 : 0));

      const schmal = B / H;
      const wink = 0.52 + p * 0.42 + dreh;
      const fov = 0.5;
      const hc = b.c.height / b.dichte, unten = (hoch * 1.14) / hc; // Anteil der Bohle am Bild
      // Abstand so, dass Haus und Richtbaum immer ganz im Bild sind
      const nah = Math.max((B < 760 ? 7.3 : 7.8) / Math.max(schmal, 0.2), 7.4 / (1.06 - unten)) / (2 * Math.tan(fov / 2)) * 0.98;
      const weg = nah * (1.16 - 0.05 * stufe(p, 0.1, 0.9));
      const hoehe = 1.9 + 3.4 * (1 - stufe(p, 0.05, 0.75)) + (schmal < 0.8 ? 1.2 : 0);
      const licht = stufe(p, 0.9, 1);
      const r4 = [];
      const zieh = (i) => stufe(p, FILM.riss[0] + i * 0.016, FILM.riss[0] + 0.05 + i * 0.016);
      const u = 0.55;
      const blass = 1 - stufe(p, 0.5, 0.7) * 0.6;
      [[-L - u, -Q, L + u, -Q], [L + u, Q, -L - u, Q], [-L, -Q - u, -L, Q + u], [L, Q + u, L, -Q - u], [-L, -Q, L, Q], [-L, Q, L, -Q]].forEach((l, i) => r4.push({ linie: l, bis: zieh(i), staerke: (i > 3 ? 0.5 : 1) * blass }));
      const schatten = Math.min(1, stufe(p, 0.12, 0.22));
      const auge = [Math.sin(wink) * weg, hoehe + 0.4, Math.cos(wink) * weg];
      const ziel = [0, (schmal < 0.8 ? 3.5 : 2.42), 0];
      const heben = schmal < 0.8 ? (B < 760 ? 0.02 : 0.06) + unten * 0.6 : unten;

      // Die Bohle liegt immer unten vor der Kamera, egal wohin sich das Haus dreht
      const hinten = V.eins(V.minus(auge, ziel)), rechts = V.eins(V.kreuz([0, 1, 0], hinten)), auf = V.kreuz(hinten, rechts);
      const fern = 3, sicht = 2 * fern * Math.tan(fov / 2);
      const k = ((hoch / hc) * sicht) / 0.2;
      const mi = V.plus(V.plus(auge, hinten, -(fern + 0.085 * k)), auf, (((hoch - 7) / hc - 1 - heben) * sicht) / 2);
      b.setze(bohle, [0, 1, 2].flatMap((i) => [-hinten[i] * k, auf[i] * k, rechts[i] * k, mi[i]]), 1);
      const zeitig = LQ.ruhig.matches ? 9 : t - seit;
      const front = Math.min(klemme((p - 0.6) / 0.27) * 1.35, Math.max(0, zeitig - 0.45) * 1.05);
      const weite = (sicht * b.seite) / 2 / k;
      if (front > front0 && front < 1 && front > 0.06 && t - funke > 0.11 && !LQ.ruhig.matches) {
        funke = t;
        b.stoss(V.plus(V.plus(mi, hinten, 0.1 * k), rechts, (front * 2 - 1) * weite * k), { wucht: 0.62, spreiz: [0.01, 0.05 * k, 0.01], ton: [1, 0.66, 0.24], zahl: 11, korn: 0.42 }, t);
      }
      front0 = front;
      ort.classList.toggle('steht', p > 0.94);
      b.zeichne({
        auge, ziel, fov,
        versatz: [0, heben],
        brand: [front, weite, front < 1.3 ? 0.9 + 0.1 * Math.sin(t * 23) : 0, unscharf],
        anriss: Math.min(klemme((p - 0.03) / 0.16), Math.max(0, zeitig) * 2.4),
        zeit: t,
        sonne: [Math.sin(wink - 0.95) * 0.9, 1.05, Math.cos(wink - 0.95) * 0.9],
        schattenMitte: [0, FIRST * 0.4, 0],
        sonneFarbe: [1.62, 1.42, 1.16], himmel: [0.56, 0.56, 0.54], grund: [0.44, 0.37, 0.28],
        lampe: [0, W * 0.62, 0], lampeFarbe: [licht * 1.5, licht * 0.95, licht * 0.4],
        dunkel: 0.55, fuesse: schatten ? [[0, Q, L, 0.07], [0, -Q, L, 0.07], [L, 0, 0.07, Q], [-L, 0, 0.07, Q]] : [],
        risse: r4, kreide: [0.42, 0.60, 0],
      });
    });
    // Drehung um die eigene Mitte, damit Balken beim Einsetzen nicht wegwandern
    const drehe = (s, achse, winkel, weg) => {
      const mi = V.misch(s.a, s.b, 0.5);
      const m0 = s.m.slice();
      m0[3] = 0; m0[7] = 0; m0[11] = 0;
      return LQ.versetzt(m0, achse, winkel, [mi[0] + weg[0], mi[1] + weg[1], mi[2] + weg[2]]);
    };
  };

  /* ---------- Leiste: welche Idee gerade läuft ---------- */
  LQ.teile.Leiste = function () {
    const akte = [...document.querySelectorAll('.akt')];
    const nr = $('#leiste .l-nr');
    const text = $('#leiste .l-text');
    const weiter = $('#weiter');
    const SAETZE = ['Ihr Name entsteht beim Streichen.', 'Erst im Dunkeln merkt man, wofür man Sie braucht.', 'Man fühlt es, bevor man es liest.', 'Ihr Name, ins Holz gebrannt.'];
    let jetzt = 0;
    LQ.beimScrollen($('#ideen'), (h) => {
      let n = 0;
      akte.forEach((a, i) => { if (a.getBoundingClientRect().top < h * 0.5) n = i; });
      if (n === jetzt) return;
      jetzt = n;
      nr.textContent = `Idee ${n + 1} von 4`;
      text.textContent = SAETZE[n];
      weiter.href = '#' + (akte[n + 1] ? akte[n + 1].id : 'fuenfte');
    });
  };
})();

/* schnur.js
   Die Schlagschnur: ein gespanntes Seil mit echter Physik.
   Buchstaben stehen darauf, Schilder hängen daran, Kreidestaub fliegt beim Loslassen.
   Im Einstieg hängt die Schnur erst durch. Wer daran zieht, spannt sie, und das Wort wechselt im Flug.
   Schilder mit Rollo (rollo.js) lassen sich selbst anfassen und ausziehen.

   Aufbau
   1  Kreide        Staubtextur für die Füße der Buchstaben
   2  Leinwand      WebGL: Schnur, Staub und ein Satz aus Staub (mit einfachem 2D-Ersatz)
   3  Schnur        Seil, Buchstaben, Schilder, Bedienung                         */
(function () {
  'use strict';

  const LQ = window.LQ;
  const { klemme, zufall, programm } = LQ;
  const N = 128;            // Knoten im Seil

  /* ---------- 1  Kreide ---------- */

  // Zeichnet Kreidekörner in einen Streifen: unten dicht, nach oben ausdünnend.
  function kreideStreifen(korn) {
    const c = document.createElement('canvas');
    c.width = 900;
    c.height = 120;
    const g = c.getContext('2d');
    for (let i = 0; i < korn; i++) {
      const hoch = Math.pow(Math.random(), 5.5);
      const s = Math.random() < 0.8 ? 1.3 : 2.2;
      g.fillStyle = `rgba(204,255,0,${zufall(0.35, 1).toFixed(2)})`;
      g.fillRect(Math.random() * c.width, c.height - 24 - hoch * 80 + zufall(-2, 16), s, s);
    }
    return c.toDataURL('image/png');
  }

  /* ---------- 2  Leinwand ---------- */

  const VS_SEIL = `#version 300 es
  in vec2 ort; in vec2 lauf; uniform vec2 feld; out vec2 vLauf;
  void main(){ vLauf = lauf; vec2 p = ort / feld * 2. - 1.; gl_Position = vec4(p.x, -p.y, 0., 1.); }`;

  // Gedrehte Kordel mit Fusseln. Bewusst matt, kein Leuchten.
  const FS_SEIL = `#version 300 es
  precision highp float;
  in vec2 vLauf; uniform float kraft; uniform float halb; uniform float puder; out vec4 farbe;
  float h(vec2 p){ return fract(sin(dot(floor(p), vec2(127.1, 311.7))) * 43758.5453); }
  void main(){
    float d = abs(vLauf.y);
    float kern = 1. - smoothstep(halb - .6, halb + .5, d);
    float dreh = .5 + .5 * sin(vLauf.x * .95 + vLauf.y * 1.7);
    vec3 ton = mix(vec3(.60, .77, .02), vec3(.83, 1., .10), dreh);
    float korn = step(h(vLauf * 1.7), puder * exp(-d * d / (9. + 22. * puder))) * (.35 + .5 * h(vLauf * 1.7 + 9.));
    float a = max(kern, korn * (1. - kern)) * kraft;
    farbe = vec4(mix(vec3(.8, 1., 0.), ton, kern) * a, a);
  }`;

  // Jedes Korn kennt seine Bahn im Voraus: Position ist eine Funktion der Zeit.
  // Dadurch kosten auch zehntausende Körner keine Rechenzeit im Hauptthread.
  // seil ist die Form der Schnur in dem Moment, in dem sich der Staub löst: Er startet dort, wo sie gerade ist.
  const VS_STAUB = `#version 300 es
  in vec4 a; in vec4 b;
  uniform vec2 feld; uniform float zeit, hub, zug, hoehe, breite, dichte, wurf;
  uniform vec4 seil[${N / 4}];
  out float vA; out float vWeich;
  float durchhang(int i){ return seil[i >> 2][i & 3]; }
  void main(){
    float x0 = a.x * breite;
    float k = a.x * ${N - 1}.; int i = int(k);
    float y0 = hoehe + mix(durchhang(i), durchhang(min(i + 1, ${N - 1})), k - float(i));
    float form = x0 < zug ? x0 / max(zug, 1.) : (breite - x0) / max(breite - zug, 1.);
    form = .06 + .94 * form * form;
    float wucht = hub * form * (.12 + .88 * b.x * b.x);
    float winkel = (a.y - .5) * 1.7;
    float seite = a.z < .64 ? -wurf : wurf;
    vec2 v = vec2(sin(winkel) * .7, seite * cos(winkel)) * wucht * 11.;
    float brems = 2.6 + 3.4 * b.y;
    vec2 p = vec2(x0, y0) + v * (1. - exp(-brems * zeit)) / brems;
    float wirbel = zeit * (5. + 13. * b.x) * (.35 + hub / 90.);
    p += vec2(sin(p.y * .019 + a.w * 6.28 + zeit * 1.4) + .5 * sin(p.y * .047 - zeit * 1.9),
              cos(p.x * .015 + b.z * 6.28 - zeit * 1.1) + .5 * cos(p.x * .039 + zeit * 1.6)) * wirbel;
    p.y += 7. * zeit * zeit * (.3 + b.w);
    float leben = .7 + 3.2 * b.y * (.4 + hub / 130.);
    float rest = clamp(1. - zeit / leben, 0., 1.);
    bool wolke = b.w > .955;
    vWeich = wolke ? 1. : 0.;
    vA = smoothstep(0., .02, zeit) * rest * rest * (wolke ? .02 * form * smoothstep(20., 90., hub) : (.35 + .65 * b.z) * (.25 + .75 * smoothstep(0., .22, form)));
    vec2 q = p / feld * 2. - 1.;
    gl_Position = vec4(q.x, -q.y, 0., 1.);
    gl_PointSize = dichte * (wolke ? 50. + 130. * b.x : .9 + 1.7 * b.z * b.z);
    if (rest <= 0.) gl_Position = vec4(2., 2., 0., 1.);
  }`;
  const FS_STAUB = `#version 300 es
  precision mediump float;
  in float vA; in float vWeich; out vec4 farbe;
  void main(){
    float d = length(gl_PointCoord - .5) * 2.;
    float a = vA * (vWeich > .5 ? pow(max(0., 1. - d), 2.) : 1. - smoothstep(.55, 1., d));
    farbe = vec4(vec3(.82, 1., .08) * a, a);
  }`;

  // Der letzte Satz wird mit Kreide geschrieben: Jedes Korn löst sich von der Schnur und rieselt an seinen Platz.
  // weg läuft erst los, wenn der Satz wieder verschwinden soll. Dann fällt er als Staub herunter.
  const VS_SCHRIFT = `#version 300 es
  in vec2 ort; in float wann; in vec4 z;
  uniform vec2 feld; uniform float zeit, weg, rest, hoehe, breite, dichte, weit;
  uniform vec4 seil[${N / 4}];
  out float vA;
  float durchhang(int i){ return seil[i >> 2][i & 3]; }
  void main(){
    float x0 = clamp(ort.x + (z.x - .5) * weit, 2., breite - 2.);
    float k = x0 / breite * ${N - 1}.; int i = int(k);
    float y0 = hoehe + mix(durchhang(i), durchhang(min(i + 1, ${N - 1})), k - float(i));
    float t = clamp((zeit - wann - z.y * .34) / (.62 + .7 * z.z), 0., 1.);
    vec2 p = vec2(mix(x0, ort.x, 1. - pow(1. - t, 2.4)), mix(y0, ort.y, t * t * (3. - 2. * t)));
    float wirbel = 4. * t * (1. - t) * (6. + 26. * z.w);
    p += vec2(sin(p.y * .033 + z.w * 6.28 + zeit * 2.6), cos(p.x * .024 + z.x * 6.28 + zeit * 2.2)) * wirbel;
    float ab = max(0., weg - z.y * .3 - wann * .3);
    p += vec2((z.x - .5) * 70. * ab + sin(ab * 5. + z.w * 6.28) * 14. * ab, 330. * ab * ab * (.35 + z.w));
    vA = smoothstep(0., .1, t) * (.55 + .45 * z.w) * (1. - smoothstep(.2, 1., ab)) * rest;
    vec2 q = p / feld * 2. - 1.;
    gl_Position = vA > 0. ? vec4(q.x, -q.y, 0., 1.) : vec4(2., 2., 0., 1.);
    gl_PointSize = dichte * (1. + .9 * z.w * z.w);
  }`;
  const FS_SCHRIFT = `#version 300 es
  precision mediump float;
  in float vA; out vec4 farbe;
  void main(){ float a = vA * (1. - smoothstep(.6, 1., length(gl_PointCoord - .5) * 2.)); farbe = vec4(vec3(.8, 1., 0.) * a, a); }`;

  class Leinwand {
    constructor(canvas, knoten, koerner) {
      this.c = canvas;
      this.knoten = knoten;
      this.koerner = koerner;
      this.stoesse = [];
      this.puder = 0;
      const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false });
      if (!gl) {
        this.g = canvas.getContext('2d');
        return;
      }
      this.gl = gl;
      this.seil = programm(gl, VS_SEIL, FS_SEIL);
      this.staub = programm(gl, VS_STAUB, FS_STAUB);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

      this.streifen = new Float32Array(knoten * 8);
      this.vaoSeil = gl.createVertexArray();
      gl.bindVertexArray(this.vaoSeil);
      this.vboSeil = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.vboSeil);
      gl.bufferData(gl.ARRAY_BUFFER, this.streifen.byteLength, gl.DYNAMIC_DRAW);
      for (const [name, versatz] of [['ort', 0], ['lauf', 8]]) {
        const l = gl.getAttribLocation(this.seil.p, name);
        gl.enableVertexAttribArray(l);
        gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 16, versatz);
      }

      const saat = new Float32Array(koerner * 8);
      for (let i = 0; i < saat.length; i++) saat[i] = Math.random();
      this.vaoStaub = gl.createVertexArray();
      gl.bindVertexArray(this.vaoStaub);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, saat, gl.STATIC_DRAW);
      for (const [name, versatz] of [['a', 0], ['b', 16]]) {
        const l = gl.getAttribLocation(this.staub.p, name);
        gl.enableVertexAttribArray(l);
        gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 32, versatz);
      }
    }

    groesse(w, h) {
      this.dichte = Math.min(window.devicePixelRatio || 1, w * h > 700000 ? 1.5 : 2);
      this.w = w;
      this.h = h;
      this.c.width = Math.round(w * this.dichte);
      this.c.height = Math.round(h * this.dichte);
    }

    // seil: Form der Schnur, aus der sich der Staub löst · wurf: 1 vor allem nach oben, -1 nach unten
    stoss(zeit, hub, zug, anteil, seil, wurf = 1) {
      if (!this.gl) return;
      this.stoesse.push({ zeit, hub, zug, anteil, wurf, seil: Float32Array.from(seil) });
      if (this.stoesse.length > 6) this.stoesse.shift();
    }

    // koerner: je sieben Werte (Ziel x und y, Beginn, vier Zufallszahlen) · weit: So breit streut die Herkunft
    schreibe(zeit, koerner, dauer, weit, seil, tempo) {
      const gl = this.gl;
      if (!gl) return;
      if (!this.satz) {
        this.satz = programm(gl, VS_SCHRIFT, FS_SCHRIFT);
        this.vaoSatz = gl.createVertexArray();
        this.vboSatz = gl.createBuffer();
        gl.bindVertexArray(this.vaoSatz);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.vboSatz);
        for (const [name, zahl, versatz] of [['ort', 2, 0], ['wann', 1, 8], ['z', 4, 12]]) {
          const l = gl.getAttribLocation(this.satz.p, name);
          gl.enableVertexAttribArray(l);
          gl.vertexAttribPointer(l, zahl, gl.FLOAT, false, 28, versatz);
        }
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, this.vboSatz);
      gl.bufferData(gl.ARRAY_BUFFER, koerner, gl.STATIC_DRAW);
      this.schrift = { zeit, dauer, weit, tempo, zahl: koerner.length / 7, seil: Float32Array.from(seil), weg: 0 };
    }

    // Solange am Satz noch etwas rieselt, muss weitergezeichnet werden
    rieselt(jetzt) {
      const s = this.schrift;
      if (!s) return false;
      return s.weg ? jetzt - s.weg < 2 : jetzt - s.zeit < s.dauer + 1.6;
    }

    zeichneSatz(jetzt, basis) {
      const s = this.schrift;
      if (!s) return;
      const gl = this.gl;
      const u = this.satz.u;
      const t = (jetzt - s.zeit) * s.tempo;
      gl.useProgram(this.satz.p);
      gl.bindVertexArray(this.vaoSatz);
      gl.uniform2f(u.feld, this.w, this.h);
      gl.uniform1f(u.zeit, t);
      gl.uniform1f(u.weg, s.weg ? jetzt - s.weg : 0);
      // Liegt der Staub, übernimmt der echte Text
      gl.uniform1f(u.rest, s.weg ? 1 : 1 - LQ.stufe(t, s.dauer + 0.2, s.dauer + 1.5));
      gl.uniform1f(u.hoehe, basis);
      gl.uniform1f(u.breite, this.w);
      gl.uniform1f(u.dichte, this.dichte);
      gl.uniform1f(u.weit, s.weit);
      gl.uniform4fv(u.seil, s.seil);
      gl.drawArrays(gl.POINTS, 0, s.zahl);
    }

    // bilder: mehrere Seilstellungen innerhalb eines Frames, ergibt echte Bewegungsunschärfe
    zeichne(jetzt, basis, bilder, bis, halb) {
      if (!this.gl) return this.zeichne2d(basis, bilder[bilder.length - 1], bis, halb);
      const gl = this.gl;
      gl.viewport(0, 0, this.c.width, this.c.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      gl.useProgram(this.seil.p);
      gl.uniform2f(this.seil.u.feld, this.w, this.h);
      gl.uniform1f(this.seil.u.halb, halb);
      gl.uniform1f(this.seil.u.puder, this.puder);
      gl.bindVertexArray(this.vaoSeil);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.vboSeil);
      const n = this.knoten;
      const dx = this.w / (n - 1);
      const rand = halb + 11;
      // Weit auseinander liegende Stellungen werden durchsichtiger, ruhige bleiben satt.
      let weg = 0;
      for (let i = 0; i < n; i += 8) weg = Math.max(weg, Math.abs(bilder[0][i] - bilder[bilder.length - 1][i]));
      const schleier = weg > halb;
      const satz = schleier ? bilder : [bilder[bilder.length - 1]];
      gl.uniform1f(this.seil.u.kraft, schleier ? Math.max(0.2, 1.25 / satz.length) : 1);
      const letzte = klemme(Math.round(bis * (n - 1)) + 1, 0, n);
      for (const y of satz) {
        let s = 0;
        for (let i = 0; i < n; i++) {
          const steig = (y[Math.min(n - 1, i + 1)] - y[Math.max(0, i - 1)]) / (2 * dx);
          const l = Math.hypot(1, steig);
          const nx = (-steig / l) * rand;
          const ny = (1 / l) * rand;
          const x = i * dx;
          s += i ? Math.hypot(dx, y[i] - y[i - 1]) : 0;
          const o = i * 8;
          const f = this.streifen;
          f[o] = x - nx; f[o + 1] = basis + y[i] - ny; f[o + 2] = s; f[o + 3] = -rand;
          f[o + 4] = x + nx; f[o + 5] = basis + y[i] + ny; f[o + 6] = s; f[o + 7] = rand;
        }
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.streifen);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, letzte * 2);
      }

      gl.useProgram(this.staub.p);
      gl.bindVertexArray(this.vaoStaub);
      gl.uniform2f(this.staub.u.feld, this.w, this.h);
      gl.uniform1f(this.staub.u.hoehe, basis);
      gl.uniform1f(this.staub.u.breite, this.w);
      gl.uniform1f(this.staub.u.dichte, this.dichte);
      this.stoesse = this.stoesse.filter((s) => jetzt - s.zeit < 5);
      for (const s of this.stoesse) {
        gl.uniform1f(this.staub.u.zeit, jetzt - s.zeit);
        gl.uniform1f(this.staub.u.hub, s.hub);
        gl.uniform1f(this.staub.u.zug, s.zug);
        gl.uniform1f(this.staub.u.wurf, s.wurf);
        gl.uniform4fv(this.staub.u.seil, s.seil);
        gl.drawArrays(gl.POINTS, 0, Math.round(this.koerner * s.anteil));
      }
      this.zeichneSatz(jetzt, basis);
    }

    zeichne2d(basis, y, bis, halb) {
      const g = this.g;
      const n = this.knoten;
      g.setTransform(this.dichte, 0, 0, this.dichte, 0, 0);
      g.clearRect(0, 0, this.w, this.h);
      g.strokeStyle = '#ccff00';
      g.lineWidth = halb * 2;
      g.beginPath();
      for (let i = 0; i < Math.round(bis * n); i++) g.lineTo((i / (n - 1)) * this.w, basis + y[i]);
      g.stroke();
    }
  }

  /* ---------- 3  Schnur ---------- */

  const TON = 7.5;          // Grundschwingung in Hertz: langsam genug, um sie zu sehen
  const SCHRITT = 1 / (2 * N * TON * 1.3);
  const FEDER = Math.pow(2 * N * TON, 2);
  const BILDER = 6;
  const STAND = 0.95;       // Buchstaben stehen fast genau im Winkel der Schnur
  const TIEFER = 0.7;       // So viel vom vollen Zugweg geht eine durchhängende Schnur noch nach unten
  const ZUPFER = [[0, 0.4, 0.75], [0.74, 1.2, 1]]; // Einladung zum Ziehen: von, bis (Sekunden) und wie tief
  const PRALL = 0.1;        // Sekunden vom Loslassen, bis die Schnur oben umkehrt: Dann prallen zwei Schilder zusammen

  class Schnur {
    /* ort: Abschnitt · text: Zeile, die darauf steht · schilder: Links, die daran hängen
       wende: { locker, straff } sind zwei gleich lange Wörter. Das erste steht da, solange die
       Schnur durchhängt, das zweite, sobald sie gespannt ist.
       haelt: Der Auftritt wartet, bis los() ihn freigibt.
       staubt: Fährt die Maus an der Schnur entlang oder darüber, rieselt sichtbar Kreide herunter.
       zug: Hinweis unter der Schnur. Ein Finger, der darauf landet, greift die Schnur ebenso.
       gerissen: Die Schnur ist losgeschnappt · gezogen: Jemand hat an einem Schild gezogen und losgelassen
       anhang: hängt sich unter die Schilder, sobald verbinde() aus zweien eines gemacht hat · eins: dieser Moment */
    constructor({ ort, canvas, text, schilder = [], auftritt = false, haelt = false, wende = null, gerissen, gezogen, anhang = null, zug = null, staubt = false, eins }) {
      this.ort = ort;
      this.text = text;
      this.gerissen = gerissen || (() => {});
      this.gezogenesSchild = gezogen || (() => {});
      this.anhang = anhang && { el: anhang, x: 0, tief: 0, hub: 0 };
      this.eins = eins || (() => {});
      this.zug = zug;
      this.staubt = staubt;
      this.bund = null;
      this.naehe = 0;       // Wie weit zwei Schilder schon beim Ziehen aufeinander zurutschen, 1 ist beieinander
      this.schilder = schilder.map((el, i) => ({ el, i, rutsch: 0, zu: 0, w: 0, wv: 0, d: 0, dv: 0, k: 0, kv: 0, rollo: el.querySelector('.bogen') ? new LQ.Rollo(el) : null }));
      this.y = new Float32Array(N);
      this.v = new Float32Array(N);
      this.masse = new Float32Array(N).fill(1);
      this.last = new Float32Array(N);
      this.bilder = Array.from({ length: BILDER }, () => new Float32Array(N));
      this.griff = null;
      this.zupfer = null;
      this.zeit = 0;
      this.bis = 1;
      this.auftritt = auftritt && !LQ.ruhig.matches;
      this.haelt = haelt && this.auftritt;
      this.korn = 0;
      this.wende = wende && { locker: wende.locker.replace(/\s/g, ''), straff: wende.straff.replace(/\s/g, '') };
      this.ist = wende ? 'locker' : 'straff';
      this.locker = 0.1;    // Spannung der durchhängenden Schnur, 1 ist straff. Ergibt sich aus --sack im Stil.
      this.spannung = this.zielSpannung = wende ? this.locker : 1;
      this.sichtbar = false;
      this.ruhe = 0;

      this.zerlege();
      const klein = Math.min(window.innerWidth, window.innerHeight) < 700;
      try {
        this.bild = new Leinwand(canvas, N, klein ? 15000 : 30000);
      } catch (e) {
        const ersatz = canvas.cloneNode();
        canvas.replaceWith(ersatz);
        this.bild = Object.assign(Object.create(Leinwand.prototype), { c: ersatz, g: ersatz.getContext('2d'), knoten: N, stoesse: [], puder: 0 });
      }
      this.miss();
      if (this.auftritt) this.beginne();
      this.bediene();

      new ResizeObserver(() => { this.miss(); this.wecke(); }).observe(ort);
      new IntersectionObserver((e) => {
        this.sichtbar = e[0].isIntersecting;
        if (this.sichtbar) this.wecke();
      }).observe(ort);
    }

    /* Text in einzelne Buchstaben zerlegen. Vorleseprogramme bekommen weiter den ganzen Satz. */
    zerlege() {
      const satz = this.text.textContent.replace(/\s+/g, ' ').trim();
      const probe = document.createElement('canvas').getContext('2d');
      const stil = getComputedStyle(this.text);
      probe.font = `${stil.fontWeight} 200px ${stil.fontFamily}`;
      const breit = (t) => probe.measureText(t).width / 200;
      const huelle = document.createElement('span');
      huelle.setAttribute('aria-hidden', 'true');
      this.zeichen = [];
      const wort = (knoten) => {
        for (const stueck of knoten.textContent.split(/(\s+)/)) {
          if (!stueck) continue;
          if (/^\s+$/.test(stueck)) { huelle.append(' '); continue; }
          const w = document.createElement('span');
          w.className = 'w';
          let vor = '';
          for (const z of stueck) {
            const s = document.createElement('span');
            const g = document.createElement('span');
            s.className = 'z';
            g.className = 'g';
            g.textContent = z;
            s.append(g);
            // Unterschneidung nachbauen, die beim Zerlegen verloren geht
            if (vor) s.style.marginLeft = (breit(vor + z) - breit(vor) - breit(z)).toFixed(4) + 'em';
            vor = z;
            w.append(s);
            this.zeichen.push({ el: s, g, anfang: w.childElementCount === 1, y: 0, v: 0, r: 0, rv: 0, dx: 0, zeile: 0, deckel: 0, frei: 0 });
          }
          huelle.append(w);
        }
      };
      for (const k of [...this.text.childNodes]) {
        if (k.nodeType === 3) wort(k);
        else huelle.append(k.cloneNode(true));
      }
      this.breit = breit;
      const lot = document.createElement('i');
      lot.className = 'lot';
      huelle.append(lot);
      this.lot = lot;
      this.latte = document.createElement('i');
      this.latte.className = 'latte';
      huelle.append(this.latte);
      const vorlesen = document.createElement('span');
      vorlesen.className = 'nur-vorlesen';
      vorlesen.textContent = satz;
      this.text.replaceChildren(vorlesen, huelle);
    }

    miss() {
      if (!this.ort.offsetWidth) return; // gerade ausgeblendet
      this.vermesse();
      this.setzeRuhe();
    }

    /* Maße und Lasten aufnehmen, ohne die laufende Bewegung anzufassen */
    vermesse() {
      // Der Platz für die ausgerollten Schilder ist immer frei gehalten. So springt beim Öffnen nichts.
      const rollos = this.schilder.filter((s) => s.rollo).map((s) => { s.rollo.miss(); return s.rollo.lang; });
      if (rollos.length) this.ort.style.setProperty('--lang', Math.max(...rollos) + 'px');
      const o = this.ort.getBoundingClientRect();
      this.breite = o.width;
      this.hoch = o.height;
      for (const z of this.zeichen) z.el.style.transform = '';
      const lot = this.lot.getBoundingClientRect();
      this.schrift = parseFloat(getComputedStyle(this.text).fontSize);
      this.halb = klemme(this.schrift / 90, 1.4, 2.6);
      this.basis = lot.bottom - o.top + this.halb;
      this.zugweg = klemme(this.hoch * 0.16, 90, 150);
      this.schwere = klemme(30 * this.schrift, 1500, 8200);
      this.schwung = this.breite < 640 ? 2.6 : 5;

      const oben = [];
      for (const z of this.zeichen) {
        const r = z.el.getBoundingClientRect();
        z.x = r.left - o.left + r.width / 2;
        z.weit = r.width;
        z.knoten = klemme(Math.round((z.x / this.breite) * (N - 1)), 1, N - 2);
        z.oben = r.top - o.top;
        if (!oben.some((t) => Math.abs(t - r.top) < 4)) oben.push(r.top);
        z.g.style.setProperty('--kx', (-(r.left - o.left)).toFixed(0) + 'px');
      }
      oben.sort((a, b) => b - a);
      for (const z of this.zeichen) {
        const t = z.oben + o.top;
        z.zeile = oben.findIndex((h) => Math.abs(h - t) < 4);
        z.el.classList.toggle('oben', z.zeile > 0); // Kreide gibt es nur für die Zeile auf der Schnur
      }
      this.zeilen = oben.length;

      // Das Eigengewicht gibt der Schnur ihren runden Bauch. Buchstaben und Schilder ziehen ihn nur etwas zu sich.
      this.masse.fill(1);
      this.last.fill(1 / N);
      for (const z of this.zeichen) if (z.zeile === 0) this.trage(z.knoten, (0.35 * z.weit) / this.breite, 0);
      const [eins, zwei] = this.schilder;
      if (this.anhang) eins.zu = -(zwei.zu = (eins.el.offsetLeft + eins.el.offsetWidth - zwei.el.offsetLeft) / 2);
      for (const s of this.schilder) {
        s.el.style.setProperty('--faden', '0px');
        const el = s.el;
        const links = el.offsetLeft + el.offsetParent.getBoundingClientRect().left - o.left;
        const obenS = el.offsetTop + el.offsetParent.getBoundingClientRect().top - o.top;
        s.x = links + el.offsetWidth / 2;
        s.faden = Math.max(8, obenS - this.basis);
        s.lang = s.kurz = s.faden + el.offsetHeight * 0.62;
        this.ruecke(s, this.bund ? this.bund.weg : this.naehe);
        el.style.setProperty('--faden', s.faden.toFixed(1) + 'px');
        this.trage(s.knoten, (0.4 * el.offsetWidth) / this.breite, 13);
      }
      if (this.anhang) {
        const { el } = this.anhang, r = el.offsetParent.getBoundingClientRect();
        this.anhang.x = r.left - o.left + el.offsetLeft + el.offsetWidth / 2;
        this.anhang.tief = r.top - o.top + el.offsetTop - this.basis;
        this.anhang.hub = el.offsetHeight + 8;
        el.style.transformOrigin = `50% ${(-this.anhang.tief).toFixed(1)}px`;
      }
      // Lasten so eichen, dass die straffe Schnur nur ein paar Pixel nachgibt und die lockere so tief hängt wie --sack
      this.straff = this.gleichgewicht(this.last);
      const tief = Math.max(...this.straff, 1e-9);
      const ziel = klemme(this.breite * 0.0068, 4.2, 9);
      for (let i = 0; i < N; i++) { this.last[i] *= ziel / tief; this.straff[i] *= ziel / tief; }
      const war = this.locker;
      this.locker = klemme(ziel / Math.max(this.latte.offsetHeight, 1), 0.03, 0.6);
      if (this.zielSpannung === war) this.zielSpannung = this.locker;
      this.bild.groesse(this.breite, this.hoch);
    }

    /* Eine Last verteilt sich auf ihre Umgebung. An einem einzigen Knoten würde das Seil abknicken. */
    trage(k, gewicht, masse) {
      const verteile = (feld, menge, weit) => {
        const g = (i) => Math.exp(-Math.pow((i - k) / weit, 2) / 2);
        let summe = 0;
        for (let i = 1; i < N - 1; i++) summe += g(i);
        for (let i = 1; i < N - 1; i++) feld[i] += (menge * g(i)) / summe;
      };
      verteile(this.last, gewicht, N * 0.075);
      if (masse) verteile(this.masse, masse, 2.4);
    }

    /* Form des ruhenden Seils unter Last: direkte Lösung des Tridiagonalsystems */
    gleichgewicht(last) {
      const c = new Float64Array(N);
      const d = new Float64Array(N);
      const y = new Float64Array(N);
      for (let i = 1; i < N - 1; i++) {
        const m = -2 - (i > 1 ? c[i - 1] : 0);
        c[i] = 1 / m;
        d[i] = (-last[i] / FEDER - (i > 1 ? d[i - 1] : 0)) / m;
      }
      for (let i = N - 2; i > 0; i--) y[i] = d[i] - c[i] * (i < N - 2 ? y[i + 1] : 0);
      return y;
    }

    lage(i) { return this.straff[i] / this.spannung; }

    /* Höhe der Schnur an einer Stelle, auch zwischen zwei Knoten */
    hoeheBei(x) {
      const y = this.bilder[BILDER - 1], u = klemme(x / this.breite) * (N - 1), i = Math.min(N - 2, Math.floor(u));
      return y[i] + (y[i + 1] - y[i]) * (u - i);
    }

    ruecke(s, weg) {
      s.rutsch = s.zu * weg;
      s.knoten = klemme(Math.round(((s.x + s.rutsch) / this.breite) * (N - 1)), 2, N - 3);
    }

    setzeRuhe() {
      this.spannung = this.zielSpannung;
      for (let i = 0; i < N; i++) this.y[i] = this.lage(i);
      this.v.fill(0);
      for (const b of this.bilder) b.set(this.y);
      for (const z of this.zeichen) if (!z.start) { z.y = this.y[z.knoten] * (1 - z.zeile * 0.14); z.v = 0; }
    }

    beginne() {
      this.bis = 0;
      this.zeit = 0;
      this.y.fill(0);
      for (const [i, z] of this.zeichen.entries()) {
        z.start = 0.3 + z.zeile * 0.14 + i * 0.045 + zufall(0, 0.03);
        z.y = -(z.oben + this.schrift * 2.2);
        z.v = 0;
        z.r = zufall(-0.5, 0.5);
        z.rv = -z.r * 1.7;
        z.deckel = this.schrift * 3.2;
        z.el.style.opacity = 0;
      }
      for (const s of this.schilder) { s.start = 0.62 + s.i * 0.12; s.k = -1.62; s.kv = 0; s.el.style.opacity = 0; }
    }

    /* eile unter 1: Die Buchstaben fallen dichter hintereinander */
    los(eile = 1) {
      if (!this.haelt) return false;
      this.haelt = false;
      for (const z of [...this.zeichen, ...this.schilder]) z.start *= eile;
      this.wecke();
      return true;
    }

    wecke() {
      this.ruhe = 0;
      if (this.laeuft || !this.sichtbar || this.haelt) return;
      this.laeuft = true;
      this.vorher = performance.now();
      const lauf = (t) => {
        if (!this.sichtbar || !this.ort.offsetWidth) { this.laeuft = false; return; }
        const dt = klemme((t - this.vorher) / 1000, 0.001, 0.034);
        this.vorher = t;
        this.rechne(dt);
        this.zeige();
        if (this.ruhe > 0.6) { this.laeuft = false; return; }
        requestAnimationFrame(lauf);
      };
      requestAnimationFrame(lauf);
    }

    rechne(dt) {
      this.zeit += dt;
      const { y, v, masse, last } = this;
      const schritte = Math.ceil(dt / SCHRITT);
      const h = dt / schritte;
      this.vonSelbst(dt);
      const hand = this.griff || this.zupfen(dt);
      if (this.griff && this.griff.reif && this.griff.y - this.griff.start > 0.8 * (this.griff.ziel - this.griff.start)) this.lasse();
      this.spannung += (this.zielSpannung - this.spannung) * Math.min(1, dt * 16);
      const feder = FEDER * this.spannung;
      const wucht = this.bund && this.bund.t < 0.7 ? 7 : 0; // das schwere gemeinsame Schild schluckt den Schwung
      const brems = hand ? 60 : 4.6 + wucht + 5 * (1 - this.spannung); // locker schwingt sie schneller aus
      const innen = hand ? 400 : 52;
      const proBild = schritte / BILDER;
      let bild = 0;
      const buehne = this.auftritt && this.bis < 1;

      if (this.auftritt) {
        this.bis = klemme(this.zeit / 0.38, 0, 1);
        this.bis = 1 - Math.pow(1 - this.bis, 3);
        if (!this.gespannt && this.bis >= 1) {
          // Die Schnur ist drüben eingehakt und strafft sich.
          this.gespannt = true;
          for (let i = 1; i < N - 1; i++) v[i] += Math.sin((i / (N - 1)) * Math.PI) * -260;
        }
      }

      for (let s = 0; s < schritte; s++) {
        if (hand) {
          hand.y += (hand.ziel - hand.y) * Math.min(1, h * (hand.mit ? 15 : 38));
          y[hand.k] = hand.y;
          v[hand.k] = 0;
        }
        for (let i = 1; i < N - 1; i++) {
          if (hand && i === hand.k) continue;
          const zug = feder * (y[i - 1] - 2 * y[i] + y[i + 1]) + innen * (v[i - 1] - 2 * v[i] + v[i + 1]);
          v[i] += ((buehne ? 0 : zug + last[i]) / masse[i] - brems * v[i]) * h;
        }
        for (let i = 1; i < N - 1; i++) y[i] += v[i] * h;
        if (s >= (bild + 1) * proBild - 1 && bild < BILDER) this.bilder[bild++].set(y);
      }
      while (bild < BILDER) this.bilder[bild++].set(y);
      this.pruefeSchlag(dt);

      let unruhe = this.griff || this.zupfer || this.schlag ? 1 : 0;
      for (let i = 1; i < N - 1; i++) unruhe = Math.max(unruhe, Math.abs(v[i]) / 60, Math.abs(y[i] - this.lage(i)) / 2);
      unruhe = Math.max(unruhe, this.buchstaben(dt), this.haengen(dt));
      if (this.bild.stoesse.length || this.bild.rieselt(this.zeit) || (this.satz && !this.satz.steht)) unruhe = 1;
      this.bild.puder = Math.max(0.05, this.bild.puder - dt * 0.05);
      if (this.auftritt && this.zeit < 2.4) unruhe = 1;
      this.ruhe = unruhe > 0.12 ? 0 : this.ruhe + dt;
    }

    buchstaben(dt) {
      let unruhe = 0;
      const { y } = this;
      const teile = 3;
      const h = dt / teile;
      const erste = this.bilder[0];
      const letzte = this.bilder[BILDER - 1];
      for (const z of this.zeichen) {
        if (this.auftritt && this.zeit < z.start) { unruhe = 1; continue; }
        if (z.start) { z.el.style.opacity = ''; z.start = 0; }
        if (z.dx) { z.dx *= Math.exp(-dt * 10); if (Math.abs(z.dx) < 0.3) z.dx = 0; }
        if (z.kipp !== undefined) this.ueberschlage(z, dt);
        if (z.faellt) { this.falle(z, dt); unruhe = 1; continue; }
        const anteil = 1 - z.zeile * 0.14;
        const p0 = erste[z.knoten] * anteil;
        const p1 = letzte[z.knoten] * anteil;
        const pv = (p1 - p0) / dt;
        let liegt = false;
        for (let s = 0; s < teile; s++) {
          z.v += this.schwere * h;
          z.y += z.v * h;
          const p = p0 + ((p1 - p0) * (s + 1)) / teile;
          if (z.y >= p) {
            const auf = z.v - pv;
            if (auf > this.schrift * 3 && z.frei > 0.12) {
              // Landung: Schnur gibt nach, etwas Staub steigt auf
              if (z.zeile === 0) for (let k = -2; k <= 2; k++) this.v[klemme(z.knoten + k, 1, N - 2)] += auf * 0.16 * (1 - Math.abs(k) / 3);
              z.rv += zufall(-1, 1) * 2;
              if (this.auftritt && !z.puff && z.zeile === 0) { z.puff = true; this.bild.stoss(this.zeit, 9, z.x, 0.05, y); }
              z.v = pv - auf * 0.24;
            } else {
              z.v = Math.min(z.v, pv);
            }
            // Wer schwerer unter Zug stand, springt höher. Obere Zeilen immer etwas mehr als untere.
            z.v = Math.max(z.v, -z.deckel * (1 + z.zeile * 0.24));
            z.y = p;
            liegt = true;
          }
        }
        z.deckel = Math.max(this.schrift * 0.5, z.deckel * (1 - dt * 3.2));
        if (liegt) {
          z.frei = 0;
          const steig = ((letzte[Math.min(N - 1, z.knoten + 2)] - letzte[Math.max(0, z.knoten - 2)]) / ((4 * this.breite) / N)) * anteil;
          z.rv += ((Math.atan(steig) * STAND - z.r) * 900 - z.rv * 34) * dt;
        } else {
          z.frei += dt;
          if (z.frei > 0.05 && z.frei - dt <= 0.05) z.rv += zufall(-1, 1) * klemme(-z.v / this.schrift, 0, 7) * 0.5;
        }
        z.r += z.rv * dt;
        z.r = klemme(z.r, -1.2, 1.2);
        unruhe = Math.max(unruhe, liegt ? Math.abs(z.rv) + Math.abs(z.dx) : 1);
      }
      return unruhe;
    }

    /* Der Buchstabe dreht sich einmal um die Querachse. Hochkant tauscht er sein Zeichen. */
    ueberschlage(z, dt) {
      z.kipp += dt / 0.34;
      if (z.kipp < 0) return;
      if (z.neu && z.kipp >= 0.5) { this.tausche(z, z.neu); z.neu = ''; }
      if (z.kipp >= 1) { delete z.kipp; z.g.style.transform = ''; return; }
      const w = z.kipp < 0.5 ? z.kipp * 180 : (z.kipp - 1) * 180;
      z.g.style.transform = `perspective(${Math.round(this.schrift * 4)}px) rotateX(${w.toFixed(1)}deg)`;
    }

    /* Zeichen austauschen, ohne dass die Nachbarn springen: neue Breite, alter Ort, dann hineingleiten */
    tausche(z, neu) {
      const mitte = (q) => q.el.offsetLeft + q.el.offsetWidth / 2;
      const vor = this.zeichen.map(mitte);
      z.g.textContent = neu;
      this.zeichen.forEach((q, i) => {
        if (!i || q.anfang) return;
        const l = this.zeichen[i - 1].g.textContent;
        const t = q.g.textContent;
        q.el.style.marginLeft = (this.breit(l + t) - this.breit(l) - this.breit(t)).toFixed(4) + 'em';
      });
      this.zeichen.forEach((q, i) => { q.dx += vor[i] - mitte(q); });
      const p = z.el.offsetParent.getBoundingClientRect().left - this.ort.getBoundingClientRect().left;
      for (const q of this.zeichen) {
        q.x = p + mitte(q);
        q.knoten = klemme(Math.round((q.x / this.breite) * (N - 1)), 1, N - 2);
        q.g.style.setProperty('--kx', (q.el.offsetWidth / 2 - q.x).toFixed(0) + 'px');
      }
    }

    /* Ein Zeichen verliert den Halt, fällt aus dem Bild und kommt als ein anderes von oben zurück */
    falle(z, dt) {
      z.v += this.schwere * dt;
      z.y += z.v * dt;
      z.r += z.rv * dt;
      z.dx += z.weg * dt;
      if (z.y > this.hoch - z.oben + 40) {
        z.faellt = false;
        this.tausche(z, z.danach);
        z.dx = 0;
        z.y = -(z.oben + this.schrift * 1.6);
        z.v = 0;
        z.r = 0;
        z.rv = 0;
        z.frei = 1;
        z.deckel = this.schrift * 3;
      }
    }

    /* Das Wort wechselt. Gleich viele Zeichen, jedes für sich. */
    wendeText(neu, mitFall) {
      const satz = neu.length > 9; // In ganzen Sätzen dreht sich nur, was sich ändert
      this.zeichen.forEach((z, i) => {
        if (z.faellt) { z.danach = neu[i]; return; }
        delete z.kipp;
        z.neu = '';
        z.g.style.transform = '';
        if (mitFall && i === this.zeichen.length - 1) {
          Object.assign(z, { faellt: true, danach: neu[i], v: -this.schrift * 5, rv: 5.5, weg: this.breite * 0.05 });
        } else if (!satz || z.g.textContent !== neu[i]) {
          z.kipp = -0.12 - (satz ? 0 : i) * 0.1 - zufall(0, 0.08);
          if (z.g.textContent !== neu[i]) z.neu = neu[i];
        }
      });
    }

    /* Welches Wort auf der straffen Schnur steht. Es wechselt sofort, wenn sie schon straff ist. */
    sage(wort) {
      if (!this.wende || wort === this.wende.straff) return;
      this.wende.straff = wort;
      if (this.ist === 'straff') { this.wendeText([...wort], false); this.wecke(); }
    }

    spanne() {
      if (this.ist === 'straff') return;
      this.ist = 'straff';
      this.zielSpannung = 1;
      this.wendeText([...this.wende.straff], true);
    }

    lockere() {
      if (!this.wende || this.ist === 'locker' || this.griff) return;
      this.ist = 'locker';
      this.zielSpannung = this.locker;
      for (const z of this.zeichen) if (z.faellt) Object.assign(z, { faellt: false, y: 0, v: 0, r: 0, rv: 0, dx: 0 });
      this.wendeText([...this.wende.locker], false);
      this.wecke();
    }

    /* Die Schnur zieht sich selbst, wenn niemand anfasst oder jemand den Knopf nimmt */
    zieheSelbst(anteil = 0.62, dauer = 0.75) {
      this.gibNach();
      if (this.griff || this.automat) return;
      this.automat = { t: 0, x: this.breite * anteil, dauer };
      this.wecke();
    }

    /* Das Scrollen zieht mit, anteil 0 bis 1: Erst geht sie mit nach unten und spannt sich, bei 1 schnappt sie hoch.
       Eine Hand an der Schnur geht vor. */
    zieheMit(anteil) {
      if (this.ist !== 'locker' || this.automat || (this.griff && !this.griff.mit)) return;
      if (anteil <= 0) { this.gibNach(); return; }
      if (!this.griff) { this.greife(this.breite / 2); this.griff.mit = true; }
      this.griff.reif = anteil >= 1;
      this.ziehe(this.zugweg * 2.2 * Math.min(1, anteil));
    }
    gibNach() {
      if (!this.griff || !this.griff.mit) return;
      this.griff = null;
      this.ort.classList.remove('gegriffen');
      if (this.ist === 'locker') this.zielSpannung = this.locker;
      this.wecke();
    }

    /* Alles wie beim ersten Mal: Die Schnur hängt durch, das Wort fällt gleich wieder darauf. Das wartet auf los(). */
    vonVorn() {
      this.griff = this.karte = this.satz = this.bild.schrift = null;
      this.lassAb();
      if (this.bund) { // aus einem Schild werden wieder zwei
        this.bund = this.endwort = null;
        this.naehe = 0;
        this.anhang.el.style.transform = '';
        for (const s of this.schilder) s.el.style.removeProperty('--lehn');
      }
      this.bild.stoesse.length = 0;
      this.ort.classList.remove('gegriffen', 'zieht');
      this.korn = 0;
      this.text.classList.remove('bestaubt');
      for (const s of this.schilder) if (s.rollo) Object.assign(s.rollo, { l: 0, v: 0, hand: null, stand: 0, offen: false });
      for (const z of this.zeichen) z.puff = false;
      this.stehend();
      this.auftritt = this.haelt = true;
      this.gespannt = false;
      this.beginne();
      this.zeige();
    }

    /* Einladung zum Ziehen: Als nähme sie jemand zwischen zwei Finger, geht die durchhängende Schnur zweimal kurz mit
       nach unten und federt zurück. Sie spannt sich dabei nicht, und das Wort bleibt. Jede Hand geht vor. */
    ladeEin(anteil = 0.5) {
      const steht = this.bis >= 1 && this.zeichen.every((z) => !z.start && !z.frei);
      if (this.ist !== 'locker' || this.griff || this.automat || this.zupfer || this.haelt || !steht || this.mausNah()) return false;
      const k = Math.round(anteil * (N - 1));
      this.zupfer = { k, t: 0, y: 0, ziel: 0, an: false };
      this.hebt = k;
      this.wecke();
      return true;
    }

    /* Liefert die unsichtbare Hand, solange sie die Schnur hält */
    zupfen(dt) {
      const z = this.zupfer;
      if (!z) return null;
      z.t += dt;
      const zug = ZUPFER.find(([von, bis]) => z.t >= von && z.t < bis);
      if (zug) {
        if (!z.an) { z.an = true; z.y = this.y[z.k]; this.ort.classList.add('zupft'); }
        const [von, bis, tief] = zug;
        z.ziel = this.lage(z.k) + this.zugweg * 0.2 * tief * LQ.stufe(z.t, von, von + (bis - von) * 0.8);
        return z;
      }
      if (z.an) { // losgelassen
        z.an = false;
        this.ort.classList.remove('zupft');
        this.bild.stoss(this.zeit, 15, (z.k / (N - 1)) * this.breite, 0.08, this.y, -1);
      }
      if (z.t > ZUPFER[ZUPFER.length - 1][1]) this.zupfer = null;
      return null;
    }
    lassAb() {
      this.zupfer = null;
      this.ort.classList.remove('zupft');
    }

    vonSelbst(dt) {
      const a = this.automat;
      if (!a) return;
      if (!a.t) this.greife(a.x);
      a.t += dt;
      const t = klemme(a.t / a.dauer, 0, 1);
      this.ziehe(this.zugweg * 1.9 * t * t * (3 - 2 * t));
      if (a.t > a.dauer + 0.1) { this.automat = null; this.lasse(); }
    }

    haengen(dt) {
      if (this.bund && this.binde(dt)) return this.eines(dt);
      if (this.anhang && !this.bund) this.naehere(dt);
      let unruhe = this.bund ? 1 : 0;
      const y = this.bilder[BILDER - 1];
      for (const s of this.schilder) {
        if (this.auftritt && this.zeit < s.start) { unruhe = 1; continue; }
        if (s.start) { s.el.style.opacity = ''; s.start = 0; }
        // Wird genau hier gezogen, knickt die Schnur am Schild. Der Knick soll es nicht herumreißen.
        const amGriff = this.griff && Math.abs(this.griff.k - s.knoten) < 4;
        const steig = amGriff ? s.steig || 0 : (y[s.knoten + 2] - y[s.knoten - 2]) / ((4 * this.breite) / N);
        const ruck = klemme(steig - (s.steig || 0), -0.4, 0.4);
        s.steig = steig;
        if (s.rollo) unruhe = Math.max(unruhe, this.rolle(s, y[s.knoten], dt));
        const g = (this.schwere * 1.5) / s.lang;
        s.wv += ruck * this.schwung - (g * Math.sin(s.w) + 1.5 * s.wv) * dt;
        s.dv += ruck * 9 * (s.i % 2 ? -1 : 1) - (26 * s.d + 1.5 * s.dv) * dt;
        s.kv += -(g * 1.35 * Math.sin(s.k) + 3.1 * s.kv) * dt;
        s.w += s.wv * dt;
        s.d += s.dv * dt;
        s.k += s.kv * dt;
        s.w = klemme(s.w, -0.5, 0.5);
        s.d = klemme(s.d, -0.9, 0.9);
        s.y = this.anhang ? this.hoeheBei(s.x + s.rutsch) : y[s.knoten];
        unruhe = Math.max(unruhe, Math.abs(s.wv) * 3, Math.abs(s.w) * 6, Math.abs(s.dv) * 2, Math.abs(s.d) * 4, Math.abs(s.kv) * 2, Math.abs(s.k) * 5);
      }
      return unruhe;
    }

    /* Zieht jemand die Schnur nach unten, rutschen beide Schilder schon ein Stück zur Mitte */
    naehere(dt) {
      const g = this.griff;
      const ziel = g ? 0.36 * klemme((g.y - g.start) / (this.zugweg * TIEFER)) : 0;
      this.naehe += (ziel - this.naehe) * Math.min(1, dt * 20);
      for (const s of this.schilder) this.ruecke(s, this.naehe);
    }

    /* Zwei Schilder werden eines. Beim Loslassen reißt die Schnur sie zusammen: Sie prallen genau dann aufeinander,
       wenn die Schnur straff ist und oben umkehrt. */
    verbinde() {
      if (this.bund || this.schilder.length !== 2) return;
      this.bund = { t: 0, weg: this.naehe, von: this.naehe, da: false, x: 0, xv: 0, k: 0, kv: 0, fall: 0, fallV: 0 };
      this.wecke();
    }

    /* Liefert true, sobald beide eingerastet sind */
    binde(dt) {
      const b = this.bund;
      b.t += dt;
      if (b.da) return true;
      const q = klemme(b.t / PRALL);
      b.weg = b.von + (1 - b.von) * Math.pow(q, 1.5);
      for (const s of this.schilder) this.ruecke(s, b.weg);
      if (q < 1) return false;
      this.raste();
      return true;
    }

    raste() {
      const b = this.bund, [l, r] = this.schilder;
      const mitte = (l.x + l.rutsch + r.x + r.rutsch) / 2;
      b.da = true;
      b.xv = klemme(this.breite * 0.05, 26, 60);
      b.kv = 0.9;
      b.fall = this.anhang ? -this.anhang.hub : 0;
      for (const s of this.schilder) s.w = s.wv = s.d = s.dv = s.k = s.kv = 0;
      this.zupfe(mitte, -520);
      this.bild.stoss(this.zeit, 15, mitte, 0.3, this.y);
      this.eins();
    }

    /* Ab da ist es ein einziges Schild an zwei Fäden, und unten hängt der Anhang daran */
    eines(dt) {
      const b = this.bund, a = this.anhang;
      for (const s of this.schilder) { // Was sonst jedes Schild für sich schwingen lässt, trifft jetzt beide
        b.xv += s.wv * 22; b.kv += s.kv * 0.5;
        s.wv = s.kv = s.dv = 0;
      }
      const g = (this.schwere * 1.5) / this.schilder[0].lang;
      b.xv -= (g * b.x + 2.1 * b.xv) * dt;
      b.x = klemme(b.x + b.xv * dt, -this.schilder[0].faden * 0.4, this.schilder[0].faden * 0.4);
      b.kv -= (g * 1.35 * Math.sin(b.k) + 2.8 * b.kv) * dt;
      b.k = klemme(b.k + b.kv * dt, -0.6, 0.6);
      const faellt = a && (b.fall < 0 || b.fallV);
      if (faellt && b.t > PRALL + 0.3) {
        b.fallV += 2600 * dt;
        b.fall += b.fallV * dt;
        if (b.fall >= 0) { // Der Faden ist zu Ende: Der Knopf ruckt am Schild, das Schild an der Schnur
          b.fall = 0;
          if (b.fallV > 60) this.zupfe(a.x, b.fallV * 0.5);
          b.fallV = b.fallV > 60 ? b.fallV * -0.34 : 0;
        }
      }
      return Math.max(faellt ? 1 : 0, Math.abs(b.xv) / 8, Math.abs(b.x) / 2, Math.abs(b.kv) * 2, Math.abs(b.k) * 5);
    }

    zeigeEines() {
      const b = this.bund, a = this.anhang, [l, r] = this.schilder;
      const xl = l.x + l.rutsch, xr = r.x + r.rutsch;
      const yl = this.hoeheBei(xl), yr = this.hoeheBei(xr);
      const neigung = Math.atan2(yr - yl, xr - xl);
      const dreh = ` rotate(${neigung.toFixed(5)}rad) rotateX(${b.k.toFixed(3)}rad)`;
      for (const [s, y] of [[l, yl], [r, yr]]) {
        s.y = y;
        s.el.style.transform = `translate3d(${(s.rutsch + b.x).toFixed(2)}px,${y.toFixed(2)}px,0)${dreh}`;
        s.el.style.setProperty('--lehn', (-Math.asin(klemme(b.x / (s.faden + 12), -0.6, 0.6))).toFixed(4) + 'rad');
      }
      if (a) a.el.style.transform = `translate3d(${b.x.toFixed(2)}px,${(yl + (a.x - xl) * Math.tan(neigung) + b.fall).toFixed(2)}px,0)${dreh}`;
    }

    /* Das Rollo eines Schilds: Es merkt, wie die Schnur das Schild reißt, und reißt am Ende selbst an der Schnur */
    rolle(s, y, dt) {
      const r = s.rollo;
      const tempo = (y - (s.y || 0)) / dt;
      const schub = klemme(tempo - (s.tempo || 0), -900, 900);
      s.tempo = tempo;
      const hand = this.karte && this.karte.an && this.karte.s === s ? this.karte : null;
      if (hand) {
        // Die Hand hält das Ende fest: Was die Schnur nachgibt, muss das Rollo nicht hergeben.
        r.hand = hand.l0 + hand.dy - (y - hand.y0);
        const ziel = klemme(Math.atan2(hand.dx, s.kurz + r.l), -0.45, 0.45);
        s.wv += ((ziel - s.w) * 170 - s.wv * 17) * dt;
      }
      const ruck = r.rechne(dt, schub * 0.34);
      if (ruck) {
        for (let i = 1; i < N - 1; i++) this.v[i] += klemme(ruck * 0.42, -260, 260) * Math.exp(-Math.pow((i - s.knoten) / 7, 2));
        s.wv += klemme(ruck / 900, -0.6, 0.6) * (s.i % 2 ? 1 : -1);
      }
      s.lang = s.kurz + r.l * 0.6; // ein längeres Schild schwingt langsamer
      return r.unruhe;
    }

    zeige() {
      for (const z of this.zeichen) {
        const still = Math.abs(z.r) < 0.002 && Math.abs(z.v) < 30;
        z.el.style.transform = `translate3d(${z.dx ? z.dx.toFixed(1) : 0}px,${z.y.toFixed(still ? 0 : 1)}px,0)${Math.abs(z.r) < 0.002 ? '' : ` rotate(${z.r.toFixed(3)}rad)`}`;
      }
      if (this.bund && this.bund.da) this.zeigeEines();
      else for (const s of this.schilder) {
        s.el.style.transform = `translate3d(${s.rutsch.toFixed(1)}px,${(s.y || 0).toFixed(1)}px,0) rotate(${(-s.w).toFixed(4)}rad) rotateY(${s.d.toFixed(3)}rad) rotateX(${s.k.toFixed(3)}rad)`;
        if (s.rollo) s.rollo.zeige(klemme(s.w * 1.7 - s.wv * 0.12, -0.7, 0.7));
      }
      if (this.zug && this.hebt) { // Der Hinweis geht beim Zupfen mit der Schnur mit
        const weg = this.y[this.hebt] - this.lage(this.hebt);
        if (!this.zupfer && !this.griff && Math.abs(weg) < 0.3) this.hebt = 0;
        this.zug.style.transform = this.hebt ? `translateY(${weg.toFixed(1)}px)` : '';
      }
      this.zeigeSatz();
      this.bild.zeichne(this.zeit, this.basis, this.bilder, this.bis, this.halb);
    }

    /* Ohne Bewegung: alles steht, wo es hingehört. Mit einem Endwort ist die Schnur schon gespannt. */
    stehend(endwort = this.endwort) {
      const rastet = this.bund && !this.bund.da;
      if (this.bund) { Object.assign(this.bund, { weg: 1, da: true, x: 0, xv: 0, k: 0, kv: 0, fall: 0, fallV: 0 }); endwort = this.wende.straff; }
      this.endwort = endwort;
      this.auftritt = this.haelt = false;
      this.automat = this.schlag = null;
      this.lassAb();
      this.bis = 1;
      if (this.wende) {
        [...(endwort || this.wende.locker)].forEach((n, i) => { this.zeichen[i].g.textContent = n; });
        this.ist = endwort ? 'straff' : 'locker';
        this.zielSpannung = endwort ? 1 : this.locker;
      }
      for (const z of this.zeichen) { delete z.kipp; z.faellt = false; z.neu = ''; z.dx = z.v = z.r = z.rv = z.start = 0; z.el.style.opacity = ''; z.g.style.transform = ''; }
      this.miss();
      for (const z of this.zeichen) z.r = Math.atan(((this.y[z.knoten + 1] - this.y[z.knoten - 1]) * (N - 1)) / (2 * this.breite)) * STAND;
      for (const s of this.schilder) { s.y = this.y[s.knoten]; s.w = s.wv = s.d = s.dv = s.k = s.kv = s.start = 0; s.el.style.opacity = ''; }
      this.bild.puder = 0.05;
      this.zeige();
      if (rastet) this.eins();
    }

    zupfe(x, kraft) {
      const k = klemme((x / this.breite) * (N - 1), 2, N - 3);
      for (let i = 1; i < N - 1; i++) this.v[i] += kraft * Math.exp(-Math.pow((i - k) / 4.5, 2));
      for (const s of this.schilder) { const n = (s.x - x) / this.breite; s.wv += Math.sign(n || 1) * Math.exp(-n * n * 60) * kraft * 0.0011; }
      this.wecke();
    }

    greife(x) {
      const k = klemme(Math.round((x / this.breite) * (N - 1)), 6, N - 7);
      this.griff = { k, y: this.y[k], ziel: this.y[k], start: this.y[k] };
      this.auftritt = this.haelt = false; // eine Hand wartet nicht auf den Auftritt
      this.lassAb();
      this.bis = 1;
      this.ort.classList.add('gegriffen');
      this.wecke();
    }

    ziehe(weg) {
      if (!this.griff) return;
      const g = this.griff;
      const m = this.zugweg;
      const zug = 1 - Math.exp(-Math.abs(weg) / (m * 1.25));
      if (this.ist === 'locker') {
        // Durchhängend wird sie beim Ziehen erst stramm und geht dann nur noch wenig tiefer
        this.zielSpannung = this.locker + (0.5 - this.locker) * zug;
        g.ziel = g.start + Math.sign(weg) * m * TIEFER * zug;
      } else g.ziel = this.lage(g.k) + Math.sign(weg) * m * zug;
      this.wecke();
    }

    lasse() {
      if (!this.griff) return;
      const g = this.griff;
      this.griff = null;
      this.ort.classList.remove('gegriffen');
      const gewendet = this.ist === 'locker';
      const anteil = klemme(gewendet ? Math.abs(g.y - g.start) / (this.zugweg * TIEFER) : Math.abs(g.y - this.lage(g.k)) / this.zugweg, 0, 1);
      if (anteil < 0.06) { if (gewendet) this.zielSpannung = this.locker; return; }
      // Aus dem Durchhang schnappt sie immer kräftig hoch, auch nach einem kleinen Zug
      const kraft = gewendet ? 0.35 + 0.65 * anteil : anteil;
      const hub = kraft * this.zugweg;
      if (gewendet) this.spanne();
      const x = (g.k / (N - 1)) * this.breite;
      this.schlag = { k: g.k, x, hub, kraft, seite: Math.sign(g.y - this.straff[g.k]) || 1, frist: 0.25 };
      for (const z of this.zeichen) {
        const n = z.x < x ? z.x / x : (this.breite - z.x) / (this.breite - x);
        z.deckel = Math.min(this.schrift * (2.2 + 8.4 * kraft * (0.25 + 0.75 * n) * zufall(0.72, 1)), Math.sqrt(2 * this.schwere * (z.oben + this.schrift * 0.35)));
        z.frei = 0.2;
      }
      if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) { try { navigator.vibrate(Math.round(8 + 22 * kraft)); } catch { /* nicht erlaubt */ } }
      this.gerissen(kraft, gewendet);
      this.wecke();
    }

    /* Nach dem Loslassen: Der Staub löst sich erst in dem Moment, in dem die Schnur durch die Gerade schlägt */
    pruefeSchlag(dt) {
      const s = this.schlag;
      if (!s) return;
      s.frist -= dt;
      if ((this.y[s.k] - this.straff[s.k]) * s.seite > 0 && s.frist > 0) return;
      this.schlag = null;
      this.bild.stoss(this.zeit, 16 + s.hub * 0.9, s.x, 0.3 + 0.7 * s.kraft, this.y, s.seite);
      this.bild.puder = klemme(this.bild.puder + s.kraft * 0.7, 0, 0.9);
      this.bestaube(s.kraft);
    }

    /* Der Satz in el wird aus Kreidestaub geschrieben, Zeile für Zeile. Dafür wird er einmal unsichtbar gemalt
       und Punkt für Punkt abgelesen. Ohne WebGL tauchen die Wörter einfach nacheinander auf. */
    schreibe(el, tempo = 1) {
      const o = this.ort.getBoundingClientRect();
      const stil = getComputedStyle(el);
      const groesse = parseFloat(stil.fontSize);
      const zellen = [];
      for (const wort of el.children) {
        const r = document.createRange();
        const text = wort.firstChild;
        for (let i = 0; i < text.length; i++) {
          r.setStart(text, i);
          r.setEnd(text, i + 1);
          const q = r.getBoundingClientRect();
          zellen.push({ wort, t: text.data[i], x: q.left - o.left, y: q.top - o.top, b: q.width, h: q.height });
        }
      }
      const links = Math.min(...zellen.map((z) => z.x));
      const oben = Math.min(...zellen.map((z) => z.y));
      const weit = Math.max(...zellen.map((z) => z.x + z.b)) - links;
      const hoch = Math.max(...zellen.map((z) => z.y + z.h)) - oben;
      const zeilen = [...new Set(zellen.map((z) => Math.round(z.y)))].sort((a, b) => a - b);
      const wann = (x, y) => zeilen.reduce((n, z, i) => (y >= z - 2 ? i : n), 0) * 0.42 + ((x - links) / weit) * 0.55;
      // Jedes Wort taucht auf, sobald sein Staub liegt
      this.satz = { seit: this.zeit, tempo, fertig: 0, worte: [...el.children].map((wort) => { const z = zellen.find((q) => q.wort === wort); return { wort, wann: wann(z.x + wort.offsetWidth / 2, z.y) + 1.05 }; }) };
      this.wecke();
      if (!this.bild.gl) return;
      const fein = 2;
      const c = document.createElement('canvas');
      c.width = Math.ceil(weit * fein) + 8;
      c.height = Math.ceil(hoch * fein) + 8;
      const g = c.getContext('2d', { willReadFrequently: true });
      g.scale(fein, fein);
      g.font = `${stil.fontWeight} ${groesse}px ${stil.fontFamily}`;
      const ueber = g.measureText('H').fontBoundingBoxAscent || groesse;
      for (const z of zellen) g.fillText(z.t, z.x - links, z.y - oben + ueber);
      const bild = g.getImageData(0, 0, c.width, c.height).data;
      const punkte = [];
      for (let i = 3; i < bild.length; i += 4) if (bild[i] > 120) punkte.push((i - 3) / 4);
      const zahl = Math.min(this.breite < 640 ? 5200 : 13000, punkte.length * 2);
      const koerner = new Float32Array(zahl * 7);
      for (let i = 0; i < zahl; i++) {
        const p = punkte[(Math.random() * punkte.length) | 0];
        const x = links + ((p % c.width) + Math.random()) / fein;
        const y = oben + (Math.floor(p / c.width) + Math.random()) / fein;
        koerner.set([x, y, wann(x, y - groesse * 0.1), Math.random(), Math.random(), Math.random(), Math.random()], i * 7);
      }
      this.bild.schreibe(this.zeit, koerner, (zeilen.length - 1) * 0.42 + 2.1, Math.max(120, weit * 0.4), this.y, tempo);
      this.zupfe(links + weit * 0.5, 420);
      this.bild.stoss(this.zeit, 15, links + weit * 0.5, 0.2, this.y, -1);
    }

    zeigeSatz() {
      const s = this.satz;
      if (!s || s.steht) return;
      s.steht = true;
      for (const { wort, wann } of s.worte) {
        const a = LQ.stufe((this.zeit - s.seit) * s.tempo, wann, wann + 0.6);
        wort.style.opacity = a.toFixed(2);
        if (a < 1) s.steht = false;
      }
      if (s.steht) s.fertig = performance.now(); // ab jetzt ist er ganz zu lesen
    }

    verwische() {
      if (this.satz) for (const { wort } of this.satz.worte) wort.style.opacity = '';
      this.satz = null;
      if (this.bild.schrift && !this.bild.schrift.weg) { this.bild.schrift.weg = this.zeit || 0.001; this.wecke(); }
    }

    bestaube(kraft) {
      this.korn = klemme(this.korn + 700 + 2300 * kraft, 0, 9000);
      this.text.style.setProperty('--kreide', `url(${kreideStreifen(this.korn)})`);
      this.text.classList.add('bestaubt');
    }

    bediene() {
      const ort = this.ort;
      const lage = (e) => { const o = ort.getBoundingClientRect(); return { x: e.clientX - o.left, y: e.clientY - o.top }; };
      // Abstand zur Schnur, so wie sie gerade hängt (nicht zur geraden Linie)
      const abstand = (p) => p.y - this.basis - this.y[klemme(Math.round((p.x / this.breite) * (N - 1)), 0, N - 1)];
      const nah = (p, weit) => Math.abs(abstand(p)) < weit;
      let vor = null, maus = {};
      this.mausNah = () => !!vor && nah(vor, 34);

      // Nur Staub, die Schnur selbst bleibt dabei, wie sie ist
      let zuletzt = -1e4;
      const riesle = (p, tempo) => {
        const t = performance.now();
        if (t - zuletzt < 340 || this.haelt || this.bis < 1) return;
        zuletzt = t;
        this.bild.stoss(this.zeit, 18 + klemme(Math.abs(tempo) / 90, 0, 8), p.x, 0.14, this.y, tempo < 0 ? 1 : -1);
        this.wecke();
      };

      // Die Maus streift die Schnur: Sie zittert und verliert etwas Kreide. Es zählt der Weg der Maus gegen die
      // ruhende Schnur. Eine schwingende Schnur, die unter der stillen Maus durchläuft, löst nichts aus.
      const streife = (von, nach) => {
        const ruhe = this.basis + this.lage(klemme(Math.round((nach.x / this.breite) * (N - 1)), 0, N - 1));
        const tempo = klemme((nach.y - von.y) * 38, -1500, 1500);
        const quer = (von.y - ruhe) * (nach.y - ruhe) < 0;
        if (this.staubt && (quer || nah(nach, 22))) riesle(nach, tempo);
        if (!quer || Math.abs(tempo) < 120) return;
        this.zupfe(nach.x, tempo);
        if (this.staubt) return;
        this.bild.stoss(this.zeit, klemme(Math.abs(tempo) / 110, 5, 13), nach.x, 0.12, this.y);
      };

      // Ein Schild mit Rollo lässt sich am ganzen Schild ziehen. Die Schnur gibt dabei nach.
      const schildAn = (e) => this.schilder.find((s) => s.rollo && s.el.contains(e.target));
      const fasse = (s, p) => { this.karte = { s, x: p.x, y: p.y, l0: s.rollo.l, y0: s.y || 0, dx: 0, dy: 0, an: false }; };
      const zerre = (p) => {
        const k = this.karte;
        if (!k.an) {
          k.an = true;
          this.automat = null;
          this.greife(k.s.x);
          ort.classList.add('zieht');
        }
        k.dx = p.x - k.x;
        k.dy = p.y - k.y;
        this.ziehe(k.dy > 0 ? k.dy * 0.5 : k.dy * 0.2);
      };
      const loese = () => {
        const k = this.karte;
        this.karte = null;
        ort.classList.remove('zieht');
        if (!k || !k.an) return;
        const r = k.s.rollo;
        r.hand = null;
        const weg = (r.l - k.l0) / r.lang;
        this.gezogenesSchild(k.s.i, k.l0 > r.lang / 2 ? weg > -0.2 : weg > 0.2);
        this.lasse();
        this.wecke();
      };

      // Maus: ziehen und loslassen
      ort.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'touch' || e.button) return;
        const p = lage(e);
        this.gezogen = false;
        if (!nah(p, 34)) { const s = schildAn(e); if (s) fasse(s, p); return; }
        e.preventDefault();
        this.ab = p;
        this.automat = null;
        this.greife(p.x);
        ort.setPointerCapture(e.pointerId);
        ort.classList.add('zieht');
      });
      ort.addEventListener('pointermove', (e) => {
        if (e.pointerType === 'touch') return;
        const p = lage(e);
        if (this.karte) {
          if (!this.karte.an) {
            if (Math.hypot(p.x - this.karte.x, p.y - this.karte.y) < 7) return;
            this.gezogen = true;
            ort.setPointerCapture(e.pointerId);
          }
          zerre(p);
          vor = p;
          return;
        }
        if (this.ab) { if (Math.abs(p.y - this.ab.y) > 6) this.gezogen = true; this.ziehe(p.y - this.ab.y); vor = p; return; }
        ort.classList.toggle('greifbar', nah(p, 34) && !e.target.closest('a,button'));
        // Beim Scrollen meldet der Browser auch eine stille Maus. Nur wer sie bewegt, löst Staub.
        const still = this.staubt && e.screenX === maus.x && e.screenY === maus.y;
        maus = { x: e.screenX, y: e.screenY };
        if (vor && !still && !this.griff && !LQ.ruhig.matches) streife(vor, p);
        vor = p;
      });
      const los = (e) => {
        ort.classList.remove('zieht');
        if (this.karte) loese();
        if (!this.ab) return;
        this.ab = null;
        this.lasse();
        if (ort.hasPointerCapture(e.pointerId)) ort.releasePointerCapture(e.pointerId);
      };
      ort.addEventListener('click', (e) => { if (this.gezogen) { e.preventDefault(); e.stopPropagation(); } this.gezogen = false; }, true);
      ort.addEventListener('pointerup', los);
      ort.addEventListener('pointercancel', los);
      ort.addEventListener('pointerleave', () => { vor = null; });

      // Finger: nur nach unten ziehen greift die Schnur. Nach oben wischen scrollt immer normal.
      let t0 = null;
      ort.addEventListener('touchstart', (e) => {
        if (e.touches.length > 1) { t0 = null; return; }
        const p = lage(e.touches[0]);
        const ganzOben = window.scrollY <= 2 && this.auftrittsort;
        t0 = ganzOben || nah(p, 40) || (this.zug && this.zug.contains(e.target)) ? { ...p, offen: true, s: nah(p, 24) ? null : schildAn(e) } : null;
      }, { passive: true });
      ort.addEventListener('touchmove', (e) => {
        if (!t0) return;
        const p = lage(e.touches[0]);
        const dx = p.x - t0.x;
        const dy = p.y - t0.y;
        if (t0.offen) {
          // Das iPhone entscheidet schon beim ersten Millimeter, ob es scrollt. Geht es nach unten, gehört der Finger der Schnur.
          if (Math.hypot(dx, dy) < 5) { if (dy >= 1 && dy >= Math.abs(dx) && e.cancelable) { e.preventDefault(); t0.gehalten = true; } return; }
          if (dy <= 0 || Math.abs(dx) > dy * 1.4 || !e.cancelable) { t0 = null; return; }
          t0.offen = false;
          this.automat = null;
          if (t0.s) fasse(t0.s, t0); else this.greife(p.x);
        }
        e.preventDefault();
        if (t0.s) zerre(p); else this.ziehe(dy);
      }, { passive: false });
      const fertig = (e) => {
        if (t0 && !t0.offen) { if (t0.s) loese(); else this.lasse(); }
        else if (t0 && t0.gehalten && e.type === 'touchend' && e.cancelable) { // war doch nur ein Tipp
          const k = e.target.closest('a, button') || e.target;
          e.preventDefault();
          k.click();
        }
        t0 = null;
      };
      ort.addEventListener('touchend', fertig);
      ort.addEventListener('touchcancel', fertig);

      // Tastatur: wer ein Schild fokussiert, sieht es schwingen
      for (const s of this.schilder) {
        s.el.addEventListener('focus', () => { if (!LQ.ruhig.matches && s.el.matches(':focus-visible')) { s.wv += 1.2; this.wecke(); } });
        s.el.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch' && !LQ.ruhig.matches) { s.wv += zufall(0.5, 0.9) * (Math.random() < 0.5 ? -1 : 1); s.dv += zufall(0.6, 1.2); this.wecke(); } });
      }

      // Beim Scrollen schwingen die Schilder träge nach
      let sy = window.scrollY;
      let sv = 0;
      document.addEventListener('versetzt', (e) => { sy += e.detail; });
      window.addEventListener('scroll', () => {
        const d = window.scrollY - sy;
        sy = window.scrollY;
        if (!this.sichtbar || LQ.ruhig.matches) return;
        const stoss = klemme(d - sv, -40, 40);
        sv = d;
        for (const s of this.schilder) { s.wv += stoss * 0.012 * (s.i % 2 ? -1 : 1); s.kv += stoss * 0.03; }
        if (this.schilder.length) this.wecke();
      }, { passive: true });

      LQ.ruhig.addEventListener('change', () => { if (LQ.ruhig.matches) this.stehend(); });
    }
  }

  LQ.Schnur = Schnur;
})();

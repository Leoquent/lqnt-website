/* maler.js
   Idee 1: Eine echte Wand. Die Überschrift klebt als Malerkrepp auf dem Putz, die Rolle streicht drüber,
   dann werden die Streifen abgezogen und die Buchstaben bleiben stehen.
   Beim Scrollen streicht die Rolle die Wand. Mit Maus oder Finger streicht man selbst, eine Farbe über die
   andere. Ab dann gehört einem die Rolle: Sie bleibt stehen, wo man sie lässt, und alles Gestrichene bleibt.
   Erst kurz vor dem Abziehen streicht sie von dort aus noch die Stellen, die leer geblieben sind.        */
(function () {
  'use strict';
  const LQ = window.LQ;
  const { klemme, misch, stufe } = LQ;

  const FARBEN = [ // Name, Farbe und welche Schrift man darauf lesen kann
    ['Feierabendrot', '#c8402a', '#fff'],
    ['Montagsblau', '#2f5d8c', '#fff'],
    ['Butterbrotgelb', '#e8b63a', '#29231c'],
    ['Tannengrün', '#2f5a43', '#fff'],
    ['Mauerrosa', '#d98c86', '#29231c'],
  ];
  const STREICHEN = 0.55; // bis hier rollt die Rolle
  const LUECKEN = 0.36; // ab hier füllt sie nach eigenen Strichen die leeren Stellen
  const ABZIEHEN = [0.56, 0.73]; // danach fallen die Streifen der Überschrift
  const NAME_AB = [0.69, 0.79]; // zuletzt die Streifen des Firmennamens
  const GEFALLEN = 0.97; // hier liegt auch der letzte unten

  // Buchstaben aus geraden Klebestreifen: [x1, y1, x2, y2] im Einheitsfeld
  const ZEICHEN = {
    A: [[0, 1, 0.5, 0], [0.5, 0, 1, 1], [0.2, 0.64, 0.8, 0.64]],
    B: [[0, 0, 0, 1], [0, 0, 0.9, 0], [0.9, 0, 0.9, 0.48], [0, 0.48, 1, 0.48], [1, 0.48, 1, 1], [0, 1, 1, 1]],
    D: [[0, 0, 0, 1], [0, 0, 0.6, 0], [0.6, 0, 1, 0.26], [1, 0.26, 1, 0.74], [1, 0.74, 0.6, 1], [0, 1, 0.6, 1]],
    J: [[1, 0, 1, 1], [0, 1, 1, 1], [0, 0.72, 0, 1]],
    K: [[0, 0, 0, 1], [0, 0.56, 1, 0], [0.3, 0.42, 1, 1]],
    L: [[0, 0, 0, 1], [0, 1, 1, 1]],
    M: [[0, 0, 0, 1], [0, 0, 0.5, 0.6], [0.5, 0.6, 1, 0], [1, 0, 1, 1]],
    O: [[0, 0, 1, 0], [0, 0, 0, 1], [1, 0, 1, 1], [0, 1, 1, 1]],
    P: [[0, 0, 0, 1], [0, 0, 1, 0], [1, 0, 1, 0.52], [0, 0.52, 1, 0.52]],
    Q: [[0, 0, 1, 0], [0, 0, 0, 1], [1, 0, 1, 1], [0, 1, 1, 1], [0.55, 0.7, 1.05, 1.08]],
    U: [[0, 0, 0, 1], [1, 0, 1, 1], [0, 1, 1, 1]],
    V: [[0, 0, 0.5, 1], [1, 0, 0.5, 1]],
    W: [[0, 0, 0.25, 1], [0.5, 0.3, 0.25, 1], [0.5, 0.3, 0.75, 1], [1, 0, 0.75, 1]],
    X: [[0, 0, 1, 1], [1, 0, 0, 1]],
    Y: [[0, 0, 0.5, 0.5], [1, 0, 0.5, 0.5], [0.5, 0.5, 0.5, 1]],
    Z: [[0, 0, 1, 0], [1, 0, 0, 1], [0, 1, 1, 1]],
    0: [[0, 0, 1, 0], [0, 0, 0, 1], [1, 0, 1, 1], [0, 1, 1, 1]],
    1: [[0, 0.24, 1, 0], [1, 0, 1, 1]],
    2: [[0, 0, 1, 0], [1, 0, 1, 0.5], [0, 0.5, 1, 0.5], [0, 0.5, 0, 1], [0, 1, 1, 1]],
    3: [[0, 0, 1, 0], [1, 0, 1, 1], [0.2, 0.5, 1, 0.5], [0, 1, 1, 1]],
    4: [[0, 0, 0, 0.58], [0, 0.58, 1, 0.58], [0.76, 0.24, 0.76, 1]],
    5: [[0, 0, 1, 0], [0, 0, 0, 0.5], [0, 0.5, 1, 0.5], [1, 0.5, 1, 1], [0, 1, 1, 1]],
    6: [[0, 0, 1, 0], [0, 0, 0, 1], [0, 0.5, 1, 0.5], [1, 0.5, 1, 1], [0, 1, 1, 1]],
    7: [[0, 0, 1, 0], [1, 0, 0.3, 1]],
    8: [[0, 0, 1, 0], [0, 0, 0, 1], [1, 0, 1, 1], [0, 0.5, 1, 0.5], [0, 1, 1, 1]],
    9: [[0, 0, 1, 0], [0, 0, 0, 0.5], [0, 0.5, 1, 0.5], [1, 0, 1, 1], [0, 1, 1, 1]],
    '&': [[0.5, 0.2, 0.5, 0.88], [0, 0.54, 1, 0.54]],
    '-': [[0, 0.52, 1, 0.52]],
    "'": [[0, 0, 0, 0.16]],
    '/': [[1, 0, 0, 1]],
    ' ': [],
    F: [[0, 0, 0, 1], [0, 0, 1, 0], [0, 0.47, 0.8, 0.47]],
    R: [[0, 0, 0, 1], [0, 0, 1, 0], [1, 0, 1, 0.5], [0, 0.5, 1, 0.5], [0.4, 0.5, 1, 1]],
    I: [[0, 0, 0, 1]],
    S: [[0, 0, 1, 0], [0, 0, 0, 0.5], [0, 0.5, 1, 0.5], [1, 0.5, 1, 1], [0, 1, 1, 1]],
    C: [[0, 0, 1, 0], [0, 0, 0, 1], [0, 1, 1, 1]],
    H: [[0, 0, 0, 1], [1, 0, 1, 1], [0, 0.5, 1, 0.5]],
    G: [[0, 0, 1, 0], [0, 0, 0, 1], [0, 1, 1, 1], [1, 0.55, 1, 1], [0.52, 0.55, 1, 0.55]],
    E: [[0, 0, 0, 1], [0, 0, 1, 0], [0, 0.48, 0.84, 0.48], [0, 1, 1, 1]],
    T: [[0, 0, 1, 0], [0.5, 0, 0.5, 1]],
    N: [[0, 0, 0, 1], [0, 0, 1, 1], [1, 0, 1, 1]],
    '.': [[0, 1, 0, 1]],
  };
  const SCHMAL = { I: 0, '.': 0, "'": 0, ' ': 0.42, '-': 0.6, 1: 0.45, J: 0.8, L: 0.84, M: 1.25, W: 1.4, '&': 0.9 };
  const breitVon = (c) => (SCHMAL[c] === undefined ? 1 : SCHMAL[c]);

  // Beliebige Namen in Klebebuchstaben: Umlaute bekommen zwei Punkte, andere Akzente einen kurzen Streifen
  const alsZeichen = (text) => [...text.toUpperCase().replace(/[+]/g, '&').replace(/[’`´]/g, "'")].map((c) => {
    const [grund, akzent] = c.normalize('NFD');
    const g = { Ł: 'L', Ø: 'O', Đ: 'D', Æ: 'E', Œ: 'E' }[grund] || grund;
    const z = ZEICHEN[g];
    if (!z) return { c: ' ', striche: [], breit: breitVon(' ') };
    if (!akzent) return { c: g, striche: z, breit: breitVon(g) };
    const kurz = z.map(([a, b, d, e]) => [a, 0.26 + b * 0.74, d, 0.26 + e * 0.74]);
    const oben = akzent === '\u0308' ? [[0.16, 0, 0.16, 0.001], [0.84, 0, 0.84, 0.001]] : [[0.3, 0.05, 0.7, 0]];
    return { c: g, striche: [...kurz, ...(g === 'I' ? [[0, 0, 0, 0.001]] : oben)], breit: breitVon(g) };
  });

  const FS = `#version 300 es
  precision highp float;
  in vec2 uv; out vec4 farbe;
  uniform sampler2D tR, tM, tB;
  uniform vec2 uG;
  uniform vec4 uRolle;   // Mitte x, y, halbe Breite, Radius
  uniform vec4 uBahn;    // Anzahl Bahnen, Fortschritt, frisch, 0
  uniform float uDreh, uDa, uSonne, uKipp;
  uniform vec3 uFarbe;

  float N(vec2 p, int k){ vec4 t = texture(tR, p); return k == 0 ? t.r : k == 1 ? t.g : t.b; }
  float deck(float a, vec2 p){
    float n = N(p / vec2(520., 940.), 1) * .55 + N(p / 210., 2) * .45;
    return smoothstep(.0, .22, a * 1.24 - n * (1.02 - a * .62) - .02);
  }
  vec2 band(vec2 p){ return texture(tB, p / uG).rg; }
  float haut(vec2 p){ // Farbauftrag an dieser Stelle, dort wo kein Krepp war
    vec2 b = band(p);
    return deck(texture(tM, p / uG).a, p) * mix(1. - b.r, 1., b.g);
  }
  float hoehe(vec2 p){
    vec2 b = band(p);
    float f = haut(p);
    float putz = N(p / 1100., 0) * 2.6 + N(p / 420., 1) * 1.1 + N(p / 230., 2) * .72;
    float genarbt = N(p / 190., 2) * .62 + N(p / vec2(420., 520.), 1) * .7;
    return putz * (1. - .45 * f) + f * (.95 + genarbt) + b.g * (1.7 + N(p / vec2(90., 300.), 2) * .5);
  }
  float kasten(vec2 q, vec2 b, float r){ vec2 d = abs(q) - b + r; return length(max(d, 0.)) + min(max(d.x, d.y), 0.) - r; }
  float strecke(vec2 p, vec2 a, vec2 b){ vec2 pa = p - a, ba = b - a; return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0., 1.)); }

  // Sonne durch ein Fenster mit Sprossen
  float fenster(vec2 p){
    float m = max(uG.x, uG.y);
    vec2 q = (p - uG * vec2(mix(.30, .66, uSonne), .47)) / m;
    q.x += q.y * .46; q.y += q.x * .10;
    vec2 g = vec2(uG.x > uG.y ? .27 : .24, uG.x > uG.y ? .235 : .36);
    float w = .012 + .02 * smoothstep(-.3, .4, q.y);
    vec2 r = smoothstep(g + w, g - w, abs(q));
    float s = r.x * r.y;
    float k = .0085;
    s *= 1. - smoothstep(k + w * .8, k - w * .3, abs(q.x)) * .93;
    s *= 1. - smoothstep(k + w * .8, k - w * .3, abs(abs(q.y) - g.y * .36)) * .93;
    return s;
  }

  void main(){
    vec2 p = uv * uG;
    vec2 b = band(p);
    vec4 m = texture(tM, p / uG);
    vec3 anstrich = m.a > .004 ? m.rgb / m.a : uFarbe;
    float f = haut(p);

    float e = 1.1;
    float h = hoehe(p);
    vec3 n = normalize(vec3(h - hoehe(p + vec2(e, 0.)), h - hoehe(p + vec2(0., e)), 2.1));

    // Rohputz mit Spachtelstellen
    vec2 pr = mat2(.82, .57, -.57, .82) * p;
    float fleck = N(pr / 2300. + .3 + (N(p / 900., 0) - .5) * .16, 0) * .62 + N(pr.yx / 1300., 0) * .38;
    vec3 roh = mix(vec3(.50, .465, .405), vec3(.655, .62, .555), smoothstep(.34, .66, fleck + (N(pr / 700., 1) - .5) * .34));
    roh *= .93 + .14 * N(p / 160., 2);
    vec3 krepp = vec3(.80, .545, .15) * (.86 + .26 * N(p / vec2(40., 260.), 2));
    vec3 g = mix(roh, krepp, b.g);
    g = mix(g, anstrich * anstrich * (.94 + .12 * N(p / 260., 1)), f);

    // Licht
    float s = fenster(p);
    vec3 L = normalize(vec3(-.62, -.5, .56));
    float d = clamp(dot(n, L), 0., 1.);
    float a = .5 + .5 * n.z;
    float rand = 1. - .32 * smoothstep(.35, 1.05, length((uv - vec2(.44, .46)) * vec2(1., .9)));
    vec3 licht = vec3(.60, .64, .72) * a * rand * (.86 + .18 * d) + vec3(1.14, .93, .66) * s * (d * 1.32 + .06);

    // Nasse Farbe glänzt, dann trocknet sie ab
    float bahn = uv.x * uBahn.x;
    float lane = floor(bahn);
    float lauf = mod(lane, 2.) < .5 ? uv.y : 1. - uv.y;
    float alter = uBahn.y - (lane + lauf);
    float nass = f * uBahn.z * smoothstep(-.02, .02, alter) * exp(-max(alter, 0.) * 1.15);
    vec3 H = normalize(L + vec3(0., 0., 1.));
    float glanz = pow(max(dot(n, H), 0.), mix(18., 70., nass));
    vec3 c = g * mix(vec3(1.), vec3(.86), nass) * licht;
    c += (f * .035 + nass * .34) * glanz * (s * 1.4 + .22) * vec3(1., .95, .88);

    // Die Rolle
    if (uDa > .004) {
      float cs = cos(uKipp), sn = sin(uKipp);
      vec2 q = p - uRolle.xy;
      vec2 k = vec2(q.x * cs + q.y * sn, -q.x * sn + q.y * cs);
      float hw = uRolle.z, r = uRolle.w;
      vec2 so = k - vec2(r * .42, r * .62);
      float sch = kasten(so, vec2(hw, r), r * .3);
      float gx = hw * .30, gy = r * 2.35;
      float draht = min(min(strecke(k, vec2(hw, 0.), vec2(hw + gx, 0.)), strecke(k, vec2(hw + gx, 0.), vec2(hw + gx, gy))), min(strecke(k, vec2(hw + gx, gy), vec2(0., gy + r * .7)), strecke(k, vec2(0., gy + r * .7), vec2(0., gy + r * 2.2))));
      vec2 kd = k - vec2(r * .55, r * .8);
      float dsch = min(min(strecke(kd, vec2(hw + gx, 0.), vec2(hw + gx, gy)), strecke(kd, vec2(hw + gx, gy), vec2(0., gy + r * .7))), kasten(kd - vec2(0., gy + r * 4.6), vec2(r * .42, r * 2.6), r * .3) + r * .1);
      c *= 1. - uDa * .55 * smoothstep(r * .95, -r * .5, sch);
      c *= 1. - uDa * .42 * smoothstep(r * .5, 0., dsch);
      // Bügel
      float da = r * .115;
      float dr = smoothstep(.8, -.8, draht - da);
      vec3 stahl = mix(vec3(.16, .17, .18), vec3(.82, .84, .86), smoothstep(da, 0., draht)) * (.7 + .5 * s);
      c = mix(c, stahl, dr * uDa);
      // Griff in Lime: das ist mein Werkzeug
      vec2 gq = k - vec2(0., gy + r * 4.6);
      float gd = kasten(gq, vec2(r * (.40 + .05 * cos(gq.y / r * 1.4)), r * 2.6), r * .34);
      float gv = clamp(gq.x / (r * .44), -1., 1.);
      vec3 griff = vec3(.60, 1., 0.) * (.34 + .74 * sqrt(max(1. - gv * gv, 0.))) + pow(max(1. - abs(gv + .38), 0.), 14.) * .5;
      c = mix(c, griff * (.72 + .4 * s), smoothstep(.8, -.8, gd) * uDa);
      // Walze mit Flor
      float wv = clamp(k.y / r, -1., 1.);
      float win = asin(wv);
      vec2 fl = vec2(k.x / 150., (win * r + uDreh) / 150.);
      float flor = N(fl * vec2(1., 1.), 2) * .6 + N(fl * 2.3, 2) * .4;
      float rd = kasten(k + vec2(0., (flor - .5) * 2.6), vec2(hw, r), r * .24);
      float nz = sqrt(max(1. - wv * wv, 0.));
      vec3 wn = normalize(vec3((flor - .5) * .5, wv, nz + .12));
      vec3 wf = uFarbe * uFarbe * (.55 + .8 * flor);
      vec3 wl = vec3(.56, .60, .68) * (.55 + .5 * nz) + vec3(1.5, 1.24, .92) * max(dot(wn, L), 0.) * (.35 + .8 * s);
      vec3 wc = wf * wl + pow(max(dot(wn, H), 0.), 26.) * .30 * (.4 + s);
      c = mix(c, wc, smoothstep(.9, -.9, rd) * uDa);
      float kappe = kasten(k - vec2(hw + r * .10, 0.), vec2(r * .16, r * .62), r * .1);
      c = mix(c, vec3(.05, .055, .06) * (1. + 2. * nz), smoothstep(.8, -.8, kappe) * uDa);
    }
    c = c * (1. + c * .16) / (1. + c * .34) * 1.14;
    farbe = vec4(pow(c, vec3(.4545)) + (fract(sin(dot(gl_FragCoord.xy, vec2(12.99, 78.23))) * 43758.5) - .5) / 255., 1.);
  }`;

  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

  LQ.vorab.push([LQ.VS_FLAECHE, FS]);

  const DAUER_TIPP = 2.3; // Sekunden für die ganze Wand, wenn am Handy eine Farbe angetippt wird

  LQ.teile.Maler = function () {
    const akt = document.getElementById('idee-maler');
    const ort = akt.querySelector('.idee');
    const putz = akt.querySelector('.putz');
    const krepp = akt.querySelector('.klebeband');
    const kx = krepp.getContext('2d');
    const faecher = akt.querySelector('.faecher');

    /* Am Handy wird nicht mit dem Finger gemalt, dort wäre nie klar, ob ein Wisch streicht oder scrollt.
       Die Farben stehen über der Wand. Ein Tipp, und die Rolle streicht alles in dieser Farbe. Wer nur scrollt, bekommt die erste. */
    const tipp = !LQ.ruhig.matches && matchMedia('(hover: none) and (pointer: coarse)').matches;
    const VORLAUF = tipp ? 0.2 : 0; // so lange bleibt beim Scrollen Zeit, erst eine Farbe zu wählen
    let anstrich = null; // { i: Farbe, q: wie viele Bahnen, davor: die Wand von vorher }
    if (tipp) {
      ort.classList.add('tipp', 'offen-wahl');
      const frage = document.createElement('p');
      frage.className = 'f-frage';
      frage.textContent = 'Welche Farbe?';
      faecher.before(frage);
    }

    let f = null;
    let W = 0, H = 0, bereit = false, faul = 0;
    let maske, mx, folie, bx, bringeMaske, bringeBand, spur;
    let streifen = [];
    let bahnen = 5;
    let farbeNr = 0; // Farbe an der Rolle
    // Solange niemand selbst streicht, folgt die Farbe dem Scrollen: züge { Farbe i, ab welcher Bahn }.
    let zuege = [];
    // Danach liegt alles auf der Wand und bleibt dort. Darunter kommt nur noch die Füllung für leere Stellen.
    let eigen = false, wand, wx, leer, lx;
    let fuellung = null, voll = 0, abLuecke = LUECKEN, nassBis = 0;
    let bandP = 0;       // So weit sind die Klebestreifen. Sie warten, bis die Wand voll ist.
    let alleAb = false;  // Erst wenn alle unten sind, schiebt sich die nächste Idee darüber
    let strichZeit = 0;  // letzter Strich von Hand
    let letztes = {};
    // hand: Maus oder Finger führt sie gerade · kommt: Sie ist noch auf dem Weg dorthin und streicht nicht · stand: Scrollstelle der letzten Regung
    const rolle = { x: 0, y: 0, dreh: 0, da: 0, kipp: 0, zx: 0, zy: 0, hand: false, kommt: false, stand: -1 };

    /* ---------- Fächer mit fünf Farben ---------- */
    const knoepfe = FARBEN.map(([n, hex], i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.style.setProperty('--f', hex);
      b.style.setProperty('--n', i);
      b.setAttribute('aria-pressed', i === 0 && !tipp);
      const s = document.createElement('span');
      s.textContent = n;
      b.append(s);
      b.addEventListener('click', () => waehle(i));
      faecher.append(b);
      return b;
    });
    // Eine neue Farbe kommt nur an die Rolle. An der Wand bleibt alles, wie es ist, bis jemand streicht oder weiterscrollt.
    const zeigeFarbe = (i) => {
      farbeNr = i;
      ort.classList.remove('offen-wahl');
      knoepfe.forEach((b, k) => b.setAttribute('aria-pressed', k === i));
      akt.style.setProperty('--farbe', FARBEN[i][1]);
      akt.style.setProperty('--auf', FARBEN[i][2]);
    };
    const waehle = (i) => {
      if (i === farbeNr && !tipp) return;
      if (tipp && bereit && W) { streicheAlles(i); return; }
      zeigeFarbe(i);
      if (!bereit) return;
      faul = 0;
      if (LQ.ruhig.matches) { zuege = [{ i, ab: 0 }]; letztes.q = -1; return; }
      if (rolle.da < 0.05 && !eigen) { rolle.x = W / 2; rolle.y = H / 2; }
      if (eigen && voll > 0 && voll < 1) uebernimm(); // Der Rest der leeren Stellen kommt in der neuen Farbe
      rolle.stand = szene.ziel;
    };

    /* ---------- Wem die Rolle gehört ---------- */
    // Beim Scrollen: Eine neue Farbe geht dort weiter, wo die alte aufgehört hat.
    function rolleWeiter(q0, q) {
      if (q0 <= 0 || !zuege.length) zuege = [{ i: farbeNr, ab: 0 }];
      while (zuege.length > 1 && zuege[zuege.length - 1].ab >= q) zuege.pop();
      if (q > q0 && zuege[zuege.length - 1].i !== farbeNr) zuege.push({ i: farbeNr, ab: q0 });
    }
    const zeichneZuege = (c, q) => zuege.forEach((z, n) => ziehe(c, z.ab, n + 1 < zuege.length ? zuege[n + 1].ab : q, z.i));
    // Erst wenn von hier aus weitergescrollt wird, sind die leeren Stellen dran
    const bisZurLuecke = () => { const { b, weg } = LQ.lage(szene); return klemme(Math.max(szene.p, weg / (szene.strecke * b)) + 0.02, LUECKEN, 0.62); };
    // Jemand streicht selbst: Was bis hierher an der Wand ist, bleibt ab jetzt, egal wie gescrollt wird.
    function uebernimm() {
      if (!eigen) {
        eigen = true;
        if (!tipp) warteAb.kuerzer((weg) => Math.max(0.8, weg + 0.55)); // die Hand hat die Zeit schon gebraucht, die sonst das Scrollen braucht
        nassBis = letztes.q > 0 ? letztes.q : 0;
        if (nassBis) zeichneZuege(wx, nassBis);
      } else if (fuellung && voll > 0) {
        zeichneFuellung();
        wx.globalCompositeOperation = 'destination-over';
        wx.drawImage(leer, 0, 0);
        wx.globalCompositeOperation = 'source-over';
      }
      fuellung = null;
      voll = 0;
      if (!rolle.hand) { rolle.zx = rolle.x; rolle.zy = rolle.y; }
      abLuecke = bisZurLuecke();
      letztes.wand = -1;
    }

    // Am Handy: Die Rolle fährt von selbst über die ganze Wand. Ein neuer Tipp fängt mit der neuen Farbe von vorn an.
    function streicheAlles(i) {
      if (anstrich && anstrich.i === i) return;
      if (anstrich) ziehe(wx, 0, anstrich.q, anstrich.i); else if (!eigen || voll < 1) uebernimm();
      zeigeFarbe(i);
      const davor = LQ.leinwand(wand.width, wand.height);
      davor.getContext('2d').drawImage(wand, 0, 0);
      anstrich = { i, q: 0, davor };
      if (rolle.da < 0.05) { rolle.x = W / bahnen / 2; rolle.y = 0; }
      warteAb.kuerzer((weg) => Math.max(0.4, Math.min(weg / 0.52, weg + 0.35))); // gestrichen ist schon: Beim nächsten Wischen fallen die Streifen
      faul = 0;
    }

    /* ---------- Leere Stellen füllen ----------
       Der Weg beginnt dort, wo die Rolle steht, und führt immer zur nächsten leeren Stelle.
       Die Farbe kommt unter alles, was schon da ist, und nur dorthin, wo noch Putz zu sehen ist. */
    function planeFuellung() {
      const nx = 4, ny = 32, k = LQ.leinwand(bahnen * nx, ny), c = k.getContext('2d', { willReadFrequently: true });
      c.imageSmoothingQuality = 'high';
      c.drawImage(wand, 0, 0, k.width, ny);
      const a = c.getImageData(0, 0, k.width, ny).data;
      const offen = [];
      for (let b = 0; b < bahnen; b++) {
        let s = null;
        for (let j = 0; j < ny; j++) {
          let leer = false;
          for (let i = 0; i < nx; i++) leer = leer || a[(j * k.width + b * nx + i) * 4 + 3] < 140;
          if (!leer) continue;
          if (s && j - s.bis < 7) s.bis = j + 1; else offen.push(s = { b, von: j, bis: j + 1 });
        }
      }
      const wege = [];
      let x = rolle.x, y = rolle.y, lang = 0;
      const dazu = (w, l) => { w.ab = lang; w.l = l; lang += l; wege.push(w); };
      while (offen.length) {
        let best = null;
        for (const s of offen) for (const runter of [true, false]) {
          const o = Math.max(0, s.von - 0.7) / ny, u = Math.min(ny, s.bis + 0.7) / ny;
          const zx = (s.b + 0.5) * (W / bahnen), zy = (runter ? o : u) * H, d = Math.hypot(zx - x, zy - y);
          if (!best || d < best.d) best = { s, d, b: s.b, o, u, runter, x0: zx, y0: zy, y1: (runter ? u : o) * H };
        }
        offen.splice(offen.indexOf(best.s), 1);
        dazu({ x0: x, y0: y, x1: best.x0, y1: best.y0 }, best.d * 0.6);
        dazu({ streicht: best, x0: best.x0, y0: best.y0, x1: best.x0, y1: best.y1 }, Math.abs(best.y1 - best.y0));
        x = best.x0; y = best.y1;
      }
      fuellung = { i: farbeNr, wege, lang };
      if (!lang) { voll = 1; return; }
      rolle.hand = rolle.kommt = false; // Die Hand hat aufgehört. Regt sie sich wieder, bekommt sie die Rolle zurück.
      rolle.zx = rolle.x; rolle.zy = rolle.y;
      putz.style.cursor = '';
    }
    function zeichneFuellung() {
      const s = voll * fuellung.lang;
      lx.globalCompositeOperation = 'source-over';
      lx.clearRect(0, 0, leer.width, leer.height);
      for (const { streicht: b, ab, l } of fuellung.wege) {
        if (!b || s <= ab) continue;
        const a = Math.min(1, (s - ab) / l), h = (b.u - b.o) * a;
        stueck(lx, b.b, b.runter ? b.o : b.u - h, b.runter ? b.o + h : b.u, b.runter, a < 1, fuellung.i);
      }
      lx.globalCompositeOperation = 'destination-out'; // zweimal, damit auch die weichen Ränder der Striche ihre Farbe behalten
      lx.drawImage(wand, 0, 0);
      lx.drawImage(wand, 0, 0);
    }
    const ortDerFuellung = () => {
      const s = voll * fuellung.lang, w = fuellung.wege.find((w) => s <= w.ab + w.l) || fuellung.wege[fuellung.wege.length - 1];
      const a = w.l ? klemme((s - w.ab) / w.l) : 1;
      return { x: misch(w.x0, w.x1, a), y: misch(w.y0, w.y1, a) };
    };

    /* ---------- Streifen legen ---------- */
    function legeStreifen() {
      const w = LQ.wuerfel(77);
      const z = (a, b) => a + (b - a) * w();
      const hoch = H > W * 0.95;
      const t = klemme(Math.min(W * (hoch ? 0.03 : 0.027), H * 0.062), 9, 46);
      const rx = klemme(W * 0.045, 18, 90);
      const flach = H < 240 && !hoch; // Handy quer: beide Wörter in eine Reihe, sonst wird die Schrift platt
      const ro = flach ? 12 : klemme(H * 0.075, 22, 80);
      const zl = flach ? 10 : klemme(H * 0.055, 16, 54);
      // Unter der Überschrift klebt der Name des Besuchers
      const namen = LQ.inZeilen((LQ.betrieb || 'Ihr Betrieb').replace(/ß/g, 'ss'), Math.floor((W - 2 * rx) / (hoch ? 19 : 26)));
      const hName = klemme(H * (namen.length > 1 ? 0.12 : 0.17), 34, 150);
      const hNutz = H - ro * 2 - zl * 1.35 - namen.length * (hName + zl * 0.8);
      const reihen = [...(flach ? [['FRISCH GESTRICHEN.', hNutz, t * 0.8, zl * 1.35]] : [['FRISCH', hNutz * (hoch ? 0.5 : 0.52), t, zl], ['GESTRICHEN.', hNutz * (hoch ? 0.5 : 0.48), t, zl * 1.35]]), ...namen.map((n) => [n, hName, 0, zl * 0.8])];
      const liste = [];
      let y = ro;
      for (const [wort, h, dick, luft] of reihen) {
        const zs = alsZeichen(wort);
        const weit = zs.reduce((a, c) => a + c.breit, 0);
        const t = dick || klemme(Math.min(h * 0.17, ((W - 2 * rx) / zs.length) * 0.26), 3.4, 24);
        let lu = t * (hoch || !dick ? 0.62 : 0.8);
        let breite = (W - 2 * rx - zs.length * t - (zs.length - 1) * lu) / weit;
        let x = rx;
        // Kurze Namen werden nicht beliebig breit gezogen, sondern etwas gesperrt und stehen dann in der Mitte
        if (!dick && breite > h * 1.35) {
          breite = h * 1.35;
          lu = Math.min((W - 2 * rx - zs.length * t - weit * breite) / Math.max(1, zs.length - 1), h * 0.6);
          x = (W - weit * breite - zs.length * t - (zs.length - 1) * lu) / 2;
        }
        for (const { c, striche, breit } of zs) {
          const b = breit * breite;
          striche.forEach(([x1, y1, x2, y2]) => {
            let ax = x + t / 2 + x1 * b, ay = y + t / 2 + y1 * (h - t);
            let ex = x + t / 2 + x2 * b, ey = y + t / 2 + y2 * (h - t);
            if (c === '.') { ax -= t * 0.1; ex += t * 0.1; }
            let dx = ex - ax, dy = ey - ay;
            const l = Math.hypot(dx, dy) || 1;
            dx /= l; dy /= l;
            const v0 = t * (0.5 + z(0.02, 0.24)), v1 = t * (0.5 + z(0.02, 0.24));
            const s = z(-1, 1) * Math.min(1.4, t * 0.05);
            const nx = -dy, ny = dx;
            const zacke = () => Array.from({ length: 6 }, () => z(-0.09, 0.09) * t);
            liste.push({
              ax: ax - dx * v0 + nx * s, ay: ay - dy * v0 + ny * s, dx, dy, nx, ny, t,
              l: l + v0 + v1, z0: zacke(), z1: zacke(),
              phi: z(-0.32, 0.32), wx: z(-0.5, 0.9), wd: z(-3.2, 3.2), name: !dick,
            });
          });
          x += b + t + lu;
        }
        y += h + luft;
      }
      // Reihenfolge beim Abziehen: Buchstabe für Buchstabe, oberster Streifen zuerst
      for (const [teil, [a, b]] of [[liste.filter((s) => !s.name), ABZIEHEN], [liste.filter((s) => s.name), NAME_AB]]) teil.forEach((s, i) => { s.von = misch(a, b, i / teil.length); });
      streifen = liste;
    }

    // Umriss eines Streifens zwischen zwei Stellen seiner Länge, mit gerissenen Enden
    function umriss(c, s, von, bis, m = 1) {
      const n = 6;
      c.beginPath();
      for (let i = 0; i < n; i++) {
        const q = (i / (n - 1) - 0.5) * s.t;
        const l = von + (von <= 0.01 ? s.z0[i] : 0);
        const px = (s.ax + s.dx * l + s.nx * q) * m, py = (s.ay + s.dy * l + s.ny * q) * m;
        if (i) c.lineTo(px, py); else c.moveTo(px, py);
      }
      for (let i = n - 1; i >= 0; i--) {
        const q = (i / (n - 1) - 0.5) * s.t;
        const l = bis + s.z1[i];
        c.lineTo((s.ax + s.dx * l + s.nx * q) * m, (s.ay + s.dy * l + s.ny * q) * m);
      }
      c.closePath();
    }

    /* ---------- Rolle: ein Zug als Bild, wird streckenweise in die Maske gelegt ---------- */
    function baueSpur() {
      const b = Math.max(24, Math.ceil(maske.width / bahnen * 1.1));
      const h = Math.max(64, maske.height);
      const w = LQ.wuerfel(9);
      spur = LQ.leinwand(b, h);
      const c = spur.getContext('2d');
      c.fillStyle = '#fff';
      c.fillRect(0, 0, b, h);
      c.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < 26; i++) {
        c.globalAlpha = 0.05 + w() * 0.12;
        c.fillRect(w() * b, 0, 1 + w() * b * 0.05, h);
      }
      const g = c.createLinearGradient(0, 0, b, 0);
      g.addColorStop(0, 'rgba(0,0,0,.85)'); g.addColorStop(0.055, 'rgba(0,0,0,.08)'); g.addColorStop(0.11, 'rgba(0,0,0,0)');
      g.addColorStop(0.89, 'rgba(0,0,0,0)'); g.addColorStop(0.945, 'rgba(0,0,0,.08)'); g.addColorStop(1, 'rgba(0,0,0,.85)');
      c.globalAlpha = 1;
      c.fillStyle = g;
      c.fillRect(0, 0, b, h);
    }
    const gefaerbt = new Map();
    function spurIn(i) {
      if (gefaerbt.has(i)) return gefaerbt.get(i);
      const k = LQ.leinwand(spur.width, spur.height);
      const c = k.getContext('2d');
      c.drawImage(spur, 0, 0);
      c.globalCompositeOperation = 'source-in';
      c.fillStyle = FARBEN[i][1];
      c.fillRect(0, 0, k.width, k.height);
      gefaerbt.set(i, k);
      return k;
    }
    // Ein Stück einer Bahn streichen, von oben nach unten oder umgekehrt. Ist es noch offen, reißt der Auftrag vorne aus.
    function stueck(c, k, oben, unten, runter, offen, i) {
      const bild = spurIn(i);
      const b = maske.width / bahnen, w = bild.width;
      const y = Math.round(bild.height * oben), h = Math.round(bild.height * (unten - oben));
      if (h < 1) return;
      const trage = (y, h, deckt) => {
        c.globalCompositeOperation = 'source-atop'; // alte Farbe schimmert nur noch schwach durch
        c.globalAlpha = 0.9 * deckt;
        c.fillStyle = FARBEN[i][1];
        c.fillRect(k * b, y, b, h);
        c.globalCompositeOperation = 'source-over';
        c.globalAlpha = deckt;
        c.drawImage(bild, 0, y, w, h, k * b - (w - b) / 2, y, w, h);
      };
      const rand = offen ? Math.min(h, bild.height * 0.05) : 0;
      if (h - rand >= 1) trage(runter ? y : y + rand, h - rand, 1);
      if (rand) for (let r = 0; r < 6; r++) trage((runter ? y + h - rand : y) + rand * r / 6, rand / 6, runter ? 1 - (r + 1) / 7 : (r + 1) / 7);
      c.globalAlpha = 1;
    }
    // Die Bahnen laufen im Wechsel abwärts und aufwärts
    function ziehe(c, von, bis, i) {
      for (let k = Math.max(0, Math.floor(von)); k < bahnen && k < bis; k++) {
        const v = Math.max(0, von - k), n = Math.min(1, bis - k), runter = !(k % 2);
        stueck(c, k, runter ? v : 1 - n, runter ? n : 1 - v, runter, n < 1, i);
      }
    }
    const pose = (q) => { // wo ist die Rolle bei diesem Fortschritt?
      const k = Math.min(bahnen - 1, Math.floor(q));
      const an = q - k;
      return { x: (k + 0.5) * (W / bahnen), y: k % 2 ? H - an * H : an * H };
    };

    /* ---------- Größe ---------- */
    function vermesse() {
      const r = putz.getBoundingClientRect();
      if (!r.width || !r.height) return false;
      if (f && Math.abs(r.width - W) < 1 && Math.abs(r.height - H) < 1) return true;
      W = r.width; H = r.height;
      f.groesse();
      const d = Math.min(window.devicePixelRatio || 1, W > 1500 ? 1 : 1.5);
      folie.width = Math.round(W * d); folie.height = Math.round(H * d); folie.m = d;
      maske.width = Math.round(W * 0.5); maske.height = Math.round(H * 0.5);
      const alt = eigen && LQ.leinwand(wand.width, wand.height); // eigene Striche überstehen auch ein neues Fenstermaß
      if (alt) alt.getContext('2d').drawImage(wand, 0, 0);
      wand.width = leer.width = maske.width; wand.height = leer.height = maske.height;
      if (alt) wx.drawImage(alt, 0, 0, wand.width, wand.height);
      if (anstrich) { ziehe(wx, 0, bahnen, anstrich.i); anstrich = null; }
      zuege = []; fuellung = null; voll = 0;
      rolle.hand = false;
      rolle.x = rolle.zx = klemme(rolle.x, 0, W); rolle.y = rolle.zy = klemme(rolle.y, 0, H);
      bahnen = Math.ceil(W / klemme(W * 0.17, 86, 250));
      gefaerbt.clear();
      baueSpur();
      legeStreifen();
      const o = ort.getBoundingClientRect();
      const kd = Math.min(window.devicePixelRatio || 1, 2);
      krepp.width = Math.round(o.width * kd); krepp.height = Math.round(o.height * kd);
      kx.setTransform(kd, 0, 0, kd, (r.left - o.left) * kd, (r.top - o.top) * kd);
      krepp.links = r.left - o.left; krepp.oben = r.top - o.top;
      letztes = {};
      faul = 0;
      return true;
    }

    function maleBand(p) {
      const m = folie.m;
      bx.globalCompositeOperation = 'source-over';
      bx.fillStyle = '#000';
      bx.fillRect(0, 0, folie.width, folie.height);
      bx.globalCompositeOperation = 'lighter';
      for (const s of streifen) {
        const an = klemme((p - s.von) / 0.075);
        s.ab = an > 0;
        umriss(bx, s, 0, s.l, m);
        bx.fillStyle = '#f00';
        bx.fill();
        if (an < 1) { umriss(bx, s, s.l * lauf(an), s.l, m); bx.fillStyle = '#0f0'; bx.fill(); }
      }
      bringeBand(folie);
    }
    const lauf = (k) => k * k * (3 - 2 * k) * 0.35 + k * 0.65;

    // Abgezogene Streifen klappen um, zeigen ihre Rückseite und fallen dann ab
    function maleKrepp(p) {
      kx.clearRect(-krepp.links, -krepp.oben, krepp.width, krepp.height);
      let etwas = false;
      for (const s of streifen) {
        const k = (p - s.von) / 0.075;
        if (k <= 0 || k > 2.6) continue;
        etwas = true;
        const an = lauf(Math.min(1, k));
        const l = s.l * an;
        const ab = Math.max(0, k - 1);
        const heb = 0.35 + 0.65 * Math.min(1, k);
        const phi = s.phi * heb + s.wd * ab * 0.9;
        const c = Math.cos(phi), n = Math.sin(phi);
        const ux = s.dx * c - s.dy * n, uy = s.dx * n + s.dy * c;
        const vx = -uy, vy = ux;
        const lang = l * (0.93 - 0.35 * Math.min(1, k) * (l > s.t * 3 ? 0.45 : 0.1));
        const qx = s.ax + s.dx * l + s.wx * ab * 190 + (ux * lang) * ab * 0.2;
        const qy = s.ay + s.dy * l + ab * ab * H * 0.62 - ab * 46;
        const b0 = s.t / 2, b1 = (s.t / 2) * (1 + 0.1 * heb);
        // Rundung im Umschlag: der Streifen steigt erst ein Stück hinter die Kante
        const wulst = Math.min(l * 0.5, s.t * 0.24) * (1 - Math.min(1, ab * 3));
        const ecke = (e, q, breit) => [qx + ux * e + vx * q * breit, qy + uy * e + vy * q * breit];
        const form = (ox, oy) => {
          kx.beginPath();
          let e = ecke(0, -1, b0); kx.moveTo(e[0] + ox * 0.3, e[1] + oy * 0.3);
          e = ecke(0, 1, b0); kx.lineTo(e[0] + ox * 0.3, e[1] + oy * 0.3);
          for (let i = 0; i < 6; i++) { e = ecke(lang + s.z0[i], 1 - (i / 5) * 2, b1); kx.lineTo(e[0] + ox, e[1] + oy); }
          kx.closePath();
        };
        kx.globalAlpha = 0.2 * (1 - klemme(ab / 1.4));
        kx.fillStyle = '#180a04';
        form(4 + 12 * heb + ab * 40, 6 + 16 * heb + ab * 50);
        kx.fill();
        form(2 + 5 * heb + ab * 30, 3 + 7 * heb + ab * 40);
        kx.fill();
        kx.globalAlpha = 1 - klemme((ab - 1.1) / 0.5);
        const g = kx.createLinearGradient(qx, qy, qx + ux * lang, qy + uy * lang);
        const st = (d) => klemme(d / Math.max(1, lang));
        g.addColorStop(0, '#8d6a2c');
        g.addColorStop(st(wulst * 0.5 + 0.5), '#c79f55');
        g.addColorStop(st(wulst + 1), '#f7e6b4');
        g.addColorStop(klemme(st(wulst * 2.6 + 2), st(wulst + 1), 1), '#e2c27c');
        g.addColorStop(1, '#eed9a0');
        kx.fillStyle = g;
        form(0, 0);
        kx.fill();
      }
      krepp.leer = !etwas;
    }

    /* ---------- Mit der Hand streichen ---------- */
    const wo = (e) => { const r = putz.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    let finger = null;
    // Die Rolle folgt der Hand und bleibt danach dort stehen, auch wenn die Maus die Wand verlässt.
    // Ein kleines Zucken der Maus oder ein Wisch zum Scrollen zählt noch nicht als Streichen.
    const anlauf = { x: 0, y: 0, weg: 0, t: 0 };
    const setzeAn = (e) => {
      const [x, y] = wo(e);
      if (!rolle.hand) {
        const jetzt = performance.now();
        if (jetzt - anlauf.t > 500) anlauf.weg = 0; else anlauf.weg += Math.hypot(x - anlauf.x, y - anlauf.y);
        anlauf.x = x; anlauf.y = y; anlauf.t = jetzt;
        if (anlauf.weg < 24) return;
        if (rolle.da < 0.05) { rolle.x = x; rolle.y = y; }
        if (!eigen || fuellung) uebernimm();
        rolle.hand = rolle.kommt = true;
        strichZeit = jetzt;
        putz.style.cursor = 'none';
      }
      rolle.zx = x; rolle.zy = y;
      rolle.stand = szene.ziel;
      faul = 0;
    };
    let mausX = -1, mausY = -1;
    if (!tipp) putz.addEventListener('pointermove', (e) => {
      if (!bereit || LQ.ruhig.matches) return;
      if (e.pointerType === 'mouse') { // Beim Scrollen meldet der Browser die ruhende Maus noch einmal: zählt nicht
        if (e.clientX === mausX && e.clientY === mausY) return;
        mausX = e.clientX; mausY = e.clientY;
        setzeAn(e);
      } else if (finger === e.pointerId) setzeAn(e);
    });
    if (!tipp) putz.addEventListener('pointerdown', (e) => { if (!bereit || LQ.ruhig.matches || e.pointerType === 'mouse') return; finger = e.pointerId; anlauf.t = 0; setzeAn(e); });
    const los = (e) => {
      if (e.pointerType === 'mouse' && e.type !== 'pointerleave') return;
      finger = null;
      anlauf.t = 0;
      if (!rolle.hand) return;
      const [x, y] = wo(e);
      rolle.hand = false;
      rolle.zx = klemme(x, 0, W); rolle.zy = klemme(y, 0, H);
      putz.style.cursor = '';
      faul = 0;
    };
    for (const t of ['pointerup', 'pointercancel', 'pointerleave']) putz.addEventListener(t, los);

    function streicheVonHand(x0, y0, x1, y1) {
      const hw = (W / bahnen) * 0.5 * 0.5, r = 0.5 * radius() * 0.7;
      const weg = Math.hypot(x1 - x0, y1 - y0);
      const n = Math.max(1, Math.ceil(weg / 7));
      wx.globalCompositeOperation = 'source-over';
      wx.fillStyle = FARBEN[farbeNr][1];
      for (let i = 0; i <= n; i++) {
        const x = misch(x0, x1, i / n) * 0.5, y = misch(y0, y1, i / n) * 0.5;
        wx.globalAlpha = 0.34;
        wx.fillRect(x - hw, y - r, hw * 2, r * 2);
        wx.globalAlpha = 0.2;
        wx.fillRect(x - hw * 0.94, y - r * 1.15, hw * 1.88, r * 2.3);
      }
      wx.globalAlpha = 1;
    }
    const radius = () => klemme((W / bahnen) * 0.135, 13, 34);

    /* ---------- Aufbau erst, wenn die Seite gebraucht wird ---------- */
    LQ.wenn('webdesign', () => {
      f = LQ.flaeche(akt.querySelector('.wand'), FS, 1.4);
      if (!f) { // ohne 3D: fertige Wand mit dem Satz und dem Namen als Text
        ort.classList.add('ohne-gl');
        const wort = document.createElement('span');
        wort.dataset.name = 'Ihr Betrieb';
        wort.textContent = LQ.betrieb || 'Ihr Betrieb';
        ort.querySelector('h2').append(document.createElement('br'), wort);
        return;
      }
      const gl = f.gl;
      f.rauschen(0);
      bringeMaske = f.bild(1);
      bringeBand = f.bild(2);
      gl.uniform1i(f.u.tR, 0); gl.uniform1i(f.u.tM, 1); gl.uniform1i(f.u.tB, 2);
      maske = LQ.leinwand(4, 4); mx = maske.getContext('2d');
      folie = LQ.leinwand(4, 4); bx = folie.getContext('2d', { alpha: false });
      wand = LQ.leinwand(4, 4); wx = wand.getContext('2d');
      leer = LQ.leinwand(4, 4); lx = leer.getContext('2d');
      W = 0;
      if (!vermesse()) W = 0;
      bereit = true;
    });
    addEventListener('resize', () => { if (bereit) vermesse(); });
    document.addEventListener('betrieb', () => { if (bereit && W) { legeStreifen(); letztes = {}; faul = 0; } });

    const szene = LQ.akt(akt, (p, dt, t) => {
      if (!bereit || (!W && !vermesse())) return;
      if (f.guete !== LQ.guete) { f.groesse(); faul = 0; }
      const x0 = rolle.x, y0 = rolle.y;
      let ziel, zug = 16, soll, wartet = false;

      // 1. Wohin die Rolle gehört
      const q = klemme((p - VORLAUF) / (STREICHEN - VORLAUF)) * bahnen;
      if (tipp && q > 0 && ort.classList.contains('offen-wahl')) zeigeFarbe(farbeNr);
      if (anstrich) {
        anstrich.q = Math.min(bahnen, anstrich.q + (dt * bahnen) / DAUER_TIPP);
        ziel = pose(Math.min(anstrich.q, bahnen - 0.0001));
        zug = 34;
        soll = 1;
        wartet = true;
        nassBis = anstrich.q;
        letztes.wand = -1;
      } else if (!eigen) { // Das Scrollen führt sie über die Wand
        const q0 = letztes.q > 0 ? letztes.q : 0;
        if (q !== q0) rolleWeiter(q0, q);
        const imFilm = q > 0.004 && q < bahnen - 0.001;
        if (imFilm) { ziel = pose(Math.min(q, bahnen - 0.0001)); zug = rolle.da < 0.05 ? 1000 : Math.hypot(ziel.x - x0, ziel.y - y0) > H * 0.2 ? 12 : 30; }
        soll = imFilm || Math.abs(szene.ziel - rolle.stand) <= 0.004 ? 1 : 0;
      } else {
        // Sie steht, wo man sie gelassen hat, bis die leeren Stellen dran sind. Wer gerade streicht, hat Vorrang.
        if (p >= abLuecke && !fuellung && t * 1000 - strichZeit > 260) planeFuellung();
        if (fuellung && fuellung.lang) {
          const bis = klemme((p - abLuecke) / (Math.max(STREICHEN, abLuecke + 0.1) - abLuecke)), tempo = dt * Math.max((10 * H) / fuellung.lang, 1.6);
          voll += klemme(bis - voll, -tempo, tempo);
          if (Math.abs(bis - voll) > 1e-4) wartet = true;
          ziel = ortDerFuellung();
          zug = 30;
        }
        if (fuellung && p < abLuecke && voll <= 0) fuellung = null;
        if (p >= abLuecke && !fuellung) wartet = true;
        ziel = ziel || { x: rolle.zx, y: rolle.zy };
        soll = (p < ABZIEHEN[0] - 0.004 && !tipp) || voll < 1 || (Math.abs(szene.ziel - rolle.stand) <= 0.004 && !tipp) ? 1 : 0;
        if (tipp && !(fuellung && fuellung.lang && voll < 1)) soll = 0;
      }
      if (ziel) {
        const z = 1 - Math.exp(-dt * zug);
        rolle.x += (ziel.x - rolle.x) * z;
        rolle.y += (ziel.y - rolle.y) * z;
      }
      if (rolle.kommt && Math.hypot(rolle.zx - rolle.x, rolle.zy - rolle.y) < W * 0.03 + 8) rolle.kommt = false;
      else if (rolle.hand && !rolle.kommt && rolle.da > 0.4 && ziel.x === rolle.zx && ziel.y === rolle.zy && Math.hypot(rolle.x - x0, rolle.y - y0) > 0.4) {
        if (fuellung) uebernimm();
        streicheVonHand(x0, y0, rolle.x, rolle.y);
        abLuecke = bisZurLuecke();
        strichZeit = t * 1000;
        letztes.wand = -1;
      }
      rolle.da += (soll - rolle.da) * (1 - Math.exp(-dt * (soll ? 14 : 7)));
      rolle.dreh += rolle.y - y0;
      rolle.kipp += (klemme((rolle.x - x0) * 0.012, -0.22, 0.22) - rolle.kipp) * (1 - Math.exp(-dt * 8));

      // Die Klebestreifen lösen sich mit dem Scrollen, aber erst von einer vollen Wand und nie schneller, als man zusehen kann
      const haelt = eigen && p > ABZIEHEN[0] && (voll < 1 || !!anstrich);
      if (p > ABZIEHEN[0]) bandP = Math.max(bandP, ABZIEHEN[0]);
      if (haelt) bandP = Math.min(p, bandP);
      else bandP += LQ.ruhig.matches ? p - bandP : Math.min(p - bandP, dt * 0.9);
      if (bandP >= GEFALLEN !== alleAb) { alleAb = !alleAb; warteAb(); }

      // 2. Nur zeichnen, wenn sich etwas tut
      const ruhig = !wartet && Math.abs(p - (letztes.p === undefined ? -1 : letztes.p)) < 1e-5 && (haelt || Math.abs(bandP - p) < 1e-5) && Math.abs(rolle.da - soll) < 0.004 && Math.hypot(rolle.x - x0, rolle.y - y0) < 0.05;
      faul = ruhig ? faul + 1 : 0;
      if (faul > 3) return;
      if (eigen ? letztes.wand !== voll : letztes.q !== q) {
        mx.clearRect(0, 0, maske.width, maske.height);
        if (anstrich) { mx.drawImage(anstrich.davor, 0, 0); ziehe(mx, 0, anstrich.q, anstrich.i); }
        else if (!eigen) zeichneZuege(mx, q);
        else {
          if (fuellung && voll > 0) { zeichneFuellung(); mx.drawImage(leer, 0, 0); }
          mx.drawImage(wand, 0, 0);
        }
        bringeMaske(maske);
        letztes.wand = eigen ? voll : -1;
        if (anstrich && anstrich.q >= bahnen) { ziehe(wx, 0, bahnen, anstrich.i); anstrich = null; strichZeit = t * 1000; letztes.wand = -1; faul = 0; }
      }
      letztes.q = q;
      const bp = klemme(bandP, ABZIEHEN[0], 1);
      if (letztes.band !== bp) { maleBand(bp); maleKrepp(bandP); letztes.band = bp; }
      letztes.p = p;

      const { gl, u } = f;
      gl.uniform2f(u.uG, W, H);
      gl.uniform4f(u.uRolle, rolle.x, rolle.y, (W / bahnen) * 0.53, radius());
      gl.uniform4f(u.uBahn, bahnen, eigen ? nassBis : q, 1 - stufe(p, STREICHEN, STREICHEN + 0.24), 0);
      gl.uniform1f(u.uDreh, rolle.dreh);
      gl.uniform1f(u.uDa, rolle.da);
      gl.uniform1f(u.uKipp, rolle.kipp);
      gl.uniform1f(u.uSonne, p);
      gl.uniform3fv(u.uFarbe, rgb(FARBEN[farbeNr][1]));
      f.male();
    }, ort);
    const warteAb = LQ.abwarten(szene, 1.1, () => bereit && !alleAb);
    LQ.maler = { szene, waehle, rolle, get stand() { return { eigen, voll, bandP, wege: fuellung && fuellung.wege.length }; } };
  };
})();

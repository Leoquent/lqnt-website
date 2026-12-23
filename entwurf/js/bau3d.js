/* bau3d.js
   Kleiner WebGL2-Renderer für Holzbalken. Kein Framework, keine Bilddateien:
   Maserung, Äste und Jahresringe rechnet der Shader aus dem Inneren des Balkens heraus,
   deshalb passen Hirnholz und Längsseite immer zusammen.                          */
(function () {
  'use strict';
  const LQ = window.LQ;

  /* ---------- Rechnen mit Vektoren und Matrizen ---------- */
  const V = {
    plus: (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s],
    minus: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    mal: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
    punkt: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    kreuz: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    lang: (a) => Math.hypot(a[0], a[1], a[2]),
    eins: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
    misch: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
  };

  // Lage eines Balkens: 3 Achsen + Ort, zeilenweise als 3×4
  const lage = (x, y, z, o) => [x[0], y[0], z[0], o[0], x[1], y[1], z[1], o[1], x[2], y[2], z[2], o[2]];

  // Balken von Punkt a nach Punkt b; oben gibt an, wohin seine Oberseite zeigt
  function strecke(a, b, oben = [0, 1, 0]) {
    const z = V.eins(V.minus(b, a));
    let x = V.kreuz(oben, z);
    if (V.lang(x) < 1e-3) x = V.kreuz([1, 0, 0], z);
    x = V.eins(x);
    return lage(x, V.kreuz(z, x), z, V.misch(a, b, 0.5));
  }

  // Zusatzbewegung im eigenen Koordinatensystem: Drehung (Achse, Winkel) und Verschiebung in der Welt
  function versetzt(m, achse, winkel, weg) {
    const [x, y, z] = V.eins(achse);
    const c = Math.cos(winkel);
    const s = Math.sin(winkel);
    const t = 1 - c;
    const r = [t * x * x + c, t * x * y - s * z, t * x * z + s * y, t * x * y + s * z, t * y * y + c, t * y * z - s * x, t * x * z - s * y, t * y * z + s * x, t * z * z + c];
    const o = new Array(12);
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) o[i * 4 + j] = r[i * 3] * m[j] + r[i * 3 + 1] * m[4 + j] + r[i * 3 + 2] * m[8 + j];
      o[i * 4 + 3] = m[i * 4 + 3] + weg[i];
    }
    return o;
  }

  function mal4(a, b) {
    const o = new Float32Array(16);
    for (let s = 0; s < 4; s++) for (let z = 0; z < 4; z++) o[s * 4 + z] = a[z] * b[s * 4] + a[4 + z] * b[s * 4 + 1] + a[8 + z] * b[s * 4 + 2] + a[12 + z] * b[s * 4 + 3];
    return o;
  }
  function blick(auge, ziel) {
    const z = V.eins(V.minus(auge, ziel));
    const x = V.eins(V.kreuz([0, 1, 0], z));
    const y = V.kreuz(z, x);
    return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -V.punkt(x, auge), -V.punkt(y, auge), -V.punkt(z, auge), 1];
  }
  function linse(fov, seite, nah, fern, vx = 0, vy = 0) {
    const f = 1 / Math.tan(fov / 2);
    return [f / seite, 0, 0, 0, 0, f, 0, 0, -vx, -vy, (fern + nah) / (nah - fern), -1, 0, 0, (2 * fern * nah) / (nah - fern), 0];
  }
  function parallel(r, t, nah, fern) {
    return [1 / r, 0, 0, 0, 0, 1 / t, 0, 0, 0, 0, -2 / (fern - nah), 0, 0, 0, -(fern + nah) / (fern - nah), 1];
  }

  /* ---------- Shader ---------- */

  const RAUSCHEN = `
  float h1(float n){ return fract(sin(n) * 43758.5453123); }
  float h3(vec3 p){ p = fract(p * .3183099 + vec3(.71, .113, .419)); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float n3(vec3 x){
    vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
    return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z);
  }
  float igr(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }`;

  const SCHATTEN = `
  uniform highp sampler2DShadow schatten;
  uniform highp sampler2D tiefe;
  uniform float texel;
  float licht(vec4 s, float weite, int proben, vec2 px){
    vec3 q = s.xyz / s.w * .5 + .5;
    if (q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1. || q.z > 1.) return 1.;
    float dreh = igr(px) * 6.2831, sum = 0.;
    for (int i = 0; i < proben; i++) {
      float r = sqrt((float(i) + .5) / float(proben)), w = float(i) * 2.39996 + dreh;
      sum += texture(schatten, vec3(q.xy + vec2(cos(w), sin(w)) * r * weite * texel, q.z));
    }
    return sum / float(proben);
  }`;

  const VS_BALKEN = `#version 300 es
  precision highp float;
  in vec3 ort; in vec3 norm; in float nr;
  uniform highp sampler2D daten; uniform mat4 vp, sonneVP;
  out vec3 vW, vN, vL, vNL; out vec4 vS; flat out vec4 vArt, vMass;
  void main(){
    int z = int(nr + .5);
    vec4 a = texelFetch(daten, ivec2(0, z), 0), b = texelFetch(daten, ivec2(1, z), 0), c = texelFetch(daten, ivec2(2, z), 0);
    vArt = texelFetch(daten, ivec2(3, z), 0); vMass = texelFetch(daten, ivec2(4, z), 0);
    vec4 l = vec4(ort, 1.);
    vW = vec3(dot(a, l), dot(b, l), dot(c, l));
    vN = vec3(dot(a.xyz, norm), dot(b.xyz, norm), dot(c.xyz, norm));
    vL = ort; vNL = norm;
    vS = sonneVP * vec4(vW + vN * .012, 1.);
    gl_Position = vArt.z > .001 ? vp * vec4(vW, 1.) : vec4(2., 2., 2., 1.);
  }`;

  const VS_TIEFE = `#version 300 es
  precision highp float;
  in vec3 ort; in float nr; uniform highp sampler2D daten; uniform mat4 sonneVP;
  out vec3 vL; flat out vec4 vArt, vMass;
  void main(){
    int z = int(nr + .5); vec4 l = vec4(ort, 1.);
    vec4 art = texelFetch(daten, ivec2(3, z), 0);
    vL = ort; vArt = art; vMass = texelFetch(daten, ivec2(4, z), 0);
    float da = art.z * (art.x > 3.5 && art.x < 4.5 ? 0. : 1.); // Die Bohle vor der Kamera wirft keinen Schatten
    vec3 w = vec3(dot(texelFetch(daten, ivec2(0, z), 0), l), dot(texelFetch(daten, ivec2(1, z), 0), l), dot(texelFetch(daten, ivec2(2, z), 0), l));
    gl_Position = da > .001 ? sonneVP * vec4(w, 1.) : vec4(2., 2., 2., 1.);
  }`;
  // Ein Dachziegel ist ein flacher Quader. Sein unteres Ende wird im Shader rund geschnitten (Biberschwanz).
  const BIBER = `float biber(vec3 l, vec3 m){ float x = l.x / m.x; return m.z - m.x * .46 * x * x - l.z; }`;
  const FS_TIEFE = `#version 300 es
  precision highp float; in vec3 vL; flat in vec4 vArt, vMass; ${BIBER}
  void main(){ if (vArt.x > 4.5 && vArt.x < 5.5 && biber(vL, vMass.xyz) < 0.) discard; }`;

  // vArt: x = Stoff (0 Holz, 1 Lime-Holz, 2 Tannengrün, 3 Band, 4 Bohle mit Schrift, 5 Dachziegel, 6 Unterspannbahn, 7 First),
  //       y = Saat, z = sichtbar, w = Kreidemarke (Ort auf dem Balken), beim Ziegel: 1 = fliegt noch und darf über das Fenster hinaus
  const FS_BALKEN = `#version 300 es
  precision highp float;
  in vec3 vW, vN, vL, vNL; in vec4 vS; flat in vec4 vArt, vMass;
  uniform vec3 auge, sonne, sonneFarbe, himmel, grund, lampe, lampeFarbe;
  uniform sampler2D tafel; uniform vec4 brand; uniform float anriss; // brand: Front, halbe Sichtweite, Glut, Unschärfe
  uniform vec4 fenster; // nur in diesem Ausschnitt zeichnen: links, unten, rechts, oben in Bildpunkten
  out vec4 farbe;
  ${RAUSCHEN}
  ${SCHATTEN}
  ${BIBER}
  // Gebrannter Ton: jeder Ziegel etwas anders, mit Flecken und Alterung. Ab Saat 900 ist er neu.
  vec3 ton(vec3 p, float s, float neu, out float faser){
    float a = h1(s * 1.7), b = h1(s * 3.1 + 2.);
    vec3 q = p + vec3(s * 3.7, 0., s * 1.9);
    float grob = n3(q * 6.), mittel = n3(q * 21.); faser = n3(q * 130.) * .6 + n3(q * 60.) * .4;
    vec3 c = mix(vec3(.335, .092, .043), vec3(.47, .158, .070), a);
    c = mix(c, vec3(.215, .066, .040), smoothstep(.55, 1., b) * .75);
    c = mix(c, vec3(.52, .215, .105), smoothstep(.62, .9, grob) * .35);
    c = mix(c, vec3(.115, .080, .058), smoothstep(.56, .86, mittel * .6 + grob * .4) * .42);
    vec3 frisch = vec3(.70, .225, .070) * (.92 + .16 * grob);
    c = mix(c, frisch, neu);
    return c * (.80 + .40 * faser);
  }
  vec3 holz(vec3 p, float s, out float faser){
    vec2 mark = vec2(.05 + .10 * h1(s), .07 + .12 * h1(s + 3.));
    vec3 q = p + vec3(0., 0., s * 7.3);
    float w1 = n3(vec3(p.xy * 5., q.z * .9)) - .5, w2 = n3(vec3(p.xy * 17., q.z * 2.3) + 4.) - .5;
    vec2 d = p.xy + mark + vec2(w1, -w1) * .035 + w2 * .008;
    float r = length(d);
    // Äste laufen vom Mark nach außen und biegen die Jahresringe zur Seite
    float ast = 0., rand = 0.;
    for (int i = 0; i < 3; i++) {
      float fi = float(i);
      float zk = (h1(s * 1.3 + fi * 9.1) - .5) * vMass.z * 1.9;
      float wk = .5 + 1.1 * h1(s * 2.1 + fi * 4.7);
      vec2 dir = vec2(cos(wk), sin(wk));
      float laengs = dot(d, dir);
      float quer = length(vec2(dot(d, vec2(-dir.y, dir.x)), (p.z - zk) * .8));
      float gross = (.010 + .012 * h1(s + fi * 5.)) * step(.35, h1(s * 3.7 + fi));
      float da = step(.0, laengs) * step(.0001, gross);
      r += da * gross * 1.5 * exp(-quer * quer / (gross * gross * 7.));
      ast = max(ast, da * (1. - smoothstep(gross * .75, gross * 1.02, quer)));
      rand = max(rand, da * exp(-pow((quer - gross) / (gross * .28), 2.)));
    }
    float lauf = r * (78. + 34. * h1(s + 8.)) + (n3(vec3(p.xy * 40., q.z * 3.)) - .5) * .35;
    float f = fract(lauf);
    float spaet = smoothstep(.25, .9, f) * (1. - smoothstep(.93, 1., f));
    faser = n3(vec3(p.xy * 330., q.z * 9.)) * .6 + n3(vec3(p.xy * 120., q.z * 4.)) * .4;
    vec3 hell = vec3(.735, .545, .345), dunkel = vec3(.44, .255, .115);
    vec3 c = mix(hell, dunkel, spaet * (.42 + .3 * h1(s + floor(lauf))));
    c = mix(c, vec3(.60, .40, .22), .35 * n3(vec3(p.xy * 3., q.z * .8) + 11.));
    c = mix(c, vec3(.16, .075, .03) * (1. + .5 * sin(r * 900.)), ast * .9);
    c = mix(c, vec3(.20, .10, .04), rand * .55);
    c *= .86 + .22 * faser;
    c *= .88 + .24 * h1(s + 5.);
    return c;
  }
  void main(){
    bool ziegel = vArt.x > 4.5 && vArt.x < 5.5;
    if (!(ziegel && vArt.w > .5) && (gl_FragCoord.x < fenster.x || gl_FragCoord.y < fenster.y || gl_FragCoord.x > fenster.z || gl_FragCoord.y > fenster.w)) discard;
    float rund = 1.;
    if (ziegel) { rund = biber(vL, vMass.xyz); if (rund < 0.) discard; }
    vec3 N = normalize(vN), A = normalize(auge - vW), L = sonne;
    float hirn = smoothstep(.6, .95, abs(normalize(vNL).z));
    float glanz = .10, glut = 0., faser;
    vec3 c;
    if (vArt.x > 5.5 && vArt.x < 6.5) { faser = n3(vL * 40.); c = vec3(.030, .032, .034) * (.7 + .6 * faser); hirn = 1.; }
    else if (ziegel || vArt.x > 6.5) {
      if (!ziegel) rund = 1.;
      float neu = step(900., vArt.y);
      c = ton(vL, vArt.y, neu, faser); hirn = 0.; glanz = .05 + .05 * neu;
      c *= 1. + .55 * (1. - smoothstep(.0, .016, rund)); // abgestoßene Kante fängt Licht
      c *= 1. - .25 * smoothstep(.10, .0, rund) * smoothstep(.0, .02, rund);
    } else c = holz(vL, vArt.y, faser);
    if (vArt.x > 4.5) { }
    else if (vArt.x < .5) {
      c = mix(c, c * vec3(.74, .66, .56), hirn);
    } else if (vArt.x < 1.5) {
      float korn = dot(c, vec3(.33));
      c = vec3(.585, 1., .0) * (.70 + .62 * korn);
      glanz = .16;
      if (vArt.w > -90. && abs(vNL.y) > .5) { // Beschriftet: linke Hälfte der Tafel vorn, rechte hinten und dort auf dem Kopf
        float vorn = step(0., vNL.y);
        vec2 q = vec2(.25 - vL.x / (4. * vMass.x) + .5 * (1. - vorn), .5 - (vorn * 2. - 1.) * vL.z / (2. * vMass.z)), e = vec2(.0022, .0022);
        float da = max(vorn, vArt.w), tinte = texture(tafel, q).r * da;
        c *= 1. + .5 * da * (texture(tafel, q - e).r - texture(tafel, q + e).r);
        c = mix(c, vec3(.016, .020, .010) * (.6 + .8 * faser), tinte);
        glanz *= 1. - .6 * tinte;
      }
    } else if (vArt.x < 2.5) {
      c = vec3(.040, .115, .035) * (.55 + 1. * faser) * (.8 + .5 * h1(vArt.y)); glanz = .05;
    } else if (vArt.x < 3.5) { c = vec3(.585, 1., .0); glanz = .2; }
    else if (vNL.x < -.5) {
      // Erst angerissen mit Kreide, dann brennt sich die Schrift von links nach rechts ein
      vec2 q = vec2(.5 + vL.z / (2. * brand.y), .5 - vL.y / (2. * vMass.y));
      float n = n3(vec3(vL.yz * 52., 2.)), fein = n3(vec3(vL.yz * vec2(260., 70.), 5.));
      float scharf = texture(tafel, q).r;
      float hof = textureLod(tafel, q, brand.w).r * .5 + textureLod(tafel, q, brand.w + 1.5).r * .5;
      float seit = brand.x - q.x + (n - .5) * .022, da = smoothstep(0., .01, seit);
      float kreide = 1. - abs(2. * textureLod(tafel, q, 2.).r - 1.);
      kreide = smoothstep(.40, .85, kreide) * smoothstep(.18, .42, n3(vec3(vL.yz * 420., 9.))) * step(q.x, anriss) * (1. - da);
      c = mix(c, vec3(.17, .33, .0), kreide * .9);
      float kohle = smoothstep(.40, .60, scharf + (fein - .5) * .2) * da;
      c = mix(c, c * vec3(.40, .23, .12), clamp(hof * 1.7 - .12, 0., 1.) * da * .8);
      c = mix(c, vec3(.040, .021, .013) * (.5 + 1. * fein), kohle);
      vec2 e = vec2(.0014, .010) * (.45 / brand.y);
      float kante = texture(tafel, q + e).r - texture(tafel, q - e).r;
      c *= 1. + da * clamp(-kante, 0., 1.) * .9; c *= 1. - da * clamp(kante, 0., 1.) * .35;
      glut = (kohle * (.30 + .9 * n * fein * 2.) + hof * .30 * (1. - kohle)) * exp(-max(seit, 0.) * 11.) * da * brand.z;
      glanz *= 1. - kohle * .8;
    }
    // Kreidemarke: dort gehört etwas hin
    if (vArt.x < .5 && vArt.w > -90.) {
      float dz = abs(vL.z - vArt.w) + (n3(vL * 90.) - .5) * .006;
      float strich = (1. - smoothstep(.006, .013, dz)) * step(.34, n3(vL * vec3(300., 300., 420.)));
      c = mix(c, vec3(.60, 1., .02), strich * .95);
    }
    N = normalize(N + (faser - .5) * .10 * (1. - hirn) * vec3(vN.y, vN.z, vN.x));
    float nl = max(dot(N, L), 0.);
    float s = nl > 0. ? licht(vS, 1.6, 9, gl_FragCoord.xy) : 0.;
    vec3 H = normalize(L + A);
    float boden = .45 + .55 * smoothstep(-.02, .75, vW.y + .28 * max(N.y, 0.));
    vec3 hell = sonneFarbe * nl * s + mix(grund, himmel, N.y * .5 + .5) * boden;
    vec3 zuL = lampe - vW; float dl = length(zuL); zuL /= dl;
    hell += lampeFarbe * (max(dot(N, zuL), 0.) * .92 + .08) / (.35 + dl * dl * .55);
    vec3 o = c * hell;
    o += (sonneFarbe * s * pow(max(dot(N, H), 0.), 46.) + lampeFarbe * .4 * pow(max(dot(N, normalize(zuL + A)), 0.), 30.) / (1. + dl)) * glanz;
    o += himmel * .10 * pow(1. - max(dot(N, A), 0.), 4.);
    o += vec3(2.7, .40, .035) * glut + vec3(1.2, .8, .2) * glut * glut * .5;
    o = 1. - exp(-o * 1.45);
    farbe = vec4(pow(o, vec3(1. / 2.2)), 1.);
  }`;

  const VS_BODEN = `#version 300 es
  precision highp float;
  in vec2 ecke; uniform mat4 vp, sonneVP; uniform float weit; out vec3 vW; out vec4 vS;
  void main(){ vW = vec3(ecke.x, 0., ecke.y) * weit; vS = sonneVP * vec4(vW + vec3(0., .004, 0.), 1.); gl_Position = vp * vec4(vW, 1.); }`;

  // Der Boden ist unsichtbar. Gezeichnet werden nur Schatten, Kreide und Lichtschein,
  // damit die Szene ohne Rahmen auf jeder Hintergrundfarbe steht.
  const FS_BODEN = `#version 300 es
  precision highp float;
  in vec3 vW; in vec4 vS;
  uniform vec4 fuss[10]; uniform int fuesse;
  uniform vec4 riss[10]; uniform vec2 rissStand[10]; uniform int risse;
  uniform vec4 pfosten[12]; uniform int pfostenZahl;
  uniform float dunkel, buehne; uniform vec3 lampe, lampeFarbe, buehneFarbe, kreideFarbe;
  out vec4 farbe;
  ${RAUSCHEN}
  ${SCHATTEN}
  float weich(vec4 s, vec2 px){
    vec3 q = s.xyz / s.w * .5 + .5;
    if (q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1.) return 1.;
    float dreh = igr(px) * 6.2831, tief = 0., zahl = 0.;
    for (int i = 0; i < 10; i++) {
      float r = sqrt((float(i) + .5) / 10.), w = float(i) * 2.39996 + dreh;
      float t = texture(tiefe, q.xy + vec2(cos(w), sin(w)) * r * 34. * texel).r;
      if (t < q.z - .0005) { tief += t; zahl += 1.; }
    }
    if (zahl < .5) return 1.;
    float weite = clamp((q.z - tief / zahl) * 260., 1.5, 30.);
    return licht(s, weite, 20, px + 3.);
  }
  void main(){
    float s = weich(vS, gl_FragCoord.xy);
    float ao = 1.;
    for (int i = 0; i < fuesse; i++) {
      vec2 d = abs(vW.xz - fuss[i].xy) - fuss[i].zw;
      float a = length(max(d, 0.)) + min(max(d.x, d.y), 0.);
      ao *= 1. - .55 * exp(-max(a, 0.) * 7.);
    }
    float weg = length(vW.xz);
    float schatt = (1. - s * mix(1., ao, .6)) * dunkel + (1. - ao) * dunkel * .45;
    float a = clamp(schatt, 0., .92) * (1. - smoothstep(4.5, 9., weg));
    vec3 licht = buehneFarbe * buehne * exp(-weg * weg * .035) * (.35 + .65 * s) * ao;

    // Lampe im Inneren: Ständer werfen lange Schatten nach außen
    float lk = lampeFarbe.r + lampeFarbe.g + lampeFarbe.b;
    if (lk > .01) {
      vec2 l = lampe.xz, zu = vW.xz - l; float dz = length(zu); vec2 dir = zu / max(dz, .001);
      float frei = 1.;
      for (int i = 0; i < pfostenZahl; i++) {
        vec2 p = pfosten[i].xy - l; float laengs = dot(p, dir);
        if (laengs > 0. && laengs < dz) {
          float ab = abs(dot(p, vec2(-dir.y, dir.x)));
          float breit = pfosten[i].z * (dz / max(laengs, .05)) * .5 / (dz / max(laengs, .05));
          float unscharf = .02 + .05 * (dz - laengs);
          frei *= smoothstep(breit - unscharf, breit + unscharf, ab);
        }
      }
      float h = lampe.y;
      licht += lampeFarbe * (.10 + .90 * frei) * ao * h / pow(h * h + dz * dz, 1.18) * .30;
    }

    vec3 kreide = vec3(0.); float ka = 0.;
    for (int i = 0; i < risse; i++) {
      vec2 p = riss[i].xy, q = riss[i].zw, r = q - p; float len = length(r); r /= len;
      float t = dot(vW.xz - p, r), n = abs(dot(vW.xz - p, vec2(-r.y, r.x)));
      float bis = step(0., t) * step(t, len * rissStand[i].x);
      float korn = n3(vec3(vW.xz * 150., float(i)));
      float kern = (1. - smoothstep(.011, .020, n + (korn - .5) * .012)) * smoothstep(.22, .5, korn);
      float hof = exp(-n * n * 900.) * step(.80, n3(vec3(vW.xz * 230., 7.))) * .55;
      ka = max(ka, bis * max(kern, hof) * rissStand[i].y);
    }
    float sichtig = 1. - smoothstep(6., 9.5, weg);
    ka *= sichtig;
    kreide = kreideFarbe * (.45 + .55 * s);
    vec3 o = 1. - exp(-licht * 1.45); o = pow(o, vec3(1. / 2.2)) * (1. - smoothstep(5., 9.5, weg));
    vec4 grundton = vec4(o, a);
    farbe = mix(grundton, vec4(kreide, 1.), ka);
  }`;

  const VS_SPLITTER = `#version 300 es
  precision highp float;
  in vec4 a; uniform mat4 vp; uniform vec3 mitte, spreiz; uniform float zeit, wucht, dichte, korn; out float vA;
  void main(){
    vec3 r = a.xyz * 2. - 1.;
    vec3 v = normalize(r + vec3(0., .25, 0.)) * wucht * (.2 + a.w * a.w * 1.6);
    float k = 4.;
    vec3 p = mitte + spreiz * (a.wxy * 2. - 1.) + v * (1. - exp(-k * zeit)) / k + vec3(0., -.55 * zeit * zeit, 0.);
    float leben = .5 + 1.1 * a.y;
    vA = clamp(1. - zeit / leben, 0., 1.) * .85;
    p.y = max(p.y, .004);
    gl_Position = vp * vec4(p, 1.);
    gl_PointSize = vA > 0. ? korn * dichte * (9. + 16. * a.x * a.x) / gl_Position.w : 0.;
  }`;
  const FS_SPLITTER = `#version 300 es
  precision mediump float; in float vA; uniform vec3 ton; out vec4 farbe;
  void main(){ float d = length(gl_PointCoord - .5) * 2.; float a = vA * (1. - smoothstep(.5, 1., d)); farbe = vec4(ton * a, a); }`;

  /* ---------- Geometrie: Balken mit gebrochenen Kanten ---------- */

  function quader(b, h, l, c, nr, orte, nummern) {
    const X = b / 2, Y = h / 2, Z = l / 2;
    const start = orte.length / 7;
    const id = (sx, sy, sz, k) => start + ((sx > 0 ? 4 : 0) + (sy > 0 ? 2 : 0) + (sz > 0 ? 1 : 0)) * 3 + k;
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
      orte.push(sx * X, sy * (Y - c), sz * (Z - c), sx, 0, 0, nr);
      orte.push(sx * (X - c), sy * Y, sz * (Z - c), 0, sy, 0, nr);
      orte.push(sx * (X - c), sy * (Y - c), sz * Z, 0, 0, sz, nr);
    }
    const dreieck = (p, q, r, aussen) => {
      const g = (i) => orte.slice(i * 7, i * 7 + 3);
      const n = V.kreuz(V.minus(g(q), g(p)), V.minus(g(r), g(p)));
      if (V.punkt(n, aussen) < 0) nummern.push(p, r, q); else nummern.push(p, q, r);
    };
    const viereck = (p, q, r, s, aussen) => { dreieck(p, q, r, aussen); dreieck(p, r, s, aussen); };
    for (const s of [-1, 1]) {
      viereck(id(s, -1, -1, 0), id(s, 1, -1, 0), id(s, 1, 1, 0), id(s, -1, 1, 0), [s, 0, 0]);
      viereck(id(-1, s, -1, 1), id(1, s, -1, 1), id(1, s, 1, 1), id(-1, s, 1, 1), [0, s, 0]);
      viereck(id(-1, -1, s, 2), id(1, -1, s, 2), id(1, 1, s, 2), id(-1, 1, s, 2), [0, 0, s]);
      for (const t of [-1, 1]) {
        viereck(id(s, t, -1, 0), id(s, t, 1, 0), id(s, t, 1, 1), id(s, t, -1, 1), [s, t, 0]);
        viereck(id(s, -1, t, 0), id(s, 1, t, 0), id(s, 1, t, 2), id(s, -1, t, 2), [s, 0, t]);
        viereck(id(-1, s, t, 1), id(1, s, t, 1), id(1, s, t, 2), id(-1, s, t, 2), [0, s, t]);
        for (const u of [-1, 1]) dreieck(id(s, t, u, 0), id(s, t, u, 1), id(s, t, u, 2), [s, t, u]);
      }
    }
  }

  /* ---------- Bühne ---------- */

  class Buehne {
    /* balken: [{ b, h, l, stoff, saat, marke }] */
    constructor(canvas, balken, { schatten = 1024, umfang = 4, dichteMax = 2 } = {}) {
      const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: true, powerPreference: 'high-performance' });
      if (!gl) throw new Error('kein WebGL2');
      this.c = canvas;
      this.gl = gl;
      this.balken = balken;
      this.umfang = umfang;
      this.dichteMax = dichteMax;
      this.aufloesung = schatten;
      this.stoesse = [];

      this.pBalken = LQ.programm(gl, VS_BALKEN, FS_BALKEN);
      this.pTiefe = LQ.programm(gl, VS_TIEFE, FS_TIEFE);
      this.pBoden = LQ.programm(gl, VS_BODEN, FS_BODEN);
      this.pSplitter = LQ.programm(gl, VS_SPLITTER, FS_SPLITTER);

      const orte = [];
      const nummern = [];
      balken.forEach((t, i) => quader(t.b, t.h, t.l, t.kante ?? 0.011, i, orte, nummern));
      this.zahl = nummern.length;
      const vbo = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(orte), gl.STATIC_DRAW);
      const ibo = gl.createBuffer();
      const verbinde = (p, felder) => {
        const vao = gl.createVertexArray();
        gl.bindVertexArray(vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
        for (const [name, n, v] of felder) {
          const o = gl.getAttribLocation(p.p, name);
          if (o < 0) continue;
          gl.enableVertexAttribArray(o);
          gl.vertexAttribPointer(o, n, gl.FLOAT, false, 28, v);
        }
        return vao;
      };
      this.vaoBalken = verbinde(this.pBalken, [['ort', 3, 0], ['norm', 3, 12], ['nr', 1, 24]]);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(nummern), gl.STATIC_DRAW);
      this.vaoTiefe = verbinde(this.pTiefe, [['ort', 3, 0], ['nr', 1, 24]]);

      const einfach = (p, name, n, feld) => {
        const vao = gl.createVertexArray();
        gl.bindVertexArray(vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, feld, gl.STATIC_DRAW);
        const o = gl.getAttribLocation(p.p, name);
        gl.enableVertexAttribArray(o);
        gl.vertexAttribPointer(o, n, gl.FLOAT, false, 0, 0);
        return vao;
      };
      this.vaoBoden = einfach(this.pBoden, 'ecke', 2, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]));
      this.vaoSplitter = einfach(this.pSplitter, 'a', 4, Float32Array.from({ length: 4 * 420 }, Math.random));

      this.daten = new Float32Array(balken.length * 5 * 4);
      balken.forEach((t, i) => {
        const o = i * 20;
        this.daten.set([t.stoff || 0, t.saat ?? i * 1.37 + 0.5, 1, t.marke ?? -99], o + 12);
        this.daten.set([t.b / 2, t.h / 2, t.l / 2, 0], o + 16);
      });
      this.tex = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, 5, balken.length, 0, gl.RGBA, gl.FLOAT, this.daten);
      for (const [k, w] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, w);

      this.tiefe = gl.createTexture();
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, this.tiefe);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, schatten, schatten, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, this.tiefe);
      this.fbo = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.tiefe, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      // Dieselbe Tiefenkarte zweimal lesen: einmal als Vergleich, einmal als Rohwert
      const vergleich = gl.createSampler();
      gl.samplerParameteri(vergleich, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
      gl.samplerParameteri(vergleich, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
      gl.samplerParameteri(vergleich, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.samplerParameteri(vergleich, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      const roh = gl.createSampler();
      gl.samplerParameteri(roh, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.samplerParameteri(roh, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      for (const s of [vergleich, roh]) {
        gl.samplerParameteri(s, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.samplerParameteri(s, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      }
      this.vergleich = vergleich;
      this.roh = roh;

      gl.enable(gl.CULL_FACE);
      gl.enable(gl.DEPTH_TEST);
      this.groesse();
    }

    groesse() {
      const r = this.c.getBoundingClientRect();
      const d = Math.min(window.devicePixelRatio || 1, this.dichteMax) * LQ.guete;
      this.guete = LQ.guete;
      const w = Math.max(2, Math.round(r.width * d));
      const h = Math.max(2, Math.round(r.height * d));
      if (this.c.width !== w || this.c.height !== h) { this.c.width = w; this.c.height = h; }
      this.dichte = d;
      this.seite = w / h;
    }

    setze(i, m, sichtbar = 1, frei) {
      const o = i * 20;
      for (let k = 0; k < 12; k++) this.daten[o + k] = m[k];
      this.daten[o + 14] = sichtbar;
      if (frei !== undefined) this.daten[o + 15] = frei;
    }

    stoss(ort, { wucht = 1, spreiz = [0.05, 0.05, 0.05], ton = [0.8, 1, 0], zahl = 420, korn = 1 } = {}, zeit = 0) {
      this.stoesse.push({ ort, wucht, spreiz, ton, zeit, zahl, korn, ab: zahl < 420 ? Math.floor(Math.random() * (420 - zahl)) : 0 });
      if (this.stoesse.length > 10) this.stoesse.shift();
    }

    /* Schrift für die Bohle (Stoff 4) oder einen beschrifteten Stein (Stoff 1 mit Marke): weiß auf schwarz */
    tafel(bild) {
      const gl = this.gl;
      this.schrift = this.schrift || gl.createTexture();
      gl.activeTexture(gl.TEXTURE3);
      gl.bindTexture(gl.TEXTURE_2D, this.schrift);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bild);
      gl.generateMipmap(gl.TEXTURE_2D);
      for (const [k, w] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, w);
    }

    kamera({ auge, ziel, fov = 0.5, versatz = [0, 0] }) {
      this.vp = mal4(linse(fov, this.seite, 0.5, 60, versatz[0], versatz[1]), blick(auge, ziel));
      return this.vp;
    }

    /* Wo landet ein Punkt im Raum auf der Leinwand? In CSS-Pixeln, für die letzte Kamera */
    wo([x, y, z]) {
      const m = this.vp;
      const w = m[3] * x + m[7] * y + m[11] * z + m[15];
      return [
        (0.5 + (0.5 * (m[0] * x + m[4] * y + m[8] * z + m[12])) / w) * (this.c.width / this.dichte),
        (0.5 - (0.5 * (m[1] * x + m[5] * y + m[9] * z + m[13])) / w) * (this.c.height / this.dichte),
      ];
    }

    /* bild: Kamera, Licht und Boden für diesen Moment */
    zeichne(bild) {
      const gl = this.gl;
      const { auge, zeit = 0 } = bild;
      const sonne = V.eins(bild.sonne || [-0.55, 0.9, 0.62]);
      const vp = this.kamera(bild);
      const mitte = bild.schattenMitte || [0, 1, 0];
      const u = this.umfang;
      const sonneVP = mal4(parallel(u, u, 1, 24), blick(V.plus(mitte, sonne, 12), mitte));

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.tex);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 5, this.balken.length, gl.RGBA, gl.FLOAT, this.daten);

      // 1. Schattenkarte
      gl.bindSampler(1, null);
      gl.bindSampler(2, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
      gl.viewport(0, 0, this.aufloesung, this.aufloesung);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.disable(gl.BLEND);
      gl.enable(gl.POLYGON_OFFSET_FILL);
      gl.polygonOffset(1.6, 3);
      gl.useProgram(this.pTiefe.p);
      gl.uniform1i(this.pTiefe.u.daten, 0);
      gl.uniformMatrix4fv(this.pTiefe.u.sonneVP, false, sonneVP);
      gl.bindVertexArray(this.vaoTiefe);
      gl.drawElements(gl.TRIANGLES, this.zahl, gl.UNSIGNED_SHORT, 0);
      gl.disable(gl.POLYGON_OFFSET_FILL);

      // 2. Bild
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, this.c.width, this.c.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.bindSampler(1, this.vergleich);
      gl.bindSampler(2, this.roh);
      const gemeinsam = (p) => {
        gl.useProgram(p.p);
        const s = p.u;
        gl.uniform1i(s.daten, 0);
        gl.uniform1i(s.schatten, 1);
        if (s.tiefe) gl.uniform1i(s.tiefe, 2);
        gl.uniform1f(s.texel, 1 / this.aufloesung);
        gl.uniformMatrix4fv(s.vp, false, vp);
        gl.uniformMatrix4fv(s.sonneVP, false, sonneVP);
        gl.uniform3fv(s.lampe, bild.lampe || [0, 1, 0]);
        gl.uniform3fv(s.lampeFarbe, bild.lampeFarbe || [0, 0, 0]);
        return s;
      };
      let s = gemeinsam(this.pBalken);
      gl.uniform3fv(s.auge, auge);
      gl.uniform3fv(s.sonne, sonne);
      gl.uniform3fv(s.sonneFarbe, bild.sonneFarbe || [1.55, 1.46, 1.3]);
      gl.uniform3fv(s.himmel, bild.himmel || [0.42, 0.46, 0.48]);
      gl.uniform3fv(s.grund, bild.grund || [0.26, 0.27, 0.22]);
      gl.uniform1i(s.tafel, 3);
      gl.uniform4fv(s.brand, bild.brand || [0, 1, 0, 0]);
      gl.uniform1f(s.anriss, bild.anriss || 0);
      gl.uniform4fv(s.fenster, bild.fenster || [-1, -1, 1e6, 1e6]);
      gl.bindVertexArray(this.vaoBalken);
      gl.drawElements(gl.TRIANGLES, this.zahl, gl.UNSIGNED_SHORT, 0);

      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      gl.disable(gl.CULL_FACE);
      if (bild.boden !== false) {
      s = gemeinsam(this.pBoden);
      gl.uniform1f(s.weit, 10);
      gl.uniform1f(s.dunkel, bild.dunkel ?? 0.5);
      gl.uniform1f(s.buehne, bild.buehne ?? 0);
      gl.uniform3fv(s.buehneFarbe, bild.buehneFarbe || [0.02, 0.022, 0.017]);
      gl.uniform3fv(s.kreideFarbe, bild.kreide || [0.8, 1, 0]);
      const felder = (ort, liste, n) => { if (ort && liste.length) gl['uniform' + n + 'fv'](ort, liste.flat()); };
      const f = bild.fuesse || [];
      gl.uniform1i(s.fuesse, f.length);
      felder(s.fuss, f, 4);
      const r = bild.risse || [];
      gl.uniform1i(s.risse, r.length);
      felder(s.riss, r.map((x) => x.linie), 4);
      felder(s.rissStand, r.map((x) => [x.bis, x.staerke ?? 1]), 2);
      const p = bild.pfosten || [];
      gl.uniform1i(s.pfostenZahl, p.length);
      felder(s.pfosten, p, 4);
      gl.bindVertexArray(this.vaoBoden);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }

      this.stoesse = this.stoesse.filter((x) => zeit - x.zeit < 1.7);
      if (this.stoesse.length) {
        gl.useProgram(this.pSplitter.p);
        const q = this.pSplitter.u;
        gl.uniformMatrix4fv(q.vp, false, vp);
        gl.uniform1f(q.dichte, this.dichte * Math.min(1.6, 0.6 + this.c.height / this.dichte / 700));
        gl.bindVertexArray(this.vaoSplitter);
        for (const x of this.stoesse) {
          gl.uniform3fv(q.mitte, x.ort);
          gl.uniform3fv(q.spreiz, x.spreiz);
          gl.uniform3fv(q.ton, x.ton);
          gl.uniform1f(q.zeit, zeit - x.zeit);
          gl.uniform1f(q.wucht, x.wucht);
          gl.uniform1f(q.korn, x.korn);
          gl.drawArrays(gl.POINTS, x.ab, x.zahl);
        }
      }
      gl.depthMask(true);
      gl.enable(gl.CULL_FACE);
      gl.disable(gl.BLEND);
    }
  }

  LQ.V = V;
  LQ.strecke = strecke;
  LQ.versetzt = versetzt;
  LQ.Buehne = Buehne;
  LQ.vorab.push([VS_BALKEN, FS_BALKEN], [VS_TIEFE, FS_TIEFE], [VS_BODEN, FS_BODEN], [VS_SPLITTER, FS_SPLITTER]);
})();

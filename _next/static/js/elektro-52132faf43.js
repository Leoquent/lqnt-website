/* elektro.js
   Idee 2: Elektro. Ein Rohbau bei Nacht: Man hat nur die Taschenlampe, bis jemand den Schalter findet.
   Wand, Buchstaben, Lampe und Schalter sind ein einziges Bild aus der Grafikkarte. Jeder Schatten entsteht aus dem
   Abstand der Buchstaben zur Wand, deshalb wandern sie mit, wenn die Lampe pendelt. Das O von „STROM“ ist die Lampe. */
(function () {
  'use strict';
  const LQ = window.LQ;
  const { klemme, stufe, misch } = LQ;
  const $ = (s, w = document) => w.querySelector(s);

  /* Sichtbeton: Wolken, Schlieren, Luftblasen, die Fugen der Schalung und die Löcher der Anker.
     Die Wand ändert sich nie, also wird sie einmal gemalt: Rot ist ihre Helligkeit, Grün und Blau ihre Neigung. */
  const FS_WAND = `#version 300 es
  precision highp float;
  in vec2 uv; out vec4 farbe;
  uniform sampler2D tR, tBlasen;
  uniform vec2 uG; uniform float uFs;
  vec3 N(vec2 p){ return texture(tR, p).rgb; }
  float fuge(vec2 p, out float loch){
    float m = max(uG.x, uG.y);
    vec2 feld = uG.x > uG.y ? vec2(.348, .262) * m : vec2(.262, .31) * m;
    vec2 tafel = (fract((p - uG * .5) / feld + vec2(.18, .37)) - .5) * feld;
    vec2 r = feld * .5 - abs(tafel);
    loch = length(r - feld.y * .17);
    return min(r.x, r.y);
  }
  float hoehe(vec2 p){
    float loch, f = fuge(p, loch), r = uFs * .043;
    return -texture(tBlasen, p / 700.).r * 2.6 + N(p / 210.).b * .55 + N(p / 640.).g * 1.5
      - 2.4 * smoothstep(1.5, .3, f) - 7. * smoothstep(r + 1.2, r - 1.6, loch);
  }
  void main(){
    vec2 p = uv * uG;
    float h = hoehe(p), loch, f = fuge(p, loch);
    vec3 n = normalize(vec3(h - hoehe(p + vec2(1., 0.)), h - hoehe(p + vec2(0., 1.)), 1.9));
    float wolke = N(p / 2100. + .13).r * .6 + N(p / 760. + .4).r * .4;
    float hell = .40 * (.74 + .62 * smoothstep(.25, .75, wolke)) * (.90 + .2 * N(p / vec2(260., 2300.)).g) * (.93 + .14 * N(p / 180.).b);
    hell *= 1. - .35 * texture(tBlasen, p / 700.).r;
    hell *= 1. - .55 * smoothstep(1.7, .2, f) + .10 * smoothstep(5., 1.6, f) * smoothstep(1.2, 1.7, f);
    hell *= 1. - .62 * smoothstep(uFs * .043, uFs * .036, loch);
    farbe = vec4(hell, n.xy * .5 + .5, 1.);
  }`;

  const FS_ROHBAU = `#version 300 es
  precision highp float;
  in vec2 uv; out vec4 farbe;
  uniform sampler2D tR, tWand, tForm, tWeich, tSchein, tAn;
  uniform vec2 uG;        // Größe in CSS-Pixeln, alle Längen hier sind welche
  uniform float uFs;      // Schriftgröße von „DA IST STROM DRAUF.“
  uniform vec3 uKam;      // Auge: Mitte und Abstand zur Wand
  uniform vec4 uKegel;    // Taschenlampe: Ziel, Radius, Stärke
  uniform vec3 uHand;     // und wo man sie hält
  uniform vec4 uLampe;    // Mitte des O, Abstand zur Wand, Radius
  uniform vec2 uPendel;   // Winkel, Höhe der Aufhängung
  uniform float uAn;      // Lampe: 0 aus, 1 an, beim Zünden kurz darüber
  uniform vec4 uName;     // Kasten um den Firmennamen
  uniform float uZeilen;
  uniform vec4 uSchalter; // Mitte, halbe Größe, Hebel 0 unten bis 1 oben
  uniform float uGlimm;   // Leuchtring am Schalter
  const vec3 NACHT = vec3(.010, .0145, .025), SCHILD = vec3(1., .70, .33), LIME = vec3(.60, 1., 0.), MESSING = vec3(.70, .45, .17);
  const float KRAFT = 2.75;

  vec4 form(vec2 p){ return texture(tForm, p / uG); }     // scharf: Rot der Spruch, Grün der Name, Blau dessen leuchtende Front
  vec4 weich(vec2 p){ return texture(tWeich, p / uG); }   // verwischt: der Spruch dreimal, in Alpha der Name
  float korn(vec2 p){ return texture(tR, p).b; }
  float kasten(vec2 q, vec2 b, float r){ vec2 d = abs(q) - b + r; return length(max(d, 0.)) + min(max(d.x, d.y), 0.) - r; }
  float strecke(vec2 p, vec2 a, vec2 b){ vec2 q = p - a, l = b - a; return length(q - l * clamp(dot(q, l) / dot(l, l), 0., 1.)); }
  vec2 ebene(vec2 p, float h){ return p + (uKam.xy - p) * h / uKam.z; } // wo der Blick durch p die Höhe h über der Wand trifft
  // Wie weit der Name hier schon leuchtet: genau für einen Buchstaben, weich für den Schein an der Wand
  float leuchtet(vec2 q){ vec2 s = (q - uName.xy) / uName.zw; return texture(tAn, vec2(s.x, (clamp(floor(s.y * uZeilen), 0., uZeilen - 1.) + .5) / uZeilen)).r * 1.5; }
  float schein(vec2 q){ vec2 s = (q - uName.xy) / uName.zw, d = vec2(.55 * uName.w / uZeilen / uName.z, 0.); return (texture(tAn, s).r + texture(tAn, s - d).r + texture(tAn, s + d).r) * .5; }

  vec3 kegel(vec3 P, out vec3 nach){
    vec3 A = vec3(uKegel.xy, 0.), achse = normalize(A - uHand), v = P - uHand;
    float l = dot(v, achse), e = length(v - achse * l) / l * length(A - uHand) / uKegel.z;
    nach = -normalize(v);
    float s = 1.05 * exp(-pow(e / .60, 2.6)) + .62 * smoothstep(1.16, .72, e) + .055 * smoothstep(2.7, 1., e) + .10 * exp(-pow((e - 1.03) / .055, 2.));
    return vec3(.90, .96, 1.) * s * (1. - .10 * smoothstep(.25, 0., e)) * 2.15 * uKegel.w * pow(length(A - uHand) / length(v), 2.);
  }

  void main(){
    vec2 p = uv * uG;
    float z0 = uFs * .055, z1 = uFs * .125, zn = uFs * .085; // Buchstaben: Rückseite, Front, Front des Namens
    bool taschenlampe = uKegel.w > .002;

    // In Ruhe hängt die Kugel aus Sicht der Mitte genau dort, wo das O steht
    float lz = uLampe.z, kl = lz / uKam.z;
    vec2 L0 = uLampe.xy + (uG * .5 - uLampe.xy) * kl;
    float lang = L0.y - uPendel.y;
    vec3 L = vec3(L0.x + sin(uPendel.x) * lang, uPendel.y + cos(uPendel.x) * lang, lz);
    float Rw = uLampe.w * (1. - kl);
    vec3 glut = mix(vec3(1., .20, .015), vec3(1., .485, .115), smoothstep(0., .8, uAn)) * uAn * KRAFT;

    /* ---------- Wand ---------- */
    vec4 wand = texelFetch(tWand, ivec2(gl_FragCoord.xy), 0);
    vec3 n = vec3(wand.gb * 2. - 1., 0.); n.z = sqrt(max(1. - dot(n.xy, n.xy), .01));
    vec4 w = weich(p), wn = texture(tSchein, p / uG) * schein(p);
    float nah = (w.g + w.b) * .5;
    vec3 licht = NACHT * (1. - .55 * nah), nl = vec3(0., 0., 1.);

    if (taschenlampe) {
      vec3 t = kegel(vec3(p, 0.), nl);
      vec2 zu = (uHand.xy - p) / uHand.z;
      float s = 0.;
      vec4 grob = weich(p + zu * mix(z0, z1, .5));
      if (grob.b + grob.a > .002) {
        for (int i = 0; i < 5; i++) s = max(s, form(p + zu * mix(z0, z1, float(i) * .25)).r);
        for (int i = 1; i < 4; i++) s = max(s, form(p + zu * zn * float(i) / 3.).g);
      }
      vec2 q = p + zu * lz;
      s = max(s, smoothstep(Rw * 1.07, Rw * .93, length(q - L.xy)));
      s = max(s, smoothstep(3.4, 1.4, strecke(q, vec2(L0.x, uPendel.y), L.xy)) * .9);
      licht += t * (1. - s) * max(dot(n, nl), 0.);
    }
    if (uAn > .001) {
      vec3 zl = L - vec3(p, 0.); float dl = length(zl); zl /= dl;
      float s = 0.;
      vec4 grob = weich(p + (L.xy - p) * (z0 + z1) * .5 / lz);
      if (grob.b + grob.a > .002) for (int i = 0; i < 4; i++) {
        float h = mix(z0, z1, (float(i) + .5) * .25);
        vec2 q = p + (L.xy - p) * h / lz;
        vec4 b = weich(q);
        s = max(s, max(mix(form(q).r, b.r, .8), b.a * .9 * step(h, zn)));
      }
      licht += glut * (pow(lz / dl, 3.) * (1. - s) * clamp(dot(n, zl) / max(zl.z, .05), 0., 1.7)
        + .085 * n.z * (1. - .75 * nah) / (1. + pow(dl / (uFs * 3.1), 2.)));
    }
    licht += SCHILD * (wn.r * .7 + wn.g * 1.5 + wn.b * 1.7 + wn.a * 1.3) * (.55 + .45 * n.z);
    vec3 c = wand.r * vec3(1., .985, .955) * licht;

    /* ---------- „DA IST STROM DRAUF.“: schwarzes Blech mit Abstand zur Wand ---------- */
    if (w.b > .002) {
      vec3 auge;
      float seite = 0., hs = z0; vec2 qs = p;
      for (int i = 0; i < 6; i++) { float h = mix(z0, z1, float(i) / 6.); vec2 q = ebene(p, h); float m = form(q).r; if (m > seite) { seite = m; qs = q; hs = h; } }
      vec2 q = ebene(p, z1);
      float vorn = form(q).r;
      if (seite > .003) {
        vec2 d = vec2(1.6, 0.);
        vec3 ns = vec3(-normalize(vec2(weich(qs + d.xy).r - weich(qs - d.xy).r, weich(qs + d.yx).r - weich(qs - d.yx).r) + 1e-5), 0.);
        vec3 S = vec3(qs, hs), zs = L - S; float ds = length(zs);
        vec3 cs = vec3(.0008, .0011, .0018) + glut * pow(lz / ds, 2.) * max(dot(ns, zs / ds), 0.) * .125 + SCHILD * (wn.r + wn.g) * .09;
        if (taschenlampe) { vec3 t = kegel(S, nl); cs += t * max(dot(ns, nl), 0.) * .05; }
        c = mix(c, cs, seite);
      }
      if (vorn > .003) {
        vec3 V = vec3(q, z1), zv = L - V; float dv = length(zv); zv /= dv;
        auge = normalize(vec3(uKam.xy - q, uKam.z));
        vec3 nv = normalize(vec3((vec2(korn(q / 90.), korn(q / 90. + .5)) - .5) * .10, 1.));
        vec2 zuL = normalize(L.xy - q + 1e-3); // Kante: hell nur dort, wo Licht hinkommt
        float kante = vorn * (1. - form(q + zuL * 1.5).r) * .42 + vorn * (1. - form(q + zuL * 3.2).r) * .05;
        vec3 cv = vec3(.0012, .0015, .0022) + SCHILD * (wn.g + wn.b) * .012;
        cv += glut * pow(lz / dv, 2.) * (max(dot(nv, zv), 0.) * .0055 + pow(max(dot(nv, normalize(zv + auge)), 0.), 22.) * .022 + kante);
        if (taschenlampe) {
          vec3 t = kegel(V, nl);
          cv += t * (max(dot(nv, nl), 0.) * .015 + pow(max(dot(nv, normalize(nl + auge)), 0.), 60.) * .075 + vorn * (1. - form(q + normalize(uHand.xy - q) * 1.4).r) * .20);
        }
        c = mix(c, cv, vorn);
      }
    }
    /* ---------- Firmenname: schwarze Zarge, Front aus Opalglas ---------- */
    if (w.a > .002) {
      float seite = 0.; vec2 qs = p;
      for (int i = 0; i < 5; i++) { vec2 q = ebene(p, zn * float(i) * .2); float m = form(q).g; if (m >= seite) { seite = m; qs = q; } }
      vec2 q = ebene(p, zn);
      vec4 f = form(q);
      if (seite + f.g > .003) {
        vec3 V = vec3(q, zn), zv = L - V; float dv = length(zv); zv /= dv;
        float hier = leuchtet(q);
        vec3 rand = vec3(.0010, .0013, .0020) + SCHILD * (wn.r + wn.g) * .06 + glut * pow(lz / dv, 2.) * .02;
        vec3 glas = vec3(.50, .51, .52) * (NACHT * 1.1 + glut * (pow(lz / dv, 2.) * zv.z + .05));
        if (taschenlampe) {
          vec3 t = kegel(V, nl);
          glas += t * (.51 * max(nl.z, 0.) + pow(max(normalize(nl + normalize(vec3(uKam.xy - q, uKam.z))).z, 0.), 90.) * .4);
          rand += t * .02;
        }
        glas = mix(glas, mix(vec3(2.0, 1.12, .40), vec3(2.6, 1.95, 1.15), smoothstep(.55, 1., weich(q).a)) * hier, smoothstep(0., .5, hier));
        c = mix(c, rand, seite);
        c = mix(c, mix(rand, glas, f.b), f.g);
      }
    }
    /* ---------- Schalter: Platte, Leuchtring, Hebel aus Messing ---------- */
    {
      float s = uSchalter.z, px = 1.2 / s; vec2 q = (p - uSchalter.xy) / s;
      if (max(abs(q.x), abs(q.y)) < 2.8) {
        float platte = kasten(q, vec2(1.), .13), ring = abs(length(q) - .47);
        vec3 zl = normalize(L - vec3(uSchalter.xy, 0.));
        c *= 1. - .62 * smoothstep(.20, -.12, kasten(q + zl.xy * .16 - vec2(0., .05), vec2(.99), .16)) * smoothstep(-.02, .02, platte);
        c += LIME * uGlimm * .035 * exp(-max(platte, 0.) * 2.6) * smoothstep(2.8, 1.4, length(q)) * smoothstep(-.01, .02, platte);
        if (platte < px) {
          vec3 E = vec3(.02, .026, .036) + glut * .42 + SCHILD * wn.a * .5;
          if (taschenlampe) { vec3 t = kegel(vec3(p, 0.), nl); E += t * .9; }
          float strich = korn(vec2(p.x / 900., p.y / 26.)) - .5, fase = smoothstep(-.075, 0., platte);
          vec3 np = normalize(vec3(sign(q) * fase * step(.86, abs(q)) * .9, 1.));
          vec3 a = vec3(.017, .017, .018) * E * (1. + .5 * strich) + E * .05 * pow(max(dot(np, vec3(-.287, -.492, .822)), 0.), 24.) * (1. + strich) + E * .10 * fase * max(dot(np.xy, vec2(-.5, -.8)), 0.);
          a += LIME * uGlimm * (.10 * exp(-ring * 11.) + .010);
          for (int i = 0; i < 2; i++) { // Schrauben
            vec2 r = q - vec2(0., i == 0 ? -.80 : .80);
            float schlitz = smoothstep(px, -px, abs(r.x * .8 + r.y * .6) - .012);
            a = mix(a, MESSING * E * (.26 + .5 * smoothstep(.3, -.5, (r.y + r.x) / .07)) * (1. - .8 * schlitz), smoothstep(px, -px, length(r) - .062));
          }
          a = mix(a, mix(vec3(.05, .06, .03) * E, LIME * 2.6 * uGlimm, min(uGlimm * 2., 1.)), smoothstep(px, -px, ring - .030));
          float fassung = length(q) - .37, winkel = atan(q.y, q.x);
          a = mix(a, MESSING * E * (.16 + .62 * pow(.5 + .5 * cos(winkel + 2.1), 2.) + .25 * pow(.5 + .5 * cos(winkel - 1.), 6.)), smoothstep(px, -px, fassung));
          a = mix(a, vec3(.008) * E, smoothstep(px, -px, fassung + .10));
          // Der Hebel ragt aus der Wand: Umgelegt wird er dabei kurz kürzer
          float o = mix(1., -1., uSchalter.w);
          vec2 u = vec2(0., .02 * o), l = vec2(0., .41 * o), sch = q - vec2(.10, .16);
          float t = clamp(dot(q - u, l) / max(dot(l, l), 1e-4), 0., 1.), r = mix(.125, .19, t);
          float ts = clamp(dot(sch - u, l) / max(dot(l, l), 1e-4), 0., 1.);
          a *= 1. - .6 * smoothstep(.12, -.06, length(sch - u - l * ts) - r);
          vec2 kq = (q - u - l) / r;
          float kopf = smoothstep(1.02, .96, length(kq)), vx = clamp((q.x - u.x) / r, -1., 1.);
          float raendel = smoothstep(.15, .5, t) * (.5 + .5 * sin((q.x * .9 + q.y) * 150.) * sin((q.x * .9 - q.y) * 150.));
          vec3 nh = normalize(vec3(vx, mix(0., kq.y, kopf), sqrt(max(1. - vx * vx, .02))));
          vec3 le = normalize(mix(vec3(-.45, -.6, .75), vec3(zl.xy, .8), min(uAn, 1.)));
          vec3 hebel = MESSING * E * (.10 + .75 * max(dot(nh, le), 0.) * (.75 + .5 * raendel)) + E * vec3(1., .82, .5) * .9 * pow(max(dot(nh, normalize(le + vec3(0., 0., 1.))), 0.), 30.);
          a = mix(a, hebel + LIME * uGlimm * .10 * smoothstep(.55, 0., t), smoothstep(px, -px, length(q - u - l * t) - r));
          c = mix(c, a, smoothstep(px, -px, platte));
        }
      }
    }
    /* ---------- Die Lampe: Textilkabel, Kappe aus Messing, Kugel aus Opalglas ---------- */
    {
      vec2 A = vec2(L0.x, uPendel.y), sA = (A - uKam.xy * kl) / (1. - kl), sL = (L.xy - uKam.xy * kl) / (1. - kl);
      float R = uLampe.w;
      vec2 ri = normalize(sL - sA), qu = vec2(ri.y, -ri.x), r = p - sL;
      float laengs = dot(r, ri), quer = dot(r, qu);
      vec2 b = r / R; float d2 = dot(b, b), d = sqrt(d2);
      float kugel = smoothstep(1. + 1.1 / R, 1. - 1.1 / R, d);
      if (laengs < R * 1.1 && abs(quer) < R * 1.1) {
        vec3 E = vec3(.02, .028, .04), t = vec3(0.);
        if (taschenlampe) t = kegel(vec3(ebene(p, lz), lz), nl);
        float dick = max(R * .021, 1.4);
        vec3 kabel = vec3(.62, .36, .05) * (.35 + .65 * (.5 + .5 * sin((laengs + quer * 1.2) * 3.1 / dick))) * sqrt(max(1. - quer * quer / (dick * dick * 1.15), .04));
        c = mix(c, kabel * (E + t * .6 + glut * .40), smoothstep(.7, -.7, abs(quer) - dick) * step(laengs, -R));
        vec2 kq = vec2(quer, laengs + R * 1.03);
        float kv = clamp(kq.x / (R * .25), -1., 1.);
        vec3 kappe = vec3(.72, .46, .17) * (.10 + .9 * pow(max(1. - abs(kv + .35), 0.), 2.5) + .35 * pow(max(1. - abs(kv - .62), 0.), 6.));
        c = mix(c, kappe * (E + t + glut * (.42 + .3 * smoothstep(-R * .13, R * .13, kq.y))), smoothstep(.8, -.8, kasten(kq, vec2(R * .25, R * .13), R * .03)) * (1. - kugel));
        if (kugel > 0.) {
          vec3 nk = vec3(b, sqrt(max(1. - d2, 0.))), opal = vec3(.70, .71, .70);
          vec3 ck = opal * E * (.6 + .4 * nk.z) + vec3(.03, .04, .055) * pow(1. - nk.z, 3.);
          if (taschenlampe) {
            vec3 zu = normalize(uHand - L), tt = kegel(L + nk * Rw, nl);
            ck += tt * opal * .85 * pow(clamp(dot(nk, zu) * .5 + .5, 0., 1.), 1.6) + .12 * opal * kegel(vec3(L.xy, lz), nl) * (1. - .4 * d);
            ck += uKegel.w * 2.6 * pow(max(dot(nk, normalize(zu + vec3(0., 0., 1.))), 0.), 1500.) * smoothstep(.04, .5, dot(tt, vec3(.33)));
          }
          vec3 glueh = mix(vec3(2.1, .82, .15), vec3(4., 2.9, 1.6), smoothstep(-.05, 1., nk.z)) * mix(vec3(1., .35, .1), vec3(1.), smoothstep(0., .8, uAn));
          c = mix(c, mix(ck, glueh * min(uAn, 1.1), smoothstep(0., .4, uAn)), kugel);
        }
      }
      c += glut * (1. - kugel) * (.072 * exp(-max(d - 1., 0.) * 3.2) + .018 / (1. + d2 * .3));
    }
    c += SCHILD * (wn.r * .10 + wn.g * .16 + wn.b * .10);

    // Zu den Ecken hin dunkler, oben etwas mehr: Dort steht die Kopfzeile
    c *= (1. - .30 * smoothstep(.45, 1.15, length((uv - .5) * vec2(1.25, 1.1)))) * (1. - .34 * smoothstep(110., 0., p.y));
    c = max(mix(vec3(dot(c, vec3(.3, .59, .11))), c, 1. + .10 * min(uAn, 1.)), 0.);
    c = (c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14);
    farbe = vec4(pow(clamp(c, 0., 1.), vec3(.4545)) + (fract(sin(dot(gl_FragCoord.xy, vec2(12.99, 78.23))) * 43758.5) - .5) / 128., 1.);
  }`;

  LQ.vorab.push([LQ.VS_FLAECHE, FS_WAND], [LQ.VS_FLAECHE, FS_ROHBAU]);

  // Luftblasen im Beton, wenige große und viele kleine. Kachelbar.
  const blasen = (seite) => {
    const w = LQ.wuerfel(99), d = new Uint8Array(seite * seite);
    for (let n = 0; n < 520; n++) {
      const x = Math.floor(w() * seite), y = Math.floor(w() * seite), r = 0.9 + 5.2 * w() ** 5, flach = 0.55 + 0.45 * w(), a = w() * 3.14, tief = 0.5 + 0.5 * w();
      const c = Math.cos(a), s = Math.sin(a), k = Math.ceil(r * 1.3);
      for (let j = -k; j <= k; j++) for (let i = -k; i <= k; i++) {
        const e = Math.hypot((i * c + j * s) / r, (j * c - i * s) / (r * flach));
        const o = ((y + j + seite) % seite) * seite + ((x + i + seite) % seite);
        d[o] = Math.max(d[o], 255 * tief * klemme((1.2 - e) / 0.4));
      }
    }
    return d;
  };

  // Weichzeichnen: dreimal über einen Kasten gemittelt ist fast eine Glockenkurve, und das unabhängig vom Radius schnell
  const weichzeichnen = (a, w, h, radius) => {
    const r = Math.max(1, Math.round(radius)), t = 1 / (2 * r + 1), b = new Float32Array(a.length);
    const zug = (von, nach, laenge, reihen, schritt, sprung) => {
      for (let j = 0; j < reihen; j++) {
        const o = j * sprung;
        let summe = 0;
        for (let i = 0; i <= r && i < laenge; i++) summe += von[o + i * schritt];
        for (let i = 0; i < laenge; i++) {
          nach[o + i * schritt] = summe * t;
          if (i + r + 1 < laenge) summe += von[o + (i + r + 1) * schritt];
          if (i >= r) summe -= von[o + (i - r) * schritt];
        }
      }
    };
    const c = Float32Array.from(a);
    for (let k = 0; k < 3; k++) { zug(c, b, w, h, 1, w); zug(b, c, h, w, w, 1); }
    return c;
  };

  // Satz Buchstabe für Buchstabe: So stimmt die Laufweite in jedem Browser, und von jedem ist bekannt, wo er steht
  const stelle = (g, text, x, y, weite) => [...text].map((zeichen, i, alle) => {
    const breit = g.measureText(zeichen).width;
    return { zeichen, x: x + g.measureText(alle.slice(0, i + 1).join('')).width - breit + i * weite, y, breit };
  });
  const ende = (b) => b[b.length - 1].x + b[b.length - 1].breit;

  LQ.teile.Elektro = function () {
    const akt = $('#idee-elektro');
    const ort = $('.idee', akt);
    const leinwand = $('.rohbau', ort);
    const knopf = $('.schalter', ort);

    let an = false;      // Licht
    let vonHand = false; // zuletzt am Schalter geändert?
    let zone = 0;        // Scrollbereich: 0 vor, 1 nach dem Einschalten
    let seit = 9;        // Sekunden seit dem letzten Umlegen
    let birne = 0, hand = 1, hebel = 0, hebelV = 0, ueber = 0;
    let x = 0, y = 0, zx = 0, zy = 0, maus = 0, letzte = -9;
    let w = 0.05, wv = 0; // Pendel der Lampe
    let kx = 0, ky = 0;   // Das Auge wandert mit Zeiger und Scrollen ein wenig mit
    let B = 0, H = 0, gemalt = 0, faul = true, zuletzt = '';
    let werk = null, bild = null, wand = null, szene = null, lage = null, buchstaben = [];
    const t = {}; // Bilder auf der Grafikkarte

    const schalte = (neu, selbst) => {
      if (neu === an) return;
      an = neu;
      vonHand = selbst;
      seit = 0;
      wv += an ? 0.42 : -0.25;
      knopf.setAttribute('aria-pressed', an);
      knopf.setAttribute('aria-label', an ? 'Licht ausschalten' : 'Licht einschalten');
      ort.classList.toggle('an', an);
      LQ.klang && LQ.klang.klick(an);
    };
    // Licht von Hand an: Ab hier geht es beim Scrollen direkt weiter
    const strecke = LQ.abkuerzen(akt, () => { zone = 0; vonHand = false; schalte(false, false); });
    knopf.addEventListener('click', () => { schalte(!an, true); if (an) strecke.los(); });
    knopf.addEventListener('pointerenter', () => { ueber = 1; });
    knopf.addEventListener('pointerleave', () => { ueber = 0; });
    ort.addEventListener('pointermove', (e) => {
      const r = ort.getBoundingClientRect(), nx = e.clientX - r.left, ny = e.clientY - r.top;
      // Wer an die Lampe stößt, lässt sie schaukeln, und mit ihr alle Schatten
      if (lage && letzte > 0 && Math.abs(nx - lage.ox) < lage.fs * 0.5 && ny < lage.oy + lage.fs * 0.5) wv += klemme((nx - zx) * 0.004, -0.2, 0.2);
      zx = nx; zy = ny;
      maus = 1;
      letzte = performance.now() / 1000;
    });

    /* ---- Satz: wo Spruch, Name und Lampe sitzen ---- */
    function lege() {
      B = ort.clientWidth; H = ort.clientHeight;
      const stil = getComputedStyle(ort), hoch = stil.getPropertyValue('--hoch').trim() === '1';
      const sicht = H - parseFloat(stil.paddingBottom), kopf = $('.i-kopf', ort).offsetHeight, rand = klemme(B * 0.04, 18, 64);
      bild.groesse();
      const D = bild.dichte, W = bild.w, HH = bild.h;
      const form = LQ.leinwand(W, HH), g = form.getContext('2d', { willReadFrequently: true });
      g.fillRect(0, 0, W, HH);
      g.scale(D, D);
      g.globalCompositeOperation = 'lighter';
      const schreibe = (liste, art = 'fillText', c = g) => { for (const b of liste) c[art](b.zeichen, b.x, b.y); return liste; };

      const laut = (f) => { g.font = `900 ${f}px Schild, Impact, sans-serif`; };
      laut(100);
      const strom = g.measureText('STR').width / 100 + 0.76 + 0.047 + g.measureText('M').width / 100 - 0.036; // Breite von STROM, das O ist die Kugel
      const fs = hoch ? Math.min((B - 2 * rand) / strom, (sicht - kopf - 104) / 3.3) : Math.min((B * 0.52) / strom, (sicht - kopf) * 0.315);
      const zh = fs * 0.83, od = fs * 0.76;
      g.fillStyle = '#f00';
      laut(fs);
      const y1 = kopf + (hoch ? fs * 0.06 + 6 : (sicht - kopf - 2 * zh - fs * 0.8) / 2) + fs * 0.8, y2 = y1 + zh, y3 = y2 + zh, eng = -0.012 * fs;
      schreibe(stelle(g, 'DA IST', rand, y1, eng));
      const ox = ende(schreibe(stelle(g, 'STR', rand, y2, eng))) + fs * 0.012 + od / 2, oy = y2 - fs * 0.395;
      const rechts = ende(schreibe(stelle(g, 'M', ox + od / 2 + fs * 0.035, y2, eng)));
      schreibe(stelle(g, 'DRAUF.', rand, y3, eng));

      // Der Firmenname: am Rechner rechts neben STROM, am Handy darunter, so groß es geht, lange in zwei Zeilen, sehr lange dort in vier
      const name = (LQ.betrieb || 'Ihr Betrieb').toUpperCase();
      const nl = hoch ? rand : rechts + klemme(B * 0.045, 24, 70), nb = B - rand - nl, luft = 0.02;
      const halb = LQ.inZeilen(name), platz = sicht - y3 - fs * 0.24 - 108;
      let best = null;
      for (const zeilen of [[name], halb, ...(hoch && name.length > 32 ? [halb.flatMap((z) => LQ.inZeilen(z))] : [])]) {
        g.font = '800 100px Schild, Impact, sans-serif';
        const breit = Math.max(...zeilen.map((z) => g.measureText(z).width + (z.length - 1) * luft * 100));
        const f = Math.min((nb / breit) * 100, (hoch ? fs * 0.8 : fs * 0.86) / (zeilen.length > 1 ? 1.62 : 1), hoch ? platz / (zeilen.length * 0.88 + 0.04) : 1e3);
        if (!best || f > best.f * 1.12) best = { zeilen, f };
      }
      const { zeilen, f } = best;
      const yn = hoch ? y3 + fs * 0.24 + f * 0.8 : y2 - (zeilen.length - 1) * f * 0.45;
      g.font = `800 ${f}px Schild, Impact, sans-serif`;
      g.fillStyle = '#0f0';
      buchstaben = zeilen.flatMap((z, i) => schreibe(stelle(g, z, nl, yn + i * f * 0.88, luft * f)).map((b) => ({ ...b, zeile: i, hell: an ? 1 : 0 }))).filter((b) => b.zeichen !== ' ');
      const w0 = LQ.wuerfel(7);
      buchstaben.forEach((b, i) => { b.ab = 0.05 + (i / buchstaben.length) * 0.34 + w0() * 0.07; });
      // Die leuchtende Front ist ringsum etwas schmaler als die Zarge
      const front = LQ.leinwand(W, HH), v = front.getContext('2d', { willReadFrequently: true });
      v.scale(D, D);
      v.font = g.font;
      schreibe(buchstaben, 'fillText', v);
      v.globalCompositeOperation = 'destination-out';
      v.lineWidth = 2 * Math.max(0.5, f * 0.019);
      schreibe(buchstaben, 'strokeText', v);
      v.globalCompositeOperation = 'source-in';
      v.fillStyle = '#00f';
      v.fillRect(0, 0, B, H);
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.drawImage(front, 0, 0);

      const hoehe = leinwand.clientHeight;
      lage = { fs, ox, oy, od, hoehe, name: [nl, yn - f * 0.84, nb, zeilen.length * f * 0.88], zeilen: zeilen.length };
      ort.style.setProperty('--nx', nl.toFixed(1) + 'px');
      ort.style.setProperty('--fuss', (sicht - y3).toFixed(1) + 'px');

      /* ---- Bilder für die Grafikkarte ---- */
      const teiler = B < 760 ? 2 : 3, kw = Math.ceil(B / teiler), kh = Math.ceil(hoehe / teiler);
      const klein = LQ.leinwand(kw, kh), k = klein.getContext('2d', { willReadFrequently: true });
      k.imageSmoothingQuality = 'high';
      k.drawImage(form, 0, 0, kw, kh);
      const roh = k.getImageData(0, 0, kw, kh).data, kanal = (n) => Float32Array.from({ length: kw * kh }, (_, i) => roh[i * 4 + n] / 255);
      const spruch = kanal(0), schild = kanal(1), e = fs / teiler;
      const mische = (lagen) => { const d = new Float32Array(kw * kh * 4); lagen.forEach((l, n) => { for (let i = 0; i < l.length; i++) d[i * 4 + n] = l[i]; }); return d; };
      const weich = (a, r) => weichzeichnen(a, kw, kh, e * r);
      werk.binde(wand, { tR: werk.rauschen(), tBlasen: t.tBlasen });
      t.tForm = werk.bild('RGBA8', 0, 0, form, { alt: t.tForm });
      t.tWeich = werk.bild('RGBA16F', kw, kh, mische([weich(spruch, 0.012), weich(spruch, 0.045), weich(spruch, 0.13), weich(schild, 0.012)]), { alt: t.tWeich });
      t.tSchein = werk.bild('RGBA16F', kw, kh, mische([0.05, 0.15, 0.42, 0.95].map((r) => weich(schild, r))), { alt: t.tSchein });
      t.tWand = werk.bild('RGBA8', W, HH, null, { alt: t.tWand });
      werk.setze(wand, { uG: [B, hoehe], uFs: fs });
      werk.inBild(t.tWand, W, HH, werk.flaeche);
      faul = false;
      zuletzt = '';
      gemalt = 0;
    }

    // Wie hell jeder Buchstabe gerade ist, als schmales Bild mit einer Zeile je Schriftzeile.
    // Ein Feld reicht bis zur Mitte der Lücke, sonst hätte der Schein an der Wand Streifen.
    const reihen = new Uint8Array(256 * 2);
    function beleuchte() {
      const [links, , breit] = lage.name, feld = (x) => klemme(Math.round(((x - links) / breit) * 256), 0, 256);
      for (const z of [0, 1]) {
        const zeile = buchstaben.filter((b) => b.zeile === (lage.zeilen > 1 ? z : 0));
        zeile.forEach((b, i) => {
          const davor = zeile[i - 1], danach = zeile[i + 1];
          reihen.fill(klemme(b.hell / 1.5) * 255, z * 256 + (davor ? feld((davor.x + davor.breit + b.x) / 2) : 0), z * 256 + (danach ? feld((b.x + b.breit + danach.x) / 2) : 256));
        });
      }
      t.tAn = werk.bild('R8', 256, 2, reihen, { alt: t.tAn });
    }

    LQ.wenn('webdesign', () => {
      werk = LQ.werk();
      if (!werk) { ort.classList.add('ohne-gl'); return; } // ohne 3D bleiben Schrift, Farbe und Schalter
      bild = werk.leinwand(leinwand, 1.5);
      wand = werk.programm(FS_WAND);
      szene = werk.programm(FS_ROHBAU);
      t.tBlasen = werk.bild('R8', 1024, 1024, blasen(1024), { kachel: true, stufen: true });
      t.tR = werk.rauschen();
      Promise.all([document.fonts.load('900 100px Schild', 'DA IST STROM DRAUF.'), document.fonts.load('800 100px Schild', 'Ihr Betrieb')]).then(() => { faul = true; }, () => {});
      lege();
    });
    document.addEventListener('betrieb', () => { faul = true; });

    // Erst leuchtet im Dunkeln der Name auf, Buchstabe für Buchstabe, dann zündet die Birne: zweimal kurz, dann steht sie
    const zuendet = (s) => (s < 0.68 ? 0 : s < 0.74 ? 0.5 : s < 0.84 ? 0.06 : s < 0.89 ? 0.75 : s < 0.96 ? 0.12 : 1 + 0.34 * Math.exp(-(s - 0.96) * 4.5));
    const flackert = (s) => (s < 0 ? 0 : s < 0.035 ? 1.1 : s < 0.075 ? 0.15 : 1 + 0.4 * Math.exp(-(s - 0.075) * 9));

    const ruhig = LQ.ruhig.matches;
    if (ruhig) { schalte(true, false); seit = 9; birne = 1; hand = 0; hebel = 1; w = wv = 0; }

    LQ.akt(akt, (p, dt, zeit) => {
      const soll = strecke.kurz ? zone : p > 0.56 ? 1 : p < 0.5 ? 0 : zone;
      if (soll !== zone) { zone = soll; if (!vonHand || (soll === 1) !== an) schalte(soll === 1, false); vonHand = false; }
      if (!werk) return;
      if (faul || B !== ort.clientWidth || H !== ort.clientHeight || bild.guete !== LQ.guete) {
        if (!B) { x = ort.clientWidth * 0.3; y = ort.clientHeight * 0.4; }
        lege();
        beleuchte();
      }

      // Die Taschenlampe sucht selbst, bis jemand sie in die Hand nimmt
      const frei = zeit - letzte > 3.2 || !maus;
      const sx = frei ? B * (0.42 + 0.31 * Math.sin(zeit * 0.52 + p * 5)) : zx, sy = frei ? H * (0.40 + 0.19 * Math.sin(zeit * 0.83 + 1 + p * 3)) : zy;
      const folgt = 1 - Math.exp(-dt * (frei ? 2.4 : 13));
      x += (sx - x) * folgt;
      y += (sy - y) * folgt;

      seit += dt;
      const naehe = (ist, ziel, auf, ab) => { const n = ist + (ziel - ist) * (1 - Math.exp(-dt * (ziel > ist ? auf : ab))); return Math.abs(ziel - n) < 0.002 ? ziel : n; };
      let wechselt = false;
      if (!ruhig) {
        birne = naehe(birne, an ? zuendet(seit) : 0, 40, an ? 16 : 8);
        hand = naehe(hand, an && seit > 0.96 ? 0 : 1, 3, 9);
        for (const b of buchstaben) { const h = naehe(b.hell, an ? flackert(seit - b.ab) : 0, 60, an ? 30 : 13); if (h !== b.hell) { b.hell = h; wechselt = true; } }
        for (let i = 0; i < 3; i++) { hebelV += (((an ? 1 : 0) - hebel) * 1100 - hebelV * 40) * (dt / 3); hebel += hebelV * (dt / 3); }
        if (Math.abs(hebelV) < 0.01 && Math.abs((an ? 1 : 0) - hebel) < 0.002) { hebel = an ? 1 : 0; hebelV = 0; }
        wv += (-6.2 * w - 0.5 * wv) * dt;
        w = klemme(w + wv * dt, -0.5, 0.5);
        if (Math.abs(w) < 0.0006 && Math.abs(wv) < 0.0015) w = wv = 0;
        const zeigt = maus && !frei ? 1 : 0;
        kx += (zeigt * (zx / B - 0.5) * B * 0.2 - kx) * (1 - Math.exp(-dt * 3));
        ky += (zeigt * (zy / H - 0.5) * H * 0.14 + (0.5 - p) * H * 0.2 - ky) * (1 - Math.exp(-dt * 3));
      }
      if (wechselt) beleuchte();

      // Gemalt wird nur, wenn sich etwas ändert. Am Handy reichen 60 Bilder je Sekunde, und 30, solange die Lampe allein sucht.
      if (B < 760 && !wechselt && zeit > gemalt && zeit - gemalt < (!an && frei && seit > 1.5 ? 0.03 : 0.013)) return;
      const k = knopf.getBoundingClientRect(), o = leinwand.getBoundingClientRect();
      const glimm = an ? 0 : (0.78 + 0.22 * Math.sin(zeit * 2.6)) * (1 + 0.35 * ueber) * klemme(seit * 4);
      const jetzt = [hand && x, hand && y, hand * 500, birne * 500, w * 9000, kx * 4, ky * 4, hebel * 200, glimm * 200, (k.top - o.top) * 4].map(Math.round).join();
      if (jetzt === zuletzt && !wechselt) return;
      zuletzt = jetzt;
      gemalt = zeit;
      const HL = lage.hoehe, weit = Math.max(B, HL);
      bild.beginne();
      werk.binde(szene, { tR: t.tR, tWand: t.tWand, tForm: t.tForm, tWeich: t.tWeich, tSchein: t.tSchein, tAn: t.tAn });
      werk.setze(szene, {
        uG: [B, HL], uFs: lage.fs, uKam: [B * 0.5 + kx, HL * 0.5 + ky, weit * 1.15],
        uKegel: [x, y, klemme(Math.min(B, HL) * 0.25, 92, 220) * (1 + 0.012 * Math.sin(zeit * 9)), hand],
        uHand: [B * (0.6 + (x / B - 0.5) * 0.45), HL * (0.74 + (y / HL - 0.5) * 0.35), weit * 0.72],
        uLampe: [lage.ox, lage.oy, lage.fs * 1.35, lage.od / 2], uPendel: [w, -HL * 0.12], uAn: birne,
        uName: lage.name, uZeilen: lage.zeilen,
        uSchalter: [k.left - o.left + k.width / 2, k.top - o.top + k.height / 2, k.width / 2, hebel], uGlimm: glimm,
      });
      werk.flaeche();
      bild.zeige();
    });
  };
})();

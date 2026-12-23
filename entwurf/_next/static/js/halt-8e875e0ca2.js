/* halt.js
   Unter der Dominokette ist erst einmal Schluss: Ohne das Ja geht nichts raus, auch nicht die Seite selbst.

   Bis dahin endet sie dort wirklich, gesperrt wird beim Scrollen nichts. Quer darüber ist eine Schnur gespannt.
   Wer weiter will, drückt den nächsten Bereich dagegen: Er lugt kurz hervor, die Schnur biegt sich, wirft ihn zurück,
   und die KI erinnert an die Freigabe. Beim Ja reißt die Schnur, und der Weg bleibt frei.

   Frei ist er auch für alle, die woanders hinwollen: Links, Zurück-Taste und Tabulator öffnen ihn von selbst.
   Entschieden ist damit nichts: Wer danach wieder hochscrollt oder sich die Kette noch mal ansieht, steht wieder vor der Schnur.
   Bei reduzierter Bewegung gibt es keinen Halt.                                                                       */
(function () {
  'use strict';
  const LQ = window.LQ;
  const { klemme, zufall } = LQ;
  const $ = (s, w = document) => w.querySelector(s);

  const BITTE = ['„Erst freigeben, Chef.“', '„Ein Klick auf Ja reicht, Chef.“', '„Ohne Ihr Ja geht nichts raus.“'];
  const GEDULD = '„Moment noch, Chef.“'; // solange die Kette läuft
  const N = 72;             // Knoten in der Schnur
  const DRUEBER = 64;       // so viel Platz haben die Buchstaben über der Schnur
  const TON_HELL = '#d4ff2a', TON_DUNKEL = '#93b80a';

  LQ.teile.Halt = function () {
    if (LQ.ruhig.matches || !CSS.supports('overflow', 'clip')) return;
    const wurzel = document.documentElement, main = $('main');
    const kette = $('#kette'), buehne = $('.k-buehne', kette), chef = $('.k-chef', kette), knopf = $('#anstossen');
    const gehtMit = [buehne]; // rückt beim Drücken mit nach oben
    const cv = document.createElement('canvas'), g = cv.getContext('2d');
    const sagt = document.createElement('p');
    cv.className = 'k-halt';
    cv.setAttribute('aria-hidden', 'true');
    sagt.className = 'nur-vorlesen';
    sagt.setAttribute('role', 'status');
    buehne.append(cv, sagt);

    let zu = false, ja = false;        // Endet die Seite gerade hier? Ist entschieden?
    let sprung = false, uhr = 0;       // Ist gerade jemand auf dem Weg an eine Stelle dahinter?
    let ende = 0, W = 0, H = 0, luft = 0, y0 = 0, M = 0; // Ende der Seite, Bildmaß, Platz bis zum nächsten Text, Höhe der Schnur, weitester Weg

    /* ---------- Hier endet die Seite ---------- */
    const messe = () => {
      if (ja) return;
      luft = parseFloat(getComputedStyle(chef).paddingTop);
      ende = Math.round(kette.getBoundingClientRect().top - main.getBoundingClientRect().top + chef.offsetTop + luft);
      if (!zu) {
        // Daran vorbei, etwa über das Menü oder nach dem Neuladen. Sobald die Stelle wieder unter dem Bild liegt, endet die Seite dort wieder.
        if (sprung || window.scrollY + window.innerHeight > ende + main.offsetTop + 4) return;
        schliesse();
      }
      if (wurzel.style.getPropertyValue('--halt') !== ende + 'px') wurzel.style.setProperty('--halt', ende + 'px');
      const nah = window.scrollY + window.innerHeight > ende + main.offsetTop - 60;
      wurzel.classList.toggle('am-halt', nah);
      if (cv.clientWidth !== W || cv.clientHeight !== H) { groesse(); wecke(); }
      if (nah && !text) komme();
    };
    function schliesse() {
      zu = true;
      wurzel.classList.add('halt');
      if (!cv.isConnected) buehne.append(cv);
      gerissen = -1;
      text = '';
      zeichen = [];
      staub = [];
      W = 0;
    }
    const amEnde = () => zu && wurzel.dataset.welt === 'ki' && Math.ceil(window.scrollY + window.innerHeight) >= ende + main.offsetTop - 3 && !$('#kopf').classList.contains('offen');
    function oeffne() {
      zu = false;
      wurzel.classList.remove('halt', 'am-halt');
      wurzel.style.removeProperty('--halt');
      buehne.classList.remove('bittet');
      sagt.textContent = '';
      LQ.neuMessen();
    }

    /* ---------- Schnur, Buchstaben, Staub ---------- */
    const s = new Float32Array(N), v = new Float32Array(N); // Auslenkung nach oben, vom Bildschirm aus gesehen
    const form = Float32Array.from({ length: N }, (_, i) => 1 - Math.pow(Math.abs((2 * (i / (N - 1) + 0.06)) / 1.12 - 1), 6));
    let zug = 0, zugV = 0, druck = 0, hand = 0; // Weg der Seite, sein Tempo, Druck vom Rad, Druck vom Finger
    let gerissen = -1, letzte = 0, laeuft = false, bis = 0;
    let text = '', zeichen = [], gross = 0, staub = [];

    function groesse() {
      const d = Math.min(window.devicePixelRatio || 1, 2);
      M = klemme(window.innerHeight * 0.26, 100, 220);
      cv.style.top = `calc(100% - ${DRUEBER}px)`;
      cv.style.height = DRUEBER + luft + M + 20 + 'px';
      W = cv.clientWidth;
      H = cv.clientHeight;
      cv.width = Math.round(W * d);
      cv.height = Math.round(H * d);
      g.setTransform(d, 0, 0, d, 0, 0);
      y0 = DRUEBER + luft - klemme(luft * 0.2, 11, 20);
      if (text) setze(text, true);
    }
    const hoehe = (x) => { // Höhe der Schnur im Bild. Die Seite ist um zug nach oben gerückt, die Enden sind fest.
      const u = klemme(x / W) * (N - 1), i = Math.min(N - 2, Math.floor(u));
      return y0 + zug - (s[i] + (s[i + 1] - s[i]) * (u - i));
    };
    function setze(neu, bleibt) {
      if (neu === text && !bleibt) return;
      text = neu;
      const schrift = (px) => `600 ${px}px Outfit, sans-serif`;
      g.font = schrift(100);
      gross = Math.min(luft * 0.46, 42, (W * 0.9 * 100) / g.measureText(text).width);
      g.font = schrift(gross);
      const links = (W - g.measureText(text).width) / 2;
      zeichen = [...text].map((z, i, alle) => {
        const vor = g.measureText(alle.slice(0, i).join('')).width, b = g.measureText(z).width;
        return { z, x: links + vor + b / 2, y: bleibt ? 0 : -gross * 0.9, v: 0, w: 0, da: bleibt ? 1 : 0, warte: bleibt ? 0 : i * 0.013, vx: 0, dreh: 0 };
      });
    }
    const stoebe = (x, y, zahl, wucht) => {
      for (let i = 0; i < zahl; i++) staub.push({ x: x + zufall(-6, 6), y, vx: zufall(-1, 1) * wucht, vy: zufall(-1.3, 0.3) * wucht, a: zufall(0.5, 1), r: zufall(0.7, 1.9), t: 0, d: zufall(0.4, 1) });
    };

    function rechne(dt) {
      // Der nächste Bereich drückt, die Schnur hält dagegen
      druck *= Math.exp(-dt / 0.15);
      const ziel = gerissen >= 0 ? 0 : M * (1 - Math.exp(-Math.max(druck / 240, hand / 170)));
      const teile = Math.max(1, Math.ceil(dt / 0.004)), h = dt / teile;
      for (let k = 0; k < teile; k++) {
        zugV += ((ziel - zug) * 330 - zugV * 21) * h;
        zug += zugV * h;
        for (let i = 0; i < N; i++) {
          const l = i ? s[i - 1] : s[0], r = i < N - 1 ? s[i + 1] : s[N - 1];
          v[i] += ((l + r - 2 * s[i]) * 9000 + (zug * form[i] - s[i]) * 1500 - v[i] * 11) * h;
        }
        for (let i = 0; i < N; i++) s[i] += v[i] * h;
        s[0] *= 0.98; s[N - 1] *= 0.98;
      }
      for (const z of zeichen) {
        if (z.warte > 0) { z.warte -= dt; continue; }
        z.da = Math.min(1, z.da + dt * 9);
        z.v += (gerissen >= 0 ? 1500 : 2100) * dt;
        z.y += z.v * dt;
        if (gerissen >= 0) { z.x += z.vx * dt; z.w += z.dreh * dt; z.da = Math.max(0, 1 - gerissen * 1.5); continue; }
        if (z.y > 0) { if (z.v > 240) stoebe(z.x, y0, 1, 26); z.y = 0; z.v = z.v > 130 ? -z.v * 0.3 : 0; }
      }
      staub = staub.filter((p) => (p.t += dt) < p.d);
      for (const p of staub) { p.vy += 260 * dt; p.vx *= 1 - 1.6 * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
      if (gerissen >= 0) gerissen += dt;
    }

    function male() {
      g.clearRect(0, 0, W, H);
      const halb = W < 640 ? 1.6 : 2.2, dx = W / (N - 1);
      const los = gerissen < 0 ? 0 : 1 - Math.pow(1 - klemme(gerissen / 0.42), 3); // zerrissen schnellen beide Hälften nach außen
      const strich = (von, nach, farbe, dicke, muster) => {
        g.strokeStyle = farbe; g.lineWidth = dicke; g.setLineDash(muster); g.beginPath();
        for (let i = 0; i < N; i++) {
          const u = i / (N - 1);
          if (u < von || u > nach) continue;
          const lose = gerissen < 0 ? 0 : Math.pow(von ? (1 - u) / (1 - von + 0.001) : u / (nach + 0.001), 1.5);
          g.lineTo(i * dx, y0 + zug - s[i] + lose * (Math.sin(u * 34 - gerissen * 46) * 13 * (1 - los) + gerissen * 70));
        }
        g.stroke();
      };
      const teile = gerissen < 0 ? [[0, 1]] : los < 0.99 ? [[0, 0.5 * (1 - los)], [0.5 + 0.5 * los, 1]] : [];
      g.lineCap = 'butt';
      for (const [von, nach] of teile) {
        strich(von, nach, TON_DUNKEL, halb * 2, []);
        strich(von, nach, TON_HELL, halb * 1.5, [4.5, 2.6]); // gedrehte Kordel
      }
      g.setLineDash([]);
      g.font = `600 ${gross}px Outfit, sans-serif`;
      g.textAlign = 'center';
      g.textBaseline = 'alphabetic';
      for (const z of zeichen) {
        if (z.da <= 0) continue;
        const steig = gerissen >= 0 ? 0 : (hoehe(z.x + 6) - hoehe(z.x - 6)) / 12;
        g.save();
        g.globalAlpha = z.da;
        g.translate(z.x, (gerissen >= 0 ? y0 : hoehe(z.x)) - halb - gross * 0.04 + z.y);
        g.rotate(Math.atan(steig) * 0.95 + z.w);
        g.fillStyle = '#e8ebdf';
        g.fillText(z.z, 0, 0);
        g.restore();
      }
      g.fillStyle = '#ccff00';
      for (const p of staub) { g.globalAlpha = p.a * (1 - p.t / p.d); g.fillRect(p.x, p.y, p.r, p.r); }
      g.globalAlpha = 1;
    }

    const ruecke = () => {
      const still = Math.abs(zug) < 0.05 && Math.abs(zugV) < 0.5;
      for (const e of gehtMit) e.style.transform = still ? '' : `translateY(${(-zug).toFixed(2)}px)`;
      chef.style.transform = still ? '' : `translateY(${(-zug * 0.78).toFixed(2)}px)`; // bleibt etwas zurück, damit die Schnur den Text nie kreuzt
      chef.classList.toggle('lugt', !ja && zug > 6);
    };
    const lauf = (jetzt) => {
      const dt = klemme((jetzt - letzte) / 1000, 0.001, 0.034);
      letzte = jetzt;
      rechne(dt);
      ruecke();
      male();
      if (gerissen > 1.3) { laeuft = false; zug = zugV = 0; ruecke(); cv.remove(); return; }
      if (jetzt > bis && !hand && gerissen < 0) { laeuft = false; return; }
      requestAnimationFrame(lauf);
    };
    function wecke() {
      if (!cv.isConnected || !W) return;
      bis = performance.now() + 1800;
      if (laeuft) return;
      laeuft = true;
      letzte = performance.now();
      requestAnimationFrame(lauf);
    }

    /* ---------- Was die KI dazu sagt ---------- */
    let versuche = 0, zuletzt = -9e9;
    const sage = (t) => { setze(t); sagt.textContent = t.replace(/[„“]/g, ''); };
    function komme() { // angekommen, noch bevor jemand dagegen drückt
      if (LQ.kette.phase === 'wartet') { sage(BITTE[0]); wecke(); }
    }
    function versuch() {
      const p = LQ.kette.phase;
      zuletzt = performance.now();
      if (p === 'steht' || p === 'laeuft') { LQ.kette.eile(); sage(GEDULD); }
      if (p === 'wartet') {
        sage(BITTE[versuche++ % BITTE.length]);
        LQ.kette.wackle();
        buehne.classList.add('bittet');
        knopf.animate([{ scale: 1 }, { scale: 1.12, offset: 0.3 }, { scale: 0.97, offset: 0.62 }, { scale: 1 }], { duration: 460, easing: 'ease-out' });
      }
      for (const z of zeichen) if (!z.warte && !z.y) z.v = -zufall(150, 260);
      stoebe(W / 2, y0, 10, 60);
      for (let i = 0; i < 26; i++) stoebe(zufall(0, W), y0, 1, 34);
      LQ.klang && LQ.klang.schnur(0.45);
      wecke();
    }
    document.addEventListener('kette', (e) => {
      if (ja && (e.detail === 'steht' || e.detail === 'laeuft')) { ja = false; LQ.neuMessen(); } // noch mal ansehen
      if (ja) return;
      if (zu && e.detail === 'wartet' && wurzel.classList.contains('am-halt')) { sage(BITTE[0]); wecke(); }
      if (e.detail !== 'fertig') return;
      ja = true;
      if (!zu) return;
      const wartete = amEnde();
      oeffne();
      gerissen = 0;
      druck = hand = 0;
      for (const z of zeichen) { z.warte = 0; z.v = -zufall(120, 330); z.vx = zufall(-60, 60) + (z.x - W / 2) * 0.25; z.dreh = zufall(-5, 5); }
      stoebe(W / 2, y0, 90, 230);
      for (let i = 0; i < 110; i++) stoebe(zufall(0, W), y0, 1, 80);
      LQ.klang && LQ.klang.schnur(1);
      wecke();
      if (wartete) setTimeout(() => ja && window.scrollBy({ top: Math.min(window.innerHeight * 0.17, 140, $('#k-wort').offsetTop - 16), behavior: 'smooth' }), 900); // was dagegengedrückt hat, rückt ein Stück nach
    });

    /* ---------- Rad, Finger, Tasten ---------- */
    let vorher = 0; // Zeitpunkt des letzten Drückens: Erst nach einer kleinen Pause zählt es als neuer Versuch
    const druecke = (staerke) => {
      const jetzt = performance.now();
      if (druck < 30 && jetzt - vorher > 130 && jetzt - zuletzt > 420) versuch();
      else if (jetzt - zuletzt > 1500) versuch(); // wer einfach weiterdreht, wird weiter erinnert
      vorher = jetzt;
      druck = Math.min(druck + staerke, 900);
      wecke();
    };
    addEventListener('wheel', (e) => {
      if (e.ctrlKey || e.deltaY <= 0 || !amEnde()) return;
      druecke(Math.min(e.deltaY * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? 400 : 1), 160));
    }, { passive: true });
    let anker = null, gezaehlt = false;
    addEventListener('touchstart', (e) => { anker = null; gezaehlt = e.touches.length > 1; }, { passive: true });
    addEventListener('touchmove', (e) => {
      if (e.touches.length > 1 || !amEnde()) { anker = null; hand = 0; return; }
      const y = e.touches[0].clientY;
      if (anker === null || y > anker) anker = y;
      hand = anker - y;
      if (hand > 14 && !gezaehlt) { gezaehlt = true; versuch(); }
      if (hand) wecke();
    }, { passive: true });
    for (const was of ['touchend', 'touchcancel']) addEventListener(was, () => { if (hand) wecke(); hand = 0; anker = null; }, { passive: true });
    addEventListener('keydown', (e) => {
      if (!['ArrowDown', 'PageDown', 'End', ' '].includes(e.key) || e.target.closest('button, a, input, textarea, select, summary') || !amEnde()) return;
      druecke(300);
    });

    /* ---------- Wer woanders hinwill, kommt durch ---------- */
    const dahinter = (e) => wurzel.dataset.welt === 'ki' && e.getBoundingClientRect().top + window.scrollY > ende + main.offsetTop - luft - 2;
    const angekommen = () => { sprung = false; LQ.neuMessen(); };
    const lassDurch = () => {
      oeffne();
      cv.remove();
      sprung = true;
      clearTimeout(uhr);
      uhr = setTimeout(angekommen, 700);
    };
    addEventListener('scroll', () => { if (sprung) { clearTimeout(uhr); uhr = setTimeout(angekommen, 300); } }, { passive: true });
    document.addEventListener('sprung', (e) => {
      if (zu && (e.detail.ziel ? dahinter(e.detail.ziel) : e.detail.y + window.innerHeight > ende + main.offsetTop + 4)) lassDurch();
    });
    document.addEventListener('focusin', (e) => {
      if (!zu || !main.contains(e.target) || !dahinter(e.target)) return;
      lassDurch();
      e.target.scrollIntoView({ block: 'center', behavior: 'instant' });
    });

    LQ.beimScrollen(kette, messe);
    new ResizeObserver(LQ.neuMessen).observe(main); // Beim Laden rückt darüber noch einiges zurecht
    document.fonts.load('600 40px Outfit', 'Ch').then(() => { if (text) { setze(text, true); wecke(); } });
  };
})();

/* ton.js
   Kleine Werkstattgeräusche, im Browser erzeugt, ohne Audiodateien.
   Aus, bis jemand oben auf den Lautsprecher tippt.                     */
(function () {
  'use strict';
  const LQ = window.LQ;
  if (!window.AudioContext) return;
  let c = null, raus = null, an = false, rausch = null, zuletzt = 0;

  const start = () => {
    c = new AudioContext();
    raus = c.createDynamicsCompressor();
    const laut = c.createGain();
    laut.gain.value = 0.55;
    raus.connect(laut).connect(c.destination);
    rausch = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const d = rausch.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  };
  const huelle = (spitze, dauer, t, an2 = 0.001) => {
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, spitze), t + an2);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
    g.connect(raus);
    return g;
  };
  const klopf = (art, f, spitze, dauer, t, faellt = 1) => {
    const o = c.createOscillator();
    o.type = art;
    o.frequency.setValueAtTime(f, t);
    if (faellt !== 1) o.frequency.exponentialRampToValueAtTime(f * faellt, t + dauer);
    o.connect(huelle(spitze, dauer, t));
    o.start(t);
    o.stop(t + dauer + 0.02);
  };
  const zisch = (f, guete, spitze, dauer, t) => {
    const q = c.createBufferSource();
    q.buffer = rausch;
    const b = c.createBiquadFilter();
    b.type = 'bandpass';
    b.frequency.value = f;
    b.Q.value = guete;
    q.connect(b).connect(huelle(spitze, dauer, t));
    q.start(t, Math.random() * 0.8, dauer + 0.05);
  };
  const bereit = (pause = 0) => {
    if (!an || !c || document.hidden) return false;
    const t = c.currentTime;
    if (t - zuletzt < pause) return false;
    zuletzt = t;
    return true;
  };

  LQ.klang = {
    schalte(ja) { an = ja; if (ja && !c) start(); if (c) (ja ? c.resume() : c.suspend()); },
    // Holz auf Holz: kurzer Anschlag, zwei Eigentöne
    holz(laut = 0.6, ton = 1) {
      if (!bereit(0.028)) return;
      const t = c.currentTime + 0.002;
      zisch(1500 * ton, 0.9, 0.5 * laut, 0.035, t);
      klopf('sine', 210 * ton, 0.75 * laut, 0.13, t, 0.82);
      klopf('triangle', 520 * ton, 0.32 * laut, 0.07, t, 0.9);
    },
    // Schlagschnur: Zupfer mit Obertönen
    schnur(kraft = 1) {
      if (!bereit(0.05)) return;
      const t = c.currentTime + 0.002;
      const f = 92 + Math.random() * 6;
      for (let n = 1; n < 7; n++) klopf('sine', f * n * (1 + n * n * 0.0007), (0.5 * kraft) / Math.pow(n, 1.1), 1.1 / Math.sqrt(n), t, 0.995);
      zisch(2600, 0.7, 0.34 * kraft, 0.09, t);
    },
    klick(ein) {
      if (!bereit()) return;
      const t = c.currentTime + 0.002;
      zisch(ein ? 2900 : 2300, 2.4, 0.9, 0.022, t);
      klopf('square', ein ? 180 : 140, 0.2, 0.03, t);
      zisch(ein ? 3600 : 2700, 3, 0.5, 0.018, t + 0.045);
    },
    // Regler: eine Raste je Grad
    raste(ton = 1) {
      if (!bereit(0.03)) return;
      const t = c.currentTime + 0.002;
      zisch(4300 * ton, 3.2, 0.34, 0.014, t);
      klopf('triangle', 620 * ton, 0.09, 0.022, t, 0.8);
    },
    // Krepp abziehen
    ratsch() {
      if (!bereit(0.05)) return;
      const t = c.currentTime + 0.002;
      for (let i = 0; i < 5; i++) zisch(1500 + i * 420 + Math.random() * 300, 1.6, 0.12 + 0.05 * i, 0.05, t + i * 0.026);
    },
  };
})();

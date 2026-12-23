/* tuer.js
   Der Weg zwischen zwei Seiten: Die angeklickte Karte wächst zur Tür, auf der nächsten Seite geht sie auf.
   Läuft im Kopf der Seite, damit nichts aufblitzt. Speichert nichts. Links mit data-tuer nehmen teil.
   Führt ein Link von einer Unterseite zu Start, Webdesign oder KI, schließt sich dieselbe farbige Tür
   wie beim Wechsel zwischen diesen dreien. Drüben öffnet sie seite.js, sobald die Seite steht. */
(function () {
  'use strict';
  const wurzel = document.documentElement;
  const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const art = (performance.getEntriesByType('navigation')[0] || {}).type;
  const LQ = window.LQ = window.LQ || {};
  LQ.farben = { start: ['#0e0f0c', '#eaeaea', ''], webdesign: ['#ccff00', '#050505', 'Können zeigen.'], ki: ['#e3e6d9', '#192016', 'Mehr können.'] }; // Grund, Schrift, Satz
  const weltAn = (pfad) => Object.keys(LQ.adressen || {}).find((w) => LQ.adressen[w] === pfad); // Adressen gibt es erst im Bau
  const hier = weltAn(location.pathname);
  let gleich = false, vonUnterseite = false;
  try { const v = new URL(document.referrer); gleich = v.origin === location.origin; vonUnterseite = gleich && !weltAn(v.pathname); } catch (e) { /* kein Vorgänger */ }

  // Die geschlossene Tür mit dem Satz, der sich beim Laden füllt. Aussehen: .tor in stil.css
  const tor = (welt, anteil) => {
    const [f, s, text] = LQ.farben[welt], t = document.createElement('div');
    t.className = 'tor auf zu unterwegs';
    t.setAttribute('aria-hidden', 'true');
    t.style.cssText = `--tor:${f};color:${s}`;
    t.innerHTML = `<i></i><i></i><p class="lader" style="--p:${anteil}"${text ? '' : ' hidden'}><b class="lader-blass">${text}</b><span class="lader-voll"><b>${text}</b></span><u></u><u class="lader-stand"></u></p>`;
    return t;
  };
  if (hier && vonUnterseite && !ruhig && art === 'navigate') {
    LQ.ankunft = wurzel.appendChild(tor(hier, 0.3));
    setTimeout(() => LQ.ankunft && LQ.ankunft.remove(), 9000); // falls etwas nicht lädt
  }
  if (gleich && !ruhig && art === 'navigate' && wurzel.style.getPropertyValue('--w')) {
    wurzel.classList.add('tuer-zu');
    const auf = () => setTimeout(() => { wurzel.classList.add('tuer-auf'); setTimeout(() => wurzel.classList.remove('tuer-zu', 'tuer-auf'), 800); }, 90);
    addEventListener('DOMContentLoaded', auf);
  }
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[data-tuer]');
    if (!a || ruhig || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    const r = a.getBoundingClientRect();
    const t = document.createElement('div');
    t.className = 'u-tuerblatt';
    t.style.cssText = 'position:fixed;inset:0;z-index:90;background:' + getComputedStyle(a).backgroundColor;
    document.body.append(t);
    const p = (o, re, u, l) => ({ clipPath: `inset(${Math.max(0, o)}px ${Math.max(0, re)}px ${Math.max(0, u)}px ${Math.max(0, l)}px)` });
    const los = () => { location.href = a.href; };
    t.animate([p(r.top, innerWidth - r.right, innerHeight - r.bottom, r.left), p(0, 0, 0, 0)], { duration: 430, easing: 'cubic-bezier(.7,0,.15,1)', fill: 'both' }).finished.then(los, los);
  });
  if (!hier) document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]'), welt = a && !a.target && a.origin === location.origin && weltAn(a.pathname);
    if (!welt || ruhig || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (document.querySelector('.unterwegs')) return;
    const r = a.getBoundingClientRect(), t = tor(welt, 0), lader = t.querySelector('.lader');
    document.body.append(t);
    lader.getBoundingClientRect();
    lader.style.setProperty('--dauer', '620ms');
    lader.style.setProperty('--p', 0.3);
    const p = (...k) => ({ clipPath: `inset(${k.map((x) => Math.max(0, x) + 'px').join(' ')})` });
    const los = () => { location.href = a.href; };
    t.animate([p(r.top, innerWidth - r.right, innerHeight - r.bottom, r.left), p(0, 0, 0, 0)], { duration: 460, easing: 'cubic-bezier(.7,0,.15,1)', fill: 'both' }).finished.then(los, los);
  });
  /* Weite Sprünge auf derselben Seite: Aus dem angetippten Knopf wächst eine grüne Fläche und deckt den Weg ab */
  LQ.decke = (a, springe) => {
    const r = a.getBoundingClientRect(), b = document.createElement('div'), ganz = 'inset(0 0 0 0)';
    b.className = 'u-blende';
    document.body.append(b);
    const auf = () => {
      springe();
      requestAnimationFrame(() => requestAnimationFrame(() => {
        springe(); // am Ziel hat sich die Seite noch einmal gesetzt
        const weg = () => b.remove();
        b.animate([{ clipPath: ganz }, { clipPath: 'inset(0 0 100% 0)' }], { duration: 620, delay: 60, easing: 'cubic-bezier(.75, 0, .2, 1)', fill: 'both' }).finished.then(weg, weg);
      }));
    };
    b.animate([{ clipPath: `inset(${Math.max(0, r.top)}px ${Math.max(0, innerWidth - r.right)}px ${Math.max(0, innerHeight - r.bottom)}px ${Math.max(0, r.left)}px)` }, { clipPath: ganz }], { duration: 430, easing: 'cubic-bezier(.7, 0, .15, 1)', fill: 'both' }).finished.then(auf, auf);
  };
  // Mit der Zurück-Taste kommt man auf eine offene Seite zurück
  addEventListener('pageshow', (e) => { if (e.persisted) for (const t of document.querySelectorAll('.u-tuerblatt, .unterwegs')) t.remove(); });
})();

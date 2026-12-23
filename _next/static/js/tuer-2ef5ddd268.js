/* tuer.js
   Der Weg zwischen zwei Seiten: Die angeklickte Karte wächst zur Tür, auf der nächsten Seite geht sie auf.
   Läuft im Kopf der Seite, damit nichts aufblitzt. Speichert nichts. Links mit data-tuer nehmen teil. */
(function () {
  'use strict';
  const wurzel = document.documentElement;
  const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const art = (performance.getEntriesByType('navigation')[0] || {}).type;
  let gleich = false;
  try { gleich = new URL(document.referrer).origin === location.origin; } catch (e) { /* kein Vorgänger */ }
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
  // Mit der Zurück-Taste kommt man auf eine offene Seite zurück
  addEventListener('pageshow', (e) => { if (e.persisted) for (const t of document.querySelectorAll('.u-tuerblatt')) t.remove(); });
})();

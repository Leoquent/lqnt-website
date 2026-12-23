/* seiten.js
   Alle Unterseiten: Kopf, der Faden durch die Seite, schwingende Karten, Schieberegler vorher und nachher. */
(function () {
  'use strict';
  const LQ = window.LQ;
  const { klemme, stufe } = LQ;
  const $ = (s, w = document) => w.querySelector(s);
  const $$ = (s, w = document) => [...w.querySelectorAll(s)];

  function kopf() {
    const k = $('#kopf'), menue = $('#menue');
    let y0 = scrollY, weg = 0;
    let unter = null;
    const schalte = (auf) => {
      if (auf) k.style.setProperty('--menuegrund', LQ.grundfarbe(unter));
      k.classList.toggle('offen', auf);
      menue.setAttribute('aria-expanded', auf);
      document.body.style.overflow = auf ? 'hidden' : '';
      for (const e of $$('main, .fuss')) e.inert = auf;
    };
    menue.addEventListener('click', () => { const auf = !k.classList.contains('offen'); schalte(auf); if (auf) $('#wege a').focus({ preventScroll: true }); });
    matchMedia('(min-width: 1000px)').addEventListener('change', () => schalte(false));
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && k.classList.contains('offen')) { schalte(false); menue.focus(); } });
    $('#wege').addEventListener('click', (e) => { if (e.target.closest('a')) schalte(false); });
    LQ.beimScrollen(document.body, () => {
      const y = Math.max(0, scrollY), d = y - y0;
      y0 = y;
      weg = Math.sign(d) === Math.sign(weg) ? weg + d : d;
      if (y < 80) k.classList.remove('weg'); else if (weg > 14) k.classList.add('weg'); else if (weg < -14) k.classList.remove('weg');
      k.classList.toggle('fest', y > 80);
      if (k.classList.contains('offen')) return;
      unter = document.elementsFromPoint(innerWidth / 2, k.offsetHeight / 2 + 1).map((e) => e.closest('[data-grund]')).find(Boolean);
      k.classList.toggle('auf-hell', !!unter && unter.dataset.grund === 'hell');
    });
  }

  /* ---------- Der Faden ----------
     Jeder Abschnitt trägt sein eigenes Stück: herein am Rand, quer hinüber, am anderen Rand hinaus.
     Die Spitze läuft auf drei Vierteln der Bildschirmhöhe mit, vorwärts wie rückwärts.              */
  function faden() {
    for (const s of $$('.u-teil')) {
      const f = $('.u-faden', s), ein = $('.ein', f), aus = $('.aus', f), svg = $('svg', f), pfad = $('path', f), punkt = $('b', f);
      const ast = $('.u-ast', s); // Was am Ast hängt, kommt mit dem Ast
      const haengt = $$('.u-haengt, .u-schieber', s).filter((t) => !ast || !ast.contains(t));
      let astY = 0;
      // Im letzten Abschnitt endet der Faden am Knopf des Formulars
      const ziel = s.matches('.u-ziel') ? $('form .knopf', s) : null, haken = ziel && f.appendChild(document.createElement('i'));
      if (ziel) haken.className = 'haken';
      let ende = 0, zx = 0, zy = 0;
      let W = 0, H = 0, e = 0, lang = 1, x0 = 0, x1 = 0;
      const miss = () => {
        W = s.clientWidth; H = s.clientHeight;
        e = svg.getBoundingClientRect().top - s.getBoundingClientRect().top;
        const li = s.dataset.von === 'links', rand = li ? ein.offsetLeft + 1.5 : W - ein.offsetLeft - 1.5, r = Math.min(26, W * 0.04), bauch = s.dataset.art === 'locker' ? klemme(W * 0.05, 14, 58) : 0;
        const anfang = 'anfang' in s.dataset;
        x0 = li ? rand : W - rand; x1 = W - x0;
        ende = H;
        if (ziel) {
          const o = s.getBoundingClientRect(), k = ziel.getBoundingClientRect(), links = $('form', s).getBoundingClientRect().left - o.left - 32;
          if (!li && links > W * 0.25) { x1 = links; aus.style.left = x1 - 1.5 + 'px'; } else aus.style.left = '';
          zx = (li ? k.right : k.left) - o.left; zy = k.top - o.top + k.height / 2;
          ende = zy - 24;
          aus.style.bottom = H - ende + 'px';
          haken.style.cssText = `top:${ende - 1}px;height:26.5px;left:${Math.min(x1 - 1.5, zx)}px;width:${Math.abs(x1 - zx) + 1.5}px`;
        }
        const v = li ? 1 : -1;
        const auf = anfang ? `M${li ? -10 : W + 10} ${r}` : `M${x0} 0Q${x0} ${r} ${x0 + v * r} ${r}`;
        const quer = bauch ? `C${x0 + (x1 - x0) * 0.33} ${r + bauch * 1.33} ${x0 + (x1 - x0) * 0.67} ${r + bauch * 1.33} ${x1 - v * r} ${r}` : `L${x1 - v * r} ${r}`;
        svg.setAttribute('viewBox', `0 0 ${W} 100`);
        pfad.setAttribute('d', `${auf}${quer}Q${x1} ${r} ${x1} ${r * 2}`);
        lang = pfad.getTotalLength();
        aus.style.top = e + r * 2 - 1 + 'px';
        if (ast) {
          const o = s.getBoundingClientRect(), a = ast.getBoundingClientRect();
          astY = a.top - o.top;
          ast.style.setProperty('--weg', a.left - o.left - x1 + 'px');
        }
      };
      const zeige = (h) => {
        const q0 = LQ.ruhig.matches ? 1e5 : h * 0.76 - s.getBoundingClientRect().top;
        const weite = Math.min(h * 0.24, (H - e) * 0.4);
        const a = klemme(q0 / Math.max(1, e)), b = klemme((q0 - e) / weite), c = klemme((q0 - e - weite) / Math.max(1, ende - e - weite)), d = ziel ? klemme((q0 - ende) / (h * 0.11)) : 0;
        ein.style.transform = `scaleY(${a.toFixed(4)})`;
        pfad.style.strokeDashoffset = (1 - b).toFixed(4);
        svg.style.visibility = b > 0 ? 'visible' : 'hidden';
        aus.style.transform = `scaleY(${c.toFixed(4)})`;
        const lebt = a > 0 && (ziel || c < 1);
        punkt.style.opacity = lebt ? 1 : 0;
        if (ziel) {
          haken.style.clipPath = s.dataset.von === 'links' ? `inset(-1px 0 -1px ${(100 - d * 100).toFixed(2)}%)` : `inset(-1px ${(100 - d * 100).toFixed(2)}% -1px 0)`;
          ziel.classList.toggle('dran', d === 1);
        }
        if (lebt && d > 0) {
          const x = x1 + (zx - x1) * d, u = 1 - klemme(Math.abs(x - x1) / 24);
          punkt.style.transform = `translate(${x.toFixed(1)}px, ${(ende + 24 * Math.sqrt(1 - u * u)).toFixed(1)}px)`;
        } else if (lebt) {
          const p = b <= 0 ? { x: x0, y: a * e } : b < 1 ? pfad.getPointAtLength(b * lang) : { x: x1, y: aus.offsetTop + c * aus.offsetHeight };
          punkt.style.transform = `translate(${p.x.toFixed(1)}px, ${(b > 0 && b < 1 ? p.y + e : p.y).toFixed(1)}px)`;
        }
        if (ast) {
          const da = c > 0 && aus.offsetTop + c * aus.offsetHeight >= astY;
          if (da !== ast.classList.contains('da')) {
            ast.classList.toggle('da', da);
            $$('.u-haengt', ast).forEach((t, i) => { t.style.setProperty('--nr', i); t.classList.toggle('da', da); if (da && t.schubs) t.schubs(0.7); });
          }
        }
        // Was an der Leine hängt, kommt erst, wenn die Leine da ist
        for (const t of haengt) {
          const x = (t.offsetLeft + t.offsetWidth / 2) / W, da = b >= Math.min(0.96, s.dataset.von === 'links' ? x : 1 - x);
          if (da !== t.classList.contains('da')) { t.classList.toggle('da', da); if (da && t.schubs) t.schubs(0.9); }
        }
      };
      new ResizeObserver(() => { miss(); LQ.neuMessen(); }).observe(s);
      miss();
      LQ.beimScrollen(s, zeige);
    }
  }

  /* ---------- Karten an der Leine schwingen nach ---------- */
  function schwingen() {
    if (LQ.ruhig.matches) return;
    const alle = $$('[data-schwingt], [data-kette]').map((el, i) => {
      const k = { el, w: 0, v: 0, da: false, takt: 26 + (i * 7) % 17, zart: el.matches('.u-naechstes .u-haengt, [data-kette]') ? 0.35 : 1 };
      // Untereinander schwingt die Kette als Ganzes, nebeneinander jede Kachel für sich
      const kette = el.closest('[data-kette]');
      k.gilt = () => !kette || (getComputedStyle(kette).getPropertyValue('--kette').trim() === '1') === (kette === el);
      el.schubs = (kraft) => { if (!k.frei) { if (kette && kette !== el) kette.schubs(kraft * 0.5); return; } k.v += kraft * k.zart * (i % 2 ? 1 : -1); los(); };
      new IntersectionObserver((e) => { k.da = e[e.length - 1].isIntersecting; }).observe(el);
      el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && k.frei) { const r = el.getBoundingClientRect(); k.v += (e.clientX < r.left + r.width / 2 ? -0.6 : 0.6) * k.zart; los(); } });
      return k;
    });
    const pruefe = () => { for (const k of alle) { k.frei = k.gilt(); if (!k.frei) { k.w = k.v = 0; k.el.style.setProperty('--dreh', '0rad'); } } };
    pruefe();
    addEventListener('resize', pruefe);
    let laeuft = false, t0 = 0, y0 = scrollY;
    const lauf = (t) => {
      const dt = Math.min(0.034, (t - t0) / 1000 || 0.016);
      t0 = t;
      let unruhe = 0;
      for (const k of alle) {
        if (!k.w && !k.v) continue;
        k.v += (-k.takt * k.w - 2 * k.v) * dt;
        k.w = klemme(k.w + k.v * dt, -0.14, 0.14);
        if (Math.abs(k.v) + Math.abs(k.w) * 4 < 0.005) k.w = k.v = 0;
        unruhe = Math.max(unruhe, Math.abs(k.v) + Math.abs(k.w));
        k.el.style.setProperty('--dreh', k.w.toFixed(4) + 'rad');
      }
      if (unruhe) requestAnimationFrame(lauf); else laeuft = false;
    };
    const los = () => { if (!laeuft) { laeuft = true; t0 = performance.now(); requestAnimationFrame(lauf); } };
    LQ.beimScrollen(document.body, () => {
      const d = klemme(scrollY - y0, -60, 60);
      y0 = scrollY;
      if (!d) return;
      let einer = false;
      alle.forEach((k, i) => { if (k.da && k.frei) { k.v += d * 0.0011 * k.zart * (1 + (i % 3) * 0.3); einer = true; } });
      if (einer) los();
    });
  }

  /* ---------- Vorher und nachher: Der Faden ist der Griff ---------- */
  function schieber() {
    for (const s of $$('.u-schieber')) {
      const regler = $('input', s), fenster = $('.u-fenster', s);
      let angefasst = false;
      const setze = (w) => { fenster.style.setProperty('--schnitt', w + '%'); };
      regler.addEventListener('input', () => { angefasst = true; setze(regler.value); });
      setze(50);
      if (LQ.ruhig.matches) continue;
      // Bis jemand selbst schiebt, zieht das Scrollen den Faden von vorher zu nachher
      LQ.beimScrollen(s, (h) => {
        if (angefasst) return;
        const r = fenster.getBoundingClientRect();
        const w = 92 - 76 * stufe((h * 0.72 - r.top) / (h * 0.75), 0, 1);
        regler.value = w; setze(w.toFixed(1));
      });
    }
  }

  const jedes = (n, f) => { try { f(); } catch (e) { console.error(n, e); } };
  jedes('Kopf', kopf);
  jedes('Aufbau', () => LQ.teile.Aufbau());
  /* ---------- Die Vorschauen seilen sich von der Linie ab, auf der die Überschrift steht ---------- */
  function abseilen() {
    const ort = $('.u-website'), karten = $$('.u-geraete .u-haengt'), buehne = $('.u-buehne');
    if (!ort || !buehne || LQ.ruhig.matches || matchMedia('(max-height: 479.98px)').matches) return;
    ort.classList.add('seilt');
    LQ.beimScrollen(ort, (h) => {
      const oben = ort.getBoundingClientRect().top;
      // Los geht es, sobald die Linie mit der Seite nach oben wandert
      const start = Math.min(h * 0.96, buehne.offsetHeight + (parseFloat(ort.style.marginTop) || 0));
      ort.classList.toggle('dran', oben <= start + 1);
      karten.forEach((k, i) => {
        const q = stufe((start - oben) / (h * 0.5), i * 0.2, 0.8 + i * 0.2);
        k.style.translate = q === 1 ? '' : `0 ${((q - 1) * (k.offsetTop + k.offsetHeight + 12)).toFixed(1)}px`;
      });
    });
  }
  /* ---------- Zum Formular: Aus der Nähe gleitet die Seite hin, aus der Ferne deckt eine grüne Fläche den Weg ab ---------- */
  function gleiten() {
    const titel = $('#kontakt-titel');
    if (!titel) return;
    titel.tabIndex = -1;
    const wohin = () => Math.max(0, titel.getBoundingClientRect().top + scrollY - Math.max(96, innerHeight * 0.14));
    const setze = (y) => scrollTo({ top: y, behavior: 'instant' });
    const da = () => titel.focus({ preventScroll: true });
    let lauf = 0;
    for (const n of ['wheel', 'touchstart', 'keydown']) addEventListener(n, () => { lauf++; }, { passive: true }); // Wer selbst scrollt, hat Vorrang
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[href="#kontakt"]');
      if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      if (LQ.ruhig.matches) { setze(wohin()); return da(); }
      const y0 = scrollY, nr = ++lauf;
      if (Math.abs(wohin() - y0) < innerHeight * 2.2) {
        const t0 = performance.now(), dauer = 1100;
        const schritt = (t) => {
          if (nr !== lauf) return;
          const q = klemme((t - t0) / dauer);
          setze(y0 + (wohin() - y0) * stufe(q));
          if (q < 1) requestAnimationFrame(schritt); else da();
        };
        return requestAnimationFrame(schritt);
      }
      const r = a.getBoundingClientRect(), b = document.createElement('div');
      b.className = 'u-blende';
      document.body.append(b);
      const ganz = 'inset(0 0 0 0)';
      const auf = () => {
        setze(wohin());
        requestAnimationFrame(() => requestAnimationFrame(() => {
          setze(wohin()); da();
          const weg = () => b.remove();
          b.animate([{ clipPath: ganz }, { clipPath: 'inset(0 0 100% 0)' }], { duration: 620, delay: 60, easing: 'cubic-bezier(.75, 0, .2, 1)', fill: 'both' }).finished.then(weg, weg);
        }));
      };
      b.animate([{ clipPath: `inset(${Math.max(0, r.top)}px ${Math.max(0, innerWidth - r.right)}px ${Math.max(0, innerHeight - r.bottom)}px ${Math.max(0, r.left)}px)` }, { clipPath: ganz }], { duration: 430, easing: 'cubic-bezier(.7, 0, .15, 1)', fill: 'both' }).finished.then(auf, auf);
    });
  }
  if ($('#anfrage')) jedes('Kontakt', LQ.teile.Kontakt);
  jedes('Gleiten', gleiten);
  jedes('Schwingen', schwingen);
  jedes('Abseilen', abseilen);
  jedes('Faden', faden);
  jedes('Schieber', schieber);
})();

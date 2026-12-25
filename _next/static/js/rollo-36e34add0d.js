/* rollo.js
   Das Rollo: Unter jedem Schild auf der Startseite steckt ein aufgerollter Bogen mit Text.
   Er fällt herunter, schlägt am Ende an und federt kurz nach. Von Hand gezogen folgt er der Hand.
   Steht die Maus auf dem Schild, lugt er ein Stück hervor. Die Walze unten wird beim Abrollen dünner, wie bei einem echten Plan. */
(function () {
  'use strict';

  const LQ = window.LQ;
  const { klemme } = LQ;
  const LUGT = 0.22; // So weit schaut der Bogen unter der Maus hervor, als Anteil der vollen Länge
  const DUENN = 0.4; // So dick ist die Walze noch, wenn alles abgerollt ist

  class Rollo {
    constructor(schild) {
      this.bogen = schild.querySelector('.bogen');
      this.walze = schild.querySelector('.walze');
      this.zug = schild.querySelector('.zug');
      this.l = 0;           // ausgerollte Länge in Pixeln
      this.v = 0;
      this.lang = 1;        // volle Länge
      this.dick = 1;        // halbe Dicke der Walze
      this.offen = false;   // geöffnet und bleibt es
      this.lugt = false;    // steht die Maus auf dem Schild?
      this.hand = null;     // Länge, die eine Hand gerade vorgibt
    }

    miss() {
      const anteil = this.l / this.lang;
      this.lang = Math.max(1, this.bogen.offsetHeight);
      this.dick = Math.max(1, this.walze.offsetHeight / 2);
      this.l = (LQ.ruhig.matches ? 1 : anteil) * this.lang;
    }

    /* schub: So viel schneller wurde das Schild gerade nach unten. Reißt die Schnur es hoch, bleibt die
       schwere Walze zurück, und der Bogen rollt ab. Gibt zurück, wie hart er angeschlagen ist. */
    rechne(dt, schub) {
      let ruck = 0;
      if (this.hand !== null) {
        const ziel = klemme(this.hand, 0, this.lang);
        const neu = this.l + (ziel - this.l) * Math.min(1, dt * 34);
        this.v = (neu - this.l) / dt;
        this.l = neu;
        return 0;
      }
      const ziel = (this.offen ? 1 : this.lugt ? LUGT : 0) * this.lang;
      this.v += (52 * (ziel - this.l) - 5.4 * this.v) * dt - schub;
      this.l += this.v * dt;
      if (this.l > this.lang) { ruck = this.v; this.l = this.lang; this.v *= -0.24; }
      if (this.l < 0) { ruck = this.v; this.l = 0; this.v *= -0.3; }
      if (Math.abs(this.v) < 4 && Math.abs(ziel - this.l) < 0.4) { this.l = ziel; this.v = 0; }
      return Math.abs(ruck) > 40 ? ruck : 0;
    }

    get unruhe() { return this.hand !== null ? 1 : Math.abs(this.v) / 20; }

    zeige(pendel) {
      const { l, lang, dick } = this;
      const r = Math.sqrt(DUENN * DUENN + (1 - DUENN * DUENN) * (1 - l / lang));
      this.bogen.style.clipPath = `inset(0 -1px ${(lang - l).toFixed(1)}px -1px)`;
      this.walze.style.transform = `translate3d(0,${l.toFixed(1)}px,0) scaleY(${r.toFixed(3)})`;
      // Eine Naht läuft über die Walze, damit man sieht, dass sie sich dreht
      const dreh = l / (dick * 0.8);
      this.walze.style.setProperty('--naht', Math.sin(dreh) > 0 ? (50 - 50 * Math.cos(dreh)).toFixed(0) + '%' : '-9%');
      this.zug.style.transform = `translate3d(0,${(l + dick * r).toFixed(1)}px,0) rotate(${pendel.toFixed(3)}rad)`;
    }
  }

  LQ.Rollo = Rollo;
})();

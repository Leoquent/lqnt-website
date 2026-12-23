/* heizung.js
   Idee 3: Heizung. Ein Fenster im Januar: draußen Schnee, auf der Scheibe Eisblumen, davor friert das Wort. Wer den Regler
   aufdreht, taut alles auf, von ihm aus nach oben: Die Eisblumen schmelzen, aus „Brrr.“ aus Eis wird „Ahhh.“ aus warmem Glas.
   Die Eisblumen wachsen auf dem Gerät, passend zum Format. Die Buchstaben sind echte Umrisse der Schrift „Dehnung“,
   deshalb lassen sich Dicke, Breite und sogar das Zeichen selbst stufenlos verformen.                                     */
(function () {
  'use strict';
  const LQ = window.LQ;
  const { klemme, stufe, misch } = LQ;
  const $ = (s, w = document) => w.querySelector(s);

  /* =====================================================================
     Buchstaben: Umrisse bei drei Gewichten (100, 400, 1000) mal drei Breiten (25, 100, 151), 2048 Einheiten je Geviert.
     Je Zeichen: letzter Punkt jeder Kontur, liegt der Punkt auf der Kurve, dann neunmal Laufweite und Punkte (x y).
     ===================================================================== */
  const UMRISS = {
    'B': [[15, 24, 33], '1100100110010011111001001111001001', [
      '217 54 0 105 0 151 0 193 192 193 406 193 595 149 765 100 765 101 765 143 765 181 928 181 1111 181 1299 132 1456 81 1456 54 1456 60 6 60 761 97 761 144 761 187 593 187 406 187 195 148 6 104 6 60 767 60 1450 80 1450 128 1450 175 1297 175 1111 175 930 138 767 95 767',
      '1001 150 0 537 0 738 0 926 207 926 385 926 567 744 757 603 762 603 763 736 771 887 952 887 1111 887 1299 685 1456 505 1456 150 1456 160 10 160 757 542 757 732 757 916 556 916 384 916 209 731 10 542 10 160 767 160 1446 505 1446 679 1446 877 1295 877 1111 877 955 721 767 531 767',
      '1423 250 0 908 0 1125 0 1359 206 1359 397 1359 564 1153 753 984 763 984 764 1123 773 1300 953 1300 1111 1300 1277 1080 1456 876 1456 250 1456 260 10 260 758 913 758 1123 758 1349 570 1349 396 1349 210 1123 10 913 10 260 768 260 1446 876 1446 1075 1446 1290 1272 1290 1111 1290 946 1094 768 912 768',
      '352 46 0 151 0 258 0 337 166 337 416 337 614 281 751 226 768 226 770 281 788 329 897 329 1091 329 1292 254 1456 177 1456 46 1456 144 94 144 710 169 710 200 711 235 596 235 416 235 226 209 94 165 94 144 806 144 1360 174 1360 203 1361 226 1276 227 1087 228 898 196 806 159 806',
      '994 130 0 537 0 717 0 926 207 926 395 926 545 805 736 705 763 705 767 784 792 886 963 886 1091 886 1279 685 1456 505 1456 130 1456 240 99 240 708 537 708 681 708 817 541 817 398 817 258 681 99 537 99 240 807 240 1357 505 1357 649 1356 777 1222 777 1088 777 954 649 807 505 807',
      '1517 230 0 936 0 1126 0 1387 206 1387 407 1387 571 1220 740 1116 763 1116 767 1195 792 1327 963 1327 1091 1327 1279 1094 1456 904 1456 230 1456 340 98 340 709 936 709 1090 709 1275 558 1275 411 1275 252 1090 98 936 98 340 807 340 1358 904 1358 1058 1358 1215 1222 1215 1088 1215 954 1058 807 904 807',
      '1020 10 0 555 0 747 0 1016 222 1016 428 1016 594 875 747 794 768 794 769 853 791 956 941 955 1086 954 1265 734 1456 555 1456 10 1456 478 376 478 585 495 585 505 585 518 568 518 482 518 395 507 376 498 376 478 857 478 1058 492 1058 506 1058 518 1039 518 952 518 878 506 857 492 857',
      '1373 40 0 864 0 1105 0 1373 222 1373 414 1373 577 1215 737 1102 763 1102 767 1196 803 1303 963 1303 1086 1303 1246 1103 1456 852 1456 40 1456 620 369 620 585 677 585 719 585 764 524 764 478 764 431 719 369 677 369 620 852 620 1065 673 1065 708 1065 741 1009 741 959 741 909 708 852 673 852',
      '1810 140 0 1235 0 1486 0 1806 221 1806 426 1806 573 1639 748 1483 763 1483 767 1592 803 1716 963 1716 1086 1716 1246 1483 1456 1223 1456 140 1456 719 372 719 583 1048 583 1100 583 1196 540 1196 491 1196 425 1100 372 1048 372 719 855 719 1060 1044 1060 1089 1060 1153 1009 1153 959 1153 909 1089 855 1044 855']],
    'r': [[18], '1110010011001001111', [
      '135 46 0 52 0 52 820 56 871 87 915 112 915 119 915 131 911 135 908 135 915 132 917 120 921 112 921 88 921 55 883 51 844 51 844 51 914 46 914',
      '543 123 0 134 0 134 722 176 812 333 924 421 924 453 924 509 912 524 907 524 917 513 922 456 934 421 934 328 934 172 818 134 740 133 740 133 914 123 914',
      '904 193 0 202 0 202 685 256 767 515 928 670 928 738 928 845 907 876 888 876 899 843 918 736 938 669 938 510 938 250 773 202 700 202 700 202 914 193 914',
      '264 40 0 131 0 131 733 144 782 186 827 212 827 230 827 252 823 262 820 264 915 256 919 225 924 210 924 180 924 138 892 127 854 126 854 126 914 40 914',
      '543 118 0 225 0 225 661 263 738 393 833 464 833 491 833 537 827 554 823 554 924 544 928 496 934 479 934 388 934 261 850 221 786 220 786 220 914 118 914',
      '904 188 0 296 0 296 577 354 689 582 839 721 839 793 839 876 820 906 807 906 911 877 924 796 944 727 944 573 944 342 790 292 693 290 693 290 914 188 914',
      '657 8 0 496 0 494 457 511 495 574 531 599 531 617 531 647 522 657 514 657 925 652 929 624 934 601 934 560 934 497 871 485 834 484 834 484 914 8 914',
      '1011 45 0 632 0 632 403 670 465 810 536 869 536 908 536 971 527 991 516 991 913 981 917 921 926 876 926 805 926 668 850 628 786 627 786 627 914 45 914',
      '1325 88 0 685 0 685 319 743 416 972 541 1099 541 1183 541 1283 519 1316 499 1316 926 1287 939 1194 962 1097 962 963 962 732 790 682 693 680 693 680 914 88 914']],
    '.': [[11], '100100100100', [
      '96 30 16.8099173553719 30 9 36.900000000000006 -2 46.94999999999999 -2 56 -2 66 8.393442622950822 66 15.837862115427804 66 25 57.79999999999998 34 49.400000000000006 34 40 34 30 24.208070004861455',
      '452 200 16 200 4 212 -10 225 -10 238 -10 252 4 252 15.657534246575345 252 27 238.7 41 226.35 41 214 41 200 26.588235294117652',
      '652 300 23 300 11 312.6296296296296 -3 325 -3 338.3703703703704 -3 352 11 352 21.657534246575345 352 34 339.07037037037037 48 326.35 48 312.6296296296296 48 300 33.58823529411765',
      '242 44 76.80991735537191 44 42 83.9 -6 120.95 -6 158 -6 198 41.39344262295082 198 77.18032786885246 198 112 158.1 159 121.05 159 84 159 44 111.6198347107438',
      '488 163 67 163 31 205 -19 244 -19 283 -19 325 30 325 67 325 103 283 152 244 152 205 152 163 103',
      '526 175 74 175 38 220.62962962962962 -12 263 -12 305.3703703703704 -12 351 37 351 74 351 110 305.3703703703704 159 263 159 220.62962962962962 159 175 110',
      '598 0 258.8099173553719 0 144.62790697674419 154.05 -16 299.025 -16 444 -16 598 141.04098360655738 598 258.62295081967216 598 375 443.95 532 298.975 532 154 532 0 374.5139523578026',
      '682 38 259 38 142.62790697674419 195.15 -19 341.075 -19 487 -19 644 139.64754098360658 644 259.44262295081967 644 376 486.85 535 340.925 535 195 535 38 375.8941176470588',
      '720 50 266 50 149.62790697674419 209.77962962962962 -12 360.075 -12 510.3703703703704 -12 670 146.64754098360658 670 265.44262295081967 670 383 510.22037037037035 542 359.925 542 209.62962962962962 542 50 382.8941176470588']],
    'A': [[13, 17], '111001100111111111', [
      '170 0 0 6 0 80 1384 81 1400 82 1433 82 1437 82 1437 83 1423 84 1400 85 1384 164 0 170 0 85 1460 80 1460 26 429 142 429 142 435 27 435',
      '1010 0 0 10 0 476 1375 485 1403 495 1433 502 1460 504 1460 511 1433 519 1412 531 1376 999 0 1010 0 509 1473 498 1473 159 450 851 450 847 460 164 460',
      '1512 -20 0 -10 0 666 1304 683 1336 738 1440 747 1460 749 1460 759 1441 815 1335 831 1304 1521 0 1532 0 753 1473 743 1473 239 490 1268 490 1261 500 245 500',
      '350 -10 0 85 0 154 884 157 926 169 1100 171 1139 175 1139 177 1100 191 926 194 884 263 0 360 0 232 1455 119 1455 57 390 291 390 273 485 75 485',
      '1010 -10 0 98 0 458 1216 470 1257 488 1318 499 1355 502 1355 513 1318 530 1257 542 1216 908 0 1020 0 582 1456 429 1456 167 418 841 418 813 510 194 510',
      '1512 -30 0 83 0 702 1265 718 1297 735 1331 750 1362 753 1362 767 1332 785 1297 801 1266 1425 0 1542 0 804 1455 699 1455 249 458 1253 458 1202 558 299 558',
      '1042 -10 0 496 0 510 565 511 606 518 796 519 804 522 804 524 796 535 605 537 565 569 0 1050 0 859 1456 196 1456 272 191 806 191 788 535 290 535',
      '1520 -20 0 558 0 722 722 731 763 745 823 746 828 748 828 749 823 762 762 773 721 958 0 1540 0 1092 1456 449 1456 323 158 1187 158 1113 530 389 530',
      '2022 -40 0 622 0 966 763 980 793 993 818 997 828 999 828 1004 818 1019 792 1032 763 1373 0 2062 0 1324 1465 709 1465 386 198 1632 198 1474 570 551 570']],
    'h': [[19], '11100100111100100111', [
      '206 46 0 52 0 52 816 58 860 87 915 112 915 136 915 158 870 158 822 158 0 164 0 164 824 164 873 139 921 112 921 88 921 57 873 52 840 52 1456 46 1456',
      '908 123 0 133 0 133 724 179 803 361 924 490 924 629 924 785 796 785 656 785 0 795 0 795 660 795 804 632 934 490 934 357 934 173 809 133 735 133 1456 123 1456',
      '1283 193 0 202 0 202 682 256 764 515 937 707 937 915 937 1101 749 1101 602 1101 0 1110 0 1110 610 1110 760 918 947 707 947 510 947 250 770 202 699 202 1456 193 1456',
      '360 40 0 131 0 131 785 136 809 164 833 185 833 205 833 231 805 231 750 231 0 322 0 322 784 322 858 271 924 228 924 197 924 145 895 131 864 131 1456 40 1456',
      '908 118 0 225 0 225 660 260 736 395 835 481 835 582 835 692 728 692 598 692 0 800 0 800 606 800 783 646 934 515 934 420 934 266 859 225 789 225 1456 118 1456',
      '1283 188 0 296 0 296 616 348 708 575 844 731 844 868 844 1007 678 1007 544 1007 0 1115 0 1115 556 1115 739 916 947 729 947 578 947 346 807 296 740 296 1456 188 1456',
      '1010 8 0 496 0 496 557 496 566 499 576 506 576 512 576 516 571 516 566 516 0 1004 0 1004 690 1004 819 850 938 733 938 628 938 507 874 492 854 492 1456 8 1456',
      '1327 45 0 625 0 625 489 632 510 655 536 671 536 687 536 707 511 707 486 707 0 1287 0 1287 606 1287 783 1092 943 940 943 806 943 650 855 625 794 625 1456 45 1456',
      '1647 88 0 669 0 669 445 687 479 805 539 874 539 943 539 995 480 995 432 995 0 1575 0 1575 556 1575 739 1335 956 1127 956 937 956 695 799 668 745 668 1456 88 1456']],
  };

  const GEWICHT = [100, 400, 1000], BREITE = [25, 100, 151];
  for (const [z, [enden, an, lagen]] of Object.entries(UMRISS)) UMRISS[z] = { enden, an, lagen: lagen.map((l) => l.split(' ').map(Number)) };

  // Ein Zeichen in beliebigem Gewicht und beliebiger Breite: zwischen den vier nächsten gezeichneten Lagen gemischt
  const form = (zeichen, gewicht, breite) => {
    const { lagen } = UMRISS[zeichen], i = gewicht < 400 ? 0 : 1, j = breite < 100 ? 0 : 1;
    const s = klemme((gewicht - GEWICHT[i]) / (GEWICHT[i + 1] - GEWICHT[i])), t = klemme((breite - BREITE[j]) / (BREITE[j + 1] - BREITE[j]));
    const [a, b, c, d] = [lagen[i * 3 + j], lagen[i * 3 + j + 1], lagen[i * 3 + j + 3], lagen[i * 3 + j + 4]];
    return a.map((v, k) => (v * (1 - t) + b[k] * t) * (1 - s) + (c[k] * (1 - t) + d[k] * t) * s);
  };
  const breiteVon = (zeichen, gewicht, breite) => form(zeichen, gewicht, breite)[0] / 2048;

  // Aus den Kurven werden kurze gerade Stücke [x0 y0 x1 y1] in Pixeln, y nach unten. Liefert ihre Anzahl.
  const stuecke = (zeichen, werte, sx, sy, ziel, ab) => {
    const { enden, an } = UMRISS[zeichen];
    let n = 0, von = 0;
    let flaeche = 0;
    const linie = (x0, y0, x1, y1) => { ziel.set([x0, y0, x1, y1], ab + n * 4); n++; flaeche += x0 * y1 - x1 * y0; };
    let aussen = 0;
    for (const bis of enden) {
      flaeche = 0;
      const zahl = bis - von + 1, start = an.indexOf('1', von) - von;
      const punkt = (k) => { const i = von + ((start + k) % zahl); return [(werte[1 + i * 2] / 2048) * sx, (-werte[2 + i * 2] / 2048) * sy, an[i] === '1']; };
      let [x, y] = punkt(0);
      for (let k = 1; k <= zahl; k++) {
        const p = punkt(k);
        if (p[2]) { linie(x, y, p[0], p[1]); [x, y] = p; continue; }
        const q = punkt(k + 1), ex = q[2] ? q[0] : (p[0] + q[0]) / 2, ey = q[2] ? q[1] : (p[1] + q[1]) / 2;
        let ax = x, ay = y;
        for (let s = 1; s <= 5; s++) { const t = s / 5, u = 1 - t, bx = u * u * x + 2 * u * t * p[0] + t * t * ex, by = u * u * y + 2 * u * t * p[1] + t * t * ey; linie(ax, ay, bx, by); ax = bx; ay = by; }
        x = ex; y = ey;
        if (q[2]) k++;
      }
      // Trennzeichen: Löcher laufen andersherum als die erste Kontur
      aussen = aussen || Math.sign(flaeche);
      ziel.set([1e7, Math.sign(flaeche) === aussen ? 1 : -1, 0, 0], ab + n * 4);
      n++;
      von = bis + 1;
    }
    return n;
  };

  /* =====================================================================
     Eisblumen: Viele Spitzen wachsen gleichzeitig vom Rand los, biegen sich, treiben Seitenäste und halten an,
     wo schon Eis ist. Gemerkt wird je Bildpunkt, wie dick das Eis ist und wann es dort ankam.
     Das dauert eine knappe Sekunde, deshalb in kleinen Happen (yield) nebenher.
     ===================================================================== */
  function* eisblumen(B, H, dichte) {
    const w = LQ.wuerfel(11), kurz = Math.min(B, H), umfang = 2 * (B + H);
    const bw = Math.round(B * dichte), bh = Math.round(H * dichte);
    const dicke = new Float32Array(bw * bh), wann = new Float32Array(bw * bh).fill(1);
    // Zweimal feiner als ein Ast: Hier steht, welcher Ast einen Platz schon hat
    const Z = 0.8, gx = Math.ceil(B / Z) + 2, gy = Math.ceil(H / Z) + 2, belegt = new Int32Array(gx * gy);
    const platz = (x, y) => { const i = Math.floor(x / Z) + 1, j = Math.floor(y / Z) + 1; return i < 0 || j < 0 || i >= gx || j >= gy ? -1 : j * gx + i; };
    const ABSTAND = [0, 6.6, 3.5, 2.7], TEMPO = [1, 0.5, 0.36, 0.3], HALB = [1.9, 1.05, 0.72, 0.56], HOCH = [1, 0.74, 0.52, 0.4], BLICK = [2.6, 2.1, 1.7, 1.7];

    // Wie weit das Eis vom Rand hereinreicht, schwankt stark. So entsteht keine glatte Kante, und in der Mitte bleibt Platz für die Schrift.
    const welle = Array.from({ length: 7 }, (_, i) => [w() * 6.283, (1 - i / 8) * (0.5 + 0.5 * w())]);
    const reich = (x, y) => {
      const a = Math.atan2((y / H - 0.5), (x / B - 0.5));
      let r = 0;
      welle.forEach(([ph, st], i) => { r += st * Math.sin(a * (i + 2) + ph); });
      const ecke = Math.abs(Math.sin(2 * a)) ** 2;
      return kurz * klemme(0.2 + 0.075 * r + 0.13 * ecke, 0.09, 0.46);
    };
    let spitzen = [], nummer = 0;
    const treibe = (x, y, a, g, eltern, lang, t, bogen, winkel) => {
      const p = { x, y, a, g, nr: ++nummer, eltern, weg: 0, lang, rest: 0, seite: w() < 0.5 ? 1 : -1, t, bogen, schlinger: 0, winkel, halb: HALB[g] * (g ? 0.8 + 0.4 * w() : klemme(0.55 + lang / kurz, 0.6, 1.25)), hoch: HOCH[g] * (0.82 + 0.36 * w()), ast: ABSTAND[g + 1] * (0.6 + 0.6 * w()), matt: 0 };
      spitzen.push(p);
    };
    const amRand = (s) => { // Stelle am Rand und Richtung nach innen
      s = (((s % 1) + 1) % 1) * umfang;
      if (s < B) return [s, H, -Math.PI / 2];
      if ((s -= B) < H) return [B, H - s, Math.PI];
      if ((s -= H) < B) return [B - s, 0, Math.PI / 2];
      return [0, s - B, 0];
    };
    // Große Wedel: aus wenigen Keimen gleich mehrere, alle in dieselbe Richtung geschwungen
    const ecken = [0, B, B + H, 2 * B + H].map((s) => s / umfang);
    const anzahl = Math.round(umfang / kurz / 0.62);
    const keime = [...ecken.map((s) => s + (w() - 0.5) * 0.03), ...Array.from({ length: anzahl }, (_, i) => (i + 0.2 + 0.6 * w()) / anzahl)];
    for (const [i, s] of keime.entries()) {
      const [x, y, a] = amRand(s), dreh = w() < 0.5 ? 1 : -1, zahl = 2 + Math.floor(w() * 3), spaet = i < 4 ? 0 : w() * 0.14;
      const ein = i < 4 ? Math.atan2(H / 2 - y, B / 2 - x) : a;
      for (let k = 0; k < zahl; k++) treibe(x, y, ein + ((k + 0.5) / zahl - 0.5) * 1.5 + (w() - 0.5) * 0.3, 0, 0, kurz * (0.2 + 0.5 * w() ** 1.5) * (i < 4 ? 1.25 : 1), spaet + k * 0.02, dreh * (0.8 + 2 * w()) / kurz, 0.74 + 0.34 * w());
    }
    // Dazwischen kleine
    const klein = Math.round(umfang / (kurz * 0.075));
    for (let i = 0; i < klein; i++) { const [x, y, a] = amRand((i + w()) / klein); treibe(x, y, a + (w() - 0.5) * 1.2, 0, 0, kurz * (0.05 + 0.13 * w()), 0.03 + w() * 0.2, ((w() - 0.5) * 7) / kurz, 0.74 + 0.34 * w()); }

    const tupfe = (x, y, r, h, t) => {
      const X = x * dichte, Y = y * dichte, R = Math.max(1.15, r * dichte);
      h *= klemme((r * dichte) / R + 0.12);
      const x0 = Math.max(0, Math.floor(X - R)), x1 = Math.min(bw - 1, Math.ceil(X + R)), y0 = Math.max(0, Math.floor(Y - R)), y1 = Math.min(bh - 1, Math.ceil(Y + R));
      for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
        const e = ((i - X) ** 2 + (j - Y) ** 2) / (R * R);
        if (e >= 1) continue;
        const o = j * bw + i, v = h * (1 - Math.sqrt(e) * 0.55 - e * 0.45);
        if (v > dicke[o]) dicke[o] = v;
        if (t < wann[o]) wann[o] = t;
      }
    };
    let T = 0, schritt = 0;
    while (spitzen.length && schritt < 900000) {
      T += 1 / (kurz * 0.62);
      const alle = spitzen;
      spitzen = [];
      for (const p of alle) {
        if (p.t > T) { spitzen.push(p); continue; }
        p.rest += TEMPO[p.g];
        let lebt = true;
        while (p.rest >= 1 && lebt) {
          p.rest--;
          if (++schritt % 600 === 0) yield;
          const noch = 1 - p.weg / p.lang, c = Math.cos(p.a), s = Math.sin(p.a);
          const nx = p.x + c, ny = p.y + s;
          if (noch <= 0 || nx < -4 || ny < -4 || nx > B + 4 || ny > H + 4) { lebt = false; break; }
          const vorn = platz(p.x + c * BLICK[p.g], p.y + s * BLICK[p.g]), hier = platz(nx, ny);
          const wer = vorn < 0 ? 0 : belegt[vorn], dort = hier < 0 ? 0 : belegt[hier];
          if ((wer && wer !== p.nr && (wer !== p.eltern || p.weg > 5)) || (dort && dort !== p.nr && dort !== p.eltern)) { lebt = false; break; }
          // Über die Grenze hinaus geht jedem Ast nach und nach die Kraft aus
          const tief = Math.min(nx, B - nx, ny, H - ny) / reich(nx, ny);
          if (tief > 0.75 && w() < (tief - 0.75) * 0.5 && ++p.matt > 5) { lebt = false; break; }
          p.x = nx; p.y = ny; p.weg++;
          if (hier >= 0) belegt[hier] = p.nr;
          const spitz = noch ** 0.6;
          tupfe(nx, ny, p.halb * (0.22 + 0.78 * spitz), p.hoch * (0.42 + 0.58 * spitz), T);
          p.schlinger += (w() - 0.5) * (p.g ? 0.004 : 0.0016) - p.schlinger * 0.04;
          p.a += p.bogen * (p.g ? 1 : 0.5 + 1.3 * (p.weg / p.lang)) + p.schlinger;
          if (p.g < 3 && --p.ast <= 0) {
            p.ast = ABSTAND[p.g + 1] * (0.8 + 0.4 * w());
            const lang = p.g === 0 ? Math.min(p.lang * 0.75, kurz * 0.42) * klemme(noch * 1.5, 0.1, 1) * (0.5 + 0.6 * w()) : p.g === 1 ? Math.min(26, p.lang * 0.32) * (0.4 + 0.8 * w()) * (0.35 + 0.65 * noch) : 6.5 * (0.4 + 0.8 * w());
            for (const sg of p.g < 2 ? [1, -1] : [p.seite]) {
              if (w() > (p.g ? 0.93 : 0.985)) continue;
              // Außen am Bogen haben die Äste mehr Platz und werden länger
              const aussen = p.g || !p.bogen ? 1 : 1 + 0.35 * -sg * Math.sign(p.bogen);
              treibe(p.x, p.y, p.a + sg * ((p.g ? 1 : p.winkel) + (w() - 0.5) * 0.1), p.g + 1, p.nr, lang * aussen, T, -sg * (p.g ? 0.004 : 0.0026) + (p.g ? 0 : p.bogen * 0.6), p.winkel);
            }
            p.seite = -p.seite;
          }
        }
        if (lebt) spitzen.push(p);
      }
    }
    // Reif zwischen den Blumen: Tausende winzige Nadeln, zum Rand hin immer dichter
    const nadeln = Math.round((B * H) / 95);
    for (let i = 0; i < nadeln; i++) {
      if (i % 200 === 0) yield;
      const tiefe = w() ** 2.2, [rx, ry, ra] = amRand(w()), weit = tiefe * kurz * 0.42;
      let x = rx + Math.cos(ra) * weit, y = ry + Math.sin(ra) * weit, a = w() * 6.283;
      if (weit > reich(x, y) * 1.05) continue;
      const lang = 2.5 + 7 * w() * w() + 4 * (1 - tiefe) * w(), h = (0.16 + 0.3 * w()) * (1 - 0.55 * tiefe), t = 0.12 + 0.75 * tiefe + 0.2 * w(), b = (w() - 0.5) * 0.12;
      for (let k = 0; k < lang; k++) { const e = 1 - Math.abs((k / lang) * 2 - 1); tupfe(x, y, 0.42 + 0.3 * e, h * (0.4 + 0.6 * e), t); x += Math.cos(a) * 0.9; y += Math.sin(a) * 0.9; a += b; }
    }
    // Für die Grafikkarte: Neigung nach rechts und unten, Dicke, Ankunft
    const bild = new Uint8Array(bw * bh * 4);
    for (let y = 0; y < bh; y++) {
      if (y % 24 === 0) yield;
      const o = y * bw, u = y ? -bw : 0, d = y < bh - 1 ? bw : 0;
      for (let x = 0; x < bw; x++) {
        const i = o + x, l = x ? i - 1 : i, r = x < bw - 1 ? i + 1 : i;
        bild[i * 4] = 127.5 + 127 * klemme((dicke[l] - dicke[r]) * 1.6, -1, 1);
        bild[i * 4 + 1] = 127.5 + 127 * klemme((dicke[i + u] - dicke[i + d]) * 1.6, -1, 1);
        bild[i * 4 + 2] = 255 * klemme(dicke[i] * 0.8);
        bild[i * 4 + 3] = 255 * klemme(wann[i] / 1.1);
      }
    }
    return { bild, bw, bh };
  }
  // Rechnet nebenher: höchstens ein paar Millisekunden am Stück, damit das Scrollen flüssig bleibt
  const nebenher = (arbeit, fertig) => {
    let gilt = true;
    const weiter = () => {
      if (!gilt) return;
      const bis = performance.now() + 7;
      let r;
      do r = arbeit.next(); while (!r.done && performance.now() < bis);
      if (r.done) fertig(r.value); else setTimeout(weiter, 6);
    };
    weiter();
    return () => { gilt = false; };
  };

  /* =====================================================================
     Shader
     ===================================================================== */
  const RECHNEN = `
  float kasten(vec2 q, vec2 b, float r){ vec2 d = abs(q) - b + r; return length(max(d, 0.)) + min(max(d.x, d.y), 0.) - r; }
  vec4 wurf(vec2 z){ return fract(sin(vec4(dot(z, vec2(127.1, 311.7)), dot(z, vec2(269.5, 183.3)), dot(z, vec2(419.2, 371.9)), dot(z, vec2(73.7, 157.3)))) * 43758.5453); }`;

  /* Buchstaben als Abstandsbild: je Zeichen eine Kachel, darin steht für jeden Punkt, wie weit es bis zum Rand ist.
     Zwischen zwei Zeichen wird einfach der Abstand gemischt, so zerfließt das eine ins andere.                     */
  const KACHEL = [128, 160], SPANNE = 64;
  const FS_ABSTAND = `#version 300 es
  precision highp float; precision highp int; precision highp sampler2D;
  out vec4 farbe;
  uniform sampler2D tStuecke;
  uniform vec4 uKachel[5];   // Größe in Pixeln, Rand links und oben
  uniform float uZahl[10], uMisch[5];
  float abstand(vec2 q, int zeile, int n){
    float ganz = -1e4, d = 1e9; int um = 0;
    for (int k = 0; k < n; k++) {
      vec4 s = texelFetch(tStuecke, ivec2(k, zeile), 0);
      if (s.x > 1e6) { // Ende einer Kontur: Außenformen (y > 0) dürfen sich überlappen, Löcher werden ausgeschnitten
        float ab = sqrt(d) * (um != 0 ? 1. : -1.);
        ganz = s.y > 0. ? max(ganz, ab) : min(ganz, -ab);
        d = 1e9; um = 0;
        continue;
      }
      vec2 e = s.zw - s.xy, v = q - s.xy, r = v - e * clamp(dot(v, e) / max(dot(e, e), 1e-6), 0., 1.);
      d = min(d, dot(r, r));
      bool a = q.y >= s.y, b = q.y < s.w, c = e.x * v.y > e.y * v.x;
      if (a && b && c) um++; else if (!a && !b && !c) um--;
    }
    return ganz;
  }
  // Unterwegs zählt die Entfernung nach außen im Quadrat und nach innen gedämpft:
  // Was neu herauswächst, bekommt so eine runde Kuppe wie Wasser statt einer Spitze.
  float rund(float d, float m, float hoch){
    float r = hoch * .045;
    return mix(d, d < 0. ? -d * d / (hoch * .26) : r * (1. - exp(-d / r)), 4. * m * (1. - m));
  }
  void main(){
    int i = int(gl_FragCoord.x) / ${KACHEL[0]};
    vec4 k = uKachel[i];
    vec2 q = vec2(gl_FragCoord.x - float(i * ${KACHEL[0]}), gl_FragCoord.y) / vec2(${KACHEL}) * k.xy - k.zw;
    float m = uMisch[i], d = 0.;
    if (m < 1.) d += (1. - m) * rund(abstand(q, i * 2, int(uZahl[i * 2])), m, k.y);
    if (m > 0.) d += m * rund(abstand(q, i * 2 + 1, int(uZahl[i * 2 + 1])), m, k.y);
    farbe = vec4(clamp(d / ${SPANNE}. * .5 + .5, 0., 1.), 0., 0., 1.);
  }`;
  // Glättet das Abstandsbild leicht und legt die Neigung zum Rand dazu: an geraden Kanten 1, in Ecken und Strichmitten weniger.
  // Dadurch laufen Glanzlichter dort weich aus.
  const FS_GLATT = `#version 300 es
  precision highp float; precision highp sampler2D;
  out vec4 farbe;
  uniform sampler2D tRoh; uniform vec4 uKachel[5];
  void main(){
    ivec2 o = ivec2(gl_FragCoord.xy); int i = o.x / ${KACHEL[0]}, links = i * ${KACHEL[0]};
    float s = 0., g = 0., b = 0.; vec2 n = vec2(0.);
    for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) {
      float w = exp(-float(x * x + y * y) / 3.4), d = texelFetch(tRoh, ivec2(clamp(o.x + x, links, links + ${KACHEL[0] - 1}), clamp(o.y + y, 0, ${KACHEL[1] - 1})), 0).r;
      s += w * d; g += w; b += w * float(x * x); n -= w * d * vec2(x, y);
    }
    n *= vec2(${KACHEL}) / uKachel[i].xy * ${2 * SPANNE}. / b;
    farbe = vec4(s / g, n / max(length(n), 1.) * .5 + .5, 1.);
  }`;

  // Was draußen zu sehen ist: Nacht mit Schnee, dann Morgen, dann Glut mit Funken. Unscharf, also reicht ein Viertel der Bildpunkte.
  const FS_DRAUSSEN = `#version 300 es
  precision highp float;
  in vec2 uv; out vec4 farbe;
  uniform sampler2D tR;
  uniform vec2 uG; uniform float uZeit, uW; uniform vec3 uRegler; uniform vec4 uWort;
  float N(vec2 p){ return texture(tR, p).r; }
  ${RECHNEN}
  void main(){
    float m = min(uG.x, uG.y);
    vec2 p = uv * uG, q = p / m;
    float y = clamp(uv.y + (N(q * .13 + vec2(0., uZeit * .003)) - .5) * .5, 0., 1.);
    vec3 nacht = mix(mix(vec3(.004, .012, .040), vec3(.010, .050, .125), smoothstep(0., .55, y)), vec3(.036, .150, .28), smoothstep(.45, 1.05, y));
    float ym = y - mix(.18, .48, smoothstep(.7, 1.2, uG.x / uG.y)) * smoothstep(.14, .56, abs(uv.x - uRegler.x / uG.x)); // der Morgen kommt vom Regler, zu den Seiten bleibt es länger dunkel
    vec3 morgen = mix(mix(vec3(.045, .040, .12), vec3(.30, .11, .18), smoothstep(0., .5, ym)), vec3(1.05, .42, .18), smoothstep(.42, 1., ym));
    vec2 v = vec2(N(q * .16 + vec2(0., uZeit * .012)), N(q * .16 + vec2(.37, uZeit * .016))) - .5;
    float a = N(q * vec2(.20, .115) + v * .34 + vec2(0., uZeit * .022)), b = N(q * vec2(.42, .20) - v * .26 + vec2(.2, uZeit * .038));
    float g = clamp(y * .84 - .02 + (a - .5) * 1.05 + (b - .5) * .45, 0., 1.);
    vec3 glut = mix(mix(vec3(.030, .003, .004), vec3(.20, .014, .007), smoothstep(0., .42, g)), mix(vec3(.46, .036, .008), vec3(.95, .130, .014), smoothstep(.62, 1., g)), smoothstep(.32, .82, g));
    vec3 c = mix(mix(nacht, morgen, smoothstep(.16, .50, uW)), glut, smoothstep(.46, .88, uW));
    // Lichter in der Ferne. Ein paar Fenster leuchten schon in der Kälte warm.
    float um = smoothstep(.12, .42, uW), blass = 1. - .88 * smoothstep(.10, .34, uW) * smoothstep(.86, .56, uW); // im Morgenrot treten sie zurück
    for (int i = 0; i < 16; i++) {
      vec4 z = wurf(vec2(float(i), 3.)), z2 = wurf(vec2(float(i), 9.));
      vec2 o = vec2(z.x, .24 + .66 * z.y) * uG / m + vec2(sin(uZeit * .05 + z.z * 6.), cos(uZeit * .04 + z.w * 6.)) * .012;
      float r = mix(.022, .080, z.z * z.z), d = length(q - o) / r;
      vec3 kalt = z.w > .66 ? vec3(1., .50, .14) * .8 : mix(vec3(.22, .52, .9), vec3(.55, .8, 1.), z2.x);
      vec3 f = mix(kalt * .12, mix(vec3(1., .36, .06), vec3(1., .70, .30), z2.x) * .30, um);
      c += f * blass * smoothstep(1.08, .92, d) * (.5 + .5 * smoothstep(.5, 1., d)) * (.4 + .6 * z2.y) * (.8 + .2 * sin(uZeit * (.4 + z2.z) + z2.w * 6.));
    }
    // Kälte fällt, Wärme steigt
    float schnee = 1. - smoothstep(.10, .46, uW), funken = smoothstep(.60, .95, uW);
    if (schnee + funken > 0.) for (int l = 0; l < 4; l++) {
      float k = float(l), tief = k / 3.;               // vorn wenige große und ganz unscharfe, hinten kleinere
      vec2 f = q * mix(2.4, 9., tief) + vec2(k * 3.7 + sin(uZeit * (.3 + .05 * k) + q.y * 2.2 + k * 2.) * mix(.18, .4, tief), (funken > 0. ? 1. : -1.) * uZeit * mix(.34, .85, tief));
      f.x += f.y * .13 * sin(k * 2.4);
      vec4 z = wurf(floor(f) + k * 17.);
      if (z.w < .42) continue;
      vec2 i = fract(f) - .5, o = i - (z.xy - .5) * .42;
      float r = mix(.07, .17, z.z * z.z), d2 = dot(o, o) / (r * r), st = (z.w - .42) * 1.7 * smoothstep(.5, .34, max(abs(i.x), abs(i.y)));
      c += vec3(.50, .74, 1.) * exp(-d2 * 1.3) * schnee * mix(.14, .34, tief) * st;
      c += vec3(1., .30, .035) * exp(-d2 * 2.2) * funken * (.6 + .4 * sin(uZeit * (1. + z.x * 2.) + z.y * 6.)) * mix(.16, .55, tief) * st;
    }
    // Der Regler ist die Sonne, und das Wort leuchtet mit
    float rs = max(length(p - uRegler.xy) / uRegler.z - 1., 0.);
    c += mix(vec3(.02, .085, .15), vec3(.95, .130, .012), smoothstep(.25, .9, uW)) * mix(.35, 1., uW) * (.70 * exp(-rs * 1.9) + .30 * exp(-rs * .7));
    c += vec3(1.5, .40, .055) * smoothstep(.35, 1., uW) * exp(-rs * 8.) * .9;
    vec2 wo = (p - uWort.xy) / uWort.zw;
    c += vec3(1., .15, .012) * smoothstep(.45, 1., uW) * .13 * exp(-dot(wo, wo) * 1.6);
    farbe = vec4(sqrt(clamp(c * .25, 0., 1.)), 1.);
  }`;

  const FS_FENSTER = `#version 300 es
  precision highp float;
  in vec2 uv; out vec4 farbe;
  uniform sampler2D tR, tHinten, tEis, tBuch, tWarm, tZahlen;
  uniform vec2 uG;
  uniform float uZeit, uW;     // Wärme 0 bis 1
  uniform float uWachs, uTau;  // Wie weit die Eisblumen gewachsen und wie weit sie geschmolzen sind
  uniform vec4 uKachel[5], uLage[5]; // je Buchstabe: Ecke und Größe der Kachel, Versatz und Drehung
  uniform float uRund, uRand, uHaube; // Radius der Kanten, Luft um die Buchstaben, Höhe der Schneehauben
  uniform vec3 uRegler;        // Mitte und Radius
  uniform float uGrad, uGlimm; // eingestellte Temperatur, Leuchten der Kerbe
  uniform float uGanz;         // 1 am Handy: Dort ist auch die untere Hälfte des Reglers zu sehen
  const float SCHRITT = .144; // Skala: 8 bis 24 Grad auf 2 mal 66 Grad
  vec3 N(vec2 p){ return texture(tR, p).rgb; }
  vec3 hinten(vec2 p){ p /= uG; vec3 c = texture(tHinten, vec2(p.x, 1. - p.y)).rgb; return c * c * 4.; } // liegt gespiegelt da, weil es in ein Bild gemalt ist
  ${RECHNEN}
  // Was sich in Eis, Glas und Metall spiegelt: oben ein Fenster, unten der Regler
  vec3 umwelt(vec3 r, float w){
    vec3 c = mix(mix(vec3(.010, .035, .08), vec3(.26, .50, .72), smoothstep(-.3, .9, -r.y)), mix(vec3(.80, .20, .03), vec3(.95, .55, .24), smoothstep(-.4, .8, -r.y)) * .55, w);
    vec2 f = r.xy / max(r.z + 1., .15) - vec2(-.36, -.44);
    float fenster = smoothstep(.09, -.09, kasten(f, vec2(.20, .15), .08));
    return c + fenster * mix(vec3(1.5, 2.1, 2.6), vec3(3.2, 2.5, 1.7), w);
  }
  // Abstand zum Rand des nächsten Buchstabens (innen positiv) und die Richtung dorthin
  float wort(vec2 p, out vec2 g, out vec2 m){
    float d = -1e3; g = vec2(0.); m = vec2(0.);
    for (int i = 0; i < 5; i++) {
      vec4 k = uKachel[i], l = uLage[i];
      vec2 q = p - k.xy - k.zw * .5 - l.xy;
      if (abs(q.x) > k.z * .55 || abs(q.y) > k.w * .55) continue;
      q = vec2(q.x * l.w + q.y * l.z, q.y * l.w - q.x * l.z);
      vec2 s = q / k.zw + .5;
      if (min(s.x, s.y) < 0. || max(s.x, s.y) > 1.) continue;
      vec4 t = texture(tBuch, vec2((float(i) + clamp(s.x, .004, .996)) * .2, s.y));
      // Zum Rand der Kachel hin laufen Schatten und Schein weich aus, der Buchstabe selbst bleibt, wie er ist
      vec2 saum = smoothstep(vec2(0.), vec2(uRand * .9), min(s, 1. - s) * k.zw);
      float e = (t.r * 2. - 1.) * ${SPANNE}.;
      e -= uRand * (1. - saum.x * saum.y) * smoothstep(4., -10., e);
      if (e > d) { d = e; g = t.gb * 2. - 1.; m = q / k.zw * 2.; }
    }
    return d;
  }

  // Feine Flocken fallen, feine Funken steigen
  vec3 treiben(vec2 q){
    float schnee = 1. - smoothstep(.10, .46, uW), funken = smoothstep(.60, .95, uW);
    vec3 c = vec3(0.);
    if (schnee + funken > 0.) for (int l = 0; l < 2; l++) {
      float k = float(l), eng = 13. + 8. * k, richtung = funken > 0. ? 1. : -1.;
      vec2 f = q * eng + vec2(k * 5.3 + sin(uZeit * (.5 + .2 * k) + q.y * 3. + k * 2.) * .5, richtung * uZeit * (1.05 + .45 * k));
      f.x += f.y * (k * .22 - .14);
      vec4 z = wurf(floor(f) + k * 31. + 7.);
      if (z.w < .45) continue;
      vec2 i = fract(f) - .5, o = (i - (z.xy - .5) * .6) / eng * min(uG.x, uG.y); // in Pixeln
      float r = 1.0 + 1.5 * z.z * z.z, d2 = dot(o, o) / (r * r), st = (z.w - .45) * 1.8 * smoothstep(.5, .36, max(abs(i.x), abs(i.y)));
      c += vec3(.70, .88, 1.05) * schnee * st * (exp(-d2 * .9) + .12 * exp(-d2 * .12)) * .9;
      c += funken * st * (.45 + .55 * sin(uZeit * (2. + z.x * 4.) + z.y * 6.)) * (vec3(1.7, .95, .36) * exp(-d2 * 1.3) + vec3(1., .22, .02) * exp(-d2 * .10) * .45);
    }
    return max(c, 0.);
  }
  // Tropfen, die vom Eis übrig bleiben: Lage im Tropfen (-1 bis 1) und Deckung
  vec3 perle(vec2 o, float r){ float d = length(o) / r; return d < 1. ? vec3(o / r, smoothstep(0., 1.2 / r, 1. - d)) : vec3(0.); }
  vec3 tropfen(vec2 p, float zelle, float nr){
    vec2 z = floor(p / zelle); vec4 w = wurf(z + nr);
    float eis = textureLod(tEis, (z + .5) * zelle / uG, 5.).b;
    if (w.w > smoothstep(.01, .22, eis) * .85) return vec3(0.);
    float r = mix(.10, .37, w.z * w.z) * clamp((1.28 - .42 * w.x - uW) * 4.5, 0., 1.); // in der Wärme verdunsten sie, einer nach dem anderen
    if (r < .03) return vec3(0.);
    vec2 o = p / zelle - z - .5 - (w.xy - .5) * (.96 - 2. * r);
    o += .07 * r * sin(o.yx / r * 2.6 + w.zx * 6.3);
    return perle(o * zelle, r * zelle);
  }
  // Einige laufen herunter und lassen Perlen zurück
  float bahn(float y, float s, vec4 w, float b){ return (s + .5 + .20 * sin(y * .011 + w.z * 6.3) + .06 * sin(y * .037 + w.x * 9.)) * b; }
  vec3 laeufer(vec2 p, float b){
    float s = floor(p.x / b); vec4 w = wurf(vec2(s, 5.));
    if (w.w > .42) return vec3(0.);
    float lang = uG.y * (1.5 + w.x), t = uZeit * (13. + 20. * w.x) + w.y * lang * 7., y = mod(t + 34. * sin(t * .024) + 12. * sin(t * .071), lang), r = 3.2 + 2.4 * w.z;
    vec2 o = p - vec2(bahn(y, s, w, b), y);
    if (o.y < 0.) o.y *= .55;
    vec3 k = perle(o, r);
    if (k.z > 0. || p.y > y) return k;
    float zelle = r * 3.4, j = floor(p.y / zelle), yc = (j + .5) * zelle; vec4 v = wurf(vec2(s * 3. + 1., j));
    return perle(p - vec2(bahn(yc, s, w, b) + (v.x - .5) * r, yc + (v.y - .5) * r * 1.4), max(r * (.26 + .42 * v.z) * (1. - 1.5 * (y - yc) / lang), .01));
  }

  void regler(inout vec3 c, vec2 p){
    vec2 q = (p - uRegler.xy) / uRegler.z;
    float r = length(q), px = 1.1 / uRegler.z;
    if (r > 1.3) return;
    float kalt = 1. - smoothstep(.04, .30, uW), warm = smoothstep(.3, .9, uW);
    c *= 1. - .55 * smoothstep(1.22, .98, r) * (1. - .8 * warm);
    if (r > 1. + px) return;
    float a = atan(q.x, -q.y), grad = 16. + a / SCHRITT;          // 0 oben, nach rechts wärmer
    float ab = a - (uGrad - 16.) * SCHRITT;                        // Winkel zur Kerbe: Der Knopf dreht sich mit
    vec3 E = mix(vec3(.30, .46, .62), vec3(1.05, .56, .22), warm), LIME = vec3(.60, 1., 0.);
    vec3 stufe = mix(mix(vec3(.16, .62, 1.), vec3(1., .62, .34), smoothstep(8., 16., grad)), vec3(1., .30, .03), smoothstep(15., 23., grad));
    float um = mix(a, abs(a), uGanz), fein = N(vec2(r * 1.9, um * .015)).b - .5, grob = N(vec2(r * .55, um * .02 + .3)).g - .5;
    // Gedrehtes Metall glänzt als Kegel: von oben links kräftig, von oben rechts schwächer
    float glanz = pow(max(cos(a + .72), 0.), 9.) * .95 + pow(max(cos(a - .95), 0.), 16.) * .5 + .10 + .10 * max(-q.y, 0.);
    glanz += uGanz * smoothstep(-.10, .40, q.y) * (pow(max(-cos(a + .72), 0.), 9.) * .62 + pow(max(-cos(a - .95), 0.), 16.) * .40); // gegenüber spiegelt es noch einmal
    bool an = grad <= uGrad + .06 && grad > 7.9;
    // Skala
    vec3 s = E * (.010 + .055 * glanz * (1. + .9 * fein));
    float u = clamp(grad, 8., 24.), nah = abs(grad - floor(u + .5)) * SCHRITT * r, halb = abs(grad - floor(u) - .5) * SCHRITT * r;
    float strich = max(smoothstep(px, -px, max(nah - .0050, abs(r - .893) - .034)), step(8., grad) * step(grad, 24.) * smoothstep(px, -px, max(halb - .0030, abs(r - .910) - .017)));
    s = mix(s, an ? stufe * 1.7 : E * .30, strich);
    float rest = abs(a) / SCHRITT; // unterhalb der Skala laufen die Striche ringsum weiter und verlieren sich
    s = mix(s, E * .30, smoothstep(px, -px, max(abs(fract(rest * 2.) - .5) * SCHRITT * .5 * r - .0028, abs(r - .915) - .012)) * smoothstep(8.2, 8.8, rest) * smoothstep(21., 9., rest) * uGanz);
    float feld = floor((u - 8.) / 4. + .5);
    vec2 z = vec2((a - (feld * 4. - 8.) * SCHRITT) * .795, .795 - r) / vec2(.085, .048);
    if (max(abs(z.x), abs(z.y)) < 1.) s = mix(s, (feld * 4. + 8. <= uGrad + .06 ? stufe * 1.35 : E * .55), texture(tZahlen, vec2((feld + z.x * .5 + .5) * .2, .5 + z.y * .5)).r);
    // Knopf: gerändelter Rand, gedrehte Fläche, dunkles Glas mit der Zahl
    vec3 k = E * (.030 + .62 * glanz * (1. + 1.1 * fein + .5 * grob));
    float rille = abs(fract(ab * mix(26., 25.9423, uGanz)) - .5) * 2.; // ganz zu sehen sind es genau 163 Rillen, so schließt sich der Kreis
    vec3 rand = E * (.018 + .55 * glanz * smoothstep(.25, .95, rille) + .10 * smoothstep(.85, 1., rille));
    k = mix(k, rand, smoothstep(.640 - px, .640 + px, r));
    k *= 1. - .75 * smoothstep(.012, 0., abs(r - .640)) ;
    k += E * .5 * glanz * smoothstep(px * 1.6, 0., abs(r - .632)) + E * .7 * glanz * smoothstep(px * 1.6, 0., abs(r - .703));
    float kerbe = smoothstep(px, -px, max(abs(ab) * r - .0125, abs(r - .575) - .046));
    k = mix(k, vec3(.004), smoothstep(px * 2., -px, max(abs(ab) * r - .019, abs(r - .575) - .053)) * .8);
    k = mix(k, LIME * (.75 + 1.5 * uGlimm), kerbe);
    k += LIME * uGlimm * .10 * exp(-length(vec2(ab * r, max(abs(r - .575) - .046, 0.))) * 22.);
    vec3 glas = vec3(.0035, .0050, .0085) + E * .020 * smoothstep(.3, -.5, q.y) + vec3(.030, .008, .001) * warm;
    glas += uGanz * E * .16 * pow(clamp(r / .468, 0., 1.), 7.) * max(q.y / max(r, .01), 0.);
    k = mix(k, glas, smoothstep(px, -px, r - .468));
    k += E * .8 * glanz * smoothstep(px * 1.8, 0., abs(r - .470));
    // Rille mit Licht: zeigt, wie weit aufgedreht ist
    float licht = grad > 7.9 ? smoothstep(uGrad + .10, uGrad - .05, grad) : 0.;
    float schein = exp(-abs(r - .7235) * 34.) * licht;
    vec3 d = mix(k, vec3(.002) + stufe * 2.6 * licht, smoothstep(px, -px, abs(r - .7235) - .0095));
    d = mix(s, d, smoothstep(px, -px, r - .7345));
    d += stufe * schein * mix(.10, .24, warm);
    // Einfassung: polierter Wulst
    float t = clamp((r - .945) / .055, 0., 1.), w1 = cos(t * 3.14159);
    vec3 f = E * (.05 + .16 * max(-w1 * -q.y / max(r, .01), 0.) + (.35 + 1.5 * exp(-pow((t - .38) / .16, 2.))) * glanz);
    d = mix(d, f, smoothstep(.945 - px, .945 + px, r));
    d *= 1. - .7 * smoothstep(.010, 0., abs(r - .943));
    // Reif auf dem kalten Metall, oben am dichtesten
    if (kalt > 0.) {
      vec3 n = N(p / 240.), n2 = N(p / 95.);
      float reif = smoothstep(.46, .86, n.g * .5 + n2.b * .25 + .42 * smoothstep(.86, 1.02, r) + .22 * smoothstep(.40, .0, abs(r - .66) * 4.) + .14 * -q.y - .10 - (1. - kalt) * .5) * (1. - kerbe) * (1. - .8 * strich);
      d = mix(d, vec3(.42, .62, .78) * (.45 + .85 * n2.b), reif * .62 * smoothstep(.45, .52, r));
    }
    c = mix(c, d, smoothstep(px, -px, r - 1.));
  }

  void main(){
    vec2 p = uv * uG;
    float m = min(uG.x, uG.y);
    /* ---------- Eisblumen auf der Scheibe ---------- */
    vec4 e = texture(tEis, uv);
    vec2 en = e.rg * 2. - 1.;
    float hier = N(p / 900.).r * .6 + N(p / 260.).g * .4;
    float halt = clamp(.06 + .80 * length((p - uRegler.xy) * vec2(.72, 1.)) / length(uG * vec2(.5, 1.) * vec2(.72, 1.)) + (hier - .5) * .55, .02, 1.); // wie lange das Eis hier durchhält
    float tau = uTau + texture(tWarm, uv).r * 1.3, frass = smoothstep(halt - .26, halt + .05, tau);
    float da = smoothstep(uWachs, uWachs - .05, e.a);
    float dick = max(e.b * da - frass * .95, 0.) / (1. - frass * .5);
    float zurRand = min(min(uv.x, 1. - uv.x) * uG.x, min(uv.y, 1. - uv.y) * uG.y) / m;
    float reif = smoothstep(.34, .0, zurRand + (N(p / 900. + .3).r - .5) * .42) * smoothstep(.0, .6, uWachs) * (1. - smoothstep(halt - .45, halt - .10, tau));
    vec3 c = hinten(p + en * dick * 46.) + treiben(p / m) * (1. - smoothstep(.02, .3, dick));
    // Was geschmolzen ist, bleibt in Tropfen auf der Scheibe stehen, jeder zeigt das Draußen auf dem Kopf
    if (uTau > .02) {
      float gross = clamp(m * .040, 19., 34.);
      vec3 tr = tropfen(p, gross, 3.);
      if (tr.z <= 0.) tr = tropfen(p, gross * .46, 11.);
      tr.z *= smoothstep(.55, .95, frass);
      if (tr.z <= 0. && uW > .14) { tr = laeufer(p, clamp(m * .10, 46., 84.)); tr.z *= smoothstep(.14, .30, uW) * smoothstep(.95, .70, uW) * smoothstep(.5, .9, frass); }
      if (tr.z > 0.) {
        float d = length(tr.xy);
        vec3 l = hinten(p - tr.xy * 130.) * (1.25 - 1.05 * smoothstep(.50, 1., d));
        l += mix(vec3(.7, .95, 1.1), vec3(1.5, .95, .5), smoothstep(.3, .7, uW)) * (smoothstep(.42, .12, length(tr.xy - vec2(-.34, -.42))) * .75 + smoothstep(.45, .95, tr.y) * smoothstep(1., .8, d) * .28);
        c = mix(c, l, tr.z * .92);
      }
    }
    // Reif: ein milchiger Schleier unter den Blumen
    c = mix(c, vec3(.13, .27, .41) * (.6 + .8 * N(p / 700.).r), reif * .42);
    if (dick > .004) {
      vec3 n = normalize(vec3(en * 1.7, .60));
      float hell = .20 + .95 * max(dot(n, normalize(vec3(-.45, -.70, .50))), 0.);
      vec3 eis = mix(vec3(.07, .20, .36), vec3(.80, .94, 1.04), clamp(hell, 0., 1.));
      eis += vec3(.9, 1.1, 1.25) * pow(max(dot(n, normalize(vec3(-.45, -.70, 1.2))), 0.), 40.) * .8;
      eis += vec3(1.1, 1.3, 1.5) * smoothstep(.70, .86, N(p / 61. + uZeit * .0016).b * .6 + N(p / 43. - uZeit * .0013).b * .5) * dick;
      c = mix(c, eis, smoothstep(.0, .55, dick) * .90);
      // Wo es gerade schmilzt, steht ein Wasserfilm
      float saum = frass * (1. - frass) * 4. * smoothstep(.02, .2, e.b * da);
      c = mix(c, hinten(p + en * 70.) * 1.1 + vec3(.03, .05, .06), saum * .35);
    }
    /* ---------- Das Wort: Eis, dann Wasser, dann warmes Glas ---------- */
    float eis = 1. - smoothstep(.10, .42, uW), warm = smoothstep(.50, .88, uW), nass = (1. - eis) * (1. - warm);
    vec2 g, wo; float d = wort(p, g, wo);
    if (d > -900.) {
      float aus = smoothstep(-uRand, -uRand * .3, d);
      c *= 1. - (.62 * eis + .56 * nass) * exp(min(d, 0.) / (uRund * .8)) * aus * step(d, 1.);
      c *= 1. - .50 * warm * exp(min(d, 0.) / 6.) * step(d, 1.);
      c += vec3(1., .13, .010) * warm * .15 * exp(min(d, 0.) / (uRund * 1.2)) * aus;
      float maske = smoothstep(-.6, .6, d);
      if (maske > 0.) {
        float t = clamp(1. - d / uRund, 0., 1.);
        vec2 nn = g * pow(t, 1.35) * .97 + wo * .10;
        nn += (N(p / 520. + .2).rg - .5) * .55 * eis;
        nn += (vec2(N(p / 1500. + vec2(0., uZeit * .012)).r, N(p / 1500. + vec2(.4, uZeit * .010)).r) - .5) * .5 * nass;
        nn /= max(1., length(nn) * 1.03);
        vec3 n = vec3(nn, sqrt(max(1. - dot(nn, nn), .02)));
        vec3 r = reflect(vec3(0., 0., -1.), n), spiegel = umwelt(r, smoothstep(.3, .7, uW));
        float f = .04 + .96 * pow(1. - n.z, 3.2);
        vec3 durch = hinten(p - n.xy * uRund * mix(1.6, 2.6, nass));
        // Eis: klar in der Mitte, weiß am Rand, innen eingefrorene Kristalle. Es sind dieselben wie auf der Scheibe.
        vec4 innen = texture(tEis, vec2(.012, .10) + (wo * .5 + .5) * vec2(.095, .80) + n.xy * .006);
        vec3 a = durch * vec3(.78, .94, 1.05) * 1.2 + vec3(.030, .075, .115) + vec3(.45, .68, .86) * (.80 * pow(1. - n.z, 1.7) + .85 * innen.b * (.55 + .9 * clamp(dot(innen.rg * 2. - 1., vec2(-.6, -.8)), -.4, 1.))) + spiegel * f * 1.2;
        a += vec3(.75, .90, 1.) * smoothstep(2.6, 0., d) * .55;
        a *= 1. - .55 * smoothstep(uHaube * .55, 0., d) * smoothstep(.2, .8, -g.y) * smoothstep(.3, 3., uHaube);
        // Wasser: wirkt wie eine Linse, das Draußen steht darin auf dem Kopf. Oben links ein harter Glanz, unten rechts sammelt sich das Licht.
        float ober = max(dot(n.xy, vec2(-.55, -.83)), 0.), unter = max(dot(n.xy, vec2(.45, .89)), 0.);
        vec3 b = hinten(p - vec2(0., wo.y * uKachel[0].w * 1.1) - n.xy * 70.) * mix(1.62, .50, smoothstep(.45, 1., t)) + vec3(.05, .035, .045) + spiegel * (f * .9 + .06) + hinten(p + n.xy * uRund * 3.) * unter * .8;
        b += vec3(1.3, 1.2, 1.1) * smoothstep(.62, .80, ober) * smoothstep(.97, .86, ober) * .9;
        // Glas: ein Licht darin, unten am hellsten, wo der Regler steht. Die Kante ist dick und satt wie Bernstein.
        float kern = smoothstep(.02, .80, d / uRund), hoch = smoothstep(-1., .8, wo.y);
        vec3 h = mix(vec3(.80, .085, .010), mix(vec3(1.45, .56, .20), vec3(1.80, 1.12, .66), hoch), kern * (.80 + .20 * hoch));
        h += durch * .22 * (1. - .6 * kern) + vec3(1.5, .55, .12) * smoothstep(.55, .95, unter) * smoothstep(0., 5., d) * .50 + vec3(1.5, .52, .13) * smoothstep(3.2, .4, d) * .75;
        h += vec3(2.1, 1.75, 1.35) * smoothstep(.62, .80, ober) * smoothstep(.98, .87, ober) * .66 + spiegel * (f * .30 + .02);
        vec3 stoff = a * eis + b * nass + h * warm;
        c = mix(c, stoff, maske);
      }
      // Schneehauben liegen auf allem, was nach oben zeigt
      if (uHaube > .3) {
        vec2 g2, w2; float hoch = uHaube * clamp(.10 + 1.7 * N(vec2(p.x / 640., .31)).r - .25, .12, 1.4), unten = wort(p + vec2(0., hoch), g2, w2);
        float haube = smoothstep(-.8, .8, min(unten, 1.2 - d)), tief = clamp(unten / max(hoch, 1.), 0., 1.);
        float hell = clamp(.50 + .55 * dot(g2 * (1. - tief), vec2(-.45, -.80)) + .30 * (1. - smoothstep(.0, 1., tief)) - .30 * smoothstep(3., -3., -d - 1.) * tief, 0., 1.);
        c = mix(c, mix(vec3(.30, .47, .68), vec3(.94, 1.04, 1.12), hell), haube);
      }
    }
    regler(c, p);

    c *= (1. - mix(.36, .60, uW) * smoothstep(.42, 1.10, length((uv - .5) * vec2(1.25, 1.1)))) * (1. - mix(.60, .30, uW) * smoothstep(130., 20., p.y));
    c = max(mix(vec3(dot(c, vec3(.3, .59, .11))), c, 1.08), 0.);
    c = (c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14);
    farbe = vec4(pow(clamp(c, 0., 1.), vec3(.4545)) + (fract(sin(dot(gl_FragCoord.xy, vec2(12.99, 78.23))) * 43758.5) - .5) / 128., 1.);
  }`;

  LQ.vorab.push(...[FS_ABSTAND, FS_GLATT, FS_DRAUSSEN, FS_FENSTER].map((fs) => [LQ.VS_FLAECHE, fs]));

  /* =====================================================================
     Die Szene
     ===================================================================== */
  LQ.teile.Heizung = function () {
    const akt = $('#idee-heizung');
    const ort = $('.idee', akt);
    const leinwand = $('.luft', ort);
    const laut = $('.laut', ort);
    const name = $('.h-name b', ort);
    const knopf = $('.regler', ort);
    const regler = $('#temperatur');
    const grad = $('.grad', ort);
    const KALT = [...'Brrr.'], WARM = [...'Ahhh.'];
    const ruhig = LQ.ruhig.matches, nurFinger = matchMedia('(hover: none) and (pointer: coarse)').matches;
    let T = 8, ziel = 8, pHand = -1, vonHand = 8, p = 0; // pHand: bei welcher Scrolltiefe zuletzt jemand am Regler war
    let maxName = 151, minName = 25, B = 0, H = 0, HL = 0, ganz = 0, vorher = '', faul = true, gemalt = 0;
    let wortbox = null, wachs = 0, haelt = 0;
    let werk = null, bild = null, prog = null, eisFormat = '', brich = () => {}, uhr = 0;
    const t = {};

    /* ---- Regler ---- */
    // Die Maus kann ihn drehen. Er bleibt, wo man ihn hinstellt, und wer schon bei Ahhh. ist, kann direkt weiterscrollen.
    // Der Finger scrollt nur: runter wird es heiß, hoch wieder kalt. Bei reduzierter Bewegung ändert Scrollen nichts, dann darf auch er drehen.
    const strecke = LQ.abkuerzen(akt, () => { pHand = -1; });
    regler.addEventListener('input', () => { pHand = p; vonHand = ziel = +regler.value; });
    regler.addEventListener('change', () => { if (vonHand >= 23.5) strecke.los(); });
    const WEIT = 66 * Math.PI / 180; // so weit dreht er nach links und rechts
    let dreht = false;
    const stelle = (e) => {
      const r = knopf.getBoundingClientRect(), R = r.width / 2;
      const w = Math.atan2(e.clientX - r.left - R, R - (e.clientY - r.top));
      regler.value = klemme(16 + (w / WEIT) * 8, 8, 24);
      regler.dispatchEvent(new Event('input', { bubbles: true }));
    };
    knopf.addEventListener('pointerdown', (e) => {
      const r = knopf.getBoundingClientRect(), R = r.width / 2;
      if (e.button || (e.pointerType === 'touch' && !ruhig) || Math.hypot(e.clientX - r.left - R, e.clientY - r.top - R) > R * 1.08) return;
      dreht = true;
      knopf.setPointerCapture(e.pointerId);
      knopf.classList.add('dreht');
      stelle(e);
    });
    knopf.addEventListener('pointermove', (e) => { if (dreht) stelle(e); });
    for (const was of ['pointerup', 'pointercancel']) knopf.addEventListener(was, () => {
      if (!dreht) return;
      dreht = false;
      knopf.classList.remove('dreht');
      regler.dispatchEvent(new Event('change', { bubbles: true }));
    });

    /* ---- Hand auf der Scheibe: taut kurz an, friert wieder zu ---- */
    const NETZ = 72;
    let netzH = 72, waerme = new Float32Array(NETZ * NETZ), glueht = false;
    ort.addEventListener('pointermove', (e) => {
      if (!HL || dreht) return;
      const r = leinwand.getBoundingClientRect(), x = ((e.clientX - r.left) / B) * NETZ, y = ((e.clientY - r.top) / HL) * netzH, weit = NETZ * klemme(70 / B, 0.045, 0.14);
      for (let j = Math.max(0, Math.floor(y - weit * 2)); j < Math.min(netzH, y + weit * 2); j++) for (let i = Math.max(0, Math.floor(x - weit * 2)); i < Math.min(NETZ, x + weit * 2); i++) {
        const d = ((i + 0.5 - x) ** 2 + (j + 0.5 - y) ** 2) / (weit * weit);
        waerme[j * NETZ + i] = Math.min(1, waerme[j * NETZ + i] + 0.22 * Math.exp(-d * 1.6));
      }
      glueht = true;
    });
    const netzBild = () => { const d = new Uint8Array(waerme.length); for (let i = 0; i < d.length; i++) d[i] = 255 * waerme[i]; t.tWarm = werk.bild('R8', NETZ, netzH, d, { alt: t.tWarm }); };

    /* ---- Maße ---- */
    function passe() {
      if (!laut.clientWidth) return;
      B = ort.clientWidth; H = ort.clientHeight;
      ganz = parseFloat(getComputedStyle(ort).getPropertyValue('--tief')) > 1 ? 1 : 0;
      const probe = document.createElement('span');
      probe.className = 'probe';
      ort.append(probe);
      // Der Name taut mit auf: warm füllt er die Breite, lange Namen stehen in zwei Zeilen
      const w = laut.clientWidth, satz = LQ.betrieb || 'Ihr Betrieb';
      const setze = (zeilen, soll) => {
        let r;
        for (const b of [151, 136, 122, 108, 96, 84, 72, 62, 52]) {
          probe.style.fontVariationSettings = `"wght" 1000, "wdth" ${b}`;
          const breit = Math.max(...zeilen.map((s) => { probe.textContent = s.toUpperCase(); return probe.getBoundingClientRect().width; }));
          r = { zeilen, b, fs: Math.min(soll, (w * 0.985 / breit) * 100) };
          if (r.fs >= soll * 0.92) break;
        }
        return r;
      };
      const soll = klemme(H * 0.1, 40, 104);
      const zwei = LQ.inZeilen(satz);
      let n = setze([satz], soll);
      if (n.b < 84 && zwei.length > 1) n = setze(zwei, soll * 0.8);
      maxName = n.b;
      minName = Math.min(n.b, misch(72, 25, klemme((n.fs - 18) / 28))); // klein gesetzte Namen frieren weniger zusammen, sonst sind sie nicht zu lesen
      name.replaceChildren(...n.zeilen.flatMap((s, i) => (i ? [document.createElement('br'), s] : [s])));
      name.parentNode.classList.toggle('zwei', n.zeilen.length > 1);
      name.parentNode.style.fontSize = n.fs.toFixed(1) + 'px';
      probe.remove();
      // Das Wort: warm füllt es den Platz zwischen Name und Regler, dafür wird es auch in die Höhe gezogen
      const h = laut.clientHeight, eng = -0.012;
      const lang = (b, g = 1000, zeichen = WARM) => zeichen.reduce((s, z) => s + breiteVon(z, g, b) + eng, -eng);
      let b = 151, fs = 100;
      for (b of [151, 136, 122, 108, 96, 84]) { fs = (w * 0.97) / lang(b); if (fs * 0.711 >= h * 0.5) break; }
      fs = Math.min(fs, h * 1.05);
      const kap = Math.min(fs * 0.711 * 2.5, h * 0.86), hoch = kap / 0.711;
      wortbox = { max: b, fs, hoch, kap, eng: eng * fs, x: laut.offsetLeft + w / 2, y: laut.offsetTop + (h + kap) / 2, breit: w };
      laut.style.cssText = `font-size: ${fs.toFixed(1)}px; --breit: ${b}`;
      vorher = '';
      HL = leinwand.clientHeight;
      netzH = Math.max(8, Math.round((NETZ * HL) / B));
      if (waerme.length !== NETZ * netzH) waerme = new Float32Array(NETZ * netzH);
      if (werk) { bild.groesse(); netzBild(); stand = ''; }
      faul = false;
      gemalt = 0;
    }
    // Eisblumen passend zum Format. Nicht bei jedem Schritt, wenn jemand das Fenster zieht.
    function vereise() {
      const format = B + 'x' + HL;
      if (!werk || !B || eisFormat === format) return;
      eisFormat = format;
      brich();
      const dichte = Math.min(klemme(window.devicePixelRatio || 1, 1.5, B < 760 ? 2 : 1.5), Math.sqrt(4.5e6 / (B * HL))); // auf sehr großen Bildschirmen etwas gröber, sonst wird das Bild riesig
      brich = nebenher(eisblumen(B, HL, dichte), (e) => { t.tEis = werk.bild('RGBA8', e.bw, e.bh, e.bild, { stufen: true, alt: t.tEis }); haelt = 1; if (ruhig) wachs = 1.1; else if (!wachs) wachs = performance.now() / 1000 - gemalt < 0.5 ? 0 : 0.34; }); // halb gewachsen, wenn man ankommt, von Anfang an, wenn schon jemand zusieht
    }

    /* ---- Buchstaben: Umrisse neu, sobald sich Dicke, Breite oder Zeichen ändern ---- */
    const punkte = new Float32Array(128 * 10 * 4), zahl = new Float32Array(10), kachel = new Float32Array(20), platz = new Float32Array(20), mischung = new Float32Array(5);
    const lage = new Float32Array(20), sitz = [];
    let stand = '';
    function forme(w) {
      const { max, fs, hoch, kap, eng } = wortbox, rand = klemme(kap * 0.2, 26, 60);
      const neu = w.toFixed(3);
      if (neu === stand) return;
      stand = neu;
      punkte.fill(0);
      let x = 0;
      for (let i = 0; i < 5; i++) {
        const lokal = klemme((w - 0.03 * i) / 0.88), g = misch(400, 1000, stufe(lokal, 0.1, 0.9)), b = misch(46, max, stufe(lokal, 0.18, 0.96));
        const m = (mischung[i] = stufe(w, 0.40 + 0.025 * i, 0.56 + 0.025 * i));
        const kalt = form(KALT[i], g, b), warm = form(WARM[i], g, b);
        zahl[i * 2] = m < 1 ? stuecke(KALT[i], kalt, fs, hoch, punkte, i * 2 * 512) : 0;
        zahl[i * 2 + 1] = m > 0 ? stuecke(WARM[i], warm, fs, hoch, punkte, (i * 2 + 1) * 512) : 0;
        const breit = (misch(kalt[0], warm[0], m) / 2048) * fs;
        sitz[i] = { x, breit, rand };
        kachel.set([breit + 2 * rand, kap * 1.03 + 2 * rand, rand, kap * 1.03 + rand], i * 4);
        x += breit + eng;
      }
      sitz.lang = x - eng;
      gl.activeTexture(gl.TEXTURE0 + 15);
      gl.bindTexture(gl.TEXTURE_2D, t.tStuecke);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 128, 10, gl.RGBA, gl.FLOAT, punkte);
      const [kw, kh] = [KACHEL[0] * 5, KACHEL[1]];
      werk.binde(prog.abstand, { tStuecke: t.tStuecke });
      for (const [n, v, k] of [['uKachel', kachel, 4], ['uZahl', zahl, 1], ['uMisch', mischung, 1]]) gl[`uniform${k}fv`](prog.abstand.u[n], v);
      werk.inBild(t.tRoh, kw, kh, werk.flaeche);
      werk.binde(prog.glatt, { tRoh: t.tRoh });
      gl.uniform4fv(prog.glatt.u.uKachel, kachel);
      werk.inBild(t.tBuch, kw, kh, werk.flaeche);
    }

    let gl = null;
    LQ.wenn('webdesign', () => {
      document.fonts.load('1000 100px Dehnung', 'BrAh.').then(() => { faul = true; }, () => {});
      werk = LQ.werk();
      if (!werk) { ort.classList.add('ohne-gl'); passe(); return; } // ohne 3D wechseln Schrift und Farbe
      gl = werk.gl;
      const fein = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float') ? 'RGBA16F' : 'RGBA8';
      bild = werk.leinwand(leinwand, 1.5);
      prog = { abstand: werk.programm(FS_ABSTAND), glatt: werk.programm(FS_GLATT), draussen: werk.programm(FS_DRAUSSEN), fenster: werk.programm(FS_FENSTER) };
      t.tR = werk.rauschen();
      t.tStuecke = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t.tStuecke);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, 128, 10, 0, gl.RGBA, gl.FLOAT, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      t.tRoh = werk.bild(fein, KACHEL[0] * 5, KACHEL[1]);
      t.tBuch = werk.bild(fein, KACHEL[0] * 5, KACHEL[1]);
      t.tEis = werk.bild('RGBA8', 1, 1, new Uint8Array([128, 128, 0, 255]));
      zahlen();
      passe();
      vereise();
    });
    // Beschriftung der Skala
    function zahlen() {
      const c = LQ.leinwand(5 * 180, 100), g = c.getContext('2d');
      g.fillRect(0, 0, 900, 100);
      g.fillStyle = '#fff';
      g.font = '600 86px Dehnung, sans-serif';
      g.textAlign = 'center';
      [8, 12, 16, 20, 24].forEach((z, i) => g.fillText(z, i * 180 + 90, 81));
      t.tZahlen = werk.bild('RGBA8', 0, 0, c, { stufen: true, alt: t.tZahlen });
    }
    document.addEventListener('betrieb', () => { faul = true; });

    const zittern = Array.from({ length: 5 }, (_, i) => ({ a: i * 1.7, b: i * 2.9 + 1 }));
    LQ.akt(akt, (tiefe, dt, zeit) => {
      p = tiefe;
      if (faul || B !== ort.clientWidth || H !== ort.clientHeight || (bild && bild.guete !== LQ.guete)) { passe(); if (werk) zahlen(); clearTimeout(uhr); uhr = setTimeout(vereise, 150); }
      if (!wortbox) return;
      if (pHand < 0) { ziel = misch(8, 24, stufe(p, 0.1, 0.86)); regler.value = ziel; }
      else if (!strecke.kurz) { // Von der eingestellten Temperatur aus wärmt das Scrollen nur noch weiter, es springt nie zurück
        const neu = misch(vonHand, 24, stufe(p, pHand + 0.02, Math.max(0.86, pHand + 0.12)));
        if (Math.abs(neu - ziel) > 0.01) { ziel = neu; regler.value = ziel; }
      }
      T += (ziel - T) * (1 - Math.exp(-dt * 5));
      if (Math.abs(ziel - T) < 0.004) T = ziel;
      const w = klemme((T - 8) / 15);
      const text = Math.round(T) + '°';
      if (text !== vorher) { if (dreht && LQ.klang) LQ.klang.raste(0.85 + 0.35 * w); grad.textContent = text; vorher = text; ort.classList.toggle('lau', w > 0.26); ort.classList.toggle('warm', w > 0.55); }
      ort.style.setProperty('--w', w.toFixed(3));

      // Kalt: schmal, dünn, zittert, und zwar in Schüben. Warm: breit, satt, atmet.
      const frost = ruhig ? 0 : 1 - stufe(w, 0.1, 0.42), schub = 0.25 + 0.75 * stufe(Math.sin(zeit * 1.9) + 0.7 * Math.sin(zeit * 0.83 + 1), 0.1, 1.1);
      const beben = (a, b) => Math.sin(zeit * 71 + a * 9) * 0.6 + Math.sin(zeit * 97 + b * 7) * 0.4;
      name.style.fontVariationSettings = `"wght" ${misch(260, 1000, stufe(w, 0.12, 0.9)).toFixed(0)}, "wdth" ${misch(minName, maxName, stufe(w, 0.2, 0.96)).toFixed(1)}`;
      name.style.transform = frost ? `translate(${(beben(3, 8) * 0.014 * frost * schub).toFixed(4)}em, ${(beben(6, 2) * 0.01 * frost * schub).toFixed(4)}em)` : '';
      if (!werk) return;
      if (haelt) wachs = Math.min(1.1, wachs + dt * 0.3);
      // Am Handy reichen 60 Bilder je Sekunde, und 30, solange es nur schneit. Das spart Akku.
      if (B < 760 && zeit > gemalt && zeit - gemalt < (T === ziel && !glueht && wachs > 1 ? 0.03 : 0.013)) return;
      gemalt = zeit;

      forme(w);
      const { fs, kap } = wortbox, links = wortbox.x - sitz.lang / 2;
      for (let i = 0; i < 5; i++) {
        const s = sitz[i], atem = ruhig ? 0 : Math.sin(zeit * 1.25 - i * 0.55) * stufe(w, 0.7, 1), z = zittern[i];
        const bw = kachel[i * 4] * (1 + atem * 0.02), bh = kachel[i * 4 + 1] * (1 + atem * 0.014);
        platz.set([links + s.x - s.rand - (bw - kachel[i * 4]) / 2, wortbox.y - kachel[i * 4 + 3] - (bh - kachel[i * 4 + 1]), bw, bh], i * 4);
        const winkel = beben(z.b, z.a) * 0.012 * frost * schub;
        lage.set([beben(z.a, z.b) * fs * 0.0075 * frost * schub, beben(z.b + 4, z.a) * fs * 0.005 * frost * schub, Math.sin(winkel), Math.cos(winkel)], i * 4);
      }
      if (glueht) {
        let summe = 0;
        const ab = Math.exp(-dt * 0.55);
        for (let i = 0; i < waerme.length; i++) summe += waerme[i] *= ab;
        if (summe < 0.4) { waerme.fill(0); glueht = false; }
        netzBild();
      }

      const o = leinwand.getBoundingClientRect(), k = knopf.getBoundingClientRect(), R = k.width / 2;
      const sonne = [k.left - o.left + R, k.top - o.top + R, R];
      const dw = Math.max(2, Math.round(bild.w / 3)), dh = Math.max(2, Math.round(bild.h / 3));
      if (t.gross !== dw + 'x' + dh) { t.gross = dw + 'x' + dh; t.tHinten = werk.bild('RGBA8', dw, dh, null, { alt: t.tHinten }); }
      werk.binde(prog.draussen, { tR: t.tR });
      werk.setze(prog.draussen, { uG: [B, HL], uZeit: zeit % 3600, uW: w, uRegler: sonne, uWort: [wortbox.x, wortbox.y - kap / 2, sitz.lang * 0.62, kap * 0.8] });
      werk.inBild(t.tHinten, dw, dh, werk.flaeche);

      bild.beginne();
      const f = prog.fenster;
      werk.binde(f, { tR: t.tR, tHinten: t.tHinten, tEis: t.tEis, tBuch: t.tBuch, tWarm: t.tWarm, tZahlen: t.tZahlen });
      werk.setze(f, {
        uG: [B, HL], uZeit: zeit % 3600, uW: w, uWachs: wachs, uTau: misch(-0.08, 1.35, stufe(w, 0.04, 0.72) * 0.35 + klemme((w - 0.04) / 0.68) * 0.65),
        uRund: misch(klemme(kap * 0.05, 7, 17), klemme(kap * 0.115, 14, 40), stufe(w, 0.2, 0.9)), uRand: sitz[0].rand, uHaube: kap * 0.055 * (1 - stufe(w, 0.03, 0.26)),
        uRegler: sonne, uGrad: T, uGanz: ganz, uGlimm: ruhig || nurFinger ? 0.5 : (0.55 + 0.45 * Math.sin(zeit * 2.6)) * (dreht ? 1.4 : pHand < 0 ? 1 : 0.35),
      });
      gl.uniform4fv(f.u.uKachel, platz);
      gl.uniform4fv(f.u.uLage, lage);
      werk.flaeche();
      bild.zeige();
    });
  };
})();

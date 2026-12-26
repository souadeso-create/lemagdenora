/**
 * Le salon d'ongles.
 *
 * ── Ce que le jeu demande ──
 *
 * Rien. Pas d'image à téléverser, pas de fichier à recadrer : la main
 * est un dessin du gabarit, les vernis sont des couleurs et les motifs
 * sont tracés ici. C'est ce qui permet de poser ce jeu en une ligne
 * dans la base, et ce qui fait qu'il ne peut pas se casser le jour où
 * l'on déplace un dossier d'images.
 *
 * ── Les couches ──
 *
 * Un ongle ne porte pas UN motif : il en porte une pile. On pose un
 * dégradé, puis des étoiles dessus, puis des brillants par-dessus
 * encore. Reposer le même motif sur le même ongle l'enlève — c'est le
 * geste qu'on essaie d'instinct quand on veut défaire.
 *
 * La couleur du motif est celle du vernis choisi à ce moment-là, et non
 * une couleur devinée : c'est ce qui permet des étoiles dorées sur un
 * fond nuit. Quand aucune couleur n'est choisie, on prend le contraire
 * du fond, pour qu'un motif ne disparaisse jamais dans sa propre
 * teinte.
 *
 * ── Aucune consigne écrite ──
 *
 * Rien n'explique le jeu : on touche, on voit, on comprend. Ce qui doit
 * être dit l'est aux lecteurs d'écran seulement, dans une zone qu'on
 * n'affiche pas.
 *
 * ── Ce qui est gardé ──
 *
 * La main peinte tient dans le navigateur, chez celle qui joue. Rien ne
 * part au serveur : la maison n'a pas à savoir quelle couleur on aime.
 */
(function () {
  'use strict';

  var racine = document.querySelector('[data-ongles]');
  if (!racine) return;

  var MEMOIRE = 'nora.ongles.2';
  var COMBIEN = 5;
  var SVG = 'http://www.w3.org/2000/svg';

  /* ---------- Les vernis ----------
     Le rose de la maison ouvre la boîte, et les autres tournent autour.
     Les deux derniers ne sont pas des couleurs : l'or et l'argent se
     dessinent, et « sans vernis » est une absence — on doit pouvoir
     revenir à l'ongle nu sans tout effacer. */
  var VERNIS = [
    { cle: 'rose', nom: 'Rose', couleur: '#e4577f' },
    { cle: 'framboise', nom: 'Framboise', couleur: '#c23a63' },
    { cle: 'fuchsia', nom: 'Fuchsia', couleur: '#e5308f' },
    { cle: 'vermillon', nom: 'Vermillon', couleur: '#d1402a' },
    { cle: 'corail', nom: 'Corail', couleur: '#f2795c' },
    { cle: 'peche', nom: 'Pêche', couleur: '#f7b7a3' },
    { cle: 'abricot', nom: 'Abricot', couleur: '#f5b921' },
    { cle: 'or', nom: 'Or', couleur: '#d8a53a' },
    { cle: 'menthe', nom: 'Menthe', couleur: '#5fbf9b' },
    { cle: 'sapin', nom: 'Sapin', couleur: '#1f6b52' },
    { cle: 'lagon', nom: 'Lagon', couleur: '#2f9fb5' },
    { cle: 'ciel', nom: 'Ciel', couleur: '#a8d3e8' },
    { cle: 'nuit', nom: 'Nuit', couleur: '#2b2d63' },
    { cle: 'lilas', nom: 'Lilas', couleur: '#b79fd4' },
    { cle: 'prune', nom: 'Prune', couleur: '#7c3f7a' },
    { cle: 'encre', nom: 'Encre', couleur: '#14110e' },
    { cle: 'argent', nom: 'Argent', couleur: '#c9ccd2' },
    { cle: 'creme', nom: 'Crème', couleur: '#f7f5f2' },
    { cle: 'nu', nom: 'Sans vernis', couleur: '' },
  ];

  /* ---------- Les briques de dessin ---------- */
  function noeud(nom, attrs) {
    var e = document.createElementNS(SVG, nom);
    Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    return e;
  }
  function cercle(cx, cy, r, fill, op) {
    return noeud('circle', { cx: cx, cy: cy, r: r, fill: fill,
      'fill-opacity': op === undefined ? 1 : op });
  }
  function rect(x, y, l, h, fill, op) {
    return noeud('rect', { x: x, y: y, width: l, height: h, fill: fill,
      'fill-opacity': op === undefined ? 1 : op });
  }
  function forme(d, fill, op) {
    return noeud('path', { d: d, fill: fill, 'fill-opacity': op === undefined ? 1 : op });
  }
  function trait(d, stroke, large, op) {
    return noeud('path', { d: d, fill: 'none', stroke: stroke, 'stroke-width': large,
      'stroke-linecap': 'round', 'stroke-opacity': op === undefined ? 1 : op });
  }
  function ellipse(cx, cy, rx, ry, fill, rot, op) {
    var e = noeud('ellipse', { cx: cx, cy: cy, rx: rx, ry: ry, fill: fill,
      'fill-opacity': op === undefined ? 1 : op });
    if (rot) e.setAttribute('transform', 'rotate(' + rot + ' ' + cx + ' ' + cy + ')');
    return e;
  }
  function etoile(cx, cy, r, fill) {
    var pts = [];
    for (var i = 0; i < 10; i += 1) {
      var rayon = i % 2 ? r * 0.44 : r;
      var a = (Math.PI / 5) * i - Math.PI / 2;
      pts.push((cx + Math.cos(a) * rayon).toFixed(1) + ',' + (cy + Math.sin(a) * rayon).toFixed(1));
    }
    return noeud('polygon', { points: pts.join(' '), fill: fill });
  }
  function coeur(cx, cy, r, fill) {
    return forme('M ' + cx + ' ' + (cy + r * 0.9)
      + ' C ' + (cx - r * 1.5) + ' ' + (cy - r * 0.2)
      + ' ' + (cx - r * 0.55) + ' ' + (cy - r * 1.25)
      + ' ' + cx + ' ' + (cy - r * 0.35)
      + ' C ' + (cx + r * 0.55) + ' ' + (cy - r * 1.25)
      + ' ' + (cx + r * 1.5) + ' ' + (cy - r * 0.2)
      + ' ' + cx + ' ' + (cy + r * 0.9) + ' Z', fill);
  }
  function fleur(cx, cy, r, fill, coeurCouleur) {
    var out = [];
    for (var i = 0; i < 5; i += 1) {
      var a = (Math.PI * 2 / 5) * i - Math.PI / 2;
      out.push(ellipse(cx + Math.cos(a) * r * 0.62, cy + Math.sin(a) * r * 0.62,
        r * 0.42, r * 0.58, fill, (a * 180 / Math.PI) + 90));
    }
    out.push(cercle(cx, cy, r * 0.26, coeurCouleur));
    return out;
  }

  /* ---------- Les motifs ----------
     Chacun est dessiné dans un carré de cent sur cent, que l'on met
     ensuite à la taille et à la place du vrai ongle. Penser dans un
     carré fixe évite de refaire les mathématiques pour chacun des cinq,
     qui n'ont ni la même taille ni le même centre. */
  var MOTIFS = [
    { cle: 'degrade', nom: 'Dégradé', dessine: function (e) {
      var out = [];
      for (var i = 0; i < 10; i += 1) {
        out.push(rect(0, 100 - i * 10 - 10, 100, 11, e, 0.09 * (i + 1)));
      }
      return out;
    } },

    { cle: 'lunule', nom: 'Demi-lune', dessine: function (e) {
      return [forme('M 8 24 A 42 26 0 0 0 92 24 A 42 30 0 0 1 8 24 Z', e)];
    } },

    { cle: 'bout', nom: 'French', dessine: function () {
      return [forme('M 4 30 A 46 30 0 0 1 96 30 L 96 0 L 4 0 Z', '#ffffff')];
    } },

    { cle: 'boutColore', nom: 'Bout coloré', dessine: function (e) {
      return [forme('M 4 30 A 46 30 0 0 1 96 30 L 96 0 L 4 0 Z', e)];
    } },

    { cle: 'biais', nom: 'Biais', dessine: function (e) {
      return [forme('M 0 62 L 100 26 L 100 100 L 0 100 Z', e)];
    } },

    { cle: 'pois', nom: 'Pois', dessine: function (e) {
      return [[30, 28], [66, 40], [38, 62], [70, 74], [26, 86]]
        .map(function (p) { return cercle(p[0], p[1], 8, e); });
    } },

    { cle: 'confettis', nom: 'Confettis', dessine: function (e) {
      var out = [];
      [[26, 24, 18], [58, 32, -25], [36, 52, 40], [72, 58, 10], [30, 78, -35], [64, 84, 55]]
        .forEach(function (p) {
          out.push(noeud('rect', { x: p[0] - 4, y: p[1] - 9, width: 8, height: 18, rx: 4,
            fill: e, transform: 'rotate(' + p[2] + ' ' + p[0] + ' ' + p[1] + ')' }));
        });
      return out;
    } },

    { cle: 'rayures', nom: 'Rayures', dessine: function (e) {
      var out = [];
      for (var y = 18; y < 96; y += 16) out.push(rect(0, y, 100, 6, e));
      return out;
    } },

    { cle: 'fines', nom: 'Rayures fines', dessine: function (e) {
      var out = [];
      for (var x = 12; x < 96; x += 14) out.push(rect(x, 0, 4, 100, e));
      return out;
    } },

    { cle: 'damier', nom: 'Damier', dessine: function (e) {
      var out = [];
      for (var l = 0; l < 5; l += 1) {
        for (var c = 0; c < 5; c += 1) {
          if ((l + c) % 2) out.push(rect(c * 20, l * 20, 20, 20, e));
        }
      }
      return out;
    } },

    { cle: 'vagues', nom: 'Vagues', dessine: function (e) {
      var out = [];
      for (var y = 24; y < 100; y += 22) {
        out.push(trait('M 0 ' + y + ' Q 25 ' + (y - 12) + ' 50 ' + y
          + ' T 100 ' + y, e, 6));
      }
      return out;
    } },

    { cle: 'zebre', nom: 'Zébré', dessine: function (e) {
      return [
        forme('M 0 10 Q 30 22 20 40 Q 12 54 0 52 Z', e),
        forme('M 100 22 Q 66 32 74 52 Q 80 68 100 66 Z', e),
        forme('M 0 70 Q 34 78 26 96 L 0 96 Z', e),
        forme('M 100 86 Q 74 90 70 100 L 100 100 Z', e),
      ];
    } },

    { cle: 'leopard', nom: 'Léopard', dessine: function (e) {
      var out = [];
      [[26, 26, 12], [62, 34, -18], [40, 58, 24], [76, 66, 8], [24, 80, -12], [60, 90, 30]]
        .forEach(function (p) {
          out.push(ellipse(p[0], p[1], 11, 8, e, p[2], 0.85));
          out.push(ellipse(p[0], p[1], 6, 4, '#14110e', p[2], 0.5));
        });
      return out;
    } },

    { cle: 'marbre', nom: 'Marbre', dessine: function (e) {
      return [
        trait('M 0 30 Q 26 18 44 34 T 100 26', e, 3, 0.8),
        trait('M 0 58 Q 30 46 48 62 T 100 54', e, 2, 0.7),
        trait('M 12 84 Q 40 74 58 88 T 100 82', e, 2.5, 0.6),
        trait('M 30 20 Q 38 46 26 70', e, 1.6, 0.5),
      ];
    } },

    { cle: 'spirale', nom: 'Spirale', dessine: function (e) {
      return [trait('M 50 50 m 0 -4 a 4 4 0 1 1 -4 4 a 9 9 0 1 0 9 -9 '
        + 'a 15 15 0 1 1 -15 15 a 22 22 0 1 0 22 -22 a 29 29 0 1 1 -29 29', e, 4)];
    } },

    { cle: 'etoiles', nom: 'Étoiles', dessine: function (e) {
      return [etoile(50, 34, 13, e), etoile(30, 66, 9, e), etoile(70, 74, 8, e)];
    } },

    { cle: 'coeurs', nom: 'Cœurs', dessine: function (e) {
      return [coeur(50, 40, 15, e), coeur(52, 74, 10, e)];
    } },

    { cle: 'fleurs', nom: 'Fleurs', dessine: function (e) {
      return fleur(48, 38, 20, e, '#ffffff').concat(fleur(66, 74, 13, e, '#ffffff'));
    } },

    { cle: 'brillants', nom: 'Brillants', dessine: function (e) {
      var out = [];
      [[34, 30, 5], [58, 44, 4], [44, 60, 6], [66, 76, 4], [28, 80, 3]].forEach(function (p) {
        out.push(cercle(p[0], p[1], p[2] * 1.9, e, 0.3));
        out.push(cercle(p[0], p[1], p[2], '#ffffff', 0.92));
      });
      return out;
    } },

    { cle: 'paillettes', nom: 'Paillettes', dessine: function (e) {
      var out = [];
      var pts = [[20, 18], [44, 24], [68, 16], [30, 40], [56, 46], [80, 38],
                 [22, 62], [48, 68], [72, 60], [34, 86], [62, 90], [86, 78]];
      pts.forEach(function (p, i) {
        out.push(noeud('rect', { x: p[0] - 3, y: p[1] - 3, width: 6, height: 6,
          fill: e, 'fill-opacity': 0.55 + (i % 3) * 0.15,
          transform: 'rotate(45 ' + p[0] + ' ' + p[1] + ')' }));
      });
      return out;
    } },

    { cle: 'cerne', nom: 'Cerné', dessine: function (e) {
      return [noeud('ellipse', { cx: 50, cy: 50, rx: 46, ry: 47, fill: 'none',
        stroke: e, 'stroke-width': 7 })];
    } },

    { cle: 'goutte', nom: 'Coulure', dessine: function (e) {
      return [forme('M 0 0 L 100 0 L 100 30 Q 88 52 80 30 Q 70 66 60 34 '
        + 'Q 48 58 40 30 Q 28 70 20 32 Q 10 50 0 30 Z', e)];
    } },
  ];

  function teinteDe(cle) {
    for (var k = 0; k < VERNIS.length; k += 1) if (VERNIS[k].cle === cle) return VERNIS[k];
    return VERNIS[VERNIS.length - 1];
  }
  function motifDe(cle) {
    for (var k = 0; k < MOTIFS.length; k += 1) if (MOTIFS[k].cle === cle) return MOTIFS[k];
    return null;
  }

  /**
   * L'encre d'un motif quand aucune couleur n'est choisie.
   *
   * On pèse la couleur du fond comme l'œil la pèse — le vert bien plus
   * que le bleu — et l'on prend le contraire, pour qu'un motif ne
   * disparaisse jamais dans sa propre teinte.
   */
  function encreSur(couleur) {
    if (!couleur) return '#14110e';
    var r = parseInt(couleur.substr(1, 2), 16);
    var v = parseInt(couleur.substr(3, 2), 16);
    var b = parseInt(couleur.substr(5, 2), 16);
    return (0.2126 * r + 0.7152 * v + 0.0722 * b) < 150 ? '#ffffff' : '#14110e';
  }

  /* ---------- L'état ----------
     Un ongle : son vernis, et une PILE de couches. Chaque couche garde
     sa propre encre, choisie au moment où on l'a posée : c'est ce qui
     permet des étoiles dorées et des pois blancs sur le même ongle. */
  var ongles = [];
  for (var i = 0; i < COMBIEN; i += 1) ongles.push({ vernis: 'nu', couches: [] });

  var vernisChoisi = 'rose';
  var motifChoisi = '';

  function lire() {
    try {
      var v = JSON.parse(window.localStorage.getItem(MEMOIRE));
      if (v && Array.isArray(v.ongles) && v.ongles.length === COMBIEN) {
        ongles = v.ongles.map(function (o) {
          return { vernis: o.vernis || 'nu', couches: Array.isArray(o.couches) ? o.couches : [] };
        });
      }
    } catch (e) { /* une mémoire illisible ne doit pas empêcher de jouer */ }
  }
  function garder() {
    try { window.localStorage.setItem(MEMOIRE, JSON.stringify({ ongles: ongles })); }
    catch (e) { /* tant pis */ }
  }

  /* ---------- Le rendu ---------- */
  var zoneMotifs = racine.querySelector('[data-motifs]');
  var dit = racine.querySelector('[data-dit]');

  /* Les boîtes des cinq ongles, lues sur le dessin : le script n'a pas
     à répéter des chiffres que le gabarit porte déjà. */
  var boites = [];
  Array.prototype.forEach.call(racine.querySelectorAll('.on-ongle'), function (el) {
    boites.push({
      el: el,
      cx: parseFloat(el.getAttribute('cx')),
      cy: parseFloat(el.getAttribute('cy')),
      rx: parseFloat(el.getAttribute('rx')),
      ry: parseFloat(el.getAttribute('ry')),
      tourne: el.getAttribute('transform') || '',
    });
  });

  function peindre() {
    while (zoneMotifs.firstChild) zoneMotifs.removeChild(zoneMotifs.firstChild);

    boites.forEach(function (b, n) {
      var etat = ongles[n];
      var v = teinteDe(etat.vernis);
      b.el.setAttribute('fill', v.couleur || '#f2e6e0');
      b.el.setAttribute('fill-opacity', v.couleur ? 1 : 0.85);
      if (!etat.couches.length) return;

      /* Chaque couche est dessinée dans le carré de cent, amenée sur
         l'ongle, puis découpée à sa forme : sans le découpage, un pois
         déborderait sur la peau. */
      var g = noeud('g', { 'clip-path': 'url(#on-c' + (n + 1) + ')' });
      var dedans = noeud('g', {
        transform: (b.tourne ? b.tourne + ' ' : '')
          + 'translate(' + (b.cx - b.rx) + ' ' + (b.cy - b.ry) + ') '
          + 'scale(' + (b.rx * 2 / 100) + ' ' + (b.ry * 2 / 100) + ')',
      });
      etat.couches.forEach(function (c) {
        var m = motifDe(c.motif);
        if (!m) return;
        m.dessine(c.encre || encreSur(v.couleur)).forEach(function (f) { dedans.appendChild(f); });
      });
      g.appendChild(dedans);
      zoneMotifs.appendChild(g);
    });

    garder();
  }

  /* Ce que l'on annonce n'est lu que par les lecteurs d'écran : la page
     ne porte aucune consigne. */
  function annoncer(t) { if (dit) dit.textContent = t; }

  /* ---------- Poser ---------- */
  function encreCourante(vernisDeLOngle) {
    var v = teinteDe(vernisChoisi);
    return v.couleur || encreSur(teinteDe(vernisDeLOngle).couleur);
  }

  function toucher(n) {
    var etat = ongles[n];

    /* Aucun motif choisi : on vernit. */
    if (!motifChoisi) {
      etat.vernis = vernisChoisi;
      peindre();
      annoncer(teinteDe(vernisChoisi).nom + ' sur l’ongle ' + (n + 1) + '.');
      return;
    }

    /* Le même motif déjà posé : on l'enlève. C'est le geste qu'on
       essaie d'instinct quand on veut défaire. */
    var deja = -1;
    for (var k = 0; k < etat.couches.length; k += 1) {
      if (etat.couches[k].motif === motifChoisi) { deja = k; break; }
    }
    if (deja >= 0) {
      etat.couches.splice(deja, 1);
      peindre();
      annoncer(motifDe(motifChoisi).nom + ' enlevé de l’ongle ' + (n + 1) + '.');
      return;
    }

    etat.couches.push({ motif: motifChoisi, encre: encreCourante(etat.vernis) });
    peindre();
    annoncer(motifDe(motifChoisi).nom + ' posé sur l’ongle ' + (n + 1)
      + ', ' + etat.couches.length + ' couche(s).');
  }

  boites.forEach(function (b, n) {
    b.el.setAttribute('tabindex', '0');
    b.el.setAttribute('role', 'button');
    b.el.setAttribute('aria-label', 'Ongle ' + (n + 1));
    b.el.addEventListener('click', function () { toucher(n); });
    b.el.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); toucher(n); }
    });
  });

  /* ---------- Les boutons ---------- */
  function marquerChoix(zone, cle) {
    Array.prototype.forEach.call(zone.children, function (b) {
      var estLui = b.dataset.cle === cle;
      b.classList.toggle('est-choisi', estLui);
      b.setAttribute('aria-pressed', estLui ? 'true' : 'false');
    });
  }

  var zoneTeintes = racine.querySelector('[data-teintes]');
  VERNIS.forEach(function (v) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'on-teinte' + (v.couleur ? '' : ' est-nu');
    b.dataset.cle = v.cle;
    b.title = v.nom;
    b.setAttribute('aria-label', v.nom);
    b.setAttribute('aria-pressed', 'false');
    if (v.couleur) b.style.background = v.couleur;
    b.addEventListener('click', function () {
      vernisChoisi = v.cle;
      marquerChoix(zoneTeintes, v.cle);
      annoncer(v.nom + ' choisi.');
    });
    zoneTeintes.appendChild(b);
  });

  var zoneChoixMotifs = racine.querySelector('[data-choix-motifs]');

  /* Un bouton « aucun » ouvre la rangée : sans lui, on ne pourrait plus
     revenir à la simple pose de vernis une fois un motif choisi. */
  var VIDE = { cle: '', nom: 'Vernis seul', dessine: function () { return []; } };
  [VIDE].concat(MOTIFS).forEach(function (m) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'on-motif';
    b.dataset.cle = m.cle;
    b.title = m.nom;
    b.setAttribute('aria-label', m.nom);
    b.setAttribute('aria-pressed', 'false');

    /* Chaque motif se montre sur un petit ongle : un nom seul ne dit
       pas ce qu'on va poser. */
    var apercu = noeud('svg', { viewBox: '0 0 100 100', class: 'on-motif-vue' });
    apercu.appendChild(noeud('rect', { x: 0, y: 0, width: 100, height: 100, rx: 34,
      fill: m.cle ? '#e4577f' : '#f2e6e0' }));
    m.dessine('#ffffff').forEach(function (f) { apercu.appendChild(f); });
    b.appendChild(apercu);

    b.addEventListener('click', function () {
      motifChoisi = m.cle;
      marquerChoix(zoneChoixMotifs, m.cle);
      annoncer(m.nom + ' choisi.');
    });
    zoneChoixMotifs.appendChild(b);
  });

  /* ---------- Tout d'un coup ---------- */
  racine.querySelector('[data-toutes]').addEventListener('click', function () {
    for (var n = 0; n < COMBIEN; n += 1) {
      if (!motifChoisi) { ongles[n].vernis = vernisChoisi; continue; }
      var etat = ongles[n];
      var deja = etat.couches.some(function (c) { return c.motif === motifChoisi; });
      if (!deja) etat.couches.push({ motif: motifChoisi, encre: encreCourante(etat.vernis) });
    }
    peindre();
    annoncer('Posé sur les cinq ongles.');
  });

  racine.querySelector('[data-hasard]').addEventListener('click', function () {
    var teintes = VERNIS.filter(function (v) { return v.couleur; });
    for (var n = 0; n < COMBIEN; n += 1) {
      var t = teintes[Math.floor(Math.random() * teintes.length)];
      var couches = [];
      /* Une à trois couches : une main au hasard doit ressembler à une
         main faite, pas à un gribouillis. */
      var combien = 1 + Math.floor(Math.random() * 3);
      for (var k = 0; k < combien; k += 1) {
        var m = MOTIFS[Math.floor(Math.random() * MOTIFS.length)];
        if (couches.some(function (c) { return c.motif === m.cle; })) continue;
        var e = teintes[Math.floor(Math.random() * teintes.length)];
        couches.push({ motif: m.cle, encre: e.couleur });
      }
      ongles[n] = { vernis: t.cle, couches: couches };
    }
    peindre();
    annoncer('Une main au hasard.');
  });

  racine.querySelector('[data-effacer]').addEventListener('click', function () {
    for (var n = 0; n < COMBIEN; n += 1) ongles[n] = { vernis: 'nu', couches: [] };
    peindre();
    annoncer('Tout est enlevé.');
  });

  /* ---------- Départ ---------- */
  lire();
  marquerChoix(zoneTeintes, vernisChoisi);
  marquerChoix(zoneChoixMotifs, motifChoisi);
  peindre();
})();

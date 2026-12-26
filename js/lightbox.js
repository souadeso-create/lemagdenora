/**
 * Agrandissement des mini-guides.
 * Superposition plein écran avec zoom à la molette ou aux boutons,
 * déplacement à la souris ou au doigt, fermeture par Échap.
 */
(function () {
  'use strict';

  var boite = document.querySelector('[data-lightbox]');
  if (!boite) return;

  var img = boite.querySelector('[data-lightbox-img]');
  var scene = boite.querySelector('[data-lightbox-scene]');
  var titre = boite.querySelector('[data-lightbox-titre]');
  var niveau = boite.querySelector('[data-lightbox-niveau]');
  var fichier = boite.querySelector('[data-lightbox-fichier]');

  var zoom = 1, x = 0, y = 0;
  var glisse = false, aGlisse = false, departX = 0, departY = 0, origineX = 0, origineY = 0;
  var MIN = 0.4, MAX = 5;
  var dernierDeclencheur = null;

  /** L'image déborde-t-elle de la scène ? Alors elle est déplaçable. */
  function deplacable() {
    if (zoom > 1.001) return true;
    var i = img.getBoundingClientRect(), r = scene.getBoundingClientRect();
    return i.width > r.width + 1 || i.height > r.height + 1;
  }

  function appliquer() {
    img.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + zoom + ')';
    if (niveau) niveau.textContent = Math.round(zoom * 100) + ' %';
    scene.classList.toggle('is-grabbable', deplacable());
  }

  function reglerZoom(valeur, cx, cy) {
    var precedent = zoom;
    zoom = Math.min(MAX, Math.max(MIN, valeur));
    if (cx !== undefined) {
      // On zoome autour du point visé
      var r = scene.getBoundingClientRect();
      var dx = cx - r.left - r.width / 2 - x;
      var dy = cy - r.top - r.height / 2 - y;
      x -= dx * (zoom / precedent - 1);
      y -= dy * (zoom / precedent - 1);
    }
    if (zoom <= 1) { x = 0; y = 0; }
    appliquer();
  }

  /** L'écran est-il trop étroit pour lire une page entière ? */
  function ecranEtroit() {
    return window.matchMedia('(max-width: 760px)').matches;
  }

  /**
   * Cale l'image en haut, au grossissement où le texte se lit.
   * Le transform place l'image par son centre : pour montrer le haut,
   * on la descend de la moitié de ce qu'elle a gagné en hauteur.
   */
  function ouvrirLisible() {
    var h = img.offsetHeight, l = img.offsetWidth;
    if (!h || !l) return;
    var r = scene.getBoundingClientRect();
    var vise = Math.min(MAX, Math.max(1, (r.width * 1.9) / l));
    zoom = vise;
    /* Une page se lit par sa marge gauche : c'est ce coin-la qu'on montre,
       pas le milieu, sinon le debut de chaque ligne tombe hors de l'ecran. */
    x = (l * zoom - r.width) / 2 + 8;
    if (x < 0) x = 0;
    y = (h * zoom - r.height) / 2 + 12;
    if (y < 0) y = 0;
    appliquer();
  }

  /* ── Feuilleter en plein écran ────────────────────────────────
   *
   * « On ne peut plus tourner la page en mode plein écran », le 26
   * décembre 2026. On ouvrait une planche, et pour voir la suivante
   * il fallait fermer, tourner, rouvrir.
   *
   * La visionneuse ne connaissait qu'une image. Elle connaît
   * maintenant la suite : toutes les planches de la page, dans
   * l'ordre où elles y sont posées. */
  var planches = [], rang = -1;

  function recenser(declencheur) {
    planches = [].slice.call(document.querySelectorAll('[data-zoom]'));
    rang = declencheur ? planches.indexOf(declencheur) : -1;
    majPage();
  }

  function majPage() {
    var p = boite.querySelector('[data-lightbox-page]');
    var prec = boite.querySelector('[data-lightbox-prec]');
    var suiv = boite.querySelector('[data-lightbox-suiv]');
    var seule = rang < 0 || planches.length < 2;
    if (p) {
      p.textContent = seule ? '' : (rang + 1) + ' / ' + planches.length;
      p.hidden = seule;
    }
    if (prec) { prec.hidden = seule; prec.disabled = rang <= 0; }
    if (suiv) { suiv.hidden = seule; suiv.disabled = rang >= planches.length - 1; }
  }

  /* Changer de planche sans refermer : on remet le zoom à plat, sinon
     la suivante s'ouvrirait cadrée sur le coin de la précédente. */
  function allerA(n) {
    if (n < 0 || n >= planches.length) return;
    rang = n;
    var el = planches[n];
    dernierDeclencheur = el;
    zoom = 1; x = 0; y = 0;
    img.src = el.dataset.zoom;
    img.alt = el.dataset.titre || '';
    if (titre) titre.textContent = el.dataset.titre || '';
    if (fichier) fichier.href = el.dataset.zoom;
    appliquer();
    majPage();
  }

  function ouvrir(src, texte, declencheur) {
    dernierDeclencheur = declencheur || null;
    recenser(declencheur);
    img.src = src;
    img.alt = texte || '';
    if (titre) titre.textContent = texte || '';
    if (fichier) fichier.href = src;
    zoom = 1; x = 0; y = 0;
    appliquer();
    boite.hidden = false;
    /* Au Mag, la planche s'ouvrait agrandie sur un petit écran, pour que
       son texte soit lisible tout de suite. Ici on la montre entière :
       « il faudrait pouvoir regarder le mini-guide en plein écran »,
       le 26 décembre 2026. Le bouton + est là pour approcher. */
    document.body.classList.add('lb-ouvert');
    /* Pas « fermer » : c est le nom de la fonction qui ferme la boite. */
    var boutonFermer = boite.querySelector('[data-lightbox-fermer]');
    if (boutonFermer) boutonFermer.focus();
  }

  function fermer() {
    /* On ressort là où l'on en était : si l'on a tourné trois pages en
       plein écran, la liseuse les a tournées aussi. L'ancre suffit —
       livre.js l'écoute et ouvre la bonne page. */
    if (rang >= 0 && dernierDeclencheur) {
      var page = dernierDeclencheur.closest && dernierDeclencheur.closest('[id^="page-"]');
      if (page && location.hash !== '#' + page.id) location.hash = '#' + page.id;
    }
    boite.hidden = true;
    document.body.classList.remove('lb-ouvert');
    img.src = '';
    if (dernierDeclencheur && dernierDeclencheur.focus) dernierDeclencheur.focus();
  }

  /* ---------- Ouverture ---------- */
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-zoom]');
    if (!el) return;
    e.preventDefault();
    ouvrir(el.dataset.zoom, el.dataset.titre || '', el);
  });

  /* ---------- Fermeture ---------- */
  boite.addEventListener('click', function (e) {
    if (aGlisse) { aGlisse = false; return; }   // fin de deplacement : on ne ferme pas
    if (e.target === boite || e.target === scene || e.target.closest('[data-lightbox-fermer]')) fermer();
  });
  document.addEventListener('keydown', function (e) {
    if (boite.hidden) return;
    if (e.key === 'Escape') fermer();
    if (e.key === '+' || e.key === '=') reglerZoom(zoom * 1.25);
    if (e.key === '-') reglerZoom(zoom / 1.25);
    if (e.key === '0') reglerZoom(1);
    if (e.key === 'ArrowRight') { e.preventDefault(); allerA(rang + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); allerA(rang - 1); }
  });

  /* ---------- Tourner la page ---------- */
  var bPrec = boite.querySelector('[data-lightbox-prec]');
  var bSuiv = boite.querySelector('[data-lightbox-suiv]');
  if (bPrec) bPrec.addEventListener('click', function (e) { e.stopPropagation(); allerA(rang - 1); });
  if (bSuiv) bSuiv.addEventListener('click', function (e) { e.stopPropagation(); allerA(rang + 1); });

  /* Le glissement du doigt, quand l'image n'est pas agrandie : à zoom
     plat il n'y a rien à déplacer, le geste sert donc à tourner. */
  var glisseDepart = null;
  scene.addEventListener('touchstart', function (e) {
    if (boite.hidden || deplacable() || e.touches.length !== 1) { glisseDepart = null; return; }
    glisseDepart = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  }, { passive: true });

  scene.addEventListener('touchend', function (e) {
    if (!glisseDepart) return;
    var t = e.changedTouches[0];
    var dx = t.clientX - glisseDepart.x, dy = t.clientY - glisseDepart.y;
    glisseDepart = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      allerA(rang + (dx < 0 ? 1 : -1));
    }
  }, { passive: true });

  /* ---------- Boutons ---------- */
  var plus = boite.querySelector('[data-lightbox-plus]');
  var moins = boite.querySelector('[data-lightbox-moins]');
  if (plus) plus.addEventListener('click', function () { reglerZoom(zoom * 1.25); });
  if (moins) moins.addEventListener('click', function () { reglerZoom(zoom / 1.25); });

  /* ---------- Molette ---------- */
  scene.addEventListener('wheel', function (e) {
    e.preventDefault();
    reglerZoom(zoom * (e.deltaY < 0 ? 1.12 : 1 / 1.12), e.clientX, e.clientY);
  }, { passive: false });

  /* ---------- Double clic : bascule ---------- */
  img.addEventListener('dblclick', function (e) {
    e.preventDefault();
    reglerZoom(zoom > 1.2 ? 1 : 2, e.clientX, e.clientY);
  });

  /* ---------- Déplacement au pointeur (souris, stylet, doigt) ---------- */
  scene.addEventListener('pointerdown', function (e) {
    if (e.button !== 0 || !deplacable()) return;
    glisse = true;
    aGlisse = false;
    origineX = e.clientX;
    origineY = e.clientY;
    departX = e.clientX - x;
    departY = e.clientY - y;
    scene.classList.add('is-grabbing');
    scene.setPointerCapture(e.pointerId);
    e.preventDefault();
  });

  scene.addEventListener('pointermove', function (e) {
    if (!glisse) return;
    if (!aGlisse && Math.hypot(e.clientX - origineX, e.clientY - origineY) > 4) aGlisse = true;
    x = e.clientX - departX;
    y = e.clientY - departY;
    appliquer();
    e.preventDefault();
  });

  function finGlissement(e) {
    if (!glisse) return;
    glisse = false;
    scene.classList.remove('is-grabbing');
    if (e && e.pointerId !== undefined && scene.hasPointerCapture(e.pointerId)) {
      scene.releasePointerCapture(e.pointerId);
    }
  }
  scene.addEventListener('pointerup', finGlissement);
  scene.addEventListener('pointercancel', finGlissement);
  window.addEventListener('blur', function () { finGlissement(); });

  /* ---------- Pincement à deux doigts ---------- */
  var ecart0 = 0, zoom0 = 1;
  scene.addEventListener('touchstart', function (e) {
    if (e.touches.length === 2) {
      glisse = false;
      scene.classList.remove('is-grabbing');
      ecart0 = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      zoom0 = zoom;
    }
  }, { passive: true });

  scene.addEventListener('touchmove', function (e) {
    if (e.touches.length === 2 && ecart0) {
      var d = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      var mx = (e.touches[0].clientX + e.touches[1].clientX) / 2;
      var my = (e.touches[0].clientY + e.touches[1].clientY) / 2;
      reglerZoom(zoom0 * (d / ecart0), mx, my);
      aGlisse = true;
      e.preventDefault();
    }
  }, { passive: false });

  scene.addEventListener('touchend', function (e) {
    if (e.touches.length < 2) ecart0 = 0;
  }, { passive: true });
})();

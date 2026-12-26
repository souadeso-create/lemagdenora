/**
 * La souris du Mag.
 *
 * ── Ce que c'est ──
 *
 * Un point net qui colle au curseur, et un anneau qui le suit avec un
 * temps de retard. Tous deux changent de couleur selon ce qu'ils
 * survolent, avec les trois couleurs du magazine : le rose de
 * l'enseigne au repos, le jaune des liens sur ce qui se clique, le
 * bleu océan de la maison sur une image.
 *
 * Demandé le 8 décembre 2026 : « met moi une souris stylé dans le
 * site ».
 *
 * ── Qui n'y a pas droit, et c'est voulu ──
 *
 *   le tactile          il n'y a pas de curseur sur un téléphone, et
 *                       c'est l'écran qui compte ici
 *   les petits écrans   même raison
 *   « moins d'animations »  le réglage du système est un choix de la
 *                       personne, pas une préférence à contourner
 *
 * ── Pourquoi le vrai curseur ne disparaît qu'une fois le script prêt ──
 *
 * C'est le script qui pose la classe `a-sa-souris` sur la page, et
 * c'est cette classe seule qui cache le curseur du système. S'il ne
 * tourne pas — une erreur, un navigateur ancien, un bloqueur —, la
 * classe n'est jamais posée et la souris reste celle de l'ordinateur.
 * On ne prend pas le risque d'un site où le curseur a disparu.
 */
(function () {
  var html = document.documentElement;

  /* Un appareil tactile n'a pas de curseur ; un écran étroit non plus,
     en pratique. Et le réglage « moins d'animations » se respecte. */
  var finPointeur = window.matchMedia('(pointer: fine)').matches;
  var assezLarge = window.matchMedia('(min-width: 900px)').matches;
  var calme = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!finPointeur || !assezLarge || calme) return;

  var anneau = document.createElement('div');
  anneau.className = 'souris-anneau';
  anneau.setAttribute('aria-hidden', 'true');

  var point = document.createElement('div');
  point.className = 'souris-point';
  point.setAttribute('aria-hidden', 'true');

  document.body.appendChild(anneau);
  document.body.appendChild(point);
  html.classList.add('a-sa-souris');

  var sx = window.innerWidth / 2;
  var sy = window.innerHeight / 2;
  var ax = sx;
  var ay = sy;
  var vu = false;

  /* Le point colle, l'anneau suit : c'est l'écart entre les deux qui
     fait l'effet. 0,18 est le retard qui ressemble à un mouvement, et
     non à une saccade. */
  var RETARD = 0.18;

  function bouge(e) {
    sx = e.clientX;
    sy = e.clientY;
    if (!vu) {
      vu = true;
      ax = sx;
      ay = sy;
      html.classList.add('souris-visible');
    }
    point.style.transform = 'translate3d(' + sx + 'px,' + sy + 'px,0)';
  }

  function tour() {
    ax += (sx - ax) * RETARD;
    ay += (sy - ay) * RETARD;
    anneau.style.transform = 'translate3d(' + ax + 'px,' + ay + 'px,0)';
    requestAnimationFrame(tour);
  }

  document.addEventListener('mousemove', bouge, { passive: true });

  /* Sortie de la fenêtre : on efface, sinon l'anneau reste collé au
     bord pendant qu'elle est ailleurs. */
  document.addEventListener('mouseleave', function () {
    html.classList.remove('souris-visible');
    vu = false;
  });

  /* Ce qui se clique, et ce qui se regarde. On écoute sur le document
     plutôt que sur chaque élément : les cartes d'articles arrivent
     après coup, et une liste posée au chargement les manquerait.

     ── L'image passe AVANT le lien, et c'est tout le contraire de ce
     que j'avais fait d'abord ──

     Le 8 décembre 2026, elle a regardé et dit : « je ne voit que jaune
     et rose ». La troisième couleur n'apparaissait jamais, et pour une raison
     bête : sur le Mag, presque toutes les photos sont DANS un lien —
     les cartes d'articles le sont entièrement. Le lien l'emportait
     donc partout, et il ne restait à la troisième couleur que les figures
     non cliquables du corps d'un article.

     C'est l'image qu'on regarde quand on est dessus, lien ou pas. Sur
     une carte, la souris passe donc au bleu sur la photo et au
     jaune sur le titre : la couleur change dans une même carte, ce qui
     est exactement ce qu'elle demandait.

     ── Pourquoi une taille minimale ──

     Une page porte beaucoup de petites images qui ne sont pas des
     illustrations : le logo, les trois pictogrammes de la météo, les
     drapeaux. En bleu, elles clignoteraient sans raison. En
     dessous de 80 pixels, une image est un signe, pas une photo. */
  var CLIQUABLE = 'a, button, [role="button"], input, select, textarea, label, summary';
  var IMAGE = 'img, picture, svg.illustration';
  var PETIT = 80;

  function estUneVraieImage(el) {
    if (!el) return false;
    var r = el.getBoundingClientRect();
    return r.width >= PETIT && r.height >= PETIT;
  }

  document.addEventListener('mouseover', function (e) {
    var i = e.target.closest ? e.target.closest(IMAGE) : null;
    var surImage = estUneVraieImage(i);
    var c = !surImage && e.target.closest ? e.target.closest(CLIQUABLE) : null;
    /* Les deux portent la même classe : c'est elle qui décide de la
       couleur, et le point ne doit jamais rester rose dans un anneau
       devenu jaune. */
    [anneau, point].forEach(function (el) {
      el.classList.toggle('est-sur-image', surImage);
      el.classList.toggle('est-sur-lien', !surImage && !!c);
    });
  }, { passive: true });

  /* Le clic pince l'anneau : un retour, court, qui dit que le geste est
     passé. */
  document.addEventListener('mousedown', function () {
    anneau.classList.add('est-presse');
  }, { passive: true });
  document.addEventListener('mouseup', function () {
    anneau.classList.remove('est-presse');
  }, { passive: true });

  requestAnimationFrame(tour);
}());

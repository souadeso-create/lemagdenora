/**
 * Lecteur de mini-guide : le livre s'ouvre en double page.
 *
 * Deux pages se font face, la reliure au milieu. Tourner, c'est faire
 * basculer une feuille : celle de droite part vers la gauche pendant
 * que la suivante vient prendre sa place. Sur un écran étroit, le livre
 * se referme sur une seule page à la fois.
 *
 * On avance en appuyant sur le bord de la page, au clavier, ou d'un
 * glissement du doigt.
 */
/**
 * ── Un lecteur, deux usages ──
 *
 * Le mini-guide a ses pages dans la page : elles existent au
 * chargement, et le lecteur se branche dessus tout seul.
 *
 * La fabrique ouverte, elle, ne sait pas combien de pages le visiteur
 * aura ecrites : elle les construit apres coup, une fois le texte
 * compose. Un lecteur qui lit `[data-livre]` une fois pour toutes au
 * chargement ne verrait donc rien.
 *
 * D'ou la forme : une fonction qui prend SA racine, appelee tout de
 * suite pour le mini-guide, et laissee a disposition pour l'autre.
 * C'est le meme lecteur dans les deux cas — en ecrire un second pour
 * la fabrique donnerait deux facons de tourner une page dans la meme
 * maison.
 */
function demarrerLeLivre(livre) {
  'use strict';

  /* Un livre ne se branche qu'une fois : la fabrique recompose a
     chaque frappe, et rebrancher a chaque fois empilerait les
     ecouteurs jusqu'a ce que tourner une page en tourne dix. */
  if (!livre || livre.dataset.livreDemarre) return;
  livre.dataset.livreDemarre = 'oui';

  var scene = livre.querySelector('[data-scene]');
  var pages = [].slice.call(livre.querySelectorAll('[data-page]'));
  var cotes = [].slice.call(livre.querySelectorAll('[data-cote]'));
  var prec = livre.querySelector('[data-prec]');
  var suiv = livre.querySelector('[data-suiv]');
  var tout = livre.querySelector('[data-tout]');
  var boutonSon = livre.querySelector('[data-son]');
  var numero = livre.querySelector('[data-position]');
  var nom = livre.querySelector('[data-nom]');

  if (!scene || !pages.length) return;

  // La page blanche de fin complète la dernière double page ; elle ne compte pas
  var reelles = pages.filter(function (p) { return !p.hasAttribute('data-vide'); });

  var courant = 0;
  var deplie = false;
  var enCours = false;

  /* ── Combien de temps la page reste-t-elle prise ──

     Deux feuilletés cohabitent, et ils ne durent pas pareil.

     Le mini-guide tourne une IMAGE : elle est découpée en cinquante
     carreaux qui partent en cascade, le dernier avec plus de cent
     cinquante millisecondes de retard. Il faut donc attendre près
     d'une seconde avant d'accepter le clic suivant.

     La fabrique tourne du TEXTE, d'un seul tenant, en un peu plus
     d'une demi-seconde. Lui imposer la même attente, c'est laisser
     l'éditrice cliquer dans le vide pendant presque une demi-seconde
     après que la page s'est posée — et croire que le site rame.

     Un seul chiffre pour les deux ne pouvait convenir qu'à un seul. */
  var ATTENTE = (livre.closest && livre.closest('.fb-feuilleter')) ? 640 : 1050;

  /* La double page demande de la largeur : en dessous, une page suffit.

     « La liseuse doit être double page ou simple, à choisir », le 26
     décembre 2026. La largeur ne décide donc plus toute seule : elle
     pose le choix de départ, et le bouton de la barre le reprend. Le
     choix tient le temps de la visite, pas au-delà — un réglage de
     lecture n'a pas à survivre à la lecture. */
  var large = window.matchMedia('(min-width: 760px)');
  var choix = 'auto';          /* 'auto', 'double' ou 'simple' */
  var double = large.matches;

  function veutDouble() {
    if (choix === 'double') return true;
    if (choix === 'simple') return false;
    return large.matches;
  }

  /** Dernière position atteignable, selon le mode */
  function dernier() {
    return double ? Math.max(0, pages.length - 2) : reelles.length - 1;
  }

  /** De combien on avance d'un geste */
  function pas() {
    return double ? 2 : 1;
  }

  function nomPage(i) {
    var p = pages[i];
    return (p && p.dataset.titrePage) || 'Page ' + (i + 1);
  }

  function deuxChiffres(n) {
    return String(n).padStart(2, '0');
  }

  /**
   * La scène prend la hauteur de la plus grande page.
   *
   * ── L'image de la page, et les autres ──
   *
   * Un volet de mini-guide EST une image : sa hauteur se déduit de ses
   * proportions. Le lecteur cherchait donc « une image » dans chaque
   * page — n'importe laquelle.
   *
   * Le jour où la fabrique a mis la marque de la maison sur sa page de
   * titre, cette marque est devenue « l'image de la page » : le lecteur
   * a calé la scène sur les proportions du logo, un carré, et le livre
   * s'est retrouvé coupé de deux cents pixels. Aucune erreur nulle
   * part — une mesure juste, prise sur le mauvais objet.
   *
   * On ne regarde donc que l'image QUI FAIT la page. Une page composée
   * n'en a pas : elle garde alors la hauteur qu'on lui a posée.
   */
  function ajusterHauteur() {
    if (deplie) { scene.style.height = ''; return; }
    var max = 0;
    pages.forEach(function (p) {
      var img = p.querySelector('.page-image img');
      if (!img) return;
      var h = img.naturalWidth
        ? (img.naturalHeight / img.naturalWidth) * p.offsetWidth
        : img.offsetHeight;
      if (h > max) max = h;
    });
    if (max > 0) scene.style.height = Math.round(max) + 'px';
  }

  function afficher(i, sansAnimation) {
    courant = Math.max(0, Math.min(dernier(), i));
    // En double page, on se cale toujours sur la page de gauche
    if (double) courant -= courant % 2;

    pages.forEach(function (p, k) {
      if (sansAnimation) p.style.transition = 'none';

      var aGauche = double && p.dataset.cotePage === 'gauche';

      // À gauche, la page attend de l'autre côté de la reliure ;
      // à droite, elle s'en va dès qu'elle est lue.
      p.classList.toggle('est-en-attente', aGauche && k > courant);
      p.classList.toggle('est-tournee', !aGauche && k < courant);

      p.style.zIndex = String(aGauche ? k + 1 : pages.length - k);
      p.setAttribute('aria-hidden',
        (k === courant || (double && k === courant + 1)) ? 'false' : 'true');

      if (sansAnimation) requestAnimationFrame(function () { p.style.transition = ''; });
    });

    if (numero) {
      /* ── Le folio, quand la page le porte ──

         Le mini-guide compte ses volets : la premiere page est la
         premiere, et son rang suffit.

         Un LIVRE ne se compte pas ainsi. Sa page 1 est une page de
         DROITE ; en face d'elle il n'y a rien. Une fabrique qui montre
         un livre doit donc glisser une blanche devant, et le rang
         cesse alors de dire le folio.

         Chaque page peut porter le sien. S'il est la, on le lit ;
         sinon on compte, comme avant. */
      var fg = pages[courant] && pages[courant].dataset.folio;
      var fd = double && pages[courant + 1] && pages[courant + 1].dataset.folio;
      if (fg || fd) {
        numero.textContent = [fg, fd].filter(Boolean).map(deuxChiffres).join('–');
      } else {
        var g = courant + 1;
        var d = courant + 2;
        numero.textContent = (double && d <= reelles.length)
          ? deuxChiffres(g) + '–' + deuxChiffres(d)
          : deuxChiffres(g);
      }
    }
    if (nom) nom.textContent = nomPage(courant);
    if (prec) prec.disabled = courant === 0;
    if (suiv) suiv.disabled = courant >= dernier();
    livre.classList.toggle('au-debut', courant === 0);
    livre.classList.toggle('a-la-fin', courant >= dernier());
    cotes.forEach(function (c) {
      var sens = parseInt(c.dataset.cote, 10);
      c.disabled = sens < 0 ? courant === 0 : courant >= dernier();
    });
    majSommaire();

    /* ── Dire au-dehors où l'on en est ──

       Le lecteur ne sait rien des pages qu'il montre : ce sont des
       images pour le mini-guide, des feuilles composées pour la
       fabrique, des pages vendues ailleurs. Chacun a ses raisons de
       vouloir savoir qu'on a tourné — celui du livre vendu, par
       exemple, ne charge que les pages proches.

       Plutôt que de lui apprendre ces raisons une à une, il annonce.
       Qui veut écouter écoute. */
    livre.dispatchEvent(new CustomEvent('nora:page', {
      detail: { courant: courant, double: double, total: pages.length },
    }));
  }

  function tourner(i) {
    if (enCours || deplie) return;
    var vise = Math.max(0, Math.min(dernier(), i));
    if (double) vise -= vise % 2;
    if (vise === courant) return;
    enCours = true;
    montrerSommaire(false);
    if (window.SonDePage) window.SonDePage.jouer(1);
    afficher(vise);
    setTimeout(function () { enCours = false; }, ATTENTE);
  }

  /** Le passage d'un mode à l'autre : la fenêtre a changé de largeur,
      ou elle a touché le bouton. */
  function majMode() {
    var veut = veutDouble();
    if (veut === double) { majBoutonPages(); return; }
    double = veut;
    livre.classList.toggle('est-double', double);
    majBoutonPages();
    afficher(courant, true);
    ajusterHauteur();
  }

  /* Le bouton qui fait passer d'une page à deux. Il dit où l'on va, pas
     où l'on est : c'est ce qu'on lit sur un bouton. */
  var boutonPages = livre.querySelector('[data-pages]');

  function majBoutonPages() {
    if (!boutonPages) return;
    boutonPages.textContent = double ? 'Une page' : 'Double page';
    boutonPages.setAttribute('aria-label',
      double ? 'Lire page par page' : 'Lire en double page');
  }

  if (boutonPages) {
    boutonPages.addEventListener('click', function () {
      choix = double ? 'simple' : 'double';
      majMode();
    });
  }

  /* ---------- Commandes ---------- */
  /* Les pages d'un livre vendu sont des images : le menu de l'appui
     long y propose « enregistrer l'image », c'est a dire emporter la
     page. Le meme geste que dans la liseuse, la meme reponse. */
  livre.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  if (prec) prec.addEventListener('click', function () { tourner(courant - pas()); });
  if (suiv) suiv.addEventListener('click', function () { tourner(courant + pas()); });
  // On tourne en appuyant sur le bord de la page
  cotes.forEach(function (c) {
    c.addEventListener('click', function (e) {
      e.stopPropagation();
      if (deplie) return;
      tourner(courant + parseInt(c.dataset.cote, 10) * pas());
    });
  });

  /* Le plein écran.

     Toucher la planche l'ouvre déjà — c'est lightbox.js qui écoute les
     éléments portant data-zoom. Mais sur un téléphone, deux bandes de
     vingt-deux pour cent tournent les pages à gauche et à droite : le
     doigt y tombe plus souvent qu'au centre, la page tourne, et on en
     conclut que l'agrandissement ne marche pas. Ce bouton vise la
     planche courante sans rien à viser. */
  var boutonPlein = livre.querySelector('[data-plein]');
  if (boutonPlein) {
    boutonPlein.addEventListener('click', function () {
      var page = pages[courant];
      if (!page) return;
      var cible = page.querySelector('[data-zoom]');
      if (cible) cible.click();
    });
  }

  function basculerDeplie(valeur) {
    deplie = valeur === undefined ? !deplie : valeur;
    livre.classList.toggle('est-deplie', deplie);
    if (tout) tout.textContent = deplie ? 'Feuilleter' : 'Tout voir';
    if (deplie) {
      scene.style.height = '';
      pages.forEach(function (p) {
        p.classList.remove('est-tournee');
        p.classList.remove('est-en-attente');
        p.style.zIndex = '';
        p.setAttribute('aria-hidden', 'false');
      });
    } else {
      afficher(courant, true);
      ajusterHauteur();
    }
  }
  if (tout) tout.addEventListener('click', function () { basculerDeplie(); });

  /* ── Le sommaire ──

     Il vit à l'intérieur du livre, et non dans la page qui l'entoure :
     on le trouve donc par `livre.querySelector`, sans avoir à lui
     inventer un identifiant ni à le désigner de l'extérieur. Un livre
     sans sommaire n'a simplement rien ici, et rien ne se branche. */
  var sommaire = livre.querySelector('[data-sommaire]');
  var boutonSommaire = livre.querySelector('[data-sommaire-bouton]');

  /* Le tiroir glisse : on ne peut donc pas le retirer avec `hidden`,
     qui l'ôterait d'un coup sans laisser le temps au mouvement. C'est
     une classe qui commande, et le style se charge de le rendre
     inatteignable au clavier quand il est rentré. */
  function montrerSommaire(ouvert) {
    if (!sommaire) return;
    sommaire.classList.toggle('est-ouvert', ouvert);
    sommaire.setAttribute('aria-hidden', ouvert ? 'false' : 'true');
    if (boutonSommaire) boutonSommaire.setAttribute('aria-expanded', ouvert ? 'true' : 'false');
  }
  montrerSommaire(false);

  if (boutonSommaire) {
    boutonSommaire.addEventListener('click', function () {
      montrerSommaire(!sommaire.classList.contains('est-ouvert'));
    });
  }

  /* ── On écoute le livre, pas chaque bouton ──

     Les entrées du sommaire existent au chargement, mais pas les
     signets : ils naissent quand on les pose. Brancher chaque bouton
     un par un condamnait donc tout ce qui viendrait après — un signet
     posé n'aurait mené nulle part, sans que rien ne le signale.

     Le livre écoute pour eux tous. Ce qui portera `data-aller` demain
     marchera sans qu'on y revienne. */
  livre.addEventListener('click', function (e) {
    var cible = e.target.closest && e.target.closest('[data-aller]');
    if (!cible || !livre.contains(cible)) return;
    /* Le sommaire compte les pages à partir de 1, comme un lecteur ;
       le livre les compte à partir de 0. La conversion se fait ICI,
       une seule fois : la faire à l'affichage la ferait deux fois. */
    tourner(parseInt(cible.dataset.aller, 10) - 1);
    montrerSommaire(false);
  });

  /* Le chapitre où l'on se trouve se marque tout seul : c'est la
     dernière entrée dont la page a déjà été atteinte. */
  function majSommaire() {
    var toutes = [].slice.call(livre.querySelectorAll('[data-aller]'));
    var courantEntree = null;
    toutes.forEach(function (e) {
      if (parseInt(e.dataset.aller, 10) - 1 <= courant) courantEntree = e;
    });
    toutes.forEach(function (e) {
      e.classList.toggle('est-ici', e === courantEntree);
    });
  }

  if (boutonSon && window.SonDePage) {
    var majSon = function () {
      var c = window.SonDePage.estCoupe();
      boutonSon.setAttribute('aria-pressed', c ? 'true' : 'false');
      boutonSon.setAttribute('aria-label', c ? 'Rétablir le son' : 'Couper le son');
    };
    majSon();
    boutonSon.addEventListener('click', function (e) {
      e.stopPropagation();
      var coupe = window.SonDePage.basculer();
      majSon();
      if (!coupe) window.SonDePage.jouer(0.7);   // un aperçu au rétablissement
    });
  }

  /* ---------- Clavier ---------- */
  livre.addEventListener('keydown', function (e) {
    if (deplie || e.target.closest('[data-zoom]')) return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); tourner(courant + pas()); }
    if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); tourner(courant - pas()); }
    if (e.key === 'Home') { e.preventDefault(); tourner(0); }
    if (e.key === 'End') { e.preventDefault(); tourner(dernier()); }
  });

  /* ---------- Glissement du doigt ---------- */
  var departX = 0, departY = 0, suit = false;
  scene.addEventListener('touchstart', function (e) {
    if (deplie || e.touches.length !== 1) return;
    departX = e.touches[0].clientX;
    departY = e.touches[0].clientY;
    suit = true;
  }, { passive: true });

  scene.addEventListener('touchend', function (e) {
    if (!suit) return;
    suit = false;
    var t = e.changedTouches[0];
    var dx = t.clientX - departX, dy = t.clientY - departY;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      tourner(courant + (dx < 0 ? pas() : -pas()));
    }
  }, { passive: true });

  /* ---------- Mise en place ---------- */
  window.addEventListener('resize', ajusterHauteur);
  if (large.addEventListener) large.addEventListener('change', majMode);
  else if (large.addListener) large.addListener(majMode);   // navigateurs anciens

  var restantes = pages.length;
  pages.forEach(function (p) {
    var img = p.querySelector('.page-image img');
    if (!img) { restantes--; return; }
    if (img.complete) { restantes--; }
    else img.addEventListener('load', function () { if (--restantes <= 0) ajusterHauteur(); ajusterHauteur(); });
  });

  /* ── Le sommaire ──────────────────────────────────────
     « Le sommaire de chaque mini-guide ne renvoie à rien », le 26
     décembre 2026. Les liens portaient bien `#page-3`, et la page 3
     portait bien ce nom — mais dans un livre, les pages sont
     superposées : sauter à l'ancre n'ouvrait pas la bonne. Il fallait
     le dire à la liseuse. */
  function surLAncre() {
    var h = location.hash.match(/^#page-(\d+)$/);
    if (!h) return;
    var n = parseInt(h[1], 10) - 1;
    if (n < 0 || n >= pages.length) return;
    afficher(n, true);
    ajusterHauteur();
    /* On remonte au livre : le sommaire est plus bas dans la page, et
       sans cela on tournerait la page sans la voir. */
    if (livre.scrollIntoView) livre.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  window.addEventListener('hashchange', surLAncre);

  livre.classList.toggle('est-double', double);
  majBoutonPages();
  var m = location.hash.match(/^#page-(\d+)$/);
  afficher(m ? parseInt(m[1], 10) - 1 : 0, true);
  ajusterHauteur();
  setTimeout(ajusterHauteur, 400);
}

/* Le mini-guide : ses pages sont deja la. */
demarrerLeLivre(document.querySelector('[data-livre]'));

/* La fabrique ouverte : elle appellera quand les siennes existeront. */
window.NoraLivre = { demarrer: demarrerLeLivre };

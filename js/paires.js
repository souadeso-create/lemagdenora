/**
 * Le jeu des paires.
 *
 * Des cartes face cachée, deux de chaque dessin. On en retourne deux :
 * si elles vont ensemble, elles restent ouvertes ; sinon elles se
 * referment au bout d'un instant — assez long pour qu'un enfant ait le
 * temps de regarder, assez court pour ne pas attendre.
 *
 * Rien n'est bloqué pendant l'attente sauf une troisième carte : c'est
 * la seule règle du jeu, et la seule chose que le programme empêche.
 */
(function () {
  var racine = document.querySelector('[data-paires]');
  if (!racine) return;

  var plateau = racine.querySelector('[data-plateau]');
  var vueTrouvees = racine.querySelector('[data-trouvees]');
  var vueTotal = racine.querySelector('[data-paires-total]');
  var vueCoups = racine.querySelector('[data-coups]');
  var bravo = racine.querySelector('[data-bravo]');

  var TOUTES = [];
  try { TOUTES = JSON.parse(racine.dataset.cartes || '[]'); } catch (e) { TOUTES = []; }
  if (!TOUTES.length) return;

  var ATTENTE = 900;      /* le temps de regarder la paire manquée */

  var ouvertes = [];      /* les cartes retournées, au plus deux */
  var trouvees = 0, coups = 0, paires = 0;
  var gele = false;

  function melanger(liste) {
    for (var i = liste.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = liste[i]; liste[i] = liste[j]; liste[j] = t;
    }
    return liste;
  }

  /** Une carte : un dos, une face, et le dessin derrière */
  function carte(item, rang) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'pr-carte';
    b.dataset.sujet = rang;
    b.setAttribute('aria-label', 'Carte à retourner');

    var dos = document.createElement('span');
    dos.className = 'pr-dos';
    dos.setAttribute('aria-hidden', 'true');

    var face = document.createElement('span');
    face.className = 'pr-face';
    var img = document.createElement('img');
    img.src = item.src;
    img.alt = '';
    img.loading = 'lazy';
    face.appendChild(img);
    if (item.nom) {
      var nom = document.createElement('span');
      nom.className = 'pr-nom';
      nom.textContent = item.nom;
      face.appendChild(nom);
    }

    b.appendChild(dos);
    b.appendChild(face);
    return b;
  }

  /**
   * Une partie.
   *
   * Tous les dessins déposés sont sur la table, chacun en deux cartes :
   * ce qu'on ajoute dans l'administration se voit dans le jeu, sans autre
   * réglage. Seule leur place change d'une partie à l'autre.
   */
  function partie() {
    paires = TOUTES.length;
    trouvees = 0; coups = 0; ouvertes = []; gele = false;

    var choix = TOUTES.slice();
    var jeu = [];
    choix.forEach(function (item, rang) {
      jeu.push({ item: item, rang: rang });
      jeu.push({ item: item, rang: rang });
    });
    melanger(jeu);

    plateau.innerHTML = '';
    jeu.forEach(function (c) { plateau.appendChild(carte(c.item, c.rang)); });

    if (bravo) bravo.hidden = true;
    racine.classList.remove('est-fini');
    maj();
  }

  function maj() {
    if (vueTrouvees) vueTrouvees.textContent = trouvees;
    if (vueTotal) vueTotal.textContent = paires;
    if (vueCoups) vueCoups.textContent = coups;
  }

  function retourner(b) {
    if (gele || b.classList.contains('est-ouverte') || b.classList.contains('est-trouvee')) return;

    b.classList.add('est-ouverte');
    ouvertes.push(b);
    if (ouvertes.length < 2) return;

    coups++;
    maj();
    var a = ouvertes[0], c = ouvertes[1];

    if (a.dataset.sujet === c.dataset.sujet) {
      ouvertes = [];
      /* Une paire trouvée n'est plus « ouverte » : elle est acquise */
      a.classList.remove('est-ouverte'); c.classList.remove('est-ouverte');
      a.classList.add('est-trouvee');
      c.classList.add('est-trouvee');
      a.disabled = true; c.disabled = true;
      trouvees++;
      maj();
      if (trouvees >= paires) gagne();
      return;
    }

    /* Deux cartes différentes : on les laisse voir, puis on referme */
    gele = true;
    setTimeout(function () {
      a.classList.remove('est-ouverte');
      c.classList.remove('est-ouverte');
      ouvertes = [];
      gele = false;
    }, ATTENTE);
  }

  function gagne() {
    racine.classList.add('est-fini');
    if (bravo) {
      bravo.hidden = false;
      bravo.setAttribute('role', 'status');
    }
  }

  plateau.addEventListener('click', function (ev) {
    var b = ev.target.closest('.pr-carte');
    if (b) retourner(b);
  });

  racine.querySelectorAll('[data-rejouer]').forEach(function (b) {
    b.addEventListener('click', function () { partie(); });
  });

  partie();
})();

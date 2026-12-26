/**
 * Le quiz d'un mini-guide.
 *
 * Une question à la fois, trois réponses, et un mot après chacune.
 * Rien n'est envoyé nulle part : tout se passe dans la page.
 */
(function () {
  'use strict';

  var bloc = document.querySelector('[data-quiz]');
  if (!bloc) return;

  var questions = [];
  try { questions = JSON.parse(bloc.dataset.quiz || '[]'); } catch (e) { return; }
  if (!questions.length) return;

  var zone = bloc.querySelector('[data-quiz-zone]');
  var rang = bloc.querySelector('[data-quiz-rang]');
  var total = bloc.querySelector('[data-quiz-total]');
  var barre = bloc.querySelector('[data-quiz-barre]');

  var n = 0, points = 0, repondu = false;

  if (total) total.textContent = questions.length;

  /* Les réponses changent de place à chaque partie : sans ça, la bonne
     reste au même endroit et le quiz se joue de mémoire. */
  function melanger(liste) {
    var c = liste.slice();
    for (var i = c.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = c[i]; c[i] = c[j]; c[j] = t;
    }
    return c;
  }

  function poser() {
    repondu = false;
    var q = questions[n];
    if (rang) rang.textContent = n + 1;
    if (barre) barre.style.width = Math.round((n / questions.length) * 100) + '%';

    var ordre = melanger(q.choix.map(function (texte, i) {
      return { texte: texte, juste: i === (q.bon || 0) };
    }));

    zone.innerHTML = '';

    var enonce = document.createElement('p');
    enonce.className = 'qz-question';
    enonce.textContent = q.q;
    zone.appendChild(enonce);

    var liste = document.createElement('div');
    liste.className = 'qz-choix';
    ordre.forEach(function (c) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'qz-reponse';
      b.textContent = c.texte;
      b.addEventListener('click', function () { repondre(b, c.juste, liste, q); });
      liste.appendChild(b);
    });
    zone.appendChild(liste);
  }

  function repondre(bouton, juste, liste, q) {
    if (repondu) return;
    repondu = true;
    if (juste) points += 1;

    [].forEach.call(liste.children, function (b) {
      b.disabled = true;
      b.classList.add('est-fige');
    });
    bouton.classList.add(juste ? 'est-juste' : 'est-faux');

    /* La bonne réponse se montre même quand on s'est trompé : on est
       là pour apprendre quelque chose, pas pour être noté. */
    if (!juste) {
      [].forEach.call(liste.children, function (b) {
        if (b.textContent === q.choix[q.bon || 0]) b.classList.add('est-juste');
      });
    }

    var mot = document.createElement('p');
    mot.className = 'qz-mot';
    mot.textContent = q.mot || '';
    zone.appendChild(mot);

    var suite = document.createElement('button');
    suite.type = 'button';
    suite.className = 'btn btn-primary btn-sm qz-suite';
    suite.textContent = n + 1 < questions.length ? 'La suivante' : 'Mon résultat';
    suite.addEventListener('click', function () {
      n += 1;
      if (n < questions.length) poser(); else finir();
    });
    zone.appendChild(suite);
    suite.focus();
  }

  /* Le mot de la fin dit ce qu'on a trouvé, sans sermon ni médaille. */
  function finir() {
    if (barre) barre.style.width = '100%';
    if (rang) rang.textContent = questions.length;

    var sur = questions.length;
    var dit;
    if (points === sur) dit = 'Tout juste. Tu avais lu le guide, ou tu connaissais déjà.';
    else if (points >= sur - 1) dit = 'À une près. C’est le genre de détail qu’on retient la prochaine fois.';
    else if (points >= Math.ceil(sur / 2)) dit = 'La moitié passée. Le guide est juste au-dessus.';
    else dit = 'Le guide est juste au-dessus, et il se lit en cinq minutes.';

    zone.innerHTML = '';
    var score = document.createElement('p');
    score.className = 'qz-score';
    score.innerHTML = '<strong>' + points + '</strong> <span>sur ' + sur + '</span>';
    zone.appendChild(score);

    var phrase = document.createElement('p');
    phrase.className = 'qz-mot';
    phrase.textContent = dit;
    zone.appendChild(phrase);

    var rejouer = document.createElement('button');
    rejouer.type = 'button';
    rejouer.className = 'btn btn-outline btn-sm qz-suite';
    rejouer.textContent = 'Recommencer';
    rejouer.addEventListener('click', function () {
      n = 0; points = 0; poser();
    });
    zone.appendChild(rejouer);
  }

  poser();
})();

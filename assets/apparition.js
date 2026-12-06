/* Apparition au défilement pour les navigateurs sans animation liée au défilement (le CSS s'en charge sinon) :
   les blocs glissent du côté en se défloutant quand ils entrent à l'écran. */
import { RM } from './mouvement.js';
const CSS_SUFFIT = typeof CSS !== 'undefined' && CSS.supports && CSS.supports('animation-timeline: view()');
const SELECTEUR = '.rangee, .profil, .reperes, .carrousel, .grille > *, .panneau, .titre-section';

const temoin = !RM && !CSS_SUFFIT && 'IntersectionObserver' in window ? new IntersectionObserver((es) => es.forEach((e) => {
  if (e.isIntersecting) { e.target.classList.add('vu'); temoin.unobserve(e.target); }
}), { rootMargin: '0px 0px -6% 0px' }) : null;

export function apparitions(racine) {
  if (!temoin || !racine) return;
  racine.querySelectorAll(SELECTEUR).forEach((x) => {
    if (x.classList.contains('apparition')) return;
    x.classList.add('apparition');
    temoin.observe(x);
  });
}

/* changement de page : le titre arrive mot par mot (flou → net, en montant un peu), puis la phrase dessous.
   Seulement pour une nouvelle page (pas un contenu redessiné), jamais en mode Modifier ni en mouvement réduit. */
export function texteEntre(racine) {
  if (RM || !racine || document.body.classList.contains('edition')) return;
  const titre = racine.querySelector('h1');
  if (titre && !titre.children.length && titre.textContent.trim()) {
    const mots = titre.textContent.trim().split(/\s+/);
    titre.replaceChildren(...mots.flatMap((m, i) => {
      const s = document.createElement('span');
      s.className = 'mot';
      s.style.setProperty('--m', i);
      s.textContent = m;
      return i ? [' ', s] : [s];
    }));
    titre.setAttribute('data-entre', '');
  }
  const phrase = racine.querySelector('h1 ~ :is(.sous-titre, .intro, small)');
  if (phrase) { phrase.style.setProperty('--m', titre ? Math.min(titre.querySelectorAll('.mot').length, 8) + 1 : 0); phrase.setAttribute('data-entre', 'bloc'); }
}

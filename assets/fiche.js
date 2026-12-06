/* Fiche : le Dialog de Liquid Glass UI (un panneau de verre qui monte au milieu, la page assombrie derrière).
   Le Dialog gère Échap, le clic à côté et le focus ; à la fermeture, le focus revient à l'élément d'origine. */

import { ouvrirDialogue, fermerDialogue } from './glass.js';
const $ = (id) => document.getElementById(id);
const etat = { ouverte: false, onFerme: null, retour: null };

export const ficheOuverte = () => etat.ouverte;

/* couleur de la rubrique et image floutée derrière le contenu, posées sur le panneau */
function habiller(couleur, fond) {
  const f = $('fiche');
  if (!f) return;
  if (fond) f.style.setProperty('--fond', `url("${String(fond).replace(/["\\\n\r]/g, encodeURIComponent)}")`); else f.style.removeProperty('--fond');
  if (couleur) f.style.setProperty('--pc', `var(${couleur})`); else f.style.removeProperty('--pc');
}

export function ouvrirFiche({ titre, corps, retour = null, onFerme = null, couleur = null, fond = null }) {
  $('ficheTitre').textContent = titre;
  etat.onFerme = onFerme;
  /* déjà ouverte (contenu rafraîchi) : on garde l'élément d'origine */
  if (!etat.ouverte) etat.retour = retour || (document.activeElement !== document.body ? document.activeElement : null);
  etat.ouverte = true;
  /* le panneau d'abord, puis le contenu : il se mesure alors à l'écran (boutons du kit) */
  ouvrirDialogue({ titre: $('ficheTitre'), tete: $('ficheTete'), corps: $('ficheCorps'), reserve: $('ficheReserve'), onFermer: () => fermerFiche() });
  $('ficheCorps').replaceChildren(corps);
  $('ficheCorps').scrollTop = 0;
  habiller(couleur, fond);
  $('ficheFermer').focus({ preventScroll: true });
}

/* silencieux : fermeture causée par la navigation (onFerme n'est pas appelé) */
export function fermerFiche({ silencieux = false } = {}) {
  if (!etat.ouverte) return;
  etat.ouverte = false;
  fermerDialogue();
  const { retour, onFerme } = etat;
  /* la page a pu être redessinée sous la fiche : on retrouve l'élément d'origine par son lien */
  const href = retour && !retour.isConnected && retour.getAttribute && retour.getAttribute('href');
  const cible = retour && retour.isConnected ? retour : href ? document.querySelector(`#vue [href="${CSS.escape(href)}"]`) : null;
  if (cible) setTimeout(() => cible.focus({ preventScroll: true }), 0);
  if (!silencieux && onFerme) onFerme();
}

$('ficheFermer').addEventListener('click', () => fermerFiche());

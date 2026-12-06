/* Barre de l'édition : « N modifications · Annuler · Publier », message d'état et choix en cas de conflit. */
import { el } from '../dom.js';
import { monterGlisser } from '../glass.js';

const FERMER = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>';

export function monterBarreEdition({ onPublier, onAnnuler, onQuitter, onPartager }) {
  const compte = el('span', { class: 'compte' }, '0 modification');
  const statut = el('p', { class: 'statut', role: 'status' });
  /* Publier : Slide to Confirm de Liquid Glass UI, un geste voulu qu'un appui par erreur ne déclenche pas */
  const publier = el('div', { class: 'glisser-publier' });
  let occupe = false;
  monterGlisser(publier, { texte: 'Glisser pour publier', enCours: 'Publication', reussi: 'Publié', echec: 'Non publié, réessaie', className: 'w-full',
    onConfirm: async () => { if (occupe) throw new Error('occupé'); const ok = await onPublier(); if (ok === false) throw new Error('non publié'); } });
  const annuler = el('button', { type: 'button', class: 'btn' }, 'Annuler');
  const quitter = el('button', { type: 'button', class: 'tb', 'aria-label': 'Quitter l\'édition', html: FERMER });
  const conflit = el('div', { class: 'conflit-edition', hidden: true });
  /* « + Partager » : poster un lien comme sur Instagram ou Facebook (assets/edition/partager.js) */
  /* « + Publier » : ajouter un lien, un fichier, un élément… dans n'importe quel onglet, sans y aller (assets/edition/publier.js) */
  const partager = el('button', { type: 'button', class: 'btn pri partager-btn', 'aria-label': 'Publier du contenu' }, '+ Publier');
  partager.addEventListener('click', onPartager);
  annuler.addEventListener('click', onAnnuler);
  quitter.addEventListener('click', onQuitter);
  const barre = el('div', { class: 'barre-edition glass', role: 'region', 'aria-label': 'Édition du site' },
    el('div', { class: 'ligne' }, quitter, compte, partager, annuler), publier, statut, conflit);
  document.body.append(barre);
  return {
    compter(n) { compte.textContent = `${n} modification${n > 1 ? 's' : ''}`; },
    /* message, avec un bouton d'action facultatif (ex. « Rétablir ») qui disparaît au bout de 8 s */
    dire(t, action = null) {
      statut.replaceChildren(t);
      if (!action) return;
      const b = el('button', { type: 'button', class: 'btn' }, action.libelle);
      b.addEventListener('click', () => { b.remove(); action.action(); });
      statut.append(' ', b);
      setTimeout(() => b.remove(), 8000);
    },
    occupe(o) { occupe = o; },
    /* conflit : la version en ligne a changé depuis l'ouverture du brouillon */
    conflit({ onRecharger, onEcraser }) {
      const recharger = el('button', { type: 'button', class: 'btn' }, 'Recharger');
      const ecraser = el('button', { type: 'button', class: 'btn pri' }, 'Écraser');
      recharger.addEventListener('click', () => { conflit.hidden = true; onRecharger(); });
      ecraser.addEventListener('click', () => { conflit.hidden = true; onEcraser(); });
      conflit.replaceChildren(el('p', {}, 'Le site a été modifié ailleurs depuis. Recharger la version en ligne, ou écraser avec tes modifications ?'), el('div', { class: 'acts' }, recharger, ecraser));
      conflit.hidden = false;
    },
    detruire() { barre.remove(); },
  };
}

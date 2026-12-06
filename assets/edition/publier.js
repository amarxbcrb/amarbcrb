/* « + Publier » : un seul bouton, depuis n'importe quel onglet, pour ajouter n'importe quoi n'importe où
   (lien, fichier du Portfolio ou d'une galerie, élément du Parcours, de l'Accueil, carte d'un onglet libre, contact).
   L'élément ajouté peut partir en ligne tout de suite : « Publier maintenant ». */
import { el } from '../dom.js';
import { schemaDe } from '../schemas.js';
import { ouvrirFiche, fermerFiche } from '../fiche.js';
import { ouvrirPartage } from './partager.js';

const PARCOURS = [['formation', 'Formation'], ['experience', 'Expérience'], ['engagement', 'Engagement'], ['certifications', 'Certification'],
  ['competences', 'Compétence'], ['langues', 'Langue'], ['interets', 'Intérêt']];

/* ctx : { site, contenu(), dire(t, action), publier(), rendre() } ; listes : outilsListes ; dossiers : outilsDossiers */
export function ouvrirPublier(ctx, listes, dossiers) {
  const c = ctx.contenu();
  const proposer = (texte) => ctx.dire(texte, { libelle: 'Publier maintenant', action: () => ctx.publier() });
  const choix = (libelle, detail, action) => {
    const b = el('button', { type: 'button', class: 'hub-choix' }, el('b', {}, libelle), detail ? el('small', {}, detail) : null);
    b.addEventListener('click', () => { fermerFiche({ silencieux: true }); setTimeout(action, 60); });
    return b;
  };
  const groupe = (titre, boutons) => (boutons.filter(Boolean).length
    ? el('section', { class: 'hub-groupe' }, el('h3', {}, titre), el('div', { class: 'hub-grille' }, boutons.filter(Boolean))) : null);
  const ajouter = (liste, ou, categorie = '') => listes.ajouter(liste, categorie, { apres: () => proposer(`Ajouté dans ${ou}.`) });

  /* fichier dans un dossier Drive : on lit les dossiers, on choisit, puis le sélecteur de fichiers s'ouvre */
  async function fichierDrive(onglet, nom) {
    ctx.dire(`Lecture des dossiers de ${nom}…`);
    let d;
    try { d = await ctx.site.dossiersDrive(onglet); } catch { d = null; }
    ctx.dire('');
    if (!d || !d.length) { ctx.dire(`Aucun dossier dans ${nom}.`); return; }
    const corps = el('div', { class: 'hub' }, groupe('Dans quel dossier ?', d.map((x) => choix(x.titre, null, () => {
      const champ = el('input', { type: 'file', multiple: true, class: 'invisible' });
      champ.addEventListener('change', () => { if (champ.files.length) dossiers.envoyer(onglet, x.id, champ.files); champ.remove(); });
      document.body.append(champ);
      champ.click();
    }))));
    ouvrirFiche({ titre: `Ajouter dans ${nom}`, corps });
  }

  const perso = c.onglets.perso || [];
  const corps = el('div', { class: 'hub' },
    groupe('Partager', [
      choix('Un lien', 'Article, vidéo, post… avec aperçu', () => ouvrirPartage(ctx)),
      ...c.liens.categories.map((k) => choix(`Ressource dans « ${k.nom} »`, 'Fiche complète', () => ajouter('liens.items', `« ${k.nom} »`, k.id))),
    ]),
    groupe('Portfolio et galeries', [
      choix('Un fichier dans le Portfolio', 'Image, PDF, vidéo (25 Mo max)', () => fichierDrive('portfolio', 'Portfolio')),
      ...perso.filter((o) => o.type === 'drive').map((o) => choix(`Un fichier dans ${o.nom}`, 'Galerie Drive', () => fichierDrive(o.id, o.nom))),
    ]),
    groupe('Parcours', PARCOURS.filter(([id]) => schemaDe(`parcours.${id}`)).map(([id, nom]) => choix(nom, null, () => ajouter(`parcours.${id}`, 'Parcours')))),
    groupe('Accueil', [choix('Domaine', null, () => ajouter('accueil.domaines', 'l\'Accueil')), choix('Repère', 'Chiffre clé', () => ajouter('accueil.reperes', 'l\'Accueil'))]),
    ...perso.filter((o) => o.type === 'rangees').map((o) => {
      const rangees = ((c.pages[o.id] || {}).rangees) || [];
      return groupe(o.nom, [
        ...rangees.map((r) => choix(`Carte dans « ${r.titre || 'Sans titre'} »`, null, () => ajouter(`pages.${o.id}.rangees#${r.id}.cartes`, o.nom))),
        choix('Nouvelle rangée', null, () => ajouter(`pages.${o.id}.rangees`, o.nom)),
      ]);
    }),
    groupe('Contact', [choix('Lien de contact', 'Instagram, GitHub…', () => ajouter('contact.autres', 'Contact')), choix('Ligne « Ouvert à »', null, () => ajouter('contact.ouvertA', 'Contact'))]),
    groupe('Ressources', [choix('Catégorie', null, () => ajouter('liens.categories', 'Ressources'))]));
  ouvrirFiche({ titre: 'Que veux-tu publier ?', corps });
}

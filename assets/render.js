/* Pages du site : Accueil, page de rangées d'un onglet, page « Voir tout » d'une partie.
   Tout texte venant du contenu passe par el() (assets/dom.js). */
import { bords, suivreBords } from './bords.js';
import { parties, contactVisible, couleurPartie, periode, ongletsVisibles, lienSur, ongletPerso, idYoutube } from './model.js';
import { format } from './router.js';
import { COULEURS } from './nav.js';
import { el } from './dom.js';
import { monterAccordeon, monterPopoverContact, monterOnglets, toast } from './glass.js';
import { carte, carteDomaine, typeDominant, iconeType, mediaLien } from './cartes.js';
import { carrousel } from './carrousel.js';
import { visuel, urlMedia } from './media.js';
import { drapeauLangue } from './model.js';
import { drapeauSvg } from './drapeaux.js';


const TITRES = { accueil: 'Accueil', parcours: 'Parcours', portfolio: 'Portfolio', liens: 'Plus' };
const VIDES = { parcours: 'Parcours bientôt disponible.', liens: 'Aucune ressource pour le moment.', portfolio: 'Portfolio bientôt disponible.' };
const MAX_RANGEE = 10;
const MAX_FRISE = 4;
/* rubriques datées affichées en frise chronologique plutôt qu'en rangée de cartes */
const FRISES = ['formation', 'experience'];
const ICONES = {
  suite: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>',
  retour: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>',
  lien: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>',
};
const nElements = (n) => `${n} élément${n > 1 ? 's' : ''}`;

/* rangée horizontale : titre, nombre, bouton › vers Voir tout (si href), au plus 10 cartes puis « Voir tout (N) » */
/* liste : chemin de la liste affichée (édition : « + Ajouter ») ; editTitre : chemin du titre modifiable */
export function rangee({ titre, nombre, href = null, cartes, indice = 0, couleur = '--c-blue', liste = null, editTitre = null, attrs = {} }) {
  const piste = el('div', { class: 'piste' }, cartes.slice(0, MAX_RANGEE),
    cartes.length > MAX_RANGEE && href ? el('a', { class: 'carte carte-plus', href }, `Voir tout (${cartes.length})`) : null);
  const fleche = (sens, libelle) => {
    const b = el('button', { type: 'button', class: `piste-fleche ${sens}`, 'aria-label': libelle, html: sens === 'avant' ? ICONES.suite : ICONES.retour });
    b.addEventListener('click', () => piste.scrollBy({ left: (sens === 'avant' ? 1 : -1) * piste.clientWidth * 0.9, behavior: 'smooth' }));
    return b;
  };
  /* flèches en verre posées sur les bords de l'écran ; chacune disparaît quand il n'y a plus rien de son côté */
  const cadre = el('div', { class: 'piste-cadre' }, fleche('arriere', `Précédent : ${titre}`), piste, fleche('avant', `Suivant : ${titre}`));
  suivreBords(cadre, piste);
  return el('section', { ...attrs, class: ['rangee', attrs.class].filter(Boolean).join(' '), style: `--i:${indice};--pc:var(${couleur})`, 'data-liste': liste, 'data-vide': cartes.length || !(String(liste).startsWith('pages.') || attrs['data-vide'] === '') ? null : '' }, teteRangee(titre, nombre, href, editTitre),
    cadre);
}


/* flèches seulement quand il y a des cartes à faire défiler */
export function reglerFleches(racine) {
  racine.querySelectorAll('.piste-cadre').forEach((cadre) => {
    const piste = cadre.querySelector(':scope > .piste, :scope > .carrousel-piste');
    if (piste) bords(cadre, piste);
  });
}

const teteRangee = (titre, nombre, href, editTitre = null) => el('div', { class: 'rangee-tete' }, el('h2', { 'data-edit': editTitre }, titre), nombre === null ? null : el('small', {}, String(nombre)),
  href ? el('a', { class: 'voir', href, 'aria-label': `Voir tout : ${titre}`, html: `Tout voir${ICONES.suite}` }) : null);

/* frise chronologique : un point par étape (plein si en cours), période, titre, lieu ; chaque étape ouvre sa fiche */
export function frise(items, partie) {
  return el('ol', { class: 'frise' }, items.map((x, k) => el('li', { class: 'etape', style: `--k:${Math.min(k, 12)}`, 'data-element': `parcours.${partie}#${x.id}` },
    el('a', { class: 'etape', href: format({ onglet: 'parcours', sous: partie, element: x.id }) },
      el('span', { class: x.enCours ? 'point actif' : 'point', 'aria-hidden': 'true' }),
      periode(x) ? el('small', { class: 'periode' }, periode(x)) : null, el('b', {}, x.titre),
      x.lieu ? el('span', { class: 'lieu' }, x.lieu) : null, x.enCours ? el('span', { class: 'en-cours' }, 'En cours') : null))));
}

function rangeeFrise({ titre, href, items, partie, indice, couleur, editTitre = null }) {
  return el('section', { class: 'rangee rangee-frise', style: `--i:${indice};--pc:var(${couleur})`, 'data-liste': `parcours.${partie}` }, teteRangee(titre, items.length, href, editTitre),
    frise(items.slice(0, MAX_FRISE), partie),
    items.length > MAX_FRISE ? el('a', { class: 'frise-plus', href }, `Voir tout (${items.length})`) : null);
}

/* ---------- Accueil ---------- */
function vueAccueil(c) {
  const a = c.accueil;
  const visibles = (l) => l.filter((x) => x.visible !== false);
  const domaines = visibles(a.domaines);
  const projet = a.projetPhare && c.liens.items.find((x) => x.id === a.projetPhare && x.visible !== false);
  const onglets = ongletsVisibles(c);
  const diapos = [
    ...domaines.map((x) => ({ titre: x.titre, texte: x.texte, image: x.image, lien: x.lien, externe: lienSur(x.lien) })),
    projet && { titre: projet.titre, texte: projet.description, image: mediaLien(projet),
      lien: projet.url, externe: true, bouton: projet.bouton || 'Ouvrir' },
  ].filter(Boolean);
  /* rangées d'images : ce que je fais, projets, à lire */
  const parLiens = onglets.includes('liens') ? parties(c, 'liens') : [];
  /* partages « À lire » : à part, les 3 plus récents */
  const liens = parLiens.filter((p) => p.id !== 'tous' && p.id !== 'alire').flatMap((p) => p.items.map((x) => [x, p.id]));
  /* parties() les range déjà du plus récent au plus ancien */
  const alire = (parLiens.find((p) => p.id === 'alire') || {}).items || [];
  const rangees = [
    domaines.length && rangee({ titre: 'Ce que je fais', nombre: null, cartes: domaines.map((x, i) => carteDomaine(x, i)), couleur: '--c-teal', liste: 'accueil.domaines' }),
    liens.length && rangee({ titre: 'Projets', nombre: liens.length, href: '#liens', couleur: '--c-pink',
      cartes: liens.map(([x, cat], k) => carte(x, { onglet: 'liens', partie: cat, c, indice: k })) }),
    alire.length && rangee({ titre: 'À lire', nombre: alire.length, href: format({ onglet: 'liens', sous: 'alire' }), couleur: '--c-blue',
      cartes: alire.slice(0, 3).map((x, k) => carte(x, { onglet: 'liens', partie: 'alire', c, indice: k })) }),
    /* certifications et passions : seulement dans Parcours (pas de répétition sur l'Accueil) */
  ].filter(Boolean);
  const cv = c.medias.cv && c.medias.cv.url;
  const contact = contactVisible(c);
  /* d'abord qui je suis et où aller, puis le carrousel, les repères et les rangées */
  const parcoursVisible = onglets.includes('parcours');
  const actions = [
    parcoursVisible && el('a', { class: 'btn pri', href: '#parcours' }, 'Voir mon parcours'),
    contact && popoverContact(c),
    cv && el('a', { class: parcoursVisible || contact ? 'btn' : 'btn pri', href: cv, download: c.medias.cv.nom || 'CV.pdf', target: '_blank', rel: 'noopener' }, 'Télécharger mon CV'),
  ].filter(Boolean);
  /* en-tête façon profil : couverture floutée, grande photo ronde, nom, chiffres, lieu */
  const photo = (c.medias.photo && c.medias.photo.url) || (c.medias.logo && c.medias.logo.url);
  const vis = (l) => (l || []).filter((x) => x.visible !== false);
  const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;
  const chiffres = [
    [vis(c.parcours.certifications).length, 'certificat'],
    [vis(c.liens.items).filter((x) => x.categorie === 'projets').length, 'projet'],
    [vis(c.parcours.langues).length, 'langue'],
  ].filter(([n]) => n > 0);
  const enCours = (c.parcours.formation || []).find((x) => x.visible !== false && x.enCours);
  const titrePro = enCours ? [enCours.titre, enCours.lieu].filter(Boolean).join(' · ') : '';
  const PIN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>';
  return el('section', { class: 'vt accueil' },
    el('div', { class: 'profil-couv', 'aria-hidden': 'true', style: photo ? `--photo:url("${String(photo).replace(/["\\\n\r]/g, encodeURIComponent)}")` : null },
      el('span', { class: 'couv-fond' }, couverture(c.site.couverture)),
      photo ? el('img', { class: 'profil-avatar', src: photo, alt: '', width: 120, height: 120, fetchpriority: 'high' }) : null),
    /* nom complet, puis le titre (formation en cours), comme sur un profil de réseau professionnel */
    el('h1', { class: 'salut', 'data-edit': 'site.nom', 'data-repli': c.site.nom ? null : (a.salutation || 'Amar Bouchareb') }, c.site.nom || a.salutation || 'Amar Bouchareb'),
    titrePro ? el('p', { class: 'profil-titre' }, titrePro) : null,
    el('div', { class: 'profil-infos' },
      chiffres.length ? el('p', { class: 'profil-chiffres' }, chiffres.map(([n, mot]) => el('span', {}, pluriel(n, mot)))) : null,
      c.site.surtitre ? el('span', { class: 'profil-lieu', html: PIN }, c.site.surtitre) : null),
    actions.length ? el('div', { class: 'acts' }, actions) : null,
    a.intro ? panneau('À propos', null, el('p', { class: 'intro', 'data-edit': 'accueil.intro', 'data-multiligne': '' }, a.intro), 'apropos') : null,
    diapos.length ? el('h2', { class: 'titre-section' }, 'À la une') : null,
    diapos.length ? carrousel(diapos) : null,
    sectionsParcours(c, onglets.includes('parcours')),
    rangees);
}

/* photo de couverture choisie dans l'admin : image, GIF ou vidéo.
   Vidéo acceptée sous toute forme de lien : fichier .mp4/.webm/.mov, YouTube (en fond, muet, en boucle),
   Vimeo, Google Drive (vignette tout de suite, puis la vidéo si le fichier en est une),
   ou tout autre lien sans extension (image d'abord, vidéo si l'image ne se charge pas). */
function couverture(lien) {
  const url = lienSur(lien) ? String(lien).trim() : null;
  if (!url) return null;
  const video = (src, poster) => {
    const v = el('video', { class: 'couv-media', src, muted: true, loop: true, playsinline: true, autoplay: true, preload: 'auto', poster: poster || null, 'aria-hidden': 'true' });
    v.muted = true; v.defaultMuted = true; v.play?.().catch(() => {});
    return v;
  };
  if (/\.(mp4|webm|mov|m4v|ogv)(\?|#|$)/i.test(url)) return video(url);
  const yt = idYoutube(url);
  if (yt) {
    const box = el('span', { class: 'couv-media couv-cadre' },
      el('img', { class: 'couv-media', src: `https://i.ytimg.com/vi/${yt}/hqdefault.jpg`, alt: '', decoding: 'async', fetchpriority: 'high' }));
    box.append(el('iframe', { class: 'couv-iframe', tabindex: '-1', title: 'Vidéo de couverture', allow: 'autoplay; encrypted-media', loading: 'eager', referrerpolicy: 'strict-origin-when-cross-origin',
      src: `https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&mute=1&loop=1&playlist=${yt}&controls=0&disablekb=1&modestbranding=1&playsinline=1&rel=0&iv_load_policy=3` }));
    return box;
  }
  const vimeo = /vimeo\.com\/(?:video\/)?(\d+)/.exec(url);
  if (vimeo) return el('span', { class: 'couv-media couv-cadre' }, el('iframe', { class: 'couv-iframe', tabindex: '-1', title: 'Vidéo de couverture', allow: 'autoplay',
    src: `https://player.vimeo.com/video/${vimeo[1]}?background=1&autoplay=1&muted=1&loop=1` }));
  const drive = /drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=\w+&)?id=)([\w-]{10,})/.exec(url);
  if (drive) {
    const img = el('img', { class: 'couv-media', src: `https://drive.google.com/thumbnail?id=${drive[1]}&sz=w2000`, alt: '', decoding: 'async', fetchpriority: 'high' });
    const box = el('span', { class: 'couv-media couv-cadre' }, img);
    /* si le fichier Drive est une vidéo, elle remplace la vignette dès qu'elle joue ; sinon rien ne change */
    const v = video(`https://drive.google.com/uc?export=download&id=${drive[1]}`);
    v.classList.add('couv-attente');
    v.addEventListener('playing', () => v.classList.remove('couv-attente'), { once: true });
    v.addEventListener('error', () => v.remove(), { once: true });
    box.append(v);
    return box;
  }
  const img = el('img', { class: 'couv-media', src: url, alt: '', decoding: 'async', fetchpriority: 'high' });
  if (!/\.(jpe?g|png|webp|gif|avif|svg)(\?|#|$)/i.test(url)) img.addEventListener('error', () => img.replaceWith(video(url)), { once: true });
  return img;
}

/* panneau façon profil pro : titre, lien « Tout voir », contenu */
function panneau(titre, href, contenu, classe = '') {
  return el('section', { class: `panneau ${classe}`.trim() },
    el('div', { class: 'panneau-tete' }, el('h2', {}, titre), href ? el('a', { class: 'voir', href, 'aria-label': `Tout voir : ${titre}`, html: `Tout voir${ICONES.suite}` }) : null),
    contenu);
}
const PICTOS = {
  experience: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/><path d="M2 13h20"/></svg>',
  formation: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M22 10 12 5 2 10l10 5 10-5Z"/><path d="M6 12v5c3 2 9 2 12 0v-5"/></svg>',
  competences: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3h6M10 3v6L4.5 18.5A2 2 0 0 0 6.2 21h11.6a2 2 0 0 0 1.7-2.5L14 9V3"/><path d="M7 15h10"/></svg>',
};
/* Accueil : Expérience, Formation (2 dernières), Compétences et Langues en pastilles, tirées du Parcours */
function sectionsParcours(c, visible) {
  if (!visible) return null;
  const liste = parties(c, 'parcours');
  const partie = (id) => (liste.find((p) => p.id === id) || { items: [] }).items;
  const lien = (sous) => format({ onglet: 'parcours', sous });
  const etapes = (id) => partie(id).slice(0, 2).map((x) => el('li', {},
    el('a', { class: 'etape-pro', href: format({ onglet: 'parcours', sous: id, element: x.id }) },
      el('span', { class: `pro-ico pro-${id}`, html: PICTOS[id] }),
      el('span', { class: 'pro-t' }, el('b', {}, x.titre), x.lieu ? el('span', {}, x.lieu) : null,
        el('small', {}, [periode(x), x.enCours ? 'En cours' : ''].filter(Boolean).join(' · '))))));
  const comp = partie('competences'), langues = partie('langues');
  return [
    partie('experience').length ? panneau('Expérience', lien('experience'), el('ul', { class: 'liste-pro' }, etapes('experience'))) : null,
    partie('formation').length ? panneau('Formation', lien('formation'), el('ul', { class: 'liste-pro' }, etapes('formation'))) : null,
    comp.length ? panneau('Compétences', lien('competences'), el('ul', { class: 'pastilles' }, comp.slice(0, 8).map((x) =>
      el('li', {}, el('a', { href: format({ onglet: 'parcours', sous: 'competences', element: x.id }) }, x.domaine))))) : null,
    langues.length ? panneau('Langues', null, el('ul', { class: 'pastilles' }, langues.map((x) => {
      const code = drapeauLangue(x);
      return el('li', { class: 'pastille-langue' }, code ? el('span', { class: 'drapeau', 'aria-hidden': 'true', html: drapeauSvg(code) }) : null,
        el('span', {}, el('b', {}, x.langue), x.niveau ? el('small', {}, x.niveau) : null));
    }))) : null,
  ].filter(Boolean);
}



/* ---------- Profil (en tête de Parcours) ---------- */
/* profil en accordéon façon Apple : une partie par paragraphe, une seule ouverte à la fois.
   Titre de chaque partie : une ligne « ## Mon titre » en tête du paragraphe, sinon sa première phrase. */
export function partiesProfil(texte) {
  return String(texte || '').split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean).map((x) => {
    const m = /^##\s*(.+)\n([\s\S]*)$/.exec(x) || /^##\s*(.+)$/.exec(x);
    if (m) return { titre: m[1].trim(), corps: (m[2] || '').trim() };
    const phrase = /^(.{12,110}?[.!?:])(\s+|$)([\s\S]*)$/.exec(x);
    if (phrase && phrase[3].trim()) return { titre: phrase[1].replace(/[.:]$/, ''), corps: phrase[3].trim() };
    return { titre: x.split(/\s+/).slice(0, 7).join(' ') + '…', corps: x };
  });
}
/* « Me contacter » : Popover de Liquid Glass UI (copier l'e-mail, écrire, LinkedIn, ou toute la fiche Contact) */
function popoverContact(c) {
  const hote = el('span', { class: 'popover-contact' });
  monterPopoverContact(hote, { libelle: 'Me contacter', email: c.contact.email || '', linkedin: lienSur(c.contact.linkedin) ? c.contact.linkedin : '',
    onCopier: (v) => navigator.clipboard.writeText(v).then(() => toast('E-mail copié', { type: 'success' }), () => { location.href = 'mailto:' + v; }),
    onTout: () => { location.hash = '#contact'; } });
  return hote;
}
function profil(c) {
  const { titre, texte } = c.parcours.profil;
  const reglage = c.onglets.parcours.sous.profil;
  if ((reglage && reglage.visible === false) || !String(texte || '').trim()) return null;
  const paragraphes = texte.split(/\n\s*\n/).filter((x) => x.trim()).map((x) => el('p', {}, x.trim()));
  /* texte brut : modifié sur place en mode Modifier (caché aux visiteurs) */
  const corps = el('div', { class: 'profil-texte', id: 'profilTexte', 'data-edit': 'parcours.profil.texte', 'data-multiligne': '' }, paragraphes);
  /* questions et réponses : Accordion de Liquid Glass UI (tuiles qui s'écartent pour en ouvrir une) */
  const accordeon = el('div', { class: 'accordeon' });
  monterAccordeon(accordeon, { ouvert: ['p0'], tuiles: partiesProfil(texte).map((p, i) => ({ value: 'p' + i, titre: p.titre,
    contenu: el('div', { class: 'accordeon-corps' }, p.corps.split(/\n/).filter((l) => l.trim()).map((l) => el('p', {}, l.trim()))) })) });
  return el('div', { class: 'profil' }, titre ? el('h2', { 'data-edit': 'parcours.profil.titre' }, titre) : null, accordeon, corps);
}

/* ---------- Voir tout ---------- */
/* dossier Drive : grandes vignettes, petites vignettes ou liste ; le choix est gardé sur l'appareil */
const VUES = [
  { id: 'grand', libelle: 'Grandes vignettes', icone: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.5"/></svg>' },
  { id: 'petit', libelle: 'Petites vignettes', icone: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="4.5" height="4.5" rx="1"/><rect x="9.75" y="3" width="4.5" height="4.5" rx="1"/><rect x="16.5" y="3" width="4.5" height="4.5" rx="1"/><rect x="3" y="9.75" width="4.5" height="4.5" rx="1"/><rect x="9.75" y="9.75" width="4.5" height="4.5" rx="1"/><rect x="16.5" y="9.75" width="4.5" height="4.5" rx="1"/><rect x="3" y="16.5" width="4.5" height="4.5" rx="1"/><rect x="9.75" y="16.5" width="4.5" height="4.5" rx="1"/><rect x="16.5" y="16.5" width="4.5" height="4.5" rx="1"/></svg>' },
  { id: 'liste', libelle: 'Liste', icone: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="5" height="5" rx="1"/><rect x="3" y="15" width="5" height="5" rx="1"/><path d="M11 6.5h10M11 17.5h10"/></svg>' },
];
const vueFichiers = () => { let v = null; try { v = localStorage.getItem('ab-vue-fichiers'); } catch { /* stockage bloqué */ } return VUES.some((x) => x.id === v) ? v : 'grand'; };
const choixVue = (actuelle) => el('div', { class: 'choix-vue', role: 'group', 'aria-label': 'Affichage des fichiers' },
  VUES.map((v) => el('button', { type: 'button', 'data-vue': v.id, 'aria-pressed': String(v.id === actuelle), 'aria-label': v.libelle, title: v.libelle, html: v.icone })));

function voirTout(onglet, p, c, couleur) {
  const perso = ongletPerso(c, onglet);
  const fichiers = onglet === 'portfolio' || (perso && perso.type === 'drive');
  const vue = fichiers ? vueFichiers() : null;
  const contenu = onglet === 'parcours' && FRISES.includes(p.id) ? frise(p.items, p.id)
    : el('div', { class: `grille grille-${onglet === 'parcours' ? p.id : onglet}${fichiers ? ' grille-fichiers' : ''}`, 'data-vue': vue, 'data-liste': listeDe(c, onglet, p.id) }, p.items.map((x, i) => carte(x, { onglet, partie: p.id, c, indice: i })));
  return el('section', { class: `vt vt-voir v-${onglet}`, style: `--tc:var(${couleurOnglet(c, onglet)});--pc:var(${couleur})` },
    el('header', { class: 'vt-tete' },
      el('a', { class: 'retour', href: format({ onglet }), 'aria-label': 'Retour', html: ICONES.retour }),
      el('h1', {}, p.titre), el('small', {}, nElements(p.items.length)), fichiers ? choixVue(vue) : null), contenu);
}

/* ---------- Liens, façon Bibliothèque ---------- */
function vueLiens(c, liste) {
  const cats = liste.filter((p) => p.id !== 'tous');
  const section = (...enfants) => el('section', { class: 'vt v-liens', style: `--tc:var(${COULEURS.liens})` }, enTete(c, 'liens'), enfants);
  /* catégories encore vides : visibles seulement en mode Modifier (on peut y ajouter une ressource) */
  const vides = c.liens.categories.filter((x) => x.visible !== false && !cats.some((p) => p.id === x.id)).map((x) => ({ id: x.id, titre: x.nom, items: [], vide: true }));
  const toutes = [...cats, ...vides];
  const couleur = (cat) => couleurPartie('liens', cat, Math.max(0, toutes.findIndex((p) => p.id === cat)));
  /* gestion des catégories (ajouter, renommer, supprimer, ordre) : mode Modifier seulement */
  const listeCats = el('ul', { class: 'liste-categories', 'data-liste': 'liens.categories' }, toutes.map((p) => el('li', { 'data-vide': p.vide ? '' : null }, el('a', { class: 'ligne-cat', href: format({ onglet: 'liens', sous: p.id }), style: `--pc:var(${couleur(p.id)})`, 'data-element': `liens.categories#${p.id}` },
    el('span', { class: 'ico', html: iconeType(typeDominant(p.items, c)) }), el('b', {}, p.titre), el('small', {}, String(p.items.length)), el('i', { html: ICONES.suite })))));
  /* une rangée par catégorie, avec « + Ajouter » qui range la nouvelle ressource dans cette catégorie */
  const rangees = toutes.map((p, i) => rangee({ titre: p.titre, nombre: p.items.length, href: p.items.length ? format({ onglet: 'liens', sous: p.id }) : null, indice: i, couleur: couleur(p.id),
    liste: 'liens.items', editTitre: `liens.categories#${p.id}.nom`, attrs: { 'data-categorie': p.id, 'data-vide': p.items.length ? null : '' },
    cartes: p.items.map((x, k) => carte(x, { onglet: 'liens', partie: p.id, c, indice: k })) }));
  /* Tabs de Liquid Glass UI : « Tout » ou une seule catégorie (la lentille glisse vers l'onglet choisi) */
  let filtre = null;
  if (cats.length > 1) {
    filtre = el('div', { class: 'filtre-liens' });
    const options = [{ value: 'tout', label: 'Tout' }, ...cats.map((p) => ({ value: p.id, label: p.titre }))];
    const choisir = (v) => {
      rangees.forEach((r) => { r.hidden = v !== 'tout' && r.dataset.categorie !== v; });
      vue.maj({ label: 'Catégories', options, value: v, onChange: choisir });
    };
    const vue = monterOnglets(filtre, { label: 'Catégories', options, value: 'tout', onChange: choisir });
  }
  return section(!cats.length ? el('p', { class: 'vide' }, VIDES.liens) : null, filtre, ...rangees, el('h2', { class: 'titre-categories' }, 'Catégories'), listeCats);
}

/* édition : chemin de la liste d'une partie, et chemin de son titre modifiable */
function listeDe(c, onglet, partie) {
  if (onglet === 'parcours') return `parcours.${partie}`;
  if (onglet === 'liens') return 'liens.items';
  const perso = ongletPerso(c, onglet);
  return perso && perso.type === 'rangees' ? `pages.${onglet}.rangees#${partie}.cartes` : null;
}
function titreModifiable(c, onglet, partie) {
  if (onglet === 'parcours') return `onglets.parcours.sous.${partie}.titre`;
  const perso = ongletPerso(c, onglet);
  return perso && perso.type === 'rangees' ? `pages.${onglet}.rangees#${partie}.titre` : null;
}

/* dossier protégé par mot de passe : carte cadenas (les visiteurs l'ouvrent avec le mot de passe) */
const VERROU = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';
const carteVerrou = (p) => el('button', { type: 'button', class: 'vignette doc verrou', 'data-protege': p.id, 'data-titre': p.titre, 'aria-label': `Ouvrir le dossier protégé ${p.titre}` },
  el('i', { html: VERROU }), el('b', {}, 'Dossier protégé'), el('small', {}, 'Mot de passe requis'));
/* lien ajouté à un dossier Drive */
const carteLienDossier = (l) => el('a', { class: 'vignette doc lien-dossier', href: l.url, target: '_blank', rel: 'noopener noreferrer' },
  el('i', { html: ICONES.lien }), el('b', {}, l.titre), el('small', {}, (() => { try { return new URL(l.url).hostname.replace(/^www\./, ''); } catch { return ''; } })()));

/* titre et couleur d'un onglet, intégré ou créé dans l'admin */
const titreOnglet = (c, onglet) => TITRES[onglet] || (ongletPerso(c, onglet) || {}).nom || '';
/* titre de l'onglet et phrase qui dit ce qu'on y trouve (modifiable sur place ; vide : masquée hors mode Modifier) */
function enTete(c, onglet) {
  const perso = ongletPerso(c, onglet);
  const chemin = perso ? `onglets.perso#${perso.id}.sousTitre` : `onglets.${onglet}.sousTitre`;
  const texte = (perso ? perso.sousTitre : (c.onglets[onglet] || {}).sousTitre) || '';
  return [el('h1', {}, titreOnglet(c, onglet)), el('p', { class: 'sous-titre', 'data-edit': chemin, 'data-vide': 'Une phrase qui dit ce qu\'on trouve ici' }, texte)];
}
/* formes grises qui annoncent les rangées pendant que les dossiers Drive arrivent */
const squelette = () => el('div', { class: 'squelette', 'aria-busy': 'true', 'aria-label': 'Chargement' },
  [0, 1].map(() => el('div', { class: 'sq-rangee' }, el('span', { class: 'sq sq-barre' }),
    el('div', { class: 'sq-piste' }, [0, 1, 2, 3].map(() => el('span', { class: 'sq sq-carte' }))))));
export const couleurOnglet = (c, onglet) => COULEURS[onglet] || ((ongletPerso(c, onglet) || {}).couleur || '').replace(/[^\w-]/g, '') || '--c-purple';

/* dossiers : données Drive (portfolio, galerie), null si le script est en panne, undefined tant qu'elles ne sont pas lues */
export function rendreVue(racine, c, { onglet, sous }, dossiers) {
  if (onglet === 'accueil') { racine.replaceChildren(vueAccueil(c)); return; }
  const perso = ongletPerso(c, onglet);
  const drive = onglet === 'portfolio' || (perso && perso.type === 'drive');
  if (drive && (dossiers === undefined || dossiers === null)) {
    racine.replaceChildren(el('section', { class: 'vt' }, enTete(c, onglet),
      dossiers === null ? el('p', { class: 'vide' }, `${titreOnglet(c, onglet)} momentanément indisponible.`) : squelette()));
    return;
  }
  if (drive && dossiers && dossiers.protege) {
    /* galerie Drive entièrement protégée : un seul cadenas (rangée marquée pour les outils du mode Modifier : liens, protection) */
    const verrou = rangee({ titre: 'Dossier protégé', href: format({ onglet }), indice: 1, couleur: couleurPartie(onglet, 'racine', 0), nombre: '🔒',
      cartes: [carteVerrou({ id: perso.dossierId, titre: perso.nom })], attrs: { 'data-dossier': perso.dossierId, class: 'protege' } });
    racine.replaceChildren(el('section', { class: `vt v-${onglet}`, style: `--tc:var(${couleurOnglet(c, onglet)})`, 'data-drive-racine': perso.dossierId, 'data-drive-onglet': onglet },
      enTete(c, onglet), verrou));
    return;
  }
  const liste = parties(c, onglet, dossiers || (perso ? { dossiers: [], fichiers: [] } : []));
  const racineDrive = drive ? (onglet === 'portfolio' ? (dossiers && dossiers.racine) || '' : perso.dossierId) : null;
  const n = sous ? liste.findIndex((x) => x.id === sous) : -1;
  if (n >= 0) { racine.replaceChildren(voirTout(onglet, liste[n], c, couleurPartie(onglet, sous, n))); return; }
  if (onglet === 'liens') { racine.replaceChildren(vueLiens(c, liste)); return; }
  const rangees = liste.map((x, i) => {
    const commun = { titre: x.titre, href: format({ onglet, sous: x.id }), indice: i + 1, couleur: couleurPartie(onglet, x.id, i) };
    const marques = { liste: listeDe(c, onglet, x.id), editTitre: titreModifiable(c, onglet, x.id) };
    if (drive) {
      /* dossier Drive : id (édition), cadenas s'il est protégé, liens du dossier après ses fichiers */
      const cartes = x.protege ? [carteVerrou(x)] : [...x.items.map((item, k) => carte(item, { onglet, partie: x.id, c, indice: k })), ...(x.liens || []).map(carteLienDossier)];
      return rangee({ ...commun, nombre: x.protege ? '🔒' : x.items.length, cartes,
        /* racine d'une galerie vide : rangée gardée pour y envoyer le premier fichier, masquée aux visiteurs */
        attrs: { 'data-dossier': x.id === 'racine' ? racineDrive : x.id, 'data-nom': x.nom || null, class: x.protege ? 'protege' : null,
          'data-vide': x.id === 'racine' && !x.items.length && !(x.liens || []).length ? '' : null } });
    }
    if (onglet === 'parcours' && FRISES.includes(x.id)) return rangeeFrise({ ...commun, ...marques, items: x.items, partie: x.id });
    return rangee({ ...commun, ...marques, nombre: x.items.length, cartes: x.items.map((item, k) => carte(item, { onglet, partie: x.id, c, indice: k })) });
  });
  /* galerie Drive (Portfolio…) : onglets Liquid Glass « Tout » ou un seul dossier */
  let filtreDrive = null;
  const avecCartes = rangees.filter((r) => !r.hasAttribute('data-vide'));
  if (drive && avecCartes.length > 1) {
    filtreDrive = el('div', { class: 'filtre-liens filtre-galerie' });
    const options = [{ value: 'tout', label: 'Tout' }, ...avecCartes.map((r) => ({ value: r.dataset.dossier, label: r.querySelector('h2').textContent }))];
    const choisir = (v) => {
      rangees.forEach((r) => { r.hidden = v !== 'tout' && r.dataset.dossier !== v; r.toggleAttribute('data-seul', v !== 'tout'); });
      vue.maj({ label: 'Dossiers', options, value: v, onChange: choisir });
    };
    const vue = monterOnglets(filtreDrive, { label: 'Dossiers', options, value: 'tout', onChange: choisir });
  }
  const rangeesLibres = perso && perso.type === 'rangees' ? `pages.${onglet}.rangees` : null;
  racine.replaceChildren(el('section', { class: `vt v-${onglet}`, style: `--tc:var(${couleurOnglet(c, onglet)})`, 'data-liste': rangeesLibres, 'data-drive-racine': drive ? racineDrive : null, 'data-drive-onglet': drive ? onglet : null }, enTete(c, onglet),
    onglet === 'parcours' ? profil(c) : null, filtreDrive,
    rangees.length ? rangees : el('p', { class: 'vide' }, VIDES[onglet] || 'Bientôt disponible.')));
}

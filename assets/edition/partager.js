/* « Partager un lien » comme un post : coller l'adresse, aperçu automatique (image, titre, site), ton avis,
   la catégorie en puces, une photo à toi si tu veux, puis Publier : le lien part en ligne d'un coup. */
import { el } from '../dom.js';
import { appeler } from '../api.js';
import { lienSur, nouvelId, typeLien, TYPES_LIEN } from '../model.js';
import { champMedia } from '../champ-media.js';
import { visuel } from '../media.js';
import { ouvrirFiche, fermerFiche } from '../fiche.js';

const domaine = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
/* le premier lien http(s) d'un texte partagé (Instagram, Facebook et d'autres envoient « texte + adresse ») */
export const lienDans = (t) => { const m = /https?:\/\/[^\s<>"']+/i.exec(String(t || '')); return m ? m[0].replace(/[),.;!?]+$/, '') : ''; };

/* ctx : { contenu() → brouillon, noter(chemin), rendre(), publier() → true / false } ; depart : { url, texte, titre } */
export function ouvrirPartage(ctx, depart = {}) {
  const c = ctx.contenu();
  const v = { url: lienDans(depart.url) || lienDans(depart.texte) || '', titre: '', description: '', image: '', media: null, avis: '', categorie: (c.liens.categories[0] || {}).id || '' };
  /* le texte partagé sans son adresse devient l'avis proposé */
  const reste = String(depart.texte || '').replace(v.url, '').trim();
  if (reste && reste.length < 280) v.avis = reste;
  if (depart.titre) v.titre = String(depart.titre).trim();

  const adresse = el('input', { type: 'url', name: 'url', inputmode: 'url', placeholder: 'https://…', autocomplete: 'off', value: v.url, 'aria-label': 'Adresse du lien' });
  const coller = el('button', { type: 'button', class: 'btn' }, 'Coller');
  const apercu = el('div', { class: 'post-apercu', 'aria-live': 'polite' });
  const titre = el('input', { type: 'text', name: 'titre', placeholder: 'Titre', value: v.titre, 'aria-label': 'Titre' });
  const avis = el('textarea', { name: 'avis', rows: 3, placeholder: 'Qu’en penses-tu ? (affiché sur la carte)', 'aria-label': 'Mon avis' }, v.avis);
  const puces = el('div', { class: 'post-puces', role: 'radiogroup', 'aria-label': 'Catégorie' },
    c.liens.categories.map((x) => {
      const b = el('button', { type: 'button', role: 'radio', class: 'puce', 'aria-checked': String(x.id === v.categorie), 'data-cat': x.id }, x.nom);
      b.addEventListener('click', () => { v.categorie = x.id; puces.querySelectorAll('.puce').forEach((p) => p.setAttribute('aria-checked', String(p === b))); });
      return b;
    }));
  const photo = champMedia({ valeur: null, libelle: 'Ma photo (facultatif)', cle: 'post-media', onChange: (m) => { v.media = m; dessinerApercu(); } });
  const statut = el('p', { class: 'aide', role: 'status' });
  const publier = el('button', { type: 'submit', class: 'btn pri post-publier' }, 'Publier');

  function dessinerApercu() {
    if (!lienSur(v.url)) { apercu.replaceChildren(); apercu.hidden = true; return; }
    apercu.hidden = false;
    const type = typeLien({ url: v.url, type: '' }, c);
    apercu.replaceChildren(
      visuel(v.media || v.image || null, { classe: 'post-visuel', repli: () => el('span', { class: 'post-repli' }, domaine(v.url)) }),
      el('span', { class: 'post-texte' }, el('small', {}, `${TYPES_LIEN[type] || 'Lien'} · ${domaine(v.url)}`), el('b', {}, v.titre || 'Sans titre'),
        v.description ? el('span', {}, v.description) : null));
  }

  let jeu = 0;
  async function lire() {
    const u = lienDans(adresse.value) || adresse.value.trim();
    adresse.value = u;
    v.url = u;
    if (!lienSur(u)) { statut.textContent = u ? 'Adresse web invalide.' : ''; dessinerApercu(); return; }
    const n = ++jeu;
    statut.textContent = 'Lecture de la page…';
    apercu.classList.add('charge');
    dessinerApercu();
    try {
      const r = await appeler('apercuLien', { url: u });
      if (n !== jeu) return;
      if (r.titre && !titre.value.trim()) { titre.value = r.titre; v.titre = r.titre; }
      v.description = r.description || '';
      v.image = r.image || '';
      statut.textContent = r.titre ? '' : 'Aperçu indisponible : écris un titre.';
    } catch {
      if (n === jeu) statut.textContent = 'Aperçu indisponible : écris un titre.';
    } finally {
      if (n === jeu) { apercu.classList.remove('charge'); dessinerApercu(); }
    }
  }
  adresse.addEventListener('change', lire);
  adresse.addEventListener('paste', () => setTimeout(lire));
  titre.addEventListener('input', () => { v.titre = titre.value.trim(); dessinerApercu(); });
  avis.addEventListener('input', () => { v.avis = avis.value.trim(); });
  coller.addEventListener('click', async () => {
    try { adresse.value = await navigator.clipboard.readText(); lire(); } catch { adresse.focus(); statut.textContent = 'Appui long dans le champ, puis Coller.'; }
  });

  const form = el('form', { class: 'edition-form post', novalidate: true },
    el('div', { class: 'post-ligne' }, adresse, coller), apercu, titre, avis,
    el('div', { class: 'champ' }, el('span', { class: 'etiquette' }, 'Catégorie'), puces), photo, statut,
    el('div', { class: 'acts' }, publier, el('button', { type: 'button', class: 'btn annuler' }, 'Annuler')));
  form.querySelector('.annuler').addEventListener('click', () => fermerFiche({ silencieux: true }));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    v.url = lienDans(adresse.value) || adresse.value.trim();
    v.titre = titre.value.trim();
    if (!lienSur(v.url)) { statut.textContent = 'Colle d’abord l’adresse du lien.'; adresse.focus(); return; }
    if (!v.titre) { statut.textContent = 'Écris un titre.'; titre.focus(); return; }
    const item = { id: nouvelId('u'), url: v.url, titre: v.titre, description: v.description, image: v.image, categorie: v.categorie,
      date: new Date().toISOString().slice(0, 10), bouton: '', type: '', media: v.media, avis: v.avis, visible: true };
    ctx.contenu().liens.items.unshift(item);
    ctx.noter(`liens.items#${item.id}`);
    publier.disabled = true;
    statut.textContent = 'Publication…';
    const ok = await ctx.publier();
    publier.disabled = false;
    if (ok === false) { statut.textContent = 'Pas encore en ligne : il est gardé dans tes modifications, réessaie avec « Glisser pour publier ».'; return; }
    fermerFiche({ silencieux: true });
    ctx.rendre();
    location.hash = '#liens';
  });

  ouvrirFiche({ titre: 'Partager un lien', corps: form });
  dessinerApercu();
  if (v.url) lire(); else adresse.focus();
}

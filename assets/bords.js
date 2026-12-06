/* Flèches des rangées et du carrousel : posées sur les bords de l'écran, chacune visible seulement s'il reste des cartes de son côté. */
/* data-gauche / data-droite sur le cadre : il reste des cartes de ce côté (la flèche correspondante s'affiche) */
export function bords(cadre, piste) {
  const max = piste.scrollWidth - piste.clientWidth;
  cadre.toggleAttribute('data-gauche', piste.scrollLeft > 4);
  cadre.toggleAttribute('data-droite', max > 4 && piste.scrollLeft < max - 4);
}
export function suivreBords(cadre, piste) {
  let image = 0;
  piste.addEventListener('scroll', () => { cancelAnimationFrame(image); image = requestAnimationFrame(() => bords(cadre, piste)); }, { passive: true });
}

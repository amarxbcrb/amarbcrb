/* Parcours animé : la ligne de la frise se trace au défilement et allume chaque point, les cartes des rangées
   grossissent en entrant à l'écran, le texte du profil s'ouvre en douceur ; rien de tout ça en mouvement réduit. */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { demarrer } from './helpers.mjs';

let env;
before(async () => { env = await demarrer(); });
after(async () => { await env.fermer(); });

const animations = (p) => p.evaluate(() => {
  const nom = (s, pseudo) => { const x = document.querySelector(s); return x ? getComputedStyle(x, pseudo).animationName : null; };
  return { trait: nom('#vue .frise', '::after'), point: nom('#vue .point'), carte: nom('#vue .rangee .piste > .carte') };
});

test('Parcours : frise qui se trace, points qui s\'allument, cartes qui entrent', async () => {
  const p = await env.page({ chemin: '/#parcours', mouvementReduit: false });
  const a = await animations(p);
  assert.match(a.trait, /trait/);
  /* chaque point s'allume (bond) quand son étape arrive à l'écran */
  await p.evaluate(() => document.querySelector('#vue .frise li.etape').scrollIntoView({ block: 'center' }));
  await p.waitForFunction(() => getComputedStyle(document.querySelector('#vue .frise .point')).animationName === 'point-bond');
  assert.match(a.carte, /carte-entre/);
  /* tuile de l'Accordion du kit : elle s'ouvre et montre sa réponse */
  await p.click('#vue .profil .accordeon [data-glass-accordion-item]:nth-child(2) button');
  await p.waitForSelector('#vue .profil .accordeon [data-glass-accordion-item]:nth-child(2) .accordeon-corps', { state: 'visible' });
  assert.deepEqual(p.erreurs, []);
});

test('Parcours en mouvement réduit : aucune de ces animations', async () => {
  const p = await env.page({ chemin: '/#parcours' });
  const a = await animations(p);
  assert.equal(a.trait, 'none');
  assert.equal(a.point, 'none');
  assert.doesNotMatch(a.carte, /carte-entre/);
});

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { demarrer } from './helpers.mjs';

const DEFAUT = () => JSON.parse(readFileSync(new URL('../content/default.json', import.meta.url), 'utf8'));

let env;
before(async () => {
  env = await demarrer();
  env.faux.etat.portfolio.dossiers = [{ id: 'dp', nom: '1 - Posters', fichiers: [{ id: 'p1', nom: 'Variole-poster.jpg', type: 'image/jpeg', apercu: '/favicon-512x512.png?p1', lien: 'https://drive.google.com/file/d/p1/view' }] }];
});
after(async () => { await env.fermer(); });
const reinit = () => { const c = DEFAUT(); env.faux.etat.contenu = c; env.faux.etat.version = c.version; };

test('bouton recherche ouvre le panneau, focus dans le champ', async () => {
  reinit();
  const p = await env.page();
  assert.equal(await p.isVisible('#recherche'), false);
  await p.click('.nav-search');
  await p.waitForSelector('#recherche', { state: 'visible' });
  assert.equal(await p.evaluate(() => !!document.activeElement.closest('#rechChamp') && document.activeElement.tagName), 'INPUT');
  assert.equal(await p.getAttribute('#recherche', 'role'), 'dialog');
});

test('taper "elisa" → résultat Compétence, clic → #parcours/competences, panneau fermé', async () => {
  reinit();
  const p = await env.page();
  await p.click('.nav-search');
  await p.fill('#rechChamp input', 'elisa');
  await p.waitForSelector('#rechChamp [role="option"]');
  const premier = p.locator('#rechChamp [role="option"]').first();
  assert.match(await premier.innerText(), /Immunologie[\s\S]*Compétence/i);
  await premier.click();
  await p.waitForFunction(() => location.hash === '#parcours/competences/c3');
  assert.equal(await p.isVisible('#recherche'), false);
  await p.waitForSelector('#fiche', { state: 'visible' });
  assert.equal(await p.innerText('#ficheTitre'), 'Immunologie');
});

test('taper un nom de fichier du portfolio → ouvre portfolio/<dossier>', async () => {
  reinit();
  const p = await env.page();
  await p.click('.nav-search');
  await p.fill('#rechChamp input', 'variole');
  await p.waitForSelector('#rechChamp [role="option"]');
  assert.match(await p.locator('#rechChamp [role="option"]').first().innerText(), /Variole-poster\.jpg[\s\S]*Posters/i);
  await p.locator('#rechChamp [role="option"]').first().click();
  await p.waitForFunction(() => location.hash === '#portfolio/dp');
  await p.waitForSelector('#vue .vignette');
});

test('Échap ferme, focus rendu au bouton', async () => {
  reinit();
  const p = await env.page();
  await p.click('.nav-search');
  await p.waitForSelector('#recherche', { state: 'visible' });
  await p.keyboard.press('Escape');
  assert.equal(await p.isVisible('#recherche'), false);
  assert.equal(await p.evaluate(() => document.activeElement.classList.contains('nav-search')), true);
});

test('aucun résultat → « Aucun résultat » dans le champ de recherche du kit', async () => {
  reinit();
  const p = await env.page();
  await p.click('.nav-search');
  await p.fill('#rechChamp input', 'zzzqqq');
  await p.waitForSelector('#rechChamp :text("Aucun résultat")', { state: 'visible' });
  assert.equal(await p.locator('#rechChamp [role="option"]').count(), 0);
  assert.deepEqual(p.erreurs, []);
});

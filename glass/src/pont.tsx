// Pont entre le site (JavaScript simple) et le moteur Liquid Glass UI (React + WebGL2).
// Le kit dit : « mets <GlassLayer /> en premier enfant d'un élément marqué data-glass-host ».
// Ce pont le fait pour les éléments que le site crée lui-même : une seule racine React,
// un portail <GlassLayer> par élément, avec les réglages des composants du kit
// (GlassButton, GlassButtonGroup, GlassCard, GlassAccordion, GlassToast).
// Les fichiers de ./liquid-glass sont copiés tels quels du kit (MIT, github.com/bilalgursen/liquid-glass).

import { useLayoutEffect, useRef, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import { createRoot } from 'react-dom/client'

import { getGlassEngine } from './liquid-glass/engine'
import { GlassLayer, type GlassLayerProps, type GlassOptics } from './liquid-glass/glass-layer'

/* GlassCard : réglages de glass-card.tsx */
const CARTE: GlassOptics = {
  bendMode: 'radial', borderColor: '#000000', borderAlpha: 0, borderWidth: 0.95, outlineColor: '#000000', outlineAlpha: 0, outlineWidth: 0.1,
  frostMix: 1, frostEdge: 1, saturation: 1.5, refraction: 1, bendDepth: 0.7, bendCurve: 12, dispersion: 0, magnify: 0, light: 0, cursorLight: false, shadow: 0,
  dark: { tintColor: '#282828', tint: 0.62, borderColor: '#ffffff', borderAlpha: 0.45, outlineColor: '#000000', outlineAlpha: 0.17 },
}
/* GlassAccordion : réglages de glass-accordion.tsx (verre dépoli des panneaux) */
const PANNEAU: GlassOptics = {
  bendMode: 'radial', borderColor: '#000000', borderAlpha: 0.08, borderWidth: 0.3, frostMix: 0.89, frostEdge: 1.15, saturation: 1.5,
  refraction: 1, bendDepth: 0.7, bendCurve: 12, dispersion: 0, magnify: 0, light: 0, cursorLight: false, shadow: 0,
  dark: { tintColor: '#282828', tint: 0.62, borderColor: '#ffffff', borderAlpha: 0.2 },
}

type Profil = GlassLayerProps
const PROFILS: Record<string, Profil> = {
  bouton: { material: 'clear' }, // GlassButton
  teinte: { material: 'tinted' }, // GlassButton material="tinted"
  groupe: { material: 'clear' }, // GlassButtonGroup
  carte: { material: 'clear', tint: 0.85, blur: 3, swell: false, optics: CARTE }, // GlassCard
  panneau: { material: 'clear', tint: 0.6, blur: 10.25, swell: false, optics: PANNEAU }, // GlassAccordion / GlassToast
}

/* Ce qui reçoit le verre sur le site : sélecteur → profil (le premier qui correspond gagne). */
const REGLES: [string, string][] = [
  ['.diapo .btn', 'bouton'],
  ['.btn.pri', 'teinte'],
  ['.ct .cp', 'bouton'],
  ['.btn', 'bouton'],
  ['.nav-in', 'groupe'],
  ['.nav-search', 'bouton'],
  ['.piste-fleche', 'bouton'],
  ['.points-verre', 'groupe'],
  ['.fleches > button', 'bouton'],
  ['.lbx', 'bouton'],
  ['.lbn', 'groupe'],
  ['.retour', 'bouton'],
  ['.rech-fermer', 'bouton'],
  ['.carte:not(.diapo):not(.carte-resume)', 'carte'],
  ['.box', 'panneau'],
  ['#bandeauAdmin', 'panneau'],
]
const TOUS = REGLES.map(([s]) => s).join(',')

/* --- registre des hôtes, lu par la racine React --- */
const hotes = new Map<Element, string>()
let version = 0
const abonnes = new Set<() => void>()
const prevenir = () => { version++; abonnes.forEach((f) => f()) }
const abonner = (f: () => void) => { abonnes.add(f); return () => abonnes.delete(f) }

function profilDe(e: Element): string | null {
  if (e.closest('[data-sans-verre],[data-lg-ilot],#fiche')) return null
  for (const [s, p] of REGLES) if (e.matches(s)) return p
  return null
}

function examiner(racine: ParentNode) {
  let change = false
  const liste: Element[] = []
  if (racine instanceof Element && racine.matches(TOUS)) liste.push(racine)
  racine.querySelectorAll?.(TOUS).forEach((e) => liste.push(e))
  for (const e of liste) {
    const p = profilDe(e)
    if (p && hotes.get(e) !== p) { hotes.set(e, p); change = true }
  }
  return change
}

function nettoyer() {
  let change = false
  for (const e of hotes.keys()) if (!e.isConnected) { hotes.delete(e); change = true }
  return change
}

/* Un verre : portail de <GlassLayer> dans l'hôte, toujours remis en premier enfant
   (le site remplace parfois le contenu d'un bouton, ce qui retirerait le canvas). */
function Verre({ hote, profil }: { hote: Element; profil: string }) {
  const garde = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => {
    hote.setAttribute('data-glass-host', '')
    hote.setAttribute('data-verre', profil)
    const cv = () => [...hote.children].find((c) => c instanceof HTMLCanvasElement && c.getAttribute('aria-hidden') === 'true' && !c.classList.contains('nav-cv')) as HTMLCanvasElement | undefined
    let canvas = cv()
    const placer = () => {
      if (!canvas) canvas = cv()
      if (canvas && hote.firstChild !== canvas) hote.prepend(canvas)
    }
    placer()
    const mo = new MutationObserver(placer)
    mo.observe(hote, { childList: true })
    return () => { mo.disconnect(); hote.removeAttribute('data-glass-host'); hote.removeAttribute('data-verre') }
  }, [hote, profil])
  return createPortal(<GlassLayer {...PROFILS[profil]} />, hote)
}

function Racine() {
  useSyncExternalStore(abonner, () => version)
  return <>{[...hotes].map(([h, p]) => <Verre key={keyDe(h) + p} hote={h} profil={p} />)}</>
}
const cles = new WeakMap<Element, string>()
let n = 0
const keyDe = (h: Element) => { let k = cles.get(h); if (!k) { k = 'v' + n++; cles.set(h, k) } return k }

function demarrer() {
  const html = document.documentElement
  /* téléphone peu puissant (classe « leger » posée par le site) ou pas de WebGL2 : le site garde son look CSS */
  if (html.classList.contains('leger') || !getGlassEngine()) return
  html.classList.add('lg-on')
  const boite = document.createElement('div')
  boite.id = 'lg-racine'
  boite.hidden = true
  document.body.append(boite)
  const racine = createRoot(boite)
  racine.render(<Racine />)
  examiner(document.body)
  prevenir()
  let attente = 0
  const mo = new MutationObserver((muts) => {
    let change = false
    for (const m of muts) {
      if (m.type === 'attributes') { if (m.target instanceof Element && examiner(m.target)) change = true; continue }
      m.addedNodes.forEach((x) => { if (x instanceof Element && !(x instanceof HTMLCanvasElement) && examiner(x)) change = true })
      m.removedNodes.forEach((x) => { if (!(x instanceof HTMLCanvasElement)) change = true })
    }
    if (!change) return
    cancelAnimationFrame(attente)
    attente = requestAnimationFrame(() => { nettoyer(); prevenir() })
  })
  mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] })
  /* garde-fou : si l'appareil n'arrive pas à suivre (trop d'images lentes), le verre WebGL s'arrête et le site
     passe en mode léger, retenu pour les visites suivantes */
  surveiller(() => {
    mo.disconnect()
    racine.unmount()
    boite.remove()
    html.classList.remove('lg-on')
    html.classList.add('leger')
    try { localStorage.setItem('ab-leger', '1') } catch { /* stockage refusé */ }
  })
}

function surveiller(arreter: () => void) {
  if (navigator.webdriver && !(window as unknown as { __mesurerFps?: boolean }).__mesurerFps) return
  /* on mesure pendant les défilements (au repos tout est fluide) : 90 images ou 2,5 s de défilement suffisent */
  let avant = 0, total = 0, duree = 0, lentes = 0, bouge = 0, boucle = 0
  const image = (t: number) => {
    boucle = 0
    if (avant && t - avant < 1000) { total++; duree += t - avant; if (t - avant > 34) lentes++ }
    avant = t
    if (total >= 90 || duree >= 2500) {
      removeEventListener('scroll', defile, true)
      /* moins de 25 images par seconde en moyenne, ou plus de la moitié des images en retard */
      if (total / (duree / 1000) < 25 || lentes / total > 0.5) arreter()
      return
    }
    if (performance.now() - bouge < 200) boucle = requestAnimationFrame(image)
    else avant = 0
  }
  const defile = () => { bouge = performance.now(); if (!boucle) boucle = requestAnimationFrame(image) }
  addEventListener('scroll', defile, { capture: true, passive: true })
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', demarrer, { once: true })
else demarrer()

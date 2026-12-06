// API du verre liquide pour le site (JavaScript simple). Le site importe ces fonctions depuis
// /assets/glass.js ; chacune monte un vrai composant Liquid Glass UI (copié tel quel dans
// ./liquid-glass) dans un élément du site. Rien ne touche la page au chargement du module,
// sauf le pont (./pont), qui pose le verre sur les boutons, cartes et barres du site.

import { useCallback, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { createRoot, type Root } from 'react-dom/client'

import { GlassActionButton, GlassButtonGroup, GlassButtonGroupItem, GlassSlideToConfirm, GlassTabs } from './liquid-glass'
import { GlassAccordion, GlassAccordionContent, GlassAccordionItem, GlassAccordionTrigger } from './liquid-glass/glass-accordion'
import { GlassDialog, GlassDialogContent, GlassDialogTitle } from './liquid-glass/glass-dialog'
import { GlassMenu, GlassMenuContent, GlassMenuGroup, GlassMenuLabel, GlassMenuRadioGroup, GlassMenuRadioItem, GlassMenuTrigger } from './liquid-glass/glass-menu'
import { GlassPopover, GlassPopoverClose, GlassPopoverContent, GlassPopoverDescription, GlassPopoverTitle, GlassPopoverTrigger } from './liquid-glass/glass-popover'
import { GlassSearch, type GlassSearchLayer } from './liquid-glass/glass-search'
import { sweepFrom, sweepPage } from './liquid-glass/glass-sweep'
import { GlassToaster, toast as toastKit } from './liquid-glass/glass-toast'
import './pont'

/* ---------- outils ---------- */
const racines = new WeakMap<Element, Root>()
/** Monte (ou met à jour) un composant React dans un élément du site. */
function monter(el: Element, noeud: ReactNode) {
  let r = racines.get(el)
  if (!r) { r = createRoot(el); racines.set(el, r); el.setAttribute('data-lg-ilot', '') }
  /* Dans la page : tout de suite (le code du site cherche ces éléments juste après).
     Pas encore dans la page (une vue que le site construit avant de l'afficher) : au premier
     dessin où il y est, car les composants mesurent leur texte et leur taille en montant. */
  let dernier = noeud
  let attend = false
  const dessiner = () => flushSync(() => r!.render(dernier))
  const plusTard = () => {
    if (attend) return
    attend = true
    let n = 0
    const voir = () => { if (el.isConnected) { attend = false; dessiner() } else if (n++ < 600) requestAnimationFrame(voir); else attend = false }
    requestAnimationFrame(voir)
  }
  const rendre = (x: ReactNode) => { dernier = x; if (el.isConnected) dessiner(); else plusTard() }
  rendre(noeud)
  return {
    maj: rendre,
    demonter: () => { r!.unmount(); racines.delete(el); el.removeAttribute('data-lg-ilot') },
  }
}
/** Un nœud DOM du site posé dans un composant (le contenu reste celui que le site a créé). */
function Noeud({ n, as: Tag = 'span' }: { n: Node | null | undefined; as?: 'span' | 'div' }) {
  const r = useRef<HTMLElement>(null)
  useLayoutEffect(() => { if (r.current && n) r.current.replaceChildren(n) }, [n])
  return <Tag ref={r as never} style={{ display: 'contents' }} />
}
const svg = (html: string) => <span aria-hidden style={{ display: 'contents' }} dangerouslySetInnerHTML={{ __html: html }} />

/* ---------- Sweep : changement de thème ---------- */
/* le tour du thème du site du kit (glimm.dev/demos/theme, MIT), avec ses nombres (docs sweepPage, « A turn of its own ») */
const TOUR = { gather: 620, hold: 1, strike: 1, snap: 440, release: 220, run: 2700, tight: 28, curve: 0.12, alpha: 1.1, brightness: 1.15, dim: 1.15, swell: 0.15, tones: 0, soft: 1.2, dusk: 0.09 }
/** Change le thème derrière une bande de couleur venue du haut ; sans WebGL, vues animées ou mouvement : tout de suite. */
export function tournerTheme(bouton: Element | null, changer: () => void) {
  if (!bouton || !sweepPage({ ...sweepFrom(bouton, 'top'), tune: TOUR, work: Promise.resolve(), change: changer })) changer()
}

/* ---------- Toast ---------- */
let toaster: ReturnType<typeof monter> | null = null
export function toast(message: string, options: { type?: 'success' | 'info' | 'warning' | 'error'; description?: string } = {}) {
  if (!toaster) {
    const boite = document.createElement('div')
    boite.id = 'lg-toasts'
    document.body.append(boite)
    toaster = monter(boite, <GlassToaster side="top" align="center" title="Notifications" aria-label="Notifications" labels={{ less: 'Réduire', clear: 'Effacer' }} />)
  }
  const { type, description } = options
  return type ? toastKit[type](message, { description }) : toastKit(message, { description })
}

/* ---------- En-tête : groupe Thème + Contact, Menu du thème ---------- */
export type Theme = 'light' | 'dark' | 'auto'
type Outils = { theme: Theme; icone: string; contact: boolean; iconeContact: string; onTheme: (t: Theme, bouton: Element | null) => void; onContact: () => void }
export function monterOutils(el: Element, p: Outils) {
  const vue = (q: Outils) => <OutilsVue {...q} />
  const h = monter(el, vue(p))
  return { maj: (q: Outils) => h.maj(vue(q)) }
}
function OutilsVue({ theme, icone, contact, iconeContact, onTheme, onContact }: Outils) {
  const bouton = useRef<HTMLButtonElement>(null)
  const [ouvert, setOuvert] = useState(false)
  return (
    <GlassButtonGroup aria-label="Préférences" size="lg" className="tools">
      <GlassMenu open={ouvert} onOpenChange={setOuvert}>
        <GlassMenuTrigger asChild>
          <GlassButtonGroupItem id="themeBtn" ref={bouton} aria-label="Changer de thème" title="Thème" className="size-11 h-11 min-w-11 px-0">
            {svg(icone)}
          </GlassButtonGroupItem>
        </GlassMenuTrigger>
        <GlassMenuContent align="end" className="min-w-52">
          <GlassMenuGroup>
            <GlassMenuLabel>Thème</GlassMenuLabel>
            <GlassMenuRadioGroup value={theme} onValueChange={(v) => { setOuvert(false); onTheme(v as Theme, bouton.current ?? document.getElementById('themeBtn')) }}>
              <GlassMenuRadioItem value="light">Clair</GlassMenuRadioItem>
              <GlassMenuRadioItem value="dark">Sombre</GlassMenuRadioItem>
              <GlassMenuRadioItem value="auto">Automatique</GlassMenuRadioItem>
            </GlassMenuRadioGroup>
          </GlassMenuGroup>
        </GlassMenuContent>
      </GlassMenu>
      {contact && (
        <GlassButtonGroupItem id="contactBtn" aria-label="Contact" title="Contact" className="size-11 h-11 min-w-11 px-0" onClick={onContact}>
          {svg(iconeContact)}
        </GlassButtonGroupItem>
      )}
    </GlassButtonGroup>
  )
}

/* ---------- Popover : « Me contacter » de l'accueil ---------- */
type Contact = { libelle: string; email?: string; linkedin?: string; onCopier: (v: string) => void; onTout: () => void }
export function monterPopoverContact(el: Element, p: Contact) {
  return monter(el, (
    <GlassPopover>
      <GlassPopoverTrigger>{p.libelle}</GlassPopoverTrigger>
      <GlassPopoverContent className="w-72">
        <GlassPopoverTitle>Me contacter</GlassPopoverTitle>
        <GlassPopoverDescription>{p.email || 'Mes coordonnées'}</GlassPopoverDescription>
        <div className="mt-3 flex flex-col gap-2">
          {p.email && <GlassPopoverClose onClick={() => p.onCopier(p.email!)}>Copier l'e-mail</GlassPopoverClose>}
          {p.email && <GlassPopoverClose onClick={() => { location.href = 'mailto:' + p.email }}>Écrire un e-mail</GlassPopoverClose>}
          {p.linkedin && <GlassPopoverClose onClick={() => window.open(p.linkedin, '_blank', 'noopener')}>LinkedIn</GlassPopoverClose>}
          <GlassPopoverClose variant="solid" onClick={p.onTout}>Tout voir</GlassPopoverClose>
        </div>
      </GlassPopoverContent>
    </GlassPopover>
  ))
}

/* ---------- Action Button ---------- */
type Action = { size?: 'sm' | 'md' | 'lg'; material?: 'clear' | 'tinted'; libelle: string; enCours?: string; reussi?: string; echec?: string; icone?: string; onAction: () => unknown; className?: string; attrs?: Record<string, string> }
export function monterBoutonAction(el: Element, p: Action) {
  return monter(el, (
    <GlassActionButton
      size={p.size ?? 'md'} material={p.material} className={p.className} pendingLabel={p.enCours} successLabel={p.reussi} errorLabel={p.echec} resetAfter={2200}
      icon={p.icone ? svg(p.icone) : undefined} onAction={p.onAction} {...(p.attrs ?? {})}
    >
      {p.libelle}
    </GlassActionButton>
  ))
}

/* ---------- Accordion (tuiles) ---------- */
type Tuile = { value: string; titre: string; contenu: Node }
export function monterAccordeon(el: Element, p: { tuiles: Tuile[]; ouvert?: string[] }) {
  return monter(el, (
    <GlassAccordion variant="tiles" defaultValue={p.ouvert ?? []} className="w-full">
      {p.tuiles.map((t) => (
        <GlassAccordionItem key={t.value} value={t.value}>
          <GlassAccordionTrigger>{t.titre}</GlassAccordionTrigger>
          <GlassAccordionContent><Noeud n={t.contenu} as="div" /></GlassAccordionContent>
        </GlassAccordionItem>
      ))}
    </GlassAccordion>
  ))
}

/* ---------- Tabs ---------- */
type Onglets = { label: string; options: { value: string; label: string }[]; value: string; onChange: (v: string) => void }
export function monterOnglets(el: Element, p: Onglets) {
  const vue = (q: Onglets) => <GlassTabs aria-label={q.label} size="md" value={q.value} onValueChange={(v) => v && q.onChange(String(v))} options={q.options} />
  const h = monter(el, vue(p))
  return { maj: (q: Onglets) => h.maj(vue(q)) }
}

/* ---------- Slide to Confirm ---------- */
type Glisser = { texte: string; enCours: string; reussi: string; echec: string; onConfirm: () => unknown; className?: string }
export function monterGlisser(el: Element, p: Glisser) {
  return monter(el, (
    <GlassSlideToConfirm size="sm" className={p.className} pendingLabel={p.enCours} successLabel={p.reussi} errorLabel={p.echec} resetAfter={1800} onConfirm={p.onConfirm}>
      {p.texte}
    </GlassSlideToConfirm>
  ))
}

/* ---------- Search ---------- */
export type Couche = { value: string; label: string; icone: string; items: { value: string; label: string; description?: string; keywords?: string[] }[] }
type Recherche = { couches: Couche[]; onChoix: (valeur: string, couche: string) => unknown; placeholder?: string; className?: string; arrive?: boolean }
export function monterRecherche(el: Element, p: Recherche) {
  const layers: GlassSearchLayer[] = p.couches.map((c) => ({ value: c.value, label: c.label, icon: svg(c.icone), items: c.items }))
  return monter(el, (
    <GlassSearch
      label="Rechercher dans le site" placeholder={p.placeholder ?? 'Rechercher dans le site'} className={p.className}
      arrive={p.arrive} empty="Aucun résultat" layers={layers} onAction={(item, layer) => p.onChoix(item.value, layer.value)}
    />
  ))
}

/* ---------- Dialog : les fiches du site ---------- */
type Fiche = { titre: HTMLElement; tete: HTMLElement; corps: HTMLElement; reserve: HTMLElement; onFermer: () => void }
let fiche: { h: ReturnType<typeof monter>; p: Fiche } | null = null
function FicheVue({ p, ouverte }: { p: Fiche; ouverte: boolean }) {
  /* la tête et le corps du site entrent dans le panneau, et retournent dans leur réserve quand il est parti */
  const place = useCallback((ici: HTMLDivElement | null) => {
    if (ici) ici.replaceChildren(p.tete, p.corps)
    else p.reserve.append(p.tete, p.corps)
  }, [p])
  return (
    <GlassDialog open={ouverte} onOpenChange={(o) => { if (!o) p.onFermer() }}>
      <GlassDialogContent id="fiche" className="fiche-panneau w-[min(40rem,calc(100%-2rem))] gap-0 p-0">
        <GlassDialogTitle className="sr-only">{p.titre.textContent}</GlassDialogTitle>
        <div ref={place} className="flex min-h-0 flex-1 flex-col" />
      </GlassDialogContent>
    </GlassDialog>
  )
}
export function ouvrirDialogue(p: Fiche) {
  if (!fiche) {
    const boite = document.createElement('div')
    boite.id = 'lg-fiche'
    document.body.append(boite)
    fiche = { h: monter(boite, null), p }
  }
  fiche.p = p
  flushSync(() => fiche!.h.maj(<FicheVue p={p} ouverte />))
}
export function fermerDialogue() {
  if (fiche) fiche.h.maj(<FicheVue p={fiche.p} ouverte={false} />)
}


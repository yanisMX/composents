import { CATALOG, type CatalogEntry } from "./catalog"

/**
 * Classement du studio par type d'élément, indépendant du dossier source.
 * L'ordre des noms est l'ordre d'affichage.
 */
const SECTION_NAMES = {
  Boutons: [
    "button",
    "split-button",
    "button-stateful",
    "action-swap",
    "confirm-morph",
    "hold-action-button",
    "slide-action-button",
    "copy-button",
    "like-button",
    "theme-switch-eclipse",
    "bloom-menu",
    "shimmer-button",
    "button-metallic",
    "magnetic-button",
    "expanding-arrow-button",
  ],
  "Champs & saisie": [
    "input",
    "otp-input",
    "password-strength",
    "tag-input",
    "scrub-input",
    "inline-edit",
    "shortcut-recorder",
    "file-dropzone",
  ],
  "Sélection & réglages": [
    "switch",
    "segmented-control",
    "morph-select",
    "color-selector",
    "adaptive-stepper",
    "elastic-slider",
    "range-slider-fluid",
    "task-check",
    "star-rating",
    "poll-vote",
    "reactions",
  ],
  Navigation: [
    "navbar",
    "page-header",
    "site-footer",
    "breadcrumb",
    "pagination",
    "tabs",
    "expandable-tabs",
    "dock",
    "command-palette",
  ],
  "Menus & fenêtres": [
    "dropdown-menu",
    "popover",
    "tooltip",
    "dialog",
    "drawer",
    "bottom-sheet",
  ],
  "Cartes & conteneurs": [
    "card",
    "expandable-card",
    "spotlight-card",
    "tilt-card-3d",
    "bento-grid",
    "bouncy-accordion",
    "resizable-panels",
    "device-mockup",
    "before-after-slider",
  ],
  "Données & listes": [
    "data-table",
    "metric-card",
    "gauge",
    "usage-meter",
    "sparkline",
    "donut-chart",
    "activity-heatmap",
    "timeline",
    "file-tree",
    "json-viewer",
    "code-block",
    "swipe-actions",
  ],
  "Statuts & retours": [
    "alert",
    "badge",
    "avatar",
    "kbd",
    "toast",
    "notification-stack",
    "dynamic-island",
    "status-icon",
    "loader",
    "empty-state",
    "onboarding-checklist",
  ],
  "Textes & nombres": [
    "text-reveal",
    "text-morph",
    "text-shimmer",
    "text-scramble",
    "wave-text",
    "slot-text",
    "number-ticker",
    "digit-swap",
  ],
  "Sections de page": [
    "hero-section",
    "cta-section",
    "pricing-cards",
    "plan-comparison",
    "comparison-table",
    "testimonials-grid",
    "stats-banner",
    "faq-accordion",
    "changelog-feed",
    "newsletter-signup",
    "not-found-terminal",
  ],
  "IA & agents": [
    "prompt-input",
    "chat-message",
    "model-selector",
    "reasoning-panel",
    "thinking-shimmer",
    "agent-progress",
    "tool-call-card",
    "todo-list",
    "citations",
    "image-generation",
    "voice-orb",
  ],
  "Effets & 3D": [
    "marquee",
    "border-beam",
    "animated-beam",
    "confetti",
    "click-burst",
    "floating-orb-3d",
    "interactive-scene-3d",
  ],
} satisfies Record<string, string[]>

/** Composants trop larges pour une demi-colonne : ils prennent toute la ligne. */
export const WIDE_NAMES = new Set<string>([
  ...SECTION_NAMES["Sections de page"],
  "navbar",
  "page-header",
  "site-footer",
  "bento-grid",
  "device-mockup",
])

export interface Section {
  label: string
  items: CatalogEntry[]
}

const byName = new Map(CATALOG.map((item) => [item.name, item]))
const classified = new Set<string>(Object.values(SECTION_NAMES).flat())
/** Un composant oublié dans la liste reste visible ici. */
const unclassified = CATALOG.filter((item) => !classified.has(item.name))

export const SECTIONS: Section[] = [
  ...Object.entries(SECTION_NAMES).map(([label, names]) => ({
    label,
    items: names.flatMap((name) => byName.get(name) ?? []),
  })),
  { label: "À classer", items: unclassified },
].filter((section) => section.items.length > 0)

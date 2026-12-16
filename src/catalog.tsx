import * as React from "react"
import {
  Activity,
  AlertTriangle,
  Bot,
  Box,
  Cpu,
  FolderKanban,
  Github,
  Home,
  Info,
  Layers,
  Mail,
  Search,
  Settings,
  Sparkles,
  Terminal,
  Users,
  Wand2,
  Zap,
} from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import {
  Avatar,
  AvatarFallback,
  AvatarGroup,
} from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

import { BentoCard, BentoGrid } from "@/components/blocks/bento-grid"
import { IphoneMockup, MacbookMockup } from "@/components/blocks/device-mockup"
import { FaqAccordion, type FaqItem } from "@/components/blocks/faq-accordion"
import { HeroSection } from "@/components/blocks/hero-section"
import { Navbar } from "@/components/blocks/navbar"
import { PricingCards, type PricingTier } from "@/components/blocks/pricing-cards"
import { StatsBanner, type StatItem } from "@/components/blocks/stats-banner"
import {
  TestimonialsGrid,
  type TestimonialItem,
} from "@/components/blocks/testimonials-grid"

import {
  CommandPalette,
  type CommandItem,
} from "@/components/app/command-palette"
import { DataTable, type DataTableColumn } from "@/components/app/data-table"
import { Drawer } from "@/components/app/drawer"
import { FileDropzone } from "@/components/app/file-dropzone"
import {
  FileTree,
  FileTreeFile,
  FileTreeFolder,
} from "@/components/app/file-tree"
import {
  NotificationStack,
  type NotificationStackItem,
} from "@/components/app/notification-stack"
import { OTPInput, type OTPStatus } from "@/components/app/otp-input"
import { Sparkline } from "@/components/app/sparkline"
import { useToast } from "@/components/app/toast"

import { ChatMessage } from "@/components/ai/chat-message"
import {
  Citation,
  Citations,
  CitationStack,
  type CitationItem,
} from "@/components/ai/citations"
import {
  ModelSelector,
  type ModelOption,
} from "@/components/ai/model-selector"
import {
  PromptInput,
  type PromptAttachment,
} from "@/components/ai/prompt-input"
import { ReasoningPanel } from "@/components/ai/reasoning-panel"
import { ToolCallCard } from "@/components/ai/tool-call-card"
import { VoiceOrb } from "@/components/ai/voice-orb"

import { AnimatedBeam } from "@/components/motion/animated-beam"
import { BeforeAfterSlider } from "@/components/motion/before-after-slider"
import { BorderBeam } from "@/components/motion/border-beam"
import { Dock, DockIcon } from "@/components/motion/dock"
import {
  DynamicIsland,
  DynamicIslandView,
} from "@/components/motion/dynamic-island"
import { HoldActionButton } from "@/components/motion/hold-action-button"
import { MagneticButton } from "@/components/motion/magnetic-button"
import { Marquee } from "@/components/motion/marquee"
import { NumberTicker } from "@/components/motion/number-ticker"
import { ShimmerButton } from "@/components/motion/shimmer-button"
import { SpotlightCard } from "@/components/motion/spotlight-card"
import { AnimatedGradientText, BlurFade } from "@/components/motion/text-reveal"
import { TextScramble } from "@/components/motion/text-scramble"

import { FloatingOrb3D } from "@/components/three/floating-orb-3d"
import { InteractiveScene3D } from "@/components/three/interactive-scene-3d"
import {
  Card3DBody,
  Card3DContainer,
  Card3DItem,
} from "@/components/three/tilt-card-3d"

import alertCode from "@registry/default/ui/alert.tsx?raw"
import avatarCode from "@registry/default/ui/avatar.tsx?raw"
import badgeCode from "@registry/default/ui/badge.tsx?raw"
import buttonCode from "@registry/default/ui/button.tsx?raw"
import cardCode from "@registry/default/ui/card.tsx?raw"
import inputCode from "@registry/default/ui/input.tsx?raw"
import switchCode from "@registry/default/ui/switch.tsx?raw"
import tabsCode from "@registry/default/ui/tabs.tsx?raw"

import bentoGridCode from "@registry/default/blocks/bento-grid.tsx?raw"
import deviceMockupCode from "@registry/default/blocks/device-mockup.tsx?raw"
import faqAccordionCode from "@registry/default/blocks/faq-accordion.tsx?raw"
import heroSectionCode from "@registry/default/blocks/hero-section.tsx?raw"
import navbarCode from "@registry/default/blocks/navbar.tsx?raw"
import pricingCardsCode from "@registry/default/blocks/pricing-cards.tsx?raw"
import statsBannerCode from "@registry/default/blocks/stats-banner.tsx?raw"
import testimonialsGridCode from "@registry/default/blocks/testimonials-grid.tsx?raw"

import commandPaletteCode from "@registry/default/app/command-palette.tsx?raw"
import dataTableCode from "@registry/default/app/data-table.tsx?raw"
import drawerCode from "@registry/default/app/drawer.tsx?raw"
import fileDropzoneCode from "@registry/default/app/file-dropzone.tsx?raw"
import fileTreeCode from "@registry/default/app/file-tree.tsx?raw"
import notificationStackCode from "@registry/default/app/notification-stack.tsx?raw"
import otpInputCode from "@registry/default/app/otp-input.tsx?raw"
import sparklineCode from "@registry/default/app/sparkline.tsx?raw"
import toastCode from "@registry/default/app/toast.tsx?raw"

import chatMessageCode from "@registry/default/ai/chat-message.tsx?raw"
import citationsCode from "@registry/default/ai/citations.tsx?raw"
import modelSelectorCode from "@registry/default/ai/model-selector.tsx?raw"
import promptInputCode from "@registry/default/ai/prompt-input.tsx?raw"
import reasoningPanelCode from "@registry/default/ai/reasoning-panel.tsx?raw"
import toolCallCardCode from "@registry/default/ai/tool-call-card.tsx?raw"
import voiceOrbCode from "@registry/default/ai/voice-orb.tsx?raw"

import animatedBeamCode from "@registry/default/motion/animated-beam.tsx?raw"
import beforeAfterSliderCode from "@registry/default/motion/before-after-slider.tsx?raw"
import borderBeamCode from "@registry/default/motion/border-beam.tsx?raw"
import dockCode from "@registry/default/motion/dock.tsx?raw"
import dynamicIslandCode from "@registry/default/motion/dynamic-island.tsx?raw"
import holdActionButtonCode from "@registry/default/motion/hold-action-button.tsx?raw"
import magneticButtonCode from "@registry/default/motion/magnetic-button.tsx?raw"
import marqueeCode from "@registry/default/motion/marquee.tsx?raw"
import numberTickerCode from "@registry/default/motion/number-ticker.tsx?raw"
import shimmerButtonCode from "@registry/default/motion/shimmer-button.tsx?raw"
import spotlightCardCode from "@registry/default/motion/spotlight-card.tsx?raw"
import textRevealCode from "@registry/default/motion/text-reveal.tsx?raw"
import textScrambleCode from "@registry/default/motion/text-scramble.tsx?raw"

import floatingOrb3dCode from "@registry/default/three/floating-orb-3d.tsx?raw"
import interactiveScene3dCode from "@registry/default/three/interactive-scene-3d.tsx?raw"
import tiltCard3dCode from "@registry/default/three/tilt-card-3d.tsx?raw"

import bloomMenuCode from "@registry/default/blocks/bloom-menu.tsx?raw"
import expandableTabsCode from "@registry/default/blocks/expandable-tabs.tsx?raw"
import notFoundTerminalCode from "@registry/default/blocks/not-found-terminal.tsx?raw"

import adaptiveStepperCode from "@registry/default/app/adaptive-stepper.tsx?raw"
import bouncyAccordionCode from "@registry/default/app/bouncy-accordion.tsx?raw"
import breadcrumbCode from "@registry/default/app/breadcrumb.tsx?raw"
import colorSelectorCode from "@registry/default/app/color-selector.tsx?raw"
import donutChartCode from "@registry/default/app/donut-chart.tsx?raw"
import paginationCode from "@registry/default/app/pagination.tsx?raw"
import pollVoteCode from "@registry/default/app/poll-vote.tsx?raw"
import rangeSliderFluidCode from "@registry/default/app/range-slider-fluid.tsx?raw"
import taskCheckCode from "@registry/default/app/task-check.tsx?raw"

import agentProgressCode from "@registry/default/ai/agent-progress.tsx?raw"
import imageGenerationCode from "@registry/default/ai/image-generation.tsx?raw"
import thinkingShimmerCode from "@registry/default/ai/thinking-shimmer.tsx?raw"
import todoListCode from "@registry/default/ai/todo-list.tsx?raw"

import buttonMetallicCode from "@registry/default/motion/button-metallic.tsx?raw"
import buttonStatefulCode from "@registry/default/motion/button-stateful.tsx?raw"
import clickBurstCode from "@registry/default/motion/click-burst.tsx?raw"
import confettiCode from "@registry/default/motion/confetti.tsx?raw"
import copyButtonCode from "@registry/default/motion/copy-button.tsx?raw"
import digitSwapCode from "@registry/default/motion/digit-swap.tsx?raw"
import expandingArrowButtonCode from "@registry/default/motion/expanding-arrow-button.tsx?raw"
import likeButtonCode from "@registry/default/motion/like-button.tsx?raw"
import loaderCode from "@registry/default/motion/loader.tsx?raw"
import slideActionButtonCode from "@registry/default/motion/slide-action-button.tsx?raw"
import starRatingCode from "@registry/default/motion/star-rating.tsx?raw"
import statusIconCode from "@registry/default/motion/status-icon.tsx?raw"
import textMorphCode from "@registry/default/motion/text-morph.tsx?raw"
import textShimmerCode from "@registry/default/motion/text-shimmer.tsx?raw"

import {
  AdaptiveStepperDemo,
  AgentProgressDemo,
  BloomMenuDemo,
  BouncyAccordionDemo,
  BreadcrumbDemo,
  ClickBurstDemo,
  ColorSelectorDemo,
  ConfettiDemo,
  CopyButtonDemo,
  DigitSwapDemo,
  DonutChartDemo,
  ExpandableTabsDemo,
  ExpandingArrowButtonDemo,
  FluidSliderDemo,
  ImageGenerationDemo,
  LikeButtonDemo,
  LoaderDemo,
  MetallicButtonDemo,
  NotFoundTerminalDemo,
  PaginationDemo,
  PollVoteDemo,
  SlideActionButtonDemo,
  StarRatingDemo,
  StatefulButtonDemo,
  StatusIconDemo,
  TaskCheckDemo,
  TextMorphDemo,
  TextShimmerDemo,
  ThinkingShimmerDemo,
  TodoListDemo,
} from "@/beui-demos"

import dialogCode from "@registry/default/ui/dialog.tsx?raw"
import dropdownMenuCode from "@registry/default/ui/dropdown-menu.tsx?raw"
import popoverCode from "@registry/default/ui/popover.tsx?raw"
import tooltipCode from "@registry/default/ui/tooltip.tsx?raw"

import bottomSheetCode from "@registry/default/app/bottom-sheet.tsx?raw"
import elasticSliderCode from "@registry/default/app/elastic-slider.tsx?raw"
import expandableCardCode from "@registry/default/app/expandable-card.tsx?raw"
import inlineEditCode from "@registry/default/app/inline-edit.tsx?raw"
import morphSelectCode from "@registry/default/app/morph-select.tsx?raw"
import passwordStrengthCode from "@registry/default/app/password-strength.tsx?raw"
import resizablePanelsCode from "@registry/default/app/resizable-panels.tsx?raw"
import scrubInputCode from "@registry/default/app/scrub-input.tsx?raw"
import segmentedControlCode from "@registry/default/app/segmented-control.tsx?raw"
import shortcutRecorderCode from "@registry/default/app/shortcut-recorder.tsx?raw"
import tagInputCode from "@registry/default/app/tag-input.tsx?raw"

import changelogFeedCode from "@registry/default/blocks/changelog-feed.tsx?raw"
import comparisonTableCode from "@registry/default/blocks/comparison-table.tsx?raw"
import ctaSectionCode from "@registry/default/blocks/cta-section.tsx?raw"
import newsletterSignupCode from "@registry/default/blocks/newsletter-signup.tsx?raw"
import pageHeaderCode from "@registry/default/blocks/page-header.tsx?raw"
import planComparisonCode from "@registry/default/blocks/plan-comparison.tsx?raw"
import siteFooterCode from "@registry/default/blocks/site-footer.tsx?raw"

import {
  BottomSheetDemo,
  ChangelogFeedDemo,
  ComparisonTableDemo,
  CtaSectionDemo,
  DialogDemo,
  DropdownMenuDemo,
  ElasticSliderDemo,
  ExpandableCardDemo,
  InlineEditDemo,
  MorphSelectDemo,
  NewsletterSignupDemo,
  PageHeaderDemo,
  PasswordStrengthDemo,
  PlanComparisonDemo,
  PopoverDemo,
  ResizablePanelsDemo,
  ScrubInputDemo,
  SegmentedControlDemo,
  ShortcutRecorderDemo,
  SiteFooterDemo,
  TagInputDemo,
  TooltipDemo,
} from "@/arcui-demos"
import {
  ActionSwapDemo,
  ActivityHeatmapDemo,
  CodeBlockDemo,
  ConfirmMorphDemo,
  EmptyStateDemo,
  GaugeDemo,
  JsonViewerDemo,
  KbdDemo,
  MetricCardDemo,
  OnboardingChecklistDemo,
  ReactionsDemo,
  SlotTextDemo,
  SplitButtonDemo,
  SwipeActionsDemo,
  ThemeSwitchEclipseDemo,
  TimelineDemo,
  UsageMeterDemo,
  WaveTextDemo,
} from "@/arcui-pack2-demos"

import kbdCode from "@registry/default/ui/kbd.tsx?raw"
import activityHeatmapCode from "@registry/default/app/activity-heatmap.tsx?raw"
import gaugeCode from "@registry/default/app/gauge.tsx?raw"
import metricCardCode from "@registry/default/app/metric-card.tsx?raw"
import usageMeterCode from "@registry/default/app/usage-meter.tsx?raw"
import onboardingChecklistCode from "@registry/default/app/onboarding-checklist.tsx?raw"
import timelineCode from "@registry/default/app/timeline.tsx?raw"
import jsonViewerCode from "@registry/default/app/json-viewer.tsx?raw"
import codeBlockCode from "@registry/default/app/code-block.tsx?raw"
import emptyStateCode from "@registry/default/app/empty-state.tsx?raw"
import splitButtonCode from "@registry/default/app/split-button.tsx?raw"
import confirmMorphCode from "@registry/default/app/confirm-morph.tsx?raw"
import swipeActionsCode from "@registry/default/app/swipe-actions.tsx?raw"
import reactionsCode from "@registry/default/app/reactions.tsx?raw"
import actionSwapCode from "@registry/default/motion/action-swap.tsx?raw"
import themeSwitchEclipseCode from "@registry/default/motion/theme-switch-eclipse.tsx?raw"
import slotTextCode from "@registry/default/motion/slot-text.tsx?raw"
import waveTextCode from "@registry/default/motion/wave-text.tsx?raw"

export type ComponentFamily =
  | "shadcn"
  | "opensourceui"
  | "app"
  | "ai"
  | "motion"
  | "three"

export interface CatalogEntry {
  name: string
  title: string
  family: ComponentFamily
  description: string
  dependencies: string[]
  code: string
  demo: () => React.ReactNode
}

export const FAMILY_META: Record<
  ComponentFamily,
  { label: string; tagline: string }
> = {
  shadcn: {
    label: "Shadcn Base",
    tagline: "Primitives accessibles & tokens Tailwind v4",
  },
  opensourceui: {
    label: "OpensourceUI Blocks",
    tagline: "Sections marketing & mockups unifiés",
  },
  app: {
    label: "App / SaaS",
    tagline: "Command Palette, Toasts, Drawers, DataTable & Upload",
  },
  ai: {
    label: "AI UI",
    tagline: "Prompt, Chat streaming, Tool Calls, Reasoning & Models",
  },
  motion: {
    label: "Motion (Magic / Aceternity)",
    tagline: "Effets visuels marqués & micro-interactions",
  },
  three: {
    label: "3D (CSS & R3F)",
    tagline: "Perspective CSS 3D & scènes WebGL Three.js",
  },
}

const SAMPLE_TIERS: PricingTier[] = [
  {
    id: "starter",
    name: "Starter",
    description: "Idéal pour un prototype ou un side-project.",
    monthlyPrice: 0,
    yearlyPrice: 0,
    ctaLabel: "Démarrer",
    features: [
      "Registry Shadcn complet",
      "Sync GitHub & MCP local",
      "Tokens Tailwind v4",
    ],
  },
  {
    id: "pro",
    name: "Pro Studio",
    description: "Pour livrer des produits rapides avec tes agents IA.",
    monthlyPrice: 29,
    yearlyPrice: 23,
    badge: "Populaire",
    highlighted: true,
    ctaLabel: "Passer Pro",
    features: [
      "Tous les blocs OpensourceUI",
      "Composants Motion Magic/Aceternity",
      "Scènes 3D React Three Fiber",
      "Preview live & CI GitHub Pages",
    ],
  },
  {
    id: "team",
    name: "Équipe",
    description: "Multi-repos et conventions partagées entre agents.",
    monthlyPrice: 79,
    yearlyPrice: 63,
    ctaLabel: "Contacter",
    features: [
      "Namespaces privés GitHub",
      "Règles AGENTS.md centralisées",
      "Design tokens multi-marques",
    ],
  },
]

const SAMPLE_FAQ: FaqItem[] = [
  {
    id: "mcp",
    question: "Comment mes agents sur PC et GitHub partagent les composants ?",
    answer:
      "Chaque composant est compilé en JSON dans public/r/ avec un index registry.json. Le serveur MCP Shadcn lit ce registry via le namespace @composents dans components.json.",
  },
  {
    id: "tokens",
    question: "Les blocs OpensourceUI s'adaptent-ils automatiquement au thème ?",
    answer:
      "Oui, tous les blocs utilisent exclusivement les variables sémantiques Shadcn OKLCH (--background, --card, --brand, --border) en clair comme en sombre.",
  },
  {
    id: "deps",
    question: "Est-ce que Three.js est installé si je ne prends qu'un bouton ?",
    answer:
      "Non. Chaque item déclare uniquement ses propres dépendances dans registry.json : installer button ou spotlight-card ne tire jamais three ou @react-three/fiber.",
  },
]

const SAMPLE_TESTIMONIALS: TestimonialItem[] = [
  {
    id: "t1",
    quote:
      "Mes agents Claude et Cursor génèrent enfin exactement les mêmes cartes, boutons et sections sur tous mes repos.",
    author: "Nadia Benali",
    role: "Staff Frontend Engineer",
    initials: "NB",
    rating: 5,
  },
  {
    id: "t2",
    quote:
      "Le mix Shadcn + blocs OpensourceUI + Motion Magic UI nous fait gagner deux jours sur chaque landing page.",
    author: "Lucas Morel",
    role: "Founding Designer",
    initials: "LM",
    rating: 5,
    featured: true,
  },
  {
    id: "t3",
    quote:
      "Pouvoir installer un composant 3D R3F ou un Marquee en une commande npx shadcn add est juste redoutable.",
    author: "Sami Haddad",
    role: "Indie Maker",
    initials: "SH",
    rating: 5,
  },
]

const SAMPLE_STATS: StatItem[] = [
  {
    label: "Composants unifiés",
    value: "28",
    delta: "+15",
    trend: "up",
    icon: <Layers />,
  },
  {
    label: "Temps d'installation",
    value: "1.4s",
    delta: "-62%",
    trend: "up",
    icon: <Zap />,
  },
  {
    label: "Agents connectés",
    value: "4",
    delta: "MCP",
    trend: "up",
    icon: <Users />,
  },
  {
    label: "Drift CSS",
    value: "0%",
    delta: "OKLCH",
    trend: "up",
    icon: <Activity />,
  },
]

function SwitchDemo() {
  const [mcpEnabled, setMcpEnabled] = React.useState(true)
  const [reduced, setReduced] = React.useState(false)

  return (
    <div className="w-full max-w-sm space-y-3 rounded-2xl border border-border bg-card p-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-sm font-medium">Serveur MCP Shadcn</p>
          <p className="text-xs text-muted-foreground">
            Exposer @composents aux agents IA
          </p>
        </div>
        <Switch checked={mcpEnabled} onCheckedChange={setMcpEnabled} />
      </div>
      <div className="flex items-center justify-between gap-4 border-t border-border pt-3">
        <div>
          <p className="text-sm font-medium">Mode animations réduites</p>
          <p className="text-xs text-muted-foreground">
            Respecter prefers-reduced-motion
          </p>
        </div>
        <Switch checked={reduced} onCheckedChange={setReduced} />
      </div>
    </div>
  )
}

interface AgentRow {
  id: string
  name: string
  family: string
  deps: number
  status: "Prêt" | "Beta"
}

const SAMPLE_TABLE_DATA: AgentRow[] = [
  { id: "1", name: "button", family: "Shadcn", deps: 2, status: "Prêt" },
  { id: "2", name: "hero-section", family: "OpensourceUI", deps: 1, status: "Prêt" },
  { id: "3", name: "command-palette", family: "App / SaaS", deps: 2, status: "Prêt" },
  { id: "4", name: "prompt-input", family: "AI UI", deps: 1, status: "Prêt" },
  { id: "5", name: "dock", family: "Motion", deps: 1, status: "Prêt" },
  { id: "6", name: "floating-orb-3d", family: "3D", deps: 3, status: "Beta" },
]

const SAMPLE_TABLE_COLUMNS: DataTableColumn<AgentRow>[] = [
  {
    key: "name",
    header: "Composant",
    sortable: true,
    render: (v) => <code className="font-mono text-brand">@composents/{String(v)}</code>,
  },
  { key: "family", header: "Famille", sortable: true },
  { key: "deps", header: "Deps", sortable: true, align: "right" },
  {
    key: "status",
    header: "Statut",
    render: (v) => (
      <Badge variant={v === "Prêt" ? "brand" : "secondary"}>{String(v)}</Badge>
    ),
  },
]

function CommandPaletteDemo() {
  const [open, setOpen] = React.useState(false)
  const [lastAction, setLastAction] = React.useState<string | null>(null)

  const items: CommandItem[] = [
    {
      id: "add-button",
      label: "Installer @composents/button",
      group: "Registry",
      shortcut: "⌘B",
      icon: <Layers />,
      onSelect: () => setLastAction("npx shadcn@latest add @composents/button"),
    },
    {
      id: "add-prompt",
      label: "Installer @composents/prompt-input",
      group: "Registry",
      shortcut: "⌘P",
      icon: <Bot />,
      onSelect: () => setLastAction("npx shadcn@latest add @composents/prompt-input"),
    },
    {
      id: "sync-mcp",
      label: "Synchroniser le serveur MCP",
      group: "Agents",
      icon: <Terminal />,
      onSelect: () => setLastAction("MCP synchronisé"),
    },
    {
      id: "open-github",
      label: "Ouvrir YanisMX/composents",
      group: "Liens",
      icon: <Github />,
      onSelect: () => setLastAction("Ouverture GitHub"),
    },
  ]

  return (
    <div className="flex flex-col items-center gap-3">
      <Button variant="glow" onClick={() => setOpen(true)}>
        <Search className="size-4" />
        Ouvrir la Command Palette (⌘K)
      </Button>
      {lastAction && (
        <code className="rounded-lg border border-border bg-card px-3 py-1.5 font-mono text-xs text-muted-foreground">
          Action : {lastAction}
        </code>
      )}
      <CommandPalette open={open} onOpenChange={setOpen} items={items} />
    </div>
  )
}

function ToastDemo() {
  const { toast } = useToast()

  return (
    <div className="flex flex-wrap items-center justify-center gap-3">
      <Button
        variant="glow"
        onClick={() =>
          toast({
            title: "Composant installé",
            description: "@composents/prompt-input ajouté à src/components/ai.",
            variant: "brand",
          })
        }
      >
        Toast succès
      </Button>
      <Button
        variant="outline"
        onClick={() =>
          toast({
            title: "Synchronisation MCP",
            description: "39 items disponibles dans le registry.",
          })
        }
      >
        Toast info
      </Button>
      <Button
        variant="destructive"
        onClick={() =>
          toast({
            title: "Erreur réseau",
            description: "Impossible de joindre raw.githubusercontent.com.",
            variant: "destructive",
          })
        }
      >
        Toast erreur
      </Button>
    </div>
  )
}

function DrawerDemo() {
  const [openBottom, setOpenBottom] = React.useState(false)
  const [openRight, setOpenRight] = React.useState(false)

  return (
    <div className="flex flex-wrap items-center justify-center gap-3">
      <Button variant="glow" onClick={() => setOpenBottom(true)}>
        Ouvrir Bottom Sheet
      </Button>
      <Button variant="outline" onClick={() => setOpenRight(true)}>
        Ouvrir panneau latéral
      </Button>
      <Drawer
        open={openBottom}
        onOpenChange={setOpenBottom}
        side="bottom"
        title="Options du composant"
        description="Slide-up tactile façon Vaul avec fermeture Escape et backdrop."
        footer={
          <Button size="sm" onClick={() => setOpenBottom(false)}>
            Fermer
          </Button>
        }
      >
        <p className="text-sm text-muted-foreground">
          Parfait sur mobile pour les filtres, confirmations ou formulaires
          rapides.
        </p>
      </Drawer>
      <Drawer
        open={openRight}
        onOpenChange={setOpenRight}
        side="right"
        title="Inspecteur d'agent"
        description="Panneau latéral droit pour détails, logs ou paramètres."
        footer={
          <Button size="sm" variant="glow" onClick={() => setOpenRight(false)}>
            Valider
          </Button>
        }
      >
        <p className="text-sm text-muted-foreground">
          Réutilise exactement les mêmes tokens OKLCH et transitions ressort
          Motion.
        </p>
      </Drawer>
    </div>
  )
}

const SAMPLE_MODELS: ModelOption[] = [
  {
    id: "claude-sonnet",
    name: "Claude Sonnet 4.5",
    provider: "Anthropic",
    contextWindow: "200K",
    tag: "Code",
  },
  {
    id: "gemini-pro",
    name: "Gemini 2.5 Pro",
    provider: "Google",
    contextWindow: "1M",
    tag: "Long ctx",
  },
  {
    id: "gpt-4o",
    name: "GPT-4o",
    provider: "OpenAI",
    contextWindow: "128K",
    tag: "Rapide",
  },
]

function PromptInputDemo() {
  const [model, setModel] = React.useState("claude-sonnet")
  const [streaming, setStreaming] = React.useState(false)
  const [attachments, setAttachments] = React.useState<PromptAttachment[]>([
    { id: "1", name: "registry.json" },
  ])
  const [sent, setSent] = React.useState<string | null>(null)

  return (
    <div className="w-full max-w-xl space-y-3">
      <PromptInput
        attachments={attachments}
        onRemoveAttachment={(id) =>
          setAttachments((prev) => prev.filter((a) => a.id !== id))
        }
        onAttachClick={() =>
          setAttachments((prev) => [
            ...prev,
            { id: String(Date.now()), name: `schema-${prev.length + 1}.ts` },
          ])
        }
        isStreaming={streaming}
        onStop={() => setStreaming(false)}
        onSubmit={(text) => {
          setSent(text)
          setStreaming(true)
          window.setTimeout(() => setStreaming(false), 1800)
        }}
        toolbarLeft={
          <ModelSelector
            models={SAMPLE_MODELS}
            value={model}
            onValueChange={setModel}
            className="w-48"
          />
        }
      />
      {sent && (
        <p className="text-xs text-muted-foreground">
          Dernier prompt envoyé : <span className="text-foreground">{sent}</span>
        </p>
      )}
    </div>
  )
}

function ModelSelectorDemo() {
  const [model, setModel] = React.useState("claude-sonnet")
  return (
    <div className="flex flex-col items-center gap-3">
      <ModelSelector
        models={SAMPLE_MODELS}
        value={model}
        onValueChange={setModel}
      />
      <span className="font-mono text-xs text-muted-foreground">
        Sélectionné : {model}
      </span>
    </div>
  )
}

function AnimatedBeamDemo() {
  const containerRef = React.useRef<HTMLDivElement>(null)
  const leftTopRef = React.useRef<HTMLDivElement>(null)
  const leftBottomRef = React.useRef<HTMLDivElement>(null)
  const centerRef = React.useRef<HTMLDivElement>(null)
  const rightRef = React.useRef<HTMLDivElement>(null)

  return (
    <div
      ref={containerRef}
      className="relative flex h-64 w-full max-w-xl items-center justify-between rounded-2xl border border-border bg-card/80 px-8 py-6"
    >
      <div className="z-10 flex flex-col gap-12">
        <div
          ref={leftTopRef}
          className="flex size-12 items-center justify-center rounded-xl border border-border bg-background shadow-sm"
          title="PC Agents"
        >
          <Terminal className="size-5 text-brand" />
        </div>
        <div
          ref={leftBottomRef}
          className="flex size-12 items-center justify-center rounded-xl border border-border bg-background shadow-sm"
          title="GitHub"
        >
          <Github className="size-5 text-foreground" />
        </div>
      </div>

      <div
        ref={centerRef}
        className="z-10 flex size-16 items-center justify-center rounded-2xl border border-brand/50 bg-brand/15 shadow-[0_0_32px_-6px_var(--brand)]"
        title="@composents Registry"
      >
        <Layers className="size-7 text-brand" />
      </div>

      <div
        ref={rightRef}
        className="z-10 flex size-12 items-center justify-center rounded-xl border border-border bg-background shadow-sm"
        title="Apps & Agents"
      >
        <Bot className="size-5 text-brand-secondary" />
      </div>

      <AnimatedBeam
        containerRef={containerRef}
        fromRef={leftTopRef}
        toRef={centerRef}
        curvature={-28}
      />
      <AnimatedBeam
        containerRef={containerRef}
        fromRef={leftBottomRef}
        toRef={centerRef}
        curvature={28}
        delay={0.6}
      />
      <AnimatedBeam
        containerRef={containerRef}
        fromRef={centerRef}
        toRef={rightRef}
        delay={1.1}
      />
    </div>
  )
}

function OtpInputDemo() {
  const [code, setCode] = React.useState("")
  const [roomCode, setRoomCode] = React.useState("DEMO")
  const [status, setStatus] = React.useState<OTPStatus>("idle")

  const handleComplete = (value: string) => {
    setStatus(value === "123456" ? "success" : "error")
  }

  return (
    <div className="flex flex-col items-center gap-4">
      <OTPInput
        label="Code de vérification (essaye 123456)"
        value={code}
        onChange={(next) => {
          setCode(next)
          if (status !== "idle") setStatus("idle")
        }}
        onComplete={handleComplete}
        status={status}
        hint="Colle ou tape 6 chiffres — 123456 valide, un autre code secoue."
        successMessage="Code vérifié avec succès."
        errorMessage="Code invalide — essaye 123456."
      />
      <div className="flex gap-2">
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            setCode("123456")
            setStatus("success")
          }}
        >
          Remplir 123456
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            setCode("")
            setStatus("idle")
          }}
        >
          Réinitialiser
        </Button>
      </div>
      <OTPInput
        label="Code de salon (lettres et chiffres)"
        charset="alphanumeric"
        value={roomCode}
        onChange={setRoomCode}
        messages={{
          progress: (entered, length) =>
            `${entered} caractères sur ${length}.`,
          deleted: "Effacé.",
        }}
      />
    </div>
  )
}

function FileTreeDemo() {
  const [selected, setSelected] = React.useState<string>("voice-orb.tsx")

  return (
    <div className="w-full max-w-sm space-y-2.5">
      <FileTree
        value={selected}
        onValueChange={setSelected}
        defaultExpandedIds={["registry", "ai", "motion"]}
      >
        <FileTreeFolder value="registry" name="registry/default">
          <FileTreeFolder value="ai" name="ai">
            <FileTreeFile value="voice-orb.tsx" name="voice-orb.tsx" />
            <FileTreeFile value="citations.tsx" name="citations.tsx" />
            <FileTreeFile value="prompt-input.tsx" name="prompt-input.tsx" />
          </FileTreeFolder>
          <FileTreeFolder value="motion" name="motion">
            <FileTreeFile value="dynamic-island.tsx" name="dynamic-island.tsx" />
            <FileTreeFile value="hold-action-button.tsx" name="hold-action-button.tsx" />
            <FileTreeFile value="text-scramble.tsx" name="text-scramble.tsx" />
          </FileTreeFolder>
          <FileTreeFile value="registry.json" name="registry.json" />
        </FileTreeFolder>
      </FileTree>
      <p className="text-center font-mono text-xs text-muted-foreground">
        Sélection : {selected}
      </p>
    </div>
  )
}

const SAMPLE_NOTIFICATIONS: NotificationStackItem[] = [
  {
    id: "n1",
    title: "Déploiement production réussi",
    description: "@composents publié sur public/r/ avec 48 composants.",
    trailing: "à l'instant",
  },
  {
    id: "n2",
    title: "beUI collection importée",
    description: "10 nouveaux composants normalisés aux tokens Tailwind v4.",
    trailing: "2 min",
  },
  {
    id: "n3",
    title: "Validation MCP OK",
    description: "Tous les schémas registry.json passent sans erreur.",
    trailing: "14 min",
  },
]

function NotificationStackDemo() {
  const [clicked, setClicked] = React.useState(false)

  return (
    <div className="flex min-h-72 w-full flex-col items-center justify-end gap-3 pt-28">
      <NotificationStack
        items={SAMPLE_NOTIFICATIONS}
        collapsedLabel="Notifications"
        expandedLabel="Tout voir"
        onViewAll={() => setClicked(true)}
      />
      <p className="text-xs text-muted-foreground">
        {clicked
          ? "Action « Tout voir » déclenchée."
          : "Survole ou clique la pile pour la déplier."}
      </p>
    </div>
  )
}

function SparklineDemo() {
  const [series, setSeries] = React.useState<number[]>([
    18, 22, 19, 27, 31, 29, 36, 42, 39, 48, 54, 61,
  ])
  const labels = [
    "Jan",
    "Fév",
    "Mar",
    "Avr",
    "Mai",
    "Juin",
    "Juil",
    "Aoû",
    "Sep",
    "Oct",
    "Nov",
    "Déc",
  ]

  const shuffle = () => {
    setSeries((prev) =>
      prev.map((_, i) =>
        Math.round(16 + i * 3.5 + (Math.random() - 0.35) * 18)
      )
    )
  }

  return (
    <div className="w-full max-w-md space-y-4">
      <div className="rounded-2xl border border-border bg-card p-4">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-xs font-medium text-muted-foreground">
            Installs mensuelles (@composents)
          </span>
          <Button size="sm" variant="ghost" onClick={shuffle}>
            Muter les données
          </Button>
        </div>
        <Sparkline
          data={series}
          labels={labels}
          label="Installs mensuelles"
          variant="area"
          interactive
          showDelta
          height={44}
        />
      </div>
      <div className="rounded-2xl border border-border bg-card p-4">
        <div className="mb-2 text-xs font-medium text-muted-foreground">
          Latence API p95 (ms — plus bas = mieux)
        </div>
        <Sparkline
          data={[142, 136, 128, 132, 118, 109, 104, 96, 91, 84]}
          label="Latence API p95"
          variant="line"
          curve="step"
          color="var(--brand-secondary)"
          showDelta
          invertDelta
          height={34}
        />
      </div>
    </div>
  )
}

const VOICE_PALETTES = [
  { name: "Indigo", colors: ["#6366f1", "#a5f3fc", "#1e1b4b"] as const },
  { name: "Amber", colors: ["#e8754d", "#ffe0ac", "#346b52"] as const },
  { name: "Emerald", colors: ["#10b981", "#d1fae5", "#064e3b"] as const },
]

function VoiceOrbDemo() {
  const [activity, setActivity] = React.useState(0.35)
  const [paletteIdx, setPaletteIdx] = React.useState(0)

  return (
    <div className="flex flex-col items-center gap-5">
      <VoiceOrb
        activity={activity}
        colors={VOICE_PALETTES[paletteIdx].colors}
        aria-label="Orbe vocal IA réactif"
      />
      <div className="flex w-full max-w-xs flex-col items-center gap-3">
        <label className="flex w-full items-center gap-3 text-xs text-muted-foreground">
          <span className="w-16 shrink-0">Activité</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={activity}
            onChange={(e) => setActivity(Number(e.target.value))}
            className="w-full accent-brand"
          />
          <span className="w-8 text-right font-mono">
            {Math.round(activity * 100)}%
          </span>
        </label>
        <div className="flex gap-2">
          {VOICE_PALETTES.map((p, idx) => (
            <Button
              key={p.name}
              size="sm"
              variant={paletteIdx === idx ? "default" : "outline"}
              onClick={() => setPaletteIdx(idx)}
            >
              {p.name}
            </Button>
          ))}
        </div>
      </div>
    </div>
  )
}

const SAMPLE_CITATIONS: CitationItem[] = [
  {
    id: "shadcn",
    title: "Shadcn Registry Specification",
    domain: "ui.shadcn.com",
    url: "https://ui.shadcn.com/docs/registry",
  },
  {
    id: "motion",
    title: "Motion for React — Layout Animations",
    domain: "motion.dev",
    url: "https://motion.dev/docs/react-layout-animations",
  },
  {
    id: "beui",
    title: "beUI Motion Component Toolkit",
    domain: "beui.dev",
    url: "https://beui.dev",
  },
]

function CitationsDemo() {
  return (
    <div className="w-full max-w-lg space-y-3 rounded-2xl border border-border bg-card p-5">
      <div className="flex items-center justify-between">
        <Badge variant="brand">Réponse sourcée</Badge>
        <CitationStack citations={SAMPLE_CITATIONS} />
      </div>
      <p className="text-sm leading-relaxed text-foreground">
        Chaque composant est distribué au format JSON standardisé
        <Citation citationId="shadcn" index={1} idPrefix="demo-cit" /> avec des
        animations à ressorts GPU
        <Citation citationId="motion" index={2} idPrefix="demo-cit" /> inspirées
        de la collection beUI
        <Citation citationId="beui" index={3} idPrefix="demo-cit" />.
      </p>
      <Citations
        citations={SAMPLE_CITATIONS}
        idPrefix="demo-cit"
        title="Sources"
        defaultOpen
      />
    </div>
  )
}

function DynamicIslandDemo() {
  const [view, setView] = React.useState<string | null>(null)

  return (
    <div className="flex min-h-52 flex-col items-center justify-between gap-6">
      <DynamicIsland
        view={view}
        compact={
          <span className="flex items-center gap-2">
            <span className="size-2 rounded-full bg-brand" />
            <span>@composents</span>
          </span>
        }
      >
        <DynamicIslandView id="deploy">
          <div className="flex w-72 items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="grid size-9 place-items-center rounded-full bg-brand/25 text-brand">
                <Zap className="size-4" />
              </span>
              <div className="text-left">
                <p className="text-xs font-semibold">Build Registry</p>
                <p className="text-[11px] opacity-70">48 composants compilés</p>
              </div>
            </div>
            <span className="font-mono text-xs text-emerald-400">OK</span>
          </div>
        </DynamicIslandView>
        <DynamicIslandView id="agent">
          <div className="flex w-80 flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-xs font-semibold">
                <Bot className="size-4 text-brand-secondary" />
                Agent actif
              </span>
              <span className="font-mono text-[11px] opacity-70">0.8s</span>
            </div>
            <p className="text-xs opacity-75">
              Synchronisation des tokens Tailwind v4 et génération des JSON.
            </p>
          </div>
        </DynamicIslandView>
      </DynamicIsland>

      <div className="flex flex-wrap justify-center gap-2">
        <Button
          size="sm"
          variant={view === null ? "default" : "outline"}
          onClick={() => setView(null)}
        >
          Compact
        </Button>
        <Button
          size="sm"
          variant={view === "deploy" ? "default" : "outline"}
          onClick={() => setView("deploy")}
        >
          Vue Deploy
        </Button>
        <Button
          size="sm"
          variant={view === "agent" ? "default" : "outline"}
          onClick={() => setView("agent")}
        >
          Vue Agent
        </Button>
      </div>
    </div>
  )
}

function HoldActionButtonDemo() {
  const [count, setCount] = React.useState(0)

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex flex-wrap items-center justify-center gap-4">
        <HoldActionButton
          direction="vertical"
          holdingLabel="Maintiens..."
          completeLabel="Publié !"
          onHoldComplete={() => setCount((c) => c + 1)}
        >
          Maintenir pour publier
        </HoldActionButton>
        <HoldActionButton
          direction="horizontal"
          fillClassName="bg-destructive text-destructive"
          holdingLabel="Suppression..."
          completeLabel="Supprimé"
          onHoldComplete={() => setCount((c) => c + 1)}
        >
          Maintenir pour purger
        </HoldActionButton>
      </div>
      <p className="text-xs text-muted-foreground">
        Confirmations complétées : <span className="font-mono">{count}</span>
      </p>
    </div>
  )
}

const SCRAMBLE_PHRASES = [
  "SHIP FASTER WITH @COMPOSENTS",
  "MOTION CRAFTED FROM BEUI.DEV",
  "TAILWIND V4 SEMANTIC TOKENS",
]

function TextScrambleDemo() {
  const [index, setIndex] = React.useState(0)

  return (
    <div className="flex flex-col items-center gap-5 text-center">
      <div className="rounded-2xl border border-border bg-card px-6 py-5">
        <TextScramble
          text={SCRAMBLE_PHRASES[index]}
          className="font-mono text-lg font-semibold tracking-wide text-foreground sm:text-xl"
        />
      </div>
      <Button
        size="sm"
        variant="outline"
        onClick={() => setIndex((i) => (i + 1) % SCRAMBLE_PHRASES.length)}
      >
        <Sparkles className="size-3.5" />
        Changer le texte
      </Button>
    </div>
  )
}

function BeforeAfterSliderDemo() {
  return (
    <div className="w-full max-w-lg">
      <BeforeAfterSlider
        beforeLabel="Avant (Brut)"
        afterLabel="Après (@composents)"
        before={
          <div className="flex size-full flex-col items-center justify-center gap-2 bg-muted p-6 text-center">
            <span className="rounded-md border border-border bg-background px-3 py-1 font-mono text-xs text-muted-foreground">
              UI statique sans tokens
            </span>
            <p className="text-lg font-semibold text-muted-foreground">
              Wireframe standard
            </p>
          </div>
        }
        after={
          <div className="flex size-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-brand/25 via-card to-brand-secondary/25 p-6 text-center">
            <Badge variant="brand">Motion + OKLCH</Badge>
            <p className="text-lg font-bold tracking-tight text-foreground">
              Interface polie &amp; réactive
            </p>
          </div>
        }
      />
    </div>
  )
}

export const CATALOG: CatalogEntry[] = [
  // ─── SHADCN BASE (8) ──────────────────────────────────────────────
  {
    name: "button",
    title: "Button",
    family: "shadcn",
    description:
      "Bouton Shadcn unifié avec variantes CVA, support asChild (Radix Slot) et variante glow liée aux tokens --brand.",
    dependencies: ["@radix-ui/react-slot", "class-variance-authority"],
    code: buttonCode,
    demo: () => (
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Button>Default</Button>
        <Button variant="glow">
          <Sparkles />
          Brand Glow
        </Button>
        <Button variant="secondary">Secondary</Button>
        <Button variant="outline">Outline</Button>
        <Button variant="ghost">Ghost</Button>
        <Button variant="destructive">Destructive</Button>
      </div>
    ),
  },
  {
    name: "card",
    title: "Card",
    family: "shadcn",
    description:
      "Conteneur Card sémantique (Header, Title, Description, Action, Content, Footer) respectant les tokens Tailwind v4.",
    dependencies: [],
    code: cardCode,
    demo: () => (
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Registry @composents</CardTitle>
          <CardDescription>
            Un seul catalogue pour tes agents locaux et GitHub.
          </CardDescription>
          <CardAction>
            <Badge variant="brand">v0.2</Badge>
          </CardAction>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          Chaque composant est compilé en JSON compatible CLI Shadcn et serveur
          MCP, sans dépendance lourde imposée.
        </CardContent>
        <CardFooter className="justify-end gap-2">
          <Button variant="outline" size="sm">
            Docs
          </Button>
          <Button size="sm">Installer</Button>
        </CardFooter>
      </Card>
    ),
  },
  {
    name: "badge",
    title: "Badge",
    family: "shadcn",
    description:
      "Badges compacts incluant les variantes brand et glass pour étiqueter statuts et catégories.",
    dependencies: ["class-variance-authority"],
    code: badgeCode,
    demo: () => (
      <div className="flex flex-wrap items-center justify-center gap-2.5">
        <Badge>Default</Badge>
        <Badge variant="brand">
          <Sparkles />
          Motion Ready
        </Badge>
        <Badge variant="secondary">OpensourceUI</Badge>
        <Badge variant="outline">Tailwind v4</Badge>
        <Badge variant="glass">Glass</Badge>
        <Badge variant="destructive">Deprecated</Badge>
      </div>
    ),
  },
  {
    name: "input",
    title: "Input",
    family: "shadcn",
    description:
      "Champ texte Shadcn avec slots optionnels startIcon/endIcon, état aria-invalid et focus ring unifié.",
    dependencies: [],
    code: inputCode,
    demo: () => (
      <div className="w-full max-w-sm space-y-3">
        <Input
          startIcon={<Search />}
          placeholder="Rechercher @composents/..."
        />
        <Input
          type="email"
          startIcon={<Mail />}
          placeholder="yanis@composents.dev"
        />
        <Input aria-invalid placeholder="Champ invalide (aria-invalid)" />
      </div>
    ),
  },
  {
    name: "switch",
    title: "Switch",
    family: "shadcn",
    description:
      "Interrupteur ARIA accessible (role='switch') en mode contrôlé ou non contrôlé, coloré par --brand.",
    dependencies: [],
    code: switchCode,
    demo: () => <SwitchDemo />,
  },
  {
    name: "tabs",
    title: "Tabs",
    family: "shadcn",
    description:
      "Système d'onglets accessibles (Tabs, TabsList, TabsTrigger, TabsContent) sans dépendance externe.",
    dependencies: [],
    code: tabsCode,
    demo: () => (
      <Tabs defaultValue="cli" className="w-full max-w-md">
        <TabsList>
          <TabsTrigger value="cli">CLI Shadcn</TabsTrigger>
          <TabsTrigger value="mcp">MCP Agents</TabsTrigger>
          <TabsTrigger value="tokens">Tokens</TabsTrigger>
        </TabsList>
        <TabsContent
          value="cli"
          className="rounded-xl border border-border bg-card p-4 font-mono text-xs text-muted-foreground"
        >
          npx shadcn@latest add @composents/tabs
        </TabsContent>
        <TabsContent
          value="mcp"
          className="rounded-xl border border-border bg-card p-4 text-xs text-muted-foreground"
        >
          Demande simplement à ton agent : « Ajoute @composents/tabs et
          @composents/hero-section ».
        </TabsContent>
        <TabsContent
          value="tokens"
          className="rounded-xl border border-border bg-card p-4 text-xs text-muted-foreground"
        >
          Hérite automatiquement de --background, --card, --border et --brand.
        </TabsContent>
      </Tabs>
    ),
  },
  {
    name: "alert",
    title: "Alert",
    family: "shadcn",
    description:
      "Bannière d'alerte sémantique avec variantes default, brand et destructive.",
    dependencies: ["class-variance-authority"],
    code: alertCode,
    demo: () => (
      <div className="w-full max-w-md space-y-3">
        <Alert variant="brand">
          <Sparkles />
          <AlertTitle>Registry synchronisé</AlertTitle>
          <AlertDescription>
            Tous les agents locaux et GitHub pointent sur la même version.
          </AlertDescription>
        </Alert>
        <Alert>
          <Info />
          <AlertTitle>Conseil d&apos;import</AlertTitle>
          <AlertDescription>
            Installe @composents/theme-tokens en premier dans chaque nouveau
            repo.
          </AlertDescription>
        </Alert>
        <Alert variant="destructive">
          <AlertTriangle />
          <AlertTitle>Token manquant</AlertTitle>
          <AlertDescription>
            Vérifie que components.json déclare le namespace @composents.
          </AlertDescription>
        </Alert>
      </div>
    ),
  },
  {
    name: "avatar",
    title: "Avatar",
    family: "shadcn",
    description:
      "Avatar, AvatarImage, AvatarFallback et AvatarGroup avec gestion automatique d'erreur image et pastille de statut.",
    dependencies: [],
    code: avatarCode,
    demo: () => (
      <div className="flex flex-col items-center gap-6">
        <div className="flex items-center gap-4">
          <Avatar size="sm" status="online">
            <AvatarFallback>YM</AvatarFallback>
          </Avatar>
          <Avatar status="online">
            <AvatarFallback>AG</AvatarFallback>
          </Avatar>
          <Avatar size="lg" status="busy">
            <AvatarFallback>CC</AvatarFallback>
          </Avatar>
        </div>
        <AvatarGroup>
          <Avatar>
            <AvatarFallback>YM</AvatarFallback>
          </Avatar>
          <Avatar>
            <AvatarFallback>NB</AvatarFallback>
          </Avatar>
          <Avatar>
            <AvatarFallback>LM</AvatarFallback>
          </Avatar>
          <Avatar>
            <AvatarFallback>+5</AvatarFallback>
          </Avatar>
        </AvatarGroup>
      </div>
    ),
  },

  // ─── OPENSOURCEUI BLOCKS (8) ──────────────────────────────────────
  {
    name: "device-mockup",
    title: "Device Mockups (MacBook & iPhone)",
    family: "opensourceui",
    description:
      "Signature d'opensourceui.in : frames CSS MacBook et iPhone propres, responsives et adaptés aux tokens dark/light.",
    dependencies: [],
    code: deviceMockupCode,
    demo: () => (
      <div className="grid w-full max-w-4xl grid-cols-1 items-center gap-8 lg:grid-cols-[1.5fr_0.9fr]">
        <MacbookMockup url="app.composents.dev">
          <div className="flex h-full flex-col justify-between bg-gradient-to-br from-brand/15 via-background to-brand-secondary/15 p-6">
            <div className="flex items-center justify-between">
              <Badge variant="brand">Workspace actif</Badge>
              <span className="font-mono text-xs text-muted-foreground">
                @composents/registry
              </span>
            </div>
            <div className="space-y-2">
              <p className="text-xl font-semibold tracking-tight">
                Même UI pour tous tes agents.
              </p>
              <p className="max-w-sm text-xs text-muted-foreground">
                Shadcn UI + OpensourceUI + Motion + React Three Fiber dans un
                seul repo GitHub.
              </p>
            </div>
          </div>
        </MacbookMockup>
        <IphoneMockup>
          <div className="flex h-full flex-col justify-between bg-gradient-to-b from-brand/20 via-background to-background p-5 pt-12">
            <Badge variant="glass" className="w-fit">
              Mobile UI
            </Badge>
            <div className="space-y-3">
              <p className="text-lg font-semibold leading-tight">
                Preview responsive instantanée
              </p>
              <Button size="sm" variant="glow" className="w-full">
                Déployer
              </Button>
            </div>
          </div>
        </IphoneMockup>
      </div>
    ),
  },
  {
    name: "bento-grid",
    title: "Bento Grid",
    family: "opensourceui",
    description:
      "Grille Bento marketing façon OpensourceUI + Magic UI avec cartes étendables et accentuation au survol.",
    dependencies: ["lucide-react"],
    code: bentoGridCode,
    demo: () => (
      <BentoGrid className="max-w-4xl">
        <BentoCard
          className="md:col-span-2"
          icon={<Layers className="size-4" />}
          title="Registry unifié Shadcn"
          description="Installable en une ligne via CLI ou découvert automatiquement via MCP par Claude, Cursor et Antigravity."
          href="#setup"
          cta="Voir la config"
          header={
            <div className="flex h-24 items-center justify-center bg-gradient-to-r from-brand/15 via-transparent to-brand-secondary/15 font-mono text-xs text-muted-foreground">
              npx shadcn@latest add @composents/bento-grid
            </div>
          }
        />
        <BentoCard
          icon={<Wand2 className="size-4" />}
          title="Motion natif"
          description="Effets spotlight, shimmer et beams respectant prefers-reduced-motion."
        />
        <BentoCard
          icon={<Box className="size-4" />}
          title="3D hybride"
          description="CSS 3D ultra-léger pour les cartes et React Three Fiber pour les vraies scènes WebGL."
        />
        <BentoCard
          className="md:col-span-2"
          icon={<Cpu className="size-4" />}
          title="Zéro drift entre tes projets"
          description="Chaque agent consomme exactement les mêmes tokens OKLCH et la même API de props."
        />
      </BentoGrid>
    ),
  },
  {
    name: "pricing-cards",
    title: "Pricing Cards",
    family: "opensourceui",
    description:
      "Grille tarifaire SaaS avec toggle Mensuel/Annuel, réutilisant directement Button et Badge du registry.",
    dependencies: ["lucide-react"],
    code: pricingCardsCode,
    demo: () => <PricingCards tiers={SAMPLE_TIERS} className="max-w-5xl" />,
  },
  {
    name: "hero-section",
    title: "Hero Section",
    family: "opensourceui",
    description:
      "Bloc Hero SaaS complet inspiré d'opensourceui.in : halo radial, badge d'annonce, double CTA et slot visuel.",
    dependencies: ["lucide-react"],
    code: heroSectionCode,
    demo: () => (
      <HeroSection
        className="max-w-4xl"
        badge="Shadcn + OpensourceUI + Motion + 3D"
        title={
          <>
            Un seul design system pour{" "}
            <span className="text-brand">tous tes agents</span>
          </>
        }
        description="Centralise tes primitives, blocs marketing, animations et scènes 3D dans un registry GitHub consommé partout en local comme en CI."
        footnote="Compatible React 19, Tailwind CSS v4 et serveur MCP Shadcn."
      />
    ),
  },
  {
    name: "navbar",
    title: "Floating Navbar",
    family: "opensourceui",
    description:
      "Barre de navigation flottante glassmorphism responsive avec menu mobile intégré et CTA Shadcn.",
    dependencies: ["lucide-react"],
    code: navbarCode,
    demo: () => (
      <div className="w-full max-w-4xl">
        <Navbar
          brand={
            <>
              <Layers className="size-4 text-brand" />
              <span>composents</span>
            </>
          }
          links={[
            { label: "Composants", href: "#composants" },
            { label: "Blocs", href: "#blocs" },
            { label: "Motion", href: "#motion" },
            { label: "3D", href: "#3d" },
          ]}
        />
      </div>
    ),
  },
  {
    name: "faq-accordion",
    title: "FAQ Accordion",
    family: "opensourceui",
    description:
      "Accordéon FAQ marketing épuré, mode simple ou multiple, navigation clavier et rotation du chevron.",
    dependencies: ["lucide-react"],
    code: faqAccordionCode,
    demo: () => (
      <FaqAccordion
        items={SAMPLE_FAQ}
        defaultOpenIds={["mcp"]}
        className="max-w-2xl"
      />
    ),
  },
  {
    name: "testimonials-grid",
    title: "Testimonials Grid",
    family: "opensourceui",
    description:
      "Grille de témoignages 3 colonnes avec étoiles, carte mise en avant et composant Avatar du registry.",
    dependencies: ["lucide-react"],
    code: testimonialsGridCode,
    demo: () => (
      <TestimonialsGrid items={SAMPLE_TESTIMONIALS} className="max-w-5xl" />
    ),
  },
  {
    name: "stats-banner",
    title: "Stats Banner",
    family: "opensourceui",
    description:
      "Bandeau KPI / métriques responsive 4 colonnes avec badges de tendance et icônes Lucide.",
    dependencies: ["lucide-react"],
    code: statsBannerCode,
    demo: () => <StatsBanner items={SAMPLE_STATS} className="max-w-5xl" />,
  },
  {
    name: "expandable-tabs",
    title: "Expandable Tabs",
    family: "opensourceui",
    description:
      "Barre d'onglets icônes (beUI) où l'onglet actif se déploie en pilule libellée avec panneau morphing directionnel.",
    dependencies: ["motion"],
    code: expandableTabsCode,
    demo: () => <ExpandableTabsDemo />,
  },
  {
    name: "bloom-menu",
    title: "Bloom Menu",
    family: "opensourceui",
    description:
      "Bouton qui s'ouvre en grille d'actions avec éclosion radiale en iris et items échelonnés (beUI).",
    dependencies: ["motion", "lucide-react"],
    code: bloomMenuCode,
    demo: () => <BloomMenuDemo />,
  },
  {
    name: "not-found-terminal",
    title: "404 Terminal Block",
    family: "opensourceui",
    description:
      "Bloc 404 terminal interactif (beUI) qui tape une commande cd échouée, affiche le statut 404 et propose un retour rapide.",
    dependencies: ["motion"],
    code: notFoundTerminalCode,
    demo: () => <NotFoundTerminalDemo />,
  },

  // ─── APP / SAAS (18) ──────────────────────────────────────────────
  {
    name: "command-palette",
    title: "Command Palette (⌘K)",
    family: "app",
    description:
      "Palette de commandes clavier (⌘K / Ctrl+K) façon cmdk avec recherche temps réel, flèches ↑/↓, groupes et raccourcis.",
    dependencies: ["motion", "lucide-react"],
    code: commandPaletteCode,
    demo: () => <CommandPaletteDemo />,
  },
  {
    name: "toast",
    title: "Toast Notifications",
    family: "app",
    description:
      "Notifications empilées animées façon Sonner avec ToastProvider, hook useToast() et variantes sémantiques.",
    dependencies: ["motion", "lucide-react"],
    code: toastCode,
    demo: () => <ToastDemo />,
  },
  {
    name: "drawer",
    title: "Drawer / Bottom Sheet",
    family: "app",
    description:
      "Panneau glissant bas (bottom sheet façon Vaul) ou latéral droit avec physique ressort Motion et fermeture Escape.",
    dependencies: ["motion", "lucide-react"],
    code: drawerCode,
    demo: () => <DrawerDemo />,
  },
  {
    name: "data-table",
    title: "Data Table",
    family: "app",
    description:
      "Table SaaS typée générique façon Kibo UI : filtre instantané, tri par colonne, rendu custom et pagination.",
    dependencies: ["lucide-react"],
    code: dataTableCode,
    demo: () => (
      <DataTable
        data={SAMPLE_TABLE_DATA}
        columns={SAMPLE_TABLE_COLUMNS}
        pageSize={4}
        className="max-w-3xl"
      />
    ),
  },
  {
    name: "file-dropzone",
    title: "File Dropzone",
    family: "app",
    description:
      "Zone d'upload drag-and-drop façon Kibo / Origin UI avec validation de taille max et gestion de la liste de fichiers.",
    dependencies: ["lucide-react"],
    code: fileDropzoneCode,
    demo: () => (
      <FileDropzone
        accept=".png,.jpg,.pdf,.json,.tsx"
        maxSizeMb={5}
        className="max-w-md"
      />
    ),
  },
  {
    name: "otp-input",
    title: "OTP Input",
    family: "app",
    description:
      "Champ de code inspiré de beUI, en chiffres ou en lettres et chiffres : caractères qui glissent par case, curseur clignotant, secousse d'erreur et coche de validation animée.",
    dependencies: ["motion"],
    code: otpInputCode,
    demo: () => <OtpInputDemo />,
  },
  {
    name: "file-tree",
    title: "File Tree",
    family: "app",
    description:
      "Arborescence composable fichiers/dossiers (beUI) avec branches animées, sélection partagée fluide et navigation clavier complète.",
    dependencies: ["motion", "lucide-react"],
    code: fileTreeCode,
    demo: () => <FileTreeDemo />,
  },
  {
    name: "notification-stack",
    title: "Notification Stack",
    family: "app",
    description:
      "Pile de notifications compacte façon beUI qui s'éventaille en liste lisible au survol, au focus ou au clic.",
    dependencies: ["motion", "lucide-react"],
    code: notificationStackCode,
    demo: () => <NotificationStackDemo />,
  },
  {
    name: "sparkline",
    title: "Sparkline",
    family: "app",
    description:
      "Graphique tendance SVG inline (beUI) à courbes monotones/step morphées par ressort, badge delta et inspection interactive.",
    dependencies: ["motion"],
    code: sparklineCode,
    demo: () => <SparklineDemo />,
  },
  {
    name: "adaptive-stepper",
    title: "Adaptive Stepper",
    family: "app",
    description:
      "Compteur numérique composable (beUI) qui adapte ses bornes min/max avec chiffres défilants à chaque incrément.",
    dependencies: ["motion", "lucide-react"],
    code: adaptiveStepperCode,
    demo: () => <AdaptiveStepperDemo />,
  },
  {
    name: "color-selector",
    title: "Color Selector",
    family: "app",
    description:
      "Pastilles de couleurs animées (beUI) avec anneau de sélection glissant sur ressort et navigation clavier radio.",
    dependencies: ["motion"],
    code: colorSelectorCode,
    demo: () => <ColorSelectorDemo />,
  },
  {
    name: "pagination",
    title: "Animated Pagination",
    family: "app",
    description:
      "Pagination animée (beUI) avec pilule active glissante, fenêtre coulissante et ellipses de saut rapide.",
    dependencies: ["motion", "lucide-react"],
    code: paginationCode,
    demo: () => <PaginationDemo />,
  },
  {
    name: "breadcrumb",
    title: "Animated Breadcrumb",
    family: "app",
    description:
      "Fil d'Ariane composable (beUI) avec transitions douces et menu déroulant d'overflow pour les chemins longs.",
    dependencies: ["motion", "lucide-react"],
    code: breadcrumbCode,
    demo: () => <BreadcrumbDemo />,
  },
  {
    name: "bouncy-accordion",
    title: "Bouncy Accordion",
    family: "app",
    description:
      "Accordéon à ressort pondéré (beUI) avec icônes par ligne et révélation fluide compatible reduced-motion.",
    dependencies: ["motion", "lucide-react"],
    code: bouncyAccordionCode,
    demo: () => <BouncyAccordionDemo />,
  },
  {
    name: "range-slider-fluid",
    title: "Fluid Range Slider",
    family: "app",
    description:
      "Curseur fluide sans poignée (beUI) avec remplissage liquide arrondi et inversion automatique du contraste du texte.",
    dependencies: ["motion"],
    code: rangeSliderFluidCode,
    demo: () => <FluidSliderDemo />,
  },
  {
    name: "poll-vote",
    title: "Poll Vote",
    family: "app",
    description:
      "Sondage interactif en un clic (beUI) avec anneau coché, vague de barres de pourcentage et total animé.",
    dependencies: ["motion"],
    code: pollVoteCode,
    demo: () => <PollVoteDemo />,
  },
  {
    name: "task-check",
    title: "Task Check",
    family: "app",
    description:
      "Ligne de tâche tactile (beUI) avec coche rebondissante, onde circulaire et rature ondulée animée.",
    dependencies: ["motion"],
    code: taskCheckCode,
    demo: () => <TaskCheckDemo />,
  },
  {
    name: "donut-chart",
    title: "Donut Chart",
    family: "app",
    description:
      "Graphique donut SVG animé (beUI) à segments arrondis, lecture centrale synchronisée et légende interactive.",
    dependencies: ["motion"],
    code: donutChartCode,
    demo: () => <DonutChartDemo />,
  },

  // ─── AI UI (11) ───────────────────────────────────────────────────
  {
    name: "prompt-input",
    title: "Prompt Input",
    family: "ai",
    description:
      "Zone de prompt IA auto-extensible avec chips de pièces jointes, barre d'outils custom et bouton Stop en streaming.",
    dependencies: ["lucide-react"],
    code: promptInputCode,
    demo: () => <PromptInputDemo />,
  },
  {
    name: "chat-message",
    title: "Chat Message",
    family: "ai",
    description:
      "Bulles de conversation utilisateur / assistant avec Avatar, curseur de streaming, horodatage et copie en un clic.",
    dependencies: ["lucide-react"],
    code: chatMessageCode,
    demo: () => (
      <div className="w-full max-w-xl space-y-4">
        <ChatMessage
          role="user"
          timestamp="13:31"
          content="Installe @composents/hero-section et @composents/prompt-input dans ce projet."
        />
        <ChatMessage
          role="assistant"
          timestamp="13:31"
          streaming
          content="J'ai installé les deux composants depuis le registry @composents et synchronisé les tokens Tailwind v4."
        />
      </div>
    ),
  },
  {
    name: "tool-call-card",
    title: "Tool Call Card",
    family: "ai",
    description:
      "Trace dépliable d'appel d'outil agent (MCP / function calling) avec statut running/success/error, latence et JSON.",
    dependencies: ["lucide-react"],
    code: toolCallCardCode,
    demo: () => (
      <div className="w-full max-w-lg space-y-3">
        <ToolCallCard
          toolName="shadcn_mcp.add_component"
          status="success"
          durationMs={412}
          defaultOpen
          input={{ registry: "@composents", item: "tool-call-card" }}
          output={{ written: "src/components/ai/tool-call-card.tsx" }}
        />
        <ToolCallCard
          toolName="registry.validate"
          status="running"
          input={{ items: 39 }}
        />
      </div>
    ),
  },
  {
    name: "reasoning-panel",
    title: "Reasoning Panel",
    family: "ai",
    description:
      "Panneau dépliable de raisonnement / thinking d'agent avec icône pulsante en streaming et ouverture fluide Motion.",
    dependencies: ["motion", "lucide-react"],
    code: reasoningPanelCode,
    demo: () => (
      <ReasoningPanel
        title="Planification de l'architecture UI"
        durationLabel="1.8s"
        isStreaming
        defaultOpen
        className="max-w-lg"
      >
        <p>1. Vérification des items existants dans @composents/registry.json.</p>
        <p>2. Réutilisation de Button, Badge et Avatar pour garder un seul thème.</p>
        <p>3. Génération des endpoints JSON dans public/r/.</p>
      </ReasoningPanel>
    ),
  },
  {
    name: "model-selector",
    title: "Model Selector",
    family: "ai",
    description:
      "Sélecteur de modèle IA filtrable avec fournisseur, fenêtre de contexte et badges de spécialité.",
    dependencies: ["lucide-react"],
    code: modelSelectorCode,
    demo: () => <ModelSelectorDemo />,
  },
  {
    name: "voice-orb",
    title: "Voice Orb",
    family: "ai",
    description:
      "Sphère liquide WebGL inspirée de beUI qui respire et réagit à un niveau vocal (0–1, MotionValue ou AnalyserNode) avec pause hors-écran.",
    dependencies: ["motion"],
    code: voiceOrbCode,
    demo: () => <VoiceOrbDemo />,
  },
  {
    name: "citations",
    title: "Citations",
    family: "ai",
    description:
      "Marqueurs de citations inline et liste de sources dépliable animée (beUI) pour ancrer les réponses d'agents IA.",
    dependencies: ["motion", "lucide-react"],
    code: citationsCode,
    demo: () => <CitationsDemo />,
  },
  {
    name: "thinking-shimmer",
    title: "Thinking Shimmer",
    family: "ai",
    description:
      "Reflet discret animé (beUI) pour indiquer l'état de réflexion d'un agent IA tout en restant parfaitement lisible.",
    dependencies: [],
    code: thinkingShimmerCode,
    demo: () => <ThinkingShimmerDemo />,
  },
  {
    name: "agent-progress",
    title: "Agent Progress",
    family: "ai",
    description:
      "Indicateur compact d'activité IA (beUI) combinant glyphe animé, verbe d'action et chronomètre tabulaire en direct.",
    dependencies: ["motion"],
    code: agentProgressCode,
    demo: () => <AgentProgressDemo />,
  },
  {
    name: "todo-list",
    title: "Agent Todo List",
    family: "ai",
    description:
      "Plan de tâches d'agent dépliable (beUI) avec icônes de statut morphing, compteur d'avancement et transitions fluides.",
    dependencies: ["motion", "lucide-react"],
    code: todoListCode,
    demo: () => <TodoListDemo />,
  },
  {
    name: "image-generation",
    title: "Image Generation",
    family: "ai",
    description:
      "Surface de génération d'image IA (beUI) passant de la file d'attente au raffinement progressif puis au rendu final sans layout shift.",
    dependencies: ["motion", "lucide-react"],
    code: imageGenerationCode,
    demo: () => <ImageGenerationDemo />,
  },

  // ─── MOTION (27) ──────────────────────────────────────────────────
  {
    name: "spotlight-card",
    title: "Spotlight Card",
    family: "motion",
    description:
      "Carte avec halo radial dynamique qui suit le curseur en temps réel via Motion (useMotionValue + useMotionTemplate).",
    dependencies: ["motion"],
    code: spotlightCardCode,
    demo: () => (
      <div className="grid w-full max-w-2xl grid-cols-1 gap-4 sm:grid-cols-2">
        <SpotlightCard>
          <Zap className="mb-3 size-5 text-brand" />
          <h3 className="font-semibold">Survol interactif</h3>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Déplace ta souris sur la carte pour voir le faisceau radial suivre
            le pointeur sans re-render React.
          </p>
        </SpotlightCard>
        <SpotlightCard spotlightColor="color-mix(in oklch, var(--brand-secondary) 26%, transparent)">
          <Sparkles className="mb-3 size-5 text-brand-secondary" />
          <h3 className="font-semibold">Couleur paramétrable</h3>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Utilise directement tes variables CSS OKLCH (--brand,
            --brand-secondary).
          </p>
        </SpotlightCard>
      </div>
    ),
  },
  {
    name: "shimmer-button",
    title: "Shimmer Button",
    family: "motion",
    description:
      "Bouton style Magic UI avec bordure conique lumineuse animée et ressort Motion au clic.",
    dependencies: ["motion"],
    code: shimmerButtonCode,
    demo: () => (
      <div className="flex flex-wrap items-center justify-center gap-4">
        <ShimmerButton>
          <Sparkles className="size-4 text-brand" />
          Générer avec mes agents
        </ShimmerButton>
        <ShimmerButton
          shimmerColor="var(--brand-secondary)"
          borderRadius="0.75rem"
        >
          Lancer la démo
        </ShimmerButton>
      </div>
    ),
  },
  {
    name: "animated-beam",
    title: "Animated Beam",
    family: "motion",
    description:
      "Faisceau SVG courbé animé entre deux refs DOM, parfait pour illustrer des flux IA, API ou multi-agents.",
    dependencies: ["motion"],
    code: animatedBeamCode,
    demo: () => <AnimatedBeamDemo />,
  },
  {
    name: "text-reveal",
    title: "Text Reveal (BlurFade & Gradient)",
    family: "motion",
    description:
      "Apparition douce flou → net (BlurFade) + texte dégradé animé (AnimatedGradientText) compatibles reduced-motion.",
    dependencies: ["motion"],
    code: textRevealCode,
    demo: () => (
      <div className="max-w-xl space-y-3 text-center">
        <BlurFade delay={0.05}>
          <Badge variant="brand">Motion + Tailwind v4</Badge>
        </BlurFade>
        <BlurFade delay={0.15}>
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Construis vite avec{" "}
            <AnimatedGradientText>tes propres composants</AnimatedGradientText>
          </h2>
        </BlurFade>
        <BlurFade delay={0.28}>
          <p className="text-sm text-muted-foreground">
            Clique sur « Rejouer » en haut à droite du canvas pour relancer
            l&apos;animation d&apos;entrée.
          </p>
        </BlurFade>
      </div>
    ),
  },
  {
    name: "marquee",
    title: "Marquee",
    family: "motion",
    description:
      "Bandeau défilant infini façon Magic UI (horizontal ou vertical), pause au survol et fondu sur les bords.",
    dependencies: ["motion"],
    code: marqueeCode,
    demo: () => (
      <div className="w-full max-w-3xl space-y-3">
        <Marquee duration={22}>
          {[
            "Shadcn UI",
            "OpensourceUI.in",
            "Motion",
            "Magic UI",
            "Aceternity",
            "React Three Fiber",
            "Tailwind v4",
          ].map((label) => (
            <div
              key={label}
              className="rounded-xl border border-border bg-card px-4 py-2 text-xs font-medium text-foreground shadow-xs"
            >
              {label}
            </div>
          ))}
        </Marquee>
        <Marquee reverse duration={26}>
          {[
            "@composents/hero-section",
            "@composents/dock",
            "@composents/border-beam",
            "@composents/floating-orb-3d",
            "@composents/pricing-cards",
          ].map((item) => (
            <div
              key={item}
              className="rounded-xl border border-brand/30 bg-brand/10 px-4 py-2 font-mono text-xs text-brand"
            >
              {item}
            </div>
          ))}
        </Marquee>
      </div>
    ),
  },
  {
    name: "number-ticker",
    title: "Number Ticker",
    family: "motion",
    description:
      "Compteur numérique animé par ressort Motion au scroll (useInView), avec formatage décimal et préfixe/suffixe.",
    dependencies: ["motion"],
    code: numberTickerCode,
    demo: () => (
      <div className="grid w-full max-w-2xl grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-border bg-card p-5 text-center">
          <NumberTicker
            value={28}
            className="text-4xl font-bold text-brand"
          />
          <p className="mt-1 text-xs text-muted-foreground">Composants prêts</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-5 text-center">
          <NumberTicker
            value={99.9}
            decimalPlaces={1}
            suffix="%"
            className="text-4xl font-bold"
          />
          <p className="mt-1 text-xs text-muted-foreground">Cohérence UI</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-5 text-center">
          <NumberTicker
            value={1240}
            prefix="+"
            className="text-4xl font-bold"
          />
          <p className="mt-1 text-xs text-muted-foreground">Installs agents</p>
        </div>
      </div>
    ),
  },
  {
    name: "dock",
    title: "Magnification Dock",
    family: "motion",
    description:
      "Dock façon macOS / Magic UI avec grossissement physique fluide selon la proximité du curseur.",
    dependencies: ["motion"],
    code: dockCode,
    demo: () => (
      <div className="flex flex-col items-center gap-4">
        <Dock>
          <DockIcon label="Accueil">
            <Home className="size-5" />
          </DockIcon>
          <DockIcon label="Composants">
            <Layers className="size-5" />
          </DockIcon>
          <DockIcon label="Projets">
            <FolderKanban className="size-5" />
          </DockIcon>
          <DockIcon label="Agents">
            <Bot className="size-5" />
          </DockIcon>
          <DockIcon label="GitHub">
            <Github className="size-5" />
          </DockIcon>
          <DockIcon label="Réglages">
            <Settings className="size-5" />
          </DockIcon>
        </Dock>
        <p className="text-xs text-muted-foreground">
          Passe la souris le long du dock pour tester l&apos;effet loupe.
        </p>
      </div>
    ),
  },
  {
    name: "border-beam",
    title: "Border Beam",
    family: "motion",
    description:
      "Faisceau lumineux continu parcourant la bordure arrondie d'une carte (style Magic UI).",
    dependencies: ["motion"],
    code: borderBeamCode,
    demo: () => (
      <div className="relative w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-lg">
        <BorderBeam duration={4.5} />
        <Badge variant="brand">Magic UI Style</Badge>
        <h3 className="mt-3 text-lg font-semibold tracking-tight">
          Bordure lumineuse orbitale
        </h3>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Pose simplement <code className="font-mono text-xs">&lt;BorderBeam /&gt;</code>{" "}
          dans n&apos;importe quel conteneur <code className="font-mono text-xs">relative</code>.
        </p>
      </div>
    ),
  },
  {
    name: "magnetic-button",
    title: "Magnetic Button",
    family: "motion",
    description:
      "Bouton CTA magnétique qui s'aimante légèrement vers le pointeur avec ressort Motion et retour fluide.",
    dependencies: ["motion"],
    code: magneticButtonCode,
    demo: () => (
      <div className="flex flex-col items-center gap-4">
        <MagneticButton>
          <Sparkles className="size-4" />
          Approche le curseur
        </MagneticButton>
        <p className="text-xs text-muted-foreground">
          Force magnétique paramétrable via la prop <code className="font-mono">strength</code>.
        </p>
      </div>
    ),
  },
  {
    name: "dynamic-island",
    title: "Dynamic Island",
    family: "motion",
    description:
      "Pilule morphing style iOS (beUI) qui redimensionne sa coque sur ressort réel entre vues compactes et étendues avec fondu flouté.",
    dependencies: ["motion"],
    code: dynamicIslandCode,
    demo: () => <DynamicIslandDemo />,
  },
  {
    name: "hold-action-button",
    title: "Hold Action Button",
    family: "motion",
    description:
      "Bouton de confirmation par appui long (beUI) avec vague liquide verticale ou horizontale et annulation au relâchement.",
    dependencies: ["motion"],
    code: holdActionButtonCode,
    demo: () => <HoldActionButtonDemo />,
  },
  {
    name: "text-scramble",
    title: "Text Scramble",
    family: "motion",
    description:
      "Animation de décodage caractère par caractère (beUI) accessible aux lecteurs d'écran et compatible reduced-motion.",
    dependencies: ["motion"],
    code: textScrambleCode,
    demo: () => <TextScrambleDemo />,
  },
  {
    name: "before-after-slider",
    title: "Before After Slider",
    family: "motion",
    description:
      "Comparateur Avant/Après (beUI) avec séparateur souple qui se courbe à la vitesse du drag, chevrons réactifs et support clavier.",
    dependencies: ["motion", "lucide-react"],
    code: beforeAfterSliderCode,
    demo: () => <BeforeAfterSliderDemo />,
  },
  {
    name: "slide-action-button",
    title: "Slide Action Button",
    family: "motion",
    description:
      "Bouton glisser-pour-confirmer (beUI) : tire le curseur jusqu'au bout pour valider, relâche tôt pour un retour ressort.",
    dependencies: ["motion"],
    code: slideActionButtonCode,
    demo: () => <SlideActionButtonDemo />,
  },
  {
    name: "expanding-arrow-button",
    title: "Expanding Arrow Button",
    family: "motion",
    description:
      "Bouton CTA (beUI) avec pastille d'accent qui se déploie en traînée de flèche pointillée au survol ou au focus.",
    dependencies: ["motion"],
    code: expandingArrowButtonCode,
    demo: () => <ExpandingArrowButtonDemo />,
  },
  {
    name: "button-stateful",
    title: "Stateful Button",
    family: "motion",
    description:
      "Bouton à états (idle → loading → success / error) façon beUI avec fondu flouté et largeur morphing.",
    dependencies: ["motion", "lucide-react"],
    code: buttonStatefulCode,
    demo: () => <StatefulButtonDemo />,
  },
  {
    name: "button-metallic",
    title: "Metallic Button",
    family: "motion",
    description:
      "Bouton finition chrome brossé (beUI) avec bordure métallique et reflet lumineux qui traverse au survol.",
    dependencies: ["motion"],
    code: buttonMetallicCode,
    demo: () => <MetallicButtonDemo />,
  },
  {
    name: "like-button",
    title: "Like Button",
    family: "motion",
    description:
      "Bouton cœur tactile (beUI) qui rebondit, projette un anneau d'étincelles et fait rouler son compteur.",
    dependencies: ["motion", "lucide-react"],
    code: likeButtonCode,
    demo: () => <LikeButtonDemo />,
  },
  {
    name: "copy-button",
    title: "Copy Button",
    family: "motion",
    description:
      "Bouton copier (beUI) qui teinte la pilule, dessine une coche et transforme « Copy » en « Copied » lettre par lettre.",
    dependencies: ["motion", "lucide-react"],
    code: copyButtonCode,
    demo: () => <CopyButtonDemo />,
  },
  {
    name: "star-rating",
    title: "Star Rating",
    family: "motion",
    description:
      "Notation par étoiles animée (beUI) où la note choisie ondule sur toute la rangée avec étincelles.",
    dependencies: ["motion", "lucide-react"],
    code: starRatingCode,
    demo: () => <StarRatingDemo />,
  },
  {
    name: "confetti",
    title: "Confetti Burst",
    family: "motion",
    description:
      "Helper impératif confetti() sur canvas éphémère (0 dépendance) + ConfettiButton pour célébrer les succès.",
    dependencies: [],
    code: confettiCode,
    demo: () => <ConfettiDemo />,
  },
  {
    name: "click-burst",
    title: "Click Burst",
    family: "motion",
    description:
      "Wrapper micro-interaction (beUI) qui déclenche une gerbe d'étincelles au point exact du clic.",
    dependencies: ["motion"],
    code: clickBurstCode,
    demo: () => <ClickBurstDemo />,
  },
  {
    name: "text-morph",
    title: "Text Morph",
    family: "motion",
    description:
      "Morphing de texte caractère par caractère (beUI) : les lettres communes glissent pendant que les nouvelles apparaissent.",
    dependencies: ["motion"],
    code: textMorphCode,
    demo: () => <TextMorphDemo />,
  },
  {
    name: "text-shimmer",
    title: "Text Shimmer",
    family: "motion",
    description:
      "Balayage lumineux dégradé sur texte (beUI) pour le chargement ou la mise en valeur, compatible reduced-motion.",
    dependencies: ["motion"],
    code: textShimmerCode,
    demo: () => <TextShimmerDemo />,
  },
  {
    name: "digit-swap",
    title: "Digit Swap",
    family: "motion",
    description:
      "Chiffres à slots fixes qui roulent dans la direction du changement (beUI), avec décalage et suffixe stylé.",
    dependencies: ["motion"],
    code: digitSwapCode,
    demo: () => <DigitSwapDemo />,
  },
  {
    name: "loader",
    title: "Multi-Variant Loader",
    family: "motion",
    description:
      "Indicateur de chargement beUI avec 17 variantes (spinner, dots, bars, dot-matrix, morph, comet, newton, helix, ascii, percent).",
    dependencies: ["motion"],
    code: loaderCode,
    demo: () => <LoaderDemo />,
  },
  {
    name: "status-icon",
    title: "Morphing Status Icon",
    family: "motion",
    description:
      "Icône SVG unique (beUI) qui se transforme d'un arc de synchro en badge vert, ambre ou rouge avec tracé animé.",
    dependencies: ["motion"],
    code: statusIconCode,
    demo: () => <StatusIconDemo />,
  },

  // ─── 3D (3) ───────────────────────────────────────────────────────
  {
    name: "tilt-card-3d",
    title: "3D Tilt Card (CSS Perspective)",
    family: "three",
    description:
      "Carte 3D interactive façon Aceternity en pur CSS perspective (zéro WebGL) avec couches flottantes en profondeur Z.",
    dependencies: [],
    code: tiltCard3dCode,
    demo: () => (
      <Card3DContainer className="w-full max-w-sm">
        <Card3DBody className="w-full space-y-4">
          <Card3DItem translateZ={36}>
            <Badge variant="brand">CSS 3D • 0 kB WebGL</Badge>
          </Card3DItem>
          <Card3DItem translateZ={52}>
            <h3 className="text-xl font-bold tracking-tight">
              Profondeur Z multi-couches
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Survole la carte : chaque élément se détache sur son propre plan
              3D.
            </p>
          </Card3DItem>
          <Card3DItem
            translateZ={68}
            className="flex h-36 items-center justify-center rounded-xl border border-brand/30 bg-gradient-to-br from-brand/25 via-background to-brand-secondary/25"
          >
            <Box className="size-12 text-brand" />
          </Card3DItem>
          <Card3DItem
            translateZ={40}
            className="flex items-center justify-between pt-1"
          >
            <span className="font-mono text-xs text-muted-foreground">
              @composents/tilt-card-3d
            </span>
            <Button size="sm" variant="glow">
              Utiliser
            </Button>
          </Card3DItem>
        </Card3DBody>
      </Card3DContainer>
    ),
  },
  {
    name: "floating-orb-3d",
    title: "Floating Orb 3D (R3F)",
    family: "three",
    description:
      "Sphère métallique déformée en temps réel via React Three Fiber + Drei (MeshDistortMaterial + Float) avec suivi de souris.",
    dependencies: ["three", "@react-three/fiber", "@react-three/drei"],
    code: floatingOrb3dCode,
    demo: () => (
      <div className="w-full max-w-lg">
        <FloatingOrb3D />
      </div>
    ),
  },
  {
    name: "interactive-scene-3d",
    title: "Interactive Scene 3D (R3F)",
    family: "three",
    description:
      "Scène 3D interactive React Three Fiber + Drei : TorusKnot sculpté + overlay wireframe + Sparkles + OrbitControls.",
    dependencies: ["three", "@react-three/fiber", "@react-three/drei"],
    code: interactiveScene3dCode,
    demo: () => (
      <div className="w-full max-w-xl">
        <InteractiveScene3D />
      </div>
    ),
  },
  // ── Arc UI (MIT) : Overlays & UI ───────────────────────────────────────────
  {
    name: "dialog",
    title: "Dialog",
    family: "shadcn",
    description:
      "Dialogue modal accessible (portail, focus trap, Échap/backdrop) avec entrée à ressort façon Arc UI.",
    dependencies: ["motion", "lucide-react", "@radix-ui/react-slot"],
    code: dialogCode,
    demo: () => <DialogDemo />,
  },
  {
    name: "popover",
    title: "Popover",
    family: "shadcn",
    description:
      "Popover flottant conscient du viewport avec retournement automatique et animation directionnelle.",
    dependencies: ["motion", "@radix-ui/react-slot"],
    code: popoverCode,
    demo: () => <PopoverDemo />,
  },
  {
    name: "tooltip",
    title: "Tooltip",
    family: "shadcn",
    description:
      "Infobulle accessible avec délai configurable, fenêtre de chaleur partagée (TooltipProvider) et placement directionnel.",
    dependencies: ["motion", "@radix-ui/react-slot"],
    code: tooltipCode,
    demo: () => <TooltipDemo />,
  },
  {
    name: "dropdown-menu",
    title: "Dropdown Menu",
    family: "shadcn",
    description:
      "Menu déroulant complet au clavier (Flèches, Home/End, typeahead) avec surlignage glissant à ressort.",
    dependencies: ["motion", "@radix-ui/react-slot"],
    code: dropdownMenuCode,
    demo: () => <DropdownMenuDemo />,
  },
  // ── Arc UI (MIT) : Inputs & App ────────────────────────────────────────────
  {
    name: "scrub-input",
    title: "Scrub Input",
    family: "app",
    description:
      "Champ numérique d'inspecteur avec scrub horizontal sur le label, expressions arithmétiques, cycle d'unités et résistance aux bornes.",
    dependencies: ["motion"],
    code: scrubInputCode,
    demo: () => <ScrubInputDemo />,
  },
  {
    name: "tag-input",
    title: "Tag Input",
    family: "app",
    description:
      "Saisie de tags animée à ressort avec anneau de sélection clavier glissant et pulsation sur doublon.",
    dependencies: ["motion", "lucide-react"],
    code: tagInputCode,
    demo: () => <TagInputDemo />,
  },
  {
    name: "shortcut-recorder",
    title: "Shortcut Recorder",
    family: "app",
    description:
      "Enregistreur de raccourcis clavier sensible à la plateforme (macOS/Windows) avec détection de conflits et touches réservées.",
    dependencies: ["motion", "lucide-react"],
    code: shortcutRecorderCode,
    demo: () => <ShortcutRecorderDemo />,
  },
  {
    name: "elastic-slider",
    title: "Elastic Slider",
    family: "app",
    description:
      "Curseur élastique avec étirement caoutchouc aux extrémités, bulle de valeur dynamique et crans magnétiques.",
    dependencies: ["motion"],
    code: elasticSliderCode,
    demo: () => <ElasticSliderDemo />,
  },
  {
    name: "segmented-control",
    title: "Segmented Control",
    family: "app",
    description:
      "Contrôle segmenté avec pilule glissante partagée, roving tabindex clavier et fondu de bordure en scroll.",
    dependencies: ["motion"],
    code: segmentedControlCode,
    demo: () => <SegmentedControlDemo />,
  },
  {
    name: "morph-select",
    title: "Morph Select",
    family: "app",
    description:
      "Select combobox morphing dont le bouton s'étend fluidement en liste groupée recherchable avec surlignage glissant.",
    dependencies: ["motion", "lucide-react"],
    code: morphSelectCode,
    demo: () => <MorphSelectDemo />,
  },
  {
    name: "inline-edit",
    title: "Inline Edit",
    family: "app",
    description:
      "Édition de texte sur place sans décalage de mise en page, sauvegarde asynchrone optimiste et rollback en cas d'erreur.",
    dependencies: ["motion", "lucide-react"],
    code: inlineEditCode,
    demo: () => <InlineEditDemo />,
  },
  {
    name: "password-strength",
    title: "Password Strength",
    family: "app",
    description:
      "Champ de création de mot de passe avec jauge 4 segments, checkmarks dessinés, compteur roulant et secousse d'erreur.",
    dependencies: ["motion"],
    code: passwordStrengthCode,
    demo: () => <PasswordStrengthDemo />,
  },
  {
    name: "bottom-sheet",
    title: "Bottom Sheet",
    family: "app",
    description:
      "Feuille inférieure mobile avec crans d'ancrage (detents), lancer vers le bas pour fermer et focus trap.",
    dependencies: ["motion", "lucide-react", "@radix-ui/react-slot"],
    code: bottomSheetCode,
    demo: () => <BottomSheetDemo />,
  },
  {
    name: "resizable-panels",
    title: "Resizable Panels",
    family: "app",
    description:
      "Panneaux redimensionnables horizontaux/verticaux au pointeur et au clavier avec panneaux rétractables et reset au double-clic.",
    dependencies: ["motion", "lucide-react"],
    code: resizablePanelsCode,
    demo: () => <ResizablePanelsDemo />,
  },
  {
    name: "expandable-card",
    title: "Expandable Card",
    family: "app",
    description:
      "Carte extensible à ressort avec transition de description mot-à-mot, aperçu replié et fermeture à Échap.",
    dependencies: ["motion", "lucide-react"],
    code: expandableCardCode,
    demo: () => <ExpandableCardDemo />,
  },
  // ── Arc UI (MIT) : Blocks ──────────────────────────────────────────────────
  {
    name: "changelog-feed",
    title: "Changelog Feed",
    family: "opensourceui",
    description:
      "Flux de changelog groupé par mois avec filtres par catégorie, entrées dépliables et abonnement morphing.",
    dependencies: ["motion", "lucide-react"],
    code: changelogFeedCode,
    demo: () => <ChangelogFeedDemo />,
  },
  {
    name: "plan-comparison",
    title: "Plan Comparison",
    family: "opensourceui",
    description:
      "Matrice de comparaison d'offres avec bascule mensuel/annuel animée, filtre des différences et rail de sélection.",
    dependencies: ["motion", "lucide-react"],
    code: planComparisonCode,
    demo: () => <PlanComparisonDemo />,
  },
  {
    name: "comparison-table",
    title: "Comparison Table",
    family: "opensourceui",
    description:
      "Tableau comparatif multi-concurrents avec en-têtes collants, filtre différences uniquement et sélecteur mobile.",
    dependencies: ["motion", "lucide-react"],
    code: comparisonTableCode,
    demo: () => <ComparisonTableDemo />,
  },
  {
    name: "page-header",
    title: "Page Header",
    family: "opensourceui",
    description:
      "En-tête de projet qui se condense au scroll avec menu d'actions débordantes, onglets animés et retour de copie.",
    dependencies: ["motion", "lucide-react"],
    code: pageHeaderCode,
    demo: () => <PageHeaderDemo />,
  },
  {
    name: "site-footer",
    title: "Site Footer",
    family: "opensourceui",
    description:
      "Pied de page multi-variantes (colonnes + newsletter, minimal, grande arche de marque) avec statut système et liens sociaux.",
    dependencies: ["motion", "lucide-react"],
    code: siteFooterCode,
    demo: () => <SiteFooterDemo />,
  },
  {
    name: "cta-section",
    title: "CTA Section",
    family: "opensourceui",
    description:
      "Section d'appel à l'action en variantes centrée, scindée (aperçu d'installation animé) ou bannière fermable.",
    dependencies: ["motion", "lucide-react"],
    code: ctaSectionCode,
    demo: () => <CtaSectionDemo />,
  },
  {
    name: "newsletter-signup",
    title: "Newsletter Signup",
    family: "opensourceui",
    description:
      "Inscription newsletter inline ou carte accompagnée d'une pile de numéros animée qui livre l'édition suivante au clic.",
    dependencies: ["motion", "lucide-react"],
    code: newsletterSignupCode,
    demo: () => <NewsletterSignupDemo />,
  },
  {
    name: "kbd",
    title: "Kbd",
    family: "shadcn",
    description:
      "Touches de clavier adaptées à Mac ou PC, qui s'enfoncent avec la vraie touche et peuvent déclencher le raccourci.",
    dependencies: [],
    code: kbdCode,
    demo: () => <KbdDemo />,
  },
  {
    name: "activity-heatmap",
    title: "Activity Heatmap",
    family: "app",
    description:
      "Calendrier d'activité sur un an avec vague d'apparition, infobulle glissante, filtre par niveau et navigation au clavier.",
    dependencies: ["motion"],
    code: activityHeatmapCode,
    demo: () => <ActivityHeatmapDemo />,
  },
  {
    name: "gauge",
    title: "Gauge",
    family: "app",
    description:
      "Jauge circulaire à 270° avec seuils colorés, remplissage animé et pourcentage qui défile.",
    dependencies: ["motion"],
    code: gaugeCode,
    demo: () => <GaugeDemo />,
  },
  {
    name: "metric-card",
    title: "Metric Card",
    family: "app",
    description:
      "Carte KPI compacte avec nombre animé, badge de tendance et textes qui changent sur place.",
    dependencies: ["motion"],
    code: metricCardCode,
    demo: () => <MetricCardDemo />,
  },
  {
    name: "usage-meter",
    title: "Usage Meter",
    family: "app",
    description:
      "Jauge de quota segmentée avec états proche et dépassé, nombres animés et légende interactive.",
    dependencies: ["motion", "lucide-react"],
    code: usageMeterCode,
    demo: () => <UsageMeterDemo />,
  },
  {
    name: "onboarding-checklist",
    title: "Onboarding Checklist",
    family: "app",
    description:
      "Liste de démarrage avec étapes asynchrones, anneau de progression et groupe des étapes terminées.",
    dependencies: ["motion", "lucide-react"],
    code: onboardingChecklistCode,
    demo: () => <OnboardingChecklistDemo />,
  },
  {
    name: "timeline",
    title: "Timeline",
    family: "app",
    description:
      "Fil d'activité groupé par jour avec titres collants, ligne qui se dessine et lignes dépliables.",
    dependencies: ["motion", "lucide-react"],
    code: timelineCode,
    demo: () => <TimelineDemo />,
  },
  {
    name: "json-viewer",
    title: "JSON Viewer",
    family: "app",
    description:
      "Arbre JSON repliable avec recherche, pagination, copie de valeur ou de chemin et navigation au clavier.",
    dependencies: ["motion", "lucide-react"],
    code: jsonViewerCode,
    demo: () => <JsonViewerDemo />,
  },
  {
    name: "code-block",
    title: "Code Block",
    family: "app",
    description:
      "Bloc de code avec coloration légère, bouton de copie et dépliage animé.",
    dependencies: ["motion", "lucide-react"],
    code: codeBlockCode,
    demo: () => <CodeBlockDemo />,
  },
  {
    name: "empty-state",
    title: "Empty State",
    family: "app",
    description:
      "État vide dont l'icône, le titre et la description se transforment sur place après une action.",
    dependencies: ["motion", "lucide-react"],
    code: emptyStateCode,
    demo: () => <EmptyStateDemo />,
  },
  {
    name: "split-button",
    title: "Split Button",
    family: "app",
    description:
      "Action principale couplée à un menu, avec libellé et icône qui se transforment sur place.",
    dependencies: ["motion", "lucide-react"],
    code: splitButtonCode,
    demo: () => <SplitButtonDemo />,
  },
  {
    name: "confirm-morph",
    title: "Confirm Morph",
    family: "app",
    description:
      "Bouton qui demande confirmation sur place (clic, maintien ou compte à rebours) avec annulation et nouvel essai.",
    dependencies: ["motion", "lucide-react"],
    code: confirmMorphCode,
    demo: () => <ConfirmMorphDemo />,
  },
  {
    name: "swipe-actions",
    title: "Swipe Actions",
    family: "app",
    description:
      "Lignes de liste à glisser façon messagerie, avec validation au glissement complet et menu accessible.",
    dependencies: ["motion", "lucide-react"],
    code: swipeActionsCode,
    demo: () => <SwipeActionsDemo />,
  },
  {
    name: "reactions",
    title: "Reactions",
    family: "app",
    description:
      "Barre de réactions avec compteurs animés et sélecteur compact utilisable au clavier.",
    dependencies: ["motion", "lucide-react"],
    code: reactionsCode,
    demo: () => <ReactionsDemo />,
  },
  {
    name: "action-swap",
    title: "Action Swap",
    family: "motion",
    description:
      "Bouton qui se transforme entre repos, travail, succès et échec.",
    dependencies: ["motion", "lucide-react"],
    code: actionSwapCode,
    demo: () => <ActionSwapDemo />,
  },
  {
    name: "theme-switch-eclipse",
    title: "Theme Switch Eclipse",
    family: "motion",
    description:
      "Bouton de thème qui fait passer la nouvelle apparence sur la page comme une éclipse.",
    dependencies: ["motion", "lucide-react"],
    code: themeSwitchEclipseCode,
    demo: () => <ThemeSwitchEclipseDemo />,
  },
  {
    name: "slot-text",
    title: "Slot Text",
    family: "motion",
    description:
      "Textes et nombres qui tournent vers leur nouvelle valeur comme une machine à sous.",
    dependencies: ["motion"],
    code: slotTextCode,
    demo: () => <SlotTextDemo />,
  },
  {
    name: "wave-text",
    title: "Wave Text",
    family: "motion",
    description:
      "Lettres qui ondulent, rebondissent ou se dispersent au survol, à l'apparition ou sur commande.",
    dependencies: ["motion"],
    code: waveTextCode,
    demo: () => <WaveTextDemo />,
  },
]

import * as React from "react"
import {
  Bell,
  Bot,
  FolderKanban,
  Home,
  Layers,
  Palette,
  Settings,
  Sparkles,
  Terminal,
  Zap,
} from "lucide-react"

import { Button } from "@/components/ui/button"

import {
  AdaptiveStepper,
  AdaptiveStepperDecrement,
  AdaptiveStepperIncrement,
  AdaptiveStepperValue,
} from "@/components/app/adaptive-stepper"
import {
  BouncyAccordion,
  type BouncyAccordionItem,
} from "@/components/app/bouncy-accordion"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/app/breadcrumb"
import {
  ColorSelector,
  ColorSelectorItem,
  ColorSelectorLabel,
  ColorSelectorList,
} from "@/components/app/color-selector"
import {
  DonutChart,
  DonutChartCenter,
  DonutChartLegend,
  DonutChartPlot,
  type DonutSegment,
} from "@/components/app/donut-chart"
import { Pagination } from "@/components/app/pagination"
import { PollVote, type PollOption } from "@/components/app/poll-vote"
import { FluidSlider } from "@/components/app/range-slider-fluid"
import { TaskCheck } from "@/components/app/task-check"

import { AgentProgress } from "@/components/ai/agent-progress"
import {
  ImageGeneration,
  type ImageGenerationStatus,
} from "@/components/ai/image-generation"
import { ThinkingShimmer } from "@/components/ai/thinking-shimmer"
import { TodoList, type TodoItem } from "@/components/ai/todo-list"

import { BloomMenu } from "@/components/blocks/bloom-menu"
import {
  ExpandableTabs,
  type ExpandableTabsItem,
} from "@/components/blocks/expandable-tabs"
import { NotFoundTerminal } from "@/components/blocks/not-found-terminal"

import { MetallicButton } from "@/components/motion/button-metallic"
import {
  StatefulButton,
  type ButtonState,
} from "@/components/motion/button-stateful"
import { ClickBurst } from "@/components/motion/click-burst"
import { confetti, ConfettiButton } from "@/components/motion/confetti"
import { CopyButton } from "@/components/motion/copy-button"
import { DigitSwap } from "@/components/motion/digit-swap"
import { ExpandingArrowButton } from "@/components/motion/expanding-arrow-button"
import { LikeButton } from "@/components/motion/like-button"
import { Loader, type LoaderVariant } from "@/components/motion/loader"
import { SlideActionButton } from "@/components/motion/slide-action-button"
import { StarRating } from "@/components/motion/star-rating"
import {
  StatusIcon,
  type StatusIconStatus,
} from "@/components/motion/status-icon"
import { TextMorph } from "@/components/motion/text-morph"
import { TextShimmer } from "@/components/motion/text-shimmer"

// ─── MOTION DEMOS (14) ────────────────────────────────────────────────

export function SlideActionButtonDemo() {
  const [count, setCount] = React.useState(0)

  return (
    <div className="flex flex-col items-center gap-3">
      <SlideActionButton
        completeLabel="Déployé !"
        onComplete={() => setCount((c) => c + 1)}
      >
        Glisser pour déployer
      </SlideActionButton>
      <p className="text-xs text-muted-foreground">
        Actions confirmées : <span className="font-mono">{count}</span>
      </p>
    </div>
  )
}

export function ExpandingArrowButtonDemo() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-4">
      <ExpandingArrowButton>Explorer le registry</ExpandingArrowButton>
      <ExpandingArrowButton accentClassName="bg-brand-secondary text-primary-foreground">
        Démarrer un projet
      </ExpandingArrowButton>
    </div>
  )
}

export function StatefulButtonDemo() {
  const [state, setState] = React.useState<ButtonState>("idle")

  const runCycle = (outcome: "success" | "error") => {
    setState("loading")
    window.setTimeout(() => {
      setState(outcome)
      window.setTimeout(() => setState("idle"), 1600)
    }, 1100)
  }

  return (
    <div className="flex flex-col items-center gap-4">
      <StatefulButton
        state={state}
        loadingText="Compilation..."
        successText="Publié !"
        errorText="Échec build"
        onClick={() => runCycle("success")}
      >
        Publier le composant
      </StatefulButton>
      <div className="flex gap-2">
        <Button size="sm" variant="outline" onClick={() => runCycle("success")}>
          Simuler succès
        </Button>
        <Button size="sm" variant="outline" onClick={() => runCycle("error")}>
          Simuler erreur
        </Button>
      </div>
    </div>
  )
}

export function MetallicButtonDemo() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-4">
      <MetallicButton size="sm">Compact</MetallicButton>
      <MetallicButton size="md">
        <Sparkles className="size-4" />
        Chrome Finish
      </MetallicButton>
      <MetallicButton size="lg">Lancer l&apos;agent</MetallicButton>
    </div>
  )
}

export function LikeButtonDemo() {
  const [liked, setLiked] = React.useState(false)

  return (
    <div className="flex items-center gap-4">
      <LikeButton
        liked={liked}
        onLikedChange={setLiked}
        count={liked ? 129 : 128}
      />
      <LikeButton defaultLiked count={42} />
    </div>
  )
}

export function CopyButtonDemo() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-4">
      <CopyButton
        value="npx shadcn@latest add @composents/copy-button"
        copyLabel="Copier la commande"
        copiedLabel="Copié !"
      />
      <CopyButton value="@composents" showLabel={false} />
    </div>
  )
}

export function StarRatingDemo() {
  const [rating, setRating] = React.useState(4)

  return (
    <div className="flex flex-col items-center gap-3">
      <StarRating value={rating} onValueChange={setRating} />
      <p className="font-mono text-xs text-muted-foreground">
        Note : {rating} / 5
      </p>
    </div>
  )
}

export function ConfettiDemo() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-4">
      <ConfettiButton>
        <Sparkles className="size-4" />
        Lancer les confettis
      </ConfettiButton>
      <Button
        variant="outline"
        onClick={(e) =>
          confetti({
            origin: e.currentTarget,
            count: 55,
            spread: 75,
          })
        }
      >
        Burst impératif
      </Button>
    </div>
  )
}

export function ClickBurstDemo() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-4">
      <ClickBurst>
        <Button variant="glow">Clique n&apos;importe où ici</Button>
      </ClickBurst>
      <ClickBurst origin="center" count={12}>
        <Button variant="outline">Burst centré</Button>
      </ClickBurst>
    </div>
  )
}

const MORPH_WORDS = ["Confirm", "Confirmed", "Published", "Synced"]

export function TextMorphDemo() {
  const [idx, setIdx] = React.useState(0)

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="rounded-2xl border border-border bg-card px-8 py-4 text-2xl font-bold tracking-tight">
        <TextMorph>{MORPH_WORDS[idx]}</TextMorph>
      </div>
      <Button
        size="sm"
        variant="outline"
        onClick={() => setIdx((i) => (i + 1) % MORPH_WORDS.length)}
      >
        Morpher le mot
      </Button>
    </div>
  )
}

export function TextShimmerDemo() {
  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <TextShimmer className="text-2xl font-semibold tracking-tight">
        Génération du design system en cours...
      </TextShimmer>
      <TextShimmer duration={1.8} className="font-mono text-xs">
        Synchronisation des tokens Tailwind v4
      </TextShimmer>
    </div>
  )
}

export function DigitSwapDemo() {
  const [value, setValue] = React.useState(1248)
  const [dir, setDir] = React.useState<"up" | "down">("up")

  const step = (delta: number) => {
    setDir(delta >= 0 ? "up" : "down")
    setValue((v) => Math.max(0, v + delta))
  }

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="rounded-2xl border border-border bg-card px-6 py-4 font-mono text-4xl font-bold tracking-tight">
        <DigitSwap
          value={`$${value.toLocaleString("en-US")}.00`}
          direction={dir}
          suffixLength={3}
          suffixClassName="text-muted-foreground"
        />
      </div>
      <div className="flex gap-2">
        <Button size="sm" variant="outline" onClick={() => step(-125)}>
          -125
        </Button>
        <Button size="sm" variant="outline" onClick={() => step(125)}>
          +125
        </Button>
      </div>
    </div>
  )
}

const LOADER_PREVIEW_VARIANTS: LoaderVariant[] = [
  "spinner",
  "dots",
  "bars",
  "dot-matrix",
  "morph",
  "comet",
  "newton",
  "helix",
  "ascii-braille",
  "percent",
]

export function LoaderDemo() {
  const [variant, setVariant] = React.useState<LoaderVariant>("dot-matrix")

  return (
    <div className="flex flex-col items-center gap-5">
      <div className="flex size-24 items-center justify-center rounded-2xl border border-border bg-card text-brand">
        <Loader variant={variant} size={36} />
      </div>
      <div className="flex max-w-md flex-wrap justify-center gap-1.5">
        {LOADER_PREVIEW_VARIANTS.map((v) => (
          <Button
            key={v}
            size="sm"
            variant={variant === v ? "default" : "outline"}
            onClick={() => setVariant(v)}
            className="h-7 px-2.5 text-xs"
          >
            {v}
          </Button>
        ))}
      </div>
    </div>
  )
}

const STATUS_CYCLE: StatusIconStatus[] = [
  "idle",
  "syncing",
  "success",
  "warning",
  "error",
]

export function StatusIconDemo() {
  const [status, setStatus] = React.useState<StatusIconStatus>("syncing")

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex size-16 items-center justify-center rounded-2xl border border-border bg-card">
        <StatusIcon status={status} size={28} />
      </div>
      <div className="flex flex-wrap justify-center gap-1.5">
        {STATUS_CYCLE.map((s) => (
          <Button
            key={s}
            size="sm"
            variant={status === s ? "default" : "outline"}
            onClick={() => setStatus(s)}
            className="h-7 px-2.5 text-xs capitalize"
          >
            {s}
          </Button>
        ))}
      </div>
    </div>
  )
}

// ─── APP / SAAS DEMOS (9) ─────────────────────────────────────────────

export function AdaptiveStepperDemo() {
  const [qty, setQty] = React.useState(2)

  return (
    <div className="flex flex-col items-center gap-3">
      <AdaptiveStepper value={qty} onValueChange={setQty} min={0} max={8}>
        <AdaptiveStepperDecrement />
        <AdaptiveStepperValue />
        <AdaptiveStepperIncrement />
      </AdaptiveStepper>
      <p className="text-xs text-muted-foreground">
        Bornes 0 à 8 — teste les limites min/max.
      </p>
    </div>
  )
}

export function ColorSelectorDemo() {
  const [color, setColor] = React.useState("indigo")

  return (
    <div className="flex flex-col items-center gap-3">
      <ColorSelector value={color} onValueChange={setColor}>
        <ColorSelectorLabel>Teinte de marque</ColorSelectorLabel>
        <ColorSelectorList>
          <ColorSelectorItem value="indigo" color="#6366f1" label="Indigo" />
          <ColorSelectorItem value="cyan" color="#06b6d4" label="Cyan" />
          <ColorSelectorItem value="emerald" color="#10b981" label="Emerald" />
          <ColorSelectorItem value="amber" color="#f59e0b" label="Amber" />
          <ColorSelectorItem value="rose" color="#f43f5e" label="Rose" />
        </ColorSelectorList>
      </ColorSelector>
      <span className="font-mono text-xs text-muted-foreground">
        Couleur : {color}
      </span>
    </div>
  )
}

export function PaginationDemo() {
  const [page, setPage] = React.useState(4)

  return (
    <div className="flex flex-col items-center gap-3">
      <Pagination totalPages={18} page={page} onPageChange={setPage} />
      <span className="font-mono text-xs text-muted-foreground">
        Page {page} / 18
      </span>
    </div>
  )
}

export function BreadcrumbDemo() {
  return (
    <Breadcrumb>
      <BreadcrumbList maxItems={4}>
        <BreadcrumbItem>
          <BreadcrumbLink href="#home" onClick={(e) => e.preventDefault()}>
            Workspace
          </BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbLink href="#registry" onClick={(e) => e.preventDefault()}>
            Registry
          </BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbLink href="#default" onClick={(e) => e.preventDefault()}>
            Default
          </BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbLink href="#app" onClick={(e) => e.preventDefault()}>
            App
          </BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbPage>breadcrumb.tsx</BreadcrumbPage>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  )
}

const SAMPLE_ACCORDION: BouncyAccordionItem[] = [
  {
    id: "tokens",
    title: "Tokens Tailwind v4 unifiés",
    icon: <Palette className="size-4 text-brand" />,
    description:
      "Chaque composant utilise exclusivement les variables OKLCH Shadcn pour basculer entre clair et sombre sans retouche.",
  },
  {
    id: "motion",
    title: "Physique ressort & reduced-motion",
    icon: <Sparkles className="size-4 text-brand-secondary" />,
    description:
      "Tous les mouvements utilisent motion/react et respectent automatiquement prefers-reduced-motion.",
  },
  {
    id: "mcp",
    title: "Installation directe via Shadcn CLI & MCP",
    icon: <Terminal className="size-4 text-brand" />,
    description:
      "Un seul fichier autonome copié dans ton repo : zéro abstraction cachée, tu possèdes 100 % du code.",
  },
]

export function BouncyAccordionDemo() {
  return (
    <BouncyAccordion
      items={SAMPLE_ACCORDION}
      defaultValue="tokens"
      className="w-full max-w-md"
    />
  )
}

export function FluidSliderDemo() {
  const [volume, setVolume] = React.useState(64)

  return (
    <div className="w-full max-w-sm space-y-3">
      <FluidSlider
        value={volume}
        onValueChange={setVolume}
        label="Intensité"
        format={(v) => `${v}%`}
      />
      <FluidSlider
        defaultValue={35}
        min={0}
        max={100}
        step={5}
        label="Opacité"
        format={(v) => `${v}%`}
      />
    </div>
  )
}

const SAMPLE_POLL: PollOption[] = [
  { id: "motion", label: "Motion + Shadcn v4", votes: 42 },
  { id: "ai", label: "AI Agent Primitives", votes: 31 },
  { id: "charts", label: "Animated SVG Charts", votes: 19 },
]

export function PollVoteDemo() {
  const [vote, setVote] = React.useState<string | null>(null)

  return (
    <div className="w-full max-w-sm space-y-2">
      <PollVote options={SAMPLE_POLL} value={vote} onValueChange={setVote} />
      {vote ? (
        <div className="flex justify-end">
          <Button size="sm" variant="ghost" onClick={() => setVote(null)}>
            Réinitialiser le vote
          </Button>
        </div>
      ) : null}
    </div>
  )
}

export function TaskCheckDemo() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-2 rounded-2xl border border-border bg-card p-4">
      <TaskCheck defaultChecked>Normaliser les tokens Tailwind v4</TaskCheck>
      <TaskCheck>Ajouter les 30 composants beUI au catalogue</TaskCheck>
      <TaskCheck>Compiler public/r/registry.json pour MCP</TaskCheck>
    </div>
  )
}

const SAMPLE_DONUT: DonutSegment[] = [
  { id: "motion", name: "Motion", color: "var(--brand)", value: 27 },
  { id: "app", name: "App / SaaS", color: "var(--brand-secondary)", value: 18 },
  { id: "ai", name: "AI UI", color: "oklch(0.68 0.18 150)", value: 11 },
  { id: "blocks", name: "Blocks", color: "oklch(0.72 0.17 70)", value: 11 },
]

export function DonutChartDemo() {
  return (
    <DonutChart
      segments={SAMPLE_DONUT}
      label="Répartition des composants"
      className="w-full max-w-md"
    >
      <div className="flex flex-col items-center gap-6 sm:flex-row">
        <DonutChartPlot className="size-44 shrink-0">
          <DonutChartCenter />
        </DonutChartPlot>
        <DonutChartLegend className="flex-1" />
      </div>
    </DonutChart>
  )
}

// ─── AI UI DEMOS (4) ──────────────────────────────────────────────────

export function ThinkingShimmerDemo() {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-card px-6 py-5">
      <ThinkingShimmer>Analyse du graphe de dépendances...</ThinkingShimmer>
      <ThinkingShimmer duration={2.4} className="text-xs">
        Vérification des tokens Shadcn OKLCH...
      </ThinkingShimmer>
    </div>
  )
}

export function AgentProgressDemo() {
  const [running, setRunning] = React.useState(true)

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="rounded-2xl border border-border bg-card px-5 py-3">
        <AgentProgress
          label={running ? "Indexation du registry" : "Synchronisation terminée"}
          running={running}
          initialSeconds={12}
        />
      </div>
      <Button
        size="sm"
        variant="outline"
        onClick={() => setRunning((r) => !r)}
      >
        {running ? "Mettre en pause" : "Reprendre"}
      </Button>
    </div>
  )
}

export function TodoListDemo() {
  const [step, setStep] = React.useState(1)
  const items: TodoItem[] = [
    {
      id: "fetch",
      title: "Récupérer les specs beUI",
      status: "completed",
      detail: "0.4s",
    },
    {
      id: "norm",
      title: "Normaliser les composants aux tokens @composents",
      status: step >= 2 ? "completed" : "in-progress",
      progress: step >= 2 ? 100 : 68,
    },
    {
      id: "build",
      title: "Compiler public/r/ et valider le schéma",
      status: step >= 3 ? "completed" : step === 2 ? "in-progress" : "pending",
    },
  ]

  return (
    <div className="w-full max-w-md space-y-3">
      <TodoList items={items} title="Plan d'exécution agent" defaultOpen />
      <div className="flex justify-center gap-2">
        <Button
          size="sm"
          variant="outline"
          onClick={() => setStep((s) => (s >= 3 ? 1 : s + 1))}
        >
          Avancer l&apos;étape ({step}/3)
        </Button>
      </div>
    </div>
  )
}

const IMAGE_STAGES: ImageGenerationStatus[] = [
  "queued",
  "generating",
  "refining",
  "complete",
  "error",
]

export function ImageGenerationDemo() {
  const [status, setStatus] = React.useState<ImageGenerationStatus>("generating")

  return (
    <div className="flex w-full max-w-xs flex-col items-center gap-4">
      <ImageGeneration
        status={status}
        prompt="Isometric glassmorphism UI toolkit floating in studio lighting"
        resolution="1024 × 1024"
        onRetry={() => setStatus("generating")}
      >
        <div className="flex size-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-brand/35 via-card to-brand-secondary/35 p-6 text-center">
          <Sparkles className="size-10 text-brand" />
          <span className="text-sm font-semibold text-foreground">
            Rendu généré
          </span>
          <span className="font-mono text-[11px] text-muted-foreground">
            @composents studio
          </span>
        </div>
      </ImageGeneration>
      <div className="flex flex-wrap justify-center gap-1.5">
        {IMAGE_STAGES.map((stage) => (
          <Button
            key={stage}
            size="sm"
            variant={status === stage ? "default" : "outline"}
            onClick={() => setStatus(stage)}
            className="h-7 px-2.5 text-xs capitalize"
          >
            {stage}
          </Button>
        ))}
      </div>
    </div>
  )
}

// ─── BLOCKS DEMOS (3) ─────────────────────────────────────────────────

const SAMPLE_EXPANDABLE_TABS: ExpandableTabsItem[] = [
  {
    id: "home",
    label: "Accueil",
    icon: <Home className="size-4" />,
    content: (
      <div className="space-y-1 p-1 text-xs">
        <p className="font-medium text-foreground">Vue d&apos;ensemble</p>
        <p className="text-muted-foreground">
          79 composants prêts à installer via Shadcn CLI ou MCP.
        </p>
      </div>
    ),
  },
  {
    id: "components",
    label: "Composants",
    icon: <Layers className="size-4" />,
    content: (
      <div className="space-y-1 p-1 text-xs">
        <p className="font-medium text-foreground">Bibliothèque unifiée</p>
        <p className="text-muted-foreground">
          Shadcn, OpensourceUI, beUI, Magic UI, AI UI et Three.js.
        </p>
      </div>
    ),
  },
  {
    id: "agents",
    label: "Agents",
    icon: <Bot className="size-4" />,
    content: (
      <div className="space-y-1 p-1 text-xs">
        <p className="font-medium text-foreground">Agents connectés</p>
        <p className="text-muted-foreground">
          Antigravity, Claude Code et Cursor partagent le même registry.
        </p>
      </div>
    ),
  },
  {
    id: "settings",
    label: "Réglages",
    icon: <Settings className="size-4" />,
    content: (
      <div className="space-y-1 p-1 text-xs">
        <p className="font-medium text-foreground">Design Tokens</p>
        <p className="text-muted-foreground">
          Variables OKLCH (--brand, --brand-secondary) et mode sombre natif.
        </p>
      </div>
    ),
  },
]

export function ExpandableTabsDemo() {
  return (
    <div className="flex min-h-48 w-full items-end justify-center pt-16">
      <ExpandableTabs items={SAMPLE_EXPANDABLE_TABS} defaultValue="components" />
    </div>
  )
}

export function BloomMenuDemo() {
  const [selected, setSelected] = React.useState<string | null>(null)

  return (
    <div className="flex min-h-56 flex-col items-center justify-center gap-4">
      <BloomMenu
        onSelect={setSelected}
        items={[
          { label: "Projet", icon: FolderKanban },
          { label: "Agent", icon: Bot },
          { label: "Action", icon: Zap },
          { label: "Alerte", icon: Bell },
          { label: "Thème", icon: Palette },
          { label: "Terminal", icon: Terminal },
        ]}
      />
      <p className="font-mono text-xs text-muted-foreground">
        {selected ? `Sélectionné : ${selected}` : "Clique le bouton + pour ouvrir"}
      </p>
    </div>
  )
}

export function NotFoundTerminalDemo() {
  return (
    <div className="w-full max-w-xl">
      <NotFoundTerminal
        commandPath="/registry/unknown-component"
        homeHref="#home"
        browseHref="#catalog"
        title="Composant introuvable"
        description="Le chemin demandé n'existe pas dans ce registry. Retourne au catalogue pour explorer les composants disponibles."
        homeLabel="Accueil"
        browseLabel="Catalogue"
      />
    </div>
  )
}

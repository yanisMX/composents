import * as React from "react"
import {
  Archive,
  ArrowUp,
  Check,
  Copy,
  Flame,
  FolderPlus,
  GitMerge,
  Heart,
  Link2,
  MailOpen,
  PartyPopper,
  Rocket,
  Send,
  ThumbsUp,
  Trash2,
  TriangleAlert,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Kbd } from "@/components/ui/kbd"

import {
  ActivityHeatmap,
  type ActivityDay,
} from "@/components/app/activity-heatmap"
import { CodeBlock } from "@/components/app/code-block"
import { ConfirmMorph } from "@/components/app/confirm-morph"
import { EmptyState } from "@/components/app/empty-state"
import { Gauge } from "@/components/app/gauge"
import { JsonViewer } from "@/components/app/json-viewer"
import { MetricCard } from "@/components/app/metric-card"
import {
  OnboardingChecklist,
  type OnboardingStep,
} from "@/components/app/onboarding-checklist"
import { Reactions, type ReactionOption } from "@/components/app/reactions"
import { SplitButton } from "@/components/app/split-button"
import { SwipeActions, SwipeActionsRow } from "@/components/app/swipe-actions"
import { Timeline, type TimelineEvent } from "@/components/app/timeline"
import { UsageMeter } from "@/components/app/usage-meter"

import { ActionSwap, type ActionSwapState } from "@/components/motion/action-swap"
import { SlotText } from "@/components/motion/slot-text"
import {
  ThemeSwitchEclipse,
  type Theme,
} from "@/components/motion/theme-switch-eclipse"
import { WaveText, type WaveTextHandle } from "@/components/motion/wave-text"

const wait = (ms: number) =>
  new Promise<void>((resolve) => window.setTimeout(resolve, ms))

const DAY = 86_400_000
const YEAR_START = Date.UTC(2025, 0, 1)
const HEATMAP_DAYS: ActivityDay[] = Array.from({ length: 365 }, (_, index) => {
  const weekday = new Date(YEAR_START + index * DAY).getUTCDay()
  const noise = Math.abs(Math.sin(index * 12.9898) * 43758.5453) % 1
  const busy = weekday === 0 || weekday === 6 ? 3 : 12
  return {
    date: new Date(YEAR_START + index * DAY).toISOString().slice(0, 10),
    count: noise < 0.25 ? 0 : Math.round(noise * busy),
  }
})

export function ActivityHeatmapDemo() {
  const [selected, setSelected] = React.useState<string | null>("2025-10-14")
  return (
    <div className="w-full max-w-4xl rounded-xl border border-border bg-card p-5">
      <ActivityHeatmap
        days={HEATMAP_DAYS}
        label="Contributions en 2025"
        period="2025"
        selectedDate={selected}
        onSelectDate={setSelected}
      />
    </div>
  )
}

export function GaugeDemo() {
  const [value, setValue] = React.useState(64)
  return (
    <div className="flex w-full max-w-xs flex-col items-center gap-5">
      <Gauge
        value={value}
        label="Charge CPU"
        detail={`${value} % sur 8 cœurs`}
        thresholds={[
          { from: 0, tone: "success", label: "Normal" },
          { from: 60, tone: "warning", label: "Élevé" },
          { from: 85, tone: "danger", label: "Critique" },
        ]}
      />
      <div className="flex gap-2">
        {[32, 64, 93].map((next) => (
          <Button
            key={next}
            size="sm"
            variant={next === value ? "default" : "outline"}
            onClick={() => setValue(next)}
          >
            {next} %
          </Button>
        ))}
      </div>
    </div>
  )
}

export function MetricCardDemo() {
  const [week, setWeek] = React.useState(true)
  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <MetricCard
        label="Utilisateurs actifs"
        value={week ? 12480 : 48210}
        change={week ? "+8.2%" : "-1.4%"}
        context={week ? "Sur les 7 derniers jours" : "Sur les 30 derniers jours"}
      />
      <Button variant="outline" size="sm" onClick={() => setWeek(!week)}>
        Changer de période
      </Button>
    </div>
  )
}

export function UsageMeterDemo() {
  const [media, setMedia] = React.useState(38)
  return (
    <div className="flex w-full max-w-lg flex-col gap-5">
      <UsageMeter
        label="Stockage de l'équipe"
        unit="Go"
        limit={100}
        freeLabel="Libre"
        overLabel="Dépassement"
        segments={[
          { id: "media", label: "Médias", value: media },
          { id: "docs", label: "Documents", value: 21.4 },
          { id: "backups", label: "Sauvegardes", value: 12.6 },
        ]}
      />
      <div className="flex gap-2">
        {[38, 60, 82].map((next) => (
          <Button
            key={next}
            size="sm"
            variant={next === media ? "default" : "outline"}
            onClick={() => setMedia(next)}
          >
            {next} Go de médias
          </Button>
        ))}
      </div>
    </div>
  )
}

const ONBOARDING_STEPS: OnboardingStep[] = [
  {
    id: "workspace",
    title: "Créer l'espace de travail",
    description: "Donne un nom à ton équipe.",
  },
  {
    id: "repo",
    title: "Connecter un dépôt GitHub",
    description: "Synchronise tes branches et tes pull requests.",
    actionLabel: "Connecter",
    onAction: () => wait(900),
  },
  {
    id: "invite",
    title: "Inviter un collègue",
    description: "Partage le lien d'invitation avec ton équipe.",
    actionLabel: "Inviter",
    onAction: () => wait(900),
  },
  {
    id: "deploy",
    title: "Déployer la première version",
    description: "Publie une préversion en un clic.",
    actionLabel: "Déployer",
    onAction: () => wait(900),
  },
]

export function OnboardingChecklistDemo() {
  return (
    <div className="w-full max-w-md">
      <OnboardingChecklist
        title="Bien démarrer"
        doneTitle="Tout est prêt"
        steps={ONBOARDING_STEPS}
        defaultCompleted={["workspace"]}
      />
    </div>
  )
}

const TIMELINE_NOW = Date.UTC(2026, 11, 16, 15, 0)
const TIMELINE_EVENTS: TimelineEvent[] = [
  {
    id: "merge",
    at: TIMELINE_NOW - 12 * 60_000,
    actor: "Léa",
    title: "a fusionné la refonte du paiement",
    meta: "PR #482",
    icon: <GitMerge />,
    detail: "14 fichiers modifiés, 2 relectures approuvées.",
  },
  {
    id: "deploy",
    at: TIMELINE_NOW - 2 * 3_600_000,
    title: "Déploiement en production réussi",
    meta: "v2.8.0",
    icon: <Check />,
    tone: "success",
  },
  {
    id: "alert",
    at: TIMELINE_NOW - 26 * 3_600_000,
    title: "Échec du build sur la branche develop",
    meta: "Build #1204",
    icon: <TriangleAlert />,
    tone: "danger",
    detail: "Le test d'intégration du panier a expiré après 30 secondes.",
  },
]

export function TimelineDemo() {
  const [extra, setExtra] = React.useState(0)
  const events = React.useMemo<TimelineEvent[]>(
    () => [
      ...Array.from({ length: extra }, (_, index) => ({
        id: `extra-${index}`,
        at: TIMELINE_NOW - (9 - index) * 60_000,
        title: `Préversion ${index + 1} publiée`,
        icon: <Rocket />,
        tone: "success" as const,
      })),
      ...TIMELINE_EVENTS,
    ],
    [extra]
  )
  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <div className="rounded-xl border border-border bg-card p-4">
        <Timeline
          events={events}
          now={TIMELINE_NOW}
          label="Activité du projet"
          locale="fr-FR"
          maxHeight={320}
        />
      </div>
      <Button
        variant="outline"
        size="sm"
        disabled={extra >= 5}
        onClick={() => setExtra(extra + 1)}
      >
        Ajouter un événement
      </Button>
    </div>
  )
}

const JSON_DATA = {
  id: "cmd_4821",
  paid: true,
  total: 129.9,
  coupon: null,
  customer: { name: "Camille", city: "Lyon" },
  items: [
    { sku: "KB-01", quantity: 1, tags: ["clavier", "promo"] },
    { sku: "MS-07", quantity: 2, tags: ["souris"] },
  ],
}

export function JsonViewerDemo() {
  return (
    <div className="w-full max-w-xl">
      <JsonViewer
        data={JSON_DATA}
        rootName="order"
        defaultExpandDepth={2}
        label="Commande"
      />
    </div>
  )
}

const CODE_SAMPLE = `import { Button } from "@/components/ui/button"

interface SaveBarProps {
  count: number
  onSave: () => Promise<void>
}

// Visible only while there are unsaved changes.
export function SaveBar({ count, onSave }: SaveBarProps) {
  if (count === 0) return null
  return (
    <div className="flex items-center gap-3">
      <span>{count} modifications</span>
      <Button onClick={onSave}>Enregistrer</Button>
    </div>
  )
}`

export function CodeBlockDemo() {
  return (
    <div className="w-full max-w-xl">
      <CodeBlock
        code={CODE_SAMPLE}
        filename="save-bar.tsx"
        language="tsx"
        maxLines={8}
      />
    </div>
  )
}

export function KbdDemo() {
  const [count, setCount] = React.useState(0)
  return (
    <div className="flex flex-col items-center gap-5 text-sm text-muted-foreground">
      <div className="flex items-center gap-4">
        <Kbd keys="mod+k" size="sm" />
        <Kbd keys="shift+enter" />
        <Kbd keys="esc" size="lg" listen>
          Échap
        </Kbd>
      </div>
      <p className="flex items-center gap-2">
        Appuie sur
        <Kbd
          keys="shift+p"
          size="lg"
          listen
          onTrigger={() => setCount((current) => current + 1)}
        />
        <span className="tabular-nums">: {count} fois</span>
      </p>
    </div>
  )
}

export function EmptyStateDemo() {
  const [created, setCreated] = React.useState(false)
  return (
    <div className="w-full max-w-md rounded-xl border border-dashed border-border">
      <EmptyState
        title={created ? "Projet créé" : "Aucun projet"}
        description={
          created
            ? "Ton premier projet est prêt. Invite ton équipe pour commencer."
            : "Crée un projet pour regrouper tes tâches et tes fichiers."
        }
        icon={
          created ? <Check className="size-6" /> : <FolderPlus className="size-6" />
        }
        action={
          <Button
            variant={created ? "outline" : "default"}
            onClick={() => setCreated(!created)}
          >
            {created ? "Recommencer" : "Créer un projet"}
          </Button>
        }
      />
    </div>
  )
}

export function SplitButtonDemo() {
  const [copied, setCopied] = React.useState(false)
  React.useEffect(() => {
    if (!copied) return
    const timer = window.setTimeout(() => setCopied(false), 1600)
    return () => window.clearTimeout(timer)
  }, [copied])
  const actions = [
    { label: "Copier le lien", icon: <Link2 /> },
    { label: "Archiver", icon: <Archive /> },
    { label: "Supprimer", icon: <Trash2 />, destructive: true },
  ]
  return (
    <div className="flex flex-wrap items-center justify-center gap-5">
      <SplitButton
        label={copied ? "Copié" : "Copier la page"}
        icon={copied ? <Check /> : <Copy />}
        onClick={() => setCopied(true)}
        actions={actions}
      />
      <SplitButton label="Publier" variant="secondary" actions={actions} />
    </div>
  )
}

export function ConfirmMorphDemo() {
  const labels = {
    cancelLabel: "Annuler",
    confirmLabel: "Supprimer",
    pendingLabel: "Suppression",
    doneLabel: "Supprimé",
    undoLabel: "Rétablir",
    undoingLabel: "Restauration",
  }
  return (
    <div className="flex flex-col items-center gap-4">
      <ConfirmMorph
        {...labels}
        label="Supprimer le projet"
        icon={<Trash2 />}
        prompt="Supprimer 3 fichiers ?"
        onConfirm={() => wait(1100)}
        onUndo={() => wait(700)}
      />
      <ConfirmMorph
        {...labels}
        label="Maintenir pour supprimer"
        prompt="Action définitive"
        confirmMode="hold"
        onConfirm={() => wait(900)}
      />
      <ConfirmMorph
        {...labels}
        label="Avec compte à rebours"
        prompt="Supprimer le brouillon ?"
        confirmMode="countdown"
        countdownLabel="Suppression dans"
        onConfirm={() => wait(900)}
      />
    </div>
  )
}

const SEND_STATES: ActionSwapState[] = [
  { id: "send", label: "Envoyer", icon: <Send size={16} /> },
  {
    id: "sent",
    label: "Envoyé",
    icon: <Check size={16} />,
    tone: "success",
    pendingLabel: "Envoi",
    holdFor: 1800,
  },
]
const DEPLOY_STATES: ActionSwapState[] = [
  { id: "deploy", label: "Déployer", icon: <ArrowUp size={16} />, tone: "accent" },
  {
    id: "live",
    label: "En ligne",
    icon: <Check size={16} />,
    tone: "success",
    holdFor: 1800,
  },
]

export function ActionSwapDemo() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-4">
      <ActionSwap states={SEND_STATES} onAction={() => wait(1000)} />
      <ActionSwap states={DEPLOY_STATES} onAction={() => wait(1200)} />
    </div>
  )
}

const MAILS = [
  { id: "a", from: "Camille", subject: "Maquettes validées" },
  { id: "b", from: "GitHub", subject: "Le workflow a réussi" },
  { id: "c", from: "Noé", subject: "Point projet jeudi ?" },
]

export function SwipeActionsDemo() {
  const [mails, setMails] = React.useState(MAILS)
  const remove = (id: string) =>
    setMails((current) => current.filter((mail) => mail.id !== id))
  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <SwipeActions label="Boîte de réception">
        {mails.map((mail) => (
          <SwipeActionsRow
            key={mail.id}
            label={mail.subject}
            leading={[
              {
                label: "Non lu",
                icon: <MailOpen />,
                tone: "accent",
                keepRow: true,
                onSelect: () => {},
              },
            ]}
            trailing={[
              {
                label: "Archiver",
                icon: <Archive />,
                onSelect: () => remove(mail.id),
              },
              {
                label: "Supprimer",
                icon: <Trash2 />,
                tone: "danger",
                onSelect: () => remove(mail.id),
              },
            ]}
          >
            <p className="text-sm font-medium">{mail.from}</p>
            <p className="truncate text-sm text-muted-foreground">
              {mail.subject}
            </p>
          </SwipeActionsRow>
        ))}
      </SwipeActions>
      <Button variant="outline" size="sm" onClick={() => setMails(MAILS)}>
        Réinitialiser la liste
      </Button>
    </div>
  )
}

const REACTION_OPTIONS: ReactionOption[] = [
  { id: "like", label: "J'aime", icon: ThumbsUp },
  { id: "love", label: "J'adore", icon: Heart },
  { id: "party", label: "Bravo", icon: PartyPopper },
  { id: "fire", label: "Génial", icon: Flame },
  { id: "ship", label: "On lance", icon: Rocket },
]

export function ReactionsDemo() {
  return (
    <Reactions
      options={REACTION_OPTIONS}
      defaultValue={[
        { id: "like", count: 9, reacted: false },
        { id: "party", count: 4, reacted: true },
      ]}
    />
  )
}

export function ThemeSwitchEclipseDemo() {
  const [theme, setTheme] = React.useState<Theme>(() =>
    document.documentElement.classList.contains("dark") ? "dark" : "light"
  )
  // The studio owns the theme, so the demo hands it back when it unmounts.
  React.useEffect(() => {
    const initial = document.documentElement.classList.contains("dark")
    return () => {
      document.documentElement.classList.toggle("dark", initial)
    }
  }, [])
  const change = (next: Theme) => {
    document.documentElement.classList.toggle("dark", next === "dark")
    setTheme(next)
  }
  return (
    <div className="flex items-center gap-4">
      <ThemeSwitchEclipse
        theme={theme}
        onThemeChange={change}
        label="Changer de thème"
        text="Changer de thème"
      />
      <ThemeSwitchEclipse
        theme={theme}
        onThemeChange={change}
        label="Changer de thème"
        iconOnly
      />
    </div>
  )
}

export function SlotTextDemo() {
  const [value, setValue] = React.useState(12480)
  const [word, setWord] = React.useState("Gratuit")
  return (
    <div className="flex flex-col items-center gap-5">
      <SlotText value={value} className="text-5xl font-semibold" />
      <SlotText value={word} className="text-2xl font-medium text-brand" />
      <Button
        variant="outline"
        size="sm"
        onClick={() => {
          setValue(value === 12480 ? 98731 : 12480)
          setWord(word === "Gratuit" ? "Premium" : "Gratuit")
        }}
      >
        Lancer
      </Button>
    </div>
  )
}

export function WaveTextDemo() {
  const bounce = React.useRef<WaveTextHandle>(null)
  return (
    <div className="flex flex-col items-center gap-5 text-center">
      <WaveText
        as="h3"
        text="Survole ces lettres"
        className="text-4xl font-semibold tracking-tight"
      />
      <WaveText
        ref={bounce}
        text="Rebond sur commande"
        variant="bounce"
        trigger="manual"
        className="text-2xl font-medium"
      />
      <Button variant="outline" size="sm" onClick={() => bounce.current?.play()}>
        Lancer
      </Button>
    </div>
  )
}

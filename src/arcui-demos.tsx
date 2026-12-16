import * as React from "react"
import {
  Copy,
  FileCode2,
  Globe,
  Layers,
  MoreHorizontal,
  Settings,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import {
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"

import { BottomSheet, BottomSheetClose } from "@/components/app/bottom-sheet"
import { ElasticSlider } from "@/components/app/elastic-slider"
import { ExpandableCard } from "@/components/app/expandable-card"
import { InlineEdit } from "@/components/app/inline-edit"
import { MorphSelect } from "@/components/app/morph-select"
import { PasswordStrength } from "@/components/app/password-strength"
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/app/resizable-panels"
import { ScrubInput } from "@/components/app/scrub-input"
import { SegmentedControl } from "@/components/app/segmented-control"
import { ShortcutRecorder } from "@/components/app/shortcut-recorder"
import { TagInput } from "@/components/app/tag-input"

import { ChangelogFeed } from "@/components/blocks/changelog-feed"
import { ComparisonTable } from "@/components/blocks/comparison-table"
import { CtaSection } from "@/components/blocks/cta-section"
import { NewsletterSignup } from "@/components/blocks/newsletter-signup"
import { PageHeader } from "@/components/blocks/page-header"
import { PlanComparison } from "@/components/blocks/plan-comparison"
import { SiteFooter } from "@/components/blocks/site-footer"

export function DialogDemo() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="glow">Ouvrir le dialogue</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Publier dans @composents</DialogTitle>
          <DialogDescription>
            Cette action compile le registre JSON et rend le composant disponible
            via la CLI shadcn.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3 py-2">
          <Input placeholder="Nom de la release (ex: v1.4.0)" />
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Annuler</Button>
          </DialogClose>
          <DialogClose asChild>
            <Button variant="glow">Confirmer</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function PopoverDemo() {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline">
          <Settings className="size-4" />
          Réglages rapides
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-72 space-y-3">
        <div className="space-y-1">
          <p className="text-sm font-semibold">Dimensions du canvas</p>
          <p className="text-xs text-muted-foreground">
            Ajuste la grille de prévisualisation en direct.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Input defaultValue="1280" aria-label="Largeur" />
          <Input defaultValue="720" aria-label="Hauteur" />
        </div>
        <div className="flex justify-end">
          <PopoverClose asChild>
            <Button size="sm" variant="glow">
              Appliquer
            </Button>
          </PopoverClose>
        </div>
      </PopoverContent>
    </Popover>
  )
}

export function TooltipDemo() {
  return (
    <TooltipProvider delayDuration={150}>
      <div className="flex flex-wrap items-center gap-3">
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="outline" size="sm">
              Survole-moi (haut)
            </Button>
          </TooltipTrigger>
          <TooltipContent side="top">
            Copier la commande d&apos;installation
          </TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="secondary" size="sm">
              Droite
            </Button>
          </TooltipTrigger>
          <TooltipContent side="right">
            Raccourci : ⌘K
          </TooltipContent>
        </Tooltip>
      </div>
    </TooltipProvider>
  )
}

export function DropdownMenuDemo() {
  const [lastAction, setLastAction] = React.useState("Aucune action")
  return (
    <div className="flex flex-col items-center gap-3">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline">
            <MoreHorizontal className="size-4" />
            Actions du composant
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-56">
          <DropdownMenuLabel>Registre</DropdownMenuLabel>
          <DropdownMenuItem onSelect={() => setLastAction("Dupliqué")}>
            <Copy className="size-4" />
            Dupliquer
            <DropdownMenuShortcut>⌘D</DropdownMenuShortcut>
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setLastAction("Source ouverte")}>
            <FileCode2 className="size-4" />
            Voir le code TSX
            <DropdownMenuShortcut>⌘E</DropdownMenuShortcut>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant="destructive"
            onSelect={() => setLastAction("Archivé")}
          >
            <Trash2 className="size-4" />
            Archiver
            <DropdownMenuShortcut>⌘⌫</DropdownMenuShortcut>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <p className="text-xs text-muted-foreground">Dernière action : {lastAction}</p>
    </div>
  )
}

export function ScrubInputDemo() {
  const [width, setWidth] = React.useState(320)
  const [radius, setRadius] = React.useState(16)
  return (
    <div className="grid w-full max-w-sm grid-cols-2 gap-3">
      <ScrubInput
        label="W"
        aria-label="Largeur"
        value={width}
        onValueChange={setWidth}
        min={120}
        max={960}
        unit="px"
        units={["px", "%"]}
        resetValue={320}
      />
      <ScrubInput
        label="R"
        aria-label="Rayon"
        value={radius}
        onValueChange={setRadius}
        min={0}
        max={64}
        unit="px"
        resetValue={16}
      />
    </div>
  )
}

export function TagInputDemo() {
  const [tags, setTags] = React.useState(["react", "tailwind-v4", "motion"])
  return (
    <div className="w-full max-w-md">
      <TagInput
        label="Mots-clés du composant"
        value={tags}
        onValueChange={setTags}
        placeholder="Ajoute un tag puis Entrée…"
        description="Utilise Backspace ou les flèches pour sélectionner et retirer un tag."
      />
    </div>
  )
}

export function ShortcutRecorderDemo() {
  const [shortcut, setShortcut] = React.useState<string | null>("mod+k")
  return (
    <div className="w-full max-w-sm">
      <ShortcutRecorder
        label="Ouvrir la palette"
        value={shortcut}
        onValueChange={(next) => setShortcut(next)}
        resetValue="mod+k"
        bindings={[
          { shortcut: "mod+p", label: "Recherche rapide" },
          { shortcut: "mod+shift+d", label: "Basculer le thème" },
        ]}
        description="Clique sur le champ puis tape une combinaison avec ⌘, Ctrl ou ⌥."
      />
    </div>
  )
}

export function ElasticSliderDemo() {
  const [volume, setVolume] = React.useState(62)
  return (
    <div className="w-full max-w-md">
      <ElasticSlider
        label="Volume maître"
        value={volume}
        onValueChange={setVolume}
        min={0}
        max={100}
        marks={[0, 25, 50, 75, 100]}
        format={(v) => `${v}%`}
        showValue
        startIcon={<VolumeX className="size-4 text-muted-foreground" />}
        endIcon={<Volume2 className="size-4 text-muted-foreground" />}
      />
    </div>
  )
}

export function SegmentedControlDemo() {
  const [view, setView] = React.useState("preview")
  return (
    <div className="w-full max-w-md space-y-3">
      <SegmentedControl
        label="Mode d'affichage"
        value={view}
        onValueChange={setView}
        fullWidth
        options={[
          { value: "preview", label: "Aperçu" },
          { value: "code", label: "Code TSX" },
          { value: "tokens", label: "Tokens", accessory: <Badge variant="brand">v4</Badge> },
        ]}
      />
      <p className="text-center text-xs text-muted-foreground">
        Onglet actif : <span className="font-mono text-foreground">{view}</span>
      </p>
    </div>
  )
}

export function MorphSelectDemo() {
  const [region, setRegion] = React.useState<string | null>("eu-west")
  return (
    <div className="w-full max-w-xs">
      <MorphSelect
        label="Région de déploiement"
        value={region}
        onValueChange={(val) => setRegion(val)}
        searchable
        items={[
          {
            label: "Europe",
            options: [
              { value: "eu-west", label: "Paris (cdg1)", icon: <Globe className="size-4" />, meta: "12 ms" },
              { value: "eu-central", label: "Francfort (fra1)", icon: <Globe className="size-4" />, meta: "19 ms" },
            ],
          },
          {
            label: "Amérique du Nord",
            options: [
              { value: "us-east", label: "Virginie (iad1)", icon: <Globe className="size-4" />, meta: "84 ms" },
              { value: "us-west", label: "San Francisco (sfo1)", icon: <Globe className="size-4" />, meta: "136 ms" },
            ],
          },
        ]}
      />
    </div>
  )
}

export function InlineEditDemo() {
  const [title, setTitle] = React.useState("Composents Registry v2")
  return (
    <div className="w-full max-w-md space-y-2 rounded-xl border border-border bg-card p-5">
      <p className="text-xs text-muted-foreground">
        Clique sur le titre pour l&apos;éditer sur place (Entrée pour sauver) :
      </p>
      <InlineEdit
        label="Nom du projet"
        value={title}
        variant="title"
        as="h3"
        onSave={async (next) => {
          await new Promise((r) => setTimeout(r, 350))
          setTitle(next)
        }}
        validate={(v) => (v.trim().length < 3 ? "Minimum 3 caractères" : null)}
      />
    </div>
  )
}

export function PasswordStrengthDemo() {
  return (
    <div className="w-full max-w-sm">
      <PasswordStrength
        label="Nouveau mot de passe"
        placeholder="Tape un mot de passe robuste…"
      />
    </div>
  )
}

export function BottomSheetDemo() {
  return (
    <BottomSheet
      trigger={<Button variant="glow">Ouvrir la Bottom Sheet</Button>}
      title="Options d'export"
      description="Glisse la poignée vers le haut ou le bas pour changer de cran."
      detents={[0.42, 0.85]}
    >
      <div className="space-y-4">
        <div className="rounded-xl border border-border bg-muted/40 p-4 text-sm text-muted-foreground">
          Supporte plusieurs crans d&apos;ouverture (detents), la physique de
          lancer pour fermer, le focus trap et la touche Échap.
        </div>
        <div className="flex justify-end gap-2">
          <BottomSheetClose asChild>
            <Button variant="outline">Fermer</Button>
          </BottomSheetClose>
          <BottomSheetClose asChild>
            <Button variant="glow">Exporter le JSON</Button>
          </BottomSheetClose>
        </div>
      </div>
    </BottomSheet>
  )
}

export function ResizablePanelsDemo() {
  return (
    <div className="h-56 w-full max-w-xl overflow-hidden rounded-xl border border-border bg-card">
      <ResizablePanelGroup direction="horizontal" label="Éditeur scindé">
        <ResizablePanel defaultSize={38} minSize={20} collapsible label="Navigation">
          <div className="flex h-full flex-col justify-between p-4">
            <div className="flex items-center gap-2 text-xs font-semibold">
              <Layers className="size-4 text-brand" />
              Arborescence
            </div>
            <p className="text-xs text-muted-foreground">
              Glisse la poignée ou double-clique pour réinitialiser.
            </p>
          </div>
        </ResizablePanel>
        <ResizableHandle withHandle />
        <ResizablePanel defaultSize={62} minSize={30} label="Aperçu">
          <div className="flex h-full flex-col items-center justify-center gap-1.5 bg-muted/25 p-4 text-center">
            <Sparkles className="size-5 text-brand" />
            <p className="text-sm font-medium">Panneau principal</p>
            <p className="text-xs text-muted-foreground">
              Redimensionnable au pointeur ou au clavier (flèches).
            </p>
          </div>
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  )
}

export function ExpandableCardDemo() {
  return (
    <div className="w-full max-w-md">
      <ExpandableCard
        title="Moteur de tokens Tailwind v4"
        description="Synchronise automatiquement les thèmes clair/sombre et les accents de marque."
        badge={<Badge variant="brand">MIT</Badge>}
        preview={
          <span className="font-mono text-xs text-muted-foreground">
            --brand / --brand-secondary
          </span>
        }
      >
        <div className="space-y-3 text-sm text-muted-foreground">
          <p>
            Tous les composants importés depuis Arc UI sont normalisés sur les
            variables sémantiques Shadcn pour rester 100 % compatibles avec ton
            thème.
          </p>
          <div className="flex items-center justify-between rounded-lg border border-border bg-muted/40 px-3 py-2 font-mono text-xs text-foreground">
            <span>pnpm registry:build</span>
            <Badge variant="secondary">Prêt</Badge>
          </div>
        </div>
      </ExpandableCard>
    </div>
  )
}

export function ChangelogFeedDemo() {
  return (
    <div className="w-full max-w-4xl">
      <ChangelogFeed />
    </div>
  )
}

export function PlanComparisonDemo() {
  return (
    <div className="w-full max-w-5xl">
      <PlanComparison />
    </div>
  )
}

export function ComparisonTableDemo() {
  return (
    <div className="w-full max-w-5xl">
      <ComparisonTable />
    </div>
  )
}

export function PageHeaderDemo() {
  return (
    <div className="w-full max-w-5xl overflow-hidden rounded-2xl border border-border bg-background">
      <PageHeader />
    </div>
  )
}

export function SiteFooterDemo() {
  return (
    <div className="w-full max-w-5xl overflow-hidden rounded-2xl border border-border bg-background">
      <SiteFooter />
    </div>
  )
}

export function CtaSectionDemo() {
  return (
    <div className="w-full max-w-5xl">
      <CtaSection variant="split" />
    </div>
  )
}

export function NewsletterSignupDemo() {
  return (
    <div className="w-full max-w-5xl">
      <NewsletterSignup variant="card" />
    </div>
  )
}

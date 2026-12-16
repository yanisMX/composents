import * as React from "react"
import {
  Check,
  Code2,
  Copy,
  Eye,
  Layers,
  Moon,
  RotateCcw,
  Search,
  Sun,
  Terminal,
} from "lucide-react"

import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ToastProvider } from "@/components/app/toast"
import {
  CATALOG,
  FAMILY_META,
  type CatalogEntry,
} from "./catalog"
import { SECTIONS, WIDE_NAMES } from "./sections"

const GITHUB_RAW_BASE =
  "https://raw.githubusercontent.com/YanisMX/composents/main/public/r"

type InstallMode = "namespace" | "github" | "local"

function buildInstallCommand(name: string, mode: InstallMode) {
  if (mode === "namespace") {
    return `npx shadcn@latest add @composents/${name}`
  }
  if (mode === "github") {
    return `npx shadcn@latest add ${GITHUB_RAW_BASE}/${name}.json`
  }
  return `npx shadcn@latest add http://localhost:5173/r/${name}.json`
}

export default function App() {
  const [dark, setDark] = React.useState(true)
  const [query, setQuery] = React.useState("")
  const [activeSection, setActiveSection] = React.useState<string | null>(null)
  const [selectedName, setSelectedName] = React.useState<string>(
    CATALOG[0].name
  )
  const [viewTab, setViewTab] = React.useState<
    "section" | "preview" | "code" | "agents"
  >("section")
  const [openSection, setOpenSection] = React.useState(SECTIONS[0].label)
  const [installMode, setInstallMode] = React.useState<InstallMode>("namespace")
  const [copiedKey, setCopiedKey] = React.useState<string | null>(null)
  const [replayKey, setReplayKey] = React.useState(0)

  React.useEffect(() => {
    document.documentElement.classList.toggle("dark", dark)
  }, [dark])

  const visibleSections = React.useMemo(() => {
    const q = query.trim().toLowerCase()
    return SECTIONS.filter(
      (section) => !activeSection || section.label === activeSection
    )
      .map((section) => ({
        ...section,
        items: section.items.filter((item) =>
          [
            item.name,
            item.title,
            item.description,
            section.label,
            FAMILY_META[item.family].label,
          ].some((text) => text.toLowerCase().includes(q))
        ),
      }))
      .filter((section) => section.items.length > 0)
  }, [query, activeSection])

  const currentSection =
    SECTIONS.find((section) => section.label === openSection) ?? SECTIONS[0]

  function showSection(label: string) {
    setOpenSection(label)
    setViewTab("section")
    window.scrollTo({ top: 0 })
  }

  function showComponent(name: string) {
    setSelectedName(name)
    setViewTab("preview")
    window.scrollTo({ top: 0 })
  }

  const selected: CatalogEntry =
    CATALOG.find((c) => c.name === selectedName) ?? CATALOG[0]

  async function copyText(key: string, text: string) {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedKey(key)
      window.setTimeout(() => setCopiedKey(null), 1800)
    } catch {
      // Clipboard API may be unavailable in non-secure contexts
    }
  }

  const installCmd = buildInstallCommand(selected.name, installMode)

  const componentsJsonSnippet = `{
  "registries": {
    "@composents": "${GITHUB_RAW_BASE}/{name}.json"
  }
}`

  const mcpSnippet = `{
  "mcpServers": {
    "shadcn": {
      "command": "npx",
      "args": ["shadcn@latest", "mcp"]
    }
  }
}`

  return (
    <ToastProvider>
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex size-8 items-center justify-center rounded-lg bg-brand/15 text-brand ring-1 ring-brand/30">
              <Layers className="size-4" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-semibold tracking-tight">composents</span>
              <Badge variant="secondary" className="hidden sm:inline-flex">
                {CATALOG.length} composants
              </Badge>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant={viewTab === "agents" ? "glow" : "outline"}
              size="sm"
              onClick={() =>
                setViewTab((t) => (t === "agents" ? "section" : "agents"))
              }
            >
              <Terminal className="size-3.5" />
              Setup Agents & MCP
            </Button>
            <Button
              variant="outline"
              size="icon"
              aria-label="Basculer thème clair/sombre"
              onClick={() => setDark((d) => !d)}
            >
              {dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
            </Button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid w-full max-w-[1440px] flex-1 grid-cols-1 lg:grid-cols-[280px_1fr]">
        {/* Sous l'en-tête (3.5rem + 1px de bordure), avec son propre défilement. */}
        <aside className="border-b border-border p-4 lg:sticky lg:top-[calc(3.5rem+1px)] lg:h-[calc(100svh-3.5rem-1px)] lg:overflow-y-auto lg:overscroll-contain lg:border-r lg:border-b-0">
          <div className="relative mb-3">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                // La recherche porte toujours sur toute la librairie.
                setActiveSection(null)
              }}
              placeholder="Rechercher un composant..."
              className="h-9 w-full rounded-lg border border-border bg-muted/40 pr-3 pl-8 text-xs outline-none transition-colors focus:border-brand/60 focus:bg-background"
            />
          </div>

          <div className="mb-4 flex flex-wrap gap-1.5">
            <button
              type="button"
              aria-pressed={!activeSection}
              onClick={() => setActiveSection(null)}
              className={cn(
                "rounded-md px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer",
                !activeSection
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted/60 text-muted-foreground hover:text-foreground"
              )}
            >
              Tous ({CATALOG.length})
            </button>
            {SECTIONS.map(({ label, items }) => (
              <button
                key={label}
                type="button"
                aria-pressed={activeSection === label}
                onClick={() => {
                  setQuery("")
                  setActiveSection(label)
                  showSection(label)
                }}
                className={cn(
                  "rounded-md px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer",
                  activeSection === label
                    ? "bg-brand text-white"
                    : "bg-muted/60 text-muted-foreground hover:text-foreground"
                )}
              >
                {label} ({items.length})
              </button>
            ))}
          </div>

          <nav className="space-y-4">
            {visibleSections.map(({ label, items }) => {
              const isOpen = viewTab === "section" && openSection === label
              return (
                <div key={label} className="space-y-1">
                  <button
                    type="button"
                    aria-current={isOpen ? "page" : undefined}
                    onClick={() => showSection(label)}
                    className={cn(
                      "flex w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-sm font-semibold transition-colors",
                      isOpen
                        ? "bg-brand/15 text-brand"
                        : "text-foreground hover:bg-muted/60"
                    )}
                  >
                    {label}
                    <span className="text-xs font-normal text-muted-foreground tabular-nums">
                      {items.length}
                    </span>
                  </button>
                  {items.map((item) => {
                    const isSelected =
                      (viewTab === "preview" || viewTab === "code") &&
                      item.name === selected.name
                    return (
                      <button
                        key={item.name}
                        type="button"
                        aria-current={isSelected ? "page" : undefined}
                        onClick={() => showComponent(item.name)}
                        className={cn(
                          "flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm transition-colors cursor-pointer",
                          isSelected
                            ? "bg-brand/15 font-medium text-brand"
                            : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                        )}
                      >
                        <span className="truncate">{item.title}</span>
                      </button>
                    )
                  })}
                </div>
              )
            })}
            {visibleSections.length === 0 && (
              <p className="px-2 py-6 text-center text-xs text-muted-foreground">
                Aucun composant trouvé.
              </p>
            )}
          </nav>
        </aside>

        <main className="flex min-w-0 flex-col gap-6 p-5 sm:p-8">
          {viewTab === "agents" ? (
            <section className="max-w-3xl space-y-6">
              <div>
                <Badge variant="brand">PC + GitHub • Agents IA</Badge>
                <h1 className="mt-2 text-2xl font-bold tracking-tight">
                  Connecter tes agents au registry @composents
                </h1>
                <p className="mt-1.5 text-sm text-muted-foreground">
                  Tous tes projets locaux et dépôts GitHub consomment exactement
                  les mêmes composants Shadcn, OpensourceUI, Motion et 3D via le
                  protocole officiel Shadcn Registry + MCP.
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold">
                    1. Ajouter le namespace dans le components.json de chaque
                    projet
                  </h2>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      copyText("components-json", componentsJsonSnippet)
                    }
                  >
                    {copiedKey === "components-json" ? (
                      <Check className="size-3.5" />
                    ) : (
                      <Copy className="size-3.5" />
                    )}
                    Copier
                  </Button>
                </div>
                <pre className="overflow-x-auto rounded-xl border border-border bg-card p-4 font-mono text-xs leading-relaxed">
                  {componentsJsonSnippet}
                </pre>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold">
                    2. Activer le serveur MCP Shadcn (Claude Code, Cursor,
                    Antigravity)
                  </h2>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => copyText("mcp-json", mcpSnippet)}
                  >
                    {copiedKey === "mcp-json" ? (
                      <Check className="size-3.5" />
                    ) : (
                      <Copy className="size-3.5" />
                    )}
                    Copier
                  </Button>
                </div>
                <pre className="overflow-x-auto rounded-xl border border-border bg-card p-4 font-mono text-xs leading-relaxed">
                  {mcpSnippet}
                </pre>
              </div>

              <div className="rounded-xl border border-border bg-card p-4 text-sm text-muted-foreground">
                <p className="font-medium text-foreground">
                  Installation initiale des tokens partagés
                </p>
                <p className="mt-1 text-xs">
                  Dans un nouveau projet, demande à ton agent d&apos;exécuter :
                </p>
                <code className="mt-2 block rounded-lg bg-muted px-3 py-2 font-mono text-xs text-foreground">
                  npx shadcn@latest add @composents/theme-tokens
                </code>
              </div>
            </section>
          ) : viewTab === "section" ? (
            <section aria-labelledby="section-title" className="space-y-6">
              <div className="border-b border-border pb-5">
                <h1
                  id="section-title"
                  className="text-2xl font-bold tracking-tight"
                >
                  {currentSection.label}
                </h1>
                <p className="mt-1.5 text-sm text-muted-foreground">
                  {currentSection.items.length} composants
                </p>
              </div>
              <div className="grid grid-flow-dense grid-cols-1 gap-5 xl:grid-cols-2">
                {currentSection.items.map((item) => (
                  <article
                    key={item.name}
                    className={cn(
                      "flex min-w-0 flex-col overflow-x-clip rounded-2xl border border-border bg-card",
                      WIDE_NAMES.has(item.name) && "xl:col-span-2"
                    )}
                  >
                    <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-2.5">
                      <h2 className="truncate text-sm font-semibold">
                        {item.title}
                      </h2>
                      <Button
                        size="sm"
                        variant="ghost"
                        aria-label={`Voir le détail de ${item.title}`}
                        onClick={() => showComponent(item.name)}
                      >
                        <Eye className="size-3.5" />
                        Détail
                      </Button>
                    </div>
                    <div className="flex min-h-56 flex-1 items-center justify-center rounded-b-2xl bg-background p-6">
                      {item.demo()}
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ) : (
            <>
              <div className="flex flex-col justify-between gap-4 border-b border-border pb-5 sm:flex-row sm:items-start">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="brand">
                      {FAMILY_META[selected.family].label}
                    </Badge>
                    <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-muted-foreground">
                      @composents/{selected.name}
                    </code>
                  </div>
                  <h1 className="text-2xl font-bold tracking-tight">
                    {selected.title}
                  </h1>
                  <p className="max-w-2xl text-sm text-muted-foreground">
                    {selected.description}
                  </p>
                  {selected.dependencies.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <span className="text-[11px] text-muted-foreground">
                        Dépendances :
                      </span>
                      {selected.dependencies.map((dep) => (
                        <Badge key={dep} variant="outline" className="font-mono">
                          {dep}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant={viewTab === "preview" ? "default" : "outline"}
                    onClick={() => setViewTab("preview")}
                  >
                    <Eye className="size-3.5" />
                    Preview
                  </Button>
                  <Button
                    size="sm"
                    variant={viewTab === "code" ? "default" : "outline"}
                    onClick={() => setViewTab("code")}
                  >
                    <Code2 className="size-3.5" />
                    Code
                  </Button>
                </div>
              </div>

              <div className="rounded-xl border border-border bg-card p-3">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    {(
                      [
                        ["namespace", "@composents"],
                        ["github", "GitHub Raw"],
                        ["local", "Local dev"],
                      ] as const
                    ).map(([mode, label]) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setInstallMode(mode)}
                        className={cn(
                          "rounded-md px-2 py-0.5 text-[11px] font-medium transition-colors cursor-pointer",
                          installMode === mode
                            ? "bg-brand/15 text-brand"
                            : "text-muted-foreground hover:text-foreground"
                        )}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => copyText("install", installCmd)}
                  >
                    {copiedKey === "install" ? (
                      <>
                        <Check className="size-3.5 text-emerald-500" />
                        Copié
                      </>
                    ) : (
                      <>
                        <Copy className="size-3.5" />
                        Copier
                      </>
                    )}
                  </Button>
                </div>
                <code className="block overflow-x-auto rounded-lg bg-muted/60 px-3 py-2 font-mono text-xs text-foreground">
                  {installCmd}
                </code>
              </div>

              {viewTab === "preview" ? (
                <div className="relative flex min-h-[420px] w-full flex-col items-center justify-center rounded-2xl border border-border bg-[radial-gradient(circle_at_1px_1px,var(--border)_1px,transparent_0)] [background-size:24px_24px] p-6 sm:p-10">
                  <Button
                    size="sm"
                    variant="outline"
                    className="absolute top-3 right-3 bg-background/80 backdrop-blur-sm"
                    onClick={() => setReplayKey((k) => k + 1)}
                  >
                    <RotateCcw className="size-3.5" />
                    Rejouer
                  </Button>
                  <div
                    key={`${selected.name}-${replayKey}`}
                    className="flex w-full items-center justify-center"
                  >
                    {selected.demo()}
                  </div>
                </div>
              ) : (
                <div className="relative">
                  <Button
                    size="sm"
                    variant="outline"
                    className="absolute top-3 right-3"
                    onClick={() => copyText("source", selected.code)}
                  >
                    {copiedKey === "source" ? (
                      <>
                        <Check className="size-3.5 text-emerald-500" />
                        Copié
                      </>
                    ) : (
                      <>
                        <Copy className="size-3.5" />
                        Copier le code
                      </>
                    )}
                  </Button>
                  <pre className="max-h-[560px] overflow-auto rounded-2xl border border-border bg-card p-5 font-mono text-xs leading-relaxed">
                    <code>{selected.code}</code>
                  </pre>
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </div>
    </ToastProvider>
  )
}

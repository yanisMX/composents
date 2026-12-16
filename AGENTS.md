# AGENTS.md — `@composents` Registry Rules

This repository is the single source of truth for Yanis's unified UI component registry, consumed by both local coding agents (Antigravity, Claude Code, Cursor) and GitHub projects.

## Stack & Normalization Rules

Every component added to `registry/default/` MUST obey these rules so any consumer project gets a consistent, drop-in component:

1. **Unified Imports**:
   - Class merging: `import { cn } from "@/lib/utils"`
   - Internal UI primitives: `import { Button } from "@/components/ui/button"` (never relative `../ui/button` across families, so `shadcn add` works cleanly in consumer repos).
   - Icons: `lucide-react` only.
   - Motion: `motion/react` (package `motion`, never legacy `framer-motion`).
   - 3D: CSS 3D perspective for lightweight cards, or `three` + `@react-three/fiber` + `@react-three/drei` for WebGL scenes.
2. **Unified Tokens (Tailwind CSS v4 + Shadcn)**:
   - Never hardcode neutral colors (`bg-white`, `text-gray-900`, `border-zinc-200`) unless intentionally styling a physical device bezel (e.g. `MacbookMockup`).
   - Always use semantic Shadcn variables: `bg-background`, `text-foreground`, `bg-card`, `text-muted-foreground`, `border-border`, `bg-brand`, `text-brand`, `var(--brand)`, `var(--brand-secondary)`.
3. **Accessibility & Motion Safety**:
   - Respect `useReducedMotion()` from `motion/react` on entrance/continuous animations.
   - Wrap WebGL `<Canvas>` scenes inside `<React.Suspense>` with a clean fallback.
4. **Directory Layout**:
   - `registry/default/ui/` — Base Shadcn UI primitives (`type: "registry:ui"`)
   - `registry/default/blocks/` — OpensourceUI.in-inspired marketing/app blocks (`type: "registry:block"`, target `components/blocks/<name>.tsx`)
   - `registry/default/app/` — App / SaaS primitives inspired by Kibo UI, Origin UI, cmdk, Sonner, and Vaul (`type: "registry:component"`, target `components/app/<name>.tsx`)
   - `registry/default/ai/` — AI / agent chat & observability UI inspired by prompt-kit and Vercel AI Elements (`type: "registry:component"`, target `components/ai/<name>.tsx`)
   - `registry/default/motion/` — Motion / Magic UI / Aceternity components (`type: "registry:component"`, target `components/motion/<name>.tsx`)
   - `registry/default/three/` — CSS 3D & React Three Fiber components (`type: "registry:component"`, target `components/three/<name>.tsx`)

## Workflow When Adding a New Component

1. Create the component file under `registry/default/<family>/<name>.tsx`.
2. Register the item in root `registry.json` with accurate `dependencies`, `registryDependencies`, `categories`, and `target`.
3. Add a live preview entry in `src/catalog.tsx`, and list its name under the matching element type in `src/sections.ts` (every button goes in `Boutons`).
4. Run:
   ```bash
   pnpm typecheck
   pnpm registry:build
   pnpm registry:validate
   ```
5. Commit BOTH the source file (`registry/default/...`) AND the compiled JSON (`public/r/...`) so GitHub raw URLs and MCP agents stay immediately up to date.

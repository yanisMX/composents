---
name: composents
description: Use Yanis's unified UI component registry (@composents) combining Shadcn UI, OpensourceUI.in blocks, Motion (Magic UI / Aceternity), and 3D (CSS 3D & React Three Fiber). Use whenever building or styling a React/Next.js/Vite UI on this machine so every project shares the exact same components and tokens.
---

# Using `@composents` Across Projects

Before writing a custom UI primitive, marketing block, animated card, or 3D component from scratch, check `@composents` first.

## Registry Sources

- **Local repository**: `/Users/yanismohamed/dev/composents`
- **Local catalog index**: `/Users/yanismohamed/dev/composents/registry.json`
- **GitHub raw registry URL template**: `https://raw.githubusercontent.com/YanisMX/composents/main/public/r/{name}.json`
- **Local dev server URL template** (when `pnpm dev` is running in `composents`): `http://localhost:5173/r/{name}.json`

## Project Setup (Once Per Consumer Repo)

1. Ensure `components.json` declares the `@composents` namespace:
   ```json
   {
     "registries": {
       "@composents": "https://raw.githubusercontent.com/YanisMX/composents/main/public/r/{name}.json"
     }
   }
   ```
2. Install shared brand tokens & animation keyframes first:
   ```bash
   npx shadcn@latest add @composents/theme-tokens
   ```

## Installing Components

Use the Shadcn CLI (or Shadcn MCP tools if configured):

```bash
npx shadcn@latest add @composents/<name>
```

Or directly via GitHub Raw URL if `components.json` does not have the namespace yet:

```bash
npx shadcn@latest add https://raw.githubusercontent.com/YanisMX/composents/main/public/r/<name>.json
```

## Available Families

Read `/Users/yanismohamed/dev/composents/registry.json` for the live, up-to-date list of items. Core families:

- **Shadcn Base (`ui/`)**: `button`, `card`, `badge`, `input`, `switch`, `tabs`, `alert`, `avatar`, `kbd`
- **OpensourceUI Blocks (`blocks/`)**: `device-mockup`, `bento-grid`, `pricing-cards`, `hero-section`, `navbar`, `faq-accordion`, `testimonials-grid`, `stats-banner`
- **App / SaaS (`app/`)**: `command-palette`, `toast`, `drawer`, `data-table`, `file-dropzone`, `activity-heatmap`, `gauge`, `metric-card`, `usage-meter`, `onboarding-checklist`, `timeline`, `json-viewer`, `code-block`, `empty-state`, `split-button`, `confirm-morph`, `swipe-actions`, `reactions`
- **AI UI (`ai/`)**: `prompt-input`, `chat-message`, `tool-call-card`, `reasoning-panel`, `model-selector`
- **Motion (`motion/`)**: `spotlight-card`, `shimmer-button`, `animated-beam`, `text-reveal`, `marquee`, `number-ticker`, `dock`, `border-beam`, `magnetic-button`, `action-swap`, `theme-switch-eclipse`, `slot-text`, `wave-text`
- **3D (`three/`)**: `tilt-card-3d` (CSS 3D, zero WebGL), `floating-orb-3d` (R3F), `interactive-scene-3d` (R3F)

## Promoting a New Component Back to `@composents`

When a project invents a reusable component worth sharing across future projects:
1. Add it to `/Users/yanismohamed/dev/composents/registry/default/<family>/<name>.tsx` following `/Users/yanismohamed/dev/composents/AGENTS.md`.
2. Register it in `registry.json`, add a preview in `src/catalog.tsx`, classify it in `src/sections.ts`, and run `pnpm registry:build && pnpm registry:validate`.

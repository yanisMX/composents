# composents

Registry UI unifié pour partager les mêmes composants entre tous tes projets et agents IA (PC local + GitHub).

Combine 6 familles sur un seul socle (**React 19 + TypeScript + Tailwind CSS v4 + tokens Shadcn OKLCH + Lucide**) :

| Famille | Source / Inspiration | Dossier | Exemples inclus |
| --- | --- | --- | --- |
| **Shadcn Base** | `ui.shadcn.com` | `registry/default/ui/` | `button`, `card`, `badge`, `input`, `switch`, `tabs`, `alert`, `avatar`, `kbd` |
| **OpensourceUI Blocks** | `opensourceui.in` | `registry/default/blocks/` | `device-mockup`, `bento-grid`, `pricing-cards`, `hero-section`, `navbar`, `faq-accordion`, `testimonials-grid`, `stats-banner` |
| **App / SaaS** | Kibo UI / Origin UI / cmdk / Sonner / Vaul / Arc UI (MIT) | `registry/default/app/` | `command-palette`, `toast`, `drawer`, `data-table`, `file-dropzone`, `activity-heatmap`, `gauge`, `metric-card`, `usage-meter`, `onboarding-checklist`, `timeline`, `json-viewer`, `code-block`, `empty-state`, `split-button`, `confirm-morph`, `swipe-actions`, `reactions` |
| **AI UI** | prompt-kit / Vercel AI Elements | `registry/default/ai/` | `prompt-input`, `chat-message`, `tool-call-card`, `reasoning-panel`, `model-selector` |
| **Motion** | `motion` + Magic UI / Aceternity | `registry/default/motion/` | `spotlight-card`, `shimmer-button`, `animated-beam`, `text-reveal`, `marquee`, `number-ticker`, `dock`, `border-beam`, `magnetic-button`, `action-swap`, `theme-switch-eclipse`, `slot-text`, `wave-text` |
| **3D** | CSS 3D + React Three Fiber / Drei | `registry/default/three/` | `tilt-card-3d`, `floating-orb-3d`, `interactive-scene-3d` |

---

## 1. Lancer le studio local de prévisualisation

```bash
pnpm install
pnpm dev
```

Le studio expose :
- La prévisualisation interactive (thème clair/sombre, recherche, classement par type d'élément, code source live) sur `http://localhost:5173`.
- Les fichiers JSON du registry sur `http://localhost:5173/r/<name>.json`.

## 2. Connecter tes projets & agents (PC + GitHub)

### A. Dans le `components.json` d'un projet consommateur

```json
{
  "registries": {
    "@composents": "https://raw.githubusercontent.com/YanisMX/composents/main/public/r/{name}.json"
  }
}
```

Tu peux ensuite installer n'importe quel composant (ou demander à ton agent de le faire) :

```bash
npx shadcn@latest add @composents/theme-tokens
npx shadcn@latest add @composents/spotlight-card
npx shadcn@latest add @composents/floating-orb-3d
```

### B. Activer le serveur MCP Shadcn

Dans Claude Code, Cursor, VS Code ou Antigravity :

```json
{
  "mcpServers": {
    "shadcn": {
      "command": "npx",
      "args": ["shadcn@latest", "mcp"]
    }
  }
}
```

### C. Installer la skill globale pour tous tes agents sur ce Mac

Une skill prête à l'emploi est fournie dans `agent-skill/composents/SKILL.md`. Pour que tous tes agents locaux connaissent automatiquement `@composents` :

```bash
cp -R agent-skill/composents ~/.agents/skills/composents
```

## 3. Ajouter un nouveau composant (ex. depuis `opensourceui.in` ou `shadcn`)

1. Crée le fichier dans `registry/default/<ui|blocks|motion|three>/<name>.tsx`.
2. Remplace les couleurs figées par les tokens sémantiques Shadcn (`bg-card`, `text-muted-foreground`, `border-border`, `text-brand`, etc.) et utilise `@/lib/utils`.
3. Ajoute l'entrée dans `registry.json` et une démo dans `src/catalog.tsx`. Classe-le par type dans `src/sections.ts`.
4. Compile et vérifie le registry :

```bash
pnpm typecheck
pnpm registry:build
pnpm registry:validate
```

5. Push sur `main` : les fichiers `public/r/*.json` sont immédiatement accessibles via GitHub Raw, et le workflow GitHub Actions déploie le studio sur GitHub Pages.

import { execSync } from "node:child_process"
import fs from "node:fs"
import path from "node:path"

const root = process.cwd()
const outDir = path.join(root, "public", "r")

fs.mkdirSync(outDir, { recursive: true })

execSync("pnpm exec shadcn build registry.json -o public/r", {
  cwd: root,
  stdio: "inherit",
})

// Copy root registry.json to public/r/registry.json so namespaced MCP lookups
// (e.g. ".../public/r/{name}.json" with name="registry") discover every item.
fs.copyFileSync(
  path.join(root, "registry.json"),
  path.join(outDir, "registry.json")
)
console.log("Synced public/r/registry.json")

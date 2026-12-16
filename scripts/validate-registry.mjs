import fs from "node:fs"
import path from "node:path"

const root = process.cwd()
const registryPath = path.join(root, "registry.json")
const registry = JSON.parse(fs.readFileSync(registryPath, "utf8"))

let errors = 0
const names = new Set()

for (const item of registry.items ?? []) {
  if (!item.name) {
    console.error("Missing item.name")
    errors++
    continue
  }
  if (names.has(item.name)) {
    console.error(`Duplicate registry item: ${item.name}`)
    errors++
  }
  names.add(item.name)

  for (const file of item.files ?? []) {
    const abs = path.join(root, file.path)
    if (!fs.existsSync(abs)) {
      console.error(`Missing source file for "${item.name}": ${file.path}`)
      errors++
    }
  }

  const builtFile = path.join(root, "public", "r", `${item.name}.json`)
  if (!fs.existsSync(builtFile)) {
    console.error(`Missing compiled registry JSON: public/r/${item.name}.json (run pnpm registry:build)`)
    errors++
  }
}

const indexJson = path.join(root, "public", "r", "registry.json")
if (!fs.existsSync(indexJson)) {
  console.error("Missing compiled public/r/registry.json")
  errors++
}

if (errors > 0) {
  console.error(`Registry validation failed with ${errors} error(s).`)
  process.exit(1)
}

console.log(`Registry OK: ${names.size} items verified in registry.json and public/r/.`)

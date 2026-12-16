import * as React from "react"
import { FileText, UploadCloud, X } from "lucide-react"

import { cn } from "@/lib/utils"

export interface FileDropzoneProps {
  accept?: string
  multiple?: boolean
  maxSizeMb?: number
  onFilesChange?: (files: File[]) => void
  className?: string
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} o`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} Ko`
  return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`
}

export function FileDropzone({
  accept,
  multiple = true,
  maxSizeMb = 10,
  onFilesChange,
  className,
}: FileDropzoneProps) {
  const inputRef = React.useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = React.useState(false)
  const [files, setFiles] = React.useState<File[]>([])
  const [error, setError] = React.useState<string | null>(null)

  function ingest(list: FileList | null) {
    if (!list) return
    const incoming = Array.from(list)
    const maxBytes = maxSizeMb * 1024 * 1024
    const oversized = incoming.find((f) => f.size > maxBytes)
    if (oversized) {
      setError(`${oversized.name} dépasse la limite de ${maxSizeMb} Mo.`)
      return
    }
    setError(null)
    const next = multiple ? [...files, ...incoming] : incoming.slice(0, 1)
    setFiles(next)
    onFilesChange?.(next)
  }

  function removeAt(index: number) {
    const next = files.filter((_, i) => i !== index)
    setFiles(next)
    onFilesChange?.(next)
  }

  return (
    <div data-slot="file-dropzone" className={cn("w-full space-y-3", className)}>
      <div
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault()
            inputRef.current?.click()
          }
        }}
        onDragOver={(e) => {
          e.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragging(false)
          ingest(e.dataTransfer.files)
        }}
        className={cn(
          "flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-8 text-center transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ring",
          dragging
            ? "border-brand bg-brand/10"
            : "border-border bg-card hover:border-brand/50 hover:bg-muted/30"
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          onChange={(e) => ingest(e.target.files)}
          className="hidden"
        />
        <div className="mb-3 flex size-11 items-center justify-center rounded-xl border border-border bg-secondary text-brand">
          <UploadCloud className="size-5" />
        </div>
        <p className="text-sm font-medium text-foreground">
          Glisse tes fichiers ici ou{" "}
          <span className="text-brand underline underline-offset-4">
            parcourir
          </span>
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          {accept ? `Formats : ${accept} • ` : ""}Jusqu&apos;à {maxSizeMb} Mo par
          fichier
        </p>
      </div>

      {error && <p className="text-xs text-destructive">{error}</p>}

      {files.length > 0 && (
        <ul className="space-y-2">
          {files.map((file, index) => (
            <li
              key={`${file.name}-${index}`}
              className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-3.5 py-2.5 text-xs"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <FileText className="size-4 shrink-0 text-brand" />
                <span className="truncate font-medium text-foreground">
                  {file.name}
                </span>
                <span className="shrink-0 text-muted-foreground">
                  {formatBytes(file.size)}
                </span>
              </div>
              <button
                type="button"
                aria-label={`Retirer ${file.name}`}
                onClick={() => removeAt(index)}
                className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground cursor-pointer"
              >
                <X className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

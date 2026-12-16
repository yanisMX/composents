"use client"

// Inspired by / adapted from Arc UI (MIT) — normalized for @composents

import * as React from "react"
import {
  AnimatePresence,
  LayoutGroup,
  motion,
  useReducedMotion,
  type Transition,
  type Variants,
} from "motion/react"
import {
  Archive,
  ArchiveRestore,
  Bell,
  BellOff,
  BellRing,
  CalendarDays,
  Check,
  ChevronRight,
  Circle,
  CircleAlert,
  CircleCheck,
  CircleDashed,
  Ellipsis,
  FileSpreadsheet,
  FileText,
  Film,
  Link2,
  Loader2,
  Megaphone,
  PenTool,
  Plus,
  Presentation,
  type LucideIcon,
} from "lucide-react"

import { cn } from "@/lib/utils"
import {
  Avatar,
  AvatarFallback,
  AvatarGroup,
  AvatarImage,
} from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"

export type PageHeaderSection = "overview" | "issues" | "updates" | "files"

export interface PageHeaderMember {
  id: string
  name: string
  initials: string
  imageUrl?: string
}

export interface PageHeaderBreadcrumb {
  label: string
  href?: string
}

export interface PageHeaderProps {
  title?: string
  description?: string
  breadcrumbs?: PageHeaderBreadcrumb[]
  leadName?: string
  targetDate?: string
  projectUrl?: string
  members?: PageHeaderMember[]
  defaultSection?: PageHeaderSection
  className?: string
}

const CONDENSE_AT = 16
const EXPAND_AT = 4
const LEAD_MIN = 220
const LEAD_RETURN = 256
const DONE_AT_START = 31

const DEFAULT_MEMBERS: PageHeaderMember[] = [
  { id: "emma", name: "Emma Collins", initials: "EC" },
  { id: "marcus", name: "Marcus Johnson", initials: "MJ" },
  { id: "ava", name: "Ava Mitchell", initials: "AM" },
  { id: "sofia", name: "Sofia Ramirez", initials: "SR" },
  { id: "jasmine", name: "Jasmine Brooks", initials: "JB" },
]

const DEFAULT_BREADCRUMBS: PageHeaderBreadcrumb[] = [
  { label: "Northline" },
  { label: "Projects" },
]

const SECTIONS: { value: PageHeaderSection; label: string }[] = [
  { value: "overview", label: "Overview" },
  { value: "issues", label: "Issues" },
  { value: "updates", label: "Updates" },
  { value: "files", label: "Files" },
]

const sectionOrder = (section: PageHeaderSection) =>
  SECTIONS.findIndex((item) => item.value === section)

interface ProjectIssue {
  id: string
  title: string
  ownerId: string
  label: string
  fresh?: boolean
}

const STARTING_ISSUES: ProjectIssue[] = [
  {
    id: "CHK-138",
    title: "Saved card list clips the expiry date on small screens",
    ownerId: "sofia",
    label: "Bug",
  },
  {
    id: "CHK-136",
    title: "Add an edit link beside each section of the review step",
    ownerId: "emma",
    label: "Design",
  },
  {
    id: "CHK-135",
    title: "Wallet sheet opens twice after a failed card check",
    ownerId: "marcus",
    label: "Bug",
  },
  {
    id: "CHK-133",
    title: "Show the delivery estimate before payment",
    ownerId: "ava",
    label: "Research",
  },
  {
    id: "CHK-131",
    title: "Promo code field loses focus after an invalid code",
    ownerId: "sofia",
    label: "Bug",
  },
  {
    id: "CHK-129",
    title: "Track drop-off between review and pay",
    ownerId: "ava",
    label: "Analytics",
  },
  {
    id: "CHK-127",
    title: "Preselect the last used card for returning customers",
    ownerId: "marcus",
    label: "Feature",
  },
]

const DRAFT_ISSUES = [
  "Keyboard focus skips the save card checkbox",
  "Recalculate tax when the shipping country changes",
  "Pay button needs a pressed and loading state",
  "Review totals wrap awkwardly at large text sizes",
]

interface ProjectUpdate {
  id: string
  authorId: string
  date: string
  tone: "brand" | "secondary"
  status: string
  body: string
  fresh?: boolean
}

const STARTING_UPDATES: ProjectUpdate[] = [
  {
    id: "u4",
    authorId: "emma",
    date: "Sep 19",
    tone: "brand",
    status: "On track",
    body: "Saved payment methods reached every iOS customer on Thursday. Returning customers now finish checkout 3.1 points more often. The review step is next.",
  },
  {
    id: "u3",
    authorId: "ava",
    date: "Sep 12",
    tone: "brand",
    status: "On track",
    body: "Five usability sessions are done. People trust a single review step as long as the total stays visible while they edit.",
  },
  {
    id: "u2",
    authorId: "marcus",
    date: "Sep 5",
    tone: "secondary",
    status: "At risk",
    body: "Card tokenization is waiting on the payments team. We moved the review step ahead so the October date can hold.",
  },
  {
    id: "u1",
    authorId: "emma",
    date: "Aug 29",
    tone: "brand",
    status: "On track",
    body: "Kickoff. Scope is saved cards, one review step, and a staged rollout starting October 14.",
  },
]

const DRAFT_UPDATES = [
  "The review step is in staging behind a flag. If error rates hold through Friday, we open it to 10% of traffic on Monday.",
  "Declined card copy is final and with support for review. No change to the October 14 rollout.",
]

const PROJECT_FILES: {
  name: string
  kind: string
  size: string
  ownerId: string
  date: string
  icon: LucideIcon
}[] = [
  {
    name: "Checkout flows v3",
    kind: "Design file",
    size: "18.4 MB",
    ownerId: "emma",
    date: "Sep 20",
    icon: PenTool,
  },
  {
    name: "Review step walkthrough",
    kind: "Video",
    size: "46 MB",
    ownerId: "emma",
    date: "Sep 18",
    icon: Film,
  },
  {
    name: "Payments API notes",
    kind: "Document",
    size: "96 KB",
    ownerId: "marcus",
    date: "Sep 16",
    icon: FileText,
  },
  {
    name: "Usability findings, round two",
    kind: "PDF",
    size: "2.1 MB",
    ownerId: "ava",
    date: "Sep 13",
    icon: FileText,
  },
  {
    name: "Rollout plan",
    kind: "Slides",
    size: "4.8 MB",
    ownerId: "sofia",
    date: "Sep 11",
    icon: Presentation,
  },
  {
    name: "Conversion baseline",
    kind: "Spreadsheet",
    size: "640 KB",
    ownerId: "ava",
    date: "Sep 9",
    icon: FileSpreadsheet,
  },
]

const MILESTONE_ICONS = {
  done: CircleCheck,
  active: CircleDashed,
  planned: Circle,
}

const MILESTONES: {
  name: string
  note: string
  state: keyof typeof MILESTONE_ICONS
}[] = [
  { name: "Saved payment methods", note: "Shipped Sep 18", state: "done" },
  { name: "Single review step", note: "In progress, due Oct 1", state: "active" },
  { name: "Staged rollout", note: "Planned for Oct 14", state: "planned" },
]

const ACTIVITY: { whoId: string; text: string; time: string }[] = [
  { whoId: "ava", text: "moved CHK-131 to review", time: "1h ago" },
  { whoId: "marcus", text: "merged the saved cards endpoint", time: "3h ago" },
  { whoId: "emma", text: "shared Checkout flows v3", time: "Yesterday" },
  {
    whoId: "sofia",
    text: "closed CHK-119, a double charge on retry",
    time: "Yesterday",
  },
  {
    whoId: "jasmine",
    text: "set the rollout date to October 14",
    time: "Sep 17",
  },
]

interface Notice {
  key: number
  text: string
  tone: "success" | "error" | "neutral"
}

interface MenuAction {
  key: string
  label: string
  icon: React.ReactNode
  onSelect: () => void
  disabled?: boolean
  separatorBefore?: boolean
}

const EASE_ENTER: [number, number, number, number] = [0.22, 1, 0.36, 1]
const EASE_STANDARD: [number, number, number, number] = [0.2, 0, 0, 1]
const STILL: Transition = { duration: 0 }
const QUICK: Transition = { duration: 0.14, ease: EASE_STANDARD }
const SPRING_SMOOTH: Transition = {
  type: "spring",
  stiffness: 340,
  damping: 32,
  mass: 0.9,
}
const SPRING_SNAPPY: Transition = {
  type: "spring",
  stiffness: 480,
  damping: 34,
  mass: 0.7,
}
const SPRING_MORPH: Transition = {
  type: "spring",
  stiffness: 420,
  damping: 32,
  mass: 0.8,
}

const panelSlide: Variants = {
  enter: (direction: number) => ({ opacity: 0, x: direction * 12 }),
  center: {
    opacity: 1,
    x: 0,
    transition: {
      x: SPRING_SMOOTH,
      opacity: { duration: 0.2, ease: EASE_ENTER },
    },
  },
  exit: (direction: number) => ({
    opacity: 0,
    x: direction * -8,
    transition: { duration: 0.1, ease: EASE_STANDARD },
  }),
}

const panelFade: Variants = {
  enter: { opacity: 0, x: 0 },
  center: { opacity: 1, x: 0, transition: { duration: 0.1 } },
  exit: { opacity: 0, x: 0, transition: { duration: 0.1 } },
}

function rowMotion(reduce: boolean) {
  return reduce
    ? {
        initial: { opacity: 0 },
        animate: { opacity: 1 },
        exit: { opacity: 0 },
        transition: { duration: 0.1 },
      }
    : {
        initial: { opacity: 0, height: 0 },
        animate: { opacity: 1, height: "auto" },
        exit: { opacity: 0, height: 0 },
        transition: {
          height: SPRING_SMOOTH,
          opacity: { duration: 0.18, ease: EASE_STANDARD },
        },
      }
}

function MemberAvatar({
  member,
  size = "sm",
}: {
  member: PageHeaderMember
  size?: "sm" | "default"
}) {
  return (
    <Avatar size={size} title={member.name}>
      {member.imageUrl && (
        <AvatarImage src={member.imageUrl} alt={member.name} />
      )}
      <AvatarFallback>{member.initials}</AvatarFallback>
    </Avatar>
  )
}

function OverflowMenu({
  actions,
  reduce,
}: {
  actions: MenuAction[]
  reduce: boolean
}) {
  const [open, setOpen] = React.useState(false)
  const menuRef = React.useRef<HTMLDivElement>(null)
  const triggerRef = React.useRef<HTMLButtonElement>(null)

  React.useEffect(() => {
    if (!open) return
    function onPointerDown(event: MouseEvent) {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target as Node) &&
        triggerRef.current &&
        !triggerRef.current.contains(event.target as Node)
      ) {
        setOpen(false)
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false)
        triggerRef.current?.focus()
      }
    }
    document.addEventListener("mousedown", onPointerDown)
    document.addEventListener("keydown", onKeyDown)
    return () => {
      document.removeEventListener("mousedown", onPointerDown)
      document.removeEventListener("keydown", onKeyDown)
    }
  }, [open])

  return (
    <div className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-label="More actions"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={buttonVariants({
          variant: "outline",
          size: "icon",
          className: "size-8",
        })}
      >
        <Ellipsis className="size-4" aria-hidden="true" />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            ref={menuRef}
            role="menu"
            initial={
              reduce
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.96, y: -4 }
            }
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={
              reduce
                ? { opacity: 0, transition: { duration: 0.08 } }
                : { opacity: 0, scale: 0.96, y: -4, transition: QUICK }
            }
            transition={reduce ? STILL : SPRING_SNAPPY}
            className="absolute right-0 z-30 mt-1.5 min-w-44 origin-top-right rounded-xl border border-border bg-popover p-1 text-popover-foreground shadow-lg"
          >
            {actions.map((action) => (
              <React.Fragment key={action.key}>
                {action.separatorBefore && (
                  <div
                    role="separator"
                    className="my-1 h-px bg-border"
                  />
                )}
                <button
                  type="button"
                  role="menuitem"
                  disabled={action.disabled}
                  onClick={() => {
                    setOpen(false)
                    action.onSelect()
                  }}
                  className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-popover-foreground transition-colors outline-none hover:bg-accent hover:text-accent-foreground focus-visible:bg-accent disabled:pointer-events-none disabled:opacity-45"
                >
                  <span className="text-muted-foreground">{action.icon}</span>
                  <span>{action.label}</span>
                </button>
              </React.Fragment>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export function PageHeader({
  title = "Checkout redesign",
  description = "Rebuilding mobile checkout around saved payment methods and a single review step, then rolling it out in stages from October 14.",
  breadcrumbs = DEFAULT_BREADCRUMBS,
  leadName = "Emma Collins",
  targetDate = "Oct 14",
  projectUrl = "https://northline.example/projects/checkout-redesign",
  members = DEFAULT_MEMBERS,
  defaultSection = "overview",
  className,
}: PageHeaderProps = {}) {
  const id = React.useId()
  const reduce = useReducedMotion() ?? false

  const memberById = React.useCallback(
    (memberId: string): PageHeaderMember =>
      members.find((m) => m.id === memberId) ??
      members[0] ?? { id: "default", name: leadName, initials: "EC" },
    [members, leadName]
  )

  const barRef = React.useRef<HTMLDivElement>(null)
  const secondaryRef = React.useRef<HTMLDivElement>(null)
  const trailingRef = React.useRef<HTMLDivElement>(null)
  const scrollerRef = React.useRef<HTMLDivElement>(null)
  const titleRef = React.useRef<HTMLHeadingElement>(null)
  const timersRef = React.useRef(new Set<number>())
  const countersRef = React.useRef({ issue: 0, update: 0, notice: 0 })

  const [view, setView] = React.useState<{
    section: PageHeaderSection
    direction: number
  }>({ section: defaultSection, direction: 1 })
  const [condensed, setCondensed] = React.useState(false)
  const [barLayout, setBarLayout] = React.useState({
    measured: false,
    collapsed: false,
    animate: false,
  })
  const [following, setFollowing] = React.useState(false)
  const [archived, setArchived] = React.useState(false)
  const [sharing, setSharing] = React.useState<"idle" | "sending" | "sent">(
    "idle"
  )
  const [issues, setIssues] = React.useState<ProjectIssue[]>(STARTING_ISSUES)
  const [closing, setClosing] = React.useState<string[]>([])
  const [done, setDone] = React.useState(DONE_AT_START)
  const [updates, setUpdates] = React.useState<ProjectUpdate[]>(STARTING_UPDATES)
  const [notice, setNotice] = React.useState<Notice | null>(null)

  React.useEffect(() => {
    const row = barRef.current
    const folded = secondaryRef.current
    const fixed = trailingRef.current
    if (!row || !folded || !fixed || typeof ResizeObserver === "undefined") {
      return
    }
    const observer = new ResizeObserver(() => {
      const room =
        row.clientWidth - folded.offsetWidth - fixed.offsetWidth - 16
      setBarLayout((current) => {
        const collapsed =
          current.measured && current.collapsed
            ? room < LEAD_RETURN
            : room < LEAD_MIN
        return current.measured && current.collapsed === collapsed
          ? current
          : { measured: true, collapsed, animate: current.measured }
      })
    })
    observer.observe(row)
    return () => observer.disconnect()
  }, [])

  React.useEffect(() => {
    const pending = timersRef.current
    return () => pending.forEach((handle) => window.clearTimeout(handle))
  }, [])

  React.useEffect(() => {
    if (!notice) return
    const handle = window.setTimeout(() => setNotice(null), 3200)
    return () => window.clearTimeout(handle)
  }, [notice])

  function later(run: () => void, delay: number) {
    const handle = window.setTimeout(() => {
      timersRef.current.delete(handle)
      run()
    }, delay)
    timersRef.current.add(handle)
  }

  function notify(text: string, tone: Notice["tone"] = "success") {
    countersRef.current.notice += 1
    setNotice({ key: countersRef.current.notice, text, tone })
  }

  function selectSection(next: PageHeaderSection, reveal = false) {
    setView((current) =>
      current.section === next
        ? current
        : {
            section: next,
            direction:
              sectionOrder(next) > sectionOrder(current.section) ? 1 : -1,
          }
    )
    const node = scrollerRef.current
    if (
      node &&
      (reveal || next !== view.section) &&
      node.scrollTop > CONDENSE_AT + 1
    ) {
      node.scrollTop = CONDENSE_AT + 1
    }
  }

  function onScroll(event: React.UIEvent<HTMLDivElement>) {
    const top = event.currentTarget.scrollTop
    setCondensed((current) => (current ? top > EXPAND_AT : top > CONDENSE_AT))
  }

  function backToTop() {
    scrollerRef.current?.scrollTo({
      top: 0,
      behavior: reduce ? "auto" : "smooth",
    })
    titleRef.current?.focus({ preventScroll: true })
  }

  function toggleFollow() {
    const next = !following
    setFollowing(next)
    notify(
      next ? `Following ${title}` : `Stopped following ${title}`,
      next ? "success" : "neutral"
    )
  }

  function shareUpdate() {
    if (archived || sharing !== "idle") return
    setSharing("sending")
    later(() => {
      const index = countersRef.current.update++
      const key = `draft-${index}`
      setUpdates((list) => [
        {
          id: key,
          authorId: "jasmine",
          date: "Just now",
          tone: "brand",
          status: "On track",
          body: DRAFT_UPDATES[index % DRAFT_UPDATES.length]!,
          fresh: true,
        },
        ...list,
      ])
      setSharing("sent")
      selectSection("updates", true)
      notify("Update shared with the project team")
      later(() => setSharing("idle"), 1800)
      later(
        () =>
          setUpdates((list) =>
            list.map((item) =>
              item.id === key ? { ...item, fresh: false } : item
            )
          ),
        1800
      )
    }, 650)
  }

  function createIssue() {
    if (archived) return
    const index = countersRef.current.issue++
    const issue: ProjectIssue = {
      id: `CHK-${139 + index}`,
      title: DRAFT_ISSUES[index % DRAFT_ISSUES.length]!,
      ownerId: "jasmine",
      label: "Triage",
      fresh: true,
    }
    setIssues((list) => [issue, ...list])
    selectSection("issues", true)
    notify(`${issue.id} created and assigned to you`)
    later(
      () =>
        setIssues((list) =>
          list.map((item) =>
            item.id === issue.id ? { ...item, fresh: false } : item
          )
        ),
      1800
    )
  }

  function completeIssue(issue: ProjectIssue) {
    if (closing.includes(issue.id)) return
    setClosing((list) => [...list, issue.id])
    later(() => {
      setIssues((list) => list.filter((item) => item.id !== issue.id))
      setClosing((list) => list.filter((item) => item !== issue.id))
      setDone((count) => count + 1)
      notify(`${issue.id} marked done`)
    }, 360)
  }

  function resetIssues() {
    setIssues(STARTING_ISSUES)
    setDone(DONE_AT_START)
    notify("Sample issues restored", "neutral")
  }

  function toggleArchive() {
    const next = !archived
    setArchived(next)
    notify(
      next
        ? "Project archived. New issues and updates are paused."
        : "Project restored",
      "neutral"
    )
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(projectUrl)
      notify("Link copied")
    } catch {
      notify("Couldn't copy link from this context.", "error")
    }
  }

  const status = archived
    ? { variant: "secondary" as const, label: "Archived", dot: "bg-muted-foreground" }
    : { variant: "brand" as const, label: "On track", dot: "bg-brand" }

  const menuActions: MenuAction[] = [
    ...(barLayout.collapsed
      ? [
          {
            key: "follow",
            label: following ? "Unfollow" : "Follow",
            icon: following ? (
              <BellOff className="size-3.5" aria-hidden="true" />
            ) : (
              <Bell className="size-3.5" aria-hidden="true" />
            ),
            onSelect: toggleFollow,
          },
          {
            key: "share",
            label: "Share update",
            icon: <Megaphone className="size-3.5" aria-hidden="true" />,
            onSelect: shareUpdate,
            disabled: archived || sharing !== "idle",
          },
        ]
      : []),
    {
      key: "copy",
      label: "Copy link",
      icon: <Link2 className="size-3.5" aria-hidden="true" />,
      onSelect: copyLink,
      separatorBefore: barLayout.collapsed,
    },
    {
      key: "archive",
      label: archived ? "Restore project" : "Archive project",
      icon: archived ? (
        <ArchiveRestore className="size-3.5" aria-hidden="true" />
      ) : (
        <Archive className="size-3.5" aria-hidden="true" />
      ),
      onSelect: toggleArchive,
    },
  ]

  const swapTransition = (entering: boolean): Transition =>
    reduce
      ? STILL
      : {
          ...SPRING_SMOOTH,
          opacity: {
            duration: entering ? 0.2 : 0.12,
            ease: EASE_STANDARD,
            delay: entering ? 0.04 : 0,
          },
          filter: {
            duration: entering ? 0.2 : 0.12,
            ease: EASE_STANDARD,
          },
        }

  const shownState = { opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }
  const totalIssues = done + issues.length
  const progressPercent =
    totalIssues > 0 ? Math.round((done / totalIssues) * 100) : 100
  const rowAnim = rowMotion(reduce)

  return (
    <section
      data-slot="page-header"
      aria-labelledby={`${id}-title`}
      className={cn(
        "relative flex h-[32rem] w-full flex-col overflow-hidden rounded-2xl border border-border bg-card text-card-foreground shadow-xs",
        className
      )}
    >
      <header className="shrink-0 border-b border-border bg-card/95 backdrop-blur-sm">
        <div
          ref={barRef}
          className="flex items-center justify-between gap-3 px-5 pt-4 pb-2 sm:px-6"
        >
          <div className="relative min-w-0 flex-1 overflow-hidden">
            <motion.nav
              aria-label="Breadcrumb"
              aria-hidden={condensed || undefined}
              initial={false}
              animate={
                condensed
                  ? { opacity: 0, y: -8, filter: "blur(2px)" }
                  : shownState
              }
              transition={swapTransition(!condensed)}
              className={cn(condensed && "pointer-events-none")}
            >
              <ol className="flex items-center gap-1 text-xs text-muted-foreground">
                {breadcrumbs.map((crumb) => (
                  <li
                    key={crumb.label}
                    className="inline-flex items-center gap-1"
                  >
                    {crumb.href ? (
                      <a
                        href={crumb.href}
                        className="rounded-md px-1 py-0.5 transition-colors hover:bg-accent hover:text-foreground"
                      >
                        {crumb.label}
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          notify(`${crumb.label} would open here.`, "neutral")
                        }
                        className="cursor-pointer rounded-md px-1 py-0.5 transition-colors hover:bg-accent hover:text-foreground"
                      >
                        {crumb.label}
                      </button>
                    )}
                    <ChevronRight
                      className="size-3.5 text-muted-foreground/60"
                      aria-hidden="true"
                    />
                  </li>
                ))}
                <li className="truncate font-medium text-foreground">
                  <span aria-current="page">{title}</span>
                </li>
              </ol>
            </motion.nav>

            <motion.button
              type="button"
              tabIndex={condensed ? 0 : -1}
              aria-hidden={!condensed || undefined}
              aria-label={`${title}, back to top`}
              onClick={backToTop}
              initial={false}
              animate={
                condensed
                  ? shownState
                  : { opacity: 0, y: 12, filter: "blur(4px)" }
              }
              transition={swapTransition(condensed)}
              className={cn(
                "absolute inset-0 flex cursor-pointer items-center gap-2 text-left outline-none",
                !condensed && "pointer-events-none"
              )}
            >
              <span className="truncate text-sm font-semibold tracking-tight text-foreground">
                {title}
              </span>
              <Badge variant={status.variant} className="h-5 px-2 text-[11px]">
                <span
                  aria-hidden="true"
                  className={cn("size-1.5 rounded-full", status.dot)}
                />
                {status.label}
              </Badge>
            </motion.button>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <motion.div
              initial={false}
              animate={
                barLayout.collapsed
                  ? { width: 0, opacity: 0 }
                  : { width: "auto", opacity: 1 }
              }
              transition={
                barLayout.animate && !reduce
                  ? {
                      width: SPRING_SMOOTH,
                      opacity: {
                        duration: barLayout.collapsed ? 0.12 : 0.18,
                        ease: EASE_STANDARD,
                        delay: barLayout.collapsed ? 0.03 : 0.06,
                      },
                    }
                  : STILL
              }
              className={cn(
                "overflow-hidden",
                barLayout.collapsed && "pointer-events-none"
              )}
            >
              <div ref={secondaryRef} className="flex items-center gap-2 pr-0.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={toggleFollow}
                >
                  {following ? (
                    <>
                      <BellRing className="size-3.5 text-brand" aria-hidden="true" />
                      Following
                    </>
                  ) : (
                    <>
                      <Bell className="size-3.5" aria-hidden="true" />
                      Follow
                    </>
                  )}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={archived || sharing === "sending"}
                  onClick={shareUpdate}
                >
                  {sharing === "sending" ? (
                    <>
                      <Loader2
                        className="size-3.5 animate-spin"
                        aria-hidden="true"
                      />
                      Sharing
                    </>
                  ) : sharing === "sent" ? (
                    <>
                      <Check className="size-3.5 text-brand" aria-hidden="true" />
                      Shared
                    </>
                  ) : (
                    <>
                      <Megaphone className="size-3.5" aria-hidden="true" />
                      Share update
                    </>
                  )}
                </Button>
              </div>
            </motion.div>

            <div ref={trailingRef} className="flex items-center gap-2">
              <OverflowMenu actions={menuActions} reduce={reduce} />
              <Button
                type="button"
                size="sm"
                variant="glow"
                disabled={archived}
                onClick={createIssue}
              >
                <Plus className="size-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">New issue</span>
              </Button>
            </div>
          </div>
        </div>

        <motion.div
          initial={false}
          animate={{ height: condensed ? 0 : "auto" }}
          transition={reduce ? STILL : SPRING_SMOOTH}
          className="overflow-hidden"
        >
          <div className="space-y-3 px-5 pt-2 pb-4 sm:px-6">
            <motion.div
              initial={false}
              animate={
                condensed
                  ? { opacity: 0, y: -8, scale: 0.96, filter: "blur(2px)" }
                  : shownState
              }
              transition={swapTransition(!condensed)}
              className="flex flex-wrap items-center gap-2.5"
            >
              <h2
                ref={titleRef}
                id={`${id}-title`}
                tabIndex={-1}
                className="text-xl font-semibold tracking-tight text-foreground outline-none sm:text-2xl"
              >
                {title}
              </h2>
              <Badge variant={status.variant}>
                <span
                  aria-hidden="true"
                  className={cn("size-1.5 rounded-full", status.dot)}
                />
                {status.label}
              </Badge>
            </motion.div>

            <motion.div
              initial={false}
              animate={
                condensed ? { opacity: 0, y: -6 } : { opacity: 1, y: 0 }
              }
              transition={swapTransition(!condensed)}
              className="space-y-3"
            >
              <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
                {description}
              </p>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
                <AvatarGroup aria-label="Project members">
                  {members.slice(0, 4).map((member) => (
                    <MemberAvatar key={member.id} member={member} size="sm" />
                  ))}
                  {members.length > 4 && (
                    <Avatar size="sm">
                      <AvatarFallback>+{members.length - 4}</AvatarFallback>
                    </Avatar>
                  )}
                </AvatarGroup>
                <span>
                  Led by{" "}
                  <strong className="font-medium text-foreground">
                    {leadName}
                  </strong>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays className="size-3.5" aria-hidden="true" />
                  Target {targetDate}
                </span>
              </div>
            </motion.div>
          </div>
        </motion.div>

        <LayoutGroup id={`${id}-tabs`}>
          <div
            role="tablist"
            aria-label="Project sections"
            className="flex items-center gap-1 overflow-x-auto px-5 sm:px-6"
          >
            {SECTIONS.map((item) => {
              const active = view.section === item.value
              const count =
                item.value === "issues"
                  ? issues.length
                  : item.value === "updates"
                    ? updates.length
                    : item.value === "files"
                      ? PROJECT_FILES.length
                      : null

              return (
                <button
                  key={item.value}
                  type="button"
                  role="tab"
                  id={`${id}-tab-${item.value}`}
                  aria-selected={active}
                  aria-controls={`${id}-panel-${item.value}`}
                  onClick={() => selectSection(item.value)}
                  className={cn(
                    "relative inline-flex shrink-0 cursor-pointer items-center gap-1.5 px-3 py-2.5 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
                    active
                      ? "text-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <span>{item.label}</span>
                  {count !== null && (
                    <span
                      className={cn(
                        "rounded-full px-1.5 py-0.5 text-[10px] tabular-nums",
                        active
                          ? "bg-brand/15 text-brand"
                          : "bg-muted text-muted-foreground"
                      )}
                    >
                      {count}
                    </span>
                  )}
                  {active && (
                    <motion.span
                      layoutId="page-header-indicator"
                      transition={reduce ? STILL : SPRING_MORPH}
                      aria-hidden="true"
                      className="absolute right-2 bottom-0 left-2 h-0.5 rounded-full bg-brand"
                    />
                  )}
                </button>
              )
            })}
          </div>
        </LayoutGroup>
      </header>

      <div
        ref={scrollerRef}
        onScroll={onScroll}
        className="flex-1 overflow-y-auto px-5 py-5 sm:px-6"
      >
        <AnimatePresence
          initial={false}
          mode="popLayout"
          custom={view.direction}
        >
          <motion.div
            key={view.section}
            role="tabpanel"
            id={`${id}-panel-${view.section}`}
            aria-labelledby={`${id}-tab-${view.section}`}
            custom={view.direction}
            variants={reduce ? panelFade : panelSlide}
            initial="enter"
            animate="center"
            exit="exit"
          >
            {view.section === "overview" && (
              <div className="space-y-6">
                <div className="space-y-2 rounded-xl border border-border bg-muted/25 p-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-foreground">
                      {done} of {totalIssues} issues done
                    </span>
                    <span className="font-semibold text-brand tabular-nums">
                      {progressPercent}%
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                    <motion.div
                      initial={false}
                      animate={{ width: `${progressPercent}%` }}
                      transition={reduce ? STILL : SPRING_SMOOTH}
                      className="h-full rounded-full bg-brand"
                    />
                  </div>
                </div>

                <div className="space-y-2.5">
                  <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    Milestones
                  </h3>
                  <ol className="divide-y divide-border/70 rounded-xl border border-border bg-background">
                    {MILESTONES.map((item) => {
                      const Icon = MILESTONE_ICONS[item.state]
                      return (
                        <li
                          key={item.name}
                          className="flex items-center justify-between gap-3 px-4 py-3 text-sm"
                        >
                          <span className="flex items-center gap-2.5 font-medium text-foreground">
                            <Icon
                              className={cn(
                                "size-4 shrink-0",
                                item.state === "done"
                                  ? "text-brand"
                                  : item.state === "active"
                                    ? "text-brand-secondary"
                                    : "text-muted-foreground/60"
                              )}
                              aria-hidden="true"
                            />
                            {item.name}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {item.note}
                          </span>
                        </li>
                      )
                    })}
                  </ol>
                </div>

                <div className="space-y-2.5">
                  <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    Recent activity
                  </h3>
                  <ul className="divide-y divide-border/70 rounded-xl border border-border bg-background">
                    {ACTIVITY.map((item) => {
                      const member = memberById(item.whoId)
                      return (
                        <li
                          key={`${item.whoId}-${item.text}`}
                          className="flex items-center gap-3 px-4 py-3 text-xs"
                        >
                          <MemberAvatar member={member} size="sm" />
                          <p className="min-w-0 flex-1 text-muted-foreground">
                            <strong className="font-medium text-foreground">
                              {member.name}
                            </strong>{" "}
                            {item.text}
                          </p>
                          <span className="shrink-0 text-muted-foreground">
                            {item.time}
                          </span>
                        </li>
                      )
                    })}
                  </ul>
                </div>
              </div>
            )}

            {view.section === "issues" && (
              <div>
                <ul
                  aria-label="Open issues"
                  className="divide-y divide-border/70 overflow-hidden rounded-xl border border-border bg-background"
                >
                  <AnimatePresence initial={false}>
                    {issues.map((issue) => {
                      const isClosing = closing.includes(issue.id)
                      const owner = memberById(issue.ownerId)
                      return (
                        <motion.li
                          key={issue.id}
                          {...rowAnim}
                          className={cn(
                            "overflow-hidden transition-colors",
                            issue.fresh && "bg-brand/[0.06]",
                            isClosing && "opacity-60"
                          )}
                        >
                          <div className="flex items-center gap-3 px-4 py-3">
                            <button
                              type="button"
                              aria-label={`Mark ${issue.id} done`}
                              aria-disabled={isClosing || undefined}
                              onClick={() => completeIssue(issue)}
                              className="inline-flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:text-brand focus-visible:ring-2 focus-visible:ring-ring/50"
                            >
                              {isClosing ? (
                                <CircleCheck
                                  className="size-4 text-brand"
                                  aria-hidden="true"
                                />
                              ) : (
                                <Circle className="size-4" aria-hidden="true" />
                              )}
                            </button>
                            <span className="min-w-0 flex-1 text-sm">
                              <span className="mr-2 font-mono text-xs text-muted-foreground">
                                {issue.id}
                              </span>
                              <span
                                className={cn(
                                  "text-foreground",
                                  isClosing && "line-through"
                                )}
                              >
                                {issue.title}
                              </span>
                            </span>
                            <Badge variant="secondary" className="hidden sm:inline-flex">
                              {issue.label}
                            </Badge>
                            <MemberAvatar member={owner} size="sm" />
                          </div>
                        </motion.li>
                      )
                    })}
                  </AnimatePresence>
                </ul>

                {issues.length === 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: reduce ? 0 : 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={reduce ? { duration: 0.1 } : SPRING_SMOOTH}
                    className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border py-10 text-center"
                  >
                    <CircleCheck
                      className="size-6 text-brand"
                      aria-hidden="true"
                    />
                    <p className="text-sm font-medium text-foreground">
                      No open issues
                    </p>
                    <span className="text-xs text-muted-foreground">
                      Everything in this project is done.
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={resetIssues}
                      className="mt-2"
                    >
                      Restore sample issues
                    </Button>
                  </motion.div>
                )}
              </div>
            )}

            {view.section === "updates" && (
              <ol aria-label="Project updates" className="space-y-3">
                <AnimatePresence initial={false}>
                  {updates.map((update) => {
                    const author = memberById(update.authorId)
                    return (
                      <motion.li
                        key={update.id}
                        {...rowAnim}
                        className="overflow-hidden"
                      >
                        <article
                          className={cn(
                            "flex items-start gap-3 rounded-xl border border-border bg-background p-4 transition-colors",
                            update.fresh && "border-brand/40 bg-brand/[0.05]"
                          )}
                        >
                          <MemberAvatar member={author} size="default" />
                          <div className="min-w-0 flex-1 space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              <span className="font-semibold text-foreground">
                                {author.name}
                              </span>
                              <span className="text-muted-foreground">
                                {update.date}
                              </span>
                              <Badge variant={update.tone} className="h-5 px-2 text-[11px]">
                                {update.status}
                              </Badge>
                            </div>
                            <p className="text-sm leading-relaxed text-muted-foreground">
                              {update.body}
                            </p>
                          </div>
                        </article>
                      </motion.li>
                    )
                  })}
                </AnimatePresence>
              </ol>
            )}

            {view.section === "files" && (
              <ul
                aria-label="Project files"
                className="divide-y divide-border/70 rounded-xl border border-border bg-background"
              >
                {PROJECT_FILES.map((file) => {
                  const Icon = file.icon
                  const owner = memberById(file.ownerId)
                  return (
                    <li
                      key={file.name}
                      className="flex items-center gap-3 px-4 py-3 text-sm"
                    >
                      <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-muted/50 text-muted-foreground">
                        <Icon className="size-4" aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium text-foreground">
                          {file.name}
                        </span>
                        <span className="block text-xs text-muted-foreground">
                          {file.kind} &middot; {file.size}
                        </span>
                      </span>
                      <MemberAvatar member={owner} size="sm" />
                      <span className="w-14 shrink-0 text-right text-xs text-muted-foreground">
                        {file.date}
                      </span>
                    </li>
                  )
                })}
              </ul>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-3 z-20 flex justify-center px-4"
      >
        <AnimatePresence initial={false} mode="popLayout">
          {notice && (
            <motion.div
              key={notice.key}
              initial={
                reduce
                  ? { opacity: 0 }
                  : { opacity: 0, y: 12, filter: "blur(3px)" }
              }
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={
                reduce
                  ? { opacity: 0, transition: STILL }
                  : { opacity: 0, y: 6, filter: "blur(2px)", transition: QUICK }
              }
              transition={
                reduce
                  ? { duration: 0.1 }
                  : {
                      ...SPRING_SNAPPY,
                      opacity: { duration: 0.14, ease: EASE_STANDARD },
                      filter: { duration: 0.14, ease: EASE_STANDARD },
                    }
              }
              className={cn(
                "inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium shadow-md backdrop-blur-md",
                notice.tone === "error"
                  ? "border-destructive/40 bg-destructive text-destructive-foreground"
                  : "border-border bg-popover/95 text-popover-foreground"
              )}
            >
              {notice.tone === "success" && (
                <Check className="size-3.5 text-brand" aria-hidden="true" />
              )}
              {notice.tone === "error" && (
                <CircleAlert className="size-3.5" aria-hidden="true" />
              )}
              <span>{notice.text}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <p className="sr-only" role="status" aria-live="polite">
        {notice?.text}
      </p>
    </section>
  )
}

export default PageHeader

/// <reference path="./designs.d.ts" />
/// <reference path="./scene.d.ts" />
// Lumina Extension API v1 · MIT · ambient types for a plain main.js
type LuminaLocale = "zh-CN" | "zh-TW" | "en"
type LuminaLabel = string | Partial<Record<LuminaLocale, string>>
type LuminaPermission = "storage" | "instances.read" | "content.read" | "blueprints.read" |
  "network" | "servers.status" | "game.launch" | "game.join" | "clipboard.write" | "files.export" | "appearance" |
  "ui.webview2" | "ui.scene" | "tasks.read" | "tasks.cancel" | "settings.read" | "settings.write" | "instances.select" | "catalog.read"
type LuminaJSON = string | number | boolean | null | LuminaJSON[] | { [key: string]: LuminaJSON }
type LuminaTone = "normal" | "muted" | "accent" | "success" | "warning" | "danger"
type LuminaRoute = "home" | "browse" | "settings" | "extensions" | "blueprints" | "overview" | "mods" |
  "accounts" | "tasks" | "create" | "import" | "export" | "instanceSettings" | "community"
type LuminaContentKind = "mods" | "resourcepacks" | "shaderpacks" | "worlds"
type LuminaEvent = { type: "open" | "refresh" | "context" | "tick", id?: undefined, value?: undefined } |
  { type: "action", id: string, value: string | boolean | number | null }
interface LuminaCell {
  readonly kind: "heading" | "text" | "metric" | "badge" | "button" | "input" | "progress" | "toggle" | "spacer" | "divider"
  readonly id?: string
  readonly label?: string
}
interface LuminaLayout {
  subtitle?: string
  /** 320–1200 logical pixels. The host also fits the current window. */
  width?: number
  /** 0–32 logical pixels. */
  gap?: number
  motion?: "fade" | "slide" | "rise" | "none"
  /** 0–800 ms. */
  duration?: number
  align?: "left" | "center" | "right"
}
interface LuminaPage extends Required<LuminaLayout> {
  readonly title: string
  readonly rows: LuminaCell[][]
}
interface LuminaUI {
  /** Up to 80 rows. A lone cell is a row of its own. */
  page(title: string, items: (LuminaCell | LuminaCell[])[], options?: LuminaLayout): LuminaPage
  /** One to four cells, in reading order. */
  row(...cells: LuminaCell[]): LuminaCell[]
  /** Relative column width from 1 to 4. */
  span(item: LuminaCell, weight: number): LuminaCell
  heading(label: string | number): LuminaCell
  text(label: string | number, tone?: LuminaTone): LuminaCell
  badge(label: string | number, tone?: LuminaTone): LuminaCell
  metric(label: string | number, value: string | number, tone?: LuminaTone): LuminaCell
  /** value is a fraction between 0 and 1. */
  progress(label: string, value: number, tone?: LuminaTone): LuminaCell
  button(id: string, label: string, variant?: "primary" | "secondary" | "danger", enabled?: boolean): LuminaCell
  /** Omitting value preserves the current draft. Enter triggers an action with this id. */
  input(id: string, placeholder: string, value?: string): LuminaCell
  /** The next value arrives as ctx.event.value. */
  toggle(id: string, label: string, checked: boolean): LuminaCell
  divider(): LuminaCell
  spacer(): LuminaCell
}
declare const ui: LuminaUI

interface LuminaInstance {
  id: string
  name: string
  mcVersion: string
  loader: string
  running: boolean
}
interface LuminaContent { name: string; enabled: boolean; bytes: number | null }
interface LuminaMaterial { id: string; name: string; count: number }
interface LuminaStatus {
  address: string
  online: true
  players: { online: number | null; max: number | null }
  version: string
  protocol: number | null
  motd: string
  latencyMs: number
}
interface LuminaPeer { id: string; name: string; online: boolean; unread?: number }
interface LuminaMessage { id: string; from: LuminaPeer; text: string; at: number; server?: string }
interface LuminaSnapshot {
  me: LuminaPeer
  channel: string
  rooms: string[]
  people: LuminaPeer[]
  friends: LuminaPeer[]
  incoming: LuminaPeer[]
  outgoing: LuminaPeer[]
  blocked: LuminaPeer[]
  messages: LuminaMessage[]
}
interface LuminaSocial {
  /** Guest session for this service. Keep in ctx.state only. */
  connect(name: string): Promise<string>
  snapshot(channel?: string): Promise<LuminaSnapshot>
  request(id: string): Promise<void>
  accept(id: string): Promise<void>
  decline(id: string): Promise<void>
  remove(id: string): Promise<void>
  block(id: string): Promise<void>
  unblock(id: string): Promise<void>
  send(channel: string, text: string): Promise<void>
  invite(id: string, server: string): Promise<void>
  leave(): Promise<void>
}
interface LuminaRegistry {
  /** A synchronous factory. Initialized once on first use during each event. */
  define<T>(key: string, factory: (ctx: LuminaContext, registry: LuminaRegistry) => T): void
  use<T = any>(key: string): T
  libraries(): string[]
  register(key: string, fn: (...args: any[]) => unknown): void
  call<T = any>(key: string, ...args: any[]): T
  commands(): string[]
  /** open, action, action:buttonId, context, tick, refresh or your own event. */
  on<T = LuminaEvent>(type: string, fn: (payload: T, ctx: LuminaContext) => unknown): () => boolean
  emit(type: string, payload?: unknown): Promise<void>
}
declare const lumina: LuminaRegistry

type LuminaProjectType = "mod" | "modpack" | "resourcepack" | "shader"
type LuminaSide = "required" | "optional" | "unsupported" | "unknown" | null
interface LuminaProject {
  source: "modrinth"
  id: string
  slug: string
  type: LuminaProjectType
  title: string
  summary: string
  author: string | null
  downloads: number
  categories: string[]
  clientSide: LuminaSide
  serverSide: LuminaSide
  updatedAt: string | null
}
interface LuminaCompatibility { gameVersion?: string; loader?: string }
interface LuminaSearch extends LuminaCompatibility {
  type?: LuminaProjectType
  categories?: string[]
  sort?: "relevance" | "downloads" | "follows" | "newest" | "updated"
  /** 0–10,000 */
  offset?: number
  /** 1–20. Defaults to 10. */
  limit?: number
}
interface LuminaResults { items: LuminaProject[]; total: number; offset: number; limit: number }
interface LuminaFile {
  id: string
  projectId: string
  name: string
  version: string
  releaseType: "release" | "beta" | "alpha"
  loaders: string[]
  gameVersions: string[]
  bytes: number
  downloads: number | null
  publishedAt: string | null
}
interface LuminaTask {
  /** Opaque id, valid for this launcher process. */
  id: string
  title: string
  status: "running" | "completed" | "failed"
  /** 0–100, null when total size is unknown. */
  percent: number | null
  speed: string
  size: string
}
type LuminaTheme = "light" | "dark" | "oled"
interface LuminaSettings {
  theme: LuminaTheme | "system"
  locale: "zh-CN" | "en-US" | "system"
  adaptive: boolean
  rememberSize: boolean
  minimizeToTray: boolean
}
type LuminaCSS = Record<string, string | number>
interface LuminaAnimation {
  duration?: number
  delay?: number
  easing?: string
  iterations?: number | "infinite"
  direction?: "normal" | "reverse" | "alternate" | "alternate-reverse"
  fill?: "none" | "backwards" | "forwards" | "both"
}
type LuminaParams = Record<string, LuminaJSON>
interface LuminaContext {
  /** Snapshot in logical pixels. Native scenes receive context updates after resizing. */
  readonly window: { width: number; height: number; scale: number }
  readonly limits: { perEvent: number; stateBytes: number; storageBytes: number }
  readonly html?: LuminaHTML
  readonly router: {
    current(): string
    params(): LuminaParams
    go(key: string, params?: LuminaParams): void
    replace(key: string, params?: LuminaParams): void
    back(): boolean
    canGoBack(): boolean
    reset(key?: string, params?: LuminaParams): void
    render<T>(pages: Record<string, (ctx: LuminaContext, params: LuminaParams) => T>): T
  }
  readonly styles: {
    add(css: string): void
    rule(selector: string, properties: LuminaCSS): void
    variables(values: LuminaCSS): void
    media(condition: string, rules: string): void
  }
  readonly motion: {
    readonly reduced: boolean
    /** 2–120 keyframes. Offset is a fraction from 0 to 1. */
    keyframes(name: string, frames: (LuminaCSS & { offset?: number })[]): string
    animate(selector: string, name: string, options?: LuminaAnimation): void
    stagger(selector: string, name: string, count: number, gap?: number, options?: LuminaAnimation): void
    transition(selector: string, properties: string[], duration?: number, easing?: string): void
    sequence(selector: string, steps: { name: string; duration?: number; easing?: string }[]): number
  }
  readonly format: {
    bytes(value: number): string
    duration(seconds: number): string
    percent(value: number, digits?: number): string
    server(address: string): { host: string; port: number }
  }
  readonly tasks: {
    list(): LuminaTask[]
    get(id: string): LuminaTask | null
    active(): LuminaTask[]
    summary(): { total: number; running: number; failed: number; completed: number }
    cancel(id: string): void
  }
  readonly settings: {
    get(): LuminaSettings
    setTheme(value: LuminaSettings["theme"]): void
    setLocale(value: LuminaSettings["locale"]): void
    setAdaptive(value: boolean): void
    setRememberSize(value: boolean): void
    setMinimizeToTray(value: boolean): void
  }
  readonly catalog: {
    search(text: string, filters?: LuminaSearch): Promise<LuminaResults>
    project(id: string): Promise<LuminaProject>
    files(id: string, filters?: LuminaCompatibility): Promise<LuminaFile[]>
    categories(type?: LuminaProjectType): Promise<string[]>
    /** Opens the native project page. Does not start a download. */
    open(id: string, kind?: LuminaProjectType): void
  }
  readonly ui: LuminaUI
  readonly event: LuminaEvent
  readonly form: Record<string, string>
  /** JSON object, 64 KiB. Discarded when the extension page closes. */
  state: Record<string, any>
  readonly locale: LuminaLocale
  readonly theme: "light" | "dark" | "oled"
  readonly app: { api: 1; version: string; preview: boolean }
  readonly extension: {
    id: string; version: string; name: string; permissions: LuminaPermission[]; origins: string[]; servers: string[]
  }
  t(label: LuminaLabel): string
  has(permission: LuminaPermission): boolean
  /** Per-extension JSON storage. No secrets. */
  readonly storage: {
    get<T = any>(key: string, fallback?: T): T
    set(key: string, value: LuminaJSON): void
    has(key: string): boolean
    update(key: string, fn: (current: number) => number, fallback: number): number
    update(key: string, fn: (current: boolean) => boolean, fallback: boolean): boolean
    update(key: string, fn: (current: string) => string, fallback: string): string
    update<T extends LuminaJSON = any>(key: string, fn: (current: T) => T, fallback?: T): T
    delete(key: string): boolean
    clear(): void
    keys(): string[]
  }
  readonly instances: {
    current(): LuminaInstance | null
    list(): LuminaInstance[]
    get(id: string): LuminaInstance | null
    running(): LuminaInstance[]
    select(id: string): void
  }
  readonly content: { list(kind?: LuminaContentKind): Promise<LuminaContent[]> }
  readonly blueprints: { materials(): LuminaMaterial[] }
  readonly servers: { status(address: string): Promise<LuminaStatus> }
  readonly net: {
    get<T = any>(url: string): Promise<T>
    post<T = any>(url: string, body: LuminaJSON): Promise<T>
  }
  social(origin: string, session?: string): LuminaSocial
  /** A direct action queues a native confirmation. */
  readonly game: { launch(): void; join(address: string): void }
  readonly clipboard: { write(value: string): void }
  readonly files: { exportText(value: string): void }
  navigate(target: LuminaRoute): void
  toast(message: string): void
}
type LuminaMain = (ctx: LuminaContext) => LuminaPage | Promise<LuminaPage>

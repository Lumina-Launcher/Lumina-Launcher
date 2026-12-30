/// <reference path="./designs.d.ts" />
/// <reference path="./scene.d.ts" />
// Lumina Extension API v1 · MIT · ambient types for a plain main.js
type LuminaLocale = "zh-CN" | "zh-TW" | "en"
type LuminaLabel = string | Partial<Record<LuminaLocale, string>>
type LuminaPermission = "storage" | "instances.read" | "instances.details" | "instances.openFolder" | "content.read" | "blueprints.read" |
  "network" | "servers.status" | "game.launch" | "game.join" | "clipboard.write" | "files.export" | "appearance" |
  "ui.webview2" | "ui.scene" | "tasks.read" | "tasks.cancel" | "settings.read" | "settings.write" | "instances.select" | "catalog.read" | "mods.toggle" | "extensions.read" |
  "versions.read" | "game.install" | "content.install" | "game.control" | "instances.reorder" | "mods.manage" |
  "accounts.show" | "accounts.select" | "instances.write" | "mods.identify" | "java.manage" | "data.openFolder" |
  "packs.import" | "packs.export"
type LuminaJSON = string | number | boolean | null | LuminaJSON[] | { [key: string]: LuminaJSON }
type LuminaTone = "normal" | "muted" | "accent" | "success" | "warning" | "danger"
type LuminaRoute = "home" | "browse" | "settings" | "extensions" | "blueprints" | "overview" | "mods" |
  "accounts" | "tasks" | "create" | "import" | "export" | "instanceSettings" | "community" | "terrain" | "wardrobe" | "modSearch" |
  "createInstance" | "changeLoader" | "taskCenter" | "importModpack"
type LuminaInstanceFolder = "root" | "screenshots" | "shaderpacks" | "resourcepacks" | "mods" | "config" | "saves" | "logs"
type LuminaDialog = "createInstance" | "importModpack" | "changeLoader" | "tasks" | "community"
type LuminaContentKind = "mods" | "resourcepacks" | "shaderpacks" | "worlds"
type LuminaTopic = "theme" | "navigation" | "tasks" | "settings" | "instances" | "mods" | "extensions" | "accounts" | "requests" | "packs"
/** Latest result in this page. An accepted task can still be running. */
interface LuminaRequestResult {
  readonly sequence: number
  readonly action: string
  readonly operation: string
  readonly status: "accepted" | "failed"
  readonly code: string | null
}
/** Coalesced signals for the current page. Read the latest data through the matching API. */
interface LuminaChangeEvent {
  readonly type: "change"
  readonly topics: readonly LuminaTopic[]
  readonly id?: undefined
  readonly value?: undefined
}
/** An entry opens a tool declared by this extension without action privileges. */
interface LuminaEntryEvent {
  readonly type: "entry"
  readonly id: string
  /** Instance menu only. Requires instances.read and never changes the selection. */
  readonly instanceId?: string
  readonly value?: undefined
}
type LuminaEvent = { type: "open" | "refresh" | "context" | "tick", id?: undefined, value?: undefined } |
  { type: "action", id: string, value: string | boolean | number | null } |
  LuminaGesture | LuminaCollectionEvent | LuminaScrollEvent | LuminaChangeEvent | LuminaEntryEvent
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
  /** Current instance only, with instances.read and instances.details. ISO UTC or null if never played. */
  lastPlayed?: string | null
  notes?: string
  homeMessage?: string
  /** Null for vanilla. The original loader display string remains unchanged. */
  loaderVersion?: string | null
}
/** The account name and avatar are drawn by the host with scene.accountSlot(). */
interface LuminaAccountSlot {
  id: string
  current: boolean
  reauth: boolean
}
/** A handle for one known instance. Only open() also changes the selection. */
interface LuminaInstanceScope {
  readonly id: string
  readonly info: () => LuminaInstance
  readonly profile: LuminaContext["instances"]["profile"]
  readonly memory: LuminaContext["instances"]["memory"]
  readonly configure: LuminaContext["instances"]["configure"]
  readonly duplicate: LuminaContext["instances"]["duplicate"]
  readonly setJava: LuminaContext["instances"]["setJava"]
  readonly setMemoryMode: LuminaContext["instances"]["setMemoryMode"]
  readonly openFolder: LuminaContext["instances"]["openFolder"]
  readonly open: (section: "overview" | "instanceSettings" | "mods" | "modSearch" | "export" | "changeLoader") => void
  readonly game: LuminaContext["game"]
  readonly content: LuminaContext["content"]
  readonly mods: Omit<LuminaContext["mods"], "current" | "open" | "openVersions">
  readonly packs: Omit<LuminaContext["packs"], "pick" | "import" | "preview" | "discard">
}
interface LuminaInstanceProfile {
  id: string
  name: string
  mcVersion: string
  loader: string
  icon: string | null
  favorite: boolean
  notes: string
  homeMessage: string
  createdAt: string
  lastPlayed: string | null
  playtimeSeconds: number
  minMemoryMb: number
  maxMemoryMb: number
  lockMemory: boolean
  gc: "auto" | "g1" | "zgc" | "shenandoah" | "parallel" | "serial"
  windowWidth: number
  windowHeight: number
  fullscreen: boolean
  priority: "low" | "normal" | "high"
  isolated: boolean
  autoJava: boolean
  hasServer: boolean
}
/** Supply only changed fields, at least one. All settings are checked together. */
interface LuminaInstancePatch {
  name?: string
  /** One built-in key returned by instances.icons(). */
  icon?: string
  favorite?: boolean
  notes?: string
  homeMessage?: string
  /** 512–32768 MiB in steps of 256. Must not exceed the maximum. */
  minMemoryMb?: number
  /** 512–32768 MiB in steps of 256. Must not be below the minimum. */
  maxMemoryMb?: number
  lockMemory?: boolean
  gc?: "auto" | "g1" | "zgc" | "shenandoah" | "parallel" | "serial"
  windowWidth?: number
  windowHeight?: number
  fullscreen?: boolean
  priority?: "low" | "normal" | "high"
  isolated?: boolean
}
interface LuminaContent { name: string; enabled: boolean; bytes: number | null }
interface LuminaMod extends LuminaContent {
  /** Cached native metadata only. Fall back to name when a field is missing. */
  title?: string
  version?: string
  pinned?: boolean
  updateAvailable?: boolean
  /** Present when requesting a page with metadata. */
  project?: { source: LuminaSource, id: string, fileId: string | null } | null
  icon?: string | null
  modId?: string
  updateVersion?: string | null
  updateFileId?: string | null
}
type LuminaGameState = "idle" | "starting" | "running" | "cancelling"
interface LuminaWorld {
  /** Opaque, instance-specific handle from a fresh worlds() result. */
  id: string
  name: string
}
interface LuminaWorlds {
  supported: boolean
  items: LuminaWorld[]
}
interface LuminaModVersionOptions {
  query?: string
  /** 0–16384. Defaults to 0. */
  offset?: number
  /** 1–64. Defaults to 20. */
  limit?: number
}
interface LuminaLocalMod extends LuminaMod {
  title: string
  version: string
  authors: string
  description: string
  modId: string
  pinned: boolean
  updateAvailable: boolean
  updateVersion: string | null
  updateFileId: string | null
  project: { source: LuminaSource, id: string, fileId: string | null } | null
  /** An opaque scene.art handle when verified artwork is available. */
  icon: string | null
}
interface LuminaContentOptions {
  /** 0–16384. Defaults to 0. */
  offset?: number
  /** 1–256. Defaults to 64. */
  limit?: number
  /** Case-insensitive filename substring, up to 80 characters after trimming. */
  query?: string
  enabled?: boolean
}
interface LuminaContentPage {
  items: LuminaContent[]
  /** Matches within the scanned entries. */
  total: number
  offset: number
  next: number | null
  /** True when the directory had more than 16384 entries. */
  truncated: boolean
}
interface LuminaModPageOptions extends LuminaContentOptions {
  /** Include local metadata and search it. Requires instances.read. Limit 1–64. */
  metadata?: boolean
}
interface LuminaModPage {
  items: LuminaMod[]
  total: number
  offset: number
  next: number | null
  truncated: boolean
}
interface LuminaOfficialExtension {
  id: "blueprints" | "studio" | "light" | "trace" | "openrr" | "dlssrr" | "wardrobe" | "terrain"
  name: string
  installed: boolean
}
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
/** Merge named library return types here from a root-level project.d.ts. */
interface LuminaLibraries {}
/** Merge named command function signatures here from a root-level project.d.ts. */
interface LuminaCommands {}
interface LuminaRegistry {
  /** A synchronous factory. Initialized once on first use during each event. */
  define<K extends keyof LuminaLibraries & string>(key: K, factory: (ctx: LuminaContext, registry: LuminaRegistry) => LuminaLibraries[K]): void
  define<T>(key: string, factory: (ctx: LuminaContext, registry: LuminaRegistry) => T): void
  /** Queue 1–128 unique libraries at top level. They initialize before the first event listener runs. */
  mount(key: string, ...keys: string[]): void
  use<K extends keyof LuminaLibraries & string>(key: K): LuminaLibraries[K]
  use<T = any>(key: string): T
  libraries(): string[]
  register<K extends keyof LuminaCommands & string>(key: K, fn: LuminaCommands[K] extends (...args: any[]) => unknown ? LuminaCommands[K] : never): void
  register(key: string, fn: (...args: any[]) => unknown): void
  call<K extends keyof LuminaCommands & string>(key: K, ...args: LuminaCommands[K] extends (...args: infer A) => unknown ? A : never): LuminaCommands[K] extends (...args: any[]) => infer T ? T : never
  call<T = any>(key: string, ...args: any[]): T
  commands(): string[]
  on(type: "gesture" | `gesture:${string}`, fn: (payload: LuminaGesture, ctx: LuminaContext) => unknown): () => boolean
  /** List interactions carry a selection snapshot. They do not grant action privileges. */
  on(type: "collection" | `collection:${string}`, fn: (payload: LuminaCollectionEvent, ctx: LuminaContext) => unknown): () => boolean
  /** Only after scrolling settles in a notify-enabled region. Read-only event, no action grant. */
  on(type: "scroll" | `scroll:${string}`, fn: (payload: LuminaScrollEvent, ctx: LuminaContext) => unknown): () => boolean
  on(type: "change" | `change:${LuminaTopic}`, fn: (payload: LuminaChangeEvent, ctx: LuminaContext) => unknown): () => boolean
  on(type: "entry" | `entry:${string}`, fn: (payload: LuminaEntryEvent, ctx: LuminaContext) => unknown): () => boolean
  /** open, action, entry, gesture, collection, scroll, change, context, tick, refresh or your own event. */
  on<T = LuminaEvent>(type: string, fn: (payload: T, ctx: LuminaContext) => unknown): () => boolean
  emit(type: string, payload?: unknown): Promise<void>
}
declare const lumina: LuminaRegistry

type LuminaSource = "modrinth" | "curseforge"
type LuminaChannel = "release" | "snapshot" | "history" | "fools"
type LuminaLoader = "fabric" | "quilt" | "forge" | "neoforge"
interface LuminaMinecraftOptions {
  query?: string
  channel?: LuminaChannel
  offset?: number
  /** 1–128. Defaults to 40. */
  limit?: number
}
interface LuminaMinecraftVersion {
  id: string
  channel: LuminaChannel
  releasedAt: string
}
interface LuminaMinecraftPage {
  items: LuminaMinecraftVersion[]
  latest: { release: string, snapshot: string }
  total: number
  offset: number
  next: number | null
  stale: boolean
}
interface LuminaLoaderOptions {
  query?: string
  stable?: boolean
  offset?: number
  /** 1–128. Defaults to 40. */
  limit?: number
}
interface LuminaLoaderVersion {
  version: string
  stable: boolean
}
interface LuminaLoaderPage {
  items: LuminaLoaderVersion[]
  total: number
  offset: number
  next: number | null
  stale: boolean
  unsupported: boolean
}
interface LuminaCreateOptions {
  name: string
  mcVersion: string
  /** Supply both loader fields together. Omit both for Vanilla. */
  loader?: LuminaLoader
  loaderVersion?: string
}
interface LuminaContentInstall {
  source?: LuminaSource
  projectId: string
  fileId: string
  type: "mod" | "resourcepack" | "shader"
  instanceId: string
  /** Mods only. Defaults to true. */
  dependencies?: boolean
}
interface LuminaModpackInstall {
  source?: LuminaSource
  projectId: string
  fileId: string
}
interface LuminaPackState {
  status: "idle" | "picking" | "downloading" | "ready" | "importing" | "completed" | "cancelled" | "failed"
  code: string | null
  /** Present only while status is ready. */
  pack: LuminaPackPreview | null
}
interface LuminaPackPreview {
  id: string
  format: "mrpack" | "curseforge" | "multimc"
  name: string
  mcVersion: string
  loader: LuminaLoader | null
  loaderVersion: string | null
  fileCount: number
  overrideCount: number
}
interface LuminaExportOptions {
  /** A directory handle returned by entries(). Omit or pass null for the root. */
  folder?: string | null
  /** 0–65535. */
  offset?: number
  /** 1–128. Defaults to 64. */
  limit?: number
}
type LuminaExportFormat = "modrinth" | "curseforge" | "prism" | "files"
interface LuminaExportEntry {
  id: string
  name: string
  directory: boolean
  checked: boolean
  mixed: boolean
}
interface LuminaExportReport {
  files: number
  references: number
  bundledMods: number
  skipped: number
}
interface LuminaExportPage {
  folder: string | null
  parent: string | null
  name: string
  items: LuminaExportEntry[]
  total: number
  offset: number
  next: number | null
  canUndo: boolean
  status: "idle" | "saving" | "completed" | "cancelled" | "failed"
  code: string | null
  report: LuminaExportReport | null
}
type LuminaProjectType = "mod" | "modpack" | "resourcepack" | "shader"
type LuminaSide = "required" | "optional" | "unsupported" | "unknown" | null
interface LuminaProject {
  source: LuminaSource
  id: string
  slug: string
  type: LuminaProjectType
  /** Opaque token for scene.art. Never an address. */
  icon: string | null
  title: string
  summary: string
  author: string | null
  downloads: number
  categories: string[]
  clientSide: LuminaSide
  serverSide: LuminaSide
  updatedAt: string | null
}
interface LuminaProjectRef {
  source: LuminaSource
  id: string
  type: LuminaProjectType
}
interface LuminaGalleryItem {
  title: string
  description: string
  art: string | null
}
interface LuminaDocumentBlock {
  kind: "heading" | "paragraph" | "list" | "quote" | "code" | "rule"
  /** UTF-16 offsets for body.slice(start, end). */
  start: number
  end: number
  /** Heading 1–6, list 1–8. */
  level?: number
}
interface LuminaProjectDetail extends LuminaProject {
  body: string
  /** Up to 256 sections. Display body directly when empty. */
  blocks: LuminaDocumentBlock[]
  license: string
  gallery: LuminaGalleryItem[]
  hasWiki: boolean
}
interface LuminaDependency {
  source: LuminaSource
  projectId: string
  fileId: string | null
  kind: "required" | "optional" | "incompatible" | "embedded"
  title: string | null
  icon: string | null
}
interface LuminaFileDetail extends LuminaFile {
  filename: string
  dependencies: LuminaDependency[]
}
interface LuminaStatusOptions {
  source?: LuminaSource
  type: "mod" | "resourcepack" | "shader"
  instanceId: string
}
interface LuminaFileStatus {
  compatible: boolean
  installed: boolean
  filename: string | null
  busy: boolean
  installedFileId: string | null
  /** True only for a verified file ID or matching content hash. */
  exact: boolean
  enabled: boolean | null
}
interface LuminaInstalledMod {
  filename: string
  enabled: boolean
  fileId: string | null
}
interface LuminaLinkOptions {
  source?: LuminaSource
  type?: LuminaProjectType
  /** Required for changelog, omitted for project and wiki. */
  fileId?: string
}
interface LuminaCompatibility { gameVersion?: string; loader?: string; source?: LuminaSource }
interface LuminaSearch extends LuminaCompatibility {
  type?: LuminaProjectType
  categories?: string[]
  /** Match any of 1–12 versions. Omit gameVersion when supplied. */
  gameVersions?: readonly string[]
  /** Match any of 1–8 loaders. Omit loader when supplied. */
  loaders?: readonly string[]
  sort?: "relevance" | "downloads" | "follows" | "newest" | "updated"
  /** 0–10,000 */
  offset?: number
  /** 1–20. Defaults to 10. */
  limit?: number
}
interface LuminaResults { items: LuminaProject[]; total: number; offset: number; limit: number }
interface LuminaFile {
  source: LuminaSource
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
interface LuminaFileOptions extends LuminaCompatibility {
  query?: string
  offset?: number
  /** 1–64. Defaults to 20. */
  limit?: number
}
interface LuminaFilePage {
  items: LuminaFile[]
  total: number
  offset: number
  next: number | null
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
  downloaded: string
  done: number | null
  total: number | null
  speedBps: number | null
  unit: "bytes" | "items" | null
  fraction: number | null
}
type LuminaTheme = "light" | "dark" | "oled"
interface LuminaSettings {
  theme: LuminaTheme | "system"
  locale: "zh-CN" | "en-US" | "system"
  adaptive: boolean
  rememberSize: boolean
  minimizeToTray: boolean
  fullscreen: boolean
  windowWidth: number
  windowHeight: number
  menuBlur: number
  panoramaPercent: number
  distortionPercent: number
  fovEffectPercent: number
  damageTiltPercent: number
  fov: number
  hideLightning: boolean
  /** 0 keeps the wallpaper still. */
  wallpaperFps: 0 | 12 | 15 | 24 | 30 | 45 | 60
  instanceRailCentered: boolean
  /** Accessibility defaults apply on supported first launches of uninitialized instances. */
  accessibilityEnabled: boolean
  gameSystemLanguage: boolean
  monochromeLogo: boolean
  disableNarratorHotkey: boolean
  showSplash: boolean
  skipOnboarding: boolean
  toggleSprint: boolean
  toggleSneak: boolean
  /** 0 uses F5. 1 and 2 request mouse buttons 4 and 5, with F5 as fallback. */
  mouseSide: 0 | 1 | 2
  verboseLogs: boolean
  defaultIsolation: "all" | "modded" | "snapshot" | "modded_snapshot" | "off"
  gameWindowTitle: string
  visibility: "keep" | "hide_reopen" | "hide_close" | "minimize"
  priority: "high" | "normal" | "low"
  /** 0 for automatic sizing, or 512–32768 MiB in steps of 256. */
  maxMemoryMb: number
  optimizeMemory: boolean
  encryptedDns: boolean
  backgroundHealthMonitor: boolean
  downloadStrategy: "auto" | "official" | "bmclapi"
  readonly proxyMode: "system" | "direct" | "custom"
  readonly curseforgeAvailable: boolean
  readonly java: { busy: boolean, scanning: boolean, cancelling: boolean, major: number | null, percent: number | null }
  readonly network: { checking: boolean, probing: boolean, reportReady: boolean, routeCount: number | null, rateMiBs: number | null, outcome: "idle" | "ok" | "partial" | "failed" }
}
type LuminaSettingsPatch = Partial<Omit<LuminaSettings, "proxyMode" | "curseforgeAvailable" | "java" | "network">>
interface LuminaJavaRuntime {
  id: string
  major: number
  version: string
  brand: string
  bits: 32 | 64
  jre: boolean
}
interface LuminaJavaProvider {
  vendor: "Mojang" | "Eclipse Temurin" | "Azul Zulu"
  recommended: boolean
  installed: boolean
}
interface LuminaMemory {
  totalMb: number
  availableMb: number
  mb: number
  recommendedMb: number
  automatic: boolean
  overridden: boolean
  mods: number
  lod: boolean
  requiredJava: number
  javaId: string | null
  cores: number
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
interface LuminaNavigationItem {
  id: string
  label: string
  active: boolean
  folded: boolean
  kind: "core" | "official" | "community"
}
interface LuminaNavigationEntry {
  readonly extension: string
  readonly name: string
  readonly id: string
  readonly title: string
}
interface LuminaContext {
  /** Logical drawing area. The height already excludes insetTop. Custom scenes own the full window. */
  readonly window: { width: number; height: number; scale: number; insetTop: number; custom: boolean; resetSize(): void }
  readonly navigation: {
    /** Ordered public tabs. Optional and community tabs require extensions.read. */
    items(): LuminaNavigationItem[]
    /** Own entries plus those from other enabled extensions with extensions.read. */
    entries(): readonly LuminaNavigationEntry[]
    /** Whether the active sheet has a parent page to restore. */
    canGoBack(): boolean
    /** Return to the parent page from a user action. */
    back(): void
    /** Use a visible pair from entries(). Requires an action event. */
    openEntry(extension: string, id: string): void
    /** Use a visible tab ID from items(). Requires an action event. */
    open(id: string): void
  }
  readonly limits: { perEvent: number; rawPerEvent: number; stateBytes: number; storageBytes: number }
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
    summary(): { total: number; running: number; active: number; completed: number; failed: number; downloadedBytes: number; totalBytes: number | null; speedBps: number }
    cancel(id: string): void
  }
  readonly settings: {
    get(): LuminaSettings
    set<K extends keyof LuminaSettingsPatch>(key: K, value: LuminaSettings[K]): void
    /** At least one writable field. All changes are validated together. */
    patch(values: LuminaSettingsPatch): void
    openDataFolder(): void
    setTheme(value: LuminaSettings["theme"]): void
    setLocale(value: LuminaSettings["locale"]): void
    setAdaptive(value: boolean): void
    setRememberSize(value: boolean): void
    setMinimizeToTray(value: boolean): void
    setFullscreen(value: boolean): void
    /** Integer from 320 to 16384. */
    setWindowWidth(value: number): void
    /** Integer from 240 to 16384. */
    setWindowHeight(value: number): void
    /** Integer from 0 to 10. */
    setMenuBlur(value: number): void
    /** 0 to 100 in steps of 10. */
    setPanoramaPercent(value: number): void
    /** 0 to 100 in steps of 10. */
    setDistortionPercent(value: number): void
    /** 0 to 100 in steps of 10. */
    setFovEffectPercent(value: number): void
    /** 0 to 100 in steps of 10. */
    setDamageTiltPercent(value: number): void
    /** 30 to 110 degrees. The native slider snaps 66–74 to 70. */
    setFov(value: number): void
    setHideLightning(value: boolean): void
    setWallpaperFps(value: LuminaSettings["wallpaperFps"]): void
    setInstanceRailCentered(value: boolean): void
    setAccessibilityEnabled(value: boolean): void
    setGameSystemLanguage(value: boolean): void
    setMonochromeLogo(value: boolean): void
    setDisableNarratorHotkey(value: boolean): void
    setShowSplash(value: boolean): void
    setSkipOnboarding(value: boolean): void
    setToggleSprint(value: boolean): void
    setToggleSneak(value: boolean): void
    setMouseSide(value: LuminaSettings["mouseSide"]): void
    setVerboseLogs(value: boolean): void
    setDefaultIsolation(value: LuminaSettings["defaultIsolation"]): void
    setGameWindowTitle(value: string): void
    setVisibility(value: LuminaSettings["visibility"]): void
    setPriority(value: LuminaSettings["priority"]): void
    setMaxMemoryMb(value: number): void
    setOptimizeMemory(value: boolean): void
    setEncryptedDns(value: boolean): void
    setBackgroundHealthMonitor(value: boolean): void
    setDownloadStrategy(value: LuminaSettings["downloadStrategy"]): void
  }
  readonly java: {
    list(): Promise<LuminaJavaRuntime[]>
    choices(major: 8 | 11 | 16 | 17 | 21 | 25): Promise<LuminaJavaProvider[]>
    scan(): void
    install(major: 8 | 11 | 16 | 17 | 21 | 25, vendor: LuminaJavaProvider["vendor"]): void
    cancel(): void
    import(): void
  }
  readonly network: {
    check(): void
    probeRoutes(): void
    saveReport(): void
  }
  readonly versions: {
    /** Requires versions.read. Omit channel to include every channel. */
    minecraft(options?: LuminaMinecraftOptions): Promise<LuminaMinecraftPage>
    loaders(mcVersion: string, loader: LuminaLoader, options?: LuminaLoaderOptions): Promise<LuminaLoaderPage>
  }
  /** One verified request per user action, under the permissions granted at installation. */
  readonly install: {
    create(options: LuminaCreateOptions): void
    loader(loader: LuminaLoader, version: string): void
    content(options: LuminaContentInstall): void
    /** With packs.import, read the draft through packs.preview(). Otherwise the host presents the import. */
    modpack(options: LuminaModpackInstall): void
  }
  readonly packs: {
    /** Ask the host to choose a .mrpack or .zip. No path or bytes are returned. */
    pick(): void
    preview(): Promise<LuminaPackState>
    import(id: string, options?: { name?: string, pinMods?: boolean }): void
    discard(): void
    entries(options?: LuminaExportOptions): Promise<LuminaExportPage>
    /** Check 1–256 items in the temporary export list. No files are modified. */
    select(idOrIds: string | readonly string[], checked: boolean, options?: LuminaExportOptions): Promise<LuminaExportPage>
    undo(options?: LuminaExportOptions): Promise<LuminaExportPage>
    reset(options?: LuminaExportOptions): Promise<LuminaExportPage>
    export(format: LuminaExportFormat): void
    cancelExport(): void
  }
  readonly catalog: {
    sources(): Promise<LuminaSource[]>
    /** Available on contentDetail only. Requires catalog.read. */
    current(): LuminaProjectRef | null
    search(text: string, filters?: LuminaSearch): Promise<LuminaResults>
    project(id: string, source?: LuminaSource): Promise<LuminaProject>
    detail(projectId: string, source?: LuminaSource): Promise<LuminaProjectDetail>
    file(projectId: string, fileId: string, source?: LuminaSource): Promise<LuminaFileDetail>
    changelog(projectId: string, fileId: string, source?: LuminaSource): Promise<string>
    status(projectId: string, fileId: string, options: LuminaStatusOptions): Promise<LuminaFileStatus>
    /** Match 1–64 local bindings in input order, including duplicates. */
    installed(projects: readonly { source: LuminaSource, id: string }[], instanceId: string): Promise<(LuminaInstalledMod | null)[]>
    openLink(projectId: string, target: "project" | "wiki" | "changelog", options?: LuminaLinkOptions): void
    /** Up to 32 matching files. Use versions() when this returns too_large. */
    files(id: string, filters?: LuminaCompatibility): Promise<LuminaFile[]>
    versions(id: string, options?: LuminaFileOptions): Promise<LuminaFilePage>
    categories(type?: LuminaProjectType, source?: LuminaSource): Promise<string[]>
    /** Opens the native project page. Does not start a download. */
    open(id: string, kind?: LuminaProjectType, source?: LuminaSource): void
  }
  readonly ui: LuminaUI
  readonly event: LuminaEvent
  /** Call on each render. Requests accumulate for this render only and require the matching read permissions. */
  observe(...topics: LuminaTopic[]): void
  readonly requests: {
    last(): LuminaRequestResult | null
  }
  readonly form: Record<string, string>
  /** JSON object, 64 KiB. Discarded when the extension page closes. */
  state: Record<string, any>
  readonly locale: LuminaLocale
  readonly theme: "light" | "dark" | "oled"
  readonly app: {
    api: 1; version: string; preview: boolean
    readonly features: readonly string[]
    readonly page: LuminaPageRoute | "community"
  }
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
  readonly accounts: {
    list(): LuminaAccountSlot[]
    current(): LuminaAccountSlot | null
    /** User action only. Use add() for an account needing sign-in. */
    select(id: string): void
    /** Open the launcher's own account chooser. */
    add(): void
    /** Opens the wardrobe for this slot without selecting it. */
    wardrobe(id: string): void
  }
  readonly instances: {
    current(): LuminaInstance | null
    list(): LuminaInstance[]
    get(id: string): LuminaInstance | null
    /** Resolve a stable ID from list(). Throws no_instance if unavailable. */
    at(id: string): LuminaInstanceScope
    running(): LuminaInstance[]
    profile(): Promise<LuminaInstanceProfile>
    icons(): Promise<string[]>
    memory(): Promise<LuminaMemory>
    /** A fresh runtime ID from java.list(), or null for automatic selection. */
    setJava(id: string | null): void
    /** Use configure({maxMemoryMb}) for a fixed per-instance limit. */
    setMemoryMode(mode: "auto" | "inherit"): void
    /** User action only. Fields omitted from patch are preserved. */
    configure(patch: LuminaInstancePatch): void
    duplicate(name: string): void
    select(id: string): void
    /** Move before another instance, or pass null to move to the end. Requires a user action. */
    move(id: string, before: string | null): void
    /** Action only, with instances.read and instances.openFolder. No paths are returned. */
    openFolder(kind: LuminaInstanceFolder): void
  }
  readonly content: {
    /** For up to 1024 matches. Use page() if this returns too_large. */
    list(kind?: LuminaContentKind): Promise<LuminaContent[]>
    page(kind: LuminaContentKind, options?: LuminaContentOptions): Promise<LuminaContentPage>
  }
  readonly mods: {
    /** Up to 1024 rows with cached metadata. Use page() for larger lists. */
    list(): Promise<LuminaMod[]>
    page(options?: LuminaModPageOptions): Promise<LuminaModPage>
    /** Exact filename on localMod or modVersions only. Keep the .disabled suffix. */
    current(): string | null
    detail(name: string): Promise<LuminaLocalMod>
    /** Match one exact installed filename using the host. Defaults to Modrinth. No fingerprint is returned. */
    identify(name: string, source?: LuminaSource): void
    /** Compatible files for this installed project and the current instance. */
    versions(name: string, options?: LuminaModVersionOptions): Promise<LuminaFilePage>
    trashPage(options?: LuminaContentOptions): Promise<LuminaContentPage>
    open(name: string): void
    openVersions(name: string): void
    /** Show the exact installed file in its folder. No file path is returned. */
    reveal(name: string): void
    /** Changes require a user action. Unpin before switching versions. */
    setPinned(name: string, pinned: boolean): void
    update(name: string): void
    installVersion(name: string, fileId: string): void
    trash(name: string): void
    /** Use the exact name from trashPage(), which may include a collision suffix. */
    restore(name: string): void
    /** 1–64 exact filenames, up to 8192 UTF-8 bytes in one user action. */
    setEnabled(nameOrNames: string | readonly string[], enabled: boolean): void
  }
  readonly blueprints: { materials(): LuminaMaterial[] }
  readonly servers: { status(address: string): Promise<LuminaStatus> }
  readonly net: {
    get<T = any>(url: string): Promise<T>
    post<T = any>(url: string, body: LuminaJSON): Promise<T>
  }
  social(origin: string, session?: string): LuminaSocial
  /** Starting or controlling a game requires a user action. */
  readonly game: {
    launch(): void
    join(address: string): void
    state(): LuminaGameState | null
    worlds(): Promise<LuminaWorlds>
    playWorld(id: string): void
    cancelStart(): void
    stop(): void
  }
  readonly clipboard: { write(value: string): void }
  readonly files: { exportText(value: string): void }
  readonly native: {
    /** Open this host view from an explicit user action. Page assignments stay unchanged. */
    open(page: LuminaPageRoute): void
    /** Open a host-controlled dialog or management panel. Action only. */
    dialog(kind: LuminaDialog): void
  }
  readonly extensions: {
    open(id: "blueprints" | "wardrobe" | "terrain"): void
    /** Only official package names and installed flags. Requires extensions.read. */
    official(): LuminaOfficialExtension[]
  }
  navigate(target: LuminaRoute): void
  toast(message: string): void
}
type LuminaMain = (ctx: LuminaContext) => LuminaPage | Promise<LuminaPage>

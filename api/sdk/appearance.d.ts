/// <reference path="./motion.d.ts" />
// Lumina API 1 · MIT · Native launcher themes, enabled by the appearance permission.
interface LuminaBackground {
  /** package includes wallpaper.png. user uses only an image chosen in the launcher. */
  source: "package" | "user"
  /** Defaults to cover. */
  fit?: "cover" | "contain" | "fill"
  /** Horizontal and vertical crop anchors in 0–1. Both default to 0.5. */
  alignX?: number
  alignY?: number
  /** 1–3. Defaults to 1. */
  zoom?: number
}
/** Set at least one field. Missing fields inherit from the preceding style. */
interface LuminaMaterialStyle {
  kind?: "liquid" | "frosted" | "clear" | "solid"
  /** #RRGGBB or #RRGGBBAA. */
  tint?: string
  /** Blur radius, 0–32. */
  blur?: number
  /** Edge refraction strength, 0–2. */
  refraction?: number
  /** Width of the edge effect, 0–64. */
  range?: number
  /** Highlight strength, 0–1. */
  highlight?: number
  /** Shadow strength, 0–1. */
  shadow?: number
  /** Local text protection, 0–1. */
  protection?: number
  /** Allow host-driven lighting when motion is enabled. */
  follow?: boolean
  /** Corner radius, 0–64. Explicit scene layer radius takes precedence. */
  radius?: number
}
type LuminaPart = "titleBar" | "account" | "rail" | "instance" | "hero" | "version" | "button" | "primaryButton" | "divider" | "statusBar" | "panel" | "card" | "input"
type LuminaPartState = "normal" | "selected" | "focus" | "hover" | "pressed" | "disabled"
/** Matching states merge in LuminaPartState order. Later fields take precedence. */
type LuminaPartStates = Partial<Record<LuminaPartState, LuminaMaterialStyle>>
/** Optional contributes.pages routes. Requires ui.scene and explicit user activation. */
type LuminaPageRoute = "home" | "overview" | "instanceSettings" | "mods" | "modSearch" | "export" | "browse" | "settings" | "accounts" | "extensions" | "blueprints" | "wardrobe" | "terrain" | "contentDetail" | "createInstance" | "changeLoader" | "taskCenter" | "importModpack" | "localMod" | "modVersions"
type LuminaAppearancePage = LuminaPageRoute | "detail" | "tasks" | "community" | "create" | "import"
type LuminaPaletteToken = "bg" | "surface" | "elevated" | "inset" | "line" | "lineStrong" | "fg" | "fg2" | "fg3" | "fgMuted" | "accent" | "accentFg" | "accentHover" | "accentSoft" | "danger" | "warn" | "ok" | "overlay" | "focus" | "glow" | "shadowColor"
/** #RRGGBB or #RRGGBBAA. OLED inherits dark. */
type LuminaPalette = Partial<Record<"light" | "dark" | "oled", Partial<Record<LuminaPaletteToken, string>>>>
interface LuminaPageAppearance {
  material?: LuminaMaterialStyle
  parts?: Partial<Record<LuminaPart, LuminaPartStates>>
  palette?: LuminaPalette
}
/** Configure the native instance picker without changing pages. */
interface LuminaInstanceRail {
  expand?: "click" | "hover"
  collapse?: "outside" | "leave" | "pick"
  wheel?: "compact" | "auto" | "off"
  overlay?: "modal" | "floating"
}
/** self opens the extension tab. entry:<id> opens a declared tool in this package. Both require main.js. */
type LuminaBindingAction = Exclude<LuminaPageRoute, "contentDetail" | "localMod" | "modVersions"> | "self" | "default" | "tasks" | "create" | "import" | "toggleRail" | "manager" | `entry:${string}`
/** context and middle fire on button release. activate is a double primary click. */
interface LuminaBindings {
  account?: Partial<Record<"context" | "middle", LuminaBindingAction>>
  logo?: Partial<Record<"context" | "middle", LuminaBindingAction>>
  instance?: Partial<Record<"context" | "middle" | "activate", LuminaBindingAction>>
  launch?: Partial<Record<"context" | "middle", LuminaBindingAction>>
  version?: Partial<Record<"context" | "middle" | "activate", LuminaBindingAction>>
  statusBar?: Partial<Record<"context" | "middle", LuminaBindingAction>>
}
/** Stable targets for optional edits to the host layout. */
type LuminaLayoutTarget =
  "title.logo" | "title.home" | "title.browse" | "title.settings" | "title.blueprints" |
  "title.terrain" | "title.extensions" | "title.community" | "title.account" | "title.minimize" |
  "status.info" | "status.version" | "status.tasks" | "rail.create" | "rail.toggle" |
  "rail" | "home.hero" | "home.current" | "home.version" | "home.identity" |
  "home.icon" | "home.name" | "home.played" | "home.message" | "home.edit" |
  "home.launch" | "home.camera" | "home.divider" | "home.overview" | "home.mods" |
  "home.folder" | "home.shaderpacks" | "home.resourcepacks" | "home.emptyIcon" | "home.emptyTitle" |
  "home.emptyDescription" | "home.import" | "home.create" | "account.manage" | "instance.folder" |
  "instance.mods" | "instance.duplicate" | "instance.remove" | "mods.heading" | "mods.loader" |
  "mods.refresh" | "mods.search" | "mods.folder" | "mods.browse" | "mods.selectAll" |
  "mods.sort" | "mods.filters" | "settings.subtitle" | "settings.saved" | "settings.resetWindow" |
  "settings.diagnostics" | "settings.probe" | "settings.report" | "settings.javaDownload" | "settings.javaImport" |
  "settings.javaRemove"
type LuminaLayoutTool = "*" | `entry:${string}` |
  "page:home" | "page:browse" | "page:settings" | "page:accounts" |
  "page:extensions" | "page:blueprints" | "page:wardrobe" | "page:terrain" |
  "page:overview" | "page:instanceSettings" | "page:mods" | "page:modSearch" |
  "page:export" | "page:createInstance" | "page:changeLoader" | "page:taskCenter" |
  "page:importModpack"
interface LuminaLayoutRows {
  "home.tools"?: ReadonlyArray<LuminaLayoutTool | "home.overview" | "home.mods" | "home.folder" | "home.shaderpacks" | "home.resourcepacks">
  "home.empty"?: ReadonlyArray<LuminaLayoutTool | "home.import" | "home.create">
  "instance.menu"?: ReadonlyArray<LuminaLayoutTool | "instance.folder" | "instance.mods" | "instance.duplicate" | "instance.remove">
  "account.menu"?: ReadonlyArray<LuminaLayoutTool | "account.manage">
  "mods.tools"?: ReadonlyArray<LuminaLayoutTool | "mods.folder" | "mods.browse" | "mods.selectAll" | "mods.sort">
  "title.tabs"?: ReadonlyArray<LuminaLayoutTool | "title.browse" | "title.settings" | "title.blueprints" | "title.terrain" | "title.community">
  "settings.tools"?: ReadonlyArray<LuminaLayoutTool>
}
interface LuminaNativeLayout {
  hide?: readonly LuminaLayoutTarget[]
  /** Up to twelve distinct items per group. * expands remaining defaults in place. */
  rows?: LuminaLayoutRows
}
/** At least one option is required when contributes is present. */
interface LuminaContributes {
  /** Show the main.js tab. Defaults off when pages, bindings, layout or entries are declared. */
  tab?: boolean
  /** 1–8 distinct tools. Each title is shared or supplied in all three languages. Requires main.js. */
  entries?: ReadonlyArray<{ id: string, title: string | Record<"zh-CN" | "zh-TW" | "en", string> }>
  /** Use the entire window and supply a native frame for every scene. */
  window?: "custom"
  /** Routes selected by the user. Requires ui.scene and main.js. */
  pages?: readonly LuminaPageRoute[]
  /** User-activated host shortcuts. No appearance permission needed. */
  bindings?: LuminaBindings
  /** Activate native layout edits separately from appearance and shortcuts. */
  layout?: LuminaNativeLayout
}
interface LuminaAppearance {
  /** Provide both accent colors together, in #RRGGBB. */
  accentLight?: string
  accentDark?: string
  /** Integer, 0–20. */
  radius?: number
  /** 0–2. */
  motionScale?: number
  railSide?: "left" | "right"
  homeAlign?: "left" | "center" | "right"
  background?: LuminaBackground
  material?: LuminaMaterialStyle
  parts?: Partial<Record<LuminaPart, LuminaPartStates>>
  palette?: LuminaPalette
  /** Native style overrides. Page replacements use contributes.pages. */
  pages?: Partial<Record<LuminaAppearancePage, LuminaPageAppearance>>
  /** Host-sampled animation over the wallpaper. Requires background. */
  motion?: LuminaMotion
  instanceRail?: LuminaInstanceRail
}

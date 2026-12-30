/// <reference path="./appearance.d.ts" />
// Lumina API 1 · MIT · self-contained native scenes. Requires the ui.scene permission.
interface LuminaPose {
  /** Displacement in scene coordinates. Defaults to 0. */
  dx?: number
  dy?: number
  /** 0.01–3 around the center of a layer. Defaults to 1. */
  scale?: number
  /** 0–1. Defaults to 1. */
  opacity?: number
  /** Clockwise degrees about the center, from −3600 to 3600. Shapes and images only. */
  angle?: number
}
interface LuminaFrame extends Required<LuminaPose> {
  /** Absolute milliseconds 0–10000. Each timestamp must exceed the previous one. */
  at: number
}
type LuminaEasing = "linear" | "in" | "out" | "inOut" | ((t: number) => number)
interface LuminaSampling {
  /** Start offset in milliseconds. */
  delay?: number
  /** Number of intervals, producing steps + 1 frames. Maximum 63. */
  steps?: number
  easing?: LuminaEasing
}
interface LuminaLayerStyle {
  /** #RRGGBB or #RRGGBBAA, with alpha last. */
  fill?: string
  radius?: number
  stroke?: string
  border?: number
  color?: string
  size?: number
  weight?: number
  align?: "left" | "center" | "right"
  /** Up to 64 frames per layer, 768 per scene. */
  frames?: readonly LuminaFrame[]
}
type LuminaGestureTrigger = "click" | "double" | "context" | "wheel" | "drag" | "key"
/** Zone gestures may update the view and state. They do not grant action privileges. */
interface LuminaGesture {
  type: "gesture"
  id: string
  trigger: LuminaGestureTrigger
  /** Local position in 0–1, with the origin at the top left. */
  x: number
  y: number
  /** Drag distance in −1 to 1 or wheel direction −1, 0, 1. */
  dx: number
  dy: number
  key: "" | "Enter" | "Space" | "ArrowLeft" | "ArrowRight" | "ArrowUp" | "ArrowDown"
  value?: undefined
}
type LuminaCollectionChange = "select" | "reorder" | "activate" | "context"
/** One committed interaction. Even activation never grants an action privilege. */
interface LuminaCollectionEvent {
  readonly type: "collection"
  readonly id: string
  readonly change: LuminaCollectionChange
  /** Source row ID. Empty for a selection starting on blank space or Ctrl+A. */
  readonly item: string
  /** Enabled row IDs in this collection. Reordering preserves the selection. */
  readonly selected: readonly string[]
  /** All displayed IDs in the new order on reorder, otherwise empty. */
  readonly order: readonly string[]
  readonly value?: undefined
}
/** Sent after user scrolling settles. It can update state without granting action privileges. */
interface LuminaScrollEvent {
  readonly type: "scroll"
  readonly id: string
  /** Offsets and limits use the scene's coordinate system. */
  readonly x: number
  readonly y: number
  readonly maxX: number
  readonly maxY: number
  readonly value?: undefined
}
interface LuminaCollectionItem {
  /** Unique stable ID, 1–96 characters. Internal spaces and slashes are allowed. */
  id: string
  /** Nonempty, single line, up to 160 characters. */
  label: string
  /** Up to 160 characters. */
  detail?: string
  /** Up to 32 characters. */
  badge?: string
  /** Excluded from selection and dragging. */
  disabled?: boolean
  accent?: string
}
interface LuminaCollectionOptions extends Omit<LuminaLayerStyle, "align"> {
  x: number
  y: number
  width: number
  height: number
  enabled?: boolean
  /** 28–128. Default 48. */
  rowHeight?: number
  /** 1–8. Default 1. */
  columns?: number
  /** 0–24. Default 4. */
  gap?: number
  /** Default multiple. */
  selection?: "none" | "single" | "multiple"
  /** Unique enabled IDs. Pass the updated selection on every redraw. */
  selected?: readonly string[]
  /** Enable the native reorder grip. Default false. */
  reorder?: boolean
  /** 0–500 milliseconds. Default 160. Respects reduced motion. */
  duration?: number
}
interface LuminaCollectionData extends Readonly<Required<Pick<LuminaCollectionOptions,
  "rowHeight" | "columns" | "gap" | "selection" | "selected" | "reorder" | "duration">>> {
  readonly items: readonly Readonly<LuminaCollectionItem>[]
}
/** Camera keeps its native action. The other roles can use contributes.bindings. */
type LuminaPartTarget = keyof LuminaBindings | "camera"
type LuminaPartContent = "auto" | "icon" | "label" | "custom"
/** Visual overrides for a native control. Its actions stay in the launcher. */
interface LuminaPartOptions {
  /** Defaults to auto. For custom, draw the content separately and supply alt. */
  content?: LuminaPartContent
  alt?: string
  /** Set false for display only. */
  enabled?: boolean
  color?: string
  size?: number
  weight?: number
  radius?: number
  border?: number
  stroke?: string
  fill?: string
  backdrop?: LuminaMaterialStyle
  frames?: readonly LuminaFrame[]
}
/** Resolved panel geometry. Positioning and delays run in the host. */
interface LuminaPopover {
  width: number
  height: number
  trigger: "hover" | "click" | "context"
  placement: "auto" | "top" | "bottom" | "left" | "right" | "inline"
  gap: number
  openDelay: number
  closeDelay: number
}
interface LuminaPopoverOptions {
  /** Accessible label for the transparent anchor. */
  alt: string
  /** Panel width 24–1024, no larger than the scene. */
  width: number
  /** Panel height 20–800, no larger than the scene. */
  height: number
  /** 1–32 layers in local coordinates. No rails, popovers or scroll regions. */
  layers: LuminaLayers
  trigger?: "hover" | "click" | "context"
  placement?: "auto" | "top" | "bottom" | "left" | "right" | "inline"
  /** Spacing in scene units, 0–24. Defaults to 6. */
  gap?: number
  /** Hover delay in milliseconds, 0–1500. Defaults to 160. */
  openDelay?: number
  /** Hover delay in milliseconds, 0–2000. Defaults to 240. */
  closeDelay?: number
  fill?: string
  stroke?: string
  border?: number
  radius?: number
}
/** Resolved geometry. The host tracks the current offset separately. */
interface LuminaScroll {
  contentWidth: number
  contentHeight: number
  startX: number
  startY: number
  notify: boolean
}
interface LuminaScrollOptions {
  /** 1–128 direct layers in local coordinates. No rails, popovers or nested scroll regions. */
  layers: LuminaLayers
  /** Viewport height through 16384. */
  contentHeight: number
  /** Viewport width through 8192. Defaults to viewport width. */
  contentWidth?: number
  /** Initial offset. Set a different value to reposition this axis on a later render. */
  startX?: number
  startY?: number
  /** Accessible name, up to 200 characters on one line. */
  alt?: string
  /** Request one scroll event after user input settles. Defaults to false. */
  notify?: boolean
}
interface LuminaLayer extends Required<LuminaLayerStyle> {
  kind: "box" | "text" | "document" | "button" | "input" | "toggle" | "slider" | "image" | "art" | "path" | "instanceIcon" | "minecraftIcon" | "account" | "accountSlot" | "zone" | "part" | "popover" | "scroll" | "collection"
  collection?: LuminaCollectionData
  popover?: LuminaPopover
  scroll?: LuminaScroll
  owner?: string
  part?: LuminaPartTarget | "rail"
  content?: LuminaPartContent | "name" | "avatar" | "full"
  triggers?: LuminaGestureTrigger[]
  /** Host material over earlier layers. Shared by up to 24 boxes, buttons and native controls. */
  backdrop?: LuminaMaterialStyle
  fit?: "contain" | "cover" | "fill"
  alt?: string
  position?: number
  steps?: number
  value?: string
  checked?: boolean
  x: number
  y: number
  width: number
  height: number
  text: string
  id: string
  enabled: boolean
}
type LuminaLayers = LuminaLayer | readonly LuminaLayers[] | null | false | undefined
type LuminaWindowRole = "close" | "minimize" | "move"
type LuminaWindowGlyph = "system" | "dot" | "none"
interface LuminaWindowControlOptions {
  /** 0–128 logical pixels. */
  radius?: number
  fill?: string
  color?: string
  hover?: string
  pressed?: string
  /** Use none to draw your own artwork under a native hit area. */
  glyph?: LuminaWindowGlyph
}
interface LuminaWindowControl extends Required<LuminaWindowControlOptions> {
  role: LuminaWindowRole
  x: number
  y: number
  width: number
  height: number
}
interface LuminaSceneOptions {
  /** Defaults to the localized extension name. */
  title?: string
  /** 320–1920 logical pixels. Default 900. */
  width?: number
  /** 200–1200 logical pixels. Default 540. */
  height?: number
  /** Opaque #RRGGBB outside and below the artwork. Default #F6F5F1. */
  background?: string
  /** Show the active native wallpaper with background as its fallback.
   * The image, file location and availability stay private. Default false. */
  wallpaper?: boolean
  /** Change the key to replay the animation. Default main. */
  play?: string
  /** Required only with contributes.window = "custom". Provide 2–8 non-overlapping
   * controls inside the canvas, one close, at least one move and optionally one minimize. */
  frame?: readonly LuminaWindowControl[]
}
interface LuminaSceneData extends Required<Omit<LuminaSceneOptions, "frame">> {
  layers: LuminaLayer[]
  frame?: LuminaWindowControl[]
}
type LuminaPoint = readonly [number, number]
type LuminaPathStep = readonly ["M" | "L", number, number] | readonly ["Q", number, number, number, number] |
  readonly ["C", number, number, number, number, number, number] | readonly ["Z"]
type LuminaPathStyle = Pick<LuminaLayerStyle, "fill" | "stroke" | "border" | "frames">
interface LuminaMeterStyle { track?: string; color?: string }
interface LuminaScene {
  /** Host-only hit area. Buttons are 24–128 on both axes. A move area is
   * transparent and needs at least 48 × 16. These controls never call JavaScript. */
  windowControl(role: LuminaWindowRole, x: number, y: number, width: number, height: number,
    options?: LuminaWindowControlOptions): LuminaWindowControl
  box(x: number, y: number, width: number, height: number, style?: LuminaLayerStyle & { backdrop?: LuminaMaterialStyle }): LuminaLayer
  /** Circle coordinates represent the center. */
  circle(cx: number, cy: number, radius: number, style?: Omit<LuminaLayerStyle, "radius">): LuminaLayer
  text(value: string | number, x: number, y: number, width: number, height: number, style?: LuminaLayerStyle): LuminaLayer
  /** Selectable, scrollable plain text with a stable ID. Up to 32768 UTF-8 bytes,
   * 8 documents per scene, size 9–48 (default 16). No callbacks or transforms. */
  document(id: string, body: string, x: number, y: number, width: number, height: number,
    options?: Pick<LuminaLayerStyle, "size" | "color" | "fill" | "radius" | "align">): LuminaLayer
  button(id: string, label: string | number, x: number, y: number, width: number, height: number,
    style?: LuminaLayerStyle & { enabled?: boolean; backdrop?: LuminaMaterialStyle }): LuminaLayer
  /** Defaults to ctx.form[id]. Enter dispatches an action, text is not sent on each keystroke. */
  input(id: string, placeholder: string, x: number, y: number, width: number, height: number,
    style?: LuminaLayerStyle & { enabled?: boolean; value?: string }): LuminaLayer
  /** The new boolean arrives in ctx.event.value. Use stroke for the active color. */
  toggle(id: string, label: string, checked: boolean, x: number, y: number, width: number, height: number,
    style?: LuminaLayerStyle & { enabled?: boolean }): LuminaLayer
  /** Value is 0–1. The next number arrives in ctx.event.value on release or keyboard adjustment. */
  slider(id: string, label: string, value: number, x: number, y: number, width: number, height: number,
    style?: Pick<LuminaLayerStyle, "color" | "stroke" | "frames"> & { enabled?: boolean; steps?: number }): LuminaLayer
  /** Use the filename without .png from your own assets/ folder. */
  image(name: string, x: number, y: number, width: number, height: number,
    style?: { fit?: "contain" | "cover" | "fill"; alt?: string; frames?: readonly LuminaFrame[] }): LuminaLayer
  /** Requires catalog.read. Pass a non-null project icon or gallery art handle.
   * The host resolves up to 32 distinct handles per scene. Defaults to contain. */
  art(handle: string, x: number, y: number, width: number, height: number,
    options?: { fit?: "contain" | "cover" | "fill"; alt?: string; frames?: readonly LuminaFrame[] }): LuminaLayer
  /** Use an ID from ctx.instances.list(). Requires instances.read. No rotation. */
  instanceIcon(instanceId: string, x: number, y: number, width: number, height: number,
    style?: { alt?: string; frames?: readonly LuminaFrame[] }): LuminaLayer
  /** Draw a built-in Minecraft icon by key. No file or instance access. */
  minecraftIcon(key: string, x: number, y: number, width: number, height: number,
    options?: { alt?: string }): LuminaLayer
  /** The host draws the selected slot. No name or image bytes enter the script. */
  accountSlot(id: string, display: "name" | "avatar" | "full", x: number, y: number, width: number, height: number,
    options?: Pick<LuminaLayerStyle, "color" | "size" | "align" | "weight"> & { alt?: string }): LuminaLayer
  /** Native account menu and shortcuts by default. No account data enters the script. */
  account(x: number, y: number, width: number, height: number,
    options?: LuminaPartOptions): LuminaLayer
  /** Requires instances.read and instances.select. Use an ID from ctx.instances.list(). */
  part(target: "instance", x: number, y: number, width: number, height: number,
    options: LuminaPartOptions & { instanceId: string }): LuminaLayer
  /** No script callback. version requires instances.read. camera also requires instances.openFolder.
   * launch requires game.launch and a real user action. */
  part(target: Exclude<LuminaPartTarget, "instance">, x: number, y: number, width: number, height: number,
    options?: LuminaPartOptions): LuminaLayer
  /** One native rail per scene. Requires instances.read and instances.select.
   * Minimum height 160. Native widths are 52 collapsed and 264 expanded. */
  rail(x: number, y: number, height: number): LuminaLayer
  /** Native list or grid with 1–2048 rows. Up to 8 collections and 4096 rows
   * per scene, within 512 KiB total event output. No rotation or backdrop. */
  collection(id: string, items: readonly LuminaCollectionItem[], options: LuminaCollectionOptions):
    LuminaLayer & { kind: "collection"; collection: LuminaCollectionData }
  /** Replace visible selections while keeping hidden selections. */
  mergeSelection(masterSelected: readonly string[], visibleIds: readonly string[], selected: readonly string[]): string[]
  /** Only the IDs in order exchange slots. Hidden rows keep their positions. */
  mergeOrder(masterIds: readonly string[], order: readonly string[]): string[]
  /** Draw the anchor label separately. Opening it never grants a script action.
   * Returns the anchor followed by its children. Maximum 12 panels per scene. */
  popover(id: string, x: number, y: number, width: number, height: number, options: LuminaPopoverOptions): LuminaLayer[]
  /** Up to 8 native scroll regions per scene. Returns a viewport followed by its children.
   * The viewport must be at least 24 × 20 and no larger than the scene. Use a stable ID to retain offsets. */
  scroll(id: string, x: number, y: number, width: number, height: number, options: LuminaScrollOptions): LuminaLayer[]
  /** Transparent hit area. Draw content separately. Pick click or double, never both. Maximum 32 per scene. */
  zone(id: string, x: number, y: number, width: number, height: number,
    options: { triggers: readonly LuminaGestureTrigger[]; alt: string; enabled?: boolean; frames?: readonly LuminaFrame[] }): LuminaLayer
  /** Coordinates inside the box. Up to 192 commands per path and 2048 per scene. */
  path(commands: readonly LuminaPathStep[], x: number, y: number, width: number, height: number,
    style?: LuminaPathStyle): LuminaLayer
  line(x1: number, y1: number, x2: number, y2: number, style?: LuminaPathStyle): LuminaLayer
  polyline(points: readonly LuminaPoint[], style?: LuminaPathStyle): LuminaLayer
  polygon(points: readonly LuminaPoint[], style?: LuminaPathStyle): LuminaLayer
  ellipse(cx: number, cy: number, rx: number, ry: number, style?: LuminaPathStyle): LuminaLayer
  star(cx: number, cy: number, outer: number, inner: number, points?: number, style?: LuminaPathStyle): LuminaLayer
  /** Clockwise degrees from the positive X axis. Negative sweep reverses direction. */
  arc(cx: number, cy: number, radius: number, start: number, sweep: number, style?: LuminaPathStyle): LuminaLayer
  ring(value: number, cx: number, cy: number, radius: number, style?: LuminaMeterStyle & {border?: number}): LuminaLayer[]
  progress(value: number, x: number, y: number, width: number, height: number, style?: LuminaMeterStyle & {radius?: number}): LuminaLayer[]
  sparkline(values: readonly number[], x: number, y: number, width: number, height: number, style?: LuminaPathStyle): LuminaLayer
  frame(at: number, pose?: LuminaPose): LuminaFrame
  /** Translate layers without mutating the originals. Children retain their container-local coordinates. */
  group(x: number, y: number, layers: LuminaLayers): LuminaLayer[]
  /** Apply the same frame track independently to each layer. Replaces existing tracks. */
  animate(layers: LuminaLayers, frames: readonly LuminaFrame[]): LuminaLayer[]
  delay(layers: LuminaLayers, ms: number): LuminaLayer[]
  /** Delay each top-level group by start + index × gap ms. Empty groups are skipped. */
  stagger(groups: readonly LuminaLayers[], gap: number, start?: number): LuminaLayer[]
  /** Sample once in JavaScript. The host interpolates the resulting frames during playback. */
  sample(duration: number, draw: (t: number) => LuminaPose, options?: LuminaSampling): LuminaFrame[]
  /** Default duration 360 ms, easing out. */
  tween(from: LuminaPose, to: LuminaPose, options?: LuminaSampling & { duration?: number }): LuminaFrame[]
  /** Join relative tracks. The final pose of one must equal the initial pose of the next. */
  sequence(...tracks: (readonly LuminaFrame[])[]): LuminaFrame[]
  /** Rotate shapes and images about their own centers, including their existing frames. */
  rotate(layers: LuminaLayers, degrees: number): LuminaLayer[]
  reverse(frames: readonly LuminaFrame[]): LuminaFrame[]
  /** Tracks start at 0. Return to the starting pose, or choose alternate to play backwards on even passes. */
  repeat(frames: readonly LuminaFrame[], count: number, alternate?: boolean): LuminaFrame[]
  /** Start at 0 and scale all intervals to the new duration. */
  retime(frames: readonly LuminaFrame[], duration: number): LuminaFrame[]
  at(frames: readonly LuminaFrame[], ms: number): Required<LuminaPose>
}
declare const scene: LuminaScene
interface LuminaAsset { name: string; width: number; height: number }
interface LuminaContext {
  readonly assets: {
    list(): LuminaAsset[]
    has(name: string): boolean
    get(name: string): LuminaAsset | null
  }
  readonly scene?: LuminaScene
}
interface LuminaUI {
  /** Centered uniform scaling. Back-to-front order. Between 1 and 192 native layers. */
  scene(layers: LuminaLayers, options?: LuminaSceneOptions): LuminaPage & { readonly scene: LuminaSceneData }
}

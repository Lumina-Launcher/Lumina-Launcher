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
interface LuminaLayer extends Required<LuminaLayerStyle> {
  kind: "box" | "text" | "button" | "input" | "toggle" | "slider" | "image" | "path"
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
interface LuminaSceneOptions {
  /** Defaults to the localized extension name. */
  title?: string
  /** 320–1920 logical pixels. Default 900. */
  width?: number
  /** 200–1200 logical pixels. Default 540. */
  height?: number
  /** Opaque #RRGGBB outside and below the artwork. Default #F6F5F1. */
  background?: string
  /** Change the key to replay the animation. Default main. */
  play?: string
}
interface LuminaSceneData extends Required<LuminaSceneOptions> {
  layers: LuminaLayer[]
}
type LuminaPoint = readonly [number, number]
type LuminaPathStep = readonly ["M" | "L", number, number] | readonly ["Q", number, number, number, number] |
  readonly ["C", number, number, number, number, number, number] | readonly ["Z"]
type LuminaPathStyle = Pick<LuminaLayerStyle, "fill" | "stroke" | "border" | "frames">
interface LuminaMeterStyle { track?: string; color?: string }
interface LuminaScene {
  box(x: number, y: number, width: number, height: number, style?: LuminaLayerStyle): LuminaLayer
  /** Circle coordinates represent the center. */
  circle(cx: number, cy: number, radius: number, style?: Omit<LuminaLayerStyle, "radius">): LuminaLayer
  text(value: string | number, x: number, y: number, width: number, height: number, style?: LuminaLayerStyle): LuminaLayer
  button(id: string, label: string | number, x: number, y: number, width: number, height: number,
    style?: LuminaLayerStyle & { enabled?: boolean }): LuminaLayer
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
  /** Translate nested layers without mutating the originals. */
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

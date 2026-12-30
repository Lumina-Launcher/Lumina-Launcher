/// <reference path="./appearance.d.ts" />
/// <reference path="./motion.d.ts" />
// Lumina · MIT · Development tools only. Import these helpers from motion.mjs.
export interface MotionOptions {
  lang?: string
  /** Supply decoded PNG dimensions to verify asset references and cell divisibility. */
  assets?: Readonly<Record<string, { width: number, height: number }>>
}

export interface MotionBudget {
  assets: string[]
  /** Grid vertices plus sprite instances. */
  vertices: number
  /** Sum of (distinct nodes + 1) × sample count per layer. */
  work: number
  sprites: number
  /** Sum of normalized rectangles, counting overlaps. */
  area: number
  /** Sum of sprite count × unscaled local sprite area. */
  coverage: number
}

export type MotionBuiltin = "$t" | "$time" | "$u" | "$v" | "$index" | "$count" | "$seed" | "$pointerX" | "$pointerY" | "$hover"
type Unary = "sin" | "cos" | "abs" | "floor" | "fract" | "sqrt"
type Binary = "add" | "sub" | "mul" | "div" | "min" | "max" | "pow" | "atan2" | "noise"
type Ternary = "mix" | "clamp" | "smoothstep"
export type MotionGraph = {
  readonly [K in MotionBuiltin as K extends `$${infer Name}` ? Name : never]: K
} & Readonly<Record<Unary, (a: LuminaMotionInput) => string>>
  & Readonly<Record<Binary, (a: LuminaMotionInput, b: LuminaMotionInput) => string>>
  & Readonly<Record<Ternary, (a: LuminaMotionInput, b: LuminaMotionInput, c: LuminaMotionInput) => string>>
  & { curve(value: LuminaMotionInput, keys: readonly (readonly [number, number])[], ease?: "linear" | "smooth" | "hold"): string }

export interface MotionPoint {
  u?: number
  v?: number
  index?: number
  pointerX?: number
  pointerY?: number
}

type Patch = { opacity: number, red: number, green: number, blue: number }
export type MeshSample = Patch & { dx: number, dy: number }
export type SpriteSample = Patch & { x: number, y: number, angle: number, tile: number, scale: number }
type LayerSampler<L extends LuminaMotionLayer> = L extends LuminaMotionLayer ? {
  readonly id: L["id"]
  readonly kind: L["kind"]
  readonly sources: readonly MotionBuiltin[]
  sample(ms: number, point?: MotionPoint): L["kind"] extends "mesh" ? MeshSample : SpriteSample
} : never
type ForId<L extends LuminaMotionLayer, Id extends string> = L extends LuminaMotionLayer ? Id extends L["id"] ? L : never : never
export interface CompiledMotion<L extends LuminaMotionLayer = LuminaMotionLayer> {
  readonly budget: MotionBudget
  readonly layers: readonly LayerSampler<L>[]
  /** Sample the mathematical pose. Frame-rate scheduling belongs to the player. */
  sample<Id extends L["id"]>(id: Id, ms: number, point?: MotionPoint): ReturnType<LayerSampler<ForId<L, Id>>["sample"]>
}

export function validateMotion(motion: unknown, options?: MotionOptions): MotionBudget
export function buildMotion<const L extends readonly LuminaMotionLayer[]>(
  describe: (graph: MotionGraph) => L, options?: MotionOptions
): { nodes?: readonly LuminaMotionNode[], layers: L }
export function compileMotion<const M extends LuminaMotion>(motion: M, options?: MotionOptions): CompiledMotion<M["layers"][number]>

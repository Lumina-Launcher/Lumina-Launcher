// Lumina · MIT · Packed animation data. The host evaluates these values without extension scripts.
/** A finite number, a built-in input such as $t, or an earlier node ID. */
type LuminaMotionInput = number | string
/** Only curve accepts key pairs. Positions are strictly increasing. */
type LuminaMotionNode = { id: string } & (
  | { op: "sin" | "cos" | "abs" | "floor" | "fract" | "sqrt", args: readonly [LuminaMotionInput] }
  | { op: "add" | "sub" | "mul" | "div" | "min" | "max" | "pow" | "atan2" | "noise",
      args: readonly [LuminaMotionInput, LuminaMotionInput] }
  | { op: "mix" | "clamp" | "smoothstep", args: readonly [LuminaMotionInput, LuminaMotionInput, LuminaMotionInput] }
  | { op: "curve", args: readonly [LuminaMotionInput], keys: readonly (readonly [number, number])[],
      ease?: "linear" | "smooth" | "hold" }
)
/** A bounded patch in wallpaper coordinates. Layers composite in array order. */
type LuminaMotionLayer = {
  id: string
  /** [left, top, width, height] inside the wallpaper, normalized to 0–1. */
  rect: readonly [number, number, number, number]
  /** 200–600000 ms per forward traversal. */
  durationMs: number
  /** Target 1–60. Defaults to 24. */
  fps?: number
  play?: "loop" | "once" | "pingPong"
  /** Hold the initial pose for 0–600000 ms. */
  delayMs?: number
  pages?: readonly LuminaPageRoute[]
  /** File key under assets/. Only the alpha channel is read. */
  mask?: string
  /** Edge fade width in local coordinates, 0–0.5. */
  feather?: number
} & (
  | {
      kind: "mesh"
      /** @wallpaper selects the underlying patch. Other keys select a PNG from assets/. */
      source: string
      /** [columns, rows] in 1–64. Defaults to [16,10]. */
      grid?: readonly [number, number]
      edge?: "clamp" | "wrap"
      /** Positive dx/dy sample to the right/down, in local fractions. */
      channels: Partial<Record<"dx" | "dy" | "opacity" | "red" | "green" | "blue", LuminaMotionInput>>
    }
  | {
      kind: "sprites"
      /** PNG key from assets/. */
      source: string
      count?: number
      /** Unscaled size as fractions of this layer. */
      size: readonly [number, number]
      /** [columns, rows] dividing the PNG exactly, up to 256 tiles. */
      sheet?: readonly [number, number]
      /** Local center x/y, clockwise angle in radians, zero-based tile index. */
      channels: Partial<Record<"x" | "y" | "scale" | "angle" | "tile" | "opacity" | "red" | "green" | "blue", LuminaMotionInput>>
    }
)
interface LuminaMotion {
  /** Topologically ordered. Shared expressions count once per vertex or sprite in each consuming layer. */
  nodes?: readonly LuminaMotionNode[]
  /** 1–16 patches. The background itself stays still. */
  layers: readonly LuminaMotionLayer[]
}

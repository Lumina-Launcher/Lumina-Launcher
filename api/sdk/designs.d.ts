// Lumina API 1 · MIT · full-page UI. Requires ui.webview2 and a project style.css.
interface LuminaMarkup {
  /** Opaque fragment. Construct one with html as a tag or one of its helpers. */
  readonly __luminaMarkup: unique symbol
}
type LuminaChildren = LuminaMarkup | string | number | boolean | null | undefined | readonly LuminaChildren[]
type LuminaIcon = "home" | "settings" | "plus" | "minus" | "check" | "close" | "refresh" |
  "play" | "pause" | "search" | "server" | "users" | "chat" | "star" | "arrow" | "download" |
  "upload" | "folder" | "box" | "heart" | "sun" | "moon" | "menu" | "trash" | "bell"
interface LuminaScreen {
  readonly title: string
  readonly html: string
  readonly actions: string[]
  readonly inputs: string[]
}
interface LuminaScreenOptions {
  /** Defaults to the extension name in the current language. */
  title?: string
  /** Change this key to start a new page at the top. Defaults to main. */
  page?: string
  /** Appended to the outer .lm-screen element. */
  className?: string
  motion?: "none" | "fade" | "rise" | "slide"
}
interface LuminaDesignButton {
  variant?: "primary" | "secondary" | "danger" | "quiet"
  /** Delivered as a string in ctx.event.value. */
  value?: string | number
  disabled?: boolean
  className?: string
  title?: string
}
interface LuminaDesignField {
  /** Event id. If omitted the field name is also the action id. */
  action?: string
  disabled?: boolean
  className?: string
  /** Accessible name. For a visible caption wrap this control in html.field. */
  label?: string
}
interface LuminaDesignBounds {
  min?: number
  max?: number
  step?: number
}
interface LuminaDesignInput extends LuminaDesignField, LuminaDesignBounds {
  type?: "text" | "search" | "number" | "tel"
  value?: string | number
  placeholder?: string
}
interface LuminaDesignOption { value: string | number; label: string | number; disabled?: boolean }
interface LuminaDesignTab { id: string; label: LuminaChildren; disabled?: boolean }
interface LuminaHTML {
  /** Dynamic text and quoted attributes are escaped. Nest helpers, fragments or arrays as content. */
  (strings: TemplateStringsArray, ...values: LuminaChildren[]): LuminaMarkup

  stack(items: LuminaChildren, className?: string): LuminaMarkup
  row(items: LuminaChildren, className?: string): LuminaMarkup
  grid(items: LuminaChildren, columns?: 1 | 2 | 3 | 4 | 5 | 6, className?: string): LuminaMarkup
  split(sidebar: LuminaChildren, body: LuminaChildren, className?: string): LuminaMarkup
  card(content: LuminaChildren, className?: string): LuminaMarkup
  header(title: LuminaChildren, subtitle?: LuminaChildren, actions?: LuminaChildren): LuminaMarkup
  section(title: LuminaChildren, body: LuminaChildren, className?: string): LuminaMarkup
  tabs(items: readonly LuminaDesignTab[], activeId: string): LuminaMarkup
  details(summary: LuminaChildren, body: LuminaChildren, open?: boolean): LuminaMarkup
  list(items: readonly LuminaChildren[], ordered?: boolean): LuminaMarkup
  table(headers: readonly LuminaChildren[], rows: readonly (readonly LuminaChildren[])[]): LuminaMarkup

  metric(label: LuminaChildren, value: LuminaChildren, hint?: LuminaChildren): LuminaMarkup
  badge(label: LuminaChildren, tone?: LuminaTone): LuminaMarkup
  callout(title: LuminaChildren, body: LuminaChildren, tone?: LuminaTone): LuminaMarkup
  /** A fraction in [0, 1]. */
  progress(label: LuminaChildren, fraction: number): LuminaMarkup
  code(text: string | number): LuminaMarkup
  kbd(text: string | number): LuminaMarkup
  divider(): LuminaMarkup

  button(id: string, label: LuminaChildren, options?: LuminaDesignButton): LuminaMarkup
  field(label: LuminaChildren, control: LuminaMarkup, hint?: LuminaChildren): LuminaMarkup
  group(legend: LuminaChildren, body: LuminaChildren): LuminaMarkup
  input(name: string, options?: LuminaDesignInput): LuminaMarkup
  textarea(name: string, options?: LuminaDesignField & { rows?: number; placeholder?: string; value?: string }): LuminaMarkup
  select(name: string, items: readonly LuminaDesignOption[], options?: LuminaDesignField & { value?: string | number }): LuminaMarkup
  checkbox(name: string, label: LuminaChildren, checked?: boolean, options?: LuminaDesignField): LuminaMarkup
  range(name: string, value: number, options?: LuminaDesignField & LuminaDesignBounds): LuminaMarkup

  /** A PNG, JPEG or WebP data URL. Limit the base64 portion to 96 KiB. */
  image(src: string, alt: string, className?: string): LuminaMarkup
  avatar(name: string, src?: string): LuminaMarkup
  figure(media: LuminaChildren, caption: LuminaChildren): LuminaMarkup
  icon(name: LuminaIcon, size?: number): LuminaMarkup
  svg(viewBox: string, content: LuminaChildren, label?: string): LuminaMarkup
  path(d: string, color?: string): LuminaMarkup
  /** 1–256 finite values. */
  sparkline(values: readonly number[], label?: string): LuminaMarkup
  bars(values: readonly number[], label?: string): LuminaMarkup
  ring(fraction: number, label?: string): LuminaMarkup
}
declare const html: LuminaHTML
interface LuminaUI {
  /** A full page with up to 128 KiB markup, 256 distinct actions and 64 named fields. */
  webview2(fragment: LuminaMarkup, options?: LuminaScreenOptions): LuminaPage & {
    readonly screen: LuminaScreen
    readonly css?: string
  }
}

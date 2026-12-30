// The guide and downloadable sheet use the same declaration.
import { ASSETS, MOTION, ROUTES } from "./sdk/contract.mjs";

const sheet = `{
  "nodes": [
    { "id": "cell", "op": "mul", "args": ["$t", 4] },
    { "id": "fade", "op": "curve", "args": ["$t"],
      "keys": [[0, 0.52], [0.25, 0.84], [0.5, 0.6], [0.75, 0.26], [1, 0.52]],
      "ease": "smooth" }
  ],
  "layers": [{
    "id": "ripples", "kind": "sprites", "source": "ripples",
    "rect": [0.235, 0.735, 0.15, 0.06], "durationMs": 2000, "fps": 12,
    "sheet": [2, 2], "size": [1, 1],
    "channels": { "tile": "cell", "opacity": "fade" }
  }]
}`;
export const rippleMotion = JSON.parse(sheet);

const water = `{
  "nodes": [
    { "id": "rows",  "op": "mul", "args": ["$v", 12.5663706144] },
    { "id": "time",  "op": "mul", "args": ["$t", 6.2831853072] },
    { "id": "phase", "op": "add", "args": ["rows", "time"] },
    { "id": "wave",  "op": "sin", "args": ["phase"] },
    { "id": "shift", "op": "mul", "args": ["wave", 0.004] }
  ],
  "layers": [{
    "id": "water", "kind": "mesh", "source": "@wallpaper",
    "rect": [0.2, 0.7, 0.6, 0.18], "grid": [8, 16], "feather": 0.08,
    "durationMs": 4000, "fps": 15,
    "channels": { "dx": "shift" }
  }]
}`;

const build = `import { buildMotion, compileMotion, validateMotion } from "./api/sdk/motion.mjs";

function sway(g, axis, waves, width) {
  const turn = 2 * Math.PI;
  const phase = g.add(g.mul(axis, waves * turn), g.mul(g.t, turn));
  return g.mul(g.sin(phase), width);
}

const motion = buildMotion(g => [{
  id: "water", kind: "mesh", source: "@wallpaper",
  rect: [0.2, 0.7, 0.6, 0.18], grid: [8, 16], feather: 0.08,
  durationMs: 4000, fps: 15,
  channels: { dx: sway(g, g.v, 2, 0.004) }
}]);

const at = compileMotion(motion).sample("water", 0, { u: 0.5, v: 0.125 });
console.error(validateMotion(motion), at.dx);
console.log(JSON.stringify(motion, null, 2));`;

export function motionGuide({ t, h, p, note, code, table, links, title }) {
  const row = (key, cn, tw, en) => [key, t(cn, tw, en)];
  const number = value => value.toLocaleString("en-US");
  const { nodes, layers, vertices, work, sprites, area, coverage } = MOTION.limits;
  const wallpaper = ASSETS.wallpaperBytes / 1048576 + " MiB · 4096 × 4096 · " + number(ASSETS.wallpaperPixels) + t(" 像素", " 像素", " pixels");
  return [
    h("intro", t("先保留完整底图", "先保留完整底圖", "Start with a complete still image")),
    p("让水面起伏、树梢摆动，用 `mesh` 改变局部取样位置。让光点飘过、窗灯明灭，用 `sprites` 绘制透明小图。两种图层可以叠加，按 `layers` 的排列顺序从后往前画。",
      "讓水面起伏、樹梢擺動，用 `mesh` 改變局部取樣位置。讓光點飄過、窗燈明滅，用 `sprites` 繪製透明小圖。兩種圖層可以疊加，依 `layers` 的排列順序由後往前畫。",
      "Use `mesh` to shift samples in a patch of water or bend a treetop. Use `sprites` to draw small transparent images such as drifting sparks or glowing windows. Combine both in `layers`, listed from back to front."),
    p("在主题的 `lumina.json` 中申请 `appearance` 权限。将 `appearance.background` 设为 `{\"source\":\"package\",\"fit\":\"cover\"}`，把 `wallpaper.png` 放在清单旁。把下一节的整个对象填入 `appearance.motion`。",
      "在佈景主題的 `lumina.json` 申請 `appearance` 權限。將 `appearance.background` 設為 `{\"source\":\"package\",\"fit\":\"cover\"}`，把 `wallpaper.png` 放在資訊清單旁。把下一節的整個物件填入 `appearance.motion`。",
      "Request `appearance` in the theme’s `lumina.json`. Set `appearance.background` to `{\"source\":\"package\",\"fit\":\"cover\"}` and place `wallpaper.png` beside the manifest. Paste the entire object in the next section into `appearance.motion`."),
    note("纯外观包只需这一项权限，省略 `main.js`。启动器用 Rust 和 Slint 读取动画数据，不播放视频，也不逐帧执行扩展脚本。玩家关闭动态壁纸后只看得到底图。",
      "純外觀套件只需這一項權限，省略 `main.js`。啟動器以 Rust 和 Slint 讀取動畫資料，不播放影片，也不逐格執行擴充指令碼。玩家關閉動態桌布後只會看到底圖。",
      "A style-only package needs just this permission. Omit `main.js`. Rust and Slint render the data without a video decoder or per-frame extension scripts. Players who turn motion off see only the still image."),

    h("mesh", t("圈定水面并控制形变", "圈定水面並控制變形", "Mark a patch and control its distortion")),
    p("`rect` 依次是左边距、上边距、宽、高。以壁纸左上角为原点，横纵分别除以原图宽高。原图 1600 × 1000，水面从 (320, 700) 延伸到 (1280, 880)，便是下方的 `[0.2, 0.7, 0.6, 0.18]`。",
      "`rect` 依序是左邊距、上邊距、寬、高。以桌布左上角為原點，水平與垂直距離分別除以原圖寬高。原圖 1600 × 1000，水面從 (320, 700) 延伸到 (1280, 880)，便是下方的 `[0.2, 0.7, 0.6, 0.18]`。",
      "`rect` contains left, top, width and height. Start at the wallpaper’s top left. Divide horizontal distances by image width and vertical distances by image height. Water from (320, 700) to (1280, 880) in a 1600 × 1000 image gives `[0.2, 0.7, 0.6, 0.18]`."),
    code("appearance.motion · mesh", water),
    p("`$v` 从上到下产生两道波，`$t` 让波形每 4 秒走一圈。`dx` 的最大值 0.004 表示向右取样最多 960 × 0.004 = 3.84 个原图像素。增大这个值会加强扭曲。先调整 `rect`，让建筑边缘留在波纹外。",
      "`$v` 從上到下產生兩道波，`$t` 讓波形每 4 秒走一圈。`dx` 的最大值 0.004 表示向右取樣最多 960 × 0.004 = 3.84 個原圖像素。增大這個值會加強扭曲。先調整 `rect`，讓建築邊緣留在波紋外。",
      "`$v` creates two waves from top to bottom. `$t` advances one cycle in four seconds. A peak `dx` of 0.004 samples up to 960 × 0.004 = 3.84 source pixels to the right. Increase it for stronger distortion. Adjust `rect` first to keep straight edges outside the waves."),
    table([t("字段", "欄位", "Field"), t("如何选值", "如何選值", "Choosing a value")], [
      row("source", "`@wallpaper` 由宿主在对应位置取样，不向脚本提供像素。填 `foam` 则将 `assets/foam.png` 整张映射到矩形。", "`@wallpaper` 由主程式在對應位置取樣，不向指令碼提供像素。填 `foam` 則把 `assets/foam.png` 整張映射到矩形。", "With `@wallpaper`, the host samples the matching patch without exposing pixels to scripts. `foam` maps all of `assets/foam.png` into the rectangle."),
      row("rect", "宽、高各为 0.001–1，整个矩形须在壁纸内。窗口缩放或裁剪时，图层跟随壁纸。", "寬、高各為 0.001–1，整個矩形須在桌布內。視窗縮放或裁切時，圖層跟著桌布。", "Width and height are each 0.001–1. Keep the entire rectangle inside the wallpaper. It follows the image through scaling and cropping."),
      row("grid", "`[列, 行]`，每边 1–64，默认 `[16,10]`。只在顶点计算，格内平滑插值。横向条纹不够细时优先增加行数。", "`[欄, 列]`，每邊 1–64，預設 `[16,10]`。只在頂點計算，格內平滑內插。水平條紋不夠細時先增加列數。", "`[columns, rows]`, 1–64 each. Default `[16,10]`. Values interpolate between vertices. Add rows for fine horizontal bands."),
      row("edge", "默认 `clamp` 停在源图边缘。`wrap` 从源图另一侧接续。使用底图时，矩形外的相邻景物仍可被取样。", "預設 `clamp` 停在來源圖邊緣。`wrap` 從來源圖另一側接續。使用底圖時，矩形外的鄰近景物仍可被取樣。", "`clamp` stops at the source image edge by default. `wrap` continues from the opposite edge. A wallpaper patch can sample scenery just outside its rectangle."),
      row("feather", "边缘淡出的局部宽度 0–0.5，默认 0。用小值消除矩形接缝。", "邊緣淡出的局部寬度 0–0.5，預設 0。用小值消除矩形接縫。", "Local edge fade width, 0–0.5. Default 0. Use a small value to hide a rectangular seam."),
      row("mask", "填 `shore` 读取 `assets/shore.png`。只用透明度，透明处露出底图。遮罩固定在矩形上，形变不会带动岸线。", "填 `shore` 讀取 `assets/shore.png`。只用透明度，透明處露出底圖。遮罩固定在矩形上，變形不會帶動岸線。", "`shore` reads `assets/shore.png`. Only alpha matters. Transparent areas reveal the still image. The mask stays fixed so the shoreline stays put.")
    ]),

    h("compose", t("用函数组合自己的动画", "用函式組合自己的動畫", "Build reusable motion functions")),
    p("想在多处复用波形，可以用 Node.js 生成同一份数据。将下方代码保存到仓库根目录的 `build-motion.mjs`，执行 `node build-motion.mjs`。复制输出的 JSON 到 `appearance.motion`。预算和采样值会单独输出到标准错误流。",
      "想在多處重用波形，可以用 Node.js 產生相同資料。將下方程式碼存為儲存庫根目錄的 `build-motion.mjs`，執行 `node build-motion.mjs`。複製輸出的 JSON 到 `appearance.motion`。預算和取樣值會另外輸出到標準錯誤串流。",
      "To reuse a wave, generate the same data with Node.js. Save the code as `build-motion.mjs` at the repository root and run `node build-motion.mjs`. Copy the JSON output into `appearance.motion`. Diagnostics and sample values go to standard error."),
    code("build-motion.mjs", build),
    p("`buildMotion` 在打包前调用你的函数，自动为每次运算分配节点 ID。将同一运算的结果存进变量，再接到多个通道即可复用。CLI 只读取生成后的数据。`g` 只在构建代码里可用。",
      "`buildMotion` 在封裝前呼叫你的函式，自動為每次運算分配節點 ID。將同一運算的結果存入變數，再接到多個通道即可重用。CLI 只讀取產生後的資料。`g` 只在建構程式碼中可用。",
      "`buildMotion` runs your function before packaging and assigns an ID to each operation. Save a result in a variable to reuse it across channels. The CLI reads the resulting data. The graph builder `g` exists only in your build script."),
    note("用 `g.mul(g.t, 2)` 让进度翻倍。`g.t` 本身是输入名，在 JavaScript 里直接写 `g.t * 2` 会得到无效数字。像 `2 * Math.PI` 这样的常量可以直接计算。",
      "用 `g.mul(g.t, 2)` 讓進度加倍。`g.t` 本身是輸入名稱，在 JavaScript 裡直接寫 `g.t * 2` 會得到無效數字。像 `2 * Math.PI` 這樣的常數可以直接計算。",
      "Use `g.mul(g.t, 2)` to double progress. `g.t` is an input name, so `g.t * 2` produces an invalid number in JavaScript. Compute constants like `2 * Math.PI` directly."),

    h("channels", t("输入、通道与鼠标", "輸入、通道與滑鼠", "Inputs, channels and the pointer")),
    p("每个 `channels` 至少连接一个输出。输入可以是有限数值、内置输入或前面已定义的节点 ID。JSON 中的 `\"$v\"` 对应构建工具的 `g.v`。",
      "每個 `channels` 至少連接一個輸出。輸入可以是有限數值、內建輸入或前面已定義的節點 ID。JSON 中的 `\"$v\"` 對應建構工具的 `g.v`。",
      "Connect at least one output in `channels`. Inputs can be finite numbers, built-in names or earlier node IDs. JSON `\"$v\"` maps to `g.v` in the builder."),
    table([t("输入", "輸入", "Input"), t("取值", "取值", "Value")], [
      row("$t · $time", "当前层的进度 0–1 与该层已播放秒数。往返播放时两者一起倒退。", "目前圖層的進度 0–1 與該層已播放秒數。往返播放時兩者一起倒退。", "Layer progress from 0 to 1 and local seconds. Both reverse together during a return trip."),
      row("$u · $v", "网格顶点在矩形内的横、纵位置 0–1，精灵层中均为 0。", "網格頂點在矩形內的水平、垂直位置 0–1，精靈圖層中均為 0。", "Vertex position inside the patch, 0–1 on each axis. Both are 0 for sprites."),
      row("$index · $count", "精灵编号从 0 开始，`$count` 是总数。网格层分别为 0、1。", "精靈編號從 0 開始，`$count` 是總數。網格圖層分別為 0、1。", "Zero-based sprite index and total count. Meshes use 0 and 1."),
      row("$seed", "同一编号保持同一个值，取 `($index + 1) × 0.61803398875` 的小数部分。", "相同編號維持同一個值，取 `($index + 1) × 0.61803398875` 的小數部分。", "Stable per index. The fractional part of `($index + 1) × 0.61803398875`."),
      row("$pointerX · $pointerY", "指针在整张壁纸上的横、纵位置 0–1。无指针时均为 0.5。", "游標在整張桌布上的水平、垂直位置 0–1。無游標時均為 0.5。", "Pointer coordinates across the whole wallpaper, 0–1. Both default to 0.5 when absent."),
      row("$hover", "指针在当前层矩形内为 1，否则为 0。透明处也属于矩形。", "游標在目前圖層矩形內為 1，否則為 0。透明處也屬於矩形。", "1 inside the layer rectangle, 0 otherwise. The rectangle includes transparent areas.")
    ]),
    table([t("输出通道", "輸出通道", "Output"), t("作用与默认值", "作用與預設值", "Behavior and defaults")], [
      row("dx · dy", "网格取样偏移。默认 0。正值向右、向下取样，画面内容向反方向移动。", "網格取樣偏移。預設 0。正值向右、向下取樣，畫面內容朝反方向移動。", "Mesh sampling offsets. Default 0. Positive values sample right or down, so features move in the opposite direction."),
      row("x · y", "精灵中心在矩形内的位置，默认各 0.5。超出矩形的部分裁掉。", "精靈中心在矩形內的位置，預設各 0.5。超出矩形的部分裁掉。", "Local sprite center. Each defaults to 0.5. The rectangle clips overflow."),
      row("scale · angle · tile", "精灵缩放 0–2，默认 1。顺时针弧度和图集编号默认 0。编号向下取整并限制在有效格内。", "精靈縮放 0–2，預設 1。順時針弧度和圖集編號預設 0。編號無條件捨去小數並限制在有效格內。", "Sprite scale 0–2, default 1. Clockwise angle in radians and tile index default to 0. The index rounds down and stays within the sheet."),
      row("opacity", "两类图层通用。不透明度 0–1，默认 1。", "兩種圖層通用。不透明度 0–1，預設 1。", "Opacity for either kind. Range 0–1, default 1."),
      row("red · green · blue", "两类通用。各颜色乘数 0–4，默认 1。超过 1 会提亮对应颜色。", "兩種圖層通用。各色彩乘數 0–4，預設 1。超過 1 會提高該色亮度。", "Color multipliers for either kind, 0–4 each. Default 1. Values above 1 brighten that channel.")
    ]),
    p("让光点跟随鼠标时，先把整图坐标换成局部坐标。水面左边距 0.2、宽 0.6，可把精灵的 `x` 接到 `g.div(g.sub(g.pointerX, 0.2), 0.6)`，再把 `opacity` 接到 `g.hover`。",
      "讓光點跟隨滑鼠時，先把整圖座標換成局部座標。水面左邊距 0.2、寬 0.6，可把精靈的 `x` 接到 `g.div(g.sub(g.pointerX, 0.2), 0.6)`，再把 `opacity` 接到 `g.hover`。",
      "To make a spark follow the pointer, convert wallpaper coordinates to local ones. For a patch starting at 0.2 with width 0.6, connect sprite `x` to `g.div(g.sub(g.pointerX, 0.2), 0.6)` and `opacity` to `g.hover`."),

    h("operators", t("运算与曲线速查", "運算與曲線速查", "Operators and curves")),
    p("每个 `nodes` 条目包含 `id`、`op` 和有序的 `args`。先定义再引用，删除未接到输出的节点。图层和节点各自使用唯一 ID，以字母开头，只含英文字母、数字和下划线，最长 32 字符。避开 `constructor` 和 `prototype`。",
      "每個 `nodes` 項目包含 `id`、`op` 和依序排列的 `args`。先定義再引用，刪除未接到輸出的節點。圖層與節點各自使用唯一 ID，以字母開頭，只含英文字母、數字與底線，最長 32 個字元。避開 `constructor` 與 `prototype`。",
      "Each entry in `nodes` has an `id`, an `op` and ordered `args`. Define nodes before use. Remove unused ones. IDs are unique within nodes and within layers. Start with a letter and use up to 32 ASCII letters, digits or underscores. Avoid `constructor` and `prototype`."),
    table([t("调用形式", "呼叫形式", "Call"), t("含义", "意義", "Result")], [
      row("sin(x) · cos(x) · atan2(y,x)", "正弦、余弦和方向角，单位为弧度。", "正弦、餘弦與方向角，以弧度為單位。", "Sine, cosine and direction angle in radians."),
      row("abs(x) · sqrt(x)", "绝对值和平方根。负数开平方返回 0。", "絕對值與平方根。負數開平方回傳 0。", "Absolute value and square root. Negative square roots return 0."),
      row("floor(x) · fract(x)", "向下取整和 `x − floor(x)`。例如 `fract(-0.25)` 得 0.75。", "向下取整與 `x − floor(x)`。例如 `fract(-0.25)` 得 0.75。", "Floor and `x − floor(x)`. For instance, `fract(-0.25)` is 0.75."),
      row("add(a,b) · sub(a,b) · mul(a,b) · div(a,b)", "加、减、乘、除。除数绝对值小于 0.000001 时返回 0。", "加、減、乘、除。除數絕對值小於 0.000001 時回傳 0。", "Add, subtract, multiply and divide. Division returns 0 when the divisor’s magnitude is below 0.000001."),
      row("min(a,b) · max(a,b) · pow(a,b)", "最小值、最大值和乘方。负底数按 0 处理，0 的 0 次方为 1。", "最小值、最大值與乘冪。負底數視為 0，0 的 0 次方為 1。", "Minimum, maximum and power. A negative base becomes 0. Zero to the power of zero is 1."),
      row("noise(x,y)", "平滑二维噪声 0–1。同坐标结果固定，连续改变坐标可产生自然起伏。", "平滑二維雜訊 0–1。相同座標結果固定，連續改變座標可產生自然起伏。", "Smooth 2D value noise in 0–1. Equal coordinates give the same value. Move through the field for gradual variation."),
      row("mix(a,b,t)", "线性混合 `a + (b − a) × t`。允许超出两端。", "線性混合 `a + (b − a) × t`。允許超出兩端。", "Linear blend `a + (b − a) × t`. Values outside 0–1 extrapolate."),
      row("clamp(x,a,b)", "将 x 限制在两端之间，端点可以反写。", "將 x 限制在兩端之間，端點可對調。", "Restrict x to the interval between a and b in either order."),
      row("smoothstep(a,b,x)", "从 a 到 b 平滑过渡 0–1。两端相等时，x 达到端点即为 1。", "從 a 到 b 平滑過渡 0–1。兩端相等時，x 到達端點即為 1。", "Smooth transition from 0 at a to 1 at b. Equal edges return 1 when x reaches or exceeds the edge."),
      row("curve(x, keys, ease?)", "按关键点查值。构建器接受三个参数，JSON 的 `args` 只放 x，`keys` 和 `ease` 与 `args` 同级。", "依關鍵點查值。建構器接受三個引數，JSON 的 `args` 只放 x，`keys` 和 `ease` 與 `args` 同層。", "Sample a keyed curve. The builder accepts three arguments. In JSON, `args` contains only x. Put `keys` and `ease` beside `args`.")
    ]),
    p("`keys` 放 2–32 对 `[输入, 输出]`，输入必须严格递增。范围外取最近的端点。`ease` 默认 `linear` 直线插值，`smooth` 在关键点附近减速，`hold` 保持到下一点。常量和关键点范围均为 −65536 至 65536。每步运算限制在同一范围，非有限结果归零。",
      "`keys` 放 2–32 對 `[輸入, 輸出]`，輸入必須嚴格遞增。範圍外取最近的端點。`ease` 預設 `linear` 直線內插，`smooth` 在關鍵點附近減速，`hold` 維持到下一點。常數與關鍵點範圍均為 −65536 至 65536。每步運算限制在同一範圍，非有限結果歸零。",
      "Give `keys` 2–32 `[input, output]` pairs in strictly increasing input order. Outside the range, the nearest end value holds. `ease` defaults to `linear`. Use `smooth` to slow near keys or `hold` to keep each value until the next key. Constants and keys span −65536 to 65536. Each operation clamps to that range and replaces non-finite results with 0."),

    h("sprites", t("图集、粒子和遮罩", "圖集、粒子與遮罩", "Sprite sheets, particles and masks")),
    p("精灵层的 `source` 只能用素材名。把四格水纹图放到 `assets/ripples.png`。这段可以整体替换 `appearance.motion`。同时保留网格时，把两份 `nodes` 和 `layers` 分别合并，保持节点的依赖顺序。",
      "精靈圖層的 `source` 只能用素材名稱。把四格水紋圖放到 `assets/ripples.png`。這段可整段取代 `appearance.motion`。若要同時保留網格，分別合併兩份 `nodes` 與 `layers`，保持節點相依順序。",
      "Sprites require an asset key for `source`. Place the four-cell sheet at `assets/ripples.png`. Replace `appearance.motion` with this object. To keep the mesh as well, combine the two node lists and the two layer lists, preserving dependency order."),
    code("appearance.motion · sprites", sheet),
    p("`sheet` 按列数和行数切图。384 × 96 的图切成 2 × 2，每格 192 × 48。编号从左上角 0 开始，先向右再换行。`$t × 4` 每 500 毫秒换一格。每边 1–32 格，总数最多 256，图宽高必须刚好整除。",
      "`sheet` 按水平與垂直格數切圖。384 × 96 的圖切成 2 × 2，每格 192 × 48。編號從左上角 0 開始，先向右再換行。`$t × 4` 每 500 毫秒換一格。每邊 1–32 格，總數最多 256，圖片寬高必須剛好整除。",
      "`sheet` gives columns and rows. A 384 × 96 image split 2 × 2 gives 192 × 48 cells. Index from 0 at the top left, moving right before starting the next row. `$t × 4` changes cells every 500 ms. Use 1–32 cells per axis, 256 total at most. Both image dimensions must divide evenly."),
    p("`size` 是单个精灵占矩形的宽高比例，各 0.001–1。`count` 默认 1，每层最多 128。多粒子共用同一张图。用 `g.seed` 分散横坐标，用 `g.fract(g.add(g.t, g.seed))` 错开下落进度。各粒子叠好后统一应用 `mask` 和 `feather`。",
      "`size` 是單一精靈占矩形的寬高比例，各 0.001–1。`count` 預設 1，每層最多 128。多粒子共用同一張圖。用 `g.seed` 分散水平座標，用 `g.fract(g.add(g.t, g.seed))` 錯開下落進度。粒子疊好後統一套用 `mask` 和 `feather`。",
      "`size` is the width and height of one sprite relative to the patch, each 0.001–1. `count` defaults to 1 and allows up to 128 per layer. Particles share a texture. Spread x with `g.seed` and stagger falling particles with `g.fract(g.add(g.t, g.seed))` for y. Apply `mask` and `feather` once to the composite."),
    links(["#theme/sprites", t("下载四格水纹图", "下載四格水紋圖", "Get the four-cell ripple sheet")]),

    h("timing", t("播放、页面和静止状态", "播放、頁面與靜止狀態", "Playback, pages and rest states")),
    table([t("字段", "欄位", "Field"), t("规则", "規則", "Rule")], [
      row("durationMs · delayMs", "单程时长 200–600000 毫秒。延迟 0–600000 毫秒，默认 0，延迟期间显示起点。", "單程時間 200–600000 毫秒。延遲 0–600000 毫秒，預設 0，延遲期間顯示起點。", "One traversal takes 200–600000 ms. A delay of 0–600000 ms holds the starting pose. Default delay 0."),
      row("play", "默认 `loop` 循环。`once` 播放一次并停在终点。`pingPong` 往返一次耗时为单程的两倍。", "預設 `loop` 循環。`once` 播放一次並停在終點。`pingPong` 往返一次耗時為單程的兩倍。", "`loop` repeats by default. `once` holds the end pose. `pingPong` takes two traversals per round trip."),
      row("fps", "每层目标帧率 1–60，默认 24。按实际经过时间计算进度，降帧仍保持周期。", "每層目標影格率 1–60，預設 24。依實際經過時間計算進度，降低影格率仍維持週期。", "Target 1–60 FPS per layer, default 24. Elapsed time drives progress. A lower frame rate keeps the same cycle length."),
      row("appearance.motionScale", "时长倍率 0–2，默认 1。2 表示时长加倍。正值最小按 0.1 计算，0 表示静止。", "時長倍率 0–2，預設 1。2 表示時長加倍。正值最低以 0.1 計算，0 表示靜止。", "Duration multiplier 0–2, default 1. Use 2 for double the duration. Positive values below 0.1 count as 0.1. Zero disables motion."),
      row("pages", "省略时随主题显示。填入不重复的页面 ID 可限制播放范围，无需接管页面。", "省略時隨佈景主題顯示。填入不重複的頁面 ID 可限制播放範圍，無須接管頁面。", "Omit to follow the theme. List unique page IDs to limit visibility without taking over any page.")
    ]),
    p("`pages` 可填 " + ROUTES.join("、") + "。", "`pages` 可填 " + ROUTES.join("、") + "。", "Valid values for `pages` are " + ROUTES.join(", ") + "."),
    p("玩家在「设置 → 外观 → 动态壁纸帧率」选择关闭或 12、15、24、30、45、60 FPS，默认上限 30。关闭或减弱动效后只显示静止壁纸。窗口失焦、最小化或隐藏时停帧，长期闲置可回收大图。",
      "玩家在「設定 → 外觀 → 動態桌布影格率」選擇關閉或 12、15、24、30、45、60 FPS，預設上限 30。關閉或減少動態效果後只顯示靜態桌布。視窗失去焦點、最小化或隱藏時暫停，長時間閒置可回收大圖。",
      "In Settings → Appearance → Wallpaper frame rate, players can select Off or 12, 15, 24, 30, 45 or 60 FPS. The default cap is 30. Off and reduced motion show only the still wallpaper. Playback pauses when the window loses focus, is minimized or hidden. Long idle periods allow large images to be released."),
    note("玩家替换包内壁纸后，依赖原图的装饰会停用。选择「还原壁纸」恢复。想让装饰适配玩家自行选择的图片，可将 `background.source` 设为 `user`，省略 `wallpaper.png`，按图片比例定位通用装饰。",
      "玩家替換套件內桌布後，依賴原圖的裝飾會停用。選擇「還原桌布」即可恢復。若裝飾要配合玩家自行選擇的圖片，可將 `background.source` 設為 `user`，省略 `wallpaper.png`，依圖片比例定位通用裝飾。",
      "When a player replaces the bundled wallpaper, decorations tied to it stop. Reset wallpaper restores them. To work with a player’s own image, set `background.source` to `user`, omit `wallpaper.png` and position generic decorations proportionally."),

    h("budgets", t("估算每层开销", "估算每層開銷", "Estimate the cost per layer")),
    p("上面的水面只覆盖壁纸的 10.8%。8 × 16 个网格有 9 × 17 = 153 个顶点。5 个运算节点加一次输出，`work` 为 153 × 6 = 918。这是静态校验值。实际耗时还取决于可见像素、帧率和重叠量。",
      "上面的水面只覆蓋桌布的 10.8%。8 × 16 個網格有 9 × 17 = 153 個頂點。5 個運算節點加一次輸出，`work` 為 153 × 6 = 918。這是靜態檢查值。實際耗時還取決於可見像素、影格率與重疊量。",
      "The water covers 10.8% of the image. Its 8 × 16 grid has 9 × 17 = 153 vertices. Five nodes plus one output step give `work` of 153 × 6 = 918. This is a validation cost. Actual time depends on visible pixels, frame rate and overlap."),
    table([t("全图合计", "全圖合計", "Graph total"), t("上限", "上限", "Limit"), t("计算方法", "計算方式", "Calculation")], [
      ["nodes · layers", nodes + " / " + layers, t("无节点时省略 nodes。至少有一层。", "無節點時省略 nodes。至少有一層。", "Omit nodes if empty. At least one layer is required.")],
      ["vertices", number(vertices), t("网格顶点数加精灵数。", "網格頂點數加精靈數。", "Grid vertices plus sprites.")],
      ["work", number(work), t("逐层累加 (引用到的不同节点数 + 1) × 该层顶点数或精灵数。", "逐層累加 (引用到的相異節點數 + 1) × 該層頂點數或精靈數。", "Sum (distinct nodes reached + 1) × vertices or sprites per layer.")],
      ["area", String(area), t("累加矩形宽 × 高。重叠也计入。", "累加矩形寬 × 高。重疊也計入。", "Sum rectangle width × height, counting overlaps.")],
      ["sprites", String(sprites), t("所有精灵层的 count 之和。", "所有精靈圖層的 count 總和。", "Sum count across sprite layers.")],
      ["coverage", String(coverage), t("累加 count × size[0] × size[1]。", "累加 count × size[0] × size[1]。", "Sum count × size[0] × size[1].")]
    ]),
    p("`assets` 最多 " + ASSETS.count + " 张 PNG，每张最多 " + ASSETS.width + " × " + ASSETS.height + "。合计不超过 " + number(ASSETS.pixels) + " 像素和 " + number(ASSETS.characters) + " 个 Base64 字符。纯外观包只保留图层引用的素材。包内底图另计，上限 " + wallpaper + "。",
      "`assets` 最多 " + ASSETS.count + " 張 PNG，每張最多 " + ASSETS.width + " × " + ASSETS.height + "。合計不超過 " + number(ASSETS.pixels) + " 像素與 " + number(ASSETS.characters) + " 個 Base64 字元。純外觀套件只保留圖層引用的素材。套件內底圖另計，上限 " + wallpaper + "。",
      "`assets` allows " + ASSETS.count + " PNGs, each up to " + ASSETS.width + " × " + ASSETS.height + ". Totals must fit " + number(ASSETS.pixels) + " pixels and " + number(ASSETS.characters) + " Base64 characters. Keep only referenced textures in style-only packages. The bundled wallpaper has separate limits of " + wallpaper + "."),
    p("先收窄 `rect` 到真正运动的区域，静止景物留在底图。慢速光效可从 12 FPS 开始。只需响应指针的效果省略 `$t` 和 `$time`，停止移动时就无需持续刷新。",
      "先縮小 `rect` 到真正移動的區域，靜止景物留在底圖。慢速光效可從 12 FPS 開始。只需回應游標的效果省略 `$t` 與 `$time`，停止移動時就無須持續更新。",
      "Tighten `rect` around the moving area and keep still scenery in the background. Start slow glows at 12 FPS. Omit `$t` and `$time` for pointer-only effects so they can rest when the pointer stops."),

    h("debug", t("检查画面和数据", "檢查畫面與資料", "Check the image and data")),
    p("在仓库根目录执行以下命令。把 `my-theme` 换成主题目录。浏览器用于预览，最终在启动器里点「应用外观」，检查缩放、换页和关闭动效。",
      "在儲存庫根目錄執行下列命令。把 `my-theme` 換成佈景主題目錄。瀏覽器用於預覽，最後在啟動器點選「套用外觀」，檢查縮放、換頁與關閉動態效果。",
      "From the repository root, replace `my-theme` with the theme directory. The browser approximates the result. In Lumina select Apply style and check resizing, page changes and motion off."),
    code("Terminal · motion", "node api/sdk/cli.mjs check my-theme\nnode api/sdk/cli.mjs preview my-theme"),
    table([t("现象", "現象", "Symptom"), t("检查", "檢查", "What to check")], [
      row(t("报错", "報錯", "Validation error"),
        "`validateMotion(data, { lang: \"zh-CN\" })` 出错时读取 `error.path` 和 `error.code`。可加 `assets: { ripples: { width: 384, height: 96 } }` 检查引用和分格。",
        "`validateMotion(data, { lang: \"zh-TW\" })` 出錯時讀取 `error.path` 與 `error.code`。可加 `assets: { ripples: { width: 384, height: 96 } }` 檢查引用和分格。",
        "Read `error.path` and `error.code` if `validateMotion(data, { lang: \"en\" })` throws. Add `assets: { ripples: { width: 384, height: 96 } }` to check references and sheet dimensions."),
      row(t("画面静止", "畫面靜止", "No motion"),
        "检查动效开关、当前页、窗口焦点和 `source`。构建代码的 `at.dx` 应接近 0.004。`sample` 使用图层本地毫秒数，忽略实际帧率。",
        "檢查動態效果開關、目前頁面、視窗焦點和 `source`。建構程式的 `at.dx` 應接近 0.004。`sample` 使用該層的時間軸毫秒數，忽略實際影格率。",
        "Check motion settings, page, window focus and `source`. The build script’s `at.dx` should be about 0.004. `sample` uses layer time in milliseconds, independent of frame rate."),
      row(t("循环跳变", "循環跳動", "Visible loop seam"),
        "对比周期开始和结束前 1 毫秒的采样。首尾位置和亮度应衔接，粒子回到起点时可将透明度降到 0。",
        "比較週期開始和結束前 1 毫秒的取樣。起訖位置與亮度應銜接，粒子回到起點時可將不透明度降至 0。",
        "Compare the start with one millisecond before the end. Match position and brightness or fade particles out as they reset.")
    ]),
    links(["#theme", title("theme")], ["#testing", title("testing")])
  ].join("");
}

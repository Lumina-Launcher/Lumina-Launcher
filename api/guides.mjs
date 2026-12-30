// The language triple for every section is Simplified Chinese, Traditional Chinese, English.
import { motionGuide, rippleMotion } from "./motion-guide.mjs";
import { CONTRACT } from "./sdk/contract.mjs";
export { rippleMotion };
export const titles = {
  home: ["开发者百科", "開發者百科", "Overview"],
  start: ["第一个扩展", "第一個擴充功能", "Quick start"],
  examples: ["示例库", "範例庫", "Examples"],
  assistant: ["借助 AI 开发", "用 AI 協助開發", "Build with AI"],
  manifest: ["清单生成器", "資訊清單產生器", "Manifest builder"],
  install: ["安装与更新", "安裝與更新", "Install & update"],
  project: ["项目与清单", "專案與資訊清單", "Project & manifest"],
  profiles: ["账号与实例设置", "帳號及實例設定", "Accounts and instance settings"],
  system: ["启动设置与诊断", "啟動設定與診斷", "Launch settings and diagnostics"],
  local: ["游戏、实例与本地模组", "遊戲、實例與本機模組", "Game, instances and local mods"],
  downloads: ["下载与安装", "下載與安裝", "Downloads and installation"],
  packs: ["整合包导入与导出", "整合包匯入及匯出", "Modpack import and export"],
  details: ["重做资源详情", "重做資源詳細資料", "Custom project details"],
  launcher: ["调用启动器功能", "呼叫啟動器功能", "Launcher recipes"],
  testing: ["调试与打包", "偵錯與封裝", "Test & package"],
  lifecycle: ["事件与数据", "事件與資料", "Events & data"],
  theme: ["原生换肤", "原生換膚", "Native themes"],
  motion: ["动态壁纸", "動態桌布", "Wallpaper motion"],
  layout: ["全窗与页面设计", "全視窗與頁面設計", "Windows and pages"],
  library: ["自定义接口与动效", "自訂介面與動效", "Libraries & motion"],
  connect: ["服务器与聊天", "伺服器與聊天", "Servers & chat"],
  permissions: ["权限说明", "權限說明", "Permissions"],
  budgets: ["性能与配额", "效能與配額", "Performance"],
  errors: ["排查问题", "排解問題", "Troubleshooting"],
  types: ["数据类型与字段", "資料型別與欄位", "Types & fields"],
  reference: ["全部接口", "所有介面", "All methods"],
  core: ["上下文与工具", "環境與工具", "Context & tools"],
  ui: ["原生界面与图层", "原生介面與圖層", "Native UI & layers"],
  design: ["WebView2 接口", "WebView2 介面", "WebView2 methods"],
  webview2: ["选用 WebView2", "選用 WebView2", "Opt into WebView2"],
  "kit-curve": ["曲线与轨迹", "曲線與軌跡", "Curves & paths"],
  "kit-layout": ["布局计算", "版面計算", "Layout"],
  "kit-color": ["颜色与对比度", "色彩與對比", "Color & contrast"],
  "kit-timeline": ["动画时间轴", "動畫時間軸", "Animation tracks"],
  "kit-widget": ["组合控件", "組合控制項", "Composite controls"],
  "kit-data": ["列表与统计", "清單與統計", "Lists & statistics"],
  services: ["启动器功能", "啟動器功能", "Launcher services"],
  social: ["好友与聊天", "好友與聊天", "Friends & chat"]
};
export const permissions = {
  storage: ["保存本扩展的本地数据。", "儲存本擴充功能的本機資料。", "Persist this extension’s local data."],
  "ui.scene": ["用 Slint 绘制整页。替换指定页面还要声明 contributes.pages，由玩家选择。", "用 Slint 繪製整頁。替換指定頁面還要宣告 contributes.pages，由玩家選擇。", "Draw full pages in Slint. To replace a page, list it in contributes.pages and let the player choose it."],
  "ui.webview2": ["独立网页，需 style.css，额外启动 WebView2 进程。与 ui.scene 互斥。", "獨立網頁，需要 style.css，會額外啟動 WebView2 程序。與 ui.scene 互斥。", "Standalone web page. Requires style.css and extra WebView2 processes. Cannot be combined with ui.scene."],
  appearance: ["提供可选的原生外观，须同时声明 appearance 对象。", "提供可選的原生外觀，須同時宣告 appearance 物件。", "Offer optional native styling. Also declare the appearance object."],
  "instances.read": ["读取实例名称、ID、版本、加载器与运行状态。", "讀取實例名稱、ID、版本、載入器與執行狀態。", "List instance names, IDs, versions, loaders and running state."],
  "instances.details": ["读取当前实例的备注、游玩记录、启动偏好和详细配置。还需 instances.read。", "讀取目前實例的備註、遊玩紀錄、啟動偏好及詳細設定。另需 instances.read。", "Read notes, play history and launch preferences for the selected instance. Also requires instances.read."],
  "instances.write": ["修改或复制当前实例。还需 instances.read 和 instances.details。", "修改或複製目前實例。另需 instances.read 和 instances.details。", "Edit or duplicate the selected instance. Also requires instances.read and instances.details."],
  "accounts.show": ["由宿主显示账号，允许添加账号和打开衣橱。脚本只能读取临时 ID 和状态。", "由主程式顯示帳號，允許新增帳號及開啟衣櫥。指令碼只能讀取暫時 ID 和狀態。", "Let the host draw accounts, add one or open a wardrobe. Scripts receive only temporary IDs and status flags."],
  "accounts.select": ["点击切换账号。还需 accounts.show。", "點選切換帳號。另需 accounts.show。", "Switch accounts on click. Also requires accounts.show."],
  "instances.openFolder": ["点击后打开当前实例的指定目录。还需 instances.read，不返回路径。", "點選後開啟目前實例的指定資料夾。另需 instances.read，不會回傳路徑。", "Open a known folder for the selected instance after a click. Requires instances.read. No path is returned."],
  "instances.reorder": ["调整实例顺序，须有 instances.read。", "調整實例順序，須有 instances.read。", "Reorder instances with instances.read."],
  "game.control": ["取消启动或停止当前实例的游戏，须有 instances.read。", "取消啟動或停止目前實例的遊戲，須有 instances.read。", "Cancel launch or stop the selected game with instances.read."],
  "mods.identify": ["点击后向指定来源提交单个模组的指纹信息。还需 instances.read、content.read、catalog.read。", "點選後將單一模組的指紋資訊送交指定來源。另需 instances.read、content.read、catalog.read。", "Send fingerprint metadata for one selected mod on click. Also requires instances.read, content.read and catalog.read."],
  "mods.manage": ["锁定版本、移入回收站及恢复。须有 instances.read 和 content.read。更新和切换版本另需 catalog.read、content.install。", "鎖定版本、移至資源回收筒及還原。須有 instances.read 與 content.read。更新及切換版本另須 catalog.read、content.install。", "Pin, trash and restore with instances.read and content.read. Updates and version switches also require catalog.read and content.install."],
  "instances.select": ["切换当前实例，通常也需要 instances.read。", "切換目前的實例，通常也需要 instances.read。", "Select an instance. Usually paired with instances.read."],
  "game.launch": ["点击启动当前实例。", "點選啟動目前實例。", "Launch the selected instance on click."],
  "game.join": ["点击启动并加入 servers 中的地址。", "點選啟動並加入 servers 中的位址。", "Launch and join a declared server on click."],
  "servers.status": ["读取 servers 列出的 Java 版服务器状态。", "讀取 servers 列出的 Java 版伺服器狀態。", "Ping Java Edition addresses declared in servers."],
  network: ["向 origins 中的网站收发 JSON，可能发送输入和已授权的数据。", "向 origins 中的網站收發 JSON，可能傳送輸入和已授權的資料。", "Exchange JSON with declared origins. This can send typed text and other authorized data."],
  "catalog.read": ["查可用来源、项目与文件，打开详情和已核实的链接。", "查詢可用來源、專案與檔案，開啟詳細資料及已核實的連結。", "Browse providers, projects and files. Open details and host-verified links."],
  "versions.read": ["查 Minecraft 与加载器版本。", "查詢 Minecraft 與載入器版本。", "Read Minecraft and loader releases."],
  "game.install": ["安装游戏或加载器。还需 versions.read，更改当前实例另需 instances.read。", "安裝遊戲或載入器。另需 versions.read，修改目前實例另需 instances.read。", "Install Minecraft or a loader with versions.read. Changing the current instance also needs instances.read."],
  "content.install": ["安装资源或下载整合包。还需 catalog.read，指定目标实例另需 instances.read。", "安裝資源或下載整合包。另需 catalog.read，指定目標實例另需 instances.read。", "Install content or download a modpack with catalog.read. Targeting an instance also needs instances.read."],
  "packs.import": ["通过系统选择器或已有下载预览并导入整合包。", "透過系統選擇器或既有下載預覽並匯入整合包。", "Preview and import a picked or downloaded modpack."],
  "packs.export": ["读取实例导出条目名称，编辑临时清单并由玩家选择保存位置。另需 instances.read。", "讀取實例匯出項目名稱，編輯暫存清單並由玩家選擇儲存位置。另需 instances.read。", "Read export entry names, edit a temporary checklist and let the player choose a save location. Also requires instances.read."],
  "extensions.read": ["读取官方扩展安装状态和已开放的官方、社区导航标签。", "讀取官方擴充功能安裝狀態及公開的官方、社群導覽分頁。", "Read official installation status and public official and community navigation tabs."],
  "mods.toggle": ["一次启停 1–64 个模组。还需 content.read。", "一次啟用或停用 1–64 個模組。另需 content.read。", "Enable or disable 1–64 mods at a time. Also requires content.read."],
  "content.read": ["列出当前实例中指定类型的文件名、大小和启用状态。", "列出目前實例中指定類型的檔名、大小和啟用狀態。", "List content names, sizes and enabled state in the selected instance."],
  "blueprints.read": ["读取从蓝图材料页交给本次会话的清单。", "讀取從藍圖材料頁交給本次工作階段的清單。", "Read the material list shared from the blueprint materials view."],
  "tasks.read": ["查看任务进度、速度和状态。", "檢視工作進度、速度和狀態。", "Read task progress, speed and status."],
  "tasks.cancel": ["请求取消运行中的任务。", "要求取消執行中的工作。", "Request cancellation of a running task."],
  "settings.read": ["读取启动器偏好、Java 环境和网络状态。", "讀取啟動器偏好、Java 環境和網路狀態。", "Read launcher preferences, Java runtimes and network status."],
  "settings.write": ["点击更新一项或多项偏好、恢复启动器窗口大小或运行诊断。", "點選更新一項或多項偏好、還原啟動器視窗大小或執行診斷。", "Update preferences, reset launcher window size or run diagnostics on click."],
  "java.manage": ["扫描、导入、安装 Java 或取消下载。还需 settings.read。", "掃描、匯入、安裝 Java 或取消下載。另需 settings.read。", "Scan, import, install Java or cancel its download. Also requires settings.read."],
  "data.openFolder": ["点击打开启动器数据目录。", "點選開啟啟動器資料目錄。", "Open the launcher data folder on click."],
  "clipboard.write": ["复制文本，不能读取剪贴板。", "複製文字，無法讀取剪貼簿。", "Copy text. Clipboard reads are unavailable."],
  "files.export": ["由玩家选择保存位置，导出一份文本文件。", "由玩家選擇儲存位置，匯出一份文字檔。", "Export text to a location selected by the player."]
};

export function chapter(name, { t, h, p, note, code, table, links, title, repo, spriteExample = () => "" }) {
  const methods = ["#reference", title("reference")];
  const samples = ["#examples", title("examples")];
  const perms = ["#permissions", title("permissions")];
  const limits = ["#budgets", title("budgets")];
  const starter = ["#start", title("start")];
  const install = ["#install", title("install")];
  const errors = ["#errors", title("errors")];
  const edit = ["#manifest", title("manifest")];
  const src = (id, file = "main.js") => [repo + "/blob/main/api/examples/" + id + "/" + file, id + "/" + file];
  const method = key => ["#m/" + key, key];
  const cli = "node api/sdk/cli.mjs ";
  const topic = (id, cn, tw, en) => h(id, t(cn, tw, en));
  const pair = (label, cn, tw, en) => [label, t(cn, tw, en)];
  switch (name) {
    case "motion": return motionGuide({ t, h, p, note, code, table, links, title, repo });
    case "start": return [
      p("先用两座浮岛试算主世界与下界坐标，再写一份零权限的原生表单。只需两个文件就能处理输入、计算落点和显示结果。", "先用兩座浮島試算主世界與地獄座標，再撰寫一份零權限原生表單。只需兩個檔案就能處理輸入、計算落點和顯示結果。", "Try the two-island portal calculator, then write a native form with no permissions. Two files are enough to read the input, calculate the destination block and display it."),
      links(["./sdk/preview.html?demo=hello", t("试用坐标换算", "試用座標換算", "Try Portal coordinates")], samples),
      topic("tools", "1　准备工具", "1　準備工具", "1　Get the tools"),
      p("安装 Node.js 22.13 或更高版本。用 Git 获取公开仓库，或从 GitHub 下载并解压源码。在包含 `api` 的仓库根目录打开终端。SDK 无需另装依赖。", "安裝 Node.js 22.13 或更新版本。用 Git 取得公開儲存庫，或從 GitHub 下載並解壓縮原始碼。在包含 `api` 的儲存庫根目錄開啟終端機。SDK 不需另裝相依套件。", "Install Node.js 22.13 or later. Clone the public repository or extract its source from GitHub. Run commands from the repository root containing `api`. The SDK has no package dependencies."),
      code("Git", "git clone --depth 1 " + repo + ".git\ncd Lumina-Launcher"),
      p("离线阅读本百科可运行 `node api/sdk/cli.mjs book --lang zh-CN`。打开终端给出的本机地址，保留该终端，再开一个终端开发。", "離線閱讀本百科可執行 `node api/sdk/cli.mjs book --lang zh-TW`。開啟顯示的本機網址，保留該終端機，另開一個終端機開發。", "Run `node api/sdk/cli.mjs book --lang en` to read this guide offline. Open the local URL and keep the terminal running. Use a second terminal for development."),
      topic("preview", "2　创建项目并预览", "2　建立專案並預覽", "2　Create and preview"),
      code("Terminal", cli + "new my-tool hello\n" + cli + "preview my-tool"),
      p("打开终端显示的网址。输入 `-9 80` 后按回车。下界 X 为 `-1.125`，Z 为 `10`。X 向下取整是 `-2`，对应方块 `-2 / 10`。切换方向后，程序会把当前输入当作下界坐标再乘以 8。", "開啟終端機顯示的網址。輸入 `-9 80` 後按 Enter。地獄 X 為 `-1.125`，Z 為 `10`。X 向下取整是 `-2`，對應方塊 `-2 / 10`。切換方向後，程式會把目前輸入當作地獄座標再乘以 8。", "Open the URL shown in the terminal. Enter `-9 80` and press Enter. The Nether coordinates are X `-1.125` and Z `10`. X rounds down to `-2`, so the block is `-2 / 10`. Choose Reverse to treat the same input as Nether coordinates and multiply by 8."),
      p("完整的 `hello` 模板还接受小数、`X Y Z`、调试画面的 `XYZ` 行和 Java 版复制的位置文本。它只读取数值和维度，忽略高度和视角，不执行指令。", "完整的 `hello` 範本也接受小數、`X Y Z`、除錯畫面的 `XYZ` 行及 Java 版複製的位置文字。它只讀取數值和維度，略過高度和視角，不執行指令。", "The full `hello` template also accepts decimals, `X Y Z`, debug `XYZ` lines and copied Java Edition locations. It reads numbers and dimension only, ignores height and view angles, and never executes commands."),
      p("改换算逻辑就编辑 `my-tool/main.js`。改浮岛、布局或动效就编辑 `my-tool/lib/portal.js`。`ui.scene` 是这个模板唯一的权限，用于绘制原生场景和包内的 PNG。", "若要修改換算邏輯，請編輯 `my-tool/main.js`。若要調整浮島、版面或動效，請編輯 `my-tool/lib/portal.js`。`ui.scene` 是這個範本唯一的權限，用於繪製原生場景和套件內的 PNG。", "Change the conversion in `my-tool/main.js`. Edit the islands, layout and animation in `my-tool/lib/portal.js`. Its only permission, `ui.scene`, draws the native scene and the PNGs in the package."),
      topic("edit", "3　用两个文件写零权限表单", "3　以兩個檔案寫零權限表單", "3　Build a two-file form with no permissions"),
      p("按 Ctrl+C 停止预览。新建另一个项目 `my-form`，把下面两个文件分别保存到该目录。`blank` 提供编辑器提示，目录里没有场景库或图片。", "按 Ctrl+C 停止預覽。另建 `my-form` 專案，將下列兩個檔案分別存入該目錄。`blank` 提供編輯器提示，目錄裡沒有場景函式庫或圖片。", "Press Ctrl+C to stop the preview. Create a separate `my-form` project and save the next two files there. The `blank` starter includes editor hints and no scene libraries or images."),
      code("Terminal", cli + "new my-form blank"),
      code("my-form/lumina.json", JSON.stringify({ api: 1, id: "garden.portal", version: "0.1.0", author: "Garden", name: { "zh-CN": "下界落点", "zh-TW": "地獄落點", en: "Nether block" }, permissions: [] }, null, 2)),
      code("my-form/main.js", String.raw`/** @param {LuminaContext} ctx */
function main(ctx) {
  const { event, form, state } = ctx;
  if (event.id === "coords" || event.id === "convert") {
    const pair = (form.coords ?? "").trim().split(/\s+/);
    const valid = pair.length === 2 && pair.every(n => /^-?\d{1,8}$/.test(n));
    state.block = valid ? pair.map(n => Math.floor(Number(n) / 8)) : null;
  }
  const button = ctx.t({ "zh-CN": "换算", "zh-TW": "換算", en: "Convert" });
  const hint = ctx.t({ "zh-CN": "主世界整数", "zh-TW": "主世界整數", en: "Overworld integers" });
  return ui.page(ctx.extension.name, [
    ui.row(ui.span(ui.input("coords", "X Z"), 3), ui.button("convert", button, "primary")),
    state.block
      ? ui.metric("X  /  Z", state.block.join("  /  "), "accent")
      : ui.text(hint + "   ·   -9 80", state.block === null ? "warning" : "muted")
  ]);
}`),
      code("Terminal", cli + "preview my-form"),
      p("表单版只接收主世界的两个整数。输入 `-9 80` 后按回车，应该显示 `-2 / 10`。删去 `80` 再试，旧结果会消失。", "表單版只接受主世界的兩個整數。輸入 `-9 80` 後按 Enter，應顯示 `-2 / 10`。刪去 `80` 再試，舊結果會消失。", "The form takes two Overworld integers. Enter `-9 80` and press Enter to see `-2 / 10`. Remove `80` and try again. The previous result should disappear."),
      p("回车触发 `coords`，按钮触发 `convert`。两者都读取 `ctx.form.coords`。`Math.floor` 让负坐标向下取整。输入无效时，把 `ctx.state.block` 设为 `null` 清掉旧结果。", "Enter 觸發 `coords`，按鈕觸發 `convert`。兩者都讀取 `ctx.form.coords`。`Math.floor` 讓負座標向下取整。輸入無效時，將 `ctx.state.block` 設為 `null` 清除舊結果。", "Enter triggers `coords` and the button triggers `convert`. Both read `ctx.form.coords`. `Math.floor` rounds negative coordinates down. Setting `ctx.state.block` to `null` clears the previous result on invalid input."),
      topic("package", "4　检查与打包", "4　檢查與打包", "4　Check and pack"),
      p("按 Ctrl+C 停止预览。下面打包表单版。分享前把 `my-form/lumina.json` 里的标识、名称和作者改成自己的。`check` 只检查清单、体积和脚本语法。", "按 Ctrl+C 停止預覽。以下封裝表單版。分享前把 `my-form/lumina.json` 裡的識別碼、名稱和作者換成自己的。`check` 只檢查資訊清單、大小及指令碼語法。", "Press Ctrl+C to stop the preview. The commands below pack the form. Before sharing, set your own ID, name and author in `my-form/lumina.json`. The `check` command validates the manifest, sizes and script syntax."),
      code("Terminal", cli + "check my-form\n" + cli + "pack my-form garden.portal.lumina.json\n" + cli + "check garden.portal.lumina.json"),
      note("浏览器使用模拟数据。安装打包文件需要明确支持 API 1 的启动器版本。预览不会启动游戏或向游戏服务器发请求。", "瀏覽器使用模擬資料。安裝封裝檔需要明確支援 API 1 的啟動器版本。預覽不會啟動遊戲或向遊戲伺服器送出請求。", "The browser uses simulated data. Installing the package requires an API 1 build of Lumina. The preview never launches the game or contacts game servers."),
      links(["#project", title("project")], install, ["#lifecycle", title("lifecycle")])
    ].join("");
    case "install": return [
      note("请在带有「社区扩展」入口的 Lumina 上安装 API 1 扩展。", "請在有「社群擴充功能」入口的 Lumina 上安裝 API 1 擴充功能。", "Use a Lumina build with Community extensions to install API 1 packages."),
      topic("trust", "安装之前", "安裝之前", "Before installing"),
      p("只安装来自可信作者的 `*.lumina.json`。包内名称、作者、联系地址和许可由作者填写。指纹可以识别内容变化，不能证明作者身份。公开的 `lumina.json` 只是项目清单。", "只安裝可信作者提供的 `*.lumina.json`。套件名稱、作者、聯絡方式和授權由作者填寫。指紋能辨識內容變化，無法證明作者身分。公開的 `lumina.json` 只是專案資訊清單。", "Only install `*.lumina.json` from sources you trust. Name, author, contact and license are self-declared. A fingerprint detects changes but cannot verify identity. The source `lumina.json` is only a project manifest."),
      topic("enable", "安装并选择要用的功能", "安裝並選擇要用的功能", "Install and choose features"),
      p("打开「+」→「社区扩展」→「安装社区扩展」，选择打包文件，也可在「+」页拖入。首次安装核对作者、版本、权限、网站和游戏服务器。", "開啟「+」→「社群擴充功能」→「安裝社群擴充功能」，選取封裝檔，也可拖放到「+」頁。首次安裝時核對作者、版本、權限、網站及遊戲伺服器。", "Open + → Community extensions → Install community extension, or drop the package on +. At first install check the author, version, permissions, websites and game servers."),
      p("扩展提供页面、原生布局、外观或快捷操作时，「安装并应用」直接采用整套界面。「仅安装并启用」保留现有选择。独立页可从管理页打开，有主标签时也可从导航打开。", "擴充功能提供頁面、原生版面、外觀或快捷操作時，「安裝並套用」直接採用整套介面。「僅安裝並啟用」保留現有選擇。獨立頁面可從管理頁開啟，有主分頁時亦可從導覽開啟。", "For packages offering pages, native layout, style or shortcuts, Install and apply adopts the whole interface. Install and enable only preserves current choices. Open standalone tools from management or their tab when present."),
      table([t("管理入口","管理入口","Manager"),t("应用范围","套用範圍","Scope")], [
        pair(t("选择页面","選擇頁面","Choose pages"), "逐页选「接管页面」「停用此页」，或选「应用全部页面」。", "逐頁選取「接管頁面」「停用此頁」，或選「套用全部頁面」。", "Assign or disable one page at a time, or apply all pages."),
        pair(t("快捷操作","快捷操作","Shortcuts"), "逐个选「应用操作」「停用操作」，或选「应用全部操作」。", "逐項選取「套用操作」「停用操作」，或選「套用全部操作」。", "Apply or disable a single shortcut, or apply all shortcuts."),
        pair(t("界面设置","介面設定","Interface settings"), "含原生布局时，在这里逐项点「应用」或「停用」，也可选「应用全部布局」。", "有原生版面時，在這裡逐項點選「套用」或「停用」，也可選「套用全部版面」。", "For packages with native layout edits, apply or disable individual targets here or apply all layout changes at once."),
        pair(t("外观","外觀","Appearance"), "「应用外观」「停用外观」只改主题。", "「套用外觀」「停用外觀」只改佈景主題。", "Apply or disable the style without changing anything else.")
      ]),
      p("「应用整套界面」同时应用页面、原生布局、快捷操作和外观。每个位置只使用一个提供者。未指定的位置沿用默认行为。", "「套用整套介面」同時套用頁面、原生版面、快捷操作與外觀。每個位置只使用一個提供者。未指定的位置沿用預設行為。", "Apply the whole interface adopts pages, native layout, shortcuts and appearance together. Each target uses one provider. Unassigned targets keep their default behavior."),
      p("首次安装授权后，点击下载、启动、切换账号或更改偏好即可执行。启动器检查目标、兼容性和请求额度。登录与文件选择由系统或启动器处理。", "首次安裝授權後，點選下載、啟動、切換帳號或變更偏好即可執行。啟動器檢查目標、相容性及請求額度。登入與檔案選擇由系統或啟動器處理。", "Once granted at installation, downloads, launch, account switching and preferences run on click. Lumina checks targets, compatibility and quotas. The system or launcher handles sign-in and file selection."),
      note("整窗界面没有管理入口时，可运行 `Lumina.exe --manage-extensions` 直接进入社区扩展管理。现有页面、外观和操作选择保持不变。", "全視窗介面沒有管理入口時，可執行 `Lumina.exe --manage-extensions` 直接進入社群擴充功能管理。目前頁面、外觀與操作選擇維持不變。", "If the custom window omits management, run `Lumina.exe --manage-extensions` to open community management directly. This keeps your page, appearance and shortcut choices."),
      topic("updates", "更新与停用", "更新與停用", "Update or disable a package"),
      p("同一扩展更新代码或版本时，已授权范围继续有效。只有扩大范围才会提示，例如新增权限、网站、游戏服务器或特权。安装前核对新增的访问范围。", "同一擴充功能更新程式碼或版本時，已授權範圍繼續有效。只有擴大範圍才會提示，例如新增權限、網站、遊戲伺服器或特殊存取權。安裝前請核對新增的存取範圍。", "Updating code or version under the same grant needs no new prompt. Only broader access, such as new permissions, websites, game servers or privileged capabilities, needs a new grant."),
      table([t("操作","操作","Action"),t("保存的数据","儲存的資料","Data retention")], [
        pair(t("停用","停用","Disable"), "保留本地数据，撤销此包的页面、快捷操作和外观。", "保留本機資料，取消此套件的頁面、快捷操作和外觀。", "Keep local data and remove this package’s page, shortcut and appearance choices."),
        pair(t("更新","更新","Update"), "保留仍受支持的页面、快捷操作和外观选择。新提供的项目由玩家选用。", "保留仍支援的頁面、快捷操作與外觀選擇。新增項目由玩家選用。", "Keep assignments for supported pages, shortcuts and appearance. Players choose whether to use new contributions."),
        pair(t("卸载","解除安裝","Uninstall"), "移除包、本地数据和应用记录。保留游戏实例和远程服务中的资料。", "移除套件、本機資料和套用記錄。保留遊戲實例和遠端服務中的資料。", "Remove the package, local data and assignments. Keep game instances and remote data.")
      ]),
      topic("damaged", "安装记录损坏时", "安裝紀錄損壞時", "Damaged installation records"),
      p("如果管理器提示跳过损坏的扩展，重新选择可信来源的同 ID 安装包。可读取但无法验证的记录会出现「备份并重装」。取消会保留原记录。确认后先备份，再启用新包。", "若管理員略過損壞的擴充功能，請重新選取可信來源的相同 ID 套件。可讀取但未通過驗證的紀錄會顯示「備份並重裝」。取消會保留原紀錄。確認後先備份，再啟用新套件。", "If the manager skips a damaged extension, select a trusted package with the same ID. Back up & reinstall appears for readable records that fail validation. Cancel keeps the record. Confirm to save a local copy and enable the new package."),
      p("备份保存在用户数据的 `community-v1/invalid-*.bak`。它可能包含个人数据，不会导入新包。无法读取、体积过大或被链接替代的记录会拒绝重装。", "備份存於使用者資料的 `community-v1/invalid-*.bak`。其中可能含個人資料，不會匯入新套件。無法讀取、過大或被連結取代的紀錄無法重裝。", "Backups live under `community-v1/invalid-*.bak` in your data folder. They may contain personal data and are never imported into the new package. Unreadable, oversized or linked records block reinstallation."),
      links(perms, samples, errors)
    ].join("");

    case "project": return [
      p("从仓库根目录运行命令。零权限表单选 `blank`，坐标工具选 `hello`，换肤选 `seaglass`，逐页接管选 `horizon`。", "從儲存庫根目錄執行指令。零權限表單選 `blank`，座標工具選 `hello`，換膚選 `seaglass`，逐頁接管選 `horizon`。", "Run commands from the repository root. Choose `blank` for a zero-permission form, `hello` for a coordinate tool, `seaglass` for a theme or `horizon` for page overrides."),
      code("Terminal", cli + "new my-tool blank"),
      topic("tree", "项目里有哪些文件", "專案有哪些檔案", "Project files"),
      table([t("文件","檔案","File"), t("用途","用途","Role")], [
        pair("lumina.json", "源清单。声明身份、权限和依赖的服务。不要写入 main、styles、assets 或 wallpaper 字段。", "原始資訊清單。宣告身分、權限和使用的服務。請勿加入 main、styles、assets 或 wallpaper 欄位。", "Source manifest with identity, permissions and endpoints. Omit main, styles, assets and wallpaper."),
        pair("main.js", "用 UTF-8 JavaScript 实现 main(ctx)。纯声明包省略此文件和 lib/。空文件或纯空白会被拒绝。", "用 UTF-8 JavaScript 實作 main(ctx)。純宣告套件省略此檔與 lib/。空檔案或純空白會遭拒。", "Implement main(ctx) in UTF-8 JavaScript. Omit this file and lib/ for declarative packages. Empty or whitespace-only scripts are rejected."),
        pair("wallpaper.png", "仅当 appearance.background.source 为 package 时放在项目根目录。", "僅在 appearance.background.source 為 package 時放在專案根目錄。", "Required in the project root only for appearance.background.source = package."),
        pair("lib/*.js", "可选，最多 32 个文件，按文件名排序后拼在入口前面。文件名主体 1–60 个英文字母、数字、下划线或短横线。", "選用，最多 32 個檔案。依檔名排序後接在入口前面。主檔名限 1–60 個英文字母、數字、底線或連字號。", "Optional. Up to 32 files sorted by filename before main.js. Each stem takes 1–60 ASCII letters, digits, underscores or hyphens."),
        pair("assets/*.png", "供 ui.scene 或 appearance.motion 使用。没有 ui.scene 时，所有素材都要被壁纸动画引用。", "供 ui.scene 或 appearance.motion 使用。沒有 ui.scene 時，所有素材都須由桌布動畫引用。", "For ui.scene or appearance.motion. Without ui.scene, wallpaper motion must reference every asset."),
        pair("style.css", "只给明确选用 ui.webview2 的项目使用。该权限与非空样式表必须同时出现。", "只供明確選用 ui.webview2 的專案使用。此權限與非空白樣式表須同時出現。", "Only for explicit ui.webview2 projects. That permission and a non-empty stylesheet must appear together."),
        pair("*.d.ts · jsconfig.json", "给编辑器提供类型与补全。修改声明不会改变启动器能力。", "提供編輯器型別與自動完成。更改宣告不會改變啟動器功能。", "Types and completion for editors. Editing declarations cannot change host features."),
        pair("manifest.schema.json · motion.schema.json", "检查清单和动效字段。打包前运行 check 核对预算和资源。", "檢查資訊清單和動效欄位。封裝前執行 check 核對預算和資源。", "Editor checks for manifest and motion fields. Run check for budgets and assets before packing."),
        pair("LICENSE", "模板和所附工具库采用 MIT。复用代码时保留原许可与版权声明。", "範本與隨附函式庫採用 MIT。重用程式碼時請保留原授權及著作權聲明。", "Templates and bundled kits use MIT. Preserve the original copyright and license notices when reusing code.")
      ]),
      topic("manifest", "最小清单", "最小資訊清單", "Minimal manifest"),
      code("lumina.json", JSON.stringify({ api: 1, id: "garden.portal", version: "0.1.0", name: t("下界落点","地獄落點","Nether block"), author: "Garden Studio", permissions: [] }, null, 2)),
      p("以上六项必填。可选字段不用时直接省略。文本首尾不留空格，不能混入控制字符。清单不接受未定义的字段。", "以上六項必填。未用到的選用欄位請直接省略。文字前後不留空白，不可含控制字元。資訊清單不接受未定義的欄位。", "These six fields are required. Omit unused optional fields. Use trimmed text without control characters. Unknown fields are rejected."),
      table([t("字段","欄位","Field"), t("填写规则","填寫規則","Rules")], [
        pair("api", "数字 1。", "數字 1。", "The number 1."),
        pair("id", "3–64 个字符。小写字母开头，至少两段，用点或短横线分隔。段内只用小写字母和数字。避开 lumina、org.lumina 和系统保留名。发布后保持稳定。", "3–64 個字元。小寫字母開頭，至少兩段，以點或連字號分隔。段內只用小寫字母與數字。避開 lumina、org.lumina 和系統保留名稱。發佈後維持不變。", "3–64 characters. Begin with a lowercase letter. Use two or more lowercase alphanumeric segments separated by dots or hyphens. Avoid Lumina and system namespaces. Keep it stable across releases."),
        pair("version", "三段数字，每段 0–9999，不加前导零。", "三段數字，每段 0–9999，不加前導零。", "Three dot-separated integers, 0–9999 each, without leading zeros."),
        pair("name · description", "名称 1–32 个字符，描述可选，1–240 个字符。可用一个字符串，也可同时填 zh-CN、zh-TW 和 en。", "名稱 1–32 個字元，描述選填，1–240 個字元。可用單一字串，或同時填 zh-CN、zh-TW 及 en。", "Name 1–32 characters. Optional description 1–240. For each, use a string or supply all three locale keys zh-CN, zh-TW and en."),
        pair("author · support · license", "作者 1–60 个字符。可选的支持信息和许可名称分别限 160、80 个字符。", "作者 1–60 個字元。選填的支援資訊和授權名稱分別限 160、80 個字元。", "Author 1–60 characters. Optional support and license text allow up to 160 and 80 characters respectively."),
        pair("permissions", "权限名称数组，可为空，不重复。只申请实际使用的权限。", "權限名稱陣列，可為空，不重複。僅要求實際使用的權限。", "Array of distinct permission names. Use [] when no permissions are needed."),
        pair("origins", "与 network 配对，1–8 个不同的公网 HTTPS 来源。小写域名，可带非默认端口。省略 :443、路径和末尾斜杠。", "搭配 network，1–8 個不同的公用 HTTPS 來源。小寫網域，可附非預設連接埠。省略 :443、路徑和結尾斜線。", "Pair with network. Supply 1–8 distinct public HTTPS origins. Use lowercase domains, optional non-default ports, no :443, path or trailing slash."),
        pair("servers", "与 servers.status 或 game.join 配对，1–16 个不同的公网地址。可加端口，IPv6 加方括号。", "搭配 servers.status 或 game.join，1–16 個不同的公用位址。可附連接埠，IPv6 加方括號。", "Pair with servers.status or game.join. Supply 1–16 distinct public game addresses. Ports are optional. Use brackets for IPv6."),
        pair("refreshMs", "可选整数，3000–3600000 毫秒。省略则不定时轮询。", "選填整數，3000–3600000 毫秒。省略則不定時輪詢。", "Optional integer from 3000 to 3600000 ms. Omit to disable periodic polling."),
        pair("contributes", "至少填写 pages、bindings、window、entries 中的一项。", "至少填寫 pages、bindings、window、entries 中的一項。", "Include one or more of pages, bindings, window and entries."),
        pair("appearance", "与同名权限配对。基础设置见下方，材质和分页面设置见「原生换肤」。", "搭配同名權限。基礎設定見下方，材質與各頁設定見「原生換膚」。", "Pair with the appearance permission. See basic options below and Native themes for materials and page styles.")
      ]),
      topic("contributes", "先决定让玩家选择什么", "先決定讓玩家選擇什麼", "Choose what to offer"),
      table([t("目标","目標","Goal"),t("清单与入口","資訊清單與進入點","Manifest and entry point")], [
        pair(t("独立页","獨立頁面","Standalone page"), "写 main.js。普通表单无需界面权限；整页用 ui.scene。WebView2 只支持独立页，与 ui.scene 互斥。", "撰寫 main.js。一般表單無須介面權限，整頁用 ui.scene。WebView2 僅支援獨立頁面，與 ui.scene 互斥。", "Write main.js. Basic forms need no UI permission. Use ui.scene for a full page. WebView2 is standalone only and excludes ui.scene."),
        pair("contributes.window", "用 custom 重做全窗，含导航与原生窗口控件。需要 main.js + ui.scene。", "用 custom 重新設計整個視窗，包含導覽與原生視窗控制項。須有 main.js + ui.scene。", "Set custom to redesign navigation and window controls. Requires main.js and ui.scene."),
        pair("contributes.pages", "main.js + ui.scene。首页和其他页面一律明确列出。", "main.js + ui.scene。首頁和其他頁面一律明確列出。", "Requires main.js and ui.scene. List every route explicitly, including home."),
        pair("contributes.layout", "隐藏原生控件、重排工具组或插入页面。静态布局可零权限、无脚本。", "隱藏原生控制項、重排工具群組或插入頁面。靜態版面可以零權限、無指令碼。", "Hide native controls, order rows or add pages. Static layout changes need no permissions or script."),
        pair("contributes.tab", "仅脚本包可指定。true 添加独立主标签，false 不添加。", "僅含指令碼的套件可指定。true 加入獨立主分頁，false 不加入。", "Scripted packages only. Use true to add a dedicated navigation tab or false to omit it."),
        pair("contributes.entries", "用 main.js 提供 1–8 个工具入口，可从社区管理页或自定义按钮打开。", "用 main.js 提供 1–8 個工具入口，可從社群管理頁或自訂按鈕開啟。", "Offer 1–8 tools in main.js, accessible from community management or custom buttons."),
        pair("contributes.bindings", "只改快捷操作可零权限、无脚本。self 和 entry:<id> 需要 main.js。", "只改快捷操作可用零權限、無指令碼。self 和 entry:<id> 需要 main.js。", "Shortcuts alone need no permissions or script. self and entry:<id> require main.js."),
        pair("appearance", "只改样式可省略脚本，仅申请 appearance。appearance.pages 是各页样式表。", "只改樣式可省略指令碼，僅要求 appearance。appearance.pages 是各頁樣式表。", "A theme can omit scripts and request only appearance. appearance.pages holds per-page styles.")
      ]),
      p("没有 `main.js` 时，至少提供外观、原生布局或快捷操作之一。省略 `refreshMs`、`lib/` 和打包后的 `main` 字段。", "沒有 `main.js` 時，至少提供外觀、原生版面或快捷操作其中一項。省略 `refreshMs`、`lib/` 及封裝後的 `main` 欄位。", "Without `main.js`, provide appearance, a native layout or shortcuts. Omit `refreshMs`, `lib/` and the packaged `main` field."),
      p("省略 `tab` 时，只有未声明 `pages`、`bindings`、`layout`、`entries` 的脚本包默认添加独立主标签。既要重排原生工具又要独立主标签时设 `contributes.tab` 为 true。", "省略 `tab` 時，只有未宣告 `pages`、`bindings`、`layout`、`entries` 的指令碼套件預設加入獨立主分頁。若要重排原生工具並提供獨立主分頁，將 `contributes.tab` 設為 true。", "With `tab` omitted, scripted packages get a dedicated tab only when they declare none of `pages`, `bindings`, `layout` or `entries`. Set `contributes.tab` to true to add a tab alongside native layout tools."),
      links(["#layout/controls",t("局部改动","局部調整","Native edits")],["#layout/pages",t("接管指定页面","接管指定頁面","Page replacements")]),
      topic("appearance", "改变原版外观", "變更原版外觀", "Style the native shell"),
      code("lumina.json · appearance", JSON.stringify({ accentLight:"#12665A", accentDark:"#80E3C4", radius:12, motionScale:0.8, railSide:"right", homeAlign:"center" }, null, 2)),
      p("把上面的对象放进 appearance 字段，权限数组加入同名权限。玩家安装后还要点击「应用外观」。", "將上方物件放入 appearance 欄位，權限陣列加入同名權限。玩家安裝後還須點選「套用外觀」。", "Assign this object to the appearance field and add the matching permission. The player must choose Apply style after installation."),
      table([t("字段","欄位","Field"), t("可填值","可填值","Values")], [
        pair("accentLight · accentDark", "两个同时填写。分别用于浅色和深色模式，格式 #RRGGBB。", "兩個同時填寫。分別用於淺色和深色模式，格式 #RRGGBB。", "Set both light and dark accents together in #RRGGBB format."),
        pair("radius", "圆角，整数 0–20。", "圓角，整數 0–20。", "Corner radius, integer 0–20."),
        pair("motionScale", "动效时长倍数 0–2。0 关闭，1 保持默认时长。", "動效時長倍數 0–2。0 關閉，1 保持預設時長。", "Duration multiplier from 0 to 2. Use 0 to disable and 1 for default timing."),
        ["railSide","left · right"], ["homeAlign","left · center · right"]
      ]),
      links(["#theme", title("theme")], edit, perms)
    ].join("");
    case "launcher": return [
      p("下面每个示例都能独立运行。先创建 blank 项目，在 lumina.json 中把 permissions 替换为这一节的数组，再替换 main.js。按钮文字可按你的项目另行翻译。", "下列範例可各自執行。先建立 blank 專案，將 lumina.json 的 permissions 換成該節的陣列，再替換 main.js。按鈕文字可按專案需求翻譯。", "Each example runs on its own. Create a blank project, replace permissions in lumina.json with the array shown, then replace main.js. Localize button labels for your project."),
      code("Terminal", cli + "new my-panel blank\n" + cli + "preview my-panel"),
      topic("launch", "切换实例再启动", "切換實例再啟動", "Switch instances and launch"),
      p("实例就是一套独立的游戏环境。页面打开时读取当前选择。点击切换后等下一次 context 事件，再显示新实例。启动按钮只提交请求，玩家仍可取消。", "實例是一套獨立的遊戲環境。頁面開啟時取得目前選擇。點選切換後等下一次 context 事件，再顯示新實例。啟動按鈕只送出請求，玩家仍可取消。", "An instance is a separate game setup. Read the current selection on entry. After switching, wait for the next context event to display it. A launch request can still be canceled by the player."),
      code("permissions · launch", '["instances.read", "instances.select", "game.launch"]'),
      code("main.js · launch", `function main(ctx) {
  const list = ctx.instances.list();
  const here = ctx.instances.current();
  if (!list.length) return ui.page("Minecraft", [ui.text("No instances")]);
  const next = list[(list.findIndex(x => x.id === here?.id) + 1) % list.length];
  if (ctx.event.id === "next") ctx.instances.select(next.id);
  if (ctx.event.id === "play" && here && !here.running) ctx.game.launch();
  return ui.page("Minecraft", [
    ui.heading(here?.name || "Select an instance"),
    ui.text(here ? here.mcVersion + " · " + here.loader : "—"),
    ui.row(
      ui.button("next", "Next", "secondary", next.id !== here?.id),
      ui.button("play", "Play", "primary", !!here && !here.running)
    )
  ]);
}`),
      p("在预览中点 Next，核对名称和版本。再点 Play，观察模拟启动状态。切换和启动各由一次点击触发。真机点 Play 会直接启动游戏。", "在預覽中點選 Next，核對名稱與版本。再點選 Play，查看模擬啟動狀態。切換和啟動各由一次點選觸發。實機點選 Play 會直接啟動遊戲。", "Click Next in preview and check the selected name and version. Click Play to inspect the simulated launch. Use separate clicks to select and launch. On desktop Play starts the game directly."),
      links(["#local/game",t("直达存档和游戏控制","直達存檔與遊戲控制","World launch and game controls")],["#local/order",t("拖动实例排序","拖曳實例排序","Drag to reorder instances")]),
      topic("target", "操作另一实例，保留当前选择", "操作其他實例，保留目前選取項", "Act on another instance without switching"),
      p("在实例行内加按钮时，用 `ctx.instances.at(id)` 定位这一行。只保存 `id`，不要保存句柄、名称或下标。下例为前六个实例显示状态。「存档目录」保持原选择，「管理模组」选中该实例并进入模组页。", "在實例列內加按鈕時，用 `ctx.instances.at(id)` 指定該列。只保存 `id`，不要保存控制代號、名稱或索引。下例顯示前六個實例的狀態。「存檔目錄」保留原選取項，「管理模組」選取該實例並進入模組頁。", "For a button on an instance row, resolve `ctx.instances.at(id)`. Keep its `id` in state. Names can repeat and rows can move. This example shows six instances. Saves opens a folder without switching. Manage Mods selects the target and opens its Mods page."),
      code("permissions · target", '["instances.read", "instances.openFolder", "instances.select"]'),
      code("main.js · target", `function main(ctx) {
  ctx.observe("instances");
  const { event, instances, state } = ctx;
  const list = instances.list();
  if (event.type === "action") {
    const saved = state.actions?.[event.id];
    if (saved && list.some(item => item.id === saved.id)) {
      const scope = instances.at(saved.id);
      if (saved.kind === "saves") scope.openFolder("saves");
      if (saved.kind === "mods") scope.open("mods");
    }
  }
  state.actions = {};
  const rows = [];
  for (const [i, item] of list.slice(0, 6).entries()) {
    const scope = instances.at(item.id);
    state.actions["dir." + i] = { id: scope.id, kind: "saves" };
    state.actions["mods." + i] = { id: scope.id, kind: "mods" };
    rows.push(ui.text(scope.info().name + " · " + item.mcVersion + " · " + scope.game.state()));
    rows.push(ui.row(
      ui.button("dir." + i, "${t("存档目录","存檔目錄","Saves")}"),
      ui.button("mods." + i, "${t("管理模组","管理模組","Manage Mods")}")
    ));
  }
  if (!rows.length) rows.push(ui.text("${t("暂无实例","尚無實例","No instances")}"));
  return ui.page("${t("实例","實例","Instances")}", rows);
}`),
      p("`at` 需要 `instances.read`。只能使用当前列表中的真实 ID，失效时报 `no_instance`。其他方法沿用各自参数、权限和点击要求。一次点击只提交一个操作。仅打开目录时删去管理按钮和 `instances.select`。", "`at` 需要 `instances.read`。只能使用目前清單中的實際 ID，失效時回報 `no_instance`。其他方法沿用各自參數、權限及點選要求。每次點選只送出一個操作。僅開啟目錄時移除管理按鈕與 `instances.select`。", "`at` requires `instances.read`. Unknown IDs yield `no_instance`. Each method keeps its own parameters, permissions and click rules. Submit one action per click. For folders alone, remove the Manage Mods button and `instances.select`."),
      table([t("目标","目標","Target"),t("可直接调用的方法","可直接呼叫的方法","Methods")],[
        pair("scope", "info 取基本信息。profile、memory、configure、duplicate、setJava、setMemoryMode、openFolder 都针对该实例。", "info 取得基本資訊。profile、memory、configure、duplicate、setJava、setMemoryMode、openFolder 都針對該實例。", "info gives the summary. profile, memory, configure, duplicate, setJava, setMemoryMode and openFolder target this ID."),
        pair("scope.game", "state、worlds、playWorld、launch、join、cancelStart、stop。存档 ID 必须取自同一个实例。", "state、worlds、playWorld、launch、join、cancelStart、stop。存檔 ID 必須取自同一實例。", "state, worlds, playWorld, launch, join, cancelStart and stop. Use world IDs from this instance only."),
        pair("scope.content · scope.mods", "content 可用 list、page。mods 沿用读取、识别、启停、版本、回收与定位操作。current、open、openVersions 依赖当前页面，不能在 scope.mods 上调用。", "content 可用 list、page。mods 沿用讀取、辨識、啟停、版本、回收與定位操作。current、open、openVersions 依賴目前頁面，不能在 scope.mods 呼叫。", "content supports list and page. mods supports reads, identification, toggles, version changes, trash, restore and reveal. Page-bound current, open and openVersions are absent from scope.mods."),
        pair("scope.open(section)", "另需 instances.select。目标为 overview、instanceSettings、mods、modSearch、export 或 changeLoader。选择和跳转只占一次操作，无请求回执。", "另需 instances.select。目標為 overview、instanceSettings、mods、modSearch、export 或 changeLoader。選取與導覽只算一次操作，無請求回覆。", "Also grant instances.select. Choose overview, instanceSettings, mods, modSearch, export or changeLoader. Selection and navigation take one action with no request result.")
      ]),
      note("定位文件请用 ctx.mods.reveal(name) 或 scope.mods.reveal(name)。需要 instances.read、content.read 和 instances.openFolder。传同一实例返回的完整文件名，保留 .disabled。目标消失时刷新列表。", "定位檔案請用 ctx.mods.reveal(name) 或 scope.mods.reveal(name)。需要 instances.read、content.read 與 instances.openFolder。傳入同一實例回傳的完整檔名，保留 .disabled。目標消失時重新整理清單。", "To show a file in its folder, call ctx.mods.reveal(name) or scope.mods.reveal(name) with instances.read, content.read and instances.openFolder. Pass the exact filename from that instance, including .disabled. Refresh if it disappears."),
      links(method("ctx.instances.at"),method("scope.open"),method("ctx.mods.reveal")),
      topic("folders", "显示当前实例详情，打开目录", "顯示目前實例詳細資料、開啟資料夾", "Show details and open instance folders"),
      p("`instances.read` 提供基本资料。读备注再加 `instances.details`，打开目录再加 `instances.openFolder`。这两项可独立申请。下例同时使用。", "`instances.read` 提供基本資料。讀取備註加上 `instances.details`，開啟資料夾加上 `instances.openFolder`。這兩項可獨立申請，以下範例同時使用。", "Start with `instances.read`. Add `instances.details` to read notes and `instances.openFolder` to open folders. Request each independently. This example uses both."),
      code("permissions · folders", '["instances.read", "instances.details", "instances.openFolder"]'),
      code("main.js · folders", `function main(ctx) {
  const current = ctx.instances.current();
  if (!current) return ui.page("Minecraft", [ui.text("No instance")]);
  const rows = [ui.heading(current.name)];
  rows.push(ui.text([current.loader, current.loaderVersion].filter(Boolean).join(" ")));
  if (current.lastPlayed) rows.push(ui.text(current.lastPlayed));
  if (current.notes) rows.push(ui.text(current.notes.slice(0, 160)));
  const folders = ["root", "screenshots", "mods", "config", "saves", "logs", "shaderpacks", "resourcepacks"];
  if (ctx.event.type === "action" && folders.includes(ctx.event.id)) {
    ctx.instances.openFolder(ctx.event.id);
  }
  for (const kind of folders) rows.push(ui.button(kind, kind));
  return ui.page("Minecraft", rows);
}`),
      p("在实例列表和当前项中，只有 `current()` 附加这些详情。`lastPlayed` 是 UTC 时间（ISO 8601）或 `null`。`loaderVersion` 最多 128 字符，原版为 `null`。`notes` 最多 2048 字符，`homeMessage` 最多 1024 字符，未填写时都是空串。切换后请重新读取。", "在實例清單與目前實例中，只有 `current()` 附加這些詳細資料。`lastPlayed` 為 UTC 時間（ISO 8601）或 `null`。`loaderVersion` 最多 128 字元，原版為 `null`。`notes` 最多 2048 字元，`homeMessage` 最多 1024 字元，未填寫時皆為空字串。切換後請重新讀取。", "Among the instance summaries, only `current()` includes these details. `lastPlayed` is an ISO 8601 UTC time or `null`. `loaderVersion` is limited to 128 characters and is `null` for vanilla. `notes` and `homeMessage` default to empty strings with limits of 2048 and 1024 characters respectively. Read again after switching."),
      p("`root` 打开实例目录。`screenshots` 对应相机。`mods`、`config`、`saves`、`logs` 分别打开模组、配置、存档和日志目录。`shaderpacks` 和 `resourcepacks` 对应光影与资源包。只传名称，不接收也不返回路径。", "`root` 開啟實例目錄。`screenshots` 對應相機。`mods`、`config`、`saves`、`logs` 分別開啟模組、設定、存檔和記錄目錄。`shaderpacks` 和 `resourcepacks` 對應光影及資源包。只傳名稱，不接受也不回傳路徑。", "Use `root` for the instance and `screenshots` for the camera. Other folders are `mods`, `config`, `saves`, `logs`, `shaderpacks` and `resourcepacks`. Only names are accepted. Paths stay private."),
      p("在按钮的 `action` 事件中用 `ctx.navigate(\"terrain\")` 或 `ctx.navigate(\"wardrobe\")` 打开玩家选用的页面，无须额外权限。没有替换页时才检查官方模块。", "在按鈕的 `action` 事件中以 `ctx.navigate(\"terrain\")` 或 `ctx.navigate(\"wardrobe\")` 開啟玩家選用的頁面，無須額外權限。沒有替換頁面時才檢查官方模組。", "Call `ctx.navigate(\"terrain\")` or `ctx.navigate(\"wardrobe\")` in a button’s `action` event to open the player’s chosen page. No extra permission is needed. Only the original page requires the official module."),
      links(method("ctx.instances.current"), method("ctx.instances.openFolder"), method("ctx.navigate")),
      topic("original", "调用指定的启动器工具", "呼叫指定的啟動器工具", "Open a specific launcher tool"),
      p("常规跳转用 `ctx.navigate(\"settings\")`，遵循玩家选择。开发者明确要使用启动器自带工具时，可在自己的按钮中调用 `ctx.native.open` 或 `ctx.native.dialog`。两者都要真实点击，无额外权限。", "一般跳轉用 `ctx.navigate(\"settings\")`，依照玩家選擇。開發者需要啟動器內建工具時，可在自己的按鈕中呼叫 `ctx.native.open` 或 `ctx.native.dialog`。兩者都需要真實點選，不需額外權限。", "Use `ctx.navigate(\"settings\")` for normal navigation to the player's selection. If a specific launcher tool is needed, call `ctx.native.open` or `ctx.native.dialog` from your own button. Both require a real click and no extra permission."),
      code("permissions · original", '[]'),
      code("main.js · original", `function main(ctx) {
  if (ctx.event.type === "action" && ctx.event.id === "settings") {
    ctx.native.open("settings");
  }
  if (ctx.event.type === "action" && ctx.event.id === "tasks") {
    ctx.native.dialog("tasks");
  }
  return ui.page("Minecraft", [
    ui.button("settings", "Settings"),
    ui.button("tasks", "Tasks")
  ]);
}`),
      table(["ctx.native.dialog",t("打开","開啟","Opens")], [
        pair("createInstance · importModpack","新建实例、导入整合包","新增實例、匯入模組包","Create an instance or import a modpack"),
        pair("changeLoader","更改加载器，需要当前实例","變更載入器，需要目前實例","Change loader for the selected instance"),
        pair("tasks · community","任务、社区扩展管理","工作、社群擴充功能管理","Tasks or community extension management")
      ]),
      p("用 `ctx.extensions.official()` 列出官方扩展的 id、name、installed。按钮可调用 `ctx.extensions.open(\"blueprints\")`，也支持 wardrobe、terrain。两者需要 `extensions.read`。页面替代不依赖官方包，不能只按 installed 隐藏入口。", "用 `ctx.extensions.official()` 列出官方擴充功能的 id、name、installed。按鈕可呼叫 `ctx.extensions.open(\"blueprints\")`，也支援 wardrobe、terrain。兩者需要 `extensions.read`。頁面替代不依賴官方套件，不能只按 installed 隱藏入口。", "Read id, name and installed with `ctx.extensions.official()`. A button can call `ctx.extensions.open(\"blueprints\")`, also available for wardrobe and terrain. Both require `extensions.read`. Replacements work without official modules, so installed alone cannot decide whether to show a button."),
      note("没有可用的替代页，原版又缺少模块或必要账号时，返回 unavailable。不会自动打开扩展管理或账号页。", "沒有可用的替代頁面，原版又缺少模組或必要帳號時，回傳 unavailable。不會自動開啟擴充功能管理或帳號頁。", "With no replacement and a missing module or required account, the original returns unavailable without opening management or Accounts."),
      links(method("ctx.extensions.open"),method("ctx.native.dialog"),method("ctx.extensions.official")),
      topic("content", "统计已停用的模组", "統計已停用的模組", "Count disabled mods"),
      p("只在玩家点检查时读取。结果与实例 ID 一起缓存，切换实例后不显示上一份统计。把 mods 换成 resourcepacks、shaderpacks 或 worlds 可查看其他内容。", "僅在玩家點選檢查時讀取。結果連同實例 ID 快取，切換後不顯示舊統計。可將 mods 改成 resourcepacks、shaderpacks 或 worlds。", "Read on demand. Cache the count with its instance ID so it cannot appear under another instance. Replace mods with resourcepacks, shaderpacks or worlds to list other content."),
      code("permissions · content", '["instances.read", "content.read"]'),
      code("main.js · content", `async function main(ctx) {
  const instance = ctx.instances.current();
  const s = ctx.state;
  if (instance && ctx.event.id === "scan") {
    try {
      const files = await ctx.content.list("mods");
      s.info = { id: instance.id, count: files.filter(x => !x.enabled).length };
      s.problem = false;
    } catch { s.problem = true; }
  }
  const ready = instance && s.info?.id === instance.id;
  return ui.page("Mods", [
    ui.text(instance?.name || "No instance"),
    ui.metric("Disabled", ready ? s.info.count : "—"),
    ui.button("scan", s.problem ? "Retry" : "Check", "primary", !!instance)
  ]);
}`),
      p("返回项含 name、enabled 和 bytes。目录的大小可为空。要导出清单，请在单独的按钮事件里调用 ctx.files.exportText，让玩家选择保存位置。", "回傳項目含 name、enabled 和 bytes。目錄大小可能為空。若要匯出，請在另一個按鈕事件呼叫 ctx.files.exportText，讓玩家選擇儲存位置。", "Each item has name, enabled and bytes. Directory sizes may be null. For export, call ctx.files.exportText on a separate button action so the player chooses where to save."),
      topic("mods", "启用一个已停用的模组", "啟用一個已停用的模組", "Enable a disabled mod"),
      p("首次打开显示第一个停用的模组。点击时重新核对文件名。`ctx.mods.list()` 和 `ctx.content.list(\"mods\")` 都只需 `content.read`，各计一次异步请求。只读工具去掉 `mods.toggle` 和写入按钮。", "首次開啟顯示第一個停用的模組。點選時重新核對檔名。`ctx.mods.list()` 和 `ctx.content.list(\"mods\")` 都只需 `content.read`，各計一次非同步要求。唯讀工具請移除 `mods.toggle` 和寫入按鈕。", "Show the first disabled mod. Check the filename again on click. `ctx.mods.list()` and `ctx.content.list(\"mods\")` each need only `content.read` and use one async request. Remove `mods.toggle` and the write control for a read-only tool."),
      code("permissions · mods", '["content.read", "mods.toggle"]'),
      code("main.js · mods", String.raw`async function main(ctx) {
  let list;
  try {
    list = await ctx.mods.list();
  } catch (e) {
    return ui.page("Mods", [ui.text(e.code || "Unavailable")]);
  }
  const target = list.find(item => !item.enabled && /\.jar\.disabled$/i.test(item.name));
  if (!target) return ui.page("Mods", [ui.text("No disabled mods")]);
  if (ctx.event.type === "action" && ctx.event.id === "enable"
      && target.name === ctx.state.filename) {
    ctx.mods.setEnabled(target.name, true);
  }
  ctx.state.filename = target.name;
  return ui.page("Mods", [
    ui.text(target.title || target.name),
    ui.button("enable", "Enable", "primary")
  ]);
}`),
      p("缓存可能提供 `title`、`version`、`pinned`、`updateAvailable`。缺少字段表示未知。传给 `setEnabled` 的文件名必须保留 `.jar` 或 `.jar.disabled`。游戏运行、文件变化或实例切换后请求可能失效，刷新列表确认。", "快取可能提供 `title`、`version`、`pinned`、`updateAvailable`。缺少欄位表示未知。傳給 `setEnabled` 的檔名須保留 `.jar` 或 `.jar.disabled`。遊戲執行中、檔案變動或切換實例後要求可能失效，請重新載入清單確認。", "Cached `title`, `version`, `pinned` and `updateAvailable` may be missing. Treat omissions as unknown. Pass the exact `.jar` or `.jar.disabled` filename to `setEnabled`. A running game, changed file or switched instance may invalidate the request. Refresh to confirm."),
      links(method("ctx.mods.list"),method("ctx.mods.setEnabled")),
      topic("paging", "大目录分批读取", "大型目錄分批讀取", "Page through large directories"),
      p("`ctx.content.page(kind, options)` 读取模组、资源包、光影包或存档，kind 必填。`ctx.mods.page(options)` 默认只按文件名筛选，可附已有的标题、版本等缓存。下表适用于这两种轻量读取。", "`ctx.content.page(kind, options)` 讀取模組、資源包、光影包或存檔，kind 必填。`ctx.mods.page(options)` 預設只依檔名篩選，可附已有的標題、版本等快取。下表適用於這兩種輕量讀取。", "Use `ctx.content.page(kind, options)` for Mods, resource packs, shaders or worlds. The kind is required. By default `ctx.mods.page(options)` filters filenames and may include cached titles or versions. The table covers these lightweight reads."),
      code("permissions · paging", '["content.read"]'),
      code("main.js · paging", `async function main(ctx) {
  const { event, state } = ctx;
  if (event.type === "action" && event.id === "next" && state.next != null) {
    state.offset = state.next;
  } else if (event.type === "context" || event.id === "first") {
    state.offset = 0;
  }
  const result = await ctx.content.page("resourcepacks", {
    offset: state.offset ?? 0, limit: 12
  });
  state.next = result.next;
  const title = ctx.t({ "zh-CN": "资源包", "zh-TW": "資源包", en: "Resource packs" });
  return ui.page(title, [
    ui.text(String(result.total) + (result.truncated ? "+" : "")),
    ...result.items.map(item => ui.text(item.name)),
    ui.button("first", "↤"),
    ui.button("next", "→", "primary", result.next !== null)
  ]);
}`),
      table([t("字段","欄位","Field"),t("规则","規則","Rules")],[
        pair("offset · limit", "从 0 开始，offset 为 0–16384，limit 为 1–256，默认 64。下一页用返回的 next，遇到 null 停止。", "從 0 開始，offset 為 0–16384，limit 為 1–256，預設 64。下一頁用傳回的 next，遇到 null 停止。", "Use zero-based offset 0–16384 and limit 1–256, default 64. Use next as the next offset and stop at null."),
        pair("query · enabled", "按文件名做不区分大小写的子串匹配，去掉首尾空白后最多 80 个字符。enabled 省略时不区分启停。筛选变化时把 offset 归零。", "依檔名進行不分大小寫的子字串比對，去除前後空白後最多 80 個字元。省略 enabled 時不分啟用或停用。篩選變更時將 offset 歸零。", "Filter by a case-insensitive filename substring, up to 80 characters after trimming. Omit enabled for both states. Reset offset when filters change."),
        pair("items · total · truncated", "先按小写文件名，再按原名排序。只扫描前 16384 项。若 truncated 为 true，total 仅是已扫描范围内的匹配数，示例用 + 标识。", "先依小寫檔名，再依原名排序。僅掃描前 16384 項。若 truncated 為 true，total 僅是已掃描範圍內的符合筆數，範例用 + 標示。", "Sort by lowercase filename, then exact name. Scan up to 16384 entries. With truncated true, total counts matches only in the scanned subset, marked + above.")
      ]),
      note("list 方法适合小目录。匹配超过 1024 项或无法完整扫描时返回 too_large。用 page 逐页显示，避免一次事件循环读取全部页面。", "list 方法適合小型目錄。符合項目超過 1024 筆或無法完整掃描時會回報 too_large。用 page 逐頁顯示，避免在同一事件內迴圈讀取所有頁面。", "Use list for small directories. More than 1024 matches or an incomplete scan returns too_large. Use page on demand. Avoid looping over every page in one event."),
      p("搜索作者、别名、标题或模组 ID 时用 `await ctx.mods.page({ metadata: true, query: \"map\", limit: 24 })`。另需 `instances.read`。每页 1–64，默认 64。目录超过 16384 项报 `too_large`。只有 `mods.page` 接受这个开关。", "搜尋作者、別名、標題或模組 ID 時用 `await ctx.mods.page({ metadata: true, query: \"map\", limit: 24 })`。另需 `instances.read`。每頁 1–64，預設 64。目錄超過 16384 項回報 `too_large`。只有 `mods.page` 接受此開關。", "To find authors, aliases, titles or Mod IDs, use `await ctx.mods.page({ metadata: true, query: \"map\", limit: 24 })`. Also grant `instances.read`. Pages hold 1–64 items, default 64. More than 16384 directory entries yields `too_large`. Only `mods.page` accepts this flag."),
      p("完整模式只读本地资料。`project` 是已识别的项目，`updateVersion` 和 `updateFileId` 只反映已缓存的更新。`icon` 有值时才用 `scene.art` 绘制，另需 `catalog.read` 和 `ui.scene`。", "完整模式只讀本機資料。`project` 是已辨識的專案，`updateVersion` 和 `updateFileId` 只反映已快取的更新。`icon` 有值時才用 `scene.art` 繪製，另需 `catalog.read` 和 `ui.scene`。", "Metadata mode is local. `project` identifies a verified binding. `updateVersion` and `updateFileId` reflect cached offers only. When `icon` is present, use `scene.art` with `catalog.read` and `ui.scene` to draw it."),
      links(method("ctx.content.page"),method("ctx.mods.page")),
      topic("batch", "批量停用选中的模组", "批次停用選取的模組", "Disable selected mods together"),
      p("下例每页显示 8 个已启用的模组。选择时只更新本页状态。点击「停用所选」后，重新核对实例与文件名，再提交一次请求。换页、换实例或列表变化都会清除旧选择。", "下例每頁顯示 8 個已啟用的模組。選取時只更新本頁狀態。點選「停用所選」後，重新核對實例與檔名，再提交一次要求。換頁、更換實例或清單變更都會清除舊選取。", "Show eight enabled mods per page. Selecting rows updates local state. A click on Disable selected checks the instance and filenames again before making a single request. Changing pages, instances or filenames clears the selection."),
      code("permissions · batch", '["ui.scene", "instances.read", "content.read", "mods.toggle"]'),
      code("main.js · batch", `async function main(ctx) {
  ctx.observe("instances", "mods");
  const { state, event } = ctx;
  const instance = ctx.instances.current();
  if (!instance) {
    state.instance = null;
    return ui.page("Mods", [ui.text("—")]);
  }
  const limit = 8;
  const click = id => event.type === "action" && event.id === id;
  if (state.instance !== instance.id) state.offset = 0;
  else if (click("next") && state.next != null) state.offset = state.next;
  else if (click("prev")) state.offset = Math.max(0, state.offset - limit);

  const page = await ctx.mods.page({ enabled: true, offset: state.offset, limit });
  const names = page.items.map(mod => mod.name);
  const same = state.instance === instance.id &&
    JSON.stringify(names) === JSON.stringify(state.names);
  if (!same) state.selected = [];
  else if (event.type === "collection" && event.id === "mods") {
    state.selected = [...event.selected];
  }
  Object.assign(state, { instance: instance.id, names, next: page.next });
  const rows = names.map((name, i) => ({
    id: "m" + i, label: [...name].slice(0, 150).join("")
  }));
  const picked = names.filter((name, i) => state.selected.includes("m" + i));
  const ready = picked.length > 0 && !instance.running;
  if (click("disable") && same && ready) ctx.mods.setEnabled(picked, false);

  const label = ctx.t({ "zh-CN": "停用所选", "zh-TW": "停用所選", en: "Disable selected" });
  return ui.scene([
    scene.text(instance.name + " · " + page.total + (page.truncated ? "+" : ""),
      24, 12, 492, 36),
    rows.length ? scene.collection("mods", rows, {
      x: 24, y: 54, width: 492, height: 320, rowHeight: 36,
      selection: "multiple", selected: state.selected
    }) : scene.text("—", 24, 108, 492, 44),
    scene.button("prev", "←", 24, 390, 60, 44, { enabled: page.offset > 0 }),
    scene.button("next", "→", 96, 390, 60, 44, { enabled: page.next !== null }),
    scene.button("disable", label + " · " + picked.length,
      222, 390, 294, 44, { enabled: ready })
  ], { width: 540, height: 452 });
}`),
      p("`ctx.mods.setEnabled` 只需 `content.read` 与 `mods.toggle`。上例额外申请 `instances.read` 来核对实例与运行状态，`ui.scene` 用来显示可多选的列表。希望启用时，把筛选改为 `enabled: false`，提交 `true`，并更换按钮文字。", "`ctx.mods.setEnabled` 僅需 `content.read` 與 `mods.toggle`。上例另要求 `instances.read` 以核對實例與執行狀態，`ui.scene` 用於顯示可多選的清單。要啟用時，把篩選改為 `enabled: false`，提交 `true`，並更換按鈕文字。", "`ctx.mods.setEnabled` needs only `content.read` and `mods.toggle`. This snippet adds `instances.read` to check the instance and running state and `ui.scene` for multi-select. To enable mods instead, filter `enabled: false`, submit `true` and relabel the button."),
      note("传入 1–64 个完整文件名，UTF-8 共 ≤8192 字节。保留 .jar 或 .jar.disabled。忽略大小写和 .disabled 后不能重名。一次提交整组，任一目标无效则拒绝整组。", "傳入 1–64 個完整檔名，UTF-8 共 ≤8192 位元組。保留 .jar 或 .jar.disabled。忽略大小寫和 .disabled 後不可重名。一次送出整組，任一目標無效則拒絕整組。", "Submit 1–64 exact filenames totaling at most 8,192 UTF-8 bytes. Keep .jar or .jar.disabled. Reject duplicates ignoring case and .disabled. Submit the group once. Any invalid target rejects the group."),
      p("独立预览直接更新模拟列表。启动器执行前核对实例、运行状态和全部文件，收到 `mods` 变化后重读列表。", "獨立預覽直接更新模擬清單。啟動器執行前核對實例、執行狀態及所有檔案，收到 `mods` 變更後重讀清單。", "Preview updates the simulated list directly. Lumina checks the instance, running state and files before execution. Refresh the list when `mods` changes."),
      links(method("ctx.mods.setEnabled"),["#layout/collection",t("筛选后的选择与排序","篩選後的選取與排序","Filtered selections and order")],["#lifecycle/observe",t("监听变更","監聽變更","Observe changes")]),
      topic("preferences", "调整游戏画面偏好", "調整遊戲畫面偏好", "Change game preferences"),
      p("`settings.read` 读取游戏默认值。用 `settings.write` 修改一项偏好，或用 `ctx.settings.patch` 一次提交多项。订阅 `settings` 后读回实际值。", "`settings.read` 讀取遊戲預設值。用 `settings.write` 修改一項偏好，或用 `ctx.settings.patch` 一次送出多項。訂閱 `settings` 後讀回實際值。", "Read game defaults with `settings.read`. Use `settings.write` for one preference or call `ctx.settings.patch` for a group. Observe `settings` to read back saved values."),
      code("permissions · preferences", '["settings.read", "settings.write"]'),
      code("main.js · preferences", `function main(ctx) {
  ctx.observe("settings");
  const value = ctx.settings.get().fov;
  if (ctx.event.type === "action" && ctx.event.id === "fov") {
    ctx.settings.setFov(80);
  }
  return ui.page("Minecraft", [
    ui.text("FOV " + (value ?? "—")),
    ui.button("fov", "FOV 80", "primary", value !== 80)
  ]);
}`),
      table(["ctx.settings",t("取值","取值","Value")], [
        pair("setFullscreen · setHideLightning","全屏、隐藏闪电。true 或 false。","全螢幕、隱藏閃電。true 或 false。","Fullscreen and hide lightning. true or false."),
        pair("setWindowWidth · setWindowHeight","宽 320–16384，高 240–16384，整数。","寬 320–16384，高 240–16384，整數。","Integer width 320–16384, height 240–16384."),
        pair("setMenuBlur · setFov","菜单模糊 0–10，视野 30–110，均为整数。66–74 对齐到 70。","選單模糊 0–10，視野 30–110，皆為整數。66–74 對齊到 70。","Integer menu blur 0–10 and FOV 30–110. FOV 66–74 snaps to 70."),
        pair("setPanoramaPercent · setDistortionPercent · setFovEffectPercent · setDamageTiltPercent","全景速度、扭曲、视野变化、受伤倾斜。0–100，步长 10。","全景速度、扭曲、視野變化、受傷傾斜。0–100，每次 10。","Panorama speed, distortion, FOV effects and damage tilt. 0–100 in steps of 10.")
      ]),
      topic("defaults", "壁纸、实例栏与辅助预设", "桌布、實例列與輔助預設", "Wallpaper, instance rail and accessibility presets"),
      p("用 `ctx.settings.get()` 查看当前偏好。例如读取 `wallpaperFps`，点击后调用 `ctx.settings.setWallpaperFps(24)`。壁纸和实例栏直接影响启动器。", "用 `ctx.settings.get()` 查看目前偏好。例如讀取 `wallpaperFps`，點選後呼叫 `ctx.settings.setWallpaperFps(24)`。桌布和實例列直接影響啟動器。", "Read current preferences with `ctx.settings.get()`. For example, read `wallpaperFps` and call `ctx.settings.setWallpaperFps(24)` on click. Wallpaper and rail changes affect the launcher."),
      table(["ctx.settings", t("用途","用途","Purpose")], [
        pair("setWallpaperFps(24)", "动态壁纸上限。0 静止，或 12、15、24、30、45、60 FPS，默认 30。", "動態桌布上限。0 靜止，或 12、15、24、30、45、60 FPS，預設 30。", "Wallpaper cap. Use 0 for still or 12, 15, 24, 30, 45 or 60 FPS. Default 30."),
        pair("setInstanceRailCentered(true)", "实例栏是否居中。", "實例列是否置中。", "Center the instance rail."),
        pair("setAccessibilityEnabled(true)", "启用新实例首次启动时的辅助预设。关闭时仍可保存预设。", "啟用新實例首次啟動時的輔助預設。關閉時仍可儲存預設。", "Apply accessibility presets on first launch. Presets can be saved while off."),
        pair("setGameSystemLanguage(true)", "游戏初始语言跟随系统，不返回系统语言。", "遊戲初始語言跟隨系統，不會傳回系統語言。", "Match the initial game language to the system without exposing the system locale."),
        pair("setMonochromeLogo(true)", "游戏加载时使用深色标志背景。", "遊戲載入時使用深色標誌背景。", "Use a dark logo background during game loading."),
        pair("setDisableNarratorHotkey(true)", "禁用游戏中的旁白快捷键。", "停用遊戲中的朗讀程式快速鍵。", "Disable the in-game narrator shortcut."),
        pair("setShowSplash(true)", "设为 true 显示游戏主菜单的闪烁标语。", "設為 true 顯示遊戲主選單的閃爍標語。", "Set true to show splash text on the game menu."),
        pair("setSkipOnboarding(true)", "跳过游戏首次启动的辅助功能引导。", "略過遊戲首次啟動的輔助使用導覽。", "Skip the game’s first-run accessibility prompt."),
        pair("setToggleSprint(true)", "切换疾跑模式，true 为切换，false 为按住。", "切換疾跑模式，true 為切換，false 為按住。", "Use toggle sprint when true or hold to sprint when false."),
        pair("setToggleSneak(true)", "切换潜行模式，true 为切换，false 为按住。", "切換潛行模式，true 為切換，false 為按住。", "Use toggle sneak when true or hold to sneak when false."),
        pair("setMouseSide(1)", "切换视角。0 为 F5，1 为鼠标 4，2 为鼠标 5。无侧键时回到 F5。", "切換視角。0 為 F5，1 為滑鼠 4，2 為滑鼠 5。無側鍵時改用 F5。", "Perspective key. 0 for F5, 1 for mouse 4 or 2 for mouse 5. Falls back to F5 without side buttons.")
      ]),
      note("辅助预设包括视野、画面效果等。未游玩且未初始化的实例首次启动时才按游戏版本应用，保留已有设置。关闭 accessibilityEnabled 后仍可保存偏好。读取偏好不会返回实际系统语言、硬件或账号资料。", "輔助預設包含視野、畫面效果等。未遊玩且未初始化的實例首次啟動時才依遊戲版本套用，保留既有設定。關閉 accessibilityEnabled 後仍可儲存偏好。讀取偏好不會傳回實際系統語言、硬體或帳號資料。", "Accessibility presets include FOV and screen effects. They apply only on first launch of an unplayed, uninitialized instance, subject to game version. Existing settings are preserved. You can save them with accessibilityEnabled off. Reading preferences reveals no actual system language, hardware or account data."),
      links(method("ctx.settings.get"), ["#motion/timing",t("帧率与暂停","影格率與暫停","Frame rate and pauses")]),
      topic("catalog", "搜索模组并打开详情", "搜尋模組並開啟詳細資料", "Search for mods and open details"),
      p("按回车或点 Search 搜索。只缓存前五个项目要显示的字段。玩家点选后，把服务返回的项目 ID 和类型传回启动器。也可在自绘界面中直接请求安装。", "按 Enter 或點 Search 搜尋。只快取前五個項目的必要欄位。玩家點選後，把服務回傳的專案 ID 和類型傳回啟動器。也可在自繪介面直接要求安裝。", "Press Enter or click Search. Cache only the fields needed for the first five projects. Send the returned project ID and type to the launcher on selection. For a custom release picker, request installation directly from your layout."),
      code("permissions · catalog", '["catalog.read"]'),
      code("main.js · catalog", `async function main(ctx) {
  const { event, form, state } = ctx;
  if (event.id === "query" || event.id === "search") {
    try {
      const query = [...(form.query || "").trim()].slice(0, 96).join("");
      const page = await ctx.catalog.search(query, { type: "mod", limit: 5 });
      state.hits = page.items.map(({ id, type, title }) => ({ id, type, title }));
      state.message = String(page.total) + " results";
    } catch { state.message = "Search failed. Try again later."; }
  }
  const rows = (state.hits || []).map((item, i) => {
    const id = "open" + i;
    if (event.id === id) ctx.catalog.open(item.id, item.type, "modrinth");
    return ui.button(id, [...item.title].slice(0, 60).join(""));
  });
  return ui.page("Modrinth", [
    ui.row(ui.input("query", "Mod"), ui.button("search", "Search")),
    ui.text(state.message || "Enter a name or browse popular mods"),
    ...rows
  ]);
}`),
      p("翻页用 offset 和 limit。只有 offset + limit 小于 total 且不超过 10000 时才请求下一页。加载失败时保留旧结果，等玩家重试。", "翻頁使用 offset 和 limit。僅在 offset + limit 小於 total 且不超過 10000 時要求下一頁。載入失敗時保留舊結果，等待玩家重試。", "For pagination, fetch the next page only if offset + limit is below total and at most 10000. Retain results on failure and wait for a manual retry."),
      links(["#downloads/files",t("在自己的界面安装","在自己的介面安裝","Install in your own layout")], ["#details/design", t("设计自己的详情页","設計自己的詳細資料頁","Design project details")]),
      topic("tasks", "查看任务和取消请求", "查看工作與取消要求", "Task status and cancellation"),
      code("permissions · tasks", '["tasks.read", "tasks.cancel"]'),
      code("main.js · tasks", `function main(ctx) {
  const { state, event, tasks } = ctx;
  ctx.observe("tasks");
  const previous = state.target && tasks.get(state.target);
  if (event.type === "action" && event.id === "cancel" && previous?.status === "running")
    tasks.cancel(previous.id);
  const task = tasks.active()[0];
  state.target = task?.id ?? null;
  return ui.page("Tasks", [
    ui.metric("Running", tasks.summary().running),
    ui.text(task?.title || "Idle"),
    task?.fraction == null ? ui.text(task?.downloaded || "—") : ui.progress("Progress", task.fraction),
    ui.button("cancel", "Cancel", "danger", !!task)
  ]);
}`),
      p("取消前复查上次显示的 ID，避免误取消刚排到首位的任务。进度可能未知，不能把未知显示成 0%。只读面板可删除取消逻辑和 tasks.cancel 权限。", "取消前檢查上次顯示的 ID，避免誤取消剛排到首位的工作。進度可能未知，請勿顯示為 0%。唯讀面板可移除取消邏輯與 tasks.cancel 權限。", "Recheck the ID last shown so a new first task cannot be canceled by mistake. Unknown progress is different from 0%. For read-only use, remove the cancel logic and tasks.cancel permission."),
      p("`ctx.tasks.summary()` 中的 `total` 是任务数，`active` 与 `running` 均为进行中的数量。只有进行中的字节任务计入 `downloadedBytes` 和 `speedBps`。没有字节任务或任一总量未知时，`totalBytes` 为 `null`。", "`ctx.tasks.summary()` 的 `total` 是工作數，`active` 與 `running` 均為進行中的數量。只有進行中的位元組工作計入 `downloadedBytes` 及 `speedBps`。沒有位元組工作或任一總量未知時，`totalBytes` 為 `null`。", "In `ctx.tasks.summary()`, `total` counts tasks. `active` and `running` count work in progress. Only running byte tasks contribute to `downloadedBytes` and `speedBps`. Without those tasks or with any unknown total, `totalBytes` is `null`."),
      p("单项用 `unit` 区分 bytes 和 items。用 `done`、`total`、`speedBps` 计算，`fraction` 可直接传给进度条。数值为 null 时用 `downloaded`、`size`、`speed` 显示文字。", "單項用 `unit` 區分 bytes 和 items。用 `done`、`total`、`speedBps` 計算，`fraction` 可直接傳給進度列。數值為 null 時用 `downloaded`、`size`、`speed` 顯示文字。", "For each task, check `unit` for bytes or items. Calculate with `done`, `total` and `speedBps`. Pass `fraction` directly to a progress bar. Fall back to `downloaded`, `size` and `speed` text for unknown numbers."),
      topic("materials", "取出蓝图材料清单", "取得藍圖材料清單", "Read blueprint materials"),
      p("先在蓝图中打开材料页，等清单加载完成，再进入扩展。打开时会取得一份快照。未加载或实例变更时可能为空。用 id 识别同一种材料，用 name 显示名称。", "先在藍圖開啟材料頁，等清單載入完成再進入擴充功能。開啟時取得快照。未載入或實例變更時可能為空。用 id 辨識材料、name 顯示名稱。", "Open the blueprint materials view and wait for it to load before entering the extension. The snapshot may be empty before loading or after an instance change. Identify materials by id and display name."),
      code("permissions · materials", '["blueprints.read"]'),
      code("main.js · materials", `function main(ctx) {
  const items = ctx.blueprints.materials();
  const top = items.slice().sort((a, b) => b.count - a.count).slice(0, 12);
  return ui.page("Materials", top.length
    ? top.map(m => ui.metric(m.name, m.count))
    : [ui.text("Open a blueprint material list first.")]);
}`),
      links(src("instance-kit"),src("materials"),["#ref/services",title("services")])
    ].join("");
    case "downloads": return [
      topic("start", "把安装按钮接到下载任务", "將安裝按鈕連至下載工作", "Connect an Install button to a real task"),
      p("在自己的页面显示名称、来源、版本和目标实例。玩家点击安装后提交所选 ID。启动器核对兼容性并直接排队，复用下载设置与缓存。", "在自己的頁面顯示名稱、來源、版本及目標實例。玩家點選安裝後送出所選 ID。啟動器核對相容性並直接排入佇列，沿用下載設定及快取。", "Show the name, source, version and destination in your page. Submit the selected IDs on Install. Lumina checks compatibility and queues the task directly using its download settings and cache."),
      table([t("目标","目標","Goal"),t("调用","呼叫","Call"),t("所需权限","所需權限","Permissions")], [
        [t("查游戏与加载器","查詢遊戲及載入器","Game and loader versions"),"ctx.versions.minecraft / loaders","versions.read"],
        [t("新建实例","新增實例","New instance"),"ctx.install.create","versions.read + game.install"],
        [t("安装或调整加载器","安裝或變更載入器","Add or update a loader"),"ctx.install.loader","versions.read + game.install + instances.read"],
        [t("查项目与文件","查詢專案及檔案","Projects and releases"),"ctx.catalog.search / versions","catalog.read"],
        [t("模组、光影包、资源包","模組、光影包、資源包","Mod, shader or resource pack"),"ctx.install.content","catalog.read + content.install + instances.read"],
        [t("整合包","整合包","Modpack"),"ctx.install.modpack","catalog.read + content.install"]
      ]),
      note("每个 `ctx.install` 调用都要真实 `action`，一次只能提交一个。只能传公开的版本与标识，不传下载链接、文件路径、目录、密钥或启动参数。调用返回 `void`，玩家仍可取消。", "每次呼叫 `ctx.install` 都需要真正的 `action`，一次只能提交一項。僅傳公開的版本與識別碼，不傳下載連結、檔案路徑、目錄、金鑰或啟動參數。呼叫回傳 `void`，玩家仍可取消。", "Each `ctx.install` call requires a real `action` and consumes its single effect. Pass versions and IDs only. No download URL, file path, directory, key or launch arguments. The return type is `void`. Players can still cancel."),
      topic("game", "选 Minecraft 版本并创建实例", "選擇 Minecraft 版本並建立實例", "Pick a Minecraft version and create an instance"),
      p("以下三个片段分别替换 `blank` 的 `main.js`。把对应权限数组写入 `lumina.json`。先输入实例名，用放大镜筛选正式版，点击带版本号的「创建」按钮。", "下列三段程式碼分別取代 `blank` 的 `main.js`。將對應權限陣列填入 `lumina.json`。先輸入實例名稱，用放大鏡篩選正式版，再點選含版本號的「建立」按鈕。", "Each of the next three recipes replaces `main.js` in `blank`. Copy its permissions array into `lumina.json`. Enter an instance name, search for a release and choose Create on a specific version."),
      code("permissions · create", '["versions.read","game.install"]'),
      code("main.js · create", `/** @param {LuminaContext} ctx */
async function main(ctx) {
  const { event, state: s, form } = ctx;
  const key = event.type === "action" ? event.id : "";
  const add = ctx.t({ "zh-CN": "创建", "zh-TW": "建立", en: "Create" });
  const name = (form.name || "").trim();
  const index = (s.ids || []).findIndex((_, i) => key === "mc." + i);
  if (index >= 0 && name && !s.stale) ctx.install.create({ name, mcVersion: s.ids[index] });
  if (!s.ids || key === "query" || key === "find" || key === "next") {
    if (key !== "next") s.query = (form.query || "").trim();
    const page = await ctx.versions.minecraft({
      channel: "release", query: s.query, limit: 6,
      offset: key === "next" ? s.next : 0
    });
    s.ids = page.items.map(item => item.id);
    s.next = page.next;
    s.stale = page.stale;
  }
  return ui.page("Minecraft", [
    ui.input("name", ctx.t({ "zh-CN": "实例名", "zh-TW": "實例名", en: "Instance name" })),
    ui.row(ui.input("query", "1.21"), ui.button("find", "⌕")),
    ui.text(s.stale ? ctx.t({ "zh-CN": "缓存", "zh-TW": "快取", en: "Cached" }) : "Minecraft"),
    ...(index >= 0 && !name ? [ui.text(ctx.t({ "zh-CN": "请填写名称", "zh-TW": "請填寫名稱", en: "Name required" }), "warning")] : []),
    ...s.ids.map((id, i) => ui.button("mc." + i, add + " · " + id.slice(0, 96), "primary", !s.stale)),
    ui.button("next", "→", "secondary", s.next != null)
  ]);
}`),
      p("不填 `channel` 查询全部。四个值为 `release` 正式版、`snapshot` 快照、`history` 历史版、`fools` 愚人节版。游戏和加载器的 `query` 忽略大小写，去除首尾空白后最多 80 字符。`offset` 为 0–16384，`limit` 为 1–128，默认 40。`next` 为 null 时停止。", "省略 `channel` 查詢全部。四個值為 `release` 正式版、`snapshot` 快照、`history` 歷史版、`fools` 愚人節版。遊戲和載入器的 `query` 不區分大小寫，去除前後空白後最多 80 個字元。`offset` 為 0–16384，`limit` 為 1–128，預設 40。`next` 為 null 時停止。", "Omit `channel` for all, or choose `release`, `snapshot`, `history` or `fools`. Game and loader queries match case-insensitively and accept up to 80 trimmed characters. `offset` is 0–16384. `limit` is 1–128, default 40. Stop when `next` is null."),
      p("新实例名去除首尾空白后为 1–64 个字符。创建原版只传 `name` 和 `mcVersion`。带加载器时追加 `loader` 和 `loaderVersion`，两个字段必须同时提供。", "新實例名稱去除前後空白後為 1–64 個字元。建立原版只傳 `name` 和 `mcVersion`。含載入器時另傳 `loader` 和 `loaderVersion`，兩個欄位須一起提供。", "Trim the name to 1–64 characters. Vanilla creation needs only `name` and `mcVersion`. For a modded instance supply both `loader` and `loaderVersion`."),
      topic("loader", "更改当前实例的加载器版本", "變更目前實例的載入器版本", "Change the current instance’s loader version"),
      p("示范用 Fabric。可查 `fabric`、`quilt`、`forge`、`neoforge`。把加载器类型与游戏版本一起交给 `loaders`，不要拼接版本号。已有加载器只允许同系列调整。", "以下使用 Fabric。可查詢 `fabric`、`quilt`、`forge`、`neoforge`。將載入器類型及遊戲版本直接傳給 `loaders`，請勿拼接版本號。已有載入器僅能調整同系列版本。", "This recipe uses Fabric. Query `fabric`, `quilt`, `forge` or `neoforge` with the exact Minecraft ID. Pass the version string through unchanged. Existing installations can only switch versions within the same family."),
      code("permissions · loader", '["versions.read","game.install","instances.read"]'),
      code("main.js · loader", `/** @param {LuminaContext} ctx */
async function main(ctx) {
  const { event, state: s } = ctx;
  const current = ctx.instances.current();
  const none = ctx.t({ "zh-CN": "请选择实例", "zh-TW": "請選取實例", en: "Select an instance" });
  if (!current) return ui.page("Fabric", [ui.text(none)]);
  const key = event.type === "action" ? event.id : "";
  if (current.loader && current.loader.toLowerCase() !== "fabric")
    return ui.page("Fabric", [ui.text(current.loader + " ≠ Fabric")]);
  const token = [current.id, current.mcVersion, current.loader].join("|");
  if (s.token !== token || key === "refresh") {
    const page = await ctx.versions.loaders(current.mcVersion, "fabric", { limit: 8 });
    s.token = token;
    s.page = page;
  } else if (!current.running && !s.page.stale) {
    const item = s.page.items.find((_, i) => key === "choose." + i);
    if (item) ctx.install.loader("fabric", item.version);
  }
  const title = current.name + " · Fabric";
  const page = s.page;
  const empty = page.unsupported
    ? ctx.t({ "zh-CN": "不支持这个版本", "zh-TW": "不支援此版本", en: "Unsupported" })
    : ctx.t({ "zh-CN": "没有匹配版本", "zh-TW": "沒有符合的版本", en: "No results" });
  return ui.page(title, [
    ui.text(current.mcVersion + (page.stale ? " · Cache" : "")),
    ...page.items.map((item, i) => ui.button("choose." + i, item.version.slice(0, 100), "primary", !current.running && !page.stale)),
    ...(!page.items.length ? [ui.text(empty)] : []),
    ui.button("refresh", "↻")
  ]);
}`),
      p("`unsupported` 表示已确认不支持。仅筛选不到时让玩家清空过滤条件。`stale` 表示旧缓存，可浏览，安装前需刷新。没有可用缓存的网络错误应显示重试。", "`unsupported` 代表已確認不支援。僅篩選不到時讓玩家清除篩選。`stale` 代表舊快取，可瀏覽，安裝前必須更新。網路失敗又沒有可用快取時，顯示重試選項。", "`unsupported` means a known unsupported combination. An empty filter result calls for clearing filters. Treat `stale` data as browse-only and refresh before installing. Offer retry for network errors without cached data."),
      topic("catalog", "选择资源来源与分类", "選擇資源來源與分類", "Choose providers and categories"),
      p("先调用 `await ctx.catalog.sources()`。始终可用的是 `modrinth`。只有宿主已获授权并启用时才会出现 `curseforge`。只用返回的来源，切换时清空筛选、项目、文件和分页。看不到的来源不要代查，也不用申请 `network`。", "先呼叫 `await ctx.catalog.sources()`。一定可用的是 `modrinth`。只有宿主取得授權並啟用時才會出現 `curseforge`。只用傳回的來源，切換時清空篩選、專案、檔案及分頁。不要代查未顯示的來源，也不需申請 `network`。", "Call `await ctx.catalog.sources()` first. `modrinth` is always available. `curseforge` appears only with an enabled, authorized host. Offer only the returned providers. Reset filters, projects, files and offsets on a provider change. No `network` grant is needed."),
      table([t("方法","方法","Method"),t("填写规则","填寫規則","Rules")],[
        pair("categories(type, source)", "取同一来源、同一类型的分类标识。显示名可翻译，传回的标识保留大小写。CurseForge 示例为 worldgen.biomes。", "取得同一來源、同一類型的分類識別碼。顯示名稱可翻譯，傳回的識別碼保留大小寫。CurseForge 範例為 worldgen.biomes。", "Get category IDs for this type and provider. Translate display names separately. Preserve ID case, for example worldgen.biomes on CurseForge."),
        pair("search(text, filters)", "text 最多 96 字符。空串浏览热门。分类最多 8 个。offset 0–10000，limit 1–20，默认 10。CurseForge 还需 offset + limit ≤ 10000。", "text 最多 96 個字元。空字串瀏覽熱門。最多 8 個分類。offset 0–10000，limit 1–20，預設 10。CurseForge 另需 offset + limit ≤ 10000。", "Up to 96 characters and 8 categories. An empty query lists popular items. offset 0–10000. limit 1–20, default 10. CurseForge also requires offset + limit ≤ 10000."),
        pair("versions(id, options)", "用项目 ID 查询文件。query 匹配名称和版本号，最多 80 字符。offset 0–16384，limit 1–64，默认 20。用 next 翻页。files 仅适合最多 32 项，超过报 too_large。", "用專案 ID 查詢檔案。query 比對名稱與版本號，最多 80 個字元。offset 0–16384，limit 1–64，預設 20。用 next 翻頁。files 僅適用於最多 32 項，超出會回報 too_large。", "Query files by project ID. query matches file names and versions up to 80 search characters. offset 0–16384. limit 1–64, default 20. Follow next. files raises too_large above 32 matches."),
        pair("CurseForge", "只收无前导零的正整数 ID 字符串。加载器限四个受支持的系列。无搜索词时，页内可用数可能小于来源总数。有搜索词且过滤范围超 250 项时，先限定游戏版本或加载器。", "僅接受無前置零的正整數 ID 字串。載入器限四個支援系列。無關鍵字時，可用筆數可能小於來源總數。有關鍵字且篩選範圍超過 250 筆時，先限定遊戲版本或載入器。", "Pass positive decimal ID strings with no leading zeros. Use one of the four supported loader families. Some files may be unavailable within a page. With a keyword, narrow matches to at most 250 files by game or loader first.")
      ]),
      topic("filters", "多选筛选与已装标记", "多選篩選與已安裝標記", "Filter multiple values and mark installed Mods"),
      p("搜索同时兼容多个版本或加载器的候选项目时，给 `search` 传 `gameVersions`（1–12）和 `loaders`（1–8）。同组匹配任意一项，跨组同时满足。一次提交，不要为每个组合发送请求。", "搜尋多個版本或載入器的候選專案時，給 `search` 傳入 `gameVersions`（1–12）與 `loaders`（1–8）。同組符合任一項，跨組同時符合。一次送出，不必為每個組合發出請求。", "In `search`, supply `gameVersions` (1–12) and `loaders` (1–8) to match any value per group and all groups together. Submit one search instead of one request for each combination."),
      code("permissions · filters", '["catalog.read", "instances.read", "content.read"]'),
      code("main.js · filters", `async function main(ctx) {
  const target = ctx.instances.current();
  if (!target) return ui.page("Mods", [ui.text("${t("未选择实例","未選擇實例","No instance selected")}")]);
  const { items } = await ctx.catalog.search("map", {
    type: "mod", gameVersions: ["1.21.1", "1.20.1"],
    loaders: ["fabric", "quilt"], limit: 10
  });
  const local = items.length ? await ctx.catalog.installed(items, target.id) : [];
  const rows = items.map((project, index) => {
    const file = local[index];
    const tag = !file ? "" : file.enabled ? "${t("已启用","已啟用","Enabled")}" : "${t("已停用","已停用","Disabled")}";
    return ui.text([project.title, tag].filter(Boolean).join(" · "));
  });
  return ui.page(target.name, rows.length ? rows : [ui.text("${t("无结果","無結果","No results")}")]);
}`),
      p("同一字段的单数和复数形式不能混用。不限时省略，禁止空数组和 null。按去重前长度计数。`files`、`versions` 仍只接受单个版本和加载器，安装前按真实目标再筛选。", "同一欄位的單數與複數形式不可混用。不限時省略，禁止空陣列及 null。依去重前長度計數。`files`、`versions` 仍只接受單一版本和載入器，安裝前依實際目標再篩選。", "Never combine a singular key with its plural. Omit unrestricted filters. Empty arrays and null are invalid. Limits apply before deduplication. `files` and `versions` accept one game version and one loader. Recheck against the installation target."),
      p("`installed` 可指定任一实例。传 1–64 个模组搜索结果或 `{ source, id }`，必须用正式项目 ID。按输入顺序返回，保留重复项。多个匹配优先启用的文件，再按文件名选取。仅查本地绑定，即使来源离线也能读取可用记录。", "`installed` 可指定任一實例。傳入 1–64 個模組搜尋結果或 `{ source, id }`，必須用正式專案 ID。依輸入順序回傳，保留重複項。多個相符時優先啟用的檔案，再依檔名選取。只查本機綁定，即使來源離線也能讀取可用紀錄。", "Use `installed` for any known instance with 1–64 Mod search results or `{ source, id }` pairs using canonical project IDs. Results keep order and duplicates. Enabled files take priority, then filename. The lookup uses available local bindings even when the provider is offline."),
      note("null 表示没有可靠的本地绑定，可能有尚未识别的手动安装文件。要确认具体版本，查 status 的 exact。installed 也包括同项目或同名文件占用。", "null 表示沒有可靠的本機綁定，可能有尚未辨識的手動安裝檔案。要確認特定版本，查 status 的 exact。installed 也包含同專案或同名檔案占用。", "Null means no verified binding. An unidentified manual install may exist. To verify a specific file, check exact in status. installed also includes a matching project or a filename collision."),
      links(method("ctx.catalog.installed"),method("ctx.catalog.status")),
      topic("files", "从搜索结果直接安装", "從搜尋結果直接安裝", "Install from your own search results"),
      p("输入关键词后，点击一种资源类型。选择项目后，点击具体版本即可请求安装。示例用当前实例。自制目标选择器可用 `ctx.instances.list()`，选择后绑定准确的 `instanceId`。切换实例要重新查询兼容版本。", "輸入關鍵字後點選資源類型。選擇專案後，點選指定版本即可要求安裝。範例使用目前實例。自訂目標選擇器可用 `ctx.instances.list()`，選取後記住正確的 `instanceId`。切換實例時請重新查詢相容版本。", "Enter a keyword and select a resource type. Pick a project, then a release to request installation. This recipe targets the current instance. For a destination picker use `ctx.instances.list()` and bind the chosen `instanceId`. Recheck compatibility on target changes."),
      code("permissions · files", '["catalog.read","content.install","instances.read"]'),
      code("main.js · files", `/** @param {LuminaContext} ctx */
async function main(ctx) {
  const { event, state: s, form } = ctx;
  const key = event.type === "action" ? event.id : "";
  const current = ctx.instances.current();
  const canMod = !!current && ["fabric", "quilt", "forge", "neoforge"].includes(current.loader.toLowerCase());
  const types = ["mod", "shader", "resourcepack", "modpack"];
  const target = [current?.id, current?.mcVersion, current?.loader].join("|");
  if (!s.sources || event.type === "context") s.sources = await ctx.catalog.sources();
  s.source ??= "modrinth";
  const source = s.sources.find(id => key === "src." + id);
  if (source || (s.target && s.token !== target) || !s.sources.includes(s.source)) {
    if (source) s.source = source;
    s.hits = s.files = s.target = null;
  } else if (key === "mod" || key === "shader" || key === "resourcepack" || key === "modpack") {
    if (key !== "modpack" && (!current || (key === "mod" && !canMod)))
      return ui.page("Minecraft", [ui.text("—")]);
    const query = (form.q || "").trim();
    /** @type {LuminaCompatibility} */
    const filter = key === "modpack" || !current ? {} : { gameVersion: current.mcVersion };
    if (key === "mod" && current) filter.loader = current.loader.toLowerCase();
    const result = await ctx.catalog.search(query, {
      type: key, source: s.source, limit: 5, ...filter
    });
    s.target = key === "modpack" ? null : current?.id;
    s.token = target;
    s.filter = filter;
    s.hits = result.items.map(({ id, type, title, source }) => ({ id, type, title, source }));
    s.files = null;
  } else {
    const pick = (s.hits || []).find((_, i) => key === "project." + i);
    if (pick || (key === "next" && s.next != null)) {
      const project = pick || s.project;
      const page = await ctx.catalog.versions(project.id, {
        source: project.source, ...s.filter, offset: pick ? 0 : s.next, limit: 5
      });
      s.project = project;
      s.files = page.items.map(({ source, projectId, id, version }) =>
        ({ source, projectId, fileId: id, version }));
      s.next = page.next;
    }
    const file = (s.files || []).find((_, i) => key === "install." + i);
    if (file) {
      const { source, projectId, fileId } = file;
      const type = s.project.type;
      if (type === "modpack") ctx.install.modpack({ source, projectId, fileId });
      else if (current && current.id === s.target && !current.running)
        ctx.install.content({ source, projectId, fileId, type, instanceId: current.id });
    }
  }
  const cut = text => [...text].slice(0, 58).join("");
  const add = ctx.t({ "zh-CN": "安装", "zh-TW": "安裝", en: "Install" });
  return ui.page(s.source, [
    ui.row(...s.sources.map(id => ui.button("src." + id, id))),
    ui.input("q", "Minecraft"),
    ui.row(...types.map(type => ui.button(type, type, "secondary",
      type === "modpack" || (type === "mod" ? canMod : !!current)))),
    ...(s.hits && !s.hits.length ? [ui.text("0")] : []),
    ...(s.hits || []).map((item, i) => ui.button("project." + i, cut(item.title))),
    ...(s.files ? [
      ui.text(cut(s.project.title) + (s.target ? " · " + current?.name : "")),
      ...(!s.files.length ? [ui.text("0")] : []),
      ...s.files.map((file, i) => ui.button("install." + i,
        add + " · " + cut(file.version), "primary", !s.target || !current?.running)),
      ui.button("next", "→", "secondary", s.next != null)
    ] : [])
  ]);
}`),
      table([t("资源类型","資源類型","Type"),t("安装要求","安裝要求","Installation")],[
        pair("mod", "游戏版本和已装加载器都要匹配。仅模组接受 dependencies，默认 true。若允许跳过依赖，提交前让玩家明确选择。", "遊戲版本和已裝載入器皆須符合。僅模組接受 dependencies，預設 true。若允許略過相依項，提交前讓玩家明確選擇。", "Match both game and installed loader. Only mods accept dependencies, default true. Make skipping dependencies an explicit player choice."),
        pair("shader · resourcepack", "精确匹配目标的游戏版本。不传 dependencies。", "精確符合目標遊戲版本。省略 dependencies。", "Match the exact game version. Omit dependencies."),
        pair("modpack", "只传来源、项目与文件 ID。若已授予 packs.import，在本页预览并导入。否则使用启动器自带预览。", "僅傳入來源、專案及檔案 ID。若已授予 packs.import，在本頁預覽及匯入。否則使用啟動器內建預覽。", "Pass source, project and file IDs only. With packs.import preview and import on this page. Otherwise use the launcher’s preview."),
      ]),
      note("用 `ctx.catalog.open` 可打开玩家选定的详情布局。自定义详情内的封面、正文、依赖和安装控件见下一章。", "用 `ctx.catalog.open` 可開啟玩家選定的詳細資料配置。下一章介紹如何自訂封面、內文、相依項及安裝控制項。", "Use `ctx.catalog.open` for the player’s selected details layout. The next chapter covers custom artwork, body, dependencies and install controls."),
      links(["#details/start",title("details")]),
      note("独立预览里点安装，在「事件」面板选择「完成模拟」或「取消」。浏览器不下载游戏文件。", "在獨立預覽中點選安裝，於「事件」面板選擇「完成模擬」或「取消」。瀏覽器不下載遊戲檔案。", "In the standalone preview, click Install, then use Events to finish or cancel the simulation. No game files are downloaded."),
      topic("tasks", "跟踪下载进度", "追蹤下載進度", "Track download progress"),
      p("任务列表需要 `tasks.read`。每次绘制时声明 `ctx.observe(\"tasks\")`，收到 `change` 后重读 `ctx.tasks.list()`。用任务 ID 区分并发下载。`percent` 为 null 时显示已传大小或速率。取消另需 `tasks.cancel` 和真实点击。", "工作清單須有 `tasks.read`。每次繪製時宣告 `ctx.observe(\"tasks\")`，收到 `change` 後重新讀取 `ctx.tasks.list()`。以工作 ID 區分同時下載的項目。`percent` 為 null 時顯示已傳大小或速率。取消另需 `tasks.cancel` 以及真正點選。", "Grant `tasks.read`. Call `ctx.observe(\"tasks\")` on each render and reread `ctx.tasks.list()` on `change`. Use task IDs to distinguish concurrent downloads. When `percent` is null show size or speed. Cancellation requires `tasks.cancel` and a separate click."),
      note("不要把最近的任务当成自己的任务。若只需要打开任务中心，另放一个按钮，点击后调用 `ctx.navigate(\"taskCenter\")`。`ctx.native.dialog(\"tasks\")` 直接使用原生任务中心。", "不要把最近的工作當成自己的工作。若只需開啟工作中心，另設按鈕，點選後呼叫 `ctx.navigate(\"taskCenter\")`。`ctx.native.dialog(\"tasks\")` 直接使用原生工作中心。", "Avoid associating the newest task with a request by assumption. To show the task center on a separate click, use `ctx.navigate(\"taskCenter\")`. For the original dialog use `ctx.native.dialog(\"tasks\")`."),
      links(["#launcher/tasks",t("按任务 ID 取消","依工作 ID 取消","Cancel by task ID")],["#lifecycle/observe",t("订阅变化","訂閱變更","Subscribe to updates")])
    ].join("");
    case "packs": return [
      topic("import", "在自己的页面预览并导入", "在自訂頁面預覽及匯入", "Preview and import on your page"),
      p("本地选包只需 `packs.import`。用 `pick()` 打开系统选择器，玩家选择 .mrpack 或 .zip。收到 `packs` 变化后查看 `preview()`。仅在 `ready` 时显示包名、游戏版本和加载器，并让玩家点击导入。", "本機選取只需 `packs.import`。用 `pick()` 開啟系統選擇器，讓玩家選取 .mrpack 或 .zip。收到 `packs` 變更後查看 `preview()`。只有 `ready` 才顯示套件名、遊戲版本及載入器，供玩家點選匯入。", "For a local pack, request only `packs.import`. Call `pick()` to let the player choose a .mrpack or .zip file. Refresh `preview()` on `packs` changes. Only when `ready` show the title, game and loader, then enable Import."),
      code("permissions · packImport", '["packs.import"]'),
      code("main.js · packImport", `async function main(ctx) {
  ctx.observe("packs");
  const { packs, state, event } = ctx;
  const { status, code, pack } = await packs.preview();
  const action = event.type === "action" ? event.id : "";
  const busy = ["picking", "downloading", "importing"].includes(status);
  if (action === "pick" && !busy) packs.pick();
  if (action === "discard" && (pack || busy)) packs.discard();
  if (action === "import" && pack && state.shown === pack.id) {
    packs.import(pack.id, { pinMods: true });
  }
  state.shown = pack?.id ?? null;
  const rows = [
    ui.button("pick", "${t("选择整合包","選取整合包","Choose modpack")}", "secondary", !busy),
    ui.text(code || status)
  ];
  if (pack) {
    rows.push(ui.heading(pack.name));
    rows.push(ui.text([pack.mcVersion, pack.loader, pack.loaderVersion].filter(Boolean).join(" · ")));
    rows.push(ui.button("import", "${t("导入","匯入","Import")}", "primary"));
  }
  if (busy || pack) rows.push(ui.button("discard", "${t("取消","取消","Cancel")}"));
  return ui.page("${t("整合包","整合包","Modpacks")}", rows);
}`),
      p("导入时只传刚才显示的 `pack.id`。`name` 省略时沿用预览名，另填须去除首尾空白后为 1–64 字符、单行且无控制和双向控制符。`pinMods` 默认 true，锁定模组版本。创建实例后不自动切换。", "匯入時只傳剛才顯示的 `pack.id`。省略 `name` 時沿用預覽名稱，另填須去除頭尾空白後為 1–64 字元、單行且無控制及雙向控制字元。`pinMods` 預設 true，鎖定模組版本。建立實例後不自動切換。", "Pass the `pack.id` most recently shown. Omit `name` to use the preview title or give 1–64 trimmed characters on one line without control or bidi control characters. `pinMods` defaults to true to pin Mod versions. Import preserves the current selection."),
      note("MultiMC 的显示名可能来自本机文件名，扩展统一看到 Modpack。加载器为 fabric、quilt、forge、neoforge 或 null。", "MultiMC 的顯示名稱可能來自本機檔名，擴充功能統一看到 Modpack。載入器為 fabric、quilt、forge、neoforge 或 null。", "MultiMC titles can derive from local filenames, so scripts receive Modpack. Loader is fabric, quilt, forge, neoforge or null."),
      table([t("状态","狀態","State"),t("处理方式","處理方式","What to do")],[
        pair("idle · picking · downloading", "等待选包或下载。重新选包会取代之前就绪的草稿。", "等待選取或下載。重新選取會取代先前就緒的草稿。", "Wait for selection or download. Picking again replaces a ready draft."),
        pair("ready · importing", "只有 ready 时有 pack。导入后继续监听，受理不等于完成。", "只有 ready 時有 pack。匯入後繼續監聽，受理不代表完成。", "Only ready exposes pack. Keep observing after submission until import actually finishes."),
        pair("completed · cancelled · failed", "完成、取消或失败。失败可读 code。discard 取消正在进行的工作，或清除静止草稿，不删除原文件和已创建实例。", "完成、取消或失敗。失敗可讀取 code。discard 取消進行中的工作，或清除靜止草稿，不刪除原始檔案和已建立實例。", "Read code on failure. discard cancels pending work or clears an inactive draft. It leaves the original file and any created instance intact.")
      ]),
      p("从资源页下载仍用 `ctx.install.modpack` 和 `catalog.read + content.install`。再授予 `packs.import` 后在本页等到 ready。仅下载时使用启动器自带导入预览。要替换导入入口，可在 `ui.scene` 包上声明 `contributes.pages` 包含 `importModpack`。", "從資源頁下載仍用 `ctx.install.modpack` 和 `catalog.read + content.install`。另授予 `packs.import` 後在本頁等到 ready。僅下載時使用啟動器內建匯入預覽。若要替換匯入入口，可在 `ui.scene` 套件的 `contributes.pages` 加入 `importModpack`。", "For a catalog download use `ctx.install.modpack` with `catalog.read + content.install`. Add `packs.import` and wait for ready on this page. Without it the launcher handles preview. To replace the import entry, include `importModpack` in `contributes.pages` on a `ui.scene` package."),
      p("桌面端选用你的 `importModpack` 页并授予 `packs.import` 后，用户可把 `.mrpack` 或 `.zip` 拖入窗口。用 `ctx.observe(\"packs\")` 监听，再用 `await ctx.packs.preview()` 读取预览。宿主不会自动安装或传出路径。再次拖入不会覆盖待确认的包。", "桌面版選用你的 `importModpack` 頁面並授予 `packs.import` 後，使用者可將 `.mrpack` 或 `.zip` 拖入視窗。用 `ctx.observe(\"packs\")` 監聽，再用 `await ctx.packs.preview()` 讀取預覽。主程式不會自動安裝或傳出路徑。再次拖入不會覆蓋待確認的套件。", "On desktop, users who select your `importModpack` page and grant `packs.import` can drop a `.mrpack` or `.zip` on the window. Subscribe with `ctx.observe(\"packs\")` and read the preview with `await ctx.packs.preview()`. A drop never installs the pack or exposes its path. Another drop cannot replace a pending preview."),
      links(method("ctx.packs.import"),method("ctx.install.modpack")),
      topic("export", "自定义导出清单", "自訂匯出清單", "Build an export checklist"),
      p("申请 `packs.export + instances.read`。下面用根目录演示逐项勾选、撤销、重置和导出。只编辑启动器的临时选择。保存时由玩家选择位置。另一个实例可用 `ctx.instances.at(id).packs` 调用相同的导出方法。", "申請 `packs.export + instances.read`。下例在根目錄示範逐項勾選、復原、重設與匯出。只編輯啟動器的暫存選取項。儲存時由玩家選擇位置。其他實例可用 `ctx.instances.at(id).packs` 呼叫相同的匯出方法。", "Grant `packs.export + instances.read`. This example edits the temporary selection at the root, with undo, reset and export. The player chooses where to save. For another instance call the same export methods on `ctx.instances.at(id).packs`."),
      code("permissions · packExport", '["instances.read", "packs.export"]'),
      code("main.js · packExport", `async function main(ctx) {
  ctx.observe("instances", "packs");
  const { packs, instances, state, event } = ctx;
  const target = instances.current();
  if (!target) return ui.page("Minecraft", [ui.text("${t("未选择实例","未選擇實例","No instance selected")}")]);
  const key = event.type === "action" && state.owner === target.id ? event.id : "";
  const options = { limit: 8, offset: state.owner === target.id ? state.offset || 0 : 0 };
  let page = await packs.entries(options);
  const saving = page.status === "saving";
  if (saving && key === "cancel") packs.cancelExport();
  if (!saving && key === "save") packs.export("modrinth");
  if (!saving && key === "undo" && page.canUndo) page = await packs.undo(options);
  if (!saving && key === "reset") page = await packs.reset(options);
  const item = page.items.find(row => row.id === state.shown?.[key]);
  if (!saving && item) page = await packs.select(item.id, item.mixed || !item.checked, options);
  if (key === "next" && page.next != null) {
    page = await packs.entries({ ...options, offset: page.next });
  }
  if (key === "prev") {
    page = await packs.entries({ ...options, offset: Math.max(0, page.offset - options.limit) });
  }
  state.owner = target.id;
  state.offset = page.offset;
  state.shown = {};
  const rows = page.items.map((entry, i) => {
    const id = "item." + i;
    state.shown[id] = entry.id;
    const sign = entry.mixed ? "[-]" : entry.checked ? "[x]" : "[ ]";
    return ui.button(id, sign + " " + [...entry.name].slice(0, 56).join(""), "secondary", !saving);
  });
  rows.push(ui.row(
    ui.button("prev", "←", "secondary", page.offset > 0),
    ui.button("next", "→", "secondary", page.next != null),
    ui.button("undo", "${t("撤销","復原","Undo")}", "secondary", page.canUndo && !saving),
    ui.button("reset", "${t("重置","重設","Reset")}", "secondary", !saving)
  ));
  rows.push(saving ? ui.button("cancel", "${t("取消","取消","Cancel")}")
    : ui.button("save", "${t("导出","匯出","Export")} · Modrinth", "primary"));
  rows.push(ui.text(page.code || page.status));
  if (page.report) rows.push(ui.text("${t("文件","檔案","Files")} · " + page.report.files));
  return ui.page(target.name, rows);
}`),
      topic("folders", "进入子目录与处理部分选中", "進入子目錄與處理部分選取", "Browse folders and partial selections"),
      table([t("任务","工作","Task"),t("调用与限制","呼叫及限制","Calls and limits")],[
        pair(t("进入与返回","進入與返回","Enter and go back"), "directory 为 true 时传 entries({ folder: item.id })。返回用 page.parent。根目录省略 folder 或传 null，不传路径或空字符串。", "directory 為 true 時傳入 entries({ folder: item.id })。返回使用 page.parent。根目錄省略 folder 或傳入 null，不傳路徑或空字串。", "For directories call entries({ folder: item.id }). Go up using page.parent. Omit folder or pass null at root. Never send a path or empty string."),
        pair(t("分页","分頁","Paging"), "offset 为 0–65535，limit 为 1–128，默认 64。换目录从 0 开始。next 为 null 时到达末页。翻页保留勾选。", "offset 為 0–65535，limit 為 1–128，預設 64。切換目錄從 0 開始。next 為 null 時到達末頁。翻頁保留勾選。", "Use offset 0–65535 and limit 1–128, default 64. Start each folder at 0. Null next means the last page. Paging preserves selection."),
        pair(t("批量勾选","批次勾選","Batch selection"), "select(ids, checked, options) 接受 1–256 个不同 ID，按顺序应用。先选父目录，再排除子项。后选父目录会覆盖所有后代。", "select(ids, checked, options) 接受 1–256 個相異 ID，依序套用。先選上層目錄，再排除子項目。後選上層會覆寫所有下層。", "select(ids, checked, options) accepts 1–256 distinct IDs in order. Select parents before excluding children. A later parent selection overrides all descendants."),
        pair(t("半选与撤销","半選及復原","Mixed and undo"), "mixed 优先表示部分选中，checked 只表示本项规则。undo 仅一步，按 canUndo 启用。reset 恢复默认选择，也可撤销。", "mixed 優先表示部分選取，checked 只表示本項規則。undo 僅一步，依 canUndo 啟用。reset 還原預設選擇，也能復原。", "Show mixed first for partial selection. checked holds the item’s own rule. Enable a single undo via canUndo. reset restores defaults and is also undoable.")
      ]),
      p("`select`、`undo`、`reset` 返回最新清单，可在 `collection` 事件中调用。`pick`、`import`、`discard`、`export` 和 `cancelExport` 必须分别由真实点击触发。关闭或替换页面后重新获取 ID，不保存完整目录树。", "`select`、`undo`、`reset` 回傳最新清單，可在 `collection` 事件中呼叫。`pick`、`import`、`discard`、`export` 與 `cancelExport` 必須分別由真實點選觸發。關閉或替換頁面後重新取得 ID，不儲存完整目錄樹。", "`select`, `undo` and `reset` return the updated page and can run on `collection` events. `pick`, `import`, `discard`, `export` and `cancelExport` each need their own click. Get fresh IDs after leaving or replacing the page. Avoid storing a whole tree."),
      links(method("ctx.packs.entries"),method("ctx.packs.select")),
      topic("save", "保存与结果", "儲存與結果", "Save and check results"),
      p("`export` 可选 modrinth、curseforge、prism 或 files。未打开过清单时按默认选择保存。游戏运行时可导出，安装中返回 `instance_busy`。可移植格式由启动器匹配来源，CurseForge 未授权且需在线校验时可能返回 `source_unavailable`。", "`export` 可選 modrinth、curseforge、prism 或 files。未開啟過清單時依預設選擇儲存。遊戲執行時可匯出，安裝中回傳 `instance_busy`。可攜格式由啟動器比對來源，CurseForge 未授權且須線上驗證時可能回傳 `source_unavailable`。", "Choose modrinth, curseforge, prism or files. Exporting before opening a checklist uses the defaults. Running games permit export. Installation yields `instance_busy`. Portable formats can require provider matching. A required online CurseForge check without authorization can yield `source_unavailable`."),
      p("监听 `packs` 后重读 `entries()`。保存时为 saving。取消对话框或任务后保留勾选。完成后 `report` 仅含文件、引用、内含模组和跳过项的数量。导入导出不向脚本返回本机路径、文件内容或来源凭据。`files.export` 仅用于导出文本。", "監聽 `packs` 後重讀 `entries()`。儲存時為 saving。取消對話框或工作後保留勾選。完成後 `report` 僅含檔案、參照、內含模組和略過項的數量。匯入匯出不會向指令碼回傳本機路徑、檔案內容或來源憑證。`files.export` 僅供匯出文字。", "Observe `packs` and refresh `entries()`. Saving reports saving. Cancelling the dialog or task preserves choices. A completed `report` contains counts for files, references, bundled Mods and skipped entries. Scripts get no local paths, file contents or provider credentials. `files.export` is for text only."),
      note("浏览器预览在「事件」面板模拟选择、导入和保存，不操作本机文件。", "瀏覽器預覽在「事件」面板模擬選取、匯入及儲存，不操作本機檔案。", "In the browser preview, use Events to simulate selection, import and save. No local files are changed."),
      links(method("ctx.packs.export"),["#launcher/target",t("指定实例","指定實例","Target an instance")])
    ].join("");
    case "details": return [
      topic("start", "接管资源详情和其他面板", "接管資源詳細資料與其他面板", "Replace project details and other sheets"),
      p("只想改搜索结果点开后的页面，声明 `contributes.pages: [\"contentDetail\"]` 即可。需要 `ui.scene` 和 `catalog.read`。玩家在「选择页面」里选定提供方后，原生搜索和扩展搜索均可进入这个详情页。无需接管搜索、导航或主题。", "只想變更搜尋結果點開後的頁面，宣告 `contributes.pages: [\"contentDetail\"]` 即可。需要 `ui.scene` 及 `catalog.read`。玩家在「選擇頁面」指定提供者後，原生搜尋及擴充搜尋皆可開啟此頁。不必接管搜尋、導覽或佈景主題。", "To replace only the screen reached from a search result, declare `contributes.pages: [\"contentDetail\"]` with `ui.scene` and `catalog.read`. When the player selects this provider in Choose pages, native and extension searches can both open your design. Search, navigation and themes can remain unchanged."),
      table([t("打开哪里","開啟位置","Destination"),t("入口","入口","Entry point")],[
        pair("localMod · modVersions", "传完整文件名给 ctx.mods.open 或 openVersions。两页另需 instances.read 和 content.read。", "傳入完整檔名給 ctx.mods.open 或 openVersions。兩頁另需 instances.read 與 content.read。", "Pass the exact filename to ctx.mods.open or openVersions. Both screens need instances.read and content.read."),
        pair("contentDetail", "搜索结果点击调用 ctx.catalog.open(item.id, item.type, item.source)。不能直接 navigate 或把该名称绑定到快捷操作。", "點選搜尋結果時呼叫 ctx.catalog.open(item.id, item.type, item.source)。不可直接 navigate 或將該名稱繫結至快捷操作。", "On a result click use ctx.catalog.open(item.id, item.type, item.source). Direct navigation or binding to the bare name is invalid."),
        pair("createInstance · changeLoader", "用 ctx.navigate 打开玩家选择的实例创建页或加载器页。更改加载器需要当前实例。", "用 ctx.navigate 開啟玩家選擇的實例建立頁或載入器頁。變更載入器需要目前實例。", "Use ctx.navigate for the player’s chosen instance or loader screen. Changing a loader requires a current instance."),
        pair("taskCenter · importModpack", "可重做任务中心与导入页。用 packs.import 自定义预览。选择本机文件仍用系统对话框。", "可重做工作中心與匯入頁。用 packs.import 自訂預覽。選擇本機檔案仍用系統對話框。", "Redesign the task center and import page. Use packs.import for custom previews. The system dialog still selects files."),
        pair("ctx.native.open / dialog", "open 这次显示原版。只有已在详情中才能使用 open(\"contentDetail\")。dialog 始终使用原生对话框。", "open 這次顯示原版。只有已在詳細資料頁時才能使用 open(\"contentDetail\")。dialog 一律使用原生對話框。", "open requests the original once. Use open(\"contentDetail\") only in an active detail. dialog always opens the native dialog.")
      ]),
      topic("design", "安排封面、正文、版本和安装按钮", "配置封面、內文、版本與安裝按鈕", "Arrange artwork, text, versions and Install"),
      p("把下列字段合并到场景项目并替换 `main.js`。预览选 `contentDetail`。独立打开时用浏览入口选项目。正文与版本分栏。选择版本后用 `status` 检查忙碌和安装状态，再启用安装按钮。", "將以下欄位合併到場景專案並取代 `main.js`。預覽選 `contentDetail`。獨立開啟時從瀏覽入口選取專案。內文與版本分欄。選取版本後用 `status` 檢查忙碌及安裝狀態，再啟用安裝按鈕。", "Merge these fields into a scene project and replace `main.js`. Select `contentDetail` in preview, or browse to a project from the standalone page. The body and versions sit side by side. Check `status` for a busy target or an existing installation before enabling Install."),
      code("lumina.json · detail", JSON.stringify({"permissions":["ui.scene","catalog.read","instances.read","content.read","content.install"],"contributes":{"pages":["contentDetail"]}}, null, 2)),
      code("main.js · detail", `/** @param {LuminaContext} ctx */
async function main(ctx) {
  const { event, state: s, catalog, navigation } = ctx;
  const key = event.type === "action" ? event.id : "";
  const ref = catalog.current();
  const frame = { width: 820, height: 442, background: "#12252E" };
  const plain = { color: "#E9F5F5", fill: "#26414B", radius: 12 };
  if (!ref) {
    if (key === "browse") ctx.navigate("browse");
    const browse = ctx.t({ "zh-CN": "浏览资源", "zh-TW": "瀏覽資源", en: "Browse" });
    return ui.scene([scene.button("browse", browse, 298, 198, 224, 46, plain)], frame);
  }

  if (key === "back" && navigation.canGoBack()) {
    navigation.back();
    return ui.scene([scene.text("←", 24, 24, 48, 48, { color: "#E9F5F5" })], frame);
  }
  const { source, id, type } = ref;
  const target = type === "modpack" ? null : ctx.instances.current();
  ctx.observe("instances", "mods");
  const token = [source, id, type, target?.id, target?.mcVersion, target?.loader].join("|");
  const same = s.token === token;
  if (!same || key === "next") {
    const page = await catalog.versions(id, {
      source, limit: 3, offset: same ? s.next : 0,
      ...(target ? { gameVersion: target.mcVersion } : {}),
      ...(type === "mod" && target?.loader ? { loader: target.loader.toLowerCase() } : {})
    });
    s.files = page.items.map(file => ({ id: file.id, version: file.version }));
    s.token = token;
    s.next = page.next;
    s.file = s.files[0]?.id ?? null;
    s.log = false;
  }
  const picked = s.files.find((_, i) => same && key === "pick." + i);
  if (picked) s.file = picked.id;
  if (key === "notes" && s.file) s.log = !s.log;
  const fileId = s.file;
  const info = await catalog.detail(id, source);
  const status = fileId && target && type !== "modpack"
    ? await catalog.status(id, fileId, { source, type, instanceId: target.id }) : null;
  const ready = !!fileId && (type === "modpack" ||
    !!status && status.compatible && !status.installed && !status.busy);
  if (key === "wiki" && info.hasWiki) catalog.openLink(id, "wiki", { source, type });
  if (key === "add" && same && ready) {
    const selection = { source, projectId: id, fileId };
    if (type === "modpack") ctx.install.modpack(selection);
    else if (target) ctx.install.content({ ...selection, type, instanceId: target.id });
  }

  const body = s.log && fileId ? await catalog.changelog(id, fileId, source) : info.body;
  const title = s.log
    ? ctx.t({ "zh-CN": "简介", "zh-TW": "簡介", en: "About" })
    : ctx.t({ "zh-CN": "更新日志", "zh-TW": "更新記錄", en: "Changes" });
  const add = status?.busy ? ctx.t({ "zh-CN": "实例忙碌", "zh-TW": "實例忙碌", en: "Busy" })
    : !fileId || status?.compatible === false ? ctx.t({ "zh-CN": "无匹配版本", "zh-TW": "無符合版本", en: "No match" })
    : !target && type !== "modpack" ? ctx.t({ "zh-CN": "请先选实例", "zh-TW": "請先選實例", en: "Select an instance" })
    : status?.exact && status.enabled === false ? ctx.t({ "zh-CN": "已停用", "zh-TW": "已停用", en: "Disabled" })
    : status?.exact ? ctx.t({ "zh-CN": "已安装", "zh-TW": "已安裝", en: "Installed" })
    : status?.installed ? ctx.t({ "zh-CN": "请核对已有文件", "zh-TW": "請核對現有檔案", en: "Check local file" })
    : ctx.t({ "zh-CN": "安装", "zh-TW": "安裝", en: "Install" });
  return ui.scene([
    scene.box(24, 20, 62, 62, plain),
    info.icon && scene.art(info.icon, 31, 27, 48, 48, { alt: info.title }),
    scene.text(info.title, 104, 19, 472, 34, { size: 22, color: "#F0FFFF" }),
    scene.text(source + " · " + (info.author || info.type), 104, 54, 448, 24, { color: "#A4C7C7" }),
    info.hasWiki && scene.button("wiki", "Wiki", 602, 30, 100, 38, plain),
    navigation.canGoBack() && scene.button("back", "←", 718, 30, 76, 38, plain),
    scene.document("body", body, 24, 104, 494, 314, { ...plain, fill: "#1D343D" }),
    scene.text(target?.name || type, 542, 106, 252, 30, { size: 17, color: "#DCEFED" }),
    ...s.files.map((file, i) => scene.button("pick." + i, file.version.slice(0, 64),
      542, 150 + i * 48, 252, 40, { ...plain, fill: file.id === fileId ? "#3B706E" : plain.fill })),
    scene.button("notes", title, 542, 308, 158, 40, { ...plain, enabled: !!fileId }),
    scene.button("next", "→", 714, 308, 80, 40, { ...plain, enabled: s.next != null }),
    scene.button("add", add, 542, 366, 252, 52,
      { ...plain, enabled: ready, fill: ready ? "#B4EBD4" : plain.fill, color: ready ? "#143533" : "#A2B9BE" })
  ], frame);
}`),
      note("示例固定逻辑画布 820 × 442。自定义全窗项目还要给每个场景传 `frame`。只读详情可删去状态和安装逻辑，去掉 `instances.read`、`content.read`、`content.install` 及相应的订阅。", "範例採固定邏輯畫布 820 × 442。自訂全視窗專案須為每個場景再傳入 `frame`。唯讀頁面可移除狀態及安裝邏輯，刪除 `instances.read`、`content.read`、`content.install` 以及相應訂閱。", "This layout uses an 820 × 442 logical canvas. Add `frame` to every scene in a custom window. For read-only details, remove instance access, status, install logic and their subscriptions. Only `ui.scene` and `catalog.read` remain."),
      topic("parts", "按需显示详情元素", "依需要顯示詳細資料元件", "Load only the elements you need"),
      table([t("元素","元件","Element"),t("数据和交互","資料及互動","Data and interaction")],[
        pair(t("标题与图库","標題及圖庫","Header and gallery"), "detail() 提供 title、author、license、icon、gallery。每张图有 title、description、art。非空句柄才用 scene.art。预留占位，场景最多 32 个不同句柄。", "detail() 提供 title、author、license、icon、gallery。每張圖片含 title、description、art。代碼非空時才用 scene.art。預留替代圖層，每個場景最多 32 個不同代碼。", "Read title, author, license, icon and gallery from detail(). Each gallery entry has title, description and art. Reserve a fallback. Pass only non-null handles to scene.art, up to 32 distinct handles per scene."),
        pair(t("正文与日志","內文及更新記錄","Body and changelog"), "detail().body 或 changelog() 的文字用 scene.document 支持滚动与选取。最多 8 个，每项 32768 UTF-8 字节。字号 9–48，默认 16。不会执行标记、打开链接或触发脚本。", "detail().body 或 changelog() 的文字使用 scene.document 提供捲動及選取。最多 8 份，每份 32768 UTF-8 位元組。字級 9–48，預設 16。不會執行標記、開啟連結或觸發指令碼。", "Use scene.document for selectable, scrollable body text or changelog. Up to 8 documents, 32768 UTF-8 bytes each. Text size 9–48, default 16. Markup and links are inert. No script callbacks."),
        pair(t("文件与依赖","檔案與相依項","Files and dependencies"), "file() 返回 filename 和 dependencies。按 required、optional、incompatible、embedded 区分依赖、可选、冲突和内嵌。标题可回退至 projectId，fileId 为 null 时不要推测具体版本。", "file() 傳回 filename 與 dependencies。依 required、optional、incompatible、embedded 區分必要、選用、衝突及內嵌項目。無標題時顯示 projectId，fileId 為 null 時勿猜測版本。", "Use filename and dependencies from file(). Distinguish required, optional, incompatible and embedded entries. Fall back to projectId for absent titles. A null fileId leaves the version unspecified."),
        pair(t("安装状态","安裝狀態","Availability"), "status 需 catalog.read、content.read、instances.read。适用于 mod、shader、resourcepack。看 compatible、busy 和 exact。installedFileId 只返回已知同源绑定，enabled 为 null 表示没有文件。", "status 需 catalog.read、content.read、instances.read。適用於 mod、shader、resourcepack。檢查 compatible、busy 和 exact。installedFileId 只回傳已知同來源綁定，enabled 為 null 表示沒有檔案。", "status requires catalog.read, content.read and instances.read for mod, shader or resourcepack. Check compatible, busy and exact. installedFileId needs a known same-source binding. A missing file has enabled set to null."),
        pair(t("外部资料","外部資料","Provider pages"), "openLink 的目标为 project、wiki 或 changelog。只有 changelog 要 fileId。Wiki 用 hasWiki 控制。需真实点击，由宿主核实链接。", "openLink 的目標為 project、wiki 或 changelog。只有 changelog 需要 fileId。用 hasWiki 控制 Wiki。須有實際點選，連結由宿主確認。", "openLink accepts project, wiki or changelog. Supply fileId only for changelog. Use hasWiki to show Wiki. The host verifies the destination on a real click.")
      ]),
      topic("sections", "按正文标题制作目录", "依內文標題製作目錄", "Build a table of contents"),
      p("`ctx.catalog.detail` 的 `body` 和更新日志均为纯文字。正文另有 `blocks`，最多 256 段。每段用 `body.slice(start, end)`，偏移量按 UTF-16 计算，包含起点、不含终点。直接切原字符串，不先转字符数组或改换行。", "`ctx.catalog.detail` 的 `body` 和更新記錄都是純文字。內文另有 `blocks`，最多 256 段。用 `body.slice(start, end)` 擷取各段，位移以 UTF-16 計算，包含起點、不含終點。直接擷取原始字串，不先轉成字元陣列或更換換行。", "`ctx.catalog.detail` returns plain body text. Changelogs are plain text too. The body's `blocks` array has up to 256 entries. Use `body.slice(start, end)` with inclusive start and exclusive end in UTF-16. Slice the original string without converting to an array or normalizing line breaks."),
      p("把下列函数放在 `main` 外。在前面示例拿到 `info` 后调用 `const chapters = splitBody(info)`。目录按钮显示 `chapters[i].title`，选中后把 `chapters[i].text` 传给 `scene.document`。只绘制当前章节。", "將下面的函式放在 `main` 外。上例取得 `info` 後呼叫 `const chapters = splitBody(info)`。目錄按鈕顯示 `chapters[i].title`，選取後將 `chapters[i].text` 傳給 `scene.document`。只繪製目前章節。", "Define this function outside `main`. After the example above reads `info`, call `const chapters = splitBody(info)`. Label each button with `chapters[i].title` and pass the selected `chapters[i].text` to `scene.document`. Render just the selected chapter."),
      code("main.js · splitBody", `/** @param {LuminaProjectDetail} info */
function splitBody(info) {
  const { body, blocks } = info;
  const headings = blocks.filter(block => block.kind === "heading");
  const chapters = [];
  const intro = body.slice(0, headings[0]?.start ?? body.length);
  if (intro.trim() || !headings.length) chapters.push({ title: info.title, text: intro });
  headings.forEach((h, i) => {
    const title = body.slice(h.start, h.end).trim() || info.title;
    const text = body.slice(h.end, headings[i + 1]?.start ?? body.length).trim();
    chapters.push({ title, text });
  });
  return chapters;
}`),
      note("`heading` 层级为 1–6，`list` 深度为 1–8。其余是 `paragraph`、`quote`、`code`、`rule`。分隔线的起点等于终点。`blocks` 为空时显示整篇正文。标题用作按钮前限制长度并转为单行。", "`heading` 階層為 1–6，`list` 深度為 1–8。其餘是 `paragraph`、`quote`、`code`、`rule`。分隔線的起點等於終點。`blocks` 為空時顯示整篇內文。標題用作按鈕前限制長度並轉為單行。", "`heading` levels run from 1 to 6 and `list` depth from 1 to 8. Other kinds are `paragraph`, `quote`, `code` and `rule`. A rule has equal offsets. If `blocks` is empty, show the whole body. Shorten titles to a single line before using them on buttons."),
      topic("back", "保留搜索与输入", "保留搜尋及輸入", "Restore the previous search"),
      p("先用 `ctx.navigation.canGoBack()` 决定是否显示返回按钮，点击后调用 `ctx.navigation.back()`。宿主恢复父页的 `ctx.state` 与 `ctx.form`，发送 `context`。只把必要的筛选和选中 ID 放进状态，不保存整段正文或图库。扩展内部的分页历史仍用 `ctx.router`。", "先用 `ctx.navigation.canGoBack()` 決定是否顯示返回按鈕，點選後呼叫 `ctx.navigation.back()`。宿主還原上一頁的 `ctx.state` 及 `ctx.form`，傳送 `context`。僅在狀態中保留篩選及選取的 ID，不儲存完整文章或圖庫。擴充功能內部的分頁歷史仍使用 `ctx.router`。", "Show Back when `ctx.navigation.canGoBack()` is true. On click call `ctx.navigation.back()`. The parent receives `context` with restored `ctx.state` and `ctx.form`. Store filters and selected IDs instead of full articles or galleries. For routes inside your extension use `ctx.router`."),
      links(["#local/sheets",t("已安装模组的详情与选版","已安裝模組的詳細資料及選版","Installed mod details")],["#downloads/files",t("独立安装选择器","獨立安裝選擇器","Standalone installer")],method("ctx.catalog.file"),method("ctx.catalog.openLink"))
    ].join("");
    case "profiles": return [
      topic("accounts", "保留账号菜单，或自己做切换器", "保留帳號選單，或自訂切換器", "Keep the account menu or build a switcher"),
      p("只挪动当前账号按钮，用 `scene.account`。它自带原生菜单和玩家设置的右键操作，放进弹出菜单也一样，只需 `ui.scene`。想同时摆出多个账号，改用 `scene.accountSlot` 绘制每一行，另放切换按钮。", "只移動目前帳號的按鈕，用 `scene.account`。它保留原生選單和玩家設定的右鍵操作，也可以放入彈出選單，只需要 `ui.scene`。要同時顯示多個帳號，用 `scene.accountSlot` 繪製各列，另放切換按鈕。", "To move the current account button, use `scene.account` with `ui.scene`. Its native menu and the player's right-click binding still work inside a popover. For a list of accounts, draw each slot with `scene.accountSlot` and add separate switch buttons."),
      p("把下面两段分别合并到场景项目的清单和入口。独立工具可省略 `contributes`。接管账号页时由玩家在「选择页面」中启用。", "將下方兩段分別合併到場景專案的資訊清單及進入點。獨立工具可省略 `contributes`。要取代帳號頁，由玩家在「選擇頁面」中啟用。", "Merge the manifest fields below into a scene project and use the script as its entry point. Omit `contributes` for a standalone tool. The player chooses whether to use it for Accounts."),
      code("lumina.json · accounts", JSON.stringify({
        permissions: ["ui.scene","accounts.show","accounts.select"],
        contributes: { pages: ["accounts"] }
      }, null, 2)),
      code("main.js · accounts", `/** @param {LuminaContext} ctx */
function main(ctx) {
  const { accounts, event, state: s } = ctx;
  ctx.observe("accounts");
  const t = (cn, tw, en) => ctx.t({ "zh-CN": cn, "zh-TW": tw, en });
  const slots = accounts.list();
  const key = event.type === "action" ? event.id : "";
  if (key === "add") accounts.add();
  if (key === "prev" || key === "next") s.offset += key === "next" ? 4 : -4;
  const offset = Math.max(0, Math.min(s.offset || 0, Math.floor((slots.length - 1) / 4) * 4));
  const visible = slots.slice(offset, offset + 4);
  const ink = { color: "#EFFAF7" };
  const layers = [
    scene.account(28, 18, 252, 44, { ...ink, radius: 22, fill: "#214550" }),
    scene.button("add", t("添加账号", "新增帳號", "Add account"), 592, 18, 200, 44)
  ];
  visible.forEach((slot, i) => {
    const y = 88 + 70 * i;
    const safe = s.visible?.[i] === slot.id;
    if (safe && !slot.reauth && key === "wear." + i) accounts.wardrobe(slot.id);
    if (safe && key === "use." + i) {
      if (slot.reauth) accounts.add();
      else if (!slot.current) accounts.select(slot.id);
    }
    const label = slot.reauth ? t("重新登录", "重新登入", "Sign in")
      : slot.current ? t("当前账号", "目前帳號", "Active") : t("切换", "切換", "Switch");
    layers.push(
      scene.box(28, y, 764, 60, { radius: 14, fill: slot.current ? "#22564F" : "#1C3743" }),
      scene.accountSlot(slot.id, "full", 44, y + 10, 372, 40, { ...ink, size: 17 }),
      scene.button("wear." + i, t("衣橱", "衣櫥", "Wardrobe"), 444, y + 9, 144, 42,
        { enabled: !slot.reauth }),
      scene.button("use." + i, label, 604, y + 9, 172, 42, { enabled: !slot.current || slot.reauth })
    );
  });
  s.offset = offset;
  s.visible = visible.map(item => item.id);
  layers.push(scene.button("prev", "←", 612, 380, 82, 40, { enabled: offset > 0 }),
    scene.button("next", "→", 710, 380, 82, 40, { enabled: offset + 4 < slots.length }));
  return ui.scene(layers, { width: 820, height: 442, background: "#102932" });
}`),
      table([t("操作","操作","Action"),t("请求与结果","要求及結果","Requirements and result")],[
        pair("list · current", "需要 accounts.show。每项只有临时 id、current、reauth。不要保存或记录 ID。未选账号时 current() 为 null。", "需要 accounts.show。每項只有暫時 id、current、reauth。請勿儲存或記錄 ID。未選取帳號時 current() 為 null。", "Requires accounts.show. Each slot exposes a temporary id, current and reauth. Never persist or log IDs. current() is null without a selected account."),
        pair("scene.accountSlot", "还需 ui.scene。name 只显示名字，avatar 只显示头像，full 显示两者。宿主绘制，脚本拿不到名字、头像像素、邮箱或登录凭据。", "另需 ui.scene。name 只顯示名稱，avatar 只顯示頭像，full 顯示兩者。由主程式繪製，指令碼無法取得名稱、頭像像素、電子郵件或登入憑證。", "Add ui.scene. Use name, avatar or full to show either part or both. Lumina renders it without exposing names, avatar pixels, email or credentials."),
        pair("select", "切换另需 accounts.select。当前账号或需重新登录时禁用切换。点击时复核之前保存的行 ID。", "切換另需 accounts.select。目前帳號或需要重新登入時停用切換。點選時核對上一筆列 ID。", "Add accounts.select to switch. Skip current or expired accounts. On click check the ID captured on the previous render."),
        pair("add · wardrobe", "只需 accounts.show 和真实点击。add 打开原生登录入口。wardrobe(id) 在玩家选择的衣橱里打开指定账号，不切换当前账号。", "只需要 accounts.show 和真實點選。add 開啟原生登入入口。wardrobe(id) 在玩家選擇的衣櫥中開啟指定帳號，不切換目前帳號。", "Both need accounts.show and a real click. add opens native sign-in. wardrobe(id) opens the player's chosen wardrobe for that slot without switching accounts.")
      ]),
      topic("instance", "给实例换图标、收藏或复制", "為實例更換圖示、加入最愛或複製", "Change an icon, favorite or duplicate an instance"),
      p("选中实例后读取 `profile()`，需要 `instances.read + instances.details`。修改或复制再加 `instances.write`。每次点击只提交一个操作。", "選取實例後讀取 `profile()`，需要 `instances.read + instances.details`。修改或複製另加 `instances.write`。每次點選只送出一項操作。", "Read `profile()` for the selected instance with `instances.read + instances.details`. To edit or copy, add `instances.write`. Submit one operation per click."),
      code("lumina.json · profile", JSON.stringify({
        permissions: ["ui.scene","instances.read","instances.details","instances.write"],
        contributes: { pages: ["instanceSettings"] }
      }, null, 2)),
      code("main.js · profile", `/** @param {LuminaContext} ctx */
async function main(ctx) {
  const { instances, state: s, event } = ctx;
  ctx.observe("instances", "requests");
  const t = (cn, tw, en) => ctx.t({ "zh-CN": cn, "zh-TW": tw, en });
  const page = { width: 820, height: 442, background: "#102932" };
  const ink = { color: "#EEFCF8" };
  if (!instances.current()) {
    return ui.scene([scene.text(t("先选择实例", "請先選取實例", "Select an instance"),
      32, 28, 644, 60, ink)], page);
  }
  const item = await instances.profile();
  const key = event.type === "action" && s.owner === item.id ? event.id : "";
  if (s.owner !== item.id) {
    s.owner = item.id;
    s.serial = (s.serial || 0) + 1;
    s.field = "copy." + s.serial;
    s.icons = (await instances.icons()).slice(0, 6);
    s.message = "";
  }
  const result = ctx.requests.last();
  if (result && result.sequence !== s.seen) {
    s.seen = result.sequence;
    s.message = result.status === "accepted" ? t("已受理", "已受理", "Accepted")
      : result.code || t("未提交", "未送出", "Failed");
  }
  const idle = ctx.game.state() === "idle";
  if (key === "favorite" && item.favorite === s.favorite)
    instances.configure({ favorite: !item.favorite });
  s.favorite = item.favorite;
  if (key === "duplicate" && idle) {
    const name = (ctx.form[s.field] || "").trim();
    if (name && [...name].length <= 64) instances.duplicate(name);
    else s.message = t("请输入 1–64 个字符", "請輸入 1–64 個字元", "Enter 1–64 characters");
  }
  const favorite = item.favorite ? t("取消收藏", "移除最愛", "Unfavorite")
    : t("收藏", "加入最愛", "Favorite");
  const layers = [
    scene.instanceIcon(item.id, 34, 28, 64, 64),
    scene.text(item.name, 120, 24, 444, 42, { ...ink, size: 23 }),
    scene.text(item.mcVersion + " · " + item.maxMemoryMb + " MiB", 120, 68, 444, 28, ink),
    scene.button("favorite", favorite, 590, 36, 196, 48),
    scene.input(s.field, t("副本名称", "副本名稱", "Copy name"), 34, 292, 534, 50),
    scene.button("duplicate", t("复制实例", "複製實例", "Duplicate"), 590, 292, 196, 50, { enabled: idle }),
    scene.text(s.message, 34, 361, 750, 48, ink)
  ];
  s.icons.forEach((icon, i) => {
    const x = 34 + i * 126;
    const selected = item.icon === icon;
    if (key === "icon." + i && !selected) instances.configure({ icon });
    const caption = selected ? t("当前", "目前", "Current") : t("应用", "套用", "Apply");
    layers.push(scene.minecraftIcon(icon, x + 28, 126, 54, 54),
      scene.button("icon." + i, caption, x, 192, 110, 42, { enabled: !selected }));
  });
  return ui.scene(layers, page);
}`),
      note("本例只列前六个内置图标。`instances.icons()` 只需 `instances.read`。直接用 `scene.minecraftIcon(\"mc:grass\", 20, 20, 40, 40)` 只需 `ui.scene`。显示实例的实际图标用 `scene.instanceIcon`。", "本例只列前六個內建圖示。`instances.icons()` 只需要 `instances.read`。直接用 `scene.minecraftIcon(\"mc:grass\", 20, 20, 40, 40)` 只需要 `ui.scene`。顯示實例的實際圖示用 `scene.instanceIcon`。", "This picker shows the first six built-in icons. `instances.icons()` requires only `instances.read`. Drawing `scene.minecraftIcon(\"mc:grass\", 20, 20, 40, 40)` needs only `ui.scene`. Use `scene.instanceIcon` to show the instance's actual icon."),
      topic("fields", "只提交改动的字段", "只送出已變更的欄位", "Send only changed settings"),
      p("`configure(patch)` 至少传一项可写字段。不要传整个 `profile`、空对象或 `null`。启动器复核目标和原值，保留其余设置。若目标或字段已变，重新读取。", "`configure(patch)` 至少傳入一個可寫欄位。不要傳入整份 `profile`、空物件或 `null`。啟動器核對目標和原值，保留其餘設定。若目標或欄位已變更，請重新讀取。", "Pass at least one writable field to `configure(patch)`. Omit the full `profile`, empty objects and `null`. Lumina rechecks the target and original values while preserving other settings. Reload stale fields."),
      table([t("可写字段","可寫欄位","Writable fields"),t("可用值","可用值","Accepted values")],[
        pair("name · icon · favorite", "名称去除两端空白后 1–64 个字符，单行。图标来自 icons()。收藏为布尔值。", "名稱去除兩端空白後為 1–64 個字元，單行。圖示來自 icons()。最愛為布林值。", "Name 1–64 characters after trimming, one line. Pick a key returned by icons(). favorite is boolean."),
        pair("notes · homeMessage", "备注最多 1024 个字符，可换行。首页消息最多 128 个字符，单行。文本不允许其他控制符或双向控制符。", "備註最多 1024 個字元，可換行。首頁訊息最多 128 個字元，單行。文字不允許其他控制字元或雙向控制字元。", "Notes accept 1,024 characters and line breaks. Home message accepts 128 characters on one line. Exclude other controls and bidirectional control marks."),
        pair("minMemoryMb · maxMemoryMb · lockMemory", "各 512–32768 MiB，步长 256。只改一端时也要和另一端的有效值比较。最小值不能超过最大值。锁定为布尔值。", "各 512–32768 MiB，間距 256。只改一端時也要和另一端的有效值比較。最小值不得大於最大值。鎖定為布林值。", "Use 512–32768 MiB in increments of 256. Compare with the other effective value even when changing one side. Minimum cannot exceed maximum. lockMemory is boolean."),
        pair("windowWidth · windowHeight · fullscreen", "游戏窗口宽度 320–16384，高度 240–16384，单位为像素。全屏为布尔值。", "遊戲視窗寬度 320–16384，高度 240–16384，單位為像素。全螢幕為布林值。", "Game window width 320–16384 pixels, height 240–16384 pixels. fullscreen is boolean."),
        pair("gc · priority", "回收器可选 auto、g1、zgc、shenandoah、parallel、serial。优先级可选 low、normal、high。", "回收器可選 auto、g1、zgc、shenandoah、parallel、serial。優先順序可選 low、normal、high。", "Collectors are auto, g1, zgc, shenandoah, parallel or serial. Priorities are low, normal or high."),
        pair("isolated", "布尔值。只记录当前实例的隔离偏好，不迁移或合并已有目录。", "布林值。只記錄目前實例的隔離偏好，不移轉或合併既有目錄。", "Boolean. Save the isolation preference for this instance without migrating or merging existing directories."),
      ]),
      p("`profile()` 返回继承后的有效配置。自动分配时内存上限为当前建议值。游玩时长按秒计，日期是 UTC。`hasServer` 只表示是否设置过服务器。不能读取服务器地址、目录或 JVM 参数。", "`profile()` 傳回繼承後的有效設定。自動配置時記憶體上限為目前建議值。遊玩時長以秒計，日期採用 UTC。`hasServer` 只表示是否已設定伺服器。不提供伺服器位址、目錄或 JVM 參數。", "`profile()` reflects inherited preferences. Automatic memory allocation reports the recommended maximum. Play time is in seconds and dates use UTC. `hasServer` only indicates a saved server. Addresses, directories and JVM arguments stay private."),
      note("游戏运行时可保存启动偏好，下次启动生效。安装或切换版本时暂缓保存。复制实例要等游戏、启动和安装全部结束，名称规则同上。", "遊戲執行時可儲存啟動偏好，下次啟動生效。安裝或切換版本期間請暫緩儲存。複製實例要等遊戲、啟動及安裝全部結束，名稱規則同上。", "Save launch preferences during play for the next launch. Wait for installation or version changes to finish. Duplication also requires the game and any pending launch to stop. The same name rules apply."),
      p("副本有独立目录，保留存档、模组、资源包、光影、配置、收藏和内置图标。游玩历史归零。账号资料、自定义 JVM 参数、外部图标及路径不随副本转移。当前实例不会自动切换。", "副本有獨立資料夾，保留存檔、模組、資源包、光影、設定、最愛和內建圖示。遊玩紀錄歸零。帳號資料、自訂 JVM 參數、外部圖示及路徑不隨副本轉移。目前實例不會自動切換。", "A duplicate has its own folder, worlds, mods, packs, shaders, settings, favorite state and built-in icon. Play history starts empty. Account data, custom JVM arguments and external paths or icons stay out. The selected instance stays active."),
      topic("results", "区分请求结果与任务完成", "區分要求結果與工作完成", "Read request results and track completion"),
      p("每次绘制用 `ctx.observe(\"requests\")` 订阅，无需额外权限。`ctx.requests.last()` 最初为 `null`。发生变更时读取最后一条，按 `sequence` 去重，按 `action` 对应原按钮。多次通知可能合并。", "每次繪製用 `ctx.observe(\"requests\")` 訂閱，無須額外權限。`ctx.requests.last()` 最初為 `null`。發生變更時讀取最後一筆，依 `sequence` 去重，用 `action` 對應原按鈕。多次通知可能合併。", "Call `ctx.observe(\"requests\")` on every render. No extra permission is required. `ctx.requests.last()` starts as `null`. On change, deduplicate the latest result by `sequence` and use `action` to identify the original button. Multiple notifications can coalesce."),
      table([t("状态","狀態","Status"),t("界面应如何处理","介面應如何處理","What to display")],[
        pair("accepted", "请求已通过检查并受理。下载进度查询 tasks.list()，其他操作重读对应数据。", "要求已通過檢查並受理。下載進度查詢 tasks.list()，其他操作重讀對應資料。", "Lumina checked and accepted the request. Track downloads through tasks.list() or refresh affected records."),
        pair("failed", "核对或提交失败。读取公开错误码 code，重新检查目标。", "核對或提交失敗。讀取公開錯誤碼 code，重新檢查目標。", "Verification or submission failed. Inspect the public error code and check the target again.")
      ]),
      p("只记录当前扩展、当前页面中由脚本操作触发的请求。切换页面或实例时重新开始。从子页返回并恢复原草稿时，也恢复该草稿的记录。`change` 不授予点击权限。", "只記錄目前擴充功能及頁面中，由指令碼操作觸發的要求。切換頁面或實例時重新開始。從子頁返回並還原原草稿時，也還原該草稿的記錄。`change` 不授予點選權限。", "The latest request belongs to this extension and page session. Changing pages or instances starts a new scope. Returning from a child with the matching draft restores its result. `change` grants no action privileges."),
      p("`operation` 可区分设置修改 setting、实例设置 configure、系统动作 system 和官方入口 official。切换页后不依赖原页回执。", "`operation` 可區分設定變更 setting、實例設定 configure、系統操作 system 和官方入口 official。切換頁面後不依賴原頁回執。", "`operation` identifies a preference edit as setting, an instance edit as configure, a system action as system or an official entry as official. After navigation, do not rely on a result from the previous page."),
      links(method("ctx.requests.last"),["#lifecycle/observe",t("订阅变化","訂閱變更","Observe changes")])
    ].join("");
    case "system": return [
      topic("patch", "一次保存多项设置", "一次儲存多項設定", "Save multiple settings"),
      p("先用 `ctx.settings.get()` 填入控件。单项可用 `setFov(80)` 等专用方法，或用 `set(\"fov\", 80)` 绑定通用控件。点击「保存」时将改过的字段交给 `patch`，整组只占一次操作。", "先用 `ctx.settings.get()` 填入控制項。單項可用 `setFov(80)` 等專用方法，或用 `set(\"fov\", 80)` 綁定通用控制項。點選「儲存」時將改過的欄位交給 `patch`，整組只算一次操作。", "Fill controls from `ctx.settings.get()`. For one value, call a setter such as `setFov(80)` or use `set(\"fov\", 80)` in a shared control. On Save, submit only changed keys with `patch`. The group uses one action."),
      code("permissions · patch", '["settings.read", "settings.write"]'),
      code("main.js · patch", `function main(ctx) {
  ctx.observe("settings", "requests");
  const s = ctx.settings.get();
  const active = !s.fullscreen && s.windowWidth === 1280 && s.windowHeight === 720;
  if (ctx.event.type === "action" && ctx.event.id === "hd" && !active) {
    ctx.settings.patch({ fullscreen: false, windowWidth: 1280, windowHeight: 720 });
  }
  const result = ctx.requests.last();
  const rows = [
    ui.text(s.fullscreen ? "${t("全屏","全螢幕","Fullscreen")}" : s.windowWidth + " × " + s.windowHeight),
    ui.button("hd", "1280 × 720", "primary", !active)
  ];
  if (result?.action === "hd" && result.status === "failed") {
    rows.push(ui.text(result.code || "${t("保存失败","儲存失敗","Save failed")}"));
  }
  return ui.page("Minecraft", rows);
}`),
      note("空对象、未知字段、嵌套 patch、null 或只读字段会使整组失败。proxyMode、curseforgeAvailable、java 和 network 只读。不要把 get() 的结果整体提交。", "空物件、未知欄位、巢狀 patch、null 或唯讀欄位會使整組失敗。proxyMode、curseforgeAvailable、java 和 network 唯讀。不要將 get() 的結果整份送出。", "An empty object, unknown fields, a nested patch, null or a read-only key rejects the whole change. proxyMode, curseforgeAvailable, java and network are read-only. Never send the entire get() result."),
      table([t("常用字段","常用欄位","Common fields"),t("填写规则","填寫規則","Values")],[
        pair("gameWindowTitle", "单行最多 128 字符，禁控制和双向文本控制字符。空串清除。", "單行最多 128 字元，禁控制與雙向文字控制字元。空字串清除。", "One line up to 128 characters without control or bidi control characters. Use an empty string to clear."),
        pair("visibility · priority", "启动游戏后保持、隐藏再重开、隐藏再关闭、最小化，依次为 keep、hide_reopen、hide_close、minimize。游戏优先级为 high、normal 或 low。", "啟動遊戲後保持、隱藏再重開、隱藏再關閉、最小化，依序為 keep、hide_reopen、hide_close、minimize。遊戲優先順序為 high、normal 或 low。", "Use keep, hide_reopen, hide_close or minimize for launcher behavior after game launch. Game priority is high, normal or low."),
        pair("defaultIsolation", "游戏目录隔离范围为全部 all、模组版 modded、快照 snapshot、两者 modded_snapshot 或关闭 off。单个实例可用 configure({ isolated: true }) 覆盖。", "遊戲目錄隔離範圍為全部 all、模組版 modded、快照 snapshot、兩者 modded_snapshot 或關閉 off。單一實例可用 configure({ isolated: true }) 覆寫。", "Use all, modded, snapshot, modded_snapshot for either, or off. Override directory isolation per instance with configure({ isolated: true })."),
        pair("verboseLogs · optimizeMemory", "均为布尔值。verboseLogs 记录原生详细日志偏好，不能屏蔽所有提示。optimizeMemory 设置内存优化偏好。", "皆為布林值。verboseLogs 記錄原生詳細記錄偏好，無法隱藏所有提示。optimizeMemory 設定記憶體最佳化偏好。", "Both take booleans. verboseLogs saves the native logging preference and cannot suppress all notifications. optimizeMemory controls memory optimization."),
      ]),
      note("defaultIsolation 和实例的 isolated 只记录偏好，不会自动迁移或合并已有目录。", "defaultIsolation 與實例的 isolated 只記錄偏好，不會自動移轉或合併既有目錄。", "defaultIsolation and per-instance isolated record preferences only. Existing directories are neither moved nor merged."),
      p("`ctx.window.resetSize()` 用 `settings.write` 恢复启动器窗口大小。`ctx.settings.openDataFolder()` 只需 `data.openFolder`，打开启动器数据目录。两者分别放在自己的按钮中。", "`ctx.window.resetSize()` 用 `settings.write` 還原啟動器視窗大小。`ctx.settings.openDataFolder()` 只需 `data.openFolder`，開啟啟動器資料目錄。兩者分別放在自己的按鈕中。", "Use `ctx.window.resetSize()` with `settings.write` to reset the launcher window. `ctx.settings.openDataFolder()` needs only `data.openFolder` to open the launcher data folder. Give each its own button."),
      links(method("ctx.settings.patch"),["#launcher/preferences",t("画面偏好","畫面偏好","Game preferences")]),
      topic("java", "选择或安装 Java", "選擇或安裝 Java", "Choose or install Java"),
      p("`settings.read` 可查已发现的运行时 `list()`，以及指定主版本的安装来源 `choices(major)`。只列出返回的厂商。下例展示 Java 21，主版本可用 8、11、16、17、21、25。", "`settings.read` 可查已找到的執行環境 `list()`，以及指定主版本的安裝來源 `choices(major)`。只列出回傳的廠商。下例顯示 Java 21，主版本可用 8、11、16、17、21、25。", "With `settings.read`, use `list()` for detected runtimes and `choices(major)` for installable vendors. Show only returned choices. This example uses 21. Supported majors are 8, 11, 16, 17, 21 and 25."),
      code("permissions · java", '["settings.read", "java.manage"]'),
      code("main.js · java", `async function main(ctx) {
  ctx.observe("settings", "requests");
  const major = 21;
  const options = await ctx.java.choices(major);
  const job = ctx.settings.get().java;
  const rows = [];
  for (const item of options) {
    const key = "jdk." + item.vendor.replaceAll(" ", ".");
    const ready = !item.installed && !job.busy && !job.scanning && !job.cancelling;
    if (ready && ctx.event.type === "action" && ctx.event.id === key) {
      ctx.java.install(major, item.vendor);
    }
    const verb = item.installed ? "${t("已安装","已安裝","Installed")}" : "${t("安装","安裝","Install")}";
    rows.push(ui.button(key, verb + " · " + item.vendor, "secondary", ready));
  }
  if (job.percent != null) rows.push(ui.text(job.percent + "%"));
  const result = ctx.requests.last();
  if (result?.status === "failed") rows.push(ui.text(result.code || "Java"));
  return ui.page("Java " + major, rows);
}`),
      p("`java.manage` 还提供 `scan()` 重新扫描、`import()` 让玩家选文件和 `cancel()` 取消 Java 下载。读 `ctx.settings.get().java` 区分扫描、安装和取消。结束后重读列表。运行时 ID 仅在本次启动器进程有效，不含路径。", "`java.manage` 另提供 `scan()` 重新掃描、`import()` 讓玩家選檔案及 `cancel()` 取消 Java 下載。讀取 `ctx.settings.get().java` 區分掃描、安裝和取消。結束後重讀清單。執行環境 ID 僅在本次啟動器執行期間有效，不含路徑。", "With `java.manage`, `scan()` scans again, `import()` lets the player pick a file and `cancel()` cancels a Java download. Check `ctx.settings.get().java` for scanning, installation and cancellation. Refresh the list afterwards. IDs are valid for this launcher process only and reveal no path."),
      links(method("ctx.java.list"),method("ctx.java.choices")),
      topic("memory", "按实例分配内存和 Java", "依實例分配記憶體與 Java", "Set memory and Java per instance"),
      p("读取 `ctx.instances.memory()` 需要 `instances.read` 和 `instances.details`。`mb` 是当前有效上限，`recommendedMb` 是建议值。`automatic` 表示最终采用自动分配，`overridden` 表示已有实例专属设置。实际启动还受机器和 Java 限制。", "讀取 `ctx.instances.memory()` 需要 `instances.read` 和 `instances.details`。`mb` 是目前有效上限，`recommendedMb` 是建議值。`automatic` 表示最終採用自動分配，`overridden` 表示已有實例專屬設定。實際啟動亦受機器與 Java 限制。", "Read `ctx.instances.memory()` with `instances.read` and `instances.details`. `mb` is the effective limit and `recommendedMb` is the recommendation. `automatic` describes the resolved mode. `overridden` tells you whether this instance has its own setting. Machine and Java limits still apply at launch."),
      code("permissions · memory", '["instances.read", "instances.details", "instances.write"]'),
      code("main.js · memory", `async function main(ctx) {
  ctx.observe("instances", "requests");
  const current = ctx.instances.current();
  if (!current) return ui.page("Minecraft", [ui.text("${t("未选择实例","未選擇實例","No instance selected")}")]);
  const plan = await ctx.instances.memory();
  const action = ctx.event.type === "action" ? ctx.event.id : "";
  if (ctx.state.instance === current.id) {
    if (action === "inherit") ctx.instances.setMemoryMode("inherit");
    if (action === "auto") ctx.instances.setMemoryMode("auto");
  }
  ctx.state.instance = current.id;
  return ui.page(current.name, [
    ui.text(plan.mb + " MiB · Java " + plan.requiredJava),
    ui.button("inherit", "${t("继承全局","繼承全域","Use global setting")}", "secondary", plan.overridden),
    ui.button("auto", "${t("本实例自动分配","此實例自動分配","Auto for this instance")}", "secondary", !plan.overridden || !plan.automatic)
  ]);
}`),
      table([t("玩家选择","玩家選擇","Player choice"),t("调用方法","呼叫方法","Call")],[
        pair(t("全局上限","全域上限","Global limit"), "settings.setMaxMemoryMb(0) 为自动。固定值 512–32768 MiB，步长 256。需要 settings.write。", "settings.setMaxMemoryMb(0) 為自動。固定值 512–32768 MiB，步長 256。需要 settings.write。", "settings.setMaxMemoryMb(0) selects automatic sizing. Fixed values span 512–32768 MiB in steps of 256. Requires settings.write."),
        pair(t("本实例上限","此實例上限","Instance limit"), "instances.configure({ maxMemoryMb: 4096 }) 设置固定值，不小于最小内存。auto 强制自动，inherit 移除覆盖。", "instances.configure({ maxMemoryMb: 4096 }) 設定固定值，不小於最小記憶體。auto 強制自動，inherit 移除覆寫。", "instances.configure({ maxMemoryMb: 4096 }) sets a fixed limit at or above the minimum. auto forces automatic sizing and inherit removes the override."),
        pair(t("指定 Java","指定 Java","Bind Java"), "再加 settings.read。从 java.list() 按 requiredJava 筛选，点击时用 instances.setJava(id)，传 null 恢复自动。", "另加 settings.read。從 java.list() 依 requiredJava 篩選，點選時用 instances.setJava(id)，傳 null 還原自動。", "Also grant settings.read. Filter java.list() by requiredJava. On click, call instances.setJava(id) or pass null to select automatically.")
      ]),
      note("javaId 为 null 时可能是自动选择，也可能是原运行时已不在扫描列表。可用 profile().autoJava 区分。", "javaId 為 null 時可能是自動選擇，也可能是原執行環境已不在掃描清單。可用 profile().autoJava 區分。", "A null javaId means automatic selection or a missing runtime. Check profile().autoJava to tell them apart."),
      links(["#profiles/fields",t("实例可写字段","實例可寫欄位","Instance fields")],method("ctx.instances.memory")),
      topic("network", "诊断网络和下载线路", "診斷網路及下載線路", "Diagnose network and download routes"),
      p("`ctx.network` 运行启动器内置诊断，需要 `settings.read` 与 `settings.write`。每个按钮执行一个操作。脚本访问自己的服务使用 `ctx.net` 和独立的 `network` 权限。", "`ctx.network` 執行啟動器內建診斷，需要 `settings.read` 與 `settings.write`。每個按鈕執行一個操作。指令碼存取自己的服務使用 `ctx.net` 和獨立的 `network` 權限。", "Use `ctx.network` for built-in diagnostics with `settings.read` and `settings.write`. Each button runs one operation. Requests to your own service use `ctx.net` and the separate `network` permission."),
      code("permissions · network", '["settings.read", "settings.write"]'),
      code("main.js · network", `function main(ctx) {
  ctx.observe("settings", "requests");
  const { network: net, downloadStrategy } = ctx.settings.get();
  const free = !net.checking && !net.probing;
  const probe = free && downloadStrategy === "auto";
  const id = ctx.event.type === "action" ? ctx.event.id : "";
  if (id === "run" && free) ctx.network.check();
  if (id === "routes" && probe) ctx.network.probeRoutes();
  if (id === "report" && free && net.reportReady) ctx.network.saveReport();
  const rows = [
    ui.text(net.outcome + " · " + (net.rateMiBs ?? "—") + " MiB/s"),
    ui.button("run", "${t("诊断网络","診斷網路","Check network")}", "primary", free),
    ui.button("routes", "${t("测试线路","測試線路","Test routes")}", "secondary", probe),
    ui.button("report", "${t("保存报告","儲存報告","Save report")}", "secondary", free && net.reportReady)
  ];
  const result = ctx.requests.last();
  if (result?.status === "failed") rows.push(ui.text(result.code || net.outcome));
  return ui.page("${t("网络","網路","Network")}", rows);
}`),
      p("`downloadStrategy` 可选 auto、official、bmclapi。只有 auto 可测速。`encryptedDns` 与 `backgroundHealthMonitor` 控制加密 DNS 和后台监测。`proxyMode` 仅表示 system、direct 或 custom，不含代理地址和凭据。", "`downloadStrategy` 可選 auto、official、bmclapi。只有 auto 可測速。`encryptedDns` 與 `backgroundHealthMonitor` 控制加密 DNS 和背景監測。`proxyMode` 僅表示 system、direct 或 custom，不含 Proxy 位址與憑證。", "Choose auto, official or bmclapi for `downloadStrategy`. Only auto permits route probes. `encryptedDns` and `backgroundHealthMonitor` control encrypted DNS and background checks. `proxyMode` reports system, direct or custom without addresses or credentials."),
      note("网络结果为 idle、ok、partial 或 failed。测速完成后显示 routeCount 和 rateMiBs。报告只在本机保存，扩展拿不到正文。没有报告时保存、非自动策略下测速都会返回 unavailable。", "網路結果為 idle、ok、partial 或 failed。測速完成後顯示 routeCount 和 rateMiBs。報告只在本機儲存，擴充功能拿不到內文。無報告時儲存、非自動策略下測速皆會回傳 unavailable。", "Network outcomes are idle, ok, partial and failed. Show routeCount and rateMiBs when available. Reports stay local. Saving before a report exists or probing outside automatic mode yields unavailable."),
      links(method("ctx.network.check"),["#profiles/results",t("读取请求结果","讀取要求結果","Read request results")])
    ].join("");
    case "local": return [
      topic("game", "显示游戏状态，直达存档", "顯示遊戲狀態，直達存檔", "Game controls and quick play"),
      p("用 `ctx.game.state()` 决定启动区显示哪些按钮，点击前复核。只读状态需要 `instances.read`，无当前实例时返回 `null`。", "用 `ctx.game.state()` 決定啟動區要顯示的按鈕，點選前再次核對。只讀狀態需要 `instances.read`，沒有目前實例時傳回 `null`。", "Choose launch controls using `ctx.game.state()` and check again on click. Reading state takes `instances.read` and returns `null` if no instance is selected."),
      table([t("状态","狀態","State"),t("何时操作","何時操作","What to do")],[
        pair("idle", "普通启动用 game.launch()。直达存档先查 worlds()，仅当 supported 为 true 时可用 playWorld(id)。", "一般啟動用 game.launch()。直達存檔先查 worlds()，僅在 supported 為 true 時可用 playWorld(id)。", "Use game.launch() for a normal launch. For quick play, call worlds() and offer playWorld(id) only when supported is true."),
        pair("starting", "提供 game.cancelStart() 取消启动。", "提供 game.cancelStart() 取消啟動。", "Offer game.cancelStart() to cancel the pending launch."),
        pair("running", "停止当前实例用 game.stop()，提醒玩家先保存游戏。", "停止目前實例用 game.stop()，提醒玩家先儲存遊戲進度。", "Offer game.stop() for this instance. Remind the player to save progress first."),
        pair("cancelling", "等待状态改变，不重复提交。", "等待狀態改變，不要重複提交。", "Wait for a state change without resubmitting.")
      ]),
      p("在 `blank` 项目填入权限并替换 `main.js`。本例只显示前八个存档。`worlds()` 按原生顺序最多返回 256 个。ID 只在本次启动器会话和对应实例内使用，不能用显示名或目录名代替。", "在 `blank` 專案填入權限並取代 `main.js`。本例只顯示前八個存檔。`worlds()` 依原生順序最多傳回 256 個。ID 僅限這次啟動器工作階段及對應實例使用，不可用顯示名稱或目錄名稱取代。", "Set the permissions in a `blank` project and replace `main.js`. This lists the first eight worlds. `worlds()` returns up to 256 in native order. Use the returned ID only within this session and instance. Never substitute a name or directory."),
      code("permissions · worlds", '["instances.read","content.read","game.launch","game.control"]'),
      code("main.js · worlds", `/** @param {LuminaContext} ctx */
async function main(ctx) {
  const { state: s, event, game } = ctx;
  ctx.observe("instances");
  const here = ctx.instances.current();
  const phase = game.state();
  if (!here || !phase) return ui.page("Minecraft", [ui.text("—")]);
  const key = event.type === "action" && s.instance === here.id ? event.id : "";
  s.instance = here.id;
  if (key === "cancel" && phase === "starting") game.cancelStart();
  if (key === "stop" && phase === "running") game.stop();
  const actions = [];
  if (phase === "starting")
    actions.push(ui.button("cancel", ctx.t({ "zh-CN": "取消启动", "zh-TW": "取消啟動", en: "Cancel launch" })));
  if (phase === "running")
    actions.push(ui.button("stop", ctx.t({ "zh-CN": "停止游戏", "zh-TW": "停止遊戲", en: "Stop game" }), "danger"));
  if (phase === "idle") {
    const { supported, items } = await game.worlds().catch(error => {
      if (error.code !== "unavailable") throw error;
      return { supported: false, items: [] };
    });
    const clicked = (s.worlds || []).findIndex((_, i) => key === "world." + i);
    const id = clicked < 0 ? null : s.worlds[clicked];
    if (id && supported && items.some(world => world.id === id)) game.playWorld(id);
    if (key === "launch") game.launch();
    const visible = supported ? items.slice(0, 8) : [];
    s.worlds = visible.map(world => world.id);
    actions.push(ui.button("launch", ctx.t({ "zh-CN": "启动游戏", "zh-TW": "啟動遊戲", en: "Launch" })));
    visible.forEach((world, i) => actions.push(ui.button("world." + i, [...world.name].slice(0, 100).join(""))));
  }
  return ui.page(here.name, [ui.text(phase), ...actions]);
}`),
      note("读存档用 `instances.read + content.read`，直达再加 `game.launch`。本地版本资料缺失时可能报 `unavailable`，保留普通启动。只做取消和停止用 `instances.read + game.control`。", "讀取存檔用 `instances.read + content.read`，直達另加 `game.launch`。本機版本資料不足時可能回報 `unavailable`，請保留一般啟動。只做取消及停止用 `instances.read + game.control`。", "World access requires `instances.read + content.read`. Add `game.launch` to start one. Missing local version data can raise `unavailable`. Leave normal launch available. For cancel and stop alone use `instances.read + game.control`."),
      links(["#profiles/instance",t("修改或复制实例","修改或複製實例","Edit or duplicate an instance")]),
      topic("order", "拖动预览，点击应用排序", "拖曳預覽，點選套用排序", "Drag to preview, then apply the order"),
      p("`scene.collection` 的拖动事件只预览顺序。记下被拖动实例和它后面的实例 ID。玩家再点「应用排序」才调用 `ctx.instances.move(id, before)`。`before` 为 null 表示整个列表的末尾。只调整顺序，不移动文件。", "`scene.collection` 的拖曳事件只預覽順序。記下移動實例和後一個實例的 ID。玩家另點「套用排序」才呼叫 `ctx.instances.move(id, before)`。`before` 為 null 代表整份清單末尾。只調整順序，不移動檔案。", "Preview the drag with `scene.collection`. Remember the dragged instance and the one that will follow it. Only a separate Apply click may call `ctx.instances.move(id, before)`. Use null for the end of the entire list. Files stay in place."),
      code("permissions · order", '["instances.read","instances.reorder","ui.scene"]'),
      code("main.js · order", `/** @param {LuminaContext} ctx */
function main(ctx) {
  const { event, state: s } = ctx;
  ctx.observe("instances");
  const list = ctx.instances.list().slice(0, 33);
  const snapshot = JSON.stringify(list.map(item => item.id));
  const rows = list.slice(0, 32).map((instance, i) => ({
    id: "r" + i, label: [...instance.name].slice(0, 160).join(""), detail: instance.mcVersion
  }));
  const byKey = new Map(rows.map((row, i) => [row.id, list[i].id]));
  if (s.snapshot !== snapshot) s.pending = null;
  else if (event.type === "collection" && event.id === "rail" && event.change === "reorder") {
    const at = event.order.indexOf(event.item);
    if (at >= 0) s.pending = {
      order: event.order, id: byKey.get(event.item),
      before: byKey.get(event.order[at + 1]) ?? list[32]?.id ?? null
    };
  } else if (event.type === "action" && s.pending) {
    if (event.id === "apply") ctx.instances.move(s.pending.id, s.pending.before);
    s.pending = null;
  }
  s.snapshot = snapshot;
  const items = s.pending ? s.pending.order.map(key => rows.find(row => row.id === key)) : rows;
  const apply = ctx.t({ "zh-CN": "应用排序", "zh-TW": "套用排序", en: "Apply order" });
  return ui.scene([
    items.length ? scene.collection("rail", items, {
      x: 32, y: 22, width: 504, height: 388,
      selection: "none", reorder: !s.pending, duration: 160
    }) : scene.text("—", 32, 22, 160, 48),
    scene.button("apply", apply, 566, 36, 224, 48, { enabled: !!s.pending }),
    scene.button("reset", "↶", 566, 100, 224, 44, { enabled: !!s.pending })
  ], { width: 820, height: 442 });
}`),
      p("示例显示前 32 项，保留第 33 项作为下一行的锚点。短行号只用于列表，提交时换成真实 ID。原顺序改变时丢弃暂存操作。一次只移动一项，收到变更后重读列表。", "範例顯示前 32 項，保留第 33 項作為下一列的定位點。短列號只用於清單，送出時換成實際 ID。原順序變更時捨棄暫存操作。一次只移動一項，收到變更後重讀清單。", "Show 32 rows and keep row 33 as the next anchor. Map short row keys to real IDs. Discard a pending move if the source order changes. Submit one move and reread the list on change."),
      topic("sheets", "接管已安装模组的详情与版本页", "接管已安裝模組的詳細資料與版本頁", "Replace installed-mod details and version selection"),
      p("已安装模组使用本地完整文件名，包含 `.jar.disabled`。在线项目则使用 `source + projectId`。先区分两者。只读本地详情需要 `instances.read + content.read`，接管时再加 `ui.scene`。", "已安裝模組使用本機完整檔名，包含 `.jar.disabled`。線上專案使用 `source + projectId`。請先區分兩者。只讀本機詳細資料需要 `instances.read + content.read`，接管時另加 `ui.scene`。", "Identify an installed mod by its exact local filename, including `.jar.disabled`. Online project details use `source + projectId`. Local reads require `instances.read + content.read`. Add `ui.scene` to provide a replacement view."),
      table([t("页面","頁面","Screen"),t("打开和读取","開啟及讀取","Open and read")],[
        pair("localMod", "从 mods.page() 选出 name，点击后调用 ctx.mods.open(name)。页面用 mods.current() 取得名字，await mods.detail(name) 读取本地资料。", "從 mods.page() 選出 name，點選後呼叫 ctx.mods.open(name)。頁面以 mods.current() 取得檔名，await mods.detail(name) 讀取本機資料。", "Select name from mods.page(). On click call ctx.mods.open(name). The page reads mods.current() and then awaits mods.detail(name)."),
        pair("modVersions", "点击后用 ctx.mods.openVersions(name)。用 mods.versions(name, options) 查兼容版本，另需 catalog.read。", "點選後使用 ctx.mods.openVersions(name)。用 mods.versions(name, options) 查詢相容版本，另需 catalog.read。", "On click call ctx.mods.openVersions(name). Query compatible releases with mods.versions(name, options) and catalog.read."),
        pair("contentDetail", "在线资源详情页用项目标识打开。调用 ctx.catalog.open(id, type, source)。", "線上資源詳細資料頁須使用專案識別碼，呼叫 ctx.catalog.open(id, type, source)。", "For an online project use ctx.catalog.open(id, type, source), with its project ID.")
      ]),
      note("这三页都需要上下文，不能直接用名称导航或作为快捷目标。`ctx.native.open` 仅可从对应页面调用。", "這三頁都需要上下文，不可直接用名稱導覽或當作快捷目標。`ctx.native.open` 僅可從對應頁面呼叫。", "All three views require context. Do not navigate to them by name or bind them as shortcuts. `ctx.native.open` only works from the corresponding active view."),
      topic("identify", "识别本地模组的来源", "識別本機模組來源", "Identify an installed mod"),
      p("`(await mods.detail(name)).project` 为空或缺少 `fileId` 时，可让玩家选择来源并点击识别。下例接管 `localMod` 页面，预览数据用 `Atlas.jar`。每次只处理一个完整文件名，不批量扫描联网。", "`(await mods.detail(name)).project` 為空或缺少 `fileId` 時，可以讓玩家選取來源並點選識別。下例接管 `localMod` 頁面，預覽資料用 `Atlas.jar`。每次只處理一個完整檔名，不批次連線掃描。", "If the project from `mods.detail(name)` is missing or lacks `fileId`, let the player identify the file with a provider. This `localMod` view can be tested with `Atlas.jar`. Submit one exact filename per click."),
      code("lumina.json · identify", JSON.stringify({
        permissions: ["ui.scene","instances.read","content.read","catalog.read","mods.identify"],
        contributes: { pages: ["localMod"] }
      }, null, 2)),
      code("main.js · identify", `/** @param {LuminaContext} ctx */
async function main(ctx) {
  const { mods, event, state: s } = ctx;
  ctx.observe("instances", "mods", "requests");
  const item = ctx.instances.current();
  const name = mods.current();
  const page = { width: 820, height: 442 };
  if (!item || !name) return ui.scene([scene.text("—", 32, 32, 500, 40)], page);
  const { project, title } = await mods.detail(name);
  const same = s.id === item.id && s.name === name;
  const key = event.type === "action" && same ? event.id : "";
  s.id = item.id;
  s.name = name;
  const result = ctx.requests.last();
  const hint = result?.action.startsWith("match.") && result.status === "failed"
    ? result.code : null;
  const layers = [
    scene.text([...(title || name)].slice(0, 100).join(""), 32, 36, 744, 52, { size: 22 }),
    scene.text(hint || (project ? project.source + " · " + project.id : "—"),
      32, 100, 744, 42)
  ];
  if (!project?.fileId) {
    const label = ctx.t({ "zh-CN": "识别来源", "zh-TW": "識別來源", en: "Identify" });
    const sources = await ctx.catalog.sources();
    sources.forEach((source, i) => {
      const id = "match." + source;
      if (key === id) mods.identify(name, source);
      layers.push(scene.button(id, label + " · " + source, 32 + i * 312, 164, 292, 48));
    });
  }
  return ui.scene(layers, page);
}`),
      note("默认来源是 modrinth。仅使用 `ctx.catalog.sources()` 返回的服务。启动器只提交匹配所需的文件指纹信息，脚本拿不到指纹、文件或密钥。有效的同源记录可直接复用。游戏运行时可以识别，安装或更新时稍后再试。", "預設來源是 modrinth。只使用 `ctx.catalog.sources()` 傳回的服務。啟動器只送出比對所需的檔案指紋資訊，指令碼無法取得指紋、檔案或金鑰。有效的同來源紀錄可以直接重用。遊戲執行中可識別，安裝或更新時請稍後再試。", "The default is modrinth. Only offer providers from `ctx.catalog.sources()`. Lumina submits fingerprint metadata for the match. File contents, fingerprints and credentials stay out of script. Valid same-provider results can be reused. Identification works during play. Wait for an installation or update to finish."),
      p("收到 `mods` 变化后重读资料。`not_found` 表示文件不存在、已改变或没有匹配项。`source_unavailable` 表示来源不可用。未匹配时不要猜项目。Modrinth 的匹配可保存在实例中，CurseForge 仅在当前授权会话有效。", "收到 `mods` 變更後重讀資料。`not_found` 表示檔案不存在、已改變或沒有相符項目。`source_unavailable` 表示來源不可用。無法配對時不要猜測專案。Modrinth 的配對可以保存在實例中，CurseForge 僅在目前授權工作階段有效。", "On a `mods` change, reread details. `not_found` covers a missing, changed or unmatched file. `source_unavailable` indicates an unavailable provider. Never guess a project. A Modrinth match can persist with the instance. CurseForge matches last only for the authorized session."),
      topic("controls", "锁定、更新和切换模组版本", "鎖定、更新及切換模組版本", "Pin, update and switch a mod version"),
      p("将下列清单字段合并到场景项目。预览选择 `localMod` 或 `modVersions`。本例同时实现操作按钮，所以申请了安装与管理权限。若只显示资料，去掉这些按钮和对应权限。", "將下列資訊清單欄位合併至場景專案。預覽選擇 `localMod` 或 `modVersions`。此例同時實作操作按鈕，因此要求安裝及管理權限。若只顯示資料，請移除這些按鈕及相關權限。", "Merge these fields into a scene project. Choose `localMod` or `modVersions` in preview. This version includes management and installation buttons. Remove those controls and permissions for a read-only view."),
      code("lumina.json · local", JSON.stringify({
        permissions: ["ui.scene","instances.read","content.read","mods.manage","catalog.read","content.install"],
        contributes: { pages: ["localMod","modVersions"] }
      }, null, 2)),
      code("main.js · local", String.raw`/** @param {LuminaContext} ctx */
async function main(ctx) {
  const { state: s, event, mods, navigation } = ctx;
  ctx.observe("instances", "mods");
  const here = ctx.instances.current();
  const name = mods.current();
  const window = { width: 820, height: 442, background: "#132D36" };
  const ink = { color: "#EFF9F5" };
  const key = event.type === "action" ? event.id : "";
  if (!name || !here) {
    if (key === "list" && here) ctx.navigate("mods");
    const label = ctx.t({ "zh-CN": "已装模组", "zh-TW": "已裝模組", en: "Installed mods" });
    return ui.scene([scene.button("list", label, 266, 184, 288, 54, { enabled: !!here })], window);
  }
  if (key === "back" && navigation.canGoBack()) {
    navigation.back();
    return ui.scene([scene.text("←", 28, 24, 48, 48, ink)], window);
  }
  const mod = await mods.detail(name);
  const token = JSON.stringify([here.id, name, mod.version, mod.pinned, mod.updateVersion, ctx.app.page]);
  const same = s.token === token;
  const idle = ctx.game.state() === "idle";
  const editable = same && idle;
  const versions = ctx.app.page === "modVersions";
  if (same && key === "choose") mods.openVersions(name);
  if (same && key === "pin") mods.setPinned(name, !mod.pinned);
  if (editable && key === "update" && !mod.pinned && mod.updateAvailable) mods.update(name);
  if (editable && key === "trash") mods.trash(name);

  const controls = [];
  if (versions && mod.project) {
    if (!same || !s.files || (key === "next" && s.next != null)) {
      const page = await mods.versions(name, { offset: same && s.files ? s.next : 0, limit: 4 });
      s.files = page.items.map(({ id, version }) => ({ id, version }));
      s.next = page.next;
    }
    if (!s.files.length) controls.push(scene.text("—", 532, 98, 258, 48, ink));
    s.files.forEach((file, i) => {
      const enabled = !mod.pinned && idle && file.id !== mod.project?.fileId;
      if (editable && enabled && key === "file." + i) mods.installVersion(name, file.id);
      controls.push(scene.button("file." + i, file.version.slice(0, 56),
        532, 98 + 60 * i, 258, 48, { enabled }));
    });
    controls.push(scene.button("next", "→", 532, 352, 258, 46, { enabled: s.next != null }));
  } else if (versions) {
    controls.push(scene.text(ctx.t({ "zh-CN": "来源未知", "zh-TW": "來源未知", en: "Unknown source" }),
      532, 98, 258, 48, ink));
  } else {
    const pin = mod.pinned
      ? ctx.t({ "zh-CN": "解锁版本", "zh-TW": "解除鎖定", en: "Unpin" })
      : ctx.t({ "zh-CN": "锁定版本", "zh-TW": "鎖定版本", en: "Pin version" });
    controls.push(
      scene.button("pin", pin, 532, 98, 258, 48),
      scene.button("choose", ctx.t({ "zh-CN": "切换版本", "zh-TW": "切換版本", en: "Versions" }),
        532, 158, 258, 48, { enabled: !!mod.project && !mod.pinned }),
      scene.button("update", ctx.t({ "zh-CN": "更新", "zh-TW": "更新", en: "Update" }),
        532, 218, 258, 48, { enabled: mod.updateAvailable && !mod.pinned && idle }),
      scene.button("trash", ctx.t({ "zh-CN": "移到回收站", "zh-TW": "移至資源回收筒", en: "Move to trash" }),
        532, 350, 258, 48, { enabled: idle, fill: "#813D43", ...ink })
    );
  }
  s.token = token;
  return ui.scene([
    scene.text([...(mod.title || name)].slice(0, 120).join(""), 32, 22, 640, 52, { ...ink, size: 24 }),
    navigation.canGoBack() && scene.button("back", "←", 714, 26, 76, 40),
    scene.document("info", [mod.version, mod.authors, mod.description].join("\n\n"),
      32, 98, 472, 298, { ...ink, radius: 14, fill: "#223E48" }),
    ...controls
  ], window);
}`),
      table([t("操作","操作","Action"),t("前提与结果","前提及結果","Requirements and results")],[
        pair("detail", "按需读取本地元数据。project 可能为 null，不能据文件名猜来源。modId 是模组自身标识。非空 icon 交给 scene.art，另需 catalog.read。", "按需讀取本機資料。project 可能為 null，不可依檔名推測來源。modId 是模組自身識別碼。非空 icon 交給 scene.art，另需 catalog.read。", "Read local metadata on demand. A null project means the provider is unknown. Never infer it from a filename or modId. Draw a non-null icon with scene.art and catalog.read."),
        pair("setPinned", "除两项读取权限外需要 mods.manage。true 锁定版本，false 解锁。解锁后重读状态，再提供更新或切换。", "兩項讀取權限外另需 mods.manage。true 鎖定版本，false 解除鎖定。解除後重讀狀態，再提供更新或切換。", "Add mods.manage to both read grants. true locks updates, false unlocks. Read the new state before offering update or switch."),
        pair("versions", "当前实例决定游戏与加载器。query 最多 80 字符，offset 0–16384，limit 1–64，默认 20。用 next 翻页，到 null 停止。", "由目前實例決定遊戲及載入器。query 最多 80 個字元，offset 0–16384，limit 1–64，預設 20。以 next 翻頁至 null。", "The host uses the instance’s game and loader. query ≤80 characters, offset 0–16384, limit 1–64, default 20. Follow next until null."),
        pair("update · installVersion", "两项读取与 mods.manage 外再加 catalog.read 和 content.install。update 使用已核实的更新计划。installVersion 的 fileId 用版本项 id。保留原有启停状态，完成后重读文件名。", "兩項讀取與 mods.manage 外，另加 catalog.read 及 content.install。update 使用已確認的更新計畫。installVersion 的 fileId 取自版本項目 id。保留原啟用狀態，完成後重新讀取檔名。", "Add catalog.read and content.install to the two read grants and mods.manage. update uses the verified plan. Pass the chosen release id to installVersion. Enabled state is preserved. Reload filenames after completion.")
      ]),
      topic("trash", "把模组移到回收站并恢复", "移至模組資源回收筒並還原", "Move a mod to trash and restore it"),
      p("前一页的移除按钮调用 `ctx.mods.trash(name)`。回收站属于当前实例，移入时若重名会自动编号。恢复必须用 `trashPage` 刚返回的完整文件名。已有同名模组，即使启停状态相反也不覆盖。", "上一頁的移除按鈕呼叫 `ctx.mods.trash(name)`。資源回收筒屬於目前實例，移入時同名檔案會自動編號。還原須使用 `trashPage` 剛傳回的完整檔名。已有同名模組，即使啟用狀態相反也不覆寫。", "The previous view calls `ctx.mods.trash(name)`. Each instance has its own recoverable trash. Colliding names can be numbered on entry. Restore with the exact name from a fresh `trashPage`. An installed mod with the same name blocks restoration, even if its enabled state differs."),
      code("permissions · trash", '["instances.read","content.read","mods.manage"]'),
      code("main.js · trash", `/** @param {LuminaContext} ctx */
async function main(ctx) {
  const { event, state: s } = ctx;
  ctx.observe("instances", "mods");
  const here = ctx.instances.current();
  const title = ctx.t({ "zh-CN": "模组回收站", "zh-TW": "模組資源回收筒", en: "Mod trash" });
  if (!here) return ui.page(title, [ui.text("—")]);
  const key = event.type === "action" && here.id === s.owner ? event.id : "";
  const offset = key === "next" ? s.next : key.startsWith("restore.") ? s.offset : 0;
  const page = await ctx.mods.trashPage({ offset, limit: 8 });
  const index = (s.names || []).findIndex((_, i) => key === "restore." + i);
  const idle = ctx.game.state() === "idle";
  if (index >= 0 && idle && page.items.some(item => item.name === s.names[index]))
    ctx.mods.restore(s.names[index]);
  s.owner = here.id;
  s.names = page.items.map(item => item.name);
  s.next = page.next;
  s.offset = page.offset;
  const restore = ctx.t({ "zh-CN": "恢复", "zh-TW": "還原", en: "Restore" });
  return ui.page(title, [
    ui.text(here.name + " · " + page.total + (page.truncated ? "+" : "")),
    ...s.names.map((name, i) => ui.row(ui.text(name),
      ui.button("restore." + i, restore, "secondary", idle))),
    ui.row(ui.button("first", "↤"), ui.button("next", "→", "secondary", s.next != null))
  ]);
}`),
      note("只读回收站可省略 `mods.manage`。查询参数同 `ctx.content.page`。移入、恢复、更新及换版需要游戏已退出，每项由玩家点击触发。没有永久删除接口。", "唯讀資源回收筒可省略 `mods.manage`。查詢參數同 `ctx.content.page`。移入、還原、更新及換版前須結束遊戲，每項由玩家點選觸發。沒有永久刪除介面。", "Omit `mods.manage` for read-only trash. Use the filters from `ctx.content.page`. Moving to trash, restoring, updating and switching versions each require a click with the game closed. No permanent deletion API is available."),
      links(["#launcher/batch",t("批量启停模组","批次啟用及停用模組","Enable or disable multiple mods")],["#details/start",title("details")])
    ].join("");
    case "testing": return [
      p("从公开仓库根目录执行命令。下面用 my-tool 表示项目目录。使用带空格的路径时记得加双引号。", "請從公開儲存庫根目錄執行指令。以下用 my-tool 代表專案目錄。路徑含空格時請加雙引號。", "Run commands at the public repository root. Replace my-tool with your project directory. Quote paths containing spaces."),
      topic("commands", "命令速查", "指令速查", "Command reference"),
      code("Terminal", cli + "help"),
      table([t("命令与参数","指令與參數","Command and arguments"),t("行为","行為","Behavior")], [
        pair("book", "离线打开三语百科和示例库。只在本机提供访问，按 Ctrl+C 停止。", "離線開啟三語百科和範例庫。僅限本機存取，按 Ctrl+C 停止。", "Open the guide and examples offline on this computer. Stop with Ctrl+C."),
        pair("new <dir> [example]", "在新目录或空目录创建项目。默认 hello。用 blank 生成零权限空白页，也可以填示例的目录名。", "在新目錄或空目錄建立專案。預設 hello。用 blank 產生零權限空白頁，或填入範例的目錄名稱。", "Create a project in a new or empty directory. Use blank for a page with no permissions or pass an example folder name. Defaults to hello."),
        pair("add <dir> <kit>", "复制一个库。可选 curve、layout、color、data、timeline、widget。保留已有文件。", "複製一個程式庫，可選 curve、layout、color、data、timeline、widget。已有檔案會保留。", "Copy one kit from curve, layout, color, data, timeline or widget. Existing files are preserved."),
        pair("lib <dir> <name>", "生成可编辑的本地库。用 lumina.use 取出接口。", "產生可編輯的本機函式庫。使用 lumina.use 取得介面。", "Generate an editable local library. Access it with lumina.use."),
        pair("types [query] [--json]", "按类型名、字段或关键词查数据结构。例如 types LuminaStatus.players。", "以型別、欄位或關鍵字查詢資料結構。例如 types LuminaStatus.players。", "Look up a type, field or keyword. Try types LuminaStatus.players."),
        pair("docs [query] [--json]", "按全名优先匹配，其余关键词需全部匹配。无关键词时列出全部。加 --json 只输出数组，未匹配为 []。", "優先比對全名，其他關鍵字須全部符合。省略關鍵字列出全部。加 --json 僅輸出陣列，無結果為 []。", "Prefer exact names. Otherwise require every keyword. Omit the query for all methods. --json outputs only an array, empty on no match."),
        pair("check <dir|package>", "检查清单、字节数、库与入口合并后的语法、PNG 文件头。不会执行脚本或解码整张图片。", "檢查資訊清單、位元組數、函式庫與入口合併後的語法、PNG 檔頭。不執行指令碼，也不解碼整張圖片。", "Check manifest, byte counts, bundled syntax and PNG headers. Does not run code or decode full images."),
        pair("preview <dir>", "启动本机预览，打开终端给出的网址。保存后自动重载。Ctrl+C 退出。", "啟動本機預覽，開啟終端機顯示的網址。儲存後自動重新載入。Ctrl+C 結束。", "Open the local URL printed in the terminal. Saving reloads the preview. Stop with Ctrl+C."),
        pair("pack <dir> [out]", "默认写入项目内的 <id>.lumina.json。可指定输出路径。只替换同一 ID 的有效旧包。", "預設寫入專案內的 <id>.lumina.json。可指定輸出路徑。僅替換相同 ID 的有效舊套件。", "Write <id>.lumina.json in the project or specify a destination. Only a valid earlier package with the same ID can be replaced."),
        pair("--lang", "取 zh-CN、zh-TW 或 en。优先于环境变量 LUMINA_LANG 和系统语言。", "填入 zh-CN、zh-TW 或 en。優先於環境變數 LUMINA_LANG 和系統語言。", "Choose zh-CN, zh-TW or en. Overrides the LUMINA_LANG environment variable and system locale.")
      ]),
      topic("preview", "用预览查事件", "用預覽檢查事件", "Inspect events in preview"),
      code("Terminal", cli + "check my-tool\n" + cli + "preview my-tool"),
      p("打开预览后，展开「事件」。先看 open，再点一个按钮看 action。核对按钮 ID、页面是否更新、是否发出了预期操作。点「重置」清除模拟状态和存储。", "開啟預覽後，展開「事件」。先看 open，再按一個按鈕查看 action。核對按鈕 ID、頁面更新和送出的操作。點「重設」清除模擬狀態及儲存空間。", "Expand Events. Check the initial open event, then click a button and inspect action. Verify its ID, updated view and requested effect. Reset clears simulated state and storage."),
      p("浏览器预览只用模拟数据。默认支持 `play.example.com`、`https://api.example.com/news` 和 `https://social.example.com`。加入、复制和聊天只在预览中模拟。自定义地址的响应写在 `mock.json`。", "瀏覽器預覽只用模擬資料。預設支援 `play.example.com`、`https://api.example.com/news` 和 `https://social.example.com`。加入、複製與聊天只在預覽中模擬。自訂位址的回應寫在 `mock.json`。", "Browser previews use simulated data. Built-in responses cover `play.example.com`, `https://api.example.com/news` and `https://social.example.com`. Joins, clipboard writes and chat stay in the preview. Define custom responses in `mock.json`."),
      topic("mock", "用自己的返回格式测试", "用自訂回傳格式測試", "Test your own response format"),
      p("预览中点复制或导出，先查看生成的文本，再决定是否写入剪贴板或下载 .txt。重置会清除预览中的状态和模拟存储。", "預覽中按複製或匯出，先查看產生的文字，再決定是否寫入剪貼簿或下載 .txt。重設會清除預覽中的狀態與模擬儲存空間。", "Copy and export actions open a text preview. Review it before copying to your clipboard or downloading a .txt file. Reset clears the preview state and simulated storage."),
      code("Terminal · mock", cli + "new my-test server\n" + cli + "preview my-test"),
      p("在 `my-test/lumina.json` 替换以下两个字段，保留其他字段。将下一段保存为同一目录的 `mock.json`，打开终端显示的本机地址。只填虚构数据。", "在 `my-test/lumina.json` 替換以下兩個欄位，保留其他欄位。將下一段存成同一資料夾的 `mock.json`，開啟終端機顯示的本機位址。請只填虛構資料。", "Replace the following two fields in `my-test/lumina.json` and keep the others. Save the next block beside it as `mock.json`. Visit the local URL in your terminal. Use fictional data only."),
      code("lumina.json · mock", JSON.stringify({servers:["play.garden.example.org:25566"],origins:["https://api.garden.example.org"]}, null, 2)),
      code("mock.json", JSON.stringify({status:[{address:"play.garden.example.org:25566",players:{online:4,max:20},version:"1.21.1",protocol:767,motd:"Welcome",latencyMs:28}],http:[{method:"GET",url:"https://api.garden.example.org/news",json:{title:"Garden",body:"New map on Saturday."}}]}, null, 2)),
      p("人数应为 4 / 20，公告标题为 Garden。将 `json` 整项换为 `\"error\": \"timeout\"` 试断网。保存后自动重载，预览不会发出真实请求。打包时不包含 `mock.json`。", "人數應為 4 / 20，公告標題為 Garden。把 `json` 整項換成 `\"error\": \"timeout\"` 測試斷線。儲存後自動重新載入，預覽不會發出真實請求。封裝時不包含 `mock.json`。", "Expect 4 / 20 players and the Garden headline. Replace the entire `json` field with `\"error\": \"timeout\"` to test a failure. Saving reloads the preview. It makes no live requests. Packaging excludes `mock.json`."),
      table([t("字段","欄位","Field"),t("匹配规则","比對規則","Matching rules")], [
        pair("status", "最多 16 条。address 与 servers 完全一致，含端口。可用 address 和 error 测试失败。", "最多 16 筆。address 與 servers 完全相同，含連接埠。可用 address 和 error 測試失敗。", "Up to 16 entries. Match the entire servers address including the port. Use address and error to simulate failure."),
        pair("http", "最多 32 条。按 GET 或 POST 和完整 URL 匹配，查询参数顺序也要一致。忽略请求正文。每条只填 json 或 error。", "最多 32 筆。以 GET 或 POST 和完整 URL 比對，查詢參數順序也須相同。忽略請求內容。每筆只填 json 或 error。", "Up to 32 entries. Match GET or POST and the exact URL, including parameter order. Request bodies are ignored. Set either json or error."),
        pair("social", "在 social 项目中将 origin 和 server 分别设为清单中的来源和游戏地址，就能在自定义地址上模拟访客大厅。", "在 social 專案中將 origin 和 server 分別設為資訊清單中的來源與遊戲位址，即可用自訂位址模擬訪客大廳。", "In a social project set origin and server to a declared origin and game address to simulate a guest lobby on your own addresses."),
        pair("network_error", "先核对权限和地址，检查是否命中模拟数据。整个文件上限 512 KiB，每条 json 上限 256 KiB。", "核對權限與位址後，檢查是否符合模擬資料。檔案上限 512 KiB，每筆 json 上限 256 KiB。", "Verify permissions, addresses and fixture matches. The file limit is 512 KiB. Each json value may use up to 256 KiB.")
      ]),
      topic("ship", "发布前逐项检查", "發佈前逐項檢查", "Preflight checks"),
      code("Terminal", cli + "pack my-tool demo.lumina.json\n" + cli + "check demo.lumina.json"),
      table([t("检查项","檢查項目","Check"),t("通过标准","通過標準","Pass condition")], [
        pair(t("界面","介面","UI"), "三档窗口、三语和深浅主题下文字清晰。减少动效时直接显示可操作的终态。", "三種視窗尺寸、三語及深淺佈景均可閱讀。減少動效時直接顯示可操作的最終狀態。", "All three languages and window sizes are readable in light and dark themes. Reduced motion goes straight to a usable final state."),
        pair(t("操作","操作","Actions"), "点击直接提交。失败不丢草稿。取消启动、导出或任务后不显示成功。", "點選直接送出。失敗不遺失草稿。取消啟動、匯出或工作後不可顯示成功。", "Submit on click. Preserve drafts on failure. Never show success for a canceled launch, export or task."),
        pair(t("真机","實機","Desktop"), "用测试实例安装打包文件。核对首次授权、同范围更新、新增权限提示、图片、实例切换和单包停用。", "在測試實例安裝封裝檔案。檢查首次授權、同範圍更新、新權限提示、圖片、實例切換及個別套件停用。", "Install the package using a test instance. Check the initial grant, same-scope update, expanded access prompt, images, switching instances and disabling one package."),
        pair(t("分享","分享","Sharing"), "改好作者、版本与 ID，附许可和最小兼容要求。不要把账号、令牌、私人路径或真实聊天打进包。", "更新作者、版本及 ID，附授權與最低相容需求。請勿封裝帳號、權杖、私人路徑或真實對話。", "Set author, version and ID. Include license and compatibility requirements. Exclude accounts, tokens, private paths and real chat logs.")
      ]),
      links(install, errors, limits)
    ].join("");
    case "lifecycle": return [
      p("每次事件都从头运行一次脚本。把声明放在文件顶层，把读写数据、页面逻辑和界面返回值放进 `main(ctx)`。有异步读取时使用 `async function main(ctx)`。", "每次事件都從頭執行一次指令碼。將宣告放在檔案頂層，資料讀寫、頁面邏輯與介面回傳值放進 `main(ctx)`。有非同步讀取時使用 `async function main(ctx)`。", "Each event runs the script from scratch. Put declarations at the top level and data access, logic and view construction inside `main(ctx)`. Use `async function main(ctx)` for asynchronous reads."),
      topic("events", "事件按什么顺序触发", "事件的觸發順序", "Event order"),
      p("按文件名执行 `lib/*.js`，再执行 `main.js` 的顶层声明。初始化 `lumina.mount` 指定的库后，先触发当前事件的通用监听器，再触发相应的定向监听器，最后调用 `main` 返回一个界面。", "依檔名執行 `lib/*.js`，再執行 `main.js` 頂層宣告。初始化 `lumina.mount` 指定的函式庫後，先觸發目前事件的通用監聽器，再觸發對應的指定監聽器，最後呼叫 `main` 傳回一個介面。", "Run `lib/*.js` in filename order, then the top-level declarations in `main.js`. Initialize libraries requested with `lumina.mount`, dispatch general listeners followed by targeted ones, then call `main` for a single view."),
      table(["ctx.event.type",t("触发条件","觸發條件","Trigger")], [
        pair("open", "首次打开或重新进入普通页面。", "首次開啟或重新進入一般頁面。", "A new visit to the ordinary page."),
        pair("entry", "打开指定工具。读取 event.id，依次触发 entry、entry:<id>。不授予 action 权限。", "開啟指定工具。讀取 event.id，依序觸發 entry、entry:<id>。不授予 action 權限。", "Open a specific tool. Read event.id. Dispatch entry followed by entry:<id>. No action privileges."),
        pair("action", "玩家操作控件。读取 `event.id`、`event.value` 和 `ctx.form`。", "玩家操作控制項。讀取 `event.id`、`event.value` 和 `ctx.form`。", "A control was used. Read `event.id`, `event.value` and `ctx.form`."),
        pair("gesture", "手势区域触发。读取 event.trigger、位置和位移。此事件不授予 action 权限。", "手勢區域觸發。讀取 event.trigger、位置與位移。此事件不授予 action 權限。", "A zone was used. Read event.trigger, position and displacement. It grants no action privileges."),
        pair("collection", "列表提交选择、排序、激活或右键操作。读取 change、item、selected 和 order。无 action 权限。", "清單提交選取、排序、啟用或右鍵操作。讀取 change、item、selected 和 order。無 action 權限。", "A list commits selection, reordering, activation or context. Read change, item, selected and order. No action privileges."),
        pair("scroll", "开启 notify 后，玩家停下滚动时接收偏移。依次触发 scroll、scroll:<id>，无 action 权限。", "開啟 notify 後，在玩家停止捲動時接收偏移量。依序觸發 scroll、scroll:<id>，無 action 權限。", "With notify enabled, receive settled offsets via scroll and scroll:<id>. No action privileges."),
        pair("change", "已订阅的数据发生变化。读取 event.topics 后重新获取。", "已訂閱的資料發生變更。讀取 event.topics 後重新取得。", "Subscribed data changed. Read event.topics and fetch the latest values."),
        pair("context", "实例、语言等环境发生变化。原生图层在窗口调整后也会收到。", "實例、語言等環境改變。原生圖層在視窗調整後也會收到。", "Instance or locale changed. Native scenes also receive it after resizing."),
        pair("refresh", "玩家手动刷新。", "玩家手動重新整理。", "The player explicitly refreshed the view."),
        pair("tick", "可选的可见页定时更新。清单 `refreshMs` 取 3000–3600000 毫秒。", "選用的可見頁面定時更新。資訊清單 `refreshMs` 取 3000–3600000 毫秒。", "Optional update while visible. Set `refreshMs` in the manifest to 3000–3600000 ms.")
      ]),
      topic("observe", "数据变化时再刷新", "資料變更時再更新", "Refresh only when data changes"),
      p("要显示动态任务列表，在每次绘制时调用 `ctx.observe(\"tasks\")`。只需要 `tasks.read`。任务变化后，启动器把通知合并为 `change` 事件，随后重新运行 `main`。不用设置 `refreshMs`。", "要顯示動態工作清單，每次繪製時呼叫 `ctx.observe(\"tasks\")`。只需要 `tasks.read`。工作變更時，啟動器會將通知合併為 `change` 事件，再次執行 `main`。不必設定 `refreshMs`。", "For a live task list, call `ctx.observe(\"tasks\")` on every render with only `tasks.read`. When tasks change, the launcher coalesces updates into a `change` event and runs `main` again. Omit `refreshMs`."),
      code("main.js · observe", `function main(ctx) {
  ctx.observe("tasks");
  const title = ctx.t({ "zh-CN": "任务", "zh-TW": "工作", en: "Tasks" });
  const rows = ctx.tasks.list().slice(0, 12).map(task =>
    ui.text(task.title + (task.percent == null ? "" : " · " + task.percent + "%")));
  return ui.page(title, rows.length ? rows : [ui.text("—")]);
}`),
      table([t("主题","主題","Topic"),t("权限与范围","權限與範圍","Permission and scope")],[
        pair("theme · navigation", "无额外权限。导航变化后用 ctx.navigation.items() 和 entries() 重读可见标签和工具。", "無須額外權限。導覽變更後用 ctx.navigation.items() 和 entries() 重新讀取可見分頁及工具。", "No extra permissions. On navigation changes, re-read visible tabs and tools with ctx.navigation.items() and entries()."),
        pair("accounts", "需 accounts.show。重读 ctx.accounts.list() 或 current()。", "需要 accounts.show。重新讀取 ctx.accounts.list() 或 current()。", "Requires accounts.show. Refresh ctx.accounts.list() or current()."),
        pair("requests", "无需额外权限。ctx.requests.last() 读取本页最近的请求结果。", "無須額外權限。ctx.requests.last() 讀取此頁最近的要求結果。", "No extra grant. Read the latest result on this page with ctx.requests.last()."),
        pair("tasks · settings · extensions", "依次需要 tasks.read、settings.read、extensions.read。", "依序需要 tasks.read、settings.read、extensions.read。", "Require tasks.read, settings.read and extensions.read respectively."),
        pair("packs", "持有 packs.import 或 packs.export 任一权限即可。状态变化后重新读取 preview 或 entries。", "有 packs.import 或 packs.export 其中一項權限即可。狀態變更後重新讀取 preview 或 entries。", "Grant either packs.import or packs.export. Refresh preview or entries on change."),
        pair("instances · mods", "instances.read 包含运行状态。mods 需 content.read，仅报告启动器已知的变动，不监视任意文件。", "instances.read 包含執行狀態。mods 需要 content.read，僅回報啟動器已知的變更，不監看任意檔案。", "instances.read includes running state. mods needs content.read and reports host-known changes only. It does not watch arbitrary files.")
      ]),
      p("`ctx.observe(\"theme\", \"navigation\")` 可同时订阅多项。库和入口的声明会合并去重。默认无订阅，下一次绘制遗漏的主题即停止订阅。只有当前可见页接收通知，没有历史重放。", "`ctx.observe(\"theme\", \"navigation\")` 可同時訂閱多項。程式庫與進入點的宣告會合併去重。預設無訂閱，下次繪製省略的主題即停止訂閱。僅目前可見頁面收到通知，不重播歷史。", "Use `ctx.observe(\"theme\", \"navigation\")` for multiple topics. Calls from libraries and the entry point merge. No topics are watched by default. Omit a topic on the next render to stop watching it. Only the active visible page receives changes, without replay."),
      note("只读的 event.topics 只有主题名，数据需重新查询。执行顺序为通用 change 监听器、按 topics 顺序的 change:主题 监听器、main。change 不能发起宿主操作。", "唯讀的 event.topics 只有主題名稱，須重新查詢資料。執行順序為一般 change 監聽器、依 topics 順序的 change:主題 監聽器、main。change 無法要求宿主操作。", "Read-only event.topics carries names only. Read fresh data. Generic change listeners run first, then change:topic listeners in topic order and finally main. A change grants no action privileges."),
      p("独立预览中打开「事件 → 模拟变更通知」。这里仅显示本页已订阅的主题。点击可模拟通知，不会改动数据。要观察实际内容变化，可在预览里切换主题或实例。", "獨立預覽中開啟「事件 → 模擬變更通知」。僅顯示本頁已訂閱的主題。點選可模擬通知，不會改動資料。要觀察內容變更，可在預覽裡切換佈景主題或實例。", "Open Events → Simulate a change in the preview. Only observed topics are shown. Press one to simulate a notification without changing data. Switch themes or instances to see a change in the preview data."),
      links(method("ctx.observe"),method("lumina.on")),
      topic("state", "什么数据应该放在哪里", "如何安排資料", "Where to keep data"),
      table([t("字段","欄位","Field"),t("用途","用途","Use")], [
        pair("ctx.state", "当前页面会话的 JSON 对象。离开后丢弃。为路由保留 `$routes`。", "目前頁面工作階段的 JSON 物件。離開後捨棄。請保留 `$routes` 給路由使用。", "A JSON object for this visit. Discarded on exit. Leave `$routes` to the router."),
        pair("ctx.storage", "需要 storage 权限。保存偏好，停用仍保留。请勿保存密码或令牌。", "需 storage 權限。可儲存偏好，停用後仍保留。請勿儲存密碼或權杖。", "Requires storage. Keeps preferences while disabled. Never store passwords or tokens."),
        pair("ctx.form", "按输入框 ID 读取草稿字符串。原生开关和滑块在 `ctx.event.value` 返回布尔值或数值。", "依輸入框 ID 取得草稿字串。原生開關和滑桿在 `ctx.event.value` 回傳布林值或數值。", "Read text drafts by input ID. Native switches and sliders report booleans and numbers in `ctx.event.value`."),
        pair("ctx.window", "逻辑宽高已扣除 insetTop，scale 是缩放倍数。custom 表示自定义全窗。", "邏輯寬高已扣除 insetTop，scale 是縮放倍數。custom 代表自訂全視窗。", "Logical size already excludes insetTop. scale is the DPI scale. custom identifies a custom frame."),
        pair("ctx.app", "api、version、当前入口 page、能力 features 和模拟标记 preview。", "api、version、目前入口 page、功能 features 和模擬標記 preview。", "api, version, the active page, features and the preview flag."),
        pair("ctx.extension", "扩展 id、版本、本地化名称、权限、来源及服务器地址。", "擴充功能 id、版本、當地語系名稱、權限、來源及伺服器位址。", "Extension id, version, localized name, permissions, origins and servers."),
        pair("ctx.locale / ctx.theme", "扩展语言可为 zh-CN、zh-TW、en。实际配色为 light、dark、oled。", "擴充功能語言可為 zh-CN、zh-TW、en。實際配色為 light、dark、oled。", "Extension language is zh-CN, zh-TW or en. Effective palette is light, dark or oled."),
        pair("ctx.limits", "查看每次事件的请求次数限制、状态与存储的字节上限。", "查看單次事件的請求次數限制、狀態及儲存空間的位元組上限。", "Inspect per-event request count and maximum state and storage bytes.")
      ]),
      topic("actions", "如何请求启动器操作", "如何要求啟動器執行動作", "Request a launcher action"),
      p("一次真实交互最多交给启动器一个主要动作，另可附一条提示。先切换实例，再让玩家点击启动。不能在打开页面或定时更新时擅自启动。异步查询可能失败，请保留上次结果并给出重试按钮。", "一次真實互動最多交給啟動器一個主要動作，另可附一則提示。請先切換實例，再讓玩家按啟動。不可在開啟頁面或定時更新時擅自啟動。非同步查詢可能失敗，請保留上次結果並提供重試按鈕。", "A real interaction can request one primary host action plus one toast. Select an instance, then let the player click Play separately. Opening or polling cannot launch the game. Keep previous data when a read fails and offer a retry button."),
      code("main.js", `function main(ctx) {
  if (ctx.event.id === "prefs") ctx.navigate("settings");
  return ui.page("Lumina", [ui.button("prefs", ctx.t({
    "zh-CN": "打开设置", "zh-TW": "開啟設定", en: "Open settings"
  }))]);
}`),
      links(method("lumina.on"), method("ctx.storage.get"), method("ctx.navigate"), limits)
    ].join("");
    case "theme": return [
      p("要保留原来的账号、实例切换和启动按钮，只换材质和壁纸，选纯主题。程序继续用 Slint 绘制原控件，主题不读取实例或账号，也不需要启动游戏的权限。", "若要保留原來的帳號、實例切換與啟動按鈕，只換材質和桌布，請選純佈景主題。程式繼續用 Slint 繪製原控制項。佈景主題不讀取實例或帳號，也不需要啟動遊戲的權限。", "Choose a theme to keep the account, instance switcher and launch button in place. Slint draws the original controls. The theme needs no access to instances, accounts or game launch."),
      topic("apply", "先试用澄海", "先試用澄海", "Start with Seaglass"),
      code("Terminal", [cli + "new my-theme seaglass", cli + "check my-theme", cli + "pack my-theme seaglass.lumina.json"].join("\n")),
      p("导入并启用后，点「应用外观」。可用「选择壁纸」换图，「还原壁纸」恢复原图。需要版本标签右键等入口时，另到「快捷操作」里应用。发布前改成自己的 ID、名称和作者。", "匯入並啟用後，點選「套用外觀」。可用「選擇桌布」換圖，「還原桌布」恢復原圖。需要版本標籤右鍵等功能時，另到「快捷操作」套用。發佈前改用自己的 ID、名稱和作者。", "Import and enable the package, then apply its appearance. Choose or restore a wallpaper from the manager. Apply bindings such as right-click on the version label under Shortcuts. Set your own ID, name and author before publishing."),
      links(["#examples/seaglass", t("澄海示例","澄海範例","Seaglass example")], install),
      topic("manifest", "只用一个清单换肤", "只用一份資訊清單換膚", "Style the UI with one manifest"),
      p("把下方文件存入空文件夹。只申请 `appearance`，让玩家在启动器里选图。省略 `main.js` 和 `refreshMs`。", "將下方檔案存入空資料夾。僅要求 `appearance`，讓玩家在啟動器裡選圖。省略 `main.js` 和 `refreshMs`。", "Save this file in an empty folder. Request only `appearance` and let players choose an image in Lumina. Omit `main.js` and `refreshMs`."),
      code("lumina.json · theme", JSON.stringify({
        api: 1, id: "garden.lagoon", version: "0.1.0", name: t("浅湾","淺灣","Lagoon"), author: "Garden Studio",
        permissions: ["appearance"],
        appearance: {
          background: { source: "user", fit: "cover", alignY: 0.4 },
          material: { kind: "liquid", tint: "#09243324", blur: 2, refraction: 0.85, range: 12, highlight: 0.42 },
          parts: {
            hero: { normal: { protection: 0.38, radius: 18 } },
            instance: { selected: { tint: "#11405830" } },
            primaryButton: { normal: { follow: true }, hover: { highlight: 0.65 }, pressed: { range: 8 } }
          }
        }
      }, null, 2)),
      topic("background", "壁纸跟随窗口", "桌布跟隨視窗", "Fit a wallpaper to the window"),
      table([t("background 字段","background 欄位","background field"), t("设置","設定","Setting")], [
        pair("source", "必填。user 只用玩家选图。package 随包提供一张图，玩家也能换图。", "必填。user 只用玩家選圖。package 隨套件提供一張圖，玩家也能換圖。", "Required. user uses only a local selection. package bundles a wallpaper that the player can override."),
        pair("fit", "cover 等比铺满并裁剪，默认值。contain 等比完整显示。fill 拉伸。", "cover 等比填滿並裁切，為預設值。contain 等比完整顯示。fill 拉伸。", "cover crops to fill by default. contain keeps the full image visible. fill stretches it."),
        pair("alignX · alignY", "0–1，默认 0.5 居中。0 对齐左或上，1 对齐右或下。", "0–1，預設 0.5 置中。0 靠左或靠上，1 靠右或靠下。", "0–1, centered at 0.5 by default. Use 0 for left or top and 1 for right or bottom."),
        pair("zoom", "1–3，默认 1。数值越大，裁掉的边缘越多。", "1–3，預設 1。數值越大，裁掉的邊緣越多。", "1–3, default 1. Higher values crop more of the edges.")
      ]),
      p("自带壁纸时，改为 `source: \"package\"`，把 `wallpaper.png` 放在 `lumina.json` 旁边。PNG 文件最多 4 MiB，每边最多 4096 像素，总计不超过 8,388,608 像素。打包器单独写入 `wallpaper`，不占场景图片配额。清单不接收路径或网址。", "自備桌布時，改成 `source: \"package\"`，把 `wallpaper.png` 放在 `lumina.json` 旁。PNG 檔案最多 4 MiB，每邊最多 4096 像素，合計不得超過 8,388,608 像素。封裝工具單獨寫入 `wallpaper`，不占場景圖片配額。資訊清單不接受路徑或網址。", "To bundle an image, use `source: \"package\"` and place `wallpaper.png` next to `lumina.json`. Limit the PNG to 4 MiB, 4096 pixels per side and 8,388,608 pixels total. The packer writes `wallpaper` separately from scene assets. The manifest accepts no paths or URLs."),
      p("玩家可在桌面选择 PNG、JPEG 或 WebP，最多 12 MiB、每边 8192 像素、共 16,777,216 像素。启动器在本机保留副本，扩展拿不到文件名、路径或图片数据。", "玩家可在桌面選擇 PNG、JPEG 或 WebP，最多 12 MiB、每邊 8192 像素、共 16,777,216 像素。啟動器在本機保留副本，擴充功能無法取得檔名、路徑或圖片資料。", "On desktop the player can choose PNG, JPEG or WebP up to 12 MiB, 8192 pixels per side and 16,777,216 pixels total. Lumina keeps a local copy. The extension receives no filename, path or image data."),
      topic("materials", "调整玻璃的通透度和边缘", "調整玻璃的通透度與邊緣", "Tune transparency and edges"),
      p("在 `material` 设置整套控件的基准材质。场景中矩形、按钮和原生控件的 `backdrop` 也用这组字段。每份材质至少填一项。省略不改的字段，不填 `null`。", "在 `material` 設定整套控制項的基礎材質。場景中矩形、按鈕與原生控制項的 `backdrop` 也用這組欄位。每份材質至少填一項。省略不更改的欄位，別填 `null`。", "Set shared styling in `material`. Scene boxes, buttons and native controls accept the same fields in `backdrop`. Set at least one field. Omit unused fields instead of passing `null`."),
      table([t("材质字段","材質欄位","Material field"), t("取值与效果","值與效果","Range and effect")], [
        pair("kind", "liquid 液态玻璃、frosted 毛玻璃、clear 透明、solid 实色。", "liquid 液態玻璃、frosted 霧面玻璃、clear 透明、solid 純色。", "liquid for refraction, frosted for diffusion, clear for transparency or solid for a flat color."),
        pair("tint", "叠色 #RRGGBB 或 #RRGGBBAA。末两位从 00 全透到 FF 不透。", "疊色 #RRGGBB 或 #RRGGBBAA。末兩位從 00 全透到 FF 不透。", "Tint in #RRGGBB or #RRGGBBAA. The last pair runs from 00 transparent to FF opaque."),
        pair("blur", "模糊 0–32。想看清山脊和水纹，先试 2。", "模糊 0–32。想看清山脊與水紋，先試 2。", "Blur 0–32. Try 2 to keep ridgelines and ripples visible."),
        pair("refraction · range", "折射强度 0–2，边缘作用范围 0–64。边缘太厚先缩小 range。", "折射強度 0–2，邊緣作用範圍 0–64。邊緣太厚先縮小 range。", "Refraction strength 0–2 and edge width 0–64. Lower range for a thinner rim."),
        pair("highlight · shadow", "高光和阴影各 0–1。先调折射，再补少量高光。", "高光與陰影各 0–1。先調折射，再補少量高光。", "Highlights and shadows each use 0–1. Tune refraction before adding a subtle highlight."),
        pair("protection", "文字局部保护 0–1。背景过亮时先调这里，保留卡片其他区域的细节。", "文字局部保護 0–1。背景過亮時先調這裡，保留卡片其他區域的細節。", "Local text protection 0–1. Increase this on bright backgrounds to preserve detail elsewhere."),
        pair("follow", "true 或 false。由启动器处理跟光，无需用脚本逐帧刷新。", "true 或 false。由啟動器處理跟光，無須以指令碼逐幀重新整理。", "true or false. The launcher handles light tracking without frame-by-frame script updates."),
        pair("radius", "控件材质圆角 0–64。场景优先设置图层的 radius。", "控制項材質圓角 0–64。場景優先設定圖層的 radius。", "Part corner radius 0–64. Prefer the layer’s radius in a scene.")
      ]),
      topic("parts", "单独调整一个控件", "單獨調整一個控制項", "Override a single control"),
      table([t("parts 键名","parts 鍵名","Key in parts"), t("位置","位置","Target")], [
        pair("titleBar · account", "顶栏、账号胶囊", "頂列、帳號膠囊", "Title bar and account pill"),
        pair("rail · instance", "实例栏、单个实例项", "實例列、單一實例項目", "Instance rail and one instance item"),
        pair("hero · version", "首页主卡、版本标签", "首頁主卡、版本標籤", "Home card and version tag"),
        pair("button · primaryButton", "普通按钮、主按钮", "一般按鈕、主要按鈕", "Standard and primary buttons"),
        pair("divider · statusBar", "分隔线、底栏", "分隔線、底列", "Divider and status bar"),
        pair("panel · card · input", "面板、卡片、输入框", "面板、卡片、輸入框", "Panels, cards and inputs")
      ]),
      p("从默认材质开始，先叠加 `material`，再按下方顺序应用控件当前符合的状态。后面只覆盖同名字段。上例中主按钮被按下时，`range` 变成 8，`follow` 仍为真。", "從預設材質開始，先疊加 `material`，再依下列順序套用控制項目前符合的狀態。後面只覆蓋同名欄位。上例按下主要按鈕時，`range` 變成 8，`follow` 仍為真。", "Start with native defaults, apply `material`, then apply matching states in the order below. Later values replace only the fields they set. Pressing the example’s primary button changes `range` to 8 and keeps `follow` enabled."),
      code("parts", "normal → selected → focus → hover → pressed → disabled"),
      p("例如 `parts.instance.selected` 只调半透明叠色，让选中标记和玻璃分开。换浅色壁纸，调整窗口大小，切换实例并按下主按钮，检查文字和折射边缘。最终效果以启动器为准。", "例如 `parts.instance.selected` 只調半透明疊色，讓選取標記與玻璃分開。換淺色桌布、調整視窗大小、切換實例並按下主要按鈕，檢查文字與折射邊緣。最終效果以啟動器為準。", "Give `parts.instance.selected` a translucent tint so the selection marker stays distinct. Try a light wallpaper, resize, switch instances and press the primary button. Check legibility and edge alignment in Lumina."),
      topic("palette", "给不同页面配色", "為不同頁面配色", "Style individual native pages"),
      p("`appearance.palette` 改原生颜色。按 `light`、`dark`、`oled` 分组，每组至少设置一种颜色。OLED 沿用未覆盖的深色值。用 `#RRGGBB` 或 `#RRGGBBAA`。启动器可为可读性调整颜色，受保护界面保留原样。", "`appearance.palette` 調整原生色彩。依 `light`、`dark`、`oled` 分組，每組至少設定一種顏色。OLED 沿用未覆蓋的深色值。使用 `#RRGGBB` 或 `#RRGGBBAA`。啟動器可為易讀性調整顏色，受保護介面維持原樣。", "Group `appearance.palette` colors by `light`, `dark` and `oled`. Set at least one color in each included group. OLED inherits unspecified dark values. Use `#RRGGBB` or `#RRGGBBAA`. Lumina may adjust contrast and preserves protected UI."),
      table([t("用途","用途","Role"), t("颜色名","顏色名稱","Color keys")], [
        [t("背景与面板","背景與面板","Backgrounds and surfaces"), "bg · surface · elevated · inset"],
        [t("文字层级","文字層級","Text levels"), "fg · fg2 · fg3 · fgMuted"],
        [t("强调色","強調色","Accent"), "accent · accentFg · accentHover · accentSoft"],
        [t("提示","提示","Feedback"), "danger · warn · ok"],
        [t("边线与层次","邊線與層次","Edges and depth"), "line · lineStrong · overlay · focus · glow · shadowColor"]
      ]),
      p("把下方片段合并到 `appearance`。全局使用深色面板，只在模组页改强调色，在设置页改毛玻璃。`appearance.pages` 里的 `palette`、`material` 和 `parts` 按字段继承全局值。", "將以下片段合併到 `appearance`。整體使用深色面板，只在模組頁變更強調色，在設定頁改用霧面玻璃。`appearance.pages` 中的 `palette`、`material` 和 `parts` 依欄位繼承全域值。", "Merge this fragment into `appearance`. It defines a dark surface, changes the accent on Mods and uses frosted glass on Settings. In `appearance.pages` each page inherits `palette`, `material` and `parts` field by field."),
      code("appearance · pages", JSON.stringify({
        palette: { dark: { surface: "#142631", fg: "#F5FAFC" } },
        pages: { mods: { palette: { dark: { accent: "#FFB172" } } }, settings: { material: { kind: "frosted", blur: 9 } } }
      }, null, 2)),
      p("可用「逐页接管」的 20 个页面名。换肤还可指定 `detail`、`tasks`、`community`、`create` 和 `import`。它们只改变外观，保留原操作。", "可用「逐頁接管」的 20 個頁面名稱。換膚還可指定 `detail`、`tasks`、`community`、`create` 與 `import`。這些只改變外觀，保留原操作。", "Use the 20 names in Page overrides. Styling also accepts `detail`, `tasks`, `community`, `create` and `import`. All keep the built-in behavior."),
      links(["#layout/pages",t("逐页接管","逐頁接管","Page overrides")]),
      topic("rail", "控制原生实例栏", "控制原生實例列", "Adjust the instance rail"),
      p("默认点击展开实例栏。展开后把指针停在某个实例上，会出现该行的小操作面板。下面是澄海的设置，保留这两步。合并到 `appearance`，只需同名权限。", "預設點選展開實例列。展開後把游標停在某個實例上，會出現該列的小型操作面板。以下是澄海的設定，保留這兩步。合併至 `appearance`，僅需同名權限。", "By default, click to expand the instance rail, then hover over a row to reveal its actions. Seaglass keeps both steps. Merge this into `appearance` and request only that permission."),
      code("appearance · instanceRail", JSON.stringify({
        instanceRail: { expand: "click", collapse: "outside", wheel: "auto", overlay: "modal" }
      }, null, 2)),
      p("想让整个实例栏悬停展开、移开收起，并保留主区操作，可选用下面这一行替换 `instanceRail` 的值。", "若要讓整個實例列停留時展開、移開時收合，並保留主區操作，可選用下面這行取代 `instanceRail` 的值。", "To expand the entire rail on hover, collapse it on leave and keep the main area interactive, optionally replace the `instanceRail` value with this line."),
      code("appearance.instanceRail", '{"expand":"hover","collapse":"leave","wheel":"auto","overlay":"floating"}'),
      table([t("instanceRail 字段","instanceRail 欄位","instanceRail field"),t("行为","行為","Behavior")], [
        pair("expand", "默认 click 点击。hover 悬停约 220 毫秒展开。", "預設 click 點選。hover 停留約 220 毫秒展開。", "click by default. hover expands after about 220 ms."),
        pair("collapse", "默认 outside 点外部。leave 移出约 330 毫秒，pick 选中后收起。", "預設 outside 點外部。leave 移出約 330 毫秒，pick 選取後收合。", "outside closes on outside click by default. leave waits about 330 ms. pick closes after selection."),
        pair("wheel", "默认 compact 只在收起时切换。auto 还支持展开后的标题和短列表。长列表滚动。off 关闭滚轮切换。", "預設 compact 僅在收合時切換。auto 也支援展開後的標題與短清單。長清單捲動。off 關閉滾輪切換。", "compact switches only while collapsed. auto also switches over the header or short list. Long lists scroll. off disables wheel switching."),
        pair("overlay", "默认 modal 拦截外部点击，floating 让主区仍可操作。", "預設 modal 攔截外部點選，floating 讓主區仍可操作。", "modal blocks outside clicks by default. floating keeps the main area interactive.")
      ]),
      topic("bindings", "只改原生快捷操作", "只改原生快捷操作", "Change shortcuts independently"),
      p("把下列 `lumina.json` 保存在空目录，不放脚本。安装时选「安装并应用」，也可稍后在「快捷操作」逐项启用或点「应用全部操作」。例如启用账号右键后可直达衣橱，换主题仍生效。", "將下列 `lumina.json` 儲存在空目錄，不放指令碼。安裝時選「安裝並套用」，也可稍後在「快捷操作」逐項啟用或選「套用全部操作」。例如啟用帳號右鍵後可直達衣櫥，切換佈景主題仍有效。", "Save this `lumina.json` in an empty folder without a script. Choose Install and apply, or enable one or all shortcuts later. Once enabled, the account right-click shortcut opens Wardrobe and survives style changes."),
      code("lumina.json · shortcuts", JSON.stringify({
        api: 1, id: "garden.shortcuts", version: "1.0.0", name: t("快捷操作","快捷操作","Shortcuts"),
        author: "Garden Studio", permissions: [],
        contributes: { bindings: {
          account: { context: "wardrobe" }, logo: { context: "settings" },
          instance: { activate: "overview" }, version: { context: "modSearch" },
          statusBar: { middle: "tasks" }
        } }
      }, null, 2)),
      p("`contributes.bindings` 第一层可写 `account`、`logo`、`instance`、`launch`、`version`、`statusBar`。第二层用 `context` 表示右键松开，`middle` 表示中键松开。只有实例项与版本标签可用 `activate` 表示双击。", "`contributes.bindings` 第一層可填 `account`、`logo`、`instance`、`launch`、`version`、`statusBar`。第二層用 `context` 代表放開右鍵，`middle` 代表放開中鍵。只有實例項目與版本標籤可用 `activate` 代表按兩下。", "Under `contributes.bindings` choose `account`, `logo`, `instance`, `launch`, `version` or `statusBar`. Use `context` for right release or `middle` for middle release. Only instance and version accept `activate` for double-click."),
      p("目标可选除 `contentDetail`、`localMod`、`modVersions` 外的可接管页面名，或 `tasks`、`create`、`import`、`toggleRail`、`manager`。`self` 打开自己的扩展页，`entry:<id>` 直达本包已声明的入口。省略、填 `default` 或目标不可用时保留原动作。", "目標可選除 `contentDetail`、`localMod`、`modVersions` 外的可接管頁面名稱，或 `tasks`、`create`、`import`、`toggleRail`、`manager`。`self` 開啟自己的擴充頁，`entry:<id>` 直達本套件已宣告的入口。省略、填 `default` 或目標無法使用時保留原動作。", "Choose a replaceable page except `contentDetail`, `localMod` and `modVersions`, or `tasks`, `create`, `import`, `toggleRail`, `manager`. Use `self` for this extension’s page or `entry:<id>` for one of its declared tools. An omitted, `default` or unavailable target keeps the native action."),
      links(["#layout/rail", t("把实例栏放到新位置","將實例列移到新位置","Move the rail")], ["#layout/parts",t("移动控件并保留快捷入口","移動控制項並保留快捷入口","Move a control with its shortcuts")], ["#layout/wardrobe",t("右键打开自定义衣橱","右鍵開啟自訂衣櫥","Custom wardrobe")]),
      topic("motion", "在壁纸上添加局部动效", "在桌布上加入局部動效", "Animate part of the wallpaper"),
      p("把 `appearance.motion` 和 `appearance.background` 放在一起。用网格让局部水面起伏，用精灵图绘制光点或涟漪。启动器只计算可见区域，扩展无需逐帧运行脚本。", "將 `appearance.motion` 與 `appearance.background` 放在一起。用網格讓局部水面起伏，用精靈圖繪製光點或漣漪。啟動器僅計算可見區域，擴充功能無須逐幀執行指令碼。", "Add `appearance.motion` alongside `appearance.background`. Use a mesh to distort water or sprites for glints and ripples. The launcher computes visible regions without running extension code on each frame."),
      p("包内壁纸换成本地图片时，绑定原图构图的动画会隐藏。还原壁纸后恢复。`source: \"user\"` 的动效随玩家选图继续使用。", "套件桌布換成本機圖片時，依原圖構圖設計的動畫會隱藏。還原桌布後恢復。`source: \"user\"` 的動效會隨玩家選圖繼續使用。", "Choosing a local image instead of a package wallpaper hides effects tied to the original composition. Restore the wallpaper to see them again. Effects for `source: \"user\"` follow the player’s chosen image."),
      links(["#motion",title("motion")]),
      topic("sprites", "四格水纹素材", "四格水紋素材", "Four-frame ripple sheet"),
      p("试用「澄海 · 水纹」，或在澄海副本中把 `assets/glimmer.png` 换成 `assets/ripples.png`，再用动态壁纸章节的水纹配置替换整个 `appearance.motion`。保留原背景。", "試用「澄海 · 水紋」，或在澄海副本中將 `assets/glimmer.png` 換成 `assets/ripples.png`，再用動態桌布章節的水紋設定取代整個 `appearance.motion`。保留原背景。", "Try the Seaglass ripple package or replace `assets/glimmer.png` in a copy of Seaglass with `assets/ripples.png`. Replace the whole `appearance.motion` object with the ripple configuration from Wallpaper motion. Keep the original background."),
      spriteExample(),
      p("图集为 384 × 96，分成 2 × 2 格，每格 192 × 48。按左上、右上、左下、右下编号 0–3。每 500 毫秒换格，两秒一轮。", "圖集為 384 × 96，分成 2 × 2 格，每格 192 × 48。按左上、右上、左下、右下編號 0–3。每 500 毫秒換格，兩秒一輪。", "A 384 × 96 sheet contains a 2 × 2 grid of 192 × 48 frames. Indices 0–3 run left to right, top to bottom. Each frame lasts 500 ms in a two-second cycle."),
      links(["#motion/sprites",t("复制水纹配置","複製水紋設定","Copy the ripple configuration")]),
      topic("features", "查看宿主能力", "查看宿主功能", "Inspect host features"),
      p("`ctx.app.features` 列出宿主能力。用 `ctx.has(name)` 检查扩展是否获得某项权限。这两份清单用途不同。", "`ctx.app.features` 列出宿主功能。用 `ctx.has(name)` 檢查擴充功能是否取得某項權限。兩份清單用途不同。", "`ctx.app.features` lists host capabilities. Use `ctx.has(name)` to check permissions granted to this package."),
      table([t("能力名","功能名稱","Feature name"),t("对应功能","對應功能","What it enables")], [
        pair("nativeAppearance · wallpaperMotion", "原生材质与壁纸、局部动画", "原生材質與桌布、局部動畫", "Native styling and wallpaper, local animation"),
        pair("motionGraph · spriteSheets", "壁纸运算图和 PNG 分格动画", "桌布運算圖和 PNG 分格動畫", "Wallpaper graphs and sprite sheets"),
        pair("nativeLayout", "隐藏原生控件、重排工具、控制主标签", "隱藏原生控制項、重排工具及控制主分頁", "Hide native controls, reorder tools and choose whether to show a tab"),
        pair("independentBindings", "独立应用每个部件的快捷操作", "獨立套用每個控制項的快捷操作", "Apply shortcuts separately from appearance"),
        pair("targetInstances", "按 ID 管理其他实例，保留当前选择", "依 ID 管理其他實例，保留目前選取項目", "Manage another instance by ID without changing selection"),
        pair("taskMetrics", "读取任务字节数、进度和速度", "讀取工作位元組數、進度與速度", "Read task byte counts, progress and transfer speed"),
        pair("gameControl · worldLaunch · instanceOrder", "游戏状态与控制、直达存档、实例排序", "遊戲狀態與控制、直達存檔、實例排序", "Game controls, world launch and instance order"),
        pair("localModDetails · modVersions · modActions", "已安装模组详情、切换版本、回收与恢复", "已安裝模組詳細資料、切換版本、移除與還原", "Installed mod details, version picker, trash and restore"),
        pair("modPageMetadata · modFileLocation", "按本地元数据筛选模组、定位原文件", "依本機中繼資料篩選模組、定位原始檔", "Filter mods by local metadata and reveal their files"),
        pair("packWorkflows", "预览和导入整合包、勾选实例内容并导出", "預覽及匯入整合包、勾選實例內容並匯出", "Preview and import packs or select instance content for export"),
        pair("minecraftVersions · loaderVersions · gameInstall", "选择游戏与加载器版本，提交实例安装", "選擇遊戲與載入器版本，提交實例安裝", "Browse game and loader versions and request installation"),
        pair("catalogFilters · installedProjects", "组合筛选下载项目，批量查询本地安装状态", "組合篩選下載專案，批次查詢本機安裝狀態", "Combine catalog filters and check installed projects in batches"),
        pair("catalogSources · catalogPages · contentInstall", "选择资源来源、版本与安装目标", "選擇資源來源、版本及安裝目標", "Choose a provider, release and destination"),
        pair("pageSheets · catalogDetails · catalogArtwork · sceneDocuments", "重做详情、图库、长文和弹层", "重做詳細資料、圖庫、長文與面板", "Custom details, galleries, long text and sheets"),
        pair("customWindow · navigationItems", "自定义窗口和导航入口", "自訂視窗與導覽入口", "Custom frames and navigation tabs"),
        pair("extensionEntries · libraryMount · sceneWallpaper", "扩展工具入口、事件前加载库、场景沿用壁纸", "擴充工具入口、事件前載入函式庫、場景沿用桌布", "Tool entries, listener initialization and host wallpaper in scenes"),
        pair("sceneCollections", "多选、拖拽排序和移位动效", "多選、拖曳排序和位移動畫", "Multi-select, drag to reorder and animated shifts"),
        pair("portableRail", "在整页中放置完整实例栏", "在整頁中放置完整實例列", "Place a complete native instance rail in a scene"),
        pair("pageProviders", "为每个页面分别选择扩展", "為每個頁面分別選擇擴充功能", "Select an extension for each page"),
        pair("instanceRail · nativeShortcuts", "实例栏交互、原生快捷入口", "實例列操作、原生快捷入口", "Rail interactions and native bindings"),
        pair("accountSlots · instanceProfiles", "自定义账号切换器与实例配置", "自訂帳號切換器及實例設定", "Custom account switching and instance settings"),
        pair("requestResults · documentSections", "操作结果和项目正文分段", "操作結果及專案內文分段", "Request results and structured project text"),
        pair("modIdentification", "识别已安装模组的项目来源", "識別已安裝模組的專案來源", "Identify an installed mod by provider"),
        pair("pageOverrides · nativeViews", "替换页面与主动调用启动器工具", "取代頁面及主動呼叫啟動器工具", "Replace pages or call specific launcher tools"),
        pair("sceneScroll", "在固定操作栏之间滚动图文和控件", "在固定操作列之間捲動圖文與控制項", "Scroll mixed content between fixed controls"),
        pair("scenePopovers", "悬停菜单、侧边面板和行内展开", "停留選單、側邊面板與列內展開", "Hover menus, side panels and inline expansion"),
        pair("nativeParts", "移动原生控件并保留菜单和快捷操作", "移動原生控制項並保留選單及快捷操作", "Move native controls with their menus and bindings"),
        pair("sceneBackdrop · hostImages · sceneGestures", "场景玻璃、宿主代绘、手势区域", "場景玻璃、宿主代繪、手勢區域", "Scene materials, host images and gesture zones"),
        pair("instanceDetails · nativeActions", "当前实例详情、指定文件夹和衣橱等入口", "目前實例資料、指定資料夾與衣櫥等入口", "Selected instance details, known folders and launcher destinations"),
        pair("changeEvents", "可见页按需订阅变化", "可見頁面依需要訂閱變更", "Observe changes on a visible page"),
        pair("contentPages · modBatch", "实例内容分页、批量启停模组", "實例內容分頁、批次啟用或停用模組", "Paginated content and batch mod changes"),
        pair("modMetadata · modToggle", "模组缓存信息和启停请求", "模組快取資料和啟用或停用要求", "Cached mod metadata and enablement requests"),
        pair("settingsPatch · networkDiagnostics", "批量保存设置、运行网络诊断", "批次儲存設定、執行網路診斷", "Save multiple preferences or run network diagnostics"),
        pair("javaRuntimes · memoryPlanning", "选择和安装 Java，为实例设置内存", "選擇及安裝 Java，設定實例記憶體", "Choose and install Java or configure instance memory"),
        pair("officialActions", "打开指定的官方功能页", "開啟指定的官方功能頁", "Open a specific official feature"),
        pair("gamePreferences · officialExtensions", "游戏画面设置、官方扩展安装状态", "遊戲畫面設定、官方擴充功能安裝狀態", "Game preferences and official installation status")
      ]),
      links(["#project/appearance", t("基础外观","基礎外觀","Basic styling")], ["#layout/backdrop",t("场景玻璃","場景玻璃","Glass in a scene")], limits)
    ].join("");
    case "layout": return [
      topic("integration", "重做整个启动器界面", "重做整個啟動器介面", "Redesign the entire launcher"),
      p("若只改内置控件的显示、顺序或增减工具，用 `contributes.layout` 即可。需要自己绘制页面和导航时，再接入下方的全窗方案。", "若只調整內建控制項的顯示、順序或增減工具，使用 `contributes.layout` 即可。若要自行繪製頁面與導覽，再使用下方的全視窗方案。", "For native visibility, ordering and tool entries use `contributes.layout`. For custom page layouts and navigation use the full-window workflow below."),
      p("用 `ui.scene` 绘制 Slint 界面。把需要改的页面列在 `contributes.pages`，再按 `ctx.app.page` 返回各页内容。要改导航和窗口按钮，另设 `contributes.window` 为 `custom`。", "用 `ui.scene` 繪製 Slint 介面。在 `contributes.pages` 列出要改的頁面，再依 `ctx.app.page` 傳回各頁內容。要改導覽和視窗按鈕，另設 `contributes.window` 為 `custom`。", "Draw a native Slint interface with `ui.scene`. List the pages to replace in `contributes.pages` and render each `ctx.app.page`. Set `contributes.window` to `custom` to redesign navigation and window controls."),
      code("lumina.json · integration", JSON.stringify({
        permissions: ["ui.scene"],
        contributes: { pages: ["home", "mods", "modSearch", "settings"], window: "custom" }
      }, null, 2)),
      p("把这段合并到已有清单，保留 `main.js`。下方全窗代码提供外框，实际项目要给每个声明的入口实现内容。未接管的页面仍用玩家选定的布局，安装后由玩家选择接管范围。", "將這段合併到既有資訊清單，保留 `main.js`。下方全視窗程式碼提供外框，實際專案須為每個宣告的入口實作內容。未接管的頁面仍用玩家選定的配置，安裝後由玩家選擇接管範圍。", "Merge this fragment into a project with `main.js`. The custom-frame code below provides the shell. Implement content for every offered route. Players choose the pages to replace. Other pages keep their assigned layouts."),
      table([t("想保留的行为","要保留的行為","Behavior to keep"), t("怎么做","作法","Implementation")], [
        pair(t("导航与窗口","導覽與視窗","Tabs and window"), "用 ctx.navigation 排列标签。用 scene.windowControl 定义拖移、关闭和可选最小化区域。", "用 ctx.navigation 排列分頁。用 scene.windowControl 定義拖移、關閉和選用的最小化區域。", "Use ctx.navigation for tabs. Define move, close and optional minimize areas with scene.windowControl."),
        pair(t("扩展工具和玩家壁纸","擴充工具與玩家桌布","Tools and wallpaper"), "用 contributes.entries 声明工具，ctx.navigation.entries() 构建菜单。ui.scene 传 wallpaper: true 沿用玩家壁纸。", "用 contributes.entries 宣告工具，ctx.navigation.entries() 建立選單。ui.scene 傳入 wallpaper: true 沿用玩家桌布。", "Declare tools with contributes.entries and list them with ctx.navigation.entries(). Pass wallpaper: true to ui.scene to keep the player’s wallpaper."),
        pair(t("原生菜单和快捷操作","原生選單和快捷操作","Menus and shortcuts"), "移动账号用 scene.account，移动实例栏用 scene.rail。其他原生控件用 scene.part。只改快捷入口用 contributes.bindings。", "移動帳號用 scene.account，移動實例列用 scene.rail。其他原生控制項用 scene.part。只改快捷入口用 contributes.bindings。", "Move the account with scene.account, the rail with scene.rail and other controls with scene.part. Change shortcuts separately with contributes.bindings."),
        pair(t("存档、实例与已装模组","存檔、實例與已安裝模組","Worlds, instances and local mods"), "用 game.worlds 读存档，instances.move 调整实例顺序。已装模组的详情和选版用 localMod、modVersions。", "使用 game.worlds 讀取存檔，instances.move 調整實例順序。已安裝模組的詳細資料及選版使用 localMod、modVersions。", "Read game.worlds and reorder with instances.move. For installed mod details and version selection use localMod and modVersions."),
        pair(t("下载和资源详情","下載與資源詳細資料","Downloads and project details"), "用 ctx.versions 和 ctx.catalog 选版本与文件。用 ctx.install 提交。接管 contentDetail 可设计封面、正文、依赖及安装控件。", "使用 ctx.versions 與 ctx.catalog 選擇版本及檔案。用 ctx.install 提交。接管 contentDetail 後可設計封面、內文、相依項及安裝控制項。", "Select releases with ctx.versions and ctx.catalog. Submit with ctx.install. Replace contentDetail to design artwork, body, dependency rows and install controls."),
        pair(t("未重做的操作","未重做的操作","Unmodified tools"), "ctx.navigate 按玩家选择打开。ctx.native.open 临时进入原版。ctx.native.dialog 请求原生对话框。", "ctx.navigate 依玩家選擇開啟。ctx.native.open 暫時進入原版。ctx.native.dialog 要求原生對話框。", "ctx.navigate follows the player’s choice. ctx.native.open opens the original once. Request a native dialog with ctx.native.dialog."),
        pair(t("原布局或独立工具","原配置或獨立工具","Native layout or standalone tool"), "原位换肤用 appearance，逐页样式用 appearance.pages。独立工具可以只返回 ui.page 或 ui.scene。", "原位換膚用 appearance，各頁樣式用 appearance.pages。獨立工具可以只傳回 ui.page 或 ui.scene。", "Use appearance for native themes and appearance.pages for per-page styling. Standalone tools can return ui.page or ui.scene.")
      ]),
      note("玩家选择的扩展负责页面、布局和常用操作。首次安装时授予权限。登录、文件选择和社区管理由启动器处理。", "玩家選用的擴充功能負責頁面、配置及常用操作。首次安裝時授予權限。登入、檔案選擇與社群管理由啟動器處理。", "Selected extensions control pages, layout and everyday actions. Permissions are granted at installation. Lumina handles sign-in, file selection and community management."),
      links(["#layout/window",t("全窗代码","全視窗程式碼","Custom frame")],["#layout/parts",t("移动原生控件","移動原生控制項","Move native controls")]),
      topic("controls", "只改原生界面的几个位置", "只調整原生介面的幾處位置", "Edit selected native controls"),
      p("想把模组按钮放到最前面、加一个设置入口、隐藏相机，但保留原生首页的数据和操作，用 `contributes.layout`。把下列文件放在空目录，不需要 `main.js`、`ui.scene` 或 `appearance`。", "若要將模組按鈕放在最前面、加入設定入口、隱藏相機，並保留原生首頁的資料及操作，使用 `contributes.layout`。將以下檔案放在空目錄，無須 `main.js`、`ui.scene` 或 `appearance`。", "To put Mods first, add a Settings button and hide the camera while keeping the original Home actions, use `contributes.layout`. Put this file in an empty directory. It needs no `main.js`, `ui.scene` or `appearance`."),
      code("lumina.json · nativeLayout", JSON.stringify({
        api: 1, id: "example.home-tools", version: "1.0.0", author: "Example", name: "Home tools", permissions: [],
        contributes: { layout: {
          hide: ["home.camera"],
          rows: { "home.tools": ["home.mods", "*", "page:settings"] }
        } }
      }, null, 2)),
      p("SDK 预览选择「原生布局」。安装时可选「安装并应用」，或启用后打开「界面设置」，逐个应用隐藏项或工具组。页面、原生布局、外观和快捷操作可独立选用。不同作者可改不同位置，同一项只跟随一个提供者。", "SDK 預覽選「原生版面」。安裝時可選「安裝並套用」，或啟用後開啟「介面設定」，逐項套用隱藏項或工具群組。頁面、原生版面、外觀與快捷操作可獨立選用。不同作者可調整不同位置，同一項只跟隨一個提供者。", "Choose Native layout in the SDK preview. Install and apply the whole interface, or enable it and select individual targets in interface settings. Pages, native layout, style and shortcuts are independent. Authors can edit different locations. Each target has one provider."),
      table([t("声明","宣告","Declaration"), t("生效方式","生效方式","Effect")],[
        pair("hide", "非空、不重复。命中的原生控件隐藏，即使其他工具组仍列出它。不会隐藏自绘场景里的 scene.part。", "非空、不重複。命中的原生控制項隱藏，即使其他工具群組仍列出該項。自訂場景的 scene.part 不受影響。", "Use distinct keys in a nonempty list. Hidden controls stay hidden even in an active row. Custom scene.part controls are unaffected."),
        pair("rows", "至少一组，每组 1–12 个不同项。原生键仅限自己的组。未写的组保持原样。", "至少一組，每組 1–12 個相異項目。原生鍵只適用於所屬群組。未填的群組保持原樣。", "Declare one or more groups, each with 1–12 distinct items. Use native keys only in their own group. Omitted groups stay untouched."),
        pair("*", "在此位置按原生顺序插入未列出的默认项。不写 * 时，这一组只保留明确列出的项。", "在此位置依原生順序插入未列出的預設項。不填 * 時，這組只保留明列的項目。", "Expand remaining defaults here in native order. Without *, this group contains only the specified items."),
        pair("page:<id>", "打开玩家选定的页面。标签跟随界面语言。官方工具没有模块或替代页时，不自动跳转。", "開啟玩家選定的頁面。標籤跟隨介面語言。官方工具沒有模組或替代頁時，不自動跳轉。", "Open the selected page using its localized label. Missing official tools without replacements do not redirect."),
        pair("entry:<id>", "只打开本包已声明的工具。需要 contributes.entries 和 main.js，不能把自定义名称贴在删除等原生操作上。", "只開啟本套件已宣告的工具。需要 contributes.entries 及 main.js，不能為刪除等原生操作改掛自訂名稱。", "Open a declared tool in this package. Requires contributes.entries and main.js. Native actions such as Remove keep their original labels.")
      ]),
      note("调整原生控件只在对应的内置界面生效。若首页由另一个扩展重绘，请在该扩展修改布局。要把工具放到任意位置或自绘形状，用 ui.scene。", "原生控制項調整只在對應的內建介面生效。若首頁由其他擴充功能重繪，請在該擴充功能修改版面。若要自由放置工具或自繪形狀，使用 ui.scene。", "Native edits apply only on built-in surfaces. A replacement Home screen controls its own contents. Use ui.scene for arbitrary positions and shapes."),
      topic("rows", "工具组与隐藏项速查", "工具群組與隱藏項速查", "Native rows and hideable controls"),
      table([t("工具组","工具群組","Row"), t("默认项，按原顺序","預設項，依原順序","Defaults in order")],
        Object.entries(CONTRACT.layout.rows).map(([key, values]) => [key, values.join(" · ") || t("没有默认项，可添加工具或页面","沒有預設項，可加入工具或頁面","No defaults. Add entries or pages.")])),
      p("`title.community` 代表社区标签组。首页和扩展入口不在 `title.tabs` 内，分别由 `title.home` 和 `title.extensions` 控制。下表列出 `hide` 的完整键名。", "`title.community` 代表社群分頁群組。首頁和擴充入口不在 `title.tabs` 內，分別由 `title.home` 和 `title.extensions` 控制。下表列出 `hide` 的完整鍵名。", "`title.community` represents all community tabs. Home and Extensions are separate from `title.tabs`. Use `title.home` and `title.extensions` for them. The table lists all `hide` keys."),
      p("`mods.selectAll` 会按选择状态切换标签，`mods.sort` 提示下次排序方式。下载侧栏已展开时不重复显示 `mods.browse`。隐藏或省略该按钮时，空列表里的浏览入口也会移除。","`mods.selectAll` 會依選取狀態切換標籤，`mods.sort` 提示下次排序方式。下載側欄已展開時不重複顯示 `mods.browse`。隱藏或省略此按鈕時，空清單中的瀏覽入口也會移除。","`mods.selectAll` reflects selection and `mods.sort` shows the next sort action. `mods.browse` disappears while the download sidebar is open. Hiding or omitting it also removes Browse from an empty list."),
      note("ctx.navigation.items() 仍返回可用标签。它遵循 contributes.tab，不复刻原生布局的隐藏和排序，也不包含临时插入的 page 或 entry。","ctx.navigation.items() 仍回傳可用分頁。它遵循 contributes.tab，不複製原生版面的隱藏與排序，也不含暫時插入的 page 或 entry。","ctx.navigation.items() reflects contributes.tab. It lists available tabs independently of native layout visibility and order, without temporary page or entry tools."),
      table([t("位置","位置","Area"), t("可隐藏的原生控件","可隱藏的原生控制項","Hideable controls")], [
        ["title", t("顶栏","頂欄","Title bar")], ["status", t("状态栏","狀態列","Status bar")],
        ["rail", t("实例栏","實例列","Instance rail")], ["home", t("首页","首頁","Home")],
        ["account", t("账号","帳號","Account")], ["instance", t("实例","實例","Instance")],
        ["mods", t("模组","模組","Mods")], ["settings", t("设置","設定","Settings")]
      ].map(([prefix, label]) => [label, CONTRACT.layout.hide.filter(key => key === prefix || key.startsWith(prefix + ".")).join(" · ")])),
      table([t("工具","工具","Tool"),t("允许的页面名","允許的頁面名稱","Allowed page IDs")],[
        ["page:<id>", CONTRACT.layout.pages.join(" · ")]
      ]),
      topic("instanceEntry", "向实例菜单添加自己的工具", "在實例選單加入自訂工具", "Add a tool to the instance menu"),
      p("把下列字段合并到带脚本的清单。玩家打开菜单里的「查看版本」时，入口事件可以带上目标实例 ID。工具只读该行信息，不切换当前实例。", "將下列欄位併入有指令碼的資訊清單。當玩家開啟選單中的「檢視版本」時，入口事件可帶入目標實例 ID。工具只讀取該列資訊，不切換目前實例。", "Merge these fields into a scripted manifest. When the player chooses View version in an instance menu, the entry event can identify that row without switching the selected instance."),
      code("lumina.json · instanceEntry", JSON.stringify({
        permissions: ["instances.read"], contributes: {
          entries: [{ id: "version", title: { "zh-CN": "查看版本", "zh-TW": "檢視版本", en: "View version" } }],
          layout: { rows: { "instance.menu": ["instance.mods", "entry:version", "*"] } }
        }
      }, null, 2)),
      code("main.js · instanceEntry", `function main(ctx) {
  const { event, state, instances } = ctx;
  ctx.observe("instances");
  if (event.type === "entry" && event.id === "version") {
    state.target = event.instanceId ?? null;
  }
  const row = state.target && instances.get(state.target);
  if (!row) return ui.page("Minecraft", [ui.text("${t("请从实例菜单进入","請從實例選單開啟","Open from an instance menu")}")]);
  const info = instances.at(row.id).info();
  return ui.page(info.name, [ui.text([info.mcVersion, info.loader].filter(Boolean).join(" · "))]);
}`),
      note("只有从 instance.menu 打开、目标仍可用且本包有 instances.read 时才有 instanceId。其他入口可能只有 id。entry 不授予点击权限，修改实例或启动游戏要另放可见按钮。", "僅從 instance.menu 開啟、目標仍可用且本套件有 instances.read 時才有 instanceId。其他入口可能只有 id。entry 不授予點選權限，修改實例或啟動遊戲要另放可見按鈕。", "instanceId requires a valid instance.menu target and instances.read. Other entries may carry only id. An entry event grants no click privileges. Add a visible button for edits or launch."),
      links(["#launcher/target",t("操作指定实例","操作指定實例","Target an instance")],["#layout/entries",t("自定义工具","自訂工具","Custom tools")]),
      topic("window", "重排导航、标题和窗口按钮", "重排導覽、標題與視窗按鈕", "Redesign navigation and window controls"),
      p("把这两项合并到 `lumina.json`，在 `main.js` 中按全窗尺寸绘制。下例将导航放在左侧，保留账号菜单和右键操作。可把导航移到底边，或放进 `scene.popover`。", "將這兩項合併至 `lumina.json`，在 `main.js` 中依整個視窗的尺寸繪製。下例將導覽放在左側，保留帳號選單和右鍵操作。可將導覽移到底部或放入 `scene.popover`。", "Merge these fields into `lumina.json` and draw at window size in `main.js`. This layout moves the navigation to the left and keeps account menus and shortcuts. Move the tabs to the bottom or place them inside `scene.popover`."),
      code("lumina.json · window", JSON.stringify({ permissions: ["ui.scene"], contributes: { window: "custom" } }, null, 2)),
      code("main.js · window", `function main(ctx) {
  const { width, height } = ctx.window;
  const tabs = ctx.navigation.items().filter(tab => tab.kind === "core");
  if (ctx.event.type === "action") {
    const tab = tabs.find(tab => "nav." + tab.id === ctx.event.id);
    if (tab) ctx.navigation.open(tab.id);
  }
  const frame = [
    scene.windowControl("move", 16, 8, width - 128, 40),
    scene.windowControl("minimize", width - 102, 10, 36, 36),
    scene.windowControl("close", width - 56, 10, 36, 36, {
      radius: 18, fill: "#FFFFFF14", hover: "#C3424E"
    })
  ];
  return ui.scene([
    scene.text("Lumina", 30, 8, 150, 40, { color: "#D7EBED" }),
    scene.account(24, 72, 184, 44, { color: "#FFFFFF" }),
    ...tabs.map((tab, i) => scene.button("nav." + tab.id, tab.label,
      24, 140 + 56 * i, 184, 46, { radius: 16, color: "#FFFFFF",
        fill: tab.active ? "#327669" : "#244851" }))
  ], { width, height, frame, wallpaper: true, background: "#102F39" });
}`),
      p("保留玩家的壁纸时设 `wallpaper: true`，留出透明区域。宿主绘制当前已应用的壁纸与动效，无壁纸时显示 `background`。默认关闭。只需 `ui.scene`，脚本无法读取图片、路径或壁纸是否存在。预览用本地选择的 PNG 或本包壁纸。", "保留玩家的桌布時設 `wallpaper: true`，並留出透明區域。宿主繪製目前已套用的桌布及動效，沒有桌布時顯示 `background`。預設關閉。只需 `ui.scene`，指令碼無法讀取圖片、路徑或桌布是否存在。預覽使用本機選取的 PNG 或本套件桌布。", "Set `wallpaper: true` and leave transparent space to keep the player’s wallpaper and motion. The host uses `background` when no wallpaper is applied. Off by default. Only `ui.scene` is required. Scripts cannot read images, paths or wallpaper availability. Preview uses a locally selected PNG or this package’s wallpaper."),
      p("`contributes.window` 只接受 `custom`，不需要时省略。它作用于该包的独立页和接管页，`ctx.window.custom` 为 true，`insetTop` 为 0。接管首页仍需另在 `contributes.pages` 列出 `home`，并由玩家选择。", "`contributes.window` 僅接受 `custom`，不用時省略。它適用於此套件的獨立頁面與接管頁面，`ctx.window.custom` 為 true，`insetTop` 為 0。接管首頁仍須另在 `contributes.pages` 列出 `home`，並由玩家選擇。", "The only value for `contributes.window` is `custom`. Otherwise omit it. All standalone and replacement scenes in the package use `ctx.window.custom` true with `insetTop` 0. Home still requires `home` in `contributes.pages` and the player’s choice."),
      table([t("区域","區域","Area"),t("要求","要求","Requirements")], [
        pair("frame", "每个场景都要传 2–8 个控件，全部在画布内，矩形互不重叠。默认窗口禁止传 frame。", "每個場景都要傳入 2–8 個控制項，全部在畫布內且矩形互不重疊。預設視窗禁止傳入 frame。", "Provide 2–8 non-overlapping rectangles inside every scene. Omit frame in a default window."),
        pair("close · minimize", "关闭一个，最小化最多一个。宽高各 24–128，圆角 0–128。", "關閉一個，最小化最多一個。寬高各 24–128，圓角 0–128。", "One close and at most one minimize. Width and height each 24–128. Radius 0–128."),
        pair("move", "至少一个透明拖移区，宽 ≥ 48，高 ≥ 16。只传坐标尺寸，下方可画文字，避开所有交互控件。", "至少一個透明拖移區，寬 ≥ 48，高 ≥ 16。僅傳入座標與尺寸，下方可畫文字，避開所有互動控制項。", "At least one transparent drag area, width ≥ 48 and height ≥ 16. Pass geometry alone. Draw text beneath and keep clear of interactive controls."),
        pair("glyph", "system 显示系统图标，dot 显示圆点。自绘图形放在下层，设 none 和透明填充，仍由宿主接收操作。", "system 顯示系統圖示，dot 顯示圓點。自繪圖形放在下層，設 none 和透明填色，仍由宿主接收操作。", "Use system icons or dot glyphs. For custom art, draw underneath and choose none with a transparent fill. The host still receives the input.")
      ]),
      p("`ctx.navigation.items()` 按顺序返回首页、下载、设置、扩展。要显示已安装的工具和社区标签，另申请 `extensions.read`。用 `active` 标识当前入口，用 `folded` 安排折叠菜单。传入实际的 `id`，勿用翻译后的文字或数组下标。", "`ctx.navigation.items()` 依序傳回首頁、下載、設定、擴充套件。要顯示已安裝的工具與社群分頁，另要求 `extensions.read`。用 `active` 標記目前入口，用 `folded` 安排摺疊選單。傳入實際 `id`，勿用翻譯後的文字或陣列索引。", "`ctx.navigation.items()` returns Home, Downloads, Settings and Extensions in order. Request `extensions.read` for installed tools and community tabs. Use `active` to highlight the current tab and `folded` to build an overflow menu. Pass the actual `id`, never a translated label or array index."),
      p("社区标签的 `community.<id>` 可能超过按钮 ID 的 64 字符上限。使用短按钮 ID，把完整导航键存在 `ctx.state`。点击时重新核对当前快照再打开。", "社群分頁的 `community.<id>` 可能超過按鈕 ID 的 64 字元上限。使用短按鈕 ID，將完整導覽鍵存入 `ctx.state`。點選時重新核對目前快照再開啟。", "A `community.<id>` tab key can exceed the 64-character button ID limit. Map short IDs to full keys in `ctx.state`. Check the current snapshot again on click."),
      p("`ctx.navigation.open(id)` 按可见导航键打开标签。蓝图标签键为 `create`，而 `ctx.navigate(\"create\")` 是新建实例。两者都需要真实 `action`。", "`ctx.navigation.open(id)` 依可見導覽鍵開啟分頁。藍圖分頁鍵為 `create`，而 `ctx.navigate(\"create\")` 是新增實例。兩者都需要真實 `action`。", "`ctx.navigation.open(id)` opens a visible tab by key. The Blueprints tab uses `create`, while `ctx.navigate(\"create\")` creates an instance. Both need a real `action`."),
      note("窗口控件由 Slint 处理，不派发脚本 action。若要提供扩展管理入口，可在自己的按钮中调用 ctx.native.dialog(\"community\")。", "視窗控制項由 Slint 處理，不傳送指令碼 action。若要提供擴充功能管理入口，可在自己的按鈕中呼叫 ctx.native.dialog(\"community\")。", "Slint handles window controls without script actions. To include extension management, call ctx.native.dialog(\"community\") from your own button."),
      links(method("scene.windowControl"),method("ctx.navigation.items"),method("ctx.navigation.open")),
      topic("entries", "把工具放到自定义入口", "將工具放到自訂入口", "Add a custom tool entry"),
      p("用 `contributes.entries` 给每个工具单独命名。启用后可从社区管理页、已应用的快捷操作或自己绘制的按钮打开。管理页可从「+」进入。", "用 `contributes.entries` 為各工具命名。啟用後可從社群管理頁、已套用的快捷操作或自訂按鈕開啟。管理頁可從「+」進入。", "Name individual tools with `contributes.entries`. Enabled tools can open from community management under +, an applied shortcut or a button you draw."),
      p("将下面的字段合并到已有项目。声明和接收入口只需要脚本。这里申请 `content.read` 用于显示前八个资源包。玩家另行应用快捷操作后，还可中键点击版本标签直达该工具。", "把下列欄位合併至既有專案。宣告及接收入口只需要指令碼。此處要求 `content.read` 以顯示前八個資源包。玩家另行套用快捷操作後，也能以中鍵點選版本標籤直達此工具。", "Merge these fields into a scripted project. Only the file listing requires `content.read`. This tool shows the first eight resource packs. Players who apply the optional shortcut can also middle-click the version label to open it."),
      code("lumina.json · entries", JSON.stringify({
        permissions: ["content.read"],
        contributes: {
          entries: [{ id: "packs", title: { "zh-CN": "资源包", "zh-TW": "資源包", en: "Resource packs" } }],
          bindings: { version: { middle: "entry:packs" } }
        }
      }, null, 2)),
      code("main.js · entries", `lumina.on("entry:packs", (_, ctx) => { ctx.state.tab = "packs" });

/** @param {LuminaContext} ctx */
async function main(ctx) {
  const tool = ctx.navigation.entries().find(item =>
    item.extension === ctx.extension.id && item.id === "packs");
  if (!tool) return ui.page(ctx.extension.name, [ui.text("—")]);
  if (ctx.event.type === "action" && ctx.event.id === "show")
    ctx.navigation.openEntry(tool.extension, tool.id);
  if (ctx.state.tab !== "packs")
    return ui.page(ctx.extension.name, [ui.button("show", tool.title)]);

  try {
    const page = await ctx.content.page("resourcepacks", { limit: 8 });
    return ui.page(tool.title, [
      ui.text(String(page.total) + (page.truncated ? "+" : "")),
      ...page.items.map(file => ui.text(file.name))
    ]);
  } catch (error) {
    const reason = error && typeof error === "object" && "code" in error ? String(error.code) : "—";
    return ui.page(tool.title, [ui.text(reason)]);
  }
}`),
      table([t("规则","規則","Rule"),t("说明","說明","Details")],[
        pair("entries", "每包 1–8 项。id 在包内唯一，格式 ^[a-z][a-z0-9_-]{0,31}$。title 用一个字符串或完整三语对象，每种语言 1–36 字符。", "每個套件 1–8 項。id 在套件內唯一，格式 ^[a-z][a-z0-9_-]{0,31}$。title 用單一字串或完整三語物件，每種語言 1–36 字元。", "Offer 1–8 entries. Each id must be unique in its package and match ^[a-z][a-z0-9_-]{0,31}$. Use a single title or all three translations, each 1–36 characters."),
        pair("entry → entry:<id> → main", "只读事件带 id。从 instance.menu 打开且允许读取实例时还可带 instanceId。可改状态或内部路由。启动或写入要另用可见按钮。", "唯讀事件帶 id。從 instance.menu 開啟且可讀取實例時也可帶 instanceId。可變更狀態或內部路由。啟動或寫入須另用可見按鈕。", "Read-only id, plus an optional instanceId for an authorized instance.menu entry. Update state or routes. Use a separate visible button for launch or writes."),
        pair("ctx.navigation.entries()", "默认只列本包。加 extensions.read 可列出其他已启用包。自绘菜单每次渲染用 ctx.observe(\"navigation\") 订阅变化。官方工具从 items() 读取。", "預設只列本套件。加 extensions.read 可列出其他已啟用套件。自繪選單每次繪製時用 ctx.observe(\"navigation\") 訂閱變化。官方工具使用 items() 讀取。", "Lists this package by default. Add extensions.read for other enabled packages. In a custom menu call ctx.observe(\"navigation\") on every render. Read official tools with items()."),
        pair("ctx.navigation.openEntry(extension, id)", "在 action 中按包 ID 和入口 ID 重新查找后打开。跨包需要 extensions.read。扩展之间不能传参或共享脚本。", "在 action 中依套件 ID 與入口 ID 重新查找後開啟。跨套件須有 extensions.read。擴充功能之間不能傳遞參數或共用指令碼。", "Recheck both IDs on an action before opening. Other packages require extensions.read. Packages cannot send payloads or share a script context.")
      ]),
      note("SDK 预览的页面选择器中可选「入口 · 标题」。预览器只运行本地项目。", "SDK 預覽的頁面選擇器中可選「入口 · 標題」。預覽器只執行本機專案。", "Choose “Entry · title” in the SDK preview page selector. The preview runs the local project only."),
      links(["#library/mount",t("让库接收入口事件","讓函式庫接收入口事件","Handle entries in a library")],method("ctx.navigation.openEntry")),
      topic("pages", "逐页接管", "逐頁接管", "Page overrides"),
      p("把下方字段合并到 `lumina.json`，实现 `main.js`。`contributes.pages` 至少选一页，名称不能重复。必须声明 `ui.scene`，不能同时启用 WebView2。接管首页需明确列出 `home`。", "將下方欄位合併到 `lumina.json`，實作 `main.js`。`contributes.pages` 至少選一頁，名稱不得重複。必須宣告 `ui.scene`，不能同時啟用 WebView2。接管首頁須明確列出 `home`。", "Merge these fields into `lumina.json` and implement `main.js`. List one or more distinct routes under `contributes.pages`. Request `ui.scene`, which excludes WebView2. To replace Home, explicitly list `home`."),
      p("在「选择页面」逐项点「接管页面」，或点「应用全部页面」。例如首页用枫渡，模组页用另一位作者的作品，外观仍用澄海。", "在「選擇頁面」逐項點選「接管頁面」，或點選「套用全部頁面」。例如首頁使用楓渡，模組頁使用另一位作者的作品，外觀仍用澄海。", "In Choose pages, assign a page or apply all pages. For example, combine Emberfall Home, another author's Mods page and Seaglass styling."),
      note("玩家可以换掉某个页面的提供者。切换页面不会更改已选外观和快捷操作。", "玩家可以更換個別頁面的提供者。切換頁面不會改變已選的外觀及快捷操作。", "Players can change the provider for a single page without affecting the selected style and shortcuts."),
      code("lumina.json · pages", JSON.stringify({ permissions: ["ui.scene"], contributes: { pages: ["mods", "modSearch"] } }, null, 2)),
      table([t("入口","入口","Area"),t("可替换的页面","可替換的頁面","Replaceable pages")], [
        [t("首页、实例概览、实例设置","首頁、實例總覽、實例設定","Home, instance overview and settings"), "home · overview · instanceSettings"],
        [t("模组、添加模组、导出","模組、新增模組、匯出","Mods, add mods and export"), "mods · modSearch · export"],
        [t("浏览、设置、账号、扩展","瀏覽、設定、帳號、擴充功能","Browse, settings, accounts and extensions"), "browse · settings · accounts · extensions"],
        [t("蓝图、衣橱、地形图","藍圖、衣櫥、地形圖","Blueprints, wardrobe and terrain"), "blueprints · wardrobe · terrain"],
        [t("资源详情，另需 catalog.read","資源詳細資料，另需 catalog.read","Project details, also requires catalog.read"),"contentDetail"],
        [t("已装模组详情及选版，另需 instances.read 和 content.read","已安裝模組詳細資料及選版，另需 instances.read 和 content.read","Installed mod details and releases, also require instances.read and content.read"),"localMod · modVersions"],
        [t("新建实例、加载器、任务中心、导入","新增實例、載入器、工作中心、匯入","Creation, loader, task center, import"),"createInstance · changeLoader · taskCenter · importModpack"]
      ]),
      p("下例演示从模组页跳到添加模组页。`ctx.app.page` 是当前入口，手动打开扩展时为 `community`。真实项目应为每个入口实现对应操作。`horizon` 展示了首页、模组、添加模组和设置四个入口。", "下例示範從模組頁跳到新增模組頁。`ctx.app.page` 是目前入口，手動開啟擴充功能時為 `community`。實際專案應為每個入口實作對應操作。`horizon` 示範首頁、模組、新增模組和設定四個入口。", "This example routes Mods to Add mods. `ctx.app.page` identifies the active entry and reads `community` when opened manually. Implement each listed screen’s actions in your project. `horizon` covers home, mods, modSearch and settings."),
      code("main.js · pages", `function main(ctx) {
  const searching = ctx.app.page === "modSearch";
  const target = searching ? "mods" : "modSearch";
  if (ctx.event.type === "action" && ctx.event.id === "switch") {
    ctx.navigate(target);
  }
  const mods = ctx.t({ "zh-CN": "模组", "zh-TW": "模組", en: "Mods" });
  const add = ctx.t({ "zh-CN": "添加模组", "zh-TW": "新增模組", en: "Add mods" });
  return ui.scene([
    scene.text(searching ? add : mods, 48, 52, 400, 54, { size: 34, color: "#FFFFFF" }),
    scene.button("switch", searching ? mods : add, 48, 140, 200, 50)
  ], { width: 900, height: 522, background: "#103746" });
}`),
      note("登录、文件选择和社区扩展管理仍由启动器提供。", "登入、檔案選擇及社群擴充功能管理仍由啟動器提供。", "Lumina still handles sign-in, file selection and community management."),
      topic("parts", "把账号移进二级菜单", "將帳號移入次選單", "Move the account into a submenu"),
      p("在枫渡首页点「切换实例」。左键账号徽标打开菜单。右键默认没有跳转，应用快捷操作后才执行。最小窗口显示圆形头像，默认和宽窗口另有名字。", "在楓渡首頁點選「切換實例」。左鍵點選帳號徽章開啟選單。右鍵預設不跳轉，套用快捷操作後才會執行。最小視窗顯示圓形頭像，預設與寬視窗另有名稱。", "Choose Switch on the Emberfall home page. Left-click the account badge for its menu. Right-click does nothing until a shortcut is selected. The smallest window shows an avatar and larger ones also show the name."),
      p("在 `blank` 项目只声明 `ui.scene`，替换 `main.js`。按钮只负责展开面板。面板里的 `scene.account` 自带账号操作，`scene.part(\"statusBar\", …)` 保留任务入口。收起时直接省略这两层。", "在 `blank` 專案只宣告 `ui.scene`，取代 `main.js`。按鈕只負責展開面板。面板中的 `scene.account` 自帶帳號操作，`scene.part(\"statusBar\", …)` 保留工作入口。收合時直接省略這兩層。", "Start with `blank`, declare only `ui.scene` and replace `main.js`. The button opens the panel. Inside it, `scene.account` keeps account actions and `scene.part(\"statusBar\", …)` opens Tasks. Omit both layers when collapsed."),
      code("permissions · parts", '["ui.scene"]'),
      code("main.js · parts", `function main(ctx) {
  const e = ctx.event;
  const account = ctx.t({ "zh-CN": "账号菜单", "zh-TW": "帳號選單", en: "Account menu" });
  const tasks = ctx.t({ "zh-CN": "任务", "zh-TW": "工作", en: "Tasks" });
  if (e.type === "action" && e.id === "panel") ctx.state.open = !ctx.state.open;
  const layers = [scene.button("panel", account, 32, 32, 190, 48)];
  if (ctx.state.open) {
    const small = ctx.window.width < 900;
    const w = small ? 48 : 208;
    layers.push(
      scene.box(32, 96, w + 172, 80, { radius: 24, fill: "#173C4D" }),
      scene.account(48, 112, w, 48, {
        content: small ? "icon" : "auto", alt: account, radius: 24,
        fill: "#FFFFFF20", color: "#FFFFFF"
      }),
      scene.part("statusBar", w + 60, 112, 128, 48, {
        content: "label", alt: tasks, radius: 14, fill: "#FFFFFF14", color: "#FFFFFF"
      })
    );
  }
  return ui.scene(layers, { width: 480, height: 260, background: "#EAF3F4" });
}`),
      p("`scene.part` 的第一个参数决定控件身份。所有目标都需要 `ui.scene`，下表列出额外权限。原生操作在宿主执行，不向脚本派发 `action` 或 `gesture`。账号名、标识和头像像素不会传给脚本。", "`scene.part` 的第一個參數決定控制項身分。所有目標都需要 `ui.scene`，下表列出額外權限。原生操作在宿主執行，不會向指令碼發送 `action` 或 `gesture`。帳號名稱、識別碼及頭像像素不會傳給指令碼。", "The first argument of `scene.part` identifies the native control. All targets need `ui.scene`. Additional grants are listed below. Lumina handles the interaction without sending `action` or `gesture` to your script. Account names, IDs and avatar pixels remain private."),
      table([t("目标","目標","Target"),t("默认操作","預設操作","Default behavior"),t("额外权限","額外權限","Extra grants")], [
        ["account", t("左键打开菜单，右键仅执行已选操作。也可用 scene.account。","左鍵開啟選單，右鍵只執行已選操作。也可用 scene.account。","Left-click for the menu. Right-click runs only an assigned shortcut. Also available as scene.account."), "—"],
        ["instance", t("必传 instanceId。单击选中、双击概览、右键管理。","必填 instanceId。點選選取、按兩下開啟總覽、右鍵管理。","Pass instanceId. Click to select, double-click for overview, right-click to manage."), "instances.read + instances.select"],
        ["logo", t("重置窗口。","重設視窗。","Reset the window."), "—"],
        ["launch", t("点击启动。可用时右键打开存档。","點選啟動。可用時右鍵開啟存檔。","Click to launch. Right-click for worlds when available."), "game.launch"],
        ["camera", t("点击打开当前实例的截图目录。无额外快捷绑定。","點選開啟目前實例的螢幕擷取畫面資料夾。無額外快捷操作。","Click to open the selected instance’s screenshots folder. No extra bindings."), "instances.read + instances.openFolder"],
        ["version", t("显示版本。可绑定右键、中键或双击。","顯示版本。可繫結右鍵、中鍵或按兩下。","Display the version. Supports right, middle and double-click bindings."), "instances.read"],
        ["statusBar", t("打开任务。","開啟工作。","Open Tasks."), "—"]
      ]),
      p("`content` 默认 `auto`，由启动器安排文字和图标。`icon` 只显示图标，`label` 只显示文字。完全自绘时，先画清晰可见的控件，再在同一位置放 `custom` 层并提供非空 `alt`。", "`content` 預設 `auto`，由啟動器安排文字和圖示。`icon` 只顯示圖示，`label` 只顯示文字。完全自繪時，先畫清楚可見的控制項，再於同一位置放 `custom` 圖層並提供非空白 `alt`。", "Leave `content` at `auto` for native labels and icons. Choose `icon` or `label` to show just one. For custom artwork, draw a visible control first, then add a matching `custom` layer with a nonblank `alt`."),
      code("scene.part · custom", `const account = ctx.t({ "zh-CN": "账号菜单", "zh-TW": "帳號選單", en: "Account menu" });
const badge = [
  scene.box(42, 80, 168, 48, { radius: 12, fill: "#163B48" }),
  scene.text(account, 42, 80, 168, 48, { color: "#FFFFFF", align: "center" }),
  scene.part("account", 42, 80, 168, 48, { content: "custom", alt: account, radius: 12 })
];`),
      note("账号、part 与完整实例栏合计最多 32 层。使用 backdrop 时计入 24 层材质额度。省略 id、triggers 和旋转。仅展示时设 enabled: false。scene.instanceIcon 始终只展示图标。", "帳號、part 與完整實例列合計最多 32 層。使用 backdrop 時計入 24 層材質額度。省略 id、triggers 和旋轉。僅顯示時設 enabled: false。scene.instanceIcon 一律只顯示圖示。", "Use up to 32 account, part and rail layers combined. A backdrop counts toward the 24 material layers. Omit id, triggers and rotation. Set enabled: false to display only. scene.instanceIcon is always decorative."),
      links(["#profiles/accounts",t("自定义账号切换器","自訂帳號切換器","Custom account switcher")],method("scene.part"),["#theme/bindings",t("设置原生快捷入口","設定原生快捷入口","Native bindings")]),
      topic("rail", "把完整实例栏放到新位置", "將完整實例列移到新位置", "Move the whole native rail"),
      p("只显示一个实例，用 `scene.part(\"instance\", …)`。保留完整侧栏，用 `scene.rail(x, y, height)`。下例将实例栏放到右侧，左边显示当前实例和截图入口。点击展开，再把鼠标移到某个实例上试用操作面板。当前外观的 `instanceRail` 设置仍然生效。", "只顯示一個實例，用 `scene.part(\"instance\", …)`。保留完整側欄，用 `scene.rail(x, y, height)`。下例將實例列放到右側，左邊顯示目前實例和螢幕擷取畫面入口。點選展開，再把游標移到某個實例上試用操作面板。目前外觀的 `instanceRail` 設定仍會生效。", "Use `scene.part(\"instance\", …)` for a single item or `scene.rail(x, y, height)` for the whole rail. This example puts the rail on the right and the selected instance and screenshots on the left. Click to expand and hover a row to see its controls. The active theme’s `instanceRail` settings still apply."),
      code("permissions · rail", '["ui.scene", "instances.read", "instances.select", "instances.openFolder"]'),
      code("main.js · rail", `function main(ctx) {
  const item = ctx.instances.current();
  const name = item?.name || "Minecraft";
  const shots = ctx.t({ "zh-CN": "截图", "zh-TW": "螢幕擷取畫面", en: "Screenshots" });
  const layers = [scene.text(name, 24, 32, 290, 38, { color: "#F5FBFF", size: 20 })];
  layers.push(scene.rail(544, 20, 320));
  if (item) {
    layers.push(scene.part("camera", 24, 92, 164, 46, {
      alt: shots, radius: 16, fill: "#224557", color: "#F5FBFF"
    }));
  }
  return ui.scene(layers, { width: 616, height: 360, background: "#102D3E" });
}`),
      p("一页限一栏，左上角由画布坐标决定。高度至少 160，随画布缩放。收起宽 52、展开宽 264 个逻辑像素，宽度不缩放。启动器在可用区安排空间，向有余地的一侧展开，叠在场景之上。不要传样式、动画、ID 或第四个参数。", "每頁限一列，左上角由畫布座標決定。高度至少 160，隨畫布縮放。收合寬 52、展開寬 264 個邏輯像素，寬度不縮放。啟動器在可用區安排空間，向有餘裕的一側展開，疊在場景上方。請勿傳入樣式、動畫、ID 或第四個參數。", "One rail per scene. Canvas coordinates set its top-left corner. Height starts at 160 and scales with the canvas. Width stays at 52 logical pixels collapsed or 264 expanded. Lumina keeps it below the protected bar, expands toward free space and draws it above the scene. Omit styling, animation, IDs and any fourth argument."),
      p("移入场景的实例栏在行内提供「Mod」「设置」「文件夹」。原生布局只换肤时仍保留删除入口。展开时高度至少 160。画布太窄时可延伸到留白区，范围不超过窗口。", "移到場景的實例列會在列內提供「Mod」「設定」「資料夾」。僅為原生配置換膚時仍保留刪除入口。展開時高度至少 160，畫布太窄時可延伸至留白區，範圍不會超出視窗。", "The relocated rail offers Mods, Settings and Folder for each row. A theme on the native layout also keeps the original Delete action. The expanded rail is at least 160 pixels tall. It can use margins beside a narrow canvas while staying inside the window."),
      note("无需相机时移除 camera 和 instances.openFolder。侧栏只需 ui.scene、instances.read、instances.select。", "無須相機時移除 camera 和 instances.openFolder。實例列僅需 ui.scene、instances.read、instances.select。", "Remove camera and instances.openFolder if you do not need screenshots. The rail only needs ui.scene, instances.read and instances.select."),
      links(method("scene.rail"),["#layout/popover", t("自定义悬停面板","自訂停留面板","Custom hover panels")], ["#theme/rail",t("实例栏交互","實例列操作","Rail settings")]),
      topic("wardrobe", "右键账号打开自己的衣橱", "右鍵點選帳號開啟自己的衣櫥", "Open your wardrobe by right-clicking the account"),
      p("将下面的字段合并到独立 `ui.scene` 项目。`pages` 提供衣橱，`bindings` 提供账号右键操作。两者独立。只接管页面不会自动启用右键。无需申请 `appearance`，也无需预装官方衣橱。", "把下面欄位合併到獨立 `ui.scene` 專案。`pages` 提供衣櫥，`bindings` 提供帳號右鍵操作。兩者獨立。只接管頁面不會自動啟用右鍵。不需要 `appearance` 或預先安裝官方衣櫥。", "Merge these fields into a standalone `ui.scene` project. `pages` supplies Wardrobe and `bindings` offers the account shortcut. Assigning the page alone leaves right-click inactive. Neither appearance permission nor the official wardrobe is needed."),
      code("lumina.json · wardrobe", JSON.stringify({ permissions: ["ui.scene"], contributes: { pages: ["wardrobe"], bindings: { account: { context: "wardrobe" } } } }, null, 2)),
      p("玩家可选「安装并应用」。分开选时，先在「选择页面」指定「皮肤与披风」，再到「快捷操作」启用账号右键。此后右键会打开所选衣橱，`ctx.app.page` 是 `wardrobe`。不授予读取账号资料或修改官方皮肤的权限。", "玩家可選「安裝並套用」。分開選時，先在「選擇頁面」指定「皮膚與披風」，再到「快捷操作」啟用帳號右鍵。右鍵會開啟所選衣櫥，`ctx.app.page` 為 `wardrobe`。不授予讀取帳號資料或修改官方外觀的權限。", "Choose Install and apply. To choose separately, assign Skins & capes under Choose pages and activate account right-click under Shortcuts. The shortcut opens the selected wardrobe with `ctx.app.page` set to `wardrobe`. No private account data or editing rights are granted."),
      table([t("之后的变化","之後的變更","What changes"),t("右键账号会怎样","右鍵點選帳號的結果","What right-click does")], [
        pair(t("换主题","更換佈景主題","New theme"), "快捷操作与主题独立。未选、停用或设为 default 时右键无跳转。目标为 wardrobe 时才打开所选衣橱。", "快捷操作與佈景主題獨立。未選取、停用或設為 default 時右鍵不跳轉。目標為 wardrobe 才會開啟所選衣櫥。", "Shortcuts are independent of themes. Unassigned, disabled and default right-clicks have no destination. Set wardrobe to open the selected wardrobe."),
        pair(t("换布局","更換配置","New layout"), "保留 scene.account，移动、改形状或放进 scene.popover 后仍可右键。普通图片不会继承账号操作。", "保留 scene.account，移動、改變形狀或放進 scene.popover 後仍可使用右鍵。一般圖片不會繼承帳號操作。", "Keep scene.account when moving, reshaping or nesting it inside scene.popover. A plain image has no account actions.")
      ]),
      note("blueprints 和 terrain 也可独立接管。ctx.native.open 打开原版，必须已有对应官方模块。模块不可用或原版衣橱缺账号时，返回 unavailable，保留当前页面。", "blueprints 和 terrain 也可獨立接管。ctx.native.open 開啟原版，必須已有對應官方模組。模組不可用或原版衣櫃缺帳號時，回傳 unavailable，保留目前頁面。", "blueprints and terrain can also be replaced independently. ctx.native.open requires the official module. An unavailable module or a missing original wardrobe account yields unavailable and leaves the current page in place."),
      links(["#layout/parts",t("移动账号控件","移動帳號控制項","Move the account")],method("ctx.native.open")),
      topic("native", "用原生图层做整页", "用原生圖層製作整頁", "Build a native screen"),
      p("用 `studio-native` 创建项目，将 `main.js` 换成下方内容。图层从后往前绘制，坐标从画布左上角 (0, 0) 开始。画布会等比缩放，逻辑画布大小可自行设计。用 `ctx.window` 选择当前窗口的布局。", "用 `studio-native` 建立專案，將 `main.js` 換成以下內容。圖層由後向前繪製，座標從畫布左上角 (0, 0) 開始。畫布會等比例縮放，邏輯畫布尺寸可自行設計。用 `ctx.window` 決定目前視窗的配置。", "Create a `studio-native` project and replace `main.js` with the code below. Layers paint back to front from (0, 0) at the top left. Choose a logical canvas that scales uniformly. Adapt the layout to `ctx.window`."),
      p("按逻辑像素直接用 `ctx.window.width`、`height`。默认 `ui.scene` 与 WebView2 的可用高度已扣除 38 高的顶栏，`insetTop` 为 38。不要再减一次或乘 DPI。原生主题与自定义全窗场景覆盖整窗。", "直接使用邏輯像素 `ctx.window.width`、`height`。預設 `ui.scene` 與 WebView2 的可用高度已扣除高 38 的頂列，`insetTop` 為 38。無須再扣一次或乘以 DPI。原生佈景主題與自訂全視窗場景覆蓋整個視窗。", "Use `ctx.window.width` and `height` in logical pixels. Default scenes and WebView2 already exclude a 38-pixel bar, with `insetTop` set to 38. Do not subtract it again or apply DPI scaling. Themes and custom frames span the entire window."),
      table([t("预览","預覽","Preview"),t("全窗、原生主题","全視窗、原生佈景主題","Custom frame or theme"),t("默认整页可用区","預設整頁可用區","Default scene area")], [
        [t("最小","最小","Minimum"), "820 × 480", "820 × 442"],
        [t("默认","預設","Default"), "900 × 560", "900 × 522"],
        [t("宽","寬","Wide"), "1080 × 680", "1080 × 642"]
      ]),
      p("大窗口为 1400 × 900，默认整页可用区为 1400 × 862。普通表单 `ui.page` 由启动器排版。", "大視窗為 1400 × 900，預設整頁可用區為 1400 × 862。一般表單 `ui.page` 由啟動器排版。", "Large uses 1400 × 900 with a default scene area of 1400 × 862. The launcher lays out `ui.page` forms."),
      links(["#layout/window",t("自定义全窗和导航","自訂全視窗與導覽","Custom frame and navigation")]),
      code("main.js · ui.scene", `function main(ctx) {
  if (ctx.event.id === "settings") ctx.navigate("settings");
  const ink = "#143840";
  return ui.scene([
    scene.circle(450, 165, 62, { fill: "#FED78D" }),
    scene.text(ctx.extension.name, 100, 244, 700, 54,
      { size: 32, weight: 700, color: ink, align: "center" }),
    scene.button("settings", ctx.t({ "zh-CN":"设置", "zh-TW":"設定", en:"Settings" }),
      355, 335, 190, 56, { radius: 16, fill: ink, color: "#FFFFFF" })
  ], { width: 900, height: 522, background: "#F8F3EB" });
}`),
      links(method("scene.button"), method("scene.group"), src("studio-native")),
      topic("routes", "实例、搜索和任务放在同一套界面", "在同一套介面放入實例、搜尋與工作", "Bring instances, search and tasks together"),
      p("从 `horizon` 创建项目。`main.js` 顶部处理事件，`home`、`library`、`mods`、`find`、`jobs`、`prefs` 绘制各页。`ctx.router` 保存访问顺序。", "從 `horizon` 建立專案。`main.js` 開頭處理事件，`home`、`library`、`mods`、`find`、`jobs`、`prefs` 繪製各頁。`ctx.router` 保存瀏覽順序。", "Create a project from `horizon`. Event handling starts in `main.js`. The views are `home`, `library`, `mods`, `find`, `jobs` and `prefs`. `ctx.router` tracks navigation history."),
      p("预览选 `mods`，筛选 `Lantern` 后切换开关。点「添加模组」，输入 `map` 并搜索。点击结果打开选定的详情页。切到 `settings` 调整视野并观察数值变化。", "預覽選 `mods`，篩選 `Lantern` 後切換開關。點選「新增模組」，輸入 `map` 並搜尋。點選結果開啟所選的詳細資料頁。切到 `settings` 調整視野並觀察數值變化。", "Preview `mods`, filter by `Lantern` and toggle it. Click Add mods and search for `map`. Open a result in the chosen details view. In `settings` adjust field of view and watch the value change."),
      code("Terminal", cli + "new my-home horizon\n" + cli + "preview my-home"),
      p("控件 ID 要在当前页面内唯一。把实例或任务 ID 存进 `ctx.state`，点击时按上次显示的 ID 查找。列表重排后，先确认目标还存在，避免操作到新占用同一位置的项目。", "控制項 ID 在同一頁內必須唯一。將實例或工作 ID 存入 `ctx.state`，點選時依上次顯示的 ID 查詢。清單重排後要先確認目標仍存在，以免對其他項目執行操作。", "Give every control a unique ID on the current page. Keep instance or task IDs in `ctx.state`. On click, look up the ID shown to the player and check it still exists. List positions can change."),
      topic("inputs", "组合原生控件", "組合原生控制項", "Compose native controls"),
      p("从 `ui.scene` 项目开始。输入草稿保存在 `ctx.form`。按回车或点按钮提交。滑块松手后返回 0 到 1 的数值，开关返回布尔值。", "從 `ui.scene` 專案開始。輸入草稿放在 `ctx.form`。按 Enter 或點選按鈕送出。滑桿放開時回傳 0 到 1 的數值，開關回傳布林值。", "Start with a `ui.scene` project. Drafts live in `ctx.form`. Press Enter or use a button to submit. Sliders return a number from 0 to 1 on release. Switches return a boolean."),
      code("main.js · controls", `function main(ctx) {
  const { event, state, form } = ctx;
  if (event.id === "level") state.level = event.value;
  if (event.id === "visible") state.visible = event.value;
  if (event.id === "save" || event.id === "name")
    state.name = [...(form.name || "").trim()].slice(0, 40).join("");
  const level = state.level ?? 0.5;
  const show = state.visible ?? true;
  return ui.scene([
    scene.input("name", "Title", 24, 20, 248, 42),
    scene.button("save", "Apply", 284, 20, 112, 42),
    scene.toggle("visible", "Show", show, 24, 82, 160, 38),
    scene.slider("level", "Progress", level, 200, 82, 196, 38),
    show && scene.text(state.name || "Preview", 24, 135, 372, 30),
    show && scene.progress(level, 24, 176, 372, 8)
  ], { width: 420, height: 218 });
}`),
      topic("assets", "加入自己的图标和背景", "放入自己的圖示和背景", "Add your artwork"),
      p("把 PNG 放进项目的 `assets/`，如 `assets/logo.png`。文件名主体 1–48 个字符，以小写字母开头，可含小写字母、数字、下划线和短横线。清单只需 `ui.scene`，打包器自动嵌入。显示时去掉后缀。", "把 PNG 放入專案的 `assets/`，例如 `assets/logo.png`。主檔名限 1–48 字元，以小寫字母開頭，可含小寫字母、數字、底線與連字號。資訊清單只需 `ui.scene`，封裝工具會自動嵌入。顯示時省略副檔名。", "Place PNGs in `assets/`, for example `assets/logo.png`. Use 1–48 lowercase letters, digits, underscores or hyphens, starting with a letter. Declare `ui.scene`. The packer embeds the images automatically. Refer to the stem without the extension."),
      code("main.js · assets", `function main(ctx) {
  const icon = ctx.assets.has("logo")
    ? scene.image("logo", 120, 60, 80, 80, { fit: "contain", alt: "Logo" })
    : scene.star(160, 100, 40, 18, 5, { fill: "#237064" });
  return ui.scene([icon], { width: 320, height: 200 });
}`),
      p("`contain` 保留整图，`cover` 填满并裁切，`fill` 拉伸。矩形、圆、路径、图片支持旋转。文字和控件可平移、缩放和淡入淡出。", "`contain` 保留全圖，`cover` 填滿並裁切，`fill` 拉伸。矩形、圓、路徑、圖片支援旋轉。文字與控制項可平移、縮放和淡入淡出。", "Use `contain` for the full image, `cover` to crop and `fill` to stretch. Rotate boxes, circles, paths and images. Text and controls support translation, scaling and opacity."),
      topic("popover", "悬停、侧弹与行内展开", "停留、側彈與列內展開", "Hover, side and inline panels"),
      p("在枫渡的实例库中，悬停每行右侧的「…」可置顶或切换实例。当前实例显示「实例概览」。点击行本身仍直接选择。自己做时，让触发区和行按钮各占一块区域，避免抢占点击。", "在楓渡的實例庫中，將游標停在每列右側的「…」可置頂或切換實例。目前實例顯示「實例總覽」。點選該列本身仍直接選取。自行開發時，讓觸發區和列按鈕各佔一塊區域，以免互相攔截點選。", "In Emberfall’s instance list, hover the dots at the end of a row to pin or switch to that instance. The current row offers Overview. Clicking the row itself still selects it. Keep the row button and the menu trigger in separate rectangles."),
      p("在 `blank` 项目声明 `ui.scene`，将这段代码放入 `main.js`。第一行悬停展开，第二行在右侧弹出，第三行点击后推开下方文字。触发区透明，先画好可见入口。面板内容从自己的左上角开始排布。", "在 `blank` 專案宣告 `ui.scene`，將這段程式碼放入 `main.js`。第一列停留展開，第二列在右側彈出，第三列點選後推開下方文字。觸發區透明，先畫好可見入口。面板內容從自己的左上角開始排列。", "Start with `blank`, declare `ui.scene` and paste this into `main.js`. Hover the first row for a dropdown and the second for a side panel. Click the third to shift the text below it. Draw the visible label first because the anchor is transparent. Position children from the panel’s own top-left corner."),
      code("main.js · popover", `function main(ctx) {
  const tr = (cn, tw, en) => ctx.t({ "zh-CN": cn, "zh-TW": tw, en });
  const jobs = tr("任务", "工作", "Tasks");
  const user = tr("账号", "帳號", "Accounts");
  const prefs = tr("设置", "設定", "Settings");
  const more = tr("更多操作", "更多操作", "More actions");
  const shortcut = tr("快捷入口", "快捷入口", "Shortcuts");
  const e = ctx.event;
  if (e.type === "action") {
    if (e.id === "jobs") ctx.navigate("tasks");
    if (e.id === "user") ctx.navigate("accounts");
    if (e.id === "prefs") ctx.navigate("settings");
  }
  const anchor = (label, y) => [
    scene.box(24, y, 196, 44, { radius: 14, fill: "#244C60" }),
    scene.text(label, 36, y, 172, 44, { color: "#FFFFFF" })
  ];
  return ui.scene([
    anchor(jobs, 24),
    scene.popover("hover", 24, 24, 196, 44, {
      alt: jobs, width: 196, height: 60, trigger: "hover",
      layers: [scene.button("jobs", jobs, 10, 10, 176, 40)]
    }),
    anchor(more, 104),
    scene.popover("side", 24, 104, 196, 44, {
      alt: more, width: 180, height: 60, placement: "right",
      layers: [scene.button("user", user, 10, 10, 160, 40)]
    }),
    anchor(shortcut, 184),
    scene.popover("inline", 24, 184, 196, 44, {
      alt: shortcut, width: 196, height: 60, trigger: "click", placement: "inline",
      layers: [scene.button("prefs", prefs, 10, 10, 176, 40)]
    }),
    scene.text("Minecraft", 24, 244, 196, 32, { color: "#D8EFF7" })
  ], { width: 460, height: 376, background: "#102C3C" });
}`),
      table([t("设置","設定","Option"), t("行为","行為","Behavior")], [
        pair("id · alt", "触发区 ID 在场景内唯一，和按钮分别命名。alt 为 1–200 字的无障碍名称。", "觸發區 ID 在場景內唯一，與按鈕分別命名。alt 為 1–200 字的無障礙名稱。", "Give the anchor a unique ID distinct from button IDs. Set a nonblank accessible alt of 1–200 characters."),
        pair("trigger", "默认 hover，同样支持点击和键盘激活。click 点击切换。context 右键松开时打开。", "預設 hover，也支援點選與鍵盤啟動。click 點選切換。context 放開右鍵時開啟。", "hover by default, with click and keyboard activation too. click toggles the panel. context opens on right-button release."),
        pair("placement · gap", "默认 auto 优先下方，或指定 top、bottom、left、right。inline 向下推开同列内容，高度不够时改浮层。间隔 0–24，默认 6。", "預設 auto 優先下方，或指定 top、bottom、left、right。inline 向下推開同欄內容，高度不足時改用浮層。間距 0–24，預設 6。", "auto prefers the bottom. Choose top, bottom, left or right for a side. inline moves the column below by panel height plus gap, floating if it cannot fit. gap 0–24, default 6."),
        pair("openDelay · closeDelay", "仅 hover 使用。打开 0–1500 毫秒，关闭 0–2000 毫秒。默认 160、240。", "限 hover。開啟 0–1500 毫秒，關閉 0–2000 毫秒。預設 160、240。", "Hover only. Open in 0–1500 ms and close in 0–2000 ms. Defaults are 160 and 240."),
        pair("width · height", "方法参数是触发区大小。选项里的面板宽 24–1024、高 20–800，不能超过画布。面板样式可设 fill、stroke、border、radius。", "方法參數是觸發區大小。選項中的面板寬 24–1024、高 20–800，不得超過畫布。面板樣式可設 fill、stroke、border、radius。", "Method arguments size the trigger. Options size the panel to 24–1024 wide and 20–800 high, within the canvas. Style it with fill, stroke, border and radius."),
        pair("layers", "每页至多 12 个面板。每个 1–32 个子层，须放在面板内，不能嵌套面板或放入整条实例栏。子层照常计算图层数和权限。", "每頁最多 12 個面板。每個 1–32 個子層，須放在面板內，不可巢狀放置面板或加入整個實例列。子層照常計算圖層數和權限。", "Up to 12 panels per scene with 1–32 children inside each panel. No nested panels or rails. Children count toward scene budgets and require their usual grants.")
      ]),
      note("一次只开一个面板。指针移入面板时保持打开。按 Esc、点外部、切页或移除触发区可关闭。展开由 Slint 处理，不运行逐帧脚本。只有点面板里的操作按钮才会收到对应 action，触发区本身不会发送。", "一次只開一個面板。游標移入面板時保持開啟。按 Esc、點選外部、切頁或移除觸發區可關閉。由 Slint 處理展開，不執行逐幀指令碼。點選面板中的操作按鈕會收到對應 action，觸發區本身不會傳送。", "Only one panel opens at a time. Move from the trigger into it without closing it. Press Esc, click outside, change page or remove the anchor to dismiss. Slint handles opening and closing without per-frame scripts. The trigger emits no action. Its child buttons do."),
      links(method("scene.popover"),["#examples/horizon",t("试用枫渡","試用楓渡","Try Emberfall")]),
      topic("scroll", "固定操作栏，滚动中间的内容", "固定操作列，捲動中間內容", "Keep actions fixed while content scrolls"),
      p("用 `scene.scroll` 把任意图层放到同一个滚动区。标题、返回和保存按钮放在外层。每个滚动区有自己的 ID 和位置。纯文字长文可以直接用 `scene.document`，多选列表用 `scene.collection`。", "用 `scene.scroll` 將任意圖層放進同一個捲動區。標題、返回與儲存按鈕放在外層。每個捲動區都有自己的 ID 與位置。純文字長文可直接用 `scene.document`，多選清單用 `scene.collection`。", "Put related layers in `scene.scroll`. Keep headings, Back and Save outside the region. Each region has its own ID and position. For plain text use `scene.document`. For selectable lists use `scene.collection`."),
      p("下面的设置页只滚动中间的开关。修改先保留在本页，点击「保存」再一次提交。滚动由 Slint 处理，默认不唤醒扩展脚本。", "下方設定頁只捲動中間的開關。修改先保留在本頁，點選「儲存」再一次送出。捲動由 Slint 處理，預設不喚醒擴充指令碼。", "Here only the switches scroll. Edits remain in a local draft until Save submits them together. Slint handles scrolling without calling the extension by default."),
      code("permissions · scroll", '["ui.scene", "settings.read", "settings.write"]'),
      code("main.js · scroll", `function main(ctx) {
  ctx.observe("settings", "requests");
  const s = ctx.settings.get();
  const { event: e, state } = ctx;
  const labels = {
    fullscreen: "${t("游戏全屏","遊戲全螢幕","Game fullscreen")}",
    hideLightning: "${t("隐藏闪电","隱藏閃電","Hide lightning")}",
    toggleSprint: "${t("切换疾跑","切換疾跑","Toggle sprint")}",
    toggleSneak: "${t("切换潜行","切換潛行","Toggle sneak")}",
    showSplash: "${t("显示闪烁标语","顯示閃爍標語","Show splash text")}",
    disableNarratorHotkey: "${t("禁用旁白快捷键","停用朗讀熱鍵","Disable narrator shortcut")}",
    monochromeLogo: "${t("单色标志","單色標誌","Monochrome logo")}",
    instanceRailCentered: "${t("实例栏居中","實例列置中","Center instance rail")}"
  };
  const draft = state.draft ??= {};
  for (const key of Object.keys(labels)) {
    if (draft[key] === s[key]) delete draft[key];
  }
  if (e.type === "action" && Object.hasOwn(labels, e.id) && typeof e.value === "boolean") {
    if (s[e.id] === e.value) delete draft[e.id];
    else draft[e.id] = e.value;
  }
  const dirty = Object.keys(draft).length > 0;
  if (e.type === "action" && e.id === "save" && dirty) ctx.settings.patch(draft);
  const rows = Object.entries(labels).map(([id, label], i) =>
    scene.toggle(id, label, draft[id] ?? s[id], 8, 8 + i * 62, 740, 52, {
      fill: "#1F353E", color: "#E4F0F2", stroke: "#8CD8C9", radius: 12
    })
  );
  const last = ctx.requests.last();
  return ui.scene([
    scene.text("${t("偏好设置","偏好設定","Preferences")}", 32, 14, 740, 36, { size: 22, color: "#E4F0F2" }),
    scene.scroll("prefs", 24, 62, 772, 304, {
      contentHeight: rows.length * 62 + 16, layers: rows, alt: "${t("设置选项","設定選項","Settings options")}"
    }),
    last?.status === "failed" && scene.text(last.code || "—", 32, 382, 498, 38, { color: "#FFBBA6" }),
    scene.button("save", "${t("保存","儲存","Save")}", 624, 380, 158, 44,
      { enabled: dirty, radius: 14, fill: "#8CD8C9", color: "#122127" })
  ], { width: 820, height: 442, background: "#11242C" });
}`),
      note("辅助预设的应用时间遵循游戏设置规则。改动保存后重读设置。若只做浏览区，可只申请 ui.scene。", "輔助預設套用時間依遊戲設定規則。儲存後重新讀取設定。若只製作瀏覽區，僅需申請 ui.scene。", "Accessibility presets follow the game settings rules. Refresh saved values on change. A scroll region on its own requires only ui.scene."),
      table([t("参数","參數","Field"), t("坐标与范围","座標及範圍","Coordinates and limits")],[
        pair("id · x · y · width · height", "每个区域 ID 唯一且稳定，不与按钮重名。可见区左上角用场景坐标，最小 24 × 20，不大于画布。", "每個區域 ID 唯一且穩定，不與按鈕同名。可見區左上角使用場景座標，最小 24 × 20，不大於畫布。", "Use a unique stable ID, distinct from controls. The visible rectangle starts in scene coordinates. Minimum 24 × 20, no larger than the canvas."),
        pair("contentWidth · contentHeight", "内容区不小于可见区，最大 8192 × 16384。高度必填，宽度默认等于可见宽。子层从内容区左上角定位，不传负数，完整放在内容区内。", "內容區不得小於可見區，最大 8192 × 16384。高度必填，寬度預設等於可見寬度。子層從內容區左上角定位，不傳負數，完整放在內容區內。", "Content must cover the viewport, up to 8192 × 16384. Height is required. Width defaults to the viewport width. Children use nonnegative local coordinates and must fit in the content."),
        pair("startX · startY", "初值均为 0，上限为内容尺寸减可见尺寸。值不变时保留玩家位置，值改变时定位。内容缩短或窗口变化会限制到新范围。", "初值皆為 0，上限為內容尺寸減去可見尺寸。值不變時保留玩家位置，值變更時定位。內容縮短或視窗變更後會限制在新範圍內。", "Default 0, maximum content size minus viewport size. Unchanged starts preserve the player’s position. Changed starts request a new position. Resizing or shrinking content clamps the offset."),
        pair("layers", "每区 1–128 个子层，每页最多 8 个滚动区。容器和子层都计入 192 层总限额。scroll 和 popover 不能互相或自行嵌套，也不能容纳 rail。", "每區 1–128 個子層，每頁最多 8 個捲動區。容器和子層皆計入 192 層總限制。scroll 和 popover 不可彼此或自行巢狀放置，也不能包含 rail。", "Use 1–128 child layers per region and up to 8 scroll regions. Anchors and children count toward 192 total layers. Neither scroll nor popover can contain another of either kind or a rail."),
        pair("alt · notify", "alt 为可选的无障碍名称，最多 200 字。notify 默认 false。仅需在停止滚动后处理分页或状态时开启。", "alt 為選用的無障礙名稱，最多 200 字元。notify 預設 false。只在停止捲動後需處理分頁或狀態時開啟。", "Optional accessible label up to 200 characters. notify defaults to false. Enable it only for work after scrolling settles, such as pagination.")
      ]),
      p("容器本身不画背景。毛玻璃放在子层或外层矩形。`scene.group` 只移动滚动区的位置，子层仍用局部坐标。保留工厂返回的顺序和 `owner`，不要拆开插入其他层。", "容器本身不繪製背景。毛玻璃請放在子層或外層矩形。`scene.group` 只移動捲動區的位置，子層仍用局部座標。保留工廠回傳的順序和 `owner`，不要拆開插入其他層。", "Use a child or outer box for a glass background. The container draws none. `scene.group` moves the region while children keep local coordinates. Keep the returned layers together in order and preserve `owner`."),
      p("列表或文档优先滚动，到边缘后外层接手。滚动条覆盖内容，不占布局空间。嵌入列表或文档时，建议右侧和底部各留约 10 个逻辑像素，避免两层的拖动区域重叠。", "清單或文件優先捲動，到邊緣後由外層接手。捲軸覆蓋內容，不占版面空間。嵌入清單或文件時，建議右側與底部各留約 10 個邏輯像素，避免兩層的拖曳區重疊。", "Lists and documents scroll first. The outer region takes over at an edge. Scrollbars overlay content. Leave about 10 logical pixels at the right and bottom of an embedded list or document to keep the two sets of drag targets apart."),
      table([t("滚动区获得焦点后","捲動區取得焦點後","With the viewport focused"), t("移动距离","移動距離","Movement")], [
        pair(t("方向键","方向鍵","Arrow keys"), "每次 40 个场景单位。", "每次 40 個場景單位。", "40 scene units per press."),
        pair("Page Up · Page Down", "向前或向后翻 90% 的可见范围。空格向后，Shift + 空格向前。", "向前或向後翻 90% 的可見範圍。空白鍵向後，Shift + 空白鍵向前。", "Back or forward by 90% of the viewport. Space moves forward, Shift + Space moves back."),
        pair("Home · End", "到起点或终点。默认纵向，没有纵向滚动时改为横向。按住 Shift 横移，按住 Ctrl 同时定位两轴。", "移到起點或終點。預設垂直移動，無法垂直捲動時改為水平移動。按住 Shift 水平移動，按住 Ctrl 同時定位兩軸。", "Go to the start or end. Vertical by default, horizontal if there is no vertical range. Hold Shift for horizontal or Ctrl for both axes.")
      ]),
      topic("settled", "需要时再接收滚动位置", "需要時才接收捲動位置", "Read offsets only when needed"),
      p("设置 `notify: true` 后，玩家停止滚动约 150 毫秒时，`ctx.event` 可收到 `scroll`。滚轮和键盘由宿主处理，按住 Shift 滚动可横移。初次显示、恢复位置、脚本定位均不通知。离页或忙碌时通知可能不会送达。", "設定 `notify: true` 後，玩家停止捲動約 150 毫秒時，`ctx.event` 可收到 `scroll`。滾輪及鍵盤由主程式處理，按住 Shift 捲動可橫移。初次顯示、還原位置及指令碼定位均不通知。離頁或忙碌時通知可能不會送達。", "With `notify: true`, `ctx.event` can receive `scroll` about 150 ms after the player stops scrolling. The host handles the wheel and keyboard. Shift + wheel scrolls horizontally. Mount, restoration and scripted positioning send no event. A busy or closed page may miss a notification."),
      code("main.js · scrollListener", `lumina.on("scroll:results", (event, ctx) => {
  const remaining = event.maxY - event.y;
  ctx.state.nearEnd = event.maxY > 0 && remaining < 64;
});`),
      p("此片段放在脚本顶层，配合同名 `results` 滚动区。`x`、`y` 是场景单位的偏移量，不是比例。接近底部时可显示「下一页」按钮。滚动事件没有 `action` 权限，不能安装、写偏好或启动游戏。", "此片段放在指令碼頂層，搭配同名 `results` 捲動區。`x`、`y` 是場景單位的偏移量。接近底部可顯示「下一頁」按鈕。捲動事件沒有 `action` 權限，不可安裝、寫入偏好或啟動遊戲。", "Register this listener at the top level for a region named `results`. Offsets `x` and `y` are in scene units. Show a Next page button near the end. Scrolling grants no `action` privileges for installs, settings writes or launch."),
      links(method("scene.scroll"),["#layout/collection",t("多选与排序","多選與排序","Multi-select and sorting")]),
      topic("collection","多选、拖拽排序和移位动画","多選、拖曳排序和位移動畫","Multi-select, drag to reorder and animate shifts"),
      p("用一个 `scene.collection` 管理整块列表或网格，留出行间空隙方便框选。下面只需 `ui.scene`，用稳定 ID 保存选择和顺序。筛选后拖动一行，隐藏项仍留在原位。", "用一個 `scene.collection` 管理整個清單或網格，保留列間空隙方便框選。以下僅需 `ui.scene`，用穩定 ID 儲存選取狀態和順序。篩選後拖曳一列，隱藏項目仍在原位。", "Use one `scene.collection` for a list or grid. Leave gaps for marquee selection. This snippet only needs `ui.scene`. It tracks selected rows and order by stable IDs, keeping hidden rows in place while filtered."),
      code("main.js · collection", `function main(ctx) {
  const { state, event } = ctx;
  const labels = { oak: "Oak", ice: "Ice", sand: "Sand", snow: "Snow" };
  state.ids ??= Object.keys(labels);
  state.selected ??= [];
  if (event.type === "action" && event.id === "filter") state.cold = !state.cold;
  const visible = () => state.ids.filter(id => !state.cold || id === "ice" || id === "snow");
  if (event.type === "collection" && event.id === "worlds") {
    state.selected = scene.mergeSelection(state.selected, visible(), event.selected);
    if (event.change === "reorder") state.ids = scene.mergeOrder(state.ids, event.order);
  }
  const ids = visible();
  const filter = state.cold ? "All" : "Cold";
  return ui.scene([
    scene.button("filter", filter, 24, 16, 116, 40),
    scene.collection("worlds", ids.map(id => ({ id, label: labels[id] })), {
      x: 24, y: 72, width: 432, height: 264, rowHeight: 52, gap: 8,
      selection: "multiple", selected: ids.filter(id => state.selected.includes(id)),
      reorder: true, duration: 160
    })
  ], { width: 480, height: 360 });
}`),
      table([t("操作","操作","Input"), t("结果","結果","Result")], [
        pair(t("点选、框选","點選、框選","Select"), "点击替换，Ctrl 切换，Shift 选择范围。拖过行或从空白处框选。禁用行不可选。", "點選取代，Ctrl 切換，Shift 選取範圍。拖過列或從空白處框選。停用列不可選。", "Click to replace, Ctrl to toggle, Shift to extend. Drag across rows or start a marquee in a gap. Disabled rows cannot be selected."),
        pair(t("拖动把手","拖曳控點","Drag the grip"), "reorder 默认为 false。启用后每次移动一行，保留选择。duration 取 0–500 毫秒，默认 160，遵循减少动效。", "reorder 預設為 false。啟用後每次移動一列，保留選取狀態。duration 為 0–500 毫秒，預設 160，遵循減少動態效果設定。", "Turn on reorder to move one row and preserve selection. duration is 0–500 ms, default 160, and respects reduced motion."),
        pair(t("键盘定位","鍵盤定位","Keyboard navigation"), "Home、End 到首尾，Page Up、Page Down 翻页。", "Home、End 到首尾，Page Up、Page Down 翻頁。", "Home and End move to the first and last items. Page Up and Page Down move by page."),
        pair("activate · context", "回车或双击激活，右键或菜单键触发上下文。启用选择时，点到未选行会选中它。", "Enter 或按兩下啟用，右鍵或選單鍵觸發快顯操作。允許選取時，點到未選列會選取它。", "Enter or double-click activates. Right-click or the Menu key sends context. With selection enabled, targeting an unselected row selects it."),
        pair("select · reorder", "selected 仅含当前列表已选 ID。item 是来源 ID，从空白开始或全选时可为空。仅排序时 order 含当前列表全部 ID 的新顺序。", "selected 僅含目前清單已選 ID。item 是來源 ID，從空白開始或全選時可為空。僅排序時 order 包含目前清單全部 ID 的新順序。", "selected covers this list only. item is the source ID or empty for a blank start or Select all. Only reorder supplies order, the new sequence for the entire displayed list.")
      ]),
      p("用 `ctx.event`、`lumina.on(\"collection\", fn)` 或 `lumina.on(\"collection:worlds\", fn)` 接收一次提交。每次绘制都要传回最新 `selected` 和排好序的行。手势中的预览、滚动和移位由宿主绘制。", "用 `ctx.event`、`lumina.on(\"collection\", fn)` 或 `lumina.on(\"collection:worlds\", fn)` 接收一次提交。每次繪製須傳回最新 `selected` 和排好序的列。操作中的預覽、捲動和位移由宿主繪製。", "Read `ctx.event` or register `lumina.on(\"collection\", fn)` or `lumina.on(\"collection:worlds\", fn)`. Receive one committed event and pass updated `selected` and ordered rows on each redraw. The host renders previews, scrolling and shifts."),
      note("即使双击激活，collection 也没有 action 权限。打开目录等操作另放可见按钮。排序只改界面传入的数据。每页最多 8 个列表、共 4096 行，单个列表 1–2048 行。长文本受单次输出 512 KiB 限制，必要时分页。", "即使按兩下啟用，collection 也沒有 action 權限。開啟資料夾等操作請另放可見按鈕。排序只改變介面傳入的資料。每頁最多 8 個清單、共 4096 列，單一清單 1–2048 列。長文字受單次輸出 512 KiB 限制，必要時分頁。", "Even activation grants no action privilege. Use a visible button for actions such as opening a folder. Reordering changes only the data you render. Allow 1–2048 rows per list, up to 8 lists and 4096 rows per scene. Paginate long labels to keep output within 512 KiB."),
      links(method("scene.collection"),method("scene.mergeSelection"),method("scene.mergeOrder")),
      topic("zone", "用拖动、滚轮或按键调整布局", "用拖曳、滾輪或按鍵調整配置", "Drag, scroll or use keys to adjust a layout"),
      p("只声明 `ui.scene`。先画出轨道和滑块，再叠加透明的 `scene.zone`。拖动后松开，或聚焦后按左右键，即可调整分割位置。普通按钮用于复位。", "僅宣告 `ui.scene`。先繪製軌道和滑塊，再疊加透明的 `scene.zone`。拖曳後放開，或聚焦後按左右鍵，即可調整分割位置。一般按鈕用於重設。", "Request only `ui.scene`. Draw the track and thumb first, then overlay a transparent `scene.zone`. Drag and release or focus and use the arrow keys. Use a normal button to reset."),
      code("main.js · zone", `function main(ctx) {
  const e = ctx.event;
  let split = ctx.state.split ?? 0.5;
  if (e.type === "gesture" && e.id === "split") {
    if (e.trigger === "drag" || e.trigger === "click") split = e.x;
    if (e.trigger === "wheel") split += (e.dx || -e.dy) * 0.05;
    if (e.key === "ArrowLeft") split -= 0.05;
    if (e.key === "ArrowRight") split += 0.05;
  }
  if (e.type === "action" && e.id === "reset") split = 0.5;
  ctx.state.split = Math.max(0, Math.min(1, split));
  const label = ctx.t({ "zh-CN": "调整分隔线", "zh-TW": "調整分隔線", en: "Move divider" });
  const reset = ctx.t({ "zh-CN": "复位", "zh-TW": "重設", en: "Reset" });
  return ui.scene([
    scene.text(label, 50, 40, 500, 42),
    scene.box(50, 126, 500, 6, { fill: "#B7D6DB", radius: 3 }),
    scene.circle(50 + 500 * ctx.state.split, 129, 16, { fill: "#125A70" }),
    scene.zone("split", 50, 103, 500, 52,
      { triggers: ["click", "drag", "wheel", "key"], alt: label }),
    scene.button("reset", reset, 50, 205, 150, 48)
  ], { width: 600, height: 300 });
}`),
      p("每页最多 32 个区域。指定唯一 ID、1–200 字符的单行 `alt` 和至少一种不重复的 `triggers`。默认启用，禁用时设 `enabled: false`。可加 `frames`，不能旋转或设置材质。", "每頁最多 32 個區域。指定唯一 ID、1–200 字元的單行 `alt` 與至少一種不重複的 `triggers`。預設啟用，停用時設 `enabled: false`。可加 `frames`，不可旋轉或設定材質。", "Use up to 32 zones per page. Supply a unique ID, a single-line `alt` of 1–200 characters and at least one distinct trigger. Set `enabled: false` to disable. Frames are allowed without rotation or material."),
      table([t("手势","手勢","Trigger"), t("事件数据","事件資料","Event data")], [
        pair("click · double · context", "主键松开、双击、右键松开。前两项互斥。x、y 从左上角起算，范围 0–1。", "主要按鈕放開、按兩下、放開右鍵。前兩項互斥。x、y 從左上角起算，範圍 0–1。", "Primary release, double-click or right release. click and double are exclusive. x and y run from 0 to 1 from the top left."),
        pair("drag", "有位移时仅在松开主键后触发一次，抑制点击。dx、dy 为相对区域宽高的位移，−1 到 1，向右和向下为正。", "有位移時只在放開主要按鈕後觸發一次，抑制點選。dx、dy 為相對區域寬高的位移，−1 到 1，向右與向下為正。", "Emits once on primary release after movement. Suppresses clicks. dx and dy are fractions of zone width and height from −1 to 1, positive right and down."),
        pair("wheel", "每区每 120 毫秒最多一次。dx、dy 取 −1、0 或 1，至少一项非零。", "每區每 120 毫秒最多一次。dx、dy 為 −1、0 或 1，至少一項非零。", "At most one event per zone per 120 ms. dx and dy are −1, 0 or 1, with at least one nonzero."),
        pair("key", "聚焦才接收 Enter、Space 和四个方向键。位置为中心。其他手势的 key 为空串。", "聚焦才接收 Enter、Space 和四個方向鍵。位置為中心。其他手勢的 key 為空字串。", "Focused zones receive Enter, Space and arrow keys at the center. Other gestures use an empty key.")
      ]),
      note("也可用 lumina.on(\"gesture\", fn) 或 lumina.on(\"gesture:split\", fn)。手势可改状态和视图，不能触发启动器命令或 toast。需要打开目录、启动游戏等操作时请使用可见按钮。", "也可用 lumina.on(\"gesture\", fn) 或 lumina.on(\"gesture:split\", fn)。手勢可改狀態與檢視，不能觸發啟動器指令或 toast。需要開啟資料夾、啟動遊戲等操作時請使用可見按鈕。", "Alternatively subscribe with lumina.on(\"gesture\", fn) or lumina.on(\"gesture:split\", fn). Gestures can update state and views. Launcher commands and toast are unavailable. Use a visible button for folders or game launch."),
      topic("backdrop", "实时玻璃和宿主图标", "即時玻璃與宿主圖示", "Host glass and icons"),
      p("从 `studio-native` 开始，沿用 `assets/frostmere.png`。把权限改成下方两项，再替换 `main.js`。背景先画，玻璃后画。矩形、按钮和原生控件支持 `backdrop`，默认填充透明。实色 `fill` 会挡住玻璃。", "從 `studio-native` 開始，沿用 `assets/frostmere.png`。將權限改成下列兩項，再取代 `main.js`。先繪製背景，再繪製玻璃。矩形、按鈕與原生控制項支援 `backdrop`，預設填色透明。實色 `fill` 會遮住玻璃。", "Start from `studio-native` and keep `assets/frostmere.png`. Use these two permissions and replace `main.js`. Draw the background before the glass. Boxes, buttons and native controls accept `backdrop`. They default to a transparent fill. An opaque `fill` covers the glass."),
      code("permissions · backdrop", '["ui.scene", "instances.read"]'),
      code("main.js · backdrop", `function main(ctx) {
  const glass = { backdrop: { kind: "liquid", tint: "#082A4640", blur: 2,
    refraction: 0.9, range: 12, highlight: 0.5, protection: 0.4 } };
  const item = ctx.instances.current();
  const layers = [
    scene.image("frostmere", 0, 0, 1080, 680),
    scene.box(40, 46, 320, 74, { ...glass, radius: 20 })
  ];
  layers.push(scene.account(54, 62, 218, 42, { color: "#FFFFFF" }));
  if (item) layers.push(scene.instanceIcon(item.id, 292, 62, 42, 42, { alt: item.name }));
  if (ctx.event.type === "action" && ctx.event.id === "settings") ctx.navigate("settings");
  const label = ctx.t({ "zh-CN": "设置", "zh-TW": "設定", en: "Settings" });
  layers.push(scene.button("settings", label, 822, 546, 202, 68,
    { ...glass, radius: 20, color: "#FFFFFF" }));
  return ui.scene(layers, { width: 1080, height: 680 });
}`),
      p("`scene.account` 只需 `ui.scene`。默认在空间不足时只画头像。`scene.instanceIcon` 还需 `instances.read`，传真实实例 ID。两者都由宿主绘制，不支持旋转。脚本拿不到头像像素或账号资料。", "`scene.account` 只需 `ui.scene`。預設在空間不足時僅繪製頭像。`scene.instanceIcon` 另需 `instances.read`，請傳入實例 ID。兩者都由宿主繪製，不支援旋轉。指令碼無法取得頭像像素或帳號資料。", "`scene.account` requires only `ui.scene`. By default, only the avatar appears if space is tight. `scene.instanceIcon` also requires `instances.read` and an instance ID. Both are drawn by the host without rotation. Scripts receive no avatar pixels or account details."),
      p("每页最多 24 层材质。宿主只采样下层背景、图片和纯色矩形（含圆角），排除文字、头像和系统画面。", "每頁最多 24 層材質。宿主只取樣下層背景、圖片與純色矩形（含圓角），排除文字、頭像與系統畫面。", "Use up to 24 backdrop layers per scene. The host samples underlying backgrounds, images and solid rectangles including rounded ones. Text, avatars and system content are excluded."),
      links(["#theme/materials", t("材质参数","材質參數","Material fields")],method("scene.account"),method("scene.instanceIcon")),
      topic("glass", "为固定背景预制玻璃贴图", "為固定背景預製玻璃貼圖", "Bake a glass texture for a fixed background"),
      p("直接试用时，在玻璃材质工坊选择背景，拖动按钮或底栏，用方向键微调。点「导出扩展包」，核对压缩后的画面，再下载并导入 Lumina。包内按钮会启动当前实例，没有选中实例时打开新建页。图片留在本机。", "直接試用時，在玻璃材質工坊選擇背景，拖曳按鈕或底欄，用方向鍵微調。點選「匯出擴充套件」，確認壓縮後的畫面，再下載並匯入 Lumina。按鈕會啟動目前的實例，未選擇實例時開啟新增頁面。圖片留在本機。", "To try it directly, pick a background in Glass Studio. Drag the button or dock, then nudge with the arrow keys. Choose Export extension, check the compressed preview, then download and import it in Lumina. The button plays the selected instance or opens the creation page. Images stay on this device."),
      p("在现有项目里使用时，给 `permissions` 加上 `ui.scene`，把背景保存为 `assets/lake.png`。在工坊先选「霜夜湖畔」画布和「按钮」，再打开同一张本机图片。", "整合到現有專案時，把 `ui.scene` 加入 `permissions`。背景存成 `assets/lake.png`。在工坊先選「霜夜湖畔」畫布和「按鈕」，再開啟同一張本機圖片。", "For an existing project, add `ui.scene` to `permissions`. Save your background as `assets/lake.png`. In the workshop, select Frostmere and Button before opening the same local image."),
      p("先用深色玻璃配白字，调整折射深度和圆角。导出到 `assets/glass.png`。下例使用霜夜湖畔的 1080 × 680 画布。位置或尺寸不同时，把后两层换成工坊生成的代码，并按动作 ID 处理点击。", "先用深色玻璃配白字，調整折射深度和圓角。匯出至 `assets/glass.png`。下例使用霜夜湖畔的 1080 × 680 畫布。位置或尺寸不同時，把後兩層換成工坊產生的程式碼，並以動作 ID 處理點選。", "Start with white text on dark glass. Set refraction and radius, then export to `assets/glass.png`. This example uses the 1080 × 680 Frostmere canvas. For a different position or size, use the layers generated by the workshop and handle their action IDs."),
      code("main.js · glass", `function main(ctx) {
  if (ctx.event.id === "settings") ctx.navigate("settings");
  const label = ctx.t({ "zh-CN":"设置", "zh-TW":"設定", en:"Settings" });
  return ui.scene([
    scene.image("lake", 0, 0, 1080, 680, { fit:"cover" }),
    scene.image("glass", 660, 565, 185, 68, { fit:"fill" }),
    scene.button("settings", label, 660, 565, 185, 68, {
      fill:"#00000000", radius:28, color:"#FFFFFF", size:18
    })
  ], { width:1080, height:680 });
}`),
      p("玻璃在制作时取样。换背景或移动控件后需重新导出贴图。图片走单独的素材额度，发布前用 `check` 确认。", "玻璃在製作時取樣。更換背景或移動控制項後須重新匯出貼圖。圖片使用獨立的素材額度，發佈前用 `check` 確認。", "The tool samples glass when exporting textures. Export again after changing backgrounds or moving controls. Run `check` to verify the separate asset budget."),
      links(["./tools/glass/?lang=" + t("zh-CN","zh-TW","en") + "&demo=studio-native", t("玻璃材质工坊","玻璃材質工坊","Glass workshop")], ["#examples/horizon", t("看枫渡示例","查看楓渡範例","View Emberfall")]),
      topic("studio", "从可编辑的示例取代码", "從可編輯的範例取得程式碼", "Take code from a working example"),
      p("在「入场编排」选实例、菜单或通知，调方向、曲线和错峰时间。拖动时间轴检查交叠，再复制代码到 `main.js`。在「釉色工坊」调明暗色、圆角和布局，把导出的 JSON 放到清单的 `appearance` 字段，并申请同名权限。重新打包安装后，在管理页应用外观。", "在「入場編排」選實例、選單或通知，調整方向、曲線與錯開間隔。拖曳時間軸檢查重疊，再複製程式碼至 `main.js`。在「釉色工坊」調整明暗色、圓角與配置，將匯出的 JSON 放入資訊清單的 `appearance` 欄位，並申請同名權限。重新封裝安裝後，在管理頁套用外觀。", "In Motion Desk, pick instances, menus or notifications. Set the direction, easing and stagger. Scrub the timeline and copy the result into `main.js`. In Glaze Studio, edit colors, corner radius and layout. Paste the JSON under `appearance` and request the matching permission. Repack, install and apply the style in Manage."),
      links(["./sdk/preview.html?demo=motion-lab", t("入场编排","入場編排","Motion Desk")], ["./sdk/preview.html?demo=appearance", t("釉色工坊","釉色工坊","Glaze Studio")])
    ].join("");
    case "webview2": return [
      topic("opt-in", "第三方作者主动选用", "第三方作者主動選用", "Explicit opt-in for third parties"),
      note("只有第三方扩展明确声明 ui.webview2 并返回网页时才启动额外网页进程。它只支持独立页面，不能声明 ui.scene，也不能接管原生页面或自定义窗口。", "僅當第三方擴充功能明確宣告 ui.webview2 並回傳網頁時才會啟動額外網頁程序。僅支援獨立頁面，不能宣告 ui.scene、接管原生頁面或自訂視窗。", "WebView2 starts extra processes only when explicitly requested and a web page is returned. It is limited to standalone pages. It cannot be combined with ui.scene, page overrides or a custom frame."),
      p("需要 HTML 和 CSS 时，从 `blank` 创建项目，将 `permissions` 换成下方数组，替换 `main.js` 并新增 `style.css`。普通插值会转义，输入框使用唯一名称。", "需要 HTML 與 CSS 時，從 `blank` 建立專案，將 `permissions` 換成下方陣列，替換 `main.js` 並新增 `style.css`。一般插值會自動逸出，輸入框使用唯一名稱。", "If your project needs HTML and CSS, start from `blank`. Replace `permissions` with the array below, replace `main.js` and add `style.css`. The template escapes plain substitutions. Give inputs unique names."),
      code("permissions", '["instances.read", "ui.webview2"]'),
      code("main.js · ui.webview2", [
        'function main(ctx) {',
        '  if (ctx.event.id === "next") ctx.router.go("list");',
        '  if (ctx.event.id === "back") ctx.router.back();',
        '  const page = ctx.router.current();',
        '  return ui.webview2(html`<main class="desk">',
        '    <h1>${ctx.extension.name}</h1>',
        '    ${page === "home" ? html.button("next", "→") : [',
        '      html.button("back", "←"),',
        '      ctx.instances.list().map(item => html`<p>${item.name}</p>`)',
        '    ]}',
        '  </main>`, { page });',
        '}'
      ].join("\n")),
      code("style.css", ".desk { display: grid; gap: 16px; max-width: 42rem; margin: auto; }\n.desk p { padding: 16px; background: var(--surface); border-radius: 12px; }"),
      p("这个示例需要 `instances.read` 和 `ui.webview2`。网页只渲染允许的元素和属性。扩展脚本无法访问 DOM、页面脚本、远程字体或外部样式。交互在 `main` 或已注册事件中处理。", "本例需要 `instances.read` 與 `ui.webview2`。網頁只繪製允許的元素和屬性。擴充指令碼無法存取 DOM、頁面指令碼、遠端字型或外部樣式。互動由 `main` 或已註冊的事件處理。", "This example uses `instances.read` and `ui.webview2`. The renderer accepts a limited set of elements and attributes. Extension code has no DOM access, page scripts, remote fonts or external styles. Handle interactions in `main` or registered event listeners."),
      note("网页登录和系统文件选择仍由启动器处理。不要在扩展页面收集登录凭据。", "網頁登入及系統檔案選擇仍由啟動器處理。請勿在擴充頁面收集登入憑證。", "Let the launcher handle sign-in and file selection. Never collect sign-in credentials in extension pages."),
      links(["#ref/design", title("design")], ["#layout", title("layout")], install)
    ].join("");

    case "library": return [
      p("如果内置动效不够用，可以在项目中定义新的函数、命令和事件。其他作者把你的库文件放进自己的 `lib/` 即可复用。它与所在项目共用权限和资源上限。", "如果內建動效不夠用，可以在專案中定義新的函式、命令和事件。其他作者把你的程式庫檔案放進自己的 `lib/` 即可重用。它與所在專案共用權限及資源上限。", "If a built-in animation falls short, define your own functions, commands and events. Other authors can reuse your file in their `lib/` folder. It shares the importing extension’s permissions and budget."),
      topic("kits", "按需添加现成工具", "視需要加入現成工具", "Add only the tools you need"),
      p("六个库都是普通 JavaScript 文件。用 `add` 拷入项目后，打包器会自动合并。用 `docs` 按名称查看参数，用 `--json` 给 AI 提供同一条参考。", "六個程式庫都是一般的 JavaScript 檔案。用 `add` 複製進專案，封裝工具會自動合併。用 `docs` 依名稱查看參數，加上 `--json` 就能把同一條參考提供給 AI。", "Each kit is a plain JavaScript file. Copy it into a project with `add` and the packer will bundle it. Look up a method with `docs`. Use `--json` to give your assistant the same reference."),
      table([t("库","程式庫","Kit"),t("适合做什么","適用情境","Use it for"),t("示例调用","呼叫範例","Example")], [
        ["curve", t("弹簧、轨迹、分段缓动","彈簧、軌跡、分段緩動","Springs, paths and timing"), "curveKit.wave(1)"],
        ["layout", t("网格、内边距、自动分栏","網格、內距、自動分欄","Grids, insets and columns"), "layoutKit.rect(0, 0, 480, 300)"],
        ["color", t("渐变、配色、对比度","漸層、配色、對比度","Gradients and contrast"), 'colorKit.mix("#204051", "#FECA81", 0.5)'],
        ["data", t("筛选、分页、统计","篩選、分頁、統計","Filters, pages and statistics"), "dataKit.page([1, 2, 3], 1, 2)"],
        ["timeline", t("合成轨迹、错开入场时间","合成軌跡、錯開進場時間","Blend tracks and stagger entrances"), 'timelineKit.lane("dy", [[0, 16], [240, 0]])'],
        ["widget", t("搜索框、分页、步进器","搜尋框、分頁、微調按鈕","Search, pagination and steppers"), 'widgetKit.search(ctx, "q")']
      ]),
      code("Terminal", cli + "new my-canvas studio-native\n" + cli + "add my-canvas color\n" + cli + "lib my-canvas greeting\n" + cli + "docs colorKit.mix --json"),
      code("main.js · kits", `function main(ctx) {
  const hello = lumina.use("greeting").greet("Stevie");
  const fill = colorKit.mix("#204051", "#FECA81", 0.5);
  return ui.scene([
    scene.box(24, 30, 320, 76, { fill, radius: 16 }),
    scene.text(hello, 40, 30, 288, 76, { color: "#FFFFFF" })
  ], { width: 368, height: 200 });
}`),
      p("`lib` 会生成一个可改写的库。`add` 和 `lib` 都会保留同名文件，重名时报错。`orbit` 用 `curveKit.orbit` 绘制日月轨迹。`workbench` 用 `widgetKit` 和 `timelineKit` 制作带入场动效的模组列表。", "`lib` 會產生可修改的程式庫。`add` 和 `lib` 遇到同名檔案會保留原檔並回報錯誤。`orbit` 用 `curveKit.orbit` 繪製日月軌跡。`workbench` 用 `widgetKit` 和 `timelineKit` 製作帶進場動畫的模組清單。", "`lib` creates an editable library. Both commands stop on name conflicts and keep the original file. `orbit` uses `curveKit.orbit` to plot the sun and moon. `workbench` uses `widgetKit` and `timelineKit` to animate mod rows as they appear."),
      topic("widgets", "给控件加分批入场动画", "為控制項加上分批進場動畫", "Stagger the entrance of controls"),
      p("在已有的 `my-canvas` 项目里加两个库。新建项目时从 `studio-native` 开始，它已经声明 `ui.scene`。将下面的代码放入 `main.js`，打开预览，点击任一标签重播。", "在現有的 `my-canvas` 加入兩個程式庫。新專案從 `studio-native` 開始，它已宣告 `ui.scene`。將以下程式放入 `main.js`，開啟預覽後點任一分頁即可重播。", "Add two kits to the existing `my-canvas` project. For a new project, choose `studio-native`, which already declares `ui.scene`. Replace `main.js` with the code below. In the preview, click a tab to replay."),
      code("Terminal · widget + timeline", cli + "add my-canvas widget\n" + cli + "add my-canvas timeline\n" + cli + "preview my-canvas"),
      code("main.js · widget + timeline", `function main(ctx) {
  const tabs = ["A", "B", "C"].map(id => ({ id, label: id }));
  const active = ctx.event.id || ctx.state.tab || "A";
  if (ctx.event.type === "action") {
    ctx.state.tab = active;
    ctx.state.play = (ctx.state.play || 0) + 1;
  }
  const area = { x: 24, y: 74, width: 368, height: 52 };
  const layers = widgetKit.sceneTabs(ctx, area, tabs, active);
  const frames = timelineKit.overlay([
    timelineKit.lane("dy", [[0, 24], [140, 4], [260, 0]]),
    timelineKit.lane("opacity", [[0, 0], [180, 1]])
  ]);
  const tracks = timelineKit.cascade(frames, layers.length, 70);
  return ui.scene(timelineKit.apply(layers, tracks, ctx.motion.reduced), {
    width: 416, height: 200, play: "tabs" + (ctx.state.play || 0)
  });
}`),
      table([t("调整项","調整項目","Change"),t("改哪一处","修改位置","Where to edit")], [
        [t("入场顺序","進場順序","Order"), t('给 `cascade` 传入第 4 个参数 `"reverse"`、`"center"` 或 `"edges"`。','將 `"reverse"`、`"center"` 或 `"edges"` 傳入 `cascade` 第 4 個參數。','Use `"reverse"`, `"center"` or `"edges"` as the fourth argument to `cascade`.')],
        [t("入场间隔","進場間隔","Gap"), t("把 70 改成毫秒数。三个标签在 0、70、140 毫秒开始。","將 70 改成毫秒數。三個分頁在 0、70、140 毫秒開始。","Change 70 to the desired gap in milliseconds. The tabs start at 0, 70 and 140 ms.")],
        [t("一行有多个图层","一列有多個圖層","Multiple layers per row"), t("按行数生成轨迹。一行内的背景、文字和标记重复使用同一条轨迹。","依列數產生軌跡。同列背景、文字及標記使用相同軌跡。","Generate one track per row. Assign that track to every layer in the row.")],
        [t("表单与翻页","表單與分頁","Forms and paging"), t("搜索框 `q` 的回车键触发 `q`，按钮触发 `q.submit`。两者从 `ctx.form.q` 取值。翻页时处理 `list.prev` 和 `list.next`。","搜尋框 `q` 按下 Enter 觸發 `q`，按鈕觸發 `q.submit`。兩者都從 `ctx.form.q` 取值。翻頁時處理 `list.prev` 及 `list.next`。","Enter in a search box named `q` fires `q`. The button fires `q.submit`. Read `ctx.form.q` in both cases. Handle `list.prev` and `list.next` for a pager named `list`.")]
      ]),
      topic("curve", "写一个自己的弹簧动效库", "寫一個自己的彈簧動效程式庫", "Write your own spring library"),
      p("新建 `studio-native` 项目，在 `lib/` 新增下面的文件。`scene.sample` 将自定义曲线计算成一组关键帧，播放时由原生界面完成插值。", "建立 `studio-native` 專案，在 `lib/` 加入以下檔案。`scene.sample` 將自訂曲線計算成一組關鍵影格，播放時由原生介面補間。", "Create a `studio-native` project and add this file under `lib/`. `scene.sample` converts your curve to keyframes. Native code interpolates the frames during playback."),
      code("lib/bounce.js", `lumina.define("garden.bounce", ctx => ({
  drop(height = 50) {
    if (ctx.motion.reduced) return [];
    return scene.sample(700, t => ({
      dy: t === 1 ? 0 : -height * Math.exp(-5 * t) * Math.cos(10 * t)
    }), { steps: 30, easing: "linear" });
  }
}));`),
      code("main.js", `lumina.register("drop", height => lumina.use("garden.bounce").drop(height));
lumina.on("action:replay", (_, ctx) => {
  ctx.state.take = (ctx.state.take ?? 0) + 1;
});
function main(ctx) {
  const frames = lumina.call("drop", 85);
  return ui.scene([
    scene.circle(450, 230, 70, { fill: "#D85923", frames }),
    scene.button("replay", ctx.t({ "zh-CN":"重播", "zh-TW":"重播", en:"Replay" }),
      350, 355, 200, 52, { fill: "#FFFFFF", color: "#183E42", radius: 15 })
  ], { play: "take" + (ctx.state.take ?? 0) });
}`),
      p("`play` 不变时更新数据不会反复重播。改动 `85` 可改变下落高度，修改余弦函数里的 `10` 可改变振荡次数。尝试用自己的函数替换整条曲线。", "`play` 不變時，更新資料不會反覆重播。改動 `85` 可變更落下高度，調整餘弦函式裡的 `10` 可改變振盪次數。也可用自己的函式替換整條曲線。", "Keeping `play` unchanged prevents replay on data updates. Change `85` for a different drop height or `10` inside the cosine for more oscillation. You can replace the curve entirely."),
      links(method("lumina.define"), method("lumina.register"), method("lumina.on"), method("scene.sample")),
      topic("mount", "让库接收第一次事件", "讓函式庫接收第一次事件", "Handle the first event in a library"),
      p("只做计算的库用 `lumina.use` 按需加载。要监听入口或变化事件，在脚本顶层调用 `lumina.mount`。等到 `main` 才加载库，本次事件已经发完。", "單純計算的函式庫使用 `lumina.use` 按需載入。要監聽入口或變更事件，請在指令碼頂層呼叫 `lumina.mount`。等到 `main` 才載入函式庫，本次事件已分派完畢。", "Load calculation helpers on demand with `lumina.use`. For entry or change listeners, call `lumina.mount` at script top level. Loading a listener in `main` misses the current event."),
      p("接着用前面的资源包入口。把监听器移到下方库文件，删除 `main.js` 顶层的 `lumina.on`。在 `main` 内用下列任意一行读取状态。", "沿用前面的資源包入口。將監聽器移到下列函式庫檔案，移除 `main.js` 頂層的 `lumina.on`。在 `main` 內用下列任一行讀取狀態。", "Use the resource pack entry above. Move its listener to this library, removing the top-level `lumina.on` in `main.js`. Either expression below reads the active tool inside `main`."),
      code("lib/tools.js", `lumina.mount("garden.tools");
lumina.define("garden.tools", ctx => {
  lumina.on("entry", event => { ctx.state.tab = event.id });
  /** @param {string} id */
  const active = id => ctx.state.tab === id;
  lumina.register("garden.active", active);
  return { active };
});`),
      code("main.js · active", `lumina.use("garden.tools").active("packs")
lumina.call("garden.active", "packs")`),
      p("脚本顶层执行完后，宿主按首次请求顺序加载库，再分发事件。可先 `mount` 后 `define`。至少传一个键，去重后最多 128 个。工厂依赖用 `use`。在工厂、回调或 `main` 内调用 `mount` 会报 `invalid_registration`。", "指令碼頂層執行完後，宿主依首次要求的順序載入函式庫，再分派事件。可先 `mount` 後 `define`。至少傳一個鍵，去重後最多 128 個。工廠相依項用 `use`。在工廠、回呼或 `main` 內呼叫 `mount` 會回報 `invalid_registration`。", "After top-level declarations, libraries load in first-request order before event dispatch. `mount` may precede `define`. Pass at least one key, up to 128 distinct keys. Use `use` for dependencies. Calling `mount` in factories, callbacks or `main` raises `invalid_registration`."),
      p("需要补全提示时，在项目根目录的 `project.d.ts` 扩充两个全局接口。编辑器按名称推断参数与返回类型。这个文件只供开发使用，不放进 `lib/` 或发布包。", "需要自動完成提示時，在專案根目錄的 `project.d.ts` 擴充兩個全域介面。編輯器依名稱推斷參數與回傳型別。此檔案僅供開發使用，不放入 `lib/` 或發佈套件。", "For editor completion, augment the two global interfaces in `project.d.ts` at the project root. This supplies argument and return types by name. Keep this development file out of `lib/` and the package."),
      code("project.d.ts", `interface LuminaLibraries {
  "garden.tools": { active(id: string): boolean }
}
interface LuminaCommands {
  "garden.active": (id: string) => boolean
}`),
      links(["#layout/entries",t("资源包入口","資源包入口","Resource pack entry")],method("lumina.mount")),
      topic("reuse", "组合与分享", "組合與分享", "Combine and share"),
      p("库文件使用英文字母、数字、下划线和短横线命名，文件名主体最多 60 个字符。`lib/` 只含一层，最多 32 个 .js 文件，按文件名排序后与 `main.js` 合并。直接共享全局作用域，使用带前缀的库名避免冲突。", "程式庫檔名使用英文字母、數字、底線及連字號，主檔名最多 60 個字元。`lib/` 只有一層，最多 32 個 .js 檔，依檔名排序後與 `main.js` 合併。所有檔案共用全域範圍，可用前綴區分程式庫。", "Use up to 60 ASCII letters, digits, underscores or hyphens before .js. The CLI bundles up to 32 files from a flat `lib/` folder in filename order, followed by `main.js`. They share a global scope. Prefix library names to avoid collisions."),
      p("工厂函数必须同步返回对象，第一次 `lumina.use` 时初始化一次，下一次事件重新创建。库中可包含异步函数。每项扩展可注册 128 个库、128 个命令，每种事件最多 32 个处理函数。", "工廠函式必須同步回傳物件，第一次 `lumina.use` 時初始化一次，下一次事件重新建立。程式庫內可以包含非同步函式。每個擴充功能可註冊 128 個程式庫、128 個命令，每種事件最多 32 個處理函式。", "Factories must return synchronously. They initialize once on first `lumina.use` in each event and can expose async methods. Register up to 128 libraries, 128 commands and 32 listeners per event type."),
      p("把新的布局、动效算法或业务操作封装成自己的 API，随包放入 `lib/`。其他开发者复制库文件并保留许可后也能调用。库和主脚本共享权限，只对引入它的包可见，不能注册宿主指令、加载原生模块或使用 Node、DOM。", "將新的配置、動效演算法或業務操作封裝成自己的 API，隨套件放入 `lib/`。其他開發者複製程式庫檔案並保留授權後也可呼叫。程式庫與主指令碼共用權限，僅供引入它的套件使用，不能註冊宿主指令、載入原生模組或使用 Node、DOM。", "Package custom layout, animation or domain APIs in `lib/`. Other authors can reuse library files with their license. A library is local to the importing package and shares its permissions. It cannot add host commands, load native modules or use Node or the DOM."),
      links(src("workbench"), src("orbit"), src("horizon", "lib/spring.js"), limits)
    ].join("");
    case "connect": return [
      p("服务器大厅和伙伴大厅都用 `ui.scene` 绘制原生 Slint 界面。服务器大厅把游戏地址与公告网站分开，只查人数和延迟时可以不建网站。", "伺服器大廳和夥伴大廳都用 `ui.scene` 繪製原生 Slint 介面。伺服器大廳將遊戲位址與公告網站分開，只查人數與延遲時可以不建網站。", "Both lobbies use `ui.scene` for native Slint controls. The server lobby keeps the game address separate from the news site. Checking player counts and latency alone needs no website."),
      topic("status", "查询人数和延迟", "查詢人數與延遲", "Player count and latency"),
      code("Terminal", cli + "new my-server server"),
      p("`servers` 填写游戏地址，最多 16 项。Java 版状态查询默认端口 25565，直接连接指定地址，不查询 SRV 记录。特殊端口请写完整。延迟以毫秒表示，人数可能为空。游戏端口不响应时也可以显示网站公告。", "`servers` 填遊戲位址，最多 16 項。Java 版狀態查詢預設連接埠 25565，直接連線到指定位址，不查詢 SRV 記錄。特殊連接埠請寫完整。延遲以毫秒表示，人數可能為空。遊戲連接埠沒回應時也可以顯示網站公告。", "List up to 16 game addresses in `servers`. Java status pings use port 25565 by default and connect directly without SRV lookups. Specify non-default ports. Latency is in ms and player counts may be null. News can still work if ping fails."),
      code("lumina.json · server", JSON.stringify({api:1,id:"garden.server",name:"Garden",version:"1.0.0",author:"Garden team",permissions:["ui.scene","servers.status","network","game.join","clipboard.write"],servers:["play.example.com"],origins:["https://api.example.com"],refreshMs:60000}, null, 2)),
      p("桌面安装默认模板会显示离线海港，加入和复制不可用。编辑 `my-server/lumina.json`，在 `servers[0]` 填 Java 服务器地址，在 `origins[0]` 填公告网站来源。可只改一项，桌面版只访问已替换的地址。重新打包安装后点「刷新」。", "桌面版安裝預設範本會顯示離線海港，加入與複製無法使用。編輯 `my-server/lumina.json`，在 `servers[0]` 填入 Java 伺服器位址，在 `origins[0]` 填入公告網站來源。可以只改一項，桌面版只存取已替換的位址。重新封裝安裝後按「重新整理」。", "The default desktop package shows an offline harbour with joining and copying disabled. In `my-server/lumina.json`, set `servers[0]` to the Java address and `origins[0]` to the news origin. You can configure either one independently. Repack, reinstall and click Refresh."),
      p("先显示清单中的加入地址，玩家点击后调用 `ctx.game.join`。游戏版本与模组仍须匹配。界面见 `lib/harbour.js`，背景在 `assets/island.png`。", "先顯示資訊清單中的連線位址，玩家點選後呼叫 `ctx.game.join`。遊戲版本與模組仍須相符。介面見 `lib/harbour.js`，背景在 `assets/island.png`。", "Display the declared server address before calling `ctx.game.join` on click. Check game version and mods. See `lib/harbour.js` for the interface and `assets/island.png` for the background."),
      links(method("ctx.servers.status"), method("ctx.game.join"), src("server")),
      topic("news", "接入自己的信息接口", "接上自訂資訊介面", "Bring your own endpoint"),
      p("示例从第一个来源读取 `GET /news`。在你的网站上返回下面这样的 UTF-8 JSON。其他格式可在 `main.js` 的 `readNews` 里转换。请验证每个字段，限制长度。清单只写来源，不写路径或末尾斜线。", "範例從第一個來源讀取 `GET /news`。請在網站回傳以下格式的 UTF-8 JSON。其他格式可在 `main.js` 的 `readNews` 內轉換。請驗證各欄位並限制長度。資訊清單只填來源，不含路徑或結尾斜線。", "The example reads `GET /news` from the first origin. Serve UTF-8 JSON like this. Adapt `readNews` in `main.js` to parse your schema. Validate and bound every field. Declare the origin without a path or trailing slash."),
      code("GET /news", JSON.stringify({title:{"zh-CN":"海港周末","zh-TW":"海港週末",en:"Harbour weekend"}, body:"Meet at the docks.", events:[{title:"Boat race",time:"Sat 14:00 UTC"}]}, null, 2)),
      p("`ctx.net.get` 和 `ctx.net.post` 仅处理 JSON。支持最多 8 个指定公网 HTTPS 来源，不跟随重定向。局域网、本机地址、嵌入凭据、任意请求头与 CurseForge 服务域名不开放。", "`ctx.net.get` 與 `ctx.net.post` 僅處理 JSON。支援最多 8 個指定的公網 HTTPS 來源，不跟隨重新導向。區域網路、本機位址、內嵌憑證、任意標頭與 CurseForge 服務網域不開放。", "`ctx.net.get` and `ctx.net.post` exchange JSON with up to eight explicitly declared public HTTPS origins. Redirects, private or local addresses, embedded credentials, arbitrary headers and CurseForge domains are unavailable."),
      links(method("ctx.net.get"), method("ctx.net.post"), limits),
      topic("chat", "让两位玩家聊天与邀请联机", "讓兩位玩家聊天與邀請連線", "Chat and invite a second player"),
      p("用 `social` 模板创建客户端。浏览器预览里输入 `Drift`，在「好友」打开 Pip 的私信，试点「加入」。预览窗口各自独立。把默认模板安装到桌面版后，点「离线体验」就能练习收发消息和邀请，不会连接真实玩家或启动游戏。", "用 `social` 範本建立用戶端。在瀏覽器預覽輸入 `Drift`，到「好友」開啟 Pip 的私訊，試按「加入」。預覽視窗彼此獨立。將預設範本安裝到桌面版後，按「離線體驗」就能練習收發訊息和邀請，不會連上真實玩家或啟動遊戲。", "Create the client from `social`. In browser preview, enter `Drift`, open Pip’s conversation in Friends and try Join. Preview windows are isolated. Install the default desktop template and choose Try offline to practice messages and invitations without contacting players or starting a game."),
      code("Terminal", cli + "new my-lounge social\n" + cli + "preview my-lounge"),
      p("两人联机前，按部署指南运行 `social-service`，在同一主机用 HTTPS 反向代理转发 `/v1/*`。把 `my-lounge/lumina.json` 的 `origins[0]` 改为聊天服务来源，`servers[0]` 改为服务端允许的游戏地址，端口也须一致。两项都要替换，保留 `ui.scene`、`network` 和 `game.join`。重新打包并安装到两台启动器。", "兩人連線前，依部署指南執行 `social-service`，在同一主機用 HTTPS 反向代理轉送 `/v1/*`。將 `my-lounge/lumina.json` 的 `origins[0]` 改為聊天服務來源，`servers[0]` 改為伺服器允許的遊戲位址，連接埠也須一致。兩項都要替換，保留 `ui.scene`、`network` 與 `game.join`。重新封裝並安裝到兩台啟動器。", "For two players, deploy `social-service` and proxy `/v1/*` over HTTPS on the same host. Update both entries in `my-lounge/lumina.json`. Use the chat origin for `origins[0]` and the exact approved game address, including any port, for `servers[0]`. Keep `ui.scene`, `network` and `game.join`. Repack and install on both launchers."),
      p("两人用不同昵称进入。一人在「找伙伴」申请，另一人在「好友」同意。打开私信，点「邀请联机」。接收方点「加入」后核对实例和地址。每个会话保留最近 24 条消息，退出、过期或重启服务会清除访客数据。", "兩人用不同暱稱進入。一人在「找夥伴」送出申請，另一人在「好友」同意。開啟私訊，按「邀請連線」。接收方按「加入」後核對實例與位址。每段對話保留最近 24 則訊息，退出、過期或重新啟動服務會清除訪客資料。", "Choose different names. Send a request from Players and accept it under Friends. Open the conversation and choose Invite to play. The recipient chooses Join and verifies the instance and address. Each conversation keeps the last 24 messages. Guest data clears on sign-out, expiry or restart."),
      note("访客昵称不能证明 Minecraft 身份。服务运营者可以看到消息。示例没有全网账号、穿透联机或长期保存。开放给公众前需要身份验证、举报审核、隐私说明和滥用防护。", "訪客暱稱無法證明 Minecraft 身分。服務營運者能看到訊息。範例沒有全域帳號、網路穿透或長期儲存。公開前需要身分驗證、檢舉審核、隱私說明及濫用防護。", "Guest names do not verify Minecraft identities. Operators can read messages. This example has no universal accounts, NAT traversal or persistent database. Add authentication, reporting, moderation, privacy notices and abuse protections before public use."),
      links([repo + "/tree/main/api/examples/social-service", t("部署指南","部署指南","Deployment guide")], src("social"), ["#ref/social", title("social")])
    ].join("");

    case "permissions": return [
      p("在 `lumina.json` 的 `permissions` 数组中逐项列出所需能力，未声明的能力默认不可用。简单的原生工具可以用空数组。可用 `ctx.has` 在缺少可选权限时收起功能。", "在 `lumina.json` 的 `permissions` 陣列逐一列出需要的能力，未宣告者預設不可用。簡單的原生工具可用空陣列。可用 `ctx.has` 在缺少選用權限時隱藏功能。", "Declare each required capability in the `permissions` array of `lumina.json`. Undeclared features are unavailable. Simple native tools can use an empty array. Hide optional features with `ctx.has`."),
      table([t("权限","權限","Permission"),t("允许的范围","允許的範圍","Scope")], Object.entries(permissions).map(([key, words]) => [key, t(...words)])),
      topic("boundaries", "核心边界", "核心界線", "What stays private"),
      p("权限是整个扩展包共用的。授权联网前，检查扩展还能读取哪些数据、将数据发往哪里。绝不要在社区扩展里输入 Microsoft 密码、令牌或 API 密钥。", "整個擴充套件共用權限。授權連線前，請查看還能讀取哪些資料、將資料傳送到哪裡。請勿在社群擴充功能中輸入 Microsoft 密碼、權杖或 API 金鑰。", "Permissions apply to the entire package. Before enabling network access, check which data it could send and to whom. Never enter Microsoft passwords, tokens or API keys in a community extension."),
      p("API 1 不提供账户凭据、官方服务密钥、系统命令、任意文件路径、原生插件加载或直接写入存档。打开账号管理等页面并不会把页面内容交给脚本。", "API 1 不提供帳號憑證、官方服務金鑰、系統命令、任意檔案路徑、原生套件載入或直接寫入存檔。開啟帳號管理等頁面並不會將內容交給指令碼。", "API 1 exposes no account credentials, official keys, shell commands, arbitrary filesystem paths, native module loading or direct save writes. Navigating to account management does not give scripts its contents."),
      links(method("ctx.has"), edit, limits, install)
    ].join("");
    case "budgets": return [
      p("优先让界面在没有输入时停下来。开发者可以决定是否启用轮询、用哪种渲染方式、一次处理多少数据。任意第三方代码都无法保证零开销。", "優先讓介面在沒有輸入時停下來。開發者可以決定是否啟用輪詢、採用哪種繪製方式、一次處理多少資料。任意第三方程式碼都無法保證零負擔。", "Design for rest. You control polling, rendering choices and the amount of data processed. Arbitrary third-party code has no zero-cost guarantee."),
      topic("idle", "减少常驻开销", "減少常駐負擔", "Reduce idle work"),
      p("默认不设置 `refreshMs`。网络数据按需加载。只在数据失效时刷新，避免在窗口调整、输入时重复请求。只把需要再次显示的字段放进 `ctx.state`。", "預設不要設定 `refreshMs`。按需載入網路資料，資料失效時再更新，避免在視窗調整或輸入時重複請求。只將需要再次顯示的欄位放入 `ctx.state`。", "Omit `refreshMs` by default. Fetch on demand. Refresh stale data and avoid refetching on resize or input events. Keep only the fields you plan to display in `ctx.state`."),
      p("纯主题不启动脚本。带脚本的扩展每次事件使用独立的短时脚本进程。普通原生页面和原生图层不启动 WebView2。网页布局更自由，也需要额外内存和子进程。尊重 `ctx.motion.reduced`，避免无限动画、反复重建大图层和高频阴影。", "純佈景主題不執行指令碼。有指令碼的擴充功能每次事件使用獨立的短期指令碼程序。一般原生頁面與原生圖層不會啟動 WebView2。網頁配置更自由，也需要額外記憶體與子程序。請遵守 `ctx.motion.reduced`，避免無限動畫、反覆重建大型圖層及頻繁重繪陰影。", "Pure themes run no scripts. Scripted extensions use a short-lived process per event. Native pages and scenes do not start WebView2. HTML layouts allow more styling and use extra memory and processes. Respect `ctx.motion.reduced`. Avoid infinite animations, rebuilding large layers and continuously repainting shadows."),
      topic("limits", "桌面 API 1 资源上限", "桌面 API 1 資源上限", "Desktop API 1 limits"),
      table([t("对象","項目","Resource"), t("上限","上限","Limit")], [
        pair(t("包","套件","Package"), "扣除 wallpaper 与 assets 的 Base64 内容后共 512 KiB。脚本合计 256 KiB，style.css 96 KiB。最多安装 32 个包。", "扣除 wallpaper 與 assets 的 Base64 內容後共 512 KiB。指令碼合計 256 KiB，style.css 96 KiB。最多安裝 32 個套件。", "512 KiB excluding wallpaper and asset Base64 payloads. 256 KiB combined scripts and 96 KiB style.css. Up to 32 installed packages."),
        pair("wallpaper.png", "1 张 PNG，文件 ≤ 4 MiB，每边 ≤ 4096，共 ≤ 8,388,608 像素。与 assets/ 分开计算。", "1 張 PNG，檔案 ≤ 4 MiB，每邊 ≤ 4096，共 ≤ 8,388,608 像素。與 assets/ 分開計算。", "One PNG up to 4 MiB, 4096 per side and 8,388,608 pixels. Separate from assets/."),
        pair("scene.popover", "每页最多 12 个面板，每个 1–32 个子层。", "每頁最多 12 個面板，每個 1–32 個子層。", "Up to 12 panels per scene with 1–32 children each."),
        pair("scene.account · scene.part · scene.rail", "合计最多 32 层，含最多一个实例栏。材质另计入 backdrop 配额。", "合計最多 32 層，含最多一個實例列。材質另計入 backdrop 配額。", "32 combined per scene, including at most one rail. Materials also count toward backdrop limits."),
        pair("backdrop", "每个场景最多 24 层，计入图层总数。", "每個場景最多 24 層，計入圖層總數。", "Up to 24 layers per scene within the overall layer budget."),
        pair(t("事件","事件","Event"), "脚本堆 24 MiB，脚本执行约 400 毫秒，另计接口等待。单次事件连等待最多 18 秒，输出 512 KiB。", "指令碼記憶體堆 24 MiB，指令碼執行約 400 毫秒，另計介面等待。單次事件含等待最多 18 秒，輸出 512 KiB。", "24 MiB script heap. About 400 ms of execution excluding host waits. 18 s overall including waits, 512 KiB output."),
        pair("state / storage / form", "各 64 KiB，按序列化后的 UTF-8 字节计算。", "各 64 KiB，按序列化後的 UTF-8 位元組計算。", "64 KiB each, measured as serialized UTF-8 bytes."),
        pair("ui.scene", "画布 320–1920 × 200–1200。最多 192 层，每层 64 个关键帧，合计 768 个。时间 0–10000 毫秒。", "畫布 320–1920 × 200–1200。最多 192 層，每層 64 個關鍵影格，合計 768 個。時間 0–10000 毫秒。", "Canvas 320–1920 × 200–1200. Up to 192 layers, 64 frames each and 768 frames total. Timestamps 0–10000 ms."),
        pair("scene.path", "每个路径 192 条指令，整页最多 2048 条。原生整页最多 64 个输入框。", "每條路徑最多 192 個指令，整頁最多 2048 個。原生整頁最多 64 個輸入框。", "Up to 192 commands per path, 2048 per scene. Up to 64 text inputs in a scene."),
        pair("scene.scroll", "每页 8 个滚动区，每区 1–128 个子层。内容最大 8192 × 16384，容器和子层都计入整页限额。", "每頁 8 個捲動區，每區 1–128 個子層。內容最大 8192 × 16384，容器與子層皆計入整頁上限。", "Up to 8 regions with 1–128 children each. Content up to 8192 × 16384. Both anchors and children count toward the scene limit."),
        pair("scene.collection", "每个列表 1–2048 行，每页 8 个列表、4096 行。", "每個清單 1–2048 列，每頁 8 個清單、4096 列。", "1–2048 rows per list. Up to 8 lists and 4096 rows per scene."),
        pair("assets/", "最多 32 张 PNG，单张不超过 1920 × 1200。总计 4,194,304 像素，Base64 共 2,097,152 字符。", "最多 32 張 PNG，單張不超過 1920 × 1200。共 4,194,304 像素，Base64 共 2,097,152 字元。", "Up to 32 PNGs, at most 1920 × 1200 each. Combined limits of 4,194,304 pixels and 2,097,152 Base64 characters."),
        pair("ui.webview2", "HTML 128 KiB，动态样式 96 KiB，64 个输入、256 个动作 ID。", "HTML 128 KiB，動態樣式 96 KiB，64 個輸入、256 個動作 ID。", "128 KiB HTML, 96 KiB dynamic CSS, 64 inputs and 256 action IDs."),
        pair("HTTPS", "URL 2048 字节，POST 32 KiB，响应 256 KiB，超时 8 秒。游戏状态查询超时 5 秒。", "URL 2048 位元組，POST 32 KiB，回應 256 KiB，逾時 8 秒。遊戲狀態查詢逾時 5 秒。", "2048-byte URL, 32 KiB POST, 256 KiB response, 8 s timeout. Game status pings have a 5 s timeout."),
        pair(t("宿主请求","主機請求","Host requests"), "每事件异步请求合计 12 次，其中 net.get、net.post、servers.status 合计最多 4 次。单次消息 48 KiB，联网并发共 4 个。", "每事件非同步要求合計 12 次，其中 net.get、net.post、servers.status 合計最多 4 次。單次訊息 48 KiB，連線並行共 4 個。", "12 async calls per event, with at most 4 combined net.get, net.post and servers.status calls. 48 KiB per request message. Four shared network slots.")
      ]),
      topic("quotas", "网络请求速率", "網路請求速率", "Network rate limits"),
      p("下列滚动时间窗在同一个启动器进程内同时生效。命中缓存和合并等待仍占用每事件 12 次请求的名额，不占联网额度。", "下列滑動時間窗在同一個啟動器程序內同時生效。命中快取與合併等待仍計入每事件 12 次要求，不計入連線額度。", "All applicable rolling limits below apply in one launcher process. Cache hits and coalesced waits count toward 12 calls per event without consuming network quota."),
      table([t("范围","範圍","Scope"),t("每秒","每秒","Per second"),t("每分钟","每分鐘","Per minute")],[
        [t("单个扩展","單一擴充功能","One extension"), "6","36"],
        [t("同一主机","同一主機","One host"), "8","60"],
        [t("所有扩展","所有擴充功能","All extensions"), "12","120"],
        [t("每个来源 · ","每個來源 · ","Per provider · ") + t("单个扩展","單一擴充功能","per extension"),"—","12"],
        [t("每个来源 · ","每個來源 · ","Per provider · ") + t("合计","合計","total"),"—","30"]
      ]),
      p("Minecraft、Fabric、Quilt、Forge、NeoForge、Modrinth、CurseForge 各自独立计量，并受通用联网额度限制。扩展只能查询已启用来源，不能读取或提供官方密钥。", "Minecraft、Fabric、Quilt、Forge、NeoForge、Modrinth、CurseForge 各自獨立計量，並受一般連線額度限制。擴充功能僅能查詢已啟用來源，不可讀取或提供官方金鑰。", "Minecraft, Fabric, Quilt, Forge, NeoForge, Modrinth and CurseForge each have a separate provider budget alongside the general network limits. Extensions can query enabled providers without reading or supplying credentials."),
      p("实际联网、打开来源详情和直连 api.modrinth.com 均计入相应来源的额度。同一来源返回 429 后，所有扩展共享冷却，默认 60 秒。Retry-After 支持秒数与 HTTP 日期，限制在 1–300 秒。不影响启动器自身与其他来源。", "實際連線、開啟來源詳細資料及直連 api.modrinth.com 均計入對應來源的額度。同一來源傳回 429 後，所有擴充功能共用冷卻，預設 60 秒。Retry-After 支援秒數及 HTTP 日期，限制在 1–300 秒。不影響啟動器本身與其他來源。", "Provider traffic, details requests and direct calls to api.modrinth.com count toward the corresponding provider budget. A 429 cools down that provider for all extensions. Retry-After accepts seconds or an HTTP date, clamped to 1–300 seconds with a 60-second default. Other providers and the launcher’s own requests remain independent."),
      topic("measure", "自己测一次", "自己測量一次", "Measure your own extension"),
      p("固定设备、版本、实例和窗口尺寸。分别记录未安装、停用、首次打开和再次打开。等待动画结束后观察一段时间的 CPU 累计值，并把子进程计入内存。预览事件耗时只反映模拟环境。", "固定裝置、版本、實例及視窗尺寸。分別記錄未安裝、停用、首次開啟和再次開啟。等動畫結束後觀察一段時間的 CPU 累計值，並將子程序納入記憶體用量。預覽事件耗時只代表模擬環境。", "Hold device, build, instances and window size constant. Compare absent, disabled, first open and subsequent opens. Let motion finish, measure CPU time over an interval and include child processes in memory. Preview timings describe the simulator only."),
      links(["#layout", title("layout")], method("ctx.catalog.search"), errors)
    ].join("");

    case "errors": return [
      p("先在终端运行检查，记下出错的文件、行号或错误码。打开预览的「事件」查看最近的交互。如果仅在启动器中失败，检查权限、目标地址、资源上限和桌面版本。", "先在終端機執行檢查，記下檔案、行號或錯誤碼。開啟預覽的「事件」查看最近的互動。若只在啟動器中失敗，請檢查權限、目標位址、資源上限及桌面版本。", "Run the check command and note the file, line or error code. Open Events in preview to inspect recent interactions. For desktop-only failures, check permissions, endpoints, limits and launcher compatibility."),
      code("Terminal", cli + "check my-tool\n" + cli + "preview my-tool"),
      table([t("错误码","錯誤碼","Code"),t("处理方法","處理方法","How to respond")], [
        ...remedies(t)
      ]),
      links(starter, install, perms, limits, methods)
    ].join("");
    default: return "";
  }
}

export function remedies(t) {
  const pair = (codes, ...words) => [codes, t(...words)];
  return [
    pair("unsupported_api", "确认启动器明确支持 `api: 1`。", "確認啟動器明確支援 `api: 1`。", "Check that the launcher explicitly supports `api: 1`."),
    pair("invalid_file / invalid_manifest", "用 pack 重新打包。不要选择源清单或官方 .lumina 文件。", "用 pack 重新封裝。請勿選取來源資訊清單或官方 .lumina 檔。", "Run pack and select its output. A source manifest or official .lumina package will fail."),
    pair("syntax_error / script_error", "检查合并顺序、函数名与不受支持的浏览器或 Node 全局变量。", "檢查合併順序、函式名稱與不支援的瀏覽器或 Node 全域變數。", "Check load order, function names and references to browser or Node globals."),
    pair("invalid_registration / missing_library / circular_library", "核对 lib/ 文件名、注册键和循环依赖。", "檢查 lib/ 檔名、註冊鍵與循環相依。", "Review library filenames, registry keys and cycles."),
    pair("invalid_view / invalid_id / duplicate_id", "返回一个合法页面。控件标识从英文字母开始，长度 1–64。检查重名、尺寸和层数。", "回傳有效頁面。控制項識別碼以英文字母開頭，長度 1–64。檢查重名、尺寸及層數。", "Return one valid view. Use control IDs of 1–64 characters starting with an ASCII letter. Check duplicates, sizes and layer count."),
    pair("invalid_argument / invalid_state", "检查参数和 JSON 对象。避免循环引用、函数和大整数。", "檢查參數與 JSON 物件。避免循環參照、函式及大整數。", "Check arguments and JSON objects. Avoid cycles, functions and BigInt."),
    pair("permission_denied / invalid_permissions", "核对清单及配套字段。修改后重新打包安装。", "檢查資訊清單與相關欄位。修改後重新封裝安裝。", "Check the manifest and paired fields. Repack and reinstall after changes."),
    pair("gesture_required / effect_limit", "把操作放在玩家触发的 action 里，每次只发起一个主要动作。", "將操作放在玩家觸發的 action 中，每次只送出一個主要動作。", "Use a player action. Request at most one primary effect."),
    pair("already_installed", "文件已安装。刷新状态，不自动覆盖或重试。", "檔案已安裝。更新狀態，不要自動覆寫或重試。", "The file is already installed. Refresh its status without overwriting or retrying."),
    pair("instance_busy", "等待实例退出或相关任务结束。再核对状态并让玩家重新点击。", "等待實例結束執行或相關工作完成，再核對狀態並請玩家重新點選。", "Wait for the game or task to finish. Check the instance again before a new click."),
    pair("incompatible_version", "核对来源、项目、文件、资源类型与实例的游戏和加载器版本。重新选择匹配文件。", "核對來源、專案、檔案、資源類型與實例的遊戲及載入器版本。重新選擇符合的檔案。", "Recheck the provider, project, file, type, game and loader. Choose a compatible release."),
    pair("source_unavailable", "重读 ctx.catalog.sources()。让玩家重新选择，不能静默改用其他来源。", "重新讀取 ctx.catalog.sources()。請玩家重新選擇，不可自動改用其他來源。", "Refresh ctx.catalog.sources() and let the player choose an available provider. Do not substitute another source."),
    pair("no_instance", "先选实例，允许空列表。", "先選取實例，處理空清單。", "Select an instance first. Handle an empty list."),
    pair("origin_denied / server_denied / address_denied", "使用清单中的公网目标。检查端口、域名大小写和 DNS。", "使用資訊清單內的公網目標。檢查連接埠、網域大小寫及 DNS。", "Use a declared public endpoint. Check the port, domain case and DNS."),
    pair("request_limit / rate_limited", "缓存、合并请求。暂停自动刷新，稍后手动重试。不要自动重发聊天内容。", "快取並合併請求。暫停自動更新，稍後手動重試。請勿自動重送聊天內容。", "Cache and combine requests. Pause polling and retry later. Never auto-resend chat messages."),
    pair("timeout / network_error / http_error / invalid_response", "检查服务是否可达、状态码和 JSON 格式。后续界面要能离线显示。", "檢查服務能否連線、狀態碼及 JSON 格式。後續介面應能離線顯示。", "Check connectivity, HTTP status and JSON format. Keep a usable offline view."),
    pair("script_timeout / quota_exceeded / too_large", "减少循环、状态数据与图层，先分页再生成界面。", "減少迴圈、狀態資料與圖層，先分頁再產生介面。", "Reduce loops, state and layers. Paginate before rendering."),
    pair("missing_asset / invalid_asset", "核对 assets/ 中的文件名，确认 PNG 能完整打开。", "核對 assets/ 中的檔名，確認 PNG 能完整開啟。", "Check the filename in assets/ and open the PNG to verify it decodes."),
    pair("renderer_unavailable", "检查 WebView2 是否可用，或在管理器中停用需要它的扩展。", "檢查 WebView2 是否可用，或在管理員停用需要它的擴充功能。", "Check WebView2 availability or disable the extension that uses it."),
    pair("session_expired", "清除会话中的访客令牌，再主动登录访客服务。", "清除工作階段的訪客權杖，再主動登入訪客服務。", "Clear the guest session token and sign in to the guest service again."),
    pair("changed_package / install_limit", "重新打开扩展管理器核实来源，检查是否达到 32 个包。", "重新開啟擴充管理員確認來源，檢查是否達到 32 個套件。", "Reopen the manager, verify the package and check the 32-package cap."),
    pair("unknown_route / unknown_command", "检查路由或命令是否已在当前事件中注册。", "檢查路由或指令是否已在本次事件註冊。", "Check that the route or command is registered for this event."),
    pair("read_error / not_found", "刷新列表，用返回的标识重试。目标可能已移除。", "重新載入清單，改用回傳的識別碼。目標可能已移除。", "Refresh the list and use a returned ID. The target may have been removed."),
    pair("install_failed / export_failed", "核对整合包状态、目标实例和导出选择。读取最新预览或清单后再重试。", "檢查整合包狀態、目標實例與匯出選擇。讀取最新預覽或清單後再試。", "Check the pack, target instance and export selection. Refresh the preview or checklist before retrying."),
    pair("invalid_url / invalid_server", "检查 HTTPS 来源或游戏服务器地址，去掉用户名、密码和多余路径。", "檢查 HTTPS 來源或遊戲伺服器位址，移除使用者名稱、密碼與多餘路徑。", "Check the HTTPS origin or game server address. Remove credentials and extra paths."),
    pair("invalid_request / invalid_channel / invalid_message", "核对服务请求格式、频道和消息长度。不要发送空消息。", "核對服務請求格式、頻道和訊息長度。請勿傳送空訊息。", "Check the service payload, channel and message length. Do not send blank messages."),
    pair("invalid_name / name_taken", "按服务规则修改访客名，重名时提示换名。", "依服務規則修改訪客名稱，重名時提示更名。", "Check the service’s name rules. Ask for another guest name if it is taken."),
    pair("unavailable", "本地版本资料不足时保留普通启动。社交功能请等对方上线。", "本機版本資料不足時請保留一般啟動。社交功能請等對方上線。", "Use regular launch when local game metadata is missing. For social actions, check the recipient is online."),
    pair("mod_pinned", "更新或换版前，先单独请求解锁当前版本。", "更新或換版前，先單獨要求解除目前版本鎖定。", "Request a separate unpin before updating or switching versions."),
    pair("no_update", "当前没有可执行的更新计划，刷新模组资料或让玩家选版。", "目前沒有可執行的更新計畫，更新模組資料或讓玩家選版。", "No verified update plan. Refresh local details or offer a release picker."),
    pair("not_friends", "刷新成员与好友列表，确认对方在线且已同意邀请。", "重新整理成員與好友清單，確認對方在線上且已同意邀請。", "Refresh members and friends. Check the other player is online and accepted the request."),
    pair("full", "服务已满。保留草稿，提示稍后手动重试。", "服務已滿。保留草稿，提示稍後手動重試。", "The service is full. Keep the draft and offer a manual retry later."),
    pair("RangeError", "检查数值范围、数组长度和采样点数量。", "檢查數值範圍、陣列長度及取樣點數。", "Check numeric ranges, array lengths and sample counts."),
    pair("TypeError", "核对参数类型、对象字段和回调返回值。", "核對參數型別、物件欄位和回呼回傳值。", "Check argument types, object fields and callback return values.")
  ];
}

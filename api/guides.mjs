// The language triple for every section is Simplified Chinese, Traditional Chinese, English.
export const titles = {
  home: ["开发者百科", "開發者百科", "Overview"],
  start: ["第一个扩展", "第一個擴充功能", "Quick start"],
  examples: ["示例库", "範例庫", "Examples"],
  assistant: ["借助 AI 开发", "用 AI 協助開發", "Build with AI"],
  manifest: ["清单生成器", "資訊清單產生器", "Manifest builder"],
  install: ["安装与恢复", "安裝與還原", "Install & recover"],
  project: ["项目与清单", "專案與資訊清單", "Project & manifest"],
  launcher: ["调用启动器功能", "呼叫啟動器功能", "Launcher recipes"],
  testing: ["调试与打包", "偵錯與封裝", "Test & package"],
  lifecycle: ["事件与数据", "事件與資料", "Events & data"],
  layout: ["重做主界面", "重做主介面", "Redesign the UI"],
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
  "ui.scene": ["绘制原生整页图层，可由玩家设为主界面。", "繪製原生整頁圖層，玩家可設為主介面。", "Draw native layers across the window. The player can set this as the home screen."],
  "ui.webview2": ["可选。允许第三方扩展使用 WebView2 网页进程，需要 style.css 和额外内存。", "選用。允許第三方擴充功能使用 WebView2 網頁程序，需要 style.css 和額外記憶體。", "Optional. Allow third parties to use WebView2 processes. Requires style.css and extra memory."],
  appearance: ["提供可选的原生外观，须同时声明 appearance 对象。", "提供可選的原生外觀，須同時宣告 appearance 物件。", "Offer optional native styling. Also declare the appearance object."],
  "instances.read": ["读取实例名称、ID、版本、加载器与运行状态。", "讀取實例名稱、ID、版本、載入器與執行狀態。", "List instance names, IDs, versions, loaders and running state."],
  "instances.select": ["切换当前实例，通常也需要 instances.read。", "切換目前的實例，通常也需要 instances.read。", "Select an instance. Usually paired with instances.read."],
  "game.launch": ["请求启动当前实例。玩家仍须确认。", "要求啟動目前的實例，仍須玩家確認。", "Ask to launch the selected instance after player confirmation."],
  "game.join": ["请求启动并加入 servers 中的地址，须确认。", "要求啟動並加入 servers 中的位址，須確認。", "Ask to launch and join a declared server, with confirmation."],
  "servers.status": ["读取 servers 列出的 Java 版服务器状态。", "讀取 servers 列出的 Java 版伺服器狀態。", "Ping Java Edition addresses declared in servers."],
  network: ["向 origins 中的网站收发 JSON，可能发送输入和已授权的数据。", "向 origins 中的網站收發 JSON，可能傳送輸入和已授權的資料。", "Exchange JSON with declared origins. This can send typed text and other authorized data."],
  "catalog.read": ["查询 Modrinth 项目及文件元数据，打开项目。", "查詢 Modrinth 專案與檔案資訊，開啟專案。", "Read Modrinth metadata and open project pages."],
  "content.read": ["列出当前实例中指定类型的文件名、大小和启用状态。", "列出目前實例中指定類型的檔名、大小和啟用狀態。", "List content names, sizes and enabled state in the selected instance."],
  "blueprints.read": ["读取从蓝图材料页交给本次会话的清单。", "讀取從藍圖材料頁交給本次工作階段的清單。", "Read the material list shared from the blueprint materials view."],
  "tasks.read": ["查看任务进度、速度和状态。", "檢視工作進度、速度和狀態。", "Read task progress, speed and status."],
  "tasks.cancel": ["请求取消运行中的任务。", "要求取消執行中的工作。", "Request cancellation of a running task."],
  "settings.read": ["读取主题、语言和窗口偏好。", "讀取佈景主題、語言與視窗偏好。", "Read theme, language and window preferences."],
  "settings.write": ["请求更改受支持的单项偏好，须确认。", "要求變更支援的單一偏好，須確認。", "Request a single supported preference change, with confirmation."],
  "clipboard.write": ["复制文本，不能读取剪贴板。", "複製文字，無法讀取剪貼簿。", "Copy text. Clipboard reads are unavailable."],
  "files.export": ["由玩家选择保存位置，导出一份文本文件。", "由玩家選擇儲存位置，匯出一份文字檔。", "Export text to a location selected by the player."]
};

export function chapter(name, { t, h, p, note, code, table, links, title, repo }) {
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
      note("桌面接口处于开发预览。看到启动器「+」内的「社区扩展」再安装。只有官方扩展入口的旧版本无法加载社区包。", "桌面介面仍在開發預覽階段。請確認啟動器「+」內有「社群擴充功能」再安裝。僅有官方擴充入口的舊版無法載入社群套件。", "Desktop support is in developer preview. Look for Community extensions under +. Older builds that only accept official packages cannot load community packages."),
      topic("trust", "安装之前", "安裝之前", "Before installing"),
      p("只安装来自可信作者的 `*.lumina.json`。包内名称、作者、联系地址和许可由作者填写。指纹可以识别内容变化，不能证明作者身份。公开的 `lumina.json` 只是项目清单。", "只安裝可信作者提供的 `*.lumina.json`。套件名稱、作者、聯絡方式和授權由作者填寫。指紋能辨識內容變化，無法證明作者身分。公開的 `lumina.json` 只是專案資訊清單。", "Only install `*.lumina.json` from sources you trust. Name, author, contact and license are self-declared. A fingerprint detects changes but cannot verify identity. The source `lumina.json` is only a project manifest."),
      topic("enable", "安装、打开与设为首页", "安裝、開啟與設為首頁", "Install, open and set as home"),
      p("打开「+」→「社区扩展」→「安装社区扩展」，选择打包文件，也可以在「+」页拖入。核对作者、版本、权限、网络来源和服务器地址，再选择「安装并启用」。", "開啟「+」→「社群擴充功能」→「安裝社群擴充功能」，選取封裝檔，也能拖放到「+」頁。確認作者、版本、權限、網路來源及伺服器位址，再選擇「安裝並啟用」。", "Go to + → Community extensions → Install community extension. Choose the package or drop it on the + page. Review the author, version, permissions, origins and servers, then choose Install and enable."),
      p("从顶部导航或管理页打开。原生图层和网页布局可在管理页选择「设为主界面」。只想调整现有启动器时，对外观扩展点「应用外观」。启动、登录和权限确认仍由启动器处理。", "從頂端導覽或管理頁開啟。原生圖層和網頁配置可在管理頁選擇「設為主介面」。若只想調整現有啟動器，可對外觀擴充功能按「套用外觀」。啟動、登入與權限確認仍由啟動器處理。", "Open it from the top navigation or manager. Set a scene or HTML layout as the home screen from the manager. Choose Apply appearance to restyle the built-in UI. Lumina retains control of launching, sign-in and approvals."),
      topic("restore", "退出与故障恢复", "離開與故障還原", "Exit and recovery"),
      p("在「管理」里点「还原首页」可保留配色，「还原外观」只撤销主题。整页顶栏的「还原首页和外观」同时重置两项，即使它们来自不同扩展。", "在「管理」按「還原首頁」可保留配色，「還原外觀」只取消佈景。整頁頂端的「還原首頁和外觀」會重設兩項，即使它們來自不同的擴充功能。", "In Manage, Reset home keeps your theme and Reset style keeps your home screen. The top bar’s Reset home & style clears both, even if different extensions set them."),
      p("若无法正常进入，完全退出 Lumina。在程序所在文件夹的 PowerShell 中执行以下命令，再去管理页停用出问题的包。", "若無法正常進入，完全結束 Lumina。在程式所在資料夾的 PowerShell 執行以下指令，再到管理頁停用問題套件。", "If you cannot reach the manager, fully quit Lumina. Open PowerShell in its installation folder, run the command below and disable the problem package."),
      code("PowerShell", ".\\Lumina.exe --native-ui"),
      table([t("操作","操作","Action"),t("保存的数据","儲存的資料","Data retention")], [
        pair(t("停用","停用","Disable"), "保留扩展数据，撤销该包的主界面和外观。", "保留擴充功能資料，取消該套件的主介面和外觀。", "Keeps local data. Clears this package’s home screen and appearance."),
        pair(t("更新","更新","Update"), "用同一 ID 重新安装。相同内容保留数据。内容变更时需重新确认，清空该扩展的数据并撤销它设置的首页和外观。先导出重要内容。", "以相同 ID 重裝。內容相同會保留資料。內容變更時須重新確認、清空此套件的資料，並取消它設定的首頁及外觀。請先匯出重要資料。", "Reinstall with the same ID. An identical package keeps its data. Approving a changed package clears its data and removes its home screen and style. Export anything important first."),
        pair(t("卸载","解除安裝","Uninstall"), "移除包、本地存储和已应用的外观。不会删除游戏实例或远程服务中的资料。", "移除套件、本機儲存空間和已套用的外觀。遊戲實例及遠端服務中的資料會保留。", "Removes the package, its local store and its appearance. Game instances and remote service data remain.")
      ]),
      topic("damaged", "安装记录损坏时", "安裝紀錄損壞時", "Damaged installation records"),
      p("如果管理器提示跳过损坏的扩展，重新选择可信来源的同 ID 安装包。可读取但无法验证的记录会出现「备份并重装」。取消会保留原记录。确认后先备份，再启用新包。", "若管理員略過損壞的擴充功能，請重新選取可信來源的相同 ID 套件。可讀取但未通過驗證的紀錄會顯示「備份並重裝」。取消會保留原紀錄。確認後先備份，再啟用新套件。", "If the manager skips a damaged extension, select a trusted package with the same ID. Back up & reinstall appears for readable records that fail validation. Cancel keeps the record. Confirm to save a local copy and enable the new package."),
      p("备份保存在用户数据的 `community-v1/invalid-*.bak`。它可能包含个人数据，不会导入新包。无法读取、体积过大或被链接替代的记录会拒绝重装。", "備份存於使用者資料的 `community-v1/invalid-*.bak`。其中可能含個人資料，不會匯入新套件。無法讀取、過大或被連結取代的紀錄無法重裝。", "Backups live under `community-v1/invalid-*.bak` in your data folder. They may contain personal data and are never imported into the new package. Unreadable, oversized or linked records block reinstallation."),
      links(perms, samples, errors)
    ].join("");

    case "project": return [
      p("从仓库根目录运行命令。`blank` 创建零权限表单。要改传送门坐标场景时，把 `blank` 换成 `hello`。要重做启动器首页时，选 `studio-native`。", "從儲存庫根目錄執行指令。`blank` 建立零權限表單。若要修改傳送門座標場景，把 `blank` 換成 `hello`。若要重做啟動器首頁，請選 `studio-native`。", "Run the command in the repository root. Use `blank` for a form with no permissions, `hello` for the portal scene or `studio-native` for a new launcher home screen."),
      code("Terminal", cli + "new my-tool blank"),
      topic("tree", "项目里有哪些文件", "專案有哪些檔案", "Project files"),
      table([t("文件","檔案","File"), t("用途","用途","Role")], [
        pair("lumina.json", "源清单。声明身份、权限和依赖的服务。不要写入 main、styles 或 assets 字段。", "原始資訊清單。宣告身分、權限和使用的服務。請勿加入 main、styles 或 assets 欄位。", "Source manifest with identity, permissions and endpoints. Omit main, styles and assets."),
        pair("main.js", "实现 main(ctx)。用标准 JavaScript，保存为 UTF-8。无需打包框架。", "實作 main(ctx)。使用標準 JavaScript，儲存為 UTF-8。無須使用框架。", "Implement main(ctx) in standard JavaScript. Use UTF-8. No framework required."),
        pair("lib/*.js", "可选，最多 32 个文件，按文件名排序后拼在入口前面。文件名主体 1–60 个英文字母、数字、下划线或短横线。", "選用，最多 32 個檔案。依檔名排序後接在入口前面。主檔名限 1–60 個英文字母、數字、底線或連字號。", "Optional. Up to 32 files sorted by filename before main.js. Each stem takes 1–60 ASCII letters, digits, underscores or hyphens."),
        pair("assets/*.png", "可选。原生图像素材，需 ui.scene。打包时按文件名收集。", "選用。原生圖片素材，需 ui.scene。封裝時依檔名收集。", "Optional native images. Requires ui.scene. The packer indexes PNGs by name."),
        pair("style.css", "只给明确选用 ui.webview2 的项目使用。该权限与非空样式表必须同时出现。", "只供明確選用 ui.webview2 的專案使用。此權限與非空白樣式表須同時出現。", "Only for explicit ui.webview2 projects. That permission and a non-empty stylesheet must appear together."),
        pair("*.d.ts · jsconfig.json", "给编辑器提供类型与补全。修改声明不会改变启动器能力。", "提供編輯器型別與自動完成。更改宣告不會改變啟動器功能。", "Types and completion for editors. Editing declarations cannot change host features."),
        pair("manifest.schema.json · .vscode/", "编辑时检查字段。发布前运行 check 做完整的静态检查。", "編輯時檢查欄位。發佈前執行 check 做完整靜態檢查。", "Editor validation. Run check before shipping for additional static checks."),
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
        pair("appearance", "可选，与同名权限配对。至少填写下面一项。", "選填，搭配同名權限。至少填寫下列一項。", "Optional. Pair with the appearance permission and set at least one option below.")
      ]),
      topic("appearance", "改变原版外观", "變更原版外觀", "Style the native shell"),
      code("lumina.json · appearance", JSON.stringify({ accentLight:"#12665A", accentDark:"#80E3C4", radius:12, motionScale:0.8, railSide:"right", homeAlign:"center" }, null, 2)),
      p("把上面的对象放进 appearance 字段，权限数组加入同名权限。玩家安装后还要点击「应用外观」。", "將上方物件放入 appearance 欄位，權限陣列加入同名權限。玩家安裝後還須點選「套用外觀」。", "Assign this object to the appearance field and add the matching permission. The player must choose Apply style after installation."),
      table([t("字段","欄位","Field"), t("可填值","可填值","Values")], [
        pair("accentLight · accentDark", "两个同时填写。分别用于浅色和深色模式，格式 #RRGGBB。", "兩個同時填寫。分別用於淺色和深色模式，格式 #RRGGBB。", "Set both light and dark accents together in #RRGGBB format."),
        pair("radius", "圆角，整数 0–20。", "圓角，整數 0–20。", "Corner radius, integer 0–20."),
        pair("motionScale", "动效时长倍数 0–2。0 关闭，1 保持默认时长。", "動效時長倍數 0–2。0 關閉，1 保持預設時長。", "Duration multiplier from 0 to 2. Use 0 to disable and 1 for default timing."),
        ["railSide","left · right"], ["homeAlign","left · center · right"]
      ]),
      links(edit, perms, ["#layout",title("layout")])
    ].join("");
    case "launcher": return [
      p("下面每个示例都能独立运行。先创建 blank 项目，在 lumina.json 中把 permissions 替换为这一节的数组，再替换 main.js。按钮文字可按你的项目另行翻译。", "下列範例可各自執行。先建立 blank 專案，將 lumina.json 的 permissions 換成該節的陣列，再替換 main.js。按鈕文字可按專案需求翻譯。", "Each example runs on its own. Create a blank project, replace permissions in lumina.json with the array shown, then replace main.js. Localize button labels for your project."),
      code("Terminal", cli + "new my-panel blank\n" + cli + "preview my-panel"),
      topic("launch", "切换实例，再确认启动", "切換實例，再確認啟動", "Switch instances and confirm launch"),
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
      p("预览中点 Next，核对名称与版本更新。桌面验证时点 Play，在启动器确认框中取消。切换和启动要分成两次操作。", "在預覽點 Next，核對名稱與版本。桌面驗證時點 Play，在啟動器確認框取消。切換與啟動分成兩次操作。", "Click Next in preview and check the name and version. On desktop, click Play and cancel the confirmation. Keep switching and launching in separate actions."),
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
      topic("catalog", "搜索模组并打开详情", "搜尋模組並開啟詳細資料", "Search for mods and open details"),
      p("按回车或点 Search 搜索。只缓存前五个项目要显示的字段。玩家点选后，把服务返回的项目 ID 和类型传回启动器。下载与安装在原生详情页完成。", "按 Enter 或點 Search 搜尋。只快取前五個項目的必要欄位。玩家點選後，把服務回傳的專案 ID 和類型傳回啟動器。下載與安裝在原生詳細資料頁完成。", "Press Enter or click Search. Cache only the fields needed for the first five projects. Send the returned project ID and type to the launcher on selection. The native details page handles downloads and installation."),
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
    if (event.id === id) ctx.catalog.open(item.id, item.type);
    return ui.button(id, [...item.title].slice(0, 60).join(""));
  });
  return ui.page("Modrinth", [
    ui.row(ui.input("query", "Mod"), ui.button("search", "Search")),
    ui.text(state.message || "Enter a name or browse popular mods"),
    ...rows
  ]);
}`),
      p("翻页用 offset 和 limit。只有 offset + limit 小于 total 且不超过 10000 时才请求下一页。加载失败时保留旧结果，等玩家重试。", "翻頁使用 offset 和 limit。僅在 offset + limit 小於 total 且不超過 10000 時要求下一頁。載入失敗時保留舊結果，等待玩家重試。", "For pagination, fetch the next page only if offset + limit is below total and at most 10000. Retain results on failure and wait for a manual retry."),
      topic("tasks", "查看任务和取消请求", "查看工作與取消要求", "Task status and cancellation"),
      code("permissions · tasks", '["tasks.read", "tasks.cancel"]'),
      code("main.js · tasks", `function main(ctx) {
  const { state, event, tasks } = ctx;
  const previous = state.target && tasks.get(state.target);
  if (event.id === "cancel" && previous?.status === "running")
    tasks.cancel(previous.id);
  const task = tasks.active()[0];
  state.target = task?.id ?? null;
  return ui.page("Tasks", [
    ui.metric("Running", tasks.summary().running),
    ui.text(task?.title || "Idle"),
    task?.percent == null ? ui.text("—") : ui.progress("Progress", task.percent / 100),
    ui.button("cancel", "Cancel", "danger", !!task)
  ]);
}`),
      p("取消前复查上次显示的 ID，避免误取消刚排到首位的任务。进度可能未知，不能把未知显示成 0%。只读面板可删除取消逻辑和 tasks.cancel 权限。", "取消前檢查上次顯示的 ID，避免誤取消剛排到首位的工作。進度可能未知，請勿顯示為 0%。唯讀面板可移除取消邏輯與 tasks.cancel 權限。", "Recheck the ID last shown so a new first task cannot be canceled by mistake. Unknown progress is different from 0%. For read-only use, remove the cancel logic and tasks.cancel permission."),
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
        pair(t("界面","介面","UI"), "三语、窄窗口和深浅主题能读。减少动效时直接显示可操作的终态。", "三語、窄視窗及深淺佈景均可閱讀。減少動效時直接顯示可操作的最終狀態。", "All three languages, narrow widths and both light and dark themes are readable. Reduced motion goes straight to a usable final state."),
        pair(t("操作","操作","Actions"), "输入后可提交，失败不丢草稿。取消启动、导出或任务确认后不显示成功。", "輸入後可送出，失敗不丟失草稿。取消啟動、匯出或工作確認後不顯示成功。", "Inputs submit and drafts survive failures. Canceling launch, export or task confirmation never displays success."),
        pair(t("真机","實機","Desktop"), "用测试实例安装打包文件。核对权限、加载图片、切换实例、重启、停用和恢复原版。", "在測試實例安裝封裝檔案。檢查權限、載入圖片、切換實例、重啟、停用及還原原版。", "Install the actual package with a test instance. Check permissions, images, switching instances, restart, disable and recovery."),
        pair(t("分享","分享","Sharing"), "改好作者、版本与 ID，附许可和最小兼容要求。不要把账号、令牌、私人路径或真实聊天打进包。", "更新作者、版本及 ID，附授權與最低相容需求。請勿封裝帳號、權杖、私人路徑或真實對話。", "Set author, version and ID. Include license and compatibility requirements. Exclude accounts, tokens, private paths and real chat logs.")
      ]),
      links(install, errors, limits)
    ].join("");
    case "lifecycle": return [
      p("每次事件都从头运行一次脚本。把声明放在文件顶层，把读写数据、页面逻辑和界面返回值放进 `main(ctx)`。有异步读取时使用 `async function main(ctx)`。", "每次事件都從頭執行一次指令碼。將宣告放在檔案頂層，資料讀寫、頁面邏輯與介面回傳值放進 `main(ctx)`。有非同步讀取時使用 `async function main(ctx)`。", "Each event runs the script from scratch. Put declarations at the top level and data access, logic and view construction inside `main(ctx)`. Use `async function main(ctx)` for asynchronous reads."),
      topic("events", "事件按什么顺序触发", "事件的觸發順序", "Event order"),
      p("本地库先加载，再加载 `main.js`。SDK 先通知 `lumina.on` 对应事件，交互还会触发 `action:按钮ID`，最后调用 `main`。只返回一个界面。退出页面时不要依赖清理回调。", "先載入本機程式庫，再載入 `main.js`。SDK 先通知 `lumina.on` 對應的事件，互動還會觸發 `action:按鈕ID`，最後呼叫 `main`。只回傳一個介面。離開頁面時請勿依賴清理回呼。", "Local libraries load before `main.js`. The SDK fires the corresponding `lumina.on` listeners, then `action:buttonId` for interactions, then calls `main`. Return a single view. Do not rely on a callback when closing the page."),
      table(["ctx.event.type",t("触发条件","觸發條件","Trigger")], [
        pair("open", "首次打开或重新进入。", "首次開啟或重新進入。", "A new visit to the page."),
        pair("action", "玩家操作控件。读取 `event.id`、`event.value` 和 `ctx.form`。", "玩家操作控制項。讀取 `event.id`、`event.value` 和 `ctx.form`。", "A control was used. Read `event.id`, `event.value` and `ctx.form`."),
        pair("context", "实例、语言等环境发生变化。原生图层在窗口调整后也会收到。", "實例、語言等環境改變。原生圖層在視窗調整後也會收到。", "Instance or locale changed. Native scenes also receive it after resizing."),
        pair("refresh", "玩家手动刷新。", "玩家手動重新整理。", "The player explicitly refreshed the view."),
        pair("tick", "可选的可见页定时更新。清单 `refreshMs` 取 3000–3600000 毫秒。", "選用的可見頁面定時更新。資訊清單 `refreshMs` 取 3000–3600000 毫秒。", "Optional update while visible. Set `refreshMs` in the manifest to 3000–3600000 ms.")
      ]),
      topic("state", "什么数据应该放在哪里", "如何安排資料", "Where to keep data"),
      table([t("字段","欄位","Field"),t("用途","用途","Use")], [
        pair("ctx.state", "当前页面会话的 JSON 对象。离开后丢弃。为路由保留 `$routes`。", "目前頁面工作階段的 JSON 物件。離開後捨棄。請保留 `$routes` 給路由使用。", "A JSON object for this visit. Discarded on exit. Leave `$routes` to the router."),
        pair("ctx.storage", "需要 storage 权限。保存偏好，停用仍保留。请勿保存密码或令牌。", "需 storage 權限。可儲存偏好，停用後仍保留。請勿儲存密碼或權杖。", "Requires storage. Keeps preferences while disabled. Never store passwords or tokens."),
        pair("ctx.form", "按输入框 ID 读取草稿字符串。原生开关和滑块在 `ctx.event.value` 返回布尔值或数值。", "依輸入框 ID 取得草稿字串。原生開關和滑桿在 `ctx.event.value` 回傳布林值或數值。", "Read text drafts by input ID. Native switches and sliders report booleans and numbers in `ctx.event.value`."),
        pair("ctx.window", "宽高为逻辑像素，`scale` 为缩放倍数。页面快照不随每一帧更新。", "寬高為邏輯像素，`scale` 為縮放倍數。快照不會逐幀更新。", "Logical width and height plus display `scale`. This snapshot does not update per frame."),
        pair("ctx.app", "`api`、`version` 和模拟标记 `preview`。", "`api`、`version` 和模擬標記 `preview`。", "`api`, `version` and the `preview` simulation flag."),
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
    case "layout": return [
      p("只换配色、添加工具页、接管整个主界面，分别有适合的做法。项目可以根据当前事件返回不同页面。", "只換配色、加入工具頁、接管整個主介面，各有適合的做法。專案可依目前事件回傳不同頁面。", "Choose the approach that fits your design. A project can return different views in response to different events."),
      table([t("入口","入口","Entry"), t("适用场景","適用情境","When to use it")], [
        pair("appearance", "沿用原版布局，调整强调色、圆角、动画速度、实例栏位置和首页对齐。需要玩家主动应用。", "保留原版配置，調整強調色、圓角、動畫速度、實例列位置與首頁對齊。需玩家主動套用。", "Keep the built-in UI and change accents, corner radius, motion timing, rail side and home alignment. Requires user opt-in."),
        pair("ui.page", "原生表单、列表和工具。每页最多 80 行，每行 1–4 个控件。", "原生表單、清單與工具。每頁最多 80 列，每列 1–4 個控制項。", "Native controls for forms, lists and tools. Up to 80 rows with 1–4 controls each."),
        pair("ui.scene", "原生整页，可自由摆放文字、图片、矢量图、输入框和其他控件。", "原生整頁，可自由擺放文字、圖片、向量圖、輸入框和其他控制項。", "Place text, images, paths, inputs and controls anywhere on a native Slint canvas.")
      ]),
      topic("native", "用原生图层做整页", "用原生圖層製作整頁", "Build a native screen"),
      p("用 `studio-native` 创建项目。把 `main.js` 改成下面的内容就能从空白开始。图层按从后到前的顺序叠加，坐标相对画布左上角。画布整体等比缩放。根据 `ctx.window` 选择横排或竖排布局。", "以 `studio-native` 建立專案。將 `main.js` 改成以下內容即可從空白開始。圖層由後向前疊放，座標相對於畫布左上角。畫布會等比例縮放。依 `ctx.window` 選擇橫排或直排配置。", "Create a `studio-native` project and replace `main.js` to start fresh. Layers paint back to front from the canvas’s top-left corner. The canvas scales uniformly. Use `ctx.window` to choose between portrait and landscape."),
      code("main.js · ui.scene", `function main(ctx) {
  if (ctx.event.id === "settings") ctx.navigate("settings");
  const ink = "#143840";
  return ui.scene([
    scene.circle(450, 165, 62, { fill: "#FED78D" }),
    scene.text(ctx.extension.name, 100, 244, 700, 54,
      { size: 32, weight: 700, color: ink, align: "center" }),
    scene.button("settings", ctx.t({ "zh-CN":"设置", "zh-TW":"設定", en:"Settings" }),
      355, 335, 190, 56, { radius: 16, fill: ink, color: "#FFFFFF" })
  ], { width: 900, height: 540, background: "#F8F3EB" });
}`),
      links(method("scene.button"), method("scene.group"), src("studio-native")),
      topic("routes", "实例、搜索和任务放在同一套界面", "在同一套介面放入實例、搜尋與工作", "Bring instances, search and tasks together"),
      p("直接从 `horizon` 创建项目。`main.js` 顶部处理事件，`home`、`library`、`find`、`jobs`、`prefs` 绘制各页。`ctx.router` 保存访问顺序。主界面保留顶部管理栏，登录、确认和恢复原版由启动器处理。", "從 `horizon` 建立專案。`main.js` 開頭處理事件，`home`、`library`、`find`、`jobs`、`prefs` 分別繪製各頁。`ctx.router` 會記錄瀏覽順序。頂端保留管理列，登入、確認和還原原版由啟動器處理。", "Start from `horizon`. The first part of `main.js` handles events. The functions `home`, `library`, `find`, `jobs` and `prefs` draw each page. `ctx.router` keeps history. Lumina retains the top bar, sign-in, confirmations and recovery."),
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
      topic("glass", "给按钮做折射玻璃", "製作折射玻璃按鈕", "Give a button a glass surface"),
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
      p("玻璃在制作时取样。启动器只画背景、贴图和可点击的控件。换背景或移动控件后需重新导出。所有图片编码后合计最多 256 KiB，原始 PNG 合计约 192 KiB，发布前用 `check` 确认。", "玻璃在製作時取樣。啟動器只繪製背景、貼圖與可點選的控制項。更換背景或移動控制項後需重新匯出。所有圖片編碼後合計最多 256 KiB，原始 PNG 合計約 192 KiB，發佈前用 `check` 確認。", "Glass samples the backdrop at design time. Slint draws the background, texture and hit target. Regenerate after a change in background or position. All images together are limited to 256 KiB after Base64 encoding, about 192 KiB in PNG files. Verify with `check`."),
      links(["./tools/glass/?lang=" + t("zh-CN","zh-TW","en") + "&demo=studio-native", t("玻璃材质工坊","玻璃材質工坊","Glass workshop")], ["#examples/horizon", t("看枫渡示例","查看楓渡範例","View Emberfall")]),
      topic("studio", "从可编辑的示例取代码", "從可編輯的範例取得程式碼", "Take code from a working example"),
      p("在「入场编排」选实例、菜单或通知，调方向、曲线和错峰时间。拖动时间轴检查交叠，再复制代码到 `main.js`。在「釉色工坊」调明暗色、圆角和布局，把导出的 JSON 放到清单的 `appearance` 字段，并申请同名权限。重新打包安装后，在管理页应用外观。", "在「入場編排」選實例、選單或通知，調整方向、曲線與錯開間隔。拖曳時間軸檢查重疊，再複製程式碼至 `main.js`。在「釉色工坊」調整明暗色、圓角與配置，將匯出的 JSON 放入資訊清單的 `appearance` 欄位，並申請同名權限。重新封裝安裝後，在管理頁套用外觀。", "In Motion Desk, pick instances, menus or notifications. Set the direction, easing and stagger. Scrub the timeline and copy the result into `main.js`. In Glaze Studio, edit colors, corner radius and layout. Paste the JSON under `appearance` and request the matching permission. Repack, install and apply the style in Manage."),
      links(["./sdk/preview.html?demo=motion-lab", t("入场编排","入場編排","Motion Desk")], ["./sdk/preview.html?demo=appearance", t("釉色工坊","釉色工坊","Glaze Studio")])
    ].join("");
    case "webview2": return [
      topic("opt-in", "第三方作者主动选用", "第三方作者主動選用", "Explicit opt-in for third parties"),
      note("启动器和全部示例都用 Slint。只有第三方扩展声明 `ui.webview2` 并返回对应页面，桌面端才按需启动额外的网页进程。它会增加首次打开时间和内存占用。", "啟動器與所有範例皆使用 Slint。只有第三方擴充功能宣告 `ui.webview2` 並回傳相應頁面時，桌面端才會視需要啟動額外的網頁程序。這會增加首次開啟時間與記憶體用量。", "Lumina and every bundled example use Slint. Only a third-party extension that declares `ui.webview2` and returns a WebView2 page starts extra browser processes on desktop. Expect higher first-open latency and memory use."),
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
      note("顶部始终保留来自启动器的安全操作。账号登录、授权、加入游戏和恢复入口不能被扩展覆盖。", "頂端始終保留啟動器的安全操作。帳號登入、授權、加入遊戲及還原入口無法由擴充功能覆蓋。", "The launcher reserves the top safety controls. Extensions cannot cover account sign-in, approval prompts, join confirmation or recovery controls."),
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
      topic("reuse", "组合与分享", "組合與分享", "Combine and share"),
      p("库文件使用英文字母、数字、下划线和短横线命名，文件名主体最多 60 个字符。`lib/` 只含一层，最多 32 个 .js 文件，按文件名排序后与 `main.js` 合并。直接共享全局作用域，使用带前缀的库名避免冲突。", "程式庫檔名使用英文字母、數字、底線及連字號，主檔名最多 60 個字元。`lib/` 只有一層，最多 32 個 .js 檔，依檔名排序後與 `main.js` 合併。所有檔案共用全域範圍，可用前綴區分程式庫。", "Use up to 60 ASCII letters, digits, underscores or hyphens before .js. The CLI bundles up to 32 files from a flat `lib/` folder in filename order, followed by `main.js`. They share a global scope. Prefix library names to avoid collisions."),
      p("工厂函数必须同步返回对象，第一次 `lumina.use` 时初始化一次，下一次事件重新创建。库中可包含异步函数。每项扩展可注册 128 个库、128 个命令，每种事件最多 32 个处理函数。", "工廠函式必須同步回傳物件，第一次 `lumina.use` 時初始化一次，下一次事件重新建立。程式庫內可以包含非同步函式。每個擴充功能可註冊 128 個程式庫、128 個命令，每種事件最多 32 個處理函式。", "Factories must return synchronously. They initialize once on first `lumina.use` in each event and can expose async methods. Register up to 128 libraries, 128 commands and 32 listeners per event type."),
      p("纯 JavaScript 算法可以离线打包。分享前附上许可。库中的代码与主脚本在同一环境运行，不能使用 DOM、Node 或原生模块。自定义接口只在引入它的包内可用。", "純 JavaScript 演算法可離線封裝。分享前請附上授權。程式庫與主指令碼在同一環境執行，無法使用 DOM、Node 或原生模組。自訂介面只在引入它的套件內可用。", "Bundle plain JavaScript algorithms offline with their licenses. Libraries run alongside the main script, with no DOM, Node or native modules. A custom API is available only inside the package that includes it."),
      links(src("workbench"), src("orbit"), src("horizon", "lib/spring.js"), limits)
    ].join("");
    case "connect": return [
      p("服务器大厅和伙伴大厅都用 `ui.scene` 绘制原生 Slint 界面。服务器大厅把游戏地址与公告网站分开，只查人数和延迟时可以不建网站。", "伺服器大廳和夥伴大廳都用 `ui.scene` 繪製原生 Slint 介面。伺服器大廳將遊戲位址與公告網站分開，只查人數與延遲時可以不建網站。", "Both lobbies use `ui.scene` for native Slint controls. The server lobby keeps the game address separate from the news site. Checking player counts and latency alone needs no website."),
      topic("status", "查询人数和延迟", "查詢人數與延遲", "Player count and latency"),
      code("Terminal", cli + "new my-server server"),
      p("`servers` 填写游戏地址，最多 16 项。Java 版状态查询默认端口 25565，直接连接指定地址，不查询 SRV 记录。特殊端口请写完整。延迟以毫秒表示，人数可能为空。游戏端口不响应时也可以显示网站公告。", "`servers` 填遊戲位址，最多 16 項。Java 版狀態查詢預設連接埠 25565，直接連線到指定位址，不查詢 SRV 記錄。特殊連接埠請寫完整。延遲以毫秒表示，人數可能為空。遊戲連接埠沒回應時也可以顯示網站公告。", "List up to 16 game addresses in `servers`. Java status pings use port 25565 by default and connect directly without SRV lookups. Specify non-default ports. Latency is in ms and player counts may be null. News can still work if ping fails."),
      code("lumina.json · server", JSON.stringify({api:1,id:"garden.server",name:"Garden",version:"1.0.0",author:"Garden team",permissions:["ui.scene","servers.status","network","game.join","clipboard.write"],servers:["play.example.com"],origins:["https://api.example.com"],refreshMs:60000}, null, 2)),
      p("桌面安装默认模板会显示离线海港，加入和复制不可用。编辑 `my-server/lumina.json`，在 `servers[0]` 填 Java 服务器地址，在 `origins[0]` 填公告网站来源。可只改一项，桌面版只访问已替换的地址。重新打包安装后点「刷新」。", "桌面版安裝預設範本會顯示離線海港，加入與複製無法使用。編輯 `my-server/lumina.json`，在 `servers[0]` 填入 Java 伺服器位址，在 `origins[0]` 填入公告網站來源。可以只改一項，桌面版只存取已替換的位址。重新封裝安裝後按「重新整理」。", "The default desktop package shows an offline harbour with joining and copying disabled. In `my-server/lumina.json`, set `servers[0]` to the Java address and `origins[0]` to the news origin. You can configure either one independently. Repack, reinstall and click Refresh."),
      p("从清单取加入地址。玩家点击后才调用 `ctx.game.join`，由启动器显示并确认目标。当前实例的版本与模组仍须匹配。改界面请看 `lib/harbour.js`，背景在 `assets/island.png`。", "從資訊清單讀取加入位址。玩家按下按鈕後才呼叫 `ctx.game.join`，由啟動器顯示並確認目標。目前實例的版本與模組仍須相符。調整介面請看 `lib/harbour.js`，背景在 `assets/island.png`。", "Take the join address from the manifest. Call `ctx.game.join` only on a player action. Lumina confirms the destination. The selected instance needs matching versions and mods. Edit `lib/harbour.js` for the layout and `assets/island.png` for the background."),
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
      p("每次事件使用独立的短时脚本进程。普通原生页面和原生图层不启动 WebView2。网页布局更自由，也需要额外内存和子进程。尊重 `ctx.motion.reduced`，避免无限动画、反复重建大图层和高频阴影。", "每次事件使用獨立的短期指令碼程序。一般原生頁面與原生圖層不會啟動 WebView2。網頁配置更自由，也需要額外記憶體與子程序。請遵守 `ctx.motion.reduced`，避免無限動畫、反覆重建大型圖層及頻繁重繪陰影。", "Each event uses a short-lived script process. Native pages and scenes do not start WebView2. HTML layouts allow more styling and use extra memory and processes. Respect `ctx.motion.reduced`. Avoid infinite animations, rebuilding large layers and continuously repainting shadows."),
      topic("limits", "桌面 API 1 资源上限", "桌面 API 1 資源上限", "Desktop API 1 limits"),
      table([t("对象","項目","Resource"), t("上限","上限","Limit")], [
        pair(t("包","套件","Package"), "总包 512 KiB，脚本合计 256 KiB，style.css 96 KiB。最多安装 32 个包。", "整包 512 KiB，指令碼合計 256 KiB，style.css 96 KiB。最多安裝 32 個套件。", "512 KiB total, 256 KiB combined scripts, 96 KiB style.css. Up to 32 installed packages."),
        pair(t("事件","事件","Event"), "脚本堆 24 MiB，脚本执行约 400 毫秒，另计接口等待。单次事件连等待最多 18 秒，输出 512 KiB。", "指令碼記憶體堆 24 MiB，指令碼執行約 400 毫秒，另計介面等待。單次事件含等待最多 18 秒，輸出 512 KiB。", "24 MiB script heap. About 400 ms of execution excluding host waits. 18 s overall including waits, 512 KiB output."),
        pair("state / storage / form", "各 64 KiB，按序列化后的 UTF-8 字节计算。", "各 64 KiB，按序列化後的 UTF-8 位元組計算。", "64 KiB each, measured as serialized UTF-8 bytes."),
        pair("ui.scene", "画布 320–1920 × 200–1200。最多 192 层，每层 64 个关键帧，合计 768 个。时间 0–10000 毫秒。", "畫布 320–1920 × 200–1200。最多 192 層，每層 64 個關鍵影格，合計 768 個。時間 0–10000 毫秒。", "Canvas 320–1920 × 200–1200. Up to 192 layers, 64 frames each and 768 frames total. Timestamps 0–10000 ms."),
        pair("scene.path", "每个路径 192 条指令，整页最多 2048 条。原生整页最多 64 个输入框。", "每條路徑最多 192 個指令，整頁最多 2048 個。原生整頁最多 64 個輸入框。", "Up to 192 commands per path, 2048 per scene. Up to 64 text inputs in a scene."),
        pair("assets/", "最多 16 张 PNG，每张不超过 1920 × 1200。像素总数 2,097,152，Base64 合计 256 KiB。旋转图片共享约 52 万像素的采样预算。", "最多 16 張 PNG，每張不超過 1920 × 1200。總像素數 2,097,152，Base64 合計 256 KiB。旋轉圖片共用約 52 萬像素的取樣額度。", "Up to 16 PNGs, each at most 1920 × 1200. Combined limits of 2,097,152 pixels and 256 KiB of Base64. Rotating sprites share a sampling budget of roughly 524k pixels."),
        pair("ui.webview2", "HTML 128 KiB，动态样式 96 KiB，64 个输入、256 个动作 ID。", "HTML 128 KiB，動態樣式 96 KiB，64 個輸入、256 個動作 ID。", "128 KiB HTML, 96 KiB dynamic CSS, 64 inputs and 256 action IDs."),
        pair("HTTPS", "URL 2048 字节，POST 32 KiB，响应 256 KiB，超时 8 秒。游戏状态查询超时 5 秒。", "URL 2048 位元組，POST 32 KiB，回應 256 KiB，逾時 8 秒。遊戲狀態查詢逾時 5 秒。", "2048-byte URL, 32 KiB POST, 256 KiB response, 8 s timeout. Game status pings have a 5 s timeout."),
        pair(t("宿主请求","主機請求","Host requests"), "每个事件最多 4 次异步请求，单次消息 48 KiB。所有扩展共享 4 个联网并发位。", "每個事件最多 4 次非同步請求，單次訊息 48 KiB。所有擴充功能共用 4 個網路並行名額。", "Four async requests per event. Request messages up to 48 KiB. Four concurrent network operations shared between extensions.")
      ]),
      topic("quotas", "网络请求速率", "網路請求速率", "Network rate limits"),
      p("以下滚动时间窗在同一个启动器进程内同时生效。每次请求都要满足所有适用上限。命中缓存的目录查询也计入额度。", "以下滑動時間窗在同一個啟動器程序內同時生效。每次請求都要符合所有適用上限。目錄查詢即使命中快取也計入配額。", "These rolling windows apply simultaneously in one launcher process. Requests must satisfy all applicable limits. Even cached catalog lookups consume quota."),
      table([t("范围","範圍","Scope"),t("每秒","每秒","Per second"),t("每分钟","每分鐘","Per minute")],[
        [t("单个扩展","單一擴充功能","One extension"), "6","36"],
        [t("同一主机","同一主機","One host"), "8","60"],
        [t("所有扩展","所有擴充功能","All extensions"), "12","120"],
        ["Modrinth · " + t("单个扩展","單一擴充功能","per extension"),"—","12"],
        ["Modrinth · " + t("合计","合計","total"),"—","30"]
      ]),
      p("`ctx.catalog` 只提供 Modrinth 目录查询和打开项目。扩展不能读取官方密钥或借用官方凭据。服务端仍需独立限流，单机额度无法约束所有用户的总请求量。", "`ctx.catalog` 僅提供 Modrinth 目錄查詢與開啟專案。擴充功能不能讀取官方金鑰或使用官方憑證。伺服器端仍需獨立限流，單機配額無法限制所有使用者的總請求量。", "`ctx.catalog` supports Modrinth metadata and opening project pages. Extensions cannot read official keys or borrow official credentials. A service still needs server-side limits. One client cannot cap all users combined."),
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
    pair("no_instance", "先选实例，允许空列表。", "先選取實例，處理空清單。", "Select an instance first. Handle an empty list."),
    pair("origin_denied / server_denied / address_denied", "使用清单中的公网目标。检查端口、域名大小写和 DNS。", "使用資訊清單內的公網目標。檢查連接埠、網域大小寫及 DNS。", "Use a declared public endpoint. Check the port, domain case and DNS."),
    pair("request_limit / rate_limited", "缓存、合并请求。暂停自动刷新，稍后手动重试。不要自动重发聊天内容。", "快取並合併請求。暫停自動更新，稍後手動重試。請勿自動重送聊天內容。", "Cache and combine requests. Pause polling and retry later. Never auto-resend chat messages."),
    pair("timeout / network_error / http_error / invalid_response", "检查服务是否可达、状态码和 JSON 格式。后续界面要能离线显示。", "檢查服務能否連線、狀態碼及 JSON 格式。後續介面應能離線顯示。", "Check connectivity, HTTP status and JSON format. Keep a usable offline view."),
    pair("script_timeout / quota_exceeded / too_large", "减少循环、状态数据与图层，先分页再生成界面。", "減少迴圈、狀態資料與圖層，先分頁再產生介面。", "Reduce loops, state and layers. Paginate before rendering."),
    pair("missing_asset / invalid_asset", "核对 assets/ 中的文件名，确认 PNG 能完整打开。", "核對 assets/ 中的檔名，確認 PNG 能完整開啟。", "Check the filename in assets/ and open the PNG to verify it decodes."),
    pair("renderer_unavailable", "检查 WebView2，或恢复原版后切换到原生界面。", "檢查 WebView2，或還原原版後改用原生介面。", "Check WebView2 or restore the default and choose a native layout."),
    pair("session_expired", "清除会话中的访客令牌，再主动登录访客服务。", "清除工作階段的訪客權杖，再主動登入訪客服務。", "Clear the guest session token and sign in to the guest service again."),
    pair("changed_package / install_limit", "重新打开扩展管理器核实来源，检查是否达到 32 个包。", "重新開啟擴充管理員確認來源，檢查是否達到 32 個套件。", "Reopen the manager, verify the package and check the 32-package cap."),
    pair("unknown_route / unknown_command", "检查路由或命令是否已在当前事件中注册。", "檢查路由或指令是否已在本次事件註冊。", "Check that the route or command is registered for this event."),
    pair("read_error / not_found", "刷新列表，用返回的标识重试。目标可能已移除。", "重新載入清單，改用回傳的識別碼。目標可能已移除。", "Refresh the list and use a returned ID. The target may have been removed."),
    pair("invalid_url / invalid_server", "检查 HTTPS 来源或游戏服务器地址，去掉用户名、密码和多余路径。", "檢查 HTTPS 來源或遊戲伺服器位址，移除使用者名稱、密碼與多餘路徑。", "Check the HTTPS origin or game server address. Remove credentials and extra paths."),
    pair("invalid_request / invalid_channel / invalid_message", "核对服务请求格式、频道和消息长度。不要发送空消息。", "核對服務請求格式、頻道和訊息長度。請勿傳送空訊息。", "Check the service payload, channel and message length. Do not send blank messages."),
    pair("invalid_name / name_taken", "按服务规则修改访客名，重名时提示换名。", "依服務規則修改訪客名稱，重名時提示更名。", "Check the service’s name rules. Ask for another guest name if it is taken."),
    pair("not_friends / unavailable", "刷新成员与好友列表，确认对方在线且已同意邀请。", "重新整理成員與好友清單，確認對方在線上且已同意邀請。", "Refresh members and friends. Check the other player is online and accepted the request."),
    pair("full", "服务已满。保留草稿，提示稍后手动重试。", "服務已滿。保留草稿，提示稍後手動重試。", "The service is full. Keep the draft and offer a manual retry later."),
    pair("RangeError", "检查数值范围、数组长度和采样点数量。", "檢查數值範圍、陣列長度及取樣點數。", "Check numeric ranges, array lengths and sample counts."),
    pair("TypeError", "核对参数类型、对象字段和回调返回值。", "核對參數型別、物件欄位和回呼回傳值。", "Check argument types, object fields and callback return values.")
  ];
}

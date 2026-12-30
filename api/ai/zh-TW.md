# Lumina API 1 · AI 開發手冊

> **正在開發中，介面與行為日後可能調整。** 請依目標啟動器版本核對 `ctx.app.features`，再呼叫介面。

為玩家開發可安裝的社群擴充功能。先確認目標、資料來源、授權範圍與驗收方式。既有專案要保留原本的邏輯、素材、使用者修改與穩定 ID。新專案從最接近的範例開始。以下路徑均以公開儲存庫根目錄為準。

### 如果目標是重做整套介面

1. 優先用 `ui.scene`。將 `{"pages":["home","mods","modSearch","settings"],"window":"custom"}` 合併至 `contributes`，依專案修改頁面清單。依 `ctx.app.page` 繪製接管的頁面。獨立開啟時處理 `community`，無需新增主分頁。玩家可以整套套用或逐頁選用。
2. `window: "custom"` 要求所有場景傳回 `frame`。用 `scene.windowControl` 安排關閉、透明拖移區及選用的最小化按鈕。用 `ctx.navigation.items()` 和 `ctx.navigation.open(id)` 自訂導覽。
3. 用 `scene.account`、`scene.part` 與 `scene.rail` 移動控制項並保留行為。需要改動手勢時宣告 `contributes.bindings`。只改原生材質、背景與色彩用 `appearance`。
4. 用 `contributes.entries` 註冊工具，`ctx.navigation.entries()` 繪製工具選單。要沿用目前桌布，給 `ui.scene` 傳入 `wallpaper: true`。
5. 下載與詳細資料頁可分別接入。版本用 `ctx.versions`，安裝用 `ctx.install`，專案詳細資料宣告 `contentDetail`。
6. 首次安裝時授予權限。只有更新擴大權限、網站、遊戲伺服器或特殊存取範圍才會再次提示。已授權操作由真實點選直接執行。登入和檔案選擇由主程式處理。無需繪製擴充功能管理入口。只有設計需要時，才在點選事件中呼叫 `ctx.native.dialog("community")`。見 `#layout/integration`。

## 1　先查介面

1. 查看 `api/ai/index.json` 的分類和範例，只讀取這次任務需要的內容。
2. 執行下方查詢。結果陣列的 `params` 列出順序、型別和選用標記，`result` 解釋回傳值，`errors` 提示錯誤處理，`related` 提供後續查詢名稱。`gesture: true` 需要真正的 `action` 事件。
3. 用 `types` 查型別。`optional: true` 可省略，含 `null` 的欄位可為空值。查 `api/sdk/lumina.d.ts`、`scene.d.ts`、`appearance.d.ts` 與 `motion.d.ts`。`api/reference/contract.json` 提供 API 1 詞彙和上限，別當成方法清單。方法參考的三語字串依序為簡中、繁中、英文。
4. 查無介面時，先用公開的基礎方法組合本機函式。若缺少啟動器功能，說明限制，請勿虛構權限、呼叫名稱或透過修改宣告假裝已實作。

```sh
node api/sdk/cli.mjs docs ctx.game.join --lang zh-TW --json
node api/sdk/cli.mjs types LuminaAppearance --lang zh-TW --json
node api/sdk/cli.mjs docs scene.sample --lang zh-TW --json
node api/sdk/cli.mjs docs kit.curve --lang zh-TW --json
node api/sdk/cli.mjs types LuminaStatus --lang zh-TW --json
```

## 2　選擇起點

| 目標 | 專案或入口 |
| --- | --- |
| 傳送門座標 | `hello` 以 `ui.scene` 繪製兩座浮島。換算見 `main.js`，版面與動效見 `lib/portal.js` |
| 零權限表單 | 以 `blank` 起步，回傳 `ui.page`。下方提供最小實作 |
| 原生換膚、替換頁面 | `seaglass` 保留配置。`horizon` 用 `contributes.pages` 接管四頁。獨立場景可從 `studio-native` 開始 |
| 搜尋、分頁、逐列進場 | `workbench`，用 `widgetKit` 組合控制項、`timelineKit` 編排動畫 |
| 入場編排 | `motion-lab` 編輯實例清單、快捷選單和通知的時長、錯開間隔與節奏。拖曳時間軸逐格預覽，複製原生 JS |
| 方塊星曆 | `orbit` 拖曳遊戲時間查看晝夜和月相，選好拍攝時刻後複製 `/time set` 指令 |
| 修改原生強調色、圓角、欄位 | `appearance`，玩家在管理員中套用 |
| 實例、內容清單、材料 | `instance-kit` 或 `materials` |
| 伺服器人數、公告、直接加入 | `server`，區分遊戲位址和 HTTPS 來源 |
| 好友、私訊、頻道及邀請 | `social`，服務協定與本機驗證見 `api/examples/social-service/README.md` |

預設使用原生 Slint。僅作者明確選用 WebView2 時宣告 `ui.webview2`、提供非空 `style.css`、查 `api/sdk/designs.d.ts`。只支援獨立頁面，與 `ui.scene` 互斥。瀏覽器預覽使用模擬資料。

### 先選整合方式

- 所有套件皆用 `api: 1`。純宣告套件至少含 `appearance`、`contributes.layout` 或 `contributes.bindings`。省略 `main.js`、`lib/`、`refreshMs` 與封裝欄位 `main`，空字串和空白指令碼無效。
- 原位換膚僅需 `appearance` 同名權限，保留原配置、資料和操作。只改快捷操作時用 `permissions: []`。快捷操作指向 `self` 或 `entry:<id>` 才需要指令碼進入點。
- 獨立頁面實作 `main(ctx)`。一般表單用 `ui.page`，整頁用 `ui.scene`。接管某頁須有 `ui.scene`、`main.js`、`contributes.pages`。首頁明確列出 `home`。自訂全視窗另選 `contributes.window`。
- `ctx.app.features` 列出功能，`ctx.has` 檢查權限。玩家可安裝並套用整套，或先啟用再逐項選擇。

### 只調整部分原生控制項

使用 `nativeLayout`。將以下欄位加入資訊清單。純版面無須指令碼或權限。隱藏首頁相機、將模組按鈕排在最前，並在最後加入設定入口。

```json
{
  "permissions": [],
  "contributes": {
    "layout": {
      "hide": ["home.camera"],
      "rows": { "home.tools": ["home.mods", "*", "page:settings"] }
    }
  }
}
```

- 合法鍵查 `api/reference/contract.json` 的 `layout.hide`、`layout.rows`、`layout.pages`。hide 與 rows 至少提供一個，傳入時非空。每組 1–12 個相異項目。原生鍵僅限所屬群組。`*` 在目前位置插入其餘預設項，省略則移除未列項。hide 優先。
- `page:<id>` 開啟玩家選用的頁面。`entry:<id>` 只能指向本套件已宣告的工具，需 `main.js`。原生項目標籤由主程式在地化。不同擴充功能可分別接管不同隱藏項或工具群組。僅影響原生介面，不影響自訂場景。
- `contributes.tab` 只限有指令碼的套件。true 加入獨立主分頁，false 隱藏本套件主分頁。省略時只有未宣告 pages、bindings、layout、entries 的指令碼套件預設加入。 `ctx.navigation.items()` 反映分頁選擇，但不採用原生版面的隱藏、排序及臨時插入項。
- `instance.menu` 開啟本套件工具時，若目標仍有效且有 `instances.read`，`entry` 事件可帶 `instanceId`。驗證後使用 `ctx.instances.at(instanceId)`，不自動切換或取得操作權限。其他入口可能只有 id。

### 原生換膚與場景

先讀 `api/sdk/appearance.d.ts` 和 `api/types/appearance.json`。查 `LuminaAppearance`、`LuminaPageRoute`、`LuminaMaterialStyle` 與 `LuminaBindings`。每個物件至少指定一項，省略不用的欄位。

| 功能 | 實作規則 |
| --- | --- |
| `nativeAppearance` | `background.source` 用 `user` 讓玩家選圖，選 `package` 須附根目錄 `wallpaper.png`。獨立上限 4 MiB、每邊 ≤4096、共 ≤8388608 像素。原始資訊清單不要寫入 Base64、路徑或 URL |
| `material` 與 `parts` | `normal → selected → focus → hover → pressed → disabled`，同名欄位後者覆蓋。`palette` 配色，`appearance.pages` 分頁覆蓋。縮小 `range` 收細邊緣，少量 `blur` 保留中央紋理，`protection` 保護文字 |
| `motionGraph` · `wallpaperMotion` · `spriteSheets` | `appearance.motion` 依賴 `appearance.background`。運算圖與精靈圖見下文 |
| `independentBindings` · `nativeShortcuts` | `contributes.bindings` 依控制項定義 `context`、`middle`，實例與版本另有 `activate`。查 `LuminaBindings` |
| `extensionEntries` | 入口與快捷操作分開。見下文「工具入口與自建函式庫」。 |
| `libraryMount` | 在頂層用 `lumina.mount` 預先載入監聽器。 |
| `sceneWallpaper` | `ui.scene` 的 `wallpaper` 僅由宿主繪製。 |
| `instanceRail` | `appearance.instanceRail` 預設點選展開，開啟後停留某列顯示操作。整列停留展開須明確選 `hover` |
| `customWindow` · `navigationItems` | 用 `contributes.window`、`scene.windowControl` 及 `ctx.navigation.items()` 重排標題列與導覽。 |
| `pageOverrides` | `contributes.pages` 從 `LuminaPageRoute` 選擇，非空不重複。依 `ctx.app.page` 分派，獨立入口為 `community` |
| `pageProviders` | 「安裝並套用」啟用整套頁面、快捷操作與外觀。「僅安裝並啟用」保留現狀。之後可單獨啟用或停用，或選擇「套用全部頁面」「套用全部操作」「套用整套介面」 |
| `sceneBackdrop` | 矩形、按鈕、帳號與原生控制項的 `backdrop`。預設透明填色，最多 24 層。只取樣下層背景、圖片、純色矩形含圓角，不傳回像素 |
| `nativeParts` | 用 `scene.account` 或 `scene.part` 重新配置原生控制項，保留選單與快捷入口。見下方範例 |
| `hostImages` | `scene.account` 由宿主繪製頭像，空間足夠時附帳號名稱。`scene.instanceIcon` 另需 `instances.read`。不旋轉、不讀取帳號資料 |
| `portableRail` | `scene.rail(x,y,height)` 每頁一個，高度至少 160，原生寬 52 或 264。需 `ui.scene`、`instances.read`、`instances.select`。預設點選展開，展開後停留於某列可開啟 Mod、設定和資料夾，無刪除。整列 hover 需另行啟用。不可放入其他面板 |
| `scenePopovers` | `scene.popover` 傳回觸發區與子層，請保持相鄰。每頁最多 12 組，每組 1–32 層，不可巢狀放置或加入 rail。位置與延遲由啟動器控制。觸發區不發送 action，操作按鈕照常檢查權限 |
| `sceneCollections` | 用 `scene.collection` 多選或拖曳排序。收到事件後傳回更新的清單。 |
| `sceneScroll` | 用 `scene.scroll` 混排圖文與控制項。滾輪與鍵盤交給 Slint，預設不送出事件。 |
| `sceneGestures` | `scene.zone` 最多 32 個，必填 `alt` 與 `triggers`。`click` 與 `double` 互斥。`gesture` 僅更新狀態與檢視。用可見按鈕觸發 `action`，文件中 `gesture: true` 表示需要 `action` |

### 原生功能與最少權限

| 功能 | 權限與呼叫 |
| --- | --- |
| `changeEvents` | 每次繪製用 `ctx.observe` 訂閱所需變更。依主題檢查讀取權限。 |
| `nativeViews` | 點選時可選用 `ctx.native.open(page)` 指定內建工具，或 `ctx.native.dialog(kind)` 進入預設對話框。一般導覽用 `ctx.navigate` |
| `instanceDetails` | `instances.read` 加 `instances.details`。僅 `ctx.instances.current()` 附加 `lastPlayed`、`loaderVersion`（可為 null）、`notes`、`homeMessage` |
| `nativeActions` | 點選呼叫 `ctx.instances.openFolder(kind)`，需要 `instances.read` 與 `instances.openFolder`。`root`, `screenshots`, `mods`, `config`, `saves`, `logs`, `shaderpacks`, `resourcepacks` |
| `contentPages` · `modBatch` | 用 `content.read` 分頁，點選後批次啟用或停用另需 `mods.toggle`。 |
| `modMetadata` 與 `modToggle` | `content.read` 允許 `await ctx.mods.list()`。快取欄位缺少時改用檔名。啟用或停用另需 `mods.toggle`。點選後將目前完整檔名交給 `ctx.mods.setEnabled(nameOrNames, enabled)`，變更後重新載入 |
| `gamePreferences` | `settings.read` 讀取 `ctx.settings.get()`。`settings.write` 可寫單項或用 `patch` 一次送出多項。 |
| `officialExtensions` | 用 `extensions.read` 查詢 `ctx.extensions.official()` 的官方擴充功能名稱、ID 和安裝狀態 |
| `officialActions` | `ctx.extensions.open(id)` 需要 `extensions.read` 及真實點選，支援 blueprints、wardrobe、terrain。優先開啟已選取的替代頁。 |

`LuminaSettings` 所有欄位必有。`setWallpaperFps` 與 `setInstanceRailCentered` 控制啟動器。輔助預設含 `accessibilityEnabled`、`gameSystemLanguage`、`monochromeLogo`、`disableNarratorHotkey`、`showSplash`、`skipOnboarding`、`toggleSprint`、`toggleSneak` 和 `mouseSide`。每項用 `setXxx(value)`。`showSplash: true` 顯示閃爍標語。`mouseSide` 取 0/1/2，對應 F5、滑鼠 4、滑鼠 5，缺側鍵用 F5。含視野等輔助預設僅在未遊玩且未初始化的實例首次啟動時依遊戲版本套用。關閉預設仍可儲存。

### 選用的製作工具

- `projects` 列出每個範本的目錄、指令碼順序、圖片和權限。相對路徑以 `api/` 為起點。新專案優先用 `new` 複製完整範本，只取單一函式時請核對它使用的函式庫與圖片。
- `studio-native` 以雪景和底欄示範實例切換，`horizon` 以 `ctx.app.page` 區分首頁、模組、新增模組與設定，內部導覽使用 `ctx.router`。只在玩家搜尋、翻頁或主動重新整理結果時查詢目錄。
- 瀏覽器工坊 `api/tools/glass/` 可依固定背景取樣，匯出 `glass.png` 和圖層程式碼。只把 PNG 放入 `assets/`，用 `scene.image` 疊圖，讓帶有本地化標籤的 `scene.button` 接收點選。不要封裝工坊的瀏覽器程式碼。改變位置、尺寸或背景後重新匯出。
- 「匯出擴充套件」會將可見背景、玻璃與原生場景指令碼寫入 .lumina.json。使用 `ui.scene`、`instances.read`、`game.launch`。只有點選且選取的實例未變時才可啟動。整組裁切以保持折射對齊，自選背景不會自動取得 MIT 授權。
- `appearance` 的草稿可匯出為六個外觀欄位。寫入資訊清單的 `appearance` 並宣告同名權限後重新封裝。玩家在管理頁套用，擴充功能無法直接以草稿改寫宿主。

## 3　指令碼專案與事件

使用 Node.js 22.13+。原始資訊清單與普通 JavaScript 入口分開。新專案執行 `node api/sdk/cli.mjs new my-tool blank`。替換作者、ID、名稱、版本及權限。資訊清單只含已定義的欄位。

將下列兩段分別儲存為 `my-tool/lumina.json` 和 `my-tool/main.js`。這份零權限表單只接受主世界的兩個整數。輸入 `-9 80` 後按 Enter，應得到地獄方塊 `-2 / 10`。完整 `hello` 支援小數、雙向換算、貼上 XYZ 及 Java 版位置文字。保留此場景 `assets/` 內的 PNG 時，資訊清單須包含 `ui.scene`。

```json
{"api":1,"id":"garden.portal","version":"0.1.0","author":"Garden","name":{"zh-CN":"下界落点","zh-TW":"地獄落點","en":"Nether block"},"permissions":[]}
```

```js
/** @param {LuminaContext} ctx */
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
}
```

- 依檔名順序合併 `lib/*.js`，再接 `main.js`。每次事件都會重新執行。頂層註冊函式庫與事件處理函式，在 `main(ctx)` 讀寫資料。非同步操作使用 `async function main(ctx)` 與 `await`。一次回傳一個頁面。
- 先執行一般事件監聽器，再執行 `action:id`、`gesture:id`、`entry:id`、`collection:id` 或 `scroll:id`，最後呼叫 `main`。初次造訪為 `open`，環境變更為 `context`，手動更新為 `refresh`。僅於可見且設定 `refreshMs` 時收到 `tick`。
- 輸入草稿在 `ctx.form[id]`。省略初值保留草稿，送出成功後傳入空字串清空。開關和滑桿讀取 `event.value`。動態清單先記錄控制項 ID 對應的實際資料 ID，再次操作前檢查，避免選錯項目。
- `ctx.state` 是目前工作階段的 JSON 物件，離開頁面即捨棄。保留 `$routes` 給路由。跨次偏好用 `ctx.storage` 並要求 storage 權限。停用保留資料，套件內容變更後重新安裝會清空本機儲存資料。請勿儲存登入憑證或聊天權杖。
- 以 `ctx.t` 提供 zh-CN、zh-TW、en。資訊清單名稱和描述可用單一字串或包含全部三種語言的物件。佈景主題為 light、dark、oled。視窗尺寸採邏輯像素。

## 4　組合介面與自訂函式庫

- `ui.page` 最多 80 列，每列 1–4 項。使用 `ui.row` 和 `ui.span`，不要直接拼接內部繪製資料。互動 ID 在同頁須唯一，1–64 個字元，以英文字母開頭，另可使用數字、點、底線、連字號和冒號。避開 constructor 與 prototype。
- 整個視窗最小、預設、寬為 820 × 480、900 × 560、1080 × 680。原生佈景主題和 `contributes.window: "custom"` 使用整個視窗。預設場景和 WebView2 的 `ctx.window.height` 已扣 38，分別為 442、522、642。勿重複扣減 `insetTop`。
- `ui.scene` 需要同名權限。依 `ctx.window` 計算版面。畫布寬 320–1920，高 200–1200。最多 192 層、64 個輸入框。每條路徑最多 192 個指令，整頁 2048 個。PNG 放在 `assets/`，使用主檔名引用。
- 位移、縮放和透明度使用關鍵影格。旋轉僅用於圖形及圖片。用 `scene.sample` 將自訂曲線轉為有限影格，每層至多 64 個，共 768 個。時間嚴格遞增，範圍 0–10000 毫秒。變更 `play` 才會重播。減少動效時確保最後一格可操作。
- 使用 `node api/sdk/cli.mjs lib my-tool greeting` 建立新函式庫。工廠函式以 `lumina.define` 同步回傳介面，首次呼叫 `lumina.use` 時初始化。用 `lumina.register/call` 封裝指令，以 `lumina.on/emit` 在本次事件內傳遞訊息。函式庫與專案共用權限及配額，無法增加啟動器權限。
- `library` 非空時先執行 `node api/sdk/cli.mjs add my-tool color`，將 color 換成該欄位值。六個選用函式庫是 curve、layout、color、data、timeline、widget。封裝前檢查現有檔案，避免重複註冊。

### 移動原生控制項

只移動或改變形狀時保留控制項身分。以下範例申請 `["ui.scene", "instances.read", "instances.select"]`，直接放在 `main.js`。帳號本身只需 `ui.scene`。次選單收合時省略控制項圖層，展開時再放入配置。左鍵選單與右鍵快捷入口會隨帳號移動。

```js
function main(ctx) {
  const account = ctx.t({ "zh-CN": "账号菜单", "zh-TW": "帳號選單", en: "Account menu" });
  const controls = ctx.instances.list().slice(0, 4).map((item, i) =>
    scene.part("instance", 28, 96 + 58 * i, 400, 50, {
      instanceId: item.id, radius: 14, color: "#F5FBFF", fill: "#204156"
    }));
  return ui.scene([
    scene.account(28, 26, 208, 46, { alt: account, radius: 23, color: "#F5FBFF", fill: "#193447" }),
    controls
  ], { width: 456, height: 350, background: "#11293B" });
}
```

- `scene.account`、`scene.rail` 與 `scene.part` 合計最多 32 層。無指令碼事件、ID、triggers 或旋轉。帳號或部件設 `enabled: false` 僅顯示，完整實例列不接受選項。`scene.instanceIcon` 一律只顯示圖示。
- 讀取 `permissionsByTarget`。`instance` 需要有效 `instanceId` 與讀取、選取權限。`version` 需 `instances.read`，`launch` 需 `game.launch`。`logo`、`account`、`statusBar` 不需額外權限。
- `scene.part("camera", …)` 需要 `instances.read` 與 `instances.openFolder`。點選只開啟目前實例的螢幕擷取畫面資料夾，不可新增繫結。
- `content` 可選 `auto`、`icon`、`label` 或 `custom`。自繪時提供非空白 `alt`，可見內容與點選區必須重合。原生操作沿用 `contributes.bindings`，別以 `scene.zone` 遮擋點選。

### 右鍵點選帳號進入第三方衣櫥

將下方欄位合併到獨立 `ui.scene` 專案。選「安裝並套用」，或分別選取「皮膚與披風」頁面及帳號右鍵快捷操作。僅需 `ui.scene`，無須官方衣櫥。

```json
{"permissions":["ui.scene"],"contributes":{"pages":["wardrobe"],"bindings":{"account":{"context":"wardrobe"}}}}
```

帳號右鍵預設不跳轉。只選取衣櫥頁面不會新增快捷操作。啟用 `contributes.bindings.account.context` 為 `wardrobe` 的操作後，右鍵才會開啟所選衣櫥。移動或放進 `scene.popover` 時保留 `scene.account`。停用或改為 `default` 後不跳轉。

`blueprints` 和 `terrain` 也可獨立接管。`ctx.navigate` 與 `ctx.extensions.open` 採用玩家選擇。`ctx.native.open` 直達原版，需要對應官方模組。缺少必要模組或帳號時回傳 `unavailable`，不跳轉。

### 停留面板與列內展開

在 `blank` 宣告 `ui.scene`。先畫可見入口，另放相同大小的觸發區。`options.width` 和 `height` 是面板尺寸，子層座標從面板左上角計算。以下為停留時向右彈出的選單。改用 `trigger: "click", placement: "inline"` 即可點選推開下方內容。

```js
function main(ctx) {
  const text = ctx.t({ "zh-CN": "设置", "zh-TW": "設定", en: "Settings" });
  if (ctx.event.type === "action" && ctx.event.id === "prefs") ctx.navigate("settings");
  return ui.scene([
    scene.box(24, 28, 160, 44, { radius: 12, fill: "#244C60" }),
    scene.text(text, 40, 28, 128, 44, { color: "#FFFFFF" }),
    scene.popover("panel", 24, 28, 160, 44, {
      alt: text, width: 164, height: 60, trigger: "hover", placement: "right",
      layers: [scene.button("prefs", text, 10, 10, 144, 40)]
    }),
    scene.text("Minecraft", 24, 88, 160, 32, { color: "#F0FCFF" })
  ], { width: 416, height: 220, background: "#132C3C" });
}
```

`hover` 也接受點選與鍵盤，`context` 在放開右鍵時開啟。用 Esc、點選外部或換頁關閉。提供非空白 `alt`，面板 ID 不可與控制項重複。操作範例見 `api/examples/horizon/main.js` 的 `actionsFor`。

### 自訂全視窗與導覽

合併資訊清單欄位並使用以下進入點。獨立頁面與接管頁面都須傳入 `frame`，預設視窗禁止傳入。按鈕、透明拖移區使用相同畫布座標，2–8 個，不重疊不越界。關閉一個，最小化最多一個，按鈕寬高 24–128。至少一個透明拖移區，最小 48 × 16。自繪圖示用 `glyph: "none"` 和透明填色。宿主在頂層處理操作，無指令碼回呼。

```json
{"permissions":["ui.scene"],"contributes":{"window":"custom"}}
```

```js
function main(ctx) {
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
}
```

`ctx.navigation.items()` 依序傳回快照，`active`、`folded` 代表目前與摺疊狀態。`extensions.read` 另提供已安裝的官方工具與社群分頁。`community.<id>` 可能超過按鈕 ID 上限 64，使用短按鈕 ID，在 `state` 儲存對應關係。點選時核對目前快照，再把完整鍵傳給 `ctx.navigation.open`。分頁鍵 `create` 是藍圖，`ctx.navigate("create")` 是新增實例。

`wallpaper` 預設關閉。開啟後，透明區域顯示玩家目前套用的桌布與動效，沒有圖片時用 `background`。只需要 `ui.scene`。無法得知是否有桌布，也不能讀取像素或路徑。預覽只用模擬的 PNG 或本套件桌布。

### 工具入口與自建函式庫

將欄位併入含 `main.js` 的資訊清單。功能入口無須權限，可從社群管理頁、已套用的快捷操作或自訂按鈕開啟。中鍵只指向本套件宣告的入口。需要管理按鈕時，點選呼叫 `ctx.native.dialog("community")`。

```json
{"contributes":{"entries":[{"id":"packs","title":{"zh-CN":"资源包","zh-TW":"資源包","en":"Resource packs"}}],"bindings":{"version":{"middle":"entry:packs"}}}}
```

每個套件 1–8 個，ID 唯一且符合 `^[a-z][a-z0-9_-]{0,31}$`。標題是單一字串或完整三語物件，每種語言 1–36 字元。下列函式庫放在 `lib/tools.js`，在 `main` 用 `lumina.use("garden.tools").active("packs")` 判斷要顯示的工具。列出資源包檔案另需 `content.read`。

```js
lumina.mount("garden.tools");
lumina.define("garden.tools", ctx => {
  lumina.on("entry", event => { ctx.state.tab = event.id });
  /** @param {string} id */
  const active = id => ctx.state.tab === id;
  lumina.register("garden.active", active);
  return { active };
});
```

- 頂層 `lumina.mount` 可早於 `define`，至少一個鍵，去重後最多 128 個。每次執行先處理所有頂層宣告，再依首次要求的順序初始化函式庫。相依項使用 `use`。在回呼、工廠或 `main` 內呼叫 `mount` 會回報 `invalid_registration`。
- 唯讀 `entry` 事件依序觸發 `entry`、`entry:<id>` 與 `main`。可變更狀態或路由。只有主程式能附上目標實例 ID。啟動遊戲等操作另設可見按鈕。
- `ctx.navigation.entries()` 傳回唯讀 `{extension,name,id,title}` 陣列，預設僅見本套件。跨套件列出或開啟須有 `extensions.read`。訂閱 `ctx.observe("navigation")`。在 `action` 中核對兩個 ID 後呼叫 `ctx.navigation.openEntry(extension,id)`。預覽僅試本套件。

選用的專案根目錄檔案 `project.d.ts` 可透過全域介面合併提示參數與回傳型別。不要在執行時匯入，不放進 `lib/` 或套件。

```ts
interface LuminaLibraries {
  "garden.tools": { active(id: string): boolean }
}
interface LuminaCommands {
  "garden.active": (id: string) => boolean
}
```

### 固定標題，捲動工作清單

需要 `ui.scene` 與 `tasks.read`。只有清單參與捲動。訂閱 `tasks` 後重繪仍沿用同一個區域 ID。空清單也需保留至少一個子層。

```js
function main(ctx) {
  ctx.observe("tasks");
  const jobs = ctx.tasks.list();
  const layers = jobs.map((job, i) => scene.text(
    job.title + "  ·  " + (job.percent == null ? job.status : job.percent + "%"),
    8, i * 44, 724, 40
  ));
  if (!jobs.length) layers.push(scene.text("目前沒有工作", 8, 0, 724, 40));
  return ui.scene([
    scene.text("工作 · " + jobs.length, 24, 10, 740, 36, { size: 22 }),
    scene.scroll("jobs", 24, 54, 752, 330, {
      contentHeight: Math.max(330, layers.length * 44), layers
    })
  ], { width: 800, height: 400 });
}
```

- 檢視區最小 24 × 20，不大於場景。內容至少與檢視區一樣大，寬度預設與檢視區一致，最大 8192 × 16384。每區 1–128 層，每頁最多 8 區，含容器共 192 層。根層左上角限 ±1920、±1200。子層用非負區域座標，完整放在內容框內。保留順序，不可巢狀放入捲動區、浮層或實例列。
- 相同 ID 重繪後保留位置，縮小時自動限制範圍。需要定位時才改 `startX` 或 `startY`。Shift + 滾輪可水平捲動。內層清單或文件捲動至邊緣後由外層接手。捲軸覆蓋內容，右側與底部建議各留約 10 個邏輯像素。
- 需要依位置載入時設 `notify: true`。用 `lumina.on("scroll:jobs", (e, ctx) => { ctx.state.remaining = e.maxY - e.y })` 讀取剩餘高度。使用者停止捲動約 150 毫秒後才可能收到事件。`x/y/maxX/maxY` 使用場景單位。初次顯示、還原或指令碼定位均不送出。頁面忙碌或關閉時可能收不到。捲動沒有操作權限。

### 多選和拖曳排序

僅需 `ui.scene`。按住 Ctrl 切換、Shift 範圍選取，空白處拖曳框選。啟用 `reorder` 後拖曳控點移動一列，保留選取狀態。`duration` 0–500 毫秒，預設 160，遵循減少動態效果設定。停用列不可選取或主動拖曳。

```js
function main(ctx) {
  const { state, event } = ctx;
  state.ids ??= ["Oak", "Ice", "Snow"];
  state.selected ??= [];
  if (event.type === "collection" && event.id === "worlds") {
    state.selected = scene.mergeSelection(state.selected, state.ids, event.selected);
    if (event.change === "reorder") state.ids = scene.mergeOrder(state.ids, event.order);
  }
  return ui.scene([scene.collection("worlds", state.ids.map(id => ({ id, label: id })), {
    x: 20, y: 20, width: 420, height: 240, reorder: true, duration: 160,
    selection: "multiple", selected: state.selected
  })], { width: 460, height: 280 });
}
```

- 事件 `collection` 或 `collection:worlds`。`change` 取 `select`、`reorder`、`activate` 或 `context`。`item` 在空白開始或全選時可為空字串。僅排序提交完整 `order`。以可見按鈕要求宿主操作，啟用事件也無 `action` 權限。
- 篩選後以目前清單 ID 作為 `mergeSelection` 的第二參數。控制項僅接收可見選取項，`mergeOrder` 只取代參與排序的位置。每次重繪傳回新資料。
- 1–2048 列，每頁最多 8 個清單、共 4096 列。單次輸出上限 512 KiB。長文字分頁。清單可放入 `scene.popover`，不旋轉，不加 `backdrop`。

### 動態桌布和四格水紋

`api/sdk/motion.d.ts` 是資料結構，`api/sdk/motion.d.mts` 是創作工具宣告。用 Node 從 `api/sdk/motion.mjs` 匯入 `buildMotion`、`validateMotion`、`compileMotion`。只將運算圖寫入 `appearance.motion`。擴充功能執行時不呼叫這些工具，不執行逐幀 JS 或影片。運算子、通道與預算查 `api/reference/contract.json` 的 `motion`。

每層 1–60 FPS，預設 24。設定 → 外觀 → 動態桌布影格率可關閉或選 12/15/24/30/45/60，預設上限 30。實際取較低值並受可見區域預算限制。失去焦點、最小化、隱藏時停止，長時間不可見時回收大圖。關閉或減少動態效果時僅顯示靜態桌布。本機圖片取代套件桌布時隱藏原圖的區域動畫，還原後恢復。

在澄海副本中把 `assets/glimmer.png` 替換成 `api/art/ripples.png`，檔名用 `assets/ripples.png`。用下列物件替換整個 `appearance.motion`。

```json
{
  "nodes": [
    {"id":"cell","op":"mul","args":["$t",4]},
    {"id":"fade","op":"curve","args":["$t"],"keys":[[0,0.52],[0.25,0.84],[0.5,0.6],[0.75,0.26],[1,0.52]],"ease":"smooth"}
  ],
  "layers": [
    {"id":"ripples","kind":"sprites","source":"ripples","rect":[0.235,0.735,0.15,0.06],"durationMs":2000,"fps":12,"sheet":[2,2],"size":[1,1],"channels":{"tile":"cell","opacity":"fade"}}
  ]
}
```

### 訂閱變更、分頁和批次操作

- `ctx.observe("instances", "mods")` 在可見頁面每次繪製時重新訂閱。進入點與程式庫可多次呼叫，同名合併，不傳參數不改變本次訂閱。下次省略某項即取消。預設不監聽，不在背景輪詢，不補發歷史。
- `theme`、`navigation`、`requests` 無須額外權限。`accounts` 需要 `accounts.show`。`tasks`、`settings`、`instances`、`extensions` 需各自的 `.read`，`mods` 需 `content.read`。實例變更含執行狀態。模組僅回報宿主已知的變更，不監看任意目錄。 packs 需 `packs.import` 或 `packs.export`。
- 變更合併成 `{type:"change",topics:[...]}`，僅含唯讀主題名稱。依序呼叫 `lumina.on("change", fn)`、依 topics 順序的 `change:主題` 監聽器、`main`。重新讀取所需快照。沒有 `action` 權限。
- `await ctx.content.page("worlds", {offset:0,limit:32})` 與 `await ctx.mods.page({query:"fabric",enabled:true})` 皆須 `content.read`。後者可附上既有的標題和版本快取。每頁計一次非同步呼叫。
- `offset` 0–16384，`limit` 1–256 預設 64。`query` 去除前後空白後最多 80 個字元，依檔名進行不分大小寫的字面比對。省略 `enabled` 時不篩選狀態。先依小寫檔名，再依原名排序。取 `items`，`next` 為下一頁 offset，`null` 結束。篩選變更時歸零。最多掃描 16384 項，`truncated` 為真時 `total` 只反映掃描範圍。小型目錄的 `list` 超過 1024 個符合項目或掃描不完整時會回報 `too_large`。
- `modPageMetadata` 下只有 `ctx.mods.page({metadata:true})` 另需 `instances.read`，每頁 1–64，預設 64，目錄超過 16384 項回報 `too_large`。query 也查名稱、別名、模組 ID 和作者。更新欄位只取可靠快取，圖示繪製另需 `ui.scene + catalog.read`。
- 批次啟用或停用另須 `mods.toggle`。用 `scene.collection` 記錄選取狀態，點選可見按鈕後核對實例與完整檔名，再呼叫一次 `ctx.mods.setEnabled(names, false)`。單一字串或 1–64 個檔名，總計 ≤8192 UTF-8 位元組。保留 `.jar` 和 `.jar.disabled`。忽略大小寫與停用後綴時不允許重名。一次提交整組，任一目標無效即拒絕整組。變更後重新讀取。完整流程見 `#launcher/batch`。

### 操作任意實例

`targetInstances` 使用 `instances.read`。每次繪製依 `ctx.instances.list()` 提供的實際 ID 重新取得控制代號，失效時 `no_instance`。名稱可重複，順序可變。只把穩定 ID 存入 `ctx.state`。

```js
async function inspectMods(ctx, id) {
  const scope = ctx.instances.at(id);
  const page = await scope.mods.page({ metadata: true, limit: 32 });
  return { instance: scope.info(), state: scope.game.state(), page };
}
```

- 上例另需 `content.read`。`scope` 沿用 profile、memory、configure、duplicate、setJava、setMemoryMode、openFolder、game、content、mods 及匯出用 packs。簽章、附加權限與手勢規則相同。`scope.mods` 無 current、open、openVersions。
- 只有 `scope.open(section)` 同時選取並跳轉。真實點選，另需 `instances.select`。目標為 overview、instanceSettings、mods、modSearch、export、changeLoader。不再呼叫 select。
- `modFileLocation` 的 `ctx.mods.reveal(name)` 或 `scope.mods.reveal(name)` 需要 `instances.read + instances.openFolder + content.read` 及點選。只傳入同一實例的完整檔名，保留 `.disabled`。

### 設定、Java 與記憶體

`settingsPatch` 的寫入每次點選只呼叫一個方法。`ctx.settings.set(key, value)` 與專用設定方法等效。用 `ctx.observe("settings", "requests")` 讀回狀態。

`defaultIsolation` 與 `isolated` 只儲存隔離偏好，不自動移轉或合併既有目錄。`verboseLogs` 只設定詳細記錄偏好，無法隱藏所有提示。

```js
function saveSize(ctx) {
  if (ctx.event.type === "action" && ctx.event.id === "save") {
    ctx.settings.patch({ fullscreen: false, windowWidth: 1280, windowHeight: 720 });
  }
}
```

- 只送出 `LuminaSettingsPatch` 內的變更。空物件、未知項、null、巢狀 patch、唯讀 proxyMode、curseforgeAvailable、java、network 會使整組失敗。`ctx.window.resetSize()` 用 `settings.write`。`ctx.settings.openDataFolder()` 只用 `data.openFolder`。
- `javaRuntimes` 使用 `settings.read`。`await ctx.java.list()` 回傳本次執行有效的執行環境 ID。`await ctx.java.choices(major)` 支援 8/11/16/17/21/25。另加 `java.manage` 可點選 scan、import、install(major, vendor) 或 cancel。只傳入回傳且未安裝的廠商。cancel 僅取消 Java 下載。進度讀取 `ctx.settings.get().java`。
- `memoryPlanning` 使用 `instances.read + instances.details` 讀取 `await ctx.instances.memory()`。`mb` 為有效上限，`automatic` 為自動，`overridden` 表示實例有獨立覆寫。另加 `instances.write` 用 `setMemoryMode("auto")` 強制自動、`"inherit"` 移除覆寫，固定值用 `configure({maxMemoryMb:4096})`。`setJava(id)` 另需 `settings.read`，null 還原自動。`configure({isolated:true})` 單獨隔離實例。
- `networkDiagnostics` 使用 `settings.read + settings.write`。點選時呼叫 `ctx.network.check()`、`probeRoutes()` 或 `saveReport()`，讀取 `ctx.settings.get().network`。測速只在 downloadStrategy 為 auto 時可用，報告在 reportReady 時可在本機儲存。擴充功能拿不到報告內文、憑證或路徑。系統操作名稱為 system，實例設定為 configure，官方入口為 official。

### 帳號切換器

- 只移動目前帳號選單用 `scene.account`，僅需要 `ui.scene`。將多帳號切換器放在 `contributes.pages: ["accounts"]` 時，依 `accountSlots` 處理。取代頁面本身不會授予帳號權限。
- `accounts.show` 允許 `ctx.accounts.list()`、`current()` 及訂閱 `accounts`。每項只有暫時 id、current、reauth。current() 可為 null。不要持久儲存或記錄 ID。
- `scene.accountSlot(id,"full",x,y,w,h)` 需要 `ui.scene + accounts.show`。name、avatar 或 full 由主程式繪製，不傳回身分資料，沒有點選行為。另放按鈕。點選時依上次繪製的列號取得暫時 ID，再以 list() 核對。
- 僅已登入的其他帳號可使用 `ctx.accounts.select(id)`，另需 `accounts.select`。目前帳號停用切換。reauth 時用 `ctx.accounts.add()` 回到原生登入。要開啟指定衣櫥可用 `ctx.accounts.wardrobe(id)`，不會切換目前帳號。後兩者只需要 `accounts.show` 和點選。

### 設定實例與讀取要求結果

- `instanceProfiles` 用 `instances.read + instances.details` 讀取 `await ctx.instances.profile()`，只針對目前實例。遊玩時長以秒計，時間採用 UTC，自動配置記憶體上限是建議值。不含位址、路徑或原始 JVM 參數。圖示鍵由 `await ctx.instances.icons()` 提供，只需要 `instances.read`。已知鍵可用 `scene.minecraftIcon("mc:grass",24,24,48,48)` 繪製，只需要 `ui.scene`。
- 寫入另加 `instances.write`。點選時核對實例，呼叫 `ctx.instances.configure(patch)` 或 `duplicate(name)`。副本名稱和實例名稱去除兩端空白後為 1–64 個字元。安裝或切換版本時請等待。遊戲中可儲存供下次啟動使用的偏好，複製須等遊戲結束。
- 對照 `LuminaInstancePatch`，只送出已變更的可寫欄位。空物件、null 和其他欄位無效。notes 可換行，最多 1024 個字元。homeMessage 單行 128。記憶體兩端 512–32768 MiB，間距 256，下限不得大於上限。只改一項也要和另一端的有效值比較。
- `requestResults` 無須額外權限。每次繪製訂閱 requests，`ctx.requests.last()` 最初為 null。依 sequence 去重，action 是按鈕 ID。accepted 表示通過檢查並受理，failed 讀取 code。下載進度另查工作。通知可能合併。切換頁面或實例後重新計算，從子頁返回並還原原草稿時恢復該筆紀錄。change 不可觸發操作。
- 以下片段只需要 `instances.read`、`instances.details` 和 `instances.write`。

```js
async function main(ctx) {
  ctx.observe("instances", "requests");
  const { instances, state: s, event } = ctx;
  if (!instances.current()) return ui.page(ctx.extension.name, [ui.text("—")]);
  const item = await instances.profile();
  if (event.type === "action" && event.id === "star" &&
      s.id === item.id && s.star === item.favorite) {
    instances.configure({ favorite: !item.favorite });
  }
  s.id = item.id;
  s.star = item.favorite;
  const result = ctx.requests.last();
  const status = result?.action === "star" ? result.code || result.status : "";
  const label = item.favorite ? ctx.t({ "zh-CN": "取消收藏", "zh-TW": "移除最愛", en: "Unfavorite" })
    : ctx.t({ "zh-CN": "收藏", "zh-TW": "加入最愛", en: "Favorite" });
  return ui.page(item.name, [ui.button("star", label), ui.text(status || "—")]);
}
```

### 遊戲狀態、存檔與排序

- `gameControl` 用 `instances.read` 查詢 `ctx.game.state()`，未選實例為 null。idle 允許啟動，starting 才能 `cancelStart()`，running 才能 `stop()`，cancelling 等待。取消與停止另需 `game.control`。
- `worldLaunch` 使用 `instances.read + content.read`。`await ctx.game.worlds()` 傳回 supported 及最多 256 個 {id,name}。不支援或回報 unavailable 時保留一般啟動。直達另須 `game.launch`。點選後核對實例與暫時 ID，再傳給 `ctx.game.playWorld(id)`。不可傳名稱或路徑，不永久保存 ID。
- `instanceOrder` 使用 `instances.read + instances.reorder`。拖曳先在 collection 事件暫存順序。另一次 action 核對原清單後呼叫 `ctx.instances.move(id,before)`。before 是移動後緊接其後的實際實例 ID，移至整份清單末尾才傳 null。每次移動一個。

### 已安裝模組的詳細資料、選版及資源回收筒

`localModDetails` 及 `modVersions` 使用 `instances.read + content.read`。單獨接管 `localMod` 或 `modVersions` 另須 `ui.scene`。從 `ctx.mods.page()` 取得正確檔名，包含 .jar.disabled。點選後用 `ctx.mods.open(name)` 或 `ctx.mods.openVersions(name)`。不可直接導覽或繫結這兩頁。`ctx.native.open` 只能從對應頁面暫時開啟原版。下例僅另加鎖定權限。

```json
{"permissions":["ui.scene","instances.read","content.read","mods.manage"],"contributes":{"pages":["localMod"]}}
```

```js
async function main(ctx) {
  const name = ctx.mods.current();
  if (!name) return ui.scene([scene.text(ctx.extension.name, 24, 24, 600, 32)]);
  const mod = await ctx.mods.detail(name);
  const target = JSON.stringify([ctx.instances.current()?.id, name, mod.pinned]);
  if (ctx.state.target === target && ctx.event.type === "action" && ctx.event.id === "pin")
    ctx.mods.setPinned(name, !mod.pinned);
  ctx.state.target = target;
  ctx.observe("mods", "instances");
  const label = mod.pinned
    ? ctx.t({ "zh-CN": "解除锁定", "zh-TW": "解除鎖定", en: "Unpin" })
    : ctx.t({ "zh-CN": "锁定版本", "zh-TW": "鎖定版本", en: "Pin version" });
  return ui.scene([
    scene.text([...(mod.title || name)].slice(0, 100).join(""), 24, 24, 580, 42),
    scene.document("about", mod.description, 24, 96, 844, 404),
    scene.button("pin", label, 644, 24, 224, 42)
  ]);
}
```

- `ctx.mods.current()` 只在上述兩頁提供檔名。`detail(name)` 按需取得本機資訊。project 可能為 null，不可依標題或 modId 猜測專案。非空圖示用 `scene.art` 時另須 `catalog.read`。
- `await ctx.mods.versions(name,{limit:8})` 另須 `catalog.read`。宿主確認來源與相容性，query 最多 80 個字元，offset 0–16384，limit 1–64，預設 20。依 next 翻頁至 null。
- `modIdentification` 在 `instances.read + content.read + catalog.read + mods.identify` 下支援 `ctx.mods.identify(name, source)`。點選時傳入一個已安裝檔案的完整檔名。source 預設 modrinth，僅在可用時傳入 curseforge。主程式只提交指紋資訊，指令碼無法取得檔案、指紋及金鑰。監聽要求結果及 mods，重新讀取 `(await ctx.mods.detail(name)).project`。已有有效的同來源紀錄時重用，配對失敗為 not_found。
- `modActions` 的 `setPinned(name,pinned)`、`trash(name)` 及 `restore(name)` 在兩項讀取權限外需要 `mods.manage`。先用 `await ctx.mods.trashPage()` 重新讀取檔名再還原。勿猜測自動編號的名稱，同名回報 already_installed。不可永久刪除。每項操作皆須分別點選。
- `update(name)` 或 `installVersion(name,fileId)` 另加 `catalog.read + content.install`。取 versions 中所選的 id。mod_pinned 先單獨解除鎖定，no_update 讓玩家選版，not_found 更新來源。移至資源回收筒、還原及換版須先離開遊戲。換版保留停用狀態，完成後重新讀取清單。

### 遊戲版本與安裝

- `minecraftVersions` 與 `loaderVersions` 需要 `versions.read`。`await ctx.versions.minecraft({channel:'release'})` 也支援 snapshot、history、fools，省略 channel 代表全部。將正確 id 傳給 `await ctx.versions.loaders(id, 'fabric')`。另有 quilt、forge、neoforge。query 最多 80 字元，offset 0–16384，limit 1–128，預設 40。依 next 翻頁至 null。stale 僅供瀏覽，unsupported 代表確定不支援。
- `gameInstall` 需要 `versions.read + game.install`。點選後 `ctx.install.create({name,mcVersion})` 建立原版，有載入器時一併傳入 loader 與 loaderVersion。實例名稱去除前後空白後為 1–64 字元。`ctx.install.loader(loader,version)` 另需 `instances.read`，限目前實例，不能更換系列或移除。

### 搜尋、選取檔案及安裝

- `catalogFilters` 只用於 `search`。`gameVersions` 1–12 項，`loaders` 1–8 項，去重前計數。同組任選，跨組同時符合。省略未限組，禁止空陣列、null 及同名單複數並存。`files` 和 `versions` 仍用單值。
- `installedProjects` 的 `await ctx.catalog.installed(items, instanceId)` 需 `catalog.read + content.read + instances.read`。傳入 1–64 個模組搜尋結果或正式 `{source,id}`。僅查指定實例本機，順序與重複保留，null 表示尚無可靠綁定。`status.installed` 包含同專案或同名檔案，`exact` 需檔案 ID 或內容驗證。`installedFileId` 僅同來源已知，`enabled` 為 null 表示無檔案。

- `catalogSources`、`catalogPages` 使用 `catalog.read`。從 `await ctx.catalog.sources()` 選擇。預設 modrinth。僅宿主取得授權時可用 curseforge，不要索取金鑰、代查或自動切換來源。切換來源清空舊資料與識別碼。`categories(type,source)` 傳回來源的分類 ID。`search(text,{type,source})` 透過 gameVersion 和 loader 篩選，limit 1–20，預設 10。CurseForge 使用十進位正整數字串 ID，offset + limit ≤ 10000。
- `await ctx.catalog.versions(project.id,{source:project.source})` 傳回專案檔案。query 最多 80 個字元，offset 0–16384，limit 1–64，預設 20。依 next 翻頁，不要自行推算。CurseForge 關鍵字搜尋範圍超過 250 筆時，應指定遊戲版本或載入器。files 超過 32 筆回報 too_large。
- `contentInstall` 需要 `catalog.read + content.install`。整合包由 `ctx.install.modpack` 下載。另有 `packs.import` 時自訂預覽，否則使用啟動器預覽。模組、光影包、資源包用 `ctx.install.content`，另需 `instances.read`。可指定已授權實例。僅模組允許 dependencies，預設 true，要求遊戲與載入器都相符。檢查狀態另需 `content.read`。

選取時存入 `ctx.state.choice`，保留 file.source、file.projectId、file.id 作為 fileId、project.type 與顯示的目標實例 ID。下例只安裝至先前顯示的目前實例。在 `main` 內呼叫 `await requestInstall(ctx,ctx.state.choice)`。

```js
async function requestInstall(ctx, choice) {
  if (ctx.event.type !== "action" || ctx.event.id !== "install" || !choice) return;
  const { source, projectId, fileId, type, instanceId } = choice;
  if (type === "modpack") {
    ctx.install.modpack({ source, projectId, fileId });
    return;
  }
  if (ctx.instances.current()?.id !== instanceId) return;
  const status = await ctx.catalog.status(projectId, fileId, { source, type, instanceId });
  if (status.compatible && !status.installed && !status.busy)
    ctx.install.content({ source, projectId, fileId, type, instanceId });
}
```

每個 `ctx.install` 呼叫使用一次真實 `action` 並傳回 void。啟動器核對後直接排入佇列。用 `tasks.read`、`ctx.observe("tasks")` 和 `ctx.tasks.list()` 更新進度。取消需要 `tasks.cancel` 及一次單獨點選。

`taskMetrics` 中 `ctx.tasks.summary().total` 為工作數，running 和 active 同義。downloadedBytes、totalBytes、speedBps 只彙總執行中的位元組工作。沒有此類工作或總量不全時 totalBytes 為 null。單項讀取 unit、done、total、speedBps。fraction 取 0–1，未知時顯示 downloaded 文字。

### 整合包匯入與實例匯出

`packWorkflows` 訂閱 `ctx.observe("packs")`。`packs.import` 允許點選 `ctx.packs.pick()` 選取 .mrpack 或 .zip。資源下載仍需 `content.install + catalog.read`。只有 ready 提供 pack。不可把要求受理當作建立成功。

桌面版選用你的 `importModpack` 頁面並授予 `packs.import` 後，使用者可將 `.mrpack` 或 `.zip` 拖入視窗。用 `ctx.observe("packs")` 監聽，再用 `await ctx.packs.preview()` 讀取預覽。主程式不會自動安裝或傳出路徑。再次拖入不會覆蓋待確認的套件。

```js
async function reviewPack(ctx) {
  ctx.observe("packs");
  const draft = await ctx.packs.preview();
  const id = ctx.event.type === "action" ? ctx.event.id : "";
  if (id === "pick") ctx.packs.pick();
  if (id === "import" && draft.pack && ctx.state.packId === draft.pack.id) {
    ctx.packs.import(draft.pack.id, { pinMods: true });
  }
  ctx.state.packId = draft.pack?.id ?? null;
  return draft;
}
```

- `name` 可省略，自訂名稱去除頭尾空白後單行 1–64 字元。`pinMods` 預設 true。`discard()` 取消進行中的選取、下載、匯入，或清空靜止草稿。只在點選時執行。保留原始檔、已建立的實例及原選取項。
- `packs.export + instances.read` 允許 `ctx.packs` 或 `scope.packs` 操作匯出清單。`await entries({folder, offset, limit})` 用目錄 ID，根目錄省略或傳 null。offset 0–65535，limit 1–128，預設 64。parent、next 可為 null。
- `await select(ids, checked, options)` 接受 1–256 個相異 ID，依序套用。上層覆寫下層，顯示時 mixed 優先於 checked。`undo(options)` 復原一步，`reset(options)` 還原預設。三者只改暫存勾選並回傳新頁，可由 collection 事件呼叫。
- 點選時呼叫 `export(format)`，傳入 modrinth、curseforge、prism 或 files。玩家選擇儲存位置。`cancelExport()` 取消匯出並保留勾選。重讀 entries 的 status、code、report。頁面關閉或替換後重新取得 ID。匯入匯出不回傳路徑、檔案內容或憑證。

### 自訂資源詳細資料及返回

`pageSheets` 支援 contentDetail、createInstance、changeLoader、taskCenter 及 importModpack。後四項可直接 `ctx.navigate`。詳細資料需要專案資訊，點選後用 `ctx.catalog.open(id,type,source)`，不可直接 navigate 或繫結該名稱。下例為唯讀詳細資料，合併資訊清單後由玩家選擇此頁。

```json
{"permissions":["ui.scene","catalog.read"],"contributes":{"pages":["contentDetail"]}}
```

```js
async function main(ctx) {
  const ref = ctx.catalog.current();
  if (!ref) return ui.scene([scene.text(ctx.extension.name, 24, 24, 600, 32)]);
  const info = await ctx.catalog.detail(ref.id, ref.source);
  return ui.scene([
    info.icon && scene.art(info.icon, 28, 24, 52, 52, { alt: info.title }),
    scene.text(info.title, 96, 24, 720, 52, { size: 22 }),
    scene.document("about", info.body, 28, 96, 844, 410, { size: 16 })
  ]);
}
```

- `catalogDetails` 的 current() 僅於詳細資料頁傳回專案。detail 提供 body、license、gallery、hasWiki。file 傳回 filename 及 dependencies。changelog 依需求查詢。openLink 需要點選，目標 project、wiki、changelog，只有最後一種要求 fileId，不傳網址。
- `documentSections` 提供 `info.blocks`。只對原始 `info.body` 執行 `slice(start,end)`，依 UTF-16 擷取，包含起點、不含終點。heading 階層 1–6，list 深度 1–8，其餘為 paragraph、quote、code、rule。rule 的範圍為空。最多 256 段，陣列為空時顯示全文。內文和更新記錄都是純文字。
- `catalogArtwork` 使用 `scene.art` 繪製非空的 icon 與 gallery.art，每個場景最多 32 個不同代碼。`sceneDocuments` 使用 `scene.document` 顯示可捲動選取的純文字，每項最多 32768 個 UTF-8 位元組，每場景 8 份。不可把內文當作 HTML 執行。
- `ctx.navigation.canGoBack()` 為 true 時回應返回點選，呼叫 `ctx.navigation.back()`。上一頁還原 state 與 form，並收到 context。`ctx.native.open("contentDetail")` 僅限已開啟的詳細資料。`ctx.native.dialog` 直接開啟原生介面。檔案選擇使用系統對話框。

## 5　權限與服務

- 每個 action 最多要求一項主要操作，另可送出一則 toast。切換實例、啟動、加入、修改設定、匯出和取消工作均須玩家觸發。切換後等下一次 context 再讀取。要求送出後不要宣稱已完成。
- `network` 搭配 1–8 個公用 HTTPS 來源 `origins`。小寫網域，不附路徑、尾斜線或預設連接埠。只用 `ctx.net.get/post` 傳輸 JSON。請勿使用重新導向、自訂標頭、回送或內網位址。檢查服務回應，按照資料處理。
- `servers.status` 或 `game.join` 搭配 1–16 個 `servers` 位址，呼叫時完全相符。Java 版狀態查詢預設 25565，不查 SRV。遊戲邀請須由接收方主動點選加入。
- 訪客工作階段只放在 `ctx.state`。斷線可重試讀取，送出訊息或邀請失敗時保留草稿，請勿自動重送。範例服務為臨時訪客服務，不驗證 Minecraft 身分，不提供內網穿透。
- 請勿使用官方憑證、CurseForge 金鑰、系統指令、任意檔案、DOM、fetch、require 或動態下載的指令碼。預覽和啟動器都透過公開介面操作。

## 6　資源配額與驗收

每事件合計最多 12 次非同步要求，其中 GET、POST 和伺服器狀態合計最多 4 次。指令碼約 400 毫秒，含等待上限 18 秒。state、storage、form 各 64 KiB，指令碼 256 KiB，style.css 96 KiB。排除桌布與素材的 Base64 內容後，套件限 512 KiB。素材最多 32 張 PNG，單張 ≤1920 × 1200，共 4,194,304 像素和 2,097,152 個 Base64 字元。

Minecraft、Fabric、Quilt、Forge、NeoForge、Modrinth、CurseForge 各來源獨立限流，每套件每分鐘 12 次，所有套件合計 30 次。對於 Modrinth，目錄連線、詳細資料要求與 `ctx.net` 直連 `api.modrinth.com` 共用同一額度。快取命中和合併等待僅計入事件呼叫。429 共用 1–300 秒冷卻時間，預設 60，依 Retry-After 等待後再試。

```sh
node api/sdk/cli.mjs check my-tool
node api/sdk/cli.mjs preview my-tool
node api/sdk/cli.mjs pack my-tool garden.portal.lumina.json
node api/sdk/cli.mjs check garden.portal.lumina.json
```

預覽自訂服務時，將只含虛構資料的 `mock.json` 放在 `lumina.json` 旁。它僅供本機 preview 讀取，不會封裝。先宣告相應權限、位址與來源。以完整 URL 及方法比對，忽略 POST 內容。可用 `error` 取代 `json` 測試失敗。訪客服務可對應 `social.origin` 與 `social.server`。請參閱「偵錯與封裝」或 `api/sdk/fixtures.mjs`。

在本機開啟預覽，按 Ctrl+C 結束。檢查空清單、錯誤、三種視窗尺寸、三語、深淺佈景、減少動效、工作取消和重啟。僅在獲授權的測試環境驗證實際服務或遊戲。交付時列出可執行檔案、所需權限、已執行的測試、模擬與實機各自涵蓋的範圍。預覽通過無法證明已實際連線或啟動。

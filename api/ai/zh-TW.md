# Lumina API 1 · AI 開發手冊

為玩家開發可安裝的社群擴充功能。先確認目標、資料來源、授權範圍與驗收方式。既有專案要保留原本的邏輯、素材、使用者修改與穩定 ID。新專案從最接近的範例開始。以下路徑均以公開儲存庫根目錄為準。

## 1　先查介面

1. 查看 `api/ai/index.json` 的分類和範例，只讀取這次任務需要的內容。
2. 執行下方查詢。結果陣列的 `params` 列出順序、型別和選用標記，`result` 解釋回傳值，`errors` 提示錯誤處理，`related` 提供後續查詢名稱。`gesture: true` 代表須由玩家操作觸發。
3. 用 `types` 查回傳型別與欄位。`fields[].optional` 表示屬性可省略，`type` 中的 null 表示值可能為空。再對照 `api/sdk/lumina.d.ts` 和 `api/sdk/scene.d.ts` 查物件欄位和回呼簽章。原始參考在 `api/reference/*.json`，文字陣列依序為簡中、繁中、英文。封裝規則見 `api/sdk/manifest.schema.json` 和 `api/sdk/validate.mjs`。
4. 查無介面時，先用公開的基礎方法組合本機函式。若缺少啟動器功能，說明限制，請勿虛構權限、呼叫名稱或透過修改宣告假裝已實作。

```sh
node api/sdk/cli.mjs docs ctx.game.join --lang zh-TW --json
node api/sdk/cli.mjs docs scene.sample --lang zh-TW --json
node api/sdk/cli.mjs docs kit.curve --lang zh-TW --json
node api/sdk/cli.mjs types LuminaStatus --lang zh-TW --json
```

## 2　選擇起點

| 目標 | 專案或入口 |
| --- | --- |
| 傳送門座標 | `hello` 以 `ui.scene` 繪製兩座浮島。換算見 `main.js`，版面與動效見 `lib/portal.js` |
| 零權限表單 | 以 `blank` 起步，回傳 `ui.page`。下方提供最小實作 |
| 重做主介面、分欄、切換頁面 | `studio-native` 或 `horizon`，回傳 `ui.scene`，內部路由用 `ctx.router` |
| 搜尋、分頁、逐列進場 | `workbench`，用 `widgetKit` 組合控制項、`timelineKit` 編排動畫 |
| 入場編排 | `motion-lab` 編輯實例清單、快捷選單和通知的時長、錯開間隔與節奏。拖曳時間軸逐格預覽，複製原生 JS |
| 方塊星曆 | `orbit` 拖曳遊戲時間查看晝夜和月相，選好拍攝時刻後複製 `/time set` 指令 |
| 修改原生強調色、圓角、欄位 | `appearance`，玩家在管理員中套用 |
| 實例、內容清單、材料 | `instance-kit` 或 `materials` |
| 伺服器人數、公告、直接加入 | `server`，區分遊戲位址和 HTTPS 來源 |
| 好友、私訊、頻道及邀請 | `social`，服務協定與本機驗證見 `api/examples/social-service/README.md` |

預設只使用 Slint 原生介面。只有作者明確選用 WebView2 時，才宣告 `ui.webview2`、撰寫非空白的 `style.css`、參考 `api/sdk/designs.d.ts` 並回傳 `ui.webview2`。原生專案不加入網頁相依套件。獨立瀏覽器預覽僅模擬互動。

### 選用的製作工具

- `projects` 列出每個範本的目錄、指令碼順序、圖片和權限。相對路徑以 `api/` 為起點。新專案優先用 `new` 複製完整範本，只取單一函式時請核對它使用的函式庫與圖片。
- `studio-native` 以雪景和底欄示範實例切換，`horizon` 用 `ctx.router` 管理首頁、實例庫、資源、工作和偏好。只在玩家搜尋、翻頁或主動重新整理結果時查詢目錄。
- 瀏覽器工坊 `api/tools/glass/` 可依固定背景取樣，匯出 `glass.png` 和圖層程式碼。只把 PNG 放入 `assets/`，用 `scene.image` 疊圖，讓帶有本地化標籤的 `scene.button` 接收點選。不要封裝工坊的瀏覽器程式碼。改變位置、尺寸或背景後重新匯出。
- 「匯出擴充套件」會將可見背景、玻璃與原生場景指令碼寫入 .lumina.json。使用 `ui.scene`、`instances.read`、`game.launch`。只有點選且選取的實例未變時才可啟動。整組裁切以保持折射對齊，自選背景不會自動取得 MIT 授權。
- `appearance` 的草稿可匯出為六個外觀欄位。寫入資訊清單的 `appearance` 並宣告同名權限後重新封裝。玩家在管理頁確認套用，擴充功能無法直接以草稿改寫宿主。

## 3　專案與事件

使用 Node.js 22.13+。原始資訊清單與普通 JavaScript 入口分開。新專案執行 `node api/sdk/cli.mjs new my-tool blank`。替換作者、ID、名稱、版本及權限。資訊清單只含已定義的欄位。

將下列兩段分別儲存為 `my-tool/lumina.json` 和 `my-tool/main.js`。這份零權限表單只接受主世界的兩個整數。輸入 `-9 80` 後按 Enter，應得到地獄方塊 `-2 / 10`。完整 `hello` 支援小數、雙向換算、貼上 XYZ 及 Java 版位置文字。保留 `assets/` 內的 PNG 時，資訊清單須包含 `ui.scene`。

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
- 先執行 `lumina.on` 對應的處理函式，其次是選用的 `action:控制項ID`，最後執行 `main`。首次進入為 `open`，玩家互動為 `action`，環境變更為 `context`，手動重新整理為 `refresh`。只有設定 `refreshMs` 後，目前可見頁面才會收到 `tick`。預設不輪詢。
- 輸入草稿在 `ctx.form[id]`。省略初值保留草稿，送出成功後傳入空字串清空。開關和滑桿讀取 `event.value`。動態清單先記錄控制項 ID 對應的實際資料 ID，再次操作前檢查，避免選錯項目。
- `ctx.state` 是目前工作階段的 JSON 物件，離開頁面即捨棄。保留 `$routes` 給路由。跨次偏好用 `ctx.storage` 並要求 storage 權限。停用保留資料，套件內容變更後重新安裝會清空本機儲存資料。請勿儲存登入憑證或聊天權杖。
- 以 `ctx.t` 提供 zh-CN、zh-TW、en。資訊清單名稱和描述可用單一字串或包含全部三種語言的物件。佈景主題為 light、dark、oled。視窗尺寸採邏輯像素。

## 4　組合介面與自訂函式庫

- `ui.page` 最多 80 列，每列 1–4 項。使用 `ui.row` 和 `ui.span`，不要直接拼接內部繪製資料。互動 ID 在同頁須唯一，1–64 個字元，以英文字母開頭，另可使用數字、點、底線、連字號和冒號。避開 constructor 與 prototype。
- `ui.scene` 需要同名權限。依 `ctx.window` 計算版面。畫布寬 320–1920，高 200–1200。最多 192 層、64 個輸入框。每條路徑最多 192 個指令，整頁 2048 個。PNG 放在 `assets/`，使用主檔名引用。
- 位移、縮放和透明度使用關鍵影格。旋轉僅用於圖形及圖片。用 `scene.sample` 將自訂曲線轉為有限影格，每層至多 64 個，共 768 個。時間嚴格遞增，範圍 0–10000 毫秒。變更 `play` 才會重播。減少動效時確保最後一格可操作。
- 使用 `node api/sdk/cli.mjs lib my-tool greeting` 建立新函式庫。工廠函式以 `lumina.define` 同步回傳介面，首次呼叫 `lumina.use` 時初始化。用 `lumina.register/call` 封裝指令，以 `lumina.on/emit` 在本次事件內傳遞訊息。函式庫與專案共用權限及配額，無法增加啟動器權限。
- `library` 非空時先執行 `node api/sdk/cli.mjs add my-tool color`，將 color 換成該欄位值。六個選用函式庫是 curve、layout、color、data、timeline、widget。封裝前檢查現有檔案，避免重複註冊。

## 5　權限與服務

- 每個 action 最多要求一項主要操作，另可送出一則 toast。切換實例、啟動、加入、修改設定、匯出和取消工作均須玩家觸發。切換後等下一次 context 再讀取。要求送出後不要宣稱已完成。保留啟動器確認、離開與還原入口。
- `network` 搭配 1–8 個公用 HTTPS 來源 `origins`。小寫網域，不附路徑、尾斜線或預設連接埠。只用 `ctx.net.get/post` 傳輸 JSON。請勿使用重新導向、自訂標頭、回送或內網位址。檢查服務回應，按照資料處理。
- `servers.status` 或 `game.join` 搭配 1–16 個 `servers` 位址，呼叫時完全相符。Java 版狀態查詢預設 25565，不查 SRV。遊戲邀請須由接收方主動點選加入。
- 訪客工作階段只放在 `ctx.state`。斷線可重試讀取，送出訊息或邀請失敗時保留草稿，請勿自動重送。範例服務為臨時訪客服務，不驗證 Minecraft 身分，不提供內網穿透。
- `ctx.catalog` 用於 Modrinth。請勿使用官方憑證、CurseForge 金鑰、系統指令、任意檔案、DOM、fetch、require 或動態下載的指令碼。預覽和啟動器都透過公開介面操作。

## 6　資源配額與驗收

每次事件最多 4 個非同步要求，指令碼執行時間約 400 毫秒，含等待上限 18 秒。state、storage、form 各 64 KiB。指令碼總共 256 KiB，套件 512 KiB。最多 16 張 PNG，單張至多 1920×1200，合計 2097152 像素，Base64 共 256 KiB。網路另有速率限制。收到 rate_limited 時暫停重新整理。

```sh
node api/sdk/cli.mjs check my-tool
node api/sdk/cli.mjs preview my-tool
node api/sdk/cli.mjs pack my-tool garden.portal.lumina.json
node api/sdk/cli.mjs check garden.portal.lumina.json
```

預覽自訂服務時，將只含虛構資料的 `mock.json` 放在 `lumina.json` 旁。它僅供本機 preview 讀取，不會封裝。先宣告相應權限、位址與來源。以完整 URL 及方法比對，忽略 POST 內容。可用 `error` 取代 `json` 測試失敗。訪客服務可對應 `social.origin` 與 `social.server`。請參閱「偵錯與封裝」或 `api/sdk/fixtures.mjs`。

在本機開啟預覽，按 Ctrl+C 結束。檢查空清單、錯誤、窄視窗、三語、深淺佈景、減少動效、取消確認和重啟。僅在獲授權的測試環境驗證實際服務或遊戲。交付時列出可執行檔案、所需權限、已執行的測試、模擬與實機各自涵蓋的範圍。預覽通過無法證明已實際連線或啟動。

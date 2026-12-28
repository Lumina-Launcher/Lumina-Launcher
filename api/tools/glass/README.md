# 玻璃材质工坊 · 玻璃材質工坊 · Glass Studio

```sh
node api/sdk/cli.mjs book
```

## 简体中文

从离线百科打开工坊。选霜夜湖畔或枫渡，换成本机背景后，拖动按钮或底栏。方向键微调 1 像素，按住 Shift 移动 10 像素。

**直接安装**　点「导出扩展包」，确认压缩后的画面与名称，再下载并在 Lumina 导入 `.lumina.json`。扩展显示当前实例，玩家点击后才启动游戏。未选择实例时打开新建页。需要 `ui.scene`、`instances.read`、`game.launch`。导出文件包含画面内的背景，分享前请确认有权分发。

**集成到现有扩展**

1. 导出 `glass.png`，放入扩展的 `assets/`。图片仅在浏览器本地处理。
2. 声明 `ui.scene`。把复制的代码放进 `main(ctx)`，在背景图层后加入 `glass`，用 `glass.action` 处理点击。

PNG 只含固定位置的 1× 材质，文字与图标由 Slint 绘制。更改背景、画布、位置或尺寸后请重新生成。

## 繁體中文

從離線百科開啟工坊。選擇霜夜湖畔或楓渡，換成本機背景後，拖曳按鈕或底欄。方向鍵微調 1 像素，按住 Shift 移動 10 像素。

**直接安裝**　點選「匯出擴充套件」，確認壓縮後的畫面與名稱，再下載並在 Lumina 匯入 `.lumina.json`。擴充套件顯示目前的實例，玩家點選後才啟動遊戲。未選擇實例時開啟新增頁面。需要 `ui.scene`、`instances.read`、`game.launch`。匯出檔案含畫面內的背景，分享前請確認有權散布。

**整合到現有擴充套件**

1. 匯出 `glass.png`，放入擴充功能的 `assets/`。圖片只在本機瀏覽器處理。
2. 宣告 `ui.scene`。將複製的程式碼放進 `main(ctx)`，在背景圖層後加入 `glass`，用 `glass.action` 處理點擊。

PNG 只含固定位置的 1× 材質，文字與圖示由 Slint 繪製。變更背景、畫布、位置或尺寸後請重新產生。

## English

Open Glass Studio in the offline handbook. Choose Frostmere or Emberfall, open a local background, then drag the button or dock. Arrow keys move it 1 px, or 10 px with Shift.

**Install directly**　Choose Export extension, check the compressed image and name, then download and import the `.lumina.json` file in Lumina. The control plays the selected instance on a click or opens the creation page if there is no selection. It requests `ui.scene`, `instances.read` and `game.launch`. The file includes the visible background. Check your rights before sharing it.

**Use in an existing extension**

1. Export `glass.png` to the `assets/` folder of your extension. Images stay in your browser.
2. Declare `ui.scene`. Paste the code inside `main(ctx)`, add `glass` after the background layer and handle the `glass.action` click.

The 1× PNG contains the fixed material. Slint draws the text and icons. Regenerate after changing the background, canvas, position or size.

| 参数 · 參數 · Parameter | 值 · 值 · Value |
| --- | --- |
| `?demo=studio-native` | 1080 × 680 |
| `?demo=horizon` | 1080 × 648 |
| `lang` | `zh-CN`, `zh-TW`, `en` |
| PNG / JPEG / WebP | ≤ 12 MiB · ≤ 16,777,216 px · ≤ 8192 px/side |
| `glass.png` | ≤ 1024 × 240 |
| 图片总预算 · 圖片總預算 · All package images | ≤ 16 PNG · ≤ 2,097,152 px · ≤ 262,144 Base64 chars |

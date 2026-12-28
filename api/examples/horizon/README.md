# 枫渡 · 楓渡 · Emberfall

```sh
node api/sdk/cli.mjs new my-home horizon
node api/sdk/cli.mjs preview my-home
```

## 简体中文

在仓库根目录运行。点「切换实例」选择游戏版本。新建、导入、模组管理、启动请求都交给启动器。右下角可隐藏控件，再点一次恢复。点「资源」选类别，输入名称搜索，留空查看热门项目。浏览器只用模拟数据。

| 想修改 | 打开 |
| --- | --- |
| 标题、按钮、实例切换 | `main.js` 的 `home`、`library` |
| 资源、任务、偏好 | `find`、`jobs`、`prefs`，实际调用在 `main` 前半段 |
| 图标、落叶、入场 | `lib/ink.js`、`lib/spring.js` |
| 背景和玻璃 | `assets/dusk.png` 是背景，`frost.png` 是模糊底图。其余 PNG 是控件材质 |

菜单通过 `ctx.router` 切页，返回会回到上一页。列表把真实 ID 存入 `ctx.state.cards`，点击时再核对，避免列表重新排序后选错。切换分类和调整窗口不会发起搜索。运行中的实例禁用启动。

用[玻璃材质工坊](https://lumina-launcher.github.io/Lumina-Launcher/api/tools/glass/?lang=zh-CN&demo=horizon)更换背景与取样区域，导出素材后保留同名文件。材质在制作时采样，窗口改变时只缩放贴图。换背景或移动控件后需重新取样。

## 繁體中文

在儲存庫根目錄執行。按「切換實例」選版本。新增、匯入、管理模組與啟動都交給啟動器。右下角可隱藏或還原控制項。按「資源」選類別，輸入名稱搜尋，留空可看熱門專案。瀏覽器只用模擬資料。

| 想修改 | 開啟 |
| --- | --- |
| 標題、按鈕、實例切換 | `main.js` 的 `home`、`library` |
| 資源、工作、偏好 | `find`、`jobs`、`prefs`，實際呼叫在 `main` 前半段 |
| 圖示、落葉、進場 | `lib/ink.js`、`lib/spring.js` |
| 背景與玻璃 | `assets/dusk.png` 是背景，`frost.png` 是模糊底圖。其他 PNG 是控制項材質 |

以 `ctx.router` 切頁。清單把實際 ID 存入 `ctx.state.cards`，點選時再次確認，避免重排後選錯。切換分類和調整視窗不會搜尋。執行中的實例無法再次啟動。

在[玻璃材質工坊](https://lumina-launcher.github.io/Lumina-Launcher/api/tools/glass/?lang=zh-TW&demo=horizon)更換背景和取樣區域，匯出後保留原檔名。材質在製作時取樣，視窗改變時只縮放貼圖。更換背景或移動控制項後需重新取樣。

## English

Run the commands from the repository root. Choose **Switch** to change instances. Creation, import, mod management and launch requests go through Lumina. The lower-right control hides or restores the interface. Choose **Browse**, select a category and search. Leave the field empty to see popular projects. Browser previews use simulated data.

| Change | Edit |
| --- | --- |
| Title, buttons and instance selection | `home` and `library` in `main.js` |
| Catalog, tasks and preferences | `find`, `jobs` and `prefs`. The top of `main` handles host calls |
| Icons, leaves and entry motion | `lib/ink.js` and `lib/spring.js` |
| Background and glass | `assets/dusk.png` is the backdrop. `frost.png` is its blurred version. The remaining PNGs are control surfaces |

`ctx.router` keeps the page history. Rows store their IDs in `ctx.state.cards` and recheck the target on selection. Changing category or resizing never sends a search. Running instances cannot be launched again.

Use the [glass workshop](https://lumina-launcher.github.io/Lumina-Launcher/api/tools/glass/?lang=en&demo=horizon) to sample a new background. Save the exported assets with the original filenames. The glass scales with the controls. Rebuild it after changing the background or moving a control.

## 设计坐标 · 設計座標 · Design coordinates

1080 × 648 · `assets/` · MIT

| PNG | x | y | w | h | r |
| --- | ---: | ---: | ---: | ---: | ---: |
| `menu.png` | 724 | 34 | 308 | 50 | 25 |
| `play.png` | 64 | 505 | 200 | 64 | 27 |
| `switch.png` | 280 | 505 | 162 | 64 | 27 |
| `lens.png` | 978 | 546 | 54 | 54 | 27 |

```sh
node api/sdk/cli.mjs check my-home
node api/sdk/cli.mjs pack my-home
```

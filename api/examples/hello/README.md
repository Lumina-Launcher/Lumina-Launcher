# 传送门坐标 · 傳送門座標 · Portal coordinates

```sh
node api/sdk/cli.mjs new my-portal hello
node api/sdk/cli.mjs preview my-portal
```

## 简体中文

在仓库根目录执行。输入 `-9 80`，按回车。主世界的 X、Z 除以 8，得到下界坐标 `-1.125 10`。所在方块向下取整为 `-2 10`。点「切换方向」使用相同比例反向换算。

- 支持 `X Z`、`X Y Z` 和 Java 版 F3+C 复制的位置文本。只解析坐标，不执行命令。Y 不参与换算，实际传送门连接还受高度和附近传送门影响。
- 换算和校验在 `main.js`，两座浮岛与动效在 `lib/portal.js`。要换图，保留 `assets/` 内的文件名。
- 只需 `ui.scene`。没有联网、读剪贴板或写入游戏的操作。想先学基础表单可用 `new my-form blank`。

## 繁體中文

從儲存庫根目錄執行。輸入 `-9 80` 並按 Enter。主世界的 X、Z 除以 8，得到地獄座標 `-1.125 10`。所在方塊向下取整為 `-2 10`。按「切換方向」反向換算。

- 支援 `X Z`、`X Y Z` 與 Java 版 F3+C 複製的位置文字。只解析座標，不執行指令。Y 不參與換算，實際傳送門連結還會受高度和附近傳送門影響。
- 換算與驗證在 `main.js`，兩座浮島與動效在 `lib/portal.js`。換圖時保留 `assets/` 內的檔名。
- 只需 `ui.scene`。不連網、不讀取剪貼簿也不寫入遊戲。若要先學基礎表單，可用 `new my-form blank`。

## English

Run from the repository root. Enter `-9 80` and press Enter. The Overworld X and Z divided by 8 give Nether coordinates `-1.125 10`. Rounding down gives block `-2 10`. Switch direction to multiply by 8.

- Enter `X Z`, `X Y Z` or a Java Edition F3+C location. The extension parses text without running commands. It ignores Y. Height and nearby portals affect the actual link.
- Edit validation and conversion in `main.js`. Change the two islands and motion in `lib/portal.js`. Keep filenames when replacing images in `assets/`.
- The only permission is `ui.scene`. No live requests, clipboard reads or game writes. For a basic form, use `new my-form blank`.

```sh
node api/sdk/cli.mjs check my-portal
node api/sdk/cli.mjs pack my-portal
```

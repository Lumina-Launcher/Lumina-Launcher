# Lumina · Community extensions

| Language | Developer guide | AI manual | Examples | Glass |
| --- | --- | --- | --- | --- |
| 简体中文 | [开发者百科](https://lumina-launcher.github.io/Lumina-Launcher/api/?lang=zh-CN) | [AI 开发手册](../api/ai/zh-CN.md) | [示例库](https://lumina-launcher.github.io/Lumina-Launcher/api/?lang=zh-CN#examples) | [玻璃材质工坊](https://lumina-launcher.github.io/Lumina-Launcher/api/tools/glass/?lang=zh-CN) |
| 繁體中文 | [開發者百科](https://lumina-launcher.github.io/Lumina-Launcher/api/?lang=zh-TW) | [AI 開發手冊](../api/ai/zh-TW.md) | [範例庫](https://lumina-launcher.github.io/Lumina-Launcher/api/?lang=zh-TW#examples) | [玻璃材質工坊](https://lumina-launcher.github.io/Lumina-Launcher/api/tools/glass/?lang=zh-TW) |
| English | [Developer guide](https://lumina-launcher.github.io/Lumina-Launcher/api/?lang=en) | [AI manual](../api/ai/en.md) | [Examples](https://lumina-launcher.github.io/Lumina-Launcher/api/?lang=en#examples) | [Glass workshop](https://lumina-launcher.github.io/Lumina-Launcher/api/tools/glass/?lang=en) |

## 简体中文

**API 1 开发预览。** 可以直接在浏览器里试用示例，数据由本机模拟。桌面安装需要支持 API 1 的 Lumina。若「+」页只有官方扩展，请先使用预览。

### 从哪个项目开始

| 目标 | 起点 | 可以先改这里 |
| --- | --- | --- |
| 传送门坐标换算 | `hello` | 负坐标、双向换算、浮岛动效 |
| 用玻璃控件重做首页 | `studio-native` | 背景、底栏、实例选择、落雪 |
| 管理多个页面 | `horizon` | 路由、实例切换、资源、任务、设置 |
| 调整原生外观 | `appearance` | 明暗配色、圆角、布局与外观 JSON |
| 设计入场动画 | `motion-lab` | 插值曲线、方向、间隔和生成的代码 |
| 选时刻和月相 | `orbit` | 昼夜画面、刻数和时间指令 |
| 预检实例文件 | `instance-kit` | 两次扫描的差异、筛选和导出 |
| 管理模组列表 | `workbench` | 名称检索、大小排序、相似文件名 |
| 查询自己的 Minecraft 服务器 | `server` | 游戏地址、公告来源和返回格式 |
| 加好友、聊天、邀请联机 | `social` | 自建访客服务与邀请地址 |
| 统计蓝图材料 | `materials` | 按方块来源归类、导出文本 |

### 安装和退出

1. 在示例库下载扩展包，或按开发手册打包得到 `*.lumina.json`。
2. 打开「+」→「社区扩展」→「安装社区扩展」。核对来源、权限和网络地址，确认后启用。
3. 从顶部导航打开。整页扩展可设为主界面。点「管理」可还原首页或停用扩展。
4. 若界面无法操作，完全退出后用 `Lumina.exe --native-ui` 启动，进入管理页停用问题扩展。

原生页面和整页布局由 Slint 渲染。第三方作者可以显式申请 WebView2，获准后仅在返回网页界面时加载。启动、加入游戏和敏感操作仍由启动器处理。访客服务需要自行部署，不提供官方好友账号或网络穿透。

SDK 与示例采用 MIT 许可，复用时保留版权与许可声明。作者可以为自己的原创作品选择许可。启动器和官方扩展保持闭源。

## 繁體中文

**API 1 開發預覽。** 可在瀏覽器試用範例，資料由本機模擬。桌面安裝需要支援 API 1 的 Lumina。若「+」頁僅有官方擴充功能，請先使用預覽。

### 選擇起點

| 目標 | 起點 | 可以先改這裡 |
| --- | --- | --- |
| 傳送門座標換算 | `hello` | 負座標、雙向換算、浮島動效 |
| 用玻璃控制項重做首頁 | `studio-native` | 背景、底欄、實例選擇、落雪 |
| 管理多個頁面 | `horizon` | 路由、切換實例、資源、工作、設定 |
| 調整原生外觀 | `appearance` | 明暗配色、圓角、配置與外觀 JSON |
| 設計進場動畫 | `motion-lab` | 插值曲線、方向、間隔與產生的程式碼 |
| 選擇時刻與月相 | `orbit` | 晝夜畫面、刻數與時間指令 |
| 預檢實例檔案 | `instance-kit` | 兩次掃描的差異、篩選和匯出 |
| 管理模組清單 | `workbench` | 名稱搜尋、大小排序、相似檔名 |
| 查詢自己的 Minecraft 伺服器 | `server` | 遊戲位址、公告來源及回傳格式 |
| 加好友、聊天、邀請連線 | `social` | 自架訪客服務與邀請位址 |
| 統計藍圖材料 | `materials` | 依方塊來源分類、匯出文字 |

### 安裝與離開

1. 從範例庫下載套件，或依開發手冊封裝成 `*.lumina.json`。
2. 開啟「+」→「社群擴充功能」→「安裝社群擴充功能」。核對來源、權限與網路位址，確認後啟用。
3. 從頂端導覽列開啟。整頁套件可設為主介面。按「管理」可還原首頁或停用套件。
4. 若介面無法操作，完全結束後以 `Lumina.exe --native-ui` 啟動，再到管理頁停用問題套件。

原生頁面和整頁版面由 Slint 繪製。第三方作者可明確申請 WebView2，核准後只在回傳網頁介面時載入。啟動、加入遊戲及敏感操作仍由啟動器處理。訪客服務需要自行部署，不提供官方好友帳號或網路穿透。

SDK 與範例採用 MIT 授權，重用時保留著作權及授權聲明。作者可為原創作品選擇授權。啟動器與官方擴充功能維持閉源。

## English

**API 1 developer preview.** Try examples in a browser using simulated data. Installing an extension requires a Lumina build with API 1 support. If the **+** page only lists official extensions, use the preview for now.

### Choose a starting point

| Goal | Template | What to edit |
| --- | --- | --- |
| Convert portal coordinates | `hello` | Negative values, travel direction and island motion |
| Make a glass home screen | `studio-native` | Background, dock, instance picker and snowfall |
| Navigate multiple pages | `horizon` | Router, instance selection, catalog, tasks and preferences |
| Style the native interface | `appearance` | Light and dark palettes, radius, layout and exported JSON |
| Design entry motion | `motion-lab` | Easing, direction, stagger and generated code |
| Choose a time and moon phase | `orbit` | Daylight, ticks and the time command |
| Inspect an instance | `instance-kit` | Changes between scans, filters and export |
| Work with a mod list | `workbench` | Name search, size sorting and similar filenames |
| Connect your Minecraft server | `server` | Game address, news origin and response format |
| Add friends, chat and invites | `social` | Self-hosted guest service and invite address |
| Report blueprint supplies | `materials` | Group by block namespace and export text |

### Install and exit

1. Download a package from the examples gallery or build a `*.lumina.json` file using the SDK.
2. Open **+ → Community extensions → Install extension**. Check the source, permissions and network addresses before enabling it.
3. Open it from the navigation bar. A full-screen extension can become your home. Choose **Manage** to reset the home screen or disable the extension.
4. If the interface becomes unusable, quit Lumina completely. Start `Lumina.exe --native-ui` and disable the problem extension.

Slint renders native pages and layouts. Third-party authors may explicitly request WebView2. After approval it loads only when their extension returns a web view. Lumina retains control of launch, join and sensitive actions. Guest chat requires a self-hosted server. It does not provide official social identities or NAT traversal.

The SDK and examples use the MIT license. Retain the copyright and license notices when reusing them. Authors can choose terms for their original work. The launcher and official extensions remain closed source.

## Files

- [SDK and examples](../api/README.md)
- [Community extension policy](licenses/community-extensions.txt)
- [MIT license](../api/sdk/LICENSE)

<p align="right"><a href="../README.md">English</a> · <strong>简体中文</strong></p>

<h1 align="center"><img src="../assets/brand/lumina.png" width="28" height="28" alt=""> Lumina</h1>

<p align="center">
  <img src="https://img.shields.io/badge/Windows-x64-444444?style=flat-square">
  <img src="https://img.shields.io/badge/Rust-CE5225?style=flat-square&logo=rust&logoColor=white">
  <img src="https://img.shields.io/badge/Slint-CE5225?style=flat-square">
  <img src="https://img.shields.io/badge/Version-0.1.1-CE5225?style=flat-square">
</p>

<p align="center">
  <strong>Windows 上的 Minecraft Java 版启动器</strong><br>
  分开管理整合包，进游戏前就能逐层查看机械动力蓝图。
</p>

<p align="center">
  <a href="https://lumina-launcher.github.io/Lumina-Launcher/?lang=zh-CN">官网</a> ·
  <a href="https://lumina-launcher.github.io/Lumina-Launcher/?lang=zh-CN#screenshots">启动器演示</a> ·
  <a href="https://lumina-launcher.github.io/Lumina-Launcher/blueprints.html?lang=zh-CN#create">蓝图预览</a> ·
  <a href="https://lumina-launcher.github.io/Lumina-Launcher/studio.html?lang=zh-CN">光影对比</a> ·
  <a href="https://lumina-launcher.github.io/Lumina-Launcher/api/?lang=zh-CN">扩展 API</a>
</p>

<p align="center">
  <a href="https://lumina-launcher.github.io/Lumina-Launcher/?lang=zh-CN#get-mods"><img src="../assets/screenshots/get-mods.webp" width="49%" alt="左侧是已安装的模组，右侧是 Modrinth 上的机械动力搜索结果"></a>
  <a href="https://lumina-launcher.github.io/Lumina-Launcher/blueprints.html?lang=zh-CN#sable"><img src="../assets/screenshots/sable-vehicle.webp" width="49%" alt="蓝图预览中的越野车，下方有逐层查看的滑块"></a>
</p>

> **Windows 11 x64 邀请测试中。** Lumina 免费，无广告、无订阅。暂不开放下载和报名，网页演示随时可看。

## 开发社区扩展

可以重新设计启动器主界面、制作 Minecraft 服务器大厅，或接入自己的访客聊天服务。API 1 提供 Slint 原生模板、清单生成器，以及分别给开发者和 AI 阅读的三语手册。

SDK 和示例采用 MIT 许可。浏览器预览使用模拟数据，安装社区扩展需要支持 API 1 的桌面版。这次开发预览不含启动器安装包。

- [开发者百科与交互示例](https://lumina-launcher.github.io/Lumina-Launcher/api/?lang=zh-CN)
- [繁體中文開發者百科](https://lumina-launcher.github.io/Lumina-Launcher/api/?lang=zh-TW)
- [AI 开发手册](../api/ai/zh-CN.md)
- [SDK 和本地入门](../api/README.md)

## 配一套自己的整合包

日常生存用一个实例，测试机械动力装置用另一个。两边的模组和设置分开保存，试装新模组时不用动原来那套配置。

**已经下载了整合包？** 把本地的 Modrinth `.mrpack` 或 CurseForge `.zip` 拖进 Lumina，先预览整合包信息，确认后就能创建新实例。

| 网页演示 | 在启动器里可以做什么 |
| --- | --- |
| [创建实例](https://lumina-launcher.github.io/Lumina-Launcher/?lang=zh-CN#new-instance) | 选好游戏版本和模组加载器，Lumina 会自动查找 Java。 |
| [查找模组](https://lumina-launcher.github.io/Lumina-Launcher/?lang=zh-CN#get-mods) | 左侧看已装模组，右侧按版本和加载器筛选 Modrinth 模组。 |
| [打包导出](https://lumina-launcher.github.io/Lumina-Launcher/?lang=zh-CN#instance-files) | 选好要分享的文件，导出 `.mrpack` 或 CurseForge 格式的 `.zip`。 |

## 看看这座机械动力仓库

[拖动层高滑块](https://lumina-launcher.github.io/Lumina-Launcher/blueprints.html?lang=zh-CN#create)，把屋顶一层层移开。这张蓝图有 10 层，用到了 35 种方块，合计 **2,952 个**。动工前可以先核对材料清单，也可以换成 [Sable 越野车](https://lumina-launcher.github.io/Lumina-Launcher/blueprints.html?lang=zh-CN#sable)，转到下方看看底盘。

<p align="center">
  <a href="https://lumina-launcher.github.io/Lumina-Launcher/studio.html?lang=zh-CN"><img src="../assets/studio/day-light.webp" width="49%" alt="轻量光影渲染的日光下的仓库"> <img src="../assets/studio/day-trace.webp" width="49%" alt="同一视角和日光下的仓库，使用光追光影渲染"></a>
  <br>
  左图为<strong>轻量光影</strong>，右图为<strong>光追光影</strong> · <a href="https://lumina-launcher.github.io/Lumina-Launcher/studio.html?lang=zh-CN">拖动分界线，对比屋檐下的阴影</a>
</p>

从顶部的[「+」菜单](https://lumina-launcher.github.io/Lumina-Launcher/?lang=zh-CN#extension-install)装上**蓝图**，就能浏览本地作品和 [CMS 蓝图站](https://lumina-launcher.github.io/Lumina-Launcher/blueprints.html?lang=zh-CN#cms)。想出图时，再装**渲染与导出**，套用实例里的资源包，排队导出最高 8K 的 PNG。只要启动器开着，关掉编辑器也能继续渲染。

**轻量光影**和**光追光影**可以分别选装。两者都能调整太阳的位置，或摆放最多四盏灯。显卡支持硬件光追时，还能用光追光影渲染反射、折射和间接光。

## 开始之前

<details>
<summary><strong>需要登录吗？</strong></summary>

不登录也可以管理实例。启动游戏需要已获得 Minecraft Java 版游戏权益的个人 Microsoft 账户。输入设备码和登录都在微软页面完成，Lumina 不会收到你的密码。

每次启动都会在线核验游戏权益和玩家档案。不支持离线账户和第三方账户。

</details>

<details>
<summary><strong>支持哪些系统和下载来源？</strong></summary>

目前只在 Windows 11 x64 上验证过。Windows 10 尚未验证，暂未提供 Windows 7、Windows 8 或 Linux 版本。

模组下载使用 Modrinth。CurseForge 接口仍待授权，已支持导出 CurseForge 格式的整合包。

</details>

<details>
<summary><strong>在哪里看性能测试？</strong></summary>

[测试数据](benchmarks.md#简体中文)列出了启动时间、内存占用、下载速度和蓝图预览的测试条件与结果。还可以查看两种光影各 100 帧的[预览记录](measurements/preview.csv)。

</details>

## 关于项目

Lumina 使用 Rust 和 Slint 开发。这里存放官网、网页演示、测试数据和扩展 SDK。启动器与官方扩展保持闭源。欢迎分享官网链接，请勿转发邀请测试版安装包。

| 项目文件 | 使用说明 |
| --- | --- |
| [网页演示](../assets/demo/) | [仓库许可](../LICENSE) |
| [测试数据](measurements/) | [启动器与官方扩展许可](rights.md#简体中文) |
| [扩展 SDK](../api/sdk/) | [社区扩展说明](extensions.md#简体中文) |

Lumina 是独立项目，非 Minecraft 官方产品，未获 Mojang 或 Microsoft 批准，与两者均无关联。

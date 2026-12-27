<p align="right"><strong>English</strong> · <a href="docs/README.zh-CN.md">简体中文</a></p>

<h1 align="center"><img src="assets/brand/lumina.png" width="28" height="28" alt=""> Lumina</h1>

<p align="center">
  <img src="https://img.shields.io/badge/Windows-x64-444444?style=flat-square">
  <img src="https://img.shields.io/badge/Rust-CE5225?style=flat-square&logo=rust&logoColor=white">
  <img src="https://img.shields.io/badge/Slint-CE5225?style=flat-square">
  <img src="https://img.shields.io/badge/Version-0.1.1-CE5225?style=flat-square">
</p>

<p align="center">
  <strong>A Minecraft: Java Edition launcher for Windows</strong><br>
  Keep your modpacks separate and explore Create schematics before you start the game.
</p>

<p align="center">
  <a href="https://lumina-launcher.github.io/Lumina-Launcher/?lang=en">Website</a> ·
  <a href="https://lumina-launcher.github.io/Lumina-Launcher/?lang=en#screenshots">Demos</a> ·
  <a href="https://lumina-launcher.github.io/Lumina-Launcher/blueprints.html?lang=en#create">Schematics</a> ·
  <a href="https://lumina-launcher.github.io/Lumina-Launcher/studio.html?lang=en">Renders</a> ·
  <a href="https://lumina-launcher.github.io/Lumina-Launcher/api/?lang=en">Extension API</a>
</p>

<p align="center">
  <a href="https://lumina-launcher.github.io/Lumina-Launcher/?lang=en#get-mods"><img src="assets/screenshots/get-mods.webp" width="49%" alt="Installed mods alongside Modrinth results for Create"></a>
  <a href="https://lumina-launcher.github.io/Lumina-Launcher/blueprints.html?lang=en#sable"><img src="assets/screenshots/sable-vehicle.webp" width="49%" alt="An off-road vehicle in the schematic viewer, with a layer slider below"></a>
</p>

> **Invite-only testing on Windows 11 x64.** Lumina is free, with no ads or subscriptions. Downloads and sign-ups are closed. Anyone can try the demos in a browser.

## Develop a community extension

Design a home screen, build a Minecraft server dashboard or connect a self-hosted guest chat. API 1 includes native Slint templates, a manifest builder and separate guides for people and coding assistants.

The SDK and examples use the MIT license. Browser previews use simulated data. Installing packages on Windows requires an API 1 build of Lumina. This developer preview does not include a launcher installer.

- [Developer guide and interactive examples](https://lumina-launcher.github.io/Lumina-Launcher/api/?lang=en)
- [AI development manual](api/ai/en.md)
- [SDK and local quick start](api/README.md)

## Set up a modpack

Use one instance for survival and another for testing Create contraptions. Each keeps its own mods and settings, so you can experiment without changing your survival setup.

**Already have a modpack?** Drag a local Modrinth `.mrpack` or CurseForge `.zip` into Lumina. Check the details in the preview, then confirm the import to create a new instance.

| Demo | What you can do |
| --- | --- |
| [Create an instance](https://lumina-launcher.github.io/Lumina-Launcher/?lang=en#new-instance) | Pick a Minecraft version and a mod loader. Lumina finds Java automatically. |
| [Find mods](https://lumina-launcher.github.io/Lumina-Launcher/?lang=en#get-mods) | Keep installed mods on the left. On the right, filter Modrinth results by game version and loader. |
| [Export a pack](https://lumina-launcher.github.io/Lumina-Launcher/?lang=en#instance-files) | Choose the files to include and export a Modrinth `.mrpack` or a CurseForge-format `.zip`. |

## Inside a Create warehouse

[Move the layer slider](https://lumina-launcher.github.io/Lumina-Launcher/blueprints.html?lang=en#create) to look under the roof. This ten-layer build uses **2,952 blocks across 35 block types**. Check the materials list before you start building, or [rotate a Sable vehicle](https://lumina-launcher.github.io/Lumina-Launcher/blueprints.html?lang=en#sable) to inspect its chassis.

<p align="center">
  <a href="https://lumina-launcher.github.io/Lumina-Launcher/studio.html?lang=en"><img src="assets/studio/day-light.webp" width="49%" alt="Warehouse in daylight rendered with Light"> <img src="assets/studio/day-trace.webp" width="49%" alt="The same daylight view rendered with Trace"></a>
  <br>
  <strong>Light</strong> (left) · <strong>Trace</strong> (right) · <a href="https://lumina-launcher.github.io/Lumina-Launcher/studio.html?lang=en">Drag the divider to compare shadows under the eaves</a>
</p>

From the [**+** menu](https://lumina-launcher.github.io/Lumina-Launcher/?lang=en#extension-install), add **Blueprints** to browse local and [CMS schematics](https://lumina-launcher.github.io/Lumina-Launcher/blueprints.html?lang=en#cms). Add **Rendering and Export** to use your instance’s resource packs and queue PNGs up to 8K. Leave Lumina open and the queue keeps running after you close the editor.

**Light** and **Trace** are optional lighting extensions. Both let you position the sun or place up to four lights. Trace adds reflections, refraction and indirect lighting on a compatible ray-tracing GPU.

## Before you play

<details>
<summary><strong>Do I need to sign in?</strong></summary>

You can manage instances while signed out. To play, use a personal Microsoft account with access to Minecraft: Java Edition. Enter the device code on Microsoft’s site. Lumina never receives your password.

Each launch checks your game access and player profile online. Offline and third-party accounts are unsupported.

</details>

<details>
<summary><strong>Which systems and download sources are supported?</strong></summary>

Testing covers Windows 11 x64. Windows 10 is unverified. There are no builds for Windows 7, Windows 8 or Linux.

The mod browser uses Modrinth. CurseForge API access is pending. You can still export packs in the CurseForge format.

</details>

<details>
<summary><strong>Where can I see the performance measurements?</strong></summary>

[Benchmarks](docs/benchmarks.md) cover startup, memory use, downloads and schematic previews. Each test lists its conditions. The [raw preview data](docs/measurements/preview.csv) includes 100 frames per lighting mode.

</details>

## About the project

Lumina is built with Rust and Slint. This repository hosts the website, web demos, measurements and extension SDK. The launcher and official extensions are closed source. You’re welcome to share the website link. Please keep invited builds private.

| Project files | Terms |
| --- | --- |
| [Web demos](assets/demo/) | [Repository license](LICENSE) |
| [Test data](docs/measurements/) | [Launcher and extension terms](docs/rights.md#english) |
| [Extension SDK](api/sdk/) | [Community extensions](docs/extensions.md#english) |

Lumina is an independent project. It is not an official Minecraft product and is not approved by or associated with Mojang or Microsoft.

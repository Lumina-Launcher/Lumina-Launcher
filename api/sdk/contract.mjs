// MIT · Authoritative vocabulary for package validation, SDK, preview and native code.
// Extend a rule here and regenerate the standalone artifacts. No dynamic imports in the host.
function lock(value) {
  if (value && typeof value === 'object') {
    for (const item of Object.values(value)) lock(item);
    Object.freeze(value);
  }
  return value;
}

export const CONTRACT = lock({
  api: 1,
  pages: {
    home: ["首页","首頁","Home"],
    overview: ["实例概览","實例概覽","Instance overview"],
    instanceSettings: ["实例设置","實例設定","Instance settings"],
    mods: ["Mod 管理","Mod 管理","Mods"],
    modSearch: ["下载新 Mod","下載新 Mod","Find mods"],
    export: ["导出实例","匯出實例","Export instance"],
    browse: ["下载","下載","Downloads"],
    settings: ["设置","設定","Settings"],
    accounts: ["账户","帳號","Accounts"],
    extensions: ["扩展","擴充套件","Extensions"],
    blueprints: ["机械动力蓝图","機械動力藍圖","Create blueprints"],
    wardrobe: ["皮肤与披风","造型與披風","Skins and capes"],
    terrain: ["地形编辑器","地形編輯器","Terrain editor"],
    contentDetail: ["资源详情","資源詳情","Project details"],
    createInstance: ["新建实例","新增實例","Create an instance"],
    changeLoader: ["更换加载器","更換載入器","Change loader"],
    taskCenter: ["任务中心","工作中心","Task center"],
    importModpack: ["导入整合包","匯入整合包","Import modpack"],
    localMod: ["已安装 Mod 详情","已安裝 Mod 詳情","Installed mod details"],
    modVersions: ["切换 Mod 版本","切換 Mod 版本","Change mod version"]
  },
  permissions: ["storage","instances.read","content.read","blueprints.read","network","servers.status","game.launch","game.join","clipboard.write","files.export","appearance","ui.webview2","ui.scene","tasks.read","tasks.cancel","settings.read","settings.write","instances.select","catalog.read","instances.details","instances.openFolder","mods.toggle","extensions.read","versions.read","game.install","content.install","game.control","instances.reorder","mods.manage","accounts.show","accounts.select","instances.write","mods.identify","java.manage","data.openFolder","packs.import","packs.export"],
  dialogs: ["createInstance","importModpack","changeLoader","tasks","community"],
  parts: ["titleBar","account","rail","instance","hero","version","button","primaryButton","divider","statusBar","panel","card","input"],
  palette: ["bg","surface","elevated","inset","line","lineStrong","fg","fg2","fg3","fgMuted","accent","accentFg","accentHover","accentSoft","danger","warn","ok","overlay","focus","glow","shadowColor"],
  features: ["nativeAppearance","sceneBackdrop","hostImages","instanceDetails","nativeActions","pageOverrides","wallpaperMotion","gamePreferences","modToggle","nativeShortcuts","instanceRail","sceneGestures","nativeViews","officialExtensions","modMetadata","nativeParts","spriteSheets","portableRail","pageProviders","scenePopovers","motionGraph","independentBindings","sceneCollections","customWindow","navigationItems","changeEvents","contentPages","modBatch","libraryMount","extensionEntries","sceneWallpaper","minecraftVersions","loaderVersions","gameInstall","contentInstall","catalogSources","catalogPages","pageSheets","catalogDetails","catalogArtwork","sceneDocuments","gameControl","worldLaunch","instanceOrder","localModDetails","modVersions","modActions","accountSlots","instanceProfiles","requestResults","documentSections","modIdentification","officialActions","settingsPatch","javaRuntimes","networkDiagnostics","memoryPlanning","catalogFilters","installedProjects","modPageMetadata","targetInstances","taskMetrics","modFileLocation","packWorkflows","nativeLayout","sceneScroll"],
  observable: ["theme","navigation","tasks","settings","instances","mods","extensions","accounts","requests","packs"],
  commands: ["default","tasks","create","import","toggleRail","manager"],
  roles: {
    account: ["context","middle"],
    logo: ["context","middle"],
    instance: ["context","middle","activate"],
    launch: ["context","middle"],
    version: ["context","middle","activate"],
    statusBar: ["context","middle"]
  },
  states: ["normal","selected","focus","hover","pressed","disabled"],
  motion: {
    ops: {"sin":1,"cos":1,"abs":1,"floor":1,"fract":1,"sqrt":1,"curve":1,"add":2,"sub":2,"mul":2,"div":2,"min":2,"max":2,"pow":2,"atan2":2,"noise":2,"mix":3,"clamp":3,"smoothstep":3},
    inputs: ["$t","$time","$u","$v","$index","$count","$seed","$pointerX","$pointerY","$hover"],
    channels: {"mesh":["dx","dy","opacity","red","green","blue"],"sprites":["x","y","scale","angle","tile","opacity","red","green","blue"]},
    limits: {"nodes":128,"layers":16,"vertices":8192,"work":131072,"sprites":256,"area":1.25,"coverage":4}
  },
  assets: {
    count: 32,
    characters: 2097152,
    pixels: 4194304,
    width: 1920,
    height: 1200,
    wallpaperBytes: 4194304,
    wallpaperPixels: 8388608,
    packageBytes: 524288,
    mainBytes: 262144,
    stylesBytes: 98304
  },
  layout: {
    hide: ["title.logo","title.home","title.browse","title.settings","title.blueprints","title.terrain","title.extensions","title.community","title.account","title.minimize","status.info","status.version","status.tasks","rail.create","rail.toggle","rail","home.hero","home.current","home.version","home.identity","home.icon","home.name","home.played","home.message","home.edit","home.launch","home.camera","home.divider","home.overview","home.mods","home.folder","home.shaderpacks","home.resourcepacks","home.emptyIcon","home.emptyTitle","home.emptyDescription","home.import","home.create","account.manage","instance.folder","instance.mods","instance.duplicate","instance.remove","mods.heading","mods.loader","mods.refresh","mods.search","mods.folder","mods.browse","mods.selectAll","mods.sort","mods.filters","settings.subtitle","settings.saved","settings.resetWindow","settings.diagnostics","settings.probe","settings.report","settings.javaDownload","settings.javaImport","settings.javaRemove"],
    rows: {
      "home.tools": ["home.overview","home.mods","home.folder","home.shaderpacks","home.resourcepacks"],
      "home.empty": ["home.import","home.create"],
      "instance.menu": ["instance.folder","instance.mods","instance.duplicate","instance.remove"],
      "account.menu": ["account.manage"],
      "mods.tools": ["mods.folder","mods.browse","mods.selectAll","mods.sort"],
      "title.tabs": ["title.browse","title.settings","title.blueprints","title.terrain","title.community"],
      "settings.tools": []
    },
    pages: ["home","browse","settings","accounts","extensions","blueprints","wardrobe","terrain","overview","instanceSettings","mods","modSearch","export","createInstance","changeLoader","taskCenter","importModpack"]
  },
  window: {
    min: [820,480],
    initial: [900,560],
    max: [1400,900],
    title: 38
  }
});

export const ROUTES = Object.freeze(Object.keys(CONTRACT.pages));
export const ROLES = Object.freeze(Object.keys(CONTRACT.roles));
export const { permissions: PERMISSIONS, parts: PARTS, states: PART_STATES, palette: PALETTE_KEYS,
  features: FEATURES, commands: COMMANDS, roles: GESTURES, observable: OBSERVABLE, dialogs: DIALOGS, motion: MOTION,
  layout: LAYOUT, assets: ASSETS, window: WINDOW } = CONTRACT;

export function validAssetKey(key) {
  return typeof key === 'string' && /^[a-z][a-z0-9_-]{0,47}$/.test(key) &&
    !/^(?:con|prn|aux|nul|com[1-9]|lpt[1-9]|constructor|prototype)$/.test(key);
}

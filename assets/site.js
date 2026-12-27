(() => {
  "use strict";
  const id = key => document.getElementById(key);
  const query = new URLSearchParams(location.search);
  const language = id("language");
  const player = id("movie");
  const play = id("play");
  const speed = id("speed");
  const comparison = id("comparison");
  const plate = id("plate");

  const translations = [...document.querySelectorAll("[data-en]")].map(node => [node, node.textContent]);
  const labels = [...document.querySelectorAll("[data-label]")].map(node => [node, node.getAttribute("aria-label")]);
  const originalAlt = plate.alt;
  const description = document.querySelector('meta[name="description"]');
  const originalDescription = description.content;
  let saved;
  try { saved = localStorage.getItem("lumina-lang"); } catch {}
  let english = !/^zh/i.test(query.get("lang") || saved || navigator.language || "zh");
  let fast = true;
  const rate = () => {
    player.defaultPlaybackRate = player.playbackRate = fast ? 2 : 1;
    speed.textContent = fast ? "2×" : "1×";
    speed.title = english ? (fast ? "Play at original speed" : "Play at double speed")
                          : (fast ? "切换到原速" : "切换到两倍速");
    speed.setAttribute("aria-label", speed.title);
  };
  function translate() {
    const lang = english ? "en" : "zh-CN";
    document.documentElement.lang = lang;
    document.title = english ? "Lumina · Minecraft: Java Edition Launcher" : "Lumina · Minecraft Java 版启动器";
    description.content = english ? "A free Minecraft: Java Edition launcher for Windows. Manage mods and modpacks, install official extensions, or build your own plugins." : originalDescription;
    for (const [el, zh] of translations) el.textContent = english ? el.dataset.en : zh;
    for (const [el, zh] of labels) el.setAttribute("aria-label", english ? el.dataset.label : zh);
    plate.alt = english ? plate.dataset.alt : originalAlt;
    language.lang = english ? "zh-CN" : "en";
    language.textContent = english ? "中文" : "English";
    for (const link of document.querySelectorAll("[data-api]")) {
      link.search = "?lang=" + lang + "&theme=dark";
    }
    id("measurements").hash = english ? "" : "简体中文";
    id("rights").hash = english ? "english" : "简体中文";
    rate();
  }
  translate();
  language.hidden = false;
  language.addEventListener("click", () => {
    english = !english;
    translate();
    const lang = document.documentElement.lang;
    try { localStorage.setItem("lumina-lang", lang); } catch {}
    const url = new URL(location.href);
    url.searchParams.set("lang", lang);
    history.replaceState(null, "", url);
  });

  // Fetch once, then loop the local blob. A plain video link also works without JS.
  let loading = false;
  play.addEventListener("click", async event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (loading) return;
    loading = true;
    play.setAttribute("aria-busy", "true");
    const caption = play.querySelector("strong");
    caption.textContent = english ? "Loading…" : "正在加载…";
    try {
      if (!player.src) {
        if (location.protocol === "file:") player.src = play.href;
        else {
          const response = await fetch(play.href);
          if (!response.ok) throw Error("video unavailable");
          player.src = URL.createObjectURL(await response.blob());
        }
      }
      rate();
      player.controls = true;
      await player.play();
      if (comparison.open) player.pause();
      play.hidden = true;
      speed.hidden = false;
    } catch {
      player.controls = false;
      if (player.error) player.removeAttribute("src");
      caption.textContent = english ? "Try again" : "重新播放";
    } finally {
      loading = false;
      play.removeAttribute("aria-busy");
    }
  });
  speed.addEventListener("click", () => { fast = !fast; rate(); });
  let resume = false;
  const openDetail = () => {
    if (comparison.open) return;
    resume = !player.paused;
    player.pause();
    if (!plate.hasAttribute("src")) plate.src = "assets/night/comparison.avif";
    comparison.showModal();
  };
  plate.addEventListener("error", () => {
    if (plate.src.endsWith(".avif")) plate.src = id("detail").href;
  });
  const jump = () => {
    const key = location.hash.slice(1);
    if (key === "detail") {
      if (typeof comparison.showModal !== "function") return;
      id("studio").scrollIntoView({block:"center"});
      openDetail();
      return;
    }
    if (comparison.open) comparison.close();
    const target = {
      screenshots:"studio", instances:"main", "get-mods":"main", "new-instance":"main",
      "instance-files":"main", "mod-list":"main", "filter-mods":"main", content:"main",
      runtime:"main", themes:"main", preferences:"main", "extension-install":"extensions"
    }[key];
    if (typeof target === "string") id(target).scrollIntoView({block:"center"});
  };
  id("detail").addEventListener("click", event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || !comparison.showModal) return;
    event.preventDefault();
    history.replaceState(null, "", "#detail");
    openDetail();
  });
  id("close").addEventListener("click", () => comparison.close());
  comparison.addEventListener("click", event => { if (event.target === comparison) comparison.close(); });
  comparison.addEventListener("close", () => {
    if (location.hash === "#detail") history.replaceState(null, "", "#studio");
    id("detail").focus({preventScroll:true});
    if (resume) player.play().catch(() => {});
  });
  window.addEventListener("hashchange", jump);
  jump();
})();

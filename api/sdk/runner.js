// One short-lived browser worker per event. No launcher, OS or live network.
// The CLI additionally enforces the worker CSP in serve.mjs.
(() => {
  "use strict";
  const send = self.postMessage.bind(self);
  const pending = new Map();
  let next = 0, started = false;
  const transport = request => new Promise(resolve => {
    const id = ++next;
    pending.set(id, resolve);
    send({ type: "request", request, id });
  });
  self.onmessage = async ({ data }) => {
    if (data?.type === "result") {
      const receive = pending.get(data.id);
      pending.delete(data.id);
      if (receive) receive(data.reply);
      return;
    }
    if (started || data?.type !== "run") return;
    started = true;
    try {
      // Hide browser-specific conveniences so portability mistakes fail early.
      for (const name of ["fetch", "XMLHttpRequest", "WebSocket", "EventSource", "Worker", "importScripts",
        "indexedDB", "caches", "setTimeout", "setInterval", "requestAnimationFrame", "navigator", "postMessage"])
        Object.defineProperty(self, name, { value: undefined, writable: false, configurable: false });
      const adapter = new Function(data.sdk + "\nreturn createLumina;\n//# sourceURL=lumina-sdk.js")();
      const sdk = adapter(data.input, transport);
      const build = new Function("ui", "html", "lumina", "scene",
        '"use strict";\n' + data.code + '\n;return main;\n//# sourceURL=main.js');
      const main = build(sdk.ui, sdk.html, sdk.lumina, sdk.scene);
      if (typeof main !== "function") throw TypeError("Expected function main(ctx)");
      const output = JSON.stringify(await sdk.run(main));
      if (new TextEncoder().encode(output).length > 524288) throw Error("too_large · JSON ≤512 KiB");
      send({ type: "output", output });
    } catch (error) {
      const at = String(error?.stack ?? "").match(/main\.js:(\d+):(\d+)/);
      const line = at ? " · main.js:" + Math.max(1, Number(at[1]) - 3) + ":" + at[2] : "";
      send({ type: "error", error: String(error?.message || error).slice(0, 400) + line });
    }
  };
})();

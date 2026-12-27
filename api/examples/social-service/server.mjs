import { createServer } from "node:http";
import { once } from "node:events";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { createHub } from "./hub.mjs";

const maxBody = 8192;
const invalid = { ok: false, error: "invalid_request" };

function reply(res, status, value = invalid) {
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff"
  };
  if (status !== 200) headers.Connection = "close";
  res.writeHead(status, headers);
  res.end(JSON.stringify(value));
}

async function handle(hub, req, res) {
  const match = /^\/v1\/([a-z]{1,16})$/.exec(req.url);
  if (!match) return reply(res, 404);
  if (req.method !== "POST") return reply(res, 405);
  if (Object.hasOwn(req.headers, "origin")) return reply(res, 403);
  if (!/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(req.headers["content-type"] ?? "") ||
      req.headers["content-encoding"]) return reply(res, 415);
  if (Number(req.headers["content-length"]) > maxBody) return reply(res, 413);

  const chunks = [];
  let size = 0;
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > maxBody) return reply(res, 413);
    chunks.push(chunk);
  }
  let body;
  try {
    const json = new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(chunks));
    body = JSON.parse(json);
  } catch {
    return reply(res, 400);
  }
  reply(res, 200, hub.dispatch(match[1], body));
}

// Only loopback. A public deployment needs a separate TLS endpoint and access controls.
export async function startSocialService({ port = 0, servers, clock } = {}) {
  if (!Number.isInteger(port) || port < 0 || port > 65535) throw new TypeError("Invalid port");
  const hub = createHub({ servers, clock });
  const server = createServer({
    requestTimeout: 8000, headersTimeout: 5000, keepAliveTimeout: 3000,
    connectionsCheckingInterval: 1000, maxHeaderSize: 8192
  }, (req, res) => {
    handle(hub, req, res).catch(() => {
      if (!res.headersSent && !res.destroyed) reply(res, 500);
      else res.destroy();
    });
  });
  server.maxConnections = 128;
  server.maxRequestsPerSocket = 100;
  server.listen({ host: "127.0.0.1", port });
  await once(server, "listening");
  const cleanup = setInterval(() => hub.expire(), 30_000);
  cleanup.unref();
  server.once("close", () => clearInterval(cleanup));
  return server;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const port = process.argv[2] ?? "8797";
  if (!/^\d{1,5}$/.test(port) || Number(port) > 65535) throw new TypeError("Invalid port");
  const servers = process.argv.length > 3 ? process.argv.slice(3) : undefined;
  const service = await startSocialService({ port: Number(port), servers });
  console.log("Social demo listening on http://127.0.0.1:" + service.address().port + " · Ctrl+C to stop");
}

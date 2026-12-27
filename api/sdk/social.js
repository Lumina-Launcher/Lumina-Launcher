// Lumina Community API v1 · MIT. The caller supplies a permission-checked JSON transport.
"use strict";

function createSocial(net, origin, session) {
  const failure = code => {
    const error = new Error(code);
    error.code = code;
    throw error;
  };
  // The host makes the final allowlist and network checks. Never put a session in a URL.
  if (typeof origin !== "string" || !/^https:\/\/[a-z0-9.-]+(?::[0-9]{1,5})?$/.test(origin)) {
    failure("invalid_url");
  }

  const errors = [
    "session_expired", "invalid_name", "name_taken", "unavailable", "not_friends",
    "invalid_channel", "invalid_message", "invalid_server", "rate_limited", "full", "invalid_request"
  ];
  const validSession = value => typeof value === "string" && value.length > 0 && value.length <= 256;
  const isId = value => typeof value === "string" && /^[A-Za-z0-9_-]{1,32}$/.test(value);
  const isRoom = value => isId(value) && value.length <= 16;
  const isText = (value, max) => typeof value === "string" && value.length <= max * 2 &&
    Array.from(value).length <= max &&
    !/[\p{Cc}\p{Cf}\p{Cs}\p{Zl}\p{Zp}]/u.test(value.replace(/[\u200c\u200d]/g, ""));
  const peer = value => value && isId(value.id) && isText(value.name, 20) && value.name.trim() &&
    typeof value.online === "boolean" && (value.unread === undefined ||
      (Number.isSafeInteger(value.unread) && value.unread >= 0 && value.unread <= 999));
  const message = value => value && isId(value.id) && peer(value.from) && isText(value.text, 240) &&
    Number.isSafeInteger(value.at) && value.at >= 0 && value.at <= 8640000000000000 &&
    (value.server === undefined || (isText(value.server, 267) && value.server.length > 0));

  function list(items, check, max, key = item => item.id) {
    return Array.isArray(items) && items.length <= max && items.every(check) &&
      new Set(items.map(key)).size === items.length;
  }

  async function call(method, fields = {}) {
    if (method !== "connect" && !validSession(session)) failure("session_expired");
    const body = method === "connect" ? fields : { session, ...fields };
    const result = await net.post(origin + "/v1/" + method, body);
    if (result?.ok === false && errors.includes(result.error)) failure(result.error);
    if (result?.ok !== true || !Object.hasOwn(result, "data")) failure("invalid_response");
    return result.data;
  }

  async function command(method, fields) {
    if ((await call(method, fields)) !== null) failure("invalid_response");
  }

  return Object.freeze({
    async connect(name) {
      const token = await call("connect", { name });
      if (!validSession(token)) failure("invalid_response");
      session = token;
      return token;
    },
    async snapshot(channel = "lobby") {
      const data = await call("snapshot", { channel });
      if (!data || data.channel !== channel || !peer(data.me) ||
          !list(data.rooms, isRoom, 4, id => id) || !data.rooms.includes("lobby") ||
          !list(data.people, peer, 64) ||
          !["friends", "incoming", "outgoing", "blocked"].every(k => Array.isArray(data[k]) && data[k].length <= 64) ||
          !list([...data.friends, ...data.incoming, ...data.outgoing, ...data.blocked], peer, 64) ||
          !list(data.messages, message, 24) ||
          (!data.rooms.includes(channel) && !data.friends.some(p => "dm:" + p.id === channel))) {
        failure("invalid_response");
      }
      return data;
    },
    request: id => command("request", { id }),
    accept: id => command("accept", { id }),
    decline: id => command("decline", { id }),
    remove: id => command("remove", { id }),
    block: id => command("block", { id }),
    unblock: id => command("unblock", { id }),
    send: (channel, text) => command("send", { channel, text }),
    invite: (id, server) => command("invite", { id, server }),
    async leave() {
      await command("leave");
      session = undefined;
    }
  });
}

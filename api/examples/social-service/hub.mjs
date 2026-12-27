// The entire guest directory lives in this process. It has no game-account integration.
import { randomBytes } from "node:crypto";

const rooms = ["lobby", "survival"];
const idleLimit = 30 * 60_000;
const keep = 24;
const id = () => randomBytes(12).toString("base64url");
const ok = (data = null) => ({ ok: true, data });
const fail = error => ({ ok: false, error });
const targets = ["request", "accept", "decline", "remove", "block", "unblock"];
const fields = new Map([
  ["connect", ["name"]],
  ["snapshot", ["session", "channel"]],
  ...targets.map(method => [method, ["session", "id"]]),
  ["send", ["session", "channel", "text"]],
  ["invite", ["session", "id", "server"]],
  ["leave", ["session"]]
]);

function validBody(method, body) {
  const keys = fields.get(method);
  return keys && body && typeof body === "object" && !Array.isArray(body) &&
    Object.keys(body).length === keys.length && keys.every(key => Object.hasOwn(body, key) &&
      typeof body[key] === "string");
}

function allowed(events, max, now) {
  while (events.length && events[0] <= now - 60_000) events.shift();
  if (events.length >= max) return false;
  events.push(now);
  return true;
}

const pair = (a, b) => [a.id, b.id].sort().join(":");
const hidden = (a, b) => a.blocked.has(b.id) || b.blocked.has(a.id);

export function createHub({ servers = ["play.example.com"], clock = Date.now } = {}) {
  if (!Array.isArray(servers) || !servers.length || servers.length > 16 ||
      !servers.every(s => typeof s === "string" && s.length <= 267 && /^[a-z0-9.:\[\]-]+$/.test(s))) {
    throw new TypeError("Set servers to the same addresses as lumina.json.");
  }
  const serverSet = new Set(servers);
  const users = new Map();
  const sessions = new Map();
  const channels = new Map(rooms.map(room => [room, []]));
  const joins = [];

  function disconnect(a, b) {
    for (const [user, peer] of [[a, b], [b, a]]) {
      user.friends.delete(peer.id);
      user.incoming.delete(peer.id);
      user.unread.delete(peer.id);
    }
    channels.delete(pair(a, b));
  }

  function drop(user) {
    users.delete(user.id);
    sessions.delete(user.token);
    for (const peer of users.values()) {
      disconnect(user, peer);
      peer.blocked.delete(user.id);
    }
    for (const room of rooms) {
      channels.set(room, channels.get(room).filter(message => message.sender !== user.id));
    }
  }

  function expire(now = clock()) {
    for (const user of users.values()) if (now - user.seen >= idleLimit) drop(user);
  }

  function connect(input, now) {
    if (!allowed(joins, 90, now)) return fail("rate_limited");
    if (users.size >= 64) return fail("full");
    const name = input.normalize("NFKC").trim().replace(/ +/g, " ");
    if (!/^[\p{L}\p{N}][\p{L}\p{N} _-]{0,19}$/u.test(name)) return fail("invalid_name");
    for (const peer of users.values()) {
      if (peer.name.toLowerCase() === name.toLowerCase()) return fail("name_taken");
    }
    const user = {
      name, seen: now, id: id(), token: randomBytes(32).toString("base64url"),
      incoming: new Set(), friends: new Set(), blocked: new Set(), unread: new Map(),
      reads: [], writes: []
    };
    users.set(user.id, user);
    sessions.set(user.token, user);
    return ok(user.token);
  }

  function relation(me, method, peer) {
    if (!peer || peer === me) return fail("unavailable");
    if (method === "unblock") {
      me.blocked.delete(peer.id);
    } else if (method === "block") {
      disconnect(me, peer);
      me.blocked.add(peer.id);
    } else if (hidden(me, peer)) {
      return fail("unavailable");
    } else if (method === "request") {
      if (me.friends.has(peer.id) || me.incoming.has(peer.id)) return fail("invalid_request");
      peer.incoming.add(me.id);
    } else if (method === "remove") {
      disconnect(me, peer);
    } else {
      if (!me.incoming.delete(peer.id)) return fail("invalid_request");
      if (method === "accept") {
        me.friends.add(peer.id);
        peer.friends.add(me.id);
      }
    }
    return ok();
  }

  function thread(me, channel) {
    if (rooms.includes(channel)) return { messages: channels.get(channel) };
    if (!channel.startsWith("dm:")) return fail("invalid_channel");
    const peer = users.get(channel.slice(3));
    if (!peer || !me.friends.has(peer.id) || hidden(me, peer)) return fail("not_friends");
    const key = pair(me, peer);
    if (!channels.has(key)) channels.set(key, []);
    return { peer, messages: channels.get(key) };
  }

  function snapshot(me, conversation, channel, now) {
    const describe = user => ({ id: user.id, name: user.name, online: now - user.seen < 45_000 });
    const contacts = [...users.values()].filter(peer => peer !== me && !hidden(me, peer));
    if (conversation.peer) me.unread.delete(conversation.peer.id);
    const messages = [];
    for (const { sender, ...message } of conversation.messages) {
      const author = users.get(sender);
      if (author && !hidden(me, author)) messages.push({ ...message, from: describe(author) });
    }
    return ok({
      channel, rooms, me: describe(me), messages,
      people: contacts.map(describe),
      friends: contacts.filter(p => me.friends.has(p.id)).map(p => ({
        ...describe(p), unread: me.unread.get(p.id) ?? 0
      })),
      incoming: contacts.filter(p => me.incoming.has(p.id)).map(describe),
      outgoing: contacts.filter(p => p.incoming.has(me.id)).map(describe),
      blocked: [...me.blocked].map(key => ({ ...describe(users.get(key)), online: false }))
    });
  }

  function dispatch(method, body) {
    if (!validBody(method, body)) return fail("invalid_request");
    const now = clock();
    expire(now);
    if (method === "connect") return connect(body.name, now);
    const me = sessions.get(body.session);
    if (!me) return fail("session_expired");
    if (method === "leave") {
      drop(me);
      return ok();
    }
    const reading = method === "snapshot";
    if (!allowed(reading ? me.reads : me.writes, reading ? 90 : 30, now)) return fail("rate_limited");
    me.seen = now;

    if (targets.includes(method)) return relation(me, method, users.get(body.id));
    const inviting = method === "invite";
    const channel = inviting ? "dm:" + body.id : body.channel;
    const conversation = thread(me, channel);
    if (conversation.error) return conversation;
    if (reading) return snapshot(me, conversation, channel, now);

    const message = { id: id(), sender: me.id, at: now, text: "" };
    if (inviting) {
      if (!serverSet.has(body.server)) return fail("invalid_server");
      message.server = body.server;
    } else {
      const text = body.text.trim();
      // Keep joiners in multilingual text and emoji while rejecting control-only messages.
      const visible = text.replace(/[\u200c\u200d]/g, "");
      if (!visible.trim() || Array.from(text).length > 240 || /[\p{Cc}\p{Cf}\p{Cs}\p{Zl}\p{Zp}]/u.test(visible)) {
        return fail("invalid_message");
      }
      message.text = text;
    }
    const { messages, peer } = conversation;
    messages.push(message);
    if (messages.length > keep) messages.shift();
    if (peer) peer.unread.set(me.id, Math.min(keep, (peer.unread.get(me.id) ?? 0) + 1));
    return ok();
  }
  return { dispatch, expire };
}

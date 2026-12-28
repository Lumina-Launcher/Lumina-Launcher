// Desktop-only practice data. This object has no network, account or launcher handle.
// Its methods mirror the small subset of ctx.social used by main.js.
function rehearsal(state, t, server) {
  const me = { id: "summer", name: t("Summer", "夏川", "夏川"), online: true };
  const people = [
    { id: "pip", name: "Pip", online: true }, { id: "fern", name: "Fern", online: true },
    { id: "reed", name: "Reed", online: false }, { id: "mica", name: "Mica", online: true },
    { id: "cove", name: "Cove", online: false }
  ];
  const peer = id => people.find(p => p.id === id);
  const rooms = ["lobby", "survival"];
  const first = Date.UTC(2026, 5, 6, 18, 31);
  if (!state.camp) {
    state.screen = "chat";
    state.channel = "lobby";
    state.camp = {
      next: 4, unread: true,
      groups: { incoming: ["fern", "reed"], friends: ["pip"], outgoing: [], blocked: [] },
      messages: [
        { id: "a", channel: "lobby", from: peer("fern"), at: first,
          text: t("Meet at the pier after sunset?", "日落以后，大家去码头集合？", "日落以後，大家去碼頭集合？") },
        { id: "b", channel: "lobby", from: peer("pip"), at: first + 60000,
          text: t("I left two boats under the lanterns.", "我把两艘船停在灯笼下面了。", "我把兩艘船停在燈籠下面了。") },
        { id: "c", channel: "survival", from: peer("mica"), at: first + 120000,
          text: t("Bring a bed for the hike to the ridge.", "上山记得带床。", "上山記得帶床。") },
        { id: "welcome", channel: "dm:pip", from: peer("pip"), at: first + 180000, text: "", server }
      ]
    };
  }
  const camp = state.camp, groups = camp.groups;
  const change = (id, group) => {
    if (!peer(id)) throw { code: "unavailable" };
    for (const key of Object.keys(groups)) groups[key] = groups[key].filter(item => item !== id);
    if (group) groups[group].push(id);
    if (group !== "friends") camp.messages = camp.messages.filter(m => m.channel !== "dm:" + id);
  };
  function append(channel, text, address) {
    if (!rooms.includes(channel) && !groups.friends.some(id => "dm:" + id === channel))
      throw { code: "not_friends" };
    if (!address && (!text.trim() || Array.from(text).length > 240)) throw { code: "invalid_message" };
    const at = first + camp.next * 60000;
    camp.messages.push({ channel, text, at, from: me, id: "local" + camp.next++, ...(address ? { server } : {}) });
    camp.messages = camp.messages.slice(-24);
  }
  return {
    leave() {},
    accept: id => change(id, "friends"), decline: id => change(id),
    request: id => change(id, "outgoing"), remove: id => change(id),
    block: id => change(id, "blocked"), unblock: id => change(id),
    send: (channel, text) => append(channel, text),
    invite: id => append("dm:" + id, "", server),
    snapshot(channel = "lobby") {
      if (channel === "dm:pip") camp.unread = false;
      const visible = p => !groups.blocked.includes(p.id);
      return {
        channel, me, rooms, people: people.filter(visible),
        incoming: groups.incoming.map(peer), outgoing: groups.outgoing.map(peer),
        friends: groups.friends.map(id => ({ ...peer(id), unread: id === "pip" && camp.unread ? 1 : 0 })),
        blocked: groups.blocked.map(id => ({ ...peer(id), online: false })),
        messages: camp.messages.filter(m => m.channel === channel && visible(m.from))
      };
    }
  };
}

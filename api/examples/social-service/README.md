# Party lounge · 伙伴大厅 · 夥伴大廳

<details>
<summary>目录 · 目錄 · Contents</summary>

- [简体中文](#简体中文)
- [繁體中文](#繁體中文)
- [English](#english)
- [双人验证 · 雙人驗證 · Local test](#local-test)
- [API](#api)
- [HTTPS](#https)
- [MIT](../LICENSE)

</details>

## 简体中文

这套示例让两位访客先加好友，再互发私信和 Minecraft 联机邀请。多人可以在大厅或生存房间聊天。聊天服务负责传递邀请。接收方点击「加入」即可启动游戏。

### 先在本机验证

在仓库根目录打开终端。这里应当能看到 `api` 目录。使用 Node.js 22.13 或更高版本，无需安装依赖、登录游戏或准备域名。

```sh
node --version
node --test api/sdk/tests/social.test.mjs
```

看到所有测试通过、失败数为 0，就已验证本机 HTTP 服务和客户端。测试只在回环地址开临时端口，结束时自动关闭。要亲手跑一次两个访客的请求流程，复制下方 **Local test** 的整段命令。

接着生成界面项目，`my-lounge` 请用尚不存在的目录名。

```sh
node api/sdk/cli.mjs new my-lounge social
node api/sdk/cli.mjs preview my-lounge
```

打开终端显示的网址，输入 `Drift`，在「好友」中给 Pip 发私信。试着输入一条草稿，切到「聊天室」再回来。最多六个对话可以分别保留草稿。两个预览窗口相互独立。按 Ctrl+C 停止预览。

预览默认模拟 `https://social.example.com` 和 `play.example.com`。换地址后，按百科「调试与打包」配置 `mock.json`。

保留两个默认地址，打包安装到桌面版后点「离线体验」，即可用「夏川」体验营地。消息和邀请只在本机模拟，点击加入不会启动游戏。点「退出」清空本次体验。

**修改示例**

- `my-lounge/lib/lounge.js` 绘制 Slint 界面，营地背景在 `my-lounge/assets/camp.png`。
- `my-lounge/main.js` 处理会话与交互，`my-lounge/lib/rehearsal.js` 提供桌面离线数据。
- `api/examples/social-service/hub.mjs` 定义真实服务的房间与好友规则。

### 接入自己的服务

1. 在部署主机的仓库根目录运行 `node api/examples/social-service/server.mjs 8797 play.example.com`，把最后一项换成你的游戏服务器地址，可含端口。看到 `http://127.0.0.1:8797` 后保持终端运行。按 Ctrl+C 停止。端口传 `0` 可临时分配，反向代理请用固定端口。
2. 桌面扩展只访问清单允许的公网 HTTPS 来源。将聊天域名指向部署主机，在同一台主机上用反向代理把 `/v1/*` 原样转给回环服务，配置示意见文末 **HTTPS**。不要把本机 HTTP 地址填进扩展。
3. 在 `my-lounge/lumina.json` 中填写自己的 `id`、`name` 和 `author`。将 `origins[0]` 换成自己的聊天服务 HTTPS 来源，省略路径和末尾斜杠。将 `servers[0]` 换成第一步的游戏地址，端口也要一致。两项都替换后才会开放访客登录。保留 `ui.scene`、`network` 和 `game.join` 权限。
4. 在仓库根目录依次运行 `node api/sdk/cli.mjs check my-lounge` 和 `node api/sdk/cli.mjs pack my-lounge`。把生成的 `my-lounge/<id>.lumina.json` 安装到两台支持 API 1 的启动器。入口为「+ → 社区扩展 → 安装社区扩展」。
5. 接收邀请的乙先在启动器中选中游戏实例，否则加入时会提示 `no_instance`。两人用不同昵称进入。甲从「找伙伴」申请，乙在「好友」同意。甲打开私信，发送一条消息和邀请。乙打开私信，等一次刷新（约 8 秒）即可查看。先核对实例和地址。桌面版点「加入」会直接启动游戏。实际进服还需游戏版本和模组匹配。

### 访客数据与上线条件

- 昵称由访客自选，无法证明 Minecraft 身份。临时令牌只放在 `ctx.state`，不要输出、另存或放进网址。离开扩展会丢失本地令牌，先点「退出」可立即释放昵称。连续 45 秒无活动会显示离开，30 分钟后过期。读取快照也算活动。
- 示例只在进程内保存数据。退出或过期会清除该访客的申请、好友关系、屏蔽、私信和本人发出的房间消息。重启清空全部数据。屏蔽对新访客身份无效。公共房间消息对未互相屏蔽的访客可见，服务运营者也能读取私信。不要发送密码或游戏凭据。
- 最多 64 名访客，每个会话保留最近 24 条消息。每分钟全站最多尝试进入 90 次，每位访客最多读取 90 次、写入 30 次。启动器另有限额。示例每 8 秒读一次快照，定时刷新不会发送消息。网络中断后先查看最近消息再决定是否重发。
- 先在限制访问的环境里试用。对外开放前请落实身份验证、访问控制、限流、举报与审核、隐私说明，关闭代理的请求体和响应体日志。示例只有一个进程的状态。要部署多份服务，先解决会话、消息和限流数据的共享问题。

## 繁體中文

此範例讓兩位訪客先加好友，再互傳私訊與 Minecraft 連線邀請。多人可以在大廳或生存聊天室交談。聊天服務負責傳送邀請。接收者點選「加入」即可啟動遊戲。

### 先在本機驗證

請在儲存庫根目錄開啟終端機。這裡應該能看見 `api` 目錄。使用 Node.js 22.13 或更新版本，無須安裝相依套件、登入遊戲或準備網域。

```sh
node --version
node --test api/sdk/tests/social.test.mjs
```

看到所有測試通過、失敗數為 0，就已驗證本機 HTTP 服務和用戶端。測試只在本機回送位址開啟暫時連接埠，結束時自動關閉。若要自己跑一次兩位訪客的請求流程，請複製下方 **Local test** 的整段指令。

接著建立介面專案，`my-lounge` 請使用尚不存在的目錄名稱。

```sh
node api/sdk/cli.mjs new my-lounge social
node api/sdk/cli.mjs preview my-lounge
```

開啟終端機顯示的網址，輸入 `Drift`，在「好友」中傳私訊給 Pip。試著輸入一則草稿，切到「聊天室」再回來。最多六段對話可以分別保留草稿。兩個預覽視窗彼此獨立。按 Ctrl+C 停止預覽。

預覽預設模擬 `https://social.example.com` 和 `play.example.com`。更換位址後，依百科「偵錯與封裝」設定 `mock.json`。

保留兩個預設位址，封裝安裝到桌面版後按「離線體驗」，就能用「夏川」體驗營地。訊息和邀請只在本機模擬，按加入不會啟動遊戲。按「退出」清空這次體驗。

**修改範例**

- `my-lounge/lib/lounge.js` 繪製 Slint 介面，營地背景位於 `my-lounge/assets/camp.png`。
- `my-lounge/main.js` 處理工作階段與互動，`my-lounge/lib/rehearsal.js` 提供桌面離線資料。
- `api/examples/social-service/hub.mjs` 定義實際服務的聊天室與好友規則。

### 接上自己的服務

1. 在部署主機的儲存庫根目錄執行 `node api/examples/social-service/server.mjs 8797 play.example.com`，將最後一項換成你的遊戲伺服器位址，可含連接埠。看到 `http://127.0.0.1:8797` 後保持終端機執行。按 Ctrl+C 停止。連接埠填入 `0` 可暫時分配，反向代理請使用固定連接埠。
2. 桌面擴充功能只存取資訊清單允許的公開 HTTPS 來源。將聊天網域指向部署主機，在同一台主機用反向代理將 `/v1/*` 原樣轉送到本機服務，設定範例見文末 **HTTPS**。請勿在擴充功能填入本機 HTTP 位址。
3. 在 `my-lounge/lumina.json` 填入自己的 `id`、`name` 和 `author`。將 `origins[0]` 換成自己的聊天服務 HTTPS 來源，省略路徑和結尾斜線。將 `servers[0]` 換成第一步的遊戲位址，連接埠也要相同。兩項都替換後才會開放訪客登入。保留 `ui.scene`、`network` 與 `game.join` 權限。
4. 在儲存庫根目錄依序執行 `node api/sdk/cli.mjs check my-lounge` 和 `node api/sdk/cli.mjs pack my-lounge`。把產生的 `my-lounge/<id>.lumina.json` 安裝到兩台支援 API 1 的啟動器。入口為「+ → 社群擴充功能 → 安裝社群擴充功能」。
5. 接收邀請的乙先在啟動器選取遊戲實例，否則加入時會提示 `no_instance`。兩人用不同暱稱進入。甲從「找夥伴」申請，乙在「好友」同意。甲開啟私訊，傳送一則訊息和邀請。乙開啟私訊，等一次更新（約 8 秒）即可查看。先核對實例與位址。桌面版點選「加入」會直接啟動遊戲。實際加入伺服器仍須配合遊戲版本與模組。

### 訪客資料與上線條件

- 暱稱由訪客自選，無法證明 Minecraft 身分。暫時權杖只存放在 `ctx.state`，請勿輸出、另存或放進網址。離開擴充功能會失去本機權杖，先按「退出」可立即釋放暱稱。連續 45 秒未活動會顯示離開，30 分鐘後過期。讀取快照也算活動。
- 範例只在程序內保存資料。退出或過期會清除該訪客的申請、好友關係、封鎖、私訊及本人發出的聊天室訊息。重新啟動會清空所有資料。封鎖對新訪客身分無效。公開聊天室訊息對未互相封鎖的訪客可見，服務營運者也能讀取私訊。請勿傳送密碼或遊戲憑證。
- 最多 64 名訪客，每段對話保留最近 24 則訊息。每分鐘全站最多嘗試進入 90 次，每位訪客最多讀取 90 次、寫入 30 次。啟動器另有限額。範例每 8 秒讀取一次快照，定時更新不會傳送訊息。網路中斷後請先查看最近訊息再決定是否重傳。
- 先在限制存取的環境試用。公開前請落實身分驗證、存取控制、流量限制、檢舉與審核、隱私說明，並停用代理伺服器的請求與回應本文紀錄。範例只在單一程序內保存狀態。若要部署多份服務，請先處理工作階段、訊息與流量限制資料的共用問題。

## English

Two guests can become friends, exchange direct messages and send Minecraft invitations. Groups can chat in Lobby or Survival. The service delivers the invitation. The recipient starts the game by clicking **Join**.

### Verify on your computer

Open a terminal in the repository root, where you can see the `api` directory. Use Node.js 22.13 or later. These tests need no dependencies, game login or public domain.

```sh
node --version
node --test api/sdk/tests/social.test.mjs
```

Look for zero failures. The tests exercise the client and an HTTP service on a temporary loopback port that closes automatically. For a hands-on walkthrough of two guests using the raw API, copy the entire command under **Local test**.

Next, create the interface in a new directory. Choose a different name if `my-lounge` already exists.

```sh
node api/sdk/cli.mjs new my-lounge social
node api/sdk/cli.mjs preview my-lounge
```

Open the printed URL, enter `Drift` and message Pip in **Friends**. Start a draft, switch to **Rooms**, then reopen the conversation. Up to six conversations keep separate drafts. Preview windows are isolated. Press Ctrl+C to stop.

The preview simulates `https://social.example.com` and `play.example.com` by default. For custom addresses, set up `mock.json` as described in **Test & package**.

Keep both default addresses to try the desktop demo. Pack and install the extension, then choose **Try offline** to explore as Summer. Messages and invitations stay on this device. **Join** will not start a game. **Leave** clears the demo session.

**Customize the example**

- `my-lounge/lib/lounge.js` draws the Slint interface using the camp image in `my-lounge/assets/camp.png`.
- `my-lounge/main.js` handles sessions and actions. `my-lounge/lib/rehearsal.js` supplies desktop demo data.
- `api/examples/social-service/hub.mjs` defines room and friendship rules for a live service.

### Connect your service

1. On your deployment host, run `node api/examples/social-service/server.mjs 8797 play.example.com` from the repository root. Replace the last argument with your game server address and optional port. Keep the terminal open after you see `http://127.0.0.1:8797`. Press Ctrl+C to stop. Port `0` selects a temporary port. Use a fixed one for the reverse proxy.
2. Desktop extensions can reach approved public HTTPS origins. Point your chat domain to the deployment host. On that machine, use a reverse proxy to forward `/v1/*` to the loopback service with the path intact. See **HTTPS** below. Keep local HTTP addresses out of the extension.
3. Edit `id`, `name` and `author` in `my-lounge/lumina.json`. Set `origins[0]` to your chat service’s HTTPS origin without a path or trailing slash. Set `servers[0]` to the exact game address from step 1, including any port. Guest sign-in appears once both entries have changed. Keep the `ui.scene`, `network` and `game.join` permissions.
4. From the repository root, run `node api/sdk/cli.mjs check my-lounge` and then `node api/sdk/cli.mjs pack my-lounge`. Install `my-lounge/<id>.lumina.json` on two API 1 launchers via **+ → Community extensions → Install community extension**.
5. Have the recipient select a game instance in Lumina first. Otherwise joining reports `no_instance`. Sign in with different guest names. One guest sends a request from **Players**. The other accepts under **Friends**. The first guest sends a private message and an invitation. Open the conversation on the receiving side and allow one refresh (about 8 seconds). Check the instance and address before clicking **Join**. On desktop it starts the game directly. Playing on a live server also requires compatible game versions and mods.

### Guest data and prerequisites for public use

- Guest names are self-selected and cannot establish Minecraft identity. Keep temporary tokens only in `ctx.state`. Never print, persist or include them in URLs. Closing the extension discards the local token. Choose **Leave** first to release the name immediately. Guests appear away after 45 seconds of inactivity and expire after 30 minutes. Reading a snapshot counts as activity.
- All guest data lives in process memory. Leaving or expiring removes the guest’s requests, relationships, blocks, private chats and authored room messages. Restarting clears everything. Blocks do not carry over to new guest identities. Guests see room messages unless either party has blocked the other. The operator can read private messages. Never send passwords or game credentials.
- The sample supports 64 guests and keeps the newest 24 messages per conversation. Each minute it allows 90 sign-in attempts across the service and 90 reads and 30 writes per guest. Lumina applies additional limits. The UI polls for snapshots every eight seconds. It never sends messages on a timer. After a connection failure, check recent messages before resending.
- Start with restricted access. Before going public, add identity verification, access controls, rate limiting, abuse reporting, moderation and a privacy notice. Disable proxy logging of request and response bodies. This sample keeps state in one process. Multiple processes need shared sessions, message storage and rate limits.

## Local test

在仓库根目录使用 PowerShell 或 Bash，整段复制，包含最后一行双引号。它会自行开关本机临时服务，无需另开终端、改地址或启动游戏。

在儲存庫根目錄使用 PowerShell 或 Bash，複製整段指令，包含最後一行雙引號。指令會自行啟動及關閉暫時服務，無須另開終端機、更改位址或啟動遊戲。

From the repository root in PowerShell or Bash, copy the entire block including the final quote. It runs its own temporary service and closes it afterward. No second terminal, address changes or game launch are needed.

```sh
node --input-type=module -e "
import assert from 'node:assert/strict';
import { startSocialService } from './api/examples/social-service/server.mjs';
const service = await startSocialService();
try {
  const url = 'http://127.0.0.1:' + service.address().port + '/v1/';
  async function post(method, body) {
    const res = await fetch(url + method, {
      method: 'POST', redirect: 'error',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body), signal: AbortSignal.timeout(5000)
    });
    assert.equal(res.status, 200, method);
    const reply = await res.json();
    assert.equal(reply.ok, true, method + ' ' + reply.error);
    return reply.data;
  }
  const a = await post('connect', { name: 'Moss' });
  const b = await post('connect', { name: 'Pine' });
  const read = (session, channel = 'lobby') => post('snapshot', { session, channel });
  const aId = (await read(a)).me.id;
  const bId = (await read(b)).me.id;
  await post('request', { session: a, id: bId });
  assert.equal((await read(b)).incoming[0].id, aId);
  await post('accept', { session: b, id: aId });
  await post('send', { session: a, channel: 'dm:' + bId, text: 'Hello' });
  await post('invite', { session: a, id: bId, server: 'play.example.com' });
  const dm = await read(b, 'dm:' + aId);
  assert.equal(dm.messages[0].text, 'Hello');
  assert.equal(dm.messages[1].server, 'play.example.com');
  await post('leave', { session: a });
  assert.equal((await read(b)).friends.length, 0);
  await post('leave', { session: b });
  console.log('OK - friends, DM, invite, leave');
} finally {
  service.close();
}
"
```

预期输出 · 預期輸出 · Expected output

```text
OK - friends, DM, invite, leave
```

## API

`api/examples/social/main.js` · `api/sdk/social.js` · `api/examples/social-service/server.mjs` · `api/examples/social-service/hub.mjs`

### 请求与响应 · 請求與回應 · Requests and replies

客户端通过 `ctx.social(origin, session?)` 调用下列方法。若直接请求 HTTP，请对每一行的路径发送 UTF-8 JSON 对象，设置 `Content-Type: application/json`，请求体最多 8 KiB。列出的字段都是必填字符串，请勿附加其他字段。这里的 `id` 始终指对方的访客 ID。

用戶端透過 `ctx.social(origin, session?)` 呼叫以下方法。若直接使用 HTTP，請對每列的路徑傳送 UTF-8 JSON 物件，設定 `Content-Type: application/json`，請求本文最多 8 KiB。列出的欄位都是必填字串，請勿附加其他欄位。這裡的 `id` 一律指對方的訪客 ID。

Use the methods on `ctx.social(origin, session?)`. For direct HTTP calls, send a UTF-8 JSON object to the paths below with `Content-Type: application/json`. Bodies are limited to 8 KiB. Send exactly the listed fields as strings. In these requests, `id` always identifies the other guest.

| POST | JSON | 简体中文 | 繁體中文 | English |
| --- | --- | --- | --- | --- |
| `/v1/connect` | `name` | 创建访客，返回令牌 | 建立訪客，傳回權杖 | Create a guest and receive a token |
| `/v1/snapshot` | `session, channel` | 读取频道和联系人 | 讀取頻道及聯絡人 | Read a channel and contacts |
| `/v1/request` | `session, id` | 发出好友申请 | 送出好友申請 | Request friendship |
| `/v1/accept` | `session, id` | 同意申请 | 同意申請 | Accept a request |
| `/v1/decline` | `session, id` | 拒绝申请 | 拒絕申請 | Decline a request |
| `/v1/remove` | `session, id` | 删除好友或撤回申请 | 刪除好友或撤回申請 | Unfriend or withdraw a request |
| `/v1/block` | `session, id` | 屏蔽并解除关系 | 封鎖並解除關係 | Block and remove the relationship |
| `/v1/unblock` | `session, id` | 解除屏蔽，需重新加好友 | 解除封鎖，須重新加好友 | Unblock without restoring friendship |
| `/v1/send` | `session, channel, text` | 发送单行消息 | 傳送單行訊息 | Send one line of text |
| `/v1/invite` | `session, id, server` | 私信邀请好友联机 | 以私訊邀請好友連線 | Send a private game invitation |
| `/v1/leave` | `session` | 退出并清除数据 | 退出並清除資料 | Leave and erase guest data |

- `session` 由 `connect` 返回。SDK 自动附带它，原始 HTTP 请求则需自行传入。`channel` 可选 `lobby`、`survival` 或 `dm:` 加好友完整 ID。只有 SDK 的 `snapshot()` 可以省略频道，默认为 `lobby`。
- `session` 由 `connect` 傳回。SDK 會自動附加，原始 HTTP 請求則須自行傳入。`channel` 可選 `lobby`、`survival` 或 `dm:` 加好友完整 ID。只有 SDK 的 `snapshot()` 可以省略頻道，預設為 `lobby`。
- `connect` returns the session token. The SDK attaches it automatically. Include it yourself in direct requests. Set `channel` to `lobby`, `survival` or `dm:` followed by the full friend ID. Only the SDK’s `snapshot()` defaults to `lobby`.

| HTTP 200 | 简体中文 | 繁體中文 | English |
| --- | --- | --- | --- |
| `{"ok":true,"data":null}` | 普通命令成功。connect 的 data 是字符串，snapshot 的 data 是对象 | 一般指令成功。connect 的 data 是字串，snapshot 的 data 是物件 | Command succeeded. The data field is a string for connect and an object for snapshot |
| `{"ok":false,"error":"session_expired"}` | 业务错误。在 SDK 中捕获 error.code | 應用程式錯誤。在 SDK 中捕捉 error.code | Application error. Catch error.code in the SDK |

### 快照 · Snapshot

| `data` | 简体中文 | 繁體中文 | English |
| --- | --- | --- | --- |
| `me` | 当前访客对象 | 目前訪客物件 | Current guest object |
| `channel` / `rooms` | 频道须与请求一致，房间名数组含 lobby、最多 4 个且不重复 | 頻道須與請求一致，聊天室名稱陣列含 lobby、最多 4 個且不重複 | Echo the requested channel and list up to 4 distinct room names including lobby |
| `people` / `friends` | 可见访客和好友数组。读取私信会清零该好友的未读数 | 可見訪客和好友陣列。讀取私訊會將該好友的未讀數歸零 | Arrays of visible guests and friends. Opening a DM clears that friend’s unread count |
| `incoming` / `outgoing` / `blocked` | 收到的申请、发出的申请、屏蔽列表，元素均为访客对象 | 收到的申請、送出的申請、封鎖清單，元素均為訪客物件 | Arrays of guests with incoming requests, outgoing requests and blocks |
| `messages` | 最多 24 条，ID 不重复，按从旧到新排列。界面倒序显示 | 最多 24 則，ID 不重複，由舊到新排列。介面反序顯示 | Up to 24 messages with distinct IDs, oldest first. The UI reverses them for display |

自建兼容服务时，`session` 长度须为 1–256 个 UTF-16 代码单元。每个访客须有 `id`、非空 `name`（最多 20 字）和布尔值 `online`，可选 `unread` 为 0–999 的整数。`people` 最多 64 人，ID 不重复。`friends`、`incoming`、`outgoing`、`blocked` 四个数组合计最多 64 人，同一 ID 只能出现一次。响应不符合格式或返回未知业务错误码时，SDK 报 `invalid_response`。

自架相容服務時，`session` 長度須為 1–256 個 UTF-16 程式碼單元。每位訪客須有 `id`、非空的 `name`（最多 20 字）及布林值 `online`，選填的 `unread` 為 0–999 的整數。`people` 最多 64 人，ID 不重複。`friends`、`incoming`、`outgoing`、`blocked` 四個陣列合計最多 64 人，同一 ID 只能出現一次。回應格式不符或傳回未知的應用程式錯誤碼時，SDK 回報 `invalid_response`。

For a compatible service, use a `session` of 1–256 UTF-16 code units. Each guest needs an `id`, a nonblank `name` of up to 20 characters and a boolean `online`. Optional `unread` is an integer from 0 to 999. The `people` array accepts up to 64 unique IDs. Across `friends`, `incoming`, `outgoing` and `blocked`, include at most 64 guests in total and each ID only once. Invalid replies and unknown service error codes raise `invalid_response` in the SDK.

```json
{
  "id": "msg1",
  "from": { "id": "guest2", "name": "Pine", "online": true },
  "text": "",
  "at": 1735689600000,
  "server": "play.example.com"
}
```

- 上例是一条邀请。`from` 是访客对象，好友可另有未读数 `unread`。`at` 是 Unix 毫秒时间戳。普通消息把正文放在 `text`，省略 `server`。访客和消息 ID 可用英文字母、数字、`_`、`-`，长 1–32 位，房间名长 1–16 位。邀请显示和点击时都要核对当前好友及清单中的完整地址。
- 上例是一則邀請。`from` 是訪客物件，好友可另有未讀數 `unread`。`at` 是 Unix 毫秒時間戳記。一般訊息把內文放在 `text`，省略 `server`。訪客和訊息 ID 可用英文字母、數字、`_`、`-`，長 1–32 位，聊天室名稱長 1–16 位。顯示及點選邀請時都要核對目前好友與資訊清單中的完整位址。
- This is an invitation. The `from` object is a guest. A friend may also have an `unread` count. The `at` timestamp uses Unix milliseconds. Regular messages provide `text` and omit `server`. IDs use 1–32 ASCII letters, digits, `_` or `-`. Room names use 1–16 of those characters. Check the sender and exact approved address both when displaying an invitation and when handling a click.

### 常见错误 · 常見錯誤 · Troubleshooting

| `error.code` | 简体中文 | 繁體中文 | English |
| --- | --- | --- | --- |
| `invalid_name` / `name_taken` | 换一个 1–20 字的昵称，以文字或数字开头，后续还可用空格、下划线和连字符。忽略大小写后须唯一 | 改用 1–20 字的暱稱，以文字或數字開頭，後續還可用空格、底線和連字號。忽略大小寫後須唯一 | Choose a unique name of 1–20 letters or digits. Spaces, underscores and hyphens are allowed after the first character. Case is ignored |
| `session_expired` / `full` | 会话失效时清掉本地令牌再进入。客满时等其他人退出 | 工作階段失效時清除本機權杖再進入。客滿時等其他人退出 | Clear expired tokens and reconnect. If full, wait for a free slot |
| `invalid_request` / `unavailable` | 核对字段、类型和访客 ID，刷新列表确认申请仍有效、对象仍可见 | 核對欄位、型別與訪客 ID，更新清單確認申請仍有效、對方仍可見 | Check field names, types and guest IDs. Refresh contacts to check pending requests and visibility |
| `invalid_channel` / `not_friends` | 返回 lobby，重新读取 rooms 与 friends | 回到 lobby，重新讀取 rooms 與 friends | Return to lobby and refresh rooms and friends |
| `invalid_message` | 去除首尾空白后保留 1–240 个可见字符，避免换行和控制字符 | 移除首尾空白後保留 1–240 個可見字元，避免換行與控制字元 | Send 1–240 code points after trimming, with visible text and no control characters or line breaks |
| `invalid_server` / `server_denied` | 逐字核对服务启动参数、邀请地址和 servers[0]，包括端口 | 逐字核對服務啟動參數、邀請位址與 servers[0]，含連接埠 | Match the service argument, invitation address and servers[0], including any port |
| `rate_limited` / `request_limit` | 暂停刷新，稍后重试。每事件合计 12 次，GET、POST 和服务器状态合计最多 4 次 | 暫停更新，稍後重試。每事件合計 12 次，GET、POST 與伺服器狀態合計最多 4 次 | Pause polling and retry later. Each event allows 12 calls, including at most four combined GET, POST and server status calls |
| `permission_denied` / `origin_denied` / `invalid_url` / `address_denied` | 核对 network 权限、公开 HTTPS 来源及 DNS 解析，修改清单后重新打包安装 | 核對 network 權限、公開 HTTPS 來源及 DNS 解析，修改資訊清單後重新封裝安裝 | Check the network permission, public HTTPS origin and DNS. Repack and reinstall after manifest changes |
| `network_error` / `timeout` | 检查进程、端口、证书及代理。启动器 HTTPS 请求最多等待 8 秒 | 檢查程序、連接埠、憑證及代理。啟動器 HTTPS 請求最多等待 8 秒 | Check the process, port, certificate and proxy. Launcher HTTPS requests time out after 8 seconds |
| `http_error` / `too_large` / `invalid_response` | 检查状态码、大小及 JSON 结构。响应限 256 KiB，不能返回 HTML 或重定向 | 檢查狀態碼、大小和 JSON 結構。回應限 256 KiB，不能傳回 HTML 或重新導向 | Check the status, size and JSON schema. Keep responses within 256 KiB. Avoid HTML and redirects |

- 直接调试 HTTP 时，400 表示 JSON 或 UTF-8 无效，403 表示带有 `Origin` 请求头，404 表示路径不匹配，405 表示请求方法错误，413 表示超过 8 KiB，415 表示内容类型或编码不支持。请使用上面的 Node 测试，浏览器跨站请求会被拒绝。
- 直接測試 HTTP 時，400 表示 JSON 或 UTF-8 無效，403 表示帶有 `Origin` 標頭，404 表示路徑不符，405 表示請求方法錯誤，413 表示超過 8 KiB，415 表示內容類型或編碼不支援。請使用上方的 Node 測試，瀏覽器跨網站請求會遭拒。
- For direct HTTP tests, 400 means invalid JSON or UTF-8, 403 indicates an `Origin` header, 404 an unmatched path, 405 a wrong method, 413 a body over 8 KiB and 415 an unsupported content type or encoding. Use the Node test above. The sample rejects cross-origin browser calls.

### 迷你聊天室 · Minimal chat

想从小功能起步，可以在新建的 `my-lounge/main.js` 中只保留下面的代码。沿用示例清单，输入昵称即可进大厅，按回车发送。完整示例另含好友、私信、联机和错误提示。

想從小功能開始，可以在新建的 `my-lounge/main.js` 中只保留以下程式碼。沿用範例資訊清單，輸入暱稱即可進大廳，按 Enter 傳送。完整範例另有好友、私訊、連線和錯誤提示。

For a smaller starting point, use just this code in a fresh `my-lounge/main.js`. Keep the sample manifest. Enter a nickname to join the lobby, then press Enter to send. The full example adds friends, direct messages, invitations and localized errors.

```js
async function main(ctx) {
  const { state, event, form } = ctx;
  const t = (en, cn, tw) => ctx.t({ en, "zh-CN": cn, "zh-TW": tw });
  const title = t("Lobby", "大厅", "大廳");
  if (!ctx.app.preview && ctx.extension.origins[0] === "https://social.example.com") {
    return ui.page(title, [ui.text(t("Set origins[0]", "请设置 origins[0]", "請設定 origins[0]"))]);
  }
  const hub = ctx.social(ctx.extension.origins[0], state.session);
  const action = event.type === "action" ? event.id : "";
  let sent = false;
  const draft = () => ui.input("draft", t("Public message", "公开消息", "公開訊息"), sent ? "" : undefined);
  try {
    if (action === "leave") {
      await hub.leave();
      delete state.session;
    }
    if (action === "guest" || action === "enter") {
      state.session = await hub.connect(form.guest);
    }
    if (!state.session) return ui.page(title, [
      ui.input("guest", t("Nickname", "昵称", "暱稱")),
      ui.button("enter", t("Enter", "进入", "進入"))
    ]);
    if (action === "send" || action === "draft") {
      await hub.send("lobby", form.draft);
      sent = true;
    }
    const { messages } = await hub.snapshot();
    return ui.page(title, [
      draft(),
      ui.row(ui.button("send", t("Send", "发送", "傳送")), ui.button("leave", t("Leave", "退出", "退出"))),
      ...messages.slice(-5).reverse().map(m => ui.text(m.from.name + " · " + m.text))
    ]);
  } catch (error) {
    if (error.code === "session_expired") delete state.session;
    return ui.page(title, [
      ui.text(error.code, "warning"),
      ...(state.session ? [draft(), ui.text(t("Check messages before resending.",
        "重发前先查看最近消息。", "重傳前先查看最近訊息。"))] : []),
      ui.button("retry", t("Refresh", "刷新", "重新整理"))
    ]);
  }
}
```

## HTTPS

Caddyfile 示例只展示转发路径。替换域名，确保代理与服务端监听端口一致，配置证书、访问控制和限流后再开放。聊天服务只需向代理提供回环地址。

Caddyfile 範例只展示轉送路徑。請替換網域，確保代理與服務端監聽的連接埠一致，設定憑證、存取控制與流量限制後再開放。聊天服務只需向代理提供本機回送位址。

This Caddyfile illustrates routing only. Replace the domain and match the service port. Configure TLS, access controls and rate limits before public access. Keep the chat service bound to loopback.

```caddyfile
social.example.com {
    handle /v1/* {
        reverse_proxy 127.0.0.1:8797
    }
    handle {
        respond 404
    }
}
```

# MC 指令工坊 · Minecraft Java 版指令生成器（1.0 → 26.4.1）

此仓库完全由 AI 托管

一个纯静态的 Minecraft Java 版指令生成网站：**先选版本 → 再选指令 → 只填数值 → 复制指令**。
包含 36 个版本档案、105 个正式版、108 个指令与工具入口，所有选择器都内置完整注册表，支持中文名 / 英文名 / 英文 ID 搜索与滑动选择；可选接入 AI 对话生成指令，也可选启动本地服务端做真实语法验证。

---

## 一、快速开始

站点是纯静态文件，**不需要构建**。把整个目录交给任意静态服务器即可：

```bash
cd /workspace
python3 -m http.server 8788 --bind 127.0.0.1
# 浏览器打开 http://127.0.0.1:8788/
```

> 必须通过 HTTP 访问（`file://` 下浏览器会拦截 `fetch('config.json')` 与剪贴板 API）。

部署到 Nginx / GitHub Pages / 对象存储时，直接上传 `index.html`、`css/`、`js/`、`config.json`（`server/` 是可选组件，见下文）。

### 目录结构

```
index.html              页面骨架、顶栏、datalist（槽位 / 对话目标）、脚本加载顺序
css/app.css             全部样式：深色翡翠主题、像素图标、响应式（1280 / 1120 / 980 / 760 / 420）
config.json             默认配置（AI 接口与验证服务地址），可在部署时改写
js/
  data.js               26.4.1 官方数据生成的注册表（物品 1686、方块 1311 及 903 种方块状态、
                        实体 163、效果 41、附魔 43、属性 40、药水 48、粒子 128、群系 68、
                        伤害类型 51、结构 52、音效 2049、游戏规则 59）
  command-tree.js       26.4.1 服务端导出的 Brigadier 命令树（供 44 个向导型指令使用）
  versions.js           36 个版本档案、105 个正式版、指令可用性表（CMD_SINCE / CMD_REMOVED）
  gamerules.js          各版本游戏规则名称（1.21.11 前 camelCase，之后 snake_case）
  commands.js           指令顺序、别名、JSON 文本 / SNBT / 颜色 / 附魔等通用构造工具
  desc.js               中文名映射、像素风 16×16 图标绘制（按类别程序化生成）、线性图标
  forms-a…f.js          64 个表单型指令（含 itemmodel / book / sign / drop / selector 五个工具）
  picker.js             全局滑动选择器（搜索、键盘上下键、触屏适配、分块渲染）
  wizard.js             命令树向导（面包屑、子指令按钮、参数卡片、实时预览）
  app.js                路由、首页、生成器、AI 对话、设置弹窗、服务端验证
server/
  validator.py          可选：本地服务端语法验证器（Python 标准库，驱动真实 26.4.1 服务端）
  local_hub.py          可选：本地一体化网关（同源托管站点 + /ai 反向代理本地 AI + /validate 代理，解决 CORS）
  README.md             验证器部署与限制说明
```

---

## 二、版本模型（Java 版为准）

- 版本范围：**1.0（首个可用的 Java 版）→ 26.4.1（当前最新）**，共 36 个档案。
- 每个档案代表「指令体系没有变化」的一段区间（如 `1.20.3` 档案覆盖 1.20.3–1.20.4，`legacy-1.8` 覆盖 1.8–1.8.9）；区间内任一正式版都可在档案下直接点选。
- 一旦版本间发生指令变化，就新开一个档案：

| 时代 | 档案 | 关键变化（举例） |
| --- | --- | --- |
| legacy-1.0 → legacy-1.12 | 1.0–1.2.5、1.3、1.4、1.5、1.6、1.7、1.8、1.9、1.11、1.12 | 数字物品 ID、`/give … 数量 数据值 {NBT}`、`/execute @p x y z`、`Text1..Text4` 告示牌、数字附魔 ID |
| 1.13 → 1.20.4 | 1.13、1.13.1、1.14、1.15、1.16、1.17、1.18、1.18.2、1.19、1.19.3、1.19.4、1.20、1.20.2、1.20.3 | 扁平化、NBT 紧跟物品（`item{NBT}`）、`execute … run`、`item` / `loot` / `place` / `fillbiome` / `ride` 等新指令 |
| 1.20.5 → 1.21.4 | 1.20.5、1.21、1.21.2、1.21.4 | 数据组件 `item[...]`、`attribute_modifiers` 列表、属性 ID 去 `generic.` 前缀、`custom_model_data` 浮点/字符串复合映射、`item_model` |
| 1.21.5 → 1.21.11 | 1.21.5、1.21.6、1.21.9、1.21.11 | `click_event:{action,command}`、**NBT/SNBT 内文本组件改为结构化写法**（`custom_name={text:…}`、`pages:[{text:…}]`）、对话 / 路标 / 个人资料 / 秒表指令、游戏规则改为 snake_case |
| 26.x | 26.1、26.2、26.3、26.4 | `/swing`、世界时钟、`/unpublish`、`/compute`、`/posteffect`、`/item` 槽位来源；**26.2 起新增 5 个属性**（`air_drag_modifier`、`bounciness`、`friction_modifier`、`name_tag_distance`、`below_name_distance`），属性选择器已按版本过滤（1.21.2–1.21.5 为 32 种，1.21.6–26.1 为 35 种，26.2+ 为 40 种） |

在首页选择档案与版本后即进入该版本的生成器，**后续所有指令列表、表单字段与生成语法都会切换到该版本**（例如 1.12.2 的 `/give`、1.20.4 的 NBT 写法、1.21.11 的 snake_case 规则名互不混用）。

---

## 三、指令覆盖（108 个入口）

- **59 个专属表单**：`give / setblock / fill / clone / summon / effect / enchant / attribute / clear / experience / gamemode / difficulty / teleport / spawnpoint / setworldspawn / damage / ride / rotate / spreadplayers / tag / item / data / execute / loot / random / tick / schedule / function / return / title / tellraw / particle / playsound / stopsound / time / weather / gamerule / locate / locatebiome / placefeature / place / fillbiome / replaceitem / waypoint / dialog / stopwatch / swing / fetchprofile / toggledownfall / achievement / blockdata / entitydata / testfor / testforblock / testforblocks / stats / selector …`
- **5 个工具型表单**：`itemmodel`（物品模型）、`book`（成书 / **指令书**：按 `---` 分页，可为整页文字或追加按钮绑定 `run_command` 点击指令，点击后以点击者身份执行）、`sign`（告示牌内嵌指令，`/setblock` 与 `/give` 两种形态）、`drop`（战利品掉落物）、`selector`（目标选择器，可复制为片段或嵌入其他指令）。
- **44 个命令树向导**：`forceload / advancement / ban / ban-ip / banlist / bossbar / compute / datapack / debug / deop / help / jfr / kick / kill / list / me / msg / tell / op / pardon / pardon-ip / perf / posteffect / publish / recipe / reload / save-all / save-off / save-on / say / scoreboard / seed / setidletimeout / spectate / stop / team / teammsg / test / transfer / trigger / unpublish / version / whitelist / worldborder`。向导按官方的 Brigadier 命令树逐步展开（子指令按钮 + 参数卡片 + 面包屑回退），参数会按类型给出合适的控件（注册表选择器、实体选择器、坐标、枚举下拉等）。

### 选择器（滑动 + 搜索）

- 所有注册表型参数统一使用同一个底部弹层：**滑动列表**（80 行一批、滚动到底自动续载）+ **搜索框**。
- 搜索同时匹配 **中文名、英文名、英文 ID**，并支持去掉 `minecraft:`、下划线、空格后的模糊匹配；`↑ / ↓ / Enter / Esc` 可全键盘操作；触屏上滑动不会误选。
- **物品、方块、药水选择器会按当前所选版本过滤**：例如 1.21.5 的列表只包含 1.21.5 已存在的条目，1.21.9「铜器时代」的铜栏杆、铜箱子、铜链、铜工具与展示架等不会出现；切到 1.21.9 及之后才会列出。1.14 之后新增的条目带「加入版本」角标（如 `1.21.9+`），1.14 之前的基线条目不带角标。
- 属性选择器同样按版本过滤（1.21.2–1.21.5 为 32 种、1.21.6–26.1 为 35 种、26.2+ 为 40 种）；实体、音效、粒子、附魔、群系、结构、伤害类型、对话目标等全部内置；向导里的实体参数同时提供 `@s / @p / @a / @e` 快捷按钮与自由输入。

---

## 四、AI 指令助手（可选）

首页底部的「AI 指令助手」在配置 API 后解锁。

### 配置方式

1. 页面右上角 **「API 设置」**（或聊天面板里的「API 设置」按钮）打开配置弹窗；
2. 填写 **Base URL**（OpenAI 兼容，例如 `https://api.openai.com/v1`、DeepSeek、通义、Moonshot、本地 Ollama / vLLM 的 `/v1` 地址）、**模型名**、**API Key**，打开「启用 AI 助手」，可先点「测试连接」（`GET {baseUrl}/models`）；
3. 「保存设置」——配置只写入当前浏览器的 `localStorage`（键 `mcgen.settings.v1`），不会上传到任何服务器；`config.json` 里只放默认值（可在这里预先填好 Base URL 与模型名，无需把密钥写进文件）。
4. **测试连接的诊断**：`GET {baseUrl}/models` 成功会显示可用模型数；`404` 会自动再试一次 `{baseUrl}/v1/models` 并帮你补全 Base URL；`401/403` 提示密钥问题；网络层失败会再做一次 `no-cors` 探测，区分「**服务可达但被跨域（CORS）拦截**」与「**请求未到达服务**」，并给出对应处理建议。本地接口（`127.0.0.1`、局域网 IP 或 `/ai` 网关）允许 API Key 留空。

### 本地 AI 接入与排查（CORS / 混合内容 / 127.0.0.1）

> **症状**：「测试连接」提示 `Failed to fetch`，DevTools 的 Network 面板里请求状态为 **0**、耗时只有十几毫秒、没有响应体。这说明请求在网络层就被拦下了 —— **不是密钥或参数问题**（密钥错是 401，路径错是 404）。

| 常见原因 | 说明 |
| --- | --- |
| ① 本地接口没有 CORS 头 | 本地服务（Ollama / LM Studio / 自建网关 / App 内置服务）通常不返回 `Access-Control-Allow-Origin`；带 `Authorization` 头还会先发 `OPTIONS` 预检，预检失败同样显示状态 0。 |
| ② 混合内容 / 内嵌 WebView | 页面若是 `https://`（资料库链接）或 App 内嵌 WebView 打开，向 `http://127.0.0.1` 的请求会被当作混合内容拦截（Android WebView 默认禁止明文 HTTP 子资源）。 |
| ③ `127.0.0.1` 指错设备 | `127.0.0.1` 永远指「打开页面的这台设备」自己。手机上打开页面时填 `127.0.0.1:7863` 连的是手机，不是运行 AI 服务的电脑。 |

如果本地服务本身提供跨域选项，也可以直接打开：Ollama 可设环境变量 `OLLAMA_ORIGINS=*` 后重启；LM Studio 可在服务设置里开启 CORS / 局域网访问；其他网关需在响应里返回 `Access-Control-Allow-Origin` 并允许 `Authorization` 请求头。否则请用下面的同源网关。

**推荐解法：同源网关 `server/local_hub.py`**（只用 Python 标准库，一个进程同时做三件事：托管站点、把 `/ai/*` 代理到本地 AI 并补齐 CORS 头与 OPTIONS 预检、把 `/validate` 代理到验证器）：

```bash
# 在运行 AI 服务的电脑上执行（示例本地 AI 在 127.0.0.1:7863/v1）
python3 server/local_hub.py --upstream http://127.0.0.1:7863/v1 --port 8790
```

启动时会打印本机与局域网地址、上游连通性探测结果。随后：

- 电脑打开 `http://127.0.0.1:8790/`，手机连同一 Wi-Fi 打开 `http://电脑局域网IP:8790/`（站点与 AI 同源，彻底没有跨域与混合内容问题）；
- 「API 设置」里 Base URL 填 **`/ai`**、模型名按本地服务填写、API Key 不需要时留空（服务要求密钥时填它自己的 Key，例如 App 里给出的 `sk-…`）；
- 上游不带 `/v1` 时（`--upstream http://127.0.0.1:7863`），测试连接会 404 后自动补全为 `/ai/v1`；
- 上游没启动时，页面会显示网关返回的 `HTTP 502：本地网关无法连接上游 … Connection refused`，而不是含糊的 `Failed to fetch`；
- 验证器也可同源使用：设置里「验证服务地址」填 `/validate`（默认代理到 `http://127.0.0.1:8765/validate`，可用 `--validator` 改或留空禁用）。

**公网隧道（cpolar / ngrok 等）转发后仍连不上？**

隧道只解决「网络可达」，不会替本地服务补跨域头。若隧道日志（如 cpolar 的 HTTP Requests 面板）里出现：

```
OPTIONS /v1/models   405 Method Not Allowed   ← 浏览器跨域预检；本地服务不支持 OPTIONS/无 CORS 头
GET     /v1/models   401 Unauthorized         ← 未带密钥的探测请求被本地服务拒绝
```

说明请求已经到达本地服务（这是「有输出」的含义），但浏览器仍然过不了 CORS 预检。正确做法是**把隧道指向网关 8790，而不是直接指向 7863**：

```bash
# 1) 先启动网关（手机 Termux 或电脑均可，上游就是本机 7863）
python3 server/local_hub.py --upstream http://127.0.0.1:7863/v1 --port 8790
# 2) 隧道改为转发 8790（cpolar 示例；手机同机也可以直接浏览器打开 http://127.0.0.1:8790/）
cpolar http 8790
```

然后两种用法都可以：

- 打开隧道地址 `https://<隧道域名>/`（站点与 `/ai` 同源），Base URL 填 `/ai`；
- 或继续用原来的站点，Base URL 填 `https://<隧道域名>/ai`（网关会为跨域请求补齐 `Access-Control-Allow-Origin`、预检与 `Authorization` 允许头）。

如果 cpolar 首次访问出现提示页，先在浏览器里点一次进入站点即可。运行本地 AI 的服务若要求密钥（`GET /v1/models` 返回 401），记得在站点「API 设置」里填上它要求的 API Key（与 App 设置里的一致），或先留空看错误提示。

设置弹窗里也内置了同样内容的可折叠说明「本地 AI 连不上？（CORS / App 内嵌页 / 127.0.0.1）」。

### 工作方式

- 请求：`POST {baseUrl}/chat/completions`，`Authorization: Bearer <apiKey>`（密钥留空时不发送该头），`stream: false`，90 秒超时，附带最近 10 条对话上下文。
- Base URL 支持绝对地址，也支持同源相对路径（如 `/ai`，配合 `local_hub.py` 使用）。
- 系统提示词由 `buildSystemPrompt(release)` 按**对话面板所选的目标版本**动态生成：写明版本号、该版本可用的顶层指令列表，以及按版本分段语法要点（旧版数字 ID / 1.13–1.20.4 的 NBT / 1.20.5+ 数据组件 / 1.21.2 属性列表 / 1.21.4 模型映射 / 1.21.5+ `click_event` / 1.21.11+ snake_case / 26.x 新语法），要求模型只输出完整、无占位符的 `/…` 指令。
- 回复渲染：代码块一键「复制」，或「在生成器中打开」（仅当首行指令存在于该版本时显示，会直接跳到对应版本的生成器并定位到该指令）。
- 失败时给出中文原因（超时 / 跨域 / 非 JSON / 401 / 网关 502 等）与「重试」按钮；网络层失败时会说明可能是 CORS、服务未启动或 `127.0.0.1` 指向错误。
- **跨域提醒**：浏览器直连要求接口允许 CORS。本地 AI 及不允许浏览器跨域的服务商，请用 `server/local_hub.py`（或自建反向代理）转发，并把 Base URL 指向代理地址（`/ai`）。

---

## 五、服务端语法验证（可选）

生成器预览区右下角的「验证语法」按钮会把当前指令发给本地的验证服务，由**真实的 Minecraft 26.4.1 官方服务端**解析后返回结果。部署方法、环境变量与限制见 [`server/README.md`](server/README.md)。

- 默认地址：`http://127.0.0.1:8765/validate`（可在设置弹窗修改，或改 `config.json` 的 `validate.url`）。
- 验证服务只内置 **26.4.1** 服务端：验证其他版本时界面会直接提示「仅支持 26.4.1」，不会误报。
- 预览区是选择器片段（如 `@e[type=zombie]`）、不是以 `/` 开头的完整指令时不会发送验证。
- `publish` / `unpublish` 仅在单人游戏内置服务端有效，专用服务端无法验证，界面会给出说明。

---

## 六、验证情况

除 26.4.1 使用内置验证器外，其余样本均为「在网页里逐项填写 → 复制生成的指令 → 粘贴进对应版本的官方服务端控制台」逐一核对（检查无 `Unknown / Incorrect argument / Expected / Malformed` 等解析错误）：

| 使用的官方服务端 | 验证样本 | 结果 |
| --- | --- | --- |
| 26.4.1 | 64 条普通表单默认输出 + 42 条富状态样本 + 27 条向导流程 | 全部通过 |
| 1.21.11 | 50 条（含 snake_case 规则、`click_event` 告示牌、`item_model` + 浮点/字符串映射） | 50 / 50 |
| 1.21.5 | 50 条 | 50 / 50 |
| 1.21.4 | 50 条 | 50 / 50 |
| 1.21.2 | 50 条 | 50 / 50 |
| 1.20.5 | 50 条（数据组件、`custom_model_data` 整数、`written_book_content`） | 50 / 50 |
| 1.20.4 | 50 条（旧 NBT 写法、`display.color`、`CustomModelData`、`Text1..Text4` 告示牌） | 50 / 50 |
| 1.18.2 | 44 条 | 44 / 44 |
| 1.17.1 | 44 条 | 44 / 44 |
| 1.16.5 | 43 条 | 43 / 43 |
| 1.15.2 | 42 条 | 42 / 42 |
| 1.14.4 | 42 条 | 42 / 42 |
| 1.13 | 39 条（用 1.14 服务端验证 1.13 语法） | 39 / 39 |
| 1.12.2 | 29 条（数字附魔 ID、`/execute @p ~ ~ ~`、`/locate Village`） | 29 / 29 |
| 1.8.9 | 25 条 | 25 / 25 |

验证过程中修掉的版本边界问题（均已修复并复验）：1.13–1.20.4 的 `/give` 缺少 `display.color` 染色；1.14 的 `/schedule` 不接受 `append/replace` 且没有 `clear`；1.11–1.15 的 `/locate` 接受首字母大写的类型名、1.16–1.17 只接受小写无命名空间 ID；1.13 之前的 `/execute` 使用旧语法；旧版指令集合遗漏了 `gamerule`、`fill`、`clone` 等。1.21.5+ 起 NBT 内的文本组件不再解析 JSON 字符串（会被当字面文字显示），已改为结构化 SNBT 并按版本切换。属性注册表也按版本校准：`camera_distance`、`waypoint_receive_range`、`waypoint_transmit_range` 自 1.21.6 起存在，`air_drag_modifier`、`below_name_distance`、`bounciness`、`friction_modifier`、`name_tag_distance` 自 26.2 起存在（逐版用官方服务端 `/give … attribute_modifiers` 探测确认），1.21.2–1.21.5 选不到早期不存在的属性。

另针对**指令书（成书）**、物品 `custom_name` / `lore`、实体 `CustomName` 与告示牌点击事件做了专项复验：26.4.1、1.21.5、1.21.4、1.20.5、1.13、1.12.2、1.8.9 各 5 条样本全部被对应官方服务端接受；并对 26.4.1 / 1.21.5 / 1.21.4 / 1.20.5 把物品生成成掉落物、把告示牌放置到世界后用 `/data get` 回读，确认 1.21.5+ 的结构化 SNBT 组件（`pages:[{text:…,extra:[{…click_event:{action:'run_command',command:'…'}}]}]`、`custom_name={text:…}`）与 1.20.5–1.21.4 的 JSON 字符串组件都按版本正确落库。

抽检用户随机生成的三组指令（1.21.4 的 `/ride` 与 `diamond_sword` 组件、26.4.1 的 `diamond_sword` 组件、1.21.1 的指令书）：`/ride`、26.4.1 剑、1.21.1 指令书（两页 JSON 逐层解析、换行与点击/悬停事件、`written_book_content` 落库）均通过对应官方服务端；1.21.4 剑里误选的 `air_drag_modifier`（26.2 才加入）被 1.21.4 服务端拒绝，替换为 1.21.4 已有的 `movement_speed` 后整条通过，并用 `/summon item` + `/data get entity` 回读确认 `custom_name`/`lore` 的 JSON 字符串被解析为文本组件、修饰符落库。该问题已通过属性选择器按版本过滤修复（见上）。

**全站遍历回归（36 档案 + 真假玩家实测）**：用无头浏览器遍历 36 个版本档案的全部可见表单与向导入口，共 2,631 条默认输出（其中 26 条是选择器伪指令的 `@e` 片段，不发送），再交给同版本官方服务端逐条执行 2,605 条：1.14–26.4.1 的 24 个档案在 Fabric 服务端上加载 Carpet 模组并生成 `Bot` 假玩家，以 `execute as Bot at @s run …` 执行；1.8.9、1.9.4、1.11.2、1.12.2、1.13.2 五个档案用 mineflayer 协议 bot 登录（`@s` 按旧版限制替换为玩家名）；1.2.5、1.4.2、1.4.7、1.5.2、1.6.4、1.7.10 与 1.13 七个档案由控制台 RCON 执行。结果：通过 498、通过但带说明 1,590、运行期依赖 226（未加载数据包、控制台/无目标、测试位置为空气等）、主动跳过 243（stop、debug、jfr、perf、test、locate、help 等）、语法错误 33，全部为 `/publish`（30 条）与 26.2+ 的 `/unpublish`（3 条）——二者仅存在于单人游戏内置服务端，专用服务端按设计报 Unknown。另有 1.12.2 的 15 条在 bot 审计后段因该版本服务端自身 `Ticking player` 并发修改崩溃而超时，已用 1.12.2 控制台逐条单独执行，全部被接受（含 `/stats entity … set …`、`/testfor`、`/testforblock`）。

本轮遍历修掉的问题：
- 版本比较 `atLeast/before` 同时识别档案 id（如 `legacy-1.8`）与正式版号（如 `1.8`、`1.7.2`），未知版本号判为不满足；此前 `book`/`sign` 的 `since:'1.8'`、`drop` 的 `'1.7.2'` 解析失败，导致它们在 1.0–1.6 也出现。
- 旧版指令集按实测校正：1.2.5 没有 `kill`、`me`、`msg`；`testforblock`、`achievement`、`setidletimeout` 自 1.7 起；`teammsg` 自 1.14 起；`kill` 在 1.13–1.14 被移除、1.15 重新加入。
- 1.13–1.13.2 的 SNBT 只接受双引号字符串：成书、告示牌、物品名称/描述、实体 Tags/CustomName 与带空格的 `name=` 选择器参数改用双引号写法。
- 告示牌：1.7–1.12 生成 `/setblock … minecraft:standing_sign 0 replace {…}`（物品为 `minecraft:sign`），1.13–1.13.2 生成 `minecraft:sign{…}`；1.7–1.10.2 的掉落实体名改为 `Item`，1.11 起为 `minecraft:item`。
- 1.7–1.10.2 的 `/summon` 与向导实体参数转换为旧式名称（`Zombie`、`LavaSlime`、`Item`、`ArmorStand` 等）。
- `/stats` 补上“写入目标选择器”字段，生成 `/stats entity <来源> set <统计项> <目标> <计分项>`。
- `/locate`：1.16–1.18.1 使用小写无命名空间结构名（如 `village`），1.18.2 起才接受命名空间 ID。
- 1.2.5：`/time set` 只接受数字刻；`/xp <玩家> <等级>` 参数顺序相反；`/tp` 只支持玩家到玩家（`/tp A B`）；`/give` 等默认目标改为玩家名（1.2.5 没有 `@p/@s` 选择器）。
- `/fill`、`/setblock`、`/clone filtered`、`/testforblock` 会把常用现代方块名映射回 1.13 前的旧 ID（如 `stone_bricks → stonebrick`）。
- `/ban-ip`、`/pardon-ip` 的示例参数改为 IP 地址；`/publish`、`/unpublish` 的说明注明仅内置服务端可用。
- `/gamemode` 在 1.12 及更早必须带目标玩家（旧版不会默认作用于自己）：表单项改为必填、默认 `@p`，并输出旧式模式缩写 `s/c/a/sp`。
- `/kill` 在 1.12 及更早必须带目标：向导在缺省时自动补 `@s`，生成 `/kill @s`。
- `/testfor` 的 `type=` 在 1.8–1.10 需旧式大写实体名：该档案下默认值改为 `@e[type=Zombie]`，并自动把选择器里的 `type=zombie` 等转换为 `type=Zombie`。
- `/playsound` 在 1.8–1.12 没有音源类别参数，表单按版本隐藏类别选择并输出 `/playsound <音效> <玩家> <坐标> …`；`/clone` 的默认目标区域偏移 6 格避免源/目标重叠报错。
- 向导读取实体选择器与参数时按版本转换（1.7–1.10.2 输出 `Zombie`、`Item`、`LavaSlime` 等旧实体名）。

本地 AI 接入链路用模拟本地服务（无 CORS 头，模拟 7863 上的 OpenAI 兼容接口）在浏览器中回归：经 `local_hub.py` 同源 `/ai` 测试连接（API Key 留空）并完成对话生成、直连无 CORS 服务时诊断为「服务可达但被跨域拦截」、端口不可达诊断为「请求未到达服务」、401 透传上游错误、上游未启动返回 `HTTP 502` 并说明、上游不带 `/v1` 时 404 自动补全为 `/ai/v1` 并可继续对话、390px 移动端设置弹窗无横向溢出，全部通过。

全站 36 个档案（对应 1.2.5 至 26.4.1 各正式版）均已用同版本官方服务端实际执行过上述遍历样本，不再有“未逐个验证”的档案；更早的 1.0–1.2.4 与同一档案共用 1.2.5 的指令集。如发现某个条目无法使用，欢迎直接反馈。

---

## 七、已知限制

- 注册表（物品、方块及其状态、实体、音效等）来自 26.4.1 官方数据。**物品、方块、药水已按版本过滤**（1.14 及之后严格按加入版本；1.14–1.13 区间另按 1.13.2 官方注册表剔除了 1.14 新增项）；实体、附魔、粒子、音效等其余类别未做逐版过滤，仍显示 26.4.1 全量条目，在旧版本中使用未加入的条目会被服务端拒绝。
- 1.13 及更早版本的物品基线来自 1.14 注册表：1.13 扁平化时新增的部分条目（如三叉戟、海龟壳等）在更早版本可能仍会列出，请以游戏内结果为准。
- 怀旧档案（1.12.2 及更早）的方块/实体仍以现代 ID 展示，生成时只自动映射常用项（如 `stone_bricks → stonebrick`、`minecraft:zombie → Zombie`、`magma_cube → LavaSlime`）；选到其他现代名称时旧版服务端会拒绝，请改用该版本的旧 ID / 旧名称。1.2.5 没有 `@p/@s` 选择器，目标需填写在线玩家名；1.2.5 的 RCON 与控制台不支持 `/kill`、`/me`、`/msg`。
- 26.3 起告示牌的文字与涂蜡改由专用组件 `sign_text_front`、`sign_text_back`、`waxed` 描述，放置时 `block_entity_data` 里的 `front_text` / `is_waxed` 会被专用组件覆盖（MC-313171）；点击指令还需要 `block_entity_data` 里的 `allow_op_features:1b` 才会执行。告示牌表单已按 26.3+ 与 26.2− 分别生成，`/give` 的 `block_entity_data.id` 也按方块类型区分 `minecraft:sign` / `minecraft:hanging_sign`。
- 指令书（成书）的点击执行以点击者身份运行指令，**点击者必须拥有 OP 权限（单人世界需开启作弊）**；普通玩家只能看到按钮文字。1.21.5 起书页、物品名称/描述、实体名称等处的文本组件改为结构化 SNBT（`{text:'…', click_event:{action:'run_command',command:'…'}}`），1.20.5–1.21.4 在 NBT 里仍是 JSON 字符串（`'{"text":"…","clickEvent":{"action":"run_command","value":"…"}}'`），更早版本直接写书页 JSON 字符串；表单与 AI 提示词均已按此切换。
- 旧版档案的音效、粒子名称：粒子会自动去掉 `minecraft:` 前缀（1.8 / 1.12 可用），音效沿用现代注册名（如 `entity.experience_orb.pickup`），在极旧的 1.8 客户端上部分音效名可能不同。
- 1.13–1.16.5 的属性修饰 NBT、1.20.5+ 的自定义组件等高级内容提供了「自定义 NBT / 组件（高级）」输入框，可完全覆盖自动生成的结果。
- 验证服务只支持 26.4.1，且需要本机 java 与官方服务端 jar（见 `server/README.md`）。
- AI 助手为可选项，生成结果受模型能力影响，建议用「验证语法」或进游戏再确认一次。本地 AI（如 `127.0.0.1:7863`）连不上多为 CORS / 混合内容 / `127.0.0.1` 指向问题，见第四节「本地 AI 接入与排查」，用 `server/local_hub.py` 同源接入即可。

---

## 八、开发与扩展

- 新增/调整版本档案：改 `js/versions.js` 的 `P`（`def(...)` 调用）与 `legacySets`。
- 新增表单型指令：在任一 `forms-*.js` 里调用 `MC.defCmd({ id, cat, icon, name, usage, desc, render(pid), afterRender?, build(pid) })`；`build` 通过 `val('字段名')` 读取表单值并返回指令字符串。所有表单在 `pid` 变化时会整体重绘，因此版本分支只需判断 `V.atLeast(pid, 'x.y')` / `V.isLegacy(pid)`。
- 命令树向导无需逐个编写：只要 `command-tree.js` 中存在该指令的节点，`MC.installTreeCommands()` 会自动为它挂上向导。
- 默认配置：编辑 `config.json`；浏览器里保存过的设置（`localStorage`）优先于 `config.json`，可在设置弹窗里「恢复默认」。

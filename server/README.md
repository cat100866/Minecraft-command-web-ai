# MC 指令工坊 · 服务端语法验证器

`validator.py` 是一个只依赖 Python 标准库的小型 HTTP 服务。它在后台常驻一个**真实的 Minecraft Java 版 26.4.1 官方服务端**，把网页发来的指令原样写入服务端控制台（stdin），再读取控制台日志判断语法是否被命令树接受。

```
浏览器「验证语法」按钮 ──POST /validate──▶ validator.py ──stdin──▶ 官方 26.4.1 服务端
                                          ◀──stdout 日志解析──
```

## 一、准备

1. **Java 25**（26.4.1 服务端要求；`java -version` 应显示 25.x）。
2. **26.4.1 官方服务端 jar**：从 Mojang 版本清单下载 26.4.1 的 `server.jar`，重命名如 `server-26.4.1.jar`。
3. 准备一个可写的**服务端运行目录**（例如 `/srv/mc-2641`）。首次启动时脚本会自动写入 `eula.txt`（`eula=true`），服务端会在该目录生成 `world/`、`logs/` 等文件。

> 建议在运行目录的 `server.properties` 中提前设置 `online-mode=false`、`level-type=minecraft\:flat`、`server-port=<空闲端口>`，首次启动会更快，也不会与同机其他服务端冲突。验证器不需要任何玩家真正进入服务器。

## 二、启动

```bash
cd /workspace
JAVA=/path/to/jdk25/bin/java \
SERVER_JAR=/path/to/server-26.4.1.jar \
SERVER_DIR=/srv/mc-2641 \
MC_MEM=1G \
HOST=127.0.0.1 PORT=8765 \
python3 server/validator.py
```

看到 `MCGen 验证服务已启动：http://127.0.0.1:8765/validate` 即表示 HTTP 服务已就绪；服务端本身**在收到第一条 `/validate` 请求时**才会拉起（`GET /` 此时会显示 `"alive": false`），需要数十秒完成启动。健康检查：

```bash
curl http://127.0.0.1:8765/
# {"ok": true, "service": "mcgen-validator", "supported": ["26.4.1"], "serverVersion": "26.4.1", "alive": true}
```

### 环境变量

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `JAVA` | `java` | Java 25 可执行文件路径 |
| `SERVER_JAR` | （空，必填） | 官方 26.4.1 服务端 jar 路径 |
| `SERVER_DIR` | 当前目录 | 服务端运行目录（可写） |
| `HOST` | `127.0.0.1` | 监听地址；对外提供时设为 `0.0.0.0` 并放在反向代理之后 |
| `PORT` | `8765` | 监听端口 |
| `ALLOW_ORIGIN` | （空） | 默认允许同源请求与本机回环来源（`http://127.0.0.1:*`、`http://localhost:*`、`http://[::1]:*`，任意端口）。其他跨域站点可填逗号分隔的来源白名单，或显式设为 `*`（仅建议本机调试） |
| `MC_MEM` | `1G` | 传给服务端的 `-Xmx` |
| `BOOT_TIMEOUT` | `240` | 等待服务端出现 `Done (...)` 的最长秒数 |
| `CMD_WAIT` | `0.55` | 每条指令写入后收集日志的等待秒数 |

## 三、接口

### `GET /`

返回服务状态 JSON（见上）。

### `POST /validate`

请求体（JSON）：

```json
{ "version": "26.4.1", "command": "/give @s minecraft:diamond_sword[enchantments={sharpness:5}] 1" }
```

`command` 必须以 `/` 开头且不能包含换行；`version` 可留空（等同 26.4.1）。不满足时返回 HTTP 400 与 `error` 说明。

响应：

```json
{ "ok": true,  "message": "服务端未输出错误（部分指令静默成功）", "echo": "…控制台最后几行…" }
{ "ok": false, "message": "Unknown item（出错位置：…diamond_sword] 1）", "echo": "…" }
{ "ok": false, "skipped": true, "message": "验证服务只内置了 26.4.1 官方服务端，无法验证 1.20.4 的指令" }
```

判定逻辑：

- 若服务端在指令之后输出了 `Unknown or incomplete command`、`Incorrect argument for command`、`Unknown or incorrect argument`、`Expected …`、`Malformed`、`Unknown item/block/entity type/effect/enchantment/attribute/particle/sound event/structure/biome/dimension/recipe/advancement/loot table` 等**解析期错误**（含 `<--[HERE]` 指针），判为 `ok: false`，并把指针行作为 `message` 返回。
- 只出现运行期提示（`No player was found`、`No entity was found`、`Unknown function …`、`Only players may be affected …`、`That position is not loaded` 等）判为 `ok: true`——说明语法已被命令树接受，只是当前没有玩家/函数/区块满足条件。
- 仅支持 `version: "26.4.1"`（也接受留空）。其他版本直接返回 `skipped`，网页会提示「验证服务基于 26.4.1 官方服务端，仅支持 26.4.1 版本」。

## 四、网页端配置

- 默认地址在 `config.json` 的 `validate.url`（默认 `http://127.0.0.1:8765/validate`，`enabled` 可留 `false`，地址始终可编辑）。
- 也可在网页「API 设置」弹窗里修改「验证服务地址」并保存（写入浏览器 `localStorage`）。
- 修改地址后，生成器预览区右下角的「验证语法」按钮会按新地址发送请求。
- 网页跑在本机回环地址（`localhost` / `127.0.0.1` / `[::1]` 任意端口）时，默认同源或跨端口直连均可直接使用，无需设置 `ALLOW_ORIGIN`。若网页托管在其他域名/内网 IP 下，请把 `ALLOW_ORIGIN` 设为该网页来源（如 `http://192.168.1.10:8080`）或逗号分隔白名单；显式设 `ALLOW_ORIGIN=*` 表示允许任意来源（仅用于本机调试）。非白名单来源的 POST 会返回 403。

## 五、限制与安全

- **仅 26.4.1**：只内置了一个 26.4.1 服务端；其他版本的指令请以对应版本游戏内结果为准。
- **单人内置服务端专用指令**：`publish` / `unpublish` 在专用服务端上不存在，验证器无法验证，网页会直接给出说明而不发送请求。
- **指令会在服务端真实执行**：语法正确时指令会按其语义生效（例如 `/setblock` 会真的改动验证世界、`/stop` 会停掉服务端）。这正是验证器的工作原理，因此**不要把端口暴露给不可信来源**；验证世界建议使用超平坦地图并定期删除重建。
- 验证器不保存任何请求内容，也不写数据库；日志只保留在内存里的最近若干行。
- 服务端崩溃或退出后，下一次请求会自动尝试重新拉起（受 `BOOT_TIMEOUT` 限制）。
- 并发请求会排队逐个写入控制台（互斥锁），每条指令约占用 `CMD_WAIT` 秒。

---

## 六、本地一体化网关 `local_hub.py`（AI 代理 + 同源站点）

本地 AI（如 `127.0.0.1:7863/v1` 上的 OpenAI 兼容服务）没有 CORS 头，或网页在 `https://` / App 内嵌 WebView 中被混合内容策略拦截时，浏览器会直接报 `Failed to fetch`（DevTools 里状态 0）。`local_hub.py` 用一个进程同时提供：

- `GET /…`：同源托管项目静态站点（`index.html`、`css/`、`js/`、`config.json`）；
- `/ai/*`：反向代理到 `--upstream`（默认 `http://127.0.0.1:7863/v1`），回显 `Origin`、响应 `OPTIONS` 预检、补 `Access-Control-Allow-Private-Network: true`，流式透传响应体；上游不可达时返回 `HTTP 502` 与 `{"error":{"message":"本地网关无法连接上游 …"}}`；
- `/validate`：反向代理到 `--validator`（默认 `http://127.0.0.1:8765/validate`），让验证器也可同源调用。

```bash
python3 server/local_hub.py \
  --upstream http://127.0.0.1:7863/v1 \
  --validator http://127.0.0.1:8765/validate \
  --host 0.0.0.0 --port 8790
```

启动时会打印本机 / 局域网访问地址与上游探测结果（`GET /v1/models`）。网页端「API 设置」：Base URL 填 `/ai`，模型名按本地服务填写，API Key 不需要时留空（服务要求密钥时填该服务自己的 Key）；验证地址填 `/validate`。上游不带 `/v1` 时（`--upstream http://127.0.0.1:7863`）网页测试连接会在 404 后自动补全为 `/ai/v1`。手机访问需与运行网关的电脑处于同一局域网，并使用启动时打印的 `http://电脑IP:8790/`。

**配合 cpolar / ngrok 等公网隧道**：不要直接把 7863 暴露给浏览器——隧道不会补跨域头（日志会显示 `OPTIONS … 405` 预检失败、`GET … 401` 未授权）。让隧道转发网关的 8790 端口（`cpolar http 8790`），然后打开 `https://<隧道域名>/` 并把 Base URL 设为 `/ai`（或保留原站点，把 Base URL 设为 `https://<隧道域名>/ai`，网关会按请求的 `Origin` 回显 `Access-Control-Allow-Origin` 并处理 `OPTIONS` 预检）。网关与 7863 在同一台手机上时（Termux 等），也可以直接用手机浏览器打开 `http://127.0.0.1:8790/`，完全不经隧道。

#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
本地一体化网关 local_hub.py —— 同源托管站点 + 反向代理本地 AI 接口
====================================================================
解决浏览器直连本地 AI（如 http://127.0.0.1:7863/v1）时最常见的三类失败：
  1. CORS：本地服务没有返回 Access-Control-Allow-Origin，带 Authorization 头还会触发
     OPTIONS 预检，预检失败时 DevTools 里表现为 status 0、类型 unknown、耗时十几毫秒；
  2. 混合内容 / 本地网络访问：页面通过 https:// 或 App 内嵌 WebView 打开时，向
     http://127.0.0.1 发请求可能被拦截；
  3. 127.0.0.1 的含义：它永远指“打开页面的这台设备”自己。手机打开页面时填 127.0.0.1
     连的是手机，不是运行 AI 服务的电脑。

本脚本把三件事合成一个进程（只用 Python 标准库，无需安装依赖）：
  · /              同源托管本仓库的静态站点（index.html、css、js、config.json）
  · /ai/...        反向代理到 --upstream（默认 http://127.0.0.1:7863/v1），补齐跨域头、
                   OPTIONS 预检与 Private-Network 头，上游不可达时返回带说明的 502 JSON
  · /validate      反向代理到 --validator（默认 http://127.0.0.1:8765/validate，可选）

用法：
  python3 server/local_hub.py
  python3 server/local_hub.py --upstream http://127.0.0.1:7863/v1 --port 8790
  python3 server/local_hub.py --upstream http://127.0.0.1:7863        # 上游不带 /v1 时，Base URL 填 /ai/v1
  python3 server/local_hub.py --host 127.0.0.1                         # 只允许本机访问

启动后：
  电脑浏览器打开  http://127.0.0.1:8790/   （或手机连同一 Wi-Fi 后打开提示里的局域网地址）
  站点内「API 设置」→ 启用 AI 对话 → Base URL 填  /ai  → 模型名按本地服务填写
  （本地接口通常不需要密钥，API Key 可留空；也可照常填写本地服务要求的 key）
"""
import argparse
import http.client
import json
import os
import socket
import sys
import urllib.error
import urllib.parse
import urllib.request
import re
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

HOP_BY_HOP = {
    "connection", "keep-alive", "proxy-authenticate", "proxy-authorization",
    "te", "trailers", "trailer", "transfer-encoding", "upgrade", "host",
    "content-length",
}
SKIP_FORWARD = HOP_BY_HOP | {"accept-encoding", "origin", "referer"}

# B7：/validate 代理同样拦截管理类命令，避免恶意页面经同源网关绕过验证器限制
BLOCKED_COMMANDS = frozenset((
    "stop", "op", "deop", "ban", "ban-ip", "pardon", "pardon-ip", "whitelist",
    "save-off", "save-all", "save-on", "kick", "reload", "restart", "shutdown",
    "debug", "publish", "unpublish",
))
ALLOWED_ORIGINS = frozenset(x.strip() for x in os.environ.get("ALLOW_ORIGIN", "").split(",") if x.strip())
LOCAL_ORIGIN = re.compile(r"^http://(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?$")


class HubHandler(SimpleHTTPRequestHandler):
    server_version = "MCLocalHub/1.0"
    protocol_version = "HTTP/1.0"   # 关闭连接即可作为流式响应边界，SSE 也能逐块透传
    upstream = ""
    validator = ""

    # ── 基础工具 ──────────────────────────────────────────────────────────
    def log_message(self, fmt, *args):
        sys.stderr.write("  %s - %s\n" % (self.address_string(), fmt % args))

    def _origin_allowed(self, origin):
        """B7：只放行同源、本机或显式白名单来源，拒绝任意第三方网页。"""
        if not origin:
            return True
        if origin in ALLOWED_ORIGINS or LOCAL_ORIGIN.match(origin):
            return True
        host = self.headers.get("Host", "")
        return bool(host) and origin in ("http://" + host, "https://" + host)

    def _cors_headers(self):
        origin = self.headers.get("Origin")
        allowed = self._origin_allowed(origin)
        req_headers = self.headers.get("Access-Control-Request-Headers") or (
            "Authorization, Content-Type, Accept, api-key, x-api-key, "
            "OpenAI-Organization, OpenAI-Project"
        )
        out = [
            ("Vary", "Origin"),
            ("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS, HEAD"),
            ("Access-Control-Allow-Headers", req_headers),
            ("Access-Control-Max-Age", "600"),
        ]
        if allowed:
            if origin:
                out.insert(0, ("Access-Control-Allow-Origin", origin))
            out.append(("Access-Control-Allow-Private-Network", "true"))
        return out

    def _json(self, code, obj):
        data = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        for k, v in self._cors_headers():
            self.send_header(k, v)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("Connection", "close")
        self.end_headers()
        try:
            self.wfile.write(data)
        except (BrokenPipeError, ConnectionResetError):
            pass
        self.close_connection = True

    # ── 路由 ──────────────────────────────────────────────────────────────
    def _route(self):
        p = urllib.parse.urlsplit(self.path).path
        if p == "/ai" or p.startswith("/ai/"):
            return "ai"
        if p == "/validate" or p.startswith("/validate/"):
            return "validator"
        return ""

    def do_OPTIONS(self):
        self.send_response(204)
        for k, v in self._cors_headers():
            self.send_header(k, v)
        self.send_header("Content-Length", "0")
        self.send_header("Connection", "close")
        self.end_headers()
        self.close_connection = True

    def do_GET(self):
        kind = self._route()
        if kind:
            return self._proxy(kind)
        return super().do_GET()

    def do_HEAD(self):
        kind = self._route()
        if kind:
            return self._proxy(kind)
        return super().do_HEAD()

    def do_POST(self):
        kind = self._route()
        if kind:
            if not self._origin_allowed(self.headers.get("Origin")):
                return self._json(403, {"error": {"message": "来源未被允许，拒绝访问本地网关"}})
            return self._proxy(kind)
        return self._json(404, {"error": {"message": "404 未找到：" + self.path}})

    do_PUT = do_POST
    do_PATCH = do_POST
    do_DELETE = do_POST

    # ── 反向代理 ──────────────────────────────────────────────────────────
    def _proxy(self, kind):
        target = self.upstream if kind == "ai" else self.validator
        if not target:
            return self._json(404, {"error": {"message": "本地网关未配置该代理目标"}})
        if kind == "validator" and self.command == "POST":
            try:
                n = int(self.headers.get("Content-Length") or 0)
                raw = self.rfile.read(n) if n > 0 else b""
                payload = json.loads(raw.decode("utf-8") or "{}") if raw else {}
            except Exception:
                raw, payload = b"", {}
            # 缓存原始请求体，避免二次读取
            self._cached_body = raw
            words = str(payload.get("command", "")).lstrip("/").split()
            blocked = set(words[:1])
            if "run" in words:
                ri = words.index("run")
                if ri + 1 < len(words):
                    blocked.add(words[ri + 1].lower().lstrip("/"))
            bad = next((w.lower() for w in blocked if w.lower().lstrip("/") in BLOCKED_COMMANDS), None)
            if bad:
                return self._json(403, {"ok": False, "error": "出于安全考虑，禁止执行管理指令 /%s" % bad})

        # 读取请求体
        body = None
        if self.command in ("POST", "PUT", "PATCH"):
            try:
                n = int(self.headers.get("Content-Length") or 0)
            except ValueError:
                n = 0
            body = getattr(self, "_cached_body", None)
            if body is None:
                body = self.rfile.read(n) if n > 0 else b""

        u = urllib.parse.urlsplit(self.path)
        t = urllib.parse.urlsplit(target)
        if not t.scheme or not t.hostname:
            return self._json(500, {"error": {"message": "代理目标格式无效：" + target}})

        if kind == "ai":
            base_path = t.path.rstrip("/")
            sub = u.path[len("/ai"):]          # "" 或 "/models" 或 "/chat/completions"
            path = (base_path + sub) or "/"
        else:
            path = t.path or "/"               # /validate 的目标地址整体替换
        if u.query:
            path += "?" + u.query

        fwd = {}
        for k, v in self.headers.items():
            if k.lower() in SKIP_FORWARD:
                continue
            fwd[k] = v
        if body is not None and not any(k.lower() == "content-length" for k in fwd):
            fwd["Content-Length"] = str(len(body))
        fwd["Accept-Encoding"] = "identity"

        timeout = 300 if (kind == "ai" and self.command == "POST") else 20
        port = t.port or (443 if t.scheme == "https" else 80)
        conn_cls = http.client.HTTPSConnection if t.scheme == "https" else http.client.HTTPConnection
        conn = conn_cls(t.hostname, port, timeout=timeout)
        try:
            conn.request(self.command, path, body=body, headers=fwd)
            resp = conn.getresponse()
        except Exception as e:  # 连接被拒绝、超时、DNS 失败等
            try:
                conn.close()
            except Exception:
                pass
            reason = str(e) or e.__class__.__name__
            msg = (
                "本地网关无法连接上游 " + target + "：" + reason +
                "。请确认本地 AI 服务已启动、--upstream 的地址与端口正确。"
            )
            return self._json(502, {"error": {"message": msg}})

        try:
            self.send_response(resp.status, resp.reason)
            for k, v in resp.getheaders():
                if k.lower() in HOP_BY_HOP or k.lower() in ("server", "date"):
                    continue
                if k.lower().startswith("access-control-"):
                    continue  # 统一使用网关自己的跨域头
                self.send_header(k, v)
            for k, v in self._cors_headers():
                self.send_header(k, v)
            self.send_header("Cache-Control", "no-store")
            self.send_header("Connection", "close")
            self.end_headers()
            while True:
                chunk = resp.read(2048)
                if not chunk:
                    break
                self.wfile.write(chunk)
                self.wfile.flush()
        except (BrokenPipeError, ConnectionResetError):
            pass
        except Exception as e:
            sys.stderr.write("  [proxy] 转发响应出错：%s\n" % e)
        finally:
            try:
                resp.close()
            except Exception:
                pass
            try:
                conn.close()
            except Exception:
                pass
        self.close_connection = True


def make_handler(root, upstream, validator):
    class Handler(HubHandler):
        pass
    Handler.upstream = upstream or ""
    Handler.validator = validator or ""

    def factory(*args, **kwargs):
        kwargs["directory"] = root
        return Handler(*args, **kwargs)
    return factory


def lan_ips():
    ips = set()
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("10.255.255.255", 1))
        ips.add(s.getsockname()[0])
        s.close()
    except Exception:
        pass
    try:
        for info in socket.getaddrinfo(socket.gethostname(), None, socket.AF_INET):
            ips.add(info[4][0])
    except Exception:
        pass
    return sorted(ip for ip in ips if not ip.startswith("127."))


def probe_upstream(target):
    """启动时探测一次上游 /models，仅用于打印提示，不影响网关对外服务。"""
    u = urllib.parse.urlsplit(target)
    base = u.path.rstrip("/")
    cands = [base + "/models"]
    if not base.endswith("/v1"):
        cands.append(base + "/v1/models")
    last = ""
    for p in cands:
        url = urllib.parse.urlunsplit((u.scheme, u.netloc, p, "", ""))
        req = urllib.request.Request(url, headers={"Accept": "application/json"})
        try:
            with urllib.request.urlopen(req, timeout=2.5) as r:
                data = json.loads(r.read().decode("utf-8", "replace"))
                n = len(data.get("data", [])) if isinstance(data, dict) else 0
                return True, "上游 %s 可访问（GET %s → 200，%d 个模型）" % (target, p, n)
        except urllib.error.HTTPError as e:
            if e.code in (401, 403):
                return True, "上游 %s 可访问（GET %s 返回 HTTP %d，需要 API Key）" % (target, p, e.code)
            last = "GET %s → HTTP %d" % (p, e.code)
        except Exception as e:
            last = str(e) or e.__class__.__name__
    return False, "暂时连不上上游 %s（%s）。请确认本地 AI 服务已启动；网关已就绪，可稍后重试。" % (target, last)


def main():
    here = os.path.dirname(os.path.abspath(__file__))
    root = os.path.dirname(here)
    ap = argparse.ArgumentParser(description="MC 指令工坊本地一体化网关：同源托管站点 + 本地 AI 反向代理（解决 CORS）")
    ap.add_argument("--host", default="0.0.0.0", help="监听地址，默认 0.0.0.0（手机可通过局域网访问）；只限本机用 127.0.0.1")
    ap.add_argument("--port", type=int, default=8790, help="监听端口，默认 8790")
    ap.add_argument("--root", default=root, help="静态站点根目录（默认脚本上一级目录）")
    ap.add_argument("--upstream", default="http://127.0.0.1:7863/v1",
                    help="本地 AI 的 OpenAI 兼容地址（默认 http://127.0.0.1:7863/v1），/ai/* 会转发到这里")
    ap.add_argument("--validator", default="http://127.0.0.1:8765/validate",
                    help="可选：服务端语法验证器地址（默认 http://127.0.0.1:8765/validate），/validate 会转发到这里；留空禁用")
    ap.add_argument("--no-probe", action="store_true", help="启动时不探测上游")
    args = ap.parse_args()

    root = os.path.abspath(args.root)
    if not os.path.isfile(os.path.join(root, "index.html")):
        sys.stderr.write("错误：--root 下没有 index.html：%s\n" % root)
        sys.exit(2)

    try:
        httpd = ThreadingHTTPServer(
            (args.host, args.port),
            make_handler(root, args.upstream.strip().rstrip("/"), args.validator.strip()),
        )
    except OSError as e:
        sys.stderr.write("无法监听 %s:%d：%s\n（端口被占用时换一个，例如 --port 8791）\n" % (args.host, args.port, e))
        sys.exit(1)
    httpd.daemon_threads = True

    ok, info = (True, "") if args.no_probe else probe_upstream(args.upstream)
    line = "─" * 62
    sys.stdout.write("\n" + line + "\n  本地一体化网关已启动（站点 + /ai 同源代理）\n" + line + "\n")
    sys.stdout.write("  站点（本机）    http://127.0.0.1:%d/\n" % args.port)
    if args.host in ("0.0.0.0", "::", ""):
        for ip in lan_ips():
            sys.stdout.write("  站点（局域网）  http://%s:%d/\n" % (ip, args.port))
    sys.stdout.write("  AI 代理         /ai/*  →  %s\n" % args.upstream)
    if args.validator:
        sys.stdout.write("  验证代理        /validate  →  %s\n" % args.validator)
    sys.stdout.write("  上游状态        %s%s\n" % ("✓ " if ok else "! ", info))
    sys.stdout.write(
        "\n  使用方法：在站点右上角「API 设置」→ 勾选启用 AI 对话 → Base URL 填  /ai\n"
        "  （模型名按本地服务填写；本地接口不需要密钥时 API Key 可留空）\n"
        "  手机访问：手机与这台电脑连同一个 Wi-Fi，用上面的局域网地址打开即可。\n" + line + "\n\n"
    )
    sys.stdout.flush()
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        sys.stdout.write("\n已停止本地网关。\n")
    finally:
        httpd.server_close()


if __name__ == "__main__":
    main()

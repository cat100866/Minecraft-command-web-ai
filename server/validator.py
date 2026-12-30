#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
MC 指令工坊 · 可选的服务端语法验证器（仅依赖 Python 标准库）

它驱动一个真实的 Minecraft Java 版 26.4.1 官方服务端：
  POST /validate  {"version": "26.4.1", "command": "/give @s diamond_sword[...] 1"}
返回：
  {"ok": true|false, "message": "...", "echo": "服务端控制台最后几行输出"}

原理：把指令写入服务端控制台（stdin），收集随后约 0.5 秒的日志。
如果日志里出现命令树的解析错误（Unknown or incomplete command / Expected / Incorrect argument …）
就判定为语法不通过；否则语法通过（“No player was found”这类是运行期条件不满足，不影响语法）。

用法：
  JAVA=/path/to/java SERVER_JAR=/path/to/server-26.4.1.jar SERVER_DIR=/path/to/server-dir \
      python3 server/validator.py
环境变量：
  HOST（默认 127.0.0.1）  PORT（默认 8765）  ALLOW_ORIGIN（默认空：仅同源及本机回环来源；可设 * 或逗号分隔白名单）
  MC_MEM（默认 1G）  BOOT_TIMEOUT（默认 240 秒）  CMD_WAIT（默认 0.55 秒）
"""
import json
import os
import re
import subprocess
import sys
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

JAVA = os.environ.get('JAVA', 'java')
SERVER_JAR = os.environ.get('SERVER_JAR', '')
SERVER_DIR = os.environ.get('SERVER_DIR', os.getcwd())
HOST = os.environ.get('HOST', '127.0.0.1')
PORT = int(os.environ.get('PORT', '8765'))
# B7：默认只接受同源 / 本机来源；如需跨域请显式设置 ALLOW_ORIGIN（* 或逗号分隔白名单）
ALLOW_ORIGIN = os.environ.get('ALLOW_ORIGIN', '')
# 本机回环来源（任意端口）：python -m http.server 8788 等静态服务直连 8765 也应放行
LOCAL_ORIGIN_RE = re.compile(r'^https?://(?:127\.0\.0\.1|localhost|\[::1\])(?::\d{1,5})?$', re.I)
MC_MEM = os.environ.get('MC_MEM', '1G')
BOOT_TIMEOUT = float(os.environ.get('BOOT_TIMEOUT', '240'))
CMD_WAIT = float(os.environ.get('CMD_WAIT', '0.55'))
SUPPORTED = ('26.4.1',)

# B7：禁止借语法验证器执行服务端管理/关服命令
BLOCKED_COMMANDS = frozenset((
    'stop', 'op', 'deop', 'ban', 'ban-ip', 'pardon', 'pardon-ip', 'whitelist',
    'save-off', 'save-all', 'save-on', 'kick', 'reload', 'restart', 'shutdown',
    'debug', 'publish', 'unpublish',
))
NO_OUTPUT_MSG = '未在等待窗口内收到服务端输出，无法确认语法是否通过'

# 命令树解析失败时 Brigadier 会输出的标记
SYNTAX_MARKERS = (
    'Unknown or incomplete command',
    'Incorrect argument for command',
    'Unknown or incorrect argument',
    'Expected whitespace to end one argument',
    'Unknown item',
    'Unknown block type',
    'Unknown effect',
    'Unknown enchantment',
    'Unknown attribute',
    'Unknown particle',
    'Unknown sound event',
    'Unknown structure',
    'Unknown biomes',
    'Unknown dimension',
    'Unknown recipe',
    'Unknown advancement',
    'Unknown loot table',
    'Invalid or unknown enchantment',
    'Invalid item stack',
    'Invalid block state',
    'Invalid UUID',
    'Invalid color',
    'Invalid name',
    'Invalid operation',
    'Invalid objective',
    'Invalid scoreboard slot',
    'Invalid NBT',
    'Malformed',
    'Too many arguments',
    'Expected ',
)


class Console:
    """常驻的原版服务端进程，串行化地送入指令并收集日志。"""

    def __init__(self):
        self.proc = None
        self.lines = []          # 每项为 (单调递增序号, 文本)，避免裁剪造成游标错位
        self.serial = 0
        self.lock = threading.Lock()
        self.start_lock = threading.Lock()
        self.ready = threading.Event()
        self.version = None

    def start(self):
        # B3：重启时必须清除 ready 与旧日志，否则 ready.wait() 会立刻返回、把启动期当成「无报错=通过」
        with self.start_lock:
            if self.alive() and self.ready.is_set():
                return
            self.ready.clear()
            with self.lock:
                self.lines.clear()
                self.serial = 0
            self.version = None
            if not SERVER_JAR or not os.path.isfile(SERVER_JAR):
                raise RuntimeError('未找到服务端 jar，请设置环境变量 SERVER_JAR 指向官方 server-26.4.1.jar')
            if not os.path.isfile(os.path.join(SERVER_DIR, 'eula.txt')):
                with open(os.path.join(SERVER_DIR, 'eula.txt'), 'w', encoding='utf-8') as f:
                    f.write('eula=true\n')
            cmd = [JAVA, '-Xmx' + MC_MEM, '-Xms256M', '-DbundlerMainClass=net.minecraft.server.Main', '-jar', SERVER_JAR, 'nogui']
            proc = subprocess.Popen(cmd, cwd=SERVER_DIR, stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                                    stderr=subprocess.STDOUT, text=True, bufsize=1, encoding='utf-8', errors='replace')
            self.proc = proc
            threading.Thread(target=self._reader, args=(proc,), daemon=True).start()
            if not self.ready.wait(BOOT_TIMEOUT):
                raise RuntimeError('服务端在 %d 秒内没有就绪，请查看 %s/logs/latest.log' % (BOOT_TIMEOUT, SERVER_DIR))
            # 冷启动打印 Done 后，26.x 首个 tick 与初次存档可能阻塞服务端线程 1~2 秒；
            # 先用唯一标记指令等到真实回执，避免「重启后第一条指令」误判为无法判定
            try:
                with self.lock:
                    ws = self.serial
                self.proc.stdin.write('say __VALIDATOR_WARMUP__\n')
                self.proc.stdin.flush()
                wdead = time.time() + 20
                while time.time() < wdead and self.alive():
                    with self.lock:
                        got = any(n > ws and '__VALIDATOR_WARMUP__' in t for n, t in self.lines)
                    if got:
                        break
                    time.sleep(0.1)
            except Exception:
                pass
            # B8.1：版本行可能被 bundler 解压输出挤出前 60 行，改在全量日志里兜底查找
            if not self.version:
                for _, ln in self.lines:
                    m = re.search(r'Starting minecraft server version (\S+)', ln)
                    if m:
                        self.version = m.group(1)
                        break
                if not self.version:
                    self.version = 'unknown'

    def _reader(self, proc):
        for line in proc.stdout:
            with self.lock:
                self.serial += 1
                self.lines.append((self.serial, line.rstrip('\r\n')))
                if len(self.lines) > 4000:
                    del self.lines[:2000]
            # B8.1：出现即记录，不依赖固定行号窗口
            m = re.search(r'Starting minecraft server version (\S+)', line)
            if m:
                self.version = m.group(1)
            if proc is self.proc and 'Done (' in line and 'For help, type' in line:
                self.ready.set()
        # 旧进程退出产生的 EOF 不能解除新进程的就绪等待
        if proc is self.proc:
            self.ready.set()

    def alive(self):
        return self.proc is not None and self.proc.poll() is None

    def send(self, command):
        if not self.alive():
            self.start()
        # B3：无论新启还是复用，写命令前必须等新进程真正就绪
        if not self.ready.wait(BOOT_TIMEOUT):
            raise RuntimeError('服务端未在 %d 秒内就绪，无法验证指令' % BOOT_TIMEOUT)
        with self.lock:
            if not self.alive() or not self.ready.is_set():
                raise RuntimeError('服务端进程已退出或尚未就绪')
            start = self.serial
            self.proc.stdin.write(command + '\n')
            self.proc.stdin.flush()
        time.sleep(CMD_WAIT)
        # B8.3：按序号切片，裁剪日志不会导致 start 索引错位；sleep 期间不可持锁，否则阻塞 _reader
        with self.lock:
            out = [t for n, t in self.lines if n > start]
        if not out:
            # 刚重启时服务端首个 tick 可能略慢，补一次短暂等待，避免误报「无法判定」
            time.sleep(min(CMD_WAIT, 0.6))
            with self.lock:
                out = [t for n, t in self.lines if n > start]
        return out


CONSOLE = Console()


NOISE = ('Saving chunks', 'Saving players', 'Saving worlds', 'Saving game', 'Saving and pausing game', 'ThreadedAnvilChunkStorage', 'Closing Thread Pool', 'Stopping worker threads')
PREFIX = re.compile(r'^\[\d{1,2}:\d{2}:\d{2}\] \[[^\]]+\]:\s*')
SYSCHAT = re.compile(r'^System chat:\s*')
# B4：/say 等命令的聊天回显会原样打印玩家输入，必须排除出错误判断
CHAT_ECHO = re.compile(r'^(\[Not Secure\]|<[^>\s]+>|\[Server\])')
# B8.4：收紧裸关键词匹配，仅保留 Brigadier 明确的错误标题开头
STRONG_ERR = re.compile(
    r'^(Unknown or incomplete command|Incorrect argument for command|Unknown or incorrect argument|'
    r'Too many arguments|Expected\s|Malformed\s|Invalid\s|'
    r'Unknown (item|block|block type|entity|effect|enchantment|attribute|particle|sound event|'
    r'structure|biomes|biome|dimension|recipe|advancement|loot table|objective)\b)'
)


def _clean_line(line):
    line = re.sub(r'\x1b\[[0-9;]*m', '', line).strip()
    line = PREFIX.sub('', line)
    line = SYSCHAT.sub('', line)
    return line.strip()


def _err_detail(title, ptr_line):
    ptr = ptr_line.replace('<--[HERE]', '').strip().lstrip('.').strip()
    snippet = ptr[-70:] if len(ptr) > 70 else ptr
    return (title + '（出错位置：…' + snippet + '）' if snippet else title)[:260]


def judge(command, lines):
    cleaned = [_clean_line(l) for l in lines]
    cleaned = [l for l in cleaned if l and 'issued server command' not in l]
    # 只把非聊天回显行当作错误候选
    errs = [l for l in cleaned if not CHAT_ECHO.match(l)]
    # 1) Brigadier 解析失败必带 <--[HERE] 指针（可能与标题合并为一行，也可能在下一行）
    for i, l in enumerate(errs):
        if '<--[HERE]' in l:
            own = l.replace('<--[HERE]', '').strip()
            if own and not own.startswith('...') and ' <--' not in own:
                return False, _err_detail(own, l)
            prev = errs[i - 1] if i > 0 else ''
            if prev:
                return False, _err_detail(prev, l)
            return False, _err_detail('解析失败', l)
    # 2) 非聊天回显行上的明确解析错误标题（无指针行的少数错误）
    for l in errs:
        if STRONG_ERR.match(l):
            return False, l[:260]
    useful = [l for l in cleaned if not any(n in l for n in NOISE)]
    msg = useful[-1] if useful else NO_OUTPUT_MSG
    return True, msg[:240]


class Handler(BaseHTTPRequestHandler):
    server_version = 'MCGenValidator/1.0'

    def _allowed_origin(self):
        """B7：默认放行同源与本机回环任意端口来源，杜绝外部恶意网页驱动本地服务端控制台。"""
        origin = self.headers.get('Origin')
        if not origin:
            return None
        host = self.headers.get('Host', '')
        if host and origin in ('http://' + host, 'https://' + host):
            return origin
        if LOCAL_ORIGIN_RE.match(origin):
            return origin
        items = [item.strip() for item in ALLOW_ORIGIN.split(',') if item.strip()]
        if '*' in items or origin in items:
            return origin
        return None

    def _cors(self):
        origin = self._allowed_origin()
        if origin:
            self.send_header('Access-Control-Allow-Origin', origin)
            self.send_header('Vary', 'Origin')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.send_header('Access-Control-Allow-Methods', 'POST, GET, OPTIONS')

    def _json(self, code, obj):
        body = json.dumps(obj, ensure_ascii=False).encode('utf-8')
        self.send_response(code)
        self._cors()
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self.send_response(204)
        self._cors()
        self.end_headers()

    def do_GET(self):
        self._json(200, {'ok': True, 'service': 'mcgen-validator', 'supported': list(SUPPORTED), 'serverVersion': CONSOLE.version, 'alive': CONSOLE.alive()})

    def do_POST(self):
        # B7：跨域 POST 直接拒绝；同源/本机请求才允许驱动服务端
        if self.headers.get('Origin') and not self._allowed_origin():
            self._json(403, {'ok': False, 'error': '来源未被允许，拒绝执行服务端指令'})
            return
        if not self.path.rstrip('/').endswith('/validate'):
            self._json(404, {'ok': False, 'error': '未知路径，请 POST /validate'})
            return
        try:
            n = int(self.headers.get('Content-Length', '0'))
            data = json.loads(self.rfile.read(n).decode('utf-8') or '{}')
        except Exception as e:
            self._json(400, {'ok': False, 'error': '请求不是合法 JSON：%s' % e})
            return
        command = str(data.get('command', '')).strip()
        version = str(data.get('version', '')).strip()
        if not command.startswith('/'):
            self._json(400, {'ok': False, 'error': 'command 必须以 / 开头'})
            return
        if '\n' in command or '\r' in command:
            self._json(400, {'ok': False, 'error': '指令不能包含换行'})
            return
        # B7：拒绝管理/关服类指令（含 execute ... run <管理指令>）
        words = command.lstrip('/').split()
        blocked = set(words[:1])
        if 'run' in words:
            ri = words.index('run')
            if ri + 1 < len(words):
                blocked.add(words[ri + 1].lower().lstrip('/'))
        bad_cmd = next((w.lower() for w in blocked if w.lower().lstrip('/') in BLOCKED_COMMANDS), None)
        if bad_cmd:
            self._json(403, {'ok': False, 'error': '出于安全考虑，验证服务禁止执行管理指令 /%s' % bad_cmd})
            return
        if version and version not in SUPPORTED and version.split('/')[0] not in SUPPORTED:
            self._json(200, {'ok': False, 'skipped': True, 'message': '验证服务只内置了 %s 官方服务端，无法验证 %s 的指令' % (' / '.join(SUPPORTED), version)})
            return
        try:
            if not CONSOLE.alive():
                CONSOLE.start()
            lines = CONSOLE.send(command)
            ok, msg = judge(command, lines)
            echo = '\n'.join(re.sub(r'\x1b\[[0-9;]*m', '', l) for l in lines[-6:])[:900]
            resp = {'ok': ok, 'message': msg, 'echo': echo, 'serverVersion': CONSOLE.version}
            if msg == NO_OUTPUT_MSG:
                # B3/B8.2：窗口内无输出绝不能当作「语法通过」；ok=False + undetermined 供前端显示为「无法判定」
                resp['ok'] = False
                resp['undetermined'] = True
            self._json(200, resp)
        except Exception as e:
            self._json(500, {'ok': False, 'error': str(e)})


def main():
    if not SERVER_JAR:
        print('提示：尚未设置 SERVER_JAR，收到第一条验证请求时才会启动服务端。', flush=True)
    print('MCGen 验证服务已启动：http://%s:%d/validate  （Ctrl+C 退出）' % (HOST, PORT), flush=True)
    try:
        srv = ThreadingHTTPServer((HOST, PORT), Handler)
        srv.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        if CONSOLE.alive():
            try:
                CONSOLE.proc.stdin.write('stop\n')
                CONSOLE.proc.stdin.flush()
                CONSOLE.proc.wait(timeout=15)
            except Exception:
                CONSOLE.proc.kill()


if __name__ == '__main__':
    main()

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
  HOST（默认 127.0.0.1）  PORT（默认 8765）  ALLOW_ORIGIN（默认 *，可设为你的站点地址）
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
ALLOW_ORIGIN = os.environ.get('ALLOW_ORIGIN', '*')
MC_MEM = os.environ.get('MC_MEM', '1G')
BOOT_TIMEOUT = float(os.environ.get('BOOT_TIMEOUT', '240'))
CMD_WAIT = float(os.environ.get('CMD_WAIT', '0.55'))
SUPPORTED = ('26.4.1',)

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
        self.lines = []
        self.lock = threading.Lock()
        self.ready = threading.Event()
        self.version = None
        self.cursor = 0

    def start(self):
        if not SERVER_JAR or not os.path.isfile(SERVER_JAR):
            raise RuntimeError('未找到服务端 jar，请设置环境变量 SERVER_JAR 指向官方 server-26.4.1.jar')
        if not os.path.isfile(os.path.join(SERVER_DIR, 'eula.txt')):
            with open(os.path.join(SERVER_DIR, 'eula.txt'), 'w', encoding='utf-8') as f:
                f.write('eula=true\n')
        cmd = [JAVA, '-Xmx' + MC_MEM, '-Xms256M', '-DbundlerMainClass=net.minecraft.server.Main', '-jar', SERVER_JAR, 'nogui']
        self.proc = subprocess.Popen(cmd, cwd=SERVER_DIR, stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, bufsize=1, encoding='utf-8', errors='replace')
        threading.Thread(target=self._reader, daemon=True).start()
        if not self.ready.wait(BOOT_TIMEOUT):
            raise RuntimeError('服务端在 %d 秒内没有就绪，请查看 %s/logs/latest.log' % (BOOT_TIMEOUT, SERVER_DIR))
        m = re.search(r'Starting minecraft server version (\S+)', '\n'.join(self.lines[:60]))
        self.version = m.group(1) if m else 'unknown'

    def _reader(self):
        for line in self.proc.stdout:
            self.lines.append(line.rstrip('\r\n'))
            if len(self.lines) > 4000:
                del self.lines[:2000]
            if 'Done (' in line and 'For help, type' in line:
                self.ready.set()
        self.ready.set()

    def alive(self):
        return self.proc is not None and self.proc.poll() is None

    def send(self, command):
        if not self.alive():
            self.ready.clear()
            self.lines.clear()
            self.start()
        with self.lock:
            start = len(self.lines)
            self.proc.stdin.write(command + '\n')
            self.proc.stdin.flush()
            time.sleep(CMD_WAIT)
            return self.lines[start:]


CONSOLE = Console()


NOISE = ('Saving chunks', 'Saving players', 'Saving worlds', 'Saving game', 'Saving and pausing game', 'ThreadedAnvilChunkStorage', 'Closing Thread Pool', 'Stopping worker threads')
PREFIX = re.compile(r'^\[\d{1,2}:\d{2}:\d{2}\] \[[^\]]+\]:\s*')
SYSCHAT = re.compile(r'^System chat:\s*')


def _clean_line(line):
    line = re.sub(r'\x1b\[[0-9;]*m', '', line).strip()
    line = PREFIX.sub('', line)
    line = SYSCHAT.sub('', line)
    return line.strip()


def judge(command, lines):
    cleaned = [_clean_line(l) for l in lines]
    cleaned = [l for l in cleaned if l and 'issued server command' not in l]
    # 语法错误：Brigadier 的报错标题 + 指向出错位置的 <--[HERE] 行
    bad = None
    for i, l in enumerate(cleaned):
        for marker in SYNTAX_MARKERS:
            if marker in l:
                bad = l
                # 紧跟的指针行（<--[HERE]）给出出错片段
                if i + 1 < len(cleaned) and '<--[HERE]' in cleaned[i + 1]:
                    ptr = cleaned[i + 1].replace('<--[HERE]', '').strip()
                    snippet = ptr[-70:] if len(ptr) > 70 else ptr
                    bad = l + '（出错位置：…' + snippet + '）' if snippet else l
                break
        if bad:
            break
    if bad:
        return False, bad[:260]
    # 兜底：Brigadier 解析失败时总会在下一行输出 "<--[HERE]" 指针（错误标题不一定是上面列出的文案，
    # 例如 “Invalid hex color code”“Only one entity is allowed”“Can't find element …” 等）。
    # 成功的指令或运行期提示（No player was found / That position is not loaded …）不会带该指针。
    for i, l in enumerate(cleaned):
        if '<--[HERE]' in l:
            ptr = l.replace('<--[HERE]', '').strip()
            snippet = ptr[-70:] if len(ptr) > 70 else ptr
            head = cleaned[i - 1] if i > 0 and '<--[HERE]' not in cleaned[i - 1] else ''
            # 上一行可能就是“错误标题 + 指针行”合在一起的情况，此时 head 视为空
            if head.startswith('...') or ' <--' in head:
                head = ''
            text = (head + '（出错位置：…' + snippet + '）') if head else ('解析失败（出错位置：…' + snippet + '）')
            return False, text[:260]
    useful = [l for l in cleaned if not any(n in l for n in NOISE)]
    msg = useful[-1] if useful else '服务端未输出错误（部分指令静默成功）'
    return True, msg[:240]


class Handler(BaseHTTPRequestHandler):
    server_version = 'MCGenValidator/1.0'

    def _cors(self):
        self.send_header('Access-Control-Allow-Origin', ALLOW_ORIGIN)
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
        if version and version not in SUPPORTED and version.split('/')[0] not in SUPPORTED:
            self._json(200, {'ok': False, 'skipped': True, 'message': '验证服务只内置了 %s 官方服务端，无法验证 %s 的指令' % (' / '.join(SUPPORTED), version)})
            return
        try:
            if not CONSOLE.alive():
                CONSOLE.start()
            lines = CONSOLE.send(command)
            ok, msg = judge(command, lines)
            echo = '\n'.join(re.sub(r'\x1b\[[0-9;]*m', '', l) for l in lines[-6:])[:900]
            self._json(200, {'ok': ok, 'message': msg, 'echo': echo, 'serverVersion': CONSOLE.version})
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

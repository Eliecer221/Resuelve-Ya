#!/usr/bin/env python3
"""Static server for ResuelveYa plus a server-side Ollama proxy.

The API key stays in the environment; the browser only talks to /api/assistant.
"""

import json
import os
import time
import urllib.error
import urllib.request
from collections import defaultdict, deque
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.abspath(__file__))
PORT = int(os.environ.get("PORT", "12000"))
KEY_NAMES = (
    "OLLAMA_API_KEY",
    "MULTY_OLLAMA_API_KEY",
    "MULTY_API_KEY",
    "OLLAMA_CLOUD_API_KEY",
    "OLLAMA_KEY",
)
DEFAULT_BASE = os.environ.get("OLLAMA_BASE_URL", "https://ollama.com").rstrip("/")
DEFAULT_MODEL = os.environ.get("OLLAMA_MODEL", "gpt-oss:20b")
KEY_FILE = os.environ.get("OLLAMA_KEY_FILE", "/tmp/ollama_key")
LAST_ERROR = {"message": ""}
MAX_MESSAGES = 24
MAX_CHARS = 4000
WINDOW_SECONDS = 600
WINDOW_LIMIT = 30
HITS = defaultdict(deque)


def rate_limited(address):
    now = time.time()
    hits = HITS[address]
    while hits and now - hits[0] > WINDOW_SECONDS:
        hits.popleft()
    if len(hits) >= WINDOW_LIMIT:
        return True
    hits.append(now)
    return False


def find_key():
    for name in KEY_NAMES:
        value = os.environ.get(name, "").strip()
        if value:
            return value, name
    try:
        with open(KEY_FILE, encoding="utf-8") as handle:
            value = handle.read().strip()
        if value:
            return value, f"archivo {KEY_FILE}"
    except OSError:
        pass
    return "", ""


def friendly_error(status, detail):
    if status == 402:
        return "La cuenta de Ollama no tiene créditos ni suscripción activa. Recarga en ollama.com/plans o usa otro proveedor."
    if status == 401:
        return "La clave de Ollama fue rechazada. Revisa el secreto OLLAMA_API_KEY."
    if status == 429:
        return "Ollama está limitando las solicitudes. Intenta de nuevo en un minuto."
    return f"Ollama respondió {status}: {detail}"


def ollama_chat(payload):
    key, _ = find_key()
    base = os.environ.get("OLLAMA_BASE_URL", DEFAULT_BASE).rstrip("/")
    if not key and "localhost" not in base and "127.0.0.1" not in base:
        return None, "No hay clave de Ollama configurada en el servidor."

    messages = payload.get("messages") or []
    if not isinstance(messages, list) or not messages:
        return None, "Faltan los mensajes."
    messages = [
        {"role": str(item.get("role", "user"))[:20], "content": str(item.get("content", ""))[:MAX_CHARS]}
        for item in messages[:MAX_MESSAGES]
        if isinstance(item, dict)
    ]
    body = {
        "model": payload.get("model") or DEFAULT_MODEL,
        "messages": messages,
        "stream": False,
    }
    if isinstance(payload.get("tools"), list) and payload["tools"]:
        body["tools"] = payload["tools"][:20]
    request = urllib.request.Request(
        f"{base}/api/chat",
        data=json.dumps(body).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    if key:
        request.add_header("Authorization", f"Bearer {key}")
    try:
        with urllib.request.urlopen(request, timeout=120) as response:
            data = json.loads(response.read().decode("utf-8"))
    except urllib.error.HTTPError as error:
        detail = error.read().decode("utf-8", "replace")[:300]
        return None, friendly_error(error.code, detail)
    except Exception as error:  # noqa: BLE001 - surfaced to the UI
        return None, f"No se pudo contactar a Ollama: {error}"

    message = data.get("message") or {}
    content = message.get("content") or data.get("response") or ""
    calls = message.get("tool_calls") or []
    if not content.strip() and not calls:
        return None, "Ollama devolvió una respuesta vacía."
    return {"content": content.strip(), "tool_calls": calls}, None


class Handler(SimpleHTTPRequestHandler):
    extensions_map = {
        **SimpleHTTPRequestHandler.extensions_map,
        ".webmanifest": "application/manifest+json",
        ".js": "text/javascript",
    }

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def end_headers(self):
        if self.path.endswith((".html", ".js", ".css", ".webmanifest")) or self.path == "/":
            self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def log_message(self, fmt, *args):
        if "/api/" in self.path:
            super().log_message(fmt, *args)

    def send_json(self, payload, status=200):
        data = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        if self.path == "/api/health":
            key, name = find_key()
            base = os.environ.get("OLLAMA_BASE_URL", DEFAULT_BASE).rstrip("/")
            self.send_json({
                "configured": bool(key) or "localhost" in base or "127.0.0.1" in base,
                "provider": "ollama",
                "baseUrl": base,
                "model": os.environ.get("OLLAMA_MODEL", DEFAULT_MODEL),
                "keyName": name,
                "lastError": LAST_ERROR["message"],
            })
            return
        super().do_GET()

    def do_POST(self):
        if self.path != "/api/assistant":
            self.send_json({"error": "Ruta no encontrada"}, 404)
            return
        if rate_limited(self.client_address[0]):
            self.send_json({"error": "Demasiadas solicitudes. Espera unos minutos."}, 429)
            return
        try:
            length = int(self.headers.get("Content-Length", "0"))
            payload = json.loads(self.rfile.read(length) or b"{}")
        except (ValueError, json.JSONDecodeError):
            self.send_json({"error": "Cuerpo inválido"}, 400)
            return

        reply, error = ollama_chat(payload)
        if error:
            LAST_ERROR["message"] = error
            self.send_json({"error": error}, 503)
            return
        LAST_ERROR["message"] = ""
        self.send_json({
            "reply": reply["content"],
            "tool_calls": reply["tool_calls"],
        })


if __name__ == "__main__":
    print(f"ResuelveYa en http://0.0.0.0:{PORT} · Ollama: {DEFAULT_BASE} · modelo {DEFAULT_MODEL}")
    ThreadingHTTPServer(("0.0.0.0", PORT), Handler).serve_forever()

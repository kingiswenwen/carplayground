"""Serve just the shipped, immutable static game assets on this Mac."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit, unquote
import sys

ROOT = Path(__file__).resolve().parent / 'dist'

class Game(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map,
        '.js':'text/javascript', '.glb':'model/gltf-binary',
        '.webp':'image/webp','.woff':'font/woff','.mp3':'audio/mpeg'}

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def send_head(self):
        raw = unquote(urlsplit(self.path).path)
        file = ROOT / (raw.lstrip('/') or 'index.html')
        valid = file.is_file() and ROOT in file.resolve().parents and not file.is_symlink()
        allowed = raw in ('/', '/index.html') or raw.startswith(('/assets/', '/media/'))
        host = self.headers.get('Host','') == '127.0.0.1:' + str(self.server.server_port)
        if not (valid and allowed and host) or '..' in raw or '/.' in raw:
            self.send_error(404)
            return None
        return super().send_head()

    def log_message(self, format, *args): pass

if __name__ == '__main__':
    ThreadingHTTPServer(('127.0.0.1',int(sys.argv[1])),Game).serve_forever()

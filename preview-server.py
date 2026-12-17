#!/usr/bin/env python3
"""Local preview for the DAW site with the same clean URLs as Vercel.

/gallery serves gallery.html, /v1 and the old page names redirect like vercel.json says.
Run: python3 preview-server.py   (or double-click start-preview.command)
"""
import http.server, json, os, sys

ROOT = os.path.dirname(os.path.abspath(__file__))
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8767
try:
    REDIRECTS = {r["source"]: r["destination"] for r in json.load(open(os.path.join(ROOT, "vercel.json"))).get("redirects", [])}
except Exception:
    REDIRECTS = {}


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)

    def _route(self):
        path, _, query = self.path.partition("?")
        if path in REDIRECTS:
            self.send_response(308)
            self.send_header("Location", REDIRECTS[path] + ("?" + query if query else ""))
            self.end_headers()
            return True
        clean = path.rstrip("/")
        if clean and "." not in os.path.basename(clean) and os.path.isfile(os.path.join(ROOT, clean.lstrip("/") + ".html")):
            self.path = clean + ".html" + ("?" + query if query else "")
        return False

    def do_GET(self):
        if not self._route():
            super().do_GET()

    def do_HEAD(self):
        if not self._route():
            super().do_HEAD()

    def send_error(self, code, message=None, explain=None):
        page = os.path.join(ROOT, "404.html")
        if code == 404 and os.path.isfile(page):
            body = open(page, "rb").read()
            self.send_response(404)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            if self.command != "HEAD":
                self.wfile.write(body)
            return
        super().send_error(code, message, explain)


if __name__ == "__main__":
    print(f"DAW preview: http://127.0.0.1:{PORT}/")
    http.server.ThreadingHTTPServer(("127.0.0.1", PORT), Handler).serve_forever()

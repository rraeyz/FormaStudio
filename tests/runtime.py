"""Serve each test site on a separate origin or use the original file URLs."""
from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import os
import shutil


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_GET(self):
        if self.path == "/favicon.ico":
            self.send_response(204)
            self.end_headers()
            return
        super().do_GET()


@contextmanager
def site_root(directory=".", *, http=False):
    root = Path(directory).resolve()
    if not http and os.environ.get("FORMA_TEST_FILES") == "1":
        yield root.as_uri() + "/"
        return
    handler = partial(Handler, directory=str(root))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
        thread = Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            yield f"http://127.0.0.1:{server.server_port}/"
        finally:
            server.shutdown()
            thread.join()


def engine(pw):
    name = os.environ.get("FORMA_BROWSER", "chromium")
    browsers = {"chromium": pw.chromium, "firefox": pw.firefox, "webkit": pw.webkit}
    options = {}
    if name == "chromium":
        options["executable_path"] = shutil.which("google-chrome") or shutil.which("chromium")
    print("Tarayıcı:", name, "Yerel dosya modu:", os.environ.get("FORMA_TEST_FILES") == "1")
    return browsers[name], options

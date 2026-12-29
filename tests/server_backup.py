"""Geçici HTTPS ters vekili ardında sunucu yedeği. Tüm bağlantılar yereldir."""
from http.client import HTTPConnection
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread
import os
import secrets
import ssl
import subprocess
from playwright.sync_api import sync_playwright,expect
from runtime import engine
from store_fixture import export

class Proxy(BaseHTTPRequestHandler):
    def forward(self):
        data=self.rfile.read(int(self.headers.get('Content-Length',0)))
        upstream=HTTPConnection(backend,timeout=10)
        try:
            upstream.request(self.command,self.path,data,dict(self.headers))
            response=upstream.getresponse()
            self.send_response(response.status)
            for name,value in response.getheaders():
                if name.lower() not in ('transfer-encoding','keep-alive','connection'):
                    self.send_header(name,value)
            self.end_headers()
            self.wfile.write(response.read())
        finally:
            upstream.close()
    do_GET=do_POST=forward
    def log_message(self,*args):
        pass

with TemporaryDirectory() as tmp,ThreadingHTTPServer(('127.0.0.1',0),Proxy) as proxy,sync_playwright() as pw:
    root=Path(tmp)
    subprocess.run(['node','-e',export,root,'shop'],check=True)
    key=secrets.token_urlsafe(32)
    subprocess.run(['openssl','req','-x509','-newkey','rsa:2048','-nodes','-days','1','-subj','/CN=localhost',
                    '-keyout','key.pem','-out','cert.pem'],cwd=root,stderr=subprocess.PIPE,check=True)
    tls=ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
    tls.load_cert_chain(root/'cert.pem',root/'key.pem')
    proxy.socket=tls.wrap_socket(proxy.socket,server_side=True)
    origin=f'https://127.0.0.1:{proxy.server_port}'
    env=dict(os.environ,PORT='0',PUBLIC_ORIGIN=origin,BIND_HOST='127.0.0.1',FORMA_DB=str(root/'site.sqlite'),
             FORMA_SERVER_BACKUP='1',FORMA_ADMIN_KEY=key)
    proc=subprocess.Popen(['node','server.mjs'],cwd=root,env=env,stdout=subprocess.PIPE,text=True)
    try:
        backend=proc.stdout.readline().strip().removeprefix('http://')
        assert backend.startswith('127.0.0.1:')
        thread=Thread(target=proxy.serve_forever,daemon=True)
        thread.start()
        driver,opts=engine(pw)
        browser=driver.launch(**opts)
        page=browser.new_page(ignore_https_errors=True,viewport={'width':390,'height':900})
        page.set_default_timeout(9000)
        page.goto(origin+'/panel.html')
        page.get_by_label('Yönetim anahtarı').fill(key)
        page.get_by_text('Giriş yap',exact=True).click()
        page.get_by_text('Sunucu yedekleri',exact=True).click()
        panel=page.locator('#backupPanel')
        status=panel.locator('#backupStatus')
        panel.locator('#listBackups').click()
        expect(status).to_contain_text('Henüz bir yedek yok')
        panel.locator('#createBackup').click()
        expect(status).to_contain_text('Doğrulandı')
        backup,=(root/'site.sqlite.yedekler').glob('*.sqlite')
        panel.locator('#listBackups').click()
        expect(panel.locator('#backupFiles')).to_contain_text(backup.name)
        panel.locator('#backupFiles button').click()
        expect(status).to_contain_text('Bütünlük doğrulandı')
        assert page.request.get(origin+'/site.sqlite.yedekler/'+backup.name).status==404
        if os.getenv('FORMA_CAPTURE'):
            panel.screenshot(path='/tmp/sunucu-yedek.png')
        browser.close()
    finally:
        if "thread" in globals():
            proxy.shutdown()
        proc.terminate()
        proc.wait(timeout=8)

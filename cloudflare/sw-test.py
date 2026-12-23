"""Install a previous release with a redirected index, repair it and reopen offline."""
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
import json,os,sys

root=Path(__file__).parent/'build'/'pages'
old=Path(sys.argv[1])
release=json.loads((root/'version.json').read_text())['version']
previous=json.loads((old/'version.json').read_text())['version']
assert previous!=release
class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
    def do_GET(self):
        self.directory=str(self.server.folder)
        url=urlsplit(self.path)
        if url.path=='/index.html':
            self.send_response(308)
            self.send_header('Location','/?'+url.query)
            self.end_headers()
            return
        if url.path=='/actualizar': self.path='/actualizar.html'
        super().do_GET()

server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
server.request_queue_size=64
server.folder=old
Thread(target=server.serve_forever,daemon=True).start()
origin='http://127.0.0.1:'+str(server.server_port)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'))
    ctx=browser.new_context()
    page=ctx.new_page()
    page.goto(origin+'/actualizar')
    page.evaluate("""() => {
        localStorage.skyKey='a'.repeat(64)
        localStorage.skyAlias='Sol'
        localStorage.skyPlayer=JSON.stringify({coins:124,xp:990})
    }""")
    cached="""async version=> (await (await caches.open('sky-bounce-'+version)).match('index.html'))?.redirected"""
    page.wait_for_function('!!navigator.serviceWorker.controller')
    assert page.evaluate(cached,previous) is True
    print('Previous release cached a redirect')
    server.folder=root
    page.goto(origin+'/actualizar?repair=1')
    page.wait_for_url(origin+'/?v='+release,timeout=50000)
    page.wait_for_function("document.querySelector('#publicName')?.innerText.includes('Sol')")
    assert page.evaluate(cached,release) is False
    ctx.set_offline(True)
    for url in ['/', '/?v='+release, '/index.html']:
        response=page.goto(origin+url)
        assert response.from_service_worker and response.ok
        page.wait_for_function("document.querySelector('#publicName')?.innerText.includes('Sol')")
        assert page.evaluate("JSON.parse(localStorage.skyPlayer).coins")==124
    print('Updated worker, offline launches and unchanged player OK')
    browser.close()
server.shutdown()

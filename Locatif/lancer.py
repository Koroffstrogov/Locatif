"""Mode installable local. Aucun accès réseau externe."""
import http.server, os, sys, threading, webbrowser
from pathlib import Path
folder = Path(__file__).resolve().parent/'locatif'/'dist'
class Local(http.server.SimpleHTTPRequestHandler):
    def __init__(self,*args,**kw):
        super().__init__(*args,directory=str(folder),**kw)
    def do_GET(self):
        if self.headers.get('Host') not in ('127.0.0.1:8764','localhost:8764'):
            self.send_error(403)
            return
        super().do_GET()
if __name__=='__main__':
    with http.server.ThreadingHTTPServer(('127.0.0.1',8764),Local) as server:
        url='http://127.0.0.1:8764/'
        print('Locatif V4.0   '+url,flush=True)
        print('Fermez cette fenêtre pour arrêter le serveur local.',flush=True)
        if '--test' not in sys.argv:
            threading.Timer(.35,lambda:webbrowser.open(url)).start()
        try:server.serve_forever()
        except KeyboardInterrupt:pass

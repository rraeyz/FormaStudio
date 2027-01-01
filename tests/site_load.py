"""Geçici sunuculu çıktılarda aynı ana sayfanın eşzamanlı okunmasını doğrula."""
from concurrent.futures import ThreadPoolExecutor
from gzip import decompress
from http.client import HTTPConnection
import json
from math import ceil
import os
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory
from time import perf_counter
from urllib.parse import urlsplit

from site_performance import BUILD


def measure(sector):
    with TemporaryDirectory() as tmp:
        subprocess.run(['node','-e',BUILD,tmp,str(sector)],check=True)
        env=dict(os.environ,PORT='0',BIND_HOST='127.0.0.1',FORMA_DB=str(Path(tmp)/'test.sqlite'))
        server=subprocess.Popen(['node','server.mjs'],cwd=tmp,env=env,stdout=subprocess.PIPE,text=True)
        try:
            url=urlsplit(server.stdout.readline().strip())
            assert url.hostname=='127.0.0.1' and url.port

            def read(encoding):
                connection=HTTPConnection('127.0.0.1',url.port,timeout=8)
                try:
                    start=perf_counter()
                    connection.request('GET','/',headers={'Accept-Encoding':encoding})
                    response=connection.getresponse()
                    data=response.read()
                    ms=(perf_counter()-start)*1000
                    assert response.status==200
                    assert response.getheader('Content-Type').startswith('text/html')
                    if encoding=='gzip':
                        assert response.getheader('Content-Encoding')=='gzip'
                        data=decompress(data)
                    return data,ms
                finally:
                    connection.close()

            original,_=read('identity')
            assert b'<h1' in original
            for workers in (1,8):
                started=perf_counter()
                with ThreadPoolExecutor(max_workers=workers) as pool:
                    results=list(pool.map(read,['gzip']*64))
                seconds=perf_counter()-started
                assert all(data==original for data,_ in results)
                timings=sorted(ms for _,ms in results)
                print(json.dumps(dict(sector=sector,workers=workers,requests=len(results),
                                      p95_ms=round(timings[ceil(.95*len(results))-1],1),
                                      requests_per_second=round(len(results)/seconds,1))),flush=True)
        finally:
            server.terminate()
            server.wait(timeout=8)


if __name__=='__main__':
    for number in (7,8,13):
        measure(number)

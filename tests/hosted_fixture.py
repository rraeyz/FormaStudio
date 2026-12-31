"""İzole sunuculu örnekleri yalnız yerel ölçüm sırasında çalıştır."""
from contextlib import contextmanager
import os
from pathlib import Path
import secrets
import subprocess
from tempfile import TemporaryDirectory

samples=('shop','clinic','hotel','dining','listings')
export="""
const fs=require('node:fs'), path=require('node:path');
const source=['typefaces','photos','presets','art','model','experience','engine','export','backup','mail','service']
  .map(f=>fs.readFileSync(f+'.js','utf8')).join('\\n;');
const {photoProject,clinicProject,stayProject,diningProject,industryProject,serverEntries}=new Function(source+
  ';return {photoProject,clinicProject,stayProject,diningProject,industryProject,serverEntries}')();
const samples={
  shop:()=>({...photoProject('torna'),orders:true}),
  clinic:()=>clinicProject('dental'),
  hotel:()=>({...stayProject('coast'),lodging:true}),
  dining:()=>diningProject('garden'),
  listings:()=>({...industryProject('Emlak',0),inbox:true})
};
const p=samples[process.argv[2]]();
if(p.orders)p.pages[0].blocks.find(b=>b.kind==='shop').rows.forEach((r,i)=>Object.assign(r,{sku:'urun'+i,stock:'3'}));
for(const [name,value] of serverEntries(p)){
  const file=path.join(process.argv[1],name);
  fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,value);
}
"""

@contextmanager
def hosted_site(name):
    if name not in samples:
        raise ValueError('Geçersiz sunucu örneği')
    with TemporaryDirectory() as tmp:
        subprocess.run(['node','-e',export,tmp,name],check=True)
        key=secrets.token_urlsafe(32)
        env=dict(PATH=os.environ['PATH'],PORT='0',PUBLIC_ORIGIN='',BIND_HOST='127.0.0.1',
                 FORMA_DB=str(Path(tmp)/'test.sqlite'),FORMA_ADMIN_KEY=key)
        proc=subprocess.Popen(['node','server.mjs'],cwd=tmp,env=env,stdout=subprocess.PIPE,text=True)
        try:
            origin=proc.stdout.readline().strip()
            assert origin.startswith('http://127.0.0.1:')
            yield origin,key
        finally:
            proc.terminate()
            proc.wait(timeout=8)

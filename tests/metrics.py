"""Altı yerel statik çıktıda Lighthouse mobil ölçümü. Kurulum için KURULUM.md."""
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
from runtime import site_root

export = """
const fs=require('node:fs'),path=require('node:path');
const source=['presets','photos','art','model','experience','engine','export']
  .map(f=>fs.readFileSync(f+'.js','utf8')).join('\\n');
const {photoProject,clinicProject,stayProject,industryProject,siteEntries}=new Function(source+';return {photoProject,clinicProject,stayProject,industryProject,siteEntries}')();
const key=process.argv[2];
const project=key==='dental'?clinicProject(key):key==='courtyard'?stayProject(key):
  key==='saas'?industryProject('SaaS & girişim',0):photoProject(key);
for(const [name,data] of siteEntries(project)){
  const file=path.join(process.argv[1],name);
  fs.mkdirSync(path.dirname(file),{recursive:true});
  fs.writeFileSync(file,data);
}
"""
output=Path("test-output")
output.mkdir(exist_ok=True)
env=os.environ.copy()
env.setdefault("CHROME_PATH",shutil.which("chromium") or shutil.which("google-chrome") or "")
binary=env.get("LIGHTHOUSE","lighthouse")
cases=("torna","suma","negative","dental","courtyard","saas")
for key in sys.argv[1:] or cases:
    if key not in cases:
        raise SystemExit("Örnek seçimi geçersiz. Seçenekler " + ", ".join(cases))
    with tempfile.TemporaryDirectory() as root,site_root(root,http=True) as site:
        subprocess.run(["node","-e",export,root,key],check=True)
        report=output/f"lighthouse-{key}.json"
        subprocess.run([binary,site,"--quiet","--no-enable-error-reporting",
            "--chrome-flags=--headless --disable-dev-shm-usage",
            "--only-categories=performance,accessibility,best-practices,seo",
            "--output=json","--output-path="+str(report.resolve())],check=True,env=env,timeout=120)
        data=json.loads(report.read_text())
        print(key,{name:round(category["score"]*100) for name,category in data["categories"].items()},flush=True)
        for category in data["categories"].values():
            for ref in category["auditRefs"]:
                audit=data["audits"][ref["id"]]
                if ref["weight"] and audit["score"] is not None and audit["score"]<0.9:
                    print(ref["id"],audit.get("displayValue",""),flush=True)

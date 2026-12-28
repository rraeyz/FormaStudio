// Bu paket sadece görüntüleyici değiştiğinde yeniden üretilir.
import {build} from 'esbuild';
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('.',import.meta.url));
const license=readFileSync(new URL('node_modules/three/LICENSE',import.meta.url),'utf8');
const result=await build({absWorkingDir:root,entryPoints:['view.js'],globalName:'viewer',
  bundle:true,minify:true,write:false,format:'iife',legalComments:'inline',target:'es2021',supported:{'template-literal':false}});
const source=result.outputFiles[0].text;
if(/<\/script|<!--/i.test(source))throw Error('Betik HTML içinde kullanılamıyor.');
writeFileSync(new URL('../modelviewer.js',import.meta.url),
  'function createProductView(canvas,bytes){\n/*\n'+license+'*/\n'+source+'return viewer.open(canvas,bytes);\n}\n');

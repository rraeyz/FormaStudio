// Regenerate the portable edition from the same files the development editor loads.
import {readFileSync,writeFileSync} from 'node:fs';
const read=f=>readFileSync(new URL(f,import.meta.url),'utf8');
const scripts=[];
const html=read('studio.html')
  .replace('<link rel="stylesheet" href="studio.css">',()=>'<style>\n'+read('studio.css')+'</style>')
  .replace(/\s*<script defer src="([\w.-]+)"><\/script>/g,(_,name)=>{
    scripts.push(read(name));return '';
  })
  .replace('</body>',()=>'<script>\n'+scripts.join('\n;\n').replace(/<\/script/gi,'<\\/script')+'\n</script>\n</body>');
writeFileSync(new URL('FormaStudio.html',import.meta.url),html);

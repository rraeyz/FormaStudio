import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const source = ['presets.js','art.js','model.js','experience.js','engine.js'].map(f=>readFileSync(f,'utf8')).join('\n');
const {briefs,layouts,preset,render,check,esc}=runInNewContext(source+'\n;({briefs,layouts,preset,render,check,esc})');
briefs.forEach(([sector],i)=>layouts.forEach(layout=>test(sector+' / '+layout,()=>{
  const p={...preset(i),layout};
  const html=render(p);
  assert.equal(render(p),html);
  assert.ok(html.includes('<h1>'+esc(p.title)+'</h1>'));
  assert.ok(html.includes('name="description"'));
  assert.doesNotMatch(html,/<script|https?:\/\//i);
  for(const [,id] of html.matchAll(/href="#([^"]+)"/g)){
    assert.equal(html.split('id="'+id+'"').length,2);
  }
  assert.equal(check(p).length,1);
  assert.equal(check({...p,contact:'studio@domain.org'}).length,0);
})));
test('Text and attribute values stay inert',()=>{
  const p=preset(0);
  for(const k of ['title','brand','section','description','tag','items','contact','cta','alt','color','image'])p[k]='"><script>test()</script>';
  const html=render(p);
  assert.doesNotMatch(html,/<script>|mailto:|<img/);
  assert.ok(html.includes('&lt;script&gt;'));
});
test('Cover image, alt text and section order',()=>{
  const p={...preset(2),image:'data:image/png;base64,YQ==',alt:'A & B',order:['contact','list','intro']};
  const html=render(p);
  assert.ok(html.includes('alt="A &amp; B"'));
  assert.ok(html.indexOf('id="contact"')<html.indexOf('id="intro"'));
});

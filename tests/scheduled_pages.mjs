import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';

const {publishedPages}=new Function(readFileSync('presets.js','utf8')+'\n;'+readFileSync('model.js','utf8')+'\n;'+readFileSync('service.js','utf8')+';return {publishedPages};')();
test('Zamanlı içerik sayfası yalnız yayın anından itibaren menüde, URL ve site haritasında görünür',t=>{
  const db=new DatabaseSync(':memory:');
  t.after(()=>db.close());
  let clock=Date.UTC(2027,0,1);
  const id='sayfa.bulusma.html';
  const open=()=>publishedPages(db,[],'https://example.com/',{known:()=>true},()=>clock);
  let pages=open();
  pages.create({name:'Buluşma',id});
  const draft=pages.list()[0];
  for(const publishAt of [clock,clock-1,clock+367*86400000,'yarın',NaN,null]){
    assert.equal(pages.update({...draft,publishAt})[0],422);
  }
  const publishAt=clock+30000;
  assert.equal(pages.update({...draft,published:true,publishAt})[0],422);
  assert.equal(pages.update({...draft,publishAt}),undefined);
  assert.equal(pages.update({...draft,publishAt})[0],409);
  pages=open();
  assert.equal(pages.list()[0].publishAt,publishAt);
  clock=publishAt-1;
  assert.equal(pages.live(id),false);
  assert.equal(pages.list()[0].published,false);
  assert.equal(pages.sitemap('<urlset></urlset>'),'<urlset></urlset>');
  clock++;
  assert.equal(pages.live(id),true);
  const live=pages.list()[0];
  assert.equal(live.published,true);
  assert.equal(live.publishAt,undefined);
  assert.match(pages.sitemap('<urlset></urlset>'),/sayfa\.bulusma/);
  assert.equal(pages.update({...live,published:false,publishAt:clock+5000})[0],409);
  assert.equal(pages.update({...live,published:false,expectedPublishAt:publishAt})[0],409);
  assert.equal(pages.live(id),true);
  assert.equal(pages.update({...live,published:false}),undefined);
  clock+=60000;
  assert.equal(pages.live(id),false);
});

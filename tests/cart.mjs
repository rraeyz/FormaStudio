import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {setImmediate as tick} from 'node:timers/promises';

const source=['presets','art','model','experience','engine','export','backup','mail','service'].map(f=>readFileSync(f+'.js','utf8')).join('\n');
const files=runInNewContext(source+'\nserverEntries({...generate({sector:7}),orders:true})',
  {URL,TextEncoder,Blob,atob,structuredClone});
const product=JSON.parse(files.get('config.json')).products[0];
const title=product.name+' · '+product.price;
function memory(){
  const data=new Map();
  return {getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
}
function node(){
  return {children:[],append(...items){this.children.push(...items);},replaceChildren(){this.children=[];}};
}
// Execute the shipped visitor script, keeping only sessionStorage between pages.
async function visit(sessionStorage,units=4,shop=true){
  const ids={coupon:{value:''},couponStatus:node(),applyCoupon:node(),basket:node(),place:node(),total:node(),'cart-count':node()};
  const buy={dataset:{buy:product.id,product:title}};
  const status=node(),events={},orders=[];
  const form={dataset:{kind:'orders'},querySelector:s=>s==='output'?status:ids.place,reset(){}};
  const document={getElementById:id=>ids[id],createElement:node,
    querySelectorAll:s=>s==='[data-buy]'?(shop?[buy]:[]):[form]};
  const state={ok:false};
  async function fetch(path,options){
    if(path==='/api/catalog')return {ok:true,json:async()=>[{...product,units}]};
    orders.push(JSON.parse(options.body));
    return {ok:state.ok,json:async()=>({ref:'test',error:'retry'})};
  }
  runInNewContext(files.get('public/visitor.js'),{sessionStorage,document,fetch,FormData:class extends Map {constructor(){super();}},
    window:{addEventListener:(name,fn)=>events[name]=fn}});
  await tick();
  return {...ids,buy,state,orders,events,count:()=>ids['cart-count'].textContent,
    send:()=>form.onsubmit({preventDefault(){}})};
}
test('Reload, navigation, retry, successful checkout and back navigation',async()=>{
  const storage=memory(),a=await visit(storage);
  a.buy.onclick();a.buy.onclick();
  assert.equal(a.count(),'Sepet (2)');
  const b=await visit(storage,4,false);
  assert.equal(b.count(),'Sepet (2)');
  await b.send();
  assert.deepEqual(b.orders[0].items,[{id:product.id,qty:2}]);
  assert.equal(b.count(),'Sepet (2)');
  b.state.ok=true;
  await Promise.all([b.send(),b.send()]);
  assert.equal(b.orders.length,2);
  assert.equal(b.count(),'Sepet');
  a.events.pageshow({persisted:true});
  assert.equal(a.count(),'Sepet');
  assert.equal((await visit(storage)).count(),'Sepet');
});
test('Stale stock blocks checkout until quantity is reduced',async()=>{
  const storage=memory(),a=await visit(storage);
  a.buy.onclick();a.buy.onclick();
  const b=await visit(storage,1);
  assert.ok(b.place.disabled);
  await b.send();
  assert.equal(b.orders.length,0);
  b.basket.children[0].children.find(n=>n.textContent==='−').onclick();
  assert.equal(b.count(),'Sepet (1)');
  assert.ok(b.buy.disabled);
  assert.equal(b.place.disabled,false);
});
test('Invalid storage and changed products cannot populate the basket',async()=>{
  for(const data of ['{',JSON.stringify([{id:product.id,title,qty:100}]),
    JSON.stringify([{id:product.id,title:'old',qty:1}]),JSON.stringify([{id:'missing',qty:1,title}])]){
    const a=await visit({getItem:()=>data});
    assert.equal(a.count(),'Sepet');
  }
  const a=await visit({getItem(){throw Error('disabled');}});
  a.buy.onclick();
  assert.equal(a.count(),'Sepet (1)');
});

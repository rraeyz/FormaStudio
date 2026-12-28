export = """
const fs=require('node:fs'), path=require('node:path');
const source=['presets','art','model','experience','engine','export','backup','mail','service']
  .map(f=>fs.readFileSync(f+'.js','utf8')).join('\\n');
const {fresh,serverEntries}=new Function(source+';return {fresh,serverEntries}')();
const customers=process.argv[2]==='customers',shop=customers||process.argv[2]==='shop';
const p={...fresh(7),brand:'Mavi Atölye',inbox:true,customers,orders:shop,book:shop,paytr:false};
if(process.argv[2]==="pages")p.pages.push({...fresh(1).pages[0],slug:"atolye",name:process.argv[3]||"Atölye"});
if(shop)p.pages[0].blocks[1].rows.forEach((r,i)=>Object.assign(r,{sku:'urun'+i,stock:customers?'10':'2'}));
for(const [name,value] of serverEntries(p)){
  const file=path.join(process.argv[1],name);
  fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,value);
}
"""

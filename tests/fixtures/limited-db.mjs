// Yalnızca test alt sürecindeki SQLite bağlantısını sınırlar. Ana diski doldurmaz.
import {DatabaseSync} from 'node:sqlite';
import {existsSync} from 'node:fs';
const run=DatabaseSync.prototype.exec;
const limited=new WeakSet();
DatabaseSync.prototype.exec=function(sql){
  if(sql==='BEGIN IMMEDIATE'){
    if(existsSync(process.env.FORMA_TEST_LIMIT)){
      const pages=this.prepare('PRAGMA page_count').get().page_count;
      run.call(this,'PRAGMA max_page_count='+pages);
      limited.add(this);
    }else if(limited.delete(this)){
      run.call(this,'PRAGMA max_page_count=1073741823');
    }
  }
  return run.call(this,sql);
};

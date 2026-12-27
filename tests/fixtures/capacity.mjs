import assert from 'node:assert/strict';
import {realpathSync,statfsSync,writeFileSync} from 'node:fs';
import {dirname} from 'node:path';
import {DatabaseSync} from 'node:sqlite';

const isolated=process.env.FORMA_CAPACITY_TEST==='tmpfs';
export const capacityArgs=isolated?[]:['--import',new URL('./limited-db.mjs',import.meta.url).href];

export function exhaustStorage(marker){
  if(!isolated)return writeFileSync(marker,'');
  // Yalnızca test konteynerindeki ayrı 8 MiB tmpfs üzerinde çalış.
  const root='/capacity';
  assert.equal(dirname(realpathSync(dirname(marker))),root);
  const fs=statfsSync(root);
  assert.equal(fs.type,0x01021994);
  assert.equal(fs.blocks*fs.bsize,8*1024*1024);
  assert.ok(fs.bavail>0);
  writeFileSync(marker,Buffer.alloc(fs.bavail*fs.bsize),{flag:'wx'});
  assert.equal(statfsSync(root).bavail,0);
  console.log('Yalıtılmış tmpfs dolu, kullanılabilir blok sayısı 0');
}

export function verifyStorage(path){
  const db=new DatabaseSync(path,{readOnly:true});
  try{
    assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok');
    assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[]);
  }finally{
    db.close();
  }
}

import test from 'node:test';
import assert from 'node:assert/strict';
import {say} from '../ilerleme.mjs';

test('İlerleme sayımı yalnız P0–P5 altındaki işaretli ve açık maddeleri alır',()=>{
  const plan=['- [x] Giriş','## P0 · Temel','- [x] İlk deneme','- [ ] Telefon','## P3 · Tasarım',
    '- [X] Başlangıç','## Kabul kontrolleri','- [ ] Ayrı deneme'].join('\r\n');
  assert.deepEqual(say(plan),[
    {name:'P0 · Temel',done:1,open:['Telefon']},
    {name:'P3 · Tasarım',done:1,open:[]}
  ]);
});

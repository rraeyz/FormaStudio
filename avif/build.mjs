// İsteğe bağlı sürüm. Standart pakete WebAssembly veya kodlayıcı eklenmez.
import '../build.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
import {defaultOptions} from '@jsquash/avif/meta.js';

const read=(name,type='utf8')=>readFileSync(new URL(name,import.meta.url),type);
const source='node_modules/@jsquash/avif/';
const options={...defaultOptions,speed:8,quality:60};
const worker=read(source+'codec/enc/avif_enc.js')+'\n'+read('worker.js')
  .replace('ENCODER_OPTIONS',JSON.stringify(options));
const notices=['@jsquash/avif 2.1.1 · Apache-2.0 · Copyright 2020 Google Inc. All Rights Reserved.',
  read(source+'LICENSE'),read('notices/libavif.txt'),read('notices/libaom.txt'),read('notices/libaom-patents.txt')];
const data={worker,wasm:read(source+'codec/enc/avif_enc.wasm','base64')};
const script='const avifBundle='+JSON.stringify(data)+';\n'+read('control.js');
const html=read('../FormaStudio.html').replace('</head>',()=>'<script>\n'+script.replace(/<\/script/gi,'<\\/script')+'\n</script>\n</head>')
  .replace('</body>',()=>'<template id="avif-notices">'+notices.join('\n').replaceAll('&','&amp;').replaceAll('<','&lt;')+'</template></body>');
writeFileSync(new URL('../FormaStudio-AVIF.html',import.meta.url),html);

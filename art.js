// Deterministic vector artwork, embedded directly in the generated page.
function artwork(kind, color) {
  let seed = 417;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const repeat = (n, fn) => Array.from({length:n}, (_,i)=>fn(i)).join('');
  const wrap = body => '<svg aria-hidden="true" viewBox="0 0 900 700" preserveAspectRatio="xMidYMid slice">'+body+'</svg>';
  const grain=`<filter id="paper"><feTurbulence type="fractalNoise" baseFrequency=".6" numOctaves="3"/></filter>
    <rect width="900" height="700" opacity=".13" filter="url(#paper)"/>`;
  if(kind==='terrace')return wrap(`
    <rect width="900" height="700" fill="#b3cfce"/><circle cx="650" cy="145" r="88" fill="#fff1ce"/>
    <path fill="#b87b59" d="M0 390L590 125 900 260V700H0Z"/>
    <path fill="#713e30" d="M590 125L900 260V700H590Z"/>
    <path fill="#f2d6a9" d="M0 480L425 320V700H0Z"/>
    <path fill="#fff0cf" d="M425 320L900 420V700H425Z"/>
    ${repeat(4,i=>`<path fill="#363933" transform="translate(${465+i*116} ${440+i*22})" d="M0 300V48a46 48 0 0 1 92 0V300"/>`)}
    <path fill="${color}" d="M0 650L425 582 900 675V700H0Z"/>${grain}`);
  if(kind==='tower')return wrap(`
    <rect width="900" height="700" fill="#dde4e0"/>
    <path fill="#263b44" d="M55 700V272L487 66 850 268V700Z"/>
    <path fill="${color}" d="M487 66L850 268V700H487Z"/>
    ${repeat(11,i=>`<path stroke="#efe7d9" stroke-width="12" fill="none" d="M55 ${272+i*43}L487 ${66+i*61} 850 ${268+i*43}"/>`)}
    ${repeat(8,i=>`<path stroke="#fff" stroke-opacity=".5" stroke-width="4" d="M${65+i*54} ${276-i*26}V700"/>`)}${grain}`);
  if(kind==='pipeline')return wrap(`
    <rect width="900" height="700" fill="#10242d"/>
    <g stroke="#a1c5c4" opacity=".18">${repeat(19,i=>`<path d="M${i*50} 0V700M0 ${i*50}H900"/>`)}</g>
    ${repeat(5,i=>`<path fill="none" stroke="${i===2?color:'#8aaeb4'}" stroke-width="5" d="M150 ${150+i*100}C355 ${150+i*100} 300 350 450 350S545 ${550-i*100} 750 ${550-i*100}"/>
      <circle fill="#e0ffef" r="12" cx="150" cy="${150+i*100}"/><circle fill="${color}" r="15" cx="750" cy="${150+i*100}"/>`)}
    <rect x="364" y="264" width="172" height="172" rx="40" fill="${color}"/>
    <path stroke="#10242d" stroke-width="14" fill="none" d="M408 351l30 30 57-65"/>`);
  if(kind==='enamel')return wrap(`<rect width="900" height="700" fill="#c4e6df"/>
    <circle cx="465" cy="345" r="280" fill="${color}"/>
    <path d="M0 580Q265 402 465 550T900 458V700H0" fill="#57998d"/>
    <path d="M0 650Q333 528 545 604T900 551V700H0" fill="#97cdb8"/>
    <path d="M454 165C346 107 230 177 278 315Q302 362 325 477C338 544 377 552 399 466Q458 271 505 466C528 552 575 544 588 451Q599 361 635 293C663 161 539 117 454 165" fill="#fffdf0"/>
    <path d="M370 173Q455 162 500 212Q448 186 370 173M552 515Q574 400 612 295L581 448Q568 513 552 515" fill="#b7dbd1"/>
    <path d="M658 65Q661 135 724 139Q662 141 658 211Q649 141 592 139Q650 134 658 65" fill="#ffda87"/>${grain}`);
  if(kind==='iris')return wrap(`<rect width="900" height="700" fill="#163d62"/>
    <path d="M55 350Q450 -78 845 350Q450 778 55 350" fill="#f5eedd"/>
    <circle cx="450" cy="350" r="210" fill="#24748c"/>
    ${repeat(120,i=>`<path d="M450 152v${45+random()*60}" transform="rotate(${i*3} 450 350)" stroke="${color}" stroke-width="3"/>`)}
    <circle cx="450" cy="350" r="105" fill="#0b2134"/><circle cx="505" cy="285" r="32" fill="white"/>${grain}`);
  if(kind==='stride')return wrap(`<rect width="900" height="700" fill="#203a34"/>
    ${repeat(21,i=>`<path d="M-50 ${255+i*15} C300 ${-70+i*25} 560 ${960-i*30} 950 ${300+i*13}" fill="none" stroke="${color}" stroke-width="6"/>`)}
    <circle cx="600" cy="205" r="82" fill="#ff8759"/>${grain}`);
  if(kind==='citrus')return wrap(`<rect width="900" height="700" fill="#f3c882"/>
    <path fill="#984329" d="M0 465 Q460 270 900 392V700H0Z"/>
    <ellipse cx="482" cy="512" rx="287" ry="56" fill="#703526"/>
    <ellipse cx="443" cy="465" rx="288" ry="109" fill="#f8e4b9"/>
    <ellipse cx="443" cy="465" rx="256" ry="87" fill="#294c40"/>
    ${[[335,380,113],[505,310,143],[570,411,97]].map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>
     <path d="M${x-r} ${y}a${r} ${r} 0 0 0 ${2*r} 0q-${r} ${r} -${2*r} 0" fill="#512116" opacity=".26"/>`).join('')}
    <path d="M506 202Q360 -5 214 131Q311 246 506 202M501 203Q588 23 757 110Q687 241 501 203" fill="#1e493a"/>
    <g transform="translate(373 427) rotate(-16)"><circle r="115" fill="#ffbd43"/><circle r="103" fill="#fff1c9"/>
    ${repeat(10,i=>`<path d="M0 -10L-24 -88Q0 -100 24 -88Z" transform="rotate(${36*i})" fill="#e75d24"/>`)}</g>${grain}`);
  if(['cup','plate','bowl'].includes(kind)){
    const glaze='#f7e9d1',blue='#203f79';
    const piece={
      cup:`<ellipse cx="468" cy="535" rx="230" ry="33" fill="#4b3426" opacity=".18"/>
        <ellipse cx="608" cy="330" rx="110" ry="104" fill="none" stroke="${color}" stroke-width="40"/>
        <path d="M230 176H573L552 490Q546 557 402 557Q259 557 252 490Z" fill="url(#glaze)"/>
        <path d="M231 190Q401 280 572 190L569 240Q401 327 234 240Z" fill="${color}"/>
        <ellipse cx="402" cy="180" rx="171" ry="47" fill="#ead0ad"/>
        <ellipse cx="402" cy="180" rx="153" ry="37" fill="#86624a"/>`,
      plate:`<circle cx="465" cy="370" r="272" fill="#151920" opacity=".14"/>
        <circle cx="450" cy="350" r="270" fill="${glaze}" stroke="${blue}" stroke-width="12"/>
        ${repeat(46,i=>`<ellipse cx="450" cy="125" rx="7" ry="23" fill="${blue}" transform="rotate(${360*i/46} 450 350)"/>`)}
        <circle cx="450" cy="350" r="184" fill="none" stroke="${blue}" stroke-width="5"/>
        <circle cx="450" cy="350" r="174" fill="none" stroke="#95745d" stroke-width="6" opacity=".23"/>`,
      bowl:`<ellipse cx="455" cy="518" rx="200" ry="26" fill="#372819" opacity=".22"/>
        <path d="M166 276H734Q691 527 450 527Q209 527 166 276" fill="url(#glaze)"/>
        ${repeat(3,i=>`<path d="M${181+i*9} ${332+i*21}Q450 ${466+i*17} ${719-i*9} ${332+i*21}" fill="none" stroke="#3d594b" stroke-width="9"/>`)}
        <ellipse cx="450" cy="276" rx="284" ry="86" fill="#faf1de"/>
        <ellipse cx="450" cy="276" rx="264" ry="74" fill="${color}"/>`
    };
    return wrap(`<defs><linearGradient id="glaze"><stop stop-color="#b9a185"/><stop offset=".44" stop-color="${glaze}"/><stop offset="1" stop-color="#d4bda3"/></linearGradient></defs>
      <rect width="900" height="700" fill="${kind==='plate'?'#dadfdc':'#e9ded1'}"/>${piece[kind]}${grain}`);
  }
  if(kind==='clay')return wrap(`<rect width="900" height="700" fill="#e5cfb4"/>
    <path d="M0 0H636L262 700H0Z" fill="#bea789"/><path d="M0 520H900V700H0Z" fill="#e6b583"/>
    <ellipse cx="401" cy="559" rx="290" ry="42" fill="#583822" opacity=".35"/>
    <path d="M323 109H520V209C519 246 609 250 609 381Q606 516 532 553H305Q211 500 222 359C227 253 323 255 323 209Z" fill="${color}"/>
    <ellipse cx="422" cy="110" rx="99" ry="19" fill="#402519"/>
    <path d="M326 125V209Q325 240 273 268Q176 382 306 552H377Q308 406 360 282Q392 238 392 132Z" fill="#201913" opacity=".21"/>
    <path d="M430 399H744Q740 523 637 566H532Q444 519 430 399" fill="#f8e5c9"/>
    <ellipse cx="587" cy="399" rx="157" ry="34" fill="#ab6647"/>
    ${repeat(3,i=>`<path d="M${441+i*7} ${449+i*14}q140 64 ${295-i*13} 0" fill="none" stroke="#315251" stroke-width="4"/>`)}${grain}`);
  if(kind==='arch')return wrap(`<rect width="900" height="700" fill="#b2ced5"/>
    <path d="M0 490L700 238V700H0" fill="${color}"/><path d="M280 700V180L630 42V700" fill="#ddd5c4"/>
    <path d="M630 42L900 185V700H630" fill="#a29a84"/>
    <path d="M353 700V409C353 202 563 164 563 352V700" fill="#1d2726"/>
    <path d="M427 700V421C427 263 563 221 563 352V700" fill="#bdac92"/>
    <path d="M0 590L290 470L640 700H0" fill="#f1e5ca"/>
    ${repeat(9,i=>`<path d="M${305+i*37} ${568+i*16}h470v16h-470Z" fill="${i%2?'#947963':'#51463c'}"/>`)}${grain}`);
  if(kind==='form') return wrap(`<rect width="900" height="700" fill="${color}"/>
    <g fill="none" stroke="#161626" stroke-width="3">${repeat(75,i=>`<ellipse cx="450" cy="350" rx="295" ry="156" transform="rotate(${i*2.4} 450 350) translate(${65*Math.sin(i/12)} 0)"/>`)}</g>`);
  if(kind==='sun') return wrap(`<rect width="900" height="700" fill="#f1ca96"/>
    <circle cx="450" cy="320" r="218" fill="${color}"/>${repeat(9,i=>`<path d="M0 ${390+i*38} Q300 ${200+i*74} 900 ${490+i*22} V700H0Z" fill="${['#9f422e','#e8804b','#213e3a'][i%3]}"/>`)}`);
  const stars=repeat(360,()=>`<circle cx="${Math.floor(random()*900)}" cy="${Math.floor(random()*700)}" r="${(random()**5*1.45+.3).toFixed(1)}" opacity="${random().toFixed(2)}"/>`);
  const hills=repeat(4,j=>{
    let y=535+j*49;
    return `<path fill="${['#302536','#211e2a','#10111b','#070911'][j]}" d="M0 700 ${repeat(151,i=>{
      y+=(random()-.5)*14;
      return 'L'+(i*6)+' '+Math.round(y+Math.sin(i/16+j)*32-50*Math.abs(i/75-1));
    })}V700Z"/>`;
  });
  return wrap(`<defs>
    <radialGradient id="sky"><stop stop-color="#fff7d6"/><stop offset=".36" stop-color="${color}"/><stop offset=".53" stop-color="#a25449"/><stop offset=".75" stop-color="#352438"/><stop offset="1" stop-color="#0a0d19"/></radialGradient>
    <radialGradient id="moon" cx=".35" cy=".3" r=".7"><stop stop-color="#080b15"/><stop offset=".91" stop-color="#10101a"/><stop offset="1" stop-color="#452632"/></radialGradient>
    <filter id="grain"><feTurbulence baseFrequency=".52" numOctaves="3" stitchTiles="stitch"/></filter></defs>
    <rect width="900" height="700" fill="#0a0d19"/><circle cx="468" cy="343" r="455" fill="url(#sky)"/>
    <g fill="white">${stars}</g>
    <circle cx="468" cy="343" r="191" fill="#fff8df"/><circle cx="465" cy="338" r="191" fill="url(#moon)"/>
    <ellipse cx="468" cy="343" rx="354" ry="68" transform="rotate(-24 468 343)" stroke="#ffe2c2" opacity=".55" fill="none"/>
    ${hills}<rect width="100%" height="100%" filter="url(#grain)" opacity=".12"/>`);
}

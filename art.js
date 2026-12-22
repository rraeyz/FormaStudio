// Deterministic vector artwork, embedded directly in the generated page.
function artwork(kind, color) {
  let seed = 417;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const repeat = (n, fn) => Array.from({length:n}, (_,i)=>fn(i)).join('');
  const wrap = body => '<svg aria-hidden="true" viewBox="0 0 900 700" preserveAspectRatio="xMidYMid slice">'+body+'</svg>';
  const grain=`<filter id="paper"><feTurbulence type="fractalNoise" baseFrequency=".6" numOctaves="3"/></filter>
    <rect width="900" height="700" opacity=".13" filter="url(#paper)"/>`;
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

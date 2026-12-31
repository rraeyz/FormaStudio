// Deterministic vector artwork, embedded directly in the generated page.
function artwork(kind, color) {
  let seed = 417;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const repeat = (n, fn) => Array.from({length:n}, (_,i)=>fn(i)).join('');
  const wrap = body => '<svg aria-hidden="true" viewBox="0 0 900 700" preserveAspectRatio="xMidYMid slice">'+body+'</svg>';
  const grain=`<filter id="paper"><feTurbulence type="fractalNoise" baseFrequency=".6" numOctaves="3"/></filter>
    <rect width="900" height="700" opacity=".13" filter="url(#paper)"/>`;
  if(kind==='orbit'||kind==='arcade'){
    const game=kind==='arcade';
    const stars=repeat(225,()=>'<circle cx="'+Math.round(random()*900)+'" cy="'+Math.round(random()*700)+'" r="'+(.3+2*random()**5).toFixed(1)+'"/>');
    const planet=game?`
      <circle cx="483" cy="321" r="208" fill="url(#horizon)"/>
      ${repeat(9,i=>'<rect x="270" y="'+(315+i*21)+'" width="430" height="'+(i+1)+'" fill="#221236"/>')}
      <path fill="#211238" d="M0 192L110 340L205 283L410 481H608L766 224L821 274L900 180V700H0Z"/>
      <path stroke="#ff668c" stroke-width="3" fill="none" d="M0 192L110 340L205 283L410 481H608L766 224L821 274L900 180"/>
      <g stroke="${color}" opacity=".65" stroke-width="1.8">
        ${repeat(29,i=>'<path d="M474 481L'+(i*86-760)+' 710"/>')}
        ${repeat(13,i=>'<path d="M0 '+(481+i*i*1.6)+'H900"/>')}
      </g>
      <path fill="#090c22" stroke="#fff" stroke-width="4" d="M468 384L585 474L476 449L468 461L459 449L350 474Z"/>
      <path fill="${color}" d="M468 384L471 443L554 463Z"/>`:`
      <g transform="translate(480 342) rotate(-24)">
        <ellipse rx="404" ry="80" fill="none" stroke="#91b9fa" stroke-width="21" opacity=".54"/>
        <circle r="211" fill="url(#globe)"/>
        ${repeat(28,i=>'<path d="M-'+(311+i*3)+' 0a'+(311+i*3)+' '+(58+i*.74)+' 0 0 0 '+(622+i*6)+' 0" fill="none" stroke="'+(i%4?'#e8e4ff':color)+'" stroke-width="'+(i===15?4:1)+'" opacity=".72"/>')}
        <circle cx="291" cy="-143" r="25" fill="url(#globe)"/>
      </g>`;
    return wrap(`<defs>${game?
      '<linearGradient id="horizon" x2="0" y2="1"><stop stop-color="'+color+'"/><stop offset="1" stop-color="#ff446f"/></linearGradient>':
      '<radialGradient id="globe" cx=".14" cy=".16" r=".89"><stop stop-color="#fff2ce"/><stop offset=".29" stop-color="'+color+'"/><stop offset=".55" stop-color="#535d96"/><stop offset=".8" stop-color="#15172e"/><stop offset=".97" stop-color="#0b1124"/><stop offset="1" stop-color="#585488"/></radialGradient>'}
      </defs><rect width="900" height="700" fill="${game?'#221236':'#0b1124'}"/>
      <g fill="white" opacity=".75">${stars}</g>${planet}`);
  }
  if(kind==='railway'){
    const pines=(x,y,count,base)=>repeat(count,i=>{
      const h=base*(.36+random()*.75);
      return '<path transform="translate('+(x+i*13)+' '+(y+random()*18)+') scale('+h/100+')" d="M-4 0V-15H-23L-10 -41H-18L-7 -65H-12L0 -100L13 -65H7L18 -41H10L23 -15H4V0Z"/>';
    });
    const train=repeat(5,i=>'<g transform="translate('+(730+i*117)+' 480)"><rect width="115" height="29" rx="5" fill="#8b3236"/><path fill="#f19757" d="M0 4H115V9H0Z"/>'+
      repeat(8,j=>'<rect x="'+(6+13*j)+'" y="11" width="9" height="10" rx="1" fill="#ffe4a1"/>')+'</g>');
    return `<svg data-landscape="railway" viewBox="0 0 1440 800" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">
      <defs>
        <linearGradient id="amber-sky" x2="0" y2="1"><stop stop-color="#ffdcab"/><stop offset=".55" stop-color="#fc9c60"/><stop offset="1" stop-color="#da6251"/></linearGradient>
        <linearGradient id="valley" x2="0" y2="1"><stop stop-color="#fcad67"/><stop offset="1" stop-color="#984052"/></linearGradient>
      </defs>
      <rect width="1440" height="800" fill="url(#amber-sky)"/>
      <circle cx="1090" cy="300" r="182" fill="#fff1bc"/>
      <path fill="#fff2c5" opacity=".65" d="M747 179q65 -9 118 -6q40 -24 96 -5l146 9ZM1096 244l116 -8q34 -21 93 -10q51 -15 135 -9v27Z"/>
      <path fill="#ec8050" d="M0 594L490 534L740 422L827 407L926 356L960 361L1040 329L1100 350L1190 306L1240 312L1440 213V800H0Z"/>
      <path fill="#d15d48" d="M0 640L490 604L847 433L894 438L971 399L1070 421L1221 346L1281 350L1440 260V800H0Z"/>
      <path fill="url(#valley)" d="M0 710L706 557L1170 463L1440 486V800H0Z"/>
      <path fill="#faac62" d="M1030 549Q630 643 860 655T608 800H431Q1012 695 823 678T1030 549"/>
      <path fill="#95394a" d="M1440 296Q1290 314 1184 416L1033 473L763 520L1440 517Z"/>
      <g fill="#542640">${pines(1190,495,22,103)}${pines(682,542,12,65)}
        <path d="M555 515H1440V722L1342 724V596${repeat(7,()=> 'a48 48 0 0 0 -96 0V810h-14V596')}V810H555Z" fill-rule="evenodd"/>
        <path d="M558 509H1440V521H558Z"/>
      </g>
      ${train}
      <g fill="#42223b">
        <path d="M660 509L677 482H695V470H704V487H715V477H731V509Z"/>
        <path d="M0 530Q220 664 415 572Q652 494 880 526Q651 559 565 650L330 800H0Z"/>
        ${pines(385,600,23,99)}
        <path d="M1440 418L1252 500L1110 648L956 719L829 800H1440Z"/>
        ${pines(1216,554,19,166)}
        <path d="M882 248q30 -9 48 5q7 -24 52 -38q-33 16 -48 51q-19 -18 -52 -18M964 287q18 -8 31 0q11 -16 35 -19q-18 9 -32 28q-19 -11 -34 -9"/>
      </g>
      <g fill="#241c30">${pines(0,782,41,190)}${pines(1020,808,34,224)}
        <path d="M0 610L298 684L594 800H0ZM1440 516L1182 717L894 800H1440Z"/>
      </g>
    </svg>`;
  }
  // Kıyı baskısı
  if(kind==='coast')return wrap(`
    <rect width="900" height="700" fill="#ffedc6"/>
    <circle cx="497" cy="287" r="190" fill="${color}"/>
    <path fill="#164898" d="M0 310Q90 264 192 318L380 377H0ZM900 236L670 368H900ZM0 365H900V700H0Z"/>
    <g fill="#ffedc6">
      ${repeat(78,()=>`<path transform="translate(${random()*920-50} ${382+random()*304})" d="M0 0q26 -6 ${18+random()*94} 0Q19 4 0 0"/>`)}
      <path d="M428 404L526 220L516 404ZM538 274L594 404H532ZM414 415H614L578 436H453Z"/>
    </g>
    <g fill="#122c35">
      <path d="M0 553Q198 458 358 619L479 700H0ZM900 407Q746 480 709 595L531 700H900Z"/>
      <path d="M-10 57Q200 166 264 508Q161 219 -10 134Z"/>
      ${repeat(18,i=>`<path transform="translate(${22+i*10} ${114+i*13}) rotate(${i*12-120})" d="M0 0Q-66 -107 16 -214Q73 -81 0 0"/>`)}
      ${repeat(11,i=>`<path transform="translate(824 563) rotate(${i*13-84})" d="M0 0Q-37 -132 18 -${172+random()*210}Q38 -126 0 0"/>`)}
      <path d="M585 160q44 -15 68 6q29 -46 84 -42q-54 13 -81 62q-31 -26 -71 -26M689 205q27 -10 46 0q9 -26 49 -33q-37 17 -46 47q-18 -16 -49 -14"/>
    </g>${grain}`);
  if(kind==='vows')return wrap(`
    <defs><linearGradient id="dusk" x2="0" y2="1"><stop stop-color="#645768"/><stop offset=".48" stop-color="#f7c5a9"/><stop offset="1" stop-color="#8c5455"/></linearGradient></defs>
    <rect width="900" height="700" fill="url(#dusk)"/>
    <circle cx="646" cy="297" r="98" fill="#ffefd7"/>
    <path fill="#ad797a" d="M0 366Q123 248 286 321T567 372L900 309V478H0Z"/>
    <path fill="#79566a" d="M0 386Q200 363 400 405T900 345V495H0Z"/>
    <path fill="#645469" d="M0 416H900V700H0Z"/>
    ${repeat(75,i=>`<path d="M${645+(random()-.5)*(110+i*3)} ${418+i*3}h${random()*55}" stroke="#ffe0ac" stroke-width="${1+random()*2}" opacity="${random()*.7}"/>`)}
    <path fill="#302836" d="M0 620 270 544 378 563 652 518 900 486V700H0Z"/>
    ${repeat(8,i=>`<path fill="#302836" transform="translate(${778+random()*180} 514) scale(${.55+random()*.85})" d="M-4 0V-50Q-37-103 0-327Q36-105 5-50V0Z"/>`)}
    <g fill="#2b2330"><circle cx="632" cy="370" r="14"/><path d="M610 523 618 459Q599 379 622 380L645 381 657 455 646 456 653 524H640L629 466 623 524Z"/>
    <circle cx="676" cy="384" r="12"/><path d="M677 378Q691 367 696 392L706 414 683 402Z"/></g>
    <path fill="#fff1da" d="M668 394Q641 418 664 438L628 524Q699 541 775 504Q719 490 687 431L685 399Z"/>
    <path fill="#fff0df" opacity=".6" d="M686 378Q777 388 824 489Q754 418 696 425Z"/>${grain}`).replace('xMidYMid','xMaxYMid');
  if(kind==='petals')return wrap(`
    <rect width="900" height="700" fill="#232e2b"/>
    <g fill="none" stroke="#b8b9a1" stroke-width="3"><path d="M148 738Q670 551 585 171M420 565Q358 406 207 356M384 623Q667 621 802 462"/></g>
    ${repeat(12,i=>`<path transform="translate(${420+i*13} ${580-i*25}) rotate(${i%2?45:-75})" fill="#${i%2?'627961':'81917b'}" d="M0 0Q-79-66 0-191Q49-44 0 0"/>`)}
    ${[[567,230,1.4],[250,357,.93],[755,461,.77]].map(([x,y,s])=>`<g transform="translate(${x} ${y}) scale(${s})">
    ${repeat(9,i=>`<g transform="rotate(${i*40}) scale(${.75+.35*random()})"><path fill="${i%2?'#d7b398':'#f2dcbb'}" stroke="#b18372" d="M0 12Q-145-115-47-156Q2-175 59-147Q120-109 0 12"/>
    ${repeat(11,j=>`<path d="M0 0Q${(j-5)*12} -70 ${(j-5)*9} -142" stroke="#845441" opacity=".34" fill="none"/>`)}</g>`)}
    <circle r="28" fill="#532d29"/>${repeat(36,i=>`<circle transform="rotate(${i*10})" cy="${22+random()*21}" r="3" fill="#e3b45f"/>`)}</g>`).join('')}${grain}`);
  if(kind==='rings')return wrap(`
    <rect width="900" height="700" fill="#f0e4cd"/>
    <path d="M0 0H900V700H0Z" fill="#ded3bf"/><path d="M-60 540 733 0H900V185L85 700H0Z" fill="#f6efdf"/>
    <path d="M280 700 900 312V700Z" fill="#c6ad99"/>
    <g fill="none" transform="rotate(-27 450 350)">
    ${repeat(2,i=>`<g transform="translate(${360+i*185} ${328+i*62})">
      <ellipse cy="21" rx="153" ry="125" stroke="#724625" stroke-width="27" opacity=".25"/>
      <ellipse rx="153" ry="125" stroke="#693818" stroke-width="24"/>
      <ellipse cy="-6" rx="153" ry="125" stroke="#b9844c" stroke-width="19"/>
      <ellipse cy="-10" rx="153" ry="125" stroke="#f9df95" stroke-width="8"/>
      <path d="M-153 0A153 125 0 0 1 0-125" stroke="#fff4cf" stroke-width="6"/></g>`)}
    </g>${grain}`);
  if(kind==='coupe')return wrap(`
    <rect width="900" height="700" fill="#f6d7aa"/>
    <circle cx="664" cy="233" r="142" fill="#fff2d5"/>
    <path fill="#b5704f" d="M0 415Q300 222 496 398Q694 235 900 320V700H0Z"/>
    <path fill="#3d494b" d="M0 500H900V700H0Z"/>
    <ellipse cx="460" cy="529" rx="396" ry="21" fill="#24242a"/>
    <path fill="${color}" stroke="#432e2a" stroke-width="6" d="M54 471V387L236 352 329 258Q423 238 520 258L648 350 803 377Q843 385 848 471L758 489H143Z"/>
    <path fill="#21363c" stroke="#ffe6bf" stroke-width="6" d="M271 352L337 275 419 269V352ZM442 269L517 275 619 352H442Z"/>
    <path stroke="#ffd7a6" stroke-width="7" fill="none" d="M57 409H836M373 383H411"/>
    <path stroke="#432e2a" stroke-width="4" fill="none" d="M430 351V474M625 352V421"/>
    <path stroke="#ffe3be" stroke-width="16" d="M40 466H153M758 466H861M778 400H830"/>
    ${[220,692].map(x=>`<circle cx="${x}" cy="475" r="66" fill="#191f26"/><circle cx="${x}" cy="475" r="39" fill="#ebd6b8"/><circle cx="${x}" cy="475" r="22" fill="#55616a"/>`).join('')}${grain}`);
  if(kind==='headlight')return wrap(`
    <defs><linearGradient id="paint" x2="0" y2="1"><stop stop-color="#15202b"/><stop offset=".55" stop-color="#365369"/><stop offset=".58" stop-color="#172535"/><stop offset="1" stop-color="#050910"/></linearGradient></defs>
    <rect width="900" height="700" fill="url(#paint)"/>
    <path d="M-20 398Q148 365 318 275T945 53" fill="none" stroke="#8bafc4" stroke-width="5"/>
    <path fill="#050912" stroke="#5d7b90" stroke-width="8" d="M124 393Q404 263 792 204L681 362Q626 428 210 481Z"/>
    ${[0,1,2].map(i=>`<path d="M${310+i*136} ${358-i*37}l78 -25 -59 68 -78 17Z" fill="${color}"/>`).join('')}
    <path d="M193 434Q465 398 634 333L734 246" stroke="#edffff" stroke-width="10" fill="none"/>
    <path d="M0 595L900 431 900 560Q419 537 0 721Z" fill="#060c14"/>${grain}`);
  if(kind==='wave')return wrap(`
    <rect width="900" height="700" fill="#231f32"/>
    <circle cx="580" cy="315" r="262" fill="${color}"/>
    <g fill="none" stroke="#fff0d4" stroke-width="4">
      ${repeat(40,i=>`<path d="M-40 ${180+i*15}Q180 ${-120+i*18} 420 ${250+i*8}T940 ${240+i*10}" opacity="${.45+i/80}"/>`)}
    </g>${grain}`);
  if(kind==='ridge')return wrap(`
    <rect width="900" height="700" fill="#8fbbc1"/>
    <circle cx="585" cy="229" r="130" fill="#ffe3a4"/>
    <path fill="#577389" d="M0 360 200 230 298 295 430 112 770 437 900 285V700H0Z"/>
    <path fill="#f2eee0" d="M334 245 430 112 560 236 467 196 448 227 415 182Z"/>
    <path fill="#274a50" d="M0 289 360 480 700 315 900 390V700H0Z"/>
    <path fill="#173234" d="M0 605 313 523 558 562 900 447V700H0Z"/>
    <path fill="none" stroke="${color}" stroke-width="8" d="M260 708Q286 631 511 605T439 539"/>
    ${repeat(24,i=>`<path fill="#173234" transform="translate(${i*42} ${510+Math.sin(i/4)*49}) scale(${.4+random()})" d="M-24 35L0 -47 25 35H4V70H-4V35Z"/>`)}${grain}`);
  if(kind==='wheel')return wrap(`
    <rect width="900" height="700" fill="#1c2734"/>
    <g transform="translate(454 355)">
      <circle r="322" fill="#0e1319" stroke="#48505a" stroke-width="3"/>
      <circle r="242" fill="#26343f" stroke="#c3ced1" stroke-width="18"/>
      <circle r="170" fill="none" stroke="#657985" stroke-width="62"/>
      ${repeat(36,i=>`<g transform="rotate(${10*i})"><path d="M-11 -311L0 -271 12 -311" stroke="#2a313b" stroke-width="6" fill="none"/><circle cy="-178" r="5" fill="#111a22"/></g>`)}
      <rect x="-215" y="-85" width="65" height="170" rx="25" fill="${color}"/>
      ${repeat(6,i=>`<path transform="rotate(${60*i})" d="M-42 -38L-16 -235H22L42 -38Z" fill="#b7c7ce" stroke="#34404a" stroke-width="5"/>`)}
      <circle r="70" fill="#22303c" stroke="#c3ced1" stroke-width="8"/>
      <circle r="36" fill="${color}"/>
      ${repeat(6,i=>`<circle transform="rotate(${60*i})" cy="-51" r="7" fill="#dae3e4"/>`)}
    </g>${grain}`);
  if(kind==='terrace')return wrap(`
    <rect width="900" height="700" fill="#b3cfce"/><circle cx="650" cy="145" r="88" fill="#fff1ce"/>
    <path fill="#b87b59" d="M0 390L590 125 900 260V700H0Z"/>
    <path fill="#713e30" d="M590 125L900 260V700H590Z"/>
    <path fill="#f2d6a9" d="M0 480L425 320V700H0Z"/>
    <path fill="#fff0cf" d="M425 320L900 420V700H425Z"/>
    ${repeat(4,i=>`<path fill="#363933" transform="translate(${465+i*116} ${440+i*22})" d="M0 300V48a46 48 0 0 1 92 0V300"/>`)}
    <path fill="${color}" d="M0 650L425 582 900 675V700H0Z"/>${grain}`);
  if(kind==='harbor')return wrap(`
    <rect width="900" height="700" fill="#eac4a2"/>
    <circle cx="624" cy="282" r="114" fill="#ffebbd"/>
    <path fill="#bc8970" d="M0 297Q199 213 419 329T900 291V475H0Z"/>
    ${repeat(25,i=>{
      const h=32+Math.floor(random()*86);
      return `<g transform="translate(${i*38-8},${411-h})"><path fill="${['#926556','#d99561','#e3b38d','#aa7759'][i%4]}" d="M0 0l21 -12 21 12V${h}H0Z"/><path stroke="#634f46" stroke-width="6" stroke-dasharray="6 6" d="M8 14h26"/></g>`;
    })}
    <path fill="#296067" d="M0 400H900V700H0Z"/>
    <path fill="${color}" d="M0 491Q200 440 368 471T900 476V700H0Z"/>
    <g stroke="#f7cc99" stroke-width="3" opacity=".75">${repeat(52,i=>`<path d="M${Math.floor(random()*930)} ${414+i*5}h${22+i%5*17}"/>`)}</g>
    <g transform="translate(191 241)">
      <path d="M96 143V21M407 136V38M80 52H116M391 59H423" stroke="#393934" stroke-width="5"/>
      <path fill="#3d3b35" d="M225 139V46H270V139Z"/><path fill="#ad512d" d="M225 57H270V86H225Z"/>
      <path fill="#fff2d9" d="M20 146H76V98H170V113H382V143H449V174H20Z"/>
      <path stroke="#514b3e" stroke-width="13" stroke-dasharray="12 8" d="M94 113h60M48 155H426"/>
      <path fill="#222e2c" d="M0 159Q200 187 484 160L448 205H58Z"/>
      <path fill="#b35731" d="M42 192H460L448 205H58Z"/>
    </g>
    <path stroke="#393934" stroke-width="5" fill="none" d="M551 151q23 -3 32 13 9 -25 30 -24M678 173q12 -4 24 8 6 -16 20 -16M237 236q19 -3 30 10 5 -20 23 -20"/>${grain}`);
  if(kind==='floorplan')return wrap(`
    <rect width="900" height="700" fill="${color}"/>
    <g stroke="#fff9de" opacity=".16">${repeat(30,i=>`<path d="M0 ${i*32}H900 M${i*32} 0V700"/>`)}</g>
    <g transform="rotate(-12 450 350)" stroke="#e8f6fa" fill="none">
      <path d="M72 112H798V591H534M433 591H72Z M350 112V261M350 338V591 M594 112V269H797 M350 402H441M515 402H798 M594 402V591" stroke-width="12"/>
      <path d="M350 338h-77a77 77 0 0 1 77 -77 M441 402v74a74 74 0 0 0 74 -74 M433 591V490a101 101 0 0 1 101 101" stroke-width="2"/>
      <g stroke-width="3" fill="#f6d394" fill-opacity=".3">
        ${repeat(3,i=>`<g transform="translate(125 ${159+i*145})"><rect width="164" height="68"/><circle cx="82" cy="90" r="19"/><path d="M14 12h66v32H14Z"/></g>`)}
        <rect x="402" y="171" width="142" height="178" rx="56"/>
        <circle cx="690" cy="195" r="45"/>
        <path d="M622 456h144v85H622Z"/>
      </g>
      <path d="M72 76H798M72 58v34M798 58v34M832 112V591M815 112h34M815 591h34" stroke-width="2"/>
    </g>`);
  if(kind==='reports')return wrap(`
    <rect width="900" height="700" fill="#1b385e"/>
    <g transform="rotate(-11 450 350)">
      <path fill="#5878ad" d="M176 199H687V624H176Z"/>
      <path fill="${color}" d="M210 144H722V569H210Z"/>
      <path fill="#f9f7ed" d="M244 93H756V518H244Z"/>
      <path fill="none" stroke="#27446c" stroke-width="11" d="M296 154H491M296 183H424"/>
      ${repeat(8,i=>`<rect fill="${i===7?'#ef6b45':'#99bfda'}" x="${300+i*52}" y="${443-[63,88,111,85,133,164,144,205][i]}" width="34" height="${[63,88,111,85,133,164,144,205][i]}"/>`)}
      <path stroke="#152c49" stroke-width="9" fill="none" d="M305 335L415 274 466 303 565 230 628 252 689 173"/>
      <circle cx="689" cy="173" r="16" fill="#ef6b45"/>
    </g>${grain}`);
  if(kind==='routes')return wrap(`
    <rect width="900" height="700" fill="#1a2326"/>
    <g transform="rotate(18 450 350)">
      <g stroke="#66736b" stroke-width="4" opacity=".56">${repeat(13,i=>`<path d="M${i*99-128} -200V900M-200 ${i*90-170}H1100"/>`)}</g>
      <path fill="none" stroke="#335c61" stroke-width="78" d="M-90 495Q182 319 374 496T977 312"/>
      <path fill="none" stroke="${color}" stroke-width="16" stroke-linejoin="round" d="M72 460H267V190H467V370H665V282H865"/>
      ${[[72,460],[267,190],[467,370],[665,282],[865,282]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="20" fill="#1a2326" stroke="${color}" stroke-width="9"/>`).join('')}
    </g>
    <circle cx="463" cy="373" r="47" fill="#ff8657"/>
    <path fill="#1a2326" d="M432 383l62 -43 -21 65 -11 -23Z"/>`);
  if(kind==='tower')return wrap(`
    <rect width="900" height="700" fill="#dde4e0"/>
    <path fill="#263b44" d="M55 700V272L487 66 850 268V700Z"/>
    <path fill="${color}" d="M487 66L850 268V700H487Z"/>
    ${repeat(11,i=>`<path stroke="#efe7d9" stroke-width="12" fill="none" d="M55 ${272+i*43}L487 ${66+i*61} 850 ${268+i*43}"/>`)}
    ${repeat(8,i=>`<path stroke="#fff" stroke-opacity=".5" stroke-width="4" d="M${65+i*54} ${276-i*26}V700"/>`)}${grain}`);
  if(kind==='planner'||kind==='rota'){
    const shift=kind==='rota';
    const tasks=shift?['Açılış','Hazırlık','Servis','Devir','Kapanış']:['Araştırma','Tasarım','Geliştirme','İnceleme','Teslim'];
    const bars=shift?[[0,3],[1,4],[3,6],[5,6],[5,7]]:[[0,2],[1,4],[2,6],[4,6],[6,7]];
    const palette=shift?['#f7bf62','#bcd5e7','#b3e1bd','#e5c6ee','#ff9679']:['#bbbcff','#79e4c4','#ede777','#ffc29d','#eda8ea'];
    return wrap(`
      <rect width="900" height="700" fill="${color}"/>
      <circle cx="100" cy="710" r="430" fill="#fff" opacity=".09"/>
      <path d="M180 0H900V700H835Z" fill="#000" opacity=".08"/>
      <g transform="translate(76 90)" font-family="Arial,sans-serif">
        <rect y="13" width="748" height="520" rx="20" fill="#10171d" opacity=".21"/>
        <rect width="748" height="520" rx="20" fill="#fafafa"/>
        <circle cx="39" cy="52" r="14" fill="${color}"/>
        <text x="68" y="61" font-weight="700" font-size="28" fill="#152021">${shift?'Pazartesi':'Proje takvimi'}</text>
        ${repeat(7,i=>`<path d="M${171+i*79} 106v388" stroke="#dee2e4"/>
        <text x="${211+i*79}" y="123" text-anchor="middle" fill="#43565e" font-weight="600" font-size="18">${shift?['07','09','11','13','15','17','19'][i]:['Pzt','Sal','Çar','Per','Cum','Cmt','Paz'][i]}</text>`)}
        ${repeat(5,i=>`<g transform="translate(0 ${148+i*68})">
          <path d="M25 0H723" stroke="#dee2e4"/>
          <text x="24" y="41" font-size="20" fill="#1d272a">${tasks[i]}</text>
          <rect x="${176+bars[i][0]*79}" y="11" width="${(bars[i][1]-bars[i][0])*79-10}" height="46" rx="9" fill="${palette[i]}"/>
        </g>`)}
        <path d="M381 139V498" stroke="#132121" stroke-width="2" stroke-dasharray="5 4"/>
        <circle cx="381" cy="139" r="6" fill="#132121"/>
      </g>`);
  }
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

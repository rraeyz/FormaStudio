// Deterministic vector artwork, embedded directly in the generated page.
function artwork(kind, color) {
  let seed = 417;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const repeat = (n, fn) => Array.from({length:n}, (_,i)=>fn(i)).join('');
  const wrap = body => '<svg aria-hidden="true" viewBox="0 0 900 700" preserveAspectRatio="xMidYMid slice">'+body+'</svg>';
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

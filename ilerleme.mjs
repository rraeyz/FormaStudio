import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';

export function say(plan){
  const phases=[];
  let phase;
  for(const line of plan.split(/\r?\n/)){
    if(line.startsWith('## ')){
      phase=null;
      if(/^## P[0-5] · /.test(line)){
        phase={name:line.slice(3).trim(),done:0,open:[]};
        phases.push(phase);
      }
    }
    const task=/^- \[([ xX])\] (.+)/.exec(line);
    if(!phase||!task)continue;
    if(task[1]===' ')phase.open.push(task[2]);
    else phase.done++;
  }
  return phases;
}

if(import.meta.main){
  const ref=process.argv[2];
  if(ref&&!/^(HEAD|[a-f0-9]{7,40})$/.test(ref))throw Error('HEAD veya Git kayıt kimliği kullan.');
  const root=new URL('.',import.meta.url);
  const plan=ref?execFileSync('git',['show',ref+':MASTER_PLAN.md'],{cwd:root,encoding:'utf8'}):
    readFileSync(new URL('MASTER_PLAN.md',root),'utf8');
  const phases=say(plan);
  const done=phases.reduce((sum,p)=>sum+p.done,0);
  const open=phases.flatMap(p=>p.open.map(task=>p.name.slice(0,2)+' · '+task));
  const total=done+open.length;
  if(!total)throw Error('P0–P5 altında işaretli veya açık madde bulunamadı.');
  const ratio=(100*done/total).toLocaleString('tr-TR',{maximumFractionDigits:1});
  console.log('MASTER_PLAN.md · '+(ref||'Çalışma kopyası'));
  console.log(done+'/'+total+' tamamlandı · %'+ratio+' · '+open.length+' açık');
  for(const p of phases)console.log(p.name+' · '+p.done+'/'+(p.done+p.open.length));
  console.log('\n'+open.join('\n'));
  console.log('\nBu oran eşit ağırlıklı madde sayımını gösterir. İş yükü ve ayrı kabul kontrolleri hesaba katılmaz.');
}

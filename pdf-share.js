/* Delegue Foot - partage PDF A4 paysage, effectifs sur une page.
   Charger apres app.js et cartons.js. Version 2. */
(() => {
 'use strict';
 const W=842,H=595,M=26;
 const cp={8364:128,8218:130,402:131,8222:132,8230:133,8224:134,8225:135,710:136,8240:137,352:138,8249:139,338:140,381:142,8216:145,8217:146,8220:147,8221:148,8226:149,8211:150,8212:151,732:152,8482:153,353:154,8250:155,339:156,382:158,376:159};
 const bytes=s=>Array.from(String(s??'')).map(c=>{const n=c.codePointAt(0);return n<=255?n:(cp[n]??63)});
 const lit=s=>'('+bytes(s).map(n=>n===40||n===41||n===92?'\\'+String.fromCharCode(n):n<32||n>126?'\\'+n.toString(8).padStart(3,'0'):String.fromCharCode(n)).join('')+')';
 const esc=s=>String(s??'');
 function makePDF(){
  const pages=[];let ops=[];
  const newPage=()=>{if(ops.length)pages.push(ops.join('\n'));ops=[]};
  const txt=(s,x,y,size=9,bold=false)=>ops.push(`BT /${bold?'F2':'F1'} ${size} Tf 0 g 1 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)} Tm ${lit(s)} Tj ET`);
  const line=(x,y,x2,y2)=>ops.push(`0.68 G 0.45 w ${x} ${y} m ${x2} ${y2} l S`);
  const rect=(x,y,w,h)=>ops.push(`0.90 0.95 0.92 rg ${x} ${y} ${w} ${h} re f`);
  function trim(s,max,size=8){let str=esc(s);while(str.length && bytes(str).length*size*.55>max-10)str=str.slice(0,-1);return str===esc(s)?str:str+'...'}
  function row(x,top,widths,values,height=18,head=false){let left=x,total=widths.reduce((a,b)=>a+b,0);if(head)rect(x,top-height,total,height);for(let j=0;j<widths.length;j++){txt(trim(values[j],widths[j],head?8:7.8),left+4,top-12,head?8:7.8,head);line(left,top,left,top-height);left+=widths[j]}line(left,top,left,top-height);line(x,top,left,top);line(x,top-height,left,top-height);return top-height}
  const i=d.info, ev=events(), gs=ev.filter(e=>e.kind==='goal');
  const goals=t=>gs.filter(e=>(e.team===t&&e.goalType!=='OG')||(e.team!==t&&e.goalType==='OG')).length;
  // PAGE 1 : 2 effectifs cote a cote, 15 joueurs par equipe.
  txt('FEUILLE DE MATCH',M,H-39,18,true);
  txt(`${i.home||'Domicile'}   ${goals(0)} - ${goals(1)}   ${i.away||'Visiteurs'}`,M,H-62,12,true);
 txt(`Date : ${i.date||''}   |   Heure : ${i.time||''}   |   Championnat : ${i.league||''}   |   Lieu : ${i.venue||''}`,M,H-79,9);
  const gap=16, col=(W-2*M-gap)/2, top=H-111;
  for(let team=0;team<2;team++){
   const x=M+team*(col+gap);
   txt(team===0?(i.home||'Domicile'):(i.away||'Visiteurs'),x,top,12,true);
   let y=top-13;
   const widths=[30,52,col-30-52-60-53,60,53];
   y=row(x,y,widths,['Pos.','N°','Joueur','Statut','Temps'],20,true);
   const list=roster(team);
   for(let j=0;j<Math.max(15,list.length);j++){
    const p=list[j];y=row(x,y,widths,p?[String(p.position+1),p.number,p.name,p.position<11?'Titulaire':'Reserve',played(p)+' min']:['','','','',''],19,false);
   }
  }
  txt('Temps de jeu sur 90 minutes, hors arrets de jeu.',M,38,8);
  newPage();
  // PAGE 2 : les evenements. Si les remarques sont tres longues, creer une page supplementaire plutot que couper.
  let y=H-36;
  txt('FEUILLE DE MATCH - EVENEMENTS',M,y,16,true);y-=23;
  txt(`${i.home||'Domicile'} - ${i.away||'Visiteurs'}    ${i.date||''}`,M,y,9);y-=20;
  function section(title,headers,rows,widths){
   const min=40+Math.min(rows.length,1)*17;
   if(y-min<M){newPage();y=H-36;txt('FEUILLE DE MATCH - SUITE',M,y,15,true);y-=28}
   txt(title,M,y,11,true);y-=12;
   y=row(M,y,widths,headers,20,true);
   if(!rows.length){y=row(M,y,widths,['Aucune donnee',...headers.slice(1).map(()=>'')],17)}
   for(const r of rows){if(y-17<M){newPage();y=H-36;txt(title+' (SUITE)',M,y,12,true);y-=18;y=row(M,y,widths,headers,20,true)}y=row(M,y,widths,r,17)}
   y-=17;
  }
  const full=W-2*M;
  section('CHANGEMENTS',['Min','Equipe','Sortant','Entrant'],ev.filter(e=>e.kind==='sub').map(e=>[e.minute+"'",e.team===0?(i.home||'Domicile'):(i.away||'Visiteurs'),name(e.player),name(e.second)]),[48,110,full*.42,full*.58-158]);
  section('BUTS MARQUES',['Min','Equipe','Buteur','Passe D','Type'],gs.map(e=>[e.minute+"'",e.team===0?(i.home||'Domicile'):(i.away||'Visiteurs'),name(e.player),(()=>{if(e.goalType!=='Jeu'||!e.second)return '-';const p=d.players.find(p=>p.id===e.second&&p.team===e.team);return p ? p.number + ' - ' + p.name : 'PASSEUR INTROUVABLE';})(),e.goalType]),[48,108,240,235,full-631]);
  section('CARTONS',['Min','Equipe','Joueur','Carte'],ev.filter(e=>e.kind==='yellow'||e.kind==='red').map(e=>[e.minute+"'",e.team===0?(i.home||'Domicile'):(i.away||'Visiteurs'),name(e.player),e.kind==='red'?'Rouge':'Jaune']),[48,120,full-288,120]);
  const excluded=d.players.filter(p=>ev.filter(e=>e.team===p.team&&e.player===p.id&&e.kind==='yellow').length>=2);
  if(excluded.length)section('EXCLUSIONS - DEUX JAUNES',['Joueur','Motif'],excluded.map(p=>[name(p.id),'Exclusion apres deux cartons jaunes']),[full*.45,full*.55]);
  if(y<75){newPage();y=H-36}
  txt('REMARQUES',M,y,11,true);y-=17;
  const noteLines=(i.notes||'Aucune').split(/\r?\n/).flatMap(l=>{let out=[];while(l.length>130){out.push(l.slice(0,130));l=l.slice(130)}out.push(l);return out});
  for(const s of noteLines){if(y<35){newPage();y=H-36}txt(s,M,y,9);y-=13}
  newPage();
  // PDF 1.4, objets et references recalcules sur octets ISO-ASCII.
  const objs=[null],add=s=>(objs.push(s),objs.length-1),root=add(''),pagesId=add('');
  const font=add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
  const bold=add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
  const kids=[];
  for(const streamText of pages){const content=new TextEncoder().encode(streamText);const st=add(`<< /Length ${content.length} >>\nstream\n${streamText}\nendstream`);kids.push(add(`<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 ${font} 0 R /F2 ${bold} 0 R >> >> /Contents ${st} 0 R >>`)+' 0 R')}
  objs[root]=`<< /Type /Catalog /Pages ${pagesId} 0 R >>`;
  objs[pagesId]=`<< /Type /Pages /Kids [${kids.join(' ')}] /Count ${kids.length} >>`;
  let output='%PDF-1.4\n', offsets=[0];
  for(let k=1;k<objs.length;k++){offsets.push(output.length);output+=`${k} 0 obj\n${objs[k]}\nendobj\n`}
  const xref=output.length;output+=`xref\n0 ${objs.length}\n0000000000 65535 f \n`;
  for(let k=1;k<objs.length;k++)output+=`${String(offsets[k]).padStart(10,'0')} 00000 n \n`;
  output+=`trailer\n<< /Size ${objs.length} /Root ${root} 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return new Blob([output],{type:'application/pdf'});
 }
 async function sharePDF(){
  try{
   const blob=makePDF();const file=new File([blob],`Feuille_de_match_${(d.info.date||'football').replace(/[^0-9-]/g,'')}.pdf`,{type:'application/pdf'});
   if(navigator.canShare?.({files:[file]})&&navigator.share){try{await navigator.share({files:[file],title:'Feuille de match'});return}catch(err){if(err.name==='AbortError')return}}
   const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=file.name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),30000);
   alert('PDF cree. Ouvre-le depuis Fichiers ou Telechargements pour le partager.');
  }catch(err){console.error(err);alert('Erreur de generation du PDF : '+err.message)}
 }
 window.sharePDF=sharePDF;
 const b=document.querySelector('button[onclick="shareText()"],button[onclick="sharePDF()"]');
 if(b){b.textContent='📄 Partager la feuille en PDF';b.setAttribute('onclick','sharePDF()')}
})();

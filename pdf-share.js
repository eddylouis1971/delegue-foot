/* Delegue Foot - PDF direct, sans bibliotheque externe ni serveur.
   Charger apres app.js et cartons.js. */
(() => {
  'use strict';
  const W = 842, H = 595, margin = 30;
  const encode1252 = (text) => {
    const cp = {0x20ac:128,0x201a:130,0x0192:131,0x201e:132,0x2026:133,0x2020:134,0x2021:135,0x02c6:136,0x2030:137,0x0160:138,0x2039:139,0x0152:140,0x017d:142,0x2018:145,0x2019:146,0x201c:147,0x201d:148,0x2022:149,0x2013:150,0x2014:151,0x02dc:152,0x2122:153,0x0161:154,0x203a:155,0x0153:156,0x017e:158,0x0178:159};
    return Array.from(String(text ?? '')).map(c => {const n=c.codePointAt(0); return n<=255 ? n : cp[n] ?? 63;});
  };
  const literal = text => '(' + encode1252(text).map(n => n===40||n===41||n===92 ? '\\'+String.fromCharCode(n) : n<32||n>126 ? '\\'+n.toString(8).padStart(3,'0') : String.fromCharCode(n)).join('') + ')';
  const widthEstimate = (s, size) => encode1252(s).length * size * 0.52;
  function createPDF() {
    const pages = []; let commands = [], y=H-margin;
    function page() { if(commands.length) pages.push(commands.join('\n')); commands=[]; y=H-margin; }
    function line(x1,y1,x2,y2){commands.push(`0.72 G 0.5 w ${x1.toFixed(1)} ${y1.toFixed(1)} m ${x2.toFixed(1)} ${y2.toFixed(1)} l S`)}
    function text(t,x,yy,size=9,bold=false){commands.push(`BT /${bold?'F2':'F1'} ${size} Tf 0 g 1 0 0 1 ${x.toFixed(1)} ${yy.toFixed(1)} Tm ${literal(t)} Tj ET`)}
    function wrapped(s,maxWidth,size=9){const result=[];for(const raw of String(s??'').split(/\r?\n/)){let current='';for(const word of raw.split(/\s+/)){if(!word)continue;let candidate=current?current+' '+word:word;if(widthEstimate(candidate,size)>maxWidth&&current){result.push(current);current=word}else current=candidate;}result.push(current||' ')}return result;}
    function need(h){if(y-h<margin){page();text('DELEGUE FOOT - SUITE',margin,y,12,true);y-=23;}}
    function heading(t){need(35);y-=13;text(t,margin,y,12,true);y-=9;line(margin,y,W-margin,y);y-=9}
    function paragraph(t){for(const s of wrapped(t,W-2*margin,9)){need(15);text(s,margin,y);y-=14}}
    function table(headers, rows, ratios){const total=W-2*margin, widths=ratios.map(r=>r*total), x=[margin];for(const w of widths)x.push(x[x.length-1]+w);
      function drawRow(cells,isHeader){const split=cells.map((v,i)=>wrapped(v,Math.max(20,widths[i]-12),8));const height=Math.max(22,Math.max(...split.map(a=>a.length))*11+9);need(height+2);let top=y;
        if(isHeader)commands.push(`0.90 0.95 0.91 rg ${margin} ${(top-height).toFixed(1)} ${total} ${height} re f`);
        for(let i=0;i<cells.length;i++){split[i].forEach((s,j)=>text(s,x[i]+5,top-13-j*11,8,isHeader));}
        line(margin,top,W-margin,top);line(margin,top-height,W-margin,top-height);for(const xx of x)line(xx,top,xx,top-height);y-=height;
      }
      drawRow(headers,true);for(const r of rows.length?rows:[headers.map((_,i)=>i===0?'Aucune donnee':'')])drawRow(r,false);y-=12;
    }
    const i=d.info, ev=events(), gs=ev.filter(e=>e.kind==='goal');
    const homeGoals=gs.filter(e=>(e.team===0&&e.goalType!=='OG')||(e.team===1&&e.goalType==='OG')).length;
    const awayGoals=gs.filter(e=>(e.team===1&&e.goalType!=='OG')||(e.team===0&&e.goalType==='OG')).length;
    text('FEUILLE DE MATCH',margin,y,18,true);y-=28;
    paragraph(`${i.home||'Domicile'} - ${i.away||'Visiteurs'}     Score : ${homeGoals} - ${awayGoals}`);
    paragraph(`Date : ${i.date||''}    Heure : ${i.time||''}    Championnat : ${i.league||''}    Lieu : ${i.venue||''}`);
    for(let t=0;t<2;t++){
      heading(t===0?'EQUIPE A DOMICILE':'EQUIPE VISITEUSE');
      table(['N°','Joueur','Statut','Temps de jeu'],roster(t).map(p=>[p.number,p.name,p.position<11?'Titulaire':'Reserve',played(p)+' min']),[0.09,0.53,0.18,0.20]);
    }
    heading('CHANGEMENTS');
    table(['Min','Equipe','Sortant','Entrant'],ev.filter(e=>e.kind==='sub').map(e=>[e.minute+"'",e.team===0?'Domicile':'Visiteurs',name(e.player),name(e.second)]),[0.08,0.18,0.37,0.37]);
    heading('BUTS MARQUES');
    table(['Min','Equipe','Buteur','Passe D','Type'],gs.map(e=>[e.minute+"'",e.team===0?'Domicile':'Visiteurs',name(e.player),e.team===1||e.goalType==='OG'?'':e.second?name(e.second):'-',e.goalType]),[0.07,0.15,0.30,0.30,0.18]);
    heading('CARTONS');
    table(['Min','Equipe','Joueur','Carte'],ev.filter(e=>e.kind==='yellow'||e.kind==='red').map(e=>[e.minute+"'",e.team===0?'Domicile':'Visiteurs',name(e.player),e.kind==='red'?'Rouge':'Jaune']),[0.09,0.18,0.53,0.20]);
    const excluded=d.players.filter(p=>ev.filter(e=>e.team===p.team&&e.player===p.id&&e.kind==='yellow').length>=2);
    if(excluded.length){heading('EXCLUSIONS - DEUX CARTONS JAUNES');for(const p of excluded)paragraph(`${name(p.id)} : exclusion apres deux avertissements`)}
    heading('REMARQUES');paragraph(i.notes||'Aucune');page();
    const objects=[null];const add=s=>{objects.push(s);return objects.length-1};
    const catalog=add(''), pagesId=add('');const font=add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');const fontBold=add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');const kids=[];
    for(const content of pages){const len=new TextEncoder().encode(content).length;const stream=add(`<< /Length ${len} >>\nstream\n${content}\nendstream`);const p=add(`<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 ${font} 0 R /F2 ${fontBold} 0 R >> >> /Contents ${stream} 0 R >>`);kids.push(`${p} 0 R`)}
    objects[catalog]=`<< /Type /Catalog /Pages ${pagesId} 0 R >>`;objects[pagesId]=`<< /Type /Pages /Kids [${kids.join(' ')}] /Count ${kids.length} >>`;
    let pdf='%PDF-1.4\n%PDF-Copilot\n';const offsets=[0];for(let id=1;id<objects.length;id++){offsets.push(new TextEncoder().encode(pdf).length);pdf+=`${id} 0 obj\n${objects[id]}\nendobj\n`}
    const xref=new TextEncoder().encode(pdf).length;pdf+=`xref\n0 ${objects.length}\n0000000000 65535 f \n`;for(let id=1;id<objects.length;id++)pdf+=`${String(offsets[id]).padStart(10,'0')} 00000 n \n`;pdf+=`trailer\n<< /Size ${objects.length} /Root ${catalog} 0 R >>\nstartxref\n${xref}\n%%EOF`;
    return new Blob([new TextEncoder().encode(pdf)],{type:'application/pdf'});
  }
  async function sharePDF(){
    try {
      const blob=createPDF();const file=new File([blob],`Feuille_de_match_${(d.info.date||'football').replace(/[^0-9-]/g,'')}.pdf`,{type:'application/pdf'});
      if(navigator.canShare && navigator.canShare({files:[file]}) && navigator.share){
        try{await navigator.share({files:[file],title:'Feuille de match'});return}catch(err){if(err.name==='AbortError')return;}
      }
      const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=file.name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
      alert('Le PDF a ete prepare. Ouvre-le depuis Fichiers ou Telechargements pour le partager.');
    } catch(e){console.error(e);alert('Impossible de generer le PDF : '+e.message)}
  }
  window.sharePDF=sharePDF;
  const button=document.querySelector('button[onclick="shareText()"]');if(button){button.textContent='📄 Partager la feuille en PDF';button.setAttribute('onclick','sharePDF()')}
})();

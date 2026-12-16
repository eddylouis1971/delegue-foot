/* Délégué Foot OCR V11 - test RBFA ciblé, sans remplacer OCR V9/V10.
   Charger en dernier. Analyse les 15 rangées physiques par équipe.
   Aucune importation automatique : correction et confirmation obligatoires. */
(()=>{'use strict';
const $=id=>document.getElementById(id);
const CDN='https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
const clean=s=>String(s||'').replace(/[▣□⚽♜♟€©®\[\]{}]/g,' ').replace(/\s+/g,' ').trim();
const esc=s=>String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function engine(){if(window.Tesseract)return Promise.resolve();return new Promise((ok,no)=>{const s=document.createElement('script');s.src=CDN;s.onload=ok;s.onerror=()=>no(Error('Moteur OCR inaccessible'));document.head.append(s)})}
function crop(img,x,y,w,h,scale=2){const c=document.createElement('canvas');c.width=Math.round(w*scale);c.height=Math.round(h*scale);const ctx=c.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(img,x,y,w,h,0,0,c.width,c.height);return c}
function words(result){return (result.data.words||[]).filter(w=>w.text?.trim()).map(w=>({t:clean(w.text),x:w.bbox?.x0||0,y:((w.bbox?.y0||0)+(w.bbox?.y1||0))/2})).filter(w=>w.t)}
function parseRow(ws,side){ws.sort((a,b)=>a.x-b.x);const nums=ws.filter(w=>/^\d{1,2}$/.test(w.t));if(!nums.length)return {number:'',name:'',warning:true};const n=side===0?nums[0]:nums[nums.length-1];let name=clean(ws.filter(w=>side===0?w.x>n.x:w.x<n.x).map(w=>w.t).join(' '));name=name.replace(/^(?:fel|sl)\s+/i,'').trim();if(/^[A-ZÀ-Ý][A-ZÀ-Ý][a-zà-ÿ]/.test(name))name=name[0]+' '+name.slice(1);return {number:n.t,name,warning:!name||/\.\.\.|…/.test(name)}}
function splitRows(ws,top,bottom,count,side){const out=[];const step=(bottom-top)/count;for(let k=0;k<count;k++){const cy=top+(k+.5)*step;const inRow=ws.filter(w=>Math.abs(w.y-cy)<step*.42);out.push(parseRow(inRow,side))}return out}
async function recognize(img,st){const W=img.naturalWidth,H=img.naturalHeight;
 // Header is read independently from the player tables.
 st.textContent='OCR V11 : lecture des noms des équipes et de l’heure…';
 const head=await Tesseract.recognize(crop(img,0,0,W,H*.13,2),'fra+eng');const hw=words(head);
 const leftHeader=hw.filter(w=>w.x<W*.85).map(w=>w.t).join(' ');
 const rightHeader=hw.filter(w=>w.x>W*1.15).map(w=>w.t).join(' ');
 const time=(head.data.text||'').match(/\b([01]?\d|2[0-3])\s*[:h.]\s*([0-5]\d)\b/);
 const names=[clean(leftHeader.replace(/\b\d{1,2}[:h.]\d{2}\b/g,'')),clean(rightHeader.replace(/\b\d{1,2}[:h.]\d{2}\b/g,''))];
 const all=[];
 for(let side=0;side<2;side++){
  st.textContent='OCR V11 : lecture '+(side?'visiteurs':'domicile')+'…';
  const x=side?W*.50:0, w=W*.50;
  // Independent OCR on each half; full player area includes keeper and substitutes.
  const top=H*.19,bottom=H*.985;
  const c=crop(img,x,top,w,bottom-top,2);
  const result=await Tesseract.recognize(c,'fra+eng');const ws=words(result);
  // RBFA layout: eleven rows above the "Remplaçants" band, four below.
  const sepCandidates=ws.filter(q=>/rempla[çc]ants?/i.test(q.t)).map(q=>q.y);
  const sep=sepCandidates.length?sepCandidates[0]:c.height*.765;
  const starters=splitRows(ws,c.height*.065,sep-c.height*.03,11,side);
  const subs=splitRows(ws,sep+c.height*.035,c.height*.985,4,side);
  all.push([...starters,...subs]);
 }
 return {all,names,time:time?`${time[1].padStart(2,'0')}:${time[2]}`:''};
}
function review(data){$('ocrV11Review')?.remove();const overlay=document.createElement('div');overlay.id='ocrV11Review';overlay.style.cssText='position:fixed;inset:0;z-index:99999;overflow:auto;background:#eff5f0;padding:16px;font:16px -apple-system,Arial;color:#173b2b';const box=document.createElement('div');box.style.cssText='max-width:900px;margin:auto';overlay.append(box);box.innerHTML='<h2>OCR V11 · Contrôle RBFA</h2><p>Les 30 positions sont fixes. Corrige les champs jaunes et vérifie chaque nom avant import.</p>';
 const fields={};for(const [key,label,val] of [['home','Équipe domicile',data.names[0]],['away','Équipe visiteuse',data.names[1]],['time','Heure',data.time],['date','Date',d.info.date],['league','Championnat',d.info.league]]){const l=document.createElement('label');l.textContent=label;const input=document.createElement('input');input.type=key==='time'?'time':key==='date'?'date':'text';input.value=val||d.info[key]||'';input.style.cssText='display:block;width:100%;padding:9px;margin:5px 0 12px';box.append(l,input);fields[key]=input}
 const grid=document.createElement('div');grid.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:10px';box.append(grid);const entries=[];
 for(let t=0;t<2;t++){const col=document.createElement('div');grid.append(col);const h=document.createElement('h3');h.textContent=t?'Visiteurs':'Domicile';col.append(h);data.all[t].forEach((p,pos)=>{const row=document.createElement('div');row.style.cssText='display:flex;gap:4px;align-items:center;padding:4px;margin:3px 0;border-radius:6px'+(p.warning||!p.number?';background:#fff1c7':'');const n=document.createElement('b');n.textContent=String(pos+1);n.style.width='22px';const num=document.createElement('input');num.value=p.number;num.placeholder='N°';num.style.cssText='width:45px;min-width:0';const name=document.createElement('input');name.value=p.name;name.placeholder='Nom à vérifier';name.style.cssText='width:100%;min-width:0';row.append(n,num,name);col.append(row);entries.push({t,pos,num,name})})}
 const status=document.createElement('p');box.append(status);const update=()=>status.textContent=entries.filter(x=>x.num.value.trim()&&x.name.value.trim()).length+'/30 positions complètes';entries.forEach(x=>{x.num.addEventListener('input',update);x.name.addEventListener('input',update)});update();
 const apply=document.createElement('button');apply.textContent='Importer les deux effectifs';const cancel=document.createElement('button');cancel.textContent='Annuler';for(const b of [apply,cancel])b.style.cssText='padding:12px;margin:10px 8px 25px 0;background:#087b54;color:white;border:0;border-radius:8px';cancel.onclick=()=>overlay.remove();apply.onclick=()=>{if(entries.some(x=>!x.num.value.trim()||!x.name.value.trim()))return alert('Complète les 30 positions.');if(d.events.length||d.clock?.period>0)return alert('Import impossible après le début du match.');if(!confirm('Remplacer les deux effectifs du match actuel ?'))return;d.players=entries.map(x=>({id:crypto.randomUUID(),team:x.t,position:x.pos,number:x.num.value.trim(),name:x.name.value.trim()}));for(const k of Object.keys(fields)){d.info[k]=fields[k].value.trim();if($(k))$(k).value=d.info[k]}d.validated=false;save();render();window.updateDelegueTeamNames?.();overlay.remove();alert('Effectifs importés. Vérifie et valide avant le match.')};box.append(apply,cancel);document.body.append(overlay)}
async function run(){const file=$('photo')?.files?.[0];if(!file)return alert('Sélectionne une capture RBFA.');const btn=$('ocrRun'),st=$('ocrStatus');btn.disabled=true;try{await engine();const img=new Image(),url=URL.createObjectURL(file);await new Promise((ok,no)=>{img.onload=ok;img.onerror=no;img.src=url});URL.revokeObjectURL(url);review(await recognize(img,st));st.textContent='OCR V11 terminé : vérification obligatoire.'}catch(e){console.error(e);alert('OCR V11 : '+e.message);st.textContent='Échec OCR V11'}finally{btn.disabled=false}}
function init(){const b=$('ocrRun');if(!b)return;b.textContent='📱 Tester une capture RBFA · OCR V11';b.addEventListener('click',e=>{e.stopImmediatePropagation();run()},{capture:true});const s=$('ocrStatus');if(s)s.textContent='OCR V11 expérimental : positions fixes, gardiens, réservistes, noms des équipes et heure.'}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();

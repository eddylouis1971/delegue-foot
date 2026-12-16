/* Délégué Foot OCR V12 - expérimental : bandes réelles RBFA.
   Charger en dernier, après OCR V11. N'altère ni les données ni les autres modules.
   OCR de chaque moitié sur les bandes détectées; confirmation obligatoire. */
(()=>{'use strict';
const $=id=>document.getElementById(id);
const clean=s=>String(s||'').replace(/[▣□⚽♜♟€©®\[\]{}]/g,' ').replace(/\s+/g,' ').trim();
const html=s=>String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function crop(img,x,y,w,h,scale=2){const c=document.createElement('canvas');c.width=Math.round(w*scale);c.height=Math.round(h*scale);const g=c.getContext('2d');g.fillStyle='white';g.fillRect(0,0,c.width,c.height);g.drawImage(img,x,y,w,h,0,0,c.width,c.height);return c}
function detectBands(img){
 const W=img.naturalWidth,H=img.naturalHeight,c=crop(img,0,0,W,H,1),g=c.getContext('2d');
 // Detect the actual "Remplaçants" separator from dark text in the central gutter.
 // Other player rows have an almost empty central gutter.
 const xs=[.46,.48,.50,.52,.54].map(v=>Math.floor(W*v));
 const ink=[];
 for(let y=0;y<H;y++){
   let dark=0;
   for(const x of xs){const p=g.getImageData(x,y,1,1).data;if((p[0]+p[1]+p[2])/3<170)dark++}
   ink.push(dark);
 }
 const clusters=[];let first=-1,last=-1;
 for(let y=Math.floor(H*.55);y<Math.floor(H*.90);y++){
   if(ink[y]>0){if(first<0)first=y;last=y}
   else if(first>=0&&y-last>H*.012){clusters.push({start:first,end:last});first=-1}
 }
 if(first>=0)clusters.push({start:first,end:last});
 const sep=clusters.filter(r=>r.end-r.start>H*.009).sort((a,b)=>(b.end-b.start)-(a.end-a.start))[0];
 if(!sep)return {bands:[],diagnostic:'séparateur Remplaçants non détecté'};
 // The separator itself occupies a horizontal bar; determine its full light-gray
 // extent from the middle of the screen (excluding the dark lettering).
 const gray=y=>{const p=g.getImageData(Math.floor(W*.50),y,1,1).data;return (p[0]+p[1]+p[2])/3<248};
 let sepStart=sep.start,sepEnd=sep.end;
 while(sepStart>H*.5&&gray(sepStart-1))sepStart--;
 while(sepEnd<H*.95&&gray(sepEnd+1))sepEnd++;
 // Infer the 11 starter bands and 4 substitute bands from the two detected
 // structural anchors, rather than treating OCR text gaps as missing players.
 const firstStart=H*.171;
 const starterStep=(sepStart-firstStart)/11;
 const reserveStep=(H-sepEnd)/4;
 if(starterStep<H*.03||reserveStep<H*.03||starterStep>H*.09||reserveStep>H*.09)
   return {bands:[],diagnostic:'géométrie des rangées incohérente'};
 const bands=[];
 for(let k=0;k<11;k++)bands.push({start:firstStart+k*starterStep,end:firstStart+(k+1)*starterStep});
 for(let k=0;k<4;k++)bands.push({start:sepEnd+k*reserveStep,end:sepEnd+(k+1)*reserveStep});
 return {bands,diagnostic:'15 bandes calibrées depuis le séparateur Remplaçants'};
}
function rowWords(data,side,width){const ws=(data.words||[]).filter(w=>w.text?.trim()).map(w=>({t:clean(w.text),x:w.bbox?.x0||0,x2:w.bbox?.x1||0})).sort((a,b)=>a.x-b.x);const nums=ws.filter(w=>/^\d{1,2}$/.test(w.t));if(!nums.length)return {number:'',name:'',uncertain:true};const num=side===0?nums[0]:nums[nums.length-1];let name=clean(ws.filter(w=>side===0?w.x>num.x2:w.x2<num.x).map(w=>w.t).join(' '));name=name.replace(/^(?:fel|sl)\s+/i,'');if(/^[A-ZÀ-Ý][A-ZÀ-Ý][a-zà-ÿ]/.test(name))name=name[0]+' '+name.slice(1);return {number:num.t,name,uncertain:!name||/…|\.\.\./.test(name)}}
async function analyze(img,status){const W=img.naturalWidth,H=img.naturalHeight,det=detectBands(img);if(det.bands.length!==15)throw Error('Détection des 15 lignes non fiable : '+det.diagnostic+'. Aucun import proposé.');
 status.textContent='OCR V12 : lecture de l’en-tête…';const head=await Tesseract.recognize(crop(img,0,0,W,H*.13,2),'fra+eng');const lines=(head.data.text||'').split(/\r?\n/).map(clean).filter(Boolean);const time=(head.data.text||'').match(/\b([01]?\d|2[0-3])\s*[:h.]\s*([0-5]\d)\b/);const teamLine=lines.filter(x=>!/compositions|classement|infos/i.test(x));const teams=['',''];if(teamLine.length) {const joined=teamLine.join(' ');const mid=joined.match(/(.+?)\s+\d{1,2}[:h.]\d{2}\s+(.+)/);if(mid){teams[0]=clean(mid[1]);teams[1]=clean(mid[2])}}
 const result=[[],[]];for(let k=0;k<15;k++){const band=det.bands[k],pad=Math.min(4,(band.end-band.start)*.07),y=band.start+pad,h=band.end-band.start-2*pad;for(let side=0;side<2;side++){status.textContent=`OCR V12 : ligne ${k+1}/15, ${side?'visiteurs':'domicile'}…`;const x=side?W*.50:0,w=W*.50;const o=await Tesseract.recognize(crop(img,x,y,w,h,2),'fra+eng');result[side].push(rowWords(o.data,side,w*2))}}
 return {players:result,teams,time:time?time[1].padStart(2,'0')+':'+time[2]:'',bands:det.bands};}
function review(r){$('ocrV12Review')?.remove();const overlay=document.createElement('div');overlay.id='ocrV12Review';overlay.style.cssText='position:fixed;inset:0;overflow:auto;z-index:99999;background:#eff5f0;padding:15px;color:#173b2b;font:15px -apple-system,Arial';const root=document.createElement('div');root.style.maxWidth='900px';root.style.margin='auto';overlay.append(root);const h=document.createElement('h2');h.textContent='OCR V12 · Contrôle RBFA';root.append(h);const p=document.createElement('p');p.textContent='15 bandes détectées. Vérifie les gardiens, les titulaires et les quatre réservistes avant import.';root.append(p);
 const fields={};for(const [key,label,value] of [['home','Équipe domicile',r.teams[0]],['away','Équipe visiteuse',r.teams[1]],['time','Heure',r.time],['date','Date',d.info.date],['league','Championnat',d.info.league]]){const l=document.createElement('label');l.textContent=label;const input=document.createElement('input');input.type=key==='time'?'time':key==='date'?'date':'text';input.value=value||d.info[key]||'';input.style.cssText='display:block;width:100%;padding:8px;margin:5px 0 10px';root.append(l,input);fields[key]=input}
 const grid=document.createElement('div');grid.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:10px';root.append(grid);const entries=[];for(let side=0;side<2;side++){const col=document.createElement('div');grid.append(col);const title=document.createElement('h3');title.textContent=side?'Visiteurs':'Domicile';col.append(title);r.players[side].forEach((player,pos)=>{const row=document.createElement('div');row.style.cssText='display:flex;align-items:center;gap:4px;padding:4px;margin:4px 0;border-radius:6px'+(player.uncertain?';background:#fff1c7':'');const index=document.createElement('b');index.textContent=String(pos+1);index.style.width='22px';const num=document.createElement('input');num.value=player.number;num.placeholder='N°';num.style.cssText='width:45px;min-width:0';const name=document.createElement('input');name.value=player.name;name.placeholder='Nom à corriger';name.style.cssText='width:100%;min-width:0';row.append(index,num,name);col.append(row);entries.push({side,pos,num,name})})}
 const count=document.createElement('p');root.append(count);const update=()=>count.textContent=entries.filter(x=>x.num.value.trim()&&x.name.value.trim()).length+'/30 positions complètes';entries.forEach(x=>{x.num.addEventListener('input',update);x.name.addEventListener('input',update)});update();const apply=document.createElement('button');apply.textContent='Importer les deux effectifs';const cancel=document.createElement('button');cancel.textContent='Annuler';for(const b of [apply,cancel])b.style.cssText='background:#087b54;color:white;border:0;padding:12px;border-radius:8px;margin:12px 6px 20px 0';cancel.onclick=()=>overlay.remove();apply.onclick=()=>{if(entries.some(x=>!x.num.value.trim()||!x.name.value.trim()))return alert('Complète les 30 positions avant import.');if(d.events.length||d.clock?.period>0)return alert('Import impossible après le début du match.');if(!confirm('Remplacer les deux effectifs du match actuel ?'))return;d.players=entries.map(x=>({id:crypto.randomUUID(),team:x.side,position:x.pos,number:x.num.value.trim(),name:x.name.value.trim()}));for(const k of Object.keys(fields)){d.info[k]=fields[k].value.trim();if($(k))$(k).value=d.info[k]}d.validated=false;save();render();window.updateDelegueTeamNames?.();overlay.remove();alert('Effectifs importés. Vérifie et valide avant le match.')};root.append(apply,cancel);document.body.append(overlay)}
async function run(){const file=$('photo')?.files?.[0];if(!file)return alert('Sélectionne une capture RBFA.');const btn=$('ocrRun'),status=$('ocrStatus');btn.disabled=true;try{if(!window.Tesseract){await new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';script.onload=resolve;script.onerror=()=>reject(Error('Moteur OCR indisponible'));document.head.append(script)})}const img=new Image(),url=URL.createObjectURL(file);await new Promise((ok,no)=>{img.onload=ok;img.onerror=no;img.src=url});URL.revokeObjectURL(url);review(await analyze(img,status));status.textContent='OCR V12 terminé : contrôle obligatoire.'}catch(e){console.error(e);status.textContent='OCR V12 : échec de détection';alert(e.message)}finally{btn.disabled=false}}
function init(){const b=$('ocrRun');if(!b)return;const nouveauBouton = b.cloneNode(true); b.parentNode.replaceChild(nouveauBouton, b); nouveauBouton.removeAttribute('onclick'); nouveauBouton.textContent = '📱 Tester la capture RBFA · OCR V12'; nouveauBouton.addEventListener('click', run);const status=$('ocrStatus');if(status)status.textContent='OCR V12 expérimental : détection des bandes réelles, sans décalage des positions.'}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();

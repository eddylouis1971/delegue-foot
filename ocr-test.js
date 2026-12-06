/* Délégué Foot OCR V9 - captures RBFA, séparation des titulaires et remplaçants par bandes physiques.
   Uniquement module OCR : app.js, cartons.js et pdf-share.js inchangés. */
(()=>{'use strict';
const $=id=>document.getElementById(id),URL_T='https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function engine(){if(window.Tesseract)return Promise.resolve();return new Promise((resolve,reject)=>{let s=document.createElement('script');s.src=URL_T;s.onload=resolve;s.onerror=()=>reject(Error('Moteur OCR inaccessible'));document.head.appendChild(s)})}
function clean(s){return String(s||'').replace(/[\[\]{}€£©®]/g,' ').replace(/[|¦]/g,' ').replace(/^(?:fel|f[eé]l)\s+/i,'').replace(/\s+/g,' ').replace(/\s*[.…]{2,}\s*$/,'').trim()}
function rows(words){let a=(words||[]).filter(w=>w.text?.trim()&&Number(w.confidence??w.conf??50)>12).map(w=>({t:w.text.trim(),x:w.bbox?.x0||0,x2:w.bbox?.x1||0,y:((w.bbox?.y0||0)+(w.bbox?.y1||0))/2,h:Math.max(8,(w.bbox?.y1||0)-(w.bbox?.y0||0))})).sort((x,y)=>x.y-y.y),out=[];for(let w of a){let r=out.find(r=>Math.abs(r.y-w.y)<Math.max(7,w.h*.6));if(!r){r={y:w.y,words:[]};out.push(r)}r.words.push(w);r.y=r.words.reduce((s,q)=>s+q.y,0)/r.words.length}return out.map(r=>(r.words.sort((a,b)=>a.x-b.x),{...r,text:r.words.map(w=>w.t).join(' ')})).sort((a,b)=>a.y-b.y)}
function crop(img,x,y,w,h,scale=2){let c=document.createElement('canvas');c.width=Math.round(w*scale);c.height=Math.round(h*scale);let ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(img,x,y,w,h,0,0,c.width,c.height);return c}
function parse(r,side){if(!r)return null;let words=r.words,nums=words.filter(w=>/^\d{1,2}$/.test(w.t));if(!nums.length)return null;let num=side===0?nums[0]:nums[nums.length-1];let raw=side===0?words.filter(w=>w.x>num.x2):words.filter(w=>w.x2<num.x);let name=clean(raw.map(w=>w.t).join(' '));name=name.replace(/^(?:fel|\[€\]|\[e\])\s*/i,'').replace(/\s*[-–—]+$/,'').trim();if(!/[A-Za-zÀ-ÿ]{2}/.test(name)||/^(remplaçants|compositions)$/i.test(name))return null;return {number:num.t,name,uncertain:/\.\.\.|…|\[|\]/.test(r.text)}}
function assign(list,top,bottom,n,side){
 // Calibrage global de la zone avec affectation monotone. Une ligne OCR ne peut
 // jamais déplacer une autre ligne déjà reconnue.
 const valid=list.filter(r=>r.y>=top&&r.y<=bottom).map(r=>({r,p:parse(r,side)})).filter(x=>x.p);
 const slots=Array(n).fill(null);if(!valid.length)return slots.map(()=>({number:'',name:'',uncertain:true}));
 const step=(bottom-top)/n;
 // Tester un léger décalage global pour compenser le cadrage RBFA.
 let best=null;
 for(let shift=-.45;shift<=.45;shift+=.05){
  const used=new Set(),matches=[];let cost=0;
  for(const v of valid){let k=Math.round((v.r.y-top)/step-.5-shift),dist=Math.abs(v.r.y-(top+(k+.5+shift)*step));
   if(k<0||k>=n||dist>step*.55||used.has(k)){cost+=step;continue}
   used.add(k);matches.push({k,p:v.p,dist});cost+=dist;
  }
  cost+=(n-used.size)*step*.1;
  if(!best||cost<best.cost)best={cost,matches};
 }
 for(const m of best.matches)slots[m.k]=m.p;
 return slots.map(p=>p||{number:'',name:'',uncertain:true});
}
function mergeEmpty(primary,secondary){return primary.map((p,i)=>p.number&&p.name?p:(secondary[i].number&&secondary[i].name?secondary[i]:p))}
function detectSeparator(rows,height){
 const marks=rows.filter(r=>/rempla[çc]ants?|substitut/i.test(r.text)&&r.y>height*.30&&r.y<height*.92);
 return marks.length?marks[0].y:null;
}
function label(text){let p=document.createElement('p');p.textContent=text;return p}
function review(two){$('ocrRBFAReview')?.remove();let overlay=document.createElement('div');overlay.id='ocrRBFAReview';overlay.style.cssText='position:fixed;inset:0;z-index:9999;overflow:auto;background:#eef5f0;padding:15px;font:15px -apple-system,Arial;color:#183a2c';let root=document.createElement('div');root.style.maxWidth='820px';root.style.margin='auto';overlay.append(root);let h=document.createElement('h2');h.textContent='OCR V9 · Vérification RBFA';root.append(h,label('Vérifie les 30 positions. Une case jaune signale une lecture absente ou incertaine.'));
let fields={};for(let [key,title] of [['home','Équipe domicile'],['away','Équipe visiteuse'],['date','Date'],['time','Heure'],['league','Championnat']]){let l=document.createElement('label');l.textContent=title;l.style.display='block';l.style.marginTop='8px';let x=document.createElement('input');x.type=key==='date'?'date':key==='time'?'time':'text';x.value=d.info[key]||'';x.style.cssText='width:100%;padding:9px;box-sizing:border-box';root.append(l,x);fields[key]=x}
let grid=document.createElement('div');grid.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:10px';root.append(grid);let inputs=[];for(let t=0;t<2;t++){let col=document.createElement('div');grid.append(col);let hh=document.createElement('h3');hh.textContent=t?'Visiteurs':'Domicile';col.append(hh);for(let i=0;i<15;i++){let p=two[t][i],r=document.createElement('div');r.style.cssText='display:flex;gap:3px;align-items:center;margin:4px 0;padding:3px;border-radius:5px'+(p.uncertain||!p.name?';background:#fff1c7':'');let pos=document.createElement('b');pos.textContent=String(i+1);pos.style.width='20px';let num=document.createElement('input');num.value=p.number;num.placeholder='N°';num.style.cssText='width:43px;min-width:0;padding:7px';let name=document.createElement('input');name.value=p.name;name.placeholder='Nom à corriger';name.style.cssText='width:100%;min-width:0;padding:7px';r.append(pos,num,name);col.append(r);inputs.push({t,i,num,name})}}
let status=label('');root.append(status);let update=()=>status.textContent=`${inputs.filter(x=>x.num.value.trim()&&x.name.value.trim()).length}/30 positions complètes. 1–11 titulaires, 12–15 réservistes.`;inputs.forEach(x=>{x.num.addEventListener('input',update);x.name.addEventListener('input',update)});update();let apply=document.createElement('button');apply.textContent='Importer les deux effectifs';let cancel=document.createElement('button');cancel.textContent='Annuler';for(let b of [apply,cancel])b.style.cssText='background:#087653;color:white;border:0;padding:12px;border-radius:8px;margin:10px 6px 20px 0';cancel.onclick=()=>overlay.remove();apply.onclick=()=>{if(inputs.some(x=>!x.num.value.trim()||!x.name.value.trim()))return alert('Complète les 30 positions avant import.');if(d.events.length||d.clock?.period>0)return alert('Import impossible après le démarrage du match.');if(!confirm('Remplacer les deux effectifs actuels ?'))return;d.players=inputs.map(x=>({id:crypto.randomUUID(),team:x.t,position:x.i,number:x.num.value.trim(),name:x.name.value.trim()}));for(let k of Object.keys(fields)){d.info[k]=fields[k].value.trim();if($(k))$(k).value=d.info[k]}d.validated=false;save();render();overlay.remove();alert('Effectifs importés. Vérifie puis valide avant de démarrer.')};root.append(apply,cancel);document.body.append(overlay)}
async function scan(){let f=$('photo')?.files?.[0];if(!f)return alert('Choisis une capture RBFA dans Photos.');let b=$('ocrRun'),st=$('ocrStatus');b.disabled=true;try{st.textContent='Chargement OCR…';await engine();let img=new Image(),u=URL.createObjectURL(f);await new Promise((ok,no)=>{img.onload=ok;img.onerror=no;img.src=u});URL.revokeObjectURL(u);let W=img.naturalWidth,H=img.naturalHeight,all=[];for(let side=0;side<2;side++){st.textContent=`OCR V9 : ${side?'visiteurs':'domicile'}…`;let c=crop(img,side?W*.5:W*.015,H*.215,W*.485,H*.745,2);let o=await Tesseract.recognize(c,'fra+eng');let rr=rows(o.data.words||[]);let sep=detectSeparator(rr,c.height);
 // En l'absence d'une séparation explicite, ne pas inventer de délimitation
 // certaine : utiliser une estimation et signaler le résultat pour correction.
 if(sep===null)sep=c.height*.70;
 let starters=assign(rr,c.height*.025,sep-6,11,side);
 let reserves=assign(rr,sep+6,c.height*.98,4,side);
 // Relecture indépendante de la bande remplaçants, sans toucher aux titulaires.
 if(reserves.some(p=>!p.number||!p.name)){
  st.textContent=`OCR V9 : seconde lecture des réservistes ${side?'visiteurs':'domicile'}…`;
  const y0=Math.max(0,sep+6),ch=Math.max(1,c.height*.98-y0);
  const sub=crop(c,0,y0,c.width,ch,2);
  const more=rows((await Tesseract.recognize(sub,'fra+eng')).data.words||[]);
  const retry=assign(more,0,sub.height,4,side);
  reserves=mergeEmpty(reserves,retry);
 }
 all.push([...starters,...reserves])}review(all);st.textContent='OCR V9 terminé : vérification obligatoire.'}catch(e){console.error(e);st.textContent='Échec OCR V9';alert('OCR impossible : '+e.message)}finally{b.disabled=false}}
function init(){let photo=$('photo');if(!photo)return;let b=$('ocrRun'),s=$('ocrStatus');if(!b){b=document.createElement('button');b.id='ocrRun';b.className='btn';b.type='button';photo.parentElement.append(b);s=document.createElement('p');s.id='ocrStatus';s.className='hint';photo.parentElement.append(s)}b.textContent='📱 Importer une capture RBFA · OCR V9';b.onclick=scan;s.textContent='OCR V9 : noms nettoyés, seconde lecture des réservistes, vérification obligatoire.'}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();

/* Délégué Foot - OCR expérimental v1
   À charger après app.js. Analyse locale dans le navigateur avec Tesseract.js.
   Une connexion est nécessaire au premier chargement du moteur et des données de langue. */
(() => {
  'use strict';
  const OCR_SCRIPT = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
  const $ = id => document.getElementById(id);
  let lastResult = null;

  function loadScript(src) {
    if (window.Tesseract) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const existing = document.querySelector(`script[src="${src}"]`);
      if (existing) { existing.addEventListener('load', resolve, {once:true}); existing.addEventListener('error', reject, {once:true}); return; }
      const s = document.createElement('script'); s.src = src; s.crossOrigin = 'anonymous';
      s.onload = resolve; s.onerror = () => reject(new Error('Impossible de charger le moteur OCR.'));
      document.head.appendChild(s);
    });
  }

  function normalize(s) { return String(s || '').replace(/[|]/g, 'I').replace(/\s+/g, ' ').trim(); }
  function validName(s) {
    const v = normalize(s).replace(/\b\d{1,2}[\/-]\d{1,2}[\/-]\d{2,4}\b/g, '').trim();
    return /[A-Za-zÀ-ÿ]{2}/.test(v) && !/^(date|heure|lieu|équipe|equipe|championnat|football|n°|nom|prénom|prenom)$/i.test(v) ? v : '';
  }
  function parseDate(text) {
    const m = text.match(/\b(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})\b/); if (!m) return null;
    return `${m[3]}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`;
  }
  function parseTime(text) {
    const m = text.match(/\b([01]?\d|2[0-3])\s*(?:h|:|\.)\s*([0-5]\d)\b/i); if (!m) return null;
    return `${m[1].padStart(2,'0')}:${m[2]}`;
  }

  function groupRows(words, imageWidth) {
    const useful = words.filter(w => normalize(w.text) && Number(w.confidence ?? w.conf) >= 20)
      .map(w => ({text:normalize(w.text), x:Number(w.bbox?.x0 ?? w.left ?? 0), y:Number(w.bbox?.y0 ?? w.top ?? 0),
                  x2:Number(w.bbox?.x1 ?? ((w.left||0)+(w.width||0))), y2:Number(w.bbox?.y1 ?? ((w.top||0)+(w.height||0)))}));
    useful.sort((a,b) => a.y-b.y || a.x-b.x);
    const rows=[];
    for (const w of useful) {
      const cy=(w.y+w.y2)/2, h=Math.max(8,w.y2-w.y); let row=rows.find(r => Math.abs(r.cy-cy) <= Math.max(8,h*.65));
      if (!row) { row={cy,words:[]}; rows.push(row); }
      row.words.push(w); row.cy=(row.cy*(row.words.length-1)+cy)/row.words.length;
    }
    return rows.map(r => {
      r.words.sort((a,b)=>a.x-b.x); const left=r.words[0]?.x||0, right=Math.max(...r.words.map(w=>w.x2));
      return {y:r.cy,left,right,side:(left+right)/2 < imageWidth/2 ? 0 : 1, words:r.words,
              text:r.words.map(w=>w.text).join(' ')};
    }).sort((a,b)=>a.y-b.y);
  }

  function rosterFromRows(rows, side, imageWidth) {
    const results=[]; const boundary=imageWidth/2;
    for (const row of rows) {
      const words=row.words.filter(w => side===0 ? w.x2 < boundary+20 : w.x > boundary-20);
      if (!words.length) continue;
      // Numéro: premier nombre de 1 à 99 dans la moitié concernée; le reste forme le nom.
      const numIndex=words.findIndex(w => /^\d{1,2}$/.test(w.text) && Number(w.text)>=0 && Number(w.text)<=99);
      if (numIndex<0) continue;
      const number=words[numIndex].text;
      const after=words.slice(numIndex+1).map(w=>w.text).join(' ');
      const name=validName(after);
      if (!name || /\b(19|20)\d{2}\b/.test(name.slice(0,4))) continue;
      if (results.some(p=>p.number===number && p.name===name)) continue;
      results.push({number,name}); if (results.length===15) break;
    }
    return results;
  }

  function extractTeams(text) {
    const lines=text.split(/\r?\n/).map(normalize).filter(Boolean);
    const versus=lines.find(l => /\s[-–]\s/.test(l) && !/\d\s[-–]\s\d/.test(l));
    if (!versus) return {home:null,away:null};
    const parts=versus.split(/\s[-–]\s/).map(normalize).filter(Boolean);
    return {home:parts[0]||null,away:parts[1]||null};
  }
  function extractCompetition(text) {
    const lines=text.split(/\r?\n/).map(normalize).filter(Boolean);
    return lines.find(l => /(?:prov\.?|championnat|football|division|série|serie)/i.test(l) && l.length<100) || null;
  }

  function showReview(result) {
    lastResult=result;
    let modal=$('ocrReview'); if (modal) modal.remove();
    modal=document.createElement('div'); modal.id='ocrReview';
    modal.style.cssText='position:fixed;inset:0;background:#eff5f0;z-index:9999;overflow:auto;padding:16px;font:16px -apple-system,Arial,sans-serif;color:#173b2b';
    const players=(arr,team)=>arr.map((p,i)=>`<div style="display:grid;grid-template-columns:42px 65px 1fr;gap:6px;margin:6px 0"><b>${i+1}</b><input data-team="${team}" data-i="${i}" data-f="number" value="${p.number.replace(/"/g,'&quot;')}"><input data-team="${team}" data-i="${i}" data-f="name" value="${p.name.replace(/"/g,'&quot;')}"></div>`).join('') || '<p>Aucun joueur reconnu.</p>';
    modal.innerHTML=`<div style="max-width:900px;margin:auto"><h2>Vérification OCR obligatoire</h2><p>Corrige chaque numéro et chaque nom. Les positions 1 à 11 seront titulaires; 12 à 15 réservistes.</p>
      <label>Date</label><input id="ocrDate" type="date" value="${result.date||''}"><label>Heure</label><input id="ocrTime" type="time" value="${result.time||''}">
      <label>Championnat</label><input id="ocrLeague" value="${(result.competition||'').replace(/"/g,'&quot;')}">
      <label>Équipe domicile</label><input id="ocrHome" value="${(result.home||'').replace(/"/g,'&quot;')}"><label>Équipe visiteuse</label><input id="ocrAway" value="${(result.away||'').replace(/"/g,'&quot;')}">
      <h3>Domicile (${result.left.length}/15 détectés)</h3>${players(result.left,0)}<h3>Visiteurs (${result.right.length}/15 détectés)</h3>${players(result.right,1)}
      <details><summary>Texte OCR brut</summary><pre style="white-space:pre-wrap;background:white;padding:10px">${result.text.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]))}</pre></details>
      <button id="ocrApply" style="padding:12px;background:#087b54;color:white;border:0;border-radius:8px;margin:12px 6px 12px 0">Importer pour correction finale</button>
      <button id="ocrCancel" style="padding:12px;border:0;border-radius:8px">Annuler</button></div>`;
    document.body.appendChild(modal);
    modal.querySelectorAll('input[data-team]').forEach(input=>input.oninput=()=>{const t=Number(input.dataset.team),idx=Number(input.dataset.i);(t?result.right:result.left)[idx][input.dataset.f]=input.value.trim();});
    $('ocrCancel').onclick=()=>modal.remove();
    $('ocrApply').onclick=()=>{
      const imported=[]; [result.left,result.right].forEach((list,team)=>list.slice(0,15).forEach((p,position)=>{if(p.name.trim()&&p.number.trim())imported.push({id:crypto.randomUUID(),team,number:p.number.trim(),name:p.name.trim(),position});}));
      if (!imported.length) return alert('Aucun joueur valide à importer.');
      if (!confirm('Remplacer les effectifs actuels par les joueurs reconnus et corrigés ?')) return;
      d.players=imported; d.events=[]; d.validated=false;
      d.info.date=$('ocrDate').value||d.info.date; d.info.time=$('ocrTime').value||d.info.time; d.info.league=$('ocrLeague').value.trim(); d.info.home=$('ocrHome').value.trim(); d.info.away=$('ocrAway').value.trim();
      ['date','time','league','home','away'].forEach(id=>{if($(id))$(id).value=d.info[id]||'';}); save(); modal.remove(); render(); alert('Import terminé. Vérifie encore les deux listes puis utilise « Valider les deux effectifs ».');
    };
  }

  async function runOCR() {
    const file=$('photo')?.files?.[0]; if (!file) return alert('Prends ou sélectionne d’abord une photo de la feuille officielle.');
    const button=$('ocrRun'), status=$('ocrStatus'); button.disabled=true; status.textContent='Chargement du moteur OCR…';
    try {
      await loadScript(OCR_SCRIPT); status.textContent='Reconnaissance en cours… 0 %';
      const result=await Tesseract.recognize(file,'fra+eng',{logger:m=>{if(m.status==='recognizing text')status.textContent=`Reconnaissance en cours… ${Math.round((m.progress||0)*100)} %`;}});
      const img=new Image(); const url=URL.createObjectURL(file); await new Promise((res,rej)=>{img.onload=res;img.onerror=rej;img.src=url;}); URL.revokeObjectURL(url);
      const text=result.data.text||''; const rows=groupRows(result.data.words||[],img.naturalWidth||img.width); const teams=extractTeams(text);
      showReview({text,rows,left:rosterFromRows(rows,0,img.naturalWidth||img.width),right:rosterFromRows(rows,1,img.naturalWidth||img.width),date:parseDate(text),time:parseTime(text),competition:extractCompetition(text),...teams});
      status.textContent='Analyse terminée. Vérification obligatoire.';
    } catch (e) { console.error(e); status.textContent='Échec de la reconnaissance.'; alert('OCR impossible : '+e.message); }
    finally { button.disabled=false; }
  }

  function installUI() {
    const photo=$('photo'); if (!photo || $('ocrRun')) return;
    const button=document.createElement('button'); button.id='ocrRun'; button.className='btn'; button.type='button'; button.textContent='🔎 Tester la reconnaissance OCR'; button.onclick=runOCR;
    const status=document.createElement('p'); status.id='ocrStatus'; status.className='hint'; status.textContent='Version expérimentale : connexion Internet nécessaire pour charger le moteur OCR.';
    const preview=$('preview'); (preview?.parentElement||photo.parentElement).append(button,status);
  }
  if (document.readyState==='loading') document.addEventListener('DOMContentLoaded',installUI); else installUI();
})();

/* Délégué Foot OCR V12.3 - correctif expérimental non destructif.
   Charger après V12.2. Ne modifie ni les rangées ni les numéros existants.
   Corrige les artefacts et retente uniquement la première ligne domicile vide. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const trim = s => String(s || '').replace(/\s+/g, ' ').trim();
  function team(s) {
    s = trim(s).replace(/^(?:go|g0)\s+(?=[A-ZÀ-Ý])/i, '');
    s = s.replace(/\s+(?:Compositions|Classement|Infos)(?:\s+.*)?$/i, '');
    s = s.replace(/\s+(?:\d{1,3}%|C\d+|is|0)(?:\s+.*)?$/i, '');
    return trim(s);
  }
  function player(s) {
    s = trim(s).replace(/[▣□⚽♜♟€©®\[\]{}]/g, ' ');
    s = s.replace(/^(?:el|gl)\s+/i, '').replace(/\s+(?:el|gl|fa)$/i, '');
    s = s.replace(/\s*[([]\s*$/, '').replace(/^=\s*/, '');
    // Initiale isolée par une erreur OCR: 1Mbiye -> I Mbiye uniquement
    // si la suite commence par une majuscule et une minuscule.
    s = s.replace(/^1(?=[A-ZÀ-Ý][a-zà-ÿ])/, 'I ');
    if (/^[A-ZÀ-Ý][A-ZÀ-Ý][a-zà-ÿ]/.test(s)) s = s[0] + ' ' + s.slice(1);
    return trim(s);
  }
  let pending = false;
  async function retryKeeper(review, inputs) {
    const number = inputs[5], name = inputs[6];
    if (number.value.trim() || name.value.trim()) return;
    const file = $('photo')?.files?.[0];
    if (!file || !window.Tesseract) return;
    const url = URL.createObjectURL(file);
    try {
      const image = new Image();
      await new Promise((ok, fail) => { image.onload = ok; image.onerror = fail; image.src = url; });
      // First player row starts below the last Compositions bar. Determine it
      // from a small OCR pass on the left part of the screenshot.
      const w = image.naturalWidth, h = image.naturalHeight;
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(w * .5); canvas.height = h;
      canvas.getContext('2d').drawImage(image, 0, 0, w * .5, h, 0, 0, canvas.width, canvas.height);
      const res = await Tesseract.recognize(canvas, 'fra+eng');
      const words = (res.data.words || []).filter(x => x.bbox && x.text?.trim());
      const headings = words.filter(x => /Compositions?/i.test(x.text) && x.bbox.y0 > h * .1);
      if (!headings.length) return;
      const start = Math.max(...headings.map(x => x.bbox.y1));
      const candidates = words.filter(x => x.bbox.y0 > start + 4 && x.bbox.y0 < start + h * .07);
      const num = candidates.find(x => /^\d{1,2}$/.test(x.text.trim()) && x.bbox.x0 < w * .12);
      if (!num) return;
      const nm = candidates.filter(x => x.bbox.x0 > num.bbox.x1 && x.bbox.x0 < w * .43)
        .sort((a,b) => a.bbox.x0 - b.bbox.x0).map(x => x.text).join(' ');
      const cleaned = player(nm);
      if (!cleaned) return;
      // Never silently overwrite a user's correction.
      if (!number.value.trim() && !name.value.trim() && review.isConnected) {
        number.value = num.text.trim(); name.value = cleaned;
        number.dispatchEvent(new Event('input', { bubbles:true }));
        name.dispatchEvent(new Event('input', { bubbles:true }));
        const note = review.querySelector('[data-v123-note]');
        if (note) note.textContent += ' Gardien domicile relu : vérification manuelle obligatoire.';
      }
    } catch (err) { console.warn('V12.3 : seconde lecture du gardien impossible', err); }
    finally { URL.revokeObjectURL(url); }
  }
  function apply(review) {
    if (review.dataset.v123Applied) return;
    const inputs = [...review.querySelectorAll('input')];
    if (inputs.length < 65) return;
    review.dataset.v123Applied = 'yes';
    const h = review.querySelector('h2');
    if (h) h.textContent = 'OCR V12.3 · Contrôle RBFA';
    let changed = 0;
    for (let i=0;i<2;i++) { const next=team(inputs[i].value); if(next!==inputs[i].value){inputs[i].value=next;changed++;} }
    for (let i=0;i<30;i++) {
      const f=inputs[6+2*i], next=player(f.value);
      if(next!==f.value){f.value=next;f.dispatchEvent(new Event('input',{bubbles:true}));changed++;}
    }
    const note=document.createElement('p');note.dataset.v123Note='1';
    note.style.cssText='padding:9px;border-radius:8px;background:#e4f1e8;color:#12513c';
    note.textContent=`V12.3 : ${changed} champ(s) nettoyé(s). Les noms des clubs et les 30 joueurs doivent être vérifiés sur RBFA.`;
    if(h)h.insertAdjacentElement('afterend',note);
    retryKeeper(review,inputs);
  }
  function scan() { const r=$('ocrV122Review'); if(r) apply(r); }
  function init() {
    const observer=new MutationObserver(() => { if(pending)return;pending=true;queueMicrotask(()=>{pending=false;scan();}); });
    observer.observe(document.body,{childList:true,subtree:true});scan();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();

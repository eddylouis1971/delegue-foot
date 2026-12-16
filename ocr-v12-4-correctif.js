/* Délégué Foot OCR V12.4 - correctif expérimental en-tête et gardien.
   Charger après OCR V12.3. Ne change ni les numéros, ni les positions,
   ni la logique de reconnaissance V12.2. Aucune donnée sauvegardée ici. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const compact = value => String(value || '').replace(/\s+/g, ' ').trim();
  function cleanKeeper(value) {
    let s = compact(value).replace(/[▣□⚽♜♟€©®\[\]{}]/g, ' ');
    // Retirer uniquement les artefacts constatés après l'initiale et le nom.
    s = s.replace(/\s+(?:gl|el)(?:\s+(?:Compositions?|Com|Composition))?\s*$/i, '');
    s = s.replace(/\s+Compositions?\s*$/i, '');
    return compact(s);
  }
  function cleanClub(value) {
    let s = compact(value);
    s = s.replace(/^(?:go|g0)\s+(?=[A-ZÀ-Ý])/i, '');
    s = s.replace(/\s+(?:Compositions?|Classement|Infos)(?:\s+.*)?$/i, '');
    s = s.replace(/\s+(?:\d{1,3}%|C\d+|is|0)\s*$/i, '');
    return compact(s);
  }
  async function retryHomeClub(review, field) {
    if (field.value.trim() && field.value.trim() !== '-') return;
    const file = $('photo')?.files?.[0];
    if (!file || !window.Tesseract) return;
    const url = URL.createObjectURL(file);
    try {
      const image = new Image();
      await new Promise((resolve, reject) => {
        image.onload = resolve; image.onerror = reject; image.src = url;
      });
      // Zone gauche supérieure uniquement. La barre d'état du téléphone
      // et les tableaux de joueurs sont exclus de la recherche.
      const w = image.naturalWidth, h = image.naturalHeight;
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(w * 0.43 * 2);
      canvas.height = Math.round(h * 0.23 * 2);
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(image, 0, h * 0.045, w * 0.43, h * 0.23,
        0, 0, canvas.width, canvas.height);
      const ocr = await Tesseract.recognize(canvas, 'fra+eng');
      const lines = String(ocr.data.text || '').split(/\r?\n/)
        .map(cleanClub).filter(Boolean)
        .filter(s => !/^(?:Compositions?|Infos|Classement|FFA|\d{1,2}[:h]\d{2}|-)$/i.test(s));
      // N'accepter qu'un nom de club explicitement identifiable par sa
      // forme R.U.S. / U.S. / J.S. ; ne jamais fabriquer un club absent.
      const candidate = lines.find(s => /\b(?:R\.?U\.?S\.?|U\.?S\.?|J\.?S\.?)\s+\S/i.test(s));
      if (candidate && review.isConnected && field.value.trim() === '-') {
        field.value = candidate;
        const note = review.querySelector('[data-v124-note]');
        if (note) note.textContent += ' Club domicile relu : vérification manuelle obligatoire.';
      }
    } catch (err) {
      console.warn('V12.4 : seconde lecture du club impossible', err);
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  function apply(review) {
    if (review.dataset.v124Applied === 'yes') return;
    const fields = [...review.querySelectorAll('input')];
    if (fields.length < 65) return;
    review.dataset.v124Applied = 'yes';
    const heading = review.querySelector('h2');
    if (heading) heading.textContent = 'OCR V12.4 · Contrôle RBFA';
    let changed = 0;
    for (const i of [0, 1]) {
      const next = cleanClub(fields[i].value);
      if (next !== fields[i].value) { fields[i].value = next; changed++; }
    }
    // Les cinq premiers champs sont les informations du match.
    // La première paire numéro/nom est aux indices 5 et 6.
    const keeperName = fields[6];
    const next = cleanKeeper(keeperName.value);
    if (next !== keeperName.value) {
      keeperName.value = next;
      keeperName.dispatchEvent(new Event('input', { bubbles: true }));
      changed++;
    }
    const note = document.createElement('p');
    note.dataset.v124Note = '1';
    note.style.cssText = 'padding:9px;border-radius:8px;background:#e4f1e8;color:#12513c';
    note.textContent = `V12.4 : ${changed} champ(s) nettoyé(s). Vérifie le nom des deux clubs et les 30 joueurs avant import.`;
    if (heading) heading.insertAdjacentElement('afterend', note);
    retryHomeClub(review, fields[0]);
  }
  let scheduled = false;
  function init() {
    const observer = new MutationObserver(() => {
      if (scheduled) return;
      scheduled = true;
      queueMicrotask(() => {
        scheduled = false;
        const review = $('ocrV122Review');
        if (review) apply(review);
      });
    });
    observer.observe(document.body, { childList: true, subtree: true });
    const review = $('ocrV122Review');
    if (review) apply(review);
  }
  if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();

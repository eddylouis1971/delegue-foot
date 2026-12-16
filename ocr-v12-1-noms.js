/* Délégué Foot - OCR V12.1 : nettoyage prudent des noms RBFA.
   Charger APRES ocr-v12-rbfa.js. Ne modifie ni la détection des bandes,
   ni les numéros, ni les positions. Traitement unique avant correction manuelle. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const cleanSpace = s => String(s || '').replace(/\s+/g, ' ').trim();
  function cleanTeam(s) {
    s = cleanSpace(s);
    // Artefacts observés sur la capture RBFA de référence.
    s = s.replace(/^(?:go|g0)\s+(?=[A-ZÀ-Ý])/i, '');
    s = s.replace(/\s+(?:\d{1,3}%\s*)?(?:C\d+\s*)?(?:De\s*){1,3}$/i, '');
    s = s.replace(/\s+(?:Compositions|Classement|Infos)(?:\s+.*)?$/i, '');
    return cleanSpace(s);
  }
  function cleanPlayer(s, position) {
    s = cleanSpace(s).replace(/[▣□⚽♜♟€©®\[\]{}]/g, ' ');
    // Pictogrammes gardien/capitaine souvent reconnus comme « el » ou « gl ».
    // On les enlève seulement en bord de chaîne, pas à l'intérieur d'un nom.
    if (position === 0) s = s.replace(/^(?:el|gl)\s+/i, '').replace(/\s+(?:el|gl)$/i, '');
    s = s.replace(/\s+(?:\[C\]|\[GK\])$/i, '');
    s = cleanSpace(s);
    // Initiale collée au patronyme, uniquement si les deux premières lettres
    // sont des majuscules suivies d'une minuscule.
    if (/^[A-ZÀ-Ý][A-ZÀ-Ý][a-zà-ÿ]/.test(s)) s = s[0] + ' ' + s.slice(1);
    return s;
  }
  function apply(review) {
    if (review.dataset.v121Cleaned === 'yes') return;
    review.dataset.v121Cleaned = 'yes';
    const heading = review.querySelector('h2');
    if (heading) heading.textContent = 'OCR V12.1 · Contrôle RBFA';
    const inputs = [...review.querySelectorAll('input')];
    // 5 champs d'en-tête, puis 30 couples numéro/nom.
    if (inputs.length < 65) return;
    let changed = 0;
    for (let i = 0; i < 2; i++) {
      const next = cleanTeam(inputs[i].value);
      if (next !== inputs[i].value) { inputs[i].value = next; changed++; }
    }
    for (let i = 0; i < 30; i++) {
      const field = inputs[5 + 2 * i + 1];
      const next = cleanPlayer(field.value, i % 15);
      if (next !== field.value) {
        field.value = next;
        field.dispatchEvent(new Event('input', { bubbles: true }));
        changed++;
      }
    }
    const note = document.createElement('p');
    note.style.cssText = 'padding:9px;border-radius:8px;background:#e4f1e8;color:#12513c';
    note.textContent = `V12.1 : ${changed} champ(s) nettoyé(s). Vérifie tous les noms et les 30 positions avant importation.`;
    if (heading) heading.insertAdjacentElement('afterend', note);
  }
  function updateButton() {
    const button = $('ocrRun');
    if (button && !button.textContent.includes('V12.1'))
      button.textContent = '📱 Tester la capture RBFA · OCR V12.1';
  }
  function refresh() {
    const review = $('ocrV12Review');
    if (review) apply(review);
  }
  function init() {
    updateButton();
    const observer = new MutationObserver(refresh);
    observer.observe(document.body, { childList: true, subtree: true });
    refresh();
  }
  if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();

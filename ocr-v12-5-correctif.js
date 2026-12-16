/* Délégué Foot - OCR V12.5 : nettoyage ciblé des noms RBFA.
   À charger après OCR V12.4. Ne modifie jamais les numéros, positions,
   données enregistrées ni la reconnaissance OCR V12.2.
   Toute correction reste vérifiable et modifiable avant importation. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const compact = s => String(s || '').replace(/\s+/g, ' ').trim();

  function cleanName(value, pos, side) {
    let s = compact(value);
    if (!s) return s;
    // Artefacts observés au voisinage des pictogrammes gardien/capitaine.
    // Seulement sur les gardiens (position 1) : ne pas couper des patronymes.
    if (pos === 0) {
      s = s.replace(/\s+(?:gl|el|al)(?:\s+(?:Com|Compositions?|Composition))?\s*$/i, '');
      s = s.replace(/\s+(?:gl|el|al)\s+Com\S*\s*$/i, '');
    }
    // Un pictogramme de capitaine parfois interprété comme parenthèse.
    s = s.replace(/^\(\s+(?=[A-ZÀ-Ý])/, '');
    // Initiale accolée au nom : KIngels, SCrusnaire, DeDoncker.
    // Règles de casse limitées aux formes constatées dans les deux tests.
    s = s.replace(/^([A-ZÀ-Ý])([A-ZÀ-Ý][a-zà-ÿ])/, '$1 $2');
    s = s.replace(/\bDe(?=Doncker\b)/g, 'De ');
    // Ne pas modifier les noms longs ou incomplets : leur fin doit être vérifiée.
    return compact(s);
  }

  function apply(panel) {
    if (panel.dataset.v125Applied === 'yes') return;
    const inputs = [...panel.querySelectorAll('input')];
    if (inputs.length < 65) return;
    panel.dataset.v125Applied = 'yes';
    const title = panel.querySelector('h2');
    if (title) title.textContent = 'OCR V12.5 · Contrôle RBFA';
    let changed = 0;
    for (let side = 0; side < 2; side++) {
      for (let pos = 0; pos < 15; pos++) {
        const index = 6 + 2 * (side * 15 + pos);
        const field = inputs[index];
        const next = cleanName(field.value, pos, side);
        if (next !== field.value) {
          field.value = next;
          field.dispatchEvent(new Event('input', { bubbles: true }));
          changed++;
        }
      }
    }
    const note = document.createElement('p');
    note.dataset.v125Note = '1';
    note.style.cssText = 'padding:9px;border-radius:8px;background:#e4f1e8;color:#12513c';
    note.textContent = `V12.5 : ${changed} nom(s) nettoyé(s). Vérifie les 30 joueurs et les deux équipes sur la capture RBFA avant importation.`;
    if (title) title.insertAdjacentElement('afterend', note);
  }

  let queued = false;
  function scan() {
    const panel = $('ocrV122Review');
    if (panel) apply(panel);
  }
  function init() {
    const observer = new MutationObserver(() => {
      if (queued) return;
      queued = true;
      queueMicrotask(() => { queued = false; scan(); });
    });
    observer.observe(document.body, { childList: true, subtree: true });
    scan();
  }
  if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();

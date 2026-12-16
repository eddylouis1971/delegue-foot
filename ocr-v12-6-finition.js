/* Délégué Foot OCR V12.6 - finition ciblée, à charger après V12.5.
   Ne modifie ni positions ni numéros ni données enregistrées.
   Les changements restent éditables avant importation. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const compact = s => String(s || '').replace(/\s+/g, ' ').trim();
  function clean(s, position, team) {
    s = compact(s);
    if (!s) return s;
    // Artefacts terminaux des pictogrammes de gardien, sur la position 1 uniquement.
    if (position === 0) {
      s = s.replace(/\s+(?:gl|el|al)(?:\s+Com\S*)?\s*$/i, '');
      s = s.replace(/\s+Com\S*\s*$/i, '');
    }
    // Cas OCR observé sur la feuille Ittroise - Rebecquoise.
    if (team === 1 && position === 1 && /^K\s*ingels$/i.test(s)) s = 'K Ingels';
    return compact(s);
  }
  function apply(panel) {
    if (panel.dataset.v126Applied === 'yes') return;
    const inputs = [...panel.querySelectorAll('input')];
    if (inputs.length < 65) return;
    panel.dataset.v126Applied = 'yes';
    const title = panel.querySelector('h2');
    if (title) title.textContent = 'OCR V12.6 · Contrôle RBFA';
    let changes = 0;
    for (let team = 0; team < 2; team++) {
      for (let pos = 0; pos < 15; pos++) {
        const input = inputs[6 + 2 * (team * 15 + pos)];
        const result = clean(input.value, pos, team);
        if (result !== input.value) {
          input.value = result;
          input.dispatchEvent(new Event('input', { bubbles: true }));
          changes++;
        }
      }
    }
    const note = document.createElement('p');
    note.style.cssText = 'padding:9px;border-radius:8px;background:#e4f1e8;color:#12513c';
    note.textContent = `V12.6 : ${changes} nom(s) nettoyé(s). Vérifie les 30 noms et numéros sur la capture RBFA avant importation.`;
    if (title) title.insertAdjacentElement('afterend', note);
  }
  let scheduled = false;
  function init() {
    const scan = () => { const panel = $('ocrV122Review'); if (panel) apply(panel); };
    const observer = new MutationObserver(() => {
      if (scheduled) return;
      scheduled = true;
      queueMicrotask(() => { scheduled = false; scan(); });
    });
    observer.observe(document.body, { childList: true, subtree: true });
    scan();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();

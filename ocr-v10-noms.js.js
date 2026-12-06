/* Délégué Foot OCR V10 - correctif ciblé (révision 2)
   À charger après ocr-test.js. Ne modifie ni les numéros ni les positions V9. */
(() => {
  'use strict';
  const BUTTON_LABEL = '📱 Importer une capture RBFA · OCR V10';
  const STATUS_LABEL = 'OCR V10 : initiales séparées, pictogrammes filtrés, positions V9 conservées.';
  const IGNORE = /[\[\]{}€£©®▣□⚽♜♟]/g;
  function cleanName(value) {
    let s = String(value || '').replace(IGNORE, ' ').replace(/\b(?:GK|C\/GK)\b/gi, ' ')
      .replace(/\s+(?:gl|fel)\s*$/i, '').replace(/\s*[.…]{2,}\s*$/, '')
      .replace(/\s+/g, ' ').trim();
    // RBFA : initiale du prénom suivie d'un patronyme avec majuscule.
    // Ne jamais scinder une suite arbitraire de lettres minuscules.
    if (/^[A-ZÀ-Ý][A-ZÀ-Ý][a-zà-ÿ]/.test(s)) s = s[0] + ' ' + s.slice(1);
    return s;
  }
  function updateButton() {
    const button = document.getElementById('ocrRun');
    if (button && button.textContent !== BUTTON_LABEL) button.textContent = BUTTON_LABEL;
    const status = document.getElementById('ocrStatus');
    if (status && status.textContent.startsWith('OCR V9 :')) status.textContent = STATUS_LABEL;
  }
  function updateReview(root) {
    if (root.dataset.v10Cleaned === 'yes') return;
    // Un seul traitement à la création de l'écran de contrôle : les corrections
    // faites ensuite par l'utilisateur ne doivent jamais être écrasées.
    root.dataset.v10Cleaned = 'yes';
    const title = root.querySelector('h2');
    if (title) title.textContent = 'OCR V10 · Vérification RBFA';
    const fields = [...root.querySelectorAll('input')];
    // 5 champs match (domicile, visiteurs, date, heure, championnat), puis
    // 30 paires numéro/nom. Ne toucher qu'aux champs nom.
    let changed = 0;
    for (let i = 6; i < fields.length; i += 2) {
      const input = fields[i];
      if (!input || input.type !== 'text') continue;
      const cleaned = cleanName(input.value);
      if (cleaned !== input.value) {
        input.value = cleaned;
        input.dispatchEvent(new Event('input', { bubbles: true }));
        changed++;
      }
    }
    const message = document.createElement('p');
    message.style.cssText = 'padding:9px;border-radius:8px;background:#e4f1e8;color:#12513c';
    message.textContent = `OCR V10 : ${changed} nom(s) nettoyé(s). Vérifie les noms tronqués et les pictogrammes sur la capture RBFA.`;
    if (title) title.insertAdjacentElement('afterend', message);
  }
  function refresh() {
    updateButton();
    const review = document.getElementById('ocrRBFAReview');
    if (review) updateReview(review);
  }
  // Les boutons sont créés dynamiquement par OCR V9. Le MutationObserver
  // couvre ce cas, sans boucle infinie grâce aux contrôles ci-dessus.
  const observer = new MutationObserver(refresh);
  function init() {
    observer.observe(document.documentElement, { childList: true, subtree: true });
    refresh();
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else init();
})();

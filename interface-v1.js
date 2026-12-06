/* Délégué Foot 1.0 - nettoyage des libellés d'interface.
   Charger en dernier. Aucun changement des données, des événements ou du PDF. */
(() => {
  'use strict';
  function init() {
    const header = document.querySelector('header small');
    if (header) header.textContent = 'Délégué Foot · Version 1.0';

    const section = document.getElementById('roster');
    if (section) {
      const title = [...section.querySelectorAll('h2')].find(h => h.textContent.trim() === 'Feuille officielle');
      if (title) title.textContent = 'Importer les compositions RBFA';
      const label = section.querySelector('label');
      if (label && label.textContent.trim() === 'Photo de référence') label.textContent = 'Capture d’écran RBFA';
      const hints = [...section.querySelectorAll('p.hint')];
      const old = hints.find(p => p.textContent.includes('La lecture OCR automatique n\'est pas encore intégrée'));
      if (old) old.textContent = 'Sélectionne une capture RBFA depuis Photos, lance la reconnaissance OCR, puis vérifie les 30 joueurs avant de les importer. Ne publie pas les captures sur GitHub.';
    }

    // Le titre de l'onglet et les noms des boutons métiers restent inchangés.
    document.title = 'Délégué Foot 1.0';
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();

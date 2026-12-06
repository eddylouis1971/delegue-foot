/* Délégué Foot - contrôle des mises à jour v1
   Charger en dernier. Aucune suppression de données et aucun rechargement automatique.
   Le Service Worker existant reste responsable du mode hors ligne. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  let available = false;
  let registration = null;
  function setMessage(message) { const el = $('updateStatus'); if (el) el.textContent = message; }
  function setAvailable() {
    available = true;
    const b = $('applyUpdate');
    if (b) { b.disabled = false; b.textContent = '🔄 Actualiser l’application'; }
    setMessage('Une mise à jour a été détectée. Termine d’abord toute saisie en cours, puis actualise.');
  }
  async function check() {
    if (!('serviceWorker' in navigator)) return setMessage('Mises à jour automatiques non disponibles dans ce navigateur.');
    if (!navigator.onLine) return setMessage('Hors ligne : la vérification sera possible au retour d’Internet.');
    try {
      registration = await navigator.serviceWorker.getRegistration();
      if (!registration) return setMessage('Service Worker non installé. Actualise la page lorsque tu es connecté.');
      setMessage('Vérification de la dernière version…');
      await registration.update();
      if (registration.waiting) setAvailable();
      else if (!available) setMessage('Vérification terminée. Aucune mise à jour prête à appliquer.');
    } catch (err) { console.warn(err); setMessage('Vérification impossible. Réessaie avec Internet.'); }
  }
  function init() {
    if ($('updatePanel')) return;
    const box = document.createElement('div'); box.id = 'updatePanel'; box.className = 'box no-print';
    const heading = document.createElement('h2'); heading.textContent = 'Mises à jour de Délégué Foot';
    const checkButton = document.createElement('button'); checkButton.className = 'btn alt';
    checkButton.type = 'button'; checkButton.textContent = 'Vérifier les mises à jour'; checkButton.addEventListener('click', check);
    const applyButton = document.createElement('button'); applyButton.id = 'applyUpdate'; applyButton.className = 'btn';
    applyButton.type = 'button'; applyButton.disabled = true; applyButton.textContent = 'Aucune mise à jour détectée';
    applyButton.addEventListener('click', () => {
      if (!available) return;
      if (!confirm('Actualiser maintenant ? Assure-toi que les dernières modifications du match sont enregistrées.')) return;
      location.reload();
    });
    const status = document.createElement('p'); status.id = 'updateStatus'; status.className = 'hint';
    status.textContent = 'Vérification au démarrage et sur demande. Pas de rechargement automatique.';
    box.append(heading, checkButton, applyButton, status);
    const summary = $('summary'); if (summary) summary.append(box);
    else document.querySelector('main')?.append(box);
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('controllerchange', setAvailable);
      navigator.serviceWorker.ready.then(reg => {
        registration = reg;
        reg.addEventListener('updatefound', () => {
          const worker = reg.installing;
          if (worker) worker.addEventListener('statechange', () => {
            if (worker.state === 'installed' && navigator.serviceWorker.controller) setAvailable();
          });
        });
      }).catch(() => {});
    }
    window.addEventListener('online', check);
    check();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();

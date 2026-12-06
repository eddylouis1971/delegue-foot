/* Délégué Foot - sauvegarde automatique de sécurité v1
   Charger après app.js et historique-matchs.js.
   Copies locales tournantes : 10 dernières versions, sans écraser le match actif.
   Les sauvegardes locales ne remplacent PAS l'export JSON vers Fichiers. */
(() => {
  'use strict';
  const KEY = 'deleguefoot-sauvegardes-auto-v1';
  const MAX = 10;
  const $ = id => document.getElementById(id);
  const originalSave = window.save;
  if (typeof originalSave !== 'function') {
    console.warn('Sauvegarde auto : fonction save introuvable.');
    return;
  }
  function getCopies() {
    try { const a = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(a) ? a : []; }
    catch { return []; }
  }
  function snapshot() {
    if (typeof d === 'undefined' || !d.info || !Array.isArray(d.players) || !Array.isArray(d.events)) return;
    // Ne pas sauvegarder une feuille totalement vide.
    if (!d.players.length && !d.events.length) return;
    try {
      const match = JSON.parse(JSON.stringify(d));
      const serialized = JSON.stringify(match);
      const copies = getCopies();
      if (copies.length && JSON.stringify(copies[0].match) === serialized) return;
      copies.unshift({ savedAt: new Date().toISOString(), match });
      localStorage.setItem(KEY, JSON.stringify(copies.slice(0, MAX)));
      renderCopies();
    } catch (err) { console.warn('Sauvegarde auto impossible :', err); }
  }
  window.save = function (...args) {
    const result = originalSave.apply(this, args);
    snapshot();
    return result;
  };
  function download(item) {
    const blob = new Blob([JSON.stringify(item.match, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'delegue-foot-secours-' + item.savedAt.slice(0, 10) + '.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  function renderCopies() {
    const list = $('autoBackupList'); if (!list) return;
    list.replaceChildren();
    const copies = getCopies();
    if (!copies.length) { list.textContent = 'Aucune sauvegarde automatique pour le moment.'; return; }
    for (const item of copies) {
      const row = document.createElement('div'); row.className = 'row';
      const text = document.createElement('span');
      const match = item.match;
      text.textContent = `${new Date(item.savedAt).toLocaleString('fr-BE')} · ${match.info.home || 'Domicile'} / ${match.info.away || 'Visiteurs'} · ${match.events.length} événement(s)`;
      const button = document.createElement('button'); button.type = 'button';
      button.className = 'btn alt'; button.textContent = 'Exporter JSON';
      button.addEventListener('click', () => download(item));
      row.append(text, button); list.appendChild(row);
    }
  }
  function init() {
    const summary = $('summary'); if (!summary || $('autoBackupList')) return;
    const box = document.createElement('div'); box.className = 'box no-print';
    const title = document.createElement('h2'); title.textContent = 'Sauvegardes automatiques';
    const info = document.createElement('p'); info.className = 'hint';
    info.textContent = 'Les 10 derniers états enregistrés sont conservés localement. Exporte un JSON pour une sauvegarde indépendante du navigateur.';
    const list = document.createElement('div'); list.id = 'autoBackupList';
    box.append(title, info, list); summary.appendChild(box);
    renderCopies();
    // Capturer l'état actuel, sans modifier le match.
    snapshot();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();

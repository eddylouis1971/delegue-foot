/* Délégué Foot - Historique local v1 (module additionnel).
   Charger après app.js. N'envoie aucune donnée vers un serveur.
   Les archives restent sur ce navigateur/appareil : exporter les sauvegardes régulièrement. */
(() => {
  'use strict';
  const KEY = 'deleguefoot-historique-v1';
  const $ = id => document.getElementById(id);
  function read() {
    try { const a = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(a) ? a : []; }
    catch { return []; }
  }
  function write(items) { localStorage.setItem(KEY, JSON.stringify(items)); }
  function copyMatch() { return JSON.parse(JSON.stringify(d)); }
  function meaningful(m) { return (m.players || []).length > 0 || (m.events || []).length > 0; }
  function title(m) {
    return `${m.info?.home || 'Domicile'} - ${m.info?.away || 'Visiteurs'} (${m.info?.date || 'sans date'})`;
  }
  function archiveCurrent() {
    if (!meaningful(d)) return alert('Aucun effectif ni événement à archiver.');
    const archive = read();
    const match = copyMatch();
    archive.unshift({ id: crypto.randomUUID(), savedAt: new Date().toISOString(), match });
    try { write(archive); renderHistory(); alert('Match archivé sur cet appareil.'); }
    catch { alert('Stockage insuffisant. Utilise Sauvegarder JSON avant de continuer.'); }
  }
  function downloadArchive(id) {
    const item = read().find(x => x.id === id); if (!item) return;
    const blob = new Blob([JSON.stringify(item.match, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url;
    a.download = `delegue-foot-archive-${item.match.info?.date || 'match'}.json`;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  function restoreArchive(id) {
    const item = read().find(x => x.id === id); if (!item) return;
    if (!confirm(`Restaurer « ${title(item.match)} » ? Le match actuellement ouvert sera remplacé. Sauvegarde-le d'abord.`)) return;
    try { localStorage.setItem('deleguefoot-pwa-1', JSON.stringify(item.match)); location.reload(); }
    catch { alert('Restauration impossible.'); }
  }
  function deleteArchive(id) {
    const item = read().find(x => x.id === id); if (!item) return;
    if (!confirm(`Supprimer définitivement l'archive « ${title(item.match)} » ?`)) return;
    write(read().filter(x => x.id !== id)); renderHistory();
  }
  function renderHistory() {
    const list = $('historyList'); if (!list) return;
    list.replaceChildren();
    const items = read();
    if (!items.length) { list.textContent = 'Aucun match archivé pour le moment.'; return; }
    for (const item of items) {
      const row = document.createElement('div'); row.className = 'row';
      const text = document.createElement('div');
      const name = document.createElement('strong'); name.textContent = title(item.match);
      const detail = document.createElement('div'); detail.className = 'hint';
      detail.textContent = `${(item.match.events || []).length} événement(s) · archivé le ${new Date(item.savedAt).toLocaleDateString('fr-BE')}`;
      text.append(name, detail);
      const actions = document.createElement('div');
      for (const [label, handler] of [
        ['Ouvrir', () => restoreArchive(item.id)],
        ['JSON', () => downloadArchive(item.id)],
        ['Supprimer', () => deleteArchive(item.id)]
      ]) {
        const b = document.createElement('button'); b.textContent = label;
        b.className = 'btn alt'; b.type = 'button'; b.addEventListener('click', handler); actions.append(b);
      }
      row.append(text, actions); list.append(row);
    }
  }
  function init() {
    const summary = $('summary'); if (!summary || $('historyList')) return;
    const box = document.createElement('div'); box.className = 'box no-print';
    const heading = document.createElement('h2'); heading.textContent = 'Historique des matchs';
    const save = document.createElement('button'); save.className = 'btn';
    save.textContent = 'Archiver le match actuel'; save.type = 'button';
    save.addEventListener('click', archiveCurrent);
    const help = document.createElement('p'); help.className = 'hint';
    help.textContent = 'Les archives sont enregistrées localement sur cet appareil. Exporte un JSON avant de supprimer les données de Safari ou l’application.';
    const list = document.createElement('div'); list.id = 'historyList';
    box.append(heading, save, help, list);
    summary.append(box); renderHistory();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();

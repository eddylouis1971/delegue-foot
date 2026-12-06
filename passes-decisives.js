/* Délégué Foot - passes décisives : deux équipes, seulement buts dans le jeu.
   Charger après app.js et avant les modules de personnalisation.
   Ne modifie pas les événements déjà enregistrés. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const originalFields = window.fields;
  const originalAdd = window.addEvent;
  if (typeof originalFields !== 'function' || typeof originalAdd !== 'function') {
    console.error('passes-decisives.js doit être chargé après app.js'); return;
  }
  function updateFields() {
    originalFields();
    const goal = $('kind')?.value === 'goal';
    const ordinary = $('goalType')?.value === 'Jeu';
    const box = $('secondBox');
    if (!box) return;
    // Passe possible pour les deux équipes, uniquement pour un but dans le jeu.
    if (goal) box.classList.toggle('hide', !ordinary);
    if (goal && ordinary) {
      const label = box.querySelector('label');
      if (label) label.textContent = 'Passe décisive (facultative)';
      const team = Number($('eventTeam').value);
      const select = $('second');
      const selected = select.value;
      const players = d.players.filter(p => p.team === team).sort((a,b) => a.position-b.position);
      select.replaceChildren();
      const none = document.createElement('option'); none.value = ''; none.textContent = 'Aucune'; select.append(none);
      for (const p of players) {
        const opt = document.createElement('option'); opt.value = p.id;
        opt.textContent = `${p.number} - ${p.name}`; select.append(opt);
      }
      if ([...select.options].some(o => o.value === selected)) select.value = selected;
    }
  }
  window.fields = updateFields;
  window.addEvent = function () {
    const goal = $('kind')?.value === 'goal';
    const ordinary = $('goalType')?.value === 'Jeu';
    const selectedAssist = goal && ordinary ? $('second')?.value || '' : '';
    const scorer = $('player')?.value;
    if (selectedAssist && scorer === selectedAssist) {
      alert('Le buteur ne peut pas être son propre passeur.'); return;
    }
    const ids = new Set(d.events.map(e => e.id));
    // Le code historique ignore le passeur visiteur. On le rétablit après l'ajout.
    originalAdd();
    const added = d.events.find(e => !ids.has(e.id));
    if (added && added.kind === 'goal') {
      added.second = ordinary ? selectedAssist : '';
      save();
      render();
    }
  };
  $('goalType')?.addEventListener('change', updateFields);
  $('eventTeam')?.addEventListener('change', updateFields);
  $('kind')?.addEventListener('change', updateFields);
  updateFields();
})();

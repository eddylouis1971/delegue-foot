/* Délégué Foot : noms réels des équipes dans les menus.
   Charger après app.js, sans changer les valeurs internes 0 (domicile) et 1 (visiteurs). */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  function updateTeamNames() {
    const home = ($('home')?.value || '').trim() || 'Domicile';
    const away = ($('away')?.value || '').trim() || 'Visiteurs';
    for (const id of ['team', 'eventTeam']) {
      const select = $(id);
      if (!select) continue;
      const selected = select.value;
      const homeOption = [...select.options].find(o => o.value === '0');
      const awayOption = [...select.options].find(o => o.value === '1');
      if (homeOption) homeOption.textContent = home;
      if (awayOption) awayOption.textContent = away;
      select.value = selected;
    }
    const rosterSection = $('roster');
    if (rosterSection) {
      const headings = [...rosterSection.querySelectorAll('h2')];
      for (const heading of headings) {
        if (heading.nextElementSibling?.id === 'homePlayers') heading.textContent = home;
        if (heading.nextElementSibling?.id === 'awayPlayers') heading.textContent = away;
      }
    }
  }
  function init() {
    $('home')?.addEventListener('input', updateTeamNames);
    $('away')?.addEventListener('input', updateTeamNames);
    // L'OCR peut modifier les champs par code, sans événement input.
    // Observer uniquement les changements de contenu de l'effectif.
    const roster = $('roster');
    if (roster) {
      const observer = new MutationObserver(() => {
        // Évite toute boucle : les textes ne sont modifiés que si nécessaire.
        const home = ($('home')?.value || '').trim() || 'Domicile';
        const away = ($('away')?.value || '').trim() || 'Visiteurs';
        const headings = [...roster.querySelectorAll('h2')];
        const h = headings.find(e => e.nextElementSibling?.id === 'homePlayers');
        const a = headings.find(e => e.nextElementSibling?.id === 'awayPlayers');
        if ((h && h.textContent !== home) || (a && a.textContent !== away)) updateTeamNames();
      });
      observer.observe(roster, { childList: true, subtree: true });
    }
    updateTeamNames();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
  window.updateDelegueTeamNames = updateTeamNames;
})();

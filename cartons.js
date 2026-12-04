/* Délégué Foot : deuxième avertissement et exclusion automatique.
   Charger ce fichier APRES app.js. */
(() => {
  'use strict';
  const oldActive = window.active;
  const oldAddEvent = window.addEvent;
  if (typeof oldActive !== 'function' || typeof oldAddEvent !== 'function') {
    console.error('Le module cartons doit être chargé après app.js');
    return;
  }
  function twoYellows(team, id) {
    return d.events.filter(e => e.team === team && e.player === id && e.kind === 'yellow').length >= 2;
  }
  window.active = function (team) {
    const on = oldActive(team);
    for (const p of roster(team)) {
      if (twoYellows(team, p.id)) on.delete(p.id);
    }
    return on;
  };
  window.addEvent = function () {
    const before = new Set(d.events.map(e => e.id));
    oldAddEvent();
    const added = d.events.find(e => !before.has(e.id));
    if (added && added.kind === 'yellow' && twoYellows(added.team, added.player)) {
      alert('🟥 EXCLUSION : ' + name(added.player) + '\nDeuxième carton jaune. Le joueur doit quitter le terrain.');
    }
  };
  // Recalculer le temps de jeu après un deuxième jaune, comme pour un rouge.
  window.played = function (p) {
    let on = p.position < 11, start = 0, total = 0, yellows = 0;
    for (const e of events()) {
      if (e.team !== p.team) continue;
      const m = Math.max(0, Math.min(90, e.minute));
      if (e.player === p.id && e.kind === 'yellow') yellows++;
      const expelled = e.player === p.id && (e.kind === 'red' || (e.kind === 'yellow' && yellows === 2));
      if (on && ((e.kind === 'sub' && e.player === p.id) || expelled)) {
        total += Math.max(0, m - start);
        on = false;
      } else if (!on && e.kind === 'sub' && e.second === p.id && yellows < 2) {
        start = m;
        on = true;
      }
    }
    if (on) total += 90 - start;
    return Math.max(0, Math.min(90, total));
  };
  // Signaler l'exclusion dans le résumé, sans effacer les deux jaunes.
  const oldRenderSheet = window.renderSheet;
  window.renderSheet = function () {
    oldRenderSheet();
    const expulsions = d.players.filter(p => twoYellows(p.team, p.id));
    if (!expulsions.length) return;
    const section = document.createElement('section');
    const title = document.createElement('h3');
    title.textContent = 'EXCLUSIONS (2 CARTONS JAUNES)';
    section.appendChild(title);
    for (const p of expulsions) {
      const row = document.createElement('p');
      row.textContent = name(p.id) + ' : exclusion après deuxième jaune';
      section.appendChild(row);
    }
    document.getElementById('sheet').appendChild(section);
  };
  window.render();
})();

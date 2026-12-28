// Apocalypse Survival - as ferramentas retiradas somem da lista do JEI (lista em startup_scripts/a_ferramentas_retiradas.js)
JEIEvents.hideItems(event => { global.APOC_FERRAMENTAS_RETIRADAS.forEach(id => event.hide(id)) })

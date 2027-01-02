// Apocalypse Survival - as ferramentas e a armadura retiradas somem da lista do JEI (lista em startup_scripts/a_ferramentas_retiradas.js)
JEIEvents.hideItems(event => { global.APOC_FERRAMENTAS_RETIRADAS.concat(global.APOC_ARMADURAS_RETIRADAS).forEach(id => event.hide(id)) })

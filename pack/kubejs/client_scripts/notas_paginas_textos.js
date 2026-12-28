// Os textos das páginas do papel de cada lugar: apocalypse.place.<chave>.note.p1, p2... Saem do texto inteiro, em memória; a conta está em startup_scripts/notas_paginas.js.
// Os outros espanhóis e o português de Portugal leem o do pack, como em idiomas.js; qualquer outro idioma cai no inglês.
const NPT_DE = { en_us: 'en_us', es_es: 'es_es', es_mx: 'es_es', es_ar: 'es_es', es_uy: 'es_es', es_cl: 'es_es', es_ec: 'es_es', es_ve: 'es_es', pt_br: 'pt_br', pt_pt: 'pt_br' }
function nptPoe(event, idioma) {
  var t = JSON.parse(String(JsonIO.readString('kubejs/assets/apocalypse_story/lang/en_us.json')))
  Object.keys(t).forEach(k => {
    var m = /^apocalypse\.place\.(\w+)\.note$/.exec(k), p = m == null ? null : global.notaPaginas(String(m[1]))
    if (p != null) p[NPT_DE[idioma]].forEach((x, i) => { event.add('apocalypse_story', k + '.p' + (i + 1), x) })
  })
}
Object.keys(NPT_DE).forEach(idioma => {
  ClientEvents.lang(idioma, event => { try { nptPoe(event, idioma) } catch (e) { console.error('[notas] páginas em ' + idioma + ': ' + e) } })
})

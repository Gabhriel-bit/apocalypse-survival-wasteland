// SÓ NO SERVIDOR DE TESTE (ver zz_selftest.js). Autoteste do livro de quests como o FTB Quests o carregou (26.12.7.0).
//   /kubejs custom_command apoc_selftest_quests
// O mod lê o id com Long.parseLong(id, 16): de 8000000000000000 em diante ele sorteava outro, as dependências sumiam e
// 118 quests ficavam abertas desde o começo. Saída: "SELFTEST OK n/n (quests)".

const SQ_Livro = Java.loadClass('dev.ftb.mods.ftbquests.quest.ServerQuestFile')
// capítulo/quest: o título do livro é uma chave de tradução, {apocalypse.quest.<capítulo>.<quest>.title}
const SQ_ABERTAS = ['dia_zero/infeccao', 'dia_zero/inicio', 'referencia/dias']
// ids que o mod trocava antes da correção, e o da quest da infecção, que veio depois
const SQ_IDS = {
  'dia_zero/inicio': '318D206C1814C39B',
  'dia_zero/bancada': '6CE5B2F58C6EC107',
  'dia_zero/pedra': '48B0265CD9C17D13',
  'dia_zero/infeccao': '031B7001D6FAB336'
}

ServerEvents.customCommand('apoc_selftest_quests', event => {
  stOk = 0; stFalha = 0; stLinhas = []
  stTenta('quests: leitura do livro', () => {
    var ids = {}, abertas = [], n = 0
    SQ_Livro.INSTANCE.forAllQuests(q => {
      var k = String(q.getChapter().getFilename()) + '/' + String(q.getRawTitle()).replace(/^\{apocalypse\.quest\.[a-z0-9_]+\.(.*)\.title\}$/, '$1')
      n++
      ids[k] = String(q.getCodeString())
      if (!q.hasDependencies() && k.indexOf('historia/') != 0 && k.indexOf('secundarias/') != 0) abertas.push(k)      // a história se marca sozinha e tem ordem própria
    })
    stCheck('quests: livro carregado', n > 250, n + ' quests')
    Object.keys(SQ_IDS).forEach(k => stCheck('quests: id de ' + k + ' é o do arquivo', ids[k] == SQ_IDS[k], ids[k]))
    stCheck('quests: só as três do começo não dependem de outra', abertas.sort().join() == SQ_ABERTAS.join(), abertas.length + ': ' + abertas.slice(0, 6).join(', '))
  })
  stResumo('quests')
})

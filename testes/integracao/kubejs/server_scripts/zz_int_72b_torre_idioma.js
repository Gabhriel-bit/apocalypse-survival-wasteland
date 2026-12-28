// Integração: num servidor dedicado, a torre escreve os rótulos no idioma de cada jogador (global.TL lê os arquivos de idioma pelo Rhino de verdade).
intSuite('torre_idioma', c => [
  [0, () => {
    c.v.p = intBot(c.server, 'BotIdioma', 1140, 200, 0)
    c.server.runCommandSilent('forceload add 1140 0')
  }],
  [20, () => c.server.overworld().getBlock(1140, 200, 4).set('kubejs:torre_monitoramento')],
  [20, () => {
    var m = INT_IMachine.ofMachine(c.server.overworld(), new INT_BlockPos(1140, 200, 4)).get()
    var fala = l => ({ getLanguage: () => l })
    var estado = String(global.torreTexto(m, 'estado')), energia = String(global.torreTexto(m, 'energia'))
    c.ok('a torre tem um estado escrito', estado.length > 2, estado)
    ;['es_es', 'es_mx', 'pt_br'].forEach(l => {
      var t = String(global.TL(fala(l), estado))
      c.ok('estado em ' + l + ' não fica em inglês', t != estado && t.length > 2, estado + ' -> ' + t)
      c.ok('energia em ' + l + ' não perde o número', String(global.TL(fala(l), energia)).indexOf('FE') > 0, String(global.TL(fala(l), energia)))
    })
    c.igual('ponto cardeal em espanhol', String(global.TK(fala('es_es'), 'apocalypse.torre.letter_west')), 'O')
    c.igual('ponto cardeal em português', String(global.TK(fala('pt_br'), 'apocalypse.torre.letter_west')), 'O')
    c.igual('em inglês o estado não muda', String(global.TL(fala('en_us'), estado)), estado)
    c.igual('jogador de verdade, sem idioma escolhido, lê em inglês', String(global.TL(c.v.p, estado)), estado)
    c.igual('poupança com o sinal de porcento', String(global.TL(fala('es_es'), ' §8· saves 45%')), ' §8· ahorra 45%')
  }],
  [1, () => {
    c.server.overworld().getBlock(1140, 200, 4).set('minecraft:air')
    c.server.runCommandSilent('forceload remove 1140 0')
  }]
])

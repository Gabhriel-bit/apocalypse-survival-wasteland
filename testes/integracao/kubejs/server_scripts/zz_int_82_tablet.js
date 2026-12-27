// Integração: o que o Field Tablet mostra sai do livro de verdade (tablet_campo.js).
intSuite('tablet', ctx => {
  var s = ctx.server, v = ctx.v, T = n => tabDados(INT.bots[n]), cmd = (n, c) => INT.bots[n].runCommandSilent('ftbteams party ' + c)
  var time = n => $EqpTeams.api().getManager().getTeamForPlayer(INT.bots[n]).orElse(null)
  return [
    [0, () => { intPlataforma(s, 500, 200, 500, 14); intBot(s, 'TabUm', 500, 200, 500); intBot(s, 'TabDois', 505, 200, 500) }],
    [40, () => {
      var d = T('TabUm'); v.novo = d
      console.info('[TABLET] novo ' + JSON.stringify(d))
      ctx.igual('onze capítulos, do 0 ao 10', d.atos.map(a => a.n).join(','), '0,1,2,3,4,5,6,7,8,9,10')
      ctx.ok('todo capítulo tem nome', d.atos.every(a => a.nome != ''), d.atos.map(a => a.nome).join(' | '))
      ctx.ok('um objetivo só, com tarefa', d.obj != null && d.obj.t != '' && d.obj.tarefas.length > 0 && d.obj.tarefas.every(t => /^[0-9A-F]{16}$/.test(t.id)), d.obj && d.obj.t)
      ctx.igual('sozinho não há grupo nem resumo', d.nomeGrupo + d.grupo.length + d.novo, '00')
      ctx.igual('ganhou um tablet ao entrar', intConta(INT.bots.TabUm, 'kubejs:field_tablet'), 1)
      ctx.ok('cabe folgado num pacote', JSON.stringify(d).length < 30000, JSON.stringify(d).length)
      eqtJoga(INT.bots.TabUm, 12, false, ['dia_zero'])
    }],
    [25, () => {
      var d = T('TabUm')
      console.info('[TABLET] jogou ' + JSON.stringify(d))
      ctx.ok('o objetivo andou com o progresso', d.obj != null && d.obj.id != v.novo.obj.id, d.obj && d.obj.t)
      ctx.ok('as últimas feitas e os prêmios aparecem', d.ultimas.length == 3 && d.premios > 0, d.ultimas.join(' | ') + ', ' + d.premios)
      v.fim = null
      tabCapitulos().forEach(c => { if (c.n == 5) v.fim = c.qs[0] })
      eqtLivro(INT.bots.TabUm).setQuestPinned(INT.bots.TabUm, v.fim.id, true)
      ctx.igual('a quest fixada no livro manda', T('TabUm').obj.id, String(v.fim.getCodeString()))
      eqtLivro(INT.bots.TabUm).setQuestPinned(INT.bots.TabUm, v.fim.id, false)
      eqtJoga(INT.bots.TabUm, 80, true, ['dia_zero'])
      cmd('TabUm', 'create Tablet')
    }],
    [25, () => { cmd('TabUm', 'invite TabDois'); cmd('TabDois', 'join ' + String(time('TabUm').getShortName())) }],
    [45, () => {
      var d = T('TabDois')
      console.info('[TABLET] tarde ' + JSON.stringify(d))
      ctx.igual('quem entra tarde vê o resumo primeiro', d.novo, 1)
      ctx.ok('e o grupo com o companheiro', d.grupo.length == 1 && d.grupo[0].nome == 'TabUm' && d.grupo[0].sinal == 1, JSON.stringify(d.grupo))
      INT.bots.TabUm.teleportTo(500.5, 200, 900.5)
      INT.bots.TabDois.teleportTo(500.5, 200, 500.5)
      ctx.igual('distância e rumo (+Z é sul)', T('TabDois').grupo[0].dist + T('TabDois').grupo[0].rumo, '400S')
      s.runCommandSilent('clear TabUm kubejs:field_tablet')
      ctx.igual('sem rádio ele não aparece', T('TabDois').grupo[0].sinal + T('TabDois').grupo[0].motivo, '0radio')
      ctx.igual('e quem não tem rádio não vê ninguém', T('TabUm').grupo[0].motivo, 'me')
      INT.bots.TabDois.persistentData.putDouble('apoc_resumo', Number(INT.bots.TabDois.persistentData.getDouble('apoc_equipe_desde')))
      ctx.igual('resumo lido não volta', T('TabDois').novo, 0)
      intSai(s, 'TabUm')
    }],
    [20, () => {
      var g = T('TabDois').grupo[0]
      ctx.ok('desconectado aparece como tal, com nome', g.on == 0 && g.nome.indexOf('TabUm') == 0, JSON.stringify(g))
      ctx.igual('nenhum erro escondido', Object.keys(TAB_MOTIVO.erros).join(','), '')
      intSai(s, 'TabDois')
    }]
  ]
})

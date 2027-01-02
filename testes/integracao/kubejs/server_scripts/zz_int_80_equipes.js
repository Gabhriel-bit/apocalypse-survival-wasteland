// Integração: FTB Quests + FTB Teams com vários jogadores conectados. Usa as bases zz_int_00_base.js e zz_int_40_quests.js.
//   int_equipes_hoje    o que o pack faz sem o equipe_progresso.js: grava os números em "[EQUIPES] caso {json}"
//   int_equipes_regras  as mesmas trocas com o equipe_progresso.js ligado: ninguém pode perder nada

const EQT_CAPS = ['dia_zero', 'catadores', 'engrenagens', 'aco_petroleo', 'estradas_mortas', 'engenharia_guerra']

function eqtLivro(p) { return INT_Quests.INSTANCE['getOrCreateTeamData(net.minecraft.world.entity.Entity)'](p) }

// cumpre até n quests abertas, na ordem dos capítulos; cobra os prêmios de quem jogou se cobra=true
function eqtJoga(p, n, cobra, caps) {
  var d = eqtLivro(p), fez = 0, lista = intQuests()
  for (var volta = 0; volta < 40 && fez < n; volta++) {
    var antes = fez
    ;(caps || EQT_CAPS).forEach(cap => {
      lista.forEach(o => {
        if (fez >= n || o.cap != cap || d.isCompleted(o.q) || !d.canStartTasks(o.q)) return
        o.q.getTasks().forEach(t => d.setProgress(t, t.getMaxProgress()))
        if (cobra) o.q.getRewards().forEach(r => d.claimReward(p, r, false))
        fez++
      })
    })
    if (fez == antes) break
  }
  return fez
}

function eqtEstado(p) {
  var d = eqtLivro(p), r = { feitas: {}, n: 0, cobrados: 0, porCobrar: 0, etapas: [] }
  intQuests().forEach(o => {
    var feita = d.isCompleted(o.q)
    if (feita) { r.feitas[o.id] = 1; r.n++ }
    o.q.getRewards().forEach(w => { if (d.isRewardClaimed(p.getUuid(), w)) r.cobrados++; else if (feita) r.porCobrar++ })
  })
  for (var i = 0; i <= 10; i++) if (p.stages.has('cap' + i + '_ok')) r.etapas.push('cap' + i)
  return r
}

function eqtFalta(tinha, tem) { return Object.keys(tinha.feitas).filter(k => !tem.feitas[k]).length }
function eqtDiz(caso, o) { console.info('[EQUIPES] ' + caso + ' ' + JSON.stringify(o)) }
function eqtResumo(e) { return { feitas: e.n, cobrados: e.cobrados, porCobrar: e.porCobrar, etapas: e.etapas.join(',') } }
// o próprio jogador precisa dar o comando: com `execute as` o Brigadier confere o `requires` com o console, que não tem equipe
function eqtCmd(server, nome, cmd) { return Number(INT.bots[nome].runCommandSilent('ftbteams party ' + cmd)) }
function eqtTime(p) { return $EqpTeams.api().getManager().getTeamForPlayer(p).orElse(null) }
function eqtNome(p) { return String(eqtTime(p).getShortName()) }
function eqtGrupo(p) { return Boolean(eqtTime(p).isPartyTeam()) }

function eqtSuite(ctx, sufixo, regras) {
  var s = ctx.server, v = ctx.v, N = n => n + sufixo, B = n => INT.bots[N(n)]
  var entra = (dono, quem) => { eqtCmd(s, N(dono), 'invite ' + N(quem)); eqtCmd(s, N(quem), 'join ' + eqtNome(B(dono))) }
  return [
    [0, () => {
      EQP.ligado = regras
      ;['Ana', 'Beto', 'Caro', 'Davi', 'Eva'].forEach((n, i) => { intBot(s, N(n), i * 3, 200, 0); B(n).setGameMode('creative') })
    }],
    [30, () => {
      v.a0 = eqtJoga(B('Ana'), 25, true, ['dia_zero', 'engrenagens'])
      v.b0 = eqtJoga(B('Beto'), 12, true, ['dia_zero', 'catadores'])
      v.ana = eqtEstado(B('Ana')); v.beto = eqtEstado(B('Beto'))
      ctx.ok('cada um começa com o próprio livro', v.ana.n > 0 && v.beto.n > 0 && v.ana.n != v.beto.n, v.ana.n + ' e ' + v.beto.n)
    }],
    // 1. criar grupo
    [25, () => { eqtCmd(s, N('Ana'), 'create Norte' + sufixo) }],
    [25, () => {
      var e = eqtEstado(B('Ana'))
      ctx.ok('criar um grupo leva o progresso de quem cria', eqtGrupo(B('Ana')) && eqtFalta(v.ana, e) == 0, e.n)
    }],
    // 2. juntar dois avanços diferentes
    [0, () => { entra('Ana', 'Beto') }],
    [25, () => {
      var g = eqtEstado(B('Ana'))
      ctx.ok('Beto entrou de verdade', String(eqtTime(B('Beto')).getId()) == String(eqtTime(B('Ana')).getId()))
      if (regras) {
        // um prêmio cobrado por Ana pode cumprir outra missão dela uns ticks depois; o que não pode aparecer é o que só Beto tinha feito
        var deBeto = Object.keys(v.beto.feitas).filter(k => !v.ana.feitas[k])
        ctx.ok('o grupo mantém o ritmo: entrar não soma o livro de quem chega', eqtFalta(v.ana, g) == 0 && !deBeto.some(k => !!g.feitas[k]), v.ana.n + ' e ' + v.beto.n + ': grupo ' + g.n + ', só de Beto ' + deBeto.length + ', novas ' + Object.keys(g.feitas).filter(k => !v.ana.feitas[k]).join(' '))
        ctx.ok('os prêmios que Beto já cobrou seguem cobrados', eqtEstado(B('Beto')).cobrados >= v.beto.cobrados, v.beto.cobrados)
      } else ctx.ok('hoje: entrar soma os dois livros', eqtFalta(v.ana, g) == 0 && eqtFalta(v.beto, g) == 0, v.ana.n + ' + ' + v.beto.n + ' = ' + g.n)
      eqtDiz('2_juntar' + sufixo, { ana: v.ana.n, beto: v.beto.n, grupo: g.n })
    }],
    // 3. alguém desconectado enquanto o grupo avança
    [0, () => { v.betoAntes = eqtEstado(B('Beto')); intSai(s, N('Beto')); v.fez = eqtJoga(B('Ana'), 20, true) }],
    [25, () => { intBot(s, N('Beto'), 3, 200, 0); B('Beto').setGameMode('creative') }],
    [25, () => {
      var e = eqtEstado(B('Beto'))
      ctx.ok('quem estava fora recebe o que o grupo fez', eqtFalta(eqtEstado(B('Ana')), e) == 0, '+' + (e.n - v.betoAntes.n))
      eqtDiz('3_desconectado' + sufixo, { antes: v.betoAntes.n, depois: e.n, estado: eqtResumo(e) })
    }],
    // 4. sair do grupo
    [0, () => { v.grupo = eqtEstado(B('Beto')); eqtCmd(s, N('Beto'), 'leave') }],
    [25, () => {
      var e = eqtEstado(B('Beto')), perdeu = eqtFalta(v.grupo, e)
      eqtDiz('4_sair' + sufixo, { noGrupo: v.grupo.n, sozinho: e.n, perdeu: perdeu, tinhaAntesDeEntrar: v.beto.n })
      ctx.ok('Beto saiu de verdade', !eqtGrupo(B('Beto')))
      if (regras) ctx.ok('sair não perde nenhuma quest', perdeu == 0, 'perdeu ' + perdeu + ' de ' + v.grupo.n)
      else ctx.ok('hoje: sair perde o que o grupo fez', perdeu > 0, 'perdeu ' + perdeu + ' de ' + v.grupo.n)
      if (regras) ctx.ok('e recupera inteiro o que tinha antes de entrar', eqtFalta(v.beto, e) == 0, v.beto.n)
      v.solto = e; v.recusado = eqtCmd(s, N('Beto'), 'join ' + eqtNome(B('Ana')))
    }],
    [5, () => {
      var e = eqtEstado(B('Beto'))
      ctx.ok('entrar sem convite é recusado e não muda o livro', !eqtGrupo(B('Beto')) && eqtFalta(v.solto, e) == 0 && e.cobrados == v.solto.cobrados, v.recusado + ', ' + e.n)
    }],
    // 5. voltar e ser expulso desconectado
    [0, () => { entra('Ana', 'Beto') }],
    [25, () => { ctx.ok('Beto voltou de verdade', eqtGrupo(B('Beto'))); eqtJoga(B('Ana'), 8, true); v.grupo2 = eqtEstado(B('Beto')); intSai(s, N('Beto')) }],
    [10, () => { eqtCmd(s, N('Ana'), 'kick ' + N('Beto')) }],
    [10, () => { intBot(s, N('Beto'), 3, 200, 0); B('Beto').setGameMode('creative') }],
    [45, () => {
      var e = eqtEstado(B('Beto')), perdeu = eqtFalta(v.grupo2, e)
      eqtDiz('5_expulso' + sufixo, { noGrupo: v.grupo2.n, sozinho: e.n, perdeu: perdeu })
      ctx.ok('Beto foi expulso de verdade', !eqtGrupo(B('Beto')))
      if (regras) ctx.ok('expulso sem estar conectado não perde nada', perdeu == 0, 'perdeu ' + perdeu)
      else ctx.ok('hoje: expulso perde o que o grupo fez', perdeu > 0, 'perdeu ' + perdeu)
    }],
    // 6. segundo grupo no mesmo mundo
    [0, () => { eqtJoga(B('Caro'), 6, true, ['dia_zero']); eqtCmd(s, N('Caro'), 'create Sul' + sufixo) }],
    [25, () => { entra('Caro', 'Davi') }],
    [25, () => {
      v.sul = eqtEstado(B('Davi'))
      ctx.ok('Davi entrou no Sul de verdade', eqtGrupo(B('Davi')))
      var g = eqtEstado(B('Ana'))
      ctx.ok('dois grupos, dois livros', v.sul.n < g.n && String(eqtTime(B('Caro')).getId()) != String(eqtTime(B('Ana')).getId()), v.sul.n + ' e ' + g.n)
      v.junta = eqtCmd(s, N('Ana'), 'invite ' + N('Caro')) + '/' + eqtCmd(s, N('Caro'), 'join ' + eqtNome(B('Ana')))
      eqtDiz('6_dois_grupos' + sufixo, { norte: g.n, sul: v.sul.n, unir: v.junta, capMundo: Number(s.persistentData.getInt('apoc_cap_mundo')) })
    }],
    [25, () => { ctx.ok('unir dois grupos é recusado: cada um precisa sair antes', String(eqtTime(B('Caro')).getId()) != String(eqtTime(B('Ana')).getId()), v.junta) }],
    // 7. o grupo pequeno se desfaz para entrar no grande
    [0, () => { v.caro = eqtEstado(B('Caro')); eqtCmd(s, N('Davi'), 'leave') }],
    [25, () => { eqtCmd(s, N('Caro'), 'leave') }],
    [25, () => {
      var c = eqtEstado(B('Caro')), d = eqtEstado(B('Davi'))
      eqtDiz('7_desfazer' + sufixo, { grupo: v.caro.n, dona: c.n, membro: d.n })
      ctx.ok('a dona saiu por último e o grupo acabou', !eqtGrupo(B('Caro')) && !eqtGrupo(B('Davi')))
      if (regras) ctx.ok('desfazer o grupo não perde nada', eqtFalta(v.caro, c) == 0 && eqtFalta(v.caro, d) == 0, c.n + ' e ' + d.n)
      else ctx.ok('hoje: desfazer o grupo apaga o do membro', eqtFalta(v.caro, d) > 0, d.n)
    }],
    // 8. entrar tarde
    [0, () => { entra('Ana', 'Eva') }],
    [45, () => {
      var e = eqtEstado(B('Eva')), a = eqtEstado(B('Ana'))
      eqtDiz('8_entrar_tarde' + sufixo, { grupo: eqtResumo(a), novata: eqtResumo(e) })
      ctx.ok('Eva entrou de verdade', eqtGrupo(B('Eva')))
      ctx.ok('quem entra tarde vê o livro do grupo', eqtFalta(a, e) == 0, e.n)
      ctx.ok('e pode cobrar de uma vez todos os prêmios velhos', e.porCobrar > 20, e.porCobrar)
      if (regras) ctx.igual('e recebe as etapas do grupo', e.etapas.join(','), a.etapas.join(','))
      else ctx.ok('hoje: fica sem as etapas do grupo', a.etapas.length > e.etapas.length, a.etapas.join(',') + ' contra "' + e.etapas.join(',') + '"')
    }],
    // 9. a dona quer sair com gente dentro
    [0, () => { v.dona = eqtCmd(s, N('Ana'), 'leave') }],
    [10, () => { ctx.ok('a dona não pode sair com gente dentro: precisa passar o grupo', eqtGrupo(B('Ana')), v.dona) }],
    // 10. morrer
    [0, () => { v.vivo = eqtEstado(B('Ana')); v.timeVivo = String(eqtTime(B('Ana')).getId()); intRenasce(s, N('Ana')) }],
    [45, () => {
      var e = eqtEstado(B('Ana'))
      eqtDiz('10_morrer' + sufixo, { antes: eqtResumo(v.vivo), depois: eqtResumo(e) })
      ctx.ok('morrer não muda o livro', eqtFalta(v.vivo, e) == 0 && e.cobrados == v.vivo.cobrados)
      ctx.igual('morrer não tira do grupo', String(eqtTime(B('Ana')).getId()), v.timeVivo)
      ctx.igual('morrer não tira as etapas', e.etapas.join(','), v.vivo.etapas.join(','))
      ctx.igual('nenhum erro escondido', Object.keys(EQP.erros).join(','), '')
    }],
    [0, () => { ['Ana', 'Beto', 'Caro', 'Davi', 'Eva'].forEach(n => intSai(s, N(n))); EQP.ligado = true }]
  ]
}

intSuite('equipes_hoje', ctx => eqtSuite(ctx, 'H', false))
intSuite('equipes_regras', ctx => eqtSuite(ctx, 'R', true))

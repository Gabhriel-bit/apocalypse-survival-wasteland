// SÓ NO SERVIDOR DE TESTE. Quem sai no meio da horda e volta com os mobs dela ainda carregados tem de conseguir entrar.
// O The Hordes tira a tarefa de perseguir de cada mob enquanto percorre a lista delas; com outra tarefa posta depois, isso
// dá erro dentro do login. Aqui essa ordem é forçada, para o erro não depender da sorte (ver hordas_guarda.js).

const VH_Hordas = Java.loadClass('net.smileycorp.hordes.hordeevent.capability.HordeSavedData')
const VH_Persegue = Java.loadClass('net.smileycorp.hordes.common.ai.HordeTrackPlayerGoal')
const VH_Altura = Java.loadClass('net.minecraft.world.level.levelgen.Heightmap$Types')
const VH_Olha = Java.loadClass('net.minecraft.world.entity.ai.goal.RandomLookAroundGoal')

intSuite('volta_na_horda', c => {
  var X = 300, Y = 200, Z = 600, L = c.level
  var dados = () => VH_Hordas.getData(L)['getEvent(net.minecraft.server.level.ServerPlayer)'](INT.bots.BotVolta)
  var perto = () => intPerto(L, X, Y, Z, 160).filter(e => e.isLiving() && !e.isPlayer() && e.isAlive())
  var persegue = e => { var n = 0; e.goalSelector.getAvailableGoals().forEach(w => { if (w.getGoal() instanceof VH_Persegue) n++ }); return n }
  var entra = (x, y) => { var p = intBot(c.server, 'BotVolta', x, y, Z); p.setGameMode('creative'); return p }
  return [
    [0, () => {
      intPlataforma(c.server, X, Y, Z, 40)
      c.server.runCommandSilent('forceload add ' + (X - 100) + ' ' + (Z - 100) + ' ' + (X + 100) + ' ' + (Z + 100))
      c.v.dt = Number(L.getDayTime())
      intDia(c.server, 21, 14000)
      intLimpa(L, X, 64, Z, 300)
      entra(X, Y)
    }],
    [20, () => { var h = dados(); h.tryStartEvent(INT.bots.BotVolta, 6000, true); h.spawnWave(INT.bots.BotVolta, 20) }],
    [40, () => {
      c.v.mobs = perto().filter(e => persegue(e) > 0); c.v.vezes = c.v.mobs.reduce((n, e) => Math.max(n, persegue(e)), 1)      // o The Hordes pode pôr a tarefa duas vezes ao criar a onda
      var todos = intPerto(L, X, 64, Z, 300).filter(e => e.isLiving() && !e.isPlayer()), donos = todos.filter(e => { var k = hgCap(e); return k != null && String(k.getPlayerUUID()) != '' })
      c.ok('há mobs da horda atrás do jogador', c.v.mobs.length > 0, c.v.mobs.length + '; até 300 blocos ' + todos.length + ', com dono ' + donos.length + ', perseguindo ' + donos.map(e => persegue(e)).join('') + (donos.length ? ', o primeiro em ' + [donos[0].getX(), donos[0].getY(), donos[0].getZ()].map(n => Math.round(n)).join(' ') : ''))
      c.v.mobs.forEach(e => e.goalSelector.addGoal(8, new VH_Olha(e)))      // a tarefa que outro mod poria depois
      intSai(c.server, 'BotVolta')
    }],
    [10, () => {
      c.v.vivos = c.v.mobs.filter(e => e.isAlive())
      c.ok('os mobs continuam carregados', c.v.vivos.length > 0, c.v.vivos.length)
      c.igual('sem o dono nenhum o persegue', c.v.vivos.filter(e => persegue(e) > 0).length, 0)
      var erro = ''
      // volta ao chão, fora da plataforma e perto deles: em cima dela, a mais de 128 blocos, o jogo apaga no mesmo tick os mobs que já não têm dono
      try { entra(X + 50, Number(L.getHeight(VH_Altura.MOTION_BLOCKING, X + 50, Z)) + 1) } catch (x) { erro = String(x) }
      c.ok('quem volta no meio da horda consegue entrar', erro == '', erro || 'sem erro')
    }],
    [10, () => {
      c.ok('os mobs que o The Hordes devolve a ele o perseguem, sem somar tarefas', c.v.vivos.some(e => e.isAlive() && persegue(e) > 0) && c.v.vivos.filter(e => e.isAlive()).every(e => persegue(e) <= c.v.vezes), 'antes ' + c.v.vezes + ', agora ' + c.v.vivos.filter(e => e.isAlive()).map(e => persegue(e)).join(''))
      intSai(c.server, 'BotVolta')
    }],
    [20, () => {
      intLimpa(L, X, 64, Z, 300)
      c.server.runCommandSilent('forceload remove ' + (X - 100) + ' ' + (Z - 100) + ' ' + (X + 100) + ' ' + (Z + 100))
      L.setDayTime(c.v.dt)
    }]
  ]
})

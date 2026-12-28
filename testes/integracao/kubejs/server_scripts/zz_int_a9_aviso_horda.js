// SÓ NO SERVIDOR DE TESTE. O aviso da horda diz o que o The Hordes vai fazer: sem dormir, dormindo na noite do dia 7, com dois jogadores,
// saindo e voltando, e com as hordas apagadas pela história. A horda que passou para o dia 8 tem de trazer infectados de verdade.
const AH = { X: 300, Y: 200, Z: 900 }

function ahHorda(p) { return HAV_Dados.getData(p.server.overworld())['getEvent(net.minecraft.server.level.ServerPlayer)'](p) }
function ahDorme(p) { var r = String(p.startSleepInBed(new INT_BlockPos(AH.X, AH.Y, AH.Z + 2))); return p.isSleeping() ? 'dorme' : r }
function ahDaHorda(L, p) {
  var id = hgId(p)
  return intPerto(L, AH.X, 64, AH.Z, 300).filter(e => { if (!e.isLiving() || e.isPlayer() || !e.isAlive()) return false; var k = hgCap(e); return k != null && String(k.getPlayerUUID()) == id })
}

intSuite('aviso_horda', c => {
  var L = c.level, s = c.server, v = c.v, foi = n => HAV.foi[String(INT.bots[n].getUuid())]
  var entra = n => { var p = intBot(s, n, AH.X, AH.Y, AH.Z); p.setGameMode('creative'); return p }
  var diz = (texto, n, quer) => { c.igual(texto, havDias(INT.bots[n]), quer); c.igual(texto + ' (enviado)', foi(n), quer) }
  var jueves = x => { HWM.mundo(hwCtxMundo(s)).d.jueves = x }
  return [
    [0, () => {
      intPlataforma(s, AH.X, AH.Y, AH.Z, 40)
      s.runCommandSilent('forceload add ' + (AH.X - 100) + ' ' + (AH.Z - 100) + ' ' + (AH.X + 100) + ' ' + (AH.Z + 100))
      s.runCommandSilent('setblock ' + AH.X + ' ' + AH.Y + ' ' + (AH.Z + 2) + ' minecraft:red_bed[facing=south,part=foot]')
      s.runCommandSilent('setblock ' + AH.X + ' ' + AH.Y + ' ' + (AH.Z + 3) + ' minecraft:red_bed[facing=south,part=head]')
      v.dt = Number(L.getDayTime()); v.jueves = HWM.mundo(hwCtxMundo(s)).d.jueves
      intDia(s, 5, 1000); intLimpa(L, AH.X, 64, AH.Z, 300); entra('HordaUm')
    }],
    // sem dormir
    [30, () => { diz('dia 5: faltam 2', 'HordaUm', 2); intDia(s, 6, 1000) }],
    [30, () => { diz('dia 6: amanhã', 'HordaUm', 1); intDia(s, 7, 1000) }],
    [30, () => { diz('dia 7: esta noite', 'HordaUm', 0); intDia(s, 7, 17990) }],
    [60, () => { c.ok('sem dormir a horda sai no dia 7', ahHorda(INT.bots.HordaUm).isActive()); diz('com a horda na rua continua', 'HordaUm', 0); intDia(s, 8, 1000) }],
    [30, () => { diz('na manhã do dia 8 faltam 6', 'HordaUm', 6); if (ahHorda(INT.bots.HordaUm).isActive()) ahHorda(INT.bots.HordaUm).stopEvent(INT.bots.HordaUm, true); intSai(s, 'HordaUm'); intLimpa(L, AH.X, 64, AH.Z, 300) }],
    // dormindo antes da meia-noite do dia 7
    [10, () => { intDia(s, 7, 13000); entra('HordaDois') }],
    [30, () => { diz('dia 7 à noite: hoje', 'HordaDois', 0); c.igual('no dia 7 a cama deixa dormir', ahDorme(INT.bots.HordaDois), 'dorme') }],
    [160, () => {
      var t = Number(L.getDayTime()); c.igual('acorda no dia 8', Math.floor(t / 24000), 8)
      c.ok('a horda não saiu', !ahHorda(INT.bots.HordaDois).isActive()); diz('quem dormiu no dia 7 tem a horda na noite do dia 8', 'HordaDois', 0)
      intSai(s, 'HordaDois')
    }],
    // sair e voltar, e dois jogadores com datas diferentes
    [20, () => { entra('HordaDois'); entra('HordaUm') }],
    [30, () => { diz('quem sai e volta recebe o mesmo aviso', 'HordaDois', 0); diz('e o outro jogador, o dele', 'HordaUm', 6); intSai(s, 'HordaUm'); intDia(s, 8, 13000) }],
    [30, () => { v.cama = ahDorme(INT.bots.HordaDois); c.ok('na segunda noite a cama não deixa dormir', v.cama != 'dorme', v.cama); intDia(s, 9, 1000) }],
    [30, () => { diz('mesmo que outra coisa pule a noite, a horda fica para a seguinte', 'HordaDois', 0); intDia(s, 8, 17990) }],
    [60, () => { c.ok('a horda do dia 8 sai', ahHorda(INT.bots.HordaDois).isActive()); diz('com ela na rua', 'HordaDois', 0) }],
    [60, () => {
      var l = ahDaHorda(L, INT.bots.HordaDois), tipos = {}; l.forEach(e => { var k = String(e.type); tipos[k] = (tipos[k] || 0) + 1 })
      c.ok('e traz infectados de verdade', l.length > 5, l.length + ' ' + JSON.stringify(tipos)); c.igual('a próxima é a do dia 14', ahHorda(INT.bots.HordaDois).getNextDay(), 14)
      ahHorda(INT.bots.HordaDois).stopEvent(INT.bots.HordaDois, true); intLimpa(L, AH.X, 64, AH.Z, 300); intDia(s, 14, 1000)
    }],
    // a história apagou as hordas
    [30, () => { diz('dia 14: esta noite', 'HordaDois', 0); jueves('off') }],
    [70, () => { diz('com as hordas apagadas não se anuncia nada', 'HordaDois', -1); intDia(s, 14, 17990) }],
    [60, () => { c.ok('e a horda não sai', !ahHorda(INT.bots.HordaDois).isActive()); intDia(s, 16, 13000) }],
    [30, () => { console.info('[INT] aviso_horda: cama no dia 16 com as hordas apagadas: ' + ahDorme(INT.bots.HordaDois)); if (INT.bots.HordaDois.isSleeping()) INT.bots.HordaDois.stopSleeping(); jueves('on') }],
    [70, () => {
      diz('acesas de novo no dia 16, o aviso volta e conta até o 21', 'HordaDois', 5)      // e não a atrasada do dia 14 (horda_descanso.js)
      if (v.jueves === undefined) delete HWM.mundo(hwCtxMundo(s)).d.jueves; else jueves(v.jueves)
      s.persistentData.remove('apoc_horda_minima')      // senão as suítes seguintes não teriam horda antes do dia 21
      intSai(s, 'HordaDois'); intLimpa(L, AH.X, 64, AH.Z, 300)
      s.runCommandSilent('forceload remove ' + (AH.X - 100) + ' ' + (AH.Z - 100) + ' ' + (AH.X + 100) + ' ' + (AH.Z + 100)); L.setDayTime(v.dt)
    }]
  ]
})

// SÓ NO SERVIDOR DE TESTE. Integração: a chuva vale no servidor, a estação dura três hordas, e a chuva molha, esfria,
// abafa o ouvido dos zumbis e vira neve no inverno. As medidas saem em linhas "[CLIMA]".

const CLM_Estacao = Java.loadClass('sereneseasons.api.season.SeasonHelper')
const CLM_Ciclo = Java.loadClass('sereneseasons.season.SeasonHandler')
const CLM_Temp = Java.loadClass('sfiomn.legendarysurvivaloverhaul.api.temperature.TemperatureUtil')
const CLM_Cap = Java.loadClass('sfiomn.legendarysurvivaloverhaul.util.CapabilityUtil')
const CLM_Ouve = Java.loadClass('com.kasper.mobsenses.b.forge_1_20_1.server.ServerHearing')
const CLM_MS = Java.loadClass('com.kasper.mobsenses.MobSenses')
const CLM = { X: 2008, Y: 120, Z: 2008, DIA: 24000, N: 100 }

intSuite('clima', c => {
  var cmd = q => c.server.runCommandSilent(q), dados = () => c.server.getWorldData().overworldData(), v = c.v
  var onde = y => new INT_BlockPos(CLM.X, y, CLM.Z), ouve = y => Number(CLM_Ouve.weatherMultiplierAt(c.level, onde(y), CLM_MS.settings()))
  var alvo = () => Number(CLM_Temp.getPlayerTargetTemperature(INT.bots.clima)), molhado = () => Number(CLM_Cap.getWetnessCapability(INT.bots.clima).getWetness())
  var media = l => l.reduce((a, b) => a + b, 0) / l.length, um = n => Math.round(n * 10) / 10
  var p = []

  p.push([0, () => {
    var s = CLM_Estacao.getSeasonState(c.level)
    c.igual('a estação dura 21 dias', Number(s.getSeasonDuration()) / CLM.DIA, 21)
    c.igual('o ano dura 84 dias', Number(s.getCycleDuration()) / CLM.DIA, 84)
    v.dia = Number(CLM_Ciclo.getSeasonSavedData(c.level).seasonCycleTicks)
    CLM_Ciclo.getSeasonSavedData(c.level).seasonCycleTicks = 40 * CLM.DIA                       // mundo começado com o ano de 96 dias
  }])
  p.push([5, () => {
    c.igual('mundo antigo no dia 40 do ano continua no dia 40', Number(CLM_Estacao.getSeasonState(c.level).getDay()), 40)
    CLM_Ciclo.getSeasonSavedData(c.level).seasonCycleTicks = 90 * CLM.DIA
  }])
  p.push([5, () => c.igual('mundo antigo no dia 90 do ano, que não existe mais, volta ao começo da primavera', String(CLM_Estacao.getSeasonState(c.level).getSubSeason()), 'EARLY_SPRING')])

  // quanto chove: zera a espera e lê o que o jogo e o Serene Seasons sorteiam
  ;[['mid_spring', 25], ['mid_autumn', 16], ['mid_winter', 43]].forEach(e => {
    p.push([1, () => { cmd('season set ' + e[0]); cmd('weather clear 1'); v.espera = []; v.dura = [] }])
    p.push([20, () => {}])
    for (var i = 0; i < CLM.N; i++) {
      p.push([0, () => { var d = dados(); d.setClearWeatherTime(0); d.setRaining(false); d.setRainTime(0) }])
      p.push([3, () => { var d = dados(); v.espera.push(Number(d.getRainTime())); d.setRaining(true); d.setRainTime(0) }])
      p.push([3, () => { v.dura.push(Number(dados().getRainTime())) }])
    }
    p.push([0, () => {
      var d = media(v.dura), s = media(v.espera), q = 100 * d / (d + s)
      console.info('[CLIMA] ' + e[0] + ': chove ' + um(q) + ' % do tempo; espera média ' + Math.round(s) + ' ticks, dura ' + Math.round(d))
      c.ok('chove perto do combinado em ' + e[0], Math.abs(q - e[1]) < 5, um(q) + ' %, combinado ' + e[1] + ' %')
    }])
  })

  p.push([1, () => {
    intPlataforma(c.server, CLM.X, CLM.Y, CLM.Z, 7)
    cmd('fillbiome ' + (CLM.X - 8) + ' ' + (CLM.Y - 4) + ' ' + (CLM.Z - 8) + ' ' + (CLM.X + 8) + ' ' + (CLM.Y + 16) + ' ' + (CLM.Z + 8) + ' minecraft:plains')
    cmd('time set 6000')      // atrasar o relógio atrasa também o ano do Serene Seasons: a estação só se escolhe depois que ele viu a hora nova
    intBot(c.server, 'clima', CLM.X, CLM.Y, CLM.Z)
  }])
  p.push([5, () => { cmd('season set early_spring'); cmd('weather clear') }])
  p.push([160, () => { v.seco = alvo(); c.igual('sem chuva os zumbis ouvem tudo', ouve(CLM.Y), 1); cmd('weather rain 20000') }])
  var estado = q => console.info('[CLIMA] ' + q + ': chuva ' + um(c.level.getRainLevel(1) * 100) + ', trovoada ' + um(c.level.getThunderLevel(1) * 100) + ', marcada ' + dados().isRaining() + ', tempo ' + dados().getRainTime() + ', vê o céu ' + c.level.canSeeSky(onde(CLM.Y + 1)))
  p.push([120, () => {
    estado('6 s de chuva')
    c.ok('com chuva o servidor diz que chove', c.level.isRaining() && c.level.isRainingAt(onde(CLM.Y + 1)))
    c.igual('com chuva os zumbis ouvem 25 % menos', um(ouve(CLM.Y) * 10) / 10, 0.75)
  }])
  p.push([700, () => {
    v.chuva = alvo()
    console.info('[CLIMA] começo da primavera, meio-dia, sem roupa: ' + um(v.seco) + ' graus seco, ' + um(v.chuva) + ' depois de 35 s na chuva (molhado ' + molhado() + ' de 400)')
    c.ok('a chuva molha', molhado() > 200, molhado())
    c.ok('a chuva esfria', v.chuva < v.seco - 5, um(v.seco) + ' -> ' + um(v.chuva))
    cmd('fill ' + (CLM.X - 2) + ' ' + (CLM.Y + 3) + ' ' + (CLM.Z - 2) + ' ' + (CLM.X + 2) + ' ' + (CLM.Y + 3) + ' ' + (CLM.Z + 2) + ' stone')
    v.antes = molhado()
  }])
  p.push([100, () => {
    c.igual('debaixo de um teto a chuva não abafa', ouve(CLM.Y), 1)
    c.ok('debaixo de um teto o jogador seca', molhado() < v.antes, v.antes + ' -> ' + molhado())
    cmd('fill ' + (CLM.X - 2) + ' ' + (CLM.Y + 3) + ' ' + (CLM.Z - 2) + ' ' + (CLM.X + 2) + ' ' + (CLM.Y + 3) + ' ' + (CLM.Z + 2) + ' air')
    cmd('weather thunder 20000')
  }])
  p.push([160, () => {
    estado('8 s de tempestade')
    c.ok('a tempestade vale no servidor', !!c.level.isThundering())
    c.igual('na tempestade os zumbis ouvem 45 % menos', um(ouve(CLM.Y) * 100) / 100, 0.55)
    cmd('season set mid_winter'); cmd('weather rain 20000')
    c.level.getChunkSource().move(INT.bots.clima)      // o jogo só acumula neve onde sabe que há um jogador, e o de teste chega por teleporte sem avisar
  }])
  p.push([800, () => {
    var n = 0, x, z
    for (x = -7; x <= 7; x++) for (z = -7; z <= 7; z++) if (String(c.level.getBlock(CLM.X + x, CLM.Y, CLM.Z + z).id) == 'minecraft:snow') n++
    console.info('[CLIMA] inverno: ' + n + ' de 225 blocos com neve em 40 s; alvo ' + um(alvo()) + ' graus')
    c.ok('no inverno a neve se junta', n > 5, n)
    cmd('season set mid_spring'); cmd('weather rain 20000'); cmd('time set 13000')
    cmd('setblock ' + CLM.X + ' ' + CLM.Y + ' ' + (CLM.Z + 3) + ' minecraft:red_bed[part=foot,facing=south]'); cmd('setblock ' + CLM.X + ' ' + CLM.Y + ' ' + (CLM.Z + 4) + ' minecraft:red_bed[part=head,facing=south]')
    intLeva(INT.bots.clima, CLM.X, CLM.Y, CLM.Z + 2); intLimpa(c.level, CLM.X, CLM.Y, CLM.Z, 20)
  }])
  p.push([60, () => { v.cama = String(INT.bots.clima.startSleepInBed(new INT_BlockPos(CLM.X, CLM.Y, CLM.Z + 4))); v.deitou = !!INT.bots.clima.isSleeping() }])
  p.push([260, () => {
    c.ok('deitou na cama', v.deitou, v.cama + ', bloco ' + c.level.getBlock(CLM.X, CLM.Y, CLM.Z + 4).id + ', hora ' + c.level.getDayTime())
    c.ok('ao acordar a chuva termina', !dados().isRaining())
    intSai(c.server, 'clima')
    cmd('fill ' + (CLM.X - 7) + ' ' + (CLM.Y - 1) + ' ' + (CLM.Z - 7) + ' ' + (CLM.X + 7) + ' ' + (CLM.Y + 12) + ' ' + (CLM.Z + 7) + ' air')
    cmd('forceload remove ' + (CLM.X - 7) + ' ' + (CLM.Z - 7) + ' ' + (CLM.X + 7) + ' ' + (CLM.Z + 7)); cmd('weather clear'); cmd('time set 1000')
  }])
  p.push([5, () => { CLM_Ciclo.getSeasonSavedData(c.level).seasonCycleTicks = v.dia }])
  return p
})

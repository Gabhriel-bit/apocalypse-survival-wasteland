// SÓ NO SERVIDOR DE TESTE. Integração: em quanto tempo o frio congela, com o código do próprio Legendary Survival, no nível do mar.
// Cada caso parte do corpo já na temperatura do lugar, seco, e adianta o relógio do corpo de uma vez. A tabela sai em linhas "[FRIO]".

const FRI_Temp = Java.loadClass('sfiomn.legendarysurvivaloverhaul.api.temperature.TemperatureUtil')
const FRI_Cap = Java.loadClass('sfiomn.legendarysurvivaloverhaul.util.CapabilityUtil')
const FRI_Conf = Java.loadClass('sfiomn.legendarysurvivaloverhaul.config.Config$Baked')
const FRI_Fase = Java.loadClass('net.minecraftforge.event.TickEvent$Phase')
const FRI = { X: 2208, Y: 65, Z: 2008, CONGELA: 5, LIMITE: 12000 }

// estação, hora, roupa, como se molhou
const FRI_CASOS = [
  ['early_spring', 6000, '', 'chuva'], ['early_spring', 18000, '', 'chuva'], ['mid_spring', 18000, '', 'chuva'], ['early_spring', 18000, 'leather', 'chuva'],
  ['late_autumn', 18000, '', 'chuva'], ['late_autumn', 18000, 'leather', 'chuva'],
  ['early_winter', 6000, '', 'seco'], ['early_winter', 18000, '', 'seco'], ['mid_winter', 6000, '', 'seco'], ['mid_winter', 18000, '', 'seco'], ['mid_winter', 18000, 'leather', 'seco'],
  ['mid_winter', 6000, '', 'agua'], ['mid_winter', 6000, 'leather', 'agua']
]

intSuite('frio', c => {
  var cmd = q => c.server.runCommandSilent(q), um = n => Math.round(n * 10) / 10, p = [], v = c.v
  var mede = (como, peso) => {
    var j = INT.bots.frio, t = FRI_Cap.getTempCapability(j), m = FRI_Cap.getWetnessCapability(j), i, r = { em: -1 }
    FRI_Conf.wetMultiplier = peso; c.level.setRainLevel(0); m.setWetness(0); r.seco = Number(FRI_Temp.getPlayerTargetTemperature(j)); t.setTemperatureLevel(r.seco); r.min = r.seco
    if (como == 'chuva') c.level.setRainLevel(1); if (como == 'agua') m.setWetness(400)
    for (i = 1; i <= FRI.LIMITE && r.em < 0; i++) { if (como != 'seco') m.tickUpdate(j, c.level, FRI_Fase.END); t.tickUpdate(j, c.level, FRI_Fase.END); r.min = Math.min(r.min, Number(t.getTemperatureLevel())); if (r.min < FRI.CONGELA) r.em = i / 20 }
    r.molhado = Number(m.getWetness()); c.level.setRainLevel(0); m.setWetness(0); t.setTemperatureLevel(20); j.removeAllEffects(); j.setHealth(j.getMaxHealth()); return r
  }
  var diz = r => r.em < 0 ? 'nunca (mínimo ' + um(r.min) + ')' : um(r.em) + ' s'
  p.push([0, () => {
    v.peso = Number(FRI_Conf.wetMultiplier); c.igual('estar molhado esfria 5 graus', v.peso, -5); v.r = {}; v.a = {}
    intPlataforma(c.server, FRI.X, FRI.Y, FRI.Z, 7); cmd('fill ' + (FRI.X - 7) + ' ' + (FRI.Y + 13) + ' ' + (FRI.Z - 7) + ' ' + (FRI.X + 7) + ' ' + (FRI.Y + 100) + ' ' + (FRI.Z + 7) + ' air')
    cmd('fillbiome ' + (FRI.X - 8) + ' ' + (FRI.Y - 4) + ' ' + (FRI.Z - 8) + ' ' + (FRI.X + 8) + ' ' + (FRI.Y + 16) + ' ' + (FRI.Z + 8) + ' minecraft:plains')
    cmd('weather clear 100000'); intBot(c.server, 'frio', FRI.X, FRI.Y, FRI.Z)
  }])
  FRI_CASOS.forEach(e => {
    p.push([5, () => { cmd('time set ' + e[1]) }])
    p.push([5, () => { cmd('season set ' + e[0]); ['head helmet', 'chest chestplate', 'legs leggings', 'feet boots'].forEach(s => { s = s.split(' '); cmd('item replace entity frio armor.' + s[0] + ' with ' + (e[2] ? 'minecraft:' + e[2] + '_' + s[1] : 'air')) }) }])
    p.push([20, () => {
      var a = mede(e[3], -10), n = mede(e[3], -5); FRI_Conf.wetMultiplier = v.peso; v.r[e.join(' ')] = n; v.a[e.join(' ')] = a
      console.info('[FRIO] ' + e[0] + ' | ' + (e[1] == 6000 ? 'meio-dia' : 'meia-noite') + ' | ' + (e[2] || 'sem abrigo') + ' | ' + e[3] + ' | seco ' + um(n.seco) + ' | com -10: ' + diz(a) + ' | com -5: ' + diz(n) + ' | molhado ' + n.molhado)
      if (e[3] == 'chuva') c.ok('molha: ' + e.join(' '), n.molhado > 200 || n.em >= 0, n.molhado)
    }])
  })
  p.push([1, () => {
    ;['early_spring 6000  chuva', 'early_spring 18000  chuva', 'mid_spring 18000  chuva'].forEach(k => c.ok('na primavera a chuva não congela: ' + k, v.r[k].em < 0, diz(v.r[k])))
    // o frio seco do inverno não depende deste valor (quanto falta para congelar: suíte frio_inverno), e sair da água continua esfriando
    var seco = 'mid_winter 18000  seco', agua = 'mid_winter 6000  agua'
    c.igual('o inverno seco não muda', um(v.r[seco].min), um(v.a[seco].min))
    c.ok('sair da água no inverno esfria, menos que antes', v.r[agua].min < v.r[agua].seco - 1 && v.r[agua].min > v.a[agua].min, um(v.a[agua].min) + ' -> ' + um(v.r[agua].min) + ', seco ' + um(v.r[agua].seco))
    intSai(c.server, 'frio'); cmd('forceload remove ' + (FRI.X - 7) + ' ' + (FRI.Z - 7) + ' ' + (FRI.X + 7) + ' ' + (FRI.Z + 7)); cmd('season set early_spring'); cmd('weather clear'); cmd('time set 1000')
  }])
  return p
})

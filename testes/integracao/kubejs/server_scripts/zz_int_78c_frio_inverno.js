// SÓ NO SERVIDOR DE TESTE. Quanto o pleno inverno esfria quem está parado ao ar livre, com o código do próprio Legendary Survival (FRI_*: zz_int_78b_frio.js).
// Planície e montanha, dia e noite, sem abrigo e com couro, seco, molhado e sobre a neve e com neve caindo. Depois, quanto o inverno teria de baixar para
// congelar de noite quem está sem abrigo. Só mede: o valor da configuração volta ao fim. Linhas "[INVERNO]".
const FRV_Lugares = [['planicie', 'minecraft:plains', 65], ['montanha', 'minecraft:windswept_hills', 130], ['montanha nevada', 'minecraft:snowy_slopes', 160]]

intSuite('frio_inverno', c => {
  var cmd = q => c.server.runCommandSilent(q), um = n => Math.round(n * 10) / 10, p = [], v = c.v, X = FRI.X + 64, Z = FRI.Z
  // parte de um corpo a 20 graus, como quem sai de casa; até 20 minutos
  var mede = (molhado, cai) => {
    var j = INT.bots.inverno, t = FRI_Cap.getTempCapability(j), m = FRI_Cap.getWetnessCapability(j), i, r = { em: -1, min: 20 }
    c.level.setRainLevel(cai ? 1 : 0); m.setWetness(molhado ? 400 : 0); r.alvo = Number(FRI_Temp.getPlayerTargetTemperature(j)); t.setTemperatureLevel(20)
    for (i = 1; i <= 24000 && r.em < 0; i++) { if (molhado) m.tickUpdate(j, c.level, FRI_Fase.END); t.tickUpdate(j, c.level, FRI_Fase.END); r.min = Math.min(r.min, Number(t.getTemperatureLevel())); if (r.min < FRI.CONGELA) r.em = i / 20 }
    c.level.setRainLevel(0); m.setWetness(0); t.setTemperatureLevel(20); j.removeAllEffects(); j.setHealth(j.getMaxHealth()); return r
  }
  var diz = r => (r.em < 0 ? 'nunca' : um(r.em) + ' s') + ' (alvo ' + um(r.alvo) + ', mínimo ' + um(r.min) + ')'
  var veste = couro => ['head helmet', 'chest chestplate', 'legs leggings', 'feet boots'].forEach(s => { s = s.split(' '); cmd('item replace entity inverno armor.' + s[0] + ' with ' + (couro ? 'minecraft:leather_' + s[1] : 'air')) })
  var chao = (y, bloco) => cmd('fill ' + (X - 3) + ' ' + (y - 1) + ' ' + (Z - 3) + ' ' + (X + 3) + ' ' + (y - 1) + ' ' + (Z + 3) + ' ' + bloco)
  p.push([0, () => { v.inverno = Number(FRI_Conf.ssMidWinterModifier); v.n = 0; v.frios = 0; cmd('weather clear 100000') }])
  FRV_Lugares.forEach((l, k) => {
    p.push([5, () => {
      intPlataforma(c.server, X, l[2], Z, 7); if (l[2] < 100) cmd('fill ' + (X - 7) + ' ' + (l[2] + 13) + ' ' + (Z - 7) + ' ' + (X + 7) + ' ' + (l[2] + 100) + ' ' + (Z + 7) + ' air')
      cmd('fillbiome ' + (X - 8) + ' ' + (l[2] - 4) + ' ' + (Z - 8) + ' ' + (X + 8) + ' ' + (l[2] + 16) + ' ' + (Z + 8) + ' ' + l[1])
      if (k == 0) intBot(c.server, 'inverno', X, l[2], Z); else intLeva(INT.bots.inverno, X, l[2], Z)
    }])
    ;[6000, 18000].forEach(hora => {
      p.push([5, () => { cmd('time set ' + hora) }])
      p.push([20, () => { cmd('season set mid_winter') }])
      ;['seco', 'molhado', 'neve', 'nevando'].forEach(como => ['', 'couro'].forEach(roupa => {
        p.push([5, () => { veste(roupa != ''); chao(l[2], como == 'neve' ? 'snow_block' : 'stone') }])
        p.push([10, () => {
          var r = mede(como == 'molhado', como == 'nevando'); v.n++; if (r.em >= 0) v.frios++
          console.info('[INVERNO] ' + l[0] + ' | ' + (hora == 6000 ? 'dia' : 'noite') + ' | ' + como + ' | ' + (roupa || 'sem abrigo') + ' | ' + diz(r))
        }])
      }))
    })
    // de noite e seco: de grau em grau, até o couro também congelar
    p.push([5, () => { chao(l[2], 'stone') }])
    ;['', 'couro'].forEach(roupa => {
      p.push([5, () => { veste(roupa != '') }])
      p.push([10, () => {
        var a = [], b, r
        for (b = 1; b <= 16; b++) { FRI_Conf.ssMidWinterModifier = v.inverno - b; r = mede(false, false); a.push((v.inverno - b) + ': ' + (r.em < 0 ? 'nunca' : um(r.em) + ' s')); if (r.em >= 0 && r.em < 60) break }
        FRI_Conf.ssMidWinterModifier = v.inverno; console.info('[INVERNO] conta | ' + l[0] + ' | noite, seco | ' + (roupa || 'sem abrigo') + ' | ' + a.join(', '))
      }])
    })
  })
  p.push([1, () => {
    FRI_Conf.ssMidWinterModifier = v.inverno; c.igual('mediu todos os casos', v.n, 48); c.igual('o valor do inverno voltou', Number(FRI_Conf.ssMidWinterModifier), v.inverno)
    console.info('[INVERNO] congelam ' + v.frios + ' de ' + v.n + ' com o inverno em ' + v.inverno)
    intSai(c.server, 'inverno'); cmd('season set early_spring'); cmd('time set 1000')
  }])
  return p
})

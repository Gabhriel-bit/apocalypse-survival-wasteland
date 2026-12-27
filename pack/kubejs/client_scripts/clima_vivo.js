// O que o clima deixa ver e ouvir de perto: goteiras nos beirais durante a chuva e um pouco depois, vapor no chão quando o sol volta,
// cinza no ar perto de Cinder Gap, e vento e trovão distante antes de a chuva chegar. E o que cada estação põe no ar: folhas no outono,
// poeira no verão, pólen na primavera e a neve que o vento tira dos telhados no inverno.
// Só no cliente e só partículas e sons que o jogo e o Weather2 já têm. O nível é a opção "Partículas" do jogo: todas, reduzidas ou mínimas (nada).
var CV = { n: 0, moja: 0, viene: 0, trueno: false, prox: 0, frio: false, epoca: '', erro: false, cuenta: { gota: 0, vapor: 0, ceniza: 0, epoca: 0 } }
var CV_NIVEL = [1, 0.4, 0]
// o molhado sobe em 60 s de chuva e seca em 90 s
function cvMoja(m, lluvia, ticks) { return Math.max(0, Math.min(1, m + (lluvia ? ticks / 1200 : -ticks / 1800))) }
// quantas tentativas nesta volta: a parte que não chega a um inteiro sai na sorte
function cvVeces(q, azar) { return Math.floor(q) + (azar < q - Math.floor(q) ? 1 : 0) }
// beiral: o teto termina e o vizinho está pelo menos dois blocos abaixo; e perto da altura do jogador, para não gastar no que não se vê
function cvAlero(alto, vecino, y) { return alto - vecino >= 2 && alto > y - 6 && alto < y + 20 }
// cinza: cheia até 200 blocos do centro, some a 420
function cvCeniza(d) { return d <= 200 ? 1 : d >= 420 ? 0 : (420 - d) / 220 }
// quantas por volta (10 voltas por segundo): folhas duram uns 8 s, então ficam perto de 30 no ar
var CV_EPOCA = { SPRING: 0.5, SUMMER: 1.2, AUTUMN: 0.4, WINTER: 1.5 }
var CV_FOLHA = [[0.72, 0.36, 0.12], [0.80, 0.52, 0.16], [0.58, 0.26, 0.10], [0.46, 0.34, 0.18]]
// a poeira e o pólen só com sol e seco; as folhas a qualquer hora, menos na chuva
function cvEpoca(e, llueve, sol) { return llueve || (!sol && (e == 'SUMMER' || e == 'SPRING')) ? 0 : CV_EPOCA[e] || 0 }
function cvSol(hora) { return hora > 500 && hora < 11500 }

if (typeof module === 'undefined') {
  var CV_HM = Java.loadClass('net.minecraft.world.level.levelgen.Heightmap$Types'), CV_PT = Java.loadClass('net.minecraft.core.particles.ParticleTypes'), CV_SH = Java.loadClass('sereneseasons.season.SeasonHooks')
  var CV_Son = Java.loadClass('net.minecraft.client.resources.sounds.SimpleSoundInstance'), CV_At = Java.loadClass('net.minecraft.client.resources.sounds.SoundInstance$Attenuation'), CV_Cat = Java.loadClass('net.minecraft.sounds.SoundSource'), CV_Az = Java.loadClass('net.minecraft.util.RandomSource'), CV_RL = Java.loadClass('net.minecraft.resources.ResourceLocation')
  var CV_LADO = [[1, 0], [-1, 0], [0, 1], [0, -1]]
  var cvSon = (a, b, vol, tono, x, y, z) => { Client.soundManager.play(new CV_Son(new CV_RL(a, b), CV_Cat.WEATHER, vol, tono, CV_Az.create(), false, 0, CV_At.LINEAR, x, y, z, false)) }
  var cvPunto = (v, r) => Math.floor(v + (Math.random() * 2 - 1) * r)
  var cvGotas = (lv, px, py, pz, q) => {
    var i, x, z, h, d
    for (i = cvVeces(q, Math.random()); i > 0; i--) {
      x = cvPunto(px, 13); z = cvPunto(pz, 13); d = CV_LADO[Math.floor(Math.random() * 4)]; h = Number(lv.getHeight(CV_HM.MOTION_BLOCKING, x, z))
      if (!cvAlero(h, Number(lv.getHeight(CV_HM.MOTION_BLOCKING, x + d[0], z + d[1])), py)) continue
      lv.addParticle(CV_PT.FALLING_WATER, x + 0.5 + d[0] * 0.57 + (d[1] ? Math.random() - 0.5 : 0), h - 0.95, z + 0.5 + d[1] * 0.57 + (d[0] ? Math.random() - 0.5 : 0), 0, 0, 0); CV.cuenta.gota++
    }
  }
  var cvVapor = (lv, px, py, pz, q) => {
    var i, x, z, h
    for (i = cvVeces(q, Math.random()); i > 0; i--) {
      x = cvPunto(px, 15); z = cvPunto(pz, 15); h = Number(lv.getHeight(CV_HM.MOTION_BLOCKING, x, z)); if (Math.abs(h - py) > 8) continue
      lv.addParticle(CV_PT.CLOUD, x + Math.random(), h + 0.15, z + Math.random(), 0, 0.025, 0); CV.cuenta.vapor++
    }
  }
  var cvCae = (lv, px, py, pz, q) => {
    var i, x, y, z
    for (i = cvVeces(q, Math.random()); i > 0; i--) {
      x = px + (Math.random() * 2 - 1) * 14; z = pz + (Math.random() * 2 - 1) * 14; y = py + Math.random() * 11 - 1
      if (y < Number(lv.getHeight(CV_HM.MOTION_BLOCKING, Math.floor(x), Math.floor(z)))) continue      // debaixo de teto não cai
      lv.addParticle(Math.random() < 0.6 ? CV_PT.WHITE_ASH : CV_PT.ASH, x, y, z, 0, 0, 0); CV.cuenta.ceniza++
    }
  }
  var CV_SE = Java.loadClass('sereneseasons.api.season.SeasonHelper'), CV_Po = Java.loadClass('net.minecraft.core.particles.DustParticleOptions'), CV_V3 = Java.loadClass('org.joml.Vector3f'), CV_BP = Java.loadClass('net.minecraft.core.BlockPos')
  var CV_Fx = Java.loadClass('extendedrenderer.particle.entity.ParticleTexFX'), CV_Reg = Java.loadClass('extendedrenderer.particle.ParticleRegistry'), CV_Cena = Java.loadClass('weather2.client.SceneEnhancer')
  var CV_PO = { SUMMER: new CV_Po(new CV_V3(0.74, 0.62, 0.42), 0.55), SPRING: new CV_Po(new CV_V3(0.80, 0.84, 0.52), 0.4) }
  var cvAr = (lv, px, py, pz, e, q) => {
    var i, x, y, z, h, c, d, f
    for (i = cvVeces(q, Math.random()); i > 0; i--) {
      x = px + (Math.random() * 2 - 1) * 16; z = pz + (Math.random() * 2 - 1) * 16; h = Number(lv.getHeight(CV_HM.MOTION_BLOCKING, Math.floor(x), Math.floor(z)))
      if (e == 'WINTER') {      // só da borda de um telhado que já tem neve
        d = CV_LADO[Math.floor(Math.random() * 4)]; if (!cvAlero(h, Number(lv.getHeight(CV_HM.MOTION_BLOCKING, Math.floor(x) + d[0], Math.floor(z) + d[1])), py)) continue
        if (String(lv.getBlockState(CV_BP.containing(x, h, z)).getBlock()).indexOf('snow') < 0 && String(lv.getBlockState(CV_BP.containing(x, h - 1, z)).getBlock()).indexOf('snow') < 0) continue
        lv.addParticle(CV_PT.SNOWFLAKE, x + d[0] * 0.6, h + 0.2, z + d[1] * 0.6, d[0] * 0.06, 0.01, d[1] * 0.06)
      } else if (e == 'AUTUMN') {
        y = py + 3 + Math.random() * 9; if (y < h) continue
        c = CV_FOLHA[Math.floor(Math.random() * 4)]; f = new CV_Fx(lv, x, y, z, 0, 0, 0, CV_Reg.leaf); CV_Cena.particleBehavior.initParticleLeaf(f, 0.5); f.setColor(c[0], c[1], c[2]); f.spawnAsWeatherEffect()
      } else { y = py + Math.random() * (e == 'SUMMER' ? 4 : 7) - 0.5; if (y < h) continue; lv.addParticle(CV_PO[e], x, y, z, 0, 0, 0) }
      CV.cuenta.epoca++
    }
  }
  NetworkEvents.dataReceived('apoc_clima', event => { CV.viene = event.data.getInt('s') * 20; CV.trueno = event.data.getInt('t') == 1; CV.prox = 0 })
  ClientEvents.tick(event => {
    if (CV.erro || ++CV.n % 2) return
    try {
      var p = Client.player, lv = Client.level, px, py, pz, k, llueve, g, a
      if (!p || !lv || Client.isPaused() || String(lv.dimension) != 'minecraft:overworld') return
      px = Number(p.getX()); py = Number(p.getY()); pz = Number(p.getZ()); llueve = Number(lv.getRainLevel(1)) > 0.2; k = CV_NIVEL[Number(Client.options.particles().get().getId())]
      if (CV.n % 40 == 0) { CV.frio = !!CV_SH.coldEnoughToSnowSeasonal(lv, p.blockPosition()); CV.epoca = String(CV_SE.getSeasonState(lv).getSeason()) }
      CV.moja = CV.frio ? 0 : cvMoja(CV.moja, llueve, 2)
      if (CV.moja > 0.05 && k) { cvGotas(lv, px, py, pz, 9 * CV.moja * k); if (!llueve && cvSol(Number(lv.getDayTime()) % 24000)) cvVapor(lv, px, py, pz, 0.5 * CV.moja * k) }
      g = typeof MJ != 'undefined' && MJ.valle && MJ.valle.pueblos ? MJ.valle.pueblos.gap : null
      if (g && !llueve && k) { a = cvCeniza(Math.sqrt(Math.pow(Number(g[0]) - px, 2) + Math.pow(Number(g[1]) - pz, 2))); if (a > 0) cvCae(lv, px, py, pz, 4 * a * k) }
      a = k * cvEpoca(CV.epoca, llueve, cvSol(Number(lv.getDayTime()) % 24000)); if (a > 0) cvAr(lv, px, py, pz, CV.epoca, a)
      if (CV.viene <= 0) return
      CV.viene -= 2
      if (llueve) { CV.viene = 0; return }
      if (CV.n < CV.prox) return
      a = Math.random() * 6.283185; CV.prox = CV.n + 160 + Math.floor(Math.random() * 160)
      if (CV.trueno && Math.random() < 0.6) cvSon('minecraft', 'entity.lightning_bolt.thunder', 0.3, 0.55 + Math.random() * 0.15, px + 12 * Math.cos(a), py + 6, pz + 12 * Math.sin(a))
      else cvSon('weather2', 'env.wind_calm', 0.5, 0.8 + Math.random() * 0.3, px + 8 * Math.cos(a), py + 3, pz + 8 * Math.sin(a))
    } catch (e) { CV.erro = true; console.error('clima vivo: ' + e) }
  })
  global.climaVivo = () => 'wet ' + CV.moja.toFixed(2) + ' cold ' + CV.frio + ' rain in ' + CV.viene + ' drips ' + CV.cuenta.gota + ' steam ' + CV.cuenta.vapor + ' ash ' + CV.cuenta.ceniza + ' ' + CV.epoca + ' ' + CV.cuenta.epoca + ' error ' + CV.erro
} else module.exports = { cvMoja: cvMoja, cvVeces: cvVeces, cvAlero: cvAlero, cvCeniza: cvCeniza, cvSol: cvSol, cvEpoca: cvEpoca }

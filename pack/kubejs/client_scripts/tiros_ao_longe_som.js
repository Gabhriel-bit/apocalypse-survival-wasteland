// Tiros ao longe, no ouvido de cada um: o servidor diz o ponto e a série; aqui cada tiro sai do lado certo, com a gravação de perto ou de longe.
// Categoria Ambiente: baixa ou some pelo volume das opções do jogo. Nunca a mesma gravação duas vezes seguidas.
var TIS = { fila: [], n: 0, ult: {}, erro: false, tocou: 0 }
// distância -> gravação e volume. Puro.
function tisComo(d) { return d < 175 ? { g: 'perto', v: Math.max(0.55, 1 - (d - 90) / 190) } : { g: 'longe', v: Math.max(0.25, 0.8 - (d - 175) / 420) } }
function tisQual(arma, g, ult, a) { var k = arma + '.' + g, i = 1 + Math.floor(a * 3) % 3; if (ult[k] == i) i = 1 + i % 3; ult[k] = i; return k + i }

if (typeof module === 'undefined') {
  var TIS_Son = Java.loadClass('net.minecraft.client.resources.sounds.SimpleSoundInstance'), TIS_At = Java.loadClass('net.minecraft.client.resources.sounds.SoundInstance$Attenuation'), TIS_Cat = Java.loadClass('net.minecraft.sounds.SoundSource'), TIS_Az = Java.loadClass('net.minecraft.util.RandomSource'), TIS_RL = Java.loadClass('net.minecraft.resources.ResourceLocation')
  NetworkEvents.dataReceived('apoc_tiros', event => {
    try {
      var d = event.data, x = Number(d.getInt('x')), z = Number(d.getInt('z')), a = Number(d.getDouble('l'))
      // o segundo atirador fica a uns 40 blocos, para o lado
      JSON.parse(String(d.getString('s'))).forEach(q => { TIS.fila.push({ t: TIS.n + Math.round(q[0] * 20), arma: q[1], x: x - (q[2] ? 40 * Math.sin(a) : 0), z: z + (q[2] ? 40 * Math.cos(a) : 0) }) })
    } catch (e) { console.error('tiros ao longe: ' + e) }
  })
  ClientEvents.tick(event => {
    TIS.n++
    if (!TIS.fila.length || TIS.erro) return
    try {
      var p = Client.player, resta = [], fora = !p || !Client.level || String(Client.level.dimension) != 'minecraft:overworld'
      if (fora) { TIS.fila = []; return }
      TIS.fila.forEach(q => {
        if (q.t > TIS.n) { resta.push(q); return }
        var dx = q.x - Number(p.x), dz = q.z - Number(p.z), d = Math.max(1, Math.sqrt(dx * dx + dz * dz)), c = tisComo(d), id = tisQual(q.arma, c.g, TIS.ult, Math.random())
        Client.soundManager.play(new TIS_Son(new TIS_RL('apocalypse_tiros', id), TIS_Cat.AMBIENT, c.v, 0.94 + Math.random() * 0.1, TIS_Az.create(), false, 0, TIS_At.LINEAR, Number(p.x) + 16 * dx / d, Number(p.y) + 3, Number(p.z) + 16 * dz / d, false)); TIS.tocou++
      })
      TIS.fila = resta
    } catch (e) { TIS.erro = true; console.error('tiros ao longe: ' + e) }
  })
  global.tirosSom = () => 'played ' + TIS.tocou + ' queued ' + TIS.fila.length + ' error ' + TIS.erro
} else module.exports = { tisComo: tisComo, tisQual: tisQual }

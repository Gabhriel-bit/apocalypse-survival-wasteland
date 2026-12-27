// SÓ NO SERVIDOR DE TESTE. Mod próprio "infectados" num servidor dedicado, com mobs de verdade: o que ele muda no zumbi comum
// (partes que caem e o que isso custa a ele), o que não pode mudar nos especiais, e o que fica guardado no mundo.
// O jar vai em testes/integracao/mods/ (fora do git); quem compila é mods-propios/infectados/gerador/gera.py.

intSuite('infectados', c => {
  var X = 1700, Y = 200, Z = 1700, ESPECIAL = 'rottencreatures:mummy'
  var TEM = Platform.isLoaded('infectados')
  if (!TEM) return [[0, () => c.ok('o mod infectados está no servidor', false, 'falta o jar em testes/integracao/mods')]]
  var ATR = Java.loadClass('net.minecraft.world.entity.ai.attributes.Attributes'), VAZIO = Java.loadClass('net.minecraft.world.item.ItemStack').EMPTY
  var CORPO = Java.loadClass('net.minecraft.world.entity.EquipmentSlot').values(), DATOS = Java.loadClass('apocalypse.infectados.Datos')
  // pelo mod e não por getPersistentData(): no KubeJS esse nome é outro lugar, sempre vazio para nós
  var MIEMBROS = Java.loadClass('apocalypse.infectados.Miembros'), QUIEN = Java.loadClass('apocalypse.infectados.Quien')
  var vel = e => Number(e.getAttributeValue(ATR.MOVEMENT_SPEED)), dano = e => Number(e.getAttributeValue(ATR.ATTACK_DAMAGE))
  var falta = e => Number(MIEMBROS.falta(e)), oficio = e => String(DATOS.personas[QUIEN.persona(e)].oficio)
  var perto = (a, b) => Math.abs(a - b) < 0.01
  var nasce = (id, dx, nbt) => {
    var n = { NoAI: true, PersistenceRequired: true, Rotation: [0, 0] }
    Object.keys(nbt || {}).forEach(k => { n[k] = nbt[k] })
    var e = intMob(c.level, id, X + dx, Y, Z, n)
    for (var i = 0; i < CORPO.length; i++) e.setItemSlot(CORPO[i], VAZIO)      // o equipamento sorteado mudaria a conta do dano
    return e
  }
  var corta = (e, peca) => c.server.runCommandSilent('infectados corta ' + e.getStringUuid() + ' ' + peca)
  // o bot fica a 2 blocos, de frente, e mira na altura pedida; o golpe vale `parte` da vida máxima
  var bate = (e, altura, parte) => {
    var p = INT.bots.BotInfectado
    p.setPositionAndRotation(e.getX(), e.getY(), e.getZ() + 2, 180, Math.atan2(1.62 - altura, 2) * 180 / Math.PI)
    p.setYaw(180); p.setPitch(Math.atan2(1.62 - altura, 2) * 180 / Math.PI)      // a linha de cima só leva a posição: sem esta o bot olha reto e acerta a cabeça
    e.invulnerableTime = 0
    var o = p.getEyePosition(), d = p.getLookAngle()
    c.v.mira = 'olho ' + (Number(o.y()) - Number(e.getY())).toFixed(2) + ', direção ' + [d.x(), d.y(), d.z()].map(n => Number(n).toFixed(2)).join(' ') + ', distância ' + (Number(o.z()) - Number(e.getZ())).toFixed(2) + ', corpo a ' + Number(e.yBodyRot).toFixed(0) + '°, ' + oficio(e)
    e.attack(c.level.damageSources().playerAttack(p), Number(e.getMaxHealth()) * parte)
  }
  return [
    [0, () => { intPlataforma(c.server, X, Y, Z, 14); intBot(c.server, 'BotInfectado', X, Y, Z + 2) }],
    [40, () => {
      c.v.z = [0, 1, 2, 3, 4, 5].map(i => nasce('minecraft:zombie', i * 2 - 10, { IsBaby: false }))
      c.v.esp = nasce(ESPECIAL, 4)
      c.v.bebe = nasce('minecraft:zombie', 6, { IsBaby: true })
      c.v.sold = nasce('minecraft:zombie', 8, { IsBaby: false, ForgeData: { infectados_oficio: 'soldado' } })
      c.v.ruim = nasce('minecraft:zombie', 10, { IsBaby: false, ForgeData: { infectados_oficio: 'nao_existe' } })
    }],
    // o comando só acha o mob quando o chunk termina de ativar, e isso leva de 5 a 20 ticks ou mais
    [10, () => {
      c.v.voltas = (c.v.voltas || 0) + 1
      var ache = intPerto(c.level, X, Y, Z, 14).map(e => String(e.getStringUuid()))
      if (c.v.voltas < 20 && !c.v.z.every(e => ache.indexOf(String(e.getStringUuid())) >= 0)) c.i--
    }],
    [5, () => {
      var z = c.v.z[0], v0 = vel(z), alto = Number(z.getBbHeight())
      c.igual('zumbi inteiro ao nascer', falta(z), 0)
      // o TaCZ conta como tiro na cabeça 25 cm para cima e para baixo dos olhos: eles têm de estar onde a cara é desenhada
      c.ok('os olhos ficam na altura da cara desenhada', perto(z.getEyeHeight(), 1.5), String(z.getEyeHeight()))
      c.ok('os do bebê não mudam', perto(c.v.bebe.getEyeHeight(), 0.93), String(c.v.bebe.getEyeHeight()))
      corta(z, 7)
      c.ok('sem uma perna anda na metade da velocidade', perto(vel(z) / v0, 0.5), v0 + ' -> ' + vel(z))
      c.ok('sem uma perna os olhos descem com ele', perto(z.getEyeHeight(), 0.38), String(z.getEyeHeight()))
      c.ok('sem uma perna fica baixo', Number(z.getBbHeight()) < 0.8 && alto > 1.8, alto + ' -> ' + z.getBbHeight())
      corta(z, 9)
      c.ok('sem as duas pernas perde 62 % da velocidade', perto(vel(z) / v0, 0.38), v0 + ' -> ' + vel(z))
      var n = falta(z)
      corta(z, 9)
      c.ok('a mesma perna não cai duas vezes', n == 640 && falta(z) == n, n + ' -> ' + falta(z))
    }],
    [1, () => {
      var z = c.v.z[1], d0 = dano(z), v0 = vel(z)
      corta(z, 3)
      c.ok('sem um antebraço bate 35 % mais fraco', perto(dano(z) / d0, 0.65), d0 + ' -> ' + dano(z))
      corta(z, 5)
      c.ok('sem os dois bate 60 % mais fraco', perto(dano(z) / d0, 0.4), d0 + ' -> ' + dano(z))
      c.ok('perder os braços não muda a velocidade', perto(vel(z), v0), v0 + ' -> ' + vel(z))
    }],
    [1, () => {
      var z = c.v.z[2], vida = Number(z.getHealth())
      bate(z, 1.75, 0.6)
      c.ok('60 % da vida na cabeça mata', !z.isAlive() || Number(z.getHealth()) <= 0, vida + ' -> ' + z.getHealth())
      c.igual('e a cabeça cai', falta(z), 2)
      z = c.v.z[3]; vida = Number(z.getHealth())
      // a 2 blocos, mirar em 1,15 passa pelo queixo antes de chegar ao peito, porque o zumbi anda curvado; 0,90 dá sempre no tronco
      bate(z, 0.9, 0.6)
      c.ok('o mesmo golpe no peito não mata', z.isAlive() && Number(z.getHealth()) > 0 && Number(z.getHealth()) < vida, vida + ' -> ' + z.getHealth() + ' (' + c.v.mira + ')')
      c.igual('e nada cai', falta(z), 0)
    }],
    [1, () => {
      var z = c.v.z[4]
      z.invulnerableTime = 0
      z.attack(c.level.damageSources().explosion(null, null), Number(z.getMaxHealth()) * 0.7)
      var f = falta(z), n = 0
      for (var i = 0; i < 10; i++) if (f >> i & 1) n++
      c.ok('explosão forte arranca um ou dois membros, nunca a cabeça', n >= 1 && n <= 2 && !(f & 2), 'peças ' + f)
    }],
    [1, () => {
      var e = c.v.esp, v0 = vel(e), d0 = dano(e)
      corta(e, 7)
      bate(e, 1.75, 0.45)
      c.igual('especial não perde partes', falta(e), 0)
      c.ok('especial mantém velocidade e dano', perto(vel(e), v0) && perto(dano(e), d0), v0 + ' ' + d0 + ' -> ' + vel(e) + ' ' + dano(e))
      c.ok('45 % da vida na cabeça não mata um especial', e.isAlive() && Number(e.getHealth()) > 0, 'vida ' + e.getHealth())
      bate(c.v.bebe, 0.85, 0.5)
      c.igual('zumbi bebê não perde partes', falta(c.v.bebe), 0)
    }],
    [1, () => {
      c.ok('quem coloca o mob pode pedir a profissão', oficio(c.v.sold).indexOf('soldado') == 0, oficio(c.v.sold))
      c.ok('profissão que não existe não quebra', c.v.ruim.isAlive())
      // salvar e carregar: o que caiu continua caído e continua custando velocidade
      var z = c.v.z[1], Tag = Java.loadClass('net.minecraft.nbt.CompoundTag'), t = new Tag(), v = vel(c.v.z[3])
      corta(z, 7)
      z.saveWithoutId(t); t.remove('UUID')
      var n = c.level.createEntity('minecraft:zombie')
      n.load(t); n.setPos(X, Y, Z - 6); n.spawn()
      c.v.novo = n; c.v.guardado = falta(z)
      c.ok('ao carregar o mundo continua sem as mesmas partes', c.v.guardado == 168 && falta(n) == 168, c.v.guardado + ' -> ' + falta(n))
      c.ok('e continua mais lento', perto(vel(n), vel(z)), vel(z) + ' -> ' + vel(n))
    }],
    // as duas opções do servidor, trocadas em memória e devolvidas no fim
    [1, () => {
      var R = Java.loadClass('apocalypse.infectados.Reglas'), z = c.v.z[5], v0 = vel(z)
      c.ok('de fábrica: perde partes, cabeça com 40 % da vida', R.PARTES.get() == true && perto(Number(R.CABEZA.get()), 0.4), R.PARTES.get() + ' ' + R.CABEZA.get())
      try {
        R.PARTES.set(false)
        corta(z, 7); bate(z, 1.75, 0.45)
        c.ok('com limbLoss=false nada cai e a cabeça não mata', falta(z) == 0 && z.isAlive() && Number(z.getHealth()) > 0 && perto(vel(z), v0), 'peças ' + falta(z) + ' vida ' + z.getHealth())
        R.PARTES.set(true); R.CABEZA.set(0.9)
        z.setHealth(z.getMaxHealth()); bate(z, 1.75, 0.6)
        c.ok('com headDamage=0.9, 60 % na cabeça não mata', falta(z) == 0 && z.isAlive() && Number(z.getHealth()) > 0, 'peças ' + falta(z) + ' vida ' + z.getHealth())
      } finally { R.PARTES.set(true); R.CABEZA.set(0.4) }
    }],
    [1, () => { intLimpa(c.level, X, Y, Z, 16); intSai(c.server, 'BotInfectado') }]
  ]
})

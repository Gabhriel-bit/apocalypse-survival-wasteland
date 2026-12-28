// Criar ou abrir um mundo sem fechar o jogo: Lost Cities não pode usar a semente do mundo anterior.  node --test testes/unit/mundo_sem_dados_do_anterior.test.js
const { test } = require('node:test'), as = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path')
const guion = fs.readFileSync(path.join(__dirname, '../../pack/kubejs/startup_scripts/valle_nace.js'), 'utf8')

// O jogo com o que importa de Lost Cities 7.5.13: os dados são montados no primeiro uso, ficam até alguém os jogar fora, e a saída do jogador só marca que estão velhos
function jogo(codigo) {
  const ouve = {}, erros = [], usadas = []; let info = null, marca = 0, vista = -1, aberto = null
  const limpa = () => { info = null; vista = marca }, dados = w => { if (vista != marca) limpa(); return info = info || { semente: w.semente } }
  const Java = { loadClass: n => n == 'mcjty.lostcities.setup.Registration' ? { LOSTCITY_FEATURE: { get: () => ({ cleanUp: limpa, getDimensionInfo: dados }) } } : function (x, y, z) { this.p = [x, y, z] } }
  const global = { valleNace: lv => { usadas.push(dados(lv).semente); return [0, 90, 0] }, valleOtra: () => {} }
  vm.runInNewContext(codigo, { ForgeEvents: { onEvent: (n, f) => { (ouve[n.split(/[.$]/).pop()] = ouve[n.split(/[.$]/).pop()] || []).push(f) } }, Java, global, console: { error: e => erros.push(String(e)), info() {} } })
  const solta = (n, e) => (ouve[n] || []).forEach(f => f(e))
  return {
    erros, usadas,
    abre(semente, novo) {
      aberto = { semente, isClientSide: () => false, setDefaultSpawnPos() {} }; solta('ServerAboutToStartEvent', {})
      if (novo) { let cancelado = false; solta('CreateSpawnPosition', { getLevel: () => aberto, setCanceled: v => { cancelado = v } }); if (!cancelado) { marca++; dados(aberto) } }      // o de Lost Cities corre depois, e só se ninguém cancelou
      solta('Load', { getLevel: () => aberto }); return dados(aberto).semente
    },
    sai(chunkPelaMetade) { marca++; if (chunkPelaMetade) dados(aberto); aberto = null }
  }
}
test('o segundo mundo da mesma sessão nasce com a sua própria semente', () => {
  const j = jogo(guion); as.equal(j.abre(1, true), 1); j.sai(true); as.equal(j.abre(2, true), 2); j.sai(false); as.equal(j.abre(3, true), 3); as.deepEqual(j.usadas, [1, 2, 3]); as.deepEqual(j.erros, [])
})
test('voltar a um mundo que já existe também não traz os dados do outro', () => {
  const j = jogo(guion); j.abre(1, true); j.sai(true); as.equal(j.abre(2, false), 2); j.sai(true); as.equal(j.abre(1, false), 1); as.deepEqual(j.erros, [])
})
test('esta prova vê o defeito: sem a limpeza, o mundo novo herda a semente', () => {
  const j = jogo(guion.replace('.cleanUp()', '')); j.abre(1, true); j.sai(true); as.equal(j.abre(2, true), 1)
  const k = jogo(guion.replace('.cleanUp()', '')); k.abre(1, true); k.sai(false); as.equal(k.abre(2, true), 2)      // por isso só acontecia às vezes
})

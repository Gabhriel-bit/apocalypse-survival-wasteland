// O tiro na cara do Mutant Brute. O TaCZ julga a cabeça onde a bala entra na caixa do mob, 25 cm acima e abaixo dos olhos. A caixa dele tem 3,4 m de
// largura e a cara desenhada fica mais de um metro para dentro: de perto, mirando para cima, a bala entra bem abaixo da cara e contava como corpo.
// Para um tipo com caixa própria o TaCZ usa essa caixa. A de cima fica onde estava; a de baixo desce até onde entra um tiro a 3 m, ainda sobre a cabeça desenhada.
// Os outros são estreitos e não precisam: a altura dos olhos deles está no mod infectados (Tipos.java). Vida e dano não mudam.
const CMB = { BAIXO: 2.15, ALTO: 3.07, TIPO: 'mutantszombies:mutant_brute', tick: 0 }
function cmbTexto() { return CMB.TIPO + ' [-3, ' + CMB.BAIXO + ', -3, 3, ' + CMB.ALTO + ', 3]' }

if (typeof module === 'undefined') {
  var CMB_Tacz = Java.loadClass('com.tacz.guns.config.util.HeadShotAABBConfigRead'), CMB_ID = new (Java.loadClass('net.minecraft.resources.ResourceLocation'))(CMB.TIPO)
  // o TaCZ esvazia a lista sempre que relê a configuração dele; o que o dono do servidor puser lá para este tipo vale mais
  var cmbPoe = () => { if (CMB_Tacz.getAABB(CMB_ID) == null) CMB_Tacz.addCheck(cmbTexto()) }
  ServerEvents.loaded(event => { cmbPoe() })
  ServerEvents.tick(event => { if (++CMB.tick % 100 == 0) cmbPoe() })
} else module.exports = { CMB: CMB, cmbTexto: cmbTexto }

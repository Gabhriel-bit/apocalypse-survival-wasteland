// Em que capítulo o livro abre e o que fica à vista. O mod abre sempre no primeiro capítulo visível: aqui, o da história.
var RES = [], L, F
function confere(c, m) { if (!c) RES.push(m) }
function pinta(q, ms) { var n = Math.max(1, Math.round(ms / 17)), i; for (i = 0; i < n; i++) { RELOJ += 17; PINTA({ getScreen: function () { return new Pantalla(q) }, getMouseX: function () { return 0 }, getMouseY: function () { return 0 }, getPartialTick: function () { return 0 } }) } }
function abre(cap, vista) { RELOJ += 5000; L = new Libro(640, 360, cap); L.vista = !!vista; pinta(L, 400); return L }
function dentro(id) { var p = L.questPanel, w = p.ws.a.filter(function (w) { return w.q.id == id })[0], x = w.posX - p.sx, y = w.posY - p.sy; return x >= 0 && y >= 0 && x + w.width <= p.width && y + w.height <= p.height }
var i, hist = [], camp = [], dois = [], grande = []
for (i = 0; i < 148; i++) hist.push({ id: 'h' + i, x: (i % 12) * 1.5, y: Math.floor(i / 12) * 2.8, deps: i ? ['h' + (i - 1)] : [], oculta: i > 0 })
camp = [{ id: 'c0', x: 0, y: 0 }, { id: 'c1', x: 1.5, y: 0, deps: ['c0'] }, { id: 'c2', x: 3, y: 0, deps: ['c1'], etapa: 'cap0_ok' }]
dois = [{ id: 'd0', x: 0, y: 0, deps: ['c2'] }, { id: 'd1', x: 1.5, y: 0, deps: ['d0'], etapa: 'cap2_ok' }]
for (i = 0; i < 90; i++) grande.push({ id: 'g' + i, x: i * 1.5, y: (i % 2) * 1.5, deps: i ? ['g' + (i - 1)] : ['d1'], etapa: i == 89 ? 'cap10_ok' : '' })
var H = new Capitulo('H', 'The Seventh Night', hist), C = new Capitulo('C', '0', camp), G = new Capitulo('G', '10', grande), D = new Capitulo('D', '2', dois)

HECHAS = { h0: 1 }
abre(H); confere(L.cap == C, 'jogador novo: abre em ' + L.cap.id); confere(dentro('c0') && dentro('c2'), 'jogador novo: quests fora da tela')
L.sel(H); pinta(L, 400); confere(L.cap == H, 'não deixa trocar de capítulo'); confere(dentro('h0'), 'história: a única quest à vista fica fora da tela')
abre(H); confere(L.cap == H && !L.abierto, 'reabrir tira o jogador do capítulo que ele estava lendo'); confere(dentro('h0'), 'história reaberta: fora da tela')
HECHAS.h1 = 1; for (i = 0; i < 24; i++) hist[i].oculta = false
abre(H); confere(dentro('h0') && dentro('h23'), 'história com mais quests: não volta a encaixar')
HECHAS.c0 = HECHAS.c1 = HECHAS.c2 = 1
abre(C); confere(L.cap == D, 'passou de capítulo: abre em ' + L.cap.id)
HECHAS.d0 = HECHAS.d1 = 1; for (i = 0; i < 40; i++) HECHAS['g' + i] = 1
abre(D); confere(L.cap == G, 'os fins de capítulo não saem em ordem: ' + L.cap.id); confere(dentro('g40'), 'capítulo que não cabe: o objetivo fica fora da tela')
FIJAS = ['h5']; abre(G, true); confere(L.cap == G && L.vista, 'aberto numa quest: não respeita')
abre(G); confere(L.cap == H, 'quest fixada: abre em ' + L.cap.id)
FIJAS = []; CLASES['dev.ftb.mods.ftbquests.client.ClientQuestFile'].INSTANCE = F = Object.create(ARCHIVO); HECHAS = {}
abre(H); confere(L.cap == C, 'outro mundo: abre em ' + L.cap.id)
FIJAS = []; for (i in LIB.quests) HECHAS[i] = 1
abre(H); confere(!LIB.erro, 'livro completo: ' + LIB.erro)
confere(global.LIVRO === true && ERRORES.length == 0, 'erros: ' + ERRORES)
LIB.arq = null; F.getAllChapters = function () { throw 'mudou' }
abre(H); abre(H); confere(global.LIVRO === true && ERRORES.length == 1 && L.cap == H && dentro('h0'), 'falha ao achar o objetivo: ' + ERRORES)
JSON.stringify(RES)

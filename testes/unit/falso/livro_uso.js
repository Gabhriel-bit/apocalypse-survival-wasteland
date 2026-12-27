// Abre o livro de mentira em três tamanhos, troca de capítulo, aproxima, fecha e abre de novo. RES fica com o que saiu errado.
var RES = [], DIB = {}, L, k, c1, c2, z, A, i, w, T
function confere(c, m) { if (!c) RES.push(m) }
function quads(n, dx, id) { var r = [], i; for (i = 0; i < n; i++) r.push({ id: id + i, x: (i % 7) * dx, y: Math.floor(i / 7) * 1.5 }); return r }
new Capitulo('A1', 'Winter is Coming', quads(18, 1.5, 'a')); new Capitulo('B2', 'The Network', quads(34, 2, 'b')); new Capitulo('C3', 'Alone', quads(1, 1, 'c')); HECHAS = { a0: 1, a1: 1, a2: 1, C3: 1 }
function pinta(q, ms) { var n = Math.max(1, Math.round((ms || 17) / 17)), i, k, w; for (i = 0; i < n; i++) { RELOJ += 17; LLAM = []; PINTA({ getScreen: function () { return new Pantalla(q) }, getMouseX: function () { return 0 }, getMouseY: function () { return 0 }, getPartialTick: function () { return 0 } })
  if (LIB.erro) return
  for (k = 0; k < q.ws.a.length; k++) { w = q.ws.a[k]; if (w.draw) w.draw(LAPIZ, null, w.getX(), w.getY(), 1, 1) } } }
function entra(q, m) { var p = q.questPanel, i, w, fuera = 0; for (i = 0; i < p.ws.a.length; i++) { w = p.ws.a[i]; if (w.getX() < p.getX() || w.getY() < p.getY() || w.getX() + w.width > p.getX() + p.width || w.getY() + w.height > p.getY() + p.height) fuera++ } confere(fuera == 0, m + ': ' + fuera + ' quests fora da folha') }
function lugar(q, m) { var p = q.questPanel; confere(p.posY == 30 && p.posX == (FIJADA ? 151 : 21) && p.posX + p.width == q.width - 20 && p.posY + p.height == q.height - 10, m + ': a folha não está no lugar ' + [p.posX, p.posY, p.width, p.height]) }
T = [[640, 360], [480, 270], [341, 192]]
for (k = 0; k < 3; k++) for (i = 0; i < 2; i++) {
  FIJADA = i == 1; L = new Libro(T[k][0], T[k][1], CAPS[0]); RELOJ += 5000; pinta(L, 600); A = T[k].join('x') + (FIJADA ? ' fija' : ''); lugar(L, A); if (k < 2) entra(L, A)
  confere(L.ws.a.filter(function (w) { return w.posX == LIB_MARCA }).length == 2, A + ': peças repetidas'); L.rehace(); pinta(L); confere(L.ws.a.length == 7, A + ': não põe as peças de novo'); DIB[A] = LLAM
  confere(L.lista.ws.a[1].t.c == '#FFBE5A' && L.lista.ws.a[3].t.c == '#9CC47A' && L.lista.ws.a[2].t.c == '#DED8CA', A + ': cores da lista')
  L.sel(CAPS[1]); pinta(L, 400); lugar(L, A + ' cap 2'); if (k == 0) entra(L, A + ' cap 2')
  z = L.zoom; c1 = L.centro(); L.addZoom(-1); pinta(L); lugar(L, A + ' zoom'); confere(L.zoom == Math.max(4, z - 4), A + ': não deixa afastar'); c2 = L.centro(); confere(Math.abs(c1[0] - c2[0]) < 0.6 && Math.abs(c1[1] - c2[1]) < 1.6, A + ': ao afastar, desloca ' + [c1, c2])
  L.questPanel.sx += 33; pinta(L, 100); c1 = [L.zoom, L.questPanel.sx, L.questPanel.sy]; z = CAPS[1]; RELOJ += 9000; L = new Libro(T[k][0], T[k][1], z); L.addZoom(1); pinta(L, 100); confere(L.zoom == c1[0] && L.questPanel.sx == c1[1] && L.questPanel.sy == c1[2], A + ': ao abrir de novo não fica onde estava')
}
w = DIB['640x360'].filter(function (s) { return s[0] == 't' }).map(function (s) { return s[3] }); confere(w.indexOf('3 of 18 done') >= 0, 'o avanço não aparece: ' + w)
FIJADA = false; L = new Libro(640, 360, CAPS[2]); L.vista = true; w = new Wid(L.viewQuestPanel, 'ContentPanel'); L.viewQuestPanel.ws.a = [w]; z = new Wid(w, 'TasksPanel'); w.ws.a = [z]; c1 = new Wid(z, 'TaskButton'); c1.setPosAndSize(4, 4, 18, 18); z.ws.a = [c1]; pinta(L, 100)
confere(z.ws.a.length == 2 && z.ws.a[0].capa == 'BACKGROUND', 'as casas das tarefas faltam ou se repetem: ' + z.ws.a.length); LLAM = []; z.ws.a[0].draw(LAPIZ, null, 0, 0, 1, 1); confere(LLAM.length == 1, 'casa não desenhada')
confere(global.LIVRO === true && !LIB.erro, 'erros: ' + LIB.erro + ERRORES)
JSON.stringify(RES)

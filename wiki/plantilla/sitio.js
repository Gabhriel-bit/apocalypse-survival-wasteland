// Buscador y menú. El sitio se lee entero sin este archivo. Funciona abierto desde el disco (file://), sin internet.
(function () {
  'use strict'
  var yo = document.currentScript
  var raiz = document.documentElement; raiz.classList.add('js')
  // En pantalla ancha el menú va siempre abierto al costado; en el celular se abre a pedido.
  var menu = document.querySelector('.menu'); var ancha = window.matchMedia('(min-width: 64rem)')
  function ajusta () { if (menu) menu.open = ancha.matches }
  ajusta(); ancha.addEventListener('change', ajusta)
  var actual = menu && menu.querySelector('[aria-current]')
  if (actual && ancha.matches && actual.offsetTop > menu.clientHeight - 80) menu.scrollTop = actual.offsetTop - menu.clientHeight / 2

  function llano (s) { return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase() }
  // Un enlace a algo que está dentro de un bloque cerrado lo abre. Lo que cuenta la trama, nunca: eso lo abre la persona.
  function muestra () {
    var d = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1))); if (!d) return
    var abre = d.closest('details:not([open], .tapado)')
    while (abre) { abre.open = true; abre = abre.parentElement.closest('details:not([open], .tapado)') }
    d.scrollIntoView()
  }
  addEventListener('hashchange', muestra); if (location.hash) muestra()
  // Aviso en las tablas que no entran a lo ancho
  var mide = window.ResizeObserver && new ResizeObserver(function (es) { es.forEach(function (e) { e.target.classList.toggle('corre', e.target.scrollWidth > e.target.clientWidth + 2) }) })
  function prepara (zona) {
    if (mide) zona.querySelectorAll('.tabla').forEach(function (x) { x.dataset.corre = document.body.dataset.corre; mide.observe(x) })
    zona.querySelectorAll('[data-filtra]').forEach(filtra)
  }
  prepara(document)
  // Filtro de las listas largas
  function filtra (caja) {
    var filas = Array.prototype.slice.call(caja.querySelectorAll('tbody tr')); if (filas.length < 12) return
    var l = document.createElement('label'); var i = document.createElement('input'); var n = document.createElement('span'); var t = null
    l.className = 'filtro'; i.type = 'search'; i.autocomplete = 'off'; n.setAttribute('role', 'status'); l.append(caja.dataset.filtra, i, n); caja.prepend(l)
    i.addEventListener('input', function () {
      t = t || filas.map(function (f) { return llano(f.textContent) })
      var ps = llano(i.value).split(/\s+/).filter(Boolean); var c = 0
      filas.forEach(function (f, k) { var si = ps.every(function (p) { return t[k].indexOf(p) >= 0 }); f.hidden = !si; if (si) c++ })
      n.textContent = ps.length ? c + ' / ' + filas.length : ''
    })
  }
  // Lo que cuenta la trama no está en la página: se trae de otro archivo la primera vez que alguien lo abre.
  function trae (cuando) {
    if (window.TAPADO) return cuando()
    var s = document.createElement('script'); s.src = yo.dataset.tapado; s.onload = cuando; document.head.appendChild(s)
  }
  document.querySelectorAll('details.tapado').forEach(function (d) {
    d.addEventListener('toggle', function () {
      if (d.open && !d.dataset.listo) trae(function () {
        if (d.dataset.listo) return; d.dataset.listo = '1'
        while (d.lastChild !== d.querySelector('summary')) d.lastChild.remove()
        d.insertAdjacentHTML('beforeend', window.TAPADO[d.dataset.tapado]); prepara(d)
      })
    })
  })

  var form = document.querySelector('.buscador'); if (!form) return
  var q = form.querySelector('input'); var caja = form.querySelector('.res'); var lista = caja.querySelector('ul'); var aviso = caja.querySelector('p')
  form.hidden = false
  var indice = null; var pedido = false
  function carga () {
    if (pedido) return; pedido = true
    var s = document.createElement('script'); s.src = yo.dataset.indice
    s.onload = function () { indice = window.INDICE.map(function (e) { return { t: e[0], s: e[1], u: e[2], x: e[3], lt: llano(e[0]), ls: llano(e[1]), lx: llano(e[3]) } }); busca() }
    document.head.appendChild(s)
  }
  function puntos (e, ps) {
    var n = 0
    for (var k = 0; k < ps.length; k++) {
      var p = ps[k]; var a = e.lt.indexOf(p); var v
      if (a === 0) v = e.lt.length === p.length ? 60 : 40
      else if (a > 0) v = e.lt[a - 1] === ' ' ? 30 : 12
      else if (e.ls.indexOf(p) >= 0) v = 8
      else { a = e.lx.indexOf(p); if (a < 0) return 0; v = a === 0 || /\W/.test(e.lx[a - 1]) ? 6 : 2 }
      n += v
    }
    return e.s ? n : n + 3
  }
  function pinta (nodo, texto, ps) {
    // normalize puede cambiar el largo: se marca solo si el texto llano mide lo mismo que el original.
    var l = llano(texto); var i = -1; var p = ''
    if (l.length === texto.length) ps.some(function (x) { p = x; i = l.indexOf(x); return i >= 0 })
    if (i < 0) { nodo.append(texto); return }
    var m = document.createElement('mark'); m.textContent = texto.slice(i, i + p.length)
    nodo.append(texto.slice(0, i), m, texto.slice(i + p.length))
  }
  function trozo (e, ps) {
    var i = e.lx.length === e.x.length ? e.lx.indexOf(ps[0]) : 0
    var a = Math.max(0, i - 40); if (a) a = e.x.indexOf(' ', a) + 1
    return (a ? '…' : '') + e.x.slice(a, a + 120) + (e.x.length > a + 120 ? '…' : '')
  }
  function busca () {
    var ps = llano(q.value).split(/\s+/).filter(Boolean); lista.textContent = ''
    caja.hidden = document.activeElement !== q && !caja.contains(document.activeElement)
    if (!ps.length) { aviso.textContent = aviso.dataset.pista; return }
    if (!indice) return
    var r = indice.map(function (e) { return { e: e, n: puntos(e, ps) } }).filter(function (x) { return x.n }).sort(function (a, b) { return b.n - a.n })
    aviso.textContent = r.length ? r.length + ' ' + aviso.dataset.n : aviso.dataset['0']
    r.slice(0, 12).forEach(function (x) {
      var li = document.createElement('li'); var a = document.createElement('a'); var t = document.createElement('strong'); var s = document.createElement('small')
      a.href = x.e.u; pinta(t, x.e.t, ps); if (x.e.s) s.append(x.e.s + (x.e.x ? '. ' : '')); pinta(s, trozo(x.e, ps), ps)
      a.append(t, s); li.append(a); lista.append(li)
    })
  }
  function cierra () { caja.hidden = true }
  q.addEventListener('focus', function () { carga(); busca() })
  q.addEventListener('input', busca)
  form.addEventListener('submit', function (ev) { ev.preventDefault(); var a = lista.querySelector('a'); if (a) a.click() })
  form.addEventListener('focusout', function (ev) { if (!form.contains(ev.relatedTarget)) cierra() })
  form.addEventListener('click', function (ev) { if (ev.target.closest('.res a')) cierra() })
  form.addEventListener('keydown', function (ev) {
    var as = Array.prototype.slice.call(lista.querySelectorAll('a')); var n = as.indexOf(document.activeElement)
    if (ev.key === 'Escape') { q.focus(); cierra(); ev.preventDefault() } else if (ev.key === 'ArrowDown' && as.length) { (as[n + 1] || as[as.length - 1]).focus(); ev.preventDefault() } else if (ev.key === 'ArrowUp' && n >= 0) { (as[n - 1] || q).focus(); ev.preventDefault() }
  })
  document.addEventListener('keydown', function (ev) {
    if (ev.key === '/' && !ev.ctrlKey && !ev.metaKey && !ev.altKey && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) { ev.preventDefault(); q.focus(); q.select() }
  })
})()

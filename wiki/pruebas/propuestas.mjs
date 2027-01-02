// Textos marcados como propuesta para las pruebas del sitio interno y de fugas. Si wiki/textos ya trae propuestas de verdad, usa esas.
const fila = (pag, clave, tipo, t, estado = '') => ({ clave: `wiki.${pag}.${clave}`, tipo, ...Object.fromEntries(['en_us', 'es_es', 'pt_br'].map(i => [i, t && `${t} (${i.slice(0, 2)})`])), antes: '', nota: '', estado })
export function conPropuestas (T) {
  if (Object.values(T).flat().some(l => l.estado.startsWith('propuesta:'))) return T
  const e = 'propuesta:lore-historia'; const muchas = (p, n, estado) => Array.from({ length: n }, (_, k) => fila(p, 'x' + k, 'p', `${p}: texto de prueba que todavía no debe leer nadie, número ${k}`, estado))
  return {
    ...T,
    inicio: [...T.inicio, fila('inicio', 'historia', 'consejo', 'Consejo de prueba que todavía no va', e)],
    'muerte-y-radios': [...T['muerte-y-radios'], fila('muerte-y-radios', 'nueva.h', 'h2', 'Sección de prueba que todavía no va', e), ...muchas('muerte-y-radios', 5, e)],
    'personajes-y-oficios': [fila('personajes-y-oficios', 'titulo', 'titulo', 'Página de prueba propuesta', e), fila('personajes-y-oficios', 'bajada', 'bajada', 'Bajada de prueba propuesta', e), ...muchas('personajes-y-oficios', 30, e)]
  }
}

// Contraste según WCAG 2: 4,5 para leer; 7 para el texto corrido; 3 para bordes y foco.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { WIKI } from '../extraer/lib.mjs'
const v = Object.fromEntries([...fs.readFileSync(path.join(WIKI, 'plantilla/estilo.css'), 'utf8').matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})/g)].map(m => [m[1], m[2]]))
const luz = h => { const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(c => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4); return 0.2126 * r + 0.7152 * g + 0.0722 * b }
export const contraste = (a, b) => { const [x, y] = [luz(a), luz(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05) }
const FONDOS = ['lona', 'panel', 'hundido']
const PARES = [...FONDOS.flatMap(f => [['texto', f, 7], ['suave', f, 7], ['enlace', f, 4.5], ['cinta', f, 4.5]]), ['tinta', 'cinta', 7], ['peligro', 'peligro-fondo', 4.5], ['texto', 'peligro-fondo', 7], ['consejo', 'consejo-fondo', 4.5], ['texto', 'consejo-fondo', 7], ['ambar', 'ambar-fondo', 4.5], ['texto', 'ambar-fondo', 7], ['suave', 'ambar-fondo', 4.5], ['oxido-claro', 'lona', 3], ['enlace', 'lona', 3], ['costura', 'hundido', 3]]
test('la fórmula da 21 entre negro y blanco', () => assert.equal(Math.round(contraste('#000000', '#ffffff')), 21))
for (const [a, b, min] of PARES) test(`${a} sobre ${b}: al menos ${min}`, t => { const c = contraste(v[a], v[b]); t.diagnostic(c.toFixed(1)); assert.ok(c >= min, c.toFixed(2)) })

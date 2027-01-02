// Corre todo lo que no necesita navegador, en paralelo (cerca de un segundo). Con --navegador suma las pruebas en Chrome.
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
const aqui = path.dirname(fileURLToPath(import.meta.url)); const nav = process.argv.includes('--navegador')
const fs_ = fs.readdirSync(aqui).filter(f => f.endsWith('.test.mjs')).map(f => path.join(aqui, f))
let r = spawnSync(process.execPath, ['--test', '--test-reporter=spec', ...fs_], { stdio: 'inherit' }).status
if (nav) r = spawnSync(process.execPath, [path.join(aqui, 'navegador.mjs')], { stdio: 'inherit' }).status || r
process.exit(r)

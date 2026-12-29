// Lee un valor por defecto que solo existe dentro de una clase compilada: el primer número que el código carga
// después de una cadena, como en defineInRange("sub_season_duration", 8, 1, ...).
const LARGO = {} // bytes de cada instrucción de la JVM; las que no están miden 1
for (const [n, ...ops] of [[2, 16, 18, 21, 22, 23, 24, 25, 54, 55, 56, 57, 58, 169, 188], [3, 17, 19, 20, 132, 153, 154, 155, 156, 157, 158, 159, 160, 161, 162, 163, 164, 165, 166, 167, 168, 178, 179, 180, 181, 182, 183, 184, 187, 189, 192, 193, 198, 199], [4, 197], [5, 185, 186, 200, 201]]) for (const o of ops) LARGO[o] = n
export function trasCadena (b, cadena) {
  if (b.readUInt32BE(0) !== 0xCAFEBABE) throw Error('no es una clase de Java')
  const pool = []; let p = 10
  for (let i = 1, n = b.readUInt16BE(8); i < n; i++) {
    const t = b[p++]
    if (t === 1) { const l = b.readUInt16BE(p); pool[i] = b.toString('utf8', p + 2, p + 2 + l); p += 2 + l } else if (t === 3) { pool[i] = b.readInt32BE(p); p += 4 } else if (t === 4) { pool[i] = b.readFloatBE(p); p += 4 } else if (t === 5) { pool[i++] = Number(b.readBigInt64BE(p)); p += 8 } else if (t === 6) { pool[i++] = b.readDoubleBE(p); p += 8 } else if (t === 8) { pool[i] = { s: b.readUInt16BE(p) }; p += 2 } else if ([7, 16, 19, 20].includes(t)) p += 2
    else if (t === 15) p += 3; else p += 4
  }
  const cte = i => pool[i]?.s ? pool[pool[i].s] : pool[i]
  p += 6; p += 2 + b.readUInt16BE(p) * 2
  const atributos = f => { let n = b.readUInt16BE(p); p += 2; while (n--) { const nombre = pool[b.readUInt16BE(p)]; const l = b.readUInt32BE(p + 2); f?.(nombre, p + 6); p += 6 + l } }
  let r; const busca = ini => {
    let visto = false; const fin = ini + 8 + b.readUInt32BE(ini + 4)
    for (let i = ini + 8; i < fin;) {
      const o = b[i]; let v
      if (o === 18) v = cte(b[i + 1]); else if (o === 19 || o === 20) v = cte(b.readUInt16BE(i + 1)); else if (o === 16) v = b.readInt8(i + 1); else if (o === 17) v = b.readInt16BE(i + 1); else if (o >= 2 && o <= 8) v = o - 3; else if (o >= 9 && o <= 10) v = o - 9; else if (o >= 11 && o <= 13) v = o - 11; else if (o >= 14 && o <= 15) v = o - 14
      if (visto && typeof v === 'number') { r ??= v; return }
      if (v === cadena) visto = true
      if (o === 170 || o === 171) { const a = i + 1 + (3 - (i - ini - 8) % 4); i = o === 170 ? a + 12 + (b.readInt32BE(a + 8) - b.readInt32BE(a + 4) + 1) * 4 : a + 8 + b.readInt32BE(a + 4) * 8 } else if (o === 196) i += b[i + 1] === 132 ? 6 : 4; else i += LARGO[o] ?? 1
    }
  }
  for (const m of [false, true]) { let n = b.readUInt16BE(p); p += 2; while (n--) { p += 6; atributos(m ? (nombre, a) => nombre === 'Code' && busca(a) : null) } }
  if (r === undefined) throw Error('no hay un número después de ' + cadena)
  return r
}

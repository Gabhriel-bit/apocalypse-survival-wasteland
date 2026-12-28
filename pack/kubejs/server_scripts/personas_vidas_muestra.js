// priority: 41
// Cómo es cada uno y lo que solo hace él o ella. Muestra: Odell con Toby, Ruth con Caleb, Nadine con Farrow.
// pesa: cuánto le importa cada necesidad (1 es lo normal). ante: qué hace primero frente a un infectado. valor: 2 no se asusta, 0.5 se asusta fácil.
var MA = global.MENTE.accion
global.MENTE.gente = {
  // Odell espera. Todo lo hace como si el ómnibus fuera a salir. Tranquilo con los muertos, inquieto con las cuentas
  odell: { radio: 22, valor: 1.5, oido: 0.8, pesa: { trabajo: 1.2, compania: 1.1, curiosidad: 0.8, sueno: 0.9 }, ante: { avisar: 1.6, apagar: 1.3, huir: 0.6, paralizarse: 0.2 }, cuida: 'toby' },
  toby: { radio: 22, con: 'odell', valor: 0.9, oido: 1.2, pesa: { curiosidad: 1.6, compania: 1.3, trabajo: 0.9, hambre: 1.2 }, ante: { avisar: 1.8, huir: 1.2, paralizarse: 0.6 } },
  // Ruth hace lo que hay que hacer con las manos ocupadas y un ojo en Caleb
  ruth: { valor: 1, oido: 1.4, pesa: { trabajo: 1.4, cuidado: 1.6, curiosidad: 0.9, sueno: 0.8, compania: 0.9 }, ante: { cubrir: 2, cerrar: 1.5, apagar: 1.4, paralizarse: 0.1 }, cuida: 'caleb' },
  caleb: { con: 'ruth', valor: 0.7, oido: 1.3, pesa: { curiosidad: 1.8, compania: 1.5, trabajo: 0.5, sueno: 1.2 }, ante: { esconderse: 1.6, avisar: 1.4, cerrar: 0.4, apagar: 0.6 } },
  // Nadine ordena lo que puede contar. No se sienta en la silla de la segunda taza
  nadine: { valor: 1.1, pesa: { trabajo: 1.5, compania: 0.7, hambre: 0.9, frio: 1.2 }, ante: { apagar: 1.8, cerrar: 1.3, huir: 0.8, paralizarse: 0.3 } },
  farrow: { valor: 1.2, oido: 1.2, pesa: { trabajo: 1.3, compania: 1.1 }, ante: { avisar: 1.6, cerrar: 1.6 } }
}
// ---------- Odell y Toby ----------
MA({ id: 'contar', de: ['odell', 'toby'], dia: true, rito: true, que: 'cuenta las filas, dos veces', nec: { trabajo: 0.9 }, hora: [[600, 1500, 0.5]], si: (y, w) => !w.lluvia, pasos: [{ en: ['fila'], pose: 'anota', dura: [120, 220] }, { en: ['fila'], pose: 'anota', dura: [120, 220], alivia: { trabajo: 2 } }, { en: ['fila'], pose: 'mano_en_cadera', dura: [60, 120], alivia: { trabajo: 2 } }] })
MA({ id: 'omnibus', de: ['odell'], dia: true, que: 'revisa el motor del ómnibus', nec: { trabajo: 0.95 }, si: (y, w) => !w.lluvia, pasos: [{ en: ['omnibus'], pose: 'work', dura: [300, 700], alivia: { trabajo: 1.4 } }, { en: ['omnibus'], pose: 'mano_en_cadera', dura: [60, 140] }] })
MA({ id: 'siete_diez', de: ['odell'], unavez: true, dia: true, que: 'levanta la vista: a esta hora paraba el de las siete y diez', base: 0, hora: [[1170, 420, 0.75]], pasos: [{ en: ['mostrador', 'aca'], pose: 'otea', dura: [90, 160] }] })
MA({ id: 'cinco_media', de: ['odell'], dia: true, tarde: true, rito: true, unavez: true, que: 'sale a esperar el de las cinco y media', base: 0, hora: [[11500, 500, 0.95]], si: (y, w) => !w.horda, pasos: [{ en: ['mostrador', 'aca'], pose: 'otea', dura: [160, 260] }, { en: ['aca'], pose: 'mano_en_cadera', dura: [60, 120] }] })
MA({ id: 'huerta', de: ['odell'], dia: true, que: 'riega la huerta', nec: { trabajo: 0.7 }, hora: [[2500, 1800, 0.15]], si: (y, w) => !w.lluvia, pasos: [{ en: ['huerta'], pose: 'work', dura: [150, 300], alivia: { trabajo: 1.6 } }, { en: ['huerta'], pose: 'mano_en_cadera', dura: [60, 120] }] })
MA({ id: 'balde', de: ['odell'], que: 'pone el balde bajo la gotera del asiento nueve', por: 'llueve', base: 0.3, si: (y, w) => w.lluvia && w.dia, pasos: [{ en: ['omnibus'], pose: 'work', dura: [60, 120] }] })
MA({ id: 'paradas', de: ['odell'], que: 'repasa las paradas en voz baja', horda: true, base: 0.28, si: mvCalla, pasos: [{ en: ['silla', 'aca'], pose: 'sit', dura: [500, 1000], alivia: { cansancio: 1 } }] })
MA({ id: 'cordones', de: ['toby'], dia: true, que: 'le ata los cordones a la número nueve', nec: { trabajo: 0.8, curiosidad: 0.3 }, hora: [[8500, 1500, 0.2]], si: (y, w) => !w.lluvia, pasos: [{ en: ['fila'], pose: 'work', dura: [120, 220], alivia: { trabajo: 3 } }, { en: ['aca'], pose: 'sit', dura: [200, 400], alivia: { compania: 2, cansancio: 1.5 } }] })
// ---------- Ruth y Caleb ----------
MA({ id: 'coser', de: ['ruth'], que: (y, w) => w.dia ? 'cose junto a la mesa' : 'cose al tacto, casi a oscuras', nec: { trabajo: 1 }, pasos: [{ en: ['silla', 'mesa'], pose: 'work', silla: 'cose', dura: [500, 1100], alivia: { trabajo: 1.5, cansancio: 0.8 } }] })
MA({ id: 'hervir', de: ['ruth'], dia: true, que: 'hierve vendas', nec: { trabajo: 0.8, frio: 0.3 }, pasos: [{ en: ['cocina'], pose: 'work', dura: [220, 420], hace: 'prende_cocina', deja: 'apaga_cocina', alivia: { trabajo: 2 } }, { en: ['mesa'], pose: 'work', dura: [100, 200], puede: true }] })
MA({ id: 'tender', de: ['ruth'], unavez: true, dia: true, que: 'tiende ropa afuera, sin perder de vista la puerta', nec: { trabajo: 0.75 }, hora: [[3500, 2500, 0.12]], si: (y, w) => !w.lluvia && y.n.miedo < 0.1, pasos: [{ en: ['tendedero'], pose: 'work', dura: [160, 280], alivia: { trabajo: 2.5 } }, { en: ['tendedero'], pose: 'otea', dura: [50, 100] }] })
MA({ id: 'buscar_caleb', de: ['ruth'], que: 'va a ver dónde está Caleb', nec: { cuidado: 1.3 }, si: y => y.n.cuidado > 0.25, pasos: [{ en: ['cuida'], pose: 'mano_en_cadera', dura: [60, 120], alivia: { cuidado: 9 } }] })
MA({ id: 'juntos', de: ['ruth'], que: 'se sienta entre Caleb y la puerta', horda: true, base: 0.3, si: mvCalla, pasos: [{ en: ['cuida'], pose: 'sit', dura: [500, 1000], alivia: { cuidado: 9, cansancio: 1 } }] })
MA({ id: 'nueve', de: ['caleb'], que: 'cuenta en susurros, como practicaron', horda: true, base: 0.28, si: mvCalla, pasos: [{ en: ['mesa', 'escondite'], pose: 'hide', dura: [500, 1000], alivia: { cansancio: 1 } }] })
MA({ id: 'jugar', de: ['caleb'], que: 'juega a esconderse', nec: { curiosidad: 0.9 }, dia: true, pasos: [{ en: ['escondite', 'mesa'], pose: 'hide', dura: [160, 360], alivia: { curiosidad: 2.5 } }, { en: ['escondite', 'mesa'], pose: 'hide', dura: [160, 300], puede: true, alivia: { curiosidad: 2.5 } }] })
MA({ id: 'ayudar', de: ['caleb'], dia: true, que: 'le alcanza hilo a su madre', nec: { compania: 0.8, trabajo: 0.5 }, pasos: [{ en: ['mesa'], pose: 'work', dura: [160, 300], alivia: { compania: 2, trabajo: 3 } }] })
MA({ id: 'dibujar', de: ['caleb'], que: 'dibuja en el vidrio empañado', por: 'llueve', nec: { curiosidad: 0.5 }, si: (y, w) => w.lluvia, base: 0.15, pasos: [{ en: ['ventana'], pose: 'work', dura: [260, 520], alivia: { curiosidad: 3 } }] })
// ---------- Nadine y Farrow ----------
MA({ id: 'dos_tazas', de: ['nadine'], rito: true, unavez: true, que: (y, w) => w.paso && w.paso('a8_nadine') ? 'sirve una taza' : 'sirve dos tazas y toma una', base: 0, hora: [[500, 900, 0.75]], pasos: [{ en: ['cocina'], pose: 'work', dura: [140, 240], hace: 'prende_cocina', deja: 'apaga_cocina' }, { en: ['silla'], pose: 'sit', silla: 'come', dura: [260, 420], hace: 'come', alivia: { cansancio: 1.5 } }] })
MA({ id: 'cuentas', de: ['nadine'], que: (y, w) => w.dia ? 'hace las cuentas, las tacha y las vuelve a escribir' : 'repasa las cuentas otra vez; dan lo mismo', nec: { trabajo: 1 }, pasos: [{ en: ['mostrador', 'mesa'], pose: 'anota', dura: [320, 800], alivia: { trabajo: 1.5 } }] })
MA({ id: 'mercaderia', de: ['nadine'], dia: true, que: 'cuenta los frascos y los da vuelta para que miren al frente', nec: { trabajo: 0.85 }, pasos: [{ en: ['despensa'], pose: 'work', dura: [160, 300], alivia: { trabajo: 1.5 } }, { en: ['mostrador', 'mesa'], pose: 'mano_en_cadera', dura: [60, 140] }] })
MA({ id: 'frascos', de: ['nadine'], que: 'cuenta frascos en la cabeza', horda: true, base: 0.28, si: mvCalla, pasos: [{ en: ['silla', 'aca'], pose: 'hide', dura: [500, 1000], alivia: { cansancio: 1 } }] })
MA({ id: 'mula', de: ['nadine'], dia: true, que: 'cepilla a Senator y le cuenta los precios', nec: { compania: 0.8, trabajo: 0.5 }, si: (y, w) => !w.lluvia, pasos: [{ en: ['mula'], pose: 'work', dura: [220, 420], alivia: { compania: 1.6, trabajo: 1.5 } }] })
MA({ id: 'clase', de: ['farrow'], dia: true, que: 'da clase en voz baja', nec: { trabajo: 1 }, hora: [[3000, 2000, 0.4], [8000, 1500, 0.25]], pasos: [{ en: ['mostrador', 'mesa'], pose: 'talk', dura: [500, 1000], alivia: { trabajo: 1.3 } }] })
MA({ id: 'corregir', de: ['farrow'], que: 'corrige cuadernos', nec: { trabajo: 0.8 }, pasos: [{ en: ['mesa', 'silla'], pose: 'anota', dura: [300, 700], alivia: { trabajo: 1.5 } }] })

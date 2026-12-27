"""Los tipos especiales del pack, sobre el mismo cuerpo que los contagiados comunes. Solo aspecto: el mob sigue siendo el de su mod.
python especiales.py lamina SALIDA.png [tipo...]   lamina para mirar, sin abrir el juego. Al mod los agrega gente.py"""
import os, re
import numpy as np
import cuerpo as C, zombi as Z, gente as G
from pincel import *
LADOS = G.LADOS; CARBON = rampa('26221f', 1.); CENIZA = rampa('6a655e', .8); VIVA = rampa('6e241b', 1.); VENDA = rampa('a89f88', .8); PUS = rampa('7d6f3c', .8); HIELO = rampa('a9b4b8', .55); YESO = rampa('b4ae9f', .55); CABLE = rampa('1b1b1d', 1.)

# oficio "_id del mob". Las claves con _ mandan sobre lo sorteado
TIPOS = dict(
    # Quemados del pabellon de aislamiento: vendados de la cabeza a la cintura
    _mummy=dict(sup='remera', csup='98907c', inf=['piernas', 'pantalon', 'pantalon', 'piernas'], cinf=['98a7a6', '7f9097', '98a7a6', '8b9a8c'], tinf='puntos', cinf2='5d7480', descalzo=['l', 'r', 'l', 'r'], zapato='zapatilla', czap='8a897e', peinado='calvo', barba=False, cinto='7d7768', arnes=['cabestrillo', 'yeso', 'cuello', 'suero'], _cuerpo=['normal', 'robusto', 'flaco', 'normal'], _heridas=[['muslo'], ['mandibula'], [], ['canilla']], _boca=.8, _arrancada=None, sucio=.45),
    # Peon de muelle
    _zombie_lackey=dict(sup=['buzo', 'remera', 'camisa', 'buzo'], tsup=['liso', 'finas', 'cuadros', 'liso'], csup=['3f4a52', '7c7f78', '5a4338', '4a4f42'], csup2=['8a8678', '3f4a52', '2f2b2a', '8a8678'], cinf=['3d4238', '46515c', '33373c', '4b4436'], salvavidas=['a8501f', 'a08a2a', 'a8501f', '2f4152'], soga=[None, True, None, True], casco=['gorro', None, 'gorro', 'gorro'], ccasco=['6b2f28', None, '2f3f45', '8a7a3a'], zapato='bota', czap=['2c3a33', '8a7a2f', '2c3a33', '1f1e1e'], altas=True, guantes=['8a5a2a', None], _mujer=[False, True, False, False], peinado=['corto', 'cola', 'corto', 'rapado'], _cuerpo=['normal', 'normal', 'robusto', 'flaco'], sucio=.7, corta=[False, True, False, False]),
    # Patron del puerto: el que manda a los peones. Impermeable largo, sueste y bidones a la espalda
    _dead_beard=dict(sup='bata', csup=['8a7526', '4d5236'], ccam='4a4f55', cinf='2f3236', casco='sueste', ccasco=['8a7526', '4d5236'], barbon=True, bidones=True, zapato='bota', czap='2c3a33', altas=True, guantes='7a4a22', barba=True, peinado='corona', _cpelo='8f8b82', _cuerpo='robusto', _mujer=False, _heridas=[['ojo', 'antebrazo'], ['mejilla', 'muslo']], sucio=.7),
    # Quemado: carbon, ceniza y carne; ropa pegada
    _burned=dict(sup=['remera', 'metida', 'remera', 'metida'], csup=['2b2622', '5c4a26', '33291f', '2a2a2c'], csup2='1d1a18', cinf=['26241f', '4c3f24', '2a2622', '222326'], quemado=True, bombero=[False, True, False, False], corta=True, descalzo=['l', None, 'r', 'l'], zapato='bota', czap='1b1917', peinado='calvo', barba=False, cinto='1b1917', _cejas=False, _mujer=False, _cuerpo=['flaco', 'normal', 'flaco', 'normal'], _heridas=[['mandibula', 'costillas'], ['mejilla'], ['nariz', 'costado', 'antebrazo'], ['mandibula', 'pecho', 'canilla']], _arrancada=['l', None, 'r', 'l'], _rota=['r', None, 'l', None], _boca=0, _manos=0, _piel='3a322c', sucio=.0),
    # Congelado: campera de abrigo con capucha de piel, dedos y nariz negros
    _frostbitten=dict(sup='campera', csup=['4a5560', '7a3f2f', '56583f', '6d6a5c'], ccam=['6b6a62', '4a4f55'], cinf=['33383d', '3f4247', '4a4a3a', '2f3236'], parka=True, casco=['capucha', 'gorro', 'capucha', 'capucha'], ccasco='7a7a70', bufanda=[None, '6a3a34', None, '3f5568'], guantes=[None, '2f3236', None, None], zapato='bota', czap=['4a3524', '2b2b2a'], helado=True, _piel=['7d8686', '868a86', '737d80', '7a8080'], _cuerpo=['robusto', 'normal', 'robusto', 'normal'], _heridas=[['nariz'], ['mejilla', 'muslo'], ['mandibula', 'rodilla'], ['nariz', 'canilla']], _boca=.4, _arrancada=None, _rota=None, sucio=.15, cinto='2b2521'),
    # Electricista de linea: arnes, casco, cable al hombro y quemaduras en rama
    _zap=dict(sup=['metida', 'overol', 'metida', 'overol'], csup=['4c5a66', '3d4c5c', '6a614c', '4a4f55'], ccam=['8a8678', '6b6a62'], cinf=['3a4550', None, '4a4436', None], casco=['obra', 'obra', None, 'obra'], ccasco=['a9a79a', '9a8a35', None, 'a9a79a'], linea=['a65a22', '9a9330'], guantes=['8a4a1e', '8a4a1e', None, '8a4a1e'], herramientas=[True, False, True, False], zapato='bota', czap='241f1b', rayo=True, peinado=['corto', 'corto', 'electrico', 'corto'], barba=[False, True], _cuerpo=['normal', 'flaco', 'normal', 'robusto'], _mujer=False, _heridas=[['mejilla'], ['ojo'], [], ['mandibula']], _boca=0, _manos=0, _arrancada='r', sucio=.35))
TIPOS.update(
    # Tecnico de contencion del laboratorio: traje estanco roto y mochila de bateria que larga chispas
    _immortal=dict(sup='overol', csup=['a59f80', '8f9486'], ccam=['a59f80', '8f9486'], cinf='=csup', estanco=['9a7a22', 'a0471f'], zapato='bota', czap='23262a', altas=True, guantes='23262a', peinado='rapado', barba=False, _mujer=False, _cuerpo='robusto', _heridas=[['mejilla', 'muslo'], ['mandibula', 'canilla']], _arrancada=None, _boca=1.2, sucio=.55),
    # Vomitador: vientre y papada hinchados
    _spitter=dict(sup=['camisa', 'remera', 'camisa', 'remera'], tsup=['cuadros', 'liso', 'finas', 'rayas'], csup=['6a4a3c', '77766c', '56636b', '5d6a50'], csup2=['2f2b2a', '8a8678', 'a39a80', '39423a'], cinf=['3f4954', '4c4a45', '574c3f', '36393d'], hinchado=True, corta=True, zapato=['zapato', 'zapatilla', 'bota', 'zapatilla'], peinado=['corona', 'calvo', 'corto', 'largo'], _mujer=[False, False, False, True], barba=[True, False], _cuerpo='robusto', _heridas=[['muslo'], ['rodilla'], ['muslo', 'nuca'], ['canilla']], _arrancada=None, _boca=0, _manos=0, _piel=['7f8262', '86806a', '757a62', '85866a'], sucio=.7),
    # Sobreviviente como el jugador: todo lo que tenia, a la espalda
    _zombie_player=dict(sup=['campera', 'buzo', 'campera', 'camisa'], tsup=['liso', 'liso', 'liso', 'cuadros'], csup=['4a4b3a', '4a4f55', '5a4632', '6a3f34'], csup2=['2f3026', '8a8678', '2b2521', '2f2b2a'], ccam=['8a8678', '6b6a62'], cinf=['3f4954', '4c4a45', '3a3d33', '46515c'], mochila=['5a4a30', '3f4a3a', '4a4a4c', '6a4630'], bufanda=['7a3a2c', None, '5a5f4a', None], mascara=[None, True, None, True], linterna=[True, None, True, None], herramientas=[True, False], pistolera=True, vendaje=[False, True, False, True], zapato='bota', czap=['4a3524', '2b2521'], guantes=[None, '3a2f24'], peinado=['corto', 'cola', 'revuelto', 'rapado'], sucio=.6),
    # Vendedor de feria: sombrero, delantal con bolsillos y cajon
    _zombie_villager=dict(sup=['camisa', 'remera', 'camisa', 'camisa'], tsup=['cuadros', 'liso', 'finas', 'puntos'], csup=['6b5a44', '7c7f70', '5f6b72', '7a5148'], csup2=['3a3328', '8a8678', 'a39a80', 'b0a68e'], cinf=['4a4438', '3f4954', '574c3f', '4b5348'], chaleco='delantal', cchal=['4b5a42', '5a4436', '3f4a55', '6b5f45'], casco=['paja', 'paja', 'gorro', 'paja'], ccasco=['9a8450', '86723f', '5a3f34', 'a08d5c'], cajon=[True, False, True, False], bolso=[None, '6b5236', None, '4f5a48'], zapato=['bota', 'zapatilla'], peinado=['corona', 'cola', 'corto', 'largo'], sucio=.7),
    # Gigante: obrero al que el cuerpo le crecio de mas
    _mutant_zombie=dict(sup=['remera', 'camisa'], tsup=['liso', 'cuadros'], csup=['6d6a5c', '5f4a3c'], csup2='33363a', cinf=['4a4f55', '4c443a'], gigante='obrero', cchal=['a65a22', '9a9330'], zapato='bota', czap='3a2c22', corta=True, peinado='rapado', barba=False, _mujer=False, _cuerpo='robusto', _heridas=[['mejilla', 'rodilla'], ['mandibula', 'muslo']], _arrancada='r', _boca=1., _manos=2, _piel=['6f705c', '7a6f62'], sucio=.8),
    # Paciente Cero: el sargento de la cama 1. Bata, pantalon de campania, correas y baranda de la cama
    _patient_zero=dict(sup='bata_paciente', tsup='finas', csup='9aa4a0', csup2='5d7480', inf='pantalon', tinf='camo', cinf='5f6049', cinf2='3d4230', gigante='cama', zapato='bota', czap='2a2622', descalzo='l', peinado='rapado', _cpelo='6e6a63', barba=False, _mujer=False, _cuerpo='robusto', _heridas=[[]], _arrancada=None, _rota=None, _boca=.6, _manos=1, _piel='8f8c7c', _cejas=True, sucio=.3))
TIPOS.update(
    # Pescador del pantano: meses en el agua, con el pantano encima
    _swampy=dict(sup='overol', csup=['4a5340', '3f4b48', '565038', '46503c'], ccam=['6f6a50', '5a6a5c', '7a6f55', '5f6458'], cinf='=csup', zapato='bota', czap='2c3528', altas=True, pantano=True, soga=[None, True, None, True], _mujer=[False, False, True, False], peinado=['revuelto', 'calvo', 'largo', 'corona'], barba=[True, True, False, True], _cuerpo=['robusto', 'normal', 'normal', 'flaco'], _heridas=[['vientre'], ['mandibula', 'costado'], ['ojo'], ['mejilla', 'pecho']], _arrancada=None, _boca=.3, _piel=['5f6b52', '66705a', '586450', '6d725c'], sucio=1.),
    # Minero de la galeria: respirador, casco con lampara y rollo de manguera. El orden importa: piedra, hierro, diamante y oro, por el color del casco
    _undead_miner=dict(sup=['overol', 'metida', 'overol', 'metida'], csup=['5c4a2e', '4a4c4a', '46505a', '66502f'], ccam=['4f463c', '5e5a50'], cinf=['5c4a2e', '3f403e', '46505a', '57462c'], casco='minero', ccasco=['6f6d67', 'c2beb0', '3f98a0', 'b08a22'], respirador=[True, True, None, True], manguera=[None, True, True, None], guantes='4a3f30', zapato='bota', czap='241f1b', altas=[None, True, None, True], herramientas=True, barba=[False, True], _mujer=False, _cuerpo=['normal', 'robusto', 'flaco', 'robusto'], sucio=1., _piel=['5f5a50', '67604f', '57554d', '6b6353']),
    # El que se arrastra: piernas rotas, brazos que hacen todo
    _crawler=dict(sup=['remera', 'buzo', 'remera', 'camisa'], tsup=['rayas', 'liso', 'liso', 'cuadros'], csup=['7a3f36', '3f4a46', '6f7a5c', '5b5a4a'], csup2=['8a8678', '8a8678', '2f2b2a', '2f2b2a'], cinf=['2f343a', '4a4438', '3d4650', '36393d'], rastrero=True, corta=[True, False, True, True], peinado=['revuelto', 'rapado', 'largo', 'corona'], barba=False, _mujer=[False, False, True, False], _cuerpo='flaco', _heridas=[['craneo', 'espalda', 'canilla'], ['mejilla', 'espalda', 'rodilla'], ['ojo', 'espalda', 'canilla'], ['mandibula', 'espalda', 'muslo']], _rota=['r', 'l', 'r', 'l'], descalzo=['l', 'r', 'l', 'r'], zapato='zapatilla', _boca=1.3, _manos=2, sucio=1.),
    # Ampollado
    _blister_zombie=dict(sup=['remera', 'camisa', 'bata_paciente', 'remera'], tsup=['liso', 'finas', 'puntos', 'rayas'], csup=['7a7568', '8a7f6a', '98a7a6', '5f6d72'], csup2=['8a8678', '5a5648', '5d7480', 'a39a80'], cinf=['4a4c50', '574c3f', '7f9097', '3f4954'], ampollas=True, corta=True, peinado=['calvo', 'corona', 'rapado', 'calvo'], barba=False, _mujer=False, _cuerpo=['robusto', 'normal', 'robusto', 'normal'], _heridas=[['muslo'], ['canilla'], [], ['rodilla']], _arrancada=None, _boca=.3, _manos=0, _piel=['8f7f66', '94866f', '8a7a62', '968a74'], sucio=.5),
    # Cabeza partida
    _split_head_zombie=dict(sup=['campera', 'saco', 'buzo', 'metida'], csup=['4d4538', '3a3f47', '5a3f38', '7f8a8c'], csup2='2f2b2a', ccam=['a59c84', '9a9a90'], cinf=['3f4954', '34383f', '4c4a45', '3b3f46'], corbata=[None, '6a2f2a', None, '34465a'], partida=True, peinado=['corto', 'corto', 'revuelto', 'corto'], barba=False, _mujer=False, _cuerpo=['normal', 'robusto', 'flaco', 'normal'], _heridas=[['costillas'], ['muslo'], ['vientre'], ['costado', 'canilla']], _boca=0, _manos=1, sucio=.6),
    # Bruto: estibador de brazos enormes
    _zombie_brute=dict(sup=['remera', 'metida', 'remera'], csup=['6a6456', '39455a', '7a4a34'], csup2='2f2b2a', cinf=['3f4954', '2a303b', '4a4438'], gigante='bruto', cadena=[True, False, True], chaleco=[None, 'tactico', None], cchal='23262b', corta=True, zapato='bota', czap='241f1b', peinado=['rapado', 'calvo', 'corto'], barba=[False, True, False], _mujer=False, _cuerpo='robusto', _heridas=[['mejilla', 'muslo'], ['ojo'], ['mandibula', 'canilla']], _arrancada=None, _boca=1., _manos=2, sucio=.8),
    # Bruto mutante: puerta de auto y senial de transito clavadas en la carne
    _mutant_brute=dict(sup='remera', csup=['4f5048', '3c4148'], cinf=['3a3d33', '33373c'], gigante='chatarra', cpuerta=['7a3226', '8a8f90'], corta=True, zapato='bota', czap='241f1b', peinado='calvo', barba=False, _mujer=False, _cuerpo='robusto', _heridas=[['mandibula', 'rodilla'], ['ojo', 'canilla']], _arrancada=None, _boca=1.3, _manos=2, _piel=['6a6354', '665a50'], sucio=1.),
    # Estirado: hombre de traje al que le crecieron los huesos
    _rotten_mutant=dict(sup='saco', csup=['34373d', '4a443e', '3d4248'], ccam='9a9484', corbata=['6a2f2a', '34465a', '5a5434'], cinf=['2f3238', '3d3a38', '33383d'], estirado=True, zapato='zapato', czap='1f1d1c', peinado=['corona', 'corto', 'calvo'], barba=False, _mujer=False, _cuerpo='flaco', _heridas=[['mandibula', 'costillas', 'canilla'], ['craneo', 'vientre'], ['nariz', 'costado', 'rodilla']], _boca=.6, _manos=2, sucio=.9, _piel=['6c6a5c', '73705f', '5f5c50']),
    # Mutante chico: sujeto de prueba con un brazo de hueso
    _mutante=dict(sup='buzo', csup=['8f8f86', 'a38a5a', '7f8a86'], csup2='3a3b3d', numero=True, cinf='=csup', cuchilla=True, zapato='zapatilla', descalzo=['l', 'r', 'l'], peinado=['rapado', 'calvo', 'rapado'], pulsera='c0b14a', barba=False, _mujer=[False, True, False], _cuerpo=['normal', 'flaco', 'normal'], _heridas=[['mejilla', 'costillas'], ['ojo', 'espalda'], ['mandibula', 'muslo']], _arrancada='r', _boca=1., sucio=.6))
# escala por hueso y corrimientos en pixeles: mismo esqueleto, otra persona
GRANDE = dict(chest=(1.22, 1.06, 1.35), pelvis=(1.05, 1, 1.12), uarm_l=(1.35, 1.12, 1.35), farm_l=(1.45, 1.22, 1.45), uarm_r=(1.6, 1.14, 1.6), farm_r=(1.95, 1.34, 1.95), thigh_l=(1.12, 1, 1.15), thigh_r=(1.12, 1, 1.15), calf_l=(1.1, 1, 1.12), calf_r=(1.1, 1, 1.12), head=(.98, .98, .98)); GRANDE.update({f'hand_{l}': GRANDE[f'farm_{l}'] for l in 'lr'}, foot_l=GRANDE['calf_l'], foot_r=GRANDE['calf_r'])
BRUTO = dict(chest=(1.3, 1.06, 1.4), pelvis=(1.12, 1, 1.2), thigh_l=(1.18, 1, 1.2), thigh_r=(1.18, 1, 1.2), calf_l=(1.15, 1, 1.15), calf_r=(1.15, 1, 1.15), foot_l=(1.15, 1, 1.15), foot_r=(1.15, 1, 1.15), head=(.92, .92, .92)); BRUTO.update({f'{h}_{l}': k for l in 'lr' for h, k in (('uarm', (1.55, 1.08, 1.6)), ('farm', (1.6, 1.12, 1.65)), ('hand', (1.6, 1.12, 1.65)))})
LARGO = 1.22; ESTIRA = dict(head=(.84, 1.16, .92)); ESTIRA.update({f'{h}_{l}': (.92, LARGO if h in ('thigh', 'calf') else 1.32 if h in ('uarm', 'farm', 'hand') else 1, .92) for l in 'lr' for h in ('uarm', 'farm', 'hand', 'thigh', 'calf', 'foot')})
FORMA = dict(_zombie_brute=({**BRUTO, 'head': (1.02, .86, 1.02)}, dict(head=(0, -1., 1.8))), _mutant_brute=({**BRUTO, 'chest': (1.5, 1.24, 1.7), 'uarm_l': (1.6, 1.1, 1.6), 'farm_l': (1.75, 1.2, 1.75), 'hand_l': (1.75, 1.2, 1.75), 'uarm_r': (2., 1.22, 2.), 'farm_r': (2.2, 1.48, 2.2), 'hand_r': (2.2, 1.48, 2.2), 'thigh_l': (1.3, 1.1, 1.35), 'thigh_r': (1.3, 1.1, 1.35), 'calf_l': (1.25, 1.1, 1.25), 'calf_r': (1.25, 1.1, 1.25), 'foot_l': (1.25, 1.1, 1.25), 'foot_r': (1.25, 1.1, 1.25), 'head': (1.3, 1.22, 1.25)}, dict(pelvis=(0, 1.05, 0), head=(0, 1.6, 5.))), _rotten_mutant=(ESTIRA, dict(pelvis=(0, 10.5 * (LARGO - 1), 0), head=(0, -.6, 1.2))), _crawler=({f'{h}_{l}': (1.02, 1.3, 1.02) if h != 'calf' else (.85, 1, .85) for l in 'lr' for h in ('uarm', 'farm', 'hand', 'calf')}, {}),
    _mutante=(dict(uarm_r=(1.3, 1.1, 1.3), farm_r=(1.35, 1.15, 1.35), hand_r=(1.35, 1.15, 1.35)), {}), _mutant_zombie=(GRANDE, dict(head=(0, -2.2, 2.6))), _patient_zero=({**GRANDE, 'farm_l': (1.95, 1.3, 1.95), 'hand_l': (1.95, 1.3, 1.95), 'uarm_l': (1.55, 1.1, 1.55), 'uarm_r': (1.45, 1.1, 1.45), 'farm_r': (1.6, 1.2, 1.6), 'hand_r': (1.6, 1.2, 1.6)}, dict(head=(0, -1.4, 1.8))), _spitter=(dict(chest=(1.34, 1.02, 1.35), pelvis=(1.34, 1, 1.4), uarm_l=(1.2, 1, 1.2), uarm_r=(1.2, 1, 1.2), farm_l=(1.1, 1, 1.1), farm_r=(1.1, 1, 1.1), thigh_l=(1.3, 1, 1.35), thigh_r=(1.3, 1, 1.35), calf_l=(1.12, 1, 1.15), calf_r=(1.12, 1, 1.15)), dict(head=(0, -.2, .8))))
CUANTOS = {t: dict(_dead_beard=2, _immortal=2, _mutant_zombie=2, _patient_zero=1, _zombie_brute=3, _mutant_brute=2, _rotten_mutant=3, _mutante=3).get(t, 4) for t in TIPOS}; TODOS = [(t, k) for t in TIPOS for k in range(CUANTOS[t])]


def receta(t, k):
    d = {c: v for c, v in TIPOS[t].items() if not (isinstance(v, list) and v[k % len(v)] is None and c == 'cinf')}
    if TIPOS[t]['sup'] == 'overol' or isinstance(TIPOS[t]['sup'], list) and TIPOS[t]['sup'][k % len(TIPOS[t]['sup'])] == 'overol': d['cinf'] = '=csup'
    i = 200 + list(TIPOS).index(t) * 8 + k; r = G.receta(t, k, d, i); r['id'] = f'{t[1:]}_{k + 1}'; r['oficio'] = t; r['tinta'] = 1; return r


class Especial(G.Persona):
    def __init__(s, r, px=32): s.t = r['oficio']; super().__init__(r, px)
    def franja(s, P, c):
        """Vueltas de venda: cual es cada pixel y su borde."""
        u = P[..., 2] if c in ('izq', 'der') else P[..., 0]; q = P[..., 1] + .34 * u * (1 if c in ('frente', 'izq') else -1) + .6 * (ruido(P * [1, .1, 1], 3., s.S + 200) - .5); f = np.floor(q / 1.9 + 1000); return f, (q / 1.9 + 1000 - f) < .27

    def venda(s, P, c, i=0):
        f, b = s.franja(P, c); r = tono(VENDA, P, c, s.S + 201 + i, .5, .25); k = .84 + .22 * bloque(np.dstack([f, f * 0, f * 0]), 1., s.S + 202); r = r * k[..., None]; r[b] = VENDA[1] * .92
        q = ruido(P, 2.3, s.S + 203 + i); m = q > .70; r[m] = (r * .45 + tono(PUS, P, c, s.S) * .55)[m]; return Z.pinta_sangre(r, P, np.clip(2.6 * (ruido(P, 3., s.S + 204 + i) - .5), 0, .62), s.S + 205, .25)

    def quema(s, P, c, i=0):
        """Costra negra partida: en las grietas se ve la carne."""
        r = tono(CARBON, P, c, s.S + 210 + i, 1.2); g = np.abs(ruido(P, 2.1, s.S + 211 + i) - .5); a = ruido(P, 4., s.S + 212 + i); m = g < .055 + .05 * (a > .55); r[m] = tono(VIVA, P, c, s.S + 213)[m]; m = a > .74; r[m] = tono(CARNE, P, c, s.S + 214, 1.2)[m]; m = (ruido(P, 1.6, s.S + 215) > .80) | (c == 'arriba') & (bloque(P, .5, s.S) > .55); r[m] = tono(CENIZA, P, c, s.S + 216)[m]; return r

    def rama(s, P, c, i=0):
        """Marca que deja la corriente: ramas rojas que salen de la mano y suben."""
        r = np.abs(ruido(P * [1, .55, 1], 1.7, s.S + 220 + i) - .5) < .055; return r & (ruido(P, 4., s.S + 221) > .36)

    def escarcha(s, r, P, c, cuanto=.5):
        m = ruido(P, 1.7, s.S + 231) + .30 * bloque(P, .5, s.S + 230) > 1.12 - cuanto * (1.25 if c == 'arriba' else .5); r[m] = tono(HIELO, P, c, s.S + 232, .5)[m]; return r

    def piel(s, P, c, i=0):
        if s.r.get('quemado'): return s.quema(P, c, i)
        r = super().piel(P, c, i); y = P[..., 1]
        if s.r.get('helado'): m = y < 13.4 + bloque(P * [1, 0, 1], 1., s.S + 233) * 1.4; m &= y > 6; r[m] = tono(CARBON, P, c, s.S + 234)[m]; r = s.escarcha(r, P, c, .22)
        if s.r.get('rayo'):
            m = s.rama(P, c, i); r[m] = tono(VIVA, P, c, s.S + 222)[m]
            if i == 1: m = (P[..., 0] < 0) & (y < 15.6 + 2 * bloque(P * [1, 0, 1], 1., s.S + 223)); r[m] = s.quema(P, c, 5)[m]
        return r

    def tela(s, P, c, *a, **k):
        r = super().tela(P, c, *a, **k)
        if s.r.get('quemado'): m = ruido(P, 2.4, s.S + 217) > .56; r[m] = tono(CARBON, P, c, s.S + 218)[m]
        if s.r.get('helado'): r = s.escarcha(r, P, c, .30)
        if s.r.get('rayo'): m = (P[..., 0] < -3) & (P[..., 1] < 20.5 + bloque(P, 1., s.S + 224)); r[m] = r[m] * .5
        return r

    def cuerpo(s, P, c, parte):
        g = G.GRUPO[parte]; r = super().cuerpo(P, c, parte)
        if s.t == '_mummy' and g != 'cabeza' and not g.startswith('pierna'):
            m = (P[..., 1] > 11.2) & (ruido(P, 2.4, s.S + 206) < .80) & ((g == 'torso') | (P[..., 1] > 13)); r[m] = s.venda(P, c)[m]; r = s.herido(r, P, c, g)
        if s.t == '_mummy' and g == 'pierna_r' and s.r['arnes'] == 'yeso': m = P[..., 1] > 1; r[m & (P[..., 1] < 9)] = tono(YESO, P, c, s.S + 207)[m & (P[..., 1] < 9)]
        return r

    def calzado(s, P, c): return super().calzado(P, 'atras' if s.r.get('altas') and c == 'frente' else c)
    def craneo(s, P, c):
        r = super().craneo(P, c); y, x = P[..., 1], P[..., 0]
        if s.t == '_mummy':
            v = s.venda(P, c, 3); ojo = -1 if s.r['semilla'] % 2 else 1
            m = np.ones(P.shape[:2], bool) if c != 'frente' else ~((np.abs(x - 2 * ojo) < 1.6) & (np.abs(y - 28) < 1.1) | (np.abs(x) < 2.6) & (y < 26)); r[m] = v[m]
            if c == 'frente': m = (np.abs(x + 2 * ojo) < 1.6) & (np.abs(y - 28) < 1.2); r[m] = Z.pinta_sangre(v, P, np.full(P.shape[:2], .62), s.S + 208, .4)[m]
        if s.r.get('quemado') and c == 'frente': q = s.quema(P, c, 2); m = ((y > 29) | (y < 27) & (np.abs(x) > 3) | (np.abs(x) > 3.5)); r[m] = q[m]; m = (y < 27.2) & (y > 26) & (ruido(P, 1.4, s.S) > .5); r[m] = q[m]
        if s.r.get('helado'): r = s.escarcha(r, P, c, .16)
        if s.r.get('helado') and c == 'frente': m = (np.abs(x) < 1.3) & (np.abs(y - 27) < 1.1) & (bloque(P, .5, s.S + 235) > .25); r[m] = CARBON[1]
        if s.r.get('rayo') and c != 'arriba': m = s.rama(P, c, 9) & (y < 29.5); r[m] = tono(VIVA, P, c, s.S + 225)[m]
        return r

    # ---- piezas de cada tipo
    def e_immortal(s):
        V = s.sup; Y1 = rampa(s.r['estanco'], 1.); f = lambda P, c: s.hueco(s.mugre(np.where((np.abs(P[..., 1] - 19) < .6)[..., None], Y1[2], tono(V, P, c, s.S + 300, 1.1)), P, c, 1), P, ruido(P, 2.6, s.S + 301) < .84)
        s.capa('torso', f, 'traje', 1.05, 10.4, nivel=3)
        for l, q in LADOS: s.capa('brazo_' + l, f, 'traje_b' + l, .8, 13.6, nivel=3); s.capa('pierna_' + l, f, 'traje_p' + l, .75, 4, nivel=2); s.ad(s.liso(Y1, 302), 'junta_' + l, 'farm_' + l, (min(4 * q, (4 + s.an) * q), 13.4, -2), (max(4 * q, (4 + s.an) * q), 14.4, 2), infla=1., capa='chaleco', nivel=2)
        def capucha(P, c): y, x = P[..., 1], P[..., 0]; q = s.mugre(tono(V, P, c, s.S + 303, 1.1), P, c, 9); v = (c == 'frente') & (np.abs(x) < 3.4) & (y > 25.6) & (y < 30.2); q[v] = CABLE[1]; g = v & (np.abs(np.abs(y - 28.2) - .8 * np.abs(x + .4)) < .22); q[g] = HIELO[3]; return np.dstack([q, ~v | g | (np.abs(x) > 3) | (y > 29.8) | (y < 26)])
        s.encima.setdefault('cabeza', []).append(capucha); s.ad(capucha, 'capuchon', 'head', (-4, 24, -4), (4, 32.6, 4), infla=1.15, sin=('abajo',), capa='sup', nivel=3, sil=4); s.ad(s.liso(Y1, 304), 'filtro', 'head', (-1.5, 23, 4.4), (1.5, 25.8, 7), capa='casco', nivel=2, sil=3)
        B = rampa('3a3f42', 1.); s.ad(lambda P, c: np.where((np.abs(P[..., 1] - 22) < .7)[..., None], Y1[2], tono(B, P, c, s.S + 305)), 'bateria', 'chest', (-3, 16.4, -6.1), (3, 25, -3), capa='chaleco', nivel=3, sil=4)
        for l, q in LADOS: s.ad(s.liso(METAL, 306), 'borne_' + l, 'chest', (q * 1.7 - .5, 25, -5.1), (q * 1.7 + .5, 26.2, -4.1), capa='chaleco', nivel=2, sil=3); s.ad(s.liso(rampa('7a2a1f') if q > 0 else CABLE, 307), 'manguera_' + l, 'chest', (min(q * 3.6, q * 4.8), 17, -7), (max(q * 3.6, q * 4.8), 18.2, 3.6), capa='chaleco', nivel=2, sil=3); s.ad(s.liso(rampa('7a2a1f') if q > 0 else CABLE, 308), 'cable_' + l, 'farm_' + l, (min(q * 8.5, q * 9.4), 12.4, -.6), (max(q * 8.5, q * 9.4), 18.6, .4), capa='chaleco', nivel=2, sil=3)
        s.ad(s.liso(rampa('6b2a20'), 309), 'arco_chapa', 'chest', (-1.6, 20, 3.), (1.6, 22, 3.5), capa='chaleco', nivel=1)

    def bilis(s, r, P, d, i): return np.where((d + .55 * (bloque(P, 1., s.S + i) - .5) > .5)[..., None], tono(rampa('6e6a2c', 1.), P, 'frente', s.S + i + 1), r)
    def e_spitter(s):
        def panza(P, c):
            r = tono(s.piel_, P, c, s.S + 310, .9); m = np.abs(ruido(P, 2.4, s.S + 311) - .5) < .045; r[m] = MORADO[2]; m = ruido(P, 2., s.S + 312) > .78; r[m] = tono(PUS, P, c, s.S + 313)[m]; r = s.bilis(r, P, .95 * Z.bola(P, [.4, 18.5, 6], [2, 5, 4]) if c == 'frente' else np.zeros(P.shape[:2]), 314)
            if c == 'frente': d = np.hypot((P[..., 0] + 1.6) / 1.2, (P[..., 1] - 14) / 1.9); r[d < 1.25] = CARNE[2]; r[d < .75] = CARNE[0] * .7
            return r
        s.ad(panza, 'panza', 'pelvis', (-4.3, 10.6, 1.6), (4.3, 18.2, 6.6), nivel=3, sil=4); s.ad(panza, 'panza2', 'pelvis', (-3.2, 11.6, 6.6), (3.2, 16.8, 7.7), nivel=2, sil=3); s.ad(panza, 'pecho_g', 'chest', (-3.7, 18, 1.6), (3.7, 22, 4.2), nivel=2, sil=3)
        for l, q in LADOS: s.ad(panza, 'rollo_' + l, 'pelvis', (min(q * 3.8, q * 5.6), 11, -2), (max(q * 3.8, q * 5.6), 16, 3), nivel=2, sil=3)
        pap = lambda P, c: s.bilis(tono(PUS, P, c, s.S + 315, 1.4) * .5 + tono(s.piel_, P, c, s.S + 316) * .5, P, .9 * Z.bola(P, [0, 23.6, 6], [2, 2.6, 3]), 317)
        s.ad(pap, 'papada', 'head', (-3.7, 20.3, -.6), (3.7, 24.2, 5.6), nivel=3, sil=4); s.ad(pap, 'papada_l', 'head', (3, 21, -2), (5.6, 25.6, 3), giro=((0, 0, 8), (4, 23, 0)), nivel=3, sil=4); s.ad(pap, 'papada_r', 'head', (-5.1, 20.6, -2.4), (-3, 24.4, 2), nivel=2, sil=3)
        s.ad(lambda P, c: tono(rampa('6e6a2c', 1.), P, c, s.S + 318), 'hilo', 'head', (-.9, 19.4, 5.4), (.1, 24.6, 5.9), nivel=1); s.ad(lambda P, c: tono(rampa('6e6a2c', 1.), P, c, s.S + 319), 'hilo2', 'head', (.9, 21.4, 5.4), (1.6, 24.6, 5.9), nivel=1)

    def e_zombie_player(s):
        s.ad(s.liso(rampa('6b6350'), 320), 'rollo', 'chest', (-4.6, 11.4, -7), (4.6, 14.6, -3.8), capa='chaleco', nivel=2, sil=3); s.ad(s.liso(METAL, 321), 'olla', 'chest', (3.5, 14.8, -6.4), (5.4, 17.8, -4), capa='chaleco', nivel=2, sil=3); s.ad(s.liso(rampa('5a4630'), 322), 'hacha_m', 'chest', (-4.9, 14.6, -4.6), (-4.1, 27, -3.8), capa='chaleco', giro=((0, 0, 8), (-4, 14, -4)), nivel=2, sil=3); s.ad(s.liso(METAL, 323), 'hacha_f', 'chest', (-5, 24.6, -6), (-4, 27, -2.9), capa='chaleco', giro=((0, 0, 8), (-4, 14, -4)), nivel=2, sil=3)
        if s.r.get('bufanda'): V = rampa(s.r['bufanda']); s.ad(s.liso(V, 324), 'bufanda', 'chest', (-4.2, 22.8, -3.2), (4.2, 25.2, 4), capa='chaleco', giro=((5, 0, 4), (0, 24, 0)), nivel=2, sil=3); s.ad(s.liso(V, 325), 'bufanda_c', 'chest', (1, 15, 2.8), (3, 23, 3.6), capa='chaleco', giro=((0, 0, 7), (2, 23, 3.4)), nivel=2)
        if s.r.get('mascara'): s.ad(s.liso(rampa('2b2d2a'), 326), 'mascara', 'chest', (-2.4, 18.6, 2.6), (2, 22.6, 4.6), capa='casco', giro=((0, 0, 11), (0, 21, 3)), nivel=2); s.ad(s.liso(rampa('5a5f58'), 327), 'mascara_f', 'chest', (-1.2, 17.8, 4), (.8, 19.8, 5.8), capa='casco', giro=((0, 0, 11), (0, 21, 3)), nivel=1); [s.ad(s.liso(HIELO, 328), f'lente{k}', 'chest', (x, 20.6, 4.5), (x + 1.3, 22, 4.9), giro=((0, 0, 11), (0, 21, 3)), capa='casco', nivel=1) for k, x in enumerate((-2, .3))]
        if s.r.get('linterna'): s.ad(s.liso(CABLE, 329), 'vincha', 'head', (-4, 29.4, -4), (4, 30.6, 4), infla=.75, sin=('arriba', 'abajo'), capa='casco', nivel=2); s.ad(lambda P, c: tono(rampa('c0b174', .6), P, c, s.S, .4) if c == 'frente' else tono(CABLE, P, c, s.S + 330), 'foco', 'head', (-1.2, 28.9, 4.4), (1.2, 31.1, 6), capa='casco', nivel=2, sil=3)

    def e_zombie_villager(s):
        if s.r.get('cajon'):
            M1 = rampa('6e5636', 1.); f = lambda P, c: tono(M1, P, c, s.S + 331) * np.where(np.mod(P[..., 1], 2.6) < .5, .45, 1.)[..., None]; s.ad(f, 'cajon', 'chest', (-4.5, 14.6, -8.3), (4.5, 21.8, -2.8), capa='chaleco', nivel=3, sil=4)
            for k, (x, z, co) in enumerate(((-3.4, -7.6, '7a2f22'), (.4, -7, '8a6a24'), (-1.6, -4.8, '4f5f2c'), (2, -4.6, '7a2f22'))): s.ad(s.liso(rampa(co), 332 + k), f'fruta{k}', 'chest', (x, 21.2, z), (x + 1.8, 23, z + 1.8), capa='chaleco', nivel=1)
            for l, q in LADOS: s.ad(s.liso(CUERO_, 336), 'tira_' + l, 'chest', (q * 2.8 - .6, 15, 2.6), (q * 2.8 + .6, 24.6, 3.2), capa='chaleco', nivel=1)
        if s.r.get('bolso'): V = rampa(s.r['bolso']); s.ad(s.liso(V, 337), 'bolso', 'pelvis', (4.2, 7.6, -3), (6.6, 13.6, 3), capa='chaleco', nivel=2, sil=3); s.ad(s.liso(V, 338), 'bolso_c', 'chest', (-.6, 12.4, 2.7), (.6, 26, 3.2), capa='chaleco', giro=((0, 0, 32), (0, 19, 2)), nivel=2)

    def garra(s, P, c, i=0, corte=11.):
        r = tono(rampa('8d8068', .8), P, c, s.S + 600 + i, .8); m = P[..., 1] + 2 * ruido(P, 1.2, s.S + 601 + i) > corte + 1; r[m] = tono(CARNE, P, c, s.S + 602 + i)[m]; m = ruido(P, 1., s.S + 603 + i) > .64; r[m] = rampa('4a2a22', .8)[1]; return r
    def musgo(s, P, c, i=0): return tono(rampa('46552f', 1.1), P, c, s.S + 420 + i, 1.5, 2.)
    def e_swampy(s):
        s.soga(); g = np.random.default_rng(s.S)
        for n, h, a, b, k in (('m1', 'chest', (-4.9, 22.8, -3), (1.6, 25.6, 2.8), 4), ('m2', 'chest', (-3.4, 16, -4.4), (3.4, 24.6, -2), 4), ('m3', 'head', (-4.4, 31, -4.4), (2.6, 33.2, 3.2), 4), ('m4', 'uarm_l', (4.4, 22.6, -2.8), (8.8, 25, 2.8), 3)): s.ad(lambda P, c: s.musgo(P, c), n, h, a, b, capa='chaleco', nivel=3, sil=k)
        for k in range(7): x, z, l = g.uniform(-4.6, 3.8), (2.9 if k % 2 else -4.4), g.uniform(5, 10); s.ad(lambda P, c, k=k: s.musgo(P, c, k), f'liana{k}', 'chest', (x, 23.4 - l, z), (x + .8, 23.6, z + .5), capa='chaleco', giro=((float(g.uniform(-4, 8)) * (1 if z > 0 else -1), 0, float(g.uniform(-7, 7))), (x, 23.6, z)), nivel=2, sil=3 if k < 4 else None)
        for l, q in LADOS: s.ad(lambda P, c: s.musgo(P, c, 9), 'liana_b' + l, 'farm_' + l, (min(q * 6, q * 6.9), 6, .4), (max(q * 6, q * 6.9), 14.2, .9), capa='chaleco', giro=((5, 0, q * 5), (q * 6, 14, 0)), nivel=2, sil=3)
        for k in range(4): x, y = g.uniform(-3.8, 2), g.uniform(24.4, 25.6); s.ad(s.liso(rampa('8a6f4a'), 430 + k), f'hongo{k}', 'chest', (x, y, -1.6 + k * .5), (x + 1.7, y + .7, .2 + k * .5), capa='chaleco', giro=((0, 0, float(g.uniform(-16, 16))), (x, y, 0)), nivel=1); s.ad(s.liso(rampa('6d6a3a'), 434 + k), f'junco{k}', 'chest', (-3 + 1.6 * k, 22, -4.6), (-2.5 + 1.6 * k, 29 + g.uniform(0, 4), -4.1), capa='chaleco', giro=((float(g.uniform(-14, 0)), 0, float(g.uniform(-12, 12))), (0, 22, -4)), nivel=2, sil=3)

    def e_undead_miner(s):
        if s.r.get('respirador'):
            V = rampa('2a2c2b'); s.ad(s.liso(V, 440), 'resp', 'head', (-2.6, 23.6, 3.6), (2.6, 26.8, 5.6), capa='casco', nivel=3, sil=4)
            for l, q in LADOS: s.ad(s.liso(rampa('5f3f4c' if s.r['semilla'] % 2 else '6f653a'), 441), 'cart_' + l, 'head', (min(q * 1.8, q * 4.6), 23.2, 4.4), (max(q * 1.8, q * 4.6), 26, 6.6), giro=((0, q * 20, 0), (q * 2, 25, 5)), capa='casco', nivel=3, sil=4)
        s.ad(s.liso(rampa('2e3133'), 442), 'bateria_m', 'pelvis', (-2.1, 11.6, -3.9), (2.1, 14.2, -2.5), capa='chaleco', nivel=2, sil=3); s.ad(s.liso(CABLE, 443), 'cable_m', 'chest', (1.6, 15, -3.8), (2.2, 28, -3.2), capa='chaleco', giro=((3, 0, -3), (2, 15, -3)), nivel=1)
        if s.r.get('manguera'): s.soga(rampa('a07a22', 1.), 5.2, 17.4, nombre='mang')
        else: s.ad(s.liso(rampa('6e4a2a'), 444), 'mango', 'chest', (-.6, 9.9, -5.8), (.7, 31, -4.7), capa='chaleco', giro=((0, 0, 32), (0, 20, -5)), nivel=2, sil=4); s.ad(s.liso(METAL, 445), 'pala', 'chest', (-1.8, 29.4, -6), (1.8, 35, -5), capa='chaleco', giro=((0, 0, 32), (0, 20, -5)), nivel=2, sil=4)
        s.ad(s.liso(rampa('9a8a35'), 446), 'reflejo', 'chest', (-4.5, 15.6, -2.6), (4.5, 16.8, 2.7), sin=('arriba', 'abajo'), capa='chaleco', infla=.3, nivel=2)

    def e_crawler(s):
        f = lambda P, c: s.masa(P, c, 5)
        for l, q in LADOS:
            for k, x in enumerate((4.1, 5.5, 6.9)): s.ad(lambda P, c, k=k: s.garra(P, c, k), f'garra{k}{l}', 'farm_' + l, (min(q * x, q * (x + .8)), 9.4, .6), (max(q * x, q * (x + .8)), 12.3, 1.4), giro=((-22, 0, 0), (0, 12, 1)), nivel=2, sil=3 if k != 1 else None)
        for k in range(6): s.ad(s.liso(HUESO, 453 + k, .7), f'espina{k}', 'chest' if k > 1 else 'pelvis', (-.8, 13.4 + 1.8 * k, -3.6), (.8, 14.4 + 1.8 * k, -1.8), giro=((18, 0, 0), (0, 14 + 1.8 * k, -2)), nivel=2, sil=3)
        for k in range(3): s.ad(lambda P, c, k=k: tono(rampa('6d3a35', .8), P, c, s.S + 460 + k), f'tripa_a{k}', 'pelvis', (-2.6 + 1.9 * k, 7.6 - k, -.6), (-1.4 + 1.9 * k, 12.4, .6), giro=((-14 + 9 * k, 0, 10 - 9 * k), (0, 12.4, 0)), nivel=2)

    def ampolla(s, P, c, i=0): r = tono(rampa('8f6258', .8), P, c, s.S + 470 + i, 1.4); m = np.abs(ruido(P, 1.5, s.S + 471 + i) - .5) < .06; r[m] = CARNE[2]; m = bloque(P, .5, s.S + 472) > .93; r[m] = rampa('a89a72', .7)[2]; return r
    def e_blister_zombie(s):
        g = np.random.default_rng(s.S + 5)
        for k, (h, x, y, z, t) in enumerate((('head', 1.2, 28.6, -3.6, 4.6), ('head', -5.2, 25.4, -1.6, 2.8), ('head', -2.8, 31, -1, 2.6), ('chest', 2.4, 22.4, -2.4, 4.4), ('chest', -5.4, 20.6, -4.6, 4.8), ('chest', .4, 16.4, -5, 4.), ('chest', -3.6, 16.8, 1.8, 2.8), ('chest', 1.2, 18.6, 1.9, 2.4), ('pelvis', .6, 12.6, 1.8, 2.7), ('uarm_l', 6.6, 19, -1.4, 3.), ('farm_r', -9.2, 14.2, -1.2, 2.8), ('uarm_r', -8.6, 21, -.4, 2.6), ('thigh_l', 2.8, 7.8, -1, 2.4), ('farm_l', 5, 13, 1.6, 1.9), ('head', 2.2, 24.6, 2.8, 1.8))): t *= float(g.uniform(.85, 1.15)); s.ad(lambda P, c, k=k: s.ampolla(P, c, k), f'ampolla{k}', h, (x, y, z), (x + t, y + t * .9, z + t), capa='chaleco', giro=((float(g.uniform(-18, 18)), float(g.uniform(-25, 25)), float(g.uniform(-14, 14))), (x + t / 2, y + t / 2, z + t / 2)), nivel=3 if k < 6 else 2, sil=4 if k < 6 else 3 if k < 11 else None)

    def e_zombie_brute(s):
        s.gigante(); s.bandas(lambda P, c: s.mugre(np.where((np.abs(np.mod(P[..., 1], 100) - s.eje(P)) < .42)[..., None], rampa('a9a994', .6)[3], tono(rampa('a8642a', 1.), P, c, s.S + 485)), P, c, 9), lambda n, h, a, b, **k: s.ad(s._b, n, h, a, b, capa='chaleco', nivel=3, sil=4, **k))
        if s.r.get('cadena'):
            f = lambda P, c: tono(METAL, P, c, s.S + 480) * np.where(np.mod(np.floor((P[..., 1] - P[..., 0]) * 1.4), 2) == 0, .55, 1.)[..., None]; s.ad(f, 'cadena_f', 'chest', (-5, 18.6, 2.6), (5, 19.8, 3.4), capa='chaleco', giro=((0, 0, 30), (0, 19, 0)), nivel=2, sil=3); s.ad(f, 'cadena_c', 'chest', (4.6, 6, 2.4), (5.6, 16, 3.2), capa='chaleco', giro=((0, 0, 6), (5, 16, 3)), nivel=2, sil=3)
    def eje(s, P): return np.where(P[..., 1] < 16.2, 14.9, 17.6)
    def bandas(s, f, pon):
        s._b = f; pon('banda_p', 'chest', (-s.tx, 16.5, -s.tz), (s.tx, 18.7, s.tz), infla=.75, sin=('arriba', 'abajo'))
        for l, q in LADOS: x = sorted((4 * q, (4 + s.an) * q)); pon('banda_' + l, 'farm_' + l, (x[0], 13.9, -2), (x[1], 15.9, 2), infla=.5, sin=('arriba', 'abajo'))
    def e_mutant_brute(s):
        s.gigante(); V = rampa(s.r['cpuerta'], 1.)
        def puerta(P, c):
            q = s.mugre(tono(V, P, c, s.S + 490), P, c, 12); y = P[..., 1]; x = P[..., 2] if c in ('izq', 'der') else P[..., 0]
            if c in ('izq', 'der'): v = (y > 18.6) & (y < 22.6) & (np.abs(x) < 3.6); q[v] = CABLE[1]; m = v & (np.abs(np.abs(x) - .7 * np.abs(y - 20)) < .3); q[m] = HIELO[3]; m = (np.abs(y - 16.6) < .4) & (x > 1.6); q[m] = METAL[3]; m = np.abs(y - 13.6) < .3; q[m] = V[0]
            return q
        s.ad(puerta, 'puerta', 'farm_l', (7.6, 11, -5.2), (9.1, 23.4, 5.2), capa='chaleco', giro=((0, 0, -4), (8, 16, 0)), nivel=3, sil=4)
        g = ((-12, 0, -17), (2, 20, -3)); s.ad(lambda P, c: np.where(((np.mod(P[..., 1], 1.6) < .5) & (np.abs(P[..., 0] - 2.3) < .3) & (c in ('frente', 'atras')))[..., None], CABLE[0], tono(METAL, P, c, s.S + 491, 1.2)), 'poste', 'chest', (2.15, 20.4, -3.2), (2.62, 36, -2.73), capa='chaleco', giro=g, nivel=3, sil=4)
        def cartel(P, c): x, y = P[..., 0] - 2.4, P[..., 1] - 36; q = np.zeros(P.shape) + rampa('8a2a20')[2]; q[(np.abs(x) > 2.4) | (np.abs(y) > 2.4)] = rampa('b8b4a4')[3]; q[(np.abs(y) < .7) & (np.abs(x) < 1.8)] = rampa('b8b4a4')[3]; return s.mugre(q, P, c, 13)
        s.ad(cartel, 'cartel', 'chest', (-.6, 33, -2.7), (5.4, 39, -2.4), capa='chaleco', giro=((-12, 0, -17), (2, 20, -3)), nivel=3, sil=4)
        def viga(P, c):
            if c in ('arriba', 'abajo'): return tono(rampa('8a6c44', .9), P, c, s.S + 492, 1.3)
            u = P[..., 0] if c in ('frente', 'atras') else P[..., 2]; q = tono(rampa('6b4c2f', 1.2), P, c, s.S + 492, 1.) * (.72 + .5 * bloque(np.dstack([u, P[..., 1] * .12, u * 0]), .5, s.S + 489))[..., None]; q[np.abs(ruido(P * [1, .16, 1], 1.7, s.S + 488) - .5) < .04] = rampa('2c1e13')[1]; return q
        g = ((-16, 0, 27), (-5, 21, -4)); s.ad(viga, 'viga', 'chest', (-6.6, 14.4, -5.6), (-3.8, 33, -2.8), capa='chaleco', giro=g, nivel=3, sil=4); CL = rampa('9c7c50', 1.2)
        for k, (x, z, a, h) in enumerate(((-6.6, -5.6, 1., 4.2), (-5.5, -4.4, .8, 2.4), (-4.6, -5.5, .8, 5.6), (-6.2, -3.8, .9, 1.6), (-4.7, -3.8, .8, 3.1))): s.ad(s.liso(CL, 480 + k, 1.3), f'astv{k}', 'chest', (x, 32.8, z), (x + a, 33 + .6 * h, z + a), capa='chaleco', giro=g, nivel=2, sil=4 if h > 4 else 3)
        for k, y in enumerate((25.4, 27.2)): s.ad(s.liso(rampa('5b3a28'), 486), f'clavo{k}', 'chest', (-5.6 + k, y, -3), (-5.2 + k, y + .4, -.6), giro=g, nivel=1)
        s.carnaza()
        for k in range(3): s.ad(s.liso(HUESO, 493 + k, .7), f'costb{k}', 'chest', (-3.9, 16.6 + 1.7 * k, 1.8), (3.9, 17.4 + 1.7 * k, 2.9), giro=((0, 0, 4 * (-1) ** k), (0, 17 + 1.7 * k, 2)), nivel=2)
    def carnaza(s):
        """El brazo que siguio creciendo: carne amontonada sobre carne, con lo que se fue tragando."""
        g = np.random.default_rng(s.S + 520); DE = (CARNE, FRESCA, None, None, SECA, None)
        def trozo(k):
            def f(P, c):
                R = DE[k % 6]; q = s.masa(P, c, 20 + k) if R is None else tono(R, P, c, s.S + 521 + k, 1.7) * (.86 + .3 * ruido(P, 3., s.S + 519))[..., None]; m = np.abs(ruido(P, 2.2, s.S + 522 + k) - .5) < .05; q[m] = FRESCA[2] if R is None else SECA[0]; return q
            return f
        for k, (h, x, y, z, a, b, d) in enumerate((('uarm_r', -9.6, 19.4, -2.8, 4.4, 5.2, 5), ('uarm_r', -7.4, 17.4, .6, 3.4, 3.6, 2.8), ('uarm_r', -8.8, 22.6, -1.4, 3.6, 3.4, 3.4), ('farm_r', -8.9, 13.4, -2.6, 3.6, 4.4, 3), ('farm_r', -6.6, 14.6, 1.2, 3.2, 3.2, 2.2), ('farm_r', -9.2, 10.4, -.6, 3.2, 3.8, 3.4), ('farm_r', -6.2, 10.2, -2.9, 3.4, 3.6, 3), ('farm_r', -8.4, 8.2, -2.2, 4.6, 3, 4.6), ('farm_r', -5.4, 8.6, .8, 2.6, 3, 2.4), ('farm_r', -9.8, 15.6, .2, 2.2, 2.6, 2.2), ('farm_r', -4.6, 12.8, -1, 1.8, 2.6, 2.6), ('uarm_r', -10.2, 17.8, -.8, 2.4, 2.6, 2.6))):
            s.ad(trozo(k), f'carne{k}', h, (x, y, z), (x + a, y + b, z + d), giro=(tuple(float(v) for v in g.uniform(-17, 17, 3)), (x + a / 2, y + b / 2, z + d / 2)), nivel=3 if k in (0, 3, 5, 7) else 2, sil=4 if k in (0, 2, 3, 5, 7) else 3)
        C2 = rampa('77736a', .9); o = (-8, 15.4, -2.4); g2 = ((-24, 18, 34), o); s.ad(s.liso(C2, 536, 1.4), 'cascote_r', 'farm_r', (-10.4, 13.8, -4.8), (-6.8, 17, -1.8), capa='chaleco', giro=g2, nivel=2, sil=3)
        for k, (x, z, h) in enumerate(((-9.9, -4.2, 6.4), (-8.6, -2.6, 4.4), (-7.5, -4, 7.6))): s.ad(lambda P, c: tono(rampa('6e4128', 1.), P, c, s.S + 537) * np.where(np.mod(np.floor(P[..., 1] * 2), 2) == 0, .68, 1.12)[..., None], f'varilla{k}', 'farm_r', (x, 16.8, z), (x + .6, 17 + h, z + .6), capa='chaleco', giro=((-24 + 5 * k, 18, 34 - 6 * k), o), nivel=2, sil=3)
    def rostro(s):
        """Craneo, mandibula y ojos propios de cada uno de los tres grandes: de lejos no pueden parecer la misma persona."""
        fuera = ('mandibula', 'nariz', 'cejas', 'diente0', 'diente1', 'diente2', 'diente3'); s.R = [x for x in s.R if x[0].parte not in fuera]; s.silueta = [x for x in s.silueta if x[0].parte not in fuera]
        m = CARAS[s.t]; s.mapa = {16: [list(f) for f in m], 8: [[max((m[2 * y + a][2 * x + b] for a in (0, 1) for b in (0, 1)), key=PESA.index) for x in range(8)] for y in range(8)]}
        san = lambda f, k: lambda P, c: Z.pinta_sangre(f(P, c), P, np.full(P.shape[:2], k), s.S + 551, .5); pi = lambda P, c: s.masa(P, c, 31); di = lambda i: s.liso(DIENTE, 552 + i, 1.1)
        if s.t == '_zombie_brute':                                             # frente aplastada, arco de hueso sobre los ojos y una quijada que le sobra
            g = ((5, 0, 3), (0, 25, -1)); s.ad(san(lambda P, c: s.piel(P, c, 31), .22), 'quijada', 'head', (-4.9, 21.6, -1.8), (4.9, 25.3, 5.5), giro=g, nivel=4, sil=4); s.ad(san(lambda P, c: s.piel(P, c, 32), .3), 'menton', 'head', (-2.9, 20.9, 4.3), (2.5, 23.2, 6.4), giro=g, nivel=3, sil=4); s.ad(lambda P, c: s.piel(P, c, 33) * .9, 'arco', 'head', (-4.4, 28.8, 2.6), (4.4, 30.5, 5.3), giro=((8, 0, -3), (0, 29, 3)), nivel=3, sil=4); s.ad(lambda P, c: s.piel(P, c, 34), 'chata', 'head', (-1.2, 26.1, 3.8), (1.3, 27.6, 4.8), giro=((0, 0, 9), (0, 27, 4)), nivel=1)
            for k, (x, h) in enumerate(((-4.2, 2.3), (-2.5, 1.), (-.8, 1.4), (1, .8), (2.9, 1.9))): s.ad(di(k), f'colm{k}', 'head', (x, 25, 4.3), (x + 1.2, 25.2 + h, 5.4), giro=g, nivel=2, sil=3 if h > 1.8 else None)
        elif s.t == '_mutant_brute':                                           # la boca se le vencio: cuelga torcida, con los dientes que quedaron, y medio craneo hinchado
            g = ((15, 0, -12), (0, 24, -2)); s.ad(lambda P, c: tono(CARNE, P, c, s.S + 560, 1.3) * .5, 'garganta', 'head', (-3.7, 17.6, -2.6), (3.6, 24.6, 2.4), nivel=4, sil=4); s.ad(san(pi, .4), 'quijada', 'head', (-5.3, 15.6, -2), (4.9, 18.4, 6.2), giro=g, nivel=4, sil=4); s.ad(san(pi, .6), 'labio', 'head', (-5.3, 18.2, 4.9), (4.9, 19.6, 6.2), giro=g, nivel=3, sil=4); s.ad(san(pi, .5), 'maxilar', 'head', (-4.2, 24.2, 2.8), (4.2, 26.4, 5.3), giro=((0, 0, 4), (0, 25, 4)), nivel=3, sil=4)
            for k, (x, a, h) in enumerate(((-4.9, 1.5, 3.2), (-3.2, 1.2, 1.3), (-.4, 1.7, 2.5), (1.5, 1.1, .9), (3., 1.6, 3.7))): s.ad(di(k), f'dabajo{k}', 'head', (x, 19.2, 4.4), (x + a, 19.4 + h, 5.7), giro=(((15, 0, -12 + (-1) ** k * 5)), (0, 24, -2)), nivel=3, sil=4 if h > 3 else 3)
            for k, (x, a, h) in enumerate(((-3.9, 1.4, 1.7), (-2.3, 1.5, 3.1), (.1, 1.1, 1.2), (1.4, 1.5, 2.6), (3, 1., 1.5))): s.ad(di(k + 5), f'darriba{k}', 'head', (x, 24.4 - h, 3.4), (x + a, 24.6, 4.8), giro=((0, 0, (-1) ** k * 6), (x, 24.4, 4)), nivel=3, sil=4 if h > 2.8 else 3)
            s.ad(s.liso(CARNE, 561, 1.6), 'hebra0', 'head', (3.3, 17.4, 1.4), (4.7, 25.4, 2.9), giro=((0, 0, 7), (4, 25, 2)), nivel=2, sil=3); s.ad(s.liso(FRESCA, 562, 1.6), 'hebra1', 'head', (-4.4, 19.6, .6), (-3.5, 25, 1.6), giro=((6, 0, -12), (-4, 25, 1)), nivel=2, sil=3); s.ad(lambda P, c: tono(rampa('6d2f2a', 1.), P, c, s.S + 563), 'lengua', 'head', (-1.4, 15.6, 5.6), (.6, 19.9, 6.7), giro=((9, 0, 8), (0, 19.8, 6)), nivel=3, sil=3)
            s.ad(pi, 'bulto', 'head', (-5.6, 27.6, -3.8), (-1, 34.8, 2.9), giro=((-5, 6, 11), (-3, 29, 0)), nivel=4, sil=4); s.ad(s.liso(HUESO, 564, 1.1), 'hueso_c', 'head', (.6, 31, -1.4), (4.5, 32.7, 3.9), giro=((7, 0, -5), (2, 32, 1)), nivel=2, sil=3)
            def globo(P, c): q = Z.pinta_sangre(tono(rampa('9c9168', .6), P, c, s.S + 565), P, np.full(P.shape[:2], .3), s.S + 566); d = np.hypot(P[..., 0] + 2.5, P[..., 1] - 28.2); q[(c == 'frente') & (d < 1.05)] = hexa('6b4a1c'); q[(c == 'frente') & (d < .5)] = CABLE[0]; return q
            s.ad(globo, 'globo', 'head', (-4, 26.8, 3), (-1, 29.7, 5.5), giro=((0, -7, 6), (-2.5, 28, 4)), nivel=3, sil=3)
        else:                                                                  # craneo alto y angosto, sin labios, y la quijada colgando de un solo lado
            g = ((10, 0, 27), (3.2, 24.4, 0)); f = (lambda P, c: tono(s.pelo_, P, c, s.S + 570, 1.2)) if s.r['peinado'] == 'corto' else lambda P, c: s.piel(P, c, 35); s.ad(f, 'coronilla', 'head', (-3.5, 31.4, -4.2), (3.5, 34.2, 2.6), giro=((-7, 0, -3), (0, 32, 0)), nivel=4, sil=4)
            s.ad(san(lambda P, c: s.piel(P, c, 36), .4), 'quijada', 'head', (-3.2, 21, -1), (3.4, 22.9, 4.2), giro=g, nivel=4, sil=4); s.ad(s.liso(CARNE, 571, 1.5), 'tendon', 'head', (2.7, 20.6, .6), (3.7, 25.4, 2), giro=((0, 0, 5), (3, 25, 1)), nivel=2, sil=3); s.ad(lambda P, c: tono(CARNE, P, c, s.S + 572, 1.3) * .55, 'garganta', 'head', (-2.6, 21.4, -2.4), (2.6, 24.4, 1.4), nivel=3, sil=3)
            for k, x in enumerate((-2.7, -1.6, -.5, .7, 1.8)): s.ad(di(k), f'darriba{k}', 'head', (x, 22.9 + .5 * (k % 2), 3.2), (x + .9, 24.8, 4.3), nivel=2, sil=3 if k in (0, 4) else None); k % 2 == 0 and s.ad(di(k + 5), f'dabajo{k}', 'head', (x, 22.7, 3), (x + .9, 24.1, 4), giro=g, nivel=2)
    def e_rotten_mutant(s):
        for l, q in LADOS:
            for k, x in enumerate((4.1, 5.1, 6.1, 7.1)): s.ad(lambda P, c, k=k: s.garra(P, c, k, 9.6), f'dedo{k}{l}', 'farm_' + l, (min(q * x, q * (x + .7)), 7.8 + .7 * (k % 2), .2), (max(q * x, q * (x + .7)), 12.2, .9), giro=((-8, 0, q * (k - 1.5) * 4), (q * x, 12, .5)), nivel=2, sil=3)
            s.ad(s.liso(HUESO, 504), 'codo_' + l, 'farm_' + l, (min(q * 5, q * 7), 17, -3), (max(q * 5, q * 7), 19, -1.6), nivel=2)
        for k in range(5): s.ad(s.liso(HUESO, 505 + k, .7), f'vert{k}', 'chest', (-.7, 15.4 + 1.9 * k, -3.6), (.7, 16.6 + 1.9 * k, -2), giro=((22, 0, 0), (0, 16 + 1.9 * k, -2)), nivel=2, sil=3)
        for k in range(4): s.ad(lambda P, c: s.mugre(tono(s.sup, P, c, s.S + 511), P, c, 5), f'jiron{k}', 'pelvis', (-4.4 + 2.3 * k, (5.6, 7.6, 4.8, 7)[k], (2.4, -3, 2.6, -2.9)[k]), (-2.6 + 2.3 * k, 12.8, (2.9, -2.5, 3.1, -2.4)[k]), capa='sup', giro=(((6, -6, 7, -5)[k], 0, 3 * (-1) ** k), (0, 12.8, 0)), nivel=2, sil=3)
    def e_mutante(s):
        f = lambda P, c: s.masa(P, c, 6); s.ad(f, 'hombro_m', 'uarm_r', (-9.4, 19.4, -2.9), (-3.8, 25.2, 2.9), nivel=3, sil=4)
        for n, a, b, g in (('cu1', (-7.2, 4.4, -.9), (-5.4, 13, .9), (4, 0, 3)), ('cu2', (-8.4, 7.4, -.6), (-7.2, 13, .6), (2, 0, -7)), ('cu3', (-6.8, 13, -5.2), (-5.8, 18.4, -2), (18, 0, 0))): s.ad(lambda P, c: s.garra(P, c, 9, 10.), n, 'farm_r', a, b, giro=(g, (-6.4, 13, 0)), nivel=3, sil=4)
        for k in range(3): s.ad(s.liso(HUESO, 521 + k), f'pua{k}', 'uarm_r', (-8.2 + 1.8 * k, 24.6, -1.4 + k), (-7.4 + 1.8 * k, 27.6 - k * .5, -.6 + k), giro=((0, 0, 14 - 9 * k), (-6, 24, 0)), nivel=2, sil=3)
    def parte_cabeza(s):
        """La cabeza abierta en dos desde la mandibula: cada mitad cae para su lado."""
        fuera = ('cabeza', 'mandibula', 'nariz', 'cejas', 'pelo', 'mechon0', 'mechon1', 'mechon2', 'diente0', 'diente1', 'diente2', 'diente3', 'oreja_l', 'oreja_r'); s.R = [x for x in s.R if x[0].parte not in fuera]; s.silueta = [x for x in s.silueta if x[0].parte not in fuera]
        def mitad(q):
            def f(P, c):
                if c == ('der' if q > 0 else 'izq'):
                    r = tono(CARNE, P, 'frente', s.S + 530, 1.3); y, z = P[..., 1], P[..., 2]; r[ruido(P, 1.4, s.S + 531) > .66] = FRESCA[2]; e = (z > 2.6) | (y > 30.4); d = e & (np.mod(np.floor((y + z) * 1.0), 2) == 0); r[d] = tono(DIENTE, P, 'frente', s.S + 532, .5)[d]; m = (y > 26.6) & (y < 30) & (z < 2) & (z > -3); r[m] = tono(rampa('8a5a55', .8), P, 'frente', s.S + 533)[m]; return r
                r = s.craneo(P, c); x = np.abs(P[..., 0]); m = (c in ('frente', 'arriba', 'atras')) & (x < .5 + .5 * bloque(P, 1., s.S + 534)); r[m] = tono(FRESCA, P, 'frente', s.S + 535)[m]
                if s.r['peinado'] != 'calvo' and c != 'frente': m = (P[..., 1] > (28.2 if c != 'atras' else 25.6)) & (c != 'abajo') & ~((x < 1) & (c == 'arriba')); r[m] = tono(s.pelo_, P, c, s.S + 536, 1.2)[m]
                return r
            return f
        for l, q in LADOS:
            g = ((0, q * 34, q * -40), (q * .9, 24.4, -2.4)); s.ad(mitad(q), 'media_' + l, 'head', (min(0, 4 * q), 24, -4), (max(0, 4 * q), 32, 4), giro=g, nivel=4, sil=4); s.ad(s.liso(DIENTE, 537), 'colmillo_' + l, 'head', (min(-.1 * q, -1.1 * q), 29.4, 2.6), (max(-.1 * q, -1.1 * q), 30.4, 3.6), giro=g, nivel=2); s.ad(s.liso(DIENTE, 538), 'colmillo2_' + l, 'head', (min(-.1 * q, -1.3 * q), 27, 3), (max(-.1 * q, -1.3 * q), 27.9, 3.9), giro=g, nivel=2)
        s.ad(lambda P, c: tono(rampa('6d2f2a', 1.), P, c, s.S + 539), 'lengua', 'head', (-1, 23.6, -1), (1, 29, 1.2), giro=((26, 0, 6), (0, 24, 0)), nivel=3, sil=3); s.ad(s.liso(CARNE, 540), 'cuello_a', 'head', (-2.6, 22.8, -2.6), (2.6, 25, 2.4), nivel=3, sil=3)
    def lejos(s):
        r = super().lejos(); return [x for x in r if x[0].parte != 'cabeza'] if s.r.get('partida') else r

    def masa(s, P, c, i=0):
        """Carne que crecio de mas: piel tirante, abierta donde no alcanzo."""
        r = s.piel(P, c, i); a = ruido(P, 3.2, s.S + 340 + i); m = a > .66; r[m] = tono(CARNE, P, c, s.S + 341, 1.2)[m]; m = (a > .60) & (a <= .66); r[m] = tono(FRESCA, P, c, s.S + 342)[m]; m = np.abs(ruido(P, 2.4, s.S + 343) - .5) < .035; r[m] = MORADO[1]; return r
    def gigante(s):
        f = lambda P, c: s.masa(P, c, 3); s.ad(f, 'joroba', 'chest', (-4.2, 19, -4.6), (4.2, 26.4, -1.4), nivel=3, sil=4)
        for l, q in LADOS: s.ad(f, 'trapecio_' + l, 'chest', (min(q * 2, q * 5.4), 22.6, -2.4), (max(q * 2, q * 5.4), 25.8, 2), giro=((0, 0, q * -10), (q * 4, 24, 0)), nivel=3, sil=4); s.ad(f, 'hombro_' + l, 'uarm_' + l, (min(q * 4.2, q * 8.7), 20.4, -2.6), (max(q * 4.2, q * 8.7), 24.8, 2.6), nivel=2, sil=3)
        for k in range(4): s.ad(s.liso(HUESO, 344 + k, .7), f'espina{k}', 'chest', (-.7, 18.4 + 1.9 * k, -5.8 + .3 * k), (.7, 19.5 + 1.9 * k, -4.2), giro=((24, 0, 0), (0, 18.8 + 1.9 * k, -4.6)), nivel=2, sil=3)
        for m in dict(cama='l', obrero='r', chatarra='l').get(s.r['gigante'], 'lr'): s.manaza(m)
    def manaza(s, m):
        f = lambda P, c: s.masa(P, c, 3); q = 1 if m == 'l' else -1
        for k, x in enumerate((4.1, 5.45, 6.8)): s.ad(f, f'dedo{k}' + m, 'farm_' + m, (min(q * x, q * (x + 1.1)), 9.6 + .4 * (k == 2), .4), (max(q * x, q * (x + 1.1)), 12.2, 1.9), giro=((-12, 0, 0), (0, 12, 1)), nivel=2, sil=3)
        s.ad(f, 'pulgar' + m, 'farm_' + m, (min(q * 3.2, q * 4.2), 10.6, .6), (max(q * 3.2, q * 4.2), 13, 1.9), giro=((0, 0, q * 14), (q * 4, 13, 1)), nivel=2)
    def e_mutant_zombie(s):
        s.gigante(); V = rampa(s.r['cchal'], 1.); B = rampa('a9a78e', .7)
        def f(P, c): q = s.mugre(tono(V, P, c, s.S + 350), P, c, 7); x, y = np.abs(P[..., 0]), P[..., 1]; b = (np.abs(y - 15.4) < .7) | (c in ('frente', 'atras')) & (np.abs(x - 2.6) < .6); q[b] = tono(B, P, c, s.S + 351)[b]; return s.hueco(s.herido(q, P, c, 'torso'), P, (P[..., 0] > -1.2 - 1.8 * bloque(P * [0, 1, 0], 1., s.S)) & ~((c == 'frente') & (np.abs(P[..., 0]) < .5)) & s.borde(P, 12.4))
        s.capa('torso', f, 'chaleco', .8, 12, capa='chaleco', nivel=3); h = lambda i: s.liso(HUESO, i, .7)
        for k, (y, z, a) in enumerate(((13.4, -1.2, 28), (15.4, .6, 36), (17, -.6, 24))): s.ad(h(352 + k), f'astilla{k}', 'farm_r', (-9.6, y, z), (-7.4, y + .8, z + .8), giro=((0, 0, -a), (-7.6, y, z)), nivel=2, sil=3)
        s.ad(s.liso(rampa('6b4a34'), 356), 'hierro', 'uarm_r', (-6.6, 16.4, -4.6), (-6, 17, 5.4), giro=((9, 7, 0), (-6, 17, 0)), nivel=2, sil=3); s.ad(s.liso(rampa('b09a3a'), 357), 'cascote', 'chest', (-3.2, 25.6, -5.2), (.8, 27.4, -1.8), capa='casco', giro=((-22, 14, 12), (-1, 26, -3)), nivel=2, sil=3)
        for k in range(3): s.ad(h(358 + k), f'cost{k}', 'chest', (-3.9, 16.6 + 1.6 * k, 1.8), (-1, 17.3 + 1.6 * k, 2.7), giro=((0, -6, 9), (-4, 17 + 1.6 * k, 2)), nivel=2)
    def e_patient_zero(s):
        s.gigante(); F = rampa('9a9c98', .7); f = lambda P, c: s.mugre(tono(F, P, c, s.S + 360), P, c, 7); g = ((-5, 0, 7), (0, 20, -5.4))
        s.ad(f, 'baranda_a', 'chest', (-6, 26.4, -6.2), (6, 27.2, -5.4), capa='chaleco', giro=g, nivel=3, sil=4); s.ad(f, 'baranda_b', 'chest', (-6, 21.4, -6.2), (6, 22.2, -5.4), capa='chaleco', giro=g, nivel=3, sil=4)
        for k in range(5): x = -6 + 2.75 * k; s.ad(f, f'barrote{k}', 'chest', (x, 22.2, -6.1), (x + .8, 26.4, -5.5), capa='chaleco', giro=g, nivel=3 if k in (0, 4) else 2, sil=4 if k in (0, 4) else 3)
        s.ad(f, 'porta_suero', 'chest', (5, 15.8, -6.2), (5.7, 36, -5.5), capa='chaleco', giro=g, nivel=2, sil=3); s.ad(lambda P, c: np.where((P[..., 1] < 32.6)[..., None], tono(rampa('6d2a22', .7), P, c, s.S + 361), tono(rampa('a7aca4', .5), P, c, s.S + 362)), 'suero', 'chest', (4.4, 31.4, -6.5), (6.3, 35.2, -5.7), capa='chaleco', giro=g, nivel=2, sil=3)
        C1 = rampa('5a4a34', 1.)
        for n, y, a in (('c1', 21.4, -5), ('c2', 16.6, 6)): s.ad(s.liso(C1, 363), 'correa_' + n, 'chest', (-4.8, y, -3.4), (4.8, y + 1.2, 3.3), sin=('arriba', 'abajo'), capa='chaleco', giro=((0, 0, a), (0, y, 0)), nivel=2, sil=3)
        s.ad(s.liso(METAL, 364), 'hebilla', 'chest', (-1, 21, 3.2), (1, 23, 3.8), nivel=1); s.ad(s.liso(CABLE, 365), 'cadenita', 'chest', (-1.9, 19, 2.5), (-1.5, 24, 2.9), giro=((0, 0, 14), (0, 24, 2)), nivel=1); s.ad(s.liso(METAL, 366), 'chapa1', 'chest', (-.6, 17.6, 2.7), (.6, 19.6, 3.2), giro=((0, 0, 9), (0, 19, 3)), nivel=1); s.ad(s.liso(METAL, 367), 'chapa2', 'chest', (.4, 17.3, 2.8), (1.6, 19.3, 3.1), giro=((0, 0, -12), (0, 19, 3)), nivel=1)
        s.ad(lambda P, c: np.where(((np.abs(P[..., 1] - 13.6) < .25) & (np.mod(np.floor(P[..., 2] * 2 + P[..., 0] * 2), 3) != 0))[..., None], CABLE[2], tono(rampa('c4c0b0', .5), P, c, s.S + 368, .4)), 'pulsera', 'farm_l', (4, 12.8, -2), (4 + s.an, 14.3, 2), infla=.35, sin=('arriba', 'abajo'), capa='chaleco', nivel=3, sil=4)
        for l, q in LADOS: s.ad(s.liso(C1, 369), 'correa_m' + l, 'farm_' + l, (min(q * 4, q * (4 + s.an)), 15.2, -2), (max(q * 4, q * (4 + s.an)), 16.4, 2), infla=.4, sin=('arriba', 'abajo'), capa='chaleco', nivel=2); s.ad(s.liso(C1, 370), 'correa_s' + l, 'farm_' + l, (min(q * 7.8, q * 8.6), 9.6, -.6), (max(q * 7.8, q * 8.6), 15.6, .6), capa='chaleco', giro=((6, 0, q * 7), (q * 8, 15.6, 0)), nivel=2, sil=3)
        pu = lambda P, c: Z.pinta_sangre(tono(PUS, P, c, s.S + 371, 1.6), P, np.full(P.shape[:2], .22), s.S + 372)
        for k, (h, x, y, z, t) in enumerate((('chest', 3.4, 24.6, .4, 2.4), ('chest', -4.6, 25, -1.6, 1.9), ('uarm_l', 7.6, 20.4, .4, 2.), ('chest', -2.8, 26, -4, 2.2), ('uarm_r', -9, 21.8, -1, 1.8), ('head', 2.8, 24.4, 1.2, 1.7), ('chest', 1.2, 26.2, -3.6, 1.6))): s.ad(pu, f'pustula{k}', h, (x, y, z), (x + t, y + t, z + t), giro=((8 * k, 13 * k, 5), (x, y, z)), nivel=2 if k < 5 else 1, sil=3 if k < 4 else None)

    def tira(s, n, hueso, x, y0, y1, z, giro, ancho=1.1, sil=None): s.ad(lambda P, c: s.venda(P, c, 7), n, hueso, (x, y0, z), (x + ancho, y1, z + .35), capa='sup', giro=giro, nivel=2, sil=sil)

    def equipo(s):
        r = s.r; super().equipo(); f = getattr(s, 'e' + s.t, None); f and f()

    def e_mummy(s):
        a = s.r['arnes']; s.capa('torso', lambda P, c: s.hueco(s.venda(P, c, 1), P, (ruido(P, 2.2, s.S + 209) < .74) & (P[..., 1] > 11.4)), 'venda', .5, 11, nivel=2)
        for l, q in LADOS: s.capa('brazo_' + l, lambda P, c: s.hueco(s.venda(P, c, 2), P, (ruido(P, 2.2, s.S + 219) < .74) & (P[..., 1] > 13.6)), 'venda_' + l, .4, 13.4)
        s.tira('tira1', 'farm_l', 6.6, 6.4, 14.6, 1.6, ((9, 0, -8), (7, 14.6, 1.7)), sil=3); s.tira('tira2', 'uarm_r', -7.6, 12.6, 19.6, -2.7, ((-12, 0, 6), (-7, 19.6, -2.6)), sil=3); s.tira('tira3', 'chest', 1.2, 5.6, 14.6, -3.2, ((-9, 0, 5), (1.7, 14.6, -3)), 1.3, sil=3); s.tira('tira4', 'pelvis', -3.2, 5.2, 12.4, 2.3, ((6, 0, -6), (-2.6, 12.4, 2.4)), 1.)
        if a == 'cabestrillo': V = rampa('7d8a86', .8); s.ad(s.liso(V, 240), 'cabestrillo', 'chest', (-1.6, 14.4, 2.4), (6.2, 17.8, 5.2), capa='chaleco', giro=((0, 0, 10), (2, 16, 3)), nivel=3, sil=4); s.ad(s.liso(V, 241), 'tirante', 'chest', (-.7, 16.6, 2.45), (.7, 25.2, 3.), capa='chaleco', giro=((0, 0, 34), (0, 21, 2.6)), nivel=2)
        if a == 'yeso': s.ad(lambda P, c: s.mugre(tono(YESO, P, c, s.S + 242), P, c, 8), 'yeso', 'calf_r', (-4, 1.2, -2), (0, 6, 2), infla=.75, nivel=3, sil=4); s.ad(lambda P, c: s.mugre(tono(YESO, P, c, s.S + 243), P, c, 8), 'yeso2', 'thigh_r', (-4, 6, -2), (0, 9, 2), infla=.75, nivel=2, sil=3)
        if a == 'suero':
            s.ad(lambda P, c: np.where((P[..., 1] < 25.2)[..., None], tono(rampa('6d2a22', .7), P, c, s.S + 244), tono(rampa('a7aca4', .5), P, c, s.S + 245)), 'bolsa', 'chest', (4.6, 23.4, -4.4), (7.6, 28.6, -3), capa='chaleco', giro=((0, 0, -7), (5, 24, -3)), nivel=2, sil=3); s.ad(s.liso(METAL, 246), 'gancho', 'chest', (5.6, 14, -3.4), (6.1, 30.4, -2.9), capa='chaleco', giro=((0, 0, -7), (5, 24, -3)), nivel=2, sil=3); s.ad(s.liso(rampa('6d2a22'), 247), 'tubo', 'farm_l', (8.1, 12.6, -.6), (8.5, 20, -.2), giro=((6, 0, 4), (8, 14, 0)), nivel=1)

    def e_zombie_lackey(s): s.salvavidas(); s.soga()
    def salvavidas(s):
        V = rampa(s.r['salvavidas'], 1.); B = rampa('b0aa94', .6)
        def f(P, c): q = s.mugre(tono(V, P, c, s.S + 250, 1.2), P, c, 7); q[(np.abs(P[..., 1] - 20.6) < .5)] = B[2]; q[np.abs(P[..., 1] - 15.4) < .45] = CABLE[2]; return q
        for l, q in LADOS: s.ad(f, 'flota_' + l, 'chest', (min(q * .35, q * 4.3), 13, 2.2), (max(q * .35, q * 4.3), 23.6, 4.5), capa='chaleco', nivel=3, sil=4)
        s.ad(f, 'flota_a', 'chest', (-4.3, 13, -4.3), (4.3, 23.6, -2.2), capa='chaleco', nivel=3, sil=4); s.ad(s.liso(V, 251), 'flota_c', 'chest', (-3.9, 23.2, -4.2), (3.9, 26.2, -2.5), capa='chaleco', giro=((-10, 0, 0), (0, 23, -3)), nivel=2, sil=3)
        for l, q in LADOS: s.ad(s.liso(V, 252), 'flota_h' + l, 'chest', (min(q * 1.6, q * 4), 23.4, -2.6), (max(q * 1.6, q * 4), 24.7, 3), capa='chaleco', nivel=2)
        s.ad(s.liso(CABLE, 253), 'traba', 'chest', (-1, 14.8, 4.4), (1, 16.1, 5), nivel=1)
    def soga(s, V=None, x=5.2, y=17, lado=3.9, nombre='soga'):
        """Rollo cruzado al hombro: cuatro tramos en cuadro."""
        if not (V is not None or s.r.get('soga')): return
        V = rampa('8a7a54', 1.) if V is None else V; o = (0, y, 0); g = ((0, 0, 33), o); f = lambda P, c: tono(V, P, c, s.S + 254) * np.where(np.mod(np.floor((P[..., 1] + P[..., 0] + P[..., 2]) * 1.6), 2) == 0, .72, 1.)[..., None]; w = 2.0; X, Zz = x, 4.6
        s.ad(f, nombre + 'f', 'chest', (-X, y - w / 2, Zz - .3), (X, y + w / 2, Zz + 1.2), capa='chaleco', giro=g, nivel=3, sil=4); s.ad(f, nombre + 'a', 'chest', (-X, y - w / 2, -Zz - 1.2), (X, y + w / 2, -Zz + .3), capa='chaleco', giro=g, nivel=3, sil=4)
        for l, q in LADOS: s.ad(f, nombre + l, 'chest', (min(q * X, q * (X + 1.2)), y - w / 2, -Zz - .6), (max(q * X, q * (X + 1.2)), y + w / 2, Zz + .6), capa='chaleco', giro=g, nivel=3, sil=4)

    def e_dead_beard(s):
        B = rampa('6b655a', 1.15); f = lambda P, c: Z.pinta_sangre(s.mugre(tono(B, P, c, s.S + 260, 1.6, 1.8), P, c, 7), P, .8 * Z.bola(P, [.4, 24.4, 4], [2, 2.2, 3]), s.S + 268, .4); s.ad(f, 'barba1', 'head', (-3.9, 22.2, 2.2), (3.9, 25.6, 4.9), capa='pelo', nivel=3, sil=4); s.ad(f, 'barba2', 'head', (-3.2, 20.2, 2.6), (.6, 22.4, 4.9), capa='pelo', giro=((-7, 0, 6), (0, 21, 4)), nivel=3, sil=4); s.ad(f, 'barba3', 'head', (.4, 19.3, 2.8), (2.8, 22.4, 4.7), capa='pelo', giro=((-9, 0, -7), (0, 21, 4)), nivel=2, sil=3); s.ad(f, 'bigote', 'head', (-2.7, 25.5, 3.9), (2.7, 26.6, 5.3), capa='pelo', nivel=2)
        s.capa('torso', lambda P, c: s.hueco(s.mugre(tono(s.sup, P, c, s.S + 261), P, c, 7), P, P[..., 1] > 20.6), 'esclavina', 1.1, 20.2, nivel=2); R1 = rampa('7a2a1f', 1.); f = lambda P, c: np.where((np.abs(P[..., 1] - 19) < .6)[..., None], rampa('a59a78')[2], s.mugre(tono(R1, P, c, s.S + 262), P, c, 5))
        for l, q in LADOS:
            s.ad(f, 'bidon_' + l, 'chest', (min(q * .5, q * 3.3), 15.6, -8.9), (max(q * .5, q * 3.3), 23.4, -3.2), capa='chaleco', giro=((0, 0, q * -4), (0, 14, -5)), nivel=3, sil=4); s.ad(s.liso(CABLE, 263), 'tapa_' + l, 'chest', (min(q * 1.4, q * 2.4), 23.4, -8), (max(q * 1.4, q * 2.4), 24.2, -7), capa='chaleco', nivel=2, sil=3); s.ad(s.liso(CUERO_, 264), 'correa_' + l, 'chest', (q * 3 - .7, 14.6, 3.1), (q * 3 + .7, 24.9, 3.7), nivel=2)
        s.ad(s.liso(rampa('b0862c'), 265), 'bengala1', 'chest', (-3.4, 15.6, 3.4), (-2.5, 20, 4.3), capa='chaleco', nivel=1); s.ad(s.liso(R1, 266), 'bengala2', 'chest', (-2.2, 15.6, 3.4), (-1.3, 20, 4.3), capa='chaleco', nivel=1); s.ad(s.liso(R1, 267), 'bengala3', 'chest', (-1., 15.6, 3.4), (-.1, 20, 4.3), capa='chaleco', nivel=1)

    def e_burned(s):
        if s.r['bombero']:
            V = s.sup; B = rampa('8f8c5a', .7); f = lambda P, c: s.hueco(np.where((np.abs(P[..., 1] - 14.4) < .8)[..., None] | (np.abs(P[..., 1] - 20) < .7)[..., None], B[2] * .8, s.tela(P, c, V, s.sup2, 'liso', 1)), P, (ruido(P, 2.6, s.S + 270) < .66) & s.borde(P, 10.6)); s.capa('torso', f, 'chaqueton', .8, 10.4, capa='chaleco', nivel=3); s.ad(s.liso(rampa('57564f'), 271), 'tubo_aire', 'chest', (-1.55, 14, -6.1), (1.55, 23.5, -3), capa='chaleco', nivel=3, sil=4); s.ad(s.liso(METAL, 272), 'valvula', 'chest', (-.8, 12.6, -5.4), (.8, 14, -4), nivel=1)
            f = s.liso(rampa('5c2620'), 273); s.ad(f, 'cascob', 'head', (-4, 29.6, -4), (4, 32.4, 4), infla=.85, sin=('abajo',), capa='casco', giro=((-6, 4, 5), (0, 30, 0)), nivel=3, sil=4); s.ad(f, 'alab', 'head', (-5, 29, -7), (5, 29.8, 5.8), capa='casco', giro=((-6, 4, 5), (0, 30, 0)), nivel=3, sil=4); s.ad(f, 'crestab', 'head', (-.7, 32.6, -4.2), (.7, 34.4, 3.4), capa='casco', giro=((-6, 4, 5), (0, 30, 0)), nivel=2, sil=3)
        for l, q in LADOS: s.ad(lambda P, c: s.quema(P, c, 4), 'costra_' + l, 'uarm_' + l, (min(q * 4.2, q * 7.4), 21.6, -2.3), (max(q * 4.2, q * 7.4), 24.5, 2.3), giro=((0, 0, q * -4), (q * 6, 22, 0)), nivel=2, sil=3)
        g = np.random.default_rng(s.S)
        for k in range(5): x, y = g.uniform(-3.4, 2), g.uniform(13, 22); z = 2 if k % 2 else -2.6; s.ad(lambda P, c, k=k: s.quema(P, c, 5 + k), f'costra{k}', 'chest', (x, y, z), (x + g.uniform(1.2, 2.4), y + g.uniform(1, 2.2), z + .7), giro=((float(g.uniform(-9, 9)), 0, float(g.uniform(-20, 20))), (x, y, z)), nivel=1)
        for k in range(3): s.ad(s.liso(CARBON, 274 + k), f'jiron{k}', 'pelvis' if k else 'chest', (-3.6 + 2.7 * k, (8.6, 7.4, 9)[k], 2.2), (-1.6 + 2.7 * k, 12.6, 2.6), capa='sup', giro=((7, 0, (-1) ** k * 6), (0, 12.6, 2.2)), nivel=2)

    def e_frostbitten(s):
        F = rampa('7d7462', 1.); fu = lambda P, c: s.escarcha(tono(F, P, c, s.S + 280, 1.6, 2.2), P, c, .5); sup = lambda P, c: s.hueco(s.mugre(s.tela(P, c, s.sup, s.sup2, 'liso', 1), P, c, 1) * (1 - .22 * (np.mod(P[..., 1], 2.6) < .5))[..., None], P, s.borde(P, 9.4))
        s.capa('torso', sup, 'parka', 1.05, 9.2, nivel=3, capa='sup')
        for l, q in LADOS: s.capa('brazo_' + l, lambda P, c: s.hueco(s.mugre(s.tela(P, c, s.sup, s.sup2, 'liso', 60), P, c, 5) * (1 - .22 * (np.mod(P[..., 1], 2.6) < .5))[..., None], P), 'acolchado_' + l, .85, 13.4, nivel=3); s.capa('pierna_' + l, lambda P, c: s.hueco(s.tela(P, c, s.sup, s.sup2, 'liso', 1), P, s.borde(P, 7.6, 1, 9)), 'faldon_' + l, .95, 7.4, nivel=2); s.ad(fu, 'piel_p' + l, 'farm_' + l, (min(4 * q, (4 + s.an) * q), 13, -2), (max(4 * q, (4 + s.an) * q), 14.4, 2), infla=1.15, capa='pelo', nivel=2)
        if s.r['casco'] == 'capucha':
            for n, a, b in (('t', (-4.9, 31.6, 3), (4.9, 33.5, 5.6)), ('l', (3.9, 24.2, 3), (5.6, 31.8, 5.6)), ('r', (-5.6, 24.2, 3), (-3.9, 31.8, 5.6)), ('b', (-4.4, 22.6, 3), (4.4, 24.6, 5.2))): s.ad(fu, 'piel_' + n, 'head', a, b, capa='pelo', nivel=3, sil=4)
        else: s.ad(fu, 'cuello_p', 'chest', (-4.6, 23, -4.4), (4.6, 25.8, 3.8), capa='pelo', nivel=2, sil=3)
        if s.r['bufanda']: V = rampa(s.r['bufanda']); f = lambda P, c: s.escarcha(tono(V, P, c, s.S + 281), P, c, .3); s.ad(f, 'bufanda', 'chest', (-4.4, 22.6, -3.4), (4.4, 25.4, 4.4), capa='chaleco', giro=((5, 0, 4), (0, 24, 0)), nivel=2, sil=3); s.ad(f, 'bufanda_c', 'chest', (1, 13.6, 3.2), (3.2, 23, 4.1), capa='chaleco', giro=((0, 0, 7), (2, 23, 3.4)), nivel=2, sil=3)

    def e_zap(s):
        V = rampa(s.r['linea'], 1.); f = lambda P, c: s.mugre(tono(V, P, c, s.S + 290), P, c, 6)
        for l, q in LADOS: s.ad(f, 'arnes_' + l, 'chest', (q * 2.4 - .7, 12, 2.15), (q * 2.4 + .7, 24.5, 2.8), capa='chaleco', nivel=2, sil=3); s.ad(f, 'arnes_a' + l, 'chest', (q * 2.4 - .7, 12, -2.8), (q * 2.4 + .7, 24.5, -2.15), capa='chaleco', giro=((0, 0, q * 9), (0, 18, -2)), nivel=2); s.ad(f, 'muslera_' + l, 'thigh_' + l, (min(0, 4 * q), 8.6, -2), (max(0, 4 * q), 10, 2), infla=.45, sin=('arriba', 'abajo'), capa='chaleco', nivel=2); s.ad(s.liso(METAL, 291), 'aro_' + l, 'pelvis', (min(q * 4, q * 5), 11, -.9), (max(q * 4, q * 5), 13.2, .9), nivel=1)
        s.ad(f, 'arnes_p', 'chest', (-3.2, 17.4, 2.2), (3.2, 18.8, 3.), capa='chaleco', nivel=2); s.ad(s.liso(METAL, 292), 'aro', 'chest', (-.8, 17, 2.9), (.8, 19.2, 3.5), nivel=1)
        s.soga(CABLE * 1.25, 5.3, 17.6, nombre='cable'); g = np.random.default_rng(s.S)
        s.ad(s.liso(CABLE, 293), 'punta', 'chest', (-6.6, 5.4, -4.9), (-5.7, 14.6, -4), capa='chaleco', giro=((-5, 0, -7), (-6, 14.6, -4.4)), nivel=2, sil=3)
        if s.r['peinado'] == 'electrico':
            for k in range(16): x, z = -3.9 + 1.95 * (k % 4) + g.uniform(-.3, .3), -3.9 + 1.95 * (k // 4) + g.uniform(-.3, .3); s.ad(s.liso(CARBON if k % 3 == 0 else s.pelo_, 294 + k, 1.2), f'pelo{k}', 'head', (x, 30.6, z), (x + 1.9, 32.5 + g.uniform(0, 1.3), z + 1.9), capa='pelo', giro=((float((z + .9) * 5 + g.uniform(-9, 9)), 0, float(-(x + .9) * 5 + g.uniform(-9, 9))), (0, 30, 0)), nivel=2 if k % 2 else 1, sil=3 if k % 5 == 0 else None)

    def sombrero(s, t):
        r = s.r
        if t == 'gorro':
            V = rampa(r['ccasco'], 1.); f = lambda P, c: s.mugre(tono(V, P, c, s.S + 60, 1.2) * np.where(np.mod(np.floor(P[..., 0 if c in ('frente', 'atras') else 2] * 1.2 + 100), 2) == 0, .82, 1.)[..., None], P, c, 9); G2 = ((-6, 5, -4), (0, 30, 0)); k = dict(capa='casco', nivel=3, sil=4)
            s.ad(f, 'gorro', 'head', (-4, 29.4, -4), (4, 32.6, 4), infla=.6, sin=('abajo',), giro=G2, **k); s.ad(f, 'vuelta', 'head', (-4, 28.8, -4), (4, 30.6, 4), infla=.95, giro=G2, **k); s.ad(f, 'punta_g', 'head', (-2.4, 33, -3), (2.2, 34.4, 1.8), giro=G2, capa='casco', nivel=2, sil=3); return
        if t == 'paja':
            V = rampa(r['ccasco'], 1.1); f = lambda P, c: s.mugre(tono(V, P, c, s.S + 60, .8, 2.), P, c, 9); G2 = ((-7, 0, 5), (0, 30, 0)); k = dict(capa='casco', nivel=3, sil=4); s.ad(f, 'copa', 'head', (-3.8, 30, -3.8), (3.8, 33.8, 3.8), sin=('abajo',), giro=G2, infla=.4, **k); s.ad(f, 'ala', 'head', (-7.4, 29.6, -7.4), (7.4, 30.2, 7.4), giro=G2, **k); s.ad(s.liso(CUERO_, 339), 'cinta', 'head', (-3.8, 30.2, -3.8), (3.8, 31.3, 3.8), infla=.6, sin=('arriba', 'abajo'), giro=G2, capa='casco', nivel=2); return
        if t == 'sueste':
            f = lambda P, c: s.mugre(tono(rampa(r['ccasco'], 1.), P, c, s.S + 60), P, c, 9); G2 = ((-4, 0, 3), (0, 30, 0)); k = dict(capa='casco', nivel=3, sil=4)
            s.ad(f, 'copa', 'head', (-4, 29.6, -4), (4, 33.6, 4), infla=.55, sin=('abajo',), giro=G2, **k); s.ad(f, 'ala', 'head', (-5.8, 29.2, -5), (5.8, 30, 6.2), giro=G2, **k); s.ad(f, 'ala_a', 'head', (-5.4, 28.7, -10), (5.4, 29.5, -4.4), giro=((-24, 0, 3), (0, 30, -4)), **k); return
        super().sombrero(t)

    def cabeza(s):
        p = s.r['peinado']; q = s.t == '_mummy'
        if p == 'electrico': s.r['peinado'] = 'rapado'
        n = len(s.R); super().cabeza(); s.r['peinado'] = p
        if s.r.get('altas'):
            for l, e in LADOS: s.ad(lambda P, c: s.calzado(P, c), 'goma_' + l, 'calf_' + l, (min(0, 4 * e), 4.4, -2), (max(0, 4 * e), 6, 2), infla=.45, sin=('abajo', 'arriba'), capa='zapato', nivel=2)
        if s.r.get('partida'): s.parte_cabeza()
        if s.t in CARAS: s.rostro()
        if q or s.r.get('quemado'):                                            # sin orejas, cejas ni nariz enteras: las tapa la venda o se fueron
            fuera = ('oreja_l', 'oreja_r', 'cejas') + (('nariz',) if s.r.get('quemado') else ()); s.R = [x for x in s.R if x[0].parte not in fuera]
        if q:
            cu = s.r['semilla'] % 2 or -1; f = lambda P, c: s.hueco(s.venda(P, c, 3), P, (ruido(P, 2., s.S + 226) < .80) & ((c != 'frente') | (P[..., 1] > 29.3) | (P[..., 1] < 29.3) & (P[..., 0] * -cu < -.2 - 0 * P[..., 0]) & (P[..., 1] > 26.4))); s.encima.setdefault('cabeza', []).append(f); s.ad(f, 'venda_c', 'head', (-4, 24.4, -4), (4, 32, 4), capa='pelo', infla=.5, sin=('abajo',), nivel=3)
            s.ad(lambda P, c: s.venda(P, c, 4), 'vuelta1', 'head', (-4.2, 30, -4.3), (4.2, 31.4, 4.3), infla=.6, sin=('arriba', 'abajo'), giro=((7, 0, 9), (0, 30, 0)), nivel=2, sil=3); s.tira('tira5', 'head', -3.4, 19, 28.4, -4.9, ((-10, 0, 7), (-3, 28.4, -4.7)), 1.3, sil=3)
            if s.r['arnes'] == 'cuello': s.ad(lambda P, c: s.mugre(tono(YESO, P, c, s.S + 227), P, c, 8), 'collarin', 'chest', (-4.4, 22.6, -3.8), (4.4, 25.8, 4.2), nivel=3, sil=4)


    # ---- lo que se ve en la oscuridad. Se dibuja sumando luz encima de lo que hay: negro = nada
    def luce(s, f, nombre, hueso, a, b, sin=('abajo',), **k):
        def g(P, c): q = np.asarray(f(P, c), float); return np.dstack([q, (q.max(-1) > .02).astype(float)])
        s.ad(g, nombre, hueso, a, b, capa='brillo', sin=sin, nivel=2, sil=4, **k)
    def brilla(s):
        t = s.t; solo = ('arriba', 'abajo', 'izq', 'der', 'atras')
        if t == '_burned':
            BR = np.array([hexa(x) for x in ('7a1c04', 'd2440c', 'ff842a', 'ffc468')])
            def brasa(P, c):
                g = np.abs(ruido(P, 2.1, s.S + 500) - .5); a = ruido(P, 5., s.S + 501); m = (g < .075) & (a > .43); q = np.zeros(P.shape); q[m] = BR[np.clip((3.9 * (1 - g / .075) * (.55 + a * .6)).astype(int), 0, 3)][m]; return q
            i = .95 if s.r['bombero'] else .7
            s.luce(brasa, 'brasa_p', 'chest', (-s.tx, 16, -s.tz), (s.tx, 24, s.tz), sin=('arriba', 'abajo'), infla=i); s.luce(brasa, 'brasa_v', 'pelvis', (-s.tx, 11, -s.tz), (s.tx, 16, s.tz), sin=('arriba', 'abajo'), infla=i)
            for l, q in LADOS:
                x = sorted((4 * q, (4 + s.an) * q)); s.luce(brasa, 'brasa_b' + l, 'uarm_' + l, (x[0], 18, -2), (x[1], 23.4, 2), sin=('arriba', 'abajo'), infla=.45); s.luce(brasa, 'brasa_a' + l, 'farm_' + l, (x[0], 12.2, -2), (x[1], 18, 2), sin=('arriba', 'abajo'), infla=.3)
        elif t == '_undead_miner':
            c = next(c for c, _ in s.R if c.parte == 'linterna'); s.luce(lambda P, q: np.clip(1.25 - np.linalg.norm((P[..., :2] - [(c.a[0] + c.b[0]) / 2, (c.a[1] + c.b[1]) / 2]) / 1.5, axis=-1), 0, 1)[..., None] * hexa('ffe2a0'), 'luz', 'head', (c.a[0], c.a[1], c.b[2] - .4), (c.b[0], c.b[1], c.b[2] + .12), sin=solo, giro=c.giro)
        elif t == '_zap':
            g = np.random.default_rng(s.S + 7)
            for k, (h, x, y, z) in enumerate((('farm_r', -8.2, 12.6, 1.4), ('chest', -5.2, 23.6, 2.6), ('chest', 3.6, 17.6, 3.6))):
                for j in range(3): d = .36; x1, y1 = x + g.uniform(-1.5, 1.5), y + g.uniform(.8, 2.2); n = np.hypot(x1 - x, y1 - y); s.luce(lambda P, c: np.zeros(P.shape) + hexa('c4dcff'), f'chispa{k}{j}', h, (x - d, y, z - d), (x + d, y + n, z + d), sin=('arriba', 'abajo', 'atras'), giro=((0, 0, float(-np.degrees(np.arctan2(x1 - x, y1 - y)))), (x, y, z))); x, y = x1, y1
        elif t in ('_crawler', '_mutant_zombie', '_patient_zero', '_zombie_brute', '_mutant_brute', '_rotten_mutant'):      # como los de un animal cuando le da la luz: apagados, ambar
            def ojo(P, c): m = s.mapa[8 if P.shape[1] <= 8 else 16]; n = len(m); y = np.clip(((32 - P[..., 1]) / 8 * n).astype(int), 0, n - 1); x = np.clip(((P[..., 0] + 4) / 8 * n).astype(int), 0, n - 1); return (np.array(m)[y, x] == 'E')[..., None] * hexa('ffb84c')
            s.luce(ojo, 'ojos', 'head', (-4, 24, 3), (4, 32, 4.12), sin=solo)
            if t == '_zombie_brute':                                           # cinta de chaleco: devuelve la luz y dibuja el ancho del cuerpo
                CI = hexa('8c8c74'); luz = lambda P, c: (np.abs(P[..., 1] - s.eje(P)) < .42)[..., None] * (ruido(P, 1.8, s.S + 580) < .72)[..., None] * CI
                s.bandas(luz, lambda n, h, a, b, infla, sin: s.luce(luz, 'l' + n, h, a, b, infla=infla + .08, sin=sin))
            if t == '_mutant_brute':
                c = next(c for c, _ in s.R if c.parte == 'globo'); s.luce(lambda P, q: ((d := np.hypot(P[..., 0] + 2.5, P[..., 1] - 28.2)) < 1.05)[..., None] * (d >= .5)[..., None] * hexa('ffb84c'), 'globo_l', 'head', (c.a[0], c.a[1], 5), (c.b[0], c.b[1], 5.6), sin=solo, giro=c.giro)
                c = next(c for c, _ in s.R if c.parte == 'cartel'); s.luce(lambda P, q: ((np.abs(P[..., 0] - 2.4) > 2.4) | (np.abs(P[..., 1] - 36) > 2.4) | (np.abs(P[..., 1] - 36) < .7) & (np.abs(P[..., 0] - 2.4) < 1.8))[..., None] * (ruido(P, 2., s.S + 581) < .7)[..., None] * hexa('86867a'), 'cartel_l', 'chest', (c.a[0], c.a[1], c.b[2] - .3), (c.b[0], c.b[1], c.b[2] + .1), sin=solo, giro=c.giro)


CUERO_ = rampa('4a3524')
# caras de los tres grandes, 16 x 16. E ojo, O cuenca, D diente, k hueco, U hueso, c C carne, H pelo
CARAS = dict(
    _zombie_brute=['PPpPPPPPPPPPPpPP', 'PpPPPqqPPPqPPPpP', 'pPPPPPqPPqqPPPPp', 'pPPqqqPPPPqqqPPp', 'qqqqqqqqqqqqqqqq', 'mmmmqqqqqqqqmmmm', 'qmOOOOOqqOOOOOmq', 'qmOOEEOqqOEOOOmq', 'pqmOOOmqqmOOOmqp', 'ppqmmqqppqqmmqpp', 'PppqqpPppPpqqppP', 'pPpqccqppqqqqpPp', 'pqscSkkkkkkkcsqp', 'qskkDkkkDkkDkksq', 'qsCkkkkkkkkkkCsq', 'qqsCCCCCCCCCCsqq'],
    _mutant_brute=['PpqPPPPpPcCPPPpP', 'pPPqPPPPccUUcPPp', 'pPPPPpPPcUUUcpPp', 'qpPPPPPPpccccqPp', 'qmmmmPPPPpqqqqpq', 'mOOOOOmPPqmOOmqq', 'OOOOOOOmPmOEOOmq', 'OOOOOOOmPqmOOmqp', 'qOOOOOmqqpqmmqpp', 'pqmmmqqccqppqqcp', 'cccqccCCCcccccCc', 'CCCkCCkkCkCCCkCk', 'kkkkkkkkkkkkkkkk', 'kkkkkkkkkkkkkkkk', 'kkkkkkkkkkkkkkkk', 'CkkkCkkkkkCkkkkC'],
    _rotten_mutant=['pPPpPPPPPPPpPPPp', 'PPPPPPPPPPPPPPPP', 'pPPqPPPPPPPqPPpP', 'PPPPPqPPPPqPPPPp', 'pqmmmqPPPPqmmmqp', 'qmOOOmqPPqmOOOmq', 'mOOOOOmPPmOOOOOm', 'mOOEOOmqqmOkkOOm', 'mOOEOOmqqmOkkOOm', 'qmOOOmqkkqmOOOmq', 'pqmmmqpkkpqmsmqp', 'qqqqqpqmmqpqsqqq', 'pqDDDDDDDDDDDsqp', 'qsDkDDkDkDDkDDsq', 'qskkkkkkkkkkkksq', 'qsCkkkkkkkkkkCsq'])
PESA = 'PpqhHbmesSCcUOkDE'


# Lo que un mob grande lleva encima es de tamanio humano: no se agranda con el. (piezas, de donde esta prendido, cuanto mide respecto de como esta dibujado)
SUELTOS = dict(_zombie_brute=[(f'cargador{k}', 'z', 1) for k in range(3)] + [('radio antena', 'z', 1)], _mutant_zombie=[('hierro', 'centro', 1.7)],
    _mutant_brute=[('puerta', 'x', 1.7), ('poste cartel cartel_l', 'abajo', 2.28), ('viga astv0 astv1 astv2 astv3 astv4 clavo0 clavo1', 'abajo', 1.86), ('cascote_r varilla0 varilla1 varilla2', 'centro', 1.7)],
    _patient_zero=[('barrote2 barrote0 barrote1 barrote3 barrote4 baranda_a baranda_b porta_suero suero', 'z', 1.5)])


def escalas():
    """La escala de cada especial, leida de Tipos.java: la misma que usa el juego."""
    t = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../src/main/java/apocalypse/infectados/Tipos.java'), encoding='utf8').read(); e = {m[1]: float(m[2]) for m in re.finditer(r'pon\("[a-z]+:([a-z_]+)", ([\d.]+)f', t)}
    k = re.search(r'conOficio\(POR_ID\.get\("mutantszombies:mutant_zombie"\), "(\w+)"\)', t); e['_mutante'] = e.get('mutant_zombie', 1); G = re.search(r'pon\(MUTANTE, ([\d.]+)f', t); e['mutant_zombie'] = float(G[1]) if G else e['_mutante']
    z = re.search(r'"_patient_zero", ([\d.]+)f', t); e['patient_zero'] = float(z[1]) if z else e['mutant_zombie']; return {('_' + n if n[0] != '_' else n): v for n, v in e.items()}


def reales(antes, m, J, N, t):
    """Vuelve a poner cada objeto con su medida, pegado al mismo punto del cuerpo ya agrandado."""
    if t not in SUELTOS: return m
    esc = escalas()[t]; E = FORMA.get(t, ({}, {}))[0]; v = m['v'].copy(); a = np.asarray(antes['v'], float); pa = {}
    for c, q in zip(antes['caras'], antes['parte']): pa.setdefault(q, set()).update(c[0])
    for piezas, donde, g in SUELTOS[t]:
        L = [p for p in piezas.split() if p in pa]
        if not L: continue
        i = sorted(pa[L[0]]); P = a[i]; A = P.mean(0); h = C.NOMBRES[int(np.argmax(antes['w'][i[0]]))]
        if donde == 'abajo': A = P[P[:, 1] <= np.sort(P[:, 1])[len(P) // 3 - 1] + 1e-6].mean(0)
        if donde in 'xz': k = 'xyz'.index(donde); A[k] = P[np.argmin(np.abs(P[:, k])), k]
        j = J[h]; B = N[h] + np.array(E.get(h, (1, 1, 1))) * (A - j)
        for p in L: k = sorted(pa[p]); v[k] = B + (a[k] - A) * g / esc
    return dict(m, v=v)


def forma(m, J, t):
    """Agranda y corre cada hueso desde su punto de giro. Devuelve la malla y las juntas nuevas."""
    if t not in FORMA: return m, J
    E, D = FORMA[t]; e = lambda n: np.array(E.get(n, (1, 1, 1)) if n not in ('spine',) else (1, 1, 1)); d = lambda n: np.array(D.get(n, (0, 0, 0)), float) * C.ESCALA; N = {}
    for i, n in enumerate(C.NOMBRES):
        p = C.NOMBRES[C.PADRE[i]] if C.PADRE[i] >= 0 else None; k = np.ones(3) if p is None or n.split('_')[0] == 'thigh' else e(p); N[n] = J[n] + d(n) if p is None else N[p] + k * (J[n] - J[p]) + d(n)
    m = dict(m); v = np.zeros_like(m['v'])
    for i, n in enumerate(C.NOMBRES): w = m['w'][:, i:i + 1]; v += w * (N[n] + e(n) * (m['v'] - J[n]))
    return dict(m, v=v), {**J, **N}


def hace(q, px=32):
    r = receta(*q); p = Especial(r, px); p.brilla(); (a, ia), (b, ib) = G.malla(p.R, px), G.malla(p.lejos(), 16); J = C.juntas(); a0, b0 = a, b; a, N = forma(a, J, q[0]); b, _ = forma(b, J, q[0]); a, b = reales(a0, a, J, N, q[0]), reales(b0, b, J, N, q[0]); return dict(nombre=r['id'], oficio=r['oficio'], tinta=1, cerca=(a, ia), lejos=(b, ib), junta=N)

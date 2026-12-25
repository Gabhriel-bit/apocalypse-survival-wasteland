# Gera pt_br.json (kubejs/assets/<mod>/lang) para mods sem tradução em português.
# Uso: python -I scripts/gen_ptbr.py <jarcache> <pack>
# Doomsday Decoration: 1152 nomes em inglês com padrões fixos (cores + material + formato, veículos), traduzidos por regra
# com concordância de gênero/número; o resto vem do dicionário NOMES. Radio Towers, Weather2, ESC e Snad: textos fixos.
import json, os, re, sys, zipfile

jarcache, pack = sys.argv[1], sys.argv[2]
sys.stdout.reconfigure(encoding="utf-8")

# cor: (m sg, f sg, m pl, f pl)
CORES = {
    "Black": ("Preto", "Preta", "Pretos", "Pretas"), "Blue": ("Azul", "Azul", "Azuis", "Azuis"),
    "Brown": ("Marrom", "Marrom", "Marrons", "Marrons"), "Gray": ("Cinza", "Cinza", "Cinza", "Cinza"),
    "Grey": ("Cinza", "Cinza", "Cinza", "Cinza"), "Green": ("Verde", "Verde", "Verdes", "Verdes"),
    "Khaki": ("Cáqui", "Cáqui", "Cáqui", "Cáqui"), "Red": ("Vermelho", "Vermelha", "Vermelhos", "Vermelhas"),
    "White": ("Branco", "Branca", "Brancos", "Brancas"), "Yellow": ("Amarelo", "Amarela", "Amarelos", "Amarelas"),
    "Pink": ("Rosa", "Rosa", "Rosa", "Rosa"), "Purple": ("Roxo", "Roxa", "Roxos", "Roxas"),
    "Orange": ("Laranja", "Laranja", "Laranja", "Laranja"),
}
IDX = {"ms": 0, "fs": 1, "mp": 2, "fp": 3}

# veículos e objetos com cor: nome, gênero/número
VEIC = {
    "Car": ("Carro", "ms"), "Jeep": ("Jipe", "ms"), "Pickup Truck": ("Picape", "fs"), "Station Wagon": ("Perua", "fs"),
    "Wagon": ("Perua", "fs"), "Van": ("Van", "fs"), "Hummer": ("Hummer", "ms"), "Humme": ("Hummer", "ms"),
    "Sedan": ("Sedã", "ms"), "Travel Car": ("Carro de Passeio", "ms"), "Luggage": ("Mala", "fs"),
    "Curtains": ("Cortinas", "fp"),
}

# materiais/superfícies usados com sufixo de formato (escada, laje, muro)
MAT = {
    "Square Brick": "Tijolo Quadrado", "Round Brick": "Tijolo Redondo", "X Shaped Brick": "Tijolo em X",
    "Red Brick": "Tijolo Vermelho", "Hollow Brick": "Tijolo Vazado", "Brick Wall": "Parede de Tijolos",
    "Porcelain Brick Wall": "Parede de Tijolos de Porcelana", "Cement": "Cimento", "Gravel": "Cascalho",
    "Marble": "Mármore", "Pebble": "Seixos", "Iron Sheet": "Chapa de Ferro", "Iron": "Ferro",
    "Wallpaper": "Papel de Parede", "Ceiling": "Teto", "Floor": "Piso", "Floor Tiles": "Ladrilhos de Piso",
    "Pool Tiles": "Azulejos de Piscina", "Pool Tile": "Azulejo de Piscina", "Pool Ceramic Tiles": "Azulejos Cerâmicos de Piscina",
    "Blue Pool Tiles": "Azulejos Azuis de Piscina", "Blue Pool Tile": "Azulejo Azul de Piscina",
    "Vertical Tile": "Ladrilho Vertical", "Vertical Tiles": "Ladrilhos Verticais",
    "X Shaped Ceramic Tile": "Azulejo Cerâmico em X", "X Shaped Ceramic Tiles": "Azulejos Cerâmicos em X",
    "Carved Wooden Board": "Tábua Entalhada", "Blind Sidewalk": "Piso Tátil", "Green Screen": "Tela Verde",
    "Lamp": "Luminária", "Stone Particles": "Granilite", "Warning": "Faixa de Alerta", "Alert": "Faixa de Alerta",
    "Black": "Preto", "White": "Branco", "Green": "Verde", "Planking": "Tabuado",
}

SUFIXOS = [  # (regex do fim, modelo)
    (r" (?:T Air Case|Staircase|Stairs)$", "Escada de {}"),
    (r" (?:Teps|Steps|Step)$", "Laje de {}"),
    (r" Wall$", "Muro de {}"),
]

# formas vanilla usadas por "Untextured X" / "Error X"
FORMAS = {
    "Button": "Botão", "Carpet": "Tapete", "Door": "Porta", "Fence": "Cerca", "Fence Gate": "Portão",
    "Pane": "Vidraça", "Pressure Plate": "Placa de Pressão", "Trap Door": "Alçapão", "Staircase": "Escada",
    "Steps": "Laje", "Step": "Laje", "Wall": "Muro",
}

NOMES = {
    "A Crate": "Caixote", "A Light Switch": "Interruptor de Luz", "Abandoned Bed": "Cama Abandonada",
    "Accessory Box": "Caixa de Acessórios", "Air Condition": "Ar-Condicionado", "Air Conditioning": "Ar-Condicionado",
    "Aircraft Seat": "Poltrona de Avião", "Airdrop": "Suprimento Aéreo", "Alert Block": "Bloco de Alerta",
    "Alpha Bear": "Urso Alfa", "Ambulance": "Ambulância", "Ammunition Box": "Caixa de Munição",
    "Anti Collision Bucket": "Barril Anticolisão", "Anti the Ftinfra Red": "Sensor Infravermelho Antifurto",
    "Apecube": "Apecube", "Arcadegame": "Fliperama", "Atm": "Caixa Eletrônico", "B Road Cast": "Alto-Falante de Transmissão",
    "Ball Oon": "Balão", "Barrel": "Barril", "Barrier Gate": "Cancela", "Barrier Gate Pole": "Haste de Cancela",
    "Base": "Base", "Basketball Hoop": "Cesta de Basquete", "Bathtub": "Banheira", "Beaker": "Béquer", "Bench": "Banco",
    "Black Board": "Lousa", "Blood": "Sangue", "Board": "Tábua", "Bodybag": "Saco de Cadáver", "Book": "Livro",
    "Bookpile": "Pilha de Livros", "Bottle": "Garrafa", "Broadcaster": "Transmissor", "Brown Ing M": "Browning M",
    "Bucket": "Balde", "Bullethole": "Marca de Tiro", "Bus Stop Board": "Placa de Ponto de Ônibus", "C Rack": "Prateleira em C",
    "C of Fee": "Café", "C of Fee Machine": "Máquina de Café", "CRT": "Monitor CRT", "Cabinet": "Armário",
    "Calendar": "Calendário", "Cart": "Carrinho", "Carton": "Caixa de Papelão", "Cash Register": "Caixa Registradora",
    "Caution Wet Floor": "Cuidado: Piso Molhado", "Ceiling Fan": "Ventilador de Teto",
    "Central Air Conditioning": "Ar-Condicionado Central", "Centrifuge": "Centrífuga", "Chair": "Cadeira", "Chalk": "Giz",
    "Chemical Protective Clothing": "Roupa de Proteção Química", "Classroom Chair S": "Cadeiras de Sala de Aula",
    "Classroom Desk": "Carteira Escolar", "Closestool": "Vaso Sanitário", "Companion Block": "Bloco Companheiro",
    "Constant Temperature Incubator": "Incubadora de Temperatura Constante", "Cork Board": "Quadro de Cortiça",
    "Corner Guardrail": "Guarda-Corpo de Canto", "Corner Iron Mesh": "Tela de Ferro de Canto",
    "Corner Lamp Post": "Poste de Canto", "Corner Ventilation Duct": "Duto de Ventilação de Canto",
    "Corner Water Pipe": "Cano de Água de Canto", "Corner Wire Mesh": "Tela de Arame de Canto", "Cup": "Copo",
    "Damaged Door": "Porta Danificada", "Damaged Oor": "Porta Danificada", "Desk": "Escrivaninha",
    "Discarded Policecar": "Viatura Policial Abandonada", "Dolly": "Carrinho de Carga",
    "Doomsday Decoration": "Doomsday Decoration", "Doomsday Decoration: Blocks": "Doomsday Decoration: Blocos",
    "Doomsday Decoration: Vehicles": "Doomsday Decoration: Veículos", "Door": "Porta", "Draw": "Gaveta", "Drug": "Remédio",
    "Dummymodel": "Manequim", "Electric Box": "Caixa Elétrica", "Electric Oven": "Forno Elétrico",
    "Empty Test Tube Rack": "Suporte de Tubos de Ensaio Vazio", "Error": "Erro", "Escalator": "Escada Rolante",
    "Exhaust Fan": "Exaustor", "Exit": "Saída", "Extractor": "Extrator", "F Old Er": "Pasta",
    "F Old Ing Chair": "Cadeira Dobrável", "Fan": "Ventilador", "Female Toilet Sign S": "Placa de Banheiro Feminino",
    "Fire Extinguisher": "Extintor", "Fire Hydrant": "Hidrante", "Firehydrant": "Hidrante",
    "Firstaidkit": "Kit de Primeiros Socorros", "Fixed Generator": "Gerador Fixo", "Flask": "Frasco",
    "Flood Light": "Holofote", "Fluorescent Lamp": "Lâmpada Fluorescente", "Foodst and": "Barraca de Comida",
    "Forklift": "Empilhadeira", "Forklift Truck": "Empilhadeira", "Freezer": "Freezer", "Fridge": "Geladeira",
    "Gas Station": "Bomba de Gasolina", "Gastank": "Tanque de Gás", "Generator": "Gerador",
    "Glass Shards": "Cacos de Vidro", "Glass Ware": "Vidraria", "Globe": "Globo", "Goods Shelves": "Prateleiras de Mercadoria",
    "Grave Stone": "Lápide", "Grill": "Churrasqueira", "Guardrail": "Guarda-Corpo", "Hanging Bottle Rod": "Suporte de Soro",
    "Hangingclo the S": "Roupas Penduradas", "Hello, Everyone!": "Olá, pessoal!", "Hesco": "Barreira Hesco",
    "Highway Guardrail": "Guard-Rail de Rodovia", "Honk": "Buzina", "Horror": "Horror", "Host": "Host", "Huzai": "Huzai",
    "I Also Have a Cheeseburger": "Eu Também Tenho um Cheeseburger", "In Door Garbage Bin": "Lixeira de Interior",
    "Insulation Cabinet": "Armário Isolante", "Iron Netting": "Rede de Ferro", "Iron Plate": "Placa de Ferro",
    "Iron Rod": "Barra de Ferro", "Isolation Barrier": "Barreira de Isolamento", "Isolation Column": "Coluna de Isolamento",
    "Jar": "Pote", "Kettle": "Chaleira", "Knapsack": "Mochila", "Laboratory Report": "Relatório de Laboratório",
    "Ladder": "Escada de Mão", "Left Escalator": "Escada Rolante Esquerda", "Locker S": "Armários",
    "Mailbox": "Caixa de Correio", "Male Toilet Sign S": "Placa de Banheiro Masculino", "Manhole Cover": "Tampa de Bueiro",
    "Mat": "Capacho", "Measuring Bottle": "Proveta", "Medical Bed": "Leito Hospitalar", "Medical Box": "Caixa Médica",
    "Metal Cabinet": "Armário de Metal", "Metal Drawer": "Gaveteiro de Metal", "Microphone": "Microfone",
    "Microscope": "Microscópio", "Microwave Oven": "Micro-ondas", "Mirror": "Espelho",
    "Missing Person Notice": "Cartaz de Desaparecido", "Monitor": "Monitor", "Mortar": "Morteiro",
    "Mortar Missile": "Granada de Morteiro", "Motorcycle": "Motocicleta", "Mower": "Cortador de Grama",
    "Newspaper": "Jornal", "Office Chair": "Cadeira de Escritório", "Office Drawer S": "Gaveteiros de Escritório",
    "Office Partition Desk": "Mesa com Divisória", "Oildrum": "Tambor de Óleo", "Oiltank": "Tanque de Óleo",
    "Old TV": "TV Velha", "Otto": "Otto", "P Hmeter": "Medidor de pH", "Pan": "Panela", "Parasol": "Guarda-Sol",
    "Park Bench Es": "Bancos de Praça", "Parkstreet Light S": "Postes de Praça", "Peace": "Paz", "Petridish": "Placa de Petri",
    "Phone": "Telefone", "Picnic Bench": "Mesa de Piquenique", "Plastic Box": "Caixa Plástica", "Plastic Chair": "Cadeira Plástica",
    "Plate": "Prato", "Platform": "Plataforma", "Pole": "Poste", "Policecar": "Viatura Policial",
    "Popcorn Popper": "Pipoqueira", "Potted Plant": "Planta em Vaso", "Printer": "Impressora", "Projector": "Projetor",
    "Public Telephone": "Orelhão", "Radiator": "Aquecedor", "Radio": "Rádio", "Recording Machine": "Gravador",
    "Remains": "Restos Mortais", "Right Escalator": "Escada Rolante Direita", "Road Sign Pole": "Poste de Placa",
    "Robloxjar": "Pote Roblox", "Round Lamp S": "Luminárias Redondas", "S of A": "Sofá", "Safe": "Cofre",
    "Sandbag": "Saco de Areia", "Scale": "Balança", "Sculpture": "Escultura", "Shed": "Barracão", "Shelf": "Prateleira",
    "Shit": "Cocô", "Shopping Cart": "Carrinho de Compras", "Shutter": "Porta de Enrolar", "Sign": "Placa",
    "Socket": "Tomada", "Speaker": "Caixa de Som", "Spectrophotometer": "Espectrofotômetro", "Speedbump": "Lombada",
    "Speedlimit": "Placa de Limite de Velocidade", "Spot Light": "Refletor", "Steel Pipe": "Cano de Aço", "Stop": "Pare",
    "Street Lamp": "Poste de Rua", "Stretcher": "Maca", "Stroller": "Carrinho de Bebê", "Subway Seat S": "Assentos de Metrô",
    "T Ventilation Duct": "Duto de Ventilação em T", "T Water Pipe": "Cano de Água em T", "Table": "Mesa",
    "Table Lamp": "Abajur", "Tabletop": "Tampo de Mesa", "Taxi": "Táxi", "Teapot": "Bule", "Teddybear": "Ursinho de Pelúcia",
    "Ten Ventilation Duct S": "Dutos de Ventilação em Cruz", "Test Tube": "Tubo de Ensaio",
    "Test Tube Rack": "Suporte de Tubos de Ensaio", "Toilet Sign S": "Placa de Banheiro", "Toolbox": "Caixa de Ferramentas",
    "Traffic Light": "Semáforo", "Trafficcone": "Cone de Trânsito", "Trailer Generator": "Gerador de Reboque",
    "Trash Bag": "Saco de Lixo", "Trash Can": "Lata de Lixo", "Trophy": "Troféu", "Umm, Hamburger": "Hum, Hambúrguer",
    "Untextured": "Sem Textura", "Urine Pool": "Poça de Urina", "Vehicle Mounted Machine Gun": "Metralhadora Veicular",
    "Vending Machine": "Máquina de Venda", "Ventilation Duct": "Duto de Ventilação", "Ventilation Open Ing": "Abertura de Ventilação",
    "Video Recorder": "Videocassete", "Warning Line": "Faixa de Alerta", "Warning Post": "Poste de Alerta",
    "Washbasin": "Pia", "Washing Machine": "Máquina de Lavar", "Wastepaper": "Papel Amassado", "Watch": "Relógio",
    "Water Dispenser": "Bebedouro", "Water Pipe": "Cano de Água", "Wc": "Banheiro Químico", "Weapon Rack": "Suporte de Armas",
    "Weaponbox": "Caixa de Armas", "Wheel Chair": "Cadeira de Rodas", "Wire Less": "Rádio Comunicador",
    "Wire Mesh": "Tela de Arame", "Wooden Cabinet": "Armário de Madeira", "Wooden Crate": "Caixote de Madeira",
    "Wooden Drawer": "Gaveteiro de Madeira", "Wooden Pallets": "Paletes de Madeira", "Ziptop Can": "Lata de Conserva",
    "Luggage": "Mala", "Black and White Porcelain Brick Wall": "Parede de Tijolos de Porcelana Pretos e Brancos",
    "the Ball of Domination": "A Bola da Dominação", "the Server": "O Servidor", "Floor Stairs": "Escada de Piso",
}


def cor_lista(txt, forma):
    """'Black and Blue' -> 'Pretos e Azuis' na forma pedida."""
    partes = [p for p in txt.split(" and ")]
    if not all(p in CORES for p in partes):
        return None
    vs = [CORES[p][IDX[forma]] for p in partes]
    return " e ".join(vs)


def base(s):
    if s in NOMES:
        return NOMES[s]
    if s in MAT:
        return MAT[s]
    m = re.fullmatch(r"(.+?) Ceramic Tiles?", s)
    if m:
        c = cor_lista(m.group(1), "mp")
        if c:
            return "Azulejos Cerâmicos " + c
    m = re.fullmatch(r"(Untextured|Error) (.+)", s)
    if m and m.group(2) in FORMAS:
        return FORMAS[m.group(2)] + (" Sem Textura" if m.group(1) == "Untextured" else " de Erro")
    m = re.fullmatch(r"(Discarded |Front |Rear )?(\w+) (.+)", s)
    if m and m.group(2) in CORES and m.group(3) in VEIC:
        nome, g = VEIC[m.group(3)]
        t = nome + " " + CORES[m.group(2)][IDX[g]]
        pre = (m.group(1) or "").strip()
        if pre == "Discarded":
            t += " Abandonad" + ("a" if g[0] == "f" else "o") + ("s" if g[1] == "p" else "")
        elif pre == "Front":
            t += " (Frente)"
        elif pre == "Rear":
            t += " (Traseira)"
        return t
    for rx, modelo in SUFIXOS:
        m = re.search(rx, s)
        if m:
            b = s[: m.start()]
            tb = base(b) if b else None
            if tb:
                return modelo.format(tb)
    return None


def traduz(v):
    if v in NOMES:
        return NOMES[v]
    m = re.fullmatch(r"(.+?)((?: [0-9]+)?(?: [A-Z])?|(?: [0-9]+ [A-Z]))", v)
    cand = [(v, "")]
    m2 = re.fullmatch(r"(.+?)( [0-9]+(?: [A-Z])?| [A-Z])", v)
    if m2:
        cand.insert(0, (m2.group(1), m2.group(2)))
    for b, suf in cand:
        t = base(b)
        if t:
            return t + suf
    return None


def doomsday():
    z = zipfile.ZipFile(os.path.join(jarcache, "doomsday_decoration-forge-1.20.1-1.2.3.jar"))
    en = json.loads(z.read("assets/doomsday_decoration/lang/en_us.json").decode("utf-8"))
    out, falta = {}, []
    for k, v in en.items():
        t = traduz(v)
        if t is None:
            falta.append(v)
            t = v
        out[k] = t
    return out, falta


RADIO = {
    "block.radiotowers.metal_bars": "Barras de Metal",
    "block.radiotowers.airdrop_crate": "Caixa de Suprimentos",
    "subtitles.fall_on_trash": "Cai no lixo",
    "subtitles.radio_switch": "Rádio sintoniza",
    "item.radiotowers.planeentity_spawn_egg": "Ovo Gerador de Avião de Suprimentos",
    "subtitles.fall_in_trash": "Cai dentro do lixo",
    "item_group.radiotowers.radiotowers": "Torres de Rádio",
    "subtitles.radio_tuning": "Rádio sintonizando",
    "subtitles.trash_walking": "Passos no lixo",
    "gui.radiotowers.airdrop_crategui.label_airfrop_crate": "Caixa de Suprimentos",
    "block.radiotowers.trashblock": "Bloco de Lixo",
    "item.radiotowers.airdropentity_spawn_egg": "Ovo Gerador de Suprimento Aéreo",
    "block.radiotowers.radio_panel": "Painel de Rádio",
    "subtitles.planeflyby": "Avião de suprimentos passa",
    "entity.radiotowers.planeentity": "Avião de Suprimentos",
    "subtitles.parachute_opening": "Paraquedas do suprimento abre",
    "subtitles.radiotowers.siren": "Sirene do suprimento aéreo",
    "entity.radiotowers.airdropentity": "Suprimento Aéreo",
    "screen.radiotowers.panel_settings.title": "Painel de Rádio",
    "screen.radiotowers.call_airdrop.title": "Pedir Suprimentos",
    "screen.radiotowers.tab.airdrop": "Suprimentos",
    "screen.radiotowers.tab.base": "Base",
    "screen.radiotowers.tab.boss": "Modo Chefe",
    "screen.radiotowers.tab.endless": "Modo Infinito",
    "screen.radiotowers.button.claim_base": "Usar este painel como base",
    "screen.radiotowers.button.unset_base": "Remover minha base",
    "screen.radiotowers.button.refresh_base": "Atualizar status",
    "screen.radiotowers.base.help": "Sua base mantém o chunk deste painel carregado e define a área por onde os sobreviventes recrutados andam. Uma base por jogador.",
    "screen.radiotowers.base.status_loading": "Carregando status da base...",
    "screen.radiotowers.mode.boss.locked.title": "Modo Chefe - Bloqueado",
    "screen.radiotowers.mode.boss.locked.body": "Sobreviva ao primeiro encontro com The Listener (Dead Air) para desbloquear. Sem o Dead Air esta aba fica bloqueada.",
    "screen.radiotowers.mode.boss.coming_soon.title": "Modo Chefe - Em breve",
    "screen.radiotowers.mode.boss.coming_soon.body": "Desbloqueado. As lutas do Modo Chefe ainda não existem; volte numa próxima atualização.",
    "screen.radiotowers.mode.endless.locked.title": "Modo Infinito - Bloqueado",
    "screen.radiotowers.mode.endless.locked.body": "Derrote The Listener (Dead Air) para desbloquear o Modo Infinito. Sem o Dead Air esta aba fica bloqueada.",
    "screen.radiotowers.mode.endless.coming_soon.title": "Modo Infinito - Em breve",
    "screen.radiotowers.mode.endless.coming_soon.body": "Desbloqueado. As ondas infinitas ainda não existem; volte numa próxima atualização.",
    "screen.radiotowers.airdrop_lobby.title": "Grupo do Suprimento",
    "screen.radiotowers.airdrop_lobby.back": "Voltar",
    "screen.radiotowers.airdrop_lobby.leave": "Sair",
    "screen.radiotowers.airdrop_lobby.go": "Ir",
    "screen.radiotowers.airdrop_lobby.ready": "Pronto",
    "screen.radiotowers.airdrop_lobby.invite": "Convidar",
    "screen.radiotowers.airdrop_lobby.online": "Online",
    "screen.radiotowers.airdrop_lobby.party": "Grupo",
    "screen.radiotowers.airdrop_lobby.name_hint": "Nome do jogador",
    "screen.radiotowers.airdrop_lobby.empty_online": "Ninguém mais online",
    "screen.radiotowers.airdrop_lobby.empty_filter": "Nenhum jogador encontrado",
    "screen.radiotowers.airdrop_lobby.empty_party": "Ninguém no grupo ainda",
    "screen.radiotowers.airdrop_lobby.host": "Líder",
    "screen.radiotowers.airdrop_lobby.kick": "Expulsar",
    "screen.radiotowers.airdrop_lobby.cancel": "Cancelar",
    "screen.radiotowers.airdrop_lobby.count": "%s / %s",
    "screen.radiotowers.airdrop_lobby.status.ready": "Pronto para lançar",
    "screen.radiotowers.airdrop_lobby.status.syncing": "Sincronizando grupo...",
    "screen.radiotowers.airdrop_lobby.status.countdown": "Começa em %s",
    "screen.radiotowers.airdrop_lobby.status.joined": "Entrou",
    "screen.radiotowers.airdrop_lobby.status.invited": "Convidado",
    "screen.radiotowers.airdrop_lobby.status.ready_member": "Pronto",
    "screen.radiotowers.button.lobby": "Grupo",
    "screen.radiotowers.search.title": "Buscar",
    "screen.radiotowers.search.hint": "Buscar itens...",
    "screen.radiotowers.button.turn_on": "Ligar",
    "screen.radiotowers.button.turn_off": "Desligar",
    "screen.radiotowers.button.default": "Padrão",
    "screen.radiotowers.button.dynamic": "Dinâmico",
    "screen.radiotowers.button.internet": "Internet",
    "screen.radiotowers.internet.title": "Rádio ao vivo Creatopia",
    "screen.radiotowers.internet.station.cr1": "CR1",
    "screen.radiotowers.internet.station.ambiance_fm": "Ambiance FM",
    "screen.radiotowers.internet.back": "Voltar",
    "screen.radiotowers.internet.line1": "São transmissões ao vivo 24/7 da Creatopia.",
    "screen.radiotowers.internet.line2": "Escolher uma configura esta torre como os outros botões de estação:",
    "screen.radiotowers.internet.line3": "use seu walkie-talkie no alcance para ouvir (Dead Air).",
    "screen.radiotowers.internet.line4": "Precisa de acesso à rede no PC do jogo.",
    "command.radiotowers.endrecipeitems.state.on": "LIGADO",
    "command.radiotowers.endrecipeitems.state.off": "DESLIGADO",
    "command.radiotowers.endrecipeitems.mode.config": "config",
    "command.radiotowers.endrecipeitems.mode.runtime_override": "ajuste em execução",
    "command.radiotowers.endrecipeitems.status": "[RadioTowers] Itens de receitas do End: %s (%s).",
    "command.radiotowers.endrecipeitems.set": "[RadioTowers] Itens de receitas do End definidos como %s neste servidor.",
    "command.radiotowers.endrecipeitems.use_config": "[RadioTowers] Itens de receitas do End voltaram a seguir a config.",
    "message.radiotowers.wave.started": "[RadioTowers] Onda de defesa %s de %s começou.",
    "message.radiotowers.wave.cleared_next_starting": "[RadioTowers] Onda %s de %s vencida. A próxima vai começar...",
    "message.radiotowers.airdrop.failed": "O suprimento aéreo falhou.",
    "message.radiotowers.wave.all_cleared_airdrop_inbound": "[RadioTowers] Todas as ondas de defesa vencidas. Suprimento a caminho.",
    "screen.radiotowers.lobby.title": "Grupo do Suprimento",
    "message.radiotowers.lobby.invite": "[RadioTowers] %s convidou você para um suprimento aéreo.",
    "message.radiotowers.lobby.invite_tp_warn": "Aceitar teleporta você até o painel da torre.",
    "message.radiotowers.lobby.accept_hover": "Entrar no grupo e teleportar até o painel",
    "message.radiotowers.lobby.decline_hover": "Recusar este convite",
    "message.radiotowers.lobby.invite_sent": "[RadioTowers] Convite enviado para %s.",
    "message.radiotowers.lobby.joined": "[RadioTowers] Você entrou no grupo do suprimento.",
    "message.radiotowers.lobby.declined": "[RadioTowers] Convite recusado.",
    "message.radiotowers.lobby.ready_hint": "[RadioTowers] Clique em Pronto quando estiver na torre:",
    "message.radiotowers.lobby.ready_hover": "Marcar-se como pronto",
    "message.radiotowers.lobby.ready_cmd_fallback": "(ou /radiotowers lobby ready)",
    "message.radiotowers.lobby.ready_ok": "[RadioTowers] Você está pronto.",
    "message.radiotowers.lobby.ready_failed": "[RadioTowers] Não foi possível marcar pronto.",
    "message.radiotowers.lobby.left": "[RadioTowers] Você saiu do grupo do suprimento.",
    "message.radiotowers.lobby.kicked": "[RadioTowers] Você foi expulso do grupo do suprimento.",
    "message.radiotowers.lobby.invite_cancelled": "[RadioTowers] Seu convite foi cancelado.",
    "message.radiotowers.lobby.not_host": "[RadioTowers] Só o líder do grupo pode fazer isso.",
    "message.radiotowers.lobby.not_in_lobby": "[RadioTowers] Você não está num grupo de suprimento.",
    "message.radiotowers.lobby.already_in_lobby": "[RadioTowers] Você já está num grupo.",
    "message.radiotowers.lobby.player_offline": "[RadioTowers] Jogador não encontrado online.",
    "message.radiotowers.lobby.target_busy": "[RadioTowers] Esse jogador já está num grupo.",
    "message.radiotowers.lobby.invite_failed": "[RadioTowers] Não foi possível convidar (grupo cheio ou inválido).",
    "message.radiotowers.lobby.no_invite": "[RadioTowers] Nenhum convite pendente.",
    "message.radiotowers.lobby.accept_failed": "[RadioTowers] Não foi possível aceitar o convite.",
    "message.radiotowers.lobby.waiting_invites": "Aguardando: %s convite(s) pendente(s)",
    "message.radiotowers.lobby.waiting_ready": "Aguardando: %s não está(ão) pronto(s)",
    "message.radiotowers.lobby.counting_down": "Contagem regressiva em andamento…",
    "message.radiotowers.lobby.in_progress": "O suprimento já está começando…",
    "message.radiotowers.lobby.countdown": "[RadioTowers] Começa em %s…",
}

WEATHER = {
    "itemGroup.weather2": "Itens do Weather2",
    "block.weather2.tornado_sensor": "Sensor de Tornado",
    "block.weather2.tornado_siren": "Sirene Meteorológica",
    "block.weather2.tornado_siren_manual": "Sirene Manual de Redstone",
    "block.weather2.wind_vane": "Cata-Vento",
    "block.weather2.wind_turbine": "Turbina Eólica",
    "block.weather2.weather_forecast": "Previsão do Tempo",
    "block.weather2.weather_machine": "Máquina do Tempo (clique direito para alternar)",
    "block.weather2.weather_deflector": "Defletor de Tempestades",
    "block.weather2.anemometer": "Anemômetro",
    "block.weather2.sand_layer": "Camada de Areia",
    "item.weather2.weather_item": "Item Meteorológico",
    "item.weather2.sand_layer_placeable": "Camada de Areia",
    "item.weather2.pocket_sand": "Areia de Bolso!",
}

# Snad: areia "dupla" que acelera cana-de-açúcar, cacto e bambu (Suol Snad: fungo do Nether)
SNAD = {
    "block.snad.snad": "Snad",
    "block.snad.red_snad": "Snad Vermelha",
    "block.snad.suol_snad": "Snad das Almas",
}

ESC = {f"esc.subtitle.menu.sound_{i}": f"Som de menu {i}" for i in range(1, 21)}
ESC.update({"esc.action_wheel.cancel": "Cancelar", "esc.action_wheel.hint": "Mire · 1-9 · solte no centro para cancelar"})


def grava(ns, d):
    p = os.path.join(pack, "kubejs", "assets", ns, "lang")
    os.makedirs(p, exist_ok=True)
    with open(os.path.join(p, "pt_br.json"), "w", encoding="utf-8", newline="\n") as f:
        f.write(json.dumps(dict(sorted(d.items())), ensure_ascii=False, indent=2) + "\n")


dd, falta = doomsday()
grava("doomsday_decoration", dd)
grava("radiotowers", RADIO)
grava("weather2", WEATHER)
grava("extraspecialcore", ESC)
grava("snad", SNAD)
print("doomsday:", len(dd), "chaves, sem tradução:", len(falta))
for v in sorted(set(falta)):
    print("  FALTA:", v)

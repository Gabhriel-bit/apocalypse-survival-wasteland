// Apocalypse Survival - Mineração infinita (CobbleGen + Create). GERADO por scripts/gen_cobblegen.py: não edite à mão.
// O gerador de pedra (lava + água) solta pedras diferentes conforme o bloco embaixo (config/cobblegen.json5).
// Aqui: pedra -> sedimento nas crushing wheels (Crushing) e sedimento -> materiais no ventilador com água (Bulk Washing).
// As receitas do próprio Create (cascalho, areia, areia vermelha, tufo, diorito) continuam como estão.
// Tabela completa: docs/COBBLEGEN.md. CG_SEDIMENTOS e CG_TIERS também são usados pelos testes do servidor de teste.

const CG_SEDIMENTOS = {
  "cinza_basaltica": {
    "nome": "Cinza basáltica",
    "fontes": [
      "minecraft:basalt",
      "minecraft:smooth_basalt"
    ],
    "lavagem": [
      [
        "tfmg:sulfur_dust",
        1,
        0.15
      ],
      [
        "tfmg:nitrate_dust",
        1,
        0.1
      ],
      [
        "minecraft:coal",
        1,
        0.1
      ],
      [
        "minecraft:iron_nugget",
        1,
        0.08
      ]
    ]
  },
  "cascalho_profundo": {
    "nome": "Cascalho profundo",
    "fontes": [
      "minecraft:cobbled_deepslate",
      "minecraft:deepslate"
    ],
    "lavagem": [
      [
        "minecraft:redstone",
        1,
        0.15
      ],
      [
        "minecraft:coal",
        1,
        0.12
      ],
      [
        "minecraft:lapis_lazuli",
        1,
        0.08
      ],
      [
        "create:crushed_raw_iron",
        1,
        0.05
      ],
      [
        "create:crushed_raw_copper",
        1,
        0.05
      ],
      [
        "create:crushed_raw_zinc",
        1,
        0.04
      ]
    ]
  },
  "po_calcario": {
    "nome": "Pó calcário",
    "fontes": [
      "minecraft:calcite"
    ],
    "lavagem": [
      [
        "minecraft:bone_meal",
        1,
        0.2
      ],
      [
        "tfmg:bauxite_powder",
        1,
        0.08
      ],
      [
        "create:crushed_raw_lead",
        1,
        0.06
      ],
      [
        "create:crushed_raw_nickel",
        1,
        0.05
      ],
      [
        "create:crushed_raw_aluminum",
        1,
        0.04
      ],
      [
        "tfmg:crushed_raw_lithium",
        1,
        0.03
      ]
    ]
  },
  "areia_negra": {
    "nome": "Areia negra",
    "fontes": [
      "minecraft:blackstone"
    ],
    "lavagem": [
      [
        "minecraft:glowstone_dust",
        1,
        0.1
      ],
      [
        "ae2:certus_quartz_dust",
        1,
        0.1
      ],
      [
        "minecraft:quartz",
        1,
        0.06
      ],
      [
        "create:crushed_raw_tin",
        1,
        0.06
      ],
      [
        "create:crushed_raw_silver",
        1,
        0.05
      ],
      [
        "create:crushed_raw_gold",
        1,
        0.04
      ]
    ]
  },
  "po_do_fim": {
    "nome": "Pó de pedra do Fim",
    "fontes": [
      "minecraft:end_stone"
    ],
    "lavagem": [
      [
        "create:crushed_raw_osmium",
        1,
        0.06
      ],
      [
        "minecraft:lapis_lazuli",
        1,
        0.05
      ],
      [
        "ae2:certus_quartz_dust",
        1,
        0.05
      ],
      [
        "create:crushed_raw_uranium",
        1,
        0.02
      ],
      [
        "minecraft:diamond",
        1,
        0.008
      ],
      [
        "minecraft:emerald",
        1,
        0.006
      ]
    ]
  }
}

const CG_TIERS = [{"modificador": null, "cobbleGen": [["minecraft:cobblestone", 100]], "stoneGen": [["minecraft:stone", 100]], "basaltGen": [["minecraft:basalt", 100]]}, {"modificador": "minecraft:iron_block", "cobbleGen": [["minecraft:cobblestone", 40], ["minecraft:andesite", 15], ["minecraft:diorite", 15], ["minecraft:granite", 15], ["minecraft:tuff", 15]], "stoneGen": [["minecraft:stone", 40], ["minecraft:andesite", 20], ["minecraft:diorite", 20], ["minecraft:granite", 20]], "basaltGen": [["minecraft:basalt", 100]]}, {"modificador": "create:brass_block", "cobbleGen": [["minecraft:cobblestone", 25], ["minecraft:cobbled_deepslate", 30], ["minecraft:tuff", 15], ["minecraft:granite", 10], ["minecraft:diorite", 10], ["minecraft:andesite", 10]], "stoneGen": [["minecraft:stone", 40], ["minecraft:deepslate", 30], ["minecraft:tuff", 30]], "basaltGen": [["minecraft:basalt", 100]]}, {"modificador": "tfmg:steel_block", "cobbleGen": [["minecraft:cobbled_deepslate", 35], ["minecraft:calcite", 30], ["minecraft:tuff", 15], ["minecraft:cobblestone", 20]], "stoneGen": [["minecraft:deepslate", 40], ["minecraft:calcite", 30], ["minecraft:tuff", 30]], "basaltGen": [["minecraft:basalt", 100]]}, {"modificador": "immersiveengineering:storage_steel", "cobbleGen": [["minecraft:blackstone", 30], ["minecraft:cobbled_deepslate", 25], ["minecraft:calcite", 25], ["minecraft:tuff", 20]], "stoneGen": [["minecraft:deepslate", 35], ["minecraft:calcite", 35], ["minecraft:blackstone", 30]], "basaltGen": [["minecraft:basalt", 50], ["minecraft:blackstone", 50]]}, {"modificador": "mekanism:block_osmium", "cobbleGen": [["minecraft:end_stone", 35], ["minecraft:blackstone", 25], ["minecraft:cobbled_deepslate", 25], ["minecraft:calcite", 15]], "stoneGen": [["minecraft:end_stone", 35], ["minecraft:deepslate", 25], ["minecraft:calcite", 20], ["minecraft:blackstone", 20]], "basaltGen": [["minecraft:basalt", 30], ["minecraft:blackstone", 40], ["minecraft:end_stone", 30]]}]

const CG_EXTRA_MOAGEM = 0.1

ServerEvents.recipes(event => {
  Object.keys(CG_SEDIMENTOS).forEach(id => {
    const s = CG_SEDIMENTOS[id]
    s.fontes.forEach(fonte => {
      event.custom({
        type: 'create:crushing',
        ingredients: [{ item: fonte }],
        results: [{ item: 'kubejs:' + id }, { item: 'kubejs:' + id, chance: CG_EXTRA_MOAGEM }],
        processingTime: 250
      }).id('apocalypse:cobblegen/crushing/' + fonte.split(':')[1])
    })
    event.custom({
      type: 'create:splashing',
      ingredients: [{ item: 'kubejs:' + id }],
      results: s.lavagem.map(r => ({ item: r[0], count: r[1], chance: r[2] }))
    }).id('apocalypse:cobblegen/splashing/' + id)
  })
})

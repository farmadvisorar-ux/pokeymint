import { CardRarity, LiveDrop, PokemonCard } from '../types/pokemon';

export interface LivePullTemplate {
  cardId: string;
  cardName: string;
  cardImage: string;
  rarity: CardRarity;
  coinValue: number;
  marketPriceUsd: number;
  setCode: string;
  packName: string;
  tier: 'sovereign' | 'whale' | 'high_roller' | 'sir';
  weight: number;
}

/**
 * Compact tuple format:
 * [setId, cardNumber, cardName, rarity, marketPriceUsd, setCodeBadge, packName, tier, weight]
 */
type CompactPullRow = [
  string,
  string,
  string,
  CardRarity,
  number,
  string,
  string,
  'sovereign' | 'whale' | 'high_roller' | 'sir',
  number
];

const COMPACT_LIVE_CATALOG: CompactPullRow[] = [
  // ===========================================================================
  // 1. SOVEREIGN & TROPHY MUSEUM GRAILS ($40,000 – $5,275,000)
  // ===========================================================================
  ['basep', '1', 'Pikachu Illustrator 1998 (PSA 10)', 'Secret Rare', 5275000, '$750K SOVEREIGN VAULT', '$750,000 Sovereign Vault', 'sovereign', 2],
  ['basep', '24', '1997 Trophy Pikachu No. 1 Gold (PSA 10)', 'Secret Rare', 1500000, '$750K SOVEREIGN VAULT', '$750,000 Sovereign Vault', 'sovereign', 3],
  ['base1', '4', '1st Ed Shadowless Charizard #4 (BGS 10)', 'Rare Holo', 950000, '$750K SOVEREIGN VAULT', '$750,000 Sovereign Vault', 'sovereign', 3],
  ['basep', '28', '1998 Kangaskhan Parent/Child Trophy (PSA 10)', 'Secret Rare', 650000, '$250K BLACK-LABEL VAULT', '$250,000 Black-Label Vault', 'sovereign', 3],
  ['basep', '26', '1998 Trophy Pikachu No. 2 Silver (PSA 10)', 'Secret Rare', 485000, '$250K BLACK-LABEL VAULT', '$250,000 Black-Label Vault', 'sovereign', 3],
  ['base1', '2', 'Blastoise Galaxy Star Presentation (CGC 10)', 'Secret Rare', 360000, '$250K BLACK-LABEL VAULT', '$250,000 Black-Label Vault', 'sovereign', 4],
  ['basep', '4', '1997 Trophy Pikachu No. 3 Bronze (PSA 10)', 'Secret Rare', 295000, '$100K APEX RESERVE', '$100,000 Apex Reserve', 'sovereign', 4],
  ['neo1', '9', 'Lugia 1st Ed Neo Genesis #9 (BGS 10)', 'Rare Holo', 240000, '$250K BLACK-LABEL VAULT', '$250,000 Black-Label Vault', 'sovereign', 4],
  ['pop5', '17', 'Umbreon Gold Star PLAY 70,000 EXP (PSA 10)', 'Secret Rare', 165000, '$100K APEX RESERVE', '$100,000 Apex Reserve', 'sovereign', 5],
  ['ex8', '107', 'Rayquaza Gold Star EX Deoxys (PSA 10)', 'Secret Rare', 115000, '$100K APEX RESERVE', '$100,000 Apex Reserve', 'sovereign', 5],
  ['ex7', '108', 'Torchic Gold Star Team Rocket Returns (PSA 10)', 'Secret Rare', 98000, '$100K APEX RESERVE', '$100,000 Apex Reserve', 'sovereign', 5],
  ['neo4', '107', 'Shining Charizard 1st Ed Neo Destiny (PSA 10)', 'Secret Rare', 82000, '$25K SHADOWLESS GRAIL', '$25,000 Shadowless Grail', 'sovereign', 5],
  ['pop5', '16', 'Espeon Gold Star PLAY 40,000 EXP (PSA 10)', 'Secret Rare', 74000, '$25K SHADOWLESS GRAIL', '$25,000 Shadowless Grail', 'sovereign', 5],
  ['ecard3', '146', 'Crystal Charizard Skyridge #146 (PSA 10)', 'Secret Rare', 68000, '$25K SHADOWLESS GRAIL', '$25,000 Shadowless Grail', 'sovereign', 5],
  ['base1', '15', '1st Ed Shadowless Venusaur #15 (PSA 10)', 'Rare Holo', 54000, '$25K SHADOWLESS GRAIL', '$25,000 Shadowless Grail', 'sovereign', 6],
  ['ex15', '100', 'Charizard Gold Star δ Dragon Frontiers (PSA 10)', 'Secret Rare', 52000, '$25K SHADOWLESS GRAIL', '$25,000 Shadowless Grail', 'sovereign', 6],
  ['base1', '3', '1st Ed Shadowless Chansey #3 (PSA 10)', 'Rare Holo', 48000, '$25K SHADOWLESS GRAIL', '$25,000 Shadowless Grail', 'sovereign', 5],
  ['neo1', '17', 'Typhlosion #17 1st Ed Neo Genesis (PSA 10)', 'Rare Holo', 46000, '$25K SHADOWLESS GRAIL', '$25,000 Shadowless Grail', 'sovereign', 5],
  ['ecard2', '148', 'Crystal Lugia Aquapolis #148 (PSA 10)', 'Secret Rare', 44000, '$10K NEO SHINING VAULT', '$10,000 Neo Shining Vault', 'sovereign', 6],
  ['basep', '40', 'Pokémon Center NY Grand Opening #40 (PSA 10)', 'Rare Holo', 41000, '$10K NEO SHINING VAULT', '$10,000 Neo Shining Vault', 'sovereign', 5],

  // ===========================================================================
  // 2. WHALE TIER — GOLD STARS, CRYSTALS & 1ST ED WOTC ($1,500 – $38,000)
  // ===========================================================================
  ['basep', '41', 'Lucky Stadium NY Promo #41 (PSA 10)', 'Rare Holo', 36000, '$10K NEO SHINING VAULT', '$10,000 Neo Shining Vault', 'whale', 6],
  ['ex8', '105', 'Latias Gold Star EX Deoxys (PSA 10)', 'Secret Rare', 32000, '$10K NEO SHINING VAULT', '$10,000 Neo Shining Vault', 'whale', 7],
  ['ex8', '106', 'Latios Gold Star EX Deoxys (PSA 10)', 'Secret Rare', 29500, '$10K NEO SHINING VAULT', '$10,000 Neo Shining Vault', 'whale', 7],
  ['ex7', '107', 'Mudkip Gold Star Team Rocket Returns (PSA 10)', 'Secret Rare', 27000, '$10K NEO SHINING VAULT', '$10,000 Neo Shining Vault', 'whale', 7],
  ['ex7', '109', 'Treecko Gold Star Team Rocket Returns (PSA 10)', 'Secret Rare', 24500, '$10K NEO SHINING VAULT', '$10,000 Neo Shining Vault', 'whale', 7],
  ['ecard3', '149', 'Crystal Ho-Oh Skyridge #149 (PSA 10)', 'Secret Rare', 22000, '$2.5K SUPERNOVA WHALE', '$2,500 Supernova Whale', 'whale', 7],
  ['ecard3', '145', 'Crystal Celebi Skyridge #145 (PSA 10)', 'Secret Rare', 19500, '$2.5K SUPERNOVA WHALE', '$2,500 Supernova Whale', 'whale', 7],
  ['base1', '10', '1st Ed Shadowless Mewtwo #10 (PSA 10)', 'Rare Holo', 18500, '$25K SHADOWLESS GRAIL', '$25,000 Shadowless Grail', 'whale', 7],
  ['base1', '1', '1st Ed Shadowless Alakazam #1 (PSA 10)', 'Rare Holo', 17200, '$25K SHADOWLESS GRAIL', '$25,000 Shadowless Grail', 'whale', 7],
  ['base1', '6', '1st Ed Shadowless Gyarados #6 (PSA 10)', 'Rare Holo', 15800, '$25K SHADOWLESS GRAIL', '$25,000 Shadowless Grail', 'whale', 7],
  ['ex13', '104', 'Pikachu Gold Star Holon Phantoms (PSA 10)', 'Secret Rare', 15400, '$2.5K SUPERNOVA WHALE', '$2,500 Supernova Whale', 'whale', 8],
  ['ex13', '103', 'Mewtwo Gold Star Holon Phantoms (PSA 10)', 'Secret Rare', 14200, '$2.5K SUPERNOVA WHALE', '$2,500 Supernova Whale', 'whale', 8],
  ['ex15', '101', 'Mew Gold Star δ Dragon Frontiers (PSA 10)', 'Secret Rare', 13800, '$2.5K SUPERNOVA WHALE', '$2,500 Supernova Whale', 'whale', 8],
  ['ex13', '102', 'Gyarados Gold Star δ Holon Phantoms (PSA 10)', 'Secret Rare', 12900, '$2.5K SUPERNOVA WHALE', '$2,500 Supernova Whale', 'whale', 8],
  ['neo3', '65', 'Shining Gyarados 1st Ed Neo Revelation (PSA 10)', 'Secret Rare', 12400, '$10K NEO SHINING VAULT', '$10,000 Neo Shining Vault', 'whale', 8],
  ['neo4', '109', 'Shining Mewtwo 1st Ed Neo Destiny (PSA 10)', 'Secret Rare', 11800, '$10K NEO SHINING VAULT', '$10,000 Neo Shining Vault', 'whale', 8],
  ['neo4', '113', 'Shining Tyranitar 1st Ed Neo Destiny (PSA 10)', 'Secret Rare', 10500, '$10K NEO SHINING VAULT', '$10,000 Neo Shining Vault', 'whale', 8],
  ['base5', '4', 'Dark Charizard 1st Ed Team Rocket (PSA 10)', 'Rare Holo', 9800, '$2.5K SUPERNOVA WHALE', '$2,500 Supernova Whale', 'whale', 8],
  ['gym2', '2', "Blaine's Charizard 1st Ed Gym Challenge (PSA 10)", 'Rare Holo', 9400, '$2.5K SUPERNOVA WHALE', '$2,500 Supernova Whale', 'whale', 8],
  ['ecard3', 'H30', 'Umbreon Holo Skyridge #H30 (PSA 10)', 'Rare Holo', 9200, '$2.5K SUPERNOVA WHALE', '$2,500 Supernova Whale', 'whale', 8],
  ['ecard3', 'H9', 'Gengar Holo Skyridge #H9 (PSA 10)', 'Rare Holo', 8600, '$2.5K SUPERNOVA WHALE', '$2,500 Supernova Whale', 'whale', 8],
  ['ex11', '113', 'Metagross Gold Star EX Delta Species (PSA 10)', 'Secret Rare', 8400, '$500 GOLD STAR VAULT', '$500 Gold Star Vault', 'whale', 8],
  ['ex11', '112', 'Kyogre Gold Star EX Delta Species (PSA 10)', 'Secret Rare', 7900, '$500 GOLD STAR VAULT', '$500 Gold Star Vault', 'whale', 8],
  ['ex11', '111', 'Groudon Gold Star EX Delta Species (PSA 10)', 'Secret Rare', 7600, '$500 GOLD STAR VAULT', '$500 Gold Star Vault', 'whale', 8],
  ['neo3', '66', 'Shining Magikarp 1st Ed Neo Revelation (PSA 10)', 'Secret Rare', 7400, '$10K NEO SHINING VAULT', '$10,000 Neo Shining Vault', 'whale', 8],
  ['ex14', '99', 'Alakazam Gold Star Crystal Guardians (PSA 10)', 'Secret Rare', 6900, '$500 GOLD STAR VAULT', '$500 Gold Star Vault', 'whale', 8],
  ['ex14', '100', 'Celebi Gold Star Crystal Guardians (PSA 10)', 'Secret Rare', 6600, '$500 GOLD STAR VAULT', '$500 Gold Star Vault', 'whale', 8],
  ['ex16', '102', 'Vaporeon Gold Star Power Keepers (PSA 10)', 'Secret Rare', 6400, '$500 GOLD STAR VAULT', '$500 Gold Star Vault', 'whale', 8],
  ['ex16', '101', 'Jolteon Gold Star Power Keepers (PSA 10)', 'Secret Rare', 6200, '$500 GOLD STAR VAULT', '$500 Gold Star Vault', 'whale', 8],
  ['ex16', '100', 'Flareon Gold Star Power Keepers (PSA 10)', 'Secret Rare', 6100, '$500 GOLD STAR VAULT', '$500 Gold Star Vault', 'whale', 8],
  ['neo4', '111', 'Shining Raichu 1st Ed Neo Destiny (PSA 10)', 'Secret Rare', 5900, '$10K NEO SHINING VAULT', '$10,000 Neo Shining Vault', 'whale', 8],
  ['neo4', '106', 'Shining Celebi 1st Ed Neo Destiny (PSA 10)', 'Secret Rare', 5600, '$10K NEO SHINING VAULT', '$10,000 Neo Shining Vault', 'whale', 8],
  ['neo4', '108', 'Shining Kabutops 1st Ed Neo Destiny (PSA 10)', 'Secret Rare', 5200, '$10K NEO SHINING VAULT', '$10,000 Neo Shining Vault', 'whale', 8],
  ['neo4', '112', 'Shining Steelix 1st Ed Neo Destiny (PSA 10)', 'Secret Rare', 4900, '$10K NEO SHINING VAULT', '$10,000 Neo Shining Vault', 'whale', 8],
  ['neo4', '110', 'Shining Noctowl 1st Ed Neo Destiny (PSA 10)', 'Secret Rare', 4600, '$10K NEO SHINING VAULT', '$10,000 Neo Shining Vault', 'whale', 8],
  ['ecard3', '150', 'Crystal Kabutops Skyridge #150 (PSA 10)', 'Secret Rare', 4500, '$2.5K SUPERNOVA WHALE', '$2,500 Supernova Whale', 'whale', 8],
  ['ecard3', '147', 'Crystal Crobat Skyridge #147 (PSA 10)', 'Secret Rare', 4300, '$2.5K SUPERNOVA WHALE', '$2,500 Supernova Whale', 'whale', 8],
  ['ecard3', '148', 'Crystal Golem Skyridge #148 (PSA 10)', 'Secret Rare', 4100, '$2.5K SUPERNOVA WHALE', '$2,500 Supernova Whale', 'whale', 8],
  ['ecard2', '150', 'Crystal Nidoking Aquapolis #150 (PSA 10)', 'Secret Rare', 4200, '$2.5K SUPERNOVA WHALE', '$2,500 Supernova Whale', 'whale', 8],
  ['ecard2', '149', 'Crystal Kingdra Aquapolis #149 (PSA 10)', 'Secret Rare', 3950, '$2.5K SUPERNOVA WHALE', '$2,500 Supernova Whale', 'whale', 8],
  ['sm9', '170', 'Latias & Latios GX Lovebirds Alt Art (PSA 10)', 'Ultra Rare', 3850, '$2.5K SUPERNOVA WHALE', '$2,500 Supernova Whale', 'whale', 9],
  ['ex10', '105', 'Lugia ex EX Unseen Forces #105 (PSA 10)', 'Rare Holo EX', 3700, '$500 GOLD STAR VAULT', '$500 Gold Star Vault', 'whale', 9],
  ['ex6', '105', 'Charizard ex FireRed & LeafGreen #105 (PSA 10)', 'Rare Holo EX', 3600, '$500 GOLD STAR VAULT', '$500 Gold Star Vault', 'whale', 9],
  ['ex10', '115', 'Suicune Gold Star Unseen Forces (PSA 10)', 'Secret Rare', 3450, '$500 GOLD STAR VAULT', '$500 Gold Star Vault', 'whale', 9],
  ['ex10', '114', 'Raikou Gold Star Unseen Forces (PSA 10)', 'Secret Rare', 3300, '$500 GOLD STAR VAULT', '$500 Gold Star Vault', 'whale', 9],
  ['ex10', '113', 'Entei Gold Star Unseen Forces (PSA 10)', 'Secret Rare', 3250, '$500 GOLD STAR VAULT', '$500 Gold Star Vault', 'whale', 9],
  ['ex12', '90', 'Regice Gold Star Legend Maker (PSA 10)', 'Secret Rare', 2950, '$500 GOLD STAR VAULT', '$500 Gold Star Vault', 'whale', 8],
  ['ex12', '91', 'Regirock Gold Star Legend Maker (PSA 10)', 'Secret Rare', 2900, '$500 GOLD STAR VAULT', '$500 Gold Star Vault', 'whale', 8],
  ['ex12', '92', 'Registeel Gold Star Legend Maker (PSA 10)', 'Secret Rare', 2850, '$500 GOLD STAR VAULT', '$500 Gold Star Vault', 'whale', 8],
  ['ex7', '99', "Rocket's Mewtwo ex Team Rocket Returns", 'Rare Holo EX', 2750, '$500 GOLD STAR VAULT', '$500 Gold Star Vault', 'whale', 9],
  ['ex7', '104', "Rocket's Snorlax ex Team Rocket Returns", 'Rare Holo EX', 2600, '$500 GOLD STAR VAULT', '$500 Gold Star Vault', 'whale', 9],
  ['base1', '16', '1st Ed Shadowless Zapdos #16 (PSA 9)', 'Rare Holo', 2500, '$25K SHADOWLESS GRAIL', '$25,000 Shadowless Grail', 'whale', 8],
  ['base1', '14', '1st Ed Shadowless Raichu #14 (PSA 9)', 'Rare Holo', 2400, '$25K SHADOWLESS GRAIL', '$25,000 Shadowless Grail', 'whale', 8],
  ['base1', '12', '1st Ed Shadowless Ninetales #12 (PSA 9)', 'Rare Holo', 2350, '$25K SHADOWLESS GRAIL', '$25,000 Shadowless Grail', 'whale', 8],
  ['base1', '11', '1st Ed Shadowless Nidoking #11 (PSA 9)', 'Rare Holo', 2250, '$25K SHADOWLESS GRAIL', '$25,000 Shadowless Grail', 'whale', 8],
  ['base1', '5', '1st Ed Shadowless Clefairy #5 (PSA 9)', 'Rare Holo', 2150, '$25K SHADOWLESS GRAIL', '$25,000 Shadowless Grail', 'whale', 8],
  ['base1', '13', '1st Ed Shadowless Poliwrath #13 (PSA 9)', 'Rare Holo', 2050, '$25K SHADOWLESS GRAIL', '$25,000 Shadowless Grail', 'whale', 8],
  ['base1', '7', '1st Ed Shadowless Hitmonchan #7 (PSA 9)', 'Rare Holo', 1950, '$25K SHADOWLESS GRAIL', '$25,000 Shadowless Grail', 'whale', 8],
  ['base1', '9', '1st Ed Shadowless Magneton #9 (PSA 9)', 'Rare Holo', 1850, '$25K SHADOWLESS GRAIL', '$25,000 Shadowless Grail', 'whale', 8],
  ['base1', '8', '1st Ed Shadowless Machamp #8 (PSA 10)', 'Rare Holo', 1800, '$25K SHADOWLESS GRAIL', '$25,000 Shadowless Grail', 'whale', 8],
  ['neo3', '7', 'Ho-Oh 1st Ed Neo Revelation #7 (PSA 10)', 'Rare Holo', 2300, '$10K NEO SHINING VAULT', '$10,000 Neo Shining Vault', 'whale', 8],
  ['neo2', '13', 'Umbreon 1st Ed Neo Discovery #13 (PSA 10)', 'Rare Holo', 2450, '$10K NEO SHINING VAULT', '$10,000 Neo Shining Vault', 'whale', 9],
  ['neo2', '1', 'Espeon 1st Ed Neo Discovery #1 (PSA 10)', 'Rare Holo', 1950, '$10K NEO SHINING VAULT', '$10,000 Neo Shining Vault', 'whale', 8],
  ['sv8pt5', '161', 'Umbreon ex SIR (Sunbreon #161 PSA 10)', 'Special Illustration Rare', 2200, 'PRISMATIC EVOLUTIONS', 'Prismatic Evolutions', 'whale', 10],
  ['swsh7', '215', 'Umbreon VMAX Moonbreon #215 (BGS 10)', 'Secret Rare', 2650, '$100 MOONBREON RESERVE', '$100 Moonbreon Reserve', 'whale', 10],
  ['ex10', '112', 'Umbreon ex Unseen Forces #112 (PSA 10)', 'Rare Holo EX', 2100, '$500 GOLD STAR VAULT', '$500 Gold Star Vault', 'whale', 8],
  ['ex10', '102', 'Espeon ex Unseen Forces #102 (PSA 10)', 'Rare Holo EX', 1850, '$500 GOLD STAR VAULT', '$500 Gold Star Vault', 'whale', 8],
  ['ex6', '108', 'Gengar ex FireRed & LeafGreen #108 (PSA 10)', 'Rare Holo EX', 1900, '$500 GOLD STAR VAULT', '$500 Gold Star Vault', 'whale', 8],
  ['ex6', '104', 'Blastoise ex FireRed & LeafGreen #104 (PSA 10)', 'Rare Holo EX', 1650, '$500 GOLD STAR VAULT', '$500 Gold Star Vault', 'whale', 8],
  ['ex6', '112', 'Venusaur ex FireRed & LeafGreen #112 (PSA 10)', 'Rare Holo EX', 1550, '$500 GOLD STAR VAULT', '$500 Gold Star Vault', 'whale', 8],

  // ===========================================================================
  // 3. HIGH ROLLER — VINTAGE WOTC HOLOS, EX & TOP MODERN GRAILS ($400 – $1,490)
  // ===========================================================================
  ['ecard1', '6', 'Charizard Holo Expedition #6', 'Rare Holo', 1450, '$500 GOLD STAR VAULT', '$500 Gold Star Vault', 'high_roller', 9],
  ['ecard2', 'H32', 'Umbreon Holo Aquapolis #H32', 'Rare Holo', 1380, '$500 GOLD STAR VAULT', '$500 Gold Star Vault', 'high_roller', 9],
  ['ecard2', 'H9', 'Espeon Holo Aquapolis #H9', 'Rare Holo', 980, '$500 GOLD STAR VAULT', '$500 Gold Star Vault', 'high_roller', 9],
  ['ecard2', 'H29', 'Tyranitar Holo Aquapolis #H29', 'Rare Holo', 920, '$500 GOLD STAR VAULT', '$500 Gold Star Vault', 'high_roller', 8],
  ['ecard2', 'H11', 'Houndoom Holo Aquapolis #H11', 'Rare Holo', 860, '$500 GOLD STAR VAULT', '$500 Gold Star Vault', 'high_roller', 8],
  ['ecard3', 'H10', 'Gyarados Holo Skyridge #H10', 'Rare Holo', 940, '$500 GOLD STAR VAULT', '$500 Gold Star Vault', 'high_roller', 8],
  ['ecard3', 'H1', 'Alakazam Holo Skyridge #H1', 'Rare Holo', 820, '$500 GOLD STAR VAULT', '$500 Gold Star Vault', 'high_roller', 8],
  ['ex7', '105', "Rocket's Suicune ex Team Rocket Returns", 'Rare Holo EX', 1150, '$500 GOLD STAR VAULT', '$500 Gold Star Vault', 'high_roller', 8],
  ['ex7', '97', "Rocket's Entei ex Team Rocket Returns", 'Rare Holo EX', 980, '$500 GOLD STAR VAULT', '$500 Gold Star Vault', 'high_roller', 8],
  ['ex7', '106', "Rocket's Zapdos ex Team Rocket Returns", 'Rare Holo EX', 940, '$500 GOLD STAR VAULT', '$500 Gold Star Vault', 'high_roller', 8],
  ['ex7', '100', "Rocket's Moltres ex Team Rocket Returns", 'Rare Holo EX', 890, '$500 GOLD STAR VAULT', '$500 Gold Star Vault', 'high_roller', 8],
  ['ex7', '96', "Rocket's Articuno ex Team Rocket Returns", 'Rare Holo EX', 880, '$500 GOLD STAR VAULT', '$500 Gold Star Vault', 'high_roller', 8],
  ['ex7', '101', "Rocket's Scizor ex Team Rocket Returns", 'Rare Holo EX', 840, '$500 GOLD STAR VAULT', '$500 Gold Star Vault', 'high_roller', 8],
  ['ex7', '102', "Rocket's Scyther ex Team Rocket Returns", 'Rare Holo EX', 810, '$500 GOLD STAR VAULT', '$500 Gold Star Vault', 'high_roller', 8],
  ['ex7', '98', "Rocket's Hitmonchan ex Team Rocket Returns", 'Rare Holo EX', 760, '$500 GOLD STAR VAULT', '$500 Gold Star Vault', 'high_roller', 8],
  ['ex8', '102', 'Rayquaza ex EX Deoxys #102', 'Rare Holo EX', 920, '$500 GOLD STAR VAULT', '$500 Gold Star Vault', 'high_roller', 9],
  ['ex8', '97', 'Deoxys ex EX Deoxys #97', 'Rare Holo EX', 640, '$500 GOLD STAR VAULT', '$500 Gold Star Vault', 'high_roller', 8],
  ['ex10', '104', 'Ho-Oh ex EX Unseen Forces #104', 'Rare Holo EX', 890, '$500 GOLD STAR VAULT', '$500 Gold Star Vault', 'high_roller', 8],
  ['ex10', '111', 'Tyranitar ex EX Unseen Forces #111', 'Rare Holo EX', 740, '$500 GOLD STAR VAULT', '$500 Gold Star Vault', 'high_roller', 8],
  ['ex12', '87', 'Mew ex EX Legend Maker #87', 'Rare Holo EX', 780, '$500 GOLD STAR VAULT', '$500 Gold Star Vault', 'high_roller', 8],
  ['ex12', '83', 'Arcanine ex EX Legend Maker #83', 'Rare Holo EX', 720, '$500 GOLD STAR VAULT', '$500 Gold Star Vault', 'high_roller', 8],
  ['ex15', '97', 'Rayquaza ex δ Dragon Frontiers #97', 'Rare Holo EX', 850, '$500 GOLD STAR VAULT', '$500 Gold Star Vault', 'high_roller', 8],
  ['ex15', '91', 'Dragonite ex δ Dragon Frontiers #91', 'Rare Holo EX', 760, '$500 GOLD STAR VAULT', '$500 Gold Star Vault', 'high_roller', 8],
  ['ex15', '99', 'Tyranitar ex δ Dragon Frontiers #99', 'Rare Holo EX', 680, '$500 GOLD STAR VAULT', '$500 Gold Star Vault', 'high_roller', 8],
  ['ex6', '109', 'Gyarados ex FireRed & LeafGreen #109', 'Rare Holo EX', 690, '$500 GOLD STAR VAULT', '$500 Gold Star Vault', 'high_roller', 8],
  ['ex6', '114', 'Articuno ex FireRed & LeafGreen #114', 'Rare Holo EX', 650, '$500 GOLD STAR VAULT', '$500 Gold Star Vault', 'high_roller', 8],
  ['ex6', '115', 'Moltres ex FireRed & LeafGreen #115', 'Rare Holo EX', 640, '$500 GOLD STAR VAULT', '$500 Gold Star Vault', 'high_roller', 8],
  ['ex6', '116', 'Zapdos ex FireRed & LeafGreen #116', 'Rare Holo EX', 660, '$500 GOLD STAR VAULT', '$500 Gold Star Vault', 'high_roller', 8],
  ['sm9', '165', 'Gengar & Mimikyu GX Alt Art #165', 'Ultra Rare', 1150, '$100 MOONBREON RESERVE', '$100 Moonbreon Reserve', 'high_roller', 10],
  ['swsh7', '218', 'Rayquaza VMAX Alt Art #218 (PSA 10)', 'Secret Rare', 940, '$100 MOONBREON RESERVE', '$100 Moonbreon Reserve', 'high_roller', 10],
  ['swsh8', '271', 'Gengar VMAX Alt Art #271 (PSA 10)', 'Secret Rare', 890, '$100 MOONBREON RESERVE', '$100 Moonbreon Reserve', 'high_roller', 10],
  ['swsh11', '186', 'Giratina V Alt Art #186 (PSA 10)', 'Ultra Rare', 840, 'LOST ORIGIN', 'Lost Origin: Netherworld', 'high_roller', 10],
  ['sv8pt5', '161', 'Umbreon ex Special Illustration Rare #161', 'Special Illustration Rare', 1290, 'PRISMATIC EVOLUTIONS', 'Prismatic Evolutions', 'high_roller', 10],
  ['sv8pt5', '156', 'Sylveon ex Special Illustration Rare #156', 'Special Illustration Rare', 580, 'PRISMATIC EVOLUTIONS', 'Prismatic Evolutions', 'high_roller', 10],
  ['sv8pt5', '155', 'Espeon ex Special Illustration Rare #155', 'Special Illustration Rare', 490, 'PRISMATIC EVOLUTIONS', 'Prismatic Evolutions', 'high_roller', 10],
  ['sv8', '238', 'Pikachu ex Special Illustration Rare #238', 'Special Illustration Rare', 540, 'PRISMATIC EVOLUTIONS', 'Prismatic Evolutions', 'high_roller', 10],
  ['sv6', '214', 'Greninja ex Special Illustration Rare #214', 'Special Illustration Rare', 460, '$100 MOONBREON RESERVE', '$100 Moonbreon Reserve', 'high_roller', 10],
  ['sv4pt5', '232', 'Mew ex SIR (Bubble Mew #232)', 'Special Illustration Rare', 440, 'HIDDEN FATES VAULT', 'Hidden Fates: Shiny Vault', 'high_roller', 10],
  ['sma', 'SV49', 'Shiny Charizard GX #SV49 (PSA 10)', 'Secret Rare', 780, 'HIDDEN FATES VAULT', 'Hidden Fates: Shiny Vault', 'high_roller', 10],
  ['gym1', '14', "Sabrina's Gengar 1st Ed Gym Heroes #14", 'Rare Holo', 760, 'BASE SET 1999', 'Base Set 1999 Classic', 'high_roller', 9],
  ['gym1', '1', "Blaine's Moltres 1st Ed Gym Heroes #1", 'Rare Holo', 620, 'BASE SET 1999', 'Base Set 1999 Classic', 'high_roller', 8],
  ['gym1', '4', "Erika's Dragonair 1st Ed Gym Heroes #4", 'Rare Holo', 540, 'BASE SET 1999', 'Base Set 1999 Classic', 'high_roller', 8],
  ['gym1', '12', "Rocket's Moltres 1st Ed Gym Heroes #12", 'Rare Holo', 510, 'TEAM ROCKET 2000', 'Team Rocket 2000: Dark Legacy', 'high_roller', 8],
  ['gym1', '13', "Rocket's Scyther 1st Ed Gym Heroes #13", 'Rare Holo', 490, 'TEAM ROCKET 2000', 'Team Rocket 2000: Dark Legacy', 'high_roller', 8],
  ['gym2', '14', "Rocket's Mewtwo 1st Ed Gym Challenge #14", 'Rare Holo', 720, 'TEAM ROCKET 2000', 'Team Rocket 2000: Dark Legacy', 'high_roller', 9],
  ['gym2', '15', "Rocket's Zapdos 1st Ed Gym Challenge #15", 'Rare Holo', 560, 'TEAM ROCKET 2000', 'Team Rocket 2000: Dark Legacy', 'high_roller', 8],
  ['gym2', '1', "Blaine's Arcanine 1st Ed Gym Challenge #1", 'Rare Holo', 590, 'BASE SET 1999', 'Base Set 1999 Classic', 'high_roller', 8],
  ['gym2', '4', "Erika's Venusaur 1st Ed Gym Challenge #4", 'Rare Holo', 580, 'BASE SET 1999', 'Base Set 1999 Classic', 'high_roller', 8],
  ['gym2', '5', "Giovanni's Gyarados 1st Ed Gym Challenge #5", 'Rare Holo', 520, 'TEAM ROCKET 2000', 'Team Rocket 2000: Dark Legacy', 'high_roller', 8],
  ['gym2', '13', "Misty's Gyarados 1st Ed Gym Challenge #13", 'Rare Holo', 510, 'BASE SET 1999', 'Base Set 1999 Classic', 'high_roller', 8],
  ['gym2', '16', "Sabrina's Alakazam 1st Ed Gym Challenge #16", 'Rare Holo', 480, 'BASE SET 1999', 'Base Set 1999 Classic', 'high_roller', 8],
  ['base3', '4', 'Dragonite 1st Ed Fossil Holo #4', 'Rare Holo', 680, 'BASE SET 1999', 'Base Set 1999 Classic', 'high_roller', 9],
  ['base3', '5', 'Gengar 1st Ed Fossil Holo #5', 'Rare Holo', 740, 'BASE SET 1999', 'Base Set 1999 Classic', 'high_roller', 9],
  ['base2', '3', 'Flareon 1st Ed Jungle Holo #3', 'Rare Holo', 540, 'BASE SET 1999', 'Base Set 1999 Classic', 'high_roller', 8],
  ['base2', '4', 'Jolteon 1st Ed Jungle Holo #4', 'Rare Holo', 530, 'BASE SET 1999', 'Base Set 1999 Classic', 'high_roller', 8],
  ['base2', '12', 'Vaporeon 1st Ed Jungle Holo #12', 'Rare Holo', 550, 'BASE SET 1999', 'Base Set 1999 Classic', 'high_roller', 8],
  ['base2', '11', 'Snorlax 1st Ed Jungle Holo #11', 'Rare Holo', 620, 'BASE SET 1999', 'Base Set 1999 Classic', 'high_roller', 9],
  ['base5', '3', 'Dark Blastoise 1st Ed Team Rocket #3', 'Rare Holo', 690, 'TEAM ROCKET 2000', 'Team Rocket 2000: Dark Legacy', 'high_roller', 9],
  ['base5', '5', 'Dark Dragonite 1st Ed Team Rocket #5', 'Rare Holo', 640, 'TEAM ROCKET 2000', 'Team Rocket 2000: Dark Legacy', 'high_roller', 9],
  ['base5', '83', 'Dark Raichu 1st Ed Secret Rare #83', 'Secret Rare', 580, 'TEAM ROCKET 2000', 'Team Rocket 2000: Dark Legacy', 'high_roller', 9],
  ['neo4', '4', 'Dark Espeon 1st Ed Neo Destiny #4', 'Rare Holo', 670, 'NEO DESTINY', 'Neo Destiny: Shining Legends', 'high_roller', 9],
  ['neo4', '6', 'Dark Gengar 1st Ed Neo Destiny #6', 'Rare Holo', 690, 'NEO DESTINY', 'Neo Destiny: Shining Legends', 'high_roller', 9],
  ['neo4', '11', 'Dark Tyranitar 1st Ed Neo Destiny #11', 'Rare Holo', 610, 'NEO DESTINY', 'Neo Destiny: Shining Legends', 'high_roller', 8],
  ['neo4', '14', 'Light Dragonite 1st Ed Neo Destiny #14', 'Rare Holo', 660, 'NEO DESTINY', 'Neo Destiny: Shining Legends', 'high_roller', 9],
  ['neo4', '12', 'Light Arcanine 1st Ed Neo Destiny #12', 'Rare Holo', 640, 'NEO DESTINY', 'Neo Destiny: Shining Legends', 'high_roller', 9],
  ['neo3', '14', 'Suicune 1st Ed Neo Revelation #14', 'Rare Holo', 590, 'NEO DESTINY', 'Neo Destiny: Shining Legends', 'high_roller', 8],
  ['neo3', '6', 'Entei 1st Ed Neo Revelation #6', 'Rare Holo', 530, 'NEO DESTINY', 'Neo Destiny: Shining Legends', 'high_roller', 8],
  ['neo3', '13', 'Raikou 1st Ed Neo Revelation #13', 'Rare Holo', 520, 'NEO DESTINY', 'Neo Destiny: Shining Legends', 'high_roller', 8],
  ['neo3', '8', 'Houndoom 1st Ed Neo Revelation #8', 'Rare Holo', 570, 'NEO DESTINY', 'Neo Destiny: Shining Legends', 'high_roller', 8],
  ['neo3', '3', 'Celebi 1st Ed Neo Revelation #3', 'Rare Holo', 480, 'NEO DESTINY', 'Neo Destiny: Shining Legends', 'high_roller', 8],
  ['neo1', '18', 'Typhlosion #18 1st Ed Neo Genesis', 'Rare Holo', 560, 'NEO DESTINY', 'Neo Destiny: Shining Legends', 'high_roller', 8],
  ['neo1', '4', 'Feraligatr #4 1st Ed Neo Genesis', 'Rare Holo', 490, 'NEO DESTINY', 'Neo Destiny: Shining Legends', 'high_roller', 8],
  ['neo1', '5', 'Feraligatr #5 1st Ed Neo Genesis', 'Rare Holo', 470, 'NEO DESTINY', 'Neo Destiny: Shining Legends', 'high_roller', 8],
  ['neo1', '10', 'Meganium #10 1st Ed Neo Genesis', 'Rare Holo', 450, 'NEO DESTINY', 'Neo Destiny: Shining Legends', 'high_roller', 8],
  ['neo1', '12', 'Pichu 1st Ed Neo Genesis Holo #12', 'Rare Holo', 460, 'NEO DESTINY', 'Neo Destiny: Shining Legends', 'high_roller', 8],
  ['neo2', '12', 'Tyranitar 1st Ed Neo Discovery #12', 'Rare Holo', 540, 'NEO DESTINY', 'Neo Destiny: Shining Legends', 'high_roller', 8],
  ['neo2', '4', 'Houndoom 1st Ed Neo Discovery #4', 'Rare Holo', 490, 'NEO DESTINY', 'Neo Destiny: Shining Legends', 'high_roller', 8],
  ['neo2', '10', 'Scizor 1st Ed Neo Discovery #10', 'Rare Holo', 440, 'NEO DESTINY', 'Neo Destiny: Shining Legends', 'high_roller', 8],
  ['ecard1', '4', 'Blastoise Holo Expedition #4', 'Rare Holo', 580, '$100 MOONBREON RESERVE', '$100 Moonbreon Reserve', 'high_roller', 8],
  ['ecard1', '30', 'Venusaur Holo Expedition #30', 'Rare Holo', 510, '$100 MOONBREON RESERVE', '$100 Moonbreon Reserve', 'high_roller', 8],
  ['ecard1', '9', 'Dragonite Holo Expedition #9', 'Rare Holo', 620, '$100 MOONBREON RESERVE', '$100 Moonbreon Reserve', 'high_roller', 8],
  ['ecard1', '13', 'Gengar Holo Expedition #13', 'Rare Holo', 690, '$100 MOONBREON RESERVE', '$100 Moonbreon Reserve', 'high_roller', 8],
  ['ecard1', '19', 'Mew Holo Expedition #19', 'Rare Holo', 720, '$100 MOONBREON RESERVE', '$100 Moonbreon Reserve', 'high_roller', 8],
  ['ecard1', '20', 'Mewtwo Holo Expedition #20', 'Rare Holo', 590, '$100 MOONBREON RESERVE', '$100 Moonbreon Reserve', 'high_roller', 8],
  ['ecard1', '29', 'Tyranitar Holo Expedition #29', 'Rare Holo', 560, '$100 MOONBREON RESERVE', '$100 Moonbreon Reserve', 'high_roller', 8],
  ['ecard1', '28', 'Typhlosion Holo Expedition #28', 'Rare Holo', 480, '$100 MOONBREON RESERVE', '$100 Moonbreon Reserve', 'high_roller', 8],
  ['ecard1', '12', 'Feraligatr Holo Expedition #12', 'Rare Holo', 450, '$100 MOONBREON RESERVE', '$100 Moonbreon Reserve', 'high_roller', 8],

  // ===========================================================================
  // 4. SIR, ALT ART, SHINY VAULT, TAG TEAM & VINTAGE HITS ($75 – $395)
  // ===========================================================================
  // Prismatic Evolutions (sv8pt5)
  ['sv8pt5', '144', 'Leafeon ex Special Illustration Rare #144', 'Special Illustration Rare', 390, 'PRISMATIC EVOLUTIONS', 'Prismatic Evolutions', 'sir', 9],
  ['sv8pt5', '150', 'Glaceon ex Special Illustration Rare #150', 'Special Illustration Rare', 375, 'PRISMATIC EVOLUTIONS', 'Prismatic Evolutions', 'sir', 9],
  ['sv8pt5', '146', 'Flareon ex Special Illustration Rare #146', 'Special Illustration Rare', 360, 'PRISMATIC EVOLUTIONS', 'Prismatic Evolutions', 'sir', 9],
  ['sv8pt5', '149', 'Vaporeon ex Special Illustration Rare #149', 'Special Illustration Rare', 370, 'PRISMATIC EVOLUTIONS', 'Prismatic Evolutions', 'sir', 9],
  ['sv8pt5', '153', 'Jolteon ex Special Illustration Rare #153', 'Special Illustration Rare', 345, 'PRISMATIC EVOLUTIONS', 'Prismatic Evolutions', 'sir', 9],

  // Surging Sparks (sv8)
  ['sv8', '239', 'Latias ex Special Illustration Rare #239', 'Special Illustration Rare', 265, 'PRISMATIC EVOLUTIONS', 'Prismatic Evolutions', 'sir', 9],
  ['sv8', '237', 'Milotic ex Special Illustration Rare #237', 'Special Illustration Rare', 175, 'PRISMATIC EVOLUTIONS', 'Prismatic Evolutions', 'sir', 8],
  ['sv8', '240', 'Hydreigon ex Special Illustration Rare #240', 'Special Illustration Rare', 145, 'PRISMATIC EVOLUTIONS', 'Prismatic Evolutions', 'sir', 8],
  ['sv8', '246', "Lisia's Appeal Special Illustration Rare #246", 'Special Illustration Rare', 135, 'PRISMATIC EVOLUTIONS', 'Prismatic Evolutions', 'sir', 8],
  ['sv8', '247', 'Pikachu ex Hyper Rare Gold #247', 'Secret Rare', 160, 'PRISMATIC EVOLUTIONS', 'Prismatic Evolutions', 'sir', 8],
  ['sv8', '197', 'Ceruledge Illustration Rare #197', 'Illustration Rare', 85, 'PRISMATIC EVOLUTIONS', 'Prismatic Evolutions', 'sir', 7],
  ['sv8', '203', 'Latios Illustration Rare #203', 'Illustration Rare', 95, 'PRISMATIC EVOLUTIONS', 'Prismatic Evolutions', 'sir', 7],
  ['sv8', '236', 'Alolan Exeggutor ex SIR #236', 'Special Illustration Rare', 90, 'PRISMATIC EVOLUTIONS', 'Prismatic Evolutions', 'sir', 7],

  // Stellar Crown (sv7) & Shrouded Fable (sv6pt5)
  ['sv7', '170', 'Terapagos ex Special Illustration Rare #170', 'Special Illustration Rare', 165, 'PRISMATIC EVOLUTIONS', 'Prismatic Evolutions', 'sir', 8],
  ['sv7', '148', 'Squirtle Illustration Rare #148', 'Illustration Rare', 115, 'SCARLET & VIOLET 151', 'Scarlet & Violet: 151', 'sir', 8],
  ['sv7', '143', 'Bulbasaur Illustration Rare #143', 'Illustration Rare', 105, 'SCARLET & VIOLET 151', 'Scarlet & Violet: 151', 'sir', 8],
  ['sv7', '168', 'Hydrapple ex Special Illustration Rare #168', 'Special Illustration Rare', 85, 'PRISMATIC EVOLUTIONS', 'Prismatic Evolutions', 'sir', 7],
  ['sv7', '172', 'Lacey Special Illustration Rare #172', 'Special Illustration Rare', 90, 'PRISMATIC EVOLUTIONS', 'Prismatic Evolutions', 'sir', 7],
  ['sv6pt5', '90', 'Cassiopeia Special Illustration Rare #90', 'Special Illustration Rare', 110, 'PRISMATIC EVOLUTIONS', 'Prismatic Evolutions', 'sir', 7],
  ['sv6pt5', '93', 'Fezandipiti ex Special Illustration Rare #93', 'Special Illustration Rare', 105, 'PRISMATIC EVOLUTIONS', 'Prismatic Evolutions', 'sir', 7],
  ['sv6pt5', '66', 'Houndoom Illustration Rare #66', 'Illustration Rare', 82, 'PRISMATIC EVOLUTIONS', 'Prismatic Evolutions', 'sir', 7],
  ['sv6pt5', '77', 'Persian Illustration Rare #77', 'Illustration Rare', 88, 'TEAM ROCKET 2000', 'Team Rocket 2000: Dark Legacy', 'sir', 7],

  // Twilight Masquerade (sv6)
  ['sv6', '217', 'Carmine Special Illustration Rare #217', 'Special Illustration Rare', 165, 'PRISMATIC EVOLUTIONS', 'Prismatic Evolutions', 'sir', 8],
  ['sv6', '188', 'Eevee Illustration Rare #188', 'Illustration Rare', 145, 'PRISMATIC EVOLUTIONS', 'Prismatic Evolutions', 'sir', 8],
  ['sv6', '220', 'Perrin Special Illustration Rare #220', 'Special Illustration Rare', 155, 'PRISMATIC EVOLUTIONS', 'Prismatic Evolutions', 'sir', 8],
  ['sv6', '216', 'Bloodmoon Ursaluna ex SIR #216', 'Special Illustration Rare', 120, 'PRISMATIC EVOLUTIONS', 'Prismatic Evolutions', 'sir', 7],
  ['sv6', '211', 'Teal Mask Ogerpon ex SIR #211', 'Special Illustration Rare', 110, 'PRISMATIC EVOLUTIONS', 'Prismatic Evolutions', 'sir', 7],

  // Temporal Forces (sv5)
  ['sv5', '208', 'Raging Bolt ex Special Illustration Rare #208', 'Special Illustration Rare', 195, 'PRISMATIC EVOLUTIONS', 'Prismatic Evolutions', 'sir', 8],
  ['sv5', '205', 'Walking Wake ex Special Illustration Rare #205', 'Special Illustration Rare', 140, 'PRISMATIC EVOLUTIONS', 'Prismatic Evolutions', 'sir', 8],
  ['sv5', '204', 'Gouging Fire ex Special Illustration Rare #204', 'Special Illustration Rare', 130, 'PRISMATIC EVOLUTIONS', 'Prismatic Evolutions', 'sir', 8],
  ['sv5', '206', 'Iron Crown ex Special Illustration Rare #206', 'Special Illustration Rare', 145, 'PRISMATIC EVOLUTIONS', 'Prismatic Evolutions', 'sir', 8],
  ['sv5', '207', 'Iron Leaves ex Special Illustration Rare #207', 'Special Illustration Rare', 125, 'PRISMATIC EVOLUTIONS', 'Prismatic Evolutions', 'sir', 7],
  ['sv5', '177', 'Gastly Illustration Rare #177', 'Illustration Rare', 110, 'LOST ORIGIN', 'Lost Origin: Netherworld', 'sir', 8],
  ['sv5', '212', "Morty's Conviction SIR #212", 'Special Illustration Rare', 115, 'LOST ORIGIN', 'Lost Origin: Netherworld', 'sir', 7],

  // Paldean Fates (sv4pt5) & Paradox Rift (sv4)
  ['sv4pt5', '234', 'Shiny Charizard ex SIR #234', 'Special Illustration Rare', 315, 'HIDDEN FATES VAULT', 'Hidden Fates: Shiny Vault', 'sir', 9],
  ['sv4pt5', '233', 'Shiny Gardevoir ex SIR #233', 'Special Illustration Rare', 165, 'HIDDEN FATES VAULT', 'Hidden Fates: Shiny Vault', 'sir', 8],
  ['sv4pt5', '236', 'Iono Special Illustration Rare #236', 'Special Illustration Rare', 120, 'PALDEA EVOLVED', 'Paldea Evolved: Treasures', 'sir', 7],
  ['sv4pt5', '131', 'Shiny Pikachu #131 Paldean Fates', 'Secret Rare', 95, 'HIDDEN FATES VAULT', 'Hidden Fates: Shiny Vault', 'sir', 8],
  ['sv4', '251', 'Roaring Moon ex Special Illustration Rare #251', 'Special Illustration Rare', 175, 'PALDEA EVOLVED', 'Paldea Evolved: Treasures', 'sir', 8],
  ['sv4', '199', 'Groudon Illustration Rare #199', 'Illustration Rare', 145, 'PALDEA EVOLVED', 'Paldea Evolved: Treasures', 'sir', 8],
  ['sv4', '249', 'Iron Valiant ex Special Illustration Rare #249', 'Special Illustration Rare', 125, 'PALDEA EVOLVED', 'Paldea Evolved: Treasures', 'sir', 7],
  ['sv4', '245', 'Altaria ex Special Illustration Rare #245', 'Special Illustration Rare', 115, 'PALDEA EVOLVED', 'Paldea Evolved: Treasures', 'sir', 7],
  ['sv4', '243', 'Gholdengo ex Special Illustration Rare #243', 'Special Illustration Rare', 105, 'PALDEA EVOLVED', 'Paldea Evolved: Treasures', 'sir', 7],

  // Scarlet & Violet 151 (sv3pt5)
  ['sv3pt5', '199', 'Charizard ex Special Illustration Rare #199', 'Special Illustration Rare', 295, 'SCARLET & VIOLET 151', 'Scarlet & Violet: 151', 'sir', 10],
  ['sv3pt5', '200', 'Blastoise ex Special Illustration Rare #200', 'Special Illustration Rare', 155, 'SCARLET & VIOLET 151', 'Scarlet & Violet: 151', 'sir', 9],
  ['sv3pt5', '198', 'Venusaur ex Special Illustration Rare #198', 'Special Illustration Rare', 145, 'SCARLET & VIOLET 151', 'Scarlet & Violet: 151', 'sir', 9],
  ['sv3pt5', '202', 'Zapdos ex Special Illustration Rare #202', 'Special Illustration Rare', 135, 'SCARLET & VIOLET 151', 'Scarlet & Violet: 151', 'sir', 9],
  ['sv3pt5', '201', 'Alakazam ex Special Illustration Rare #201', 'Special Illustration Rare', 125, 'SCARLET & VIOLET 151', 'Scarlet & Violet: 151', 'sir', 8],
  ['sv3pt5', '203', "Erika's Invitation SIR #203", 'Special Illustration Rare', 95, 'SCARLET & VIOLET 151', 'Scarlet & Violet: 151', 'sir', 7],
  ['sv3pt5', '204', "Giovanni's Charisma SIR #204", 'Special Illustration Rare', 85, 'SCARLET & VIOLET 151', 'Scarlet & Violet: 151', 'sir', 7],
  ['sv3pt5', '168', 'Charmander Illustration Rare #168', 'Illustration Rare', 115, 'SCARLET & VIOLET 151', 'Scarlet & Violet: 151', 'sir', 8],
  ['sv3pt5', '169', 'Charmeleon Illustration Rare #169', 'Illustration Rare', 95, 'SCARLET & VIOLET 151', 'Scarlet & Violet: 151', 'sir', 7],
  ['sv3pt5', '170', 'Squirtle Illustration Rare #170', 'Illustration Rare', 105, 'SCARLET & VIOLET 151', 'Scarlet & Violet: 151', 'sir', 8],
  ['sv3pt5', '171', 'Wartortle Illustration Rare #171', 'Illustration Rare', 88, 'SCARLET & VIOLET 151', 'Scarlet & Violet: 151', 'sir', 7],
  ['sv3pt5', '166', 'Bulbasaur Illustration Rare #166', 'Illustration Rare', 100, 'SCARLET & VIOLET 151', 'Scarlet & Violet: 151', 'sir', 8],
  ['sv3pt5', '167', 'Ivysaur Illustration Rare #167', 'Illustration Rare', 85, 'SCARLET & VIOLET 151', 'Scarlet & Violet: 151', 'sir', 7],
  ['sv3pt5', '173', 'Pikachu Illustration Rare #173', 'Illustration Rare', 110, 'SCARLET & VIOLET 151', 'Scarlet & Violet: 151', 'sir', 8],
  ['sv3pt5', '181', 'Dragonair Illustration Rare #181', 'Illustration Rare', 92, 'SCARLET & VIOLET 151', 'Scarlet & Violet: 151', 'sir', 7],
  ['sv3pt5', '175', 'Psyduck Illustration Rare #175', 'Illustration Rare', 82, 'SCARLET & VIOLET 151', 'Scarlet & Violet: 151', 'sir', 7],
  ['sv3pt5', '176', 'Poliwhirl Illustration Rare #176', 'Illustration Rare', 80, 'SCARLET & VIOLET 151', 'Scarlet & Violet: 151', 'sir', 7],
  ['sv3pt5', '205', 'Mew ex Hyper Rare Gold #205', 'Secret Rare', 98, 'SCARLET & VIOLET 151', 'Scarlet & Violet: 151', 'sir', 7],
  ['sv3pt5', '183', 'Charizard ex Full Art #183', 'Ultra Rare', 115, 'SCARLET & VIOLET 151', 'Scarlet & Violet: 151', 'sir', 7],

  // Obsidian Flames (sv3), Paldea Evolved (sv2), S&V Base (sv1)
  ['sv3', '223', 'Charizard ex Special Illustration Rare #223', 'Special Illustration Rare', 210, 'PALDEA EVOLVED', 'Paldea Evolved: Treasures', 'sir', 9],
  ['sv3', '228', 'Charizard ex Hyper Rare Gold #228', 'Secret Rare', 120, 'PALDEA EVOLVED', 'Paldea Evolved: Treasures', 'sir', 7],
  ['sv3', '199', 'Ninetales Illustration Rare #199', 'Illustration Rare', 85, 'PALDEA EVOLVED', 'Paldea Evolved: Treasures', 'sir', 7],
  ['sv3', '204', 'Cleffa Illustration Rare #204', 'Illustration Rare', 78, 'PALDEA EVOLVED', 'Paldea Evolved: Treasures', 'sir', 7],
  ['sv2', '203', 'Magikarp Illustration Rare #203', 'Illustration Rare', 290, 'PALDEA EVOLVED', 'Paldea Evolved: Treasures', 'sir', 9],
  ['sv2', '269', 'Iono Special Illustration Rare #269', 'Special Illustration Rare', 165, 'PALDEA EVOLVED', 'Paldea Evolved: Treasures', 'sir', 8],
  ['sv2', '222', 'Tyranitar Illustration Rare #222', 'Illustration Rare', 115, 'PALDEA EVOLVED', 'Paldea Evolved: Treasures', 'sir', 8],
  ['sv2', '211', 'Raichu Illustration Rare #211', 'Illustration Rare', 105, 'PALDEA EVOLVED', 'Paldea Evolved: Treasures', 'sir', 8],
  ['sv2', '261', 'Chien-Pao ex Special Illustration Rare #261', 'Special Illustration Rare', 95, 'PALDEA EVOLVED', 'Paldea Evolved: Treasures', 'sir', 7],
  ['sv1', '245', 'Gardevoir ex Special Illustration Rare #245', 'Special Illustration Rare', 120, 'PALDEA EVOLVED', 'Paldea Evolved: Treasures', 'sir', 7],
  ['sv1', '244', 'Miriam Special Illustration Rare #244', 'Special Illustration Rare', 95, 'PALDEA EVOLVED', 'Paldea Evolved: Treasures', 'sir', 7],
  ['sv1', '248', 'Miraidon ex Special Illustration Rare #248', 'Special Illustration Rare', 98, 'PALDEA EVOLVED', 'Paldea Evolved: Treasures', 'sir', 7],
  ['sv1', '247', 'Koraidon ex Special Illustration Rare #247', 'Special Illustration Rare', 92, 'PALDEA EVOLVED', 'Paldea Evolved: Treasures', 'sir', 7],

  // Crown Zenith Galarian Gallery (swsh12pt5gg)
  ['swsh12pt5gg', 'GG69', 'Giratina VSTAR Gold Secret #GG69', 'Secret Rare', 240, 'CROWN ZENITH', 'Crown Zenith: Galarian Gallery', 'sir', 9],
  ['swsh12pt5gg', 'GG70', 'Arceus VSTAR Gold Secret #GG70', 'Secret Rare', 195, 'CROWN ZENITH', 'Crown Zenith: Galarian Gallery', 'sir', 9],
  ['swsh12pt5gg', 'GG67', 'Origin Forme Palkia VSTAR Gold #GG67', 'Secret Rare', 145, 'CROWN ZENITH', 'Crown Zenith: Galarian Gallery', 'sir', 8],
  ['swsh12pt5gg', 'GG68', 'Origin Forme Dialga VSTAR Gold #GG68', 'Secret Rare', 150, 'CROWN ZENITH', 'Crown Zenith: Galarian Gallery', 'sir', 8],
  ['swsh12pt5gg', 'GG44', 'Mewtwo VSTAR Galarian Gallery #GG44', 'Ultra Rare', 175, 'CROWN ZENITH', 'Crown Zenith: Galarian Gallery', 'sir', 9],
  ['swsh12pt5gg', 'GG38', 'Suicune V Galarian Gallery #GG38', 'Ultra Rare', 95, 'CROWN ZENITH', 'Crown Zenith: Galarian Gallery', 'sir', 8],
  ['swsh12pt5gg', 'GG41', 'Raikou V Galarian Gallery #GG41', 'Ultra Rare', 92, 'CROWN ZENITH', 'Crown Zenith: Galarian Gallery', 'sir', 8],
  ['swsh12pt5gg', 'GG36', 'Entei V Galarian Gallery #GG36', 'Ultra Rare', 90, 'CROWN ZENITH', 'Crown Zenith: Galarian Gallery', 'sir', 8],
  ['swsh12pt5gg', 'GG35', 'Leafeon VSTAR Galarian Gallery #GG35', 'Ultra Rare', 110, 'CROWN ZENITH', 'Crown Zenith: Galarian Gallery', 'sir', 8],
  ['swsh12pt5gg', 'GG40', 'Glaceon VSTAR Galarian Gallery #GG40', 'Ultra Rare', 108, 'CROWN ZENITH', 'Crown Zenith: Galarian Gallery', 'sir', 8],
  ['swsh12pt5gg', 'GG50', 'Darkrai VSTAR Galarian Gallery #GG50', 'Ultra Rare', 95, 'CROWN ZENITH', 'Crown Zenith: Galarian Gallery', 'sir', 7],
  ['swsh12pt5gg', 'GG45', 'Deoxys VMAX Galarian Gallery #GG45', 'Ultra Rare', 88, 'CROWN ZENITH', 'Crown Zenith: Galarian Gallery', 'sir', 7],
  ['swsh12pt5gg', 'GG56', 'Hisuian Zoroark VSTAR #GG56', 'Ultra Rare', 86, 'CROWN ZENITH', 'Crown Zenith: Galarian Gallery', 'sir', 7],
  ['swsh12pt5gg', 'GG30', 'Pikachu Secret Rare Crown Zenith #GG30', 'Secret Rare', 82, 'CROWN ZENITH', 'Crown Zenith: Galarian Gallery', 'sir', 7],

  // Sword & Shield Alt Arts (swsh5 – swsh12)
  ['swsh12', '186', 'Lugia V Alt Art #186 Silver Tempest', 'Ultra Rare', 340, 'LOST ORIGIN', 'Lost Origin: Netherworld', 'sir', 9],
  ['swsh12tg', 'TG20', 'Rayquaza VMAX Trainer Gallery #TG20', 'Secret Rare', 125, '$100 MOONBREON RESERVE', '$100 Moonbreon Reserve', 'sir', 8],
  ['swsh11', '180', 'Aerodactyl V Alt Art #180 Lost Origin', 'Ultra Rare', 210, 'LOST ORIGIN', 'Lost Origin: Netherworld', 'sir', 9],
  ['swsh11', '177', 'Rotom V Alt Art #177 Lost Origin', 'Ultra Rare', 95, 'LOST ORIGIN', 'Lost Origin: Netherworld', 'sir', 7],
  ['swsh11tg', 'TG17', 'Pikachu VMAX Trainer Gallery #TG17', 'Secret Rare', 115, 'LOST ORIGIN', 'Lost Origin: Netherworld', 'sir', 8],
  ['swsh11tg', 'TG16', 'Pikachu V Trainer Gallery #TG16', 'Ultra Rare', 88, 'LOST ORIGIN', 'Lost Origin: Netherworld', 'sir', 7],
  ['swsh10', '172', 'Machamp V Alt Art #172 Astral Radiance', 'Ultra Rare', 215, 'LOST ORIGIN', 'Lost Origin: Netherworld', 'sir', 8],
  ['swsh10', '177', 'Origin Forme Dialga V Alt Art #177', 'Ultra Rare', 135, 'CROWN ZENITH', 'Crown Zenith: Galarian Gallery', 'sir', 8],
  ['swsh10', '167', 'Origin Forme Palkia V Alt Art #167', 'Ultra Rare', 130, 'CROWN ZENITH', 'Crown Zenith: Galarian Gallery', 'sir', 8],
  ['swsh10tg', 'TG13', 'Starmie V Misty Trainer Gallery #TG13', 'Ultra Rare', 145, 'CROWN ZENITH', 'Crown Zenith: Galarian Gallery', 'sir', 8],
  ['swsh9', '154', 'Charizard V Alt Art #154 Brilliant Stars', 'Ultra Rare', 310, '$100 MOONBREON RESERVE', '$100 Moonbreon Reserve', 'sir', 9],
  ['swsh9', '166', 'Arceus V Alt Art #166 Brilliant Stars', 'Ultra Rare', 115, 'CROWN ZENITH', 'Crown Zenith: Galarian Gallery', 'sir', 8],
  ['swsh9', '174', 'Charizard VSTAR Rainbow Secret #174', 'Secret Rare', 145, '$100 MOONBREON RESERVE', '$100 Moonbreon Reserve', 'sir', 8],
  ['swsh9tg', 'TG15', 'Umbreon VMAX Trainer Gallery #TG15', 'Secret Rare', 130, '$100 MOONBREON RESERVE', '$100 Moonbreon Reserve', 'sir', 8],
  ['swsh9tg', 'TG22', 'Umbreon V Trainer Gallery #TG22', 'Ultra Rare', 95, '$100 MOONBREON RESERVE', '$100 Moonbreon Reserve', 'sir', 7],
  ['swsh8', '270', 'Espeon VMAX Alt Art #270 Fusion Strike', 'Secret Rare', 360, '$100 MOONBREON RESERVE', '$100 Moonbreon Reserve', 'sir', 9],
  ['swsh8', '269', 'Mew VMAX Alt Art #269 Fusion Strike', 'Secret Rare', 185, '$100 MOONBREON RESERVE', '$100 Moonbreon Reserve', 'sir', 8],
  ['swsh8', '251', 'Mew V Alt Art #251 Fusion Strike', 'Ultra Rare', 120, '$100 MOONBREON RESERVE', '$100 Moonbreon Reserve', 'sir', 8],
  ['swsh8', '245', 'Celebi V Alt Art #245 Fusion Strike', 'Ultra Rare', 110, '$100 MOONBREON RESERVE', '$100 Moonbreon Reserve', 'sir', 8],
  ['swsh7', '212', 'Sylveon VMAX Alt Art #212 Evolving Skies', 'Secret Rare', 345, '$100 MOONBREON RESERVE', '$100 Moonbreon Reserve', 'sir', 9],
  ['swsh7', '209', 'Glaceon VMAX Alt Art #209 Evolving Skies', 'Secret Rare', 325, '$100 MOONBREON RESERVE', '$100 Moonbreon Reserve', 'sir', 9],
  ['swsh7', '205', 'Leafeon VMAX Alt Art #205 Evolving Skies', 'Secret Rare', 335, '$100 MOONBREON RESERVE', '$100 Moonbreon Reserve', 'sir', 9],
  ['swsh7', '194', 'Rayquaza V Alt Art #194 Evolving Skies', 'Ultra Rare', 245, '$100 MOONBREON RESERVE', '$100 Moonbreon Reserve', 'sir', 9],
  ['swsh7', '192', 'Dragonite V Alt Art #192 Evolving Skies', 'Ultra Rare', 290, '$100 MOONBREON RESERVE', '$100 Moonbreon Reserve', 'sir', 9],
  ['swsh7', '189', 'Umbreon V Alt Art #189 Evolving Skies', 'Ultra Rare', 275, '$100 MOONBREON RESERVE', '$100 Moonbreon Reserve', 'sir', 9],
  ['swsh7', '180', 'Espeon V Alt Art #180 Evolving Skies', 'Ultra Rare', 195, '$100 MOONBREON RESERVE', '$100 Moonbreon Reserve', 'sir', 8],
  ['swsh7', '184', 'Sylveon V Alt Art #184 Evolving Skies', 'Ultra Rare', 190, '$100 MOONBREON RESERVE', '$100 Moonbreon Reserve', 'sir', 8],
  ['swsh7', '175', 'Glaceon V Alt Art #175 Evolving Skies', 'Ultra Rare', 180, '$100 MOONBREON RESERVE', '$100 Moonbreon Reserve', 'sir', 8],
  ['swsh7', '167', 'Leafeon V Alt Art #167 Evolving Skies', 'Ultra Rare', 185, '$100 MOONBREON RESERVE', '$100 Moonbreon Reserve', 'sir', 8],
  ['swsh6', '201', 'Blaziken VMAX Alt Art #201 Chilling Reign', 'Secret Rare', 395, '$100 MOONBREON RESERVE', '$100 Moonbreon Reserve', 'sir', 9],
  ['swsh6', '177', 'Galarian Moltres V Alt Art #177', 'Ultra Rare', 245, '$100 MOONBREON RESERVE', '$100 Moonbreon Reserve', 'sir', 8],
  ['swsh6', '174', 'Galarian Zapdos V Alt Art #174', 'Ultra Rare', 135, '$100 MOONBREON RESERVE', '$100 Moonbreon Reserve', 'sir', 8],
  ['swsh6', '170', 'Galarian Articuno V Alt Art #170', 'Ultra Rare', 125, '$100 MOONBREON RESERVE', '$100 Moonbreon Reserve', 'sir', 8],
  ['swsh6', '203', 'Snorlax Gold Secret #203 Chilling Reign', 'Secret Rare', 155, '$100 MOONBREON RESERVE', '$100 Moonbreon Reserve', 'sir', 8],
  ['swsh5', '155', 'Tyranitar V Alt Art #155 Battle Styles', 'Ultra Rare', 240, '$100 MOONBREON RESERVE', '$100 Moonbreon Reserve', 'sir', 8],
  ['swsh5', '146', 'Empoleon V Alt Art #146 Battle Styles', 'Ultra Rare', 110, '$100 MOONBREON RESERVE', '$100 Moonbreon Reserve', 'sir', 7],
  ['swsh45sv', 'SV107', 'Shiny Charizard VMAX #SV107 Shining Fates', 'Secret Rare', 240, 'HIDDEN FATES VAULT', 'Hidden Fates: Shiny Vault', 'sir', 9],

  // Hidden Fates Shiny Vault (sma) & Sun & Moon Tag Teams (sm9 – sm12)
  ['sma', 'SV69', 'Shiny Umbreon GX #SV69 Hidden Fates', 'Secret Rare', 285, 'HIDDEN FATES VAULT', 'Hidden Fates: Shiny Vault', 'sir', 9],
  ['sma', 'SV60', 'Shiny Espeon GX #SV60 Hidden Fates', 'Secret Rare', 165, 'HIDDEN FATES VAULT', 'Hidden Fates: Shiny Vault', 'sir', 8],
  ['sma', 'SV76', 'Shiny Sylveon GX #SV76 Hidden Fates', 'Secret Rare', 190, 'HIDDEN FATES VAULT', 'Hidden Fates: Shiny Vault', 'sir', 8],
  ['sma', 'SV59', 'Shiny Mewtwo GX #SV59 Hidden Fates', 'Secret Rare', 145, 'HIDDEN FATES VAULT', 'Hidden Fates: Shiny Vault', 'sir', 8],
  ['sma', 'SV82', 'Cynthia Full Art #SV82 Hidden Fates', 'Ultra Rare', 195, 'HIDDEN FATES VAULT', 'Hidden Fates: Shiny Vault', 'sir', 8],
  ['sma', 'SV46', 'Shiny Leafeon GX #SV46 Hidden Fates', 'Secret Rare', 125, 'HIDDEN FATES VAULT', 'Hidden Fates: Shiny Vault', 'sir', 7],
  ['sma', 'SV55', 'Shiny Glaceon GX #SV55 Hidden Fates', 'Secret Rare', 120, 'HIDDEN FATES VAULT', 'Hidden Fates: Shiny Vault', 'sir', 7],
  ['sma', 'SV70', 'Shiny Darkrai GX #SV70 Hidden Fates', 'Secret Rare', 115, 'HIDDEN FATES VAULT', 'Hidden Fates: Shiny Vault', 'sir', 7],
  ['sma', 'SV75', 'Shiny Gardevoir GX #SV75 Hidden Fates', 'Secret Rare', 125, 'HIDDEN FATES VAULT', 'Hidden Fates: Shiny Vault', 'sir', 7],
  ['sm12', '221', 'Arceus & Dialga & Palkia GX Alt Art #221', 'Ultra Rare', 360, 'HIDDEN FATES VAULT', 'Hidden Fates: Shiny Vault', 'sir', 9],
  ['sm12', '215', 'Blastoise & Piplup GX Alt Art #215', 'Ultra Rare', 275, 'HIDDEN FATES VAULT', 'Hidden Fates: Shiny Vault', 'sir', 8],
  ['sm12', '216', 'Solgaleo & Lunala GX Alt Art #216', 'Ultra Rare', 295, 'HIDDEN FATES VAULT', 'Hidden Fates: Shiny Vault', 'sir', 8],
  ['sm12', '236', 'Rosa Full Art #236 Cosmic Eclipse', 'Ultra Rare', 310, 'HIDDEN FATES VAULT', 'Hidden Fates: Shiny Vault', 'sir', 8],
  ['sm12', '241', 'Pikachu Character Secret #241 Cosmic Eclipse', 'Secret Rare', 145, 'HIDDEN FATES VAULT', 'Hidden Fates: Shiny Vault', 'sir', 8],
  ['sm11', '222', 'Mewtwo & Mew GX Alt Promo Style #222', 'Ultra Rare', 240, 'HIDDEN FATES VAULT', 'Hidden Fates: Shiny Vault', 'sir', 8],
  ['sm11', '215', 'Rowlet & Alolan Exeggutor GX Alt Art #215', 'Ultra Rare', 175, 'HIDDEN FATES VAULT', 'Hidden Fates: Shiny Vault', 'sir', 7],
  ['sm10', '217', 'Reshiram & Charizard GX Rainbow #217', 'Secret Rare', 330, 'HIDDEN FATES VAULT', 'Hidden Fates: Shiny Vault', 'sir', 9],
  ['sm10', '194', 'Reshiram & Charizard GX Full Art #194', 'Ultra Rare', 180, 'HIDDEN FATES VAULT', 'Hidden Fates: Shiny Vault', 'sir', 8],
  ['sm9', '162', 'Pikachu & Zekrom GX Full Art #162', 'Ultra Rare', 165, 'HIDDEN FATES VAULT', 'Hidden Fates: Shiny Vault', 'sir', 8],
  ['sm9', '161', 'Celebi & Venusaur GX Alt Art #161', 'Ultra Rare', 155, 'HIDDEN FATES VAULT', 'Hidden Fates: Shiny Vault', 'sir', 7],

  // Classic Unlimited WOTC Holos (Base, Jungle, Fossil, Team Rocket, Gym, Neo)
  ['base1', '4', 'Charizard Unlimited Base Set Holo #4', 'Rare Holo', 385, 'BASE SET 1999', 'Base Set 1999 Classic', 'sir', 9],
  ['base1', '2', 'Blastoise Unlimited Base Set Holo #2', 'Rare Holo', 245, 'BASE SET 1999', 'Base Set 1999 Classic', 'sir', 8],
  ['base1', '15', 'Venusaur Unlimited Base Set Holo #15', 'Rare Holo', 215, 'BASE SET 1999', 'Base Set 1999 Classic', 'sir', 8],
  ['base1', '10', 'Mewtwo Base Set 1999 Holo #10', 'Rare Holo', 165, 'BASE SET 1999', 'Base Set 1999 Classic', 'sir', 7],
  ['base1', '1', 'Alakazam Base Set 1999 Holo #1', 'Rare Holo', 155, 'BASE SET 1999', 'Base Set 1999 Classic', 'sir', 7],
  ['base1', '6', 'Gyarados Base Set 1999 Holo #6', 'Rare Holo', 145, 'BASE SET 1999', 'Base Set 1999 Classic', 'sir', 7],
  ['base1', '16', 'Zapdos Base Set 1999 Holo #16', 'Rare Holo', 140, 'BASE SET 1999', 'Base Set 1999 Classic', 'sir', 7],
  ['base1', '14', 'Raichu Base Set 1999 Holo #14', 'Rare Holo', 135, 'BASE SET 1999', 'Base Set 1999 Classic', 'sir', 7],
  ['base1', '3', 'Chansey Base Set 1999 Holo #3', 'Rare Holo', 130, 'BASE SET 1999', 'Base Set 1999 Classic', 'sir', 7],
  ['base1', '5', 'Clefairy Base Set 1999 Holo #5', 'Rare Holo', 115, 'BASE SET 1999', 'Base Set 1999 Classic', 'sir', 6],
  ['base1', '12', 'Ninetales Base Set 1999 Holo #12', 'Rare Holo', 120, 'BASE SET 1999', 'Base Set 1999 Classic', 'sir', 6],
  ['base1', '11', 'Nidoking Base Set 1999 Holo #11', 'Rare Holo', 125, 'BASE SET 1999', 'Base Set 1999 Classic', 'sir', 6],
  ['base1', '13', 'Poliwrath Base Set 1999 Holo #13', 'Rare Holo', 110, 'BASE SET 1999', 'Base Set 1999 Classic', 'sir', 6],
  ['base1', '7', 'Hitmonchan Base Set 1999 Holo #7', 'Rare Holo', 105, 'BASE SET 1999', 'Base Set 1999 Classic', 'sir', 6],
  ['base1', '9', 'Magneton Base Set 1999 Holo #9', 'Rare Holo', 98, 'BASE SET 1999', 'Base Set 1999 Classic', 'sir', 6],
  ['base1', '58', 'Red Cheeks Pikachu Shadowless #58', 'Common', 175, 'BASE SET 1999', 'Base Set 1999 Classic', 'sir', 7],
  ['base2', '10', 'Scyther Jungle 1999 Holo #10', 'Rare Holo', 145, 'BASE SET 1999', 'Base Set 1999 Classic', 'sir', 7],
  ['base2', '8', 'Pidgeot Jungle 1999 Holo #8', 'Rare Holo', 125, 'BASE SET 1999', 'Base Set 1999 Classic', 'sir', 6],
  ['base2', '1', 'Clefable Jungle 1999 Holo #1', 'Rare Holo', 115, 'BASE SET 1999', 'Base Set 1999 Classic', 'sir', 6],
  ['base2', '5', 'Kangaskhan Jungle 1999 Holo #5', 'Rare Holo', 110, 'BASE SET 1999', 'Base Set 1999 Classic', 'sir', 6],
  ['base2', '6', 'Mr. Mime Jungle 1999 Holo #6', 'Rare Holo', 108, 'BASE SET 1999', 'Base Set 1999 Classic', 'sir', 6],
  ['base2', '7', 'Nidoqueen Jungle 1999 Holo #7', 'Rare Holo', 112, 'BASE SET 1999', 'Base Set 1999 Classic', 'sir', 6],
  ['base2', '9', 'Pinsir Jungle 1999 Holo #9', 'Rare Holo', 95, 'BASE SET 1999', 'Base Set 1999 Classic', 'sir', 6],
  ['base2', '13', 'Venomoth Jungle 1999 Holo #13', 'Rare Holo', 92, 'BASE SET 1999', 'Base Set 1999 Classic', 'sir', 6],
  ['base2', '14', 'Victreebel Jungle 1999 Holo #14', 'Rare Holo', 98, 'BASE SET 1999', 'Base Set 1999 Classic', 'sir', 6],
  ['base2', '15', 'Vileplume Jungle 1999 Holo #15', 'Rare Holo', 102, 'BASE SET 1999', 'Base Set 1999 Classic', 'sir', 6],
  ['base2', '16', 'Wigglytuff Jungle 1999 Holo #16', 'Rare Holo', 105, 'BASE SET 1999', 'Base Set 1999 Classic', 'sir', 6],
  ['base2', '2', 'Electrode Jungle 1999 Holo #2', 'Rare Holo', 90, 'BASE SET 1999', 'Base Set 1999 Classic', 'sir', 6],
  ['base3', '2', 'Articuno Fossil 1999 Holo #2', 'Rare Holo', 175, 'BASE SET 1999', 'Base Set 1999 Classic', 'sir', 7],
  ['base3', '12', 'Moltres Fossil 1999 Holo #12', 'Rare Holo', 170, 'BASE SET 1999', 'Base Set 1999 Classic', 'sir', 7],
  ['base3', '15', 'Zapdos Fossil 1999 Holo #15', 'Rare Holo', 165, 'BASE SET 1999', 'Base Set 1999 Classic', 'sir', 7],
  ['base3', '1', 'Aerodactyl 1st Ed Prerelease Holo #1', 'Rare Holo', 185, 'BASE SET 1999', 'Base Set 1999 Classic', 'sir', 7],
  ['base3', '3', 'Ditto Fossil 1999 Holo #3', 'Rare Holo', 125, 'BASE SET 1999', 'Base Set 1999 Classic', 'sir', 6],
  ['base3', '6', 'Haunter Fossil 1999 Holo #6', 'Rare Holo', 130, 'BASE SET 1999', 'Base Set 1999 Classic', 'sir', 6],
  ['base3', '7', 'Hitmonlee Fossil 1999 Holo #7', 'Rare Holo', 110, 'BASE SET 1999', 'Base Set 1999 Classic', 'sir', 6],
  ['base3', '8', 'Hypno Fossil 1999 Holo #8', 'Rare Holo', 105, 'BASE SET 1999', 'Base Set 1999 Classic', 'sir', 6],
  ['base3', '9', 'Kabutops Fossil 1999 Holo #9', 'Rare Holo', 135, 'BASE SET 1999', 'Base Set 1999 Classic', 'sir', 6],
  ['base3', '10', 'Lapras Fossil 1999 Holo #10', 'Rare Holo', 140, 'BASE SET 1999', 'Base Set 1999 Classic', 'sir', 7],
  ['base3', '11', 'Magneton Fossil 1999 Holo #11', 'Rare Holo', 95, 'BASE SET 1999', 'Base Set 1999 Classic', 'sir', 6],
  ['base3', '13', 'Muk Fossil 1999 Holo #13', 'Rare Holo', 92, 'BASE SET 1999', 'Base Set 1999 Classic', 'sir', 6],
  ['base3', '14', 'Raichu Fossil 1999 Holo #14', 'Rare Holo', 138, 'BASE SET 1999', 'Base Set 1999 Classic', 'sir', 6],
  ['base5', '4', 'Dark Charizard Holo #4 Team Rocket', 'Rare Holo', 340, 'TEAM ROCKET 2000', 'Team Rocket 2000: Dark Legacy', 'sir', 9],
  ['base5', '1', 'Dark Alakazam Holo #1 Team Rocket', 'Rare Holo', 155, 'TEAM ROCKET 2000', 'Team Rocket 2000: Dark Legacy', 'sir', 7],
  ['base5', '2', 'Dark Arbok Holo #2 Team Rocket', 'Rare Holo', 95, 'TEAM ROCKET 2000', 'Team Rocket 2000: Dark Legacy', 'sir', 6],
  ['base5', '6', 'Dark Dugtrio Holo #6 Team Rocket', 'Rare Holo', 105, 'TEAM ROCKET 2000', 'Team Rocket 2000: Dark Legacy', 'sir', 6],
  ['base5', '7', 'Dark Golbat Holo #7 Team Rocket', 'Rare Holo', 100, 'TEAM ROCKET 2000', 'Team Rocket 2000: Dark Legacy', 'sir', 6],
  ['base5', '8', 'Dark Gyarados Holo #8 Team Rocket', 'Rare Holo', 165, 'TEAM ROCKET 2000', 'Team Rocket 2000: Dark Legacy', 'sir', 7],
  ['base5', '9', 'Dark Hypno Holo #9 Team Rocket', 'Rare Holo', 110, 'TEAM ROCKET 2000', 'Team Rocket 2000: Dark Legacy', 'sir', 6],
  ['base5', '10', 'Dark Machamp Holo #10 Team Rocket', 'Rare Holo', 135, 'TEAM ROCKET 2000', 'Team Rocket 2000: Dark Legacy', 'sir', 7],
  ['base5', '11', 'Dark Magneton Holo #11 Team Rocket', 'Rare Holo', 115, 'TEAM ROCKET 2000', 'Team Rocket 2000: Dark Legacy', 'sir', 6],
  ['base5', '12', 'Dark Slowbro Holo #12 Team Rocket', 'Rare Holo', 120, 'TEAM ROCKET 2000', 'Team Rocket 2000: Dark Legacy', 'sir', 6],
  ['base5', '13', 'Dark Vileplume Holo #13 Team Rocket', 'Rare Holo', 108, 'TEAM ROCKET 2000', 'Team Rocket 2000: Dark Legacy', 'sir', 6],
  ['base5', '14', 'Dark Weezing Holo #14 Team Rocket', 'Rare Holo', 95, 'TEAM ROCKET 2000', 'Team Rocket 2000: Dark Legacy', 'sir', 6],
  ['gym1', '2', "Brock's Rhydon Gym Heroes Holo #2", 'Rare Holo', 130, 'BASE SET 1999', 'Base Set 1999 Classic', 'sir', 6],
  ['gym1', '3', "Erika's Clefable Gym Heroes Holo #3", 'Rare Holo', 125, 'BASE SET 1999', 'Base Set 1999 Classic', 'sir', 6],
  ['gym1', '5', "Erika's Vileplume Gym Heroes Holo #5", 'Rare Holo', 115, 'BASE SET 1999', 'Base Set 1999 Classic', 'sir', 6],
  ['gym1', '6', "Lt. Surge's Electabuzz Holo #6", 'Rare Holo', 135, 'BASE SET 1999', 'Base Set 1999 Classic', 'sir', 6],
  ['gym1', '7', "Lt. Surge's Fearow Gym Heroes Holo #7", 'Rare Holo', 110, 'BASE SET 1999', 'Base Set 1999 Classic', 'sir', 6],
  ['gym1', '8', "Lt. Surge's Magneton Holo #8", 'Rare Holo', 105, 'BASE SET 1999', 'Base Set 1999 Classic', 'sir', 6],
  ['gym1', '9', "Misty's Seadra Prerelease Holo #9", 'Rare Holo', 120, 'BASE SET 1999', 'Base Set 1999 Classic', 'sir', 6],
  ['gym1', '10', "Misty's Tentacruel Gym Heroes Holo #10", 'Rare Holo', 118, 'BASE SET 1999', 'Base Set 1999 Classic', 'sir', 6],
  ['gym1', '11', "Rocket's Hitmonchan Gym Heroes Holo #11", 'Rare Holo', 160, 'TEAM ROCKET 2000', 'Team Rocket 2000: Dark Legacy', 'sir', 7],
  ['gym2', '3', "Brock's Ninetales Gym Challenge Holo #3", 'Rare Holo', 165, 'BASE SET 1999', 'Base Set 1999 Classic', 'sir', 7],
  ['gym2', '6', "Giovanni's Machamp Gym Challenge Holo #6", 'Rare Holo', 155, 'TEAM ROCKET 2000', 'Team Rocket 2000: Dark Legacy', 'sir', 7],
  ['gym2', '7', "Giovanni's Nidoking Gym Challenge Holo #7", 'Rare Holo', 170, 'TEAM ROCKET 2000', 'Team Rocket 2000: Dark Legacy', 'sir', 7],
  ['gym2', '8', "Giovanni's Persian Gym Challenge Holo #8", 'Rare Holo', 140, 'TEAM ROCKET 2000', 'Team Rocket 2000: Dark Legacy', 'sir', 6],
  ['gym2', '9', "Koga's Beedrill Gym Challenge Holo #9", 'Rare Holo', 120, 'BASE SET 1999', 'Base Set 1999 Classic', 'sir', 6],
  ['gym2', '10', "Koga's Ditto Gym Challenge Holo #10", 'Rare Holo', 135, 'BASE SET 1999', 'Base Set 1999 Classic', 'sir', 6],
  ['gym2', '11', "Lt. Surge's Raichu Gym Challenge Holo #11", 'Rare Holo', 165, 'BASE SET 1999', 'Base Set 1999 Classic', 'sir', 7],
  ['gym2', '12', "Misty's Golduck Gym Challenge Holo #12", 'Rare Holo', 145, 'BASE SET 1999', 'Base Set 1999 Classic', 'sir', 6],

  // Neo Genesis, Discovery, Revelation, Destiny Holos & Wizards Promos
  ['neo1', '1', 'Ampharos Neo Genesis Holo #1', 'Rare Holo', 135, 'NEO DESTINY', 'Neo Destiny: Shining Legends', 'sir', 6],
  ['neo1', '2', 'Azumarill Neo Genesis Holo #2', 'Rare Holo', 110, 'NEO DESTINY', 'Neo Destiny: Shining Legends', 'sir', 6],
  ['neo1', '3', 'Bellossom Neo Genesis Holo #3', 'Rare Holo', 105, 'NEO DESTINY', 'Neo Destiny: Shining Legends', 'sir', 6],
  ['neo1', '6', 'Heracross Neo Genesis Holo #6', 'Rare Holo', 140, 'NEO DESTINY', 'Neo Destiny: Shining Legends', 'sir', 6],
  ['neo1', '7', 'Jumpluff Neo Genesis Holo #7', 'Rare Holo', 95, 'NEO DESTINY', 'Neo Destiny: Shining Legends', 'sir', 6],
  ['neo1', '8', 'Kingdra Neo Genesis Holo #8', 'Rare Holo', 120, 'NEO DESTINY', 'Neo Destiny: Shining Legends', 'sir', 6],
  ['neo1', '11', 'Meganium #11 Neo Genesis Holo', 'Rare Holo', 160, 'NEO DESTINY', 'Neo Destiny: Shining Legends', 'sir', 7],
  ['neo1', '13', 'Skarmory Neo Genesis Holo #13', 'Rare Holo', 125, 'NEO DESTINY', 'Neo Destiny: Shining Legends', 'sir', 6],
  ['neo1', '14', 'Slowking Neo Genesis Holo #14', 'Rare Holo', 155, 'NEO DESTINY', 'Neo Destiny: Shining Legends', 'sir', 7],
  ['neo1', '15', 'Steelix Neo Genesis Holo #15', 'Rare Holo', 145, 'NEO DESTINY', 'Neo Destiny: Shining Legends', 'sir', 6],
  ['neo1', '16', 'Togetic Neo Genesis Holo #16', 'Rare Holo', 150, 'NEO DESTINY', 'Neo Destiny: Shining Legends', 'sir', 7],
  ['neo2', '2', 'Forretress Neo Discovery Holo #2', 'Rare Holo', 95, 'NEO DESTINY', 'Neo Destiny: Shining Legends', 'sir', 5],
  ['neo2', '3', 'Hitmontop Neo Discovery Holo #3', 'Rare Holo', 100, 'NEO DESTINY', 'Neo Destiny: Shining Legends', 'sir', 5],
  ['neo2', '5', 'Houndour Neo Discovery Holo #5', 'Rare Holo', 135, 'NEO DESTINY', 'Neo Destiny: Shining Legends', 'sir', 6],
  ['neo2', '6', 'Kabutops Neo Discovery Holo #6', 'Rare Holo', 140, 'NEO DESTINY', 'Neo Destiny: Shining Legends', 'sir', 6],
  ['neo2', '8', 'Politoed Neo Discovery Holo #8', 'Rare Holo', 145, 'NEO DESTINY', 'Neo Destiny: Shining Legends', 'sir', 6],
  ['neo2', '9', 'Poliwrath Neo Discovery Holo #9', 'Rare Holo', 120, 'NEO DESTINY', 'Neo Destiny: Shining Legends', 'sir', 6],
  ['neo2', '11', 'Smeargle Neo Discovery Holo #11', 'Rare Holo', 115, 'NEO DESTINY', 'Neo Destiny: Shining Legends', 'sir', 6],
  ['neo2', '15', 'Ursaring Neo Discovery Holo #15', 'Rare Holo', 110, 'NEO DESTINY', 'Neo Destiny: Shining Legends', 'sir', 6],
  ['neo2', '16', 'Wobbuffet Neo Discovery Holo #16', 'Rare Holo', 112, 'NEO DESTINY', 'Neo Destiny: Shining Legends', 'sir', 6],
  ['neo3', '1', 'Ampharos Neo Revelation Holo #1', 'Rare Holo', 140, 'NEO DESTINY', 'Neo Destiny: Shining Legends', 'sir', 6],
  ['neo3', '2', 'Blissey Neo Revelation Holo #2', 'Rare Holo', 135, 'NEO DESTINY', 'Neo Destiny: Shining Legends', 'sir', 6],
  ['neo3', '4', 'Crobat Neo Revelation Holo #4', 'Rare Holo', 130, 'NEO DESTINY', 'Neo Destiny: Shining Legends', 'sir', 6],
  ['neo3', '5', 'Delibird Neo Revelation Holo #5', 'Rare Holo', 115, 'NEO DESTINY', 'Neo Destiny: Shining Legends', 'sir', 6],
  ['neo3', '11', 'Misdreavus Neo Revelation Holo #11', 'Rare Holo', 125, 'NEO DESTINY', 'Neo Destiny: Shining Legends', 'sir', 6],
  ['neo3', '12', 'Porygon2 Neo Revelation Holo #12', 'Rare Holo', 120, 'NEO DESTINY', 'Neo Destiny: Shining Legends', 'sir', 6],
  ['neo4', '1', 'Dark Ampharos Neo Destiny Holo #1', 'Rare Holo', 175, 'NEO DESTINY', 'Neo Destiny: Shining Legends', 'sir', 7],
  ['neo4', '2', 'Dark Crobat Neo Destiny Holo #2', 'Rare Holo', 155, 'NEO DESTINY', 'Neo Destiny: Shining Legends', 'sir', 6],
  ['neo4', '3', 'Dark Donphan Neo Destiny Holo #3', 'Rare Holo', 140, 'NEO DESTINY', 'Neo Destiny: Shining Legends', 'sir', 6],
  ['neo4', '5', 'Dark Feraligatr Neo Destiny Holo #5', 'Rare Holo', 210, 'NEO DESTINY', 'Neo Destiny: Shining Legends', 'sir', 7],
  ['neo4', '7', 'Dark Houndoom Neo Destiny Holo #7', 'Rare Holo', 225, 'NEO DESTINY', 'Neo Destiny: Shining Legends', 'sir', 7],
  ['neo4', '8', 'Dark Porygon2 Neo Destiny Holo #8', 'Rare Holo', 145, 'NEO DESTINY', 'Neo Destiny: Shining Legends', 'sir', 6],
  ['neo4', '9', 'Dark Scizor Neo Destiny Holo #9', 'Rare Holo', 215, 'NEO DESTINY', 'Neo Destiny: Shining Legends', 'sir', 7],
  ['neo4', '10', 'Dark Typhlosion Neo Destiny Holo #10', 'Rare Holo', 235, 'NEO DESTINY', 'Neo Destiny: Shining Legends', 'sir', 7],
  ['neo4', '13', 'Light Azumarill Neo Destiny Holo #13', 'Rare Holo', 120, 'NEO DESTINY', 'Neo Destiny: Shining Legends', 'sir', 6],
  ['neo4', '15', 'Light Togetic Neo Destiny Holo #15', 'Rare Holo', 195, 'NEO DESTINY', 'Neo Destiny: Shining Legends', 'sir', 7],
  ['basep', '9', 'Ancient Style Mew Holo Promo #9', 'Rare Holo', 185, 'BASE SET 1999', 'Base Set 1999 Classic', 'sir', 7],
  ['basep', '14', 'Mewtwo Wizards Black Star Promo #14', 'Rare Holo', 110, 'BASE SET 1999', 'Base Set 1999 Classic', 'sir', 6],
  ['basep', '34', 'Entei Reverse Holo Movie Promo #34', 'Rare Holo', 105, 'NEO DESTINY', 'Neo Destiny: Shining Legends', 'sir', 6],
  ['basep', '49', 'Snorlax Pokémon League Promo #49', 'Rare Holo', 195, 'BASE SET 1999', 'Base Set 1999 Classic', 'sir', 7],
  ['basep', '50', 'Celebi Movie Black Star Promo #50', 'Rare Holo', 115, 'NEO DESTINY', 'Neo Destiny: Shining Legends', 'sir', 6],
  ['basep', '52', 'Ho-Oh Pokémon Center Promo #52', 'Rare Holo', 165, 'NEO DESTINY', 'Neo Destiny: Shining Legends', 'sir', 7],
  ['basep', '53', 'Suicune Pokémon 4Ever Promo #53', 'Rare Holo', 140, 'NEO DESTINY', 'Neo Destiny: Shining Legends', 'sir', 6],
];

export const LIVE_PULL_STREAM_POOL: LivePullTemplate[] = COMPACT_LIVE_CATALOG.map(
  ([setId, num, cardName, rarity, marketPriceUsd, setCode, packName, tier, weight], idx) => ({
    cardId: `live-cat-${setId}-${num}-${idx}`,
    cardName,
    cardImage: `https://images.pokemontcg.io/${setId}/${num}.png`,
    rarity,
    coinValue: Math.round(marketPriceUsd * 1000),
    marketPriceUsd,
    setCode,
    packName,
    tier,
    weight,
  })
);

export const LIVE_TRAINER_HANDLES: string[] = [
  'SOL_WHALE', 'VaultLord_SOL', 'KantoKing88', 'PhantomRipper', 'ZardHunter99',
  'MoonbreonMax', 'ApexCollector', 'Cynthia_Vault', 'JupWhale_SOL', 'BGS_BlackLabel',
  'SolanaSovereign', 'LugiaPrime', 'RayquazaX', 'SlabKing_PSA10', 'Shadowless99',
  'UmbreonVIP', 'GrailChaser', 'CoroCoroKing', 'TrophyHunter', 'SolFlipper',
  'RareCandyVIP', 'GoldStarGod', 'ObsidianRip', 'MewtwoApex', 'TrainerRed_10',
  'ShiningAce', 'VaultBreaker', 'MintyFresh10', 'HoloSniper', 'DeoxysDrop',
  'NeonGengar', 'Wizards1999', 'DripVault_SOL', 'KantoWhale', 'PikachuAlpha',
  'CharizardCEO', 'EmeraldRipper', 'Sovereign999', 'Moonshot_Max', 'SlabShark',
  'SkyridgeGrail', 'NeoDestiny10', 'BaseSetBoss', 'SolflareKing', 'PokeyWhale',
  'GiratinaLost', 'SunbreonSOL', 'BubbleMew99', 'CrystalLugia', 'DeltaZard',
  'HoOh_1stEd', 'FossilGengar', 'JungleSnorlax', 'RocketMewtwo', 'BlaineZard',
  'SabrinaHex', 'ErikaKanto', 'GiovanniBoss', 'MistySeadra', 'SurgeRaichu',
  'PrismaticVIP', 'SurgingPika', 'GreninjaSIR', 'RagingBoltX', 'RoaringMoon7',
  'Magikarp203', 'IonoCollector', 'GalarianGold', 'ArceusCrown', 'FusionGengar',
  'BlazikenAlt', 'LovebirdsGX', 'TagTeamVault', 'ShinyVault49', 'TorchicStar',
  'MudkipStar10', 'TreeckoStar', 'LatiasGold', 'LatiosGold', 'HolonPika',
  'AquapolisKing', 'ExpeditionMew', 'PowerKeepers', 'LegendMaker', 'CrystalHoOh',
  'SolanaSlab10', 'MintCondition', 'GemMintClub', 'BlackLabel99', 'PopOneHunter',
  'TokyoTrophy', 'AkihabaraTCG', 'ShibuyaRips', 'PalletTownOG', 'CeruleanWave',
  'VermilionVolt', 'CeladonLeaf', 'LavenderGhost', 'SaffronPsych', 'CinnabarFire',
  'ViridianGym', 'IndigoLeague', 'JohtoGold', 'HoennEmerald', 'SinnohPlatinum',
  'UnovaBlack', 'KalosPrism', 'AlolaSun', 'GalarCrown', 'PaldeaTreasure',
  'ZeroAreaSIR', 'Terapagos10', 'CeruledgeIR', 'HydreigonSIR', 'MiloticPrism',
  'SylveonDream', 'EspeonDawn', 'GlaceonFrost', 'Leafeon Grove'.replace(' ', ''), 'FlareonBlaze',
  'VaporeonTide', 'JolteonSpark', 'TyranitarDark', 'HoundoomDoom', 'ScizorSteel',
  'DragoniteMail', 'AlakazamSpoon', 'ChanseyLucky', 'GyaradosRage', 'Nidoking99',
  'ClefairyMoon', 'NinetalesFox', 'Poliwrath13', 'MagnetonVolt', 'Aerodactyl1',
  'ArticunoIce', 'MoltresFlame', 'ZapdosStorm', 'Kabutops Claw'.replace(' ', ''), 'LaprasSurf',
];

// Non-repeating recent-history ring buffer so consecutive pulls constantly show fresh cards
const recentCardIds: string[] = [];
const RECENT_HISTORY_LIMIT = 90;
let lastTrainer = '';
let liveDropSeq = 1000;

function pickWeightedNonRepeating(): LivePullTemplate {
  const candidates = LIVE_PULL_STREAM_POOL.filter((item) => !recentCardIds.includes(item.cardId));
  const pool = candidates.length > 20 ? candidates : LIVE_PULL_STREAM_POOL;
  const totalWeight = pool.reduce((sum, item) => sum + item.weight, 0);
  let r = Math.random() * totalWeight;
  let chosen = pool[0];
  for (const item of pool) {
    r -= item.weight;
    if (r <= 0) {
      chosen = item;
      break;
    }
  }
  recentCardIds.push(chosen.cardId);
  if (recentCardIds.length > RECENT_HISTORY_LIMIT) {
    recentCardIds.shift();
  }
  return chosen;
}

function pickTrainer(): string {
  let t = LIVE_TRAINER_HANDLES[Math.floor(Math.random() * LIVE_TRAINER_HANDLES.length)];
  if (t === lastTrainer) {
    t = LIVE_TRAINER_HANDLES[(LIVE_TRAINER_HANDLES.indexOf(t) + 7) % LIVE_TRAINER_HANDLES.length];
  }
  lastTrainer = t;
  return t;
}

export function generateDiverseLivePullDrop(ageSeconds: number = 0): LiveDrop {
  const picked = pickWeightedNonRepeating();
  const trainer = pickTrainer();
  const pulledAt = Date.now() - ageSeconds * 1000;
  liveDropSeq += 1;

  const formattedAge =
    ageSeconds <= 2
      ? 'JUST NOW'
      : ageSeconds < 60
      ? `${ageSeconds}s ago`
      : `${Math.floor(ageSeconds / 60)}m ago`;

  return {
    id: `live-drop-${pulledAt}-${liveDropSeq}`,
    cardId: picked.cardId,
    trainer,
    cardName: picked.cardName,
    cardImage: picked.cardImage,
    rarity: picked.rarity,
    coinValue: picked.coinValue,
    marketPriceUsd: picked.marketPriceUsd,
    timeAgo: formattedAge,
    setCode: picked.setCode,
    packName: picked.packName,
    pulledAt,
    isNew: ageSeconds === 0,
    tier: picked.tier,
  };
}

export function buildInitialLiveDrops(count: number = 22): LiveDrop[] {
  const ages = [
    1, 5, 11, 17, 23, 31, 39, 46, 54, 65, 78, 92, 108, 125, 143, 164, 188, 212, 238, 265, 295, 325,
  ];
  return Array.from({ length: count }, (_, idx) =>
    generateDiverseLivePullDrop(ages[idx] ?? (idx + 1) * 14)
  );
}

/**
 * Synthesizes a full PokemonCard object for any card in LIVE_PULL_STREAM_POOL
 * so clicking any pulled card in the Live Pulls Feed opens CardInspectorModal cleanly.
 */
export function resolveLiveCatalogCard(cardId: string): PokemonCard | null {
  const item = LIVE_PULL_STREAM_POOL.find((t) => t.cardId === cardId);
  if (!item) return null;

  const match = item.cardImage.match(/pokemontcg\.io\/([^/]+)\/([^.]+)\.png/);
  const setId = match ? match[1] : 'vault';
  const num = match ? match[2] : '1';
  const hiRes = `https://images.pokemontcg.io/${setId}/${num}_hires.png`;

  return {
    id: item.cardId,
    name: item.cardName,
    supertype: 'Pokémon',
    subtypes: [item.tier === 'sovereign' ? 'Sovereign Grail' : 'Vault Hit'],
    number: num,
    rarity: item.rarity,
    images: {
      small: item.cardImage,
      large: hiRes,
    },
    tcgplayer: {
      marketPrice: item.marketPriceUsd,
    },
    coinSellValue: item.coinValue,
    setId,
    setName: item.packName,
  };
}

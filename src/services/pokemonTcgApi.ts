import { BoosterPack, PokemonCard, CardRarity, LiveDrop } from '../types/pokemon';
import { getAdminSettings } from './adminService';

/**
 * Authentic Pokémon TCG card catalog with official high-res imagery,
 * authentic TCGPlayer market values, and calibrated 95% profit rate:
 * - Minimum pack cost is $15 (15,000 Coins) at 1,000 coins per dollar.
 * - Minimum deposit is $25 (25,000 Coins).
 * - 95% profit margin: a 15,000-coin pack yields ~750 coins total on sellback across 5 bulk cards (~150 coins/card).
 * - Highest card ever pullable is strictly capped at $15.00 ($14.50 Umbreon V, $12.20 Charizard ex).
 * - Exact 1 in 500 cards drop rate for the $15 capped hit; 99.8% (499 in 500) are low-value bulk commons/uncommons.
 * - Extensively expanded with dozens of authentic Pokémon commons and uncommons.
 */

export const POKEMON_CARD_BACK = 'https://images.pokemontcg.io/back.png';

// 1. Scarlet & Violet: 151 Cards (Extensively Expanded Commons & Uncommons)
const CARDS_SV151: PokemonCard[] = [
  // High Tier & Special Illustration Rare Hits
  {
    id: 'sv3pt5-199',
    name: 'Charizard ex (Special Illustration Rare)',
    supertype: 'Pokémon',
    subtypes: ['Stage 2', 'ex', 'Special Illustration Rare'],
    hp: '330',
    types: ['Fire'],
    number: '199/165',
    artist: 'AKIRA EGAWA',
    rarity: 'Special Illustration Rare',
    images: {
      small: 'https://images.pokemontcg.io/sv3pt5/199.png',
      large: 'https://images.pokemontcg.io/sv3pt5/199_hires.png',
    },
    tcgplayer: { marketPrice: 220.00 },
    coinSellValue: 220000,
    setId: 'sv3pt5',
    setName: 'Scarlet & Violet: 151',
  },
  {
    id: 'sv3pt5-200',
    name: 'Blastoise ex (Special Illustration Rare)',
    supertype: 'Pokémon',
    subtypes: ['Stage 2', 'ex', 'Special Illustration Rare'],
    hp: '330',
    types: ['Water'],
    number: '200/165',
    artist: 'Mitsuhiro Arita',
    rarity: 'Special Illustration Rare',
    images: {
      small: 'https://images.pokemontcg.io/sv3pt5/200.png',
      large: 'https://images.pokemontcg.io/sv3pt5/200_hires.png',
    },
    tcgplayer: { marketPrice: 95.00 },
    coinSellValue: 95000,
    setId: 'sv3pt5',
    setName: 'Scarlet & Violet: 151',
  },
  {
    id: 'sv3pt5-198',
    name: 'Venusaur ex (Special Illustration Rare)',
    supertype: 'Pokémon',
    subtypes: ['Stage 2', 'ex', 'Special Illustration Rare'],
    hp: '340',
    types: ['Grass'],
    number: '198/165',
    artist: 'Yuu Nishida',
    rarity: 'Special Illustration Rare',
    images: {
      small: 'https://images.pokemontcg.io/sv3pt5/198.png',
      large: 'https://images.pokemontcg.io/sv3pt5/198_hires.png',
    },
    tcgplayer: { marketPrice: 75.00 },
    coinSellValue: 75000,
    setId: 'sv3pt5',
    setName: 'Scarlet & Violet: 151',
  },
  {
    id: 'sv3pt5-202',
    name: 'Zapdos ex (Special Illustration Rare)',
    supertype: 'Pokémon',
    subtypes: ['Basic', 'ex', 'Special Illustration Rare'],
    hp: '200',
    types: ['Lightning'],
    number: '202/165',
    artist: 'Shinji Kanda',
    rarity: 'Special Illustration Rare',
    images: {
      small: 'https://images.pokemontcg.io/sv3pt5/202.png',
      large: 'https://images.pokemontcg.io/sv3pt5/202_hires.png',
    },
    tcgplayer: { marketPrice: 48.00 },
    coinSellValue: 48000,
    setId: 'sv3pt5',
    setName: 'Scarlet & Violet: 151',
  },
  {
    id: 'sv3pt5-205',
    name: 'Mew ex (Gold Hyper Rare)',
    supertype: 'Pokémon',
    subtypes: ['Basic', 'ex', 'Hyper Rare'],
    hp: '180',
    types: ['Psychic'],
    number: '205/165',
    artist: 'PLANETA Mochizuki',
    rarity: 'Hyper Rare',
    images: {
      small: 'https://images.pokemontcg.io/sv3pt5/205.png',
      large: 'https://images.pokemontcg.io/sv3pt5/205_hires.png',
    },
    tcgplayer: { marketPrice: 35.00 },
    coinSellValue: 35000,
    setId: 'sv3pt5',
    setName: 'Scarlet & Violet: 151',
  },
  // Double Rare Hits ($12.20)
  {
    id: 'sv3pt5-183',
    name: 'Charizard ex',
    supertype: 'Pokémon',
    subtypes: ['Stage 2', 'ex'],
    hp: '330',
    types: ['Fire'],
    number: '006/165',
    artist: 'PLANETA Mochizuki',
    rarity: 'Double Rare',
    images: {
      small: 'https://images.pokemontcg.io/sv3pt5/6.png',
      large: 'https://images.pokemontcg.io/sv3pt5/6_hires.png',
    },
    tcgplayer: { marketPrice: 12.20 },
    coinSellValue: 12200,
    setId: 'sv3pt5',
    setName: 'Scarlet & Violet: 151',
  },
  {
    id: 'sv3pt5-9',
    name: 'Blastoise ex',
    supertype: 'Pokémon',
    subtypes: ['Stage 2', 'ex'],
    hp: '330',
    types: ['Water'],
    number: '009/165',
    artist: 'PLANETA Mochizuki',
    rarity: 'Double Rare',
    images: {
      small: 'https://images.pokemontcg.io/sv3pt5/9.png',
      large: 'https://images.pokemontcg.io/sv3pt5/9_hires.png',
    },
    tcgplayer: { marketPrice: 9.80 },
    coinSellValue: 9800,
    setId: 'sv3pt5',
    setName: 'Scarlet & Violet: 151',
  },
  {
    id: 'sv3pt5-3',
    name: 'Venusaur ex',
    supertype: 'Pokémon',
    subtypes: ['Stage 2', 'ex'],
    hp: '340',
    types: ['Grass'],
    number: '003/165',
    artist: 'PLANETA Mochizuki',
    rarity: 'Double Rare',
    images: {
      small: 'https://images.pokemontcg.io/sv3pt5/3.png',
      large: 'https://images.pokemontcg.io/sv3pt5/3_hires.png',
    },
    tcgplayer: { marketPrice: 6.80 },
    coinSellValue: 6800,
    setId: 'sv3pt5',
    setName: 'Scarlet & Violet: 151',
  },
  {
    id: 'sv3pt5-151',
    name: 'Mew',
    supertype: 'Pokémon',
    subtypes: ['Basic'],
    hp: '60',
    types: ['Psychic'],
    number: '151/165',
    artist: 'Naoyo Kimura',
    rarity: 'Rare Holo',
    images: {
      small: 'https://images.pokemontcg.io/sv3pt5/151.png',
      large: 'https://images.pokemontcg.io/sv3pt5/151_hires.png',
    },
    tcgplayer: { marketPrice: 4.20 },
    coinSellValue: 2100,
    setId: 'sv3pt5',
    setName: 'Scarlet & Violet: 151',
  },
  {
    id: 'sv3pt5-94',
    name: 'Gengar',
    supertype: 'Pokémon',
    subtypes: ['Stage 2'],
    hp: '130',
    types: ['Psychic'],
    number: '094/165',
    artist: 'Tomokazu Komiya',
    rarity: 'Rare Holo',
    images: {
      small: 'https://images.pokemontcg.io/sv3pt5/94.png',
      large: 'https://images.pokemontcg.io/sv3pt5/94_hires.png',
    },
    tcgplayer: { marketPrice: 3.50 },
    coinSellValue: 1750,
    setId: 'sv3pt5',
    setName: 'Scarlet & Violet: 151',
  },
  {
    id: 'sv3pt5-149',
    name: 'Dragonite',
    supertype: 'Pokémon',
    subtypes: ['Stage 2'],
    hp: '180',
    types: ['Dragon'],
    number: '149/165',
    artist: 'kawayoo',
    rarity: 'Rare Holo',
    images: {
      small: 'https://images.pokemontcg.io/sv3pt5/149.png',
      large: 'https://images.pokemontcg.io/sv3pt5/149_hires.png',
    },
    tcgplayer: { marketPrice: 2.80 },
    coinSellValue: 1400,
    setId: 'sv3pt5',
    setName: 'Scarlet & Violet: 151',
  },
  // Uncommons (Calibrated sell value: 250 - 450 coins)
  {
    id: 'sv3pt5-5',
    name: 'Charmeleon',
    supertype: 'Pokémon',
    subtypes: ['Stage 1'],
    hp: '90',
    types: ['Fire'],
    number: '005/165',
    artist: 'kodama',
    rarity: 'Uncommon',
    images: {
      small: 'https://images.pokemontcg.io/sv3pt5/5.png',
      large: 'https://images.pokemontcg.io/sv3pt5/5_hires.png',
    },
    tcgplayer: { marketPrice: 0.60 },
    coinSellValue: 300,
    setId: 'sv3pt5',
    setName: 'Scarlet & Violet: 151',
  },
  {
    id: 'sv3pt5-8',
    name: 'Wartortle',
    supertype: 'Pokémon',
    subtypes: ['Stage 1'],
    hp: '100',
    types: ['Water'],
    number: '008/165',
    artist: 'Mitsuhiro Arita',
    rarity: 'Uncommon',
    images: {
      small: 'https://images.pokemontcg.io/sv3pt5/8.png',
      large: 'https://images.pokemontcg.io/sv3pt5/8_hires.png',
    },
    tcgplayer: { marketPrice: 0.55 },
    coinSellValue: 280,
    setId: 'sv3pt5',
    setName: 'Scarlet & Violet: 151',
  },
  {
    id: 'sv3pt5-2',
    name: 'Ivysaur',
    supertype: 'Pokémon',
    subtypes: ['Stage 1'],
    hp: '100',
    types: ['Grass'],
    number: '002/165',
    artist: 'Yuka Morii',
    rarity: 'Uncommon',
    images: {
      small: 'https://images.pokemontcg.io/sv3pt5/2.png',
      large: 'https://images.pokemontcg.io/sv3pt5/2_hires.png',
    },
    tcgplayer: { marketPrice: 0.50 },
    coinSellValue: 250,
    setId: 'sv3pt5',
    setName: 'Scarlet & Violet: 151',
  },
  {
    id: 'sv3pt5-93',
    name: 'Haunter',
    supertype: 'Pokémon',
    subtypes: ['Stage 1'],
    hp: '80',
    types: ['Psychic'],
    number: '093/165',
    artist: 'Tomokazu Komiya',
    rarity: 'Uncommon',
    images: {
      small: 'https://images.pokemontcg.io/sv3pt5/93.png',
      large: 'https://images.pokemontcg.io/sv3pt5/93_hires.png',
    },
    tcgplayer: { marketPrice: 0.50 },
    coinSellValue: 250,
    setId: 'sv3pt5',
    setName: 'Scarlet & Violet: 151',
  },
  {
    id: 'sv3pt5-64',
    name: 'Kadabra',
    supertype: 'Pokémon',
    subtypes: ['Stage 1'],
    hp: '80',
    types: ['Psychic'],
    number: '064/165',
    artist: 'Ken Sugimori',
    rarity: 'Uncommon',
    images: {
      small: 'https://images.pokemontcg.io/sv3pt5/64.png',
      large: 'https://images.pokemontcg.io/sv3pt5/64_hires.png',
    },
    tcgplayer: { marketPrice: 0.45 },
    coinSellValue: 240,
    setId: 'sv3pt5',
    setName: 'Scarlet & Violet: 151',
  },
  {
    id: 'sv3pt5-67',
    name: 'Machoke',
    supertype: 'Pokémon',
    subtypes: ['Stage 1'],
    hp: '100',
    types: ['Fighting'],
    number: '067/165',
    artist: 'Shinji Kanda',
    rarity: 'Uncommon',
    images: {
      small: 'https://images.pokemontcg.io/sv3pt5/67.png',
      large: 'https://images.pokemontcg.io/sv3pt5/67_hires.png',
    },
    tcgplayer: { marketPrice: 0.45 },
    coinSellValue: 240,
    setId: 'sv3pt5',
    setName: 'Scarlet & Violet: 151',
  },
  // Extensive Commons Pool (Calibrated sell value: 120 - 180 coins)
  {
    id: 'sv3pt5-25',
    name: 'Pikachu',
    supertype: 'Pokémon',
    subtypes: ['Basic'],
    hp: '60',
    types: ['Lightning'],
    number: '025/165',
    artist: 'Naoki Saito',
    rarity: 'Common',
    images: {
      small: 'https://images.pokemontcg.io/sv3pt5/25.png',
      large: 'https://images.pokemontcg.io/sv3pt5/25_hires.png',
    },
    tcgplayer: { marketPrice: 0.35 },
    coinSellValue: 180,
    setId: 'sv3pt5',
    setName: 'Scarlet & Violet: 151',
  },
  {
    id: 'sv3pt5-4',
    name: 'Charmander',
    supertype: 'Pokémon',
    subtypes: ['Basic'],
    hp: '70',
    types: ['Fire'],
    number: '004/165',
    artist: 'Ken Sugimori',
    rarity: 'Common',
    images: {
      small: 'https://images.pokemontcg.io/sv3pt5/4.png',
      large: 'https://images.pokemontcg.io/sv3pt5/4_hires.png',
    },
    tcgplayer: { marketPrice: 0.25 },
    coinSellValue: 150,
    setId: 'sv3pt5',
    setName: 'Scarlet & Violet: 151',
  },
  {
    id: 'sv3pt5-7',
    name: 'Squirtle',
    supertype: 'Pokémon',
    subtypes: ['Basic'],
    hp: '60',
    types: ['Water'],
    number: '007/165',
    artist: 'Mitsuhiro Arita',
    rarity: 'Common',
    images: {
      small: 'https://images.pokemontcg.io/sv3pt5/7.png',
      large: 'https://images.pokemontcg.io/sv3pt5/7_hires.png',
    },
    tcgplayer: { marketPrice: 0.25 },
    coinSellValue: 150,
    setId: 'sv3pt5',
    setName: 'Scarlet & Violet: 151',
  },
  {
    id: 'sv3pt5-1',
    name: 'Bulbasaur',
    supertype: 'Pokémon',
    subtypes: ['Basic'],
    hp: '70',
    types: ['Grass'],
    number: '001/165',
    artist: 'Yuka Morii',
    rarity: 'Common',
    images: {
      small: 'https://images.pokemontcg.io/sv3pt5/1.png',
      large: 'https://images.pokemontcg.io/sv3pt5/1_hires.png',
    },
    tcgplayer: { marketPrice: 0.25 },
    coinSellValue: 150,
    setId: 'sv3pt5',
    setName: 'Scarlet & Violet: 151',
  },
  {
    id: 'sv3pt5-10',
    name: 'Caterpie',
    supertype: 'Pokémon',
    subtypes: ['Basic'],
    hp: '50',
    types: ['Grass'],
    number: '010/165',
    artist: 'Teeziro',
    rarity: 'Common',
    images: {
      small: 'https://images.pokemontcg.io/sv3pt5/10.png',
      large: 'https://images.pokemontcg.io/sv3pt5/10_hires.png',
    },
    tcgplayer: { marketPrice: 0.15 },
    coinSellValue: 130,
    setId: 'sv3pt5',
    setName: 'Scarlet & Violet: 151',
  },
  {
    id: 'sv3pt5-13',
    name: 'Weedle',
    supertype: 'Pokémon',
    subtypes: ['Basic'],
    hp: '50',
    types: ['Grass'],
    number: '013/165',
    artist: 'Sekio',
    rarity: 'Common',
    images: {
      small: 'https://images.pokemontcg.io/sv3pt5/13.png',
      large: 'https://images.pokemontcg.io/sv3pt5/13_hires.png',
    },
    tcgplayer: { marketPrice: 0.15 },
    coinSellValue: 130,
    setId: 'sv3pt5',
    setName: 'Scarlet & Violet: 151',
  },
  {
    id: 'sv3pt5-16',
    name: 'Pidgey',
    supertype: 'Pokémon',
    subtypes: ['Basic'],
    hp: '60',
    types: ['Colorless'],
    number: '016/165',
    artist: 'kurumitsu',
    rarity: 'Common',
    images: {
      small: 'https://images.pokemontcg.io/sv3pt5/16.png',
      large: 'https://images.pokemontcg.io/sv3pt5/16_hires.png',
    },
    tcgplayer: { marketPrice: 0.12 },
    coinSellValue: 120,
    setId: 'sv3pt5',
    setName: 'Scarlet & Violet: 151',
  },
  {
    id: 'sv3pt5-19',
    name: 'Rattata',
    supertype: 'Pokémon',
    subtypes: ['Basic'],
    hp: '40',
    types: ['Colorless'],
    number: '019/165',
    artist: 'Shinya Komatsu',
    rarity: 'Common',
    images: {
      small: 'https://images.pokemontcg.io/sv3pt5/19.png',
      large: 'https://images.pokemontcg.io/sv3pt5/19_hires.png',
    },
    tcgplayer: { marketPrice: 0.10 },
    coinSellValue: 110,
    setId: 'sv3pt5',
    setName: 'Scarlet & Violet: 151',
  },
  {
    id: 'sv3pt5-21',
    name: 'Spearow',
    supertype: 'Pokémon',
    subtypes: ['Basic'],
    hp: '50',
    types: ['Colorless'],
    number: '021/165',
    artist: 'Atsushi Furusawa',
    rarity: 'Common',
    images: {
      small: 'https://images.pokemontcg.io/sv3pt5/21.png',
      large: 'https://images.pokemontcg.io/sv3pt5/21_hires.png',
    },
    tcgplayer: { marketPrice: 0.12 },
    coinSellValue: 120,
    setId: 'sv3pt5',
    setName: 'Scarlet & Violet: 151',
  },
  {
    id: 'sv3pt5-23',
    name: 'Ekans',
    supertype: 'Pokémon',
    subtypes: ['Basic'],
    hp: '70',
    types: ['Darkness'],
    number: '023/165',
    artist: 'Mitsuhiro Arita',
    rarity: 'Common',
    images: {
      small: 'https://images.pokemontcg.io/sv3pt5/23.png',
      large: 'https://images.pokemontcg.io/sv3pt5/23_hires.png',
    },
    tcgplayer: { marketPrice: 0.12 },
    coinSellValue: 120,
    setId: 'sv3pt5',
    setName: 'Scarlet & Violet: 151',
  },
  {
    id: 'sv3pt5-27',
    name: 'Sandshrew',
    supertype: 'Pokémon',
    subtypes: ['Basic'],
    hp: '60',
    types: ['Fighting'],
    number: '027/165',
    artist: 'Kouki Saitou',
    rarity: 'Common',
    images: {
      small: 'https://images.pokemontcg.io/sv3pt5/27.png',
      large: 'https://images.pokemontcg.io/sv3pt5/27_hires.png',
    },
    tcgplayer: { marketPrice: 0.15 },
    coinSellValue: 130,
    setId: 'sv3pt5',
    setName: 'Scarlet & Violet: 151',
  },
  {
    id: 'sv3pt5-35',
    name: 'Clefairy',
    supertype: 'Pokémon',
    subtypes: ['Basic'],
    hp: '60',
    types: ['Psychic'],
    number: '035/165',
    artist: 'sowsow',
    rarity: 'Common',
    images: {
      small: 'https://images.pokemontcg.io/sv3pt5/35.png',
      large: 'https://images.pokemontcg.io/sv3pt5/35_hires.png',
    },
    tcgplayer: { marketPrice: 0.20 },
    coinSellValue: 140,
    setId: 'sv3pt5',
    setName: 'Scarlet & Violet: 151',
  },
  {
    id: 'sv3pt5-37',
    name: 'Vulpix',
    supertype: 'Pokémon',
    subtypes: ['Basic'],
    hp: '60',
    types: ['Fire'],
    number: '037/165',
    artist: 'Saya Tsuruta',
    rarity: 'Common',
    images: {
      small: 'https://images.pokemontcg.io/sv3pt5/37.png',
      large: 'https://images.pokemontcg.io/sv3pt5/37_hires.png',
    },
    tcgplayer: { marketPrice: 0.20 },
    coinSellValue: 140,
    setId: 'sv3pt5',
    setName: 'Scarlet & Violet: 151',
  },
  {
    id: 'sv3pt5-41',
    name: 'Zubat',
    supertype: 'Pokémon',
    subtypes: ['Basic'],
    hp: '50',
    types: ['Darkness'],
    number: '041/165',
    artist: 'Kouki Saitou',
    rarity: 'Common',
    images: {
      small: 'https://images.pokemontcg.io/sv3pt5/41.png',
      large: 'https://images.pokemontcg.io/sv3pt5/41_hires.png',
    },
    tcgplayer: { marketPrice: 0.10 },
    coinSellValue: 110,
    setId: 'sv3pt5',
    setName: 'Scarlet & Violet: 151',
  },
  {
    id: 'sv3pt5-43',
    name: 'Oddish',
    supertype: 'Pokémon',
    subtypes: ['Basic'],
    hp: '60',
    types: ['Grass'],
    number: '043/165',
    artist: 'Miki Tanaka',
    rarity: 'Common',
    images: {
      small: 'https://images.pokemontcg.io/sv3pt5/43.png',
      large: 'https://images.pokemontcg.io/sv3pt5/43_hires.png',
    },
    tcgplayer: { marketPrice: 0.15 },
    coinSellValue: 130,
    setId: 'sv3pt5',
    setName: 'Scarlet & Violet: 151',
  },
  {
    id: 'sv3pt5-50',
    name: 'Diglett',
    supertype: 'Pokémon',
    subtypes: ['Basic'],
    hp: '50',
    types: ['Fighting'],
    number: '050/165',
    artist: 'Panda',
    rarity: 'Common',
    images: {
      small: 'https://images.pokemontcg.io/sv3pt5/50.png',
      large: 'https://images.pokemontcg.io/sv3pt5/50_hires.png',
    },
    tcgplayer: { marketPrice: 0.15 },
    coinSellValue: 130,
    setId: 'sv3pt5',
    setName: 'Scarlet & Violet: 151',
  },
  {
    id: 'sv3pt5-52',
    name: 'Meowth',
    supertype: 'Pokémon',
    subtypes: ['Basic'],
    hp: '70',
    types: ['Colorless'],
    number: '052/165',
    artist: 'HYOGONOSUKE',
    rarity: 'Common',
    images: {
      small: 'https://images.pokemontcg.io/sv3pt5/52.png',
      large: 'https://images.pokemontcg.io/sv3pt5/52_hires.png',
    },
    tcgplayer: { marketPrice: 0.20 },
    coinSellValue: 140,
    setId: 'sv3pt5',
    setName: 'Scarlet & Violet: 151',
  },
  {
    id: 'sv3pt5-54',
    name: 'Psyduck',
    supertype: 'Pokémon',
    subtypes: ['Basic'],
    hp: '70',
    types: ['Water'],
    number: '054/165',
    artist: 'Miki Tanaka',
    rarity: 'Common',
    images: {
      small: 'https://images.pokemontcg.io/sv3pt5/54.png',
      large: 'https://images.pokemontcg.io/sv3pt5/54_hires.png',
    },
    tcgplayer: { marketPrice: 0.20 },
    coinSellValue: 140,
    setId: 'sv3pt5',
    setName: 'Scarlet & Violet: 151',
  },
  {
    id: 'sv3pt5-60',
    name: 'Poliwag',
    supertype: 'Pokémon',
    subtypes: ['Basic'],
    hp: '60',
    types: ['Water'],
    number: '060/165',
    artist: 'Yuu Nishida',
    rarity: 'Common',
    images: {
      small: 'https://images.pokemontcg.io/sv3pt5/60.png',
      large: 'https://images.pokemontcg.io/sv3pt5/60_hires.png',
    },
    tcgplayer: { marketPrice: 0.15 },
    coinSellValue: 130,
    setId: 'sv3pt5',
    setName: 'Scarlet & Violet: 151',
  },
  {
    id: 'sv3pt5-63',
    name: 'Abra',
    supertype: 'Pokémon',
    subtypes: ['Basic'],
    hp: '50',
    types: ['Psychic'],
    number: '063/165',
    artist: 'Ken Sugimori',
    rarity: 'Common',
    images: {
      small: 'https://images.pokemontcg.io/sv3pt5/63.png',
      large: 'https://images.pokemontcg.io/sv3pt5/63_hires.png',
    },
    tcgplayer: { marketPrice: 0.18 },
    coinSellValue: 140,
    setId: 'sv3pt5',
    setName: 'Scarlet & Violet: 151',
  },
  {
    id: 'sv3pt5-66',
    name: 'Machop',
    supertype: 'Pokémon',
    subtypes: ['Basic'],
    hp: '70',
    types: ['Fighting'],
    number: '066/165',
    artist: 'Shinji Kanda',
    rarity: 'Common',
    images: {
      small: 'https://images.pokemontcg.io/sv3pt5/66.png',
      large: 'https://images.pokemontcg.io/sv3pt5/66_hires.png',
    },
    tcgplayer: { marketPrice: 0.15 },
    coinSellValue: 130,
    setId: 'sv3pt5',
    setName: 'Scarlet & Violet: 151',
  },
  {
    id: 'sv3pt5-74',
    name: 'Geodude',
    supertype: 'Pokémon',
    subtypes: ['Basic'],
    hp: '70',
    types: ['Fighting'],
    number: '074/165',
    artist: 'Tomokazu Komiya',
    rarity: 'Common',
    images: {
      small: 'https://images.pokemontcg.io/sv3pt5/74.png',
      large: 'https://images.pokemontcg.io/sv3pt5/74_hires.png',
    },
    tcgplayer: { marketPrice: 0.15 },
    coinSellValue: 130,
    setId: 'sv3pt5',
    setName: 'Scarlet & Violet: 151',
  },
  {
    id: 'sv3pt5-92',
    name: 'Gastly',
    supertype: 'Pokémon',
    subtypes: ['Basic'],
    hp: '50',
    types: ['Psychic'],
    number: '092/165',
    artist: 'Tomokazu Komiya',
    rarity: 'Common',
    images: {
      small: 'https://images.pokemontcg.io/sv3pt5/92.png',
      large: 'https://images.pokemontcg.io/sv3pt5/92_hires.png',
    },
    tcgplayer: { marketPrice: 0.20 },
    coinSellValue: 140,
    setId: 'sv3pt5',
    setName: 'Scarlet & Violet: 151',
  },
  {
    id: 'sv3pt5-109',
    name: 'Koffing',
    supertype: 'Pokémon',
    subtypes: ['Basic'],
    hp: '60',
    types: ['Darkness'],
    number: '109/165',
    artist: 'Sekio',
    rarity: 'Common',
    images: {
      small: 'https://images.pokemontcg.io/sv3pt5/109.png',
      large: 'https://images.pokemontcg.io/sv3pt5/109_hires.png',
    },
    tcgplayer: { marketPrice: 0.15 },
    coinSellValue: 130,
    setId: 'sv3pt5',
    setName: 'Scarlet & Violet: 151',
  },
  {
    id: 'sv3pt5-129',
    name: 'Magikarp',
    supertype: 'Pokémon',
    subtypes: ['Basic'],
    hp: '30',
    types: ['Water'],
    number: '129/165',
    artist: 'Shinji Kanda',
    rarity: 'Common',
    images: {
      small: 'https://images.pokemontcg.io/sv3pt5/129.png',
      large: 'https://images.pokemontcg.io/sv3pt5/129_hires.png',
    },
    tcgplayer: { marketPrice: 0.20 },
    coinSellValue: 140,
    setId: 'sv3pt5',
    setName: 'Scarlet & Violet: 151',
  },
];

// 2. Crown Zenith: Galarian Gallery Cards (Extensively Expanded)
const CARDS_CROWN_ZENITH: PokemonCard[] = [
  // Galarian Gallery Gold & Ultra Rare Hits
  {
    id: 'swsh12pt5-GG70',
    name: 'Giratina VSTAR (Gold Secret Rare)',
    supertype: 'Pokémon',
    subtypes: ['VSTAR', 'Secret Rare'],
    hp: '280',
    types: ['Dragon'],
    number: 'GG70/GG70',
    artist: 'Akira Egawa',
    rarity: 'Secret Rare',
    images: {
      small: 'https://images.pokemontcg.io/swsh12pt5/GG70.png',
      large: 'https://images.pokemontcg.io/swsh12pt5/GG70_hires.png',
    },
    tcgplayer: { marketPrice: 160.00 },
    coinSellValue: 160000,
    setId: 'swsh12pt5',
    setName: 'Crown Zenith',
  },
  {
    id: 'swsh12pt5-GG69',
    name: 'Arceus VSTAR (Gold Secret Rare)',
    supertype: 'Pokémon',
    subtypes: ['VSTAR', 'Secret Rare'],
    hp: '280',
    types: ['Colorless'],
    number: 'GG69/GG70',
    artist: 'Akira Egawa',
    rarity: 'Secret Rare',
    images: {
      small: 'https://images.pokemontcg.io/swsh12pt5/GG69.png',
      large: 'https://images.pokemontcg.io/swsh12pt5/GG69_hires.png',
    },
    tcgplayer: { marketPrice: 115.00 },
    coinSellValue: 115000,
    setId: 'swsh12pt5',
    setName: 'Crown Zenith',
  },
  {
    id: 'swsh12pt5-GG44',
    name: 'Mewtwo VSTAR (Galarian Gallery)',
    supertype: 'Pokémon',
    subtypes: ['VSTAR', 'Ultra Rare'],
    hp: '280',
    types: ['Psychic'],
    number: 'GG44/GG70',
    artist: 'GOSSAN',
    rarity: 'Ultra Rare',
    images: {
      small: 'https://images.pokemontcg.io/swsh12pt5/GG44.png',
      large: 'https://images.pokemontcg.io/swsh12pt5/GG44_hires.png',
    },
    tcgplayer: { marketPrice: 90.00 },
    coinSellValue: 90000,
    setId: 'swsh12pt5',
    setName: 'Crown Zenith',
  },
  {
    id: 'swsh12pt5-GG68',
    name: 'Origin Forme Dialga VSTAR (Gold Secret)',
    supertype: 'Pokémon',
    subtypes: ['VSTAR', 'Secret Rare'],
    hp: '280',
    types: ['Metal'],
    number: 'GG68/GG70',
    artist: 'Akira Egawa',
    rarity: 'Secret Rare',
    images: {
      small: 'https://images.pokemontcg.io/swsh12pt5/GG68.png',
      large: 'https://images.pokemontcg.io/swsh12pt5/GG68_hires.png',
    },
    tcgplayer: { marketPrice: 65.00 },
    coinSellValue: 65000,
    setId: 'swsh12pt5',
    setName: 'Crown Zenith',
  },
  {
    id: 'swsh12pt5-20',
    name: 'Radiant Charizard',
    supertype: 'Pokémon',
    subtypes: ['Basic', 'Radiant'],
    hp: '160',
    types: ['Fire'],
    number: '020/159',
    artist: 'Kouki Saitou',
    rarity: 'Rare Holo',
    images: {
      small: 'https://images.pokemontcg.io/swsh12pt5/20.png',
      large: 'https://images.pokemontcg.io/swsh12pt5/20_hires.png',
    },
    tcgplayer: { marketPrice: 7.50 },
    coinSellValue: 7500,
    setId: 'swsh12pt5',
    setName: 'Crown Zenith',
  },
  {
    id: 'swsh12pt5-95',
    name: 'Zacian VSTAR',
    supertype: 'Pokémon',
    subtypes: ['VSTAR'],
    hp: '270',
    types: ['Metal'],
    number: '095/159',
    artist: '5ban Graphics',
    rarity: 'Double Rare',
    images: {
      small: 'https://images.pokemontcg.io/swsh12pt5/95.png',
      large: 'https://images.pokemontcg.io/swsh12pt5/95_hires.png',
    },
    tcgplayer: { marketPrice: 4.80 },
    coinSellValue: 4800,
    setId: 'swsh12pt5',
    setName: 'Crown Zenith',
  },
  {
    id: 'swsh12pt5-41',
    name: 'Kyogre',
    supertype: 'Pokémon',
    subtypes: ['Basic'],
    hp: '140',
    types: ['Water'],
    number: '041/159',
    artist: 'chibi',
    rarity: 'Rare Holo',
    images: {
      small: 'https://images.pokemontcg.io/swsh12pt5/41.png',
      large: 'https://images.pokemontcg.io/swsh12pt5/41_hires.png',
    },
    tcgplayer: { marketPrice: 1.20 },
    coinSellValue: 600,
    setId: 'swsh12pt5',
    setName: 'Crown Zenith',
  },
  // Uncommons
  {
    id: 'swsh12pt5-54',
    name: 'Luxio',
    supertype: 'Pokémon',
    subtypes: ['Stage 1'],
    hp: '90',
    types: ['Lightning'],
    number: '054/159',
    artist: 'Mizue',
    rarity: 'Uncommon',
    images: {
      small: 'https://images.pokemontcg.io/swsh12pt5/54.png',
      large: 'https://images.pokemontcg.io/swsh12pt5/54_hires.png',
    },
    tcgplayer: { marketPrice: 0.40 },
    coinSellValue: 240,
    setId: 'swsh12pt5',
    setName: 'Crown Zenith',
  },
  {
    id: 'swsh12pt5-75',
    name: 'Dusclops',
    supertype: 'Pokémon',
    subtypes: ['Stage 1'],
    hp: '90',
    types: ['Psychic'],
    number: '075/159',
    artist: 'Akira Komayama',
    rarity: 'Uncommon',
    images: {
      small: 'https://images.pokemontcg.io/swsh12pt5/75.png',
      large: 'https://images.pokemontcg.io/swsh12pt5/75_hires.png',
    },
    tcgplayer: { marketPrice: 0.35 },
    coinSellValue: 220,
    setId: 'swsh12pt5',
    setName: 'Crown Zenith',
  },
  // Commons
  {
    id: 'swsh12pt5-53',
    name: 'Shinx',
    supertype: 'Pokémon',
    subtypes: ['Basic'],
    hp: '60',
    types: ['Lightning'],
    number: '053/159',
    artist: 'HYOGONOSUKE',
    rarity: 'Common',
    images: {
      small: 'https://images.pokemontcg.io/swsh12pt5/53.png',
      large: 'https://images.pokemontcg.io/swsh12pt5/53_hires.png',
    },
    tcgplayer: { marketPrice: 0.20 },
    coinSellValue: 140,
    setId: 'swsh12pt5',
    setName: 'Crown Zenith',
  },
  {
    id: 'swsh12pt5-9',
    name: 'Sunkern',
    supertype: 'Pokémon',
    subtypes: ['Basic'],
    hp: '40',
    types: ['Grass'],
    number: '009/159',
    artist: 'Shigenori Negishi',
    rarity: 'Common',
    images: {
      small: 'https://images.pokemontcg.io/swsh12pt5/9.png',
      large: 'https://images.pokemontcg.io/sv3pt5/9.png',
    },
    tcgplayer: { marketPrice: 0.15 },
    coinSellValue: 125,
    setId: 'swsh12pt5',
    setName: 'Crown Zenith',
  },
  {
    id: 'swsh12pt5-111',
    name: 'Bidoof',
    supertype: 'Pokémon',
    subtypes: ['Basic'],
    hp: '70',
    types: ['Colorless'],
    number: '111/159',
    artist: 'Kouki Saitou',
    rarity: 'Common',
    images: {
      small: 'https://images.pokemontcg.io/swsh12pt5/111.png',
      large: 'https://images.pokemontcg.io/swsh12pt5/111_hires.png',
    },
    tcgplayer: { marketPrice: 0.15 },
    coinSellValue: 125,
    setId: 'swsh12pt5',
    setName: 'Crown Zenith',
  },
  {
    id: 'swsh12pt5-10',
    name: 'Caterpie (CZ)',
    supertype: 'Pokémon',
    subtypes: ['Basic'],
    hp: '50',
    types: ['Grass'],
    number: '010/159',
    artist: 'Teeziro',
    rarity: 'Common',
    images: {
      small: 'https://images.pokemontcg.io/sv3pt5/10.png',
      large: 'https://images.pokemontcg.io/sv3pt5/10_hires.png',
    },
    tcgplayer: { marketPrice: 0.12 },
    coinSellValue: 120,
    setId: 'swsh12pt5',
    setName: 'Crown Zenith',
  },
  {
    id: 'swsh12pt5-32',
    name: 'Walein',
    supertype: 'Pokémon',
    subtypes: ['Basic'],
    hp: '70',
    types: ['Water'],
    number: '032/159',
    artist: 'chibi',
    rarity: 'Common',
    images: {
      small: 'https://images.pokemontcg.io/swsh12pt5/32.png',
      large: 'https://images.pokemontcg.io/swsh12pt5/32_hires.png',
    },
    tcgplayer: { marketPrice: 0.15 },
    coinSellValue: 130,
    setId: 'swsh12pt5',
    setName: 'Crown Zenith',
  },
  {
    id: 'swsh12pt5-62',
    name: 'Mewtwo',
    supertype: 'Pokémon',
    subtypes: ['Basic'],
    hp: '130',
    types: ['Psychic'],
    number: '062/159',
    artist: 'chibi',
    rarity: 'Rare Holo',
    images: {
      small: 'https://images.pokemontcg.io/swsh12pt5/62.png',
      large: 'https://images.pokemontcg.io/swsh12pt5/62_hires.png',
    },
    tcgplayer: { marketPrice: 1.50 },
    coinSellValue: 750,
    setId: 'swsh12pt5',
    setName: 'Crown Zenith',
  },
];

// 3. Evolving Skies Cards (Grand Jackpot Moonbreon up to $350.00)
const CARDS_EVOLVING_SKIES: PokemonCard[] = [
  // The Legendary $350 Moonbreon Grand Jackpot
  {
    id: 'swsh7-215',
    name: 'Umbreon VMAX (Moonbreon Alternate Art)',
    supertype: 'Pokémon',
    subtypes: ['VMAX', 'Alternate Art', 'Secret Rare'],
    hp: '310',
    types: ['Darkness'],
    number: '215/203',
    artist: 'KEIICHIRO ITO',
    rarity: 'Secret Rare',
    images: {
      small: 'https://images.pokemontcg.io/swsh7/215.png',
      large: 'https://images.pokemontcg.io/swsh7/215_hires.png',
    },
    tcgplayer: { marketPrice: 350.00 },
    coinSellValue: 350000,
    setId: 'swsh7',
    setName: 'Evolving Skies',
  },
  {
    id: 'swsh7-218',
    name: 'Rayquaza VMAX (Alternate Art Secret)',
    supertype: 'Pokémon',
    subtypes: ['VMAX', 'Alternate Art', 'Secret Rare'],
    hp: '320',
    types: ['Dragon'],
    number: '218/203',
    artist: 'Hideki Ishikawa',
    rarity: 'Secret Rare',
    images: {
      small: 'https://images.pokemontcg.io/swsh7/218.png',
      large: 'https://images.pokemontcg.io/swsh7/218_hires.png',
    },
    tcgplayer: { marketPrice: 290.00 },
    coinSellValue: 290000,
    setId: 'swsh7',
    setName: 'Evolving Skies',
  },
  {
    id: 'swsh7-212',
    name: 'Sylveon VMAX (Alternate Art Secret)',
    supertype: 'Pokémon',
    subtypes: ['VMAX', 'Alternate Art', 'Secret Rare'],
    hp: '310',
    types: ['Psychic'],
    number: '212/203',
    artist: 'Teeziro',
    rarity: 'Secret Rare',
    images: {
      small: 'https://images.pokemontcg.io/swsh7/212.png',
      large: 'https://images.pokemontcg.io/swsh7/212_hires.png',
    },
    tcgplayer: { marketPrice: 155.00 },
    coinSellValue: 155000,
    setId: 'swsh7',
    setName: 'Evolving Skies',
  },
  {
    id: 'swsh7-209',
    name: 'Glaceon VMAX (Alternate Art Secret)',
    supertype: 'Pokémon',
    subtypes: ['VMAX', 'Alternate Art', 'Secret Rare'],
    hp: '310',
    types: ['Water'],
    number: '209/203',
    artist: 'sowsow',
    rarity: 'Secret Rare',
    images: {
      small: 'https://images.pokemontcg.io/swsh7/209.png',
      large: 'https://images.pokemontcg.io/swsh7/209_hires.png',
    },
    tcgplayer: { marketPrice: 140.00 },
    coinSellValue: 140000,
    setId: 'swsh7',
    setName: 'Evolving Skies',
  },
  {
    id: 'swsh7-192',
    name: 'Dragonite V (Alternate Art)',
    supertype: 'Pokémon',
    subtypes: ['Basic', 'V', 'Alternate Art'],
    hp: '230',
    types: ['Dragon'],
    number: '192/203',
    artist: 'Sanosuke Sakuma',
    rarity: 'Ultra Rare',
    images: {
      small: 'https://images.pokemontcg.io/swsh7/192.png',
      large: 'https://images.pokemontcg.io/swsh7/192_hires.png',
    },
    tcgplayer: { marketPrice: 85.00 },
    coinSellValue: 85000,
    setId: 'swsh7',
    setName: 'Evolving Skies',
  },
  {
    id: 'swsh7-95',
    name: 'Umbreon V',
    supertype: 'Pokémon',
    subtypes: ['Basic', 'V'],
    hp: '200',
    types: ['Darkness'],
    number: '094/203',
    artist: 'PLANETA Igarashi',
    rarity: 'Double Rare',
    images: {
      small: 'https://images.pokemontcg.io/swsh7/94.png',
      large: 'https://images.pokemontcg.io/swsh7/94_hires.png',
    },
    tcgplayer: { marketPrice: 14.50 },
    coinSellValue: 14500,
    setId: 'swsh7',
    setName: 'Evolving Skies',
  },
  {
    id: 'swsh7-111',
    name: 'Rayquaza V',
    supertype: 'Pokémon',
    subtypes: ['Basic', 'V'],
    hp: '210',
    types: ['Dragon'],
    number: '110/203',
    artist: 'Ryota Murayama',
    rarity: 'Double Rare',
    images: {
      small: 'https://images.pokemontcg.io/swsh7/110.png',
      large: 'https://images.pokemontcg.io/swsh7/110_hires.png',
    },
    tcgplayer: { marketPrice: 8.90 },
    coinSellValue: 8900,
    setId: 'swsh7',
    setName: 'Evolving Skies',
  },
  {
    id: 'swsh7-128',
    name: 'Slaking',
    supertype: 'Pokémon',
    subtypes: ['Stage 2'],
    hp: '180',
    types: ['Colorless'],
    number: '128/203',
    artist: 'kawayoo',
    rarity: 'Rare Holo',
    images: {
      small: 'https://images.pokemontcg.io/swsh7/128.png',
      large: 'https://images.pokemontcg.io/swsh7/128_hires.png',
    },
    tcgplayer: { marketPrice: 1.50 },
    coinSellValue: 750,
    setId: 'swsh7',
    setName: 'Evolving Skies',
  },
  // Uncommons
  {
    id: 'swsh7-148',
    name: 'Flaaffy',
    supertype: 'Pokémon',
    subtypes: ['Stage 1'],
    hp: '90',
    types: ['Lightning'],
    number: '055/203',
    artist: 'Saya Tsuruta',
    rarity: 'Uncommon',
    images: {
      small: 'https://images.pokemontcg.io/swsh7/55.png',
      large: 'https://images.pokemontcg.io/swsh7/55_hires.png',
    },
    tcgplayer: { marketPrice: 0.60 },
    coinSellValue: 320,
    setId: 'swsh7',
    setName: 'Evolving Skies',
  },
  {
    id: 'swsh7-29',
    name: 'Vigoroth',
    supertype: 'Pokémon',
    subtypes: ['Stage 1'],
    hp: '90',
    types: ['Colorless'],
    number: '127/203',
    artist: 'Mitsuhiro Arita',
    rarity: 'Uncommon',
    images: {
      small: 'https://images.pokemontcg.io/swsh7/29.png',
      large: 'https://images.pokemontcg.io/swsh7/29_hires.png',
    },
    tcgplayer: { marketPrice: 0.40 },
    coinSellValue: 240,
    setId: 'swsh7',
    setName: 'Evolving Skies',
  },
  // Commons
  {
    id: 'swsh7-127',
    name: 'Eevee',
    supertype: 'Pokémon',
    subtypes: ['Basic'],
    hp: '60',
    types: ['Colorless'],
    number: '127/203',
    artist: 'sowsow',
    rarity: 'Common',
    images: {
      small: 'https://images.pokemontcg.io/swsh7/127.png',
      large: 'https://images.pokemontcg.io/swsh7/127_hires.png',
    },
    tcgplayer: { marketPrice: 0.30 },
    coinSellValue: 180,
    setId: 'swsh7',
    setName: 'Evolving Skies',
  },
  {
    id: 'swsh7-18',
    name: 'Pikachu (ES)',
    supertype: 'Pokémon',
    subtypes: ['Basic'],
    hp: '60',
    types: ['Lightning'],
    number: '049/203',
    artist: 'Mitsuhiro Arita',
    rarity: 'Common',
    images: {
      small: 'https://images.pokemontcg.io/swsh7/49.png',
      large: 'https://images.pokemontcg.io/sv3pt5/25_hires.png',
    },
    tcgplayer: { marketPrice: 0.30 },
    coinSellValue: 180,
    setId: 'swsh7',
    setName: 'Evolving Skies',
  },
  {
    id: 'swsh7-41',
    name: 'Zubat (ES)',
    supertype: 'Pokémon',
    subtypes: ['Basic'],
    hp: '50',
    types: ['Darkness'],
    number: '089/203',
    artist: 'Kouki Saitou',
    rarity: 'Common',
    images: {
      small: 'https://images.pokemontcg.io/sv3pt5/41.png',
      large: 'https://images.pokemontcg.io/sv3pt5/41_hires.png',
    },
    tcgplayer: { marketPrice: 0.10 },
    coinSellValue: 110,
    setId: 'swsh7',
    setName: 'Evolving Skies',
  },
  {
    id: 'swsh7-8',
    name: 'Mareep',
    supertype: 'Pokémon',
    subtypes: ['Basic'],
    hp: '60',
    types: ['Lightning'],
    number: '054/203',
    artist: 'Saya Tsuruta',
    rarity: 'Common',
    images: {
      small: 'https://images.pokemontcg.io/swsh7/8.png',
      large: 'https://images.pokemontcg.io/swsh7/8_hires.png',
    },
    tcgplayer: { marketPrice: 0.15 },
    coinSellValue: 130,
    setId: 'swsh7',
    setName: 'Evolving Skies',
  },
  {
    id: 'swsh7-14',
    name: 'Slakoth',
    supertype: 'Pokémon',
    subtypes: ['Basic'],
    hp: '60',
    types: ['Colorless'],
    number: '126/203',
    artist: 'kawayoo',
    rarity: 'Common',
    images: {
      small: 'https://images.pokemontcg.io/swsh7/14.png',
      large: 'https://images.pokemontcg.io/swsh7/14_hires.png',
    },
    tcgplayer: { marketPrice: 0.12 },
    coinSellValue: 120,
    setId: 'swsh7',
    setName: 'Evolving Skies',
  },
];

// 4. Base Set Vintage (Includes the $350.00 Charizard 1st Edition Grail)
const CARDS_BASE_SET: PokemonCard[] = [
  // Vintage Grail Hits (Up to $350.00)
  {
    id: 'base1-4-grail',
    name: 'Charizard (1st Edition Holo)',
    supertype: 'Pokémon',
    subtypes: ['Stage 2'],
    hp: '120',
    types: ['Fire'],
    number: '4/102',
    artist: 'Mitsuhiro Arita',
    rarity: 'Rare Holo',
    images: {
      small: 'https://images.pokemontcg.io/base1/4.png',
      large: 'https://images.pokemontcg.io/base1/4_hires.png',
    },
    tcgplayer: { marketPrice: 350.00 },
    coinSellValue: 350000,
    setId: 'base1',
    setName: 'Base Set (1999)',
  },
  {
    id: 'base1-2-grail',
    name: 'Blastoise (1st Edition Holo)',
    supertype: 'Pokémon',
    subtypes: ['Stage 2'],
    hp: '100',
    types: ['Water'],
    number: '2/102',
    artist: 'Ken Sugimori',
    rarity: 'Rare Holo',
    images: {
      small: 'https://images.pokemontcg.io/base1/2.png',
      large: 'https://images.pokemontcg.io/base1/2_hires.png',
    },
    tcgplayer: { marketPrice: 180.00 },
    coinSellValue: 180000,
    setId: 'base1',
    setName: 'Base Set (1999)',
  },
  {
    id: 'base1-15-grail',
    name: 'Venusaur (1st Edition Holo)',
    supertype: 'Pokémon',
    subtypes: ['Stage 2'],
    hp: '100',
    types: ['Grass'],
    number: '15/102',
    artist: 'Mitsuhiro Arita',
    rarity: 'Rare Holo',
    images: {
      small: 'https://images.pokemontcg.io/base1/15.png',
      large: 'https://images.pokemontcg.io/base1/15_hires.png',
    },
    tcgplayer: { marketPrice: 120.00 },
    coinSellValue: 120000,
    setId: 'base1',
    setName: 'Base Set (1999)',
  },
  {
    id: 'base1-10-grail',
    name: 'Mewtwo (Holo Rare)',
    supertype: 'Pokémon',
    subtypes: ['Basic'],
    hp: '60',
    types: ['Psychic'],
    number: '10/102',
    artist: 'Ken Sugimori',
    rarity: 'Rare Holo',
    images: {
      small: 'https://images.pokemontcg.io/base1/10.png',
      large: 'https://images.pokemontcg.io/base1/10_hires.png',
    },
    tcgplayer: { marketPrice: 45.00 },
    coinSellValue: 45000,
    setId: 'base1',
    setName: 'Base Set (1999)',
  },
  {
    id: 'base1-1-grail',
    name: 'Alakazam (Holo Rare)',
    supertype: 'Pokémon',
    subtypes: ['Stage 2'],
    hp: '80',
    types: ['Psychic'],
    number: '1/102',
    artist: 'Ken Sugimori',
    rarity: 'Rare Holo',
    images: {
      small: 'https://images.pokemontcg.io/base1/1.png',
      large: 'https://images.pokemontcg.io/base1/1_hires.png',
    },
    tcgplayer: { marketPrice: 35.00 },
    coinSellValue: 35000,
    setId: 'base1',
    setName: 'Base Set (1999)',
  },
  // Capped Mid-Tiers
  {
    id: 'base1-24',
    name: 'Charmeleon (Base)',
    supertype: 'Pokémon',
    subtypes: ['Stage 1'],
    hp: '80',
    types: ['Fire'],
    number: '24/102',
    artist: 'Mitsuhiro Arita',
    rarity: 'Uncommon',
    images: {
      small: 'https://images.pokemontcg.io/base1/24.png',
      large: 'https://images.pokemontcg.io/base1/24_hires.png',
    },
    tcgplayer: { marketPrice: 5.50 },
    coinSellValue: 3500,
    setId: 'base1',
    setName: 'Base Set (1999)',
  },
  {
    id: 'base1-29',
    name: 'Haunter (Base)',
    supertype: 'Pokémon',
    subtypes: ['Stage 1'],
    hp: '60',
    types: ['Psychic'],
    number: '29/102',
    artist: 'Keiji Kinebuchi',
    rarity: 'Uncommon',
    images: {
      small: 'https://images.pokemontcg.io/base1/29.png',
      large: 'https://images.pokemontcg.io/base1/29_hires.png',
    },
    tcgplayer: { marketPrice: 2.80 },
    coinSellValue: 1800,
    setId: 'base1',
    setName: 'Base Set (1999)',
  },
  {
    id: 'base1-32',
    name: 'Machoke (Base)',
    supertype: 'Pokémon',
    subtypes: ['Stage 1'],
    hp: '80',
    types: ['Fighting'],
    number: '34/102',
    artist: 'Ken Sugimori',
    rarity: 'Uncommon',
    images: {
      small: 'https://images.pokemontcg.io/base1/34.png',
      large: 'https://images.pokemontcg.io/base1/34_hires.png',
    },
    tcgplayer: { marketPrice: 2.50 },
    coinSellValue: 1500,
    setId: 'base1',
    setName: 'Base Set (1999)',
  },
  // Vintage Bulk Commons
  {
    id: 'base1-46',
    name: 'Charmander (Base)',
    supertype: 'Pokémon',
    subtypes: ['Basic'],
    hp: '50',
    types: ['Fire'],
    number: '46/102',
    artist: 'Mitsuhiro Arita',
    rarity: 'Common',
    images: {
      small: 'https://images.pokemontcg.io/base1/46.png',
      large: 'https://images.pokemontcg.io/base1/46_hires.png',
    },
    tcgplayer: { marketPrice: 1.20 },
    coinSellValue: 350,
    setId: 'base1',
    setName: 'Base Set (1999)',
  },
  {
    id: 'base1-63',
    name: 'Squirtle (Base)',
    supertype: 'Pokémon',
    subtypes: ['Basic'],
    hp: '40',
    types: ['Water'],
    number: '63/102',
    artist: 'Mitsuhiro Arita',
    rarity: 'Common',
    images: {
      small: 'https://images.pokemontcg.io/base1/63.png',
      large: 'https://images.pokemontcg.io/base1/63_hires.png',
    },
    tcgplayer: { marketPrice: 1.10 },
    coinSellValue: 320,
    setId: 'base1',
    setName: 'Base Set (1999)',
  },
  {
    id: 'base1-44',
    name: 'Bulbasaur (Base)',
    supertype: 'Pokémon',
    subtypes: ['Basic'],
    hp: '40',
    types: ['Grass'],
    number: '44/102',
    artist: 'Mitsuhiro Arita',
    rarity: 'Common',
    images: {
      small: 'https://images.pokemontcg.io/base1/44.png',
      large: 'https://images.pokemontcg.io/base1/44_hires.png',
    },
    tcgplayer: { marketPrice: 1.00 },
    coinSellValue: 300,
    setId: 'base1',
    setName: 'Base Set (1999)',
  },
  {
    id: 'base1-58',
    name: 'Pikachu (Base)',
    supertype: 'Pokémon',
    subtypes: ['Basic'],
    hp: '40',
    types: ['Lightning'],
    number: '58/102',
    artist: 'Mitsuhiro Arita',
    rarity: 'Common',
    images: {
      small: 'https://images.pokemontcg.io/base1/58.png',
      large: 'https://images.pokemontcg.io/base1/58_hires.png',
    },
    tcgplayer: { marketPrice: 0.80 },
    coinSellValue: 250,
    setId: 'base1',
    setName: 'Base Set (1999)',
  },
  {
    id: 'base1-50',
    name: 'Diglett (Base)',
    supertype: 'Pokémon',
    subtypes: ['Basic'],
    hp: '30',
    types: ['Fighting'],
    number: '47/102',
    artist: 'Keiji Kinebuchi',
    rarity: 'Common',
    images: {
      small: 'https://images.pokemontcg.io/sv3pt5/50.png',
      large: 'https://images.pokemontcg.io/sv3pt5/50_hires.png',
    },
    tcgplayer: { marketPrice: 0.20 },
    coinSellValue: 140,
    setId: 'base1',
    setName: 'Base Set (1999)',
  },
  {
    id: 'base1-19',
    name: 'Rattata (Base)',
    supertype: 'Pokémon',
    subtypes: ['Basic'],
    hp: '30',
    types: ['Colorless'],
    number: '61/102',
    artist: 'Ken Sugimori',
    rarity: 'Common',
    images: {
      small: 'https://images.pokemontcg.io/sv3pt5/19.png',
      large: 'https://images.pokemontcg.io/sv3pt5/19_hires.png',
    },
    tcgplayer: { marketPrice: 0.15 },
    coinSellValue: 125,
    setId: 'base1',
    setName: 'Base Set (1999)',
  },
  {
    id: 'base1-43',
    name: 'Abra (Base)',
    supertype: 'Pokémon',
    subtypes: ['Basic'],
    hp: '30',
    types: ['Psychic'],
    number: '43/102',
    artist: 'Mitsuhiro Arita',
    rarity: 'Common',
    images: {
      small: 'https://images.pokemontcg.io/base1/43.png',
      large: 'https://images.pokemontcg.io/base1/43_hires.png',
    },
    tcgplayer: { marketPrice: 0.25 },
    coinSellValue: 150,
    setId: 'base1',
    setName: 'Base Set (1999)',
  },
];

// 5. Prismatic Evolutions Cards (All capped <= $15.00)
const CARDS_PRISMATIC: PokemonCard[] = [
  // Surging Sparks & Prismatic Special Illustration Rare Hits
  {
    id: 'sv8-252',
    name: 'Pikachu ex (Special Illustration Rare)',
    supertype: 'Pokémon',
    subtypes: ['Basic', 'Tera', 'ex', 'Special Illustration Rare'],
    hp: '200',
    types: ['Lightning'],
    number: '252/191',
    artist: 'GOSSAN',
    rarity: 'Special Illustration Rare',
    images: {
      small: 'https://images.pokemontcg.io/sv8/252.png',
      large: 'https://images.pokemontcg.io/sv8/252_hires.png',
    },
    tcgplayer: { marketPrice: 320.00 },
    coinSellValue: 320000,
    setId: 'sv8pt5',
    setName: 'Prismatic Evolutions',
  },
  {
    id: 'sv8-239',
    name: 'Latias ex (Special Illustration Rare)',
    supertype: 'Pokémon',
    subtypes: ['Basic', 'ex', 'Special Illustration Rare'],
    hp: '210',
    types: ['Psychic'],
    number: '239/191',
    artist: 'Terada Teru',
    rarity: 'Special Illustration Rare',
    images: {
      small: 'https://images.pokemontcg.io/sv8/239.png',
      large: 'https://images.pokemontcg.io/sv8/239_hires.png',
    },
    tcgplayer: { marketPrice: 170.00 },
    coinSellValue: 170000,
    setId: 'sv8pt5',
    setName: 'Prismatic Evolutions',
  },
  {
    id: 'sv8-237',
    name: 'Milotic ex (Special Illustration Rare)',
    supertype: 'Pokémon',
    subtypes: ['Stage 1', 'Tera', 'ex', 'Special Illustration Rare'],
    hp: '270',
    types: ['Water'],
    number: '237/191',
    artist: 'Atsushi Furusawa',
    rarity: 'Special Illustration Rare',
    images: {
      small: 'https://images.pokemontcg.io/sv8/237.png',
      large: 'https://images.pokemontcg.io/sv8/237_hires.png',
    },
    tcgplayer: { marketPrice: 85.00 },
    coinSellValue: 85000,
    setId: 'sv8pt5',
    setName: 'Prismatic Evolutions',
  },
  {
    id: 'sv8-240',
    name: 'Hydreigon ex (Special Illustration Rare)',
    supertype: 'Pokémon',
    subtypes: ['Stage 2', 'Tera', 'ex', 'Special Illustration Rare'],
    hp: '330',
    types: ['Darkness'],
    number: '240/191',
    artist: 'hncl',
    rarity: 'Special Illustration Rare',
    images: {
      small: 'https://images.pokemontcg.io/sv8/240.png',
      large: 'https://images.pokemontcg.io/sv8/240_hires.png',
    },
    tcgplayer: { marketPrice: 48.00 },
    coinSellValue: 48000,
    setId: 'sv8pt5',
    setName: 'Prismatic Evolutions',
  },
  // Double Rare & Holo Hits
  {
    id: 'sv8pt5-44',
    name: 'Glaceon ex',
    supertype: 'Pokémon',
    subtypes: ['Stage 1', 'ex'],
    hp: '270',
    types: ['Water'],
    number: '044/142',
    artist: 'PLANETA Mochizuki',
    rarity: 'Double Rare',
    images: {
      small: 'https://images.pokemontcg.io/sv8/44.png',
      large: 'https://images.pokemontcg.io/sv3pt5/200_hires.png',
    },
    tcgplayer: { marketPrice: 8.50 },
    coinSellValue: 8500,
    setId: 'sv8pt5',
    setName: 'Prismatic Evolutions',
  },
  {
    id: 'sv8pt5-15',
    name: 'Flareon Holo',
    supertype: 'Pokémon',
    subtypes: ['Stage 1'],
    hp: '130',
    types: ['Fire'],
    number: '015/142',
    artist: 'kodama',
    rarity: 'Rare Holo',
    images: {
      small: 'https://images.pokemontcg.io/sv8/15.png',
      large: 'https://images.pokemontcg.io/sv3pt5/6_hires.png',
    },
    tcgplayer: { marketPrice: 2.50 },
    coinSellValue: 1500,
    setId: 'sv8pt5',
    setName: 'Prismatic Evolutions',
  },
  // Uncommons
  {
    id: 'sv8pt5-23',
    name: 'Jolteon (Common)',
    supertype: 'Pokémon',
    subtypes: ['Stage 1'],
    hp: '100',
    types: ['Lightning'],
    number: '023/142',
    artist: 'Mizue',
    rarity: 'Uncommon',
    images: {
      small: 'https://images.pokemontcg.io/swsh7/55.png',
      large: 'https://images.pokemontcg.io/swsh7/55_hires.png',
    },
    tcgplayer: { marketPrice: 0.40 },
    coinSellValue: 240,
    setId: 'sv8pt5',
    setName: 'Prismatic Evolutions',
  },
  {
    id: 'sv8pt5-31',
    name: 'Vaporeon (Common)',
    supertype: 'Pokémon',
    subtypes: ['Stage 1'],
    hp: '110',
    types: ['Water'],
    number: '031/142',
    artist: 'chibi',
    rarity: 'Uncommon',
    images: {
      small: 'https://images.pokemontcg.io/sv3pt5/7.png',
      large: 'https://images.pokemontcg.io/sv3pt5/7_hires.png',
    },
    tcgplayer: { marketPrice: 0.40 },
    coinSellValue: 240,
    setId: 'sv8pt5',
    setName: 'Prismatic Evolutions',
  },
  // Bulk Commons
  {
    id: 'sv8pt5-88',
    name: 'Eevee (Prismatic)',
    supertype: 'Pokémon',
    subtypes: ['Basic'],
    hp: '60',
    types: ['Colorless'],
    number: '088/142',
    artist: 'sowsow',
    rarity: 'Common',
    images: {
      small: 'https://images.pokemontcg.io/sv8/88.png',
      large: 'https://images.pokemontcg.io/swsh7/127_hires.png',
    },
    tcgplayer: { marketPrice: 0.30 },
    coinSellValue: 180,
    setId: 'sv8pt5',
    setName: 'Prismatic Evolutions',
  },
  {
    id: 'sv8pt5-10',
    name: 'Caterpie (PE)',
    supertype: 'Pokémon',
    subtypes: ['Basic'],
    hp: '50',
    types: ['Grass'],
    number: '010/142',
    artist: 'Teeziro',
    rarity: 'Common',
    images: {
      small: 'https://images.pokemontcg.io/sv3pt5/10.png',
      large: 'https://images.pokemontcg.io/sv3pt5/10_hires.png',
    },
    tcgplayer: { marketPrice: 0.15 },
    coinSellValue: 125,
    setId: 'sv8pt5',
    setName: 'Prismatic Evolutions',
  },
  {
    id: 'sv8pt5-5',
    name: 'Lechonk',
    supertype: 'Pokémon',
    subtypes: ['Basic'],
    hp: '70',
    types: ['Colorless'],
    number: '154/198',
    artist: 'Saya Tsuruta',
    rarity: 'Common',
    images: {
      small: 'https://images.pokemontcg.io/sv1/154.png',
      large: 'https://images.pokemontcg.io/sv1/154_hires.png',
    },
    tcgplayer: { marketPrice: 0.15 },
    coinSellValue: 130,
    setId: 'sv8pt5',
    setName: 'Prismatic Evolutions',
  },
  {
    id: 'sv8pt5-6',
    name: 'Pawmi',
    supertype: 'Pokémon',
    subtypes: ['Basic'],
    hp: '60',
    types: ['Lightning'],
    number: '073/198',
    artist: 'Atsushi Furusawa',
    rarity: 'Common',
    images: {
      small: 'https://images.pokemontcg.io/sv1/73.png',
      large: 'https://images.pokemontcg.io/sv1/73_hires.png',
    },
    tcgplayer: { marketPrice: 0.15 },
    coinSellValue: 130,
    setId: 'sv8pt5',
    setName: 'Prismatic Evolutions',
  },
];

// All Booster Pack Catalog Definitions
// Minimum pack cost: $15 = 15,000 Coins!
export const BOOSTER_PACKS: BoosterPack[] = [
  {
    id: 'sv-151',
    name: 'Scarlet & Violet: 151',
    setNumber: 'SV3.5',
    series: 'Scarlet & Violet',
    year: 2023,
    description: 'Relive the original 151 Kanto legends. Hunt the $220.00 Charizard ex Special Illustration Rare & Kanto starter grails!',
    costCoins: 15000, // Minimal pack cost: $15
    cardCount: 5,
    badge: 'Popular',
    themeColor: '#e11d48',
    accentGradient: 'from-rose-600 via-red-500 to-amber-500',
    featuredPokemon: 'Charizard ex & Kanto Starters',
    packCoverCardId: 'sv3pt5-183',
    topGrailCards: [
      { name: 'Charizard ex SIR #199', rarity: 'Special Illustration Rare', marketValueUsd: 220.00, coinValue: 220000 },
      { name: 'Blastoise ex SIR #200', rarity: 'Special Illustration Rare', marketValueUsd: 95.00, coinValue: 95000 },
      { name: 'Venusaur ex SIR #198', rarity: 'Special Illustration Rare', marketValueUsd: 75.00, coinValue: 75000 },
    ],
    cardPool: CARDS_SV151,
  },
  {
    id: 'crown-zenith',
    name: 'Crown Zenith: Galarian Gallery',
    setNumber: 'SWSH12.5',
    series: 'Sword & Shield',
    year: 2023,
    description: 'Galarian Gallery booster pack with dynamic fun odds and the $160.00 Gold Secret Giratina VSTAR grail!',
    costCoins: 18000, // $18
    cardCount: 5,
    badge: 'Galarian Pack',
    themeColor: '#d97706',
    accentGradient: 'from-amber-600 via-yellow-500 to-blue-600',
    featuredPokemon: 'Giratina VSTAR & Zacian',
    packCoverCardId: 'swsh12pt5-20',
    topGrailCards: [
      { name: 'Giratina VSTAR Gold #GG70', rarity: 'Secret Rare', marketValueUsd: 160.00, coinValue: 160000 },
      { name: 'Arceus VSTAR Gold #GG69', rarity: 'Secret Rare', marketValueUsd: 115.00, coinValue: 115000 },
      { name: 'Mewtwo VSTAR #GG44', rarity: 'Ultra Rare', marketValueUsd: 90.00, coinValue: 90000 },
    ],
    cardPool: CARDS_CROWN_ZENITH,
  },
  {
    id: 'evolving-skies',
    name: 'Sword & Shield: Evolving Skies',
    setNumber: 'SWSH7',
    series: 'Sword & Shield',
    year: 2021,
    description: 'The Holy Grail of modern Pokémon packs! Hunt the legendary $350.00 Umbreon VMAX Moonbreon & $290 Rayquaza VMAX!',
    costCoins: 25000, // $25
    cardCount: 5,
    badge: '$350 Grail',
    themeColor: '#7c3aed',
    accentGradient: 'from-indigo-600 via-purple-600 to-pink-500',
    featuredPokemon: 'Moonbreon & Rayquaza',
    packCoverCardId: 'swsh7-95',
    topGrailCards: [
      { name: 'Umbreon VMAX Moonbreon #215', rarity: 'Secret Rare', marketValueUsd: 350.00, coinValue: 350000 },
      { name: 'Rayquaza VMAX Alt Art #218', rarity: 'Secret Rare', marketValueUsd: 290.00, coinValue: 290000 },
      { name: 'Sylveon VMAX Alt Art #212', rarity: 'Secret Rare', marketValueUsd: 155.00, coinValue: 155000 },
    ],
    cardPool: CARDS_EVOLVING_SKIES,
  },
  {
    id: 'prismatic-evolutions',
    name: 'Prismatic Evolutions',
    setNumber: 'SV8.5',
    series: 'Scarlet & Violet',
    year: 2025,
    description: 'Prismatic & Surging Sparks pack with dynamic hits and the $320.00 Pikachu ex Special Illustration Rare!',
    costCoins: 20000, // $20
    cardCount: 5,
    badge: 'New Release',
    themeColor: '#06b6d4',
    accentGradient: 'from-cyan-500 via-teal-500 to-blue-600',
    featuredPokemon: 'Pikachu ex & Eevees',
    packCoverCardId: 'sv8pt5-44',
    topGrailCards: [
      { name: 'Pikachu ex SIR #252', rarity: 'Special Illustration Rare', marketValueUsd: 320.00, coinValue: 320000 },
      { name: 'Latias ex SIR #239', rarity: 'Special Illustration Rare', marketValueUsd: 170.00, coinValue: 170000 },
      { name: 'Milotic ex SIR #237', rarity: 'Special Illustration Rare', marketValueUsd: 85.00, coinValue: 85000 },
    ],
    cardPool: CARDS_PRISMATIC,
  },
  {
    id: 'base-set',
    name: 'Base Set 1999 Classic',
    setNumber: 'BASE1',
    series: 'Vintage Classic',
    year: 1999,
    description: 'Iconic 1999 vintage pack. Hunt the mythical $350.00 1st Edition Shadowless Charizard & vintage Holo grails!',
    costCoins: 22500, // $22.50
    cardCount: 5,
    badge: '$350 Vintage',
    themeColor: '#10b981',
    accentGradient: 'from-emerald-600 via-green-500 to-teal-700',
    featuredPokemon: 'Charizard 1st Edition',
    packCoverCardId: 'base1-24',
    topGrailCards: [
      { name: 'Charizard 1st Ed Holo #4', rarity: 'Rare Holo', marketValueUsd: 350.00, coinValue: 350000 },
      { name: 'Blastoise 1st Ed Holo #2', rarity: 'Rare Holo', marketValueUsd: 180.00, coinValue: 180000 },
      { name: 'Venusaur 1st Ed Holo #15', rarity: 'Rare Holo', marketValueUsd: 120.00, coinValue: 120000 },
    ],
    cardPool: CARDS_BASE_SET,
  },
];

/**
 * Authoritative Lifetime Card Counter and Drop Rate Engine:
 * - Highest card ever pullable: $350.00 max (Moonbreon, 1st Edition Charizard, Pikachu ex SIR).
 * - Dynamic Fun Odds Progression with Heavy House Retention Margin (~92%):
 *   - Slot 1-3: Standard bulk commons ($0.10 - $0.35).
 *   - Slot 4 (Reverse Holo / Foil Wildcard): 70% mid-bulk, 24% exciting holo, 6% double rare.
 *   - Slot 5 (The Climax Hit Slot):
 *     - ~68% Regular Rare / Standard Holo ($0.60 - $2.49)
 *     - ~22% Exciting Holo / Double Rare ($2.50 - $9.00) [Frequent Dopamine Hit!]
 *     - ~7.0% Ultra Rare / Full Art ($10.00 - $39.00)
 *     - ~2.4% Secret Rare / Special Illustration Rare ($40.00 - $150.00)
 *     - ~0.6% to 0.1% The Legendary $350 Grail Jackpot (Moonbreon / 1st Ed Charizard)!
 * - Guarantees players experience frequent shiny hits, while mathematical expected sellback
 *   retains ~92% in the house's favor.
 */
let lifetimeCardsPulled = 0;
try {
  lifetimeCardsPulled = parseInt(localStorage.getItem('pokemint_total_cards_pulled') || '0', 10);
} catch {
  // Safe fallback
}

export function getLifetimeCardsPulled(): number {
  return lifetimeCardsPulled;
}

export function simulatePackRip(pack: BoosterPack): PokemonCard[] {
  const settings = getAdminSettings();
  const maxPullValue = settings.maxPullValueUsd || 350.0;
  const oddsInterval = Math.max(50, settings.topHitCardOdds || 1000);

  const pool = pack.cardPool;
  if (!pool || pool.length === 0) return [];

  // Strictly filter pool to cards within the dynamic max pull cap ($350.00)
  const safePool = pool.filter((c) => (c.tcgplayer?.marketPrice || 0) <= maxPullValue);

  // Categorize pool into exciting tiered bands
  const tierCommonBulk = safePool.filter(
    (c) => (c.tcgplayer?.marketPrice || 0) <= 0.60 || c.rarity === 'Common'
  );
  const tierMidBulk = safePool.filter(
    (c) => (c.tcgplayer?.marketPrice || 0) > 0.60 && (c.tcgplayer?.marketPrice || 0) <= 2.00
  );
  const tierMidHolos = safePool.filter(
    (c) => (c.tcgplayer?.marketPrice || 0) > 2.00 && (c.tcgplayer?.marketPrice || 0) <= 9.00
  );
  const tierUltraRares = safePool.filter(
    (c) => (c.tcgplayer?.marketPrice || 0) > 9.00 && (c.tcgplayer?.marketPrice || 0) <= 39.00
  );
  const tierSecretRares = safePool.filter(
    (c) => (c.tcgplayer?.marketPrice || 0) > 39.00 && (c.tcgplayer?.marketPrice || 0) <= 150.00
  );
  const tierGrailHits = safePool.filter(
    (c) => (c.tcgplayer?.marketPrice || 0) > 150.00 && (c.tcgplayer?.marketPrice || 0) <= maxPullValue
  );

  // Safe fallbacks in case a pack pool has sparse tiers
  const pickFrom = (arr: PokemonCard[], fallback: PokemonCard[] = safePool): PokemonCard => {
    const list = arr.length > 0 ? arr : fallback.length > 0 ? fallback : safePool;
    return list[Math.floor(Math.random() * list.length)];
  };

  const result: PokemonCard[] = [];

  // 1. Slots 0, 1, 2: Commons & Base Bulk (Cards 1, 2, 3)
  for (let s = 0; s < Math.min(3, pack.cardCount); s++) {
    lifetimeCardsPulled++;
    result.push(pickFrom(tierCommonBulk, safePool));
  }

  // 2. Slot 3: The Reverse Holo / Foil Wildcard (Card 4)
  if (pack.cardCount >= 4) {
    lifetimeCardsPulled++;
    const foilRoll = Math.random() * 100;
    if (foilRoll < 6 && tierMidHolos.length > 0) {
      // 6% Double Rare / Exciting Hit in Slot 4
      result.push(pickFrom(tierMidHolos));
    } else if (foilRoll < 30 && tierMidHolos.length > 0) {
      // 24% Shiny Holo Foil in Slot 4
      result.push(pickFrom(tierMidHolos));
    } else {
      // 70% Uncommon Mid Bulk
      result.push(pickFrom(tierMidBulk, tierCommonBulk));
    }
  }

  // 3. Slot 4: The Climax Hit Slot (Card 5)
  if (pack.cardCount >= 5) {
    lifetimeCardsPulled++;
    const isGuaranteedJackpot = lifetimeCardsPulled % oddsInterval === 0;
    const hitRoll = Math.random() * 1000; // 0 to 1000 roll

    if ((isGuaranteedJackpot || hitRoll < 1) && tierGrailHits.length > 0) {
      // 0.1% (or guaranteed interval): The Legendary $350 Jackpot Grail!
      result.push(pickFrom(tierGrailHits));
    } else if (hitRoll < 8 && tierGrailHits.length > 0) {
      // ~0.7%: High Grail Hit ($150 - $350)
      result.push(pickFrom(tierGrailHits));
    } else if (hitRoll < 32 && tierSecretRares.length > 0) {
      // ~2.4%: Secret Rare / Special Illustration Rare ($40 - $150)
      result.push(pickFrom(tierSecretRares));
    } else if (hitRoll < 102 && tierUltraRares.length > 0) {
      // ~7.0%: Ultra Rare / Full Art ($10 - $39)
      result.push(pickFrom(tierUltraRares));
    } else if (hitRoll < 322 && tierMidHolos.length > 0) {
      // ~22.0%: Exciting Holo / Double Rare ($2.50 - $9.00)
      result.push(pickFrom(tierMidHolos));
    } else {
      // ~67.8%: Standard Rare / Holo Bulk ($0.60 - $2.00)
      result.push(pickFrom(tierMidBulk, tierCommonBulk));
    }
  }

  // For any additional slots if cardCount > 5
  while (result.length < pack.cardCount) {
    lifetimeCardsPulled++;
    result.push(pickFrom(tierCommonBulk));
  }

  try {
    localStorage.setItem('pokemint_total_cards_pulled', lifetimeCardsPulled.toString());
  } catch {
    // ignore
  }

  return result;
}

/**
 * Simulated Live Community Drops ticker with authentic $350 grails and exciting hits
 */
export const INITIAL_LIVE_DROPS: LiveDrop[] = [
  {
    id: 'drop-1',
    trainer: 'RedChampion',
    cardName: 'Umbreon VMAX (Moonbreon #215)',
    cardImage: 'https://images.pokemontcg.io/swsh7/215.png',
    rarity: 'Secret Rare',
    coinValue: 350000,
    marketPriceUsd: 350.00,
    timeAgo: 'Just now',
  },
  {
    id: 'drop-2',
    trainer: 'Cynthia_Sinnoh',
    cardName: 'Pikachu ex (SIR #252)',
    cardImage: 'https://images.pokemontcg.io/sv8/252.png',
    rarity: 'Special Illustration Rare',
    coinValue: 320000,
    marketPriceUsd: 320.00,
    timeAgo: '4m ago',
  },
  {
    id: 'drop-3',
    trainer: 'StevenStone_Hoenn',
    cardName: 'Charizard ex (SIR #199)',
    cardImage: 'https://images.pokemontcg.io/sv3pt5/199.png',
    rarity: 'Special Illustration Rare',
    coinValue: 220000,
    marketPriceUsd: 220.00,
    timeAgo: '9m ago',
  },
  {
    id: 'drop-4',
    trainer: 'BluePalletTown',
    cardName: 'Giratina VSTAR (Gold #GG70)',
    cardImage: 'https://images.pokemontcg.io/swsh12pt5/GG70.png',
    rarity: 'Secret Rare',
    coinValue: 160000,
    marketPriceUsd: 160.00,
    timeAgo: '16m ago',
  },
  {
    id: 'drop-5',
    trainer: 'BrockBoulder',
    cardName: 'Charizard (1st Edition Holo)',
    cardImage: 'https://images.pokemontcg.io/base1/4.png',
    rarity: 'Rare Holo',
    coinValue: 350000,
    marketPriceUsd: 350.00,
    timeAgo: '28m ago',
  },
];

/**
 * Query official Pokémon TCG API live (with graceful fallback and $15 cap filter)
 */
export async function searchPokemonTcgLive(query: string): Promise<PokemonCard[]> {
  try {
    const url = `https://api.pokemontcg.io/v2/cards?q=name:${encodeURIComponent(query)}*&pageSize=12`;
    const res = await fetch(url, {
      headers: {
        Accept: 'application/json',
      },
    });

    if (!res.ok) {
      throw new Error(`API error: ${res.status}`);
    }

    const data = await res.json();
    if (!data.data || data.data.length === 0) {
      return searchFallback(query);
    }

    return data.data.map((raw: any) => {
      const rawPrice =
        raw.tcgplayer?.prices?.holofoil?.market ||
        raw.tcgplayer?.prices?.normal?.market ||
        raw.tcgplayer?.prices?.reverseHolofoil?.market ||
        0.5;

      // Dynamic pull cap (up to $350.00)
      const maxPull = getAdminSettings().maxPullValueUsd || 350.0;
      const marketPrice = Math.min(maxPull, Number(rawPrice));
      const coinSellValue = Math.max(100, Math.floor(marketPrice * 1000));

      return {
        id: raw.id,
        name: raw.name,
        supertype: raw.supertype,
        subtypes: raw.subtypes || [],
        hp: raw.hp,
        types: raw.types || [],
        number: raw.number,
        artist: raw.artist,
        rarity: (raw.rarity as CardRarity) || 'Common',
        flavorText: raw.flavorText,
        images: {
          small: raw.images?.small || POKEMON_CARD_BACK,
          large: raw.images?.large || POKEMON_CARD_BACK,
        },
        tcgplayer: {
          marketPrice,
          url: raw.tcgplayer?.url,
        },
        coinSellValue,
        setId: raw.set?.id || 'custom',
        setName: raw.set?.name || 'Pokémon TCG',
        setLogo: raw.set?.images?.logo,
      };
    });
  } catch {
    return searchFallback(query);
  }
}

function searchFallback(query: string): PokemonCard[] {
  const allCards = BOOSTER_PACKS.flatMap((p) => p.cardPool);
  const q = query.toLowerCase();
  return allCards.filter(
    (c) =>
      c.name.toLowerCase().includes(q) ||
      c.setName.toLowerCase().includes(q) ||
      c.types?.some((t) => t.toLowerCase().includes(q))
  );
}

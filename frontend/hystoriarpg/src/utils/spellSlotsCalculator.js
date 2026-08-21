// Tabelas de progressão de Spell Slots do D&D 5e (2024)

const FULL_CASTER_SLOTS = [
  // Nível 0 não existe
  [],
  [2], // L1
  [3], // L2
  [4, 2], // L3
  [4, 3], // L4
  [4, 3, 2], // L5
  [4, 3, 3], // L6
  [4, 3, 3, 1], // L7
  [4, 3, 3, 2], // L8
  [4, 3, 3, 3, 1], // L9
  [4, 3, 3, 3, 2], // L10
  [4, 3, 3, 3, 2, 1], // L11
  [4, 3, 3, 3, 2, 1], // L12
  [4, 3, 3, 3, 2, 1, 1], // L13
  [4, 3, 3, 3, 2, 1, 1], // L14
  [4, 3, 3, 3, 2, 1, 1, 1], // L15
  [4, 3, 3, 3, 2, 1, 1, 1], // L16
  [4, 3, 3, 3, 2, 1, 1, 1, 1], // L17
  [4, 3, 3, 3, 3, 1, 1, 1, 1], // L18
  [4, 3, 3, 3, 3, 2, 1, 1, 1], // L19
  [4, 3, 3, 3, 3, 2, 2, 1, 1]  // L20
];

const HALF_CASTER_SLOTS = [
  // Paladinos e Patrulheiros no 2024 ganham magia no L1
  [],
  [2], // L1
  [2], // L2
  [3], // L3
  [3], // L4
  [4, 2], // L5
  [4, 2], // L6
  [4, 3], // L7
  [4, 3], // L8
  [4, 3, 2], // L9
  [4, 3, 2], // L10
  [4, 3, 3], // L11
  [4, 3, 3], // L12
  [4, 3, 3, 1], // L13
  [4, 3, 3, 1], // L14
  [4, 3, 3, 2], // L15
  [4, 3, 3, 2], // L16
  [4, 3, 3, 3, 1], // L17
  [4, 3, 3, 3, 1], // L18
  [4, 3, 3, 3, 2], // L19
  [4, 3, 3, 3, 2]  // L20
];

const WARLOCK_SLOTS = [
  [],
  [1], // L1 (1x Lv1)
  [2], // L2 (2x Lv1)
  [0, 2], // L3 (2x Lv2)
  [0, 2], // L4 (2x Lv2)
  [0, 0, 2], // L5 (2x Lv3)
  [0, 0, 2], // L6
  [0, 0, 0, 2], // L7 (2x Lv4)
  [0, 0, 0, 2], // L8
  [0, 0, 0, 0, 2], // L9 (2x Lv5)
  [0, 0, 0, 0, 2], // L10
  [0, 0, 0, 0, 3], // L11 (3x Lv5)
  [0, 0, 0, 0, 3], // L12
  [0, 0, 0, 0, 3], // L13
  [0, 0, 0, 0, 3], // L14
  [0, 0, 0, 0, 3], // L15
  [0, 0, 0, 0, 3], // L16
  [0, 0, 0, 0, 4], // L17 (4x Lv5)
  [0, 0, 0, 0, 4], // L18
  [0, 0, 0, 0, 4], // L19
  [0, 0, 0, 0, 4]  // L20
];

const FULL_CASTERS = ["Bardo", "Clérigo", "Druida", "Feiticeiro", "Mago"];
const HALF_CASTERS = ["Paladino", "Patrulheiro", "Artífice"]; // Artífice costuma seguir meia progressão arredondada pra cima no 5e antigo, mas usaremos Half Caster
const PACT_MAGIC = ["Bruxo"];

export function calculateSpellSlots(classesArray, totalLevel) {
  if (!classesArray || classesArray.length === 0) return [];
  
  const mainClass = classesArray[0].name;
  const level = Math.min(20, Math.max(1, totalLevel));

  if (FULL_CASTERS.includes(mainClass)) {
    return FULL_CASTER_SLOTS[level] || [];
  } else if (HALF_CASTERS.includes(mainClass)) {
    return HALF_CASTER_SLOTS[level] || [];
  } else if (PACT_MAGIC.includes(mainClass)) {
    return WARLOCK_SLOTS[level] || [];
  }

  // Se for Guerreiro, Ladino, Monge ou Bárbaro sem multiclasse (ou subclasses genéricas não mapeadas)
  return [];
}

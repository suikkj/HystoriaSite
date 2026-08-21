import React, { useState } from 'react';
import styles from './Tabs.module.css';
import { FaDiceD20, FaMagic } from 'react-icons/fa';

const SpellsTab = ({ ficha, onRoll }) => {
  const [selectedSpell, setSelectedSpell] = useState(null);
  
  // Mock de magias e slots
  const spells = ficha.spells_known || [
    { name: 'Míssil Mágico', level: 1, school: 'Evocação', isAttack: true, description: 'Cria três dardos mágicos que acertam alvos.' },
    { name: 'Bola de Fogo', level: 3, school: 'Evocação', isAttack: false, description: 'Uma explosão de fogo causa 8d6 de dano de fogo num raio de 6 metros.' },
  ];

  // Slot states mock. In a real app we'd get these from the backend and sync them
  const [slots, setSlots] = useState({
    1: { total: 4, used: 1 },
    2: { total: 3, used: 0 },
    3: { total: 2, used: 0 }
  });

  const castingStat = ficha.classes?.[0]?.name === 'Mago' ? 'Inteligência' : 'Carisma';
  const castingMod = Math.floor(((ficha.abilities?.[castingStat] || 10) - 10) / 2);
  const pb = ficha.proficiency_bonus || 2;
  const spellAttackBonus = castingMod + pb;
  const spellSaveDC = 8 + castingMod + pb;

  const handleCastClick = (spell) => {
    setSelectedSpell(spell);
  };

  const confirmCast = (levelToUse) => {
    if (slots[levelToUse] && slots[levelToUse].used < slots[levelToUse].total) {
      setSlots({
        ...slots,
        [levelToUse]: { ...slots[levelToUse], used: slots[levelToUse].used + 1 }
      });
      
      // Fecha o modal
      const spellName = selectedSpell.name;
      setSelectedSpell(null);

      // Rola dado se for ataque
      if (selectedSpell.isAttack) {
        setTimeout(() => {
           const d20 = Math.floor(Math.random() * 20) + 1;
           onRoll(d20 + spellAttackBonus, `Magia: ${spellName} (Upcast: Nível ${levelToUse}) | Rolado: ${d20} + ${spellAttackBonus}`);
        }, 100);
      } else {
        // Se não for ataque (save), apenas notifica ou rola dano (simplificado para apenas mostrar mensagem)
        alert(`Você conjurou ${spellName} no nível ${levelToUse}! (Alvos devem rolar Save contra CD ${spellSaveDC})`);
      }
    } else {
      alert('Sem espaços de magia suficientes neste nível!');
    }
  };

  return (
    <div className={styles.tabContent}>
      <div className={styles.spellsHeader}>
        <div className={styles.spellStats}>
          <div className={styles.statBox}>
            <span className={styles.statLabel}>Bônus de Ataque</span>
            <span className={styles.statValue}>+{spellAttackBonus}</span>
          </div>
          <div className={styles.statBox}>
            <span className={styles.statLabel}>CD de Magia</span>
            <span className={styles.statValue}>{spellSaveDC}</span>
          </div>
        </div>
      </div>

      <h2 className={styles.tabTitle}>Espaços de Magia (Spell Slots)</h2>
      <div className={styles.slotsGrid}>
        {Object.keys(slots).map(level => (
          <div key={level} className={styles.slotLevelBox}>
            <span className={styles.slotLevelLabel}>Nível {level}</span>
            <div className={styles.slotCheckboxes}>
              {[...Array(slots[level].total)].map((_, i) => (
                <div 
                  key={i} 
                  className={`${styles.slotCheckbox} ${i < slots[level].used ? styles.used : ''}`}
                  onClick={() => {
                    // Toggle slot manually
                    const newUsed = i < slots[level].used ? i : i + 1;
                    setSlots({...slots, [level]: {...slots[level], used: newUsed}});
                  }}
                />
              ))}
            </div>
          </div>
        ))}
      </div>

      <h2 className={styles.tabTitle}>Magias Conhecidas</h2>
      <div className={styles.spellsList}>
        {spells.map((spell, index) => (
          <div key={index} className={styles.spellCard}>
            <div className={styles.spellInfo}>
              <h3 className={styles.spellName}>{spell.name} <span className={styles.spellLevel}>Nível {spell.level}</span></h3>
              <p className={styles.spellDesc}>{spell.description}</p>
            </div>
            <button className={styles.castButton} onClick={() => handleCastClick(spell)}>
              <FaMagic /> Lançar
            </button>
          </div>
        ))}
      </div>

      {/* Modal de Upcast */}
      {selectedSpell && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalContent}>
            <h3>Lançar {selectedSpell.name}</h3>
            <p>Escolha o nível do espaço de magia que deseja gastar (Magia de Nível {selectedSpell.level}):</p>
            <div className={styles.upcastOptions}>
              {Object.keys(slots).filter(l => parseInt(l) >= selectedSpell.level).map(level => (
                <button 
                  key={level} 
                  className={styles.upcastBtn}
                  disabled={slots[level].used >= slots[level].total}
                  onClick={() => confirmCast(level)}
                >
                  Nível {level} ({slots[level].total - slots[level].used} restando)
                </button>
              ))}
            </div>
            <button className={styles.cancelBtn} onClick={() => setSelectedSpell(null)}>Cancelar</button>
          </div>
        </div>
      )}
    </div>
  );
};

export default SpellsTab;

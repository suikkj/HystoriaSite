import React from 'react';
import styles from './Tabs.module.css';
import { FaDiceD20 } from 'react-icons/fa';

const AttacksTab = ({ ficha, onRoll }) => {
  // Mock de armas caso o personagem não tenha
  const weapons = ficha.equipment?.weapons || [
    { name: 'Espada Longa', damage: '1d8', type: 'cortante', isFinesse: false, isRanged: false }
  ];

  const strMod = Math.floor(((ficha.abilities?.Força || 10) - 10) / 2);
  const dexMod = Math.floor(((ficha.abilities?.Destreza || 10) - 10) / 2);
  const pb = ficha.proficiency_bonus || 2;

  return (
    <div className={styles.tabContent}>
      <h2 className={styles.tabTitle}>Ataques e Armas</h2>
      
      <div className={styles.weaponsList}>
        {weapons.map((weapon, index) => {
          // Simplificação: se for finesse ou ranged usa dex, senão str
          const usedMod = weapon.isRanged || weapon.isFinesse ? dexMod : strMod;
          const attackBonus = usedMod + pb;
          const damageBonus = usedMod;

          return (
            <div key={index} className={styles.weaponCard}>
              <div className={styles.weaponInfo}>
                <h3>{weapon.name}</h3>
                <span>Dano: {weapon.damage} {damageBonus >= 0 ? `+ ${damageBonus}` : `- ${Math.abs(damageBonus)}`} {weapon.type}</span>
              </div>
              <button 
                className={styles.rollButton}
                onClick={() => {
                  const d20 = Math.floor(Math.random() * 20) + 1;
                  onRoll(d20 + attackBonus, `Ataque com ${weapon.name} (Rolado: ${d20} + Bônus: ${attackBonus})`);
                }}
              >
                <FaDiceD20 />
                <span>+{attackBonus}</span>
              </button>
            </div>
          );
        })}
      </div>
      
      <div className={styles.unarmedCard}>
         <div className={styles.weaponInfo}>
            <h3>Ataque Desarmado</h3>
            <span>Dano: 1 + {strMod} concussão</span>
          </div>
          <button 
            className={styles.rollButton}
            onClick={() => {
              const d20 = Math.floor(Math.random() * 20) + 1;
              onRoll(d20 + strMod + pb, `Ataque Desarmado (Rolado: ${d20} + Bônus: ${strMod + pb})`);
            }}
          >
            <FaDiceD20 />
            <span>+{strMod + pb}</span>
          </button>
      </div>
    </div>
  );
};

export default AttacksTab;

import React, { useState } from 'react';
import styles from './Tabs.module.css';

const InventoryTab = ({ ficha }) => {
  const [wealth, setWealth] = useState(ficha.wealth || { cp: 0, sp: 0, ep: 0, gp: 15, pp: 0 });
  const [items, setItems] = useState(ficha.equipment?.items || [
    { name: 'Mochila', quantity: 1, weight: 5 },
    { name: 'Rações (dia)', quantity: 5, weight: 10 },
    { name: 'Corda de Cânhamo (15m)', quantity: 1, weight: 10 },
  ]);

  const totalWeight = items.reduce((acc, item) => acc + (item.weight * item.quantity), 0);
  const strScore = ficha.abilities?.Força || 10;
  const maxCapacity = strScore * 15; // 15 lbs per point of STR

  const handleWealthChange = (coin, amount) => {
    setWealth({ ...wealth, [coin]: parseInt(amount) || 0 });
  };

  return (
    <div className={styles.tabContent}>
      <h2 className={styles.tabTitle}>Riquezas</h2>
      <div className={styles.wealthGrid}>
        {['cp', 'sp', 'ep', 'gp', 'pp'].map(coin => (
          <div key={coin} className={styles.coinBox}>
            <label className={styles.coinLabel}>{coin.toUpperCase()}</label>
            <input 
              type="number" 
              className={styles.coinInput} 
              value={wealth[coin]} 
              onChange={(e) => handleWealthChange(coin, e.target.value)} 
            />
          </div>
        ))}
      </div>

      <div className={styles.inventoryHeader}>
        <h2 className={styles.tabTitle}>Equipamentos</h2>
        <div className={styles.weightTracker}>
          Peso: {totalWeight} / {maxCapacity} lbs
          {totalWeight > maxCapacity && <span className={styles.encumberedWarning}> (Sobrecarregado!)</span>}
        </div>
      </div>

      <div className={styles.itemsList}>
        <div className={styles.itemHeader}>
          <span>Item</span>
          <span>Qtd</span>
          <span>Peso Total</span>
        </div>
        {items.map((item, index) => (
          <div key={index} className={styles.itemRow}>
            <span className={styles.itemName}>{item.name}</span>
            <span className={styles.itemQty}>x{item.quantity}</span>
            <span className={styles.itemWeight}>{item.weight * item.quantity} lbs</span>
          </div>
        ))}
      </div>
      
      {/* Aqui no futuro pode entrar um botão "Adicionar Item" */}
      <button className={styles.addItemBtn}>+ Adicionar Item</button>
    </div>
  );
};

export default InventoryTab;

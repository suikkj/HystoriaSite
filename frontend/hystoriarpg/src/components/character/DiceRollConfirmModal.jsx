import React, { useEffect, useRef } from 'react';
import styles from './DiceRollConfirmModal.module.css';

const DiceRollConfirmModal = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  attributeMod,
  proficiencyBonus,
  isProficient,
  showProficiency,
  totalBonus,
}) => {
  const [extraBonus, setExtraBonus] = React.useState(0);
  const modalRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      setExtraBonus(0);
      setTimeout(() => inputRef.current?.focus(), 100);
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (!isOpen) return;
      if (e.key === 'Escape') onClose();
      if (e.key === 'Enter') handleRoll();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const handleRoll = () => {
    onConfirm(extraBonus);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} ref={modalRef} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <h2 className={styles.title}>Teste de {title}</h2>
          <button className={styles.closeBtn} onClick={onClose} aria-label="Fechar">×</button>
        </div>

        <div className={styles.bonusSection}>
          <div className={styles.bonusRow}>
            <span className={styles.bonusLabel}>Modificador de Atributo</span>
            <span className={styles.bonusValue}>{attributeMod >= 0 ? '+' : ''}{attributeMod}</span>
          </div>
          {showProficiency && (
            <div className={styles.bonusRow}>
              <span className={styles.bonusLabel}>Bônus de Proficiência</span>
              <span className={styles.bonusValue}>+{proficiencyBonus}</span>
            </div>
          )}
          <div className={`${styles.bonusRow} ${styles.total}`}>
            <span className={styles.bonusLabel}>Bônus Total</span>
            <span className={styles.totalValue}>{totalBonus >= 0 ? '+' : ''}{totalBonus}</span>
          </div>
        </div>

        <div className={styles.extraBonusSection}>
          <label className={styles.extraLabel} htmlFor="extraBonus">Bônus Extra (Bless, Guidance, etc.)</label>
          <input
            ref={inputRef}
            id="extraBonus"
            type="number"
            className={styles.extraInput}
            value={extraBonus}
            onChange={(e) => setExtraBonus(parseInt(e.target.value) || 0)}
            placeholder="0"
            min="-20"
            max="20"
          />
        </div>

        <div className={styles.finalBonus}>
          <span className={styles.finalLabel}>Total Final: 1d20 {totalBonus + extraBonus >= 0 ? '+' : ''}{totalBonus + extraBonus}</span>
        </div>

        <div className={styles.actions}>
          <button className={styles.cancelBtn} onClick={onClose}>Cancelar</button>
          <button className={styles.rollBtn} onClick={handleRoll}>
            <span className={styles.diceIcon}>🎲</span> Rolar!
          </button>
        </div>
      </div>
    </div>
  );
};

export default DiceRollConfirmModal;
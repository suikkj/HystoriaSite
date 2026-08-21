import React, { useState, useEffect, useMemo } from 'react';
import styles from './DiceRoller3D.module.css';

const DiceRoller3D = ({ isRolling, result, onRollComplete }) => {
  const [showResult, setShowResult] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const [rollText, setRollText] = useState('');
  const [rollBreakdown, setRollBreakdown] = useState(null);

  useEffect(() => {
    if (isRolling) {
      setShowResult(false);
      setIsAnimating(true);
      setRollText('');

      setTimeout(() => {
        setIsAnimating(false);
        setShowResult(true);
        if (onRollComplete) onRollComplete();
      }, 2000);
    } else {
      setShowResult(false);
      setIsAnimating(false);
    }
  }, [isRolling]);

  const rollStyle = useMemo(() => {
    if (!result) return {};
    return {
      '--roll-rotate-x': `${(result * 37 + 180) % 360}deg`,
      '--roll-rotate-y': `${(result * 73 + 90) % 360}deg`,
      '--roll-rotate-z': `${(result * 53 + 45) % 360}deg`,
    };
  }, [result]);

  const isNatural20 = result === 20;
  const isNatural1 = result === 1;

  const resultClass = isNatural20
    ? `${styles.resultDisplay} ${styles.critSuccess}`
    : isNatural1
    ? `${styles.resultDisplay} ${styles.critFail}`
    : styles.resultDisplay;

  const overlayClass = isNatural20
    ? `${styles.diceOverlay} ${styles.critOverlay}`
    : isNatural1
    ? `${styles.diceOverlay} ${styles.failOverlay}`
    : styles.diceOverlay;

  if (!isRolling && !showResult) return null;

  return (
    <div className={overlayClass}>
      <div className={styles.scene}>
        {isAnimating && (
          <div className={styles.particlesContainer} style={rollStyle}>
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className={styles.particle} style={{
                '--p-delay': `${i * 0.15}s`,
                '--p-x': `${(i % 2 === 0 ? 1 : -1) * (20 + i * 8)}px`,
                '--p-y': `${(i % 2 === 0 ? -1 : 1) * (15 + i * 6)}px`,
              }} />
            ))}
          </div>
        )}

        <div className={`${styles.diceContainer} ${isAnimating ? styles.rolling : ''}`} style={{ ...rollStyle, opacity: showResult ? 0 : 1 }}>
          <div className={styles.dice} style={rollStyle}>
            <div className={`${styles.face} ${styles.face1}`}><span>1</span></div>
            <div className={`${styles.face} ${styles.face2}`}><span>2</span></div>
            <div className={`${styles.face} ${styles.face3}`}><span>3</span></div>
            <div className={`${styles.face} ${styles.face4}`}><span>4</span></div>
            <div className={`${styles.face} ${styles.face5}`}><span>5</span></div>
            <div className={`${styles.face} ${styles.face6}`}><span>6</span></div>
            <div className={`${styles.face} ${styles.face7}`}><span>7</span></div>
            <div className={`${styles.face} ${styles.face8}`}><span>8</span></div>
            <div className={`${styles.face} ${styles.face9}`}><span>9</span></div>
            <div className={`${styles.face} ${styles.face10}`}><span>10</span></div>
            <div className={`${styles.face} ${styles.face11}`}><span>11</span></div>
            <div className={`${styles.face} ${styles.face12}`}><span>12</span></div>
            <div className={`${styles.face} ${styles.face13}`}><span>13</span></div>
            <div className={`${styles.face} ${styles.face14}`}><span>14</span></div>
            <div className={`${styles.face} ${styles.face15}`}><span>15</span></div>
            <div className={`${styles.face} ${styles.face16}`}><span>16</span></div>
            <div className={`${styles.face} ${styles.face17}`}><span>17</span></div>
            <div className={`${styles.face} ${styles.face18}`}><span>18</span></div>
            <div className={`${styles.face} ${styles.face19}`}><span>19</span></div>
            <div className={`${styles.face} ${styles.face20}`}><span>20</span></div>
          </div>
        </div>

        {showResult && (
          <div className={resultClass}>
            <div className={styles.resultNumber}>{result}</div>
            {isNatural20 && <div className={styles.critText}>ACERTO CRÍTICO!</div>}
            {isNatural1 && <div className={styles.critText}>FALHA CRÍTICA!</div>}
          </div>
        )}
      </div>
    </div>
  );
};

export default DiceRoller3D;
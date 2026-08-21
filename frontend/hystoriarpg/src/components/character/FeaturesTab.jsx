import React, { useState } from 'react';
import styles from './Tabs.module.css';

const FeaturesTab = ({ ficha }) => {
  const [expandedIndex, setExpandedIndex] = useState(null);

  // Mock de características caso o personagem não tenha
  const features = ficha.features || [
    { name: 'Visão no Escuro', source: 'Espécie', description: 'Você enxerga na penumbra a até 18 metros como se fosse luz plena.' },
    { name: 'Retomar o Fôlego', source: 'Classe', description: 'Você tem uma reserva de vigor que pode usar para se proteger do perigo. No seu turno, você pode usar uma ação bônus para recuperar pontos de vida iguais a 1d10 + seu nível de guerreiro.' },
  ];

  const toggleExpand = (index) => {
    setExpandedIndex(expandedIndex === index ? null : index);
  };

  return (
    <div className={styles.tabContent}>
      <h2 className={styles.tabTitle}>Habilidades e Características</h2>
      
      <div className={styles.featuresList}>
        {features.map((feat, index) => (
          <div key={index} className={`${styles.featureItem} ${expandedIndex === index ? styles.expanded : ''}`}>
            <div className={styles.featureHeader} onClick={() => toggleExpand(index)}>
              <div className={styles.featureTitleGroup}>
                <h3 className={styles.featureName}>{feat.name}</h3>
                <span className={styles.featureSource}>{feat.source}</span>
              </div>
              <span className={styles.expandIcon}>{expandedIndex === index ? '−' : '+'}</span>
            </div>
            {expandedIndex === index && (
              <div className={styles.featureBody}>
                <p>{feat.description}</p>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default FeaturesTab;

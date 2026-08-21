import React, { useState, useEffect } from 'react';
import { useGetSpeciesQuery, useGetClassesQuery, useGetBackgroundsQuery } from '../../redux/api/dataApi';
import styles from './EditCharacterModal.module.css';

function EditCharacterModal({ ficha, onClose, onSave }) {
  const { data: speciesData = [] } = useGetSpeciesQuery();
  const { data: classesData = [] } = useGetClassesQuery();
  const { data: backgroundsData = [] } = useGetBackgroundsQuery();

  const [formData, setFormData] = useState({
    name: '',
    species: '',
    className: '',
    level: 1,
    background: '',
  });

  useEffect(() => {
    if (ficha) {
      setFormData({
        name: ficha.name || '',
        species: ficha.species || '',
        className: ficha.classes?.[0]?.name || '',
        level: ficha.level || 1,
        background: ficha.background || '',
      });
    }
  }, [ficha]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const updatedData = {
      name: formData.name,
      species: formData.species,
      background: formData.background,
    };
    
    // As we are just editing main class quickly here.
    // In a robust system, classes might require a different endpoint or deeper merge, but our updateInfoGeral handles general info.
    // We will update classes if changed, assuming it replaces the single class for now.
    const newClasses = [{ name: formData.className, level: parseInt(formData.level) || 1 }];
    
    onSave({ ...updatedData, classes: newClasses, level: parseInt(formData.level) || 1 });
  };

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.modalContent} onClick={e => e.stopPropagation()}>
        <h2 className={styles.modalTitle}>Editar Personagem</h2>
        <form onSubmit={handleSubmit}>
          
          <div className={styles.formGroup}>
            <label>Nome do Personagem</label>
            <input 
              type="text" 
              name="name" 
              value={formData.name} 
              onChange={handleChange} 
              className={styles.input} 
              required
            />
          </div>

          <div className={styles.formGroup}>
            <label>Nível</label>
            <input 
              type="number" 
              name="level" 
              value={formData.level} 
              onChange={handleChange} 
              className={styles.input}
              min="1" max="20"
              required
            />
          </div>

          <div className={styles.formGroup}>
            <label>Espécie</label>
            <select name="species" value={formData.species} onChange={handleChange} className={styles.input} required>
              <option value="">Selecione...</option>
              {speciesData.map(s => <option key={s.name} value={s.name}>{s.name}</option>)}
            </select>
          </div>

          <div className={styles.formGroup}>
            <label>Classe Principal</label>
            <select name="className" value={formData.className} onChange={handleChange} className={styles.input} required>
              <option value="">Selecione...</option>
              {classesData.map(c => <option key={c.name} value={c.name}>{c.name}</option>)}
            </select>
          </div>

          <div className={styles.formGroup}>
            <label>Antecedente</label>
            <select name="background" value={formData.background} onChange={handleChange} className={styles.input} required>
              <option value="">Selecione...</option>
              {backgroundsData.map(b => <option key={b.name} value={b.name}>{b.name}</option>)}
            </select>
          </div>

          <div className={styles.modalActions}>
            <button type="button" onClick={onClose} className={styles.btnCancel}>Cancelar</button>
            <button type="submit" className={styles.btnSave}>Salvar Alterações</button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default EditCharacterModal;

import React, { useState, useCallback } from "react";
import { useParams, Link } from "react-router-dom";
import { useGetFichaByIdQuery, useUpdatePVMutation, useUpdateInfoGeralMutation } from "../redux/api/fichasApi";
import LoadingSpinner from "../components/common/LoadingSpinner";
import styles from "./DetalheFichaPage.module.css";

import AttacksTab from "../components/character/AttacksTab";
import FeaturesTab from "../components/character/FeaturesTab";
import SpellsTab from "../components/character/SpellsTab";
import InventoryTab from "../components/character/InventoryTab";
import DiceRoller3D from "../components/character/DiceRoller3D";
import DiceRollConfirmModal from "../components/character/DiceRollConfirmModal";
import EditCharacterModal from "../components/character/EditCharacterModal";
import { calculateSpellSlots } from "../utils/spellSlotsCalculator";

const ALL_SKILLS = [
  { name: 'Acrobacia', ability: 'DES' },
  { name: 'Arcanismo', ability: 'INT' },
  { name: 'Atletismo', ability: 'FOR' },
  { name: 'Atuação', ability: 'CAR' },
  { name: 'Enganação', ability: 'CAR' },
  { name: 'Furtividade', ability: 'DES' },
  { name: 'História', ability: 'INT' },
  { name: 'Intimidação', ability: 'CAR' },
  { name: 'Intuição', ability: 'SAB' },
  { name: 'Investigação', ability: 'INT' },
  { name: 'Lidar com Animais', ability: 'SAB' },
  { name: 'Medicina', ability: 'SAB' },
  { name: 'Natureza', ability: 'INT' },
  { name: 'Percepção', ability: 'SAB' },
  { name: 'Persuasão', ability: 'CAR' },
  { name: 'Prestidigitação', ability: 'DES' },
  { name: 'Religião', ability: 'INT' },
  { name: 'Sobrevivência', ability: 'SAB' },
];

const ATTR_NAMES = {
  FOR: 'Força',
  DES: 'Destreza',
  CON: 'Constituição',
  INT: 'Inteligência',
  SAB: 'Sabedoria',
  CAR: 'Carisma',
};

const ATTR_SAVE_ABILITIES = {
  FOR: 'FOR',
  DES: 'DES',
  CON: 'CON',
  INT: 'INT',
  SAB: 'SAB',
  CAR: 'CAR',
};

function DetalheFichaPage() {
  const { id: fichaId } = useParams();
  const { data: ficha, isLoading, error } = useGetFichaByIdQuery(fichaId);
  const [updatePV] = useUpdatePVMutation();
  const [updateInfoGeral] = useUpdateInfoGeralMutation();

  const [activeTab, setActiveTab] = useState('ataques');
  const [isEditMode, setIsEditMode] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  const [editAbilities, setEditAbilities] = useState({});
  const [editHpMax, setEditHpMax] = useState('');
  const [editSpeed, setEditSpeed] = useState('');
  const [editProfBonus, setEditProfBonus] = useState('');
  const [editSkills, setEditSkills] = useState([]);

  const [diceState, setDiceState] = useState({ isRolling: false, result: null });
  const [confirmModal, setConfirmModal] = useState({
    isOpen: false,
    title: '',
    attributeMod: 0,
    proficiencyBonus: 0,
    isProficient: false,
    showProficiency: false,
    totalBonus: 0,
    onConfirm: () => {},
  });

  const handleRoll = useCallback((result) => {
    setDiceState({ isRolling: true, result });
  }, []);

  const handleRollComplete = useCallback(() => {
    setTimeout(() => {
      setDiceState({ isRolling: false, result: null });
    }, 4000);
  }, []);

  const calcMod = (score) => Math.floor((score - 10) / 2);

  const formatMod = (mod) => (mod >= 0 ? `+${mod}` : `${mod}`);

  const handleHPChange = useCallback(async (amount) => {
    if (!ficha) return;
    const newHp = Math.max(0, Math.min(ficha.hp_max, ficha.hp_current + amount));
    if (newHp === ficha.hp_current) return;
    try {
      await updatePV({ id: ficha.id, data: { hp_current: newHp } }).unwrap();
    } catch (e) {
      console.error("Erro ao atualizar HP", e);
    }
  }, [ficha, updatePV]);

  const handleDeathSave = useCallback(async (type, index, value) => {
    if (!ficha) return;
    const currentSaves = ficha.death_saves || { successes: 0, failures: 0 };
    const newSaves = { ...currentSaves, [type]: value ? index : index - 1 };
    try {
      await updatePV({ id: ficha.id, data: { death_saves: newSaves } }).unwrap();
    } catch (e) {
      console.error("Erro ao atualizar Death Saves", e);
    }
  }, [ficha, updatePV]);

  const handleSlotClick = useCallback(async (level, index, isFilled) => {
    const usedSpellSlots = ficha.spell_slots || {};
    const currentUsed = usedSpellSlots[level] || 0;
    let newUsed = isFilled ? index : index + 1;
    const newSpellSlots = { ...usedSpellSlots, [level]: newUsed };
    try {
      await updateInfoGeral({ id: ficha.id, data: { spell_slots: newSpellSlots } }).unwrap();
    } catch(e) { console.error("Erro ao atualizar spell slots", e); }
  }, [ficha, updateInfoGeral]);

  const handleRestoreAllSlots = useCallback(async (level, maxSlots) => {
    const usedSpellSlots = ficha.spell_slots || {};
    const newSpellSlots = { ...usedSpellSlots, [level]: 0 };
    try {
      await updateInfoGeral({ id: ficha.id, data: { spell_slots: newSpellSlots } }).unwrap();
    } catch(e) { console.error("Erro ao restaurar slots", e); }
  }, [ficha, updateInfoGeral]);

  const openAttributeRollModal = useCallback((attrName) => {
    if (!ficha) return;
    const abilities = ficha.abilities || {};
    const val = abilities[attrName] || 10;
    const mod = calcMod(val);
    const savingThrows = ficha.saving_throws || [];
    const isProf = savingThrows.includes(attrName);

    setConfirmModal({
      isOpen: true,
      title: `Teste de ${ATTR_NAMES[attrName] || attrName}`,
      attributeMod: mod,
      proficiencyBonus: isProf ? (ficha.proficiency_bonus || 2) : 0,
      isProficient: isProf,
      showProficiency: isProf,
      totalBonus: mod + (isProf ? (ficha.proficiency_bonus || 2) : 0),
      onConfirm: (extraBonus) => {
        const roll = Math.floor(Math.random() * 20) + 1;
        const total = roll + mod + (isProf ? (ficha.proficiency_bonus || 2) : 0) + extraBonus;
        handleRoll(total);
      },
    });
  }, [ficha, handleRoll]);

  const openSkillRollModal = useCallback((skill) => {
    if (!ficha) return;
    const abilities = ficha.abilities || {};
    const mod = calcMod(abilities[skill.ability] || 10);
    const userSkills = ficha.skills || [];
    const isProf = userSkills.some(s => s.name === skill.name);
    const profBonus = ficha.proficiency_bonus || 2;

    setConfirmModal({
      isOpen: true,
      title: skill.name,
      attributeMod: mod,
      proficiencyBonus: isProf ? profBonus : 0,
      isProficient: isProf,
      showProficiency: isProf,
      totalBonus: mod + (isProf ? profBonus : 0),
      onConfirm: (extraBonus) => {
        const roll = Math.floor(Math.random() * 20) + 1;
        const total = roll + mod + (isProf ? profBonus : 0) + extraBonus;
        handleRoll(total);
      },
    });
  }, [ficha, handleRoll]);

  const handleSkillToggle = useCallback((skillName) => {
    setEditSkills(prev => {
      const exists = prev.some(s => s.name === skillName);
      if (exists) {
        return prev.filter(s => s.name !== skillName);
      } else {
        return [...prev, { name: skillName }];
      }
    });
  }, []);

  const enterEditMode = useCallback(() => {
    if (!ficha) return;
    setEditAbilities({ ...ficha.abilities });
    setEditHpMax(String(ficha.hp_max || ''));
    setEditSpeed(String(ficha.speed || ''));
    setEditProfBonus(String(ficha.proficiency_bonus || '2'));
    setEditSkills([...(ficha.skills || [])]);
    setIsEditMode(true);
  }, [ficha]);

  const handleEditSave = useCallback(async () => {
    if (!ficha) return;
    try {
      const promises = [];

      const abilitiesChanged = JSON.stringify(editAbilities) !== JSON.stringify(ficha.abilities);
      if (abilitiesChanged) {
        promises.push(updateInfoGeral({ id: ficha.id, data: { abilities: editAbilities } }).unwrap());
      }

      const skillsChanged = JSON.stringify(editSkills) !== JSON.stringify(ficha.skills);
      if (skillsChanged) {
        promises.push(updateInfoGeral({ id: ficha.id, data: { skills: editSkills } }).unwrap());
      }

      const profBonusChanged = parseInt(editProfBonus) !== (ficha.proficiency_bonus || 2);
      if (profBonusChanged) {
        promises.push(updateInfoGeral({ id: ficha.id, data: { proficiency_bonus: parseInt(editProfBonus) || 2 } }).unwrap());
      }

      const speedChanged = parseInt(editSpeed) !== ficha.speed;
      if (speedChanged) {
        promises.push(updateInfoGeral({ id: ficha.id, data: { speed: parseInt(editSpeed) || 30 } }).unwrap());
      }

      const hpMaxChanged = parseInt(editHpMax) !== ficha.hp_max;
      if (hpMaxChanged) {
        const newHpMax = parseInt(editHpMax) || ficha.hp_max;
        const data = { hp_max: newHpMax };
        if (ficha.hp_current > newHpMax) {
          data.hp_current = newHpMax;
        }
        promises.push(updatePV({ id: ficha.id, data }).unwrap());
      }

      await Promise.all(promises);
      setIsEditMode(false);
    } catch(e) {
      console.error("Erro ao salvar ficha", e);
    }
  }, [ficha, editAbilities, editHpMax, editSpeed, editProfBonus, editSkills, updateInfoGeral, updatePV]);

  if (isLoading) return <LoadingSpinner />;

  if (error || !ficha) {
    return (
      <div style={{ color: "red", textAlign: "center", marginTop: "2rem" }}>
        {error?.data?.erro || "Ficha não encontrada."}
      </div>
    );
  }

  const abilities = ficha.abilities || { FOR: 10, DES: 10, CON: 10, INT: 10, SAB: 10, CAR: 10 };
  const profBonus = ficha.proficiency_bonus || 2;
  const userSkills = ficha.skills || [];
  const deathSaves = ficha.death_saves || { successes: 0, failures: 0 };
  const spellSlots = calculateSpellSlots(ficha.classes, ficha.level);

  const currentAbilities = isEditMode ? editAbilities : abilities;

  return (
    <div className={`${styles.fichaContainer} ${isEditMode ? styles.editing : ''}`}>
      <DiceRoller3D isRolling={diceState.isRolling} result={diceState.result} onRollComplete={handleRollComplete} />

      <DiceRollConfirmModal
        isOpen={confirmModal.isOpen}
        onClose={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
        onConfirm={confirmModal.onConfirm}
        title={confirmModal.title}
        attributeMod={confirmModal.attributeMod}
        proficiencyBonus={confirmModal.proficiencyBonus}
        isProficient={confirmModal.isProficient}
        showProficiency={confirmModal.showProficiency}
        totalBonus={confirmModal.totalBonus}
      />

      {isEditModalOpen && <EditCharacterModal ficha={ficha} onClose={() => setIsEditModalOpen(false)} onSave={(data) => { updateInfoGeral({ id: ficha.id, data }); setIsEditModalOpen(false); }} />}

      <Link to="/fichas" className={styles.backLink}>&larr; Voltar para todas as fichas</Link>

      <div className={styles.sheetHeader}>
        <div className={styles.avatarContainer}>
          <img src={ficha.foto_personagem || "/images/default-avatar.jpg"} alt={ficha.name} className={styles.fichaAvatar} />
        </div>
        <div className={styles.identity}>
          <div className={styles.nameRow}>
            <h1 className={styles.characterName}>{ficha.name}</h1>
            <button className={styles.btnEdit} onClick={() => setIsEditModalOpen(true)} title="Editar Personagem">✏️</button>
            <button
              className={`${styles.btnToggleEdit} ${isEditMode ? styles.activeEditMode : ''}`}
              onClick={isEditMode ? handleEditSave : enterEditMode}
              title={isEditMode ? "Salvar Ficha" : "Editar Ficha"}
            >
              {isEditMode ? '✅ Salvar' : '⚔️ Editar Ficha'}
            </button>
          </div>
          <div className={styles.subtext}>
            <span>{ficha.classes?.[0]?.name || 'Sem Classe'} Nível {ficha.level}</span> • <span>{ficha.species}</span> • <span>{ficha.background}</span>
          </div>
        </div>
      </div>

      <div className={styles.coreStatsGrid}>
        {/* COLUNA 1: ATRIBUTOS */}
        <div className={styles.attributesCol}>
          {Object.entries(currentAbilities).map(([attr, val]) => {
            const mod = calcMod(val);
            const savingThrows = ficha.saving_throws || [];
            const isSaveProf = savingThrows.includes(attr);
            return (
              <div key={attr} className={styles.attributeBox}>
                <div className={styles.attrName}>{attr}</div>
                {isEditMode ? (
                  <input
                    type="number"
                    className={`${styles.attrInput} ${styles.editableField}`}
                    value={editAbilities[attr] || val}
                    onChange={(e) => {
                      const v = parseInt(e.target.value);
                      if (!isNaN(v) && v > 0 && v <= 30) {
                        setEditAbilities(prev => ({ ...prev, [attr]: v }));
                      }
                    }}
                  />
                ) : (
                  <div
                    className={styles.attrValue}
                    onClick={() => openAttributeRollModal(attr)}
                    title="Clique para rolar"
                  >
                    {val}
                  </div>
                )}
                <div className={styles.attrMod}>
                  {isSaveProf && <span className={styles.saveProf}>✦ </span>}
                  {formatMod(mod)}
                </div>
              </div>
            );
          })}
        </div>

        {/* COLUNA 2: PERÍCIAS */}
        <div className={styles.skillsCol}>
          <div className={styles.skillsHeader}>PERÍCIAS</div>
          <div className={styles.skillsList}>
            {ALL_SKILLS.map(skill => {
              const isProficient = userSkills.some(s => s.name === skill.name);
              const totalBonus = calcMod(currentAbilities[skill.ability]) + (isProficient ? profBonus : 0);
              const attrMod = calcMod(currentAbilities[skill.ability]);
              return (
                <div
                  key={skill.name}
                  className={`${styles.skillItem} ${!isEditMode ? styles.skillItemClickable : ''}`}
                  onClick={isEditMode ? undefined : () => openSkillRollModal(skill)}
                >
                  {isEditMode ? (
                    <div
                      className={`${styles.profCircle} ${isProficient ? styles.proficient : ''} ${styles.profCircleEditable}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSkillToggle(skill.name);
                      }}
                    ></div>
                  ) : (
                    <div className={`${styles.profCircle} ${isProficient ? styles.proficient : ''}`}></div>
                  )}
                  <span className={styles.skillBonus} title={`Mod: ${formatMod(attrMod)}${isProficient ? ` + Prof: +${profBonus}` : ''}`}>
                    {formatMod(totalBonus)}
                  </span>
                  <span className={styles.skillName}>
                    {skill.name}
                    <span className={styles.skillAbility}>({skill.ability})</span>
                  </span>
                  {!isEditMode && (
                    <button
                      className={styles.skillRollBtn}
                      onClick={(e) => { e.stopPropagation(); openSkillRollModal(skill); }}
                      title={`Rolar ${skill.name}`}
                    >🎲</button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* COLUNA 3: COMBATE & STATUS */}
        <div className={styles.combatCol}>
          <div className={styles.combatTopRow}>
            <div className={styles.combatBox}>
              <span className={styles.combatLabel}>CA</span>
              <span className={styles.combatValue}>{ficha.armor_class}</span>
            </div>
            <div className={styles.combatBox}>
              <span className={styles.combatLabel}>INICIATIVA</span>
              <span className={styles.combatValue}>{formatMod(ficha.initiative_bonus || calcMod(abilities.DES))}</span>
            </div>
            <div className={styles.combatBox}>
              <span className={styles.combatLabel}>DESLOC.</span>
              {isEditMode ? (
                <input
                  type="number"
                  className={`${styles.combatInput} ${styles.editableField}`}
                  value={editSpeed}
                  onChange={(e) => setEditSpeed(e.target.value)}
                />
              ) : (
                <span className={styles.combatValue}>{ficha.speed}</span>
              )}
            </div>
          </div>

          <div className={styles.hpBox}>
            <div className={styles.hpHeader}>
              <span>PONTOS DE VIDA</span>
              <span>
                {ficha.hp_current} /{' '}
                {isEditMode ? (
                  <input
                    type="number"
                    className={`${styles.hpMaxInput} ${styles.editableField}`}
                    value={editHpMax}
                    onChange={(e) => setEditHpMax(e.target.value)}
                  />
                ) : (
                  ficha.hp_max
                )}
              </span>
            </div>
            <div className={styles.hpBarContainer}>
              <div className={styles.hpBarFill} style={{ width: `${Math.max(0, (ficha.hp_current / Math.max(1, ficha.hp_max)) * 100)}%` }}></div>
            </div>
            <div className={styles.hpControls}>
              <button onClick={() => handleHPChange(-1)} className={styles.hpBtn}>-1</button>
              <button onClick={() => handleHPChange(1)} className={styles.hpBtn}>+1</button>
            </div>
          </div>

          {ficha.hp_current === 0 && (
            <div className={styles.deathSavesBox}>
              <div className={styles.dsTitle}>TESTES CONTRA A MORTE</div>
              <div className={styles.dsRow}>
                <span>SUCESSOS</span>
                <div className={styles.dsCircles}>
                  {[1, 2, 3].map(i => (
                    <div
                      key={`succ-${i}`}
                      className={`${styles.dsCircle} ${deathSaves.successes >= i ? styles.dsSuccess : ''}`}
                      onClick={() => handleDeathSave('successes', i, deathSaves.successes < i)}
                    ></div>
                  ))}
                </div>
              </div>
              <div className={styles.dsRow}>
                <span>FRACASSOS</span>
                <div className={styles.dsCircles}>
                  {[1, 2, 3].map(i => (
                    <div
                      key={`fail-${i}`}
                      className={`${styles.dsCircle} ${deathSaves.failures >= i ? styles.dsFailure : ''}`}
                      onClick={() => handleDeathSave('failures', i, deathSaves.failures < i)}
                    ></div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {isEditMode && (
            <div className={styles.profBonusEdit}>
              <span className={styles.profBonusLabel}>Bônus Prof.</span>
              <input
                type="number"
                className={`${styles.profBonusInput} ${styles.editableField}`}
                value={editProfBonus}
                onChange={(e) => setEditProfBonus(e.target.value)}
                min="0"
                max="10"
              />
            </div>
          )}

          <div className={styles.spellSlotsBox}>
             <div className={styles.combatLabel}>ESPAÇOS DE MAGIA (SPELL SLOTS)</div>
             {spellSlots.length > 0 ? (
               <div className={styles.slotsGrid}>
                 {spellSlots.map((maxSlots, index) => {
                   if (maxSlots === 0) return null;
                   const level = index + 1;
                   const used = (ficha.spell_slots && ficha.spell_slots[level]) || 0;
                   const remaining = maxSlots - used;
                   return (
                     <div key={`level-${level}`} className={styles.slotLevel}>
                       <span className={styles.slotLevelNumber}>Nv {level}</span>
                       <span className={styles.slotRemaining}>{remaining}/{maxSlots}</span>
                       <div className={styles.slotBubbles}>
                         {Array.from({ length: maxSlots }).map((_, i) => {
                           const isFilled = i < used;
                           return (
                             <div
                               key={`bubble-${level}-${i}`}
                               className={`${styles.slotBubble} ${isFilled ? styles.filled : ''}`}
                               onClick={() => handleSlotClick(level, i, isFilled)}
                             ></div>
                           );
                         })}
                       </div>
                       <button
                         className={styles.restoreAllBtn}
                         onClick={() => handleRestoreAllSlots(level, maxSlots)}
                         title="Restaurar todos (Descanso Longo)"
                       >↻</button>
                     </div>
                   );
                 })}
               </div>
             ) : (
               <div className={styles.slotsInfo}>
                  <span className={styles.slotsHelp}>Você não possui espaços de magia.</span>
               </div>
             )}
          </div>

          <div className={styles.sheetBody}>
            <div className={styles.tabsNav}>
              <button className={`${styles.tabBtn} ${activeTab === 'ataques' ? styles.active : ''}`} onClick={() => setActiveTab('ataques')}>Ataques</button>
              <button className={`${styles.tabBtn} ${activeTab === 'habilidades' ? styles.active : ''}`} onClick={() => setActiveTab('habilidades')}>Habilidades</button>
              <button className={`${styles.tabBtn} ${activeTab === 'magias' ? styles.active : ''}`} onClick={() => setActiveTab('magias')}>Magias</button>
              <button className={`${styles.tabBtn} ${activeTab === 'inventario' ? styles.active : ''}`} onClick={() => setActiveTab('inventario')}>Inventário</button>
            </div>

            <div className={styles.tabContentArea}>
              {activeTab === 'ataques' && <AttacksTab ficha={ficha} onRoll={handleRoll} />}
              {activeTab === 'habilidades' && <FeaturesTab ficha={ficha} />}
              {activeTab === 'magias' && <SpellsTab ficha={ficha} onRoll={handleRoll} />}
              {activeTab === 'inventario' && <InventoryTab ficha={ficha} />}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default DetalheFichaPage;
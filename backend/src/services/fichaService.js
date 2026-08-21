const { supabaseAdmin } = require('../config/supabaseClient');
const DndCalculator = require('./dndCalculator');
const classesData = require('../config/gameData/classesData');
const backgroundsData = require('../config/gameData/backgroundsData');

class FichaService {
  async criarFicha(data, userId) {
    const {
      name,
      species,
      classes, // Array like [{name: "Guerreiro", level: 1}]
      background,
      backstory
    } = data;

    if (!name || !species || !classes || classes.length === 0 || !background) {
      throw new Error('Dados da ficha incompletos.');
    }

    const firstClass = classes[0];
    const classInfo = classesData[firstClass.name];
    if (!classInfo) {
      throw new Error(`Classe "${firstClass.name}" inválida.`);
    }

    const hitDice = classInfo.hitDice;
    // CON modifier starts at 0 (score 10) by default
    const hpMax = DndCalculator.calcularPVMaximo(hitDice, 1, 0);

    const { data: novaFicha, error } = await supabaseAdmin
      .from('characters')
      .insert([
        {
          user_id: userId,
          name: name,
          species: species,
          classes: classes,
          background: background,
          backstory: backstory || '',
          level: 1,
          hp_max: hpMax,
          hp_current: hpMax,
          hit_dice: { total: `1d${hitDice}`, available: 1 },
          proficiency_bonus: 2, // Level 1 is always +2
          saving_throws: classInfo.savingThrows
        }
      ])
      .select()
      .single();

    if (error) throw error;
    return novaFicha;
  }

  async obterFichasDoUsuario(userId) {
    const { data, error } = await supabaseAdmin
      .from('characters')
      .select('*')
      .eq('user_id', userId);

    if (error) throw error;
    return data || [];
  }

  async obterFichaPorId(id, userId) {
    const { data, error } = await supabaseAdmin
      .from('characters')
      .select('*')
      .eq('id', id)
      .eq('user_id', userId)
      .single();
    
    if (error) throw error;
    return data;
  }

  async deletarFicha(id, userId) {
    const { error } = await supabaseAdmin
      .from('characters')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);
    
    if (error) throw error;
    return true;
  }

  async atualizarCampo(id, userId, updates) {
    const { data, error } = await supabaseAdmin
      .from('characters')
      .update(updates)
      .eq('id', id)
      .eq('user_id', userId)
      .select()
      .single();

    if (error) throw error;
    return data;
  }
}

module.exports = new FichaService();

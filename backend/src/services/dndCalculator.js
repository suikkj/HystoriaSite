/**
 * Serviço responsável por calcular atributos, bônus e estatísticas derivadas
 * baseado nas regras de D&D 5e (2024).
 */

class DndCalculator {
  /**
   * Calcula o modificador de um atributo.
   * (Valor - 10) / 2 arredondado para baixo.
   * @param {number} valor 
   * @returns {number}
   */
  static calcularModificador(valor) {
    return Math.floor((valor - 10) / 2);
  }

  /**
   * Calcula o bônus de proficiência baseado no nível do personagem.
   * @param {number} nivel 
   * @returns {number}
   */
  static calcularProficiencia(nivel) {
    return Math.ceil(nivel / 4) + 1;
  }

  /**
   * Distribui os bônus raciais (espécie) e de origem (antecedente) nos atributos.
   * Em D&D 5e (2024), Antecedentes dão +2/+1 ou +1/+1/+1, mas se for antigo as Espécies dariam.
   * No nosso sistema atual, os atributos base serão salvos já com os bônus aplicados no momento da criação,
   * ou podemos receber a base + seleções e calcular aqui.
   * @param {Object} atributosBase { for, des, con, int, sab, car }
   * @param {Object} bonus { for: 2, con: 1, ... }
   * @returns {Object} atributos calculados
   */
  static aplicarBonusAtributos(atributosBase, bonus = {}) {
    const calc = { ...atributosBase };
    for (const [key, value] of Object.entries(bonus)) {
      if (calc[key]) {
        calc[key] += value;
      }
    }
    return calc;
  }

  /**
   * Calcula os pontos de vida máximos baseados na classe, nível e modificador de constituição.
   * @param {number} dadoVida (ex: 8 para d8)
   * @param {number} nivel
   * @param {number} modCon (Modificador de Constituição)
   * @returns {number}
   */
  static calcularPVMaximo(dadoVida, nivel, modCon) {
    const pvNivel1 = dadoVida + modCon;
    const mediaDadoVida = Math.floor(dadoVida / 2) + 1;
    const pvNiveisSuperiores = (nivel - 1) * (mediaDadoVida + modCon);
    return pvNivel1 + pvNiveisSuperiores;
  }
}

module.exports = DndCalculator;

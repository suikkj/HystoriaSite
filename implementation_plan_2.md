# Melhorias na Página de Ficha (DetalheFichaPage)

Plano para implementar 7 melhorias na página de ficha do personagem, cobrindo edição de valores, rolagem de dados 3D, eliminação de delay, e UX de perícias e spell slots.

---

## User Review Required

> [!IMPORTANT]
> **Dado 3D com Three.js**: A implementação do dado 3D real requer instalar a biblioteca `three` (~600KB gzipped) e `@react-three/fiber` + `@react-three/drei`. Isso aumentará o bundle size do projeto. Se preferir uma alternativa mais leve, posso criar um dado 3D usando **CSS 3D transforms** puro (sem dependências externas), que seria mais limitado visualmente mas muito mais leve.

> [!WARNING]
> **Rolagem de Atributos**: Atualmente, clicar no valor do atributo abre edição inline. Com a mudança, clicar no atributo vai **rolar 1d20 + modificador**. A edição de atributos só será possível no **Modo Edição**. Isso é uma mudança significativa de comportamento.

## Open Questions

1. **Tela de confirmação de rolagem**: Quando o jogador clicar para rolar um atributo ou perícia, a tela de confirmação mostrará os bônus atuais e permitirá adicionar bônus extras. O jogador deve poder:
   - Adicionar um valor numérico de bônus extra (ex: +2 de Bless)?
   - Ou escolher de uma lista pré-definida de bônus comuns (Bless +1d4, Guidance +1d4, etc.)?
   - Ou ambos (campo numérico livre + lista de comuns)?

2. **HP Máximo editável**: O HP máximo deve ser editável livremente no modo edição (campo numérico), ou deve seguir a fórmula D&D automática (dado de vida da classe + CON × nível)?

3. **Dado 3D**: Você prefere Three.js (dado 3D completo com física) ou CSS 3D puro (mais leve, sem dependências, mas visualmente mais simples)?

---

## Proposed Changes

As mudanças estão organizadas por funcionalidade. Cada seção contém os arquivos afetados.

---

### 1. Modo Edição (Toggle "Editar Ficha")

Atualmente os atributos são editáveis com click direto. A mudança cria um **estado global de edição** na ficha que habilita/desabilita a edição de todos os campos numéricos de uma vez.

#### [MODIFY] [DetalheFichaPage.jsx](file:///c:/Users/lucas/Documents/Projetos%20programação/Sites/HystoriaRPG%20-%20Radiant%20Studios/frontend/hystoriarpg/src/pages/DetalheFichaPage.jsx)

- Adicionar estado `isEditMode` (boolean, default `false`)
- Adicionar botão **"⚔️ Editar Ficha"** / **"✅ Salvar Ficha"** no header, ao lado do nome do personagem
- Quando `isEditMode = true`:
  - Atributos (FOR, DES, CON, etc.) se tornam campos `<input type="number">` editáveis
  - HP máximo se torna editável
  - Velocidade (DESLOC.) se torna editável
  - Bônus de proficiência se torna editável
  - Perícias podem ser treinadas/destreinadas (toggle proficiency)
- Quando `isEditMode = false`:
  - Clicar nos atributos **rola 1d20 + modificador** (comportamento de jogo)
  - Clicar nas perícias **rola 1d20 + bônus da perícia**
  - Valores são apenas visuais (somente leitura)
- Ao clicar "Salvar Ficha", **todas as mudanças são enviadas ao backend** de uma vez com `updateInfoGeral`
- Remover lógica de `editingAttr` / `handleAttrClick` / `handleAttrSave` (editação inline individual)

#### [MODIFY] [DetalheFichaPage.module.css](file:///c:/Users/lucas/Documents/Projetos%20programação/Sites/HystoriaRPG%20-%20Radiant%20Studios/frontend/hystoriarpg/src/pages/DetalheFichaPage.module.css)

- Adicionar estilos para `.editModeToggle` (botão toggle no header)
- Adicionar classe `.editableField` para campos numéricos no modo edição (borda dourada pulsante sutil)
- Adicionar classe `.readOnlyField` para campos no modo visualização
- Estilo visual diferente para a ficha inteira quando em modo edição (borda sutil diferente, ícone de edição visível)

---

### 2. Rolagem de Atributos (Click → Roll)

#### [MODIFY] [DetalheFichaPage.jsx](file:///c:/Users/lucas/Documents/Projetos%20programação/Sites/HystoriaRPG%20-%20Radiant%20Studios/frontend/hystoriarpg/src/pages/DetalheFichaPage.jsx)

- Quando `isEditMode = false` e o jogador clica no valor do atributo:
  - **Abre o modal de confirmação de rolagem** (novo componente `DiceRollConfirmModal`)
  - Mostra: nome do atributo, modificador, bônus de proficiência (se save throw proficiente)
  - Permite adicionar bônus extras antes de confirmar
  - Ao confirmar: rola 1d20 + modificador e dispara a animação do dado 3D
- Quando `isEditMode = true`:
  - Click no atributo abre input numérico para edição (comportamento atual)

---

### 3. Perícias — Botão de Rolar, Exibir Bônus e Corrigir Treino

#### [MODIFY] [DetalheFichaPage.jsx](file:///c:/Users/lucas/Documents/Projetos%20programação/Sites/HystoriaRPG%20-%20Radiant%20Studios/frontend/hystoriarpg/src/pages/DetalheFichaPage.jsx)

**Rolar perícia:**
- Cada item de perícia ganha um **botão de dado (🎲)** visível ao lado do nome
- Quando `isEditMode = false`: clicar no item da perícia (ou no botão de dado) abre o `DiceRollConfirmModal` com os bônus da perícia
- O modal mostra:
  - Nome da perícia
  - Modificador do atributo base
  - Bônus de proficiência (se treinado)
  - Total do bônus
  - Campo para bônus extra

**Exibir bônus da perícia:**
- O bônus total já é exibido (`.skillBonus`), porém será melhor destacado visualmente
- Adicionar tooltip ou indicador visual mostrando a composição do bônus: `Modificador(+2) + Prof(+3) = +5`

**Corrigir treino de perícia:**
- Quando `isEditMode = true`: clicar no círculo de proficiência (`.profCircle`) faz toggle de treinado/destreinado
- Implementar handler `handleSkillToggle(skillName)` que adiciona/remove a perícia do array `ficha.skills`
- Salvar junto com as outras mudanças ao sair do modo edição

#### [MODIFY] [DetalheFichaPage.module.css](file:///c:/Users/lucas/Documents/Projetos%20programação/Sites/HystoriaRPG%20-%20Radiant%20Studios/frontend/hystoriarpg/src/pages/DetalheFichaPage.module.css)

- Adicionar estilos para `.skillRollBtn` (botão de dado ao lado da perícia)
- Adicionar estilos para `.skillBonusDetail` (tooltip com composição do bônus)
- Adicionar cursor pointer e hover state para `.skillItem` quando não está em modo edição (indicando que é clicável)
- Adicionar cursor para `.profCircle` quando em modo edição

---

### 4. Eliminar Delay em HP e Spell Slots (Optimistic Updates)

O delay ocorre porque cada click dispara uma mutação API e espera a resposta do servidor antes de atualizar a UI. A solução é usar **optimistic updates** do RTK Query.

#### [MODIFY] [fichasApi.js](file:///c:/Users/lucas/Documents/Projetos%20programação/Sites/HystoriaRPG%20-%20Radiant%20Studios/frontend/hystoriarpg/src/redux/api/fichasApi.js)

- Adicionar `onQueryStarted` com **optimistic cache update** para `updatePV`:
  ```js
  async onQueryStarted({ id, data }, { dispatch, queryFulfilled }) {
    const patchResult = dispatch(
      fichasApi.util.updateQueryData('getFichaById', id, (draft) => {
        Object.assign(draft, data);
      })
    );
    try { await queryFulfilled; }
    catch { patchResult.undo(); }
  }
  ```
- Adicionar o mesmo para `updateInfoGeral` (para spell slots)
- Isso faz a UI atualizar **instantaneamente** no cache local e reverte se o servidor falhar

#### [MODIFY] [DetalheFichaPage.jsx](file:///c:/Users/lucas/Documents/Projetos%20programação/Sites/HystoriaRPG%20-%20Radiant%20Studios/frontend/hystoriarpg/src/pages/DetalheFichaPage.jsx)

- Remover quaisquer `setTimeout` ou esperas desnecessárias nos handlers de HP e spell slots

---

### 5. Dado 3D Melhorado (Estilo Baldur's Gate)

O dado atual é um SVG 2D com rotação CSS. A melhoria cria um **dado D20 3D real** com animação de rolagem convincente.

#### [NEW] [DiceRollConfirmModal.jsx](file:///c:/Users/lucas/Documents/Projetos%20programação/Sites/HystoriaRPG%20-%20Radiant%20Studios/frontend/hystoriarpg/src/components/character/DiceRollConfirmModal.jsx)

Modal de confirmação que aparece **antes** de rolar o dado:
- Header: "Teste de [Nome do Atributo/Perícia]"
- Seção de bônus detalhados:
  - Modificador do atributo: +X
  - Bônus de proficiência (se aplicável): +X
  - Total do bônus: **+X**
- Campo "Bônus Extra" (input numérico) para o jogador adicionar bônus situacionais
- Botão **"🎲 Rolar!"** (confirma e inicia animação)
- Botão **"Cancelar"** (fecha o modal)
- Design premium: glassmorphism, borda dourada, tipografia Cinzel

#### [NEW] [DiceRollConfirmModal.module.css](file:///c:/Users/lucas/Documents/Projetos%20programação/Sites/HystoriaRPG%20-%20Radiant%20Studios/frontend/hystoriarpg/src/components/character/DiceRollConfirmModal.module.css)

- Estilos para o modal de confirmação
- Layout responsivo
- Animações de entrada/saída

#### [MODIFY] [DiceRoller3D.jsx](file:///c:/Users/lucas/Documents/Projetos%20programação/Sites/HystoriaRPG%20-%20Radiant%20Studios/frontend/hystoriarpg/src/components/character/DiceRoller3D.jsx)

Reescrever completamente o componente para criar um **dado 3D real usando CSS 3D transforms**:
- Criar um icosaedro (D20) com 20 faces triangulares usando CSS 3D
- Cada face será um triângulo com número
- Animação de rolagem: rotação aleatória rápida em 3 eixos (X, Y, Z) com easing que desacelera
- Ao final da animação, o dado para na face com o resultado correto
- Efeitos visuais:
  - Sombra dinâmica que acompanha a rotação
  - Glow dourado nas bordas
  - Partículas/sparkles ao revelar o resultado
  - Resultado em destaque grande com animação "explode"
  - Texto mostrando a composição da rolagem (ex: "14 + 3 = 17")
- Se o resultado for **20 natural**: efeito especial de "Acerto Crítico!" com cores douradas/vermelhas
- Se o resultado for **1 natural**: efeito de "Falha Crítica!" com cores cinzas/vermelhas

> [!NOTE]
> A abordagem será **CSS 3D puro** (sem Three.js) para evitar dependências pesadas. Usaremos `transform-style: preserve-3d` com faces posicionadas via `rotateX/rotateY/translateZ` para criar um poliedro convincente. A animação será mais suave que a implementação atual que aplica rotações 2D a um SVG flat.

#### [MODIFY] [DiceRoller3D.module.css](file:///c:/Users/lucas/Documents/Projetos%20programação/Sites/HystoriaRPG%20-%20Radiant%20Studios/frontend/hystoriarpg/src/components/character/DiceRoller3D.module.css)

- Reescrever completamente com CSS 3D para as faces do dado
- Keyframes de rolagem com variação aleatória
- Efeitos de partículas, glow e sombras dinâmicas
- Animações de acerto/falha crítica
- Composição visual do resultado (dado + bônus = total)

---

### 6. Mecânica de Spell Slots Melhorada

A mecânica atual de clicar nas bolhas é confusa (o comportamento de toggle por posição não é intuitivo).

#### [MODIFY] [DetalheFichaPage.jsx](file:///c:/Users/lucas/Documents/Projetos%20programação/Sites/HystoriaRPG%20-%20Radiant%20Studios/frontend/hystoriarpg/src/pages/DetalheFichaPage.jsx)

- Mudar a semântica: bolhas representam slots **usados** (preenchida = slot gasto)
- Melhorar o handler `handleSlotClick`:
  - Clicar em uma bolha vazia → preenche (gasta o slot)
  - Clicar em uma bolha preenchida → esvazia (recupera o slot)
  - A lógica agora opera por **toggle individual** ao invés da lógica posicional confusa atual
- Adicionar botão **"Restaurar Todos"** por nível (para descanso longo)
- Adicionar tooltip mostrando "X de Y slots disponíveis"
- Usar o optimistic update já implementado para resposta instantânea

#### [MODIFY] [DetalheFichaPage.module.css](file:///c:/Users/lucas/Documents/Projetos%20programação/Sites/HystoriaRPG%20-%20Radiant%20Studios/frontend/hystoriarpg/src/pages/DetalheFichaPage.module.css)

- Adicionar animação de preenchimento/esvaziamento da bolha (pulse ao clicar)
- Adicionar estilos para o botão "Restaurar Todos"
- Melhorar o visual das bolhas com ícone de cristal/diamante ao invés de círculos simples
- Adicionar indicador de "slots restantes" por nível

---

### 7. HP Máximo Editável

#### [MODIFY] [DetalheFichaPage.jsx](file:///c:/Users/lucas/Documents/Projetos%20programação/Sites/HystoriaRPG%20-%20Radiant%20Studios/frontend/hystoriarpg/src/pages/DetalheFichaPage.jsx)

- Quando `isEditMode = true`: HP máximo se torna um campo `<input type="number">`
- Adicionar handler `handleHpMaxChange` que atualiza `hp_max` via `updatePV`
- Se `hp_current > hp_max` após edição, ajustar `hp_current` para o novo máximo

#### [MODIFY] [fichaController.js](file:///c:/Users/lucas/Documents/Projetos%20programação/Sites/HystoriaRPG%20-%20Radiant%20Studios/backend/src/controllers/fichaController.js)

- Adicionar `hp_max` como campo aceito no `atualizarPontos`

---

## Resumo de Arquivos

| Arquivo | Ação | Descrição |
|---------|------|-----------|
| [DetalheFichaPage.jsx](file:///c:/Users/lucas/Documents/Projetos%20programação/Sites/HystoriaRPG%20-%20Radiant%20Studios/frontend/hystoriarpg/src/pages/DetalheFichaPage.jsx) | MODIFY | Modo edição, rolagem de atributos/perícias, spell slots, HP max |
| [DetalheFichaPage.module.css](file:///c:/Users/lucas/Documents/Projetos%20programação/Sites/HystoriaRPG%20-%20Radiant%20Studios/frontend/hystoriarpg/src/pages/DetalheFichaPage.module.css) | MODIFY | Estilos para modo edição, perícias, spell slots |
| [fichasApi.js](file:///c:/Users/lucas/Documents/Projetos%20programação/Sites/HystoriaRPG%20-%20Radiant%20Studios/frontend/hystoriarpg/src/redux/api/fichasApi.js) | MODIFY | Optimistic updates para HP e spell slots |
| [DiceRoller3D.jsx](file:///c:/Users/lucas/Documents/Projetos%20programação/Sites/HystoriaRPG%20-%20Radiant%20Studios/frontend/hystoriarpg/src/components/character/DiceRoller3D.jsx) | MODIFY | Reescrever com dado CSS 3D real |
| [DiceRoller3D.module.css](file:///c:/Users/lucas/Documents/Projetos%20programação/Sites/HystoriaRPG%20-%20Radiant%20Studios/frontend/hystoriarpg/src/components/character/DiceRoller3D.module.css) | MODIFY | CSS 3D para dado, efeitos visuais |
| [DiceRollConfirmModal.jsx](file:///c:/Users/lucas/Documents/Projetos%20programação/Sites/HystoriaRPG%20-%20Radiant%20Studios/frontend/hystoriarpg/src/components/character/DiceRollConfirmModal.jsx) | NEW | Modal de confirmação de rolagem |
| [DiceRollConfirmModal.module.css](file:///c:/Users/lucas/Documents/Projetos%20programação/Sites/HystoriaRPG%20-%20Radiant%20Studios/frontend/hystoriarpg/src/components/character/DiceRollConfirmModal.module.css) | NEW | Estilos do modal de confirmação |
| [fichaController.js](file:///c:/Users/lucas/Documents/Projetos%20programação/Sites/HystoriaRPG%20-%20Radiant%20Studios/backend/src/controllers/fichaController.js) | MODIFY | Aceitar hp_max no endpoint de pontos |

---

## Verification Plan

### Automated Tests
- Não há framework de testes configurado no projeto. Verificação será manual.

### Manual Verification
1. **Modo Edição**: Verificar que o botão toggle habilita/desabilita edição de todos os campos numéricos
2. **Rolagem de Atributos**: Verificar que clicar no atributo fora do modo edição abre o modal de confirmação e rola o dado
3. **Perícias**: Verificar que o botão de dado aparece, que o bônus é exibido, e que o toggle de proficiência funciona no modo edição
4. **Delay HP/Spell Slots**: Verificar que clicar em +1/-1 HP e nas bolhas de spell slot atualiza instantaneamente a UI
5. **Dado 3D**: Verificar que a animação de rolagem é suave, que o dado mostra o resultado correto, e que efeitos de crítico/falha funcionam
6. **Spell Slots**: Verificar que a mecânica de toggle individual funciona corretamente e que o botão "Restaurar Todos" funciona
7. **HP Máximo**: Verificar que hp_max é editável no modo edição e que hp_current é ajustado se necessário

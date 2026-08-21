# Migração HystoriaRPG: Tormenta 20 → D&D 5e (2024)

Converter todo o sistema de ficha automática de RPG do site HystoriaRPG, atualmente baseado em **Tormenta 20**, para o sistema **D&D 5e (2024)**. A mudança abrange modelo de dados, backend, frontend e banco de dados (Supabase), garantindo que toda a mecânica reflita as regras do Player's Handbook 2024.

## Mapeamento Conceitual: Tormenta 20 → D&D 5e 2024

| Conceito Tormenta 20 | Conceito D&D 5e 2024 | Observações |
|---|---|---|
| Raças (Humano, Anão, Elfo…) | **Espécies** (Humano, Elfo, Anão, Halfling…) | Renomeado de "Race" para "Species" no 2024, usaremos "Espécies" |
| Classes (Guerreiro, Mago…) | **Classes** (Guerreiro, Mago, Bárbaro…) | 13 classes no PHB 2024 |
| Origens | **Antecedentes** (Acólito, Criminoso, Sábio…) | Antecedentes agora concedem Talento de Origem + Aumento de Habilidade |
| Atributos: FOR, DES, CON, INT, SAB, CAR | **Valores de Habilidade**: FOR, DES, CON, INT, SAB, CAR | Mesmos 6 atributos |
| Pontos de Vida (PV) | **Pontos de Vida (PV)** | Baseado em Dados de Vida da classe + mod. de CON |
| Pontos de Mana (PM) | **Espaços de Magia** | D&D 5e **não usa mana**, usa Espaços de Magia por círculo |
| Perícias | **Perícias** (18 perícias fixas) | Baseadas em proficiência, ligadas aos Valores de Habilidade |
| Habilidades | **Características e Traços** | Características de Classe, Traços de Espécie, Talentos |
| Divindade | **Deity** (opcional) | Relevante principalmente para Clerics/Paladins |
| Multiclasse | **Multiclassing** | Regras similares, mas com pré-requisitos D&D 5e |

---

## User Review Required

(O usuário definiu que o conteúdo de jogo também será em Português)
> [!IMPORTANT]
> **Spell Slots vs Mana:** Tormenta 20 usa Pontos de Mana, mas D&D 5e 2024 usa Spell Slots. Isso muda fundamentalmente a interface — em vez de um "bar de mana", teremos uma **grade de slots por nível de magia** (1st–9th). A mecânica do backend precisa mudar completamente. Confirmar entendimento.

> [!WARNING]
> **Schema do banco Supabase:** A tabela `fichas` precisará de alterações significativas (colunas removidas, renomeadas, e novas). Fichas existentes de Tormenta 20 **não serão compatíveis** com o novo schema. Se houver dados que precisem ser preservados, será necessário um script de migração.

## Open Questions

> [!IMPORTANT]
> 1. **Qual o nível de detalhe das spell slots?** Devemos implementar tracking completo de spell slots gastos/disponíveis por nível, ou apenas mostrar quantos slots o personagem tem?
> 2. **Equipamento/Inventário:** O sistema atual não parece ter inventário. Devemos adicionar um sistema de inventário completo (armas, armaduras, itens mágicos) seguindo D&D 5e 2024?
> 3. **Existem dados de Tormenta 20 no Supabase** (nas tabelas `racas`, `classes`, `origens`) que precisam ser preservados, ou podemos substituir completamente?

---

## Proposed Changes

### Componente 0: Reestruturação da Arquitetura (Pré-requisito)

Antes de migrar o conteúdo para D&D 5e, o código precisa ser reestruturado para resolver problemas de eficiência, manutenibilidade e performance identificados. Esta fase é um **pré-requisito** que habilita as mudanças seguintes de forma limpa.

---

#### Diagnóstico: Problemas Identificados

| # | Problema | Onde | Impacto |
|---|---|---|---|
| 1 | **Create React App (CRA) descontinuado** | Frontend | CRA foi oficialmente descontinuado. Build lento (~40s+), sem suporte a ESM, sem HMR rápido |
| 2 | **jQuery como dependência** | Frontend `package.json` | Totalmente desnecessário com React. Adiciona ~87KB ao bundle sem uso real |
| 3 | **`webpack.config.js` manual redundante** | Frontend | CRA já gerencia webpack internamente; este arquivo com alias jQuery é lixo técnico |
| 4 | **URLs hardcoded em toda a codebase** | Frontend (8+ ocorrências) | `http://localhost:5000` e `http://localhost:3000` espalhados por `authSlice.js`, `FichasPage.jsx`, `NovaFichaPage.jsx`, `DetalheFichaPage.jsx`, `Header.jsx`. Impossível trocar para produção |
| 5 | **Sem API client centralizado** | Frontend | Cada componente faz `axios.get/post` com `{withCredentials:true}` repetido. Duplicação massiva |
| 6 | **Redux subutilizado** | Frontend | Apenas `authSlice` usa Redux; fichas e campanhas fazem fetch direto nos componentes com `useState`. Sem cache, sem invalidação, sem loading states centralizados |
| 7 | **Controller monolítico (307 linhas)** | Backend `fichaController.js` | Toda a lógica de ficha num único arquivo. Sem service layer, sem separação de concerns |
| 8 | **Lógica de negócio nas rotas** | Backend `authRoutes.js`, `userRoutes.js`, `campanhasRoutes.js` | Rotas contêm lógica de banco diretamente, sem controllers |
| 9 | **Configuração Multer duplicada** | Backend (`fichaRoutes.js`, `userRoutes.js`, `campanhasRoutes.js`) | Mesmo código de configuração multer copiado em 3 arquivos |
| 10 | **Sem validação de input** | Backend | Nenhuma validação estruturada (Joi/Zod). Validação manual espalhada e inconsistente |
| 11 | **Sem design system CSS** | Frontend | CSS variables inexistentes. Cores, fontes, espaçamentos hardcoded em cada `.module.css` |
| 12 | **Supabase client duplicado** | Frontend + Backend | Dois arquivos `supabaseClient.js` sem relação. Frontend usa direto no `NovaFichaPage` (bypass do backend) |
| 13 | **Pasta `frontend/hystoriarpg/` redundante** | Frontend | Nível de nesting desnecessário. Deveria ser `frontend/` direto |
| 14 | **`backend/server.js` mistura preocupações** | Backend | Configuração CORS, rotas, error handling e setup tudo num arquivo |
| 15 | **Sem nodemon no dev** | Backend | `"start": "node server.js"` — sem auto-restart em desenvolvimento |

---

#### Fase 0.1: Migração CRA → Vite

O Create React App foi descontinuado e é significativamente mais lento que o Vite para desenvolvimento.

##### [MODIFY] Estrutura do Frontend

Migrar de CRA para Vite:

1. Criar novo projeto Vite na raiz do frontend
2. Mover todos os arquivos `src/` para a nova estrutura
3. Substituir `react-scripts` por `@vitejs/plugin-react`
4. Renomear variáveis de ambiente: `REACT_APP_*` → `VITE_*`
5. Atualizar `supabaseClient.js`: `process.env.REACT_APP_*` → `import.meta.env.VITE_*`

```diff
# package.json scripts
- "start": "react-scripts start",
- "build": "react-scripts build",
+ "dev": "vite",
+ "build": "vite build",
+ "preview": "vite preview",
```

##### [DELETE] webpack.config.js
Arquivo redundante — Vite tem seu próprio bundler (Rollup/esbuild).

##### [MODIFY] package.json — Remover dependências desnecessárias

```diff
  "dependencies": {
-   "@types/jquery": "^3.5.32",
-   "jquery": "^3.7.1",
-   "jquery.flipster": "^1.1.6",
-   "react-scripts": "5.0.1",
  }
+ "devDependencies": {
+   "vite": "^6.x",
+   "@vitejs/plugin-react": "^4.x",
+ }
```

---

#### Fase 0.2: API Client Centralizado (Frontend)

Eliminar os 8+ `axios` calls hardcoded espalhados pelo projeto.

##### [NEW] `frontend/src/lib/apiClient.js`

Instância Axios configurada centralmente:

```js
import axios from 'axios';

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000',
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

// Interceptor global para tratar 401 (redirect para login)
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      window.location.href = '/auth';
    }
    return Promise.reject(error);
  }
);

export default apiClient;
```

##### [MODIFY] Todos os componentes que usam axios

Substituir em **todos** os arquivos:

```diff
- import axios from 'axios';
- await axios.get('http://localhost:5000/api/fichas', { withCredentials: true });
+ import apiClient from '../lib/apiClient';
+ await apiClient.get('/api/fichas');
```

Arquivos afetados:
- `authSlice.js` (4 calls)
- `FichasPage.jsx` (2 calls)
- `NovaFichaPage.jsx` (1 call)
- `DetalheFichaPage.jsx` (1 call)
- `Header.jsx` (1 call)

---

#### Fase 0.3: Redux com RTK Query (Frontend)

Substituir os `useState` + `useEffect` + `axios` manuais por RTK Query, que fornece cache, invalidação automática, loading states, e refetching.

##### [NEW] `frontend/src/redux/api/fichasApi.js`

```js
import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

export const fichasApi = createApi({
  reducerPath: 'fichasApi',
  baseQuery: fetchBaseQuery({
    baseUrl: import.meta.env.VITE_API_URL || 'http://localhost:5000',
    credentials: 'include',
  }),
  tagTypes: ['Ficha', 'Character'],
  endpoints: (builder) => ({
    getFichas:      builder.query({ query: () => '/api/fichas', providesTags: ['Ficha'] }),
    getFichaById:   builder.query({ query: (id) => `/api/fichas/${id}`, providesTags: ['Character'] }),
    createFicha:    builder.mutation({ query: (body) => ({ url: '/api/fichas', method: 'POST', body }), invalidatesTags: ['Ficha'] }),
    deleteFicha:    builder.mutation({ query: (id) => ({ url: `/api/fichas/${id}`, method: 'DELETE' }), invalidatesTags: ['Ficha'] }),
    updateFicha:    builder.mutation({ query: ({ id, ...body }) => ({ url: `/api/fichas/${id}/info`, method: 'POST', body }), invalidatesTags: ['Character'] }),
    // ... endpoints adicionais para pontos, atributos, etc.
  }),
});

export const {
  useGetFichasQuery,
  useGetFichaByIdQuery,
  useCreateFichaMutation,
  useDeleteFichaMutation,
  useUpdateFichaMutation,
} = fichasApi;
```

##### [NEW] `frontend/src/redux/api/dataApi.js`

```js
// RTK Query API para dados estáticos de D&D (species, classes, backgrounds)
// Substitui o custom hook useDndData.js proposto anteriormente
export const dataApi = createApi({
  reducerPath: 'dataApi',
  baseQuery: fetchBaseQuery({ baseUrl: import.meta.env.VITE_API_URL }),
  endpoints: (builder) => ({
    getSpecies:     builder.query({ query: () => '/api/data/species' }),
    getClasses:     builder.query({ query: () => '/api/data/classes' }),
    getBackgrounds: builder.query({ query: () => '/api/data/backgrounds' }),
    getSkills:      builder.query({ query: () => '/api/data/skills' }),
  }),
});
```

##### [MODIFY] `frontend/src/redux/store.js`

```diff
  import { configureStore } from '@reduxjs/toolkit';
  import authReducer from './authSlice';
+ import { fichasApi } from './api/fichasApi';
+ import { dataApi } from './api/dataApi';

  export const store = configureStore({
    reducer: {
      auth: authReducer,
+     [fichasApi.reducerPath]: fichasApi.reducer,
+     [dataApi.reducerPath]: dataApi.reducer,
    },
+   middleware: (getDefaultMiddleware) =>
+     getDefaultMiddleware().concat(fichasApi.middleware, dataApi.middleware),
  });
```

##### Impacto nos componentes

Com RTK Query, os componentes ficam drasticamente mais simples:

```diff
// FichasPage.jsx — Antes (27 linhas de boilerplate)
- const [fichas, setFichas] = useState([]);
- const [loading, setLoading] = useState(true);
- const [error, setError] = useState(null);
- useEffect(() => { axios.get(...)... }, []);

// FichasPage.jsx — Depois (1 linha)
+ const { data: fichas = [], isLoading, error } = useGetFichasQuery();
```

---

#### Fase 0.4: Reestruturação do Backend

Separar concerns com service layer, validação centralizada e configuração limpa.

##### Nova estrutura de pastas do Backend:

```
backend/
├── server.js                      # Apenas bootstrap (import app + listen)
├── app.js                         # [NEW] Config Express, middlewares, rotas
├── src/
│   ├── config/
│   │   ├── supabaseClient.js
│   │   ├── multerConfig.js        # [NEW] Config Multer única
│   │   └── gameData/              # [NEW] Subpasta para dados D&D
│   │       ├── classesData.js
│   │       ├── speciesData.js
│   │       ├── backgroundsData.js
│   │       ├── skillsData.js
│   │       └── spellSlotsTable.js
│   ├── controllers/
│   │   ├── authController.js      # [NEW] Extrair lógica de authRoutes
│   │   ├── fichaController.js     # [MODIFY] Refatorar para chamar services
│   │   ├── userController.js      # [NEW] Extrair lógica de userRoutes
│   │   └── campanhaController.js  # [NEW] Extrair lógica de campanhasRoutes
│   ├── services/                  # [NEW] Camada de serviço
│   │   ├── fichaService.js        # Lógica de negócio de fichas
│   │   ├── authService.js         # Lógica de negócio de auth
│   │   └── dndCalculator.js       # [NEW] Cálculos D&D (HP, mods, proficiency)
│   ├── middleware/
│   │   ├── autenticacao.js
│   │   ├── validate.js            # [NEW] Middleware de validação genérico
│   │   └── errorHandler.js        # [NEW] Error handler centralizado
│   ├── validators/                # [NEW] Schemas de validação
│   │   ├── fichaSchemas.js
│   │   └── authSchemas.js
│   └── routes/
│       ├── authRoutes.js          # [MODIFY] Só define rotas, lógica no controller
│       ├── fichaRoutes.js
│       ├── userRoutes.js
│       └── dataRoutes.js
```

##### [NEW] `backend/app.js`

Separar a configuração do Express do `server.js`:

```js
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const { errorHandler } = require('./src/middleware/errorHandler');

const app = express();

// Middlewares
app.use(cors({ origin: process.env.CORS_ORIGIN || 'http://localhost:5173', credentials: true }));
app.use(cookieParser());
app.use(express.json());

// Rotas
app.use('/auth', require('./src/routes/authRoutes'));
app.use('/api/usuario', require('./src/middleware/autenticacao'), require('./src/routes/userRoutes'));
app.use('/api/campanhas', require('./src/middleware/autenticacao'), require('./src/routes/campanhasRoutes'));
app.use('/api/fichas', require('./src/middleware/autenticacao'), require('./src/routes/fichaRoutes'));
app.use('/api/data', require('./src/routes/dataRoutes'));

// Error handler global
app.use(errorHandler);

module.exports = app;
```

##### [MODIFY] `backend/server.js` — Simplificar para bootstrap

```js
require('dotenv').config();
const app = require('./app');
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`API running on port ${PORT}`));
```

##### [NEW] `backend/src/config/multerConfig.js`

Configuração Multer única (atualmente duplicada em 3 arquivos):

```js
const multer = require('multer');
const storage = multer.memoryStorage();
const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 } });
module.exports = upload;
```

##### [NEW] `backend/src/services/dndCalculator.js`

Isolar toda a lógica de cálculos D&D 5e:

```js
// Calcula modifier a partir do ability score
const getModifier = (score) => Math.floor((score - 10) / 2);

// Calcula proficiency bonus a partir do nível
const getProficiencyBonus = (level) => Math.ceil(level / 4) + 1;

// Calcula HP máximo a partir de classe + nível + CON
const calculateMaxHP = (hitDice, level, conModifier) => {
  return hitDice + ((Math.ceil(hitDice / 2) + 1) * (level - 1)) + (conModifier * level);
};

// Determina spell slots para um dado nível e tipo de caster
const getSpellSlots = (level, casterType) => { /* ... */ };

module.exports = { getModifier, getProficiencyBonus, calculateMaxHP, getSpellSlots };
```

##### [NEW] `backend/src/middleware/errorHandler.js`

Error handler centralizado (atualmente inline no `server.js`):

```js
const multer = require('multer');

const errorHandler = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: 'File too large. Maximum is 5MB.' });
    }
  }
  console.error(`[${new Date().toISOString()}] ${err.stack || err.message}`);
  res.status(err.status || 500).json({
    error: process.env.NODE_ENV === 'production' ? 'Internal server error' : err.message,
  });
};

module.exports = { errorHandler };
```

##### [MODIFY] `backend/package.json` — Adicionar nodemon para dev

```diff
  "scripts": {
-   "start": "node server.js"
+   "start": "node server.js",
+   "dev": "nodemon server.js"
  },
+ "devDependencies": {
+   "nodemon": "^3.x"
+ }
```

---

#### Fase 0.5: Design System CSS (Frontend)

Criar um sistema de design centralizado para eliminar valores hardcoded espalhados nos 10+ arquivos `.module.css`.

##### [MODIFY] `frontend/src/index.css` — CSS Custom Properties globais

```css
:root {
  /* Colors — D&D themed dark palette */
  --color-bg-primary: #0f0f1a;
  --color-bg-secondary: #1a1a2e;
  --color-bg-card: #16213e;
  --color-bg-elevated: #1e2a4a;
  --color-accent-primary: #c9a84c;     /* D&D gold */
  --color-accent-secondary: #8b5e3c;   /* Parchment brown */
  --color-text-primary: #e8e6e3;
  --color-text-secondary: #a0a0b0;
  --color-text-accent: #c9a84c;
  --color-danger: #dc3545;
  --color-success: #28a745;
  --color-border: rgba(201, 168, 76, 0.2);

  /* Typography */
  --font-heading: 'Cinzel', serif;      /* D&D-style headings */
  --font-body: 'Inter', sans-serif;
  --font-mono: 'JetBrains Mono', monospace;

  /* Spacing scale */
  --space-xs: 4px;
  --space-sm: 8px;
  --space-md: 16px;
  --space-lg: 24px;
  --space-xl: 32px;
  --space-2xl: 48px;

  /* Border radius */
  --radius-sm: 4px;
  --radius-md: 8px;
  --radius-lg: 12px;
  --radius-xl: 16px;

  /* Shadows */
  --shadow-sm: 0 1px 3px rgba(0,0,0,0.3);
  --shadow-md: 0 4px 12px rgba(0,0,0,0.4);
  --shadow-lg: 0 8px 32px rgba(0,0,0,0.5);
  --shadow-glow: 0 0 20px rgba(201,168,76,0.15);

  /* Transitions */
  --transition-fast: 150ms ease;
  --transition-normal: 300ms ease;
  --transition-slow: 500ms ease;
}
```

Todos os `.module.css` serão atualizados para usar essas variáveis em vez de valores hardcoded.

---

#### Fase 0.6: Reorganização de Pastas (Frontend)

##### Nova estrutura de pastas do Frontend:

```
frontend/src/
├── assets/
│   └── images/
├── components/
│   ├── common/            # [NEW] Componentes reutilizáveis
│   │   ├── Button.jsx
│   │   ├── Card.jsx
│   │   ├── LoadingSpinner.jsx
│   │   └── Modal.jsx
│   ├── layout/            # [RENAME] de components/
│   │   ├── Header.jsx
│   │   ├── Footer.jsx
│   │   └── Layout.jsx
│   └── character/         # [NEW] Componentes da ficha
│       ├── AbilityScoreCard.jsx
│       ├── CombatStats.jsx
│       ├── SkillsList.jsx
│       ├── SpellSlots.jsx
│       ├── DeathSaves.jsx
│       └── EquipmentList.jsx
├── pages/
│   ├── AuthPage.jsx
│   ├── HomePage.jsx
│   ├── CharacterListPage.jsx    # [RENAME] FichasPage.jsx
│   ├── CharacterDetailPage.jsx  # [RENAME] DetalheFichaPage.jsx
│   ├── NewCharacterPage.jsx     # [RENAME] NovaFichaPage.jsx
│   └── CampaignsPage.jsx       # [RENAME] CampanhasPage.jsx
├── lib/
│   ├── apiClient.js       # [NEW] Axios configurado
│   └── dndUtils.js        # [NEW] Funções utilitárias D&D (modifier calc, etc.)
├── redux/
│   ├── store.js
│   ├── authSlice.js
│   └── api/               # [NEW] RTK Query
│       ├── fichasApi.js
│       └── dataApi.js
├── styles/
│   └── AuthForm.module.css
├── index.css              # Design system
├── App.jsx
└── main.jsx               # [RENAME] index.js (padrão Vite)
```

##### [DELETE] `frontend/src/supabaseClient.js`

O frontend **não deve** acessar Supabase diretamente. Todo acesso a dados deve passar pelo backend API. Atualmente, `NovaFichaPage.jsx` faz:

```js
// PROBLEMÁTICO — bypass do backend, acesso direto ao banco
const { data } = await supabase.from('racas').select('*');
```

Isso será substituído por chamadas ao backend via RTK Query.

---

#### Resumo da Reestruturação (Fase 0)

| Fase | O que muda | Benefício |
|---|---|---|
| 0.1 | CRA → Vite | Build 10x mais rápido, HMR instantâneo, ESM nativo |
| 0.2 | API Client centralizado | Uma mudança de URL afeta tudo, interceptors globais |
| 0.3 | RTK Query | Cache automático, menos boilerplate, loading states |
| 0.4 | Service layer + controllers | Separação de concerns, testabilidade, DRY |
| 0.5 | Design System CSS | Consistência visual, tema facilmente alterável |
| 0.6 | Reorganização de pastas | Navegação intuitiva, componentes modulares |

> [!NOTE]
> A Fase 0 deve ser executada **antes** das fases de migração de conteúdo (Componentes 1–9). Isso garante que as novas features de D&D 5e sejam implementadas sobre uma base limpa e escalável.

---

### Componente 1: Dados Estáticos de D&D 5e 2024 (Backend)

Substituir completamente os dados de Tormenta 20 por dados de D&D 5e 2024. Esses arquivos servem como fonte de verdade para validação no backend e para popular selects no frontend.

---

#### [MODIFY] [classesData.js](file:///c:/Users/lucas/Documents/Projetos%20programação/Sites/HystoriaRPG%20-%20Radiant%20Studios/backend/src/config/classesData.js)

Substituir as classes de Tormenta 20 pelas 13 classes do D&D 5e 2024 (conforme wiki dnd2024.wikidot.com):

```js
module.exports = {
  "Artífice":   { hitDice: 8,  primaryAbility: "INT", savingThrows: ["CON","INT"], 
                  subclasses: ["Alquimista","Armeiro","Artilheiro","Ferreiro de Batalha"] },
  "Bárbaro":    { hitDice: 12, primaryAbility: "FOR", savingThrows: ["FOR","CON"],
                  subclasses: ["Caminho do Furioso","Caminho do Coração Selvagem","Caminho da Árvore do Mundo","Caminho do Zelote"] },
  "Bardo":      { hitDice: 8,  primaryAbility: "CAR", savingThrows: ["DES","CAR"],
                  subclasses: ["Colégio da Dança","Colégio do Glamour","Colégio do Conhecimento","Colégio dos Espíritos","Colégio da Lua","Colégio da Bravura"] },
  "Clérigo":    { hitDice: 8,  primaryAbility: "SAB", savingThrows: ["SAB","CAR"],
                  subclasses: ["Domínio da Sepultura","Domínio do Conhecimento","Domínio da Vida","Domínio da Luz","Domínio da Enganação","Domínio da Guerra"] },
  "Druida":     { hitDice: 8,  primaryAbility: "SAB", savingThrows: ["INT","SAB"],
                  subclasses: ["Círculo da Terra","Círculo da Lua","Círculo do Mar","Círculo das Estrelas"] },
  "Guerreiro":  { hitDice: 10, primaryAbility: "FOR/DES", savingThrows: ["FOR","CON"],
                  subclasses: ["Mestre de Batalha","Campeão","Cavaleiro Arcano","Guerreiro Psíquico"] },
  "Monge":      { hitDice: 8,  primaryAbility: "DES/SAB", savingThrows: ["FOR","DES"],
                  subclasses: ["Guerreiro da Misericórdia","Guerreiro da Sombra","Guerreiro dos Elementos","Guerreiro da Mão Aberta"] },
  "Paladino":   { hitDice: 10, primaryAbility: "FOR/CAR", savingThrows: ["SAB","CAR"],
                  subclasses: ["Juramento de Devoção","Juramento de Glória","Juramento dos Anciões","Juramento de Vingança"] },
  "Patrulheiro":{ hitDice: 10, primaryAbility: "DES/SAB", savingThrows: ["FOR","DES"],
                  subclasses: ["Mestre das Feras","Andarilho Feérico","Rastreador Sombrio","Caçador"] },
  "Ladino":     { hitDice: 8,  primaryAbility: "DES", savingThrows: ["DES","INT"],
                  subclasses: ["Trapaceiro Arcano","Assassino","Fantasma","Lâmina da Alma","Ladrão"] },
  "Feiticeiro": { hitDice: 6,  primaryAbility: "CAR", savingThrows: ["CON","CAR"],
                  subclasses: ["Feitiçaria Aberrante","Feitiçaria Mecânica","Feitiçaria Dracônica","Feitiçaria das Sombras","Magia Selvagem"] },
  "Bruxo":      { hitDice: 8,  primaryAbility: "CAR", savingThrows: ["SAB","CAR"],
                  subclasses: ["Patrono Arquifada","Patrono Celestial","Patrono Corruptor","Patrono Grande Antigo","Patrono Morto-Vivo"] },
  "Mago":       { hitDice: 6,  primaryAbility: "INT", savingThrows: ["INT","SAB"],
                  subclasses: ["Abjurador","Lâmina Arcana","Adivinho","Evocador","Ilusionista"] },
};
```

#### [MODIFY] [racasData.js](file:///c:/Users/lucas/Documents/Projetos%20programação/Sites/HystoriaRPG%20-%20Radiant%20Studios/backend/src/config/racasData.js)

Renomear para `speciesData.js` e popular com as Species do D&D 5e 2024 (conforme wiki):

```js
// Espécies do PHB 2024 (core) + suplementos
module.exports = {
  "Humano":      { size: "Médio", speed: 30, traits: ["Engenhoso","Habilidoso","Versátil"] },
  "Elfo":        { size: "Médio", speed: 30, traits: ["Visão no Escuro","Ancestralidade Feérica","Sentidos Aguçados","Transe"] },
  "Anão":        { size: "Médio", speed: 30, traits: ["Visão no Escuro","Resiliência Anã","Firmeza Anã","Conhecimento de Pedras"] },
  "Halfling":    { size: "Pequeno", speed: 30, traits: ["Bravo","Agilidade Halfling","Sortudo","Furtividade Natural"] },
  "Gnomo":       { size: "Pequeno", speed: 30, traits: ["Visão no Escuro","Astúcia Gnômica","Linhagem Gnômica"] },
  "Orc":         { size: "Médio", speed: 30, traits: ["Surto de Adrenalina","Visão no Escuro","Resistência Implacável"] },
  "Tiefling":    { size: "Médio", speed: 30, traits: ["Visão no Escuro","Legado Infernal","Presença de Outro Mundo"] },
  "Draconato":   { size: "Médio", speed: 30, traits: ["Ancestralidade Dracônica","Arma de Sopro","Resistência a Dano","Visão no Escuro"] },
  "Golias":      { size: "Médio", speed: 35, traits: ["Ancestralidade Gigante","Forma Grande","Compleição Poderosa"] },
  "Aasimar":     { size: "Médio", speed: 30, traits: ["Resistência Celestial","Visão no Escuro","Mãos Curadoras","Portador da Luz"] },
};
```

#### [NEW] backgroundsData.js

`backend/src/config/backgroundsData.js` — Backgrounds do D&D 5e 2024 (16 do PHB):

```js
module.exports = {
  "Acólito":      { abilityScores: ["+2 SAB","+1 INT"], skillProficiencies: ["Intuição","Religião"], originFeat: "Iniciado em Magia (Clérigo)" },
  "Artesão":      { abilityScores: ["+2 INT","+1 CAR"], skillProficiencies: ["Investigação","Persuasão"], originFeat: "Artesão" },
  "Charlatão":    { abilityScores: ["+2 CAR","+1 DES"], skillProficiencies: ["Enganação","Prestidigitação"], originFeat: "Habilidoso" },
  "Criminoso":    { abilityScores: ["+2 DES","+1 INT"], skillProficiencies: ["Furtividade","Ferramentas de Ladrão"], originFeat: "Alerta" },
  "Artista":      { abilityScores: ["+2 CAR","+1 DES"], skillProficiencies: ["Acrobacia","Atuação"], originFeat: "Músico" },
  "Fazendeiro":   { abilityScores: ["+2 CON","+1 SAB"], skillProficiencies: ["Lidar com Animais","Natureza"], originFeat: "Resistente" },
  "Guarda":       { abilityScores: ["+2 FOR","+1 SAB"], skillProficiencies: ["Atletismo","Percepção"], originFeat: "Alerta" },
  "Guia":         { abilityScores: ["+2 SAB","+1 DES"], skillProficiencies: ["Furtividade","Sobrevivência"], originFeat: "Iniciado em Magia (Druida)" },
  "Eremita":      { abilityScores: ["+2 SAB","+1 CON"], skillProficiencies: ["Medicina","Religião"], originFeat: "Curandeiro" },
  "Mercador":     { abilityScores: ["+2 CAR","+1 INT"], skillProficiencies: ["Lidar com Animais","Persuasão"], originFeat: "Sortudo" },
  "Nobre":        { abilityScores: ["+2 CAR","+1 INT"], skillProficiencies: ["História","Persuasão"], originFeat: "Habilidoso" },
  "Sábio":        { abilityScores: ["+2 INT","+1 SAB"], skillProficiencies: ["Arcanismo","História"], originFeat: "Iniciado em Magia (Mago)" },
  "Marinheiro":   { abilityScores: ["+2 DES","+1 SAB"], skillProficiencies: ["Acrobacia","Percepção"], originFeat: "Brigão de Taverna" },
  "Escriba":      { abilityScores: ["+2 INT","+1 SAB"], skillProficiencies: ["Investigação","Percepção"], originFeat: "Habilidoso" },
  "Soldado":      { abilityScores: ["+2 FOR","+1 CON"], skillProficiencies: ["Atletismo","Intimidação"], originFeat: "Atacante Selvagem" },
  "Viajante":     { abilityScores: ["+2 SAB","+1 CON"], skillProficiencies: ["Intuição","Furtividade"], originFeat: "Sortudo" },
};
```

#### [NEW] skillsData.js

`backend/src/config/skillsData.js` — As 18 skills fixas do D&D 5e 2024:

```js
module.exports = {
  "Acrobacia":         { ability: "DES" },
  "Lidar com Animais": { ability: "SAB" },
  "Arcanismo":         { ability: "INT" },
  "Atletismo":         { ability: "FOR" },
  "Enganação":         { ability: "CAR" },
  "História":          { ability: "INT" },
  "Intuição":          { ability: "SAB" },
  "Intimidação":       { ability: "CAR" },
  "Investigação":      { ability: "INT" },
  "Medicina":          { ability: "SAB" },
  "Natureza":          { ability: "INT" },
  "Percepção":         { ability: "SAB" },
  "Atuação":           { ability: "CAR" },
  "Persuasão":         { ability: "CAR" },
  "Religião":          { ability: "INT" },
  "Prestidigitação":   { ability: "DES" },
  "Furtividade":       { ability: "DES" },
  "Sobrevivência":     { ability: "SAB" },
};
```

#### [NEW] spellSlotsTable.js

`backend/src/config/spellSlotsTable.js` — Tabela de Spell Slots por nível para Full Casters (D&D 5e 2024):

```js
// Cada posição do array = [1st, 2nd, 3rd, 4th, 5th, 6th, 7th, 8th, 9th]
module.exports = {
  fullCaster: {  // Bard, Cleric, Druid, Sorcerer, Wizard
    1:  [2,0,0,0,0,0,0,0,0],
    2:  [3,0,0,0,0,0,0,0,0],
    3:  [4,2,0,0,0,0,0,0,0],
    4:  [4,3,0,0,0,0,0,0,0],
    5:  [4,3,2,0,0,0,0,0,0],
    // ... até nível 20
  },
  halfCaster: {  // Paladin, Ranger, Artificer
    2:  [2,0,0,0,0,0,0,0,0],
    3:  [3,0,0,0,0,0,0,0,0],
    5:  [4,2,0,0,0,0,0,0,0],
    // ... até nível 20
  },
  warlock: {  // Sistema de Pact Magic
    1:  { slots: 1, slotLevel: 1 },
    2:  { slots: 2, slotLevel: 1 },
    // ... até nível 20
  }
};
```

#### [DELETE] importRacas.js

`backend/src/config/importRacas.js` — Script específico de Tormenta 20 para importar raças. Será removido.

---

### Componente 2: Banco de Dados — Novo Projeto Supabase

O projeto será migrado para um **novo projeto Supabase**, abandonando o projeto antigo (`rlrzpqpyqracpolvzwhi`) que continha dados de Tormenta 20. Todas as tabelas serão criadas do zero com schema adequado para D&D 5e 2024.

---

#### 2.1 — Migração de Credenciais

**Projeto antigo (DESCARTADO):**
- URL: `https://rlrzpqpyqracpolvzwhi.supabase.co`

**Novo projeto:**
- Project ID: `mmbgzmxpszwoszdtniui`
- URL: `https://mmbgzmxpszwoszdtniui.supabase.co`
- Public API Key: `sb_publishable_REDACTED`
- Secret API Key: `sb_secret_REDACTED`
- JWT Key: `REDACTED`

---

#### [MODIFY] `backend/.env`

```env
SUPABASE_URL=https://mmbgzmxpszwoszdtniui.supabase.co
SUPABASE_ANON_KEY=sb_publishable_REDACTED
SUPABASE_SERVICE_KEY=sb_secret_REDACTED
JWT_SECRET=REDACTED
PORT=5000
CORS_ORIGIN=http://localhost:5173
NODE_ENV=development
```

#### [MODIFY] `frontend/.env`

Após a migração para Vite (Fase 0.1), as variáveis mudam de `REACT_APP_*` para `VITE_*`:

```env
VITE_SUPABASE_URL=https://mmbgzmxpszwoszdtniui.supabase.co
VITE_SUPABASE_ANON_KEY=sb_publishable_REDACTED
VITE_API_URL=http://localhost:5000
```

> [!NOTE]
> Após a reestruturação (Fase 0), o frontend **não usa** o Supabase client diretamente — todas as chamadas passam pelo backend API. As variáveis `VITE_SUPABASE_*` são mantidas apenas caso o Supabase Auth client-side seja necessário no futuro.

---

#### 2.2 — Schema Completo do Banco de Dados

Todas as tabelas são criadas do zero no novo projeto. O SQL abaixo deve ser executado no **SQL Editor** do Supabase Dashboard.

##### [NEW] Tabela `usuarios` — Perfis de Usuário

```sql
-- ============================================================
-- TABELA: usuarios
-- Perfil público do usuário, vinculado ao auth.users do Supabase
-- ============================================================
CREATE TABLE IF NOT EXISTS public.usuarios (
  id          UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username    TEXT UNIQUE NOT NULL,
  email       TEXT UNIQUE NOT NULL,
  foto_perfil TEXT DEFAULT NULL,
  created_at  TIMESTAMPTZ DEFAULT now(),
  updated_at  TIMESTAMPTZ DEFAULT now()
);

-- Trigger para criar perfil automaticamente ao registrar
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.usuarios (id, username, email)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'username', 'user_' || LEFT(NEW.id::TEXT, 8)),
    NEW.email
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
```

##### [NEW] Tabela `characters` — Fichas de Personagem D&D 5e 2024

```sql
-- ============================================================
-- TABELA: characters
-- Ficha completa de personagem D&D 5e (2024)
-- Substitui a antiga tabela "fichas" de Tormenta 20
-- ============================================================
CREATE TABLE IF NOT EXISTS public.characters (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id             UUID NOT NULL REFERENCES public.usuarios(id) ON DELETE CASCADE,

  -- === IDENTIDADE ===
  name                TEXT NOT NULL,
  species             TEXT NOT NULL DEFAULT '',
  background          TEXT NOT NULL DEFAULT '',
  alignment           TEXT DEFAULT '',
  backstory           TEXT DEFAULT '',
  foto_personagem     TEXT DEFAULT NULL,

  -- === CLASSE ===
  classes             JSONB NOT NULL DEFAULT '[{"name":"","subclass":"","level":1}]',
  -- Formato: [{ "name": "Fighter", "subclass": "Champion", "level": 5 }]
  level               INTEGER NOT NULL DEFAULT 1 CHECK (level >= 1 AND level <= 20),
  experience_points   INTEGER DEFAULT 0,
  is_multiclass       BOOLEAN DEFAULT FALSE,

  -- === ABILITY SCORES ===
  -- Formato: { "FOR": 10, "DES": 14, "CON": 12, "INT": 8, "SAB": 15, "CAR": 13 }
  ability_scores      JSONB NOT NULL DEFAULT '{"FOR":10,"DES":10,"CON":10,"INT":10,"SAB":10,"CAR":10}',

  -- === COMBATE ===
  armor_class         INTEGER NOT NULL DEFAULT 10,
  initiative          INTEGER DEFAULT 0,
  speed               INTEGER NOT NULL DEFAULT 30,
  proficiency_bonus   INTEGER NOT NULL DEFAULT 2,

  -- === HIT POINTS ===
  hp_max              INTEGER NOT NULL DEFAULT 10,
  hp_current          INTEGER NOT NULL DEFAULT 10,
  hp_temp             INTEGER DEFAULT 0,
  hit_dice_total      INTEGER NOT NULL DEFAULT 1,
  hit_dice_used       INTEGER DEFAULT 0,
  death_saves         JSONB DEFAULT '{"successes":0,"failures":0}',
  -- Formato: { "successes": 0-3, "failures": 0-3 }

  -- === PROFICIENCIES ===
  saving_throws       JSONB DEFAULT '{"FOR":false,"DES":false,"CON":false,"INT":false,"SAB":false,"CAR":false}',
  -- Formato: { "FOR": true, "DES": false, ... }
  skill_proficiencies JSONB DEFAULT '{}',
  -- Formato: { "Acrobatics": "none" | "proficient" | "expertise", ... }

  -- === MAGIA (Spell Slots) ===
  spell_slots_max     JSONB DEFAULT '[0,0,0,0,0,0,0,0,0]',
  -- Array de 9 posições: [1st, 2nd, 3rd, 4th, 5th, 6th, 7th, 8th, 9th]
  spell_slots_used    JSONB DEFAULT '[0,0,0,0,0,0,0,0,0]',
  spells_known        JSONB DEFAULT '[]',
  -- Formato: [{ "name": "Fire Bolt", "level": 0, "school": "Evocation", "prepared": true }]
  spellcasting_ability TEXT DEFAULT NULL,
  -- "INT" | "WIS" | "CHA" | null (para non-casters)

  -- === FEATURES, FEATS, TRAITS ===
  features            JSONB DEFAULT '[]',
  -- Formato: [{ "name": "Second Wind", "source": "Fighter", "description": "...", "uses_max": 1, "uses_current": 1 }]
  feats               JSONB DEFAULT '[]',
  -- Formato: [{ "name": "Alert", "source": "Background", "description": "..." }]
  species_traits      JSONB DEFAULT '[]',
  -- Formato: [{ "name": "Darkvision", "description": "..." }]

  -- === EQUIPAMENTO ===
  equipment           JSONB DEFAULT '[]',
  -- Formato: [{ "name": "Longsword", "type": "weapon", "quantity": 1, "equipped": true, "properties": "Versatile (1d10)" }]
  currency            JSONB DEFAULT '{"cp":0,"sp":0,"ep":0,"gp":0,"pp":0}',

  -- === NOTAS ===
  notes               TEXT DEFAULT '',

  -- === METADATA ===
  created_at          TIMESTAMPTZ DEFAULT now(),
  updated_at          TIMESTAMPTZ DEFAULT now()
);

-- Índice para buscar fichas de um usuário rapidamente
CREATE INDEX idx_characters_user_id ON public.characters(user_id);

-- Trigger para atualizar updated_at automaticamente
CREATE OR REPLACE FUNCTION public.update_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER characters_updated_at
  BEFORE UPDATE ON public.characters
  FOR EACH ROW EXECUTE FUNCTION public.update_timestamp();
```

##### [NEW] Tabela `campaigns` — Campanhas

```sql
-- ============================================================
-- TABELA: campaigns
-- Substitui a antiga tabela "campanhas"
-- ============================================================
CREATE TABLE IF NOT EXISTS public.campaigns (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  master_id   UUID NOT NULL REFERENCES public.usuarios(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,
  description TEXT DEFAULT '',
  image_url   TEXT DEFAULT NULL,
  invite_code TEXT UNIQUE DEFAULT encode(gen_random_bytes(6), 'hex'),
  is_active   BOOLEAN DEFAULT TRUE,
  created_at  TIMESTAMPTZ DEFAULT now(),
  updated_at  TIMESTAMPTZ DEFAULT now()
);

-- Tabela de junção: personagens participando de campanhas
CREATE TABLE IF NOT EXISTS public.campaign_characters (
  campaign_id  UUID REFERENCES public.campaigns(id) ON DELETE CASCADE,
  character_id UUID REFERENCES public.characters(id) ON DELETE CASCADE,
  joined_at    TIMESTAMPTZ DEFAULT now(),
  PRIMARY KEY (campaign_id, character_id)
);

CREATE INDEX idx_campaigns_master_id ON public.campaigns(master_id);

CREATE OR REPLACE TRIGGER campaigns_updated_at
  BEFORE UPDATE ON public.campaigns
  FOR EACH ROW EXECUTE FUNCTION public.update_timestamp();
```

##### [NEW] Tabelas de Referência — Dados D&D 5e 2024

```sql
-- ============================================================
-- TABELA: ref_species
-- Dados de referência das Species do D&D 5e 2024
-- ============================================================
CREATE TABLE IF NOT EXISTS public.ref_species (
  id      SERIAL PRIMARY KEY,
  name    TEXT UNIQUE NOT NULL,
  size    TEXT NOT NULL DEFAULT 'Medium',
  speed   INTEGER NOT NULL DEFAULT 30,
  traits  JSONB DEFAULT '[]'
  -- Formato: ["Darkvision", "Fey Ancestry", "Keen Senses", "Trance"]
);

-- ============================================================
-- TABELA: ref_classes
-- Dados de referência das Classes do D&D 5e 2024
-- ============================================================
CREATE TABLE IF NOT EXISTS public.ref_classes (
  id              SERIAL PRIMARY KEY,
  name            TEXT UNIQUE NOT NULL,
  hit_dice        INTEGER NOT NULL,
  primary_ability TEXT NOT NULL,
  saving_throws   JSONB NOT NULL DEFAULT '[]',
  -- Formato: ["STR", "CON"]
  subclasses      JSONB NOT NULL DEFAULT '[]',
  -- Formato: ["Champion", "Battle Master", "Eldritch Knight", ...]
  caster_type     TEXT DEFAULT NULL
  -- "full" | "half" | "pact" | null (para non-casters)
);

-- ============================================================
-- TABELA: ref_backgrounds
-- Dados de referência dos Backgrounds do D&D 5e 2024
-- ============================================================
CREATE TABLE IF NOT EXISTS public.ref_backgrounds (
  id                  SERIAL PRIMARY KEY,
  name                TEXT UNIQUE NOT NULL,
  ability_scores      JSONB NOT NULL DEFAULT '[]',
  -- Formato: ["+2 WIS", "+1 INT"]
  skill_proficiencies JSONB NOT NULL DEFAULT '[]',
  -- Formato: ["Insight", "Religion"]
  origin_feat         TEXT NOT NULL DEFAULT ''
);
```

---

#### 2.3 — Row Level Security (RLS)

Todas as tabelas devem ter RLS ativado para garantir que cada usuário só acesse seus próprios dados.

```sql
-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

-- === USUARIOS ===
ALTER TABLE public.usuarios ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own profile"
  ON public.usuarios FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile"
  ON public.usuarios FOR UPDATE
  USING (auth.uid() = id);

-- === CHARACTERS ===
ALTER TABLE public.characters ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own characters"
  ON public.characters FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own characters"
  ON public.characters FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own characters"
  ON public.characters FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own characters"
  ON public.characters FOR DELETE
  USING (auth.uid() = user_id);

-- === CAMPAIGNS ===
ALTER TABLE public.campaigns ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Masters can view their campaigns"
  ON public.campaigns FOR SELECT
  USING (auth.uid() = master_id);

CREATE POLICY "Masters can create campaigns"
  ON public.campaigns FOR INSERT
  WITH CHECK (auth.uid() = master_id);

CREATE POLICY "Masters can update their campaigns"
  ON public.campaigns FOR UPDATE
  USING (auth.uid() = master_id);

CREATE POLICY "Masters can delete their campaigns"
  ON public.campaigns FOR DELETE
  USING (auth.uid() = master_id);

-- === TABELAS DE REFERÊNCIA (leitura pública) ===
ALTER TABLE public.ref_species ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ref_classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ref_backgrounds ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read species" ON public.ref_species FOR SELECT USING (true);
CREATE POLICY "Anyone can read classes" ON public.ref_classes FOR SELECT USING (true);
CREATE POLICY "Anyone can read backgrounds" ON public.ref_backgrounds FOR SELECT USING (true);
```

---

#### 2.4 — Seed Data (Dados Iniciais)

Script SQL para popular as tabelas de referência com dados do D&D 5e 2024.

```sql
-- ============================================================
-- SEED: ref_species (10 Species do PHB 2024)
-- ============================================================
INSERT INTO public.ref_species (name, size, speed, traits) VALUES
  ('Humano',     'Médio',   30, '["Engenhoso","Habilidoso","Versátil"]'),
  ('Elfo',       'Médio',   30, '["Visão no Escuro","Ancestralidade Feérica","Sentidos Aguçados","Transe"]'),
  ('Anão',       'Médio',   30, '["Visão no Escuro","Resiliência Anã","Firmeza Anã","Conhecimento de Pedras"]'),
  ('Halfling',   'Pequeno', 30, '["Bravo","Agilidade Halfling","Sortudo","Furtividade Natural"]'),
  ('Gnomo',      'Pequeno', 30, '["Visão no Escuro","Astúcia Gnômica","Linhagem Gnômica"]'),
  ('Orc',        'Médio',   30, '["Surto de Adrenalina","Visão no Escuro","Resistência Implacável"]'),
  ('Tiefling',   'Médio',   30, '["Visão no Escuro","Legado Infernal","Presença de Outro Mundo"]'),
  ('Draconato',  'Médio',   30, '["Ancestralidade Dracônica","Arma de Sopro","Resistência a Dano","Visão no Escuro"]'),
  ('Golias',     'Médio',   35, '["Ancestralidade Gigante","Forma Grande","Compleição Poderosa"]'),
  ('Aasimar',    'Médio',   30, '["Resistência Celestial","Visão no Escuro","Mãos Curadoras","Portador da Luz"]')
ON CONFLICT (name) DO NOTHING;

-- ============================================================
-- SEED: ref_classes (13 Classes do D&D 5e 2024)
-- ============================================================
INSERT INTO public.ref_classes (name, hit_dice, primary_ability, saving_throws, subclasses, caster_type) VALUES
  ('Artífice',   8,  'INT',     '["CON","INT"]', '["Alquimista","Armeiro","Artilheiro","Ferreiro de Batalha"]', 'half'),
  ('Bárbaro',    12, 'FOR',     '["FOR","CON"]', '["Caminho do Furioso","Caminho do Coração Selvagem","Caminho da Árvore do Mundo","Caminho do Zelote"]', NULL),
  ('Bardo',      8,  'CAR',     '["DES","CAR"]', '["Colégio da Dança","Colégio do Glamour","Colégio do Conhecimento","Colégio dos Espíritos","Colégio da Lua","Colégio da Bravura"]', 'full'),
  ('Clérigo',    8,  'SAB',     '["SAB","CAR"]', '["Domínio da Sepultura","Domínio do Conhecimento","Domínio da Vida","Domínio da Luz","Domínio da Enganação","Domínio da Guerra"]', 'full'),
  ('Druida',     8,  'SAB',     '["INT","SAB"]', '["Círculo da Terra","Círculo da Lua","Círculo do Mar","Círculo das Estrelas"]', 'full'),
  ('Guerreiro',  10, 'FOR/DES', '["FOR","CON"]', '["Mestre de Batalha","Campeão","Cavaleiro Arcano","Guerreiro Psíquico"]', NULL),
  ('Monge',      8,  'DES/SAB', '["FOR","DES"]', '["Guerreiro da Misericórdia","Guerreiro da Sombra","Guerreiro dos Elementos","Guerreiro da Mão Aberta"]', NULL),
  ('Paladino',   10, 'FOR/CAR', '["SAB","CAR"]', '["Juramento de Devoção","Juramento de Glória","Juramento dos Anciões","Juramento de Vingança"]', 'half'),
  ('Patrulheiro',10, 'DES/SAB', '["FOR","DES"]', '["Mestre das Feras","Andarilho Feérico","Rastreador Sombrio","Caçador"]', 'half'),
  ('Ladino',     8,  'DES',     '["DES","INT"]', '["Trapaceiro Arcano","Assassino","Fantasma","Lâmina da Alma","Ladrão"]', NULL),
  ('Feiticeiro', 6,  'CAR',     '["CON","CAR"]', '["Feitiçaria Aberrante","Feitiçaria Mecânica","Feitiçaria Dracônica","Feitiçaria das Sombras","Magia Selvagem"]', 'full'),
  ('Bruxo',      8,  'CAR',     '["SAB","CAR"]', '["Patrono Arquifada","Patrono Celestial","Patrono Corruptor","Patrono Grande Antigo","Patrono Morto-Vivo"]', 'pact'),
  ('Mago',       6,  'INT',     '["INT","SAB"]', '["Abjurador","Lâmina Arcana","Adivinho","Evocador","Ilusionista"]', 'full')
ON CONFLICT (name) DO NOTHING;

-- ============================================================
-- SEED: ref_backgrounds (16 Backgrounds do PHB 2024)
-- ============================================================
INSERT INTO public.ref_backgrounds (name, ability_scores, skill_proficiencies, origin_feat) VALUES
  ('Acólito',     '["+2 SAB","+1 INT"]', '["Intuição","Religião"]',           'Iniciado em Magia (Clérigo)'),
  ('Artesão',     '["+2 INT","+1 CAR"]', '["Investigação","Persuasão"]',      'Artesão'),
  ('Charlatão',   '["+2 CAR","+1 DES"]', '["Enganação","Prestidigitação"]',   'Habilidoso'),
  ('Criminoso',   '["+2 DES","+1 INT"]', '["Furtividade","Ferramentas de Ladrão"]', 'Alerta'),
  ('Artista',     '["+2 CAR","+1 DES"]', '["Acrobacia","Atuação"]',           'Músico'),
  ('Fazendeiro',  '["+2 CON","+1 SAB"]', '["Lidar com Animais","Natureza"]',  'Resistente'),
  ('Guarda',      '["+2 FOR","+1 SAB"]', '["Atletismo","Percepção"]',         'Alerta'),
  ('Guia',        '["+2 SAB","+1 DES"]', '["Furtividade","Sobrevivência"]',   'Iniciado em Magia (Druida)'),
  ('Eremita',     '["+2 SAB","+1 CON"]', '["Medicina","Religião"]',           'Curandeiro'),
  ('Mercador',    '["+2 CAR","+1 INT"]', '["Lidar com Animais","Persuasão"]', 'Sortudo'),
  ('Nobre',       '["+2 CAR","+1 INT"]', '["História","Persuasão"]',          'Habilidoso'),
  ('Sábio',       '["+2 INT","+1 SAB"]', '["Arcanismo","História"]',          'Iniciado em Magia (Mago)'),
  ('Marinheiro',  '["+2 DES","+1 SAB"]', '["Acrobacia","Percepção"]',         'Brigão de Taverna'),
  ('Escriba',     '["+2 INT","+1 SAB"]', '["Investigação","Percepção"]',      'Habilidoso'),
  ('Soldado',     '["+2 FOR","+1 CON"]', '["Atletismo","Intimidação"]',       'Atacante Selvagem'),
  ('Viajante',    '["+2 SAB","+1 CON"]', '["Intuição","Furtividade"]',        'Sortudo')
ON CONFLICT (name) DO NOTHING;
```

---

#### 2.5 — Storage Bucket

Criar o bucket para fotos de personagens no novo projeto:

```sql
-- No Supabase Dashboard > Storage, criar bucket:
-- Nome: character-photos
-- Public: true
-- Allowed MIME types: image/png, image/jpeg, image/webp
-- Max file size: 5MB
```

---

#### 2.6 — Diagrama do Schema

```mermaid
erDiagram
    auth_users ||--|| usuarios : "1:1 profile"
    usuarios ||--o{ characters : "owns"
    usuarios ||--o{ campaigns : "masters"
    campaigns ||--o{ campaign_characters : "has"
    characters ||--o{ campaign_characters : "joins"

    usuarios {
        uuid id PK
        text username UK
        text email UK
        text foto_perfil
        timestamptz created_at
    }

    characters {
        uuid id PK
        uuid user_id FK
        text name
        text species
        text background
        text alignment
        jsonb classes
        int level
        jsonb ability_scores
        int armor_class
        int speed
        int hp_max
        int hp_current
        jsonb spell_slots_max
        jsonb spell_slots_used
        jsonb saving_throws
        jsonb skill_proficiencies
        jsonb features
        jsonb feats
        jsonb equipment
        jsonb currency
    }

    campaigns {
        uuid id PK
        uuid master_id FK
        text name
        text description
        text invite_code UK
        bool is_active
    }

    campaign_characters {
        uuid campaign_id PK
        uuid character_id PK
        timestamptz joined_at
    }

    ref_species {
        serial id PK
        text name UK
        text size
        int speed
        jsonb traits
    }

    ref_classes {
        serial id PK
        text name UK
        int hit_dice
        text primary_ability
        jsonb saving_throws
        jsonb subclasses
        text caster_type
    }

    ref_backgrounds {
        serial id PK
        text name UK
        jsonb ability_scores
        jsonb skill_proficiencies
        text origin_feat
    }
```

---

### Componente 3: Backend — Controller & Rotas

Atualizar toda a lógica de criação e manipulação de fichas para usar mecânicas de D&D 5e 2024.

---

#### [MODIFY] [fichaController.js](file:///c:/Users/lucas/Documents/Projetos%20programação/Sites/HystoriaRPG%20-%20Radiant%20Studios/backend/src/controllers/fichaController.js)

Mudanças principais:

1. **`criarFicha`**: Substituir cálculo de PV/PM de Tormenta por:
   - PV = Dados de Vida máx (nível 1) + mod. de CON
   - Espaços de Magia baseados em tabela (se classe for conjuradora)
   - Bônus de Proficiência = +2 (nível 1)
   - Classe de Armadura = 10 + mod. de DES (sem armadura)
   - Proficiências em Testes de Resistência (da classe)
   - Proficiências em Perícias (do antecedente + classe)

2. **`atualizarPontos`**: Remover lógica de PM, adicionar:
   - Tracking de PV e PV Temporário
   - Uso e recuperação de Dados de Vida
   - Tracking de Testes contra a Morte

3. **`atualizarNivel`**: Ao subir de nível:
   - Recalcular PV máximo (rolagem de Dados de Vida + mod. de CON)
   - Atualizar Bônus de Proficiência (muda nos níveis 5, 9, 13, 17)
   - Atualizar Espaços de Magia (se conjurador)
   - Atualizar Dados de Vida totais

4. **Nova função `atualizarEspacosMagia`**: Gerenciar uso/recuperação de espaços de magia
5. **Nova função `atualizarTestesMorte`**: Tracking de testes contra a morte
6. **Nova função `atualizarEquipamento`**: CRUD de equipamento/inventário
7. **Renomear referências**: `raca` → `especie`, `origem` → `antecedente`

```diff
- const racasData = require('../config/racasData.js');
+ const especiesData = require('../config/especiesData.js');
+ const antecedentesData = require('../config/antecedentesData.js');
+ const periciasData = require('../config/periciasData.js');
+ const tabelaEspacosMagia = require('../config/tabelaEspacosMagia.js');
```

#### [MODIFY] [fichaRoutes.js](file:///c:/Users/lucas/Documents/Projetos%20programação/Sites/HystoriaRPG%20-%20Radiant%20Studios/backend/src/routes/fichaRoutes.js)

Adicionar novas rotas e renomear existentes:

```diff
  // Novas rotas D&D 5e
+ router.post('/:id/espacos-magia', fichaController.atualizarEspacosMagia);
+ router.post('/:id/testes-morte', fichaController.atualizarTestesMorte);
+ router.post('/:id/equipamento', fichaController.atualizarEquipamento);
+ router.post('/:id/testes-resistencia', fichaController.atualizarTestesResistencia);
+ router.post('/:id/talentos', fichaController.atualizarTalentos);

  // Renomear: habilidades → features
- router.post('/:id/habilidades', fichaController.adicionarHabilidade);
- router.delete('/:id/habilidades', fichaController.removerHabilidade);
+ router.post('/:id/features', fichaController.adicionarFeature);
+ router.delete('/:id/features', fichaController.removerFeature);
```

#### [MODIFY] [server.js](file:///c:/Users/lucas/Documents/Projetos%20programação/Sites/HystoriaRPG%20-%20Radiant%20Studios/backend/server.js)

Adicionar rota para servir dados estáticos (species, classes, backgrounds) para o frontend:

```diff
+ const dataRoutes = require('./src/routes/dataRoutes');
+ app.use('/api/data', dataRoutes);  // Rota pública para dados de referência
```

#### [NEW] dataRoutes.js

`backend/src/routes/dataRoutes.js` — Endpoints para servir dados estáticos do D&D 5e 2024 ao frontend:

```js
// GET /api/data/especies    → lista todas as espécies
// GET /api/data/classes     → lista todas as classes + subclasses
// GET /api/data/antecedentes → lista todos os antecedentes
// GET /api/data/pericias    → lista todas as perícias
```

---

### Componente 4: Frontend — Página de Criação de Ficha

Atualizar o fluxo de criação de personagem para seguir o passo-a-passo de D&D 5e 2024.

---

#### [MODIFY] [NovaFichaPage.jsx](file:///c:/Users/lucas/Documents/Projetos%20programação/Sites/HystoriaRPG%20-%20Radiant%20Studios/frontend/hystoriarpg/src/pages/NovaFichaPage.jsx)

**Fluxo atual (Tormenta 20):** Raça → Classe → Origem → Nome/História

**Novo fluxo (D&D 5e 2024):** 
1. **Espécie** (escolha de espécie com traços)
2. **Classe** (escolha de classe com Dados de Vida, testes de resistência)
3. **Antecedente** (escolha de antecedente com proficiências em perícias e Talento de Origem)
4. **Valores de Habilidade** (distribuição de atributos: Array Padrão, Compra de Pontos, ou Rolagem)
5. **Identidade** (nome, história, tendência)

Mudanças:
- `IMAGE_MAP`: Atualizar com imagens de D&D 5e (classes e espécies)
- `selections`: `{especie: '', classe: '', subclasse: '', antecedente: ''}`
- Adicionar step de distribuição de Valores de Habilidade
- Adicionar step de escolha de Tendência
- Renomear textos de Tormenta para refletir termos D&D 5e em português

```diff
- const [selections, setSelections] = useState({ raca: '', classe: '', origem: '' });
+ const [selections, setSelections] = useState({ especie: '', classe: '', subclasse: '', antecedente: '' });
+ const [abilityScores, setAbilityScores] = useState({ FOR:10, DES:10, CON:10, INT:10, SAB:10, CAR:10 });
+ const [abilityMethod, setAbilityMethod] = useState('standard-array'); // 'standard-array' | 'point-buy' | 'roll'
```

#### [MODIFY] [NovaFicha.module.css](file:///c:/Users/lucas/Documents/Projetos%20programação/Sites/HystoriaRPG%20-%20Radiant%20Studios/frontend/hystoriarpg/src/pages/NovaFicha.module.css)

Adaptar estilos para acomodar o novo step de Ability Scores (grid de 6 cards numéricos) e o tema visual D&D.

---

### Componente 5: Frontend — Página de Detalhe da Ficha

Reformular completamente para exibir todos os dados de uma ficha D&D 5e 2024.

---

#### [MODIFY] [DetalheFichaPage.jsx](file:///c:/Users/lucas/Documents/Projetos%20programação/Sites/HystoriaRPG%20-%20Radiant%20Studios/frontend/hystoriarpg/src/pages/DetalheFichaPage.jsx)

Dividir a página em seções que espelham uma character sheet de D&D 5e 2024:

1. **Cabeçalho**: Nome, Espécie, Classe (Subclasse), Antecedente, Nível, Tendência, XP
2. **Estatísticas de Combate**: CA, Iniciativa, Deslocamento, PV (atual/máx/temp), Dados de Vida, Testes contra a Morte
3. **Valores de Habilidade**: Grid 2×3 com Valor + Modificador para cada atributo
4. **Testes de Resistência**: Lista com checkboxes de proficiência
5. **Perícias**: Lista das 18 perícias com marcas de proficiência e bônus calculados
6. **Características e Traços**: Lista de características de classe, traços de espécie, talentos
7. **Espaços de Magia** (se conjurador): Grade visual de espaços por círculo (cheios/vazios)
8. **Magias Conhecidas**: Lista organizada por círculo de magia
9. **Equipamento/Inventário**: Lista de itens, armas, armaduras
10. **História**: Texto livre da história do personagem

```diff
- <p>{ficha.raca} - {ficha.origem} - Nível {ficha.nivel}</p>
+ <p>{ficha.especie} • {ficha.classes[0]?.nome} ({ficha.subclasse}) • {ficha.antecedente} • Nível {ficha.nivel}</p>
```

#### [NEW] DetalheFicha.module.css

`frontend/hystoriarpg/src/pages/DetalheFicha.module.css` — Estilo premium tipo D&D character sheet com layout em grid, glassmorphism em dark mode, e seções visualmente distintas.

---

### Componente 6: Frontend — Lista de Fichas

---

#### [MODIFY] [FichasPage.jsx](file:///c:/Users/lucas/Documents/Projetos%20programação/Sites/HystoriaRPG%20-%20Radiant%20Studios/frontend/hystoriarpg/src/pages/FichasPage.jsx)

Adaptar os cards para mostrar informações D&D 5e:

```diff
- <span>{ficha.classes[0]?.nome || 'Classe'} - Nível {ficha.nivel}</span>
+ <span>{ficha.classes[0]?.nome || 'Classe'} • Nível {ficha.nivel}</span>
+ <span className={styles.speciesTag}>{ficha.especie}</span>
```

---

### Componente 7: Frontend — Header e Navegação

---

#### [MODIFY] [Header.jsx](file:///c:/Users/lucas/Documents/Projetos%20programação/Sites/HystoriaRPG%20-%20Radiant%20Studios/frontend/hystoriarpg/src/components/Header.jsx)

Atualizar links de navegação para refletir terminologia D&D:

```diff
- <NavLink to="/fichas/nova">Criar Ficha</NavLink>
- <NavLink to="/fichas">Minhas Fichas</NavLink>
+ <NavLink to="/fichas/nova">Nova Ficha</NavLink>
+ <NavLink to="/fichas">Minhas Fichas</NavLink>
```

#### [MODIFY] [Features.jsx](file:///c:/Users/lucas/Documents/Projetos%20programação/Sites/HystoriaRPG%20-%20Radiant%20Studios/frontend/hystoriarpg/src/components/Features.jsx)

Atualizar os textos de features na homepage para mencionar D&D 5e 2024 em vez de Tormenta 20.

#### [MODIFY] [ImageCarousel.jsx](file:///c:/Users/lucas/Documents/Projetos%20programação/Sites/HystoriaRPG%20-%20Radiant%20Studios/frontend/hystoriarpg/src/components/ImageCarousel.jsx)

Atualizar imagens do carrossel para arte temática de D&D.

---

### Componente 8: Frontend — Dados de Referência (Fetch)

---

#### [NEW] useDndData.js

`frontend/hystoriarpg/src/hooks/useDndData.js` — Custom hook React para buscar dados estáticos do D&D 5e 2024 do backend (ou das tabelas Supabase) e disponibilizar via cache:

```js
// Hook que busca especies, classes, antecedentes do backend
// Usa useEffect + useState com caching para evitar re-fetches desnecessários
export function useDndData() {
  const [especies, setEspecies] = useState([]);
  const [classes, setClasses] = useState([]);
  const [antecedentes, setAntecedentes] = useState([]);
  const [loading, setLoading] = useState(true);
  // ...fetch logic...
  return { species, classes, backgrounds, loading };
}
```

---

### Componente 9: Supabase — Migração de Dados de Referência

---

#### [NEW] migrateSupabaseData.js

`backend/src/config/migrateSupabaseData.js` — Script para popular as tabelas de referência no Supabase com dados D&D 5e 2024:

- Limpar tabelas `racas`/`classes`/`origens` existentes
- Renomear/recriar como `species`/`classes`/`backgrounds`
- Inserir todos os dados das 10 species, 13 classes (com subclasses), 16 backgrounds

---

## Resumo de Arquivos Alterados

### Fase 0 — Reestruturação

| Ação | Arquivo | Descrição |
|---|---|---|
| MIGRATE | Frontend inteiro | CRA → Vite (novo `vite.config.js`, `main.jsx`) |
| DELETE | `frontend/.../webpack.config.js` | Redundante com Vite |
| DELETE | `frontend/.../supabaseClient.js` | Frontend não deve acessar banco direto |
| REMOVE DEP | `jquery`, `jquery.flipster`, `@types/jquery` | Desnecessários com React |
| NEW | `frontend/src/lib/apiClient.js` | Axios configurado centralmente |
| NEW | `frontend/src/lib/dndUtils.js` | Funções utilitárias D&D |
| NEW | `frontend/src/redux/api/fichasApi.js` | RTK Query para fichas |
| NEW | `frontend/src/redux/api/dataApi.js` | RTK Query para dados estáticos |
| MODIFY | `frontend/src/redux/store.js` | Registrar RTK Query APIs |
| MODIFY | `frontend/src/redux/authSlice.js` | Usar `apiClient` em vez de URLs hardcoded |
| MODIFY | `frontend/src/index.css` | Design system com CSS custom properties |
| RENAME | `frontend/src/pages/*.jsx` | Nomes em inglês (CharacterListPage, etc.) |
| NEW | `frontend/src/components/common/*` | Button, Card, Modal reutilizáveis |
| NEW | `frontend/src/components/character/*` | AbilityScoreCard, CombatStats, etc. |
| NEW | `backend/app.js` | Config Express separada do bootstrap |
| MODIFY | `backend/server.js` | Simplificar para 3 linhas |
| NEW | `backend/src/config/multerConfig.js` | Config Multer única |
| NEW | `backend/src/services/dndCalculator.js` | Cálculos D&D (HP, mods, proficiency) |
| NEW | `backend/src/services/fichaService.js` | Lógica de negócio de fichas |
| NEW | `backend/src/services/authService.js` | Lógica de negócio de auth |
| NEW | `backend/src/middleware/errorHandler.js` | Error handler centralizado |
| NEW | `backend/src/controllers/authController.js` | Extrair lógica de authRoutes |
| NEW | `backend/src/controllers/userController.js` | Extrair lógica de userRoutes |
| NEW | `backend/src/controllers/campanhaController.js` | Extrair lógica de campanhasRoutes |
| ADD DEP | `nodemon` | Auto-restart no backend dev |

### Componente 2 — Banco de Dados (Supabase)

| Ação | Arquivo/Recurso | Descrição |
|---|---|---|
| MODIFY | `backend/.env` | Credenciais do novo projeto Supabase (`mmbgzmxpszwoszdtniui`) |
| MODIFY | `frontend/.env` | Variáveis Vite (`VITE_*`) apontando para novo Supabase |
| NEW | Tabela `usuarios` | Perfis de usuário com trigger `on_auth_user_created` |
| NEW | Tabela `characters` | Fichas D&D 5e 2024 (~35 colunas: ability scores, spell slots, death saves, etc.) |
| NEW | Tabela `campaigns` | Campanhas com invite_code |
| NEW | Tabela `campaign_characters` | Junção N:N entre personagens e campanhas |
| NEW | Tabela `ref_species` | 10 Species do PHB 2024 (dados de referência) |
| NEW | Tabela `ref_classes` | 13 Classes com hit_dice, saving_throws, subclasses, caster_type |
| NEW | Tabela `ref_backgrounds` | 16 Backgrounds com ability_scores, skill_proficiencies, origin_feat |
| NEW | RLS Policies | 12 políticas de segurança (CRUD por user_id/master_id) |
| NEW | Storage Bucket `character-photos` | Upload de fotos de personagem |
| SEED | 3 tabelas `ref_*` | 39 registros totais (10 species + 13 classes + 16 backgrounds) |

### Fase 1–9 — Migração D&D 5e 2024

| Ação | Arquivo | Descrição |
|---|---|---|
| MODIFY | `backend/src/config/gameData/classesData.js` | 13 classes D&D 5e 2024 com hitDice, subclasses |
| DELETE + NEW | `racasData.js` → `speciesData.js` | 10 species D&D 5e 2024 |
| NEW | `backend/src/config/gameData/backgroundsData.js` | 16 backgrounds D&D 5e 2024 |
| NEW | `backend/src/config/gameData/skillsData.js` | 18 skills D&D 5e |
| NEW | `backend/src/config/gameData/spellSlotsTable.js` | Tabela de spell slots por nível |
| DELETE | `backend/src/config/importRacas.js` | Script de Tormenta 20 |
| MODIFY | `backend/src/controllers/fichaController.js` | Lógica D&D 5e (HP, spell slots, death saves) |
| MODIFY | `backend/src/routes/fichaRoutes.js` | Novas rotas (spell-slots, death-saves, etc.) |
| NEW | `backend/src/routes/dataRoutes.js` | Endpoints de dados estáticos |
| MODIFY | `frontend/.../NewCharacterPage.jsx` | Fluxo de criação D&D 5e |
| MODIFY | `frontend/.../CharacterDetailPage.jsx` | Character sheet D&D 5e |
| NEW | `frontend/.../CharacterDetail.module.css` | Estilos da character sheet |
| MODIFY | `frontend/.../CharacterListPage.jsx` | Cards com info D&D 5e |
| MODIFY | `frontend/.../Header.jsx` | Navegação atualizada |
| MODIFY | `frontend/.../Features.jsx` | Textos atualizados |

**Total: ~55 arquivos + 7 tabelas + 12 RLS policies** (criados, modificados ou removidos)

---

## Verification Plan

### Automated Tests

Não há testes automatizados no projeto atual. Proposta:
- Testar manualmente cada endpoint do backend via Postman/curl

### Manual Verification

**Componente 2 — Banco de Dados:**
1. Executar todo o SQL no SQL Editor do Supabase Dashboard e confirmar 0 erros
2. Verificar que `SELECT * FROM ref_species` retorna 10 registros
3. Verificar que `SELECT * FROM ref_classes` retorna 13 registros
4. Verificar que `SELECT * FROM ref_backgrounds` retorna 16 registros
5. Criar um usuário via Auth e confirmar que trigger `handle_new_user` popula a tabela `usuarios`
6. Inserir um character via API e confirmar que `updated_at` é setado automaticamente
7. Testar RLS: um usuário não deve conseguir ler fichas de outro

**Fase 0 — Reestruturação:**
1. `npm run dev` no frontend Vite compila sem erros e inicia em <2s
2. `npm run dev` no backend com nodemon reinicia automaticamente ao salvar
3. Nenhuma referência a `http://localhost:5000` ou `http://localhost:3000` hardcoded nos componentes
4. Nenhuma importação de `jquery`, `supabaseClient` no frontend
5. Auth (login/register/logout) funciona end-to-end com a nova estrutura
6. Bundle size do frontend deve ser ~100KB menor sem jQuery/CRA overhead

**Fase 1–9 — D&D 5e 2024:**
1. **Criação de ficha**: Verificar que o fluxo Species → Class → Background → Ability Scores → Identity funciona end-to-end
2. **Detalhe da ficha**: Verificar que todas as seções da character sheet exibem dados corretamente
3. **Cálculos automáticos**: Conferir que HP, AC, modifiers, proficiency bonus, e spell slots são calculados corretamente para pelo menos 3 combinações:
   - Fighter (Nível 1) — classe não-caster, para testar HP sem spell slots
   - Wizard (Nível 1) — full caster, para testar spell slots
   - Paladin (Nível 1) — half caster, para testar spell slots reduzidos
4. **Navegação**: Todas as rotas e links funcionam, sem referências a Tormenta 20
5. **Responsividade**: Testar a character sheet em mobile

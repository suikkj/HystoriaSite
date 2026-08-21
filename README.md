# Hystoria RPG

![Status](https://img.shields.io/badge/status-em%20desenvolvimento-yellow)

Plataforma web completa para criação e gerenciamento de fichas e campanhas de **Tormenta20**, com **frontend React** e **API REST** em **Node.js/Express** integrada ao **Supabase**.

## ✨ Funcionalidades

- 📋 Criação, edição e visualização de fichas de personagem de Tormenta20
- 🎲 Gerenciamento de campanhas de RPG
- 🔐 Autenticação e controle de acesso de usuários
- 🖥️ Interface web responsiva (React)
- ☁️ Backend em API REST com persistência em banco de dados (Supabase/PostgreSQL)

## 🧱 Tecnologias

| Camada  | Tecnologias |
|---------|-------------|
| Frontend | React, Redux, Vite/Webpack, HTML, CSS |
| Backend  | Node.js, Express |
| Banco    | Supabase (PostgreSQL) |
| Linguagem| JavaScript (ES2022) |

## 🚀 Como rodar

Pré-requisitos: **Node.js 18+** e **npm**.

### Backend

```bash
cd backend
npm install
cp .env.example .env   # se disponível, configure as variáveis de ambiente
npm start
```

### Frontend

```bash
cd frontend/hystoriarpg
npm install
npm run dev
```

> O frontend roda em `http://localhost:5173` (Vite) e a API em `http://localhost:3000`.

## 📁 Estrutura

```
backend/                 # API REST (Express + Supabase)
frontend/hystoriarpg/    # Aplicação web (React)
implementation_plan.md   # Plano de implementação
```

## 📄 Licença

Este projeto é de uso pessoal e educativo.

---

© Lucas Oliveira
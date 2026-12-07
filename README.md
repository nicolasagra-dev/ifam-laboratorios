# 💻 IFAM Laboratórios — Catálogo e Ficha Técnica

![React Native](https://img.shields.io/badge/React_Native-Expo-1976D2?logo=expo&logoColor=white)
![FastAPI](https://img.shields.io/badge/Back--End-FastAPI-009688?logo=fastapi&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/Database-PostgreSQL_15+-336791?logo=postgresql&logoColor=white)
![Tests](https://img.shields.io/badge/Tests-Jest_%26_Pytest-2F9E41)

Aplicação **Full-Stack Mobile** desenvolvida para o **Instituto Federal do Amazonas (IFAM)** para consulta de catálogo, disponibilidade e ficha técnica detalhada dos laboratórios de informática.

---

## ✨ Funcionalidades Principais

* **Catálogo Interativo de Laboratórios:** Listagem otimizada (`FlatList`) com status em tempo real (`Disponível`, `Em Aula / Ocupado`, `Em Manutenção`, `Interditado`).
* **Busca e Filtros Combinados:** Busca textual insensível a acentos (normalização Unicode `NFD`) com **Debounce de 300ms**, combinada com filtros por **Bloco**, **Sistema Operacional** e **Capacidade mínima de máquinas**.
* **Ficha Técnica Detalhada (Modal):** Especificações de hardware, relação completa de softwares instalados (versão, categoria e licença), recursos adicionais da sala, identificador **QR Code de porta** e fluxo de solicitação de reserva.
* **Controle de Acesso por Perfil (RBAC):**
  * **Solicitante (Docente/Discente):** Consulta de salas, ficha técnica e solicitação de alocação.
  * **Administrador/Coordenador:** Gestão completa (`POST`, `PUT`, `DELETE` com *Soft Delete*) e acompanhamento de status.
* **Resiliência Offline (Fallback Pattern):** Caso o servidor esteja indisponível, o aplicativo alterna automaticamente para a base local (`⚡ Offline (Base Local)`) sem interromper o uso.

---

## 🏗️ Estrutura do Repositório

```text
ifam-laboratorios/
├── frontend-ifam/              # App Mobile em React Native / Expo
│   ├── App.js                  # Navegação principal do aplicativo
│   ├── app.json                # Configuração de URL da API (apiBaseUrl) e modo mock
│   └── src/
│       ├── navigation/         # LaboratoriosNavigator.js
│       └── modules/
│           ├── hub/            # Tela inicial com alternância de perfil
│           └── laboratorios/
│               ├── screens/    # CatalogoLaboratoriosScreen.js (Interface / UI)
│               ├── services/   # laboratoriosService.js (Axios Singleton + JWT + Fallback)
│               ├── utils/      # filtrarLaboratorios.js (Funções puras de filtragem)
│               └── __tests__/  # Testes unitários e de componente (Jest)
├── backend-ifam/               # API REST em Python (FastAPI + SQLAlchemy + Pydantic v2)
│   ├── app/
│   │   ├── main.py             # Entrypoint FastAPI, CORS, Logs estruturados e Health Check
│   │   ├── database.py         # Conexão SQLAlchemy ORM -> PostgreSQL
│   │   ├── core/               # Configurações, Segurança JWT e RBAC (deps.py)
│   │   ├── models/             # Entidades ORM (Laboratorio e SoftwareLaboratorio 1:N)
│   │   ├── schemas/            # DTOs de validação entrada/saída (Pydantic)
│   │   └── routers/            # Endpoints CRUD /api/v1/laboratorios/salas/
│   └── tests/                  # Testes automatizados (Pytest + Contratos + Fuzzing)
├── database/
│   ├── ddl_seed_laboratorios.sql          # Script oficial PostgreSQL 15+ (DDL + Seed)
│   └── ddl_seed_laboratorios_dbfiddle.sql # Versão compatível com DB Fiddle
├── docker-compose.yml          # Orquestração PostgreSQL 15 + FastAPI
└── ExpoGo_App.js               # Demo standalone para Expo Go / Expo Snack
```

---

## 🚀 Como Executar o Projeto

### Opção 1 — Rodar Localmente com Docker (PostgreSQL + FastAPI)
```bash
docker compose up --build
```
* **Swagger UI (API):** `http://localhost:8000/docs`
* **PostgreSQL:** `localhost:5432` (banco `ifam_db`, tabelas e seed criados automaticamente)

### Opção 2 — Rodar Localmente sem Docker (Python + Node/Expo)
1. **Back-End:**
   ```bash
   cd backend-ifam
   pip install -r requirements.txt
   uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
   ```
2. **Front-End:**
   ```bash
   cd frontend-ifam
   npm install
   npx expo start
   ```
   *(Pressione `w` para abrir na Web ou configure o IPv4 da sua máquina em `frontend-ifam/app.json` para testar no celular com Expo Go.)*

### Opção 3 — Demonstração Rápida no Expo Go / Expo Snack
Copie o conteúdo de [`ExpoGo_App.js`](./ExpoGo_App.js) para o `App.js` em [snack.expo.dev](https://snack.expo.dev) e escaneie o QR Code no **Expo Go**.
*(Para conectar a um banco PostgreSQL via Supabase, configure as variáveis de ambiente `EXPO_PUBLIC_SUPABASE_URL` e `EXPO_PUBLIC_SUPABASE_KEY`.)*

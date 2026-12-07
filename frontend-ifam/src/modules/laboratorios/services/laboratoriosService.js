/**
 * Serviço de API para o Módulo de Laboratórios (Módulo 2)
 * Equipe 12 - RF-LAB01: Catálogo e Ficha Técnica de Laboratórios
 * Stack: Axios com Bearer Token JWT e Fallback Resiliente
 */

import axios from 'axios';
import { filtrarLaboratorios, normalizarTexto } from '../utils/filtrarLaboratorios';

// Lê configuração do app.json de forma resiliente (funciona em Expo Go, Snack e Jest sem quebrar se ausente)
let extraConfig = {};
try {
  // eslint-disable-next-line global-require
  const appConfig = require('../../../../app.json');
  extraConfig = appConfig?.expo?.extra || {};
} catch (_) {
  extraConfig = {};
}

const API_BASE_URL =
  (typeof process !== 'undefined' && process.env?.EXPO_PUBLIC_API_URL) ||
  extraConfig.apiBaseUrl ||
  'http://localhost:8000';

const USE_MOCK = extraConfig.useMock === true;

// Timeout curto (5s): em celular físico, "localhost" não responde e o usuário não deve esperar 10s
const TIMEOUT_MS = 5000;

// [INTEGRAÇÃO HTTP] Instância única (Singleton) do cliente Axios apontando para o Back-End FastAPI (app.json -> apiBaseUrl)
export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: TIMEOUT_MS,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Suporte a injeção de Bearer Token JWT (Integração SSO / RBAC)
let authTokenMemoria = null;

export const registrarTokenAuth = (token) => {
  authTokenMemoria = token;
};

if (api?.interceptors?.request?.use) {
  api.interceptors.request.use(
    (config) => {
      if (authTokenMemoria) {
        config.headers = config.headers || {};
        config.headers.Authorization = `Bearer ${authTokenMemoria}`;
      }
      return config;
    },
    (error) => Promise.reject(error)
  );
}

// Base de dados oficial de contingência (fonte única para o serviço e para a tela):
export const FALLBACK_LABORATORIOS = [
  {
    id_laboratorio: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
    nome_laboratorio: 'Laboratório 01 - Redes e Infraestrutura',
    bloco_predio: 'Bloco B - 1º Andar (Sala 102)',
    bloco: 'Bloco B',
    capacidade_computadores: 32,
    sistema_operacional: 'Dual Boot (Linux Ubuntu / Windows 11)',
    so_tipo: 'Dual Boot',
    status_laboratorio: 'Disponivel',
    especificacao_hardware: 'Intel Core i5 12ª Ger (12400), 16GB RAM DDR4, SSD 512GB NVMe',
    qr_code_porta_hash: 'QR-LAB-01-PORTA-B102',
    softwares: [
      { nome: 'Cisco Packet Tracer', versao: '8.2.1', categoria: 'Redes', licenca: 'Educacional' },
      { nome: 'Wireshark', versao: '4.2.2', categoria: 'Redes', licenca: 'Open Source' },
      { nome: 'Visual Studio Code', versao: '1.87.0', categoria: 'Desenvolvimento', licenca: 'Open Source' },
      { nome: 'VirtualBox', versao: '7.0.14', categoria: 'Virtualização', licenca: 'GPL v2' },
      { nome: 'GNS3', versao: '2.2.44', categoria: 'Redes', licenca: 'Open Source' },
    ],
    recursos_sala: ['Projetor Epson HDMI 3500lm', 'Quadro Branco Panorâmico', '2x Ar-condicionado 24.000 BTUs', 'Rack com Patch Panel Didático', 'Sistema de Som Integrado'],
    criado_em: '2026-08-01T09:00:00Z',
  },
  {
    id_laboratorio: '4fa85f64-5717-4562-b3fc-2c963f66afa7',
    nome_laboratorio: 'Laboratório 02 - Desenvolvimento de Software',
    bloco_predio: 'Bloco B - 1º Andar (Sala 104)',
    bloco: 'Bloco B',
    capacidade_computadores: 36,
    sistema_operacional: 'Linux Ubuntu 22.04 LTS',
    so_tipo: 'Linux',
    status_laboratorio: 'Disponivel',
    especificacao_hardware: 'Intel Core i7 11ª Ger (11700), 32GB RAM DDR4, SSD 1TB NVMe M.2',
    qr_code_porta_hash: 'QR-LAB-02-PORTA-B104',
    softwares: [
      { nome: 'Visual Studio Code', versao: '1.87.0', categoria: 'Desenvolvimento', licenca: 'Open Source' },
      { nome: 'Docker Desktop', versao: '24.0.7', categoria: 'DevOps / Containers', licenca: 'Open Source' },
      { nome: 'Node.js & npm', versao: '20.11.0 LTS', categoria: 'Desenvolvimento', licenca: 'MIT' },
      { nome: 'Python & Anaconda', versao: '3.12.1', categoria: 'Ciência de Dados', licenca: 'Open Source' },
      { nome: 'PostgreSQL & pgAdmin', versao: '16.1', categoria: 'Banco de Dados', licenca: 'PostgreSQL' },
      { nome: 'Git / GitHub CLI', versao: '2.43.0', categoria: 'Versionamento', licenca: 'GPL v2' },
    ],
    recursos_sala: ['Projetor Laser Interativo', 'Quadro Branco', '2x Ar-condicionado 30.000 BTUs', 'Bancadas Ergonômicas', 'Link Dedicado 1Gbps'],
    criado_em: '2026-08-01T09:15:00Z',
  },
  {
    id_laboratorio: '5fa85f64-5717-4562-b3fc-2c963f66afa8',
    nome_laboratorio: 'Laboratório 03 - Computação Gráfica & CAD',
    bloco_predio: 'Bloco A - Térreo (Sala 12)',
    bloco: 'Bloco A',
    capacidade_computadores: 24,
    sistema_operacional: 'Windows 11 Pro 64-bit',
    so_tipo: 'Windows',
    status_laboratorio: 'Ocupado',
    especificacao_hardware: 'Intel Core i7 13ª Ger (13700F), 32GB RAM DDR5, SSD 1TB NVMe, GPU NVIDIA RTX 3060 12GB',
    qr_code_porta_hash: 'QR-LAB-03-PORTA-A012',
    softwares: [
      { nome: 'AutoCAD 2024', versao: '2024.1', categoria: 'Design & Engenharia', licenca: 'Educacional Autodesk' },
      { nome: 'Blender 3D', versao: '4.0.2', categoria: 'Modelagem 3D & Animação', licenca: 'GPL v3' },
      { nome: 'Adobe Creative Cloud', versao: '2024', categoria: 'Design Gráfico', licenca: 'Comercial Institucional' },
      { nome: 'Unity 3D Engine', versao: '2023.2 LTS', categoria: 'Jogos / Simulação', licenca: 'Personal Free' },
      { nome: 'Figma Desktop', versao: '116.15', categoria: 'UI/UX Design', licenca: 'Educacional' },
    ],
    recursos_sala: ['Monitores Profissionais 27" IPS 144Hz', 'Mesa Digitalizadora Wacom', 'Projetor 4K Ultra HD', '2x Ar-condicionado 24.000 BTUs'],
    criado_em: '2026-08-01T09:30:00Z',
  },
  {
    id_laboratorio: '6fa85f64-5717-4562-b3fc-2c963f66afa9',
    nome_laboratorio: 'Laboratório 04 - Informática Geral e Básica',
    bloco_predio: 'Bloco C - 2º Andar (Sala 201)',
    bloco: 'Bloco C',
    capacidade_computadores: 40,
    sistema_operacional: 'Windows 11 Pro 64-bit',
    so_tipo: 'Windows',
    status_laboratorio: 'Disponivel',
    especificacao_hardware: 'Intel Core i3 10ª Ger, 8GB RAM DDR4, SSD 256GB SATA',
    qr_code_porta_hash: 'QR-LAB-04-PORTA-C201',
    softwares: [
      { nome: 'LibreOffice Suite', versao: '7.6.4', categoria: 'Produtividade', licenca: 'MPL v2' },
      { nome: 'Google Chrome / Firefox', versao: 'Atualizado', categoria: 'Navegação', licenca: 'Gratuito' },
      { nome: 'Visual Studio Code', versao: '1.87.0', categoria: 'Desenvolvimento', licenca: 'Open Source' },
      { nome: 'Adobe Acrobat Reader', versao: 'DC', categoria: 'Visualizador PDF', licenca: 'Gratuito' },
    ],
    recursos_sala: ['Projetor HDMI', 'Quadro Branco', '3x Ar-condicionado 18.000 BTUs', 'Acessibilidade para PCD'],
    criado_em: '2026-08-01T09:45:00Z',
  },
  {
    id_laboratorio: '7fa85f64-5717-4562-b3fc-2c963f66afb0',
    nome_laboratorio: 'Laboratório 05 - Hardware, Robótica e Maker',
    bloco_predio: 'Bloco A - Térreo (Sala 15)',
    bloco: 'Bloco A',
    capacidade_computadores: 20,
    sistema_operacional: 'Dual Boot (Linux Ubuntu / Windows 11)',
    so_tipo: 'Dual Boot',
    status_laboratorio: 'Manutencao',
    especificacao_hardware: 'Intel Core i5 10ª Ger, 16GB RAM DDR4, SSD 512GB SATA',
    qr_code_porta_hash: 'QR-LAB-05-PORTA-A015',
    softwares: [
      { nome: 'Arduino IDE', versao: '2.3.0', categoria: 'Sistemas Embarcados', licenca: 'Open Source' },
      { nome: 'Fritzing', versao: '1.0.1', categoria: 'Eletrônica e Esquemas', licenca: 'Open Source' },
      { nome: 'Thonny Python IDE', versao: '4.1.4', categoria: 'MicroPython / ESP32', licenca: 'MIT' },
      { nome: 'UltiMaker Cura (3D)', versao: '5.6.0', categoria: 'Fatiamento 3D', licenca: 'LGPL' },
    ],
    recursos_sala: ['2x Impressoras 3D Ender-3', 'Osciloscópios Digitais e Multímetros', 'Estações de Solda Hikari', 'Bancadas Antiestáticas ESD', '1x Ar-condicionado 30.000 BTUs'],
    criado_em: '2026-08-01T10:00:00Z',
  },
];

function normalizarSoftwares(lab) {
  return { ...lab, softwares: Array.isArray(lab?.softwares) ? lab.softwares : [] };
}

function filtrarFallback(filtros = {}) {
  const base = FALLBACK_LABORATORIOS.map(normalizarSoftwares);

  let resultados = filtrarLaboratorios(base, {
    buscaTexto: filtros.busca || '',
    filtroBloco: filtros.bloco || 'Todos',
    filtroSO: filtros.so || 'Todos',
    filtroCapacidade: 'Todas',
  });

  if (filtros.capacidade_min) {
    resultados = resultados.filter(
      (lab) => (lab.capacidade_computadores || 0) >= Number(filtros.capacidade_min)
    );
  }

  if (filtros.software) {
    const termoSw = normalizarTexto(filtros.software);
    resultados = resultados.filter((lab) =>
      lab.softwares.some((s) =>
        normalizarTexto(typeof s === 'string' ? s : s?.nome).includes(termoSw)
      )
    );
  }

  return resultados;
}

export const laboratoriosService = {
  /**
   * Lista laboratórios informando de onde vieram os dados.
   * @param {Object} filtros - { bloco, so, capacidade_min, busca, software }
   * @returns {Promise<{ dados: Array, origem: 'api' | 'local' }>}
   */
  async listarLaboratoriosComOrigem(filtros = {}) {
    if (!USE_MOCK) {
      try {
        const params = {};
        if (filtros.bloco && filtros.bloco !== 'Todos') params.bloco = filtros.bloco;
        if (filtros.so && filtros.so !== 'Todos') params.so = filtros.so;
        if (filtros.capacidade_min) params.capacidade_min = filtros.capacidade_min;
        if (filtros.busca) params.busca = filtros.busca;
        if (filtros.software) params.software = filtros.software;

        // [INTEGRAÇÃO SERVICE -> BACK-END] Chama a rota GET /api/v1/laboratorios/salas/ em backend-ifam/app/routers/laboratorios/labs.py
        const response = await api.get('/api/v1/laboratorios/salas/', { params, timeout: TIMEOUT_MS });
        if (response && response.data) {
          const rawList = Array.isArray(response.data) ? response.data : (response.data.items || []);
          return { dados: rawList.map(normalizarSoftwares), origem: 'api' };
        }
      } catch (error) {
        // Offline, timeout (ECONNABORTED) ou erro 500: cai para a contingência local
        console.warn('Aviso: API indisponível, usando dados locais.', error?.message || error);
      }
    }
    return { dados: filtrarFallback(filtros), origem: 'local' };
  },

  /**
   * Lista todos os laboratórios com filtros opcionais (contrato original, mantido).
   * @returns {Promise<Array>} Lista de laboratórios
   */
  async listarLaboratorios(filtros = {}) {
    const { dados } = await this.listarLaboratoriosComOrigem(filtros);
    return dados;
  },

  /**
   * Obtém a Ficha Técnica Detalhada de um laboratório específico.
   * @param {string} idLaboratorio UUID do laboratório
   * @returns {Promise<Object>} Ficha técnica detalhada com fallback resiliente
   */
  async obterFichaTecnica(idLaboratorio) {
    if (!USE_MOCK) {
      try {
        // [INTEGRAÇÃO SERVICE -> BACK-END] Chama a rota GET /api/v1/laboratorios/salas/{id} em backend-ifam/app/routers/laboratorios/labs.py
        const response = await api.get(`/api/v1/laboratorios/salas/${idLaboratorio}`, { timeout: TIMEOUT_MS });
        if (response && response.data) {
          return normalizarSoftwares(response.data);
        }
      } catch (error) {
        console.warn(`Aviso: falha ao buscar ficha técnica ${idLaboratorio}, usando dados locais:`, error?.message || error);
      }
    }

    const lab = FALLBACK_LABORATORIOS.find((l) => l.id_laboratorio === idLaboratorio);
    return normalizarSoftwares(lab || FALLBACK_LABORATORIOS[0]);
  },
};

export default laboratoriosService;

import laboratoriosService, { api } from '../services/laboratoriosService';

// Mock explícito do cliente Axios
jest.mock('axios', () => {
  const mAxios = {
    get: jest.fn(),
    post: jest.fn(),
    put: jest.fn(),
    delete: jest.fn(),
    create: jest.fn(() => mAxios),
    interceptors: {
      request: { use: jest.fn(), eject: jest.fn() },
      response: { use: jest.fn(), eject: jest.fn() },
    },
  };
  return mAxios;
});

describe('laboratoriosService - Testes Unitários e de Resiliência com Mock do Axios', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // ==============================================================================
  // 1. TESTES UNITÁRIOS COM FALLBACK PADRÃO
  // ==============================================================================
  test('Deve listar todos os laboratórios cadastrados no fallback quando a API está offline', async () => {
    api.get.mockRejectedValueOnce(new Error('Network Error - Offline'));

    const labs = await laboratoriosService.listarLaboratorios();
    expect(Array.isArray(labs)).toBe(true);
    expect(labs.length).toBeGreaterThanOrEqual(5);

    const primeiroLab = labs[0];
    expect(primeiroLab).toHaveProperty('id_laboratorio');
    expect(primeiroLab).toHaveProperty('nome_laboratorio');
    expect(primeiroLab).toHaveProperty('capacidade_computadores');
    expect(primeiroLab).toHaveProperty('sistema_operacional');
  });

  test('Deve filtrar laboratórios por bloco', async () => {
    api.get.mockRejectedValueOnce(new Error('Network Error'));
    const labsBlocoB = await laboratoriosService.listarLaboratorios({ bloco: 'Bloco B' });
    expect(labsBlocoB.length).toBeGreaterThan(0);
    labsBlocoB.forEach((lab) => {
      expect(lab.bloco).toBe('Bloco B');
    });
  });

  test('Deve filtrar laboratórios por sistema operacional', async () => {
    api.get.mockRejectedValueOnce(new Error('Network Error'));
    const labsLinux = await laboratoriosService.listarLaboratorios({ so: 'Linux' });
    expect(labsLinux.length).toBeGreaterThan(0);
    labsLinux.forEach((lab) => {
      expect(lab.so_tipo).toBe('Linux');
    });
  });

  test('Deve filtrar laboratórios por capacidade mínima', async () => {
    api.get.mockRejectedValueOnce(new Error('Network Error'));
    const labsCap36 = await laboratoriosService.listarLaboratorios({ capacidade_min: 36 });
    expect(labsCap36.length).toBeGreaterThan(0);
    labsCap36.forEach((lab) => {
      expect(lab.capacidade_computadores).toBeGreaterThanOrEqual(36);
    });
  });

  test('Deve filtrar laboratórios por busca textual', async () => {
    api.get.mockRejectedValueOnce(new Error('Network Error'));
    const labsRedes = await laboratoriosService.listarLaboratorios({ busca: 'redes' });
    expect(labsRedes.length).toBeGreaterThan(0);
    expect(labsRedes[0].nome_laboratorio.toLowerCase()).toContain('redes');
  });

  test('Deve obter a ficha técnica detalhada para um UUID válido', async () => {
    const idValido = '3fa85f64-5717-4562-b3fc-2c963f66afa6';
    api.get.mockRejectedValueOnce(new Error('Network Error'));

    const ficha = await laboratoriosService.obterFichaTecnica(idValido);
    expect(ficha).toBeDefined();
    expect(ficha.id_laboratorio).toBe(idValido);
    expect(ficha.especificacao_hardware).toBeDefined();
    expect(Array.isArray(ficha.softwares)).toBe(true);
    expect(ficha.softwares.length).toBeGreaterThan(0);
    expect(ficha.qr_code_porta_hash).toBeDefined();
  });

  test('Deve retornar fallback resiliente para UUID desconhecido', async () => {
    api.get.mockRejectedValueOnce(new Error('404 Not Found'));
    const ficha = await laboratoriosService.obterFichaTecnica('00000000-0000-0000-0000-000000000000');
    expect(ficha).toBeDefined();
    expect(ficha.id_laboratorio).toBeDefined();
  });

  // ==============================================================================
  // 2. TESTES DE RESILIÊNCIA MOCKANDO O AXIOS (OFFLINE, TIMEOUT, 500, SOFTWARES NULL)
  // ==============================================================================

  test('Resiliência: Mock Axios OFFLINE (Network Error) ativa fallback sem quebrar a UI', async () => {
    // Simula erro de conexão/offline no Axios
    const erroRede = new Error('Network Error');
    erroRede.isAxiosError = true;
    api.get.mockRejectedValueOnce(erroRede);

    const resultado = await laboratoriosService.listarLaboratorios();
    expect(resultado).toBeDefined();
    expect(Array.isArray(resultado)).toBe(true);
    expect(resultado.length).toBeGreaterThanOrEqual(5);
    expect(api.get).toHaveBeenCalledTimes(1);
  });

  test('Resiliência: Mock Axios TIMEOUT (ECONNABORTED) retorna contingência local', async () => {
    // Simula estouro de timeout (ex: 5000ms excedido)
    const erroTimeout = new Error('timeout of 5000ms exceeded');
    erroTimeout.code = 'ECONNABORTED';
    erroTimeout.isAxiosError = true;
    api.get.mockRejectedValueOnce(erroTimeout);

    const resultado = await laboratoriosService.listarLaboratorios({ bloco: 'Bloco B' });
    expect(resultado).toBeDefined();
    expect(resultado.length).toBe(2);
    expect(resultado.every(l => l.bloco === 'Bloco B')).toBe(true);
  });

  test('Resiliência: Mock Axios ERRO 500 (Internal Server Error) retorna contingência sem crash', async () => {
    // Simula falha interna do backend
    const erro500 = {
      isAxiosError: true,
      response: {
        status: 500,
        statusText: 'Internal Server Error',
        data: { detail: 'Falha crítica no cluster PostgreSQL' },
      },
    };
    api.get.mockRejectedValueOnce(erro500);

    const resultado = await laboratoriosService.obterFichaTecnica('3fa85f64-5717-4562-b3fc-2c963f66afa6');
    expect(resultado).toBeDefined();
    expect(resultado.nome_laboratorio).toContain('Laboratório 01');
    expect(resultado.softwares.length).toBeGreaterThan(0);
  });

  test('Resiliência: Trata resposta da API onde softwares é NULL ou indefinido', async () => {
    // Simula API retornando registro com campo softwares: null
    api.get.mockResolvedValueOnce({
      data: [
        {
          id_laboratorio: 'uuid-software-nulo',
          nome_laboratorio: 'Laboratório Sem Softwares',
          bloco: 'Bloco B',
          capacidade_computadores: 20,
          sistema_operacional: 'Linux',
          softwares: null, // NULO vindo do backend
        },
      ],
    });

    const resultado = await laboratoriosService.listarLaboratorios();
    expect(resultado).toBeDefined();
    expect(resultado.length).toBe(1);
    // Deve sanitizar para array vazio [] evitando TypeError em .some() ou .map()
    expect(Array.isArray(resultado[0].softwares)).toBe(true);
    expect(resultado[0].softwares).toEqual([]);
  });

  test('Resiliência: Trata resposta da API onde softwares é UNDEFINED na Ficha Técnica', async () => {
    api.get.mockResolvedValueOnce({
      data: {
        id_laboratorio: 'uuid-detalhe-sem-software',
        nome_laboratorio: 'Laboratório Detalhe',
        especificacao_hardware: 'Intel Core i5',
        // softwares ausente / undefined
      },
    });

    const ficha = await laboratoriosService.obterFichaTecnica('uuid-detalhe-sem-software');
    expect(ficha).toBeDefined();
    expect(Array.isArray(ficha.softwares)).toBe(true);
    expect(ficha.softwares).toEqual([]);
  });

  test('Integração Sucesso: Retorna dados da API quando requisição é bem-sucedida', async () => {
    const mockApiResponse = [
      {
        id_laboratorio: 'uuid-api-01',
        nome_laboratorio: 'Lab vindo da API Real',
        bloco: 'Bloco A',
        capacidade_computadores: 50,
        sistema_operacional: 'Debian 12',
        softwares: [{ nome: 'Python', versao: '3.12', categoria: 'Dev', licenca: 'PSF' }],
      },
    ];
    api.get.mockResolvedValueOnce({ data: mockApiResponse });

    const resultado = await laboratoriosService.listarLaboratorios();
    expect(resultado).toHaveLength(1);
    expect(resultado[0].nome_laboratorio).toBe('Lab vindo da API Real');
    expect(resultado[0].softwares[0].nome).toBe('Python');
  });
});

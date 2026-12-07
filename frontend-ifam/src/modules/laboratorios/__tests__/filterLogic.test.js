import { filtrarLaboratorios } from '../utils/filtrarLaboratorios';

const mockDados = [
  {
    id_laboratorio: '1',
    nome_laboratorio: 'Lab 01 - Redes',
    bloco: 'Bloco B',
    bloco_predio: 'Bloco B - Sala 102',
    so_tipo: 'Dual Boot',
    sistema_operacional: 'Dual Boot (Linux/Windows)',
    capacidade_computadores: 32,
    softwares: [{ nome: 'Wireshark', categoria: 'Redes' }]
  },
  {
    id_laboratorio: '2',
    nome_laboratorio: 'Lab 02 - Dev Software',
    bloco: 'Bloco B',
    bloco_predio: 'Bloco B - Sala 104',
    so_tipo: 'Linux',
    sistema_operacional: 'Linux Ubuntu',
    capacidade_computadores: 36,
    softwares: [{ nome: 'Docker', categoria: 'DevOps' }]
  },
  {
    id_laboratorio: '3',
    nome_laboratorio: 'Lab 03 - Computação Gráfica',
    bloco: 'Bloco A',
    bloco_predio: 'Bloco A - Sala 12',
    so_tipo: 'Windows',
    sistema_operacional: 'Windows 11',
    capacidade_computadores: 24,
    softwares: [{ nome: 'Blender', categoria: '3D' }]
  },
  {
    id_laboratorio: '4',
    nome_laboratorio: 'Lab 04 - Informática Básica',
    bloco: 'Bloco C',
    bloco_predio: 'Bloco C - Sala 201',
    so_tipo: 'Windows',
    sistema_operacional: 'Windows 11',
    capacidade_computadores: 40,
    softwares: [{ nome: 'LibreOffice', categoria: 'Produtividade' }]
  },
  {
    id_laboratorio: '5',
    nome_laboratorio: 'Lab 05 - Hardware & Robótica',
    bloco: 'Bloco A',
    bloco_predio: 'Bloco A - Sala 15',
    so_tipo: 'Dual Boot',
    sistema_operacional: 'Dual Boot',
    capacidade_computadores: 20,
    softwares: [{ nome: 'Arduino', categoria: 'Embarcados' }]
  }
];

describe('Lógica de Filtragem Reativa (RF-LAB01) - Validação com Resultados Exatos', () => {
  test('Sem filtros deve retornar todos os 5 laboratórios na ordem exata', () => {
    const res = filtrarLaboratorios(mockDados, {});
    expect(res).toEqual(mockDados);
    expect(res.map((l) => l.id_laboratorio)).toEqual(['1', '2', '3', '4', '5']);
  });

  test('Filtro por Bloco B deve retornar exatamente os IDs ["1", "2"]', () => {
    const res = filtrarLaboratorios(mockDados, { filtroBloco: 'Bloco B' });
    expect(res.map((l) => l.id_laboratorio)).toEqual(['1', '2']);
    expect(res).toEqual([mockDados[0], mockDados[1]]);
  });

  test('Filtro por SO Linux deve retornar exatamente o ID ["2"]', () => {
    const res = filtrarLaboratorios(mockDados, { filtroSO: 'Linux' });
    expect(res.map((l) => l.id_laboratorio)).toEqual(['2']);
    expect(res).toEqual([mockDados[1]]);
  });

  test('Filtro por SO Windows deve retornar exatamente os IDs ["3", "4"]', () => {
    const res = filtrarLaboratorios(mockDados, { filtroSO: 'Windows' });
    expect(res.map((l) => l.id_laboratorio)).toEqual(['3', '4']);
    expect(res).toEqual([mockDados[2], mockDados[3]]);
  });

  test('Filtro por SO Dual Boot deve retornar exatamente os IDs ["1", "5"]', () => {
    const res = filtrarLaboratorios(mockDados, { filtroSO: 'Dual Boot' });
    expect(res.map((l) => l.id_laboratorio)).toEqual(['1', '5']);
    expect(res).toEqual([mockDados[0], mockDados[4]]);
  });

  test('Filtro por capacidade 36+ máq deve retornar exatamente os IDs ["2", "4"]', () => {
    const res = filtrarLaboratorios(mockDados, { filtroCapacidade: '36+ máq' });
    expect(res.map((l) => l.id_laboratorio)).toEqual(['2', '4']);
    expect(res).toEqual([mockDados[1], mockDados[3]]);
  });

  test('Filtro por capacidade 30+ máq deve retornar exatamente os IDs ["1", "2", "4"]', () => {
    const res = filtrarLaboratorios(mockDados, { filtroCapacidade: '30+ máq' });
    expect(res.map((l) => l.id_laboratorio)).toEqual(['1', '2', '4']);
    expect(res).toEqual([mockDados[0], mockDados[1], mockDados[3]]);
  });

  test('Filtro por capacidade 20+ máq deve retornar todos os 5 labs', () => {
    const res = filtrarLaboratorios(mockDados, { filtroCapacidade: '20+ máq' });
    expect(res.map((l) => l.id_laboratorio)).toEqual(['1', '2', '3', '4', '5']);
  });

  test('Filtro por busca textual de software "docker" deve retornar exatamente o ID ["2"]', () => {
    const res = filtrarLaboratorios(mockDados, { buscaTexto: 'docker' });
    expect(res.map((l) => l.id_laboratorio)).toEqual(['2']);
    expect(res[0].nome_laboratorio).toBe('Lab 02 - Dev Software');
  });

  test('Filtro combinado: Bloco B + Linux + 36+ máq deve retornar exatamente o ID ["2"]', () => {
    const res = filtrarLaboratorios(mockDados, {
      filtroBloco: 'Bloco B',
      filtroSO: 'Linux',
      filtroCapacidade: '36+ máq'
    });
    expect(res.map((l) => l.id_laboratorio)).toEqual(['2']);
    expect(res).toEqual([mockDados[1]]);
  });

  test('Filtro combinado: Bloco A + Windows deve retornar exatamente o ID ["3"]', () => {
    const res = filtrarLaboratorios(mockDados, {
      filtroBloco: 'Bloco A',
      filtroSO: 'Windows'
    });
    expect(res.map((l) => l.id_laboratorio)).toEqual(['3']);
    expect(res).toEqual([mockDados[2]]);
  });

  test('Filtro combinado sem correspondência (Bloco C + Linux) deve retornar array vazio []', () => {
    const res = filtrarLaboratorios(mockDados, {
      filtroBloco: 'Bloco C',
      filtroSO: 'Linux'
    });
    expect(res).toEqual([]);
    expect(res.length).toBe(0);
  });

  // ==============================================================================
  // MATRIZ COMPLETA DE COMBINAÇÕES COM VERIFICAÇÃO EXATA DE PREDICADOS
  // ==============================================================================
  const blocos = ['Todos', 'Bloco A', 'Bloco B', 'Bloco C'];
  const sos = ['Todos', 'Linux', 'Windows', 'Dual Boot'];
  const caps = ['Todas', '20+ máq', '30+ máq', '36+ máq'];

  blocos.forEach((b) => {
    sos.forEach((s) => {
      caps.forEach((c) => {
        test(`Matriz [${b} | ${s} | ${c}]: resultado coincide exatamente com cálculo manual`, () => {
          const resultado = filtrarLaboratorios(mockDados, {
            filtroBloco: b,
            filtroSO: s,
            filtroCapacidade: c
          });

          // Cálculo esperado exato
          const esperado = mockDados.filter((lab) => {
            const matchB = b === 'Todos' || lab.bloco === b;
            const matchS = s === 'Todos' || lab.so_tipo === s;
            let matchC = true;
            if (c === '20+ máq') matchC = lab.capacidade_computadores >= 20;
            if (c === '30+ máq') matchC = lab.capacidade_computadores >= 30;
            if (c === '36+ máq') matchC = lab.capacidade_computadores >= 36;
            return matchB && matchS && matchC;
          });

          expect(resultado.map((l) => l.id_laboratorio)).toEqual(esperado.map((l) => l.id_laboratorio));
          expect(resultado).toEqual(esperado);
        });
      });
    });
  });

  test('Resiliência: Não deve quebrar quando softwares for nulo ou indefinido', () => {
    const labSemSoftware = [{ id_laboratorio: '99', nome_laboratorio: 'Lab Vazio', softwares: null }];
    expect(() => {
      const res = filtrarLaboratorios(labSemSoftware, { buscaTexto: 'qualquer' });
      expect(res).toEqual([]);
    }).not.toThrow();
  });
});

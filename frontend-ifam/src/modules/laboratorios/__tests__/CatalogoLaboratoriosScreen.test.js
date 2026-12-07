import React from 'react';
import { render, fireEvent, act } from '@testing-library/react-native';
import { BackHandler } from 'react-native';
import CatalogoLaboratoriosScreen from '../screens/CatalogoLaboratoriosScreen';

// Mock do BackHandler nativo do React Native
jest.mock('react-native/Libraries/Utilities/BackHandler', () => ({
  addEventListener: jest.fn((event, handler) => {
    return { remove: jest.fn() };
  }),
  removeEventListener: jest.fn(),
}));

describe('Testes de Componente: CatalogoLaboratoriosScreen (RF-LAB01)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // 2.b. Renderização do Card e Badges de Status por Cor
  test('Renderiza os cards dos laboratórios com títulos e badges de status', () => {
    const { getByText, getAllByText } = render(<CatalogoLaboratoriosScreen />);
    
    // Título principal do header
    expect(getByText('Catálogo de Laboratórios')).toBeTruthy();
    
    // Laboratórios padrão do catálogo oficial
    expect(getByText('Laboratório 01 - Redes e Infraestrutura')).toBeTruthy();
    expect(getByText('Laboratório 02 - Desenvolvimento de Software')).toBeTruthy();
    
    // Badges de status com texto do Design System
    expect(getAllByText(/Disponível/).length).toBeGreaterThanOrEqual(1);
    expect(getByText(/Em Aula \/ Ocupado/)).toBeTruthy();
  });

  // 2.b. Abertura do Modal de Ficha Técnica e Botão de Solicitação de Alocação
  test('Abre a Ficha Técnica ao tocar no card e aciona ponto de extensão de alocação', () => {
    const mockOnSolicitar = jest.fn();
    const mockOnNavigate = jest.fn();

    const { getAllByText, getByText, queryByText } = render(
      <CatalogoLaboratoriosScreen
        onSolicitarAlocacao={mockOnSolicitar}
        onNavigate={mockOnNavigate}
      />
    );

    // Clica no primeiro botão "Ver Ficha Técnica Detalhada ➔"
    const botoesDetalhes = getAllByText('Ver Ficha Técnica Detalhada ➔');
    fireEvent.press(botoesDetalhes[0]);

    // Modal deve estar visível com título oficial
    expect(getByText('FICHA TÉCNICA OFICIAL • MÓDULO 2')).toBeTruthy();
    expect(getByText('🖥️ Especificações de Hardware')).toBeTruthy();

    // Clica no botão de extensão "Solicitar Alocação Deste Lab"
    const btnSolicitar = getByText('📝 Solicitar Alocação Deste Lab');
    fireEvent.press(btnSolicitar);

    // O callback configurável deve ter sido disparado com o lab selecionado
    expect(mockOnSolicitar).toHaveBeenCalledTimes(1);
    expect(mockOnSolicitar).toHaveBeenCalledWith(
      expect.objectContaining({
        id_laboratorio: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
        nome_laboratorio: 'Laboratório 01 - Redes e Infraestrutura'
      })
    );
  });

  // 2.d. Interceptação do Botão Físico/Virtual Voltar (BackHandler)
  test('BackHandler fecha o modal aberto antes de retroceder a navegação', () => {
    let backCallback;
    BackHandler.addEventListener.mockImplementation((event, handler) => {
      backCallback = handler;
      return { remove: jest.fn() };
    });

    const mockOnBackToMenu = jest.fn();
    const { getAllByText, queryByText } = render(
      <CatalogoLaboratoriosScreen onBackToMenu={mockOnBackToMenu} />
    );

    // 1. Abre o modal
    const botoes = getAllByText('Ver Ficha Técnica Detalhada ➔');
    fireEvent.press(botoes[0]);
    expect(queryByText('FICHA TÉCNICA OFICIAL • MÓDULO 2')).toBeTruthy();

    // 2. Simula clique no botão Voltar do Android (◁)
    act(() => {
      const handled = backCallback();
      expect(handled).toBe(true); // Tratou internamente fechando o modal
    });

    // 3. Modal deve ter sido fechado sem sair da tela
    expect(queryByText('FICHA TÉCNICA OFICIAL • MÓDULO 2')).toBeNull();
    expect(mockOnBackToMenu).not.toHaveBeenCalled();

    // 4. Segundo clique no botão voltar (com modal fechado) deve voltar ao menu
    act(() => {
      backCallback();
    });
    expect(mockOnBackToMenu).toHaveBeenCalledTimes(1);
  });

  // 2.c. Resiliência a entradas vazias e filtros
  test('Exibe estado vazio acolhedor quando nenhum laboratório é encontrado', () => {
    const { getByPlaceholderText, getByText } = render(<CatalogoLaboratoriosScreen />);
    const input = getByPlaceholderText('Buscar por laboratório, bloco ou software...');

    fireEvent.changeText(input, 'TermoInexistenteXYZ123');

    // Estado vazio formatado com botão para limpar
    expect(getByText('Nenhum laboratório encontrado')).toBeTruthy();
    expect(getByText('Limpar Todos os Filtros')).toBeTruthy();
  });

  // 2.e. Snapshot estável dos componentes estruturais
  test('Snapshot estável do Header Institucional do IFAM', () => {
    const { getByText } = render(<CatalogoLaboratoriosScreen />);
    const titulo = getByText('Catálogo de Laboratórios');
    expect(titulo).toMatchSnapshot();
  });
});

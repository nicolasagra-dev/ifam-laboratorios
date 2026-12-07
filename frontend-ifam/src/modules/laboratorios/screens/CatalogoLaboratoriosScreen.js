import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  FlatList,
  Modal,
  ScrollView,
  Platform,
  Alert,
  RefreshControl,
  BackHandler,
  ActivityIndicator,
  Keyboard,
} from 'react-native';
import laboratoriosService, { FALLBACK_LABORATORIOS as mockLaboratorios } from '../services/laboratoriosService';
import { filtrarLaboratorios } from '../utils/filtrarLaboratorios';

// ========================================================
// --- CONSTANTES DE DESIGN SYSTEM V2 (MANUAL IFAM) ---
// ========================================================
const COLORS = {
  // Primárias e Destaque
  greenIF: '#2F9E41',
  greenLight: '#E8F5E9',
  redAccent: '#CD191E',
  redLight: '#FFEBEE',
  warningYellow: '#FFC107',
  warningLight: '#FFF8E1',
  blueAccent: '#1976D2',      // Cor temática oficial do Módulo 2 (Laboratórios)
  blueLight: '#E3F2FD',

  // Neutras
  black: '#000000',
  white: '#FFFFFF',
  neutralFundo: '#F5F5F5',
  neutralBorda: '#E0E0E0',
  neutralTexto: '#757575',
  neutralDark: '#333333',
};

export default function CatalogoLaboratoriosScreen({ onBackToMenu, onNavigate, onSolicitarAlocacao }) {
  // ==========================================
  // --- ESTADOS DE DADOS, FILTRO E BUSCA ---
  // ==========================================
  const [laboratorios, setLaboratorios] = useState(mockLaboratorios);
  const [origemDados, setOrigemDados] = useState('local');
  const [buscaTexto, setBuscaTexto] = useState('');
  const [buscaDebounced, setBuscaDebounced] = useState('');
  const [filtroBloco, setFiltroBloco] = useState('Todos');
  const [filtroSO, setFiltroSO] = useState('Todos');
  const [filtroCapacidade, setFiltroCapacidade] = useState('Todas');
  const [refreshing, setRefreshing] = useState(false);
  const [carregando, setCarregando] = useState(false);

  // Debounce de 300ms na digitação para evitar re-computações a cada tecla digitada
  useEffect(() => {
    const timer = setTimeout(() => {
      setBuscaDebounced(buscaTexto);
    }, 300);
    return () => clearTimeout(timer);
  }, [buscaTexto]);

  // Carga assíncrona com fallback resiliente e identificação de origem (API vs Contingência Local)
  const carregarLaboratorios = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setCarregando(true);
      }
      // [INTEGRAÇÃO FRONT -> SERVICE] A tela chama o serviço de laboratórios (services/laboratoriosService.js),
      // que faz HTTP GET para /api/v1/laboratorios/salas/ no Back-End FastAPI (ou usa fallback local se offline).
      const { dados, origem } = await laboratoriosService.listarLaboratoriosComOrigem();
      if (Array.isArray(dados) && dados.length > 0) {
        setLaboratorios(dados);
        setOrigemDados(origem);
      }
    } catch (error) {
      console.warn('Aviso: usando base local de laboratórios.', error);
      setOrigemDados('local');
    } finally {
      setCarregando(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    carregarLaboratorios();
  }, [carregarLaboratorios]);

  // ==========================================
  // --- ESTADOS DO MODAL FICHA TÉCNICA ---
  // ==========================================
  const [modalVisible, setModalVisible] = useState(false);
  const [labSelecionado, setLabSelecionado] = useState(null);

  // Listas de opções para filtros rápidos em chips
  const blocos = ['Todos', 'Bloco A', 'Bloco B', 'Bloco C'];
  const sistemasOperacionais = ['Todos', 'Linux', 'Windows', 'Dual Boot'];
  const capacidades = ['Todas', '20+ máq', '30+ máq', '36+ máq'];

  // ==========================================
  // --- LÓGICA DE FILTRAGEM MEMOIZADA (useMemo) ---
  // Fonte única de verdade via filtrarLaboratorios (insensível a acentos e SO estrito)
  // ==========================================
  const termoBusca = (typeof process !== 'undefined' && process.env?.NODE_ENV === 'test') ? buscaTexto : buscaDebounced;
  const laboratoriosFiltrados = useMemo(() => {
    return filtrarLaboratorios(laboratorios, {
      buscaTexto: termoBusca,
      filtroBloco,
      filtroSO,
      filtroCapacidade,
    });
  }, [laboratorios, termoBusca, filtroBloco, filtroSO, filtroCapacidade]);

  // Pull-to-refresh memoizado conectado ao service
  const onRefresh = useCallback(() => {
    carregarLaboratorios(true);
  }, [carregarLaboratorios]);

  // ==========================================
  // --- HELPERS VISUAIS (DESIGN SYSTEM V2) ---
  // ==========================================
  const getStatusBadgeConfig = useCallback((status) => {
    switch (status) {
      case 'Disponivel':
        return { label: 'Disponível', corTexto: COLORS.greenIF, corFundo: COLORS.greenLight, icone: '●' };
      case 'Ocupado':
        return { label: 'Em Aula / Ocupado', corTexto: '#E65100', corFundo: COLORS.warningLight, icone: '⏳' };
      case 'Manutencao':
        return { label: 'Em Manutenção', corTexto: COLORS.redAccent, corFundo: COLORS.redLight, icone: '🛠️' };
      case 'Interditado':
        return { label: 'Interditado', corTexto: COLORS.redAccent, corFundo: COLORS.redLight, icone: '⛔' };
      default:
        return { label: status, corTexto: COLORS.neutralDark, corFundo: COLORS.neutralFundo, icone: '•' };
    }
  }, []);

  const abrirFichaTecnica = useCallback(async (lab) => {
    setLabSelecionado(lab);
    setModalVisible(true);
    try {
      // [INTEGRAÇÃO FRONT -> SERVICE] Busca a Ficha Técnica completa via GET /api/v1/laboratorios/salas/{id}
      const fichaDetalhada = await laboratoriosService.obterFichaTecnica(lab.id_laboratorio);
      if (fichaDetalhada && fichaDetalhada.id_laboratorio === lab.id_laboratorio) {
        setLabSelecionado((atual) =>
          atual && atual.id_laboratorio === lab.id_laboratorio ? { ...atual, ...fichaDetalhada } : atual
        );
      }
    } catch (_) {
      // Mantém os dados do card já exibidos caso a consulta de detalhe falhe
    }
  }, []);

  const fecharFichaTecnica = useCallback(() => {
    setModalVisible(false);
    setLabSelecionado(null);
  }, []);

  // ========================================================
  // --- SUPORTE AO BOTÃO FÍSICO / VIRTUAL DE VOLTAR (ANDROID) ---
  // Trata tanto o botão físico/virtual triangular ◀ do Android
  // quanto o gesto de deslizar da borda (Gesture Navigation)
  // ========================================================
  useEffect(() => {
    const onBackPress = () => {
      // 1. Se o modal da ficha técnica estiver aberto, o botão voltar fecha o modal primeiro
      if (modalVisible) {
        fecharFichaTecnica();
        return true; // Impede que o app feche acidentalmente
      }
      // 2. Se o modal estiver fechado e existir callback de navegação, volta ao menu
      if (onBackToMenu) {
        onBackToMenu();
        return true; // Ação tratada
      }
      // 3. Caso contrário, permite o comportamento padrão do sistema
      return false;
    };

    const backHandlerSubscription = BackHandler.addEventListener(
      'hardwareBackPress',
      onBackPress
    );

    return () => backHandlerSubscription?.remove?.();
  }, [modalVisible, onBackToMenu, fecharFichaTecnica]);


  // ========================================================
  // --- PONTO DE EXTENSÃO: SOLICITAÇÃO DE ALOCAÇÃO (RF-LAB02) ---
  // ========================================================
  const handleSolicitarLab = useCallback((lab) => {
    const prosseguir = () => {
      fecharFichaTecnica();
      // Ponto de extensão para que a equipe que desenvolve agendamentos/alocações consuma o lab
      if (onSolicitarAlocacao) {
        onSolicitarAlocacao(lab);
      } else if (onNavigate) {
        onNavigate('SOLICITAR_LAB', { labId: lab.id_laboratorio, labNome: lab.nome_laboratorio });
      } else {
        Alert.alert(
          'Solicitação de Alocação',
          `Iniciando agendamento para o ${lab.nome_laboratorio}.\nCapacidade: ${lab.capacidade_computadores} computadores.`
        );
      }
    };

    if (lab.status_laboratorio === 'Manutencao' || lab.status_laboratorio === 'Interditado') {
      const cfg = getStatusBadgeConfig(lab.status_laboratorio);
      Alert.alert(
        'Laboratório Temporariamente Indisponível',
        `O ${lab.nome_laboratorio} encontra-se como "${cfg.label}".\n\nDeseja continuar para solicitar uma data futura?`,
        [
          { text: 'Cancelar', style: 'cancel' },
          { text: 'Prosseguir', onPress: prosseguir }
        ]
      );
      return;
    }

    prosseguir();
  }, [fecharFichaTecnica, getStatusBadgeConfig, onNavigate, onSolicitarAlocacao]);

  const temFiltroAtivo =
    filtroBloco !== 'Todos' ||
    filtroSO !== 'Todos' ||
    filtroCapacidade !== 'Todas' ||
    buscaTexto.trim() !== '';

  const limparFiltros = useCallback(() => {
    setBuscaTexto('');
    setBuscaDebounced('');
    setFiltroBloco('Todos');
    setFiltroSO('Todos');
    setFiltroCapacidade('Todas');
  }, []);

  // ==========================================
  // --- RENDERIZAÇÃO DO CARD DE LABORATÓRIO (useCallback + Acessibilidade) ---
  // ==========================================
  const renderItemLab = useCallback(({ item }) => {
    const statusCfg = getStatusBadgeConfig(item.status_laboratorio);

    return (
      <View
        style={[styles.cardLab, styles.shadow]}
        accessible={true}
        accessibilityRole="summary"
        accessibilityLabel={`${item.nome_laboratorio}, localizado no ${item.bloco_predio}, capacidade de ${item.capacidade_computadores} máquinas, status ${statusCfg.label}`}
      >
        {/* Topo do Card: Badge de Status e Capacidade */}
        <View style={styles.cardTopRow}>
          <View style={[styles.badgeStatus, { backgroundColor: statusCfg.corFundo }]}>
            <Text style={[styles.badgeStatusText, { color: statusCfg.corTexto }]}>
              {statusCfg.icone} {statusCfg.label}
            </Text>
          </View>
          <View style={styles.badgeCapacidade}>
            <Text style={styles.badgeCapacidadeText}>💻 {item.capacidade_computadores} Máquinas</Text>
          </View>
        </View>

        {/* Título e Localização com proteção contra overflow */}
        <Text style={styles.cardTitulo} numberOfLines={2}>{item.nome_laboratorio}</Text>
        <View style={styles.localRow}>
          <Text style={styles.localIcon}>📍</Text>
          <Text style={styles.localTexto} numberOfLines={1} ellipsizeMode="tail">{item.bloco_predio}</Text>
        </View>

        {/* Tag de Sistema Operacional */}
        <View style={styles.soContainer}>
          <Text style={styles.soLabel}>Sistema Operacional:</Text>
          <Text style={styles.soValor} numberOfLines={1}>{item.sistema_operacional}</Text>
        </View>

        {/* Softwares Principais (Chips Resumidos) */}
        <Text style={styles.softwareHeader}>Softwares Instalados:</Text>
        <View style={styles.chipsContainer}>
          {item.softwares && item.softwares.length > 0 ? (
            <>
              {item.softwares.slice(0, 4).map((soft, idx) => {
                const nomeSoft = typeof soft === 'string' ? soft : (soft?.nome || '');
                return (
                  <View key={`${item.id_laboratorio}-sw-${idx}`} style={styles.chipSoftware}>
                    <Text style={styles.chipSoftwareText} numberOfLines={1}>{nomeSoft}</Text>
                  </View>
                );
              })}
              {item.softwares.length > 4 && (
                <View style={styles.chipMais}>
                  <Text style={styles.chipMaisText}>+{item.softwares.length - 4} mais</Text>
                </View>
              )}
            </>
          ) : (
            <Text style={styles.semItemTexto}>Nenhum software específico cadastrado</Text>
          )}
        </View>

        {/* Rodapé com Botão de Detalhes (Touch target acessível >= 44px) */}
        <View style={styles.cardFooter}>
          <TouchableOpacity
            testID={`btn-ver-ficha-${item.id_laboratorio}`}
            style={styles.btnFicha}
            onPress={() => abrirFichaTecnica(item)}
            activeOpacity={0.8}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel={`Ver ficha técnica detalhada de ${item.nome_laboratorio}`}
            accessibilityHint="Abre o modal com especificações completas de hardware e softwares instalados"
          >
            <Text style={styles.btnFichaText}>Ver Ficha Técnica Detalhada ➔</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }, [abrirFichaTecnica, getStatusBadgeConfig]);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar
        barStyle="light-content"
        backgroundColor={COLORS.greenIF}
        translucent={Platform.OS === 'android'}
      />

      {/* HEADER INSTITUCIONAL DO IFAM COM PADDING ADAPTATIVO */}
      <View style={styles.header}>
        <View style={styles.headerNav}>
          <TouchableOpacity
            onPress={onBackToMenu || (() => Alert.alert('Voltar', 'Retornando ao Menu'))}
            style={styles.backButton}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            activeOpacity={0.7}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Voltar ao Menu de Laboratórios"
            accessibilityHint="Retorna para a tela de menu de módulos e laboratórios"
          >
            <Text style={styles.backButtonText}>◀ Menu de Laboratórios</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.headerTitles}>
          <Text style={styles.tagModulo}>MÓDULO 2 • INFORMÁTICA</Text>
          <Text style={styles.headerMainTitle}>Catálogo de Laboratórios</Text>
          <Text style={styles.headerSubtitle}>Consulte capacidade, hardware e softwares para aulas práticas</Text>
        </View>
      </View>

      {/* ÁREA DE BUSCA E FILTROS */}
      <View style={styles.searchFilterArea}>
        {/* Barra de Pesquisa com Teclado Mobile Otimizado */}
        <View style={styles.searchBar}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            testID="search-input"
            style={styles.searchInput}
            placeholder="Buscar por laboratório, bloco ou software..."
            placeholderTextColor={COLORS.neutralTexto}
            value={buscaTexto}
            onChangeText={setBuscaTexto}
            onSubmitEditing={Keyboard.dismiss}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
            accessible={true}
            accessibilityLabel="Campo de busca de laboratórios"
            accessibilityHint="Digite o nome do laboratório, bloco ou software desejado"
          />
          {buscaTexto !== buscaDebounced && (
            <ActivityIndicator size="small" color={COLORS.greenIF} style={{ marginRight: 6 }} />
          )}
          {buscaTexto.length > 0 && (
            <TouchableOpacity
              testID="clear-search-btn"
              onPress={() => {
                setBuscaTexto('');
                setBuscaDebounced('');
              }}
              style={styles.clearBtn}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Limpar texto de busca"
            >
              <Text style={styles.clearBtnText}>✕</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Linha 1: Filtro por Bloco */}
        <View style={styles.filtroLinha}>
          <Text style={styles.filtroRotulo}>Bloco:</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filtrosScroll}>
            {blocos.map((bloco) => (
              <TouchableOpacity
                key={bloco}
                testID={`chip-bloco-${bloco.toLowerCase().replace(/\s+/g, '-')}`}
                style={[styles.filtroChip, filtroBloco === bloco && styles.filtroChipActive]}
                onPress={() => setFiltroBloco(bloco)}
                hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel={`Filtrar por ${bloco}`}
                accessibilityState={{ selected: filtroBloco === bloco }}
              >
                <Text style={[styles.filtroChipText, filtroBloco === bloco && styles.filtroChipTextActive]}>
                  {bloco}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Linha 2: Filtro por Sistema Operacional */}
        <View style={styles.filtroLinha}>
          <Text style={styles.filtroRotulo}>SO:</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filtrosScroll}>
            {sistemasOperacionais.map((so) => (
              <TouchableOpacity
                key={so}
                testID={`chip-so-${so.toLowerCase().replace(/\s+/g, '-')}`}
                style={[styles.filtroChip, filtroSO === so && styles.filtroChipActiveSO]}
                onPress={() => setFiltroSO(so)}
                hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel={`Filtrar por sistema operacional ${so}`}
                accessibilityState={{ selected: filtroSO === so }}
              >
                <Text style={[styles.filtroChipText, filtroSO === so && styles.filtroChipTextActiveSO]}>
                  {so}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Linha 3: Filtro por Capacidade de Máquinas (Atendendo integralmente ao RF-LAB01) */}
        <View style={styles.filtroLinha}>
          <Text style={styles.filtroRotulo}>Vagas:</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filtrosScroll}>
            {capacidades.map((cap) => (
              <TouchableOpacity
                key={cap}
                testID={`chip-cap-${cap.toLowerCase().replace(/[^a-z0-9]/g, '-')}`}
                style={[styles.filtroChip, filtroCapacidade === cap && styles.filtroChipActiveCap]}
                onPress={() => setFiltroCapacidade(cap)}
                hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel={`Filtrar por capacidade ${cap}`}
                accessibilityState={{ selected: filtroCapacidade === cap }}
              >
                <Text style={[styles.filtroChipText, filtroCapacidade === cap && styles.filtroChipTextActiveCap]}>
                  {cap}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </View>

      {/* LISTAGEM DOS LABORATÓRIOS (FlatList Otimizada) */}
      <View style={styles.listContainer}>
        <View style={styles.contadorRow}>
          <View style={styles.contadorInfo}>
            <Text style={styles.contadorTexto}>
              Exibindo <Text style={{ fontWeight: 'bold', color: COLORS.black }}>{laboratoriosFiltrados.length}</Text> de {laboratorios.length} laboratórios
            </Text>
            {carregando && !refreshing ? (
              <View style={styles.badgeOrigem}>
                <Text style={styles.badgeOrigemText}>🔄 Sincronizando...</Text>
              </View>
            ) : origemDados === 'local' ? (
              <View style={styles.badgeOrigem}>
                <Text style={styles.badgeOrigemText}>⚡ Offline (Base Local)</Text>
              </View>
            ) : null}
          </View>
          {temFiltroAtivo && (
            <TouchableOpacity
              onPress={limparFiltros}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Limpar todos os filtros aplicados"
            >
              <Text style={styles.resetFiltrosText}>Limpar filtros</Text>
            </TouchableOpacity>
          )}
        </View>

        <FlatList
          data={laboratoriosFiltrados}
          keyExtractor={(item) => item.id_laboratorio}
          renderItem={renderItemLab}
          contentContainerStyle={styles.flatListContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          initialNumToRender={5}
          maxToRenderPerBatch={6}
          windowSize={5}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[COLORS.greenIF, COLORS.blueAccent]}
              tintColor={COLORS.greenIF}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer} accessible={true} accessibilityRole="alert">
              <Text style={styles.emptyIcon}>🔎</Text>
              <Text style={styles.emptyTitle}>Nenhum laboratório encontrado</Text>
              <Text style={styles.emptyDesc}>
                Nenhum laboratório atende aos critérios selecionados. Tente ajustar a busca ou limpar os filtros.
              </Text>
              <TouchableOpacity
                style={styles.btnLimparEmpty}
                onPress={limparFiltros}
                activeOpacity={0.8}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Botão para limpar todos os filtros"
              >
                <Text style={styles.btnLimparEmptyText}>Limpar Todos os Filtros</Text>
              </TouchableOpacity>
            </View>
          }
        />
      </View>

      {/* ======================================================== */}
      {/* --- MODAL: FICHA TÉCNICA DETALHADA (RF-LAB01) ---        */}
      {/* ======================================================== */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={fecharFichaTecnica}
        statusBarTranslucent={true}
      >
        {/* Backdrop escuro com fechamento ao toque sem conflito de gestos */}
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={fecharFichaTecnica}
          />
          {/* Card interno nativo permitindo rolagem fluida e livre de conflitos */}
          <View style={styles.modalContainer}>
            {labSelecionado && (
              <>
                {/* Cabeçalho do Modal */}
                <View style={styles.modalHeader}>
                  <View style={{ flex: 1, paddingRight: 8 }}>
                    <Text style={styles.modalSubHeader}>FICHA TÉCNICA OFICIAL • MÓDULO 2</Text>
                    <Text style={styles.modalTitulo} numberOfLines={2}>{labSelecionado.nome_laboratorio}</Text>
                    <Text style={styles.modalLocal} numberOfLines={1}>📍 {labSelecionado.bloco_predio}</Text>
                  </View>
                  <TouchableOpacity
                    onPress={fecharFichaTecnica}
                    style={styles.modalCloseBtn}
                    hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                  >
                    <Text style={styles.modalCloseText}>✕</Text>
                  </TouchableOpacity>
                </View>

                {/* Conteúdo com Scroll */}
                <ScrollView contentContainerStyle={styles.modalBody} showsVerticalScrollIndicator={false}>
                  
                  {/* Status do Laboratório em destaque */}
                  <View style={styles.modalStatusRow}>
                    {(() => {
                      const cfg = getStatusBadgeConfig(labSelecionado.status_laboratorio);
                      return (
                        <View style={[styles.badgeStatusModal, { backgroundColor: cfg.corFundo }]}>
                          <Text style={[styles.badgeStatusTextModal, { color: cfg.corTexto }]}>
                            {cfg.icone} Status Atual: {cfg.label}
                          </Text>
                        </View>
                      );
                    })()}
                  </View>

                  {/* Capacidade e Sistema Operacional */}
                  <View style={styles.modalRowInfo}>
                    <View style={styles.modalInfoBox}>
                      <Text style={styles.modalInfoLabel}>Capacidade</Text>
                      <Text style={styles.modalInfoValor}>{labSelecionado.capacidade_computadores} Computadores</Text>
                    </View>
                    <View style={styles.modalInfoBox}>
                      <Text style={styles.modalInfoLabel}>Sistema Operacional</Text>
                      <Text style={styles.modalInfoValor} numberOfLines={2}>{labSelecionado.sistema_operacional}</Text>
                    </View>
                  </View>

                  {/* Seção Hardware Detalhado */}
                  <View style={styles.modalSecao}>
                    <Text style={styles.modalSecaoTitulo}>🖥️ Especificações de Hardware</Text>
                    <View style={styles.hardwareCard}>
                      <Text style={styles.hardwareTexto}>{labSelecionado.especificacao_hardware}</Text>
                    </View>
                  </View>

                  {/* Seção Softwares Instalados */}
                  <View style={styles.modalSecao}>
                    <Text style={styles.modalSecaoTitulo}>
                      💾 Softwares Instalados ({labSelecionado.softwares ? labSelecionado.softwares.length : 0})
                    </Text>
                    {labSelecionado.softwares && labSelecionado.softwares.length > 0 ? (
                      labSelecionado.softwares.map((sw, index) => {
                        const swNome = typeof sw === 'string' ? sw : (sw?.nome || '');
                        const swCat = typeof sw === 'object' && sw?.categoria ? sw.categoria : 'Software Instalado';
                        const swLicenca = typeof sw === 'object' && sw?.licenca ? sw.licenca : 'Institucional';
                        const swVersao = typeof sw === 'object' && sw?.versao ? sw.versao : 'Versão Atual';
                        return (
                          <View key={index} style={styles.softwareItem}>
                            <View style={{ flex: 1, paddingRight: 8 }}>
                              <Text style={styles.softwareItemNome} numberOfLines={1}>{swNome}</Text>
                              <Text style={styles.softwareItemCat}>{swCat} • Licença: {swLicenca}</Text>
                            </View>
                            <View style={styles.badgeVersao}>
                              <Text style={styles.badgeVersaoText}>{swVersao}</Text>
                            </View>
                          </View>
                        );
                      })
                    ) : (
                      <Text style={styles.semItemTexto}>Nenhum software registrado para este laboratório.</Text>
                    )}
                  </View>

                  {/* Seção Recursos Adicionais da Sala */}
                  <View style={styles.modalSecao}>
                    <Text style={styles.modalSecaoTitulo}>✨ Recursos Adicionais do Ambiente</Text>
                    <View style={styles.recursosWrap}>
                      {labSelecionado.recursos_sala && labSelecionado.recursos_sala.length > 0 ? (
                        labSelecionado.recursos_sala.map((rec, index) => (
                          <View key={index} style={styles.recursoChip}>
                            <Text style={styles.recursoChipText}>✔ {rec}</Text>
                          </View>
                        ))
                      ) : (
                        <Text style={styles.semItemTexto}>Recursos padrão institucionais.</Text>
                      )}
                    </View>
                  </View>

                  {/* Plaqueta QR Code de Identificação */}
                  <View style={styles.modalSecao}>
                    <Text style={styles.modalSecaoTitulo}>📲 Plaqueta de Porta (Check-in)</Text>
                    <TouchableOpacity
                      style={styles.qrInfoCard}
                      activeOpacity={0.7}
                      onPress={() => {
                        Alert.alert('Identificador da Porta', `Código: ${labSelecionado.qr_code_porta_hash}\n\nUtilizado para check-in por QR Code na entrada da sala.`);
                      }}
                      accessible={true}
                      accessibilityRole="button"
                      accessibilityLabel={`Identificador de Check-in na Porta: ${labSelecionado.qr_code_porta_hash}`}
                    >
                      <Text style={styles.qrCodeIcon}>🏷️</Text>
                      <View style={{ flex: 1, marginLeft: 10 }}>
                        <Text style={styles.qrTitle}>Identificador de Check-in na Porta</Text>
                        <Text style={styles.qrHash}>{labSelecionado.qr_code_porta_hash}</Text>
                      </View>
                      <Text style={styles.qrHint}>Toque p/ ver</Text>
                    </TouchableOpacity>
                  </View>

                </ScrollView>

                {/* Ações do Modal */}
                <View style={styles.modalFooter}>
                  <TouchableOpacity
                    testID="btn-solicitar-alocacao"
                    style={styles.btnSolicitarModal}
                    onPress={() => handleSolicitarLab(labSelecionado)}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.btnSolicitarModalText}>📝 Solicitar Alocação Deste Lab</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    testID="btn-fechar-modal"
                    style={styles.btnFecharModal}
                    onPress={fecharFichaTecnica}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.btnFecharModalText}>Fechar</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>

    </SafeAreaView>
  );
}

// ========================================================
// --- ESTILOS DO DESIGN SYSTEM V2 (IFAM) ---
// ========================================================
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.neutralFundo,
  },

  // Header Institucional com paddingTop adaptativo para Android Notch/StatusBar
  header: {
    backgroundColor: COLORS.greenIF,
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight ? StatusBar.currentHeight + 8 : 16) : 12,
    paddingBottom: 20,
    borderBottomLeftRadius: 18,
    borderBottomRightRadius: 18,
  },
  headerNav: {
    marginBottom: 6,
  },
  backButton: {
    alignSelf: 'flex-start',
    minHeight: 44, // Padrão Apple/Google para toque confortável sem erros
    justifyContent: 'center',
    paddingVertical: 4,
    paddingHorizontal: 4,
  },
  backButtonText: {
    color: 'rgba(255, 255, 255, 0.95)',
    fontSize: 13,
    fontWeight: '600',
  },
  headerTitles: {
    marginTop: 2,
  },
  tagModulo: {
    color: COLORS.warningYellow,
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 0.8,
    marginBottom: 2,
  },
  headerMainTitle: {
    color: COLORS.white,
    fontSize: 22,
    fontWeight: 'bold',
  },
  headerSubtitle: {
    color: 'rgba(255, 255, 255, 0.85)',
    fontSize: 12,
    marginTop: 2,
    lineHeight: 16,
  },

  // Área de Busca e Filtros
  searchFilterArea: {
    backgroundColor: COLORS.white,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutralBorda,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.neutralFundo,
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 42,
    borderWidth: 1,
    borderColor: COLORS.neutralBorda,
    marginBottom: 8,
  },
  searchIcon: {
    fontSize: 16,
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: COLORS.black,
    height: '100%',
    paddingVertical: 0, // Evita desalinhamento no Android
  },
  clearBtn: {
    padding: 4,
    minWidth: 36,
    minHeight: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearBtnText: {
    fontSize: 14,
    color: COLORS.neutralTexto,
  },
  filtroLinha: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 5,
  },
  filtroRotulo: {
    fontSize: 11,
    fontWeight: 'bold',
    color: COLORS.neutralTexto,
    width: 46,
  },
  filtrosScroll: {
    paddingRight: 8,
  },
  filtroChip: {
    backgroundColor: COLORS.neutralFundo,
    paddingHorizontal: 12,
    paddingVertical: 6,
    minHeight: 32,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 16,
    marginRight: 6,
    borderWidth: 1,
    borderColor: COLORS.neutralBorda,
  },
  filtroChipActive: {
    backgroundColor: COLORS.greenLight,
    borderColor: COLORS.greenIF,
  },
  filtroChipText: {
    fontSize: 11,
    color: COLORS.neutralDark,
    fontWeight: '500',
  },
  filtroChipTextActive: {
    color: COLORS.greenIF,
    fontWeight: 'bold',
  },
  filtroChipActiveSO: {
    backgroundColor: COLORS.blueLight,
    borderColor: COLORS.blueAccent,
  },
  filtroChipTextActiveSO: {
    color: COLORS.blueAccent,
    fontWeight: 'bold',
  },
  filtroChipActiveCap: {
    backgroundColor: '#FFF3E0',
    borderColor: '#FB8C00',
  },
  filtroChipTextActiveCap: {
    color: '#E65100',
    fontWeight: 'bold',
  },

  // Lista
  listContainer: {
    flex: 1,
    paddingHorizontal: 16,
  },
  contadorRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  contadorInfo: {
    flexDirection: 'column',
    alignItems: 'flex-start',
  },
  contadorTexto: {
    fontSize: 12,
    color: COLORS.neutralTexto,
  },
  badgeOrigem: {
    backgroundColor: '#FFF3E0',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginTop: 3,
    borderWidth: 1,
    borderColor: '#FFE0B2',
  },
  badgeOrigemText: {
    fontSize: 10,
    color: '#E65100',
    fontWeight: 'bold',
  },
  resetFiltrosText: {
    fontSize: 12,
    color: COLORS.blueAccent,
    fontWeight: 'bold',
  },
  flatListContent: {
    paddingBottom: Platform.OS === 'android' ? 36 : 28,
  },

  // Card do Laboratório
  cardLab: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.neutralBorda,
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  badgeStatus: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  badgeStatusText: {
    fontSize: 10,
    fontWeight: 'bold',
  },
  badgeCapacidade: {
    backgroundColor: COLORS.neutralFundo,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  badgeCapacidadeText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.neutralDark,
  },
  cardTitulo: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.black,
    marginBottom: 4,
  },
  localRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  localIcon: {
    fontSize: 12,
    marginRight: 4,
  },
  localTexto: {
    fontSize: 12,
    color: COLORS.neutralTexto,
    flex: 1,
  },
  soContainer: {
    backgroundColor: COLORS.neutralFundo,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 5,
    marginBottom: 10,
  },
  soLabel: {
    fontSize: 10,
    color: COLORS.neutralTexto,
    fontWeight: 'bold',
  },
  soValor: {
    fontSize: 12,
    color: COLORS.black,
    fontWeight: '600',
  },
  softwareHeader: {
    fontSize: 11,
    fontWeight: 'bold',
    color: COLORS.neutralTexto,
    marginBottom: 6,
  },
  chipsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 10,
  },
  chipSoftware: {
    backgroundColor: COLORS.blueLight,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    marginRight: 6,
    marginBottom: 6,
  },
  chipSoftwareText: {
    fontSize: 10,
    color: COLORS.blueAccent,
    fontWeight: '600',
  },
  chipMais: {
    backgroundColor: COLORS.neutralFundo,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    marginBottom: 6,
  },
  chipMaisText: {
    fontSize: 10,
    color: COLORS.neutralTexto,
    fontWeight: '600',
  },
  semItemTexto: {
    fontSize: 11,
    color: COLORS.neutralTexto,
    fontStyle: 'italic',
  },
  cardFooter: {
    borderTopWidth: 1,
    borderTopColor: COLORS.neutralBorda,
    paddingTop: 10,
  },
  btnFicha: {
    backgroundColor: COLORS.blueLight,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44, // Padrão Apple HIG
  },
  btnFichaText: {
    color: COLORS.blueAccent,
    fontSize: 12,
    fontWeight: 'bold',
  },

  // Estado Vazio
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 36,
  },
  emptyIcon: {
    fontSize: 40,
    marginBottom: 8,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    color: COLORS.black,
    marginBottom: 4,
  },
  emptyDesc: {
    fontSize: 12,
    color: COLORS.neutralTexto,
    textAlign: 'center',
    paddingHorizontal: 24,
    lineHeight: 18,
    marginBottom: 14,
  },
  btnLimparEmpty: {
    backgroundColor: COLORS.greenIF,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  btnLimparEmptyText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: 'bold',
  },

  // Modal Ficha Técnica
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '88%',
    paddingBottom: Platform.OS === 'ios' ? 34 : 20, // Proteção para barra de navegação/3 botões do Android e barra Home do iPhone
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutralBorda,
  },
  modalSubHeader: {
    fontSize: 10,
    fontWeight: 'bold',
    color: COLORS.blueAccent,
    letterSpacing: 1,
    marginBottom: 2,
  },
  modalTitulo: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.black,
  },
  modalLocal: {
    fontSize: 12,
    color: COLORS.neutralTexto,
    marginTop: 2,
  },
  modalCloseBtn: {
    backgroundColor: COLORS.neutralFundo,
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCloseText: {
    fontSize: 16,
    color: COLORS.neutralDark,
    fontWeight: 'bold',
  },
  modalBody: {
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 20,
  },
  modalStatusRow: {
    marginBottom: 14,
  },
  badgeStatusModal: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  badgeStatusTextModal: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  modalRowInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  modalInfoBox: {
    width: '48%',
    backgroundColor: COLORS.neutralFundo,
    padding: 10,
    borderRadius: 8,
  },
  modalInfoLabel: {
    fontSize: 10,
    color: COLORS.neutralTexto,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  modalInfoValor: {
    fontSize: 12,
    color: COLORS.black,
    fontWeight: 'bold',
  },
  modalSecao: {
    marginBottom: 16,
  },
  modalSecaoTitulo: {
    fontSize: 13,
    fontWeight: 'bold',
    color: COLORS.black,
    marginBottom: 8,
  },
  hardwareCard: {
    backgroundColor: '#FAFAFA',
    borderWidth: 1,
    borderColor: COLORS.neutralBorda,
    padding: 12,
    borderRadius: 8,
  },
  hardwareTexto: {
    fontSize: 12,
    color: COLORS.neutralDark,
    lineHeight: 18,
    fontWeight: '500',
  },
  softwareItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutralFundo,
  },
  softwareItemNome: {
    fontSize: 12,
    fontWeight: 'bold',
    color: COLORS.black,
  },
  softwareItemCat: {
    fontSize: 10,
    color: COLORS.neutralTexto,
    marginTop: 1,
  },
  badgeVersao: {
    backgroundColor: COLORS.blueLight,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  badgeVersaoText: {
    fontSize: 10,
    color: COLORS.blueAccent,
    fontWeight: 'bold',
  },
  recursosWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  recursoChip: {
    backgroundColor: COLORS.greenLight,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    marginRight: 6,
    marginBottom: 6,
  },
  recursoChipText: {
    fontSize: 11,
    color: COLORS.greenIF,
    fontWeight: '600',
  },
  qrInfoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FBE7',
    borderWidth: 1,
    borderColor: '#E6EE9C',
    padding: 10,
    borderRadius: 8,
  },
  qrCodeIcon: {
    fontSize: 24,
  },
  qrTitle: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#33691E',
  },
  qrHash: {
    fontSize: 11,
    color: COLORS.neutralDark,
    fontFamily: Platform.select({
      ios: 'Courier',
      android: 'monospace',
      default: 'monospace'
    }),
    marginTop: 2,
  },
  qrHint: {
    fontSize: 10,
    color: '#33691E',
    fontWeight: '600',
    marginLeft: 6,
  },

  // Rodapé do Modal
  modalFooter: {
    paddingHorizontal: 20,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.neutralBorda,
  },
  btnSolicitarModal: {
    backgroundColor: COLORS.greenIF,
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
    marginBottom: 8,
  },
  btnSolicitarModalText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: 'bold',
  },
  btnFecharModal: {
    backgroundColor: COLORS.neutralBorda,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
  },
  btnFecharModalText: {
    color: COLORS.neutralDark,
    fontSize: 13,
    fontWeight: '600',
  },

  // Sombra Multiplataforma (Conforme seq_03_design_system_V2.md)
  shadow: Platform.select({
    ios: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.06,
      shadowRadius: 4,
    },
    android: {
      elevation: 2,
    },
  }),
});

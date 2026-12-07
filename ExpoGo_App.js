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

// ========================================================
// CONEXÃO OPCIONAL COM SUPABASE (CONFIGURAR VIA VARIÁVEIS DE AMBIENTE)
// ========================================================
const SUPABASE_URL = (typeof process !== 'undefined' && process.env?.EXPO_PUBLIC_SUPABASE_URL) || '';
const SUPABASE_KEY = (typeof process !== 'undefined' && process.env?.EXPO_PUBLIC_SUPABASE_KEY) || '';

const COLORS = {
  greenIF: '#2F9E41',
  greenLight: '#E8F5E9',
  redAccent: '#CD191E',
  redLight: '#FFEBEE',
  warningYellow: '#FFC107',
  warningLight: '#FFF8E1',
  blueAccent: '#1976D2',
  blueLight: '#E3F2FD',
  black: '#000000',
  white: '#FFFFFF',
  neutralFundo: '#F5F5F5',
  neutralBorda: '#E0E0E0',
  neutralTexto: '#757575',
  neutralDark: '#333333',
};

const FALLBACK_LABORATORIOS = [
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
    ],
    recursos_sala: ['Projetor Epson HDMI 3500lm', 'Quadro Branco Panorâmico', '2x Ar-condicionado 24.000 BTUs'],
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
      { nome: 'PostgreSQL', versao: '16.1', categoria: 'Banco de Dados', licenca: 'PostgreSQL' },
    ],
    recursos_sala: ['Projetor Laser Interativo', 'Quadro Branco', '2x Ar-condicionado 30.000 BTUs'],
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
    ],
    recursos_sala: ['Monitores Profissionais 27" IPS 144Hz', 'Mesa Digitalizadora Wacom', 'Projetor 4K Ultra HD'],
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
    ],
    recursos_sala: ['Projetor HDMI', 'Quadro Branco', '3x Ar-condicionado 18.000 BTUs'],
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
    recursos_sala: ['2x Impressoras 3D Ender-3', 'Osciloscópios Digitais e Multímetros', 'Estações de Solda Hikari'],
  },
];

// [INTEGRAÇÃO MOBILE -> SUPABASE POSTGRESQL]
// Busca os laboratórios e seus softwares (JOIN 1:N) ao vivo no banco PostgreSQL na nuvem.
async function buscarLaboratoriosSupabase() {
  if (!SUPABASE_URL || !SUPABASE_KEY) {
    return { dados: FALLBACK_LABORATORIOS, origem: 'local' };
  }
  const endpoint = `${SUPABASE_URL}/rest/v1/laboratorios?select=*,softwares_laboratorio(*)&deletado_em=is.null&order=nome_laboratorio.asc`;
  const response = await fetch(endpoint, {
    method: 'GET',
    headers: {
      apikey: SUPABASE_KEY,
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  const rows = await response.json();
  if (!Array.isArray(rows) || rows.length === 0) {
    return { dados: FALLBACK_LABORATORIOS, origem: 'local' };
  }

  const formatados = rows.map((row) => ({
    ...row,
    softwares: Array.isArray(row.softwares_laboratorio)
      ? row.softwares_laboratorio.map((s) => ({
          nome: s.nome_software,
          versao: s.versao,
          categoria: s.categoria,
          licenca: s.tipo_licenca,
        }))
      : [],
    recursos_sala: row.recursos_sala || ['Projetor HDMI', 'Quadro Branco', 'Ar-condicionado Institucional'],
  }));

  return { dados: formatados, origem: 'supabase' };
}

function normalizarTexto(valor) {
  return String(valor ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function tipoSistemaOperacional(lab) {
  if (lab?.so_tipo) return lab.so_tipo;
  const so = normalizarTexto(lab?.sistema_operacional);
  const temLinux = /linux|ubuntu|debian|fedora|mint/.test(so);
  const temWindows = /windows/.test(so);
  if (so.includes('dual') || (temLinux && temWindows)) return 'Dual Boot';
  if (temLinux) return 'Linux';
  if (temWindows) return 'Windows';
  return 'Outro';
}

function blocoDoLaboratorio(lab) {
  if (lab?.bloco) return lab.bloco;
  const achado = String(lab?.bloco_predio ?? '').match(/bloco\s+([a-z0-9]+)/i);
  return achado ? `Bloco ${achado[1].toUpperCase()}` : '';
}

const CAPACIDADE_MINIMA = { Todas: 0, '20+ máq': 20, '30+ máq': 30, '36+ máq': 36 };

function nomeDoSoftware(s) {
  return typeof s === 'string' ? s : s?.nome;
}

function categoriaDoSoftware(s) {
  return typeof s === 'object' && s ? s.categoria : '';
}

function filtrarLaboratorios(lista, { buscaTexto = '', filtroBloco = 'Todos', filtroSO = 'Todos', filtroCapacidade = 'Todas' } = {}) {
  const termo = normalizarTexto(buscaTexto);
  const capMin = CAPACIDADE_MINIMA[filtroCapacidade] ?? 0;

  return (Array.isArray(lista) ? lista : []).filter((lab) => {
    const softwares = Array.isArray(lab?.softwares) ? lab.softwares : [];
    const passaBusca =
      termo === '' ||
      normalizarTexto(lab?.nome_laboratorio).includes(termo) ||
      normalizarTexto(lab?.bloco_predio).includes(termo) ||
      normalizarTexto(lab?.sistema_operacional).includes(termo) ||
      softwares.some((s) => normalizarTexto(nomeDoSoftware(s)).includes(termo) || normalizarTexto(categoriaDoSoftware(s)).includes(termo));

    const passaBloco = filtroBloco === 'Todos' || blocoDoLaboratorio(lab) === filtroBloco;
    const passaSO = filtroSO === 'Todos' || tipoSistemaOperacional(lab) === filtroSO;
    const passaCap = (lab?.capacidade_computadores || 0) >= capMin;

    return passaBusca && passaBloco && passaSO && passaCap;
  });
}

// ========================================================
// TELA 1: HUB INSTITUCIONAL DO IFAM
// ========================================================
function HubModulosScreen({ onNavigate, perfilUsuario, onTogglePerfil }) {
  const nomeUsuario = 'Prof. Carlos Bento';
  const campus = 'IFAM - Campus Manaus Centro';

  const modulos = [
    {
      id: 'equipamentos',
      titulo: 'Empréstimo de Equipamentos',
      subtitulo: 'Setor de Suporte e TI',
      descricao: 'Reserva de datashows, notebooks, adaptadores, caixas de som e controle de inventário com QR Code.',
      icone: '📦',
      tag: 'Ativo',
      tagColor: COLORS.greenIF,
      tagBg: COLORS.greenLight,
      destaque: true,
      acao: () => Alert.alert('Módulo 1', 'Empréstimo de Equipamentos (Outra Equipe)'),
      atalhos:
        perfilUsuario === 'Administrador'
          ? [
              { label: 'Aprovações', action: 'APROVACOES_PENDENTES' },
              { label: 'Check-out (QR)', action: 'CHECKOUT' },
              { label: 'Inventário', action: 'INVENTARIO' },
            ]
          : [
              { label: 'Novo Pedido', action: 'CATALOGO_SOLICITANTE' },
              { label: 'Meus Empréstimos', action: 'MEUS_EMPRESTIMOS' },
            ],
    },
    {
      id: 'laboratorios',
      titulo: 'Alocação de Laboratórios',
      subtitulo: 'Coordenação de Informática',
      descricao: 'Consulta de disponibilidade de salas, softwares instalados, agendamento de aulas práticas e eventos.',
      icone: '💻',
      tag: 'Novo',
      tagColor: COLORS.blueAccent,
      tagBg: COLORS.blueLight,
      destaque: true,
      acao: () => onNavigate('MODULO_LABORATORIOS'),
      atalhos:
        perfilUsuario === 'Administrador'
          ? [
              { label: 'Catálogo & Ficha', action: 'CATALOGO_LABS' },
              { label: 'Grade Semestral', action: 'GRADE_LABS' },
              { label: 'Abertura (QR)', action: 'CHECKIN_LAB_PORTA' },
              { label: 'Softwares', action: 'GESTAO_SOFTWARES' },
            ]
          : [
              { label: 'Consultar Salas', action: 'CATALOGO_LABS' },
              { label: 'Solicitar Lab', action: 'SOLICITAR_LAB' },
            ],
    },
    {
      id: 'auditorios',
      titulo: 'Auditórios e Salas Nobres',
      subtitulo: 'Departamento de Eventos & Extensão',
      descricao: 'Agendamento para palestras, formaturas, bancas examinadoras e reuniões institucionais.',
      icone: '🏛️',
      tag: 'Em Breve',
      tagColor: COLORS.warningYellow,
      tagBg: COLORS.warningLight,
      destaque: false,
      acao: () => Alert.alert('Em Breve', 'O agendamento de auditórios estará disponível nas próximas versões.'),
      atalhos: [],
    },
  ];

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.greenIF} />

      <View style={styles.hubHeader}>
        <View style={styles.hubHeaderContent}>
          <View style={{ flex: 1, paddingRight: 12 }}>
            <Text style={styles.greetingText}>Olá, {nomeUsuario} 👋</Text>
            <Text style={styles.campusText}>{campus}</Text>
            <View style={styles.badgePerfil}>
              <Text style={styles.badgePerfilText}>Perfil: {perfilUsuario}</Text>
            </View>
          </View>
          <TouchableOpacity
            style={styles.notificationBtn}
            onPress={() => Alert.alert('Notificações', 'Você não possui novas notificações.')}
          >
            <Text style={{ fontSize: 20 }}>🔔</Text>
            <View style={styles.notificationDot} />
          </TouchableOpacity>
        </View>
      </View>

      <TouchableOpacity style={styles.testBtn} onPress={onTogglePerfil} activeOpacity={0.8}>
        <Text style={styles.testBtnText}>
          🔄 Alternar visão para: {perfilUsuario === 'Solicitante' ? 'Administrador' : 'Solicitante'}
        </Text>
      </TouchableOpacity>

      <ScrollView contentContainerStyle={styles.hubScrollContent} showsVerticalScrollIndicator={false}>
        <View style={[styles.infoBanner, styles.shadow]}>
          <Text style={{ fontSize: 24, marginRight: 12 }}>🏛️</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.infoBannerTitle}>Portal de Serviços IFAM</Text>
            <Text style={styles.infoBannerSubtitle}>
              Selecione abaixo o módulo desejado para realizar suas solicitações e acompanhar seus agendamentos.
            </Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Módulos Institucionais</Text>

        {modulos.map((mod) => (
          <View key={mod.id} style={[styles.moduloCard, mod.destaque && styles.moduloCardDestaque, styles.shadow]}>
            <TouchableOpacity onPress={mod.acao} activeOpacity={0.7} style={styles.cardHeaderArea}>
              <View style={styles.iconAndTitleRow}>
                <View style={styles.cardIconWrapper}>
                  <Text style={{ fontSize: 24 }}>{mod.icone}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>{mod.titulo}</Text>
                  <Text style={styles.cardSubtitle}>{mod.subtitulo}</Text>
                </View>
              </View>
              <View style={[styles.tagBadge, { backgroundColor: mod.tagBg }]}>
                <Text style={[styles.tagBadgeText, { color: mod.tagColor }]}>{mod.tag}</Text>
              </View>
            </TouchableOpacity>

            <Text style={styles.cardDescription}>{mod.descricao}</Text>

            {mod.destaque ? (
              <View style={styles.cardActionsContainer}>
                <View style={styles.atalhosRow}>
                  {mod.atalhos.map((atalho, index) => (
                    <TouchableOpacity key={index} style={styles.atalhoChip} onPress={() => onNavigate(atalho.action)}>
                      <Text style={styles.atalhoChipText}>⚡ {atalho.label}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <TouchableOpacity style={styles.acessarModuloBtn} onPress={mod.acao} activeOpacity={0.8}>
                  <Text style={styles.acessarModuloBtnText}>Acessar Módulo ➔</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <Text style={styles.cardDisabledText}>Disponível nas próximas atualizações</Text>
            )}
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

// ========================================================
// TELA 2: CATÁLOGO DE LABORATÓRIOS (CONECTADO AO SUPABASE)
// ========================================================
function CatalogoLaboratoriosScreen({ onBackToMenu, perfilUsuario, onTogglePerfil }) {
  const [laboratorios, setLaboratorios] = useState(FALLBACK_LABORATORIOS);
  const [origemDados, setOrigemDados] = useState('carregando'); // 'carregando' | 'supabase' | 'local'
  const [buscaTexto, setBuscaTexto] = useState('');
  const [buscaDebounced, setBuscaDebounced] = useState('');
  const [filtroBloco, setFiltroBloco] = useState('Todos');
  const [filtroSO, setFiltroSO] = useState('Todos');
  const [filtroCapacidade, setFiltroCapacidade] = useState('Todas');
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [labSelecionado, setLabSelecionado] = useState(null);

  const blocos = ['Todos', 'Bloco A', 'Bloco B', 'Bloco C'];
  const sistemasOperacionais = ['Todos', 'Linux', 'Windows', 'Dual Boot'];
  const capacidades = ['Todas', '20+ máq', '30+ máq', '36+ máq'];

  const carregarDoBanco = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      const resultado = await buscarLaboratoriosSupabase();
      setLaboratorios(resultado.dados);
      setOrigemDados(resultado.origem);
    } catch (err) {
      console.warn('Fallback local acionado:', err?.message);
      setLaboratorios(FALLBACK_LABORATORIOS);
      setOrigemDados('local');
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    carregarDoBanco(false);
  }, [carregarDoBanco]);

  useEffect(() => {
    const timer = setTimeout(() => setBuscaDebounced(buscaTexto), 300);
    return () => clearTimeout(timer);
  }, [buscaTexto]);

  const laboratoriosFiltrados = useMemo(
    () => filtrarLaboratorios(laboratorios, { buscaTexto: buscaDebounced, filtroBloco, filtroSO, filtroCapacidade }),
    [laboratorios, buscaDebounced, filtroBloco, filtroSO, filtroCapacidade]
  );

  const onRefresh = useCallback(() => {
    carregarDoBanco(true);
  }, [carregarDoBanco]);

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

  const abrirFichaTecnica = useCallback((lab) => {
    setLabSelecionado(lab);
    setModalVisible(true);
  }, []);

  const fecharFichaTecnica = useCallback(() => {
    setModalVisible(false);
    setLabSelecionado(null);
  }, []);

  useEffect(() => {
    const onBackPress = () => {
      if (modalVisible) {
        fecharFichaTecnica();
        return true;
      }
      if (onBackToMenu) {
        onBackToMenu();
        return true;
      }
      return false;
    };
    const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => sub?.remove?.();
  }, [modalVisible, onBackToMenu, fecharFichaTecnica]);

  const handleSolicitarLab = useCallback(
    (lab) => {
      const prosseguir = () => {
        fecharFichaTecnica();
        Alert.alert(
          `Solicitação (${perfilUsuario})`,
          `Iniciando agendamento para o ${lab.nome_laboratorio}.\nCapacidade: ${lab.capacidade_computadores} computadores.`
        );
      };

      if (lab.status_laboratorio === 'Manutencao' || lab.status_laboratorio === 'Interditado') {
        const cfg = getStatusBadgeConfig(lab.status_laboratorio);
        Alert.alert(
          'Laboratório Temporariamente Indisponível',
          `O ${lab.nome_laboratorio} encontra-se como "${cfg.label}".\n\nDeseja continuar para solicitar uma data futura?`,
          [
            { text: 'Cancelar', style: 'cancel' },
            { text: 'Prosseguir', onPress: prosseguir },
          ]
        );
        return;
      }
      prosseguir();
    },
    [fecharFichaTecnica, getStatusBadgeConfig, perfilUsuario]
  );

  const temFiltroAtivo =
    filtroBloco !== 'Todos' || filtroSO !== 'Todos' || filtroCapacidade !== 'Todas' || buscaTexto.trim() !== '';

  const limparFiltros = useCallback(() => {
    setBuscaTexto('');
    setBuscaDebounced('');
    setFiltroBloco('Todos');
    setFiltroSO('Todos');
    setFiltroCapacidade('Todas');
  }, []);

  const renderItemLab = useCallback(
    ({ item }) => {
      const statusCfg = getStatusBadgeConfig(item.status_laboratorio);
      return (
        <View style={[styles.cardLab, styles.shadow]}>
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

          <Text style={styles.cardTitulo} numberOfLines={2}>{item.nome_laboratorio}</Text>
          <View style={styles.localRow}>
            <Text style={styles.localIcon}>📍</Text>
            <Text style={styles.localTexto} numberOfLines={1}>{item.bloco_predio}</Text>
          </View>

          <View style={styles.soContainer}>
            <Text style={styles.soLabel}>Sistema Operacional:</Text>
            <Text style={styles.soValor} numberOfLines={1}>{item.sistema_operacional}</Text>
          </View>

          <Text style={styles.softwareHeader}>Softwares Instalados:</Text>
          <View style={styles.chipsContainer}>
            {item.softwares && item.softwares.length > 0 ? (
              <>
                {item.softwares.slice(0, 4).map((soft, idx) => {
                  const nomeSoft = typeof soft === 'string' ? soft : soft?.nome || '';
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

          <View style={styles.cardFooter}>
            <TouchableOpacity style={styles.btnFicha} onPress={() => abrirFichaTecnica(item)} activeOpacity={0.8}>
              <Text style={styles.btnFichaText}>Ver Ficha Técnica Detalhada ➔</Text>
            </TouchableOpacity>
          </View>
        </View>
      );
    },
    [abrirFichaTecnica, getStatusBadgeConfig]
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.greenIF} />

      <View style={styles.header}>
        <View style={styles.headerNavRow}>
          <TouchableOpacity onPress={onBackToMenu} style={styles.backButton}>
            <Text style={styles.backButtonText}>◀ Menu Principal (Hub)</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={onTogglePerfil} style={styles.perfilPill}>
            <Text style={styles.perfilPillText}>👤 {perfilUsuario} 🔄</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.headerTitles}>
          <Text style={styles.tagModulo}>MÓDULO 2 • INFORMÁTICA</Text>
          <Text style={styles.headerMainTitle}>Catálogo de Laboratórios</Text>
          <Text style={styles.headerSubtitle}>Consulte capacidade, hardware e softwares para aulas práticas</Text>
        </View>
      </View>

      <View style={styles.searchFilterArea}>
        <View style={styles.searchBar}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={styles.searchInput}
            placeholder="Buscar por laboratório, bloco ou software..."
            placeholderTextColor={COLORS.neutralTexto}
            value={buscaTexto}
            onChangeText={setBuscaTexto}
            onSubmitEditing={Keyboard.dismiss}
            autoCapitalize="none"
            autoCorrect={false}
          />
          {buscaTexto !== buscaDebounced && (
            <ActivityIndicator size="small" color={COLORS.greenIF} style={{ marginRight: 6 }} />
          )}
          {buscaTexto.length > 0 && (
            <TouchableOpacity
              onPress={() => {
                setBuscaTexto('');
                setBuscaDebounced('');
              }}
              style={styles.clearBtn}
            >
              <Text style={styles.clearBtnText}>✕</Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.filtroLinha}>
          <Text style={styles.filtroRotulo}>Bloco:</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filtrosScroll}>
            {blocos.map((bloco) => (
              <TouchableOpacity
                key={bloco}
                style={[styles.filtroChip, filtroBloco === bloco && styles.filtroChipActive]}
                onPress={() => setFiltroBloco(bloco)}
              >
                <Text style={[styles.filtroChipText, filtroBloco === bloco && styles.filtroChipTextActive]}>{bloco}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        <View style={styles.filtroLinha}>
          <Text style={styles.filtroRotulo}>SO:</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filtrosScroll}>
            {sistemasOperacionais.map((so) => (
              <TouchableOpacity
                key={so}
                style={[styles.filtroChip, filtroSO === so && styles.filtroChipActiveSO]}
                onPress={() => setFiltroSO(so)}
              >
                <Text style={[styles.filtroChipText, filtroSO === so && styles.filtroChipTextActiveSO]}>{so}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        <View style={styles.filtroLinha}>
          <Text style={styles.filtroRotulo}>Vagas:</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filtrosScroll}>
            {capacidades.map((cap) => (
              <TouchableOpacity
                key={cap}
                style={[styles.filtroChip, filtroCapacidade === cap && styles.filtroChipActiveCap]}
                onPress={() => setFiltroCapacidade(cap)}
              >
                <Text style={[styles.filtroChipText, filtroCapacidade === cap && styles.filtroChipTextActiveCap]}>{cap}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </View>

      <View style={styles.listContainer}>
        <View style={styles.contadorRow}>
          <View style={styles.contadorInfo}>
            <Text style={styles.contadorTexto}>
              Exibindo <Text style={{ fontWeight: 'bold', color: COLORS.black }}>{laboratoriosFiltrados.length}</Text> de {laboratorios.length} laboratórios
            </Text>
            {origemDados === 'supabase' ? (
              <TouchableOpacity onPress={onRefresh} style={styles.badgeOnline}>
                <Text style={styles.badgeOnlineText}>🟢 Online (Supabase PostgreSQL) ↻</Text>
              </TouchableOpacity>
            ) : origemDados === 'carregando' ? (
              <View style={styles.badgeOrigem}>
                <Text style={styles.badgeOrigemText}>🔄 Sincronizando com banco...</Text>
              </View>
            ) : (
              <TouchableOpacity onPress={onRefresh} style={styles.badgeOrigem}>
                <Text style={styles.badgeOrigemText}>⚡ Offline (Base Local) ↻</Text>
              </TouchableOpacity>
            )}
          </View>
          {temFiltroAtivo && (
            <TouchableOpacity onPress={limparFiltros}>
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
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[COLORS.greenIF, COLORS.blueAccent]} tintColor={COLORS.greenIF} />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyIcon}>🔎</Text>
              <Text style={styles.emptyTitle}>Nenhum laboratório encontrado</Text>
              <Text style={styles.emptyDesc}>
                Nenhum laboratório atende aos critérios selecionados. Tente ajustar a busca ou limpar os filtros.
              </Text>
              <TouchableOpacity style={styles.btnLimparEmpty} onPress={limparFiltros}>
                <Text style={styles.btnLimparEmptyText}>Limpar Todos os Filtros</Text>
              </TouchableOpacity>
            </View>
          }
        />
      </View>

      <Modal animationType="slide" transparent={true} visible={modalVisible} onRequestClose={fecharFichaTecnica}>
        <View style={styles.modalOverlay}>
          <TouchableOpacity style={StyleSheet.absoluteFill} activeOpacity={1} onPress={fecharFichaTecnica} />
          <View style={styles.modalContainer}>
            {labSelecionado && (
              <>
                <View style={styles.modalHeader}>
                  <View style={{ flex: 1, paddingRight: 8 }}>
                    <Text style={styles.modalSubHeader}>FICHA TÉCNICA OFICIAL • MÓDULO 2</Text>
                    <Text style={styles.modalTitulo} numberOfLines={2}>{labSelecionado.nome_laboratorio}</Text>
                    <Text style={styles.modalLocal} numberOfLines={1}>📍 {labSelecionado.bloco_predio}</Text>
                  </View>
                  <TouchableOpacity onPress={fecharFichaTecnica} style={styles.modalCloseBtn}>
                    <Text style={styles.modalCloseText}>✕</Text>
                  </TouchableOpacity>
                </View>

                <ScrollView contentContainerStyle={styles.modalBody} showsVerticalScrollIndicator={false}>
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

                  <View style={styles.modalSecao}>
                    <Text style={styles.modalSecaoTitulo}>🖥️ Especificações de Hardware</Text>
                    <View style={styles.hardwareCard}>
                      <Text style={styles.hardwareTexto}>{labSelecionado.especificacao_hardware}</Text>
                    </View>
                  </View>

                  <View style={styles.modalSecao}>
                    <Text style={styles.modalSecaoTitulo}>
                      💾 Softwares Instalados ({labSelecionado.softwares ? labSelecionado.softwares.length : 0})
                    </Text>
                    {labSelecionado.softwares &&
                      labSelecionado.softwares.map((sw, index) => {
                        const swNome = typeof sw === 'string' ? sw : sw?.nome || '';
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
                      })}
                  </View>

                  <View style={styles.modalSecao}>
                    <Text style={styles.modalSecaoTitulo}>✨ Recursos Adicionais do Ambiente</Text>
                    <View style={styles.recursosWrap}>
                      {labSelecionado.recursos_sala &&
                        labSelecionado.recursos_sala.map((rec, index) => (
                          <View key={index} style={styles.recursoChip}>
                            <Text style={styles.recursoChipText}>✔ {rec}</Text>
                          </View>
                        ))}
                    </View>
                  </View>

                  <View style={styles.modalSecao}>
                    <Text style={styles.modalSecaoTitulo}>📲 Plaqueta de Porta (Check-in)</Text>
                    <TouchableOpacity
                      style={styles.qrInfoCard}
                      onPress={() =>
                        Alert.alert(
                          'Identificador da Porta',
                          `Código: ${labSelecionado.qr_code_porta_hash}\n\nUtilizado para check-in por QR Code na entrada da sala.`
                        )
                      }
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

                <View style={styles.modalFooter}>
                  <TouchableOpacity style={styles.btnSolicitarModal} onPress={() => handleSolicitarLab(labSelecionado)}>
                    <Text style={styles.btnSolicitarModalText}>📝 Solicitar Alocação Deste Lab</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.btnFecharModal} onPress={fecharFichaTecnica}>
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

export default function App() {
  const [telaAtiva, setTelaAtiva] = useState('LABORATORIOS');
  const [perfilUsuario, setPerfilUsuario] = useState('Solicitante');

  const togglePerfil = () => {
    setPerfilUsuario((prev) => (prev === 'Solicitante' ? 'Administrador' : 'Solicitante'));
  };

  const handleNavigate = (rota) => {
    if (rota === 'MODULO_LABORATORIOS' || rota === 'CATALOGO_LABS') {
      setTelaAtiva('LABORATORIOS');
    } else {
      Alert.alert(`Ação (${perfilUsuario})`, `Rota acionada: ${rota}\n(Funcionalidade de outra equipe integrada ao Hub)`);
    }
  };

  return telaAtiva === 'LABORATORIOS' ? (
    <CatalogoLaboratoriosScreen
      onBackToMenu={() => setTelaAtiva('HUB')}
      perfilUsuario={perfilUsuario}
      onTogglePerfil={togglePerfil}
    />
  ) : (
    <HubModulosScreen
      onNavigate={handleNavigate}
      perfilUsuario={perfilUsuario}
      onTogglePerfil={togglePerfil}
    />
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.neutralFundo },
  header: {
    backgroundColor: COLORS.greenIF,
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight ? StatusBar.currentHeight + 8 : 16) : 12,
    paddingBottom: 20,
    borderBottomLeftRadius: 18,
    borderBottomRightRadius: 18,
  },
  headerNavRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  backButton: { minHeight: 36, justifyContent: 'center', paddingVertical: 4 },
  backButtonText: { color: 'rgba(255, 255, 255, 0.95)', fontSize: 13, fontWeight: '600' },
  perfilPill: { backgroundColor: 'rgba(255, 255, 255, 0.22)', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 14 },
  perfilPillText: { color: COLORS.white, fontSize: 11, fontWeight: 'bold' },
  headerTitles: { marginTop: 2 },
  tagModulo: { color: COLORS.warningYellow, fontSize: 10, fontWeight: 'bold', letterSpacing: 0.8, marginBottom: 2 },
  headerMainTitle: { color: COLORS.white, fontSize: 22, fontWeight: 'bold' },
  headerSubtitle: { color: 'rgba(255, 255, 255, 0.85)', fontSize: 12, marginTop: 2, lineHeight: 16 },
  searchFilterArea: { backgroundColor: COLORS.white, paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: COLORS.neutralBorda },
  searchBar: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.neutralFundo, borderRadius: 8, paddingHorizontal: 12, height: 42, borderWidth: 1, borderColor: COLORS.neutralBorda, marginBottom: 8 },
  searchIcon: { fontSize: 16, marginRight: 8 },
  searchInput: { flex: 1, fontSize: 13, color: COLORS.black, height: '100%', paddingVertical: 0 },
  clearBtn: { padding: 4, minWidth: 32, minHeight: 32, alignItems: 'center', justifyContent: 'center' },
  clearBtnText: { fontSize: 14, color: COLORS.neutralTexto },
  filtroLinha: { flexDirection: 'row', alignItems: 'center', marginBottom: 5 },
  filtroRotulo: { fontSize: 11, fontWeight: 'bold', color: COLORS.neutralTexto, width: 46 },
  filtrosScroll: { paddingRight: 8 },
  filtroChip: { backgroundColor: COLORS.neutralFundo, paddingHorizontal: 12, paddingVertical: 6, minHeight: 32, justifyContent: 'center', alignItems: 'center', borderRadius: 16, marginRight: 6, borderWidth: 1, borderColor: COLORS.neutralBorda },
  filtroChipActive: { backgroundColor: COLORS.greenLight, borderColor: COLORS.greenIF },
  filtroChipText: { fontSize: 11, color: COLORS.neutralDark, fontWeight: '500' },
  filtroChipTextActive: { color: COLORS.greenIF, fontWeight: 'bold' },
  filtroChipActiveSO: { backgroundColor: COLORS.blueLight, borderColor: COLORS.blueAccent },
  filtroChipTextActiveSO: { color: COLORS.blueAccent, fontWeight: 'bold' },
  filtroChipActiveCap: { backgroundColor: '#FFF3E0', borderColor: '#FB8C00' },
  filtroChipTextActiveCap: { color: '#E65100', fontWeight: 'bold' },
  listContainer: { flex: 1, paddingHorizontal: 16 },
  contadorRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8 },
  contadorInfo: { flexDirection: 'column', alignItems: 'flex-start' },
  contadorTexto: { fontSize: 12, color: COLORS.neutralTexto },
  badgeOrigem: { backgroundColor: '#FFF3E0', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, marginTop: 3, borderWidth: 1, borderColor: '#FFE0B2' },
  badgeOrigemText: { fontSize: 10, color: '#E65100', fontWeight: 'bold' },
  badgeOnline: { backgroundColor: '#E8F5E9', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4, marginTop: 3, borderWidth: 1, borderColor: '#A5D6A7' },
  badgeOnlineText: { fontSize: 10, color: '#2F9E41', fontWeight: 'bold' },
  resetFiltrosText: { fontSize: 12, color: COLORS.blueAccent, fontWeight: 'bold' },
  flatListContent: { paddingBottom: 32 },
  cardLab: { backgroundColor: COLORS.white, borderRadius: 12, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: COLORS.neutralBorda },
  cardTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  badgeStatus: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  badgeStatusText: { fontSize: 10, fontWeight: 'bold' },
  badgeCapacidade: { backgroundColor: COLORS.neutralFundo, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  badgeCapacidadeText: { fontSize: 11, fontWeight: '600', color: COLORS.neutralDark },
  cardTitulo: { fontSize: 16, fontWeight: 'bold', color: COLORS.black, marginBottom: 4 },
  localRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  localIcon: { fontSize: 12, marginRight: 4 },
  localTexto: { fontSize: 12, color: COLORS.neutralTexto, flex: 1 },
  soContainer: { backgroundColor: COLORS.neutralFundo, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 5, marginBottom: 10 },
  soLabel: { fontSize: 10, color: COLORS.neutralTexto, fontWeight: 'bold' },
  soValor: { fontSize: 12, color: COLORS.black, fontWeight: '600' },
  softwareHeader: { fontSize: 11, fontWeight: 'bold', color: COLORS.neutralTexto, marginBottom: 6 },
  chipsContainer: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 10 },
  chipSoftware: { backgroundColor: COLORS.blueLight, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 12, marginRight: 6, marginBottom: 6 },
  chipSoftwareText: { fontSize: 10, color: COLORS.blueAccent, fontWeight: '600' },
  chipMais: { backgroundColor: COLORS.neutralFundo, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 12, marginBottom: 6 },
  chipMaisText: { fontSize: 10, color: COLORS.neutralTexto, fontWeight: '600' },
  semItemTexto: { fontSize: 11, color: COLORS.neutralTexto, fontStyle: 'italic' },
  cardFooter: { borderTopWidth: 1, borderTopColor: COLORS.neutralBorda, paddingTop: 10 },
  btnFicha: { backgroundColor: COLORS.blueLight, paddingVertical: 12, borderRadius: 8, alignItems: 'center', justifyContent: 'center', minHeight: 44 },
  btnFichaText: { color: COLORS.blueAccent, fontSize: 12, fontWeight: 'bold' },
  emptyContainer: { alignItems: 'center', justifyContent: 'center', paddingVertical: 36 },
  emptyIcon: { fontSize: 40, marginBottom: 8 },
  emptyTitle: { fontSize: 15, fontWeight: 'bold', color: COLORS.black, marginBottom: 4 },
  emptyDesc: { fontSize: 12, color: COLORS.neutralTexto, textAlign: 'center', paddingHorizontal: 24, lineHeight: 18, marginBottom: 14 },
  btnLimparEmpty: { backgroundColor: COLORS.greenIF, paddingHorizontal: 20, paddingVertical: 12, borderRadius: 8, minHeight: 44, justifyContent: 'center', alignItems: 'center' },
  btnLimparEmptyText: { color: COLORS.white, fontSize: 12, fontWeight: 'bold' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.55)', justifyContent: 'flex-end' },
  modalContainer: { backgroundColor: COLORS.white, borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: '88%', paddingBottom: Platform.OS === 'ios' ? 34 : 20 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingHorizontal: 20, paddingTop: 18, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: COLORS.neutralBorda },
  modalSubHeader: { fontSize: 10, fontWeight: 'bold', color: COLORS.blueAccent, letterSpacing: 1, marginBottom: 2 },
  modalTitulo: { fontSize: 18, fontWeight: 'bold', color: COLORS.black },
  modalLocal: { fontSize: 12, color: COLORS.neutralTexto, marginTop: 2 },
  modalCloseBtn: { backgroundColor: COLORS.neutralFundo, width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  modalCloseText: { fontSize: 16, color: COLORS.neutralDark, fontWeight: 'bold' },
  modalBody: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: 20 },
  modalStatusRow: { marginBottom: 14 },
  badgeStatusModal: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, alignSelf: 'flex-start' },
  badgeStatusTextModal: { fontSize: 12, fontWeight: 'bold' },
  modalRowInfo: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 },
  modalInfoBox: { width: '48%', backgroundColor: COLORS.neutralFundo, padding: 10, borderRadius: 8 },
  modalInfoLabel: { fontSize: 10, color: COLORS.neutralTexto, fontWeight: 'bold', marginBottom: 2 },
  modalInfoValor: { fontSize: 12, color: COLORS.black, fontWeight: 'bold' },
  modalSecao: { marginBottom: 16 },
  modalSecaoTitulo: { fontSize: 13, fontWeight: 'bold', color: COLORS.black, marginBottom: 8 },
  hardwareCard: { backgroundColor: '#FAFAFA', borderWidth: 1, borderColor: COLORS.neutralBorda, padding: 12, borderRadius: 8 },
  hardwareTexto: { fontSize: 12, color: COLORS.neutralDark, lineHeight: 18, fontWeight: '500' },
  softwareItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: COLORS.neutralFundo },
  softwareItemNome: { fontSize: 12, fontWeight: 'bold', color: COLORS.black },
  softwareItemCat: { fontSize: 10, color: COLORS.neutralTexto, marginTop: 1 },
  badgeVersao: { backgroundColor: COLORS.blueLight, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  badgeVersaoText: { fontSize: 10, color: COLORS.blueAccent, fontWeight: 'bold' },
  recursosWrap: { flexDirection: 'row', flexWrap: 'wrap' },
  recursoChip: { backgroundColor: COLORS.greenLight, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 6, marginRight: 6, marginBottom: 6 },
  recursoChipText: { fontSize: 11, color: COLORS.greenIF, fontWeight: '600' },
  qrInfoCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F9FBE7', borderWidth: 1, borderColor: '#E6EE9C', padding: 10, borderRadius: 8 },
  qrCodeIcon: { fontSize: 24 },
  qrTitle: { fontSize: 11, fontWeight: 'bold', color: '#33691E' },
  qrHash: { fontSize: 11, color: COLORS.neutralDark, marginTop: 2 },
  qrHint: { fontSize: 10, color: '#33691E', fontWeight: '600', marginLeft: 6 },
  modalFooter: { paddingHorizontal: 20, paddingTop: 10, borderTopWidth: 1, borderTopColor: COLORS.neutralBorda },
  btnSolicitarModal: { backgroundColor: COLORS.greenIF, paddingVertical: 14, borderRadius: 8, alignItems: 'center', justifyContent: 'center', minHeight: 48, marginBottom: 8 },
  btnSolicitarModalText: { color: COLORS.white, fontSize: 13, fontWeight: 'bold' },
  btnFecharModal: { backgroundColor: COLORS.neutralBorda, paddingVertical: 12, borderRadius: 8, alignItems: 'center', justifyContent: 'center', minHeight: 44 },
  btnFecharModalText: { color: COLORS.neutralDark, fontSize: 13, fontWeight: '600' },
  hubHeader: { backgroundColor: COLORS.greenIF, paddingHorizontal: 20, paddingTop: 16, paddingBottom: 28, borderBottomLeftRadius: 20, borderBottomRightRadius: 20 },
  hubHeaderContent: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  greetingText: { color: COLORS.white, fontSize: 22, fontWeight: 'bold', marginBottom: 2 },
  campusText: { color: 'rgba(255, 255, 255, 0.85)', fontSize: 13, marginBottom: 8 },
  badgePerfil: { backgroundColor: 'rgba(255, 255, 255, 0.25)', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 12, alignSelf: 'flex-start' },
  badgePerfilText: { color: COLORS.white, fontSize: 12, fontWeight: '600' },
  notificationBtn: { position: 'relative', padding: 10, backgroundColor: 'rgba(255, 255, 255, 0.2)', borderRadius: 22 },
  notificationDot: { position: 'absolute', top: 6, right: 8, width: 10, height: 10, borderRadius: 5, backgroundColor: COLORS.redAccent, borderWidth: 2, borderColor: COLORS.greenIF },
  testBtn: { backgroundColor: COLORS.warningYellow, marginHorizontal: 20, marginTop: -14, paddingVertical: 8, borderRadius: 8, alignItems: 'center', elevation: 3 },
  testBtnText: { color: COLORS.black, fontWeight: 'bold', fontSize: 12 },
  hubScrollContent: { paddingHorizontal: 16, paddingTop: 20, paddingBottom: 32 },
  infoBanner: { backgroundColor: COLORS.white, borderRadius: 12, padding: 14, flexDirection: 'row', alignItems: 'center', marginBottom: 20, borderLeftWidth: 4, borderLeftColor: COLORS.greenIF },
  infoBannerTitle: { fontSize: 14, fontWeight: 'bold', color: COLORS.black, marginBottom: 2 },
  infoBannerSubtitle: { fontSize: 12, color: COLORS.neutralTexto, lineHeight: 16 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: COLORS.black, marginBottom: 14 },
  moduloCard: { backgroundColor: COLORS.white, borderRadius: 14, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: COLORS.neutralBorda },
  moduloCardDestaque: { borderColor: '#C8E6C9' },
  cardHeaderArea: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 },
  iconAndTitleRow: { flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: 8 },
  cardIconWrapper: { width: 44, height: 44, borderRadius: 10, backgroundColor: COLORS.neutralFundo, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  cardTitle: { fontSize: 16, fontWeight: 'bold', color: COLORS.black },
  cardSubtitle: { fontSize: 12, color: COLORS.neutralTexto, marginTop: 1 },
  tagBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  tagBadgeText: { fontSize: 11, fontWeight: 'bold' },
  cardDescription: { fontSize: 13, color: COLORS.neutralDark, lineHeight: 18, marginBottom: 12 },
  cardActionsContainer: { marginTop: 2 },
  atalhosRow: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 12 },
  atalhoChip: { backgroundColor: COLORS.neutralFundo, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 16, marginRight: 8, marginBottom: 6, borderWidth: 1, borderColor: COLORS.neutralBorda },
  atalhoChipText: { fontSize: 11, fontWeight: '600', color: COLORS.neutralDark },
  acessarModuloBtn: { backgroundColor: COLORS.greenIF, paddingVertical: 10, borderRadius: 8, alignItems: 'center' },
  acessarModuloBtnText: { color: COLORS.white, fontSize: 13, fontWeight: 'bold' },
  cardDisabledText: { fontSize: 12, color: COLORS.neutralTexto, fontStyle: 'italic' },
  shadow: Platform.select({
    ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 4 },
    android: { elevation: 2 },
  }),
});

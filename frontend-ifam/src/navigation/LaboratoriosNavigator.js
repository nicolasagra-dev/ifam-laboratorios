/**
 * Navegador do Módulo 2 — Gestão e Alocação de Laboratórios (IFAM)
 * Equipe 12 — Responsabilidade: RF-LAB01 (Catálogo e Ficha Técnica)
 *
 * Este navegador gerencia o fluxo de telas do Módulo 2 e fornece os pontos
 * de integração com o Hub Geral (onBackToHub) e com outros módulos (onNavigate).
 */

import React, { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import CatalogoLaboratoriosScreen from '../modules/laboratorios/screens/CatalogoLaboratoriosScreen';

export const ROTAS_LABORATORIOS = {
  CATALOGO: 'CATALOGO_LABS',
  GRADE: 'GRADE_HORARIOS',
  SOLICITACAO: 'SOLICITAR_LAB',
  CHECKIN: 'CHECKIN_LAB',
  CHECKLIST: 'CHECKLIST_FECHAMENTO',
  DASHBOARD: 'DASHBOARD_LABS',
  SOFTWARES: 'GESTAO_SOFTWARES',
};

export default function LaboratoriosNavigator({ onBackToHub, onNavigate, initialRoute = ROTAS_LABORATORIOS.CATALOGO }) {
  const [rotaAtual, setRotaAtual] = useState(initialRoute);

  const handleNavegacaoInterna = (rota, params) => {
    // Se for uma rota deste próprio módulo:
    if (rota === ROTAS_LABORATORIOS.CATALOGO) {
      setRotaAtual(rota);
      return;
    }
    // Caso seja rota externa (ex: SOLICITAR_LAB ou rota de outro módulo), delega ao onNavigate global:
    if (onNavigate) {
      onNavigate(rota, params);
    }
  };

  const handleVoltar = () => {
    if (rotaAtual !== ROTAS_LABORATORIOS.CATALOGO) {
      setRotaAtual(ROTAS_LABORATORIOS.CATALOGO);
    } else if (onBackToHub) {
      onBackToHub();
    }
  };

  return (
    <View style={styles.container}>
      <CatalogoLaboratoriosScreen
        onBackToMenu={handleVoltar}
        onNavigate={handleNavegacaoInterna}
        onSolicitarAlocacao={(lab) => {
          if (onNavigate) {
            onNavigate(ROTAS_LABORATORIOS.SOLICITACAO, {
              labId: lab.id_laboratorio,
              labNome: lab.nome_laboratorio,
            });
          }
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});

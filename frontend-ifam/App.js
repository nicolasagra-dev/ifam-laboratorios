/**
 * Ponto de entrada do aplicativo Portal IFAM.
 * Branch: feature-RF-LAB01 (Catálogo e Ficha Técnica de Laboratórios)
 *
 * Fornece a integração entre o Hub Institucional (Menu Principal) e o Módulo de Laboratórios,
 * permitindo testar a transição de ida e volta sem alterar código de outros módulos.
 */

import React, { useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import HubModulosScreen from './src/modules/hub/screens/hub_modulos_screen';
import LaboratoriosNavigator from './src/navigation/LaboratoriosNavigator';

export default function App() {
  // Gerenciamento de navegação local para a feature de Laboratórios:
  const [telaAtiva, setTelaAtiva] = useState('HUB'); // 'HUB' | 'LABORATORIOS'

  const handleNavigate = (rota, params) => {
    if (rota === 'MODULO_LABORATORIOS' || rota === 'CATALOGO_LABS') {
      setTelaAtiva('LABORATORIOS');
    } else {
      console.log('Navegação para outra funcionalidade/módulo:', rota, params);
    }
  };

  return (
    <>
      <StatusBar style="dark" />
      {telaAtiva === 'LABORATORIOS' ? (
        <LaboratoriosNavigator
          onBackToHub={() => setTelaAtiva('HUB')}
          onNavigate={handleNavigate}
        />
      ) : (
        <HubModulosScreen
          onNavigate={handleNavigate}
          onLogout={() => setTelaAtiva('HUB')}
        />
      )}
    </>
  );
}

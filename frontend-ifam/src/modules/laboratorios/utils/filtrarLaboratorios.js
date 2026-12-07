/**
 * Lógica pura de filtragem do Catálogo de Laboratórios (RF-LAB01).
 * Usada pela tela e pelos testes — fonte única de verdade.
 *
 * Aceita tanto o formato do mock local (com `bloco`, `so_tipo` e softwares como objetos)
 * quanto o contrato da API (`bloco_predio`, `sistema_operacional` e softwares como strings).
 */

/** Remove acentos e normaliza caixa: "Computação" -> "computacao". */
export function normalizarTexto(valor) {
  return String(valor ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/** Deriva o tipo de SO ('Linux' | 'Windows' | 'Dual Boot' | 'Outro') quando a API não envia `so_tipo`. */
export function tipoSistemaOperacional(lab) {
  if (lab?.so_tipo) return lab.so_tipo;
  const so = normalizarTexto(lab?.sistema_operacional);
  const temLinux = /linux|ubuntu|debian|fedora|mint/.test(so);
  const temWindows = /windows/.test(so);
  if (so.includes('dual') || (temLinux && temWindows)) return 'Dual Boot';
  if (temLinux) return 'Linux';
  if (temWindows) return 'Windows';
  return 'Outro';
}

/** Deriva o bloco ("Bloco B") a partir de `bloco` ou do texto de `bloco_predio`. */
export function blocoDoLaboratorio(lab) {
  if (lab?.bloco) return lab.bloco;
  const achado = String(lab?.bloco_predio ?? '').match(/bloco\s+([a-z0-9]+)/i);
  return achado ? `Bloco ${achado[1].toUpperCase()}` : '';
}

/** Capacidade mínima associada a cada chip de filtro. */
export const CAPACIDADE_MINIMA = {
  Todas: 0,
  '20+ máq': 20,
  '30+ máq': 30,
  '36+ máq': 36,
};

function nomeDoSoftware(software) {
  return typeof software === 'string' ? software : software?.nome;
}

function categoriaDoSoftware(software) {
  return typeof software === 'object' && software ? software.categoria : '';
}

export function filtrarLaboratorios(
  lista,
  { buscaTexto = '', filtroBloco = 'Todos', filtroSO = 'Todos', filtroCapacidade = 'Todas' } = {}
) {
  const termo = normalizarTexto(buscaTexto);
  const capacidadeMinima = CAPACIDADE_MINIMA[filtroCapacidade] ?? 0;

  return (Array.isArray(lista) ? lista : []).filter((lab) => {
    const softwares = Array.isArray(lab?.softwares) ? lab.softwares : [];

    const passaBusca =
      termo === '' ||
      normalizarTexto(lab?.nome_laboratorio).includes(termo) ||
      normalizarTexto(lab?.bloco_predio).includes(termo) ||
      normalizarTexto(lab?.sistema_operacional).includes(termo) ||
      softwares.some(
        (s) =>
          normalizarTexto(nomeDoSoftware(s)).includes(termo) ||
          normalizarTexto(categoriaDoSoftware(s)).includes(termo)
      );

    const passaBloco = filtroBloco === 'Todos' || blocoDoLaboratorio(lab) === filtroBloco;
    const passaSO = filtroSO === 'Todos' || tipoSistemaOperacional(lab) === filtroSO;
    const passaCapacidade = (lab?.capacidade_computadores || 0) >= capacidadeMinima;

    return passaBusca && passaBloco && passaSO && passaCapacidade;
  });
}

export default filtrarLaboratorios;

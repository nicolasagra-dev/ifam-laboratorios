from uuid import uuid4

ID_LAB_01 = "3fa85f64-5717-4562-b3fc-2c963f66afa6"
ID_LAB_02 = "4fa85f64-5717-4562-b3fc-2c963f66afa7"
ID_INEXISTENTE = "00000000-0000-0000-0000-000000000000"


def test_listar_todos_laboratorios(client):
    """Testa listagem completa de laboratórios sem filtros."""
    response = client.get("/api/v1/laboratorios/salas/")
    assert response.status_code == 200
    labs = response.json()
    assert isinstance(labs, list)
    assert len(labs) >= 5
    # Verifica atributos obrigatórios do contrato RF-LAB01
    lab = labs[0]
    assert "id_laboratorio" in lab
    assert "nome_laboratorio" in lab
    assert "bloco_predio" in lab
    assert "capacidade_computadores" in lab
    assert "sistema_operacional" in lab
    assert "status_laboratorio" in lab
    assert "softwares" in lab


def test_filtrar_por_bloco(client):
    """Testa filtro por bloco (ex: Bloco B)."""
    response = client.get("/api/v1/laboratorios/salas/?bloco=Bloco B")
    assert response.status_code == 200
    labs = response.json()
    assert len(labs) > 0
    for lab in labs:
        assert "Bloco B" in lab["bloco_predio"]


def test_filtrar_por_sistema_operacional(client):
    """Testa filtro por SO (ex: Linux)."""
    response = client.get("/api/v1/laboratorios/salas/?so=Linux")
    assert response.status_code == 200
    labs = response.json()
    assert len(labs) > 0
    for lab in labs:
        assert "Linux" in lab["sistema_operacional"]


def test_filtrar_por_capacidade_minima(client):
    """Testa filtro por capacidade mínima de computadores."""
    response = client.get("/api/v1/laboratorios/salas/?capacidade_min=36")
    assert response.status_code == 200
    labs = response.json()
    assert len(labs) > 0
    for lab in labs:
        assert lab["capacidade_computadores"] >= 36


def test_busca_textual_laboratorio(client):
    """Testa busca textual por termo no nome ou bloco."""
    response = client.get("/api/v1/laboratorios/salas/?busca=redes")
    assert response.status_code == 200
    labs = response.json()
    assert len(labs) >= 1
    assert "Redes" in labs[0]["nome_laboratorio"]


def test_filtrar_por_software_instalado(client):
    """Testa busca por laboratórios que possuem determinado software."""
    response = client.get("/api/v1/laboratorios/salas/?software=docker")
    assert response.status_code == 200
    labs = response.json()
    assert len(labs) >= 1
    assert any("docker" in s.lower() for s in labs[0]["softwares"])


def test_obter_ficha_tecnica_sucesso(client, lab_criado):
    """Testa obtenção de ficha técnica com UUID dinâmico gerado pela fixture."""
    lab_id = str(lab_criado.id_laboratorio)
    response = client.get(f"/api/v1/laboratorios/salas/{lab_id}")
    assert response.status_code == 200
    detalhe = response.json()
    assert detalhe["id_laboratorio"] == lab_id
    assert "especificacao_hardware" in detalhe
    assert "qr_code_porta_hash" in detalhe
    assert "softwares" in detalhe
    assert isinstance(detalhe["softwares"], list)
    assert len(detalhe["softwares"]) > 0
    assert "recursos_sala" in detalhe


def test_obter_ficha_tecnica_nao_encontrado(client):
    """Testa 404 ao buscar laboratório com UUID inexistente."""
    response = client.get(f"/api/v1/laboratorios/salas/{ID_INEXISTENTE}")
    assert response.status_code == 404
    error = response.json()
    assert "detail" in error


def test_cadastrar_novo_laboratorio(client, admin_headers):
    """Testa criação de laboratório via POST protegido por RBAC."""
    payload = {
        "nome_laboratorio": "Laboratório 06 - Inteligência Artificial & Robótica",
        "bloco_predio": "Bloco D - 1º Andar (Sala 101)",
        "capacidade_computadores": 28,
        "sistema_operacional": "Linux Ubuntu 24.04 LTS",
        "especificacao_hardware": "AMD Ryzen 9 7900X, 64GB RAM DDR5, GPU RTX 4080 16GB",
        "status_laboratorio": "Disponivel",
        "qr_code_porta_hash": f"QR-LAB-06-TEST-{uuid4().hex[:6]}"
    }
    response = client.post("/api/v1/laboratorios/salas/", json=payload, headers=admin_headers)
    assert response.status_code == 201
    data = response.json()
    assert data["nome_laboratorio"] == payload["nome_laboratorio"]
    assert data["capacidade_computadores"] == 28


def test_cadastrar_laboratorio_invalido(client, admin_headers):
    """Testa validação Pydantic com campos obrigatórios ausentes (422)."""
    payload_incompleto = {
        "nome_laboratorio": "Lab Sem Capacidade Nem SO"
    }
    response = client.post("/api/v1/laboratorios/salas/", json=payload_incompleto, headers=admin_headers)
    assert response.status_code == 422


def test_atualizar_laboratorio(client, admin_headers, lab_criado):
    """Testa atualização de campos via PUT usando o lab_criado dinamicamente."""
    lab_id = str(lab_criado.id_laboratorio)
    payload_update = {
        "status_laboratorio": "Ocupado",
        "capacidade_computadores": 34
    }
    response = client.put(f"/api/v1/laboratorios/salas/{lab_id}", json=payload_update, headers=admin_headers)
    assert response.status_code == 200
    data = response.json()
    assert data["status_laboratorio"] == "Ocupado"
    assert data["capacidade_computadores"] == 34


def test_atualizar_laboratorio_inexistente(client, admin_headers):
    """Testa atualização de laboratório inexistente retornando 404."""
    payload_update = {"status_laboratorio": "Manutencao"}
    response = client.put(f"/api/v1/laboratorios/salas/{ID_INEXISTENTE}", json=payload_update, headers=admin_headers)
    assert response.status_code == 404
    assert "detail" in response.json()


# ==============================================================================
# 1.a. TESTES PARAMETRIZADOS: VALORES DE FRONTEIRA E CASOS EXTREMOS DE BUSCA
# ==============================================================================
import pytest

@pytest.mark.parametrize("capacidade_limite,qtd_esperada_min", [
    (19, 5),   # 19 máq: todos os 5 labs possuem >= 20 máq
    (20, 5),   # 20 máq: fronteira do Lab 05 (20, 24, 32, 36, 40)
    (29, 3),   # 29 máq: labs com 32, 36, 40
    (30, 3),   # 30 máq: fronteira exata (32, 36, 40)
    (35, 2),   # 35 máq: labs com 36 e 40
    (36, 2),   # 36 máq: fronteira do Lab 02 e Lab 04 (36 e 40)
    (41, 0),   # 41 máq: acima da capacidade máxima atual
])
def test_fronteira_capacidade_parametrizada(client, capacidade_limite, qtd_esperada_min):
    """Valida valores de fronteira da capacidade mínima de computadores."""
    response = client.get(f"/api/v1/laboratorios/salas/?capacidade_min={capacidade_limite}")
    assert response.status_code == 200
    labs = response.json()
    assert len(labs) == qtd_esperada_min


@pytest.mark.parametrize("termo_busca,deve_encontrar", [
    ("", True),                     # Busca vazia deve retornar todos os labs
    ("   ", True),                  # Espaços em branco devem ser normalizados
    ("ROBÓTICA", True),             # Caixa alta + acentuação
    ("robótica", True),             # Caixa baixa + acentuação
    ("robotica", True),             # Sem acento (insensível a acentuação e caixa)
    ("COMPUTAÇÃO GRÁFICA", True),   # Múltiplos acentos em caixa alta
    ("DOCKER", True),               # Software em caixa alta
    ("docker desktop", True),       # Software composto
    ("Linux Ubuntu", True),         # SO composto
    ("!@#$%^&*()", False),          # Caracteres especiais aleatórios não quebram (retorna 200 com lista vazia)
    ("'; DROP TABLE laboratorios;--", False), # Tentativa de SQL Injection não deve dar erro 500
])
def test_busca_parametrizada_acentos_caixa_e_especiais(client, termo_busca, deve_encontrar):
    """Testa busca com termos acentuados, caixa alta, caracteres especiais e sanitização."""
    response = client.get(f"/api/v1/laboratorios/salas/?busca={termo_busca}")
    assert response.status_code == 200
    labs = response.json()
    assert isinstance(labs, list)
    if deve_encontrar and termo_busca.strip():
        assert len(labs) >= 1
    elif not deve_encontrar:
        assert len(labs) == 0


def test_paginacao_e_ordenacao_salas(client):
    """Testa contratos de paginação e ordenação no endpoint /salas."""
    # Página 1 com tamanho 2 ordenada por capacidade decrescente
    res_p1 = client.get("/api/v1/laboratorios/salas/?page=1&page_size=2&ordenar_por=capacidade&ordem=desc")
    assert res_p1.status_code == 200
    labs_p1 = res_p1.json()
    assert len(labs_p1) == 2
    # Primeiro deve ser o Lab 04 com 40 máquinas
    assert labs_p1[0]["capacidade_computadores"] == 40
    assert labs_p1[1]["capacidade_computadores"] == 36

    # Página 2 deve trazer os próximos
    res_p2 = client.get("/api/v1/laboratorios/salas/?page=2&page_size=2&ordenar_por=capacidade&ordem=desc")
    assert res_p2.status_code == 200
    labs_p2 = res_p2.json()
    assert len(labs_p2) == 2
    assert labs_p2[0]["capacidade_computadores"] == 32



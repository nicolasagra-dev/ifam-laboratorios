import pytest
from uuid import uuid4
from jose import jwt
from app.core.config import settings
from app.core.security import (
    get_password_hash,
    verify_password,
    create_access_token
)


def test_password_hash_and_verification():
    """Testa se a senha em texto puro é criptografada e verificada com sucesso."""
    senha_original = "senhaIFAM2026@"
    hash_senha = get_password_hash(senha_original)
    
    assert hash_senha != senha_original
    assert verify_password(senha_original, hash_senha) is True
    assert verify_password("senhaErrada", hash_senha) is False


def test_jwt_access_token_generation():
    """Testa criação e decodificação do Token JWT."""
    user_id = "user-uuid-12345"
    token = create_access_token(subject=user_id)
    
    assert isinstance(token, str)
    assert len(token) > 20
    
    payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
    assert payload["sub"] == user_id
    assert "exp" in payload


# ==============================================================================
# 1.b. MATRIZ EXAUSTIVA DE RBAC: ADMIN, COORDENADOR, DOCENTE, DISCENTE E SEM TOKEN
# ==============================================================================

@pytest.mark.parametrize("role,header_fixture_name,metodo,status_esperado", [
    # --- GET: Catálogo público institucional (200 para todos, inclusive sem token) ---
    ("Admin", "admin_headers", "GET", 200),
    ("Coordenador", "coordenador_headers", "GET", 200),
    ("Docente", "docente_headers", "GET", 200),
    ("Discente", "discente_headers", "GET", 200),
    ("AnonimoSemToken", None, "GET", 200),

    # --- POST: Gestão de Laboratórios (Admin e Coordenador criam: 201; Docente/Discente: 403; Sem token: 401) ---
    ("Admin", "admin_headers", "POST", 201),
    ("Coordenador", "coordenador_headers", "POST", 201),
    ("Docente", "docente_headers", "POST", 403),
    ("Discente", "discente_headers", "POST", 403),
    ("AnonimoSemToken", None, "POST", 401),

    # --- PUT: Edição de Laboratórios (Admin e Coordenador editam: 200; Docente/Discente: 403; Sem token: 401) ---
    ("Admin", "admin_headers", "PUT", 200),
    ("Coordenador", "coordenador_headers", "PUT", 200),
    ("Docente", "docente_headers", "PUT", 403),
    ("Discente", "discente_headers", "PUT", 403),
    ("AnonimoSemToken", None, "PUT", 401),

    # --- DELETE: Exclusão/Interdição Patrimonial (Apenas Admin exclui: 204; Demais: 403; Sem token: 401) ---
    ("Admin", "admin_headers", "DELETE", 204),
    ("Coordenador", "coordenador_headers", "DELETE", 403),
    ("Docente", "docente_headers", "DELETE", 403),
    ("Discente", "discente_headers", "DELETE", 403),
    ("AnonimoSemToken", None, "DELETE", 401),
])
def test_matriz_rbac_completa(client, request, lab_criado, role, header_fixture_name, metodo, status_esperado):
    """
    Executa a matriz exaustiva de RBAC validando autorização por perfil,
    com confirmação de que Coordenador pode POST e PUT, e casos sem token retornam 401.
    """
    headers = request.getfixturevalue(header_fixture_name) if header_fixture_name else {}
    lab_id = str(lab_criado.id_laboratorio)
    rota_base = "/api/v1/laboratorios/salas/"
    rota_id = f"/api/v1/laboratorios/salas/{lab_id}"

    payload_post = {
        "nome_laboratorio": f"Lab {role} {uuid4().hex[:4]}",
        "bloco_predio": "Bloco B",
        "capacidade_computadores": 25,
        "sistema_operacional": "Linux",
        "especificacao_hardware": "Dell i7",
        "status_laboratorio": "Disponivel",
        "qr_code_porta_hash": f"QR-RBAC-{uuid4().hex[:8]}"
    }
    payload_put = {"status_laboratorio": "Disponivel"}

    if metodo == "GET":
        res = client.get(rota_base, headers=headers)
    elif metodo == "POST":
        res = client.post(rota_base, json=payload_post, headers=headers)
    elif metodo == "PUT":
        res = client.put(rota_id, json=payload_put, headers=headers)
    elif metodo == "DELETE":
        res = client.delete(rota_id, headers=headers)

    assert res.status_code == status_esperado, (
        f"Falha RBAC: Perfil='{role}', Método='{metodo}', "
        f"Esperado={status_esperado}, Recebido={res.status_code} ({res.text})"
    )


# ==============================================================================
# 1.d. TESTES DE SEGURANÇA DE JWT: EXPIRADO, ADULTERADO E SEM BEARER
# ==============================================================================

def test_jwt_expirado_rejeita_com_401(client, expired_token):
    """Garante que token expirado retorna 401 Unauthorized."""
    headers = {"Authorization": f"Bearer {expired_token}"}
    response = client.post("/api/v1/laboratorios/salas/", json={}, headers=headers)
    assert response.status_code == 401


def test_jwt_adulterado_rejeita_com_401(client, adulterated_token):
    """Garante que token com assinatura forjada é rejeitado com 401."""
    headers = {"Authorization": f"Bearer {adulterated_token}"}
    response = client.post("/api/v1/laboratorios/salas/", json={}, headers=headers)
    assert response.status_code == 401


def test_jwt_sem_prefixo_bearer_rejeita_com_401(client, admin_token):
    """Garante que token enviado sem prefixo 'Bearer' não é aceito (401)."""
    headers = {"Authorization": f"{admin_token}"}
    response = client.post("/api/v1/laboratorios/salas/", json={}, headers=headers)
    assert response.status_code == 401


# ==============================================================================
# 8.b. MOCK DO SSO: TOKEN COM CLAIMS DO CORE INJETADO POR FIXTURE
# ==============================================================================

def test_sso_core_claims_mock_integration(client, sso_mock_headers):
    """Simula a integração com o Core/SSO injetando claims institucionais do Coordenador."""
    payload = {
        "nome_laboratorio": "Lab SSO Institucional IFAM",
        "bloco_predio": "Bloco Reitoria",
        "capacidade_computadores": 30,
        "sistema_operacional": "Dual Boot",
        "especificacao_hardware": "Dell OptiPlex 7000",
        "status_laboratorio": "Disponivel",
        "qr_code_porta_hash": f"QR-SSO-{uuid4().hex[:6]}"
    }
    response = client.post("/api/v1/laboratorios/salas/", json=payload, headers=sso_mock_headers)
    assert response.status_code == 201
    data = response.json()
    assert data["nome_laboratorio"] == payload["nome_laboratorio"]

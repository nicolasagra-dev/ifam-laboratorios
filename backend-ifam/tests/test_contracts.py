import os
from uuid import UUID
import pytest
from app.main import app

CAMPOS_OBRIGATORIOS_LISTA = {
    "id_laboratorio",
    "nome_laboratorio",
    "bloco_predio",
    "capacidade_computadores",
    "sistema_operacional",
    "status_laboratorio",
    "softwares",
    "criado_em"
}

CAMPOS_OBRIGATORIOS_DETALHE = {
    "id_laboratorio",
    "nome_laboratorio",
    "bloco_predio",
    "capacidade_computadores",
    "sistema_operacional",
    "especificacao_hardware",
    "status_laboratorio",
    "qr_code_porta_hash",
    "softwares",
    "recursos_sala"
}

CAMPOS_OBRIGATORIOS_SOFTWARE = {
    "nome",
    "versao",
    "categoria",
    "licenca"
}


def test_contrato_congelado_lista_salas(client):
    """
    8.a. Teste de contrato que congela a estrutura JSON de /salas.
    Falha imediatamente se qualquer campo for removido, renomeado ou tiver tipo violado.
    """
    response = client.get("/api/v1/laboratorios/salas/")
    assert response.status_code == 200
    labs = response.json()
    assert len(labs) > 0

    for lab in labs:
        chaves_atuais = set(lab.keys())
        campos_faltantes = CAMPOS_OBRIGATORIOS_LISTA - chaves_atuais
        assert not campos_faltantes, f"QUEBRA DE CONTRATO em /salas: campos ausentes {campos_faltantes}"

        # Validação estrita de tipos
        assert isinstance(lab["id_laboratorio"], str)
        UUID(lab["id_laboratorio"])  # Deve ser UUID válido
        assert isinstance(lab["nome_laboratorio"], str)
        assert isinstance(lab["bloco_predio"], str)
        assert isinstance(lab["capacidade_computadores"], int)
        assert isinstance(lab["softwares"], list)


def test_contrato_congelado_ficha_tecnica_salas(client):
    """
    8.a. Teste de contrato que congela a estrutura JSON de /salas/{id}.
    Falha se os campos consumidos por outros módulos (como qr_code_porta_hash) forem alterados.
    """
    lab_id = "3fa85f64-5717-4562-b3fc-2c963f66afa6"
    response = client.get(f"/api/v1/laboratorios/salas/{lab_id}")
    assert response.status_code == 200
    detalhe = response.json()

    chaves_atuais = set(detalhe.keys())
    campos_faltantes = CAMPOS_OBRIGATORIOS_DETALHE - chaves_atuais
    assert not campos_faltantes, f"QUEBRA DE CONTRATO em /salas/{{id}}: campos ausentes {campos_faltantes}"

    # Validação do ponto de extensão para o RF-LAB06 (QR Code)
    assert "qr_code_porta_hash" in detalhe
    assert isinstance(detalhe["qr_code_porta_hash"], str)
    assert len(detalhe["qr_code_porta_hash"]) > 5

    # Validação dos softwares internos
    for sw in detalhe["softwares"]:
        chaves_sw = set(sw.keys())
        assert CAMPOS_OBRIGATORIOS_SOFTWARE.issubset(chaves_sw)


def test_modulo_sobe_isolado_com_env_example():
    """
    8.c. Garante que o módulo RF-LAB01 consegue inicializar isolado,
    sem nenhum outro módulo do IFAM, dependendo apenas do .env.example.
    """
    from app.core.config import Settings
    
    caminho_env_example = os.path.join(os.path.dirname(__file__), "..", ".env.example")
    assert os.path.exists(caminho_env_example), "Arquivo .env.example não foi encontrado!"

    # Instancia as settings sem depender de variáveis de sistema do host
    settings_standalone = Settings()
    assert settings_standalone.PROJECT_NAME == "Portal de Gestão e Serviços IFAM"
    assert settings_standalone.API_V1_STR == "/api/v1"

    # Confirma que o app FastAPI está com os routers de laboratórios registrados
    rotas = [route.path for route in app.routes]
    assert "/api/v1/laboratorios/salas/" in rotas
    assert "/api/v1/laboratorios/salas/{id_laboratorio}" in rotas

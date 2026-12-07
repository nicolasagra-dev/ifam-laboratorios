from uuid import uuid4
from datetime import datetime, timezone
import pytest
from pydantic import ValidationError

from app.schemas.laboratorios import (
    LaboratorioCreate,
    LaboratorioUpdate,
    LaboratorioListResponse,
    LaboratorioDetalheResponse,
    SoftwareInfoSchema
)


def test_schema_laboratorio_create_valido():
    """Valida criação bem-sucedida do schema LaboratorioCreate."""
    dados = {
        "nome_laboratorio": "Lab de Teste",
        "bloco_predio": "Bloco A",
        "capacidade_computadores": 30,
        "sistema_operacional": "Linux",
        "especificacao_hardware": "Core i7, 16GB RAM",
        "qr_code_porta_hash": "QR-TESTE-123"
    }
    lab = LaboratorioCreate(**dados)
    assert lab.nome_laboratorio == "Lab de Teste"
    assert lab.status_laboratorio == "Disponivel"  # Default


def test_schema_laboratorio_create_invalido():
    """Valida erro quando tipo de dados é incompatível."""
    dados_errados = {
        "nome_laboratorio": "Lab Sem Tipo Correto",
        "capacidade_computadores": "muitos_computadores"  # Deveria ser int
    }
    with pytest.raises(ValidationError):
        LaboratorioCreate(**dados_errados)


def test_schema_software_info():
    """Valida schema de software instalado."""
    sw = SoftwareInfoSchema(
        nome="Wireshark",
        versao="4.2.2",
        categoria="Redes"
    )
    assert sw.nome == "Wireshark"
    assert sw.licenca == "Open Source"  # Default


def test_schema_laboratorio_detalhe_default_recursos():
    """Valida lista padrão de recursos de sala quando omitida."""
    detalhe = LaboratorioDetalheResponse(
        id_laboratorio=uuid4(),
        nome_laboratorio="Lab 01",
        bloco_predio="Bloco B",
        capacidade_computadores=32,
        sistema_operacional="Dual Boot",
        especificacao_hardware="Core i5",
        status_laboratorio="Disponivel",
        qr_code_porta_hash="QR-123",
        softwares=[]
    )
    assert len(detalhe.recursos_sala) >= 3
    assert "Projetor HDMI" in detalhe.recursos_sala


# ==============================================================================
# 1.c. VALIDAÇÃO EXAUSTIVA PYDANTIC V2: CAMPOS AUSENTES, TIPOS E STRINGS GIGANTES
# ==============================================================================

@pytest.mark.parametrize("campo_ausente", [
    "nome_laboratorio",
    "bloco_predio",
    "capacidade_computadores",
    "sistema_operacional",
    "especificacao_hardware",
    "qr_code_porta_hash"
])
def test_pydantic_campos_obrigatorios_ausentes(campo_ausente):
    """Garante que a ausência de qualquer campo obrigatório levanta ValidationError."""
    dados_completos = {
        "nome_laboratorio": "Laboratório Válido",
        "bloco_predio": "Bloco B",
        "capacidade_computadores": 30,
        "sistema_operacional": "Linux",
        "especificacao_hardware": "Core i7, 32GB RAM",
        "qr_code_porta_hash": "QR-VALID-123"
    }
    del dados_completos[campo_ausente]
    with pytest.raises(ValidationError) as exc_info:
        LaboratorioCreate(**dados_completos)
    assert campo_ausente in str(exc_info.value)


@pytest.mark.parametrize("tipo_invalido", [
    "trinta_e_dois",
    {"capacidade": 30},
    [30],
    -5,   # Não pode ser negativo
    0     # Não pode ser zero (gt=0)
])
def test_pydantic_capacidade_tipo_invalido_ou_fronteira_negativa(tipo_invalido):
    """Garante que capacidade de computadores rejeita tipos não-inteiros e <= 0."""
    dados = {
        "nome_laboratorio": "Lab Teste",
        "bloco_predio": "Bloco B",
        "capacidade_computadores": tipo_invalido,
        "sistema_operacional": "Linux",
        "especificacao_hardware": "Hardware",
        "qr_code_porta_hash": "QR-123"
    }
    with pytest.raises(ValidationError):
        LaboratorioCreate(**dados)


def test_pydantic_string_gigante_rejeita():
    """Garante proteção contra DoS via strings gigantes (payload excessivo)."""
    string_gigante = "A" * 50000
    dados = {
        "nome_laboratorio": string_gigante,
        "bloco_predio": "Bloco B",
        "capacidade_computadores": 30,
        "sistema_operacional": "Linux",
        "especificacao_hardware": "Hardware",
        "qr_code_porta_hash": "QR-123"
    }
    with pytest.raises(ValidationError) as exc_info:
        LaboratorioCreate(**dados)
    assert "nome_laboratorio" in str(exc_info.value)


@pytest.mark.parametrize("status_invalido", [
    "Fechado",
    "Destruido",
    "Inexistente",
    "Ativo",
    "Em Uso"
])
def test_pydantic_enum_status_invalido_rejeita(status_invalido):
    """Garante que apenas os 4 status oficiais do IFAM são aceitos pelo enum/validator."""
    dados = {
        "nome_laboratorio": "Lab Status Invalido",
        "bloco_predio": "Bloco B",
        "capacidade_computadores": 30,
        "sistema_operacional": "Linux",
        "especificacao_hardware": "Hardware",
        "status_laboratorio": status_invalido,
        "qr_code_porta_hash": "QR-123"
    }
    with pytest.raises(ValidationError) as exc_info:
        LaboratorioCreate(**dados)
    assert "status_laboratorio" in str(exc_info.value)

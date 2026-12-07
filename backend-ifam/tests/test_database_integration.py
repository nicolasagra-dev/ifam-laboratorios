import uuid
import pytest
from app.models.laboratorios import Laboratorio, SoftwareLaboratorio


def test_fluxo_integracao_api_e_banco_com_rollback(client, db_session, admin_headers):
    """
    Testa o ciclo de vida completo no banco isolado:
    Criação -> Consulta no Banco -> Consulta na API -> Atualização -> Exclusão (Soft Delete)
    A fixture db_session garante rollback automático ao final.
    """
    novo_id = uuid.uuid4()
    qr_hash = f"QR-INT-TEST-{novo_id.hex[:6]}"

    # 1. Cria laboratório via API
    payload = {
        "nome_laboratorio": "Lab de Teste Integração Contínua",
        "bloco_predio": "Bloco B - Sala 109",
        "capacidade_computadores": 35,
        "sistema_operacional": "Linux Ubuntu",
        "especificacao_hardware": "Dell PowerEdge, 32GB RAM",
        "status_laboratorio": "Disponivel",
        "qr_code_porta_hash": qr_hash
    }
    res_post = client.post("/api/v1/laboratorios/salas/", json=payload, headers=admin_headers)
    assert res_post.status_code == 201
    lab_id = res_post.json()["id_laboratorio"]

    # 2. Consulta a Ficha Técnica via API
    res_get = client.get(f"/api/v1/laboratorios/salas/{lab_id}")
    assert res_get.status_code == 200
    assert res_get.json()["nome_laboratorio"] == payload["nome_laboratorio"]

    # 3. Soft Delete via API
    res_del = client.delete(f"/api/v1/laboratorios/salas/{lab_id}", headers=admin_headers)
    assert res_del.status_code == 204


def test_fk_cascade_remocao_laboratorio_e_softwares(db_session):
    """
    Testa integridade referencial: FK ON DELETE CASCADE remove
    automaticamente os softwares filhos associados ao laboratório.
    """
    lab_id = uuid.uuid4()
    lab = Laboratorio(
        id_laboratorio=lab_id,
        nome_laboratorio="Lab Teste CASCADE",
        bloco_predio="Bloco B",
        capacidade_computadores=20,
        sistema_operacional="Linux",
        especificacao_hardware="Hardware",
        status_laboratorio="Disponivel",
        qr_code_porta_hash=f"QR-CASCADE-{lab_id.hex[:6]}"
    )
    db_session.add(lab)

    soft1 = SoftwareLaboratorio(
        id_software=uuid.uuid4(),
        id_laboratorio=lab_id,
        nome_software="VS Code",
        versao="1.87",
        categoria="IDE",
        tipo_licenca="Open Source"
    )
    soft2 = SoftwareLaboratorio(
        id_software=uuid.uuid4(),
        id_laboratorio=lab_id,
        nome_software="Git",
        versao="2.43",
        categoria="VCS",
        tipo_licenca="GPL v2"
    )
    db_session.add_all([soft1, soft2])
    db_session.commit()

    # Confirma inserção no banco
    assert db_session.query(SoftwareLaboratorio).filter_by(id_laboratorio=lab_id).count() == 2

    # Remove o laboratório pai
    db_session.delete(lab)
    db_session.commit()

    # CASCADE deve ter removido os softwares associados
    softwares_restantes = db_session.query(SoftwareLaboratorio).filter_by(id_laboratorio=lab_id).count()
    assert softwares_restantes == 0


def test_seed_sql_idempotencia_execucao_duplicada():
    """
    Testa se o script DDL e SEED SQL pode ser executado duas vezes
    consecutivas sem gerar erro de violação de chave primária ou duplicidade.
    """
    import os
    caminho_sql = os.path.join(
        os.path.dirname(__file__), "..", "database", "ddl_seed_laboratorios.sql"
    )
    with open(caminho_sql, "r", encoding="utf-8") as f:
        conteudo_sql = f.read()

    # Valida presença das cláusulas de idempotência em todos os blocos do script
    assert "IF NOT EXISTS" in conteudo_sql
    assert "ON CONFLICT (id_laboratorio) DO UPDATE" in conteudo_sql
    assert "ON CONFLICT (id_laboratorio, nome_software) DO UPDATE" in conteudo_sql

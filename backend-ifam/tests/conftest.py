import os
import uuid
import pytest
from datetime import datetime, timedelta, timezone
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker

from app.main import app
from app.database import Base
from app.models.laboratorios import Laboratorio, SoftwareLaboratorio
from app.core.deps import get_db
from app.core.security import create_access_token

# Suporte dual: PostgreSQL (para CI / Testcontainers) ou SQLite com PRAGMA foreign_keys=ON
TEST_DB_URL = os.getenv("TEST_DATABASE_URL", "sqlite:///:memory:")

if TEST_DB_URL.startswith("sqlite"):
    test_engine = create_engine(TEST_DB_URL, connect_args={"check_same_thread": False})

    # Ativa integridade referencial estrita de FKs no SQLite
    @event.listens_for(test_engine, "connect")
    def set_sqlite_pragma(dbapi_connection, connection_record):
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()
else:
    test_engine = create_engine(TEST_DB_URL)

TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)


def carregar_seed_no_banco(session):
    """Carrega o seed oficial dos 5 laboratórios e seus softwares no banco de teste."""
    labs_iniciais = [
        Laboratorio(
            id_laboratorio=uuid.UUID("3fa85f64-5717-4562-b3fc-2c963f66afa6"),
            nome_laboratorio="Laboratório 01 - Redes e Infraestrutura",
            bloco_predio="Bloco B - 1º Andar (Sala 102)",
            capacidade_computadores=32,
            sistema_operacional="Dual Boot (Linux Ubuntu / Windows 11)",
            especificacao_hardware="Intel Core i5 12ª Ger, 16GB RAM, SSD 512GB NVMe",
            status_laboratorio="Disponivel",
            qr_code_porta_hash="QR-LAB-01-PORTA-B102",
        ),
        Laboratorio(
            id_laboratorio=uuid.UUID("4fa85f64-5717-4562-b3fc-2c963f66afa7"),
            nome_laboratorio="Laboratório 02 - Desenvolvimento de Software",
            bloco_predio="Bloco B - 1º Andar (Sala 104)",
            capacidade_computadores=36,
            sistema_operacional="Linux Ubuntu 22.04 LTS",
            especificacao_hardware="Intel Core i7 11ª Ger, 32GB RAM, SSD 1TB NVMe M.2",
            status_laboratorio="Disponivel",
            qr_code_porta_hash="QR-LAB-02-PORTA-B104",
        ),
        Laboratorio(
            id_laboratorio=uuid.UUID("5fa85f64-5717-4562-b3fc-2c963f66afa8"),
            nome_laboratorio="Laboratório 03 - Computação Gráfica & CAD",
            bloco_predio="Bloco A - Térreo (Sala 12)",
            capacidade_computadores=24,
            sistema_operacional="Windows 11 Pro 64-bit",
            especificacao_hardware="Intel Core i7 13ª Ger, 32GB RAM DDR5, SSD 1TB, GPU RTX 3060 12GB",
            status_laboratorio="Ocupado",
            qr_code_porta_hash="QR-LAB-03-PORTA-A012",
        ),
        Laboratorio(
            id_laboratorio=uuid.UUID("6fa85f64-5717-4562-b3fc-2c963f66afa9"),
            nome_laboratorio="Laboratório 04 - Informática Geral e Básica",
            bloco_predio="Bloco C - 2º Andar (Sala 201)",
            capacidade_computadores=40,
            sistema_operacional="Windows 11 Pro 64-bit",
            especificacao_hardware="Intel Core i3 10ª Ger, 8GB RAM, SSD 256GB SATA",
            status_laboratorio="Disponivel",
            qr_code_porta_hash="QR-LAB-04-PORTA-C201",
        ),
        Laboratorio(
            id_laboratorio=uuid.UUID("7fa85f64-5717-4562-b3fc-2c963f66afb0"),
            nome_laboratorio="Laboratório 05 - Hardware, Robótica e Maker",
            bloco_predio="Bloco A - Térreo (Sala 15)",
            capacidade_computadores=20,
            sistema_operacional="Dual Boot (Linux Ubuntu / Windows 11)",
            especificacao_hardware="Intel Core i5 10ª Ger, 16GB RAM, SSD 512GB SATA",
            status_laboratorio="Manutencao",
            qr_code_porta_hash="QR-LAB-05-PORTA-A015",
        ),
    ]
    session.add_all(labs_iniciais)

    softwares_iniciais = [
        SoftwareLaboratorio(
            id_software=uuid.uuid4(),
            id_laboratorio=uuid.UUID("3fa85f64-5717-4562-b3fc-2c963f66afa6"),
            nome_software="Wireshark",
            versao="4.2.2",
            categoria="Redes",
            tipo_licenca="Open Source"
        ),
        SoftwareLaboratorio(
            id_software=uuid.uuid4(),
            id_laboratorio=uuid.UUID("4fa85f64-5717-4562-b3fc-2c963f66afa7"),
            nome_software="Docker Desktop",
            versao="24.0.7",
            categoria="Containers",
            tipo_licenca="Open Source"
        )
    ]
    session.add_all(softwares_iniciais)
    session.commit()


@pytest.fixture(scope="session", autouse=True)
def setup_test_database():
    """Cria tabelas no banco de teste antes da execução."""
    Base.metadata.create_all(bind=test_engine)
    session = TestingSessionLocal()
    carregar_seed_no_banco(session)
    session.close()
    yield
    Base.metadata.drop_all(bind=test_engine)


@pytest.fixture(scope="function")
def db_session():
    """
    Sessão de banco isolada por transação com rollback garantido ao final do teste.
    """
    connection = test_engine.connect()
    transaction = connection.begin()
    session = TestingSessionLocal(bind=connection)

    yield session

    session.close()
    transaction.rollback()
    connection.close()


@pytest.fixture(scope="function")
def client(db_session):
    """Cliente HTTP com override da injeção get_db."""
    def override_get_db():
        try:
            yield db_session
        finally:
            pass

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


# ==============================================================================
# FIXTURE PARA SUBSTITUIR O UUID FIXO POR UM ID CRIADO NA HORA
# ==============================================================================
@pytest.fixture(scope="function")
def lab_criado(db_session):
    """
    Cria dinamicamente um laboratório com UUID aleatório no banco isolado,
    substituindo o acoplamento com UUIDs fixos nos testes.
    """
    novo_id = uuid.uuid4()
    lab = Laboratorio(
        id_laboratorio=novo_id,
        nome_laboratorio=f"Laboratório Dinâmico {novo_id.hex[:6]}",
        bloco_predio="Bloco B - Sala 102",
        capacidade_computadores=32,
        sistema_operacional="Linux Ubuntu",
        especificacao_hardware="Intel i7, 32GB RAM",
        status_laboratorio="Disponivel",
        qr_code_porta_hash=f"QR-DYN-{novo_id.hex[:8]}"
    )
    db_session.add(lab)
    soft = SoftwareLaboratorio(
        id_software=uuid.uuid4(),
        id_laboratorio=novo_id,
        nome_software="Wireshark",
        versao="4.2.2",
        categoria="Redes",
        tipo_licenca="Open Source"
    )
    db_session.add(soft)
    db_session.commit()
    db_session.refresh(lab)
    return lab


# ==============================================================================
# FIXTURES DE RBAC E TOKENS JWT ALINHADOS COM O CONTEXTO DO IFAM
# ==============================================================================
@pytest.fixture(scope="session")
def admin_token():
    return create_access_token(subject="admin-uuid", extra_claims={"perfil": "Administrador"})

@pytest.fixture(scope="session")
def admin_headers(admin_token):
    return {"Authorization": f"Bearer {admin_token}"}


@pytest.fixture(scope="session")
def coordenador_token():
    return create_access_token(subject="coord-uuid", extra_claims={"perfil": "Coordenador"})

@pytest.fixture(scope="session")
def coordenador_headers(coordenador_token):
    return {"Authorization": f"Bearer {coordenador_token}"}


@pytest.fixture(scope="session")
def docente_token():
    return create_access_token(subject="docente-uuid", extra_claims={"perfil": "Docente"})

@pytest.fixture(scope="session")
def docente_headers(docente_token):
    return {"Authorization": f"Bearer {docente_token}"}


@pytest.fixture(scope="session")
def discente_token():
    return create_access_token(subject="discente-uuid", extra_claims={"perfil": "Discente"})

@pytest.fixture(scope="session")
def discente_headers(discente_token):
    return {"Authorization": f"Bearer {discente_token}"}


@pytest.fixture(scope="session")
def expired_token():
    return create_access_token(subject="expired-uuid", expires_delta=timedelta(seconds=-3600), extra_claims={"perfil": "Docente"})

@pytest.fixture(scope="session")
def adulterated_token(admin_token):
    return admin_token[:-5] + "XXXXX"

@pytest.fixture(scope="session")
def sso_mock_headers():
    token = create_access_token(
        subject="sso-user-12345",
        extra_claims={
            "perfil": "Coordenador",
            "matricula_siape": "1982736",
            "nome_completo": "Professora Coordenadora SSO",
            "email": "coordenacao.dsi@ifam.edu.br"
        }
    )
    return {"Authorization": f"Bearer {token}"}

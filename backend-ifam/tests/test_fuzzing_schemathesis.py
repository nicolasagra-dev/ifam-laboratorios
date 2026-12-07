import pytest
from fastapi.testclient import TestClient
from app.main import app

def test_openapi_schema_valido(client):
    """Valida se o OpenAPI 3.0 institucional é gerado sem erros de esquema."""
    response = client.get("/api/v1/openapi.json")
    assert response.status_code == 200
    schema = response.json()
    assert "paths" in schema
    assert "/api/v1/laboratorios/salas/" in schema["paths"]
    assert "/api/v1/laboratorios/salas/{id_laboratorio}" in schema["paths"]


# Integração com Schemathesis para Property-Based Fuzzing
try:
    import schemathesis
    schema = schemathesis.from_asgi("/api/v1/openapi.json", app)

    @schema.parametrize()
    def test_schemathesis_fuzzing_sem_erros_500(case):
        """
        Executa fuzzing automatizado em todos os endpoints da API.
        Garante que entradas aleatórias, tipos inesperados e strings corrompidas
        NUNCA geram código 500 Internal Server Error (OWASP A05).
        """
        response = case.call_asgi()
        case.validate_response(response)
        assert response.status_code != 500
except ImportError:
    # Caso schemathesis não esteja instalado no ambiente local
    def test_fuzzing_fallback_parametrizado(client):
        """Fuzzing heurístico de parâmetros para proteção contra 500."""
        payloads_fuzz = [
            {"bloco": "A" * 1000},
            {"so": "%00%0a%0d"},
            {"capacidade_min": -999999999},
            {"busca": "'; EXEC xp_cmdshell('dir');--"},
            {"busca": "<script>alert('XSS')</script>"},
            {"software": "&& rm -rf /"}
        ]
        for param in payloads_fuzz:
            res = client.get("/api/v1/laboratorios/salas/", params=param)
            assert res.status_code in (200, 422), f"Erro 500 inesperado no fuzzing com {param}"

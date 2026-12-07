def test_health_check_endpoint(client):
    """Testa se o endpoint raiz de Health Check retorna 200 e informações do IFAM."""
    response = client.get("/")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "online"
    assert "IFAM" in data["instituicao"]
    assert "RF-LAB01" in data["modulo_entregue"]
    assert data["versao"] == "2.0.0"


def test_ping_endpoint(client):
    """Testa se o endpoint /ping responde pong com timestamp ISO."""
    response = client.get("/ping")
    assert response.status_code == 200
    data = response.json()
    assert data["ping"] == "pong"
    assert "timestamp" in data

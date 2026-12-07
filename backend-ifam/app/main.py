import time
import logging
from datetime import datetime, timezone
from fastapi import FastAPI, Request, status
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.routers.laboratorios.labs import router as laboratorios_router

# Configuração de Logging Estruturado Institucional
logging.basicConfig(
    level=logging.INFO,
    format='{"timestamp": "%(asctime)s", "level": "%(levelname)s", "module": "%(name)s", "message": "%(message)s"}'
)
logger = logging.getLogger("ifam.api")

app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="API RESTful Institucional do IFAM - Plataforma Multi-Módulos (FastAPI + SQLAlchemy + Pydantic v2)",
    openapi_url=f"{settings.API_V1_STR}/openapi.json",
    docs_url="/docs",
    redoc_url="/redoc"
)

# Middleware de Métricas e Logs Estruturados por Requisição
@app.middleware("http")
async def log_requests_middleware(request: Request, call_next):
    start_time = time.time()
    try:
        response = await call_next(request)
        process_time = round((time.time() - start_time) * 1000, 2)
        logger.info(
            f'{{"method": "{request.method}", "path": "{request.url.path}", "status_code": {response.status_code}, "latency_ms": {process_time}}}'
        )
        return response
    except Exception as exc:
        process_time = round((time.time() - start_time) * 1000, 2)
        logger.error(
            f'{{"method": "{request.method}", "path": "{request.url.path}", "error": "{str(exc)}", "latency_ms": {process_time}}}'
        )
        raise exc

# Tratamento Global de Exceções Não Capturadas (OWASP A05: Security Misconfiguration)
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.critical(f'{{"event": "unhandled_exception", "path": "{request.url.path}", "error": "{str(exc)}"}}')
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={
            "erro": "Erro interno no servidor do IFAM",
            "detalhe": "Uma falha inesperada ocorreu ao processar a solicitação.",
            "caminho": request.url.path,
            "timestamp": datetime.now(timezone.utc).isoformat()
        }
    )

# Configuração de CORS Restrito e Configurável
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.BACKEND_CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "Accept"],
)

# [INTEGRAÇÃO BACK-END] Registra as rotas de app/routers/laboratorios/labs.py sob o prefixo /api/v1/laboratorios
# Combinado com prefix="/salas" em labs.py, forma /api/v1/laboratorios/salas/ chamado por laboratoriosService.js
app.include_router(
    laboratorios_router,
    prefix=f"{settings.API_V1_STR}/laboratorios"
)


# ========================================================
# --- ENDPOINTS GLOBAIS DE HEALTH CHECK (SEÇÃO 1.1 e 1.2) ---
# ========================================================
@app.get("/", tags=["Health Check"])
def health_check():
    return {
        "status": "online",
        "versao": settings.VERSION,
        "instituicao": "IFAM - Instituto Federal do Amazonas",
        "documentacao": "/docs",
        "modulo_entregue": "Módulo 2: Laboratórios (RF-LAB01 - Equipe 12)"
    }


@app.get("/ping", tags=["Health Check"])
def ping():
    return {
        "ping": "pong",
        "timestamp": datetime.now(timezone.utc).isoformat()
    }

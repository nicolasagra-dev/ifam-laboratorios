from typing import Generator, Optional
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jose import jwt, JWTError
from pydantic import ValidationError
from sqlalchemy.orm import Session

from app.core.config import settings
from app.database import SessionLocal

# ==============================================================================
# CAMADA DE ISOLAMENTO DE AUTENTICAÇÃO E RBAC (CORE / SSO GATEWAY)
# ==============================================================================
# NOTA PARA A EQUIPE DO CORE / SSO INSTITUCIONAL:
# Este arquivo é o ÚNICO ponto de acoplamento com autenticação no Módulo RF-LAB01.
# Para integrar com o SSO institucional (Keycloak, OAuth2, OpenID Connect ou Gov.br),
# basta alterar a lógica interna de validação dentro de `get_current_user`.
#
# CLAIMS OBRIGATÓRIAS / ESPERADAS:
# - sub (ou id_usuario): UUID ou string com identificador único do usuário no IFAM.
# - perfil: Role RBAC do usuário ('Administrador', 'Coordenador', 'Docente', 'Discente').
# - nome_completo: (opcional) Nome para auditoria e logs estruturados.
# - email: (opcional) E-mail institucional (@ifam.edu.br).
# ==============================================================================

reusable_oauth2 = OAuth2PasswordBearer(
    tokenUrl=f"{settings.API_V1_STR}/auth/login",
    auto_error=False
)


def get_db() -> Generator:
    """Injeção de dependência para a sessão de banco de dados."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def get_current_user_optional(token: Optional[str] = Depends(reusable_oauth2)) -> Optional[dict]:
    """Resolução opcional de usuário para endpoints públicos de consulta."""
    if not token:
        return None
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        token_data = payload.get("sub")
        if token_data is None:
            return None
        return {
            "id_usuario": token_data,
            "perfil": payload.get("perfil", "Discente"),
            "nome_completo": payload.get("nome_completo", "Usuário IFAM"),
            "email": payload.get("email", "usuario@ifam.edu.br")
        }
    except (JWTError, ValidationError):
        return None


def get_current_user(token: Optional[str] = Depends(reusable_oauth2)) -> dict:
    """
    Ponto Único de Resolução de Usuário Autenticado Obrigatório.
    Exige Bearer Token JWT válido; retorna 401 Unauthorized se ausente ou inválido.
    """
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Não autenticado. Bearer token obrigatório."
        )

    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        token_data = payload.get("sub")
        if token_data is None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Credenciais inválidas. Token sem identificador 'sub'."
            )
        return {
            "id_usuario": token_data,
            "perfil": payload.get("perfil", "Discente"),
            "nome_completo": payload.get("nome_completo", "Usuário IFAM"),
            "email": payload.get("email", "usuario@ifam.edu.br")
        }
    except (JWTError, ValidationError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Não foi possível validar as credenciais. Token inválido ou expirado."
        )


def get_gestor_user(current_user: dict = Depends(get_current_user)) -> dict:
    """
    Validação de perfis de Gestão com permissão de criação e edição (POST / PUT):
    Permitido para: Administrador e Coordenador (RN02).
    Bloqueado para: Docente e Discente (403 Forbidden).
    """
    if current_user.get("perfil") not in ("Administrador", "Coordenador"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Acesso negado. Esta operação exige perfil Administrador ou Coordenador."
        )
    return current_user


def get_admin_user(current_user: dict = Depends(get_current_user)) -> dict:
    """
    Validação de perfil estrito de Administrador (DELETE - Exclusão/Interdição Patrimonial).
    Permitido para: Administrador.
    Bloqueado para: Coordenador, Docente e Discente (403 Forbidden).
    """
    if current_user.get("perfil") != "Administrador":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Acesso negado. Esta operação exige privilégios de Administrador."
        )
    return current_user

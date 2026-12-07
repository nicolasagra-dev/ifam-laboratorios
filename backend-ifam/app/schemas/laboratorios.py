from uuid import UUID
from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, ConfigDict, Field, field_validator


class SoftwareInfoSchema(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    nome: str = Field(..., max_length=150)
    versao: str = Field(..., max_length=50)
    categoria: str = Field(..., max_length=100)
    licenca: Optional[str] = Field("Open Source", max_length=100)


class LaboratorioListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id_laboratorio: UUID
    nome_laboratorio: str
    bloco_predio: str
    capacidade_computadores: int
    sistema_operacional: str
    status_laboratorio: str
    softwares: List[str]
    criado_em: datetime


class LaboratorioDetalheResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id_laboratorio: UUID
    nome_laboratorio: str
    bloco_predio: str
    capacidade_computadores: int
    sistema_operacional: str
    especificacao_hardware: str
    status_laboratorio: str
    qr_code_porta_hash: str
    softwares: List[SoftwareInfoSchema]
    recursos_sala: List[str] = Field(
        default_factory=lambda: [
            "Projetor HDMI",
            "Quadro Branco Panorâmico",
            "Ar-condicionado",
            "Cabeamento de Rede Estruturado"
        ]
    )


class LaboratorioCreate(BaseModel):
    nome_laboratorio: str = Field(..., min_length=3, max_length=150)
    bloco_predio: str = Field(..., min_length=2, max_length=150)
    capacidade_computadores: int = Field(..., gt=0, le=500)
    sistema_operacional: str = Field(..., min_length=2, max_length=100)
    especificacao_hardware: str = Field(..., min_length=5, max_length=2000)
    status_laboratorio: Optional[str] = "Disponivel"
    qr_code_porta_hash: str = Field(..., min_length=5, max_length=255)

    @field_validator("status_laboratorio")
    @classmethod
    def validar_status(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and v not in ("Disponivel", "Ocupado", "Manutencao", "Interditado"):
            raise ValueError("status_laboratorio deve ser 'Disponivel', 'Ocupado', 'Manutencao' ou 'Interditado'")
        return v


class LaboratorioUpdate(BaseModel):
    nome_laboratorio: Optional[str] = Field(None, min_length=3, max_length=150)
    bloco_predio: Optional[str] = Field(None, min_length=2, max_length=150)
    capacidade_computadores: Optional[int] = Field(None, gt=0, le=500)
    sistema_operacional: Optional[str] = Field(None, min_length=2, max_length=100)
    especificacao_hardware: Optional[str] = Field(None, min_length=5, max_length=2000)
    status_laboratorio: Optional[str] = None
    qr_code_porta_hash: Optional[str] = Field(None, min_length=5, max_length=255)

    @field_validator("status_laboratorio")
    @classmethod
    def validar_status(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and v not in ("Disponivel", "Ocupado", "Manutencao", "Interditado"):
            raise ValueError("status_laboratorio deve ser 'Disponivel', 'Ocupado', 'Manutencao' ou 'Interditado'")
        return v



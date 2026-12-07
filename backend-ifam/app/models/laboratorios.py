import uuid
from datetime import datetime
from sqlalchemy import Column, String, Integer, Text, DateTime, ForeignKey, Enum, Index, CheckConstraint
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship

from app.database import Base

StatusLaboratorioEnum = ('Disponivel', 'Ocupado', 'Manutencao', 'Interditado')


class Laboratorio(Base):
    __tablename__ = "laboratorios"
    __table_args__ = (
        CheckConstraint('capacidade_computadores > 0', name='check_capacidade_positiva'),
        Index('idx_labs_bloco_so_cap', 'bloco_predio', 'sistema_operacional', 'capacidade_computadores'),
        Index('idx_labs_deletado_em', 'deletado_em'),
    )

    id_laboratorio = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    nome_laboratorio = Column(String(150), nullable=False)
    bloco_predio = Column(String(150), nullable=False)
    capacidade_computadores = Column(Integer, nullable=False)
    sistema_operacional = Column(String(100), nullable=False)
    especificacao_hardware = Column(Text, nullable=False)
    status_laboratorio = Column(
        Enum(*StatusLaboratorioEnum, name="status_laboratorio"),
        default="Disponivel",
        nullable=False
    )
    qr_code_porta_hash = Column(String(255), unique=True, nullable=False)
    criado_em = Column(DateTime(timezone=True), default=datetime.utcnow, nullable=False)
    atualizado_em = Column(DateTime(timezone=True), default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
    deletado_em = Column(DateTime(timezone=True), nullable=True, default=None)
    criado_por = Column(String(100), default="sistema_ifam", nullable=False)
    atualizado_por = Column(String(100), default="sistema_ifam", nullable=False)

    softwares = relationship("SoftwareLaboratorio", back_populates="laboratorio", cascade="all, delete-orphan")


class SoftwareLaboratorio(Base):
    __tablename__ = "softwares_laboratorio"

    id_software = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    id_laboratorio = Column(UUID(as_uuid=True), ForeignKey("laboratorios.id_laboratorio", ondelete="CASCADE"), nullable=False)
    nome_software = Column(String(150), nullable=False)
    versao = Column(String(50), nullable=False)
    categoria = Column(String(100), nullable=False)
    tipo_licenca = Column(String(100), default="Open Source", nullable=False)
    criado_em = Column(DateTime(timezone=True), default=datetime.utcnow, nullable=False)

    laboratorio = relationship("Laboratorio", back_populates="softwares")

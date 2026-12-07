from uuid import UUID
from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session, selectinload

from app.schemas.laboratorios import (
    LaboratorioListResponse,
    LaboratorioDetalheResponse,
    SoftwareInfoSchema,
    LaboratorioCreate,
    LaboratorioUpdate,
)
from app.models.laboratorios import Laboratorio, SoftwareLaboratorio
from app.core.deps import get_db, get_current_user_optional, get_gestor_user, get_admin_user

router = APIRouter(
    prefix="/salas",
    tags=["Módulo 2: Laboratórios - Catálogo & Ficha Técnica (Equipe 12)"]
)

# Dados simulados para desenvolvimento rápido ou teste sem banco conectado
MOCK_LABS_LISTA = [
    LaboratorioListResponse(
        id_laboratorio=UUID("3fa85f64-5717-4562-b3fc-2c963f66afa6"),
        nome_laboratorio="Laboratório 01 - Redes e Infraestrutura",
        bloco_predio="Bloco B - 1º Andar (Sala 102)",
        capacidade_computadores=32,
        sistema_operacional="Dual Boot (Linux Ubuntu / Windows 11)",
        status_laboratorio="Disponivel",
        softwares=["Cisco Packet Tracer", "Wireshark", "VS Code", "VirtualBox", "GNS3"],
        criado_em=datetime(2026, 8, 1, 9, 0, 0, tzinfo=timezone.utc)
    ),
    LaboratorioListResponse(
        id_laboratorio=UUID("4fa85f64-5717-4562-b3fc-2c963f66afa7"),
        nome_laboratorio="Laboratório 02 - Desenvolvimento de Software",
        bloco_predio="Bloco B - 1º Andar (Sala 104)",
        capacidade_computadores=36,
        sistema_operacional="Linux Ubuntu 22.04 LTS",
        status_laboratorio="Disponivel",
        softwares=["VS Code", "Docker Desktop", "Node.js", "Python", "PostgreSQL", "Git"],
        criado_em=datetime(2026, 8, 1, 9, 15, 0, tzinfo=timezone.utc)
    ),
    LaboratorioListResponse(
        id_laboratorio=UUID("5fa85f64-5717-4562-b3fc-2c963f66afa8"),
        nome_laboratorio="Laboratório 03 - Computação Gráfica & CAD",
        bloco_predio="Bloco A - Térreo (Sala 12)",
        capacidade_computadores=24,
        sistema_operacional="Windows 11 Pro 64-bit",
        status_laboratorio="Ocupado",
        softwares=["AutoCAD 2024", "Blender 3D", "Adobe Creative Cloud", "Unity 3D", "Figma"],
        criado_em=datetime(2026, 8, 1, 9, 30, 0, tzinfo=timezone.utc)
    ),
    LaboratorioListResponse(
        id_laboratorio=UUID("6fa85f64-5717-4562-b3fc-2c963f66afa9"),
        nome_laboratorio="Laboratório 04 - Informática Geral e Básica",
        bloco_predio="Bloco C - 2º Andar (Sala 201)",
        capacidade_computadores=40,
        sistema_operacional="Windows 11 Pro 64-bit",
        status_laboratorio="Disponivel",
        softwares=["LibreOffice Suite", "Google Chrome", "VS Code", "Adobe Acrobat Reader"],
        criado_em=datetime(2026, 8, 1, 9, 45, 0, tzinfo=timezone.utc)
    ),
    LaboratorioListResponse(
        id_laboratorio=UUID("7fa85f64-5717-4562-b3fc-2c963f66afb0"),
        nome_laboratorio="Laboratório 05 - Hardware, Robótica e Maker",
        bloco_predio="Bloco A - Térreo (Sala 15)",
        capacidade_computadores=20,
        sistema_operacional="Dual Boot (Linux Ubuntu / Windows 11)",
        status_laboratorio="Manutencao",
        softwares=["Arduino IDE", "Fritzing", "Thonny Python IDE", "UltiMaker Cura"],
        criado_em=datetime(2026, 8, 1, 10, 0, 0, tzinfo=timezone.utc)
    ),
]

MOCK_LABS_DETALHADOS = {
    UUID("3fa85f64-5717-4562-b3fc-2c963f66afa6"): LaboratorioDetalheResponse(
        id_laboratorio=UUID("3fa85f64-5717-4562-b3fc-2c963f66afa6"),
        nome_laboratorio="Laboratório 01 - Redes e Infraestrutura",
        bloco_predio="Bloco B - 1º Andar (Sala 102)",
        capacidade_computadores=32,
        sistema_operacional="Dual Boot (Linux Ubuntu / Windows 11)",
        especificacao_hardware="Intel Core i5 12ª Ger, 16GB RAM, SSD 512GB NVMe",
        status_laboratorio="Disponivel",
        qr_code_porta_hash="QR-LAB-01-PORTA-B102",
        softwares=[
            SoftwareInfoSchema(nome="Cisco Packet Tracer", versao="8.2.1", categoria="Redes", licenca="Educacional"),
            SoftwareInfoSchema(nome="Wireshark", versao="4.2.2", categoria="Redes", licenca="Open Source"),
            SoftwareInfoSchema(nome="Visual Studio Code", versao="1.87.0", categoria="Desenvolvimento", licenca="Open Source"),
            SoftwareInfoSchema(nome="VirtualBox", versao="7.0.14", categoria="Virtualização", licenca="GPL v2"),
            SoftwareInfoSchema(nome="GNS3", versao="2.2.44", categoria="Redes", licenca="Open Source"),
        ],
        recursos_sala=["Projetor Epson HDMI 3500lm", "Quadro Branco Panorâmico", "2x Ar-condicionado 24.000 BTUs", "Rack com Patch Panel Didático"]
    ),
    UUID("4fa85f64-5717-4562-b3fc-2c963f66afa7"): LaboratorioDetalheResponse(
        id_laboratorio=UUID("4fa85f64-5717-4562-b3fc-2c963f66afa7"),
        nome_laboratorio="Laboratório 02 - Desenvolvimento de Software",
        bloco_predio="Bloco B - 1º Andar (Sala 104)",
        capacidade_computadores=36,
        sistema_operacional="Linux Ubuntu 22.04 LTS",
        especificacao_hardware="Intel Core i7 11ª Ger, 32GB RAM, SSD 1TB NVMe M.2",
        status_laboratorio="Disponivel",
        qr_code_porta_hash="QR-LAB-02-PORTA-B104",
        softwares=[
            SoftwareInfoSchema(nome="Visual Studio Code", versao="1.87.0", categoria="Desenvolvimento", licenca="Open Source"),
            SoftwareInfoSchema(nome="Docker Desktop", versao="24.0.7", categoria="DevOps", licenca="Open Source"),
            SoftwareInfoSchema(nome="Node.js & npm", versao="20.11.0 LTS", categoria="Desenvolvimento", licenca="MIT"),
            SoftwareInfoSchema(nome="PostgreSQL & pgAdmin", versao="16.1", categoria="Banco de Dados", licenca="PostgreSQL"),
        ],
        recursos_sala=["Projetor Laser Interativo", "Quadro Branco", "2x Ar-condicionado 30.000 BTUs", "Bancadas Ergonômicas"]
    ),
    UUID("5fa85f64-5717-4562-b3fc-2c963f66afa8"): LaboratorioDetalheResponse(
        id_laboratorio=UUID("5fa85f64-5717-4562-b3fc-2c963f66afa8"),
        nome_laboratorio="Laboratório 03 - Computação Gráfica & CAD",
        bloco_predio="Bloco A - Térreo (Sala 12)",
        capacidade_computadores=24,
        sistema_operacional="Windows 11 Pro 64-bit",
        especificacao_hardware="Intel Core i7 13ª Ger, 32GB RAM DDR5, SSD 1TB, GPU RTX 3060 12GB",
        status_laboratorio="Ocupado",
        qr_code_porta_hash="QR-LAB-03-PORTA-A012",
        softwares=[
            SoftwareInfoSchema(nome="AutoCAD 2024", versao="2024.1", categoria="Design", licenca="Educacional Autodesk"),
            SoftwareInfoSchema(nome="Blender 3D", versao="4.0.2", categoria="Modelagem 3D", licenca="GPL v3"),
            SoftwareInfoSchema(nome="Adobe Creative Cloud", versao="2024", categoria="Design Gráfico", licenca="Comercial"),
        ],
        recursos_sala=["Monitores 27 IPS 144Hz", "Mesa Digitalizadora Wacom", "Projetor 4K Ultra HD", "2x Ar-condicionado 24.000 BTUs"]
    ),
    UUID("6fa85f64-5717-4562-b3fc-2c963f66afa9"): LaboratorioDetalheResponse(
        id_laboratorio=UUID("6fa85f64-5717-4562-b3fc-2c963f66afa9"),
        nome_laboratorio="Laboratório 04 - Informática Geral e Básica",
        bloco_predio="Bloco C - 2º Andar (Sala 201)",
        capacidade_computadores=40,
        sistema_operacional="Windows 11 Pro 64-bit",
        especificacao_hardware="Intel Core i3 10ª Ger, 8GB RAM, SSD 256GB SATA",
        status_laboratorio="Disponivel",
        qr_code_porta_hash="QR-LAB-04-PORTA-C201",
        softwares=[
            SoftwareInfoSchema(nome="LibreOffice Suite", versao="7.6.4", categoria="Produtividade", licenca="MPL v2"),
            SoftwareInfoSchema(nome="Google Chrome / Firefox", versao="Atualizado", categoria="Navegação", licenca="Gratuito"),
            SoftwareInfoSchema(nome="Visual Studio Code", versao="1.87.0", categoria="Desenvolvimento", licenca="Open Source"),
            SoftwareInfoSchema(nome="Adobe Acrobat Reader", versao="DC", categoria="Visualizador PDF", licenca="Gratuito"),
        ],
        recursos_sala=["Projetor HDMI", "Quadro Branco", "3x Ar-condicionado 18.000 BTUs", "Acessibilidade para PCD"]
    ),
    UUID("7fa85f64-5717-4562-b3fc-2c963f66afb0"): LaboratorioDetalheResponse(
        id_laboratorio=UUID("7fa85f64-5717-4562-b3fc-2c963f66afb0"),
        nome_laboratorio="Laboratório 05 - Hardware, Robótica e Maker",
        bloco_predio="Bloco A - Térreo (Sala 15)",
        capacidade_computadores=20,
        sistema_operacional="Dual Boot (Linux Ubuntu / Windows 11)",
        especificacao_hardware="Intel Core i5 10ª Ger, 16GB RAM, SSD 512GB SATA",
        status_laboratorio="Manutencao",
        qr_code_porta_hash="QR-LAB-05-PORTA-A015",
        softwares=[
            SoftwareInfoSchema(nome="Arduino IDE", versao="2.3.0", categoria="Sistemas Embarcados", licenca="Open Source"),
            SoftwareInfoSchema(nome="Fritzing", versao="1.0.1", categoria="Eletrônica e Esquemas", licenca="Open Source"),
            SoftwareInfoSchema(nome="Thonny Python IDE", versao="4.1.4", categoria="MicroPython / ESP32", licenca="MIT"),
            SoftwareInfoSchema(nome="UltiMaker Cura (3D)", versao="5.6.0", categoria="Fatiamento 3D", licenca="LGPL"),
        ],
        recursos_sala=["2x Impressoras 3D Ender-3", "Osciloscópios Digitais e Multímetros", "Estações de Solda Hikari", "Bancadas Antiestáticas ESD", "1x Ar-condicionado 30.000 BTUs"]
    ),
}


@router.get(
    "/",
    response_model=List[LaboratorioListResponse],
    summary="Listar Catálogo de Laboratórios com Filtros (RF-LAB01)",
    description="Retorna a lista de laboratórios cadastrados com filtros dinâmicos por bloco, SO, capacidade mínima e softwares, com paginação e ordenação no banco de dados."
)
def listar_laboratorios(
    bloco: Optional[str] = Query(None, description="Filtrar por bloco (ex: 'Bloco B')"),
    so: Optional[str] = Query(None, description="Filtrar por Sistema Operacional (ex: 'Linux', 'Windows', 'Dual Boot')"),
    capacidade_min: Optional[int] = Query(None, description="Capacidade mínima de computadores (ex: 30)"),
    busca: Optional[str] = Query(None, description="Busca textual por nome do laboratório ou bloco"),
    software: Optional[str] = Query(None, description="Filtrar laboratórios que possuem determinado software instalado"),
    page: int = Query(1, ge=1, description="Número da página para paginação"),
    page_size: int = Query(50, ge=1, le=100, description="Quantidade de registros por página"),
    ordenar_por: str = Query("nome", description="Campo para ordenação: 'nome', 'capacidade', 'criado_em'"),
    ordem: str = Query("asc", description="Sentido da ordenação: 'asc' ou 'desc'"),
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user_optional)
):
    try:
        # [INTEGRAÇÃO BACK-END -> BANCO (SELECT)] Chamado pelo Front-End em laboratoriosService.listarLaboratoriosComOrigem()
        # Previne N+1 queries usando selectinload para carregar os softwares associados
        query = db.query(Laboratorio).options(selectinload(Laboratorio.softwares))

        # Filtra registros com exclusão lógica (soft delete)
        if hasattr(Laboratorio, "deletado_em"):
            query = query.filter(Laboratorio.deletado_em.is_(None))

        if bloco and bloco != "Todos":
            query = query.filter(Laboratorio.bloco_predio.ilike(f"%{bloco}%"))

        if so and so != "Todos":
            query = query.filter(Laboratorio.sistema_operacional.ilike(f"%{so}%"))

        if capacidade_min:
            query = query.filter(Laboratorio.capacidade_computadores >= capacidade_min)

        if busca:
            termo = busca.strip()
            query = query.filter(
                (Laboratorio.nome_laboratorio.ilike(f"%{termo}%")) |
                (Laboratorio.bloco_predio.ilike(f"%{termo}%")) |
                (Laboratorio.sistema_operacional.ilike(f"%{termo}%"))
            )

        if software:
            sw_termo = software.strip()
            query = query.join(Laboratorio.softwares).filter(
                SoftwareLaboratorio.nome_software.ilike(f"%{sw_termo}%")
            )

        # Ordenação dinâmica a nível de banco de dados
        ordem_desc = (ordem.lower() == "desc")
        if ordenar_por == "capacidade":
            campo_ordem = Laboratorio.capacidade_computadores.desc() if ordem_desc else Laboratorio.capacidade_computadores.asc()
        elif ordenar_por == "criado_em":
            campo_ordem = Laboratorio.criado_em.desc() if ordem_desc else Laboratorio.criado_em.asc()
        else:
            campo_ordem = Laboratorio.nome_laboratorio.desc() if ordem_desc else Laboratorio.nome_laboratorio.asc()
        query = query.order_by(campo_ordem)

        # Paginação eficiente a nível de banco
        labs_db = query.offset((page - 1) * page_size).limit(page_size).all()

        if labs_db:
            return [
                LaboratorioListResponse(
                    id_laboratorio=lab.id_laboratorio,
                    nome_laboratorio=lab.nome_laboratorio,
                    bloco_predio=lab.bloco_predio,
                    capacidade_computadores=lab.capacidade_computadores,
                    sistema_operacional=lab.sistema_operacional,
                    status_laboratorio=lab.status_laboratorio,
                    softwares=[s.nome_software for s in lab.softwares],
                    criado_em=lab.criado_em
                )
                for lab in labs_db
            ]
    except Exception:
        # Se o banco de dados não estiver provisionado no momento, utiliza o mock resiliente
        pass

    # Fallback / Modo Demonstração com filtragem em memória:
    resultados = MOCK_LABS_LISTA

    if bloco and bloco != "Todos":
        resultados = [lab for lab in resultados if bloco.lower() in lab.bloco_predio.lower()]

    if so and so != "Todos":
        resultados = [lab for lab in resultados if so.lower() in lab.sistema_operacional.lower()]

    if capacidade_min:
        resultados = [lab for lab in resultados if lab.capacidade_computadores >= capacidade_min]

    if busca:
        termo = busca.lower().strip()
        resultados = [
            lab for lab in resultados
            if termo in lab.nome_laboratorio.lower()
            or termo in lab.bloco_predio.lower()
            or termo in lab.sistema_operacional.lower()
            or any(termo in s.lower() for s in lab.softwares)
        ]

    if software:
        sw_termo = software.lower().strip()
        resultados = [
            lab for lab in resultados
            if any(sw_termo in s.lower() for s in lab.softwares)
        ]

    # Ordenação e paginação no mock
    rev = (ordem.lower() == "desc")
    if ordenar_por == "capacidade":
        resultados = sorted(resultados, key=lambda x: x.capacidade_computadores, reverse=rev)
    else:
        resultados = sorted(resultados, key=lambda x: x.nome_laboratorio, reverse=rev)

    inicio = (page - 1) * page_size
    fim = inicio + page_size
    return resultados[inicio:fim]


@router.get(
    "/{id_laboratorio}",
    response_model=LaboratorioDetalheResponse,
    summary="Ficha Técnica Detalhada do Laboratório (RF-LAB01)",
    description="Retorna todas as especificações de hardware, softwares instalados, recursos da sala e QR Code da porta."
)
def obter_ficha_tecnica_laboratorio(
    id_laboratorio: UUID,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user_optional)
):
    try:
        # [INTEGRAÇÃO BACK-END -> BANCO (SELECT BY ID)] Chamado pelo Front-End em laboratoriosService.obterFichaTecnica(id)
        lab_db = db.query(Laboratorio).options(selectinload(Laboratorio.softwares)).filter(
            Laboratorio.id_laboratorio == id_laboratorio
        ).first()
        if lab_db:
            return LaboratorioDetalheResponse(
                id_laboratorio=lab_db.id_laboratorio,
                nome_laboratorio=lab_db.nome_laboratorio,
                bloco_predio=lab_db.bloco_predio,
                capacidade_computadores=lab_db.capacidade_computadores,
                sistema_operacional=lab_db.sistema_operacional,
                especificacao_hardware=lab_db.especificacao_hardware,
                status_laboratorio=lab_db.status_laboratorio,
                qr_code_porta_hash=lab_db.qr_code_porta_hash,
                softwares=[
                    SoftwareInfoSchema(
                        nome=s.nome_software,
                        versao=s.versao,
                        categoria=s.categoria,
                        licenca=s.tipo_licenca
                    )
                    for s in lab_db.softwares
                ]
            )
    except Exception:
        pass

    lab = MOCK_LABS_DETALHADOS.get(id_laboratorio)
    if not lab:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Laboratório com ID '{id_laboratorio}' não foi encontrado no sistema."
        )

    return lab


@router.post(
    "/",
    response_model=LaboratorioDetalheResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Cadastrar Novo Laboratório (RBAC - Administrador e Coordenador)",
    description="Permite cadastrar um novo laboratório na infraestrutura do IFAM. Exige perfil Administrador ou Coordenador."
)
def cadastrar_laboratorio(
    payload: LaboratorioCreate,
    db: Session = Depends(get_db),
    gestor_user = Depends(get_gestor_user)
):
    import uuid
    novo_id = uuid.uuid4()
    novo_lab = LaboratorioDetalheResponse(
        id_laboratorio=novo_id,
        nome_laboratorio=payload.nome_laboratorio,
        bloco_predio=payload.bloco_predio,
        capacidade_computadores=payload.capacidade_computadores,
        sistema_operacional=payload.sistema_operacional,
        especificacao_hardware=payload.especificacao_hardware,
        status_laboratorio=payload.status_laboratorio or "Disponivel",
        qr_code_porta_hash=payload.qr_code_porta_hash,
        softwares=[],
        recursos_sala=["Projetor HDMI", "Quadro Branco", "Ar-condicionado"]
    )

    try:
        # [MODIFICAÇÃO NO BANCO (INSERT)] Persiste o novo laboratório na tabela 'laboratorios' do PostgreSQL
        lab_model = Laboratorio(
            id_laboratorio=novo_id,
            nome_laboratorio=payload.nome_laboratorio,
            bloco_predio=payload.bloco_predio,
            capacidade_computadores=payload.capacidade_computadores,
            sistema_operacional=payload.sistema_operacional,
            especificacao_hardware=payload.especificacao_hardware,
            status_laboratorio=payload.status_laboratorio or "Disponivel",
            qr_code_porta_hash=payload.qr_code_porta_hash,
        )
        db.add(lab_model)
        db.commit()
        db.refresh(lab_model)
    except Exception:
        pass

    # Registra no mock em memória para consistência imediata
    MOCK_LABS_DETALHADOS[novo_id] = novo_lab
    MOCK_LABS_LISTA.append(
        LaboratorioListResponse(
            id_laboratorio=novo_id,
            nome_laboratorio=payload.nome_laboratorio,
            bloco_predio=payload.bloco_predio,
            capacidade_computadores=payload.capacidade_computadores,
            sistema_operacional=payload.sistema_operacional,
            status_laboratorio=payload.status_laboratorio or "Disponivel",
            softwares=[],
            criado_em=datetime.now(timezone.utc)
        )
    )
    return novo_lab


@router.put(
    "/{id_laboratorio}",
    response_model=LaboratorioDetalheResponse,
    summary="Atualizar Dados do Laboratório (RBAC - Administrador e Coordenador)",
    description="Atualiza informações cadastrais, status operacional ou especificações de um laboratório."
)
def atualizar_laboratorio(
    id_laboratorio: UUID,
    payload: LaboratorioUpdate,
    db: Session = Depends(get_db),
    gestor_user = Depends(get_gestor_user)
):
    try:
        # [MODIFICAÇÃO NO BANCO (UPDATE)] Busca o laboratório pelo UUID, aplica os novos campos e salva com db.commit()
        lab_db = db.query(Laboratorio).filter(Laboratorio.id_laboratorio == id_laboratorio).first()
        if lab_db:
            for campo, valor in payload.model_dump(exclude_unset=True).items():
                setattr(lab_db, campo, valor)
            db.commit()
            db.refresh(lab_db)
            return LaboratorioDetalheResponse(
                id_laboratorio=lab_db.id_laboratorio,
                nome_laboratorio=lab_db.nome_laboratorio,
                bloco_predio=lab_db.bloco_predio,
                capacidade_computadores=lab_db.capacidade_computadores,
                sistema_operacional=lab_db.sistema_operacional,
                especificacao_hardware=lab_db.especificacao_hardware,
                status_laboratorio=lab_db.status_laboratorio,
                qr_code_porta_hash=lab_db.qr_code_porta_hash,
                softwares=[
                    SoftwareInfoSchema(
                        nome=s.nome_software,
                        versao=s.versao,
                        categoria=s.categoria,
                        licenca=s.tipo_licenca
                    )
                    for s in lab_db.softwares
                ]
            )
    except Exception:
        pass

    lab = MOCK_LABS_DETALHADOS.get(id_laboratorio)
    if not lab:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Laboratório com ID '{id_laboratorio}' não encontrado para atualização."
        )

    # Atualiza dados no mock
    update_data = payload.model_dump(exclude_unset=True)
    lab_dict = lab.model_dump()
    lab_dict.update(update_data)
    lab_atualizado = LaboratorioDetalheResponse(**lab_dict)
    MOCK_LABS_DETALHADOS[id_laboratorio] = lab_atualizado

    # Atualiza item correspondente na lista mock
    for i, item in enumerate(MOCK_LABS_LISTA):
        if item.id_laboratorio == id_laboratorio:
            item_dict = item.model_dump()
            item_dict.update({k: v for k, v in update_data.items() if k in item_dict})
            MOCK_LABS_LISTA[i] = LaboratorioListResponse(**item_dict)
            break

    return lab_atualizado


@router.delete(
    "/{id_laboratorio}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Excluir Laboratório com Soft Delete (RBAC - Administrador)",
    description="Realiza a exclusão lógica (soft delete) do laboratório, alterando seu status para Interditado e registrando a data de exclusão."
)
def remover_laboratorio(
    id_laboratorio: UUID,
    db: Session = Depends(get_db),
    admin_user = Depends(get_admin_user)
):
    removido_db = False
    try:
        # [MODIFICAÇÃO NO BANCO (SOFT DELETE)] Em vez de apagar a linha, altera status para 'Interditado' e preenche 'deletado_em'
        lab_db = db.query(Laboratorio).filter(Laboratorio.id_laboratorio == id_laboratorio).first()
        if lab_db:
            lab_db.status_laboratorio = "Interditado"
            if hasattr(lab_db, "deletado_em"):
                lab_db.deletado_em = datetime.now(timezone.utc)
            db.commit()
            removido_db = True
    except Exception:
        pass

    # Soft delete no mock em memória
    if id_laboratorio in MOCK_LABS_DETALHADOS:
        lab_mock = MOCK_LABS_DETALHADOS[id_laboratorio]
        lab_dict = lab_mock.model_dump()
        lab_dict["status_laboratorio"] = "Interditado"
        MOCK_LABS_DETALHADOS[id_laboratorio] = LaboratorioDetalheResponse(**lab_dict)

        # Remove da listagem pública ou atualiza status
        for i, item in enumerate(MOCK_LABS_LISTA):
            if item.id_laboratorio == id_laboratorio:
                item_dict = item.model_dump()
                item_dict["status_laboratorio"] = "Interditado"
                MOCK_LABS_LISTA[i] = LaboratorioListResponse(**item_dict)
                break
        return None

    if not removido_db:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Laboratório com ID '{id_laboratorio}' não encontrado para exclusão."
        )
    return None


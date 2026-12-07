-- ========================================================
-- SCRIPT DDL E SEED DE DADOS: MÓDULO 2 - LABORATÓRIOS
-- EQUIPE 12 - RF-LAB01: Catálogo e Ficha Técnica de Laboratórios
-- MOTOR: PostgreSQL 15+
-- ========================================================

-- Habilitar extensão para geração de UUIDs v4
-- Habilitar extensões para geração de UUIDs v4 e busca textual por trigramas
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- 1. Tipo Enumerado de Status do Laboratório
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'status_laboratorio') THEN
        CREATE TYPE status_laboratorio AS ENUM ('Disponivel', 'Ocupado', 'Manutencao', 'Interditado');
    END IF;
END $$;

-- 2. Tabela de Laboratórios (com CHECK constraint, colunas de auditoria e soft delete)
CREATE TABLE IF NOT EXISTS laboratorios (
    id_laboratorio UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    nome_laboratorio VARCHAR(150) NOT NULL,
    bloco_predio VARCHAR(150) NOT NULL,
    capacidade_computadores INT NOT NULL CHECK (capacidade_computadores > 0),
    sistema_operacional VARCHAR(100) NOT NULL,
    especificacao_hardware TEXT NOT NULL,
    status_laboratorio status_laboratorio DEFAULT 'Disponivel' NOT NULL,
    qr_code_porta_hash VARCHAR(255) UNIQUE NOT NULL,
    criado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    deletado_em TIMESTAMP WITH TIME ZONE DEFAULT NULL,
    criado_por VARCHAR(100) DEFAULT 'sistema_ifam' NOT NULL,
    atualizado_por VARCHAR(100) DEFAULT 'sistema_ifam' NOT NULL
);

-- 3. Tabela de Softwares dos Laboratórios
CREATE TABLE IF NOT EXISTS softwares_laboratorio (
    id_software UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    id_laboratorio UUID NOT NULL REFERENCES laboratorios(id_laboratorio) ON DELETE CASCADE,
    nome_software VARCHAR(150) NOT NULL,
    versao VARCHAR(50) NOT NULL,
    categoria VARCHAR(100) NOT NULL,
    tipo_licenca VARCHAR(100) DEFAULT 'Open Source' NOT NULL,
    criado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- Índices de Otimização, Integridade e Busca Avançada
CREATE INDEX IF NOT EXISTS idx_labs_qr_porta ON laboratorios(qr_code_porta_hash);
CREATE INDEX IF NOT EXISTS idx_labs_bloco_so_cap ON laboratorios(bloco_predio, sistema_operacional, capacidade_computadores);
CREATE INDEX IF NOT EXISTS idx_labs_nome_trgm ON laboratorios USING gin (nome_laboratorio gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_labs_deletado_em ON laboratorios(deletado_em) WHERE deletado_em IS NULL;
CREATE INDEX IF NOT EXISTS idx_softwares_lab ON softwares_laboratorio(id_laboratorio);
CREATE UNIQUE INDEX IF NOT EXISTS idx_softwares_lab_nome ON softwares_laboratorio(id_laboratorio, nome_software);

-- ========================================================
-- 4. CARGA INICIAL DE DADOS (SEED IDEMPOTENTE)
-- ========================================================

-- Inserir Laboratórios Oficiais
INSERT INTO laboratorios (id_laboratorio, nome_laboratorio, bloco_predio, capacidade_computadores, sistema_operacional, especificacao_hardware, status_laboratorio, qr_code_porta_hash)
VALUES
('3fa85f64-5717-4562-b3fc-2c963f66afa6', 'Laboratório 01 - Redes e Infraestrutura', 'Bloco B - 1º Andar (Sala 102)', 32, 'Dual Boot (Linux Ubuntu / Windows 11)', 'Intel Core i5 12ª Ger, 16GB RAM, SSD 512GB NVMe', 'Disponivel', 'QR-LAB-01-PORTA-B102'),
('4fa85f64-5717-4562-b3fc-2c963f66afa7', 'Laboratório 02 - Desenvolvimento de Software', 'Bloco B - 1º Andar (Sala 104)', 36, 'Linux Ubuntu 22.04 LTS', 'Intel Core i7 11ª Ger, 32GB RAM, SSD 1TB NVMe', 'Disponivel', 'QR-LAB-02-PORTA-B104'),
('5fa85f64-5717-4562-b3fc-2c963f66afa8', 'Laboratório 03 - Computação Gráfica & CAD', 'Bloco A - Térreo (Sala 12)', 24, 'Windows 11 Pro 64-bit', 'Intel Core i7 13ª Ger, 32GB RAM DDR5, SSD 1TB, GPU RTX 3060 12GB', 'Ocupado', 'QR-LAB-03-PORTA-A012'),
('6fa85f64-5717-4562-b3fc-2c963f66afa9', 'Laboratório 04 - Informática Geral e Básica', 'Bloco C - 2º Andar (Sala 201)', 40, 'Windows 11 Pro 64-bit', 'Intel Core i3 10ª Ger, 8GB RAM, SSD 256GB SATA', 'Disponivel', 'QR-LAB-04-PORTA-C201'),
('7fa85f64-5717-4562-b3fc-2c963f66afb0', 'Laboratório 05 - Hardware, Robótica e Maker', 'Bloco A - Térreo (Sala 15)', 20, 'Dual Boot (Linux Ubuntu / Windows 11)', 'Intel Core i5 10ª Ger, 16GB RAM, SSD 512GB SATA', 'Manutencao', 'QR-LAB-05-PORTA-A015')
ON CONFLICT (id_laboratorio) DO UPDATE SET
    nome_laboratorio = EXCLUDED.nome_laboratorio,
    bloco_predio = EXCLUDED.bloco_predio,
    capacidade_computadores = EXCLUDED.capacidade_computadores,
    sistema_operacional = EXCLUDED.sistema_operacional,
    especificacao_hardware = EXCLUDED.especificacao_hardware,
    status_laboratorio = EXCLUDED.status_laboratorio;

-- Inserir Softwares do Lab 01
INSERT INTO softwares_laboratorio (id_laboratorio, nome_software, versao, categoria, tipo_licenca)
VALUES
('3fa85f64-5717-4562-b3fc-2c963f66afa6', 'Cisco Packet Tracer', '8.2.1', 'Redes', 'Educacional'),
('3fa85f64-5717-4562-b3fc-2c963f66afa6', 'Wireshark', '4.2.2', 'Redes', 'Open Source'),
('3fa85f64-5717-4562-b3fc-2c963f66afa6', 'Visual Studio Code', '1.87.0', 'Desenvolvimento', 'Open Source'),
('3fa85f64-5717-4562-b3fc-2c963f66afa6', 'VirtualBox', '7.0.14', 'Virtualização', 'GPL v2')
ON CONFLICT (id_laboratorio, nome_software) DO UPDATE SET
    versao = EXCLUDED.versao,
    categoria = EXCLUDED.categoria;

-- Inserir Softwares do Lab 02
INSERT INTO softwares_laboratorio (id_laboratorio, nome_software, versao, categoria, tipo_licenca)
VALUES
('4fa85f64-5717-4562-b3fc-2c963f66afa7', 'Visual Studio Code', '1.87.0', 'Desenvolvimento', 'Open Source'),
('4fa85f64-5717-4562-b3fc-2c963f66afa7', 'Docker Desktop', '24.0.7', 'Containers', 'Open Source'),
('4fa85f64-5717-4562-b3fc-2c963f66afa7', 'PostgreSQL', '16.1', 'Banco de Dados', 'PostgreSQL')
ON CONFLICT (id_laboratorio, nome_software) DO UPDATE SET
    versao = EXCLUDED.versao,
    categoria = EXCLUDED.categoria;

-- Inserir Softwares do Lab 03
INSERT INTO softwares_laboratorio (id_laboratorio, nome_software, versao, categoria, tipo_licenca)
VALUES
('5fa85f64-5717-4562-b3fc-2c963f66afa8', 'AutoCAD 2024', '2024.1', 'Design & Engenharia', 'Educacional Autodesk'),
('5fa85f64-5717-4562-b3fc-2c963f66afa8', 'Blender 3D', '4.0.2', 'Modelagem 3D & Animação', 'GPL v3'),
('5fa85f64-5717-4562-b3fc-2c963f66afa8', 'Adobe Creative Cloud', '2024', 'Design Gráfico', 'Comercial Institucional')
ON CONFLICT (id_laboratorio, nome_software) DO UPDATE SET
    versao = EXCLUDED.versao,
    categoria = EXCLUDED.categoria;

-- Inserir Softwares do Lab 04
INSERT INTO softwares_laboratorio (id_laboratorio, nome_software, versao, categoria, tipo_licenca)
VALUES
('6fa85f64-5717-4562-b3fc-2c963f66afa9', 'LibreOffice Suite', '7.6.4', 'Produtividade', 'MPL v2'),
('6fa85f64-5717-4562-b3fc-2c963f66afa9', 'Google Chrome / Firefox', 'Atualizado', 'Navegação Web', 'Gratuito'),
('6fa85f64-5717-4562-b3fc-2c963f66afa9', 'Visual Studio Code', '1.87.0', 'Desenvolvimento', 'Open Source')
ON CONFLICT (id_laboratorio, nome_software) DO UPDATE SET
    versao = EXCLUDED.versao,
    categoria = EXCLUDED.categoria;

-- Inserir Softwares do Lab 05
INSERT INTO softwares_laboratorio (id_laboratorio, nome_software, versao, categoria, tipo_licenca)
VALUES
('7fa85f64-5717-4562-b3fc-2c963f66afb0', 'Arduino IDE', '2.3.0', 'Sistemas Embarcados', 'Open Source'),
('7fa85f64-5717-4562-b3fc-2c963f66afb0', 'Fritzing', '1.0.1', 'Eletrônica e Esquemas', 'Open Source'),
('7fa85f64-5717-4562-b3fc-2c963f66afb0', 'Thonny Python IDE', '4.1.4', 'MicroPython / ESP32', 'MIT'),
('7fa85f64-5717-4562-b3fc-2c963f66afb0', 'UltiMaker Cura', '5.6.0', 'Fatiamento 3D', 'LGPL')
ON CONFLICT (id_laboratorio, nome_software) DO UPDATE SET
    versao = EXCLUDED.versao,
    categoria = EXCLUDED.categoria;


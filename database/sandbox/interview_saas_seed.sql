-- ==============================================================================
-- Qurio: Esquema Aislado para Entrevistas Técnicas SQL (v1)
-- Dominio: SaaS B2B (interview_saas)
-- Seguridad: Solo lectura (SELECT) para el rol readonly_student
-- ==============================================================================

CREATE SCHEMA IF NOT EXISTS interview_saas;

DROP TABLE IF EXISTS
    interview_saas.tickets_soporte,
    interview_saas.eventos_uso,
    interview_saas.facturas_saas,
    interview_saas.suscripciones,
    interview_saas.planes,
    interview_saas.cuentas
CASCADE;

-- 1. Cuentas (Empresas clientes B2B)
CREATE TABLE interview_saas.cuentas (
    cuenta_id INT PRIMARY KEY,
    nombre_empresa VARCHAR(100) NOT NULL,
    industria VARCHAR(50) NOT NULL,
    pais VARCHAR(50) NOT NULL,
    fecha_alta DATE NOT NULL,
    segmento VARCHAR(20) NOT NULL CHECK (segmento IN ('startup', 'pyme', 'enterprise')),
    account_manager VARCHAR(80)
);

-- 2. Planes de suscripción SaaS
CREATE TABLE interview_saas.planes (
    plan_id INT PRIMARY KEY,
    nombre_plan VARCHAR(50) NOT NULL,
    precio_mensual NUMERIC(10, 2) NOT NULL,
    limite_asientos INT NOT NULL,
    nivel_tier INT NOT NULL
);

-- 3. Suscripciones por cuenta
CREATE TABLE interview_saas.suscripciones (
    suscripcion_id INT PRIMARY KEY,
    cuenta_id INT NOT NULL REFERENCES interview_saas.cuentas(cuenta_id),
    plan_id INT NOT NULL REFERENCES interview_saas.planes(plan_id),
    fecha_inicio DATE NOT NULL,
    fecha_fin DATE,
    estado VARCHAR(20) NOT NULL CHECK (estado IN ('activa', 'cancelada', 'prueba', 'pausada')),
    asientos_contratados INT NOT NULL
);

-- 4. Facturación mensual SaaS
CREATE TABLE interview_saas.facturas_saas (
    factura_id INT PRIMARY KEY,
    suscripcion_id INT NOT NULL REFERENCES interview_saas.suscripciones(suscripcion_id),
    periodo_mes DATE NOT NULL,
    monto NUMERIC(10, 2) NOT NULL,
    estado_cobro VARCHAR(20) NOT NULL CHECK (estado_cobro IN ('pagada', 'fallida', 'pendiente', 'reembolsada')),
    fecha_pago DATE
);

-- 5. Eventos de uso del producto
CREATE TABLE interview_saas.eventos_uso (
    evento_id INT PRIMARY KEY,
    cuenta_id INT NOT NULL REFERENCES interview_saas.cuentas(cuenta_id),
    usuario_email VARCHAR(120) NOT NULL,
    tipo_evento VARCHAR(40) NOT NULL,
    fecha_evento TIMESTAMP NOT NULL
);

-- 6. Tickets de soporte técnico
CREATE TABLE interview_saas.tickets_soporte (
    ticket_id INT PRIMARY KEY,
    cuenta_id INT NOT NULL REFERENCES interview_saas.cuentas(cuenta_id),
    prioridad VARCHAR(20) NOT NULL CHECK (prioridad IN ('baja', 'media', 'alta', 'critica')),
    estado VARCHAR(20) NOT NULL CHECK (estado IN ('abierto', 'en_progreso', 'resuelto')),
    creado_en TIMESTAMP NOT NULL,
    resuelto_en TIMESTAMP
);

-- ==============================================================================
-- Datos Deterministas
-- ==============================================================================

INSERT INTO interview_saas.planes (plan_id, nombre_plan, precio_mensual, limite_asientos, nivel_tier) VALUES
(1, 'Starter',    199.00,  5, 1),
(2, 'Growth',     599.00, 20, 2),
(3, 'Enterprise', 1499.00, 50, 3);

INSERT INTO interview_saas.cuentas (cuenta_id, nombre_empresa, industria, pais, fecha_alta, segmento, account_manager) VALUES
(1,  'NovaPay Finanzas',   'Fintech',    'México',    '2024-06-15', 'enterprise', 'Laura Méndez'),
(2,  'LogiTrack Latam',    'Logística',  'Colombia',  '2024-07-02', 'enterprise', NULL),
(3,  'ClinicaCloud Salud', 'Healthtech', 'Chile',     '2024-08-10', 'enterprise', NULL),
(4,  'Veloce Commerce',    'Retail',     'México',    '2024-09-01', 'pyme',       'Carlos Vega'),
(5,  'DataPulse AI',       'SaaS',       'Argentina', '2024-09-18', 'startup',    NULL),
(6,  'AgroSmart Tech',     'Agrotech',   'Colombia',  '2024-10-05', 'pyme',       'Laura Méndez'),
(7,  'BancoNorte Digital', 'Fintech',    'México',    '2024-10-12', 'enterprise', 'Sofía Herrera'),
(8,  'EduSpark Campus',    'Edtech',     'Perú',      '2024-11-01', 'startup',    'Carlos Vega'),
(9,  'CargoFleet Pro',     'Logística',  'México',    '2024-11-15', 'pyme',       NULL),
(10, 'Kinetix Retail',     'Retail',     'España',    '2024-12-01', 'enterprise', 'Sofía Herrera'),
(11, 'MedSync Labs',       'Healthtech', 'México',    '2024-12-10', 'pyme',       'Laura Méndez'),
(12, 'PixelForge Studio',  'SaaS',       'Chile',     '2025-01-05', 'startup',    NULL);

INSERT INTO interview_saas.suscripciones (suscripcion_id, cuenta_id, plan_id, fecha_inicio, fecha_fin, estado, asientos_contratados) VALUES
(101, 1,  3, '2024-07-01', NULL,         'activa',    45),
(102, 2,  3, '2024-08-01', NULL,         'activa',    58),  -- sobreuso vs limite 50
(103, 3,  3, '2024-09-01', NULL,         'activa',    44),  -- >= 85% (44/50 = 88%)
(104, 4,  2, '2024-10-01', NULL,         'activa',    24),  -- sobreuso vs limite 20
(105, 5,  1, '2024-10-15', NULL,         'activa',     5),  -- 100% uso, sin sobreuso
(106, 6,  2, '2024-11-01', NULL,         'activa',    17),  -- >= 85% (17/20 = 85%)
(107, 7,  3, '2024-11-01', NULL,         'activa',    30),
(108, 8,  1, '2024-12-01', '2025-02-28', 'cancelada',  4),
(109, 9,  2, '2024-12-01', NULL,         'activa',    12),
(110, 10, 3, '2024-12-15', '2025-03-15', 'cancelada', 40),  -- enterprise cancelada sin AM? No, tiene AM; prueba filtro estado
(111, 11, 2, '2025-01-01', NULL,         'activa',    22),  -- sobreuso vs limite 20
(112, 12, 1, '2025-01-10', NULL,         'prueba',     3);

INSERT INTO interview_saas.facturas_saas (factura_id, suscripcion_id, periodo_mes, monto, estado_cobro, fecha_pago) VALUES
-- Enero 2025
(1001, 101, '2025-01-01', 1499.00, 'pagada',      '2025-01-03'),
(1002, 102, '2025-01-01', 1499.00, 'pagada',      '2025-01-04'),
(1003, 103, '2025-01-01', 1499.00, 'pagada',      '2025-01-05'),
(1004, 104, '2025-01-01',  599.00, 'pagada',      '2025-01-03'),
(1005, 105, '2025-01-01',  199.00, 'pagada',      '2025-01-06'),
(1006, 106, '2025-01-01',  599.00, 'fallida',     NULL),
(1007, 107, '2025-01-01', 1499.00, 'pagada',      '2025-01-04'),
(1008, 108, '2025-01-01',  199.00, 'pagada',      '2025-01-07'),
-- Febrero 2025
(1009, 101, '2025-02-01', 1499.00, 'pagada',      '2025-02-02'),
(1010, 102, '2025-02-01', 1499.00, 'pagada',      '2025-02-03'),
(1011, 103, '2025-02-01', 1499.00, 'fallida',     NULL),
(1012, 104, '2025-02-01',  599.00, 'pagada',      '2025-02-04'),
(1013, 105, '2025-02-01',  199.00, 'pagada',      '2025-02-05'),
(1014, 106, '2025-02-01',  599.00, 'pagada',      '2025-02-03'),
(1015, 107, '2025-02-01', 1499.00, 'pagada',      '2025-02-02'),
(1016, 109, '2025-02-01',  599.00, 'reembolsada', '2025-02-06'),
-- Marzo 2025
(1017, 101, '2025-03-01', 1499.00, 'pagada',      '2025-03-02'),
(1018, 102, '2025-03-01', 1499.00, 'fallida',     NULL),
(1019, 103, '2025-03-01', 1499.00, 'pagada',      '2025-03-04'),
(1020, 104, '2025-03-01',  599.00, 'pagada',      '2025-03-03'),
(1021, 105, '2025-03-01',  199.00, 'fallida',     NULL),
(1022, 106, '2025-03-01',  599.00, 'pagada',      '2025-03-05'),
(1023, 107, '2025-03-01', 1499.00, 'pagada',      '2025-03-03'),
(1024, 111, '2025-03-01',  599.00, 'pagada',      '2025-03-04'),
-- Abril 2025
(1025, 101, '2025-04-01', 1499.00, 'pagada',      '2025-04-02'),
(1026, 102, '2025-04-01', 1499.00, 'fallida',     NULL),
(1027, 103, '2025-04-01', 1499.00, 'pagada',      '2025-04-03'),
(1028, 104, '2025-04-01',  599.00, 'pagada',      '2025-04-02'),
(1029, 106, '2025-04-01',  599.00, 'pagada',      '2025-04-04'),
(1030, 107, '2025-04-01', 1499.00, 'pagada',      '2025-04-02'),
(1031, 109, '2025-04-01',  599.00, 'pendiente',   NULL),
(1032, 111, '2025-04-01',  599.00, 'pagada',      '2025-04-03');

INSERT INTO interview_saas.eventos_uso (evento_id, cuenta_id, usuario_email, tipo_evento, fecha_evento) VALUES
-- Enero 2025
(1,  1, 'ana@novapay.mx',       'login',          '2025-01-05 09:00:00'),
(2,  1, 'ana@novapay.mx',       'export_csv',     '2025-01-12 14:20:00'),
(3,  1, 'luis@novapay.mx',      'run_report',     '2025-01-15 11:10:00'),
(4,  2, 'carlos@logitrack.co',  'login',          '2025-01-08 10:00:00'),
(5,  2, 'marta@logitrack.co',   'run_report',     '2025-01-18 16:30:00'),
(6,  4, 'elena@veloce.mx',      'login',          '2025-01-10 08:45:00'),
(7,  5, 'dev@datapulse.ar',     'api_call',       '2025-01-20 19:00:00'),
-- Febrero 2025
(8,  1, 'ana@novapay.mx',       'run_report',     '2025-02-04 09:15:00'),
(9,  1, 'luis@novapay.mx',      'export_csv',     '2025-02-14 15:00:00'),
(10, 2, 'carlos@logitrack.co',  'login',          '2025-02-06 10:30:00'),
(11, 4, 'elena@veloce.mx',      'run_report',     '2025-02-11 12:00:00'),
(12, 6, 'jorge@agrosmart.co',   'login',          '2025-02-09 09:40:00'),
-- Marzo 2025 (cuenta 2 cae a 1 evento, cuenta 5 cae a 0 eventos en abril)
(13, 1, 'ana@novapay.mx',       'run_report',     '2025-03-03 10:00:00'),
(14, 1, 'sofia@novapay.mx',     'login',          '2025-03-19 13:25:00'),
(15, 2, 'carlos@logitrack.co',  'login',          '2025-03-07 11:00:00'),
(16, 4, 'elena@veloce.mx',      'export_csv',     '2025-03-14 16:10:00'),
(17, 6, 'jorge@agrosmart.co',   'run_report',     '2025-03-21 10:20:00'),
(18, 7, 'raul@banconorte.mx',   'api_call',       '2025-03-25 17:00:00'),
-- Abril 2025
(19, 1, 'ana@novapay.mx',       'run_report',     '2025-04-02 09:30:00'),
(20, 1, 'luis@novapay.mx',      'export_csv',     '2025-04-10 14:00:00'),
(21, 4, 'elena@veloce.mx',      'login',          '2025-04-05 08:50:00'),
(22, 6, 'jorge@agrosmart.co',   'run_report',     '2025-04-11 10:15:00'),
(23, 7, 'raul@banconorte.mx',   'api_call',       '2025-04-15 17:30:00'),
(24, 11, 'paula@medsync.mx',    'login',          '2025-04-08 12:40:00');

INSERT INTO interview_saas.tickets_soporte (ticket_id, cuenta_id, prioridad, estado, creado_en, resuelto_en) VALUES
(501, 1,  'baja',    'resuelto',    '2025-01-10 10:00:00', '2025-01-11 12:00:00'),
(502, 2,  'critica', 'abierto',     '2025-03-20 08:30:00', NULL),
(503, 2,  'alta',    'en_progreso', '2025-04-01 09:00:00', NULL),
(504, 3,  'critica', 'resuelto',    '2025-02-15 14:00:00', '2025-02-16 10:00:00'),
(505, 4,  'media',   'resuelto',    '2025-03-05 11:20:00', '2025-03-06 09:00:00'),
(506, 5,  'critica', 'abierto',     '2025-03-28 16:00:00', NULL),
(507, 6,  'alta',    'resuelto',    '2025-01-22 13:10:00', '2025-01-23 17:00:00'),
(508, 7,  'baja',    'abierto',     '2025-04-02 10:15:00', NULL),
(509, 9,  'media',   'en_progreso', '2025-04-04 15:40:00', NULL),
(510, 11, 'critica', 'abierto',     '2025-04-06 12:00:00', NULL);

-- ==============================================================================
-- Permisos estrictos de solo lectura para readonly_student
-- ==============================================================================
REVOKE ALL ON SCHEMA interview_saas FROM PUBLIC;
REVOKE CREATE ON SCHEMA interview_saas FROM readonly_student;
GRANT USAGE ON SCHEMA interview_saas TO readonly_student;
GRANT SELECT ON ALL TABLES IN SCHEMA interview_saas TO readonly_student;
ALTER DEFAULT PRIVILEGES IN SCHEMA interview_saas GRANT SELECT ON TABLES TO readonly_student;

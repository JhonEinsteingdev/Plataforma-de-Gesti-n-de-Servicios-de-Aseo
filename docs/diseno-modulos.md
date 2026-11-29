# Diseño de módulos — Plataforma de gestión de servicios de aseo

## 1. Contexto y modelo de negocio

La empresa **es el empleador** del personal de aseo (paga nómina, seguridad social y prestaciones) y **vende un servicio de aseo** a dos tipos de clientes:

| Segmento | Cliente típico | Cómo compra | Cómo se cobra |
|---|---|---|---|
| **B2B** | Edificios / conjuntos (propiedad horizontal), oficinas, locales | Contrato recurrente negociado con el administrador | Tarifa mensual fija |
| **B2C** | Hogares | Servicio puntual o plan (ej. 1 día/semana) | Por servicio (horas/día) o suscripción |

**Regla legal que el sistema debe reflejar:** la empresa dirige y supervisa al trabajador (no el cliente). Por eso las instrucciones, novedades y reemplazos pasan por la empresa (supervisor/coordinador), no directamente del cliente al trabajador.

---

## 2. Actores y roles

| Rol | Qué hace en el sistema |
|---|---|
| **Administrador de la empresa** | Configuración, tarifas, usuarios, reportes globales |
| **Coordinador de operaciones** | Recibe solicitudes, asigna trabajadores, gestiona reemplazos y novedades |
| **Supervisor** | Visita sedes, evalúa calidad, registra inspecciones |
| **Talento humano / nómina** | Gestiona trabajadores, documentos, ausencias, consolida horas para nómina |
| **Trabajador (aseador/a)** | Ve su agenda, marca llegada/salida, reporta novedades |
| **Cliente hogar** | Solicita servicios, paga, califica |
| **Cliente empresa (administrador del edificio)** | Ve el servicio contratado, asistencia, reportes, facturas, soportes de seguridad social, crea novedades |

---

## 3. Mapa de módulos

```mermaid
flowchart LR
    subgraph Comercial
        CLI[Clientes y sedes]
        CAT[Catálogo y tarifas]
        CON[Contratos y planes]
    end
    subgraph Operación
        SOL[Solicitudes de servicio]
        AGE[Agenda y asignación]
        ASI[Asistencia]
        NOV[Novedades y reemplazos]
        CAL[Calidad y supervisión]
    end
    subgraph Personal
        TRA[Trabajadores]
        AUS[Ausencias y disponibilidad]
        NOM[Pre-nómina]
    end
    subgraph Finanzas
        FAC[Facturación y pagos]
    end
    SEG[Usuarios, roles y seguridad]
    REP[Reportes y tablero]
    NOT[Notificaciones]

    CLI --> CON --> AGE
    CAT --> CON
    CAT --> SOL --> AGE
    TRA --> AGE
    AUS --> AGE
    AGE --> ASI --> NOM
    ASI --> FAC
    NOV --> AGE
    ASI --> CAL
    CON --> FAC
```

### 3.1 Usuarios, roles y seguridad (`seguridad`)
- Registro/login (correo + contraseña; OTP por WhatsApp/SMS opcional para trabajadores y hogares).
- Roles y permisos (tabla del punto 2).
- Auditoría de acciones sensibles (cambios de asignación, tarifas, datos personales).
- Cumplimiento de **Ley 1581 de 2012 (Habeas Data)**: consentimiento de tratamiento de datos al registrar clientes y trabajadores.

### 3.2 Clientes y sedes (`clientes`)
- **Cliente**: persona natural (hogar) o jurídica (copropiedad/empresa) — tipo de documento, NIT/CC, contacto, datos de facturación.
- **Sede**: un cliente puede tener varias (ej. una administradora con varios conjuntos; una empresa con varias oficinas). Dirección, ciudad, barrio, coordenadas, indicaciones de acceso, área aproximada, número de baños/pisos.
- Contactos por sede (administrador, portería).

### 3.3 Catálogo y tarifas (`catalogo`)
- **Tipos de servicio**: aseo general hogar, aseo profundo, post-obra, aseo y cafetería (B2B), limpieza de vidrios, etc.
- Modalidad de cobro: por hora, por jornada (4h / 8h), mensual.
- Tarifas por ciudad y tipo; recargos (dominical, festivo, nocturno) — alineados con los recargos laborales que paga la empresa.
- Insumos incluidos o no.

### 3.4 Contratos y planes (`contratos`)
- **Contrato B2B**: sede, vigencia, valor mensual, puestos requeridos (ej. "2 aseadoras L–V 6:00–14:00, 1 sábado 7:00–12:00"), insumos incluidos, pólizas, cláusulas.
- **Plan B2C**: recurrencia (ej. martes y viernes, 8h), precio, método de pago.
- Un contrato/plan **genera automáticamente** los turnos futuros en la agenda (ver 3.6).
- Estados: `borrador → activo → suspendido → terminado`.

### 3.5 Solicitudes de servicio (`solicitudes`)
Entrada de servicios puntuales (sobre todo hogares):
- Cliente elige sede, tipo de servicio, fecha, franja horaria, duración, observaciones.
- Cotización automática según catálogo.
- Estados: `pendiente → confirmada → asignada → en_curso → completada → calificada`, más `cancelada`.
- Política de cancelación (ej. sin costo hasta 24h antes).

### 3.6 Agenda y asignación (`agenda`) — **núcleo del sistema**
- **Turno**: unidad de trabajo = trabajador + sede + fecha + hora inicio/fin + origen (contrato o solicitud).
- Asignación **manual** por el coordinador con **sugerencias** del sistema, filtrando por:
  - disponibilidad (sin cruces de horario, sin ausencia registrada),
  - cercanía a la sede (zona/barrio),
  - habilidades (cafetería, alturas, post-obra),
  - historial con el cliente (preferir al mismo trabajador → confianza),
  - límite de horas semanales (jornada máxima legal vigente).
- Vista calendario por trabajador y por sede.
- Detección de turnos **sin cubrir** (alerta).

### 3.7 Asistencia (`asistencia`)
- El trabajador marca **llegada y salida** desde el celular (geolocalización + hora; foto opcional).
- Si no marca llegada X minutos después del inicio → alerta al coordinador (posible reemplazo).
- Horas reales trabajadas alimentan **pre-nómina** (3.11) y **facturación** (3.12).
- Para B2B: el administrador del edificio puede ver la asistencia de su sede.

### 3.8 Novedades y reemplazos (`novedades`)
- Tipos: inasistencia, incapacidad, llegada tarde, queja del cliente, daño/incidente, falta de insumos, solicitud del cliente (cambio de horario, tarea adicional).
- Flujo de reemplazo: novedad → el sistema propone trabajadores disponibles → coordinador reasigna → se notifica a cliente y trabajador.
- Todo cambio solicitado por el cliente pasa por el coordinador (regla legal de la sección 1).

### 3.9 Calidad y supervisión (`calidad`)
- **Calificación** del cliente al cerrar cada servicio (1–5 + comentario).
- **Inspecciones** del supervisor en sedes B2B: checklist configurable por tipo de servicio, puntaje, fotos.
- Indicadores por trabajador y por sede.

### 3.10 Trabajadores (`trabajadores`)
- Datos personales, documento, contacto, dirección/zona, cuenta bancaria.
- Contrato laboral: tipo (término fijo/indefinido, tiempo completo/por días), fecha ingreso, salario.
- Afiliaciones: EPS, AFP, ARL (con nivel de riesgo), caja de compensación.
- **Documentos** con vencimiento: cédula, certificados de afiliación, antecedentes (Policía/Procuraduría), cursos (alturas, manipulación de alimentos), exámenes médicos.
- Habilidades y zonas preferidas.
- Dotación entregada (uniformes, carné).

### 3.11 Ausencias y pre-nómina (`ausencias`, `nomina`)
- Registro de vacaciones, incapacidades, licencias, permisos → bloquean la agenda.
- **Pre-nómina**: consolida por período horas ordinarias, extras, dominicales/festivos y nocturnas a partir de la asistencia, más ausencias.
- Exporta a la herramienta de nómina electrónica (no se reemplaza; la nómina electrónica ante la DIAN la hace un software/proveedor habilitado).
- Generación de **soportes de pago de seguridad social** por sede para entregar a clientes B2B (mitiga la responsabilidad solidaria de la copropiedad).

### 3.12 Facturación y pagos (`facturacion`)
- **B2B**: factura mensual por contrato (valor fijo ± servicios adicionales/descuentos por turnos no cubiertos).
- **B2C**: cobro por servicio o por plan; pago en línea (PSE, tarjeta, Nequi/Daviplata vía pasarela como Wompi o ePayco).
- Estados de cartera: `emitida → pagada / vencida`.
- Integración con proveedor de **facturación electrónica DIAN** (no se construye desde cero).

### 3.13 Notificaciones (`notificaciones`)
- Canales: WhatsApp (principal en Colombia), correo, push.
- Eventos: servicio confirmado, trabajador asignado (con nombre y foto), trabajador en camino/llegó, servicio completado, factura emitida, documento por vencer, turno sin cubrir.

### 3.14 Reportes y tablero (`reportes`)
- Operación: turnos del día, cubiertos vs. sin cubrir, puntualidad.
- Calidad: calificación promedio por trabajador/sede.
- Comercial/financiero: ingresos por segmento, cartera, margen por contrato (ingreso vs. costo laboral estimado).
- Personal: rotación, ausentismo, documentos por vencer.

---

## 4. Modelo de datos (entidades principales)

```mermaid
erDiagram
    USUARIO ||--o| TRABAJADOR : "es"
    USUARIO }o--o| CLIENTE : "representa"
    CLIENTE ||--o{ SEDE : tiene
    CLIENTE ||--o{ CONTRATO : firma
    SEDE ||--o{ CONTRATO : "se presta en"
    CONTRATO ||--o{ PUESTO_CONTRATO : define
    TIPO_SERVICIO ||--o{ TARIFA : tiene
    TIPO_SERVICIO ||--o{ PUESTO_CONTRATO : "es de"
    TIPO_SERVICIO ||--o{ SOLICITUD : "es de"
    CLIENTE ||--o{ SOLICITUD : crea
    SEDE ||--o{ SOLICITUD : "en"
    PUESTO_CONTRATO ||--o{ TURNO : genera
    SOLICITUD ||--o{ TURNO : genera
    TRABAJADOR ||--o{ TURNO : "asignado a"
    SEDE ||--o{ TURNO : "en"
    TURNO ||--o| MARCACION : registra
    TURNO ||--o{ NOVEDAD : tiene
    TURNO ||--o| CALIFICACION : recibe
    SEDE ||--o{ INSPECCION : recibe
    TRABAJADOR ||--o{ DOCUMENTO : tiene
    TRABAJADOR ||--o{ AUSENCIA : registra
    TRABAJADOR ||--o{ HABILIDAD_TRABAJADOR : tiene
    CLIENTE ||--o{ FACTURA : recibe
    FACTURA ||--o{ ITEM_FACTURA : contiene
    FACTURA ||--o{ PAGO : recibe
```

### Campos clave

| Entidad | Campos principales |
|---|---|
| **usuario** | id, email, telefono, password_hash, rol, activo |
| **cliente** | id, tipo (`hogar`/`empresa`), nombre_razon_social, tipo_doc, num_doc, email_facturacion, telefono |
| **sede** | id, cliente_id, nombre, direccion, ciudad, barrio, lat, lng, indicaciones_acceso, area_m2 |
| **tipo_servicio** | id, nombre, descripcion, modalidad (`hora`/`jornada`/`mensual`), incluye_insumos |
| **tarifa** | id, tipo_servicio_id, ciudad, valor, recargo_dominical, recargo_nocturno, vigente_desde |
| **contrato** | id, cliente_id, sede_id, tipo (`b2b`/`plan_hogar`), fecha_inicio, fecha_fin, valor_mensual, estado |
| **puesto_contrato** | id, contrato_id, tipo_servicio_id, dias_semana, hora_inicio, hora_fin, cantidad_personas |
| **solicitud** | id, cliente_id, sede_id, tipo_servicio_id, fecha, hora_inicio, duracion_h, valor_cotizado, estado, observaciones |
| **turno** | id, trabajador_id (nullable = sin cubrir), sede_id, origen (`contrato`/`solicitud`), puesto_contrato_id, solicitud_id, fecha, hora_inicio, hora_fin, estado |
| **marcacion** | id, turno_id, entrada_at, entrada_lat/lng, salida_at, salida_lat/lng, foto_url |
| **novedad** | id, turno_id, tipo, descripcion, reportada_por, estado, turno_reemplazo_id |
| **calificacion** | id, turno_id, puntaje, comentario |
| **inspeccion** | id, sede_id, supervisor_id, fecha, checklist_json, puntaje, fotos |
| **trabajador** | id, usuario_id, nombres, apellidos, num_doc, fecha_nacimiento, telefono, direccion, zona, tipo_contrato, salario_base, fecha_ingreso, eps, afp, arl, caja, estado |
| **documento** | id, trabajador_id, tipo, archivo_url, fecha_vencimiento |
| **ausencia** | id, trabajador_id, tipo, fecha_inicio, fecha_fin, soporte_url |
| **habilidad_trabajador** | trabajador_id, habilidad |
| **factura** | id, cliente_id, contrato_id, periodo, subtotal, iva, total, estado, cufe (DIAN) |
| **pago** | id, factura_id, metodo, referencia_pasarela, valor, fecha, estado |

---

## 5. Flujos principales

### 5.1 Hogar solicita un servicio puntual
```mermaid
sequenceDiagram
    actor H as Cliente hogar
    participant S as Sistema
    actor C as Coordinador
    actor T as Trabajador
    H->>S: Crea solicitud (sede, servicio, fecha, horas)
    S->>H: Cotización y pago en línea
    H->>S: Paga
    S->>C: Solicitud confirmada, sugerencias de trabajadores
    C->>S: Asigna trabajador (crea turno)
    S->>H: Notifica nombre y foto del trabajador
    S->>T: Notifica nuevo turno
    T->>S: Marca llegada (GPS)
    S->>H: "Tu servicio inició"
    T->>S: Marca salida
    S->>H: Pide calificación
    H->>S: Califica
```

### 5.2 Edificio con contrato mensual
1. Comercial registra cliente + sede + contrato con sus **puestos** (ej. 2 personas L–V 6–14).
2. Al activar el contrato, el sistema **genera turnos** para las próximas N semanas (sin trabajador).
3. Coordinador asigna trabajadores fijos a cada puesto (asignación recurrente).
4. Diario: marcación de asistencia; si alguien no llega → alerta → reemplazo.
5. Fin de mes: factura al cliente + reporte de asistencia + soportes de seguridad social de las personas asignadas.

### 5.3 Inasistencia / reemplazo
1. Trabajador reporta incapacidad (o no marca llegada a tiempo → alerta automática).
2. Se registra novedad y ausencia; el turno queda **sin cubrir**.
3. Sistema sugiere reemplazos disponibles cercanos.
4. Coordinador reasigna; se notifica a cliente y reemplazo.

---

## 6. Aplicaciones / interfaces

| Interfaz | Usuarios | Tipo sugerido |
|---|---|---|
| **Backoffice web** | Administrador, coordinador, supervisor, talento humano | Web (escritorio) |
| **Portal cliente** | Hogares y administradores de edificios | Web responsive (luego app) |
| **App trabajador** | Aseadores | Web móvil/PWA (marcación con GPS, agenda) — simple, pocos datos móviles |

---

## 7. Integraciones externas (no construir desde cero)

| Necesidad | Opción |
|---|---|
| Pagos en línea | Wompi, ePayco, Mercado Pago |
| Facturación electrónica DIAN | Proveedor tecnológico habilitado (Siigo, Alegra, etc.) vía API |
| Nómina electrónica DIAN | Mismo proveedor de nómina (se exporta pre-nómina) |
| WhatsApp | WhatsApp Business API (vía Meta o un BSP como Twilio) |
| Mapas / geolocalización | Google Maps o OpenStreetMap |
| Archivos (documentos, fotos) | Almacenamiento de objetos (S3 o equivalente) |

---

## 8. Alcance por fases

**Fase 1 — MVP (operación básica)**
- Seguridad y roles
- Clientes y sedes
- Catálogo y tarifas
- Trabajadores (sin documentos avanzados)
- Contratos B2B y solicitudes B2C
- Agenda y asignación manual
- Asistencia (marcación con GPS)
- Novedades y reemplazos básicos

**Fase 2 — Cobro y calidad**
- Facturación + pagos en línea
- Calificaciones e inspecciones
- Notificaciones por WhatsApp
- Portal cliente B2B (asistencia, facturas)

**Fase 3 — Personal y optimización**
- Documentos con vencimiento y ausencias
- Pre-nómina y soportes de seguridad social
- Sugerencias inteligentes de asignación (cercanía, historial)
- Reportes de margen por contrato y tablero gerencial

---

## 9. Decisiones pendientes
- Stack tecnológico (backend, frontend, base de datos).
- ¿Ciudad(es) de lanzamiento? (afecta tarifas y zonas).
- ¿Arrancar con B2B, B2C o ambos?
- ¿Proveedor de facturación/nómina electrónica que ya use la empresa?

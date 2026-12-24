# Base de datos de Alveo

Diseño propuesto para PostgreSQL en Supabase. Todavía no hay migraciones. Vuelve al [README](../README.md).

## Convenciones

- Llave primaria `uuid default gen_random_uuid()`.
- `negocio_id uuid not null` en toda tabla de negocio. En las tablas de abajo no se repite.
- Dinero en `numeric(10,2)`; momentos en `timestamptz`; días en `date`. Zona horaria del negocio: `America/Guayaquil`.
- Nombres en español y `snake_case`.
- Los catálogos usan `activo`; los movimientos usan `anulado`, `motivo_anulacion`, `anulado_por` y `anulado_en`.
- El precio se copia al registrar la operación, para que un cambio de tarifa no altere el historial.

## Tablas comunes

| Tabla | Contenido |
|---|---|
| **whatsapp_numeros / ia_configuracion** | Un número por negocio e IA apagada; definición en Seguridad §2 e IA |
| **negocios** | nombre, slug, logo_url, colores, direccion, whatsapp, correo, razon_social, ruc, zona_horaria, activo |
| **modulos / negocio_modulos** | Módulos contratados por cada negocio |
| **perfiles** | id (= auth.users.id), negocio_id, nombre, rol, activo |
| **horario_atencion / excepciones_horario** | Horario semanal, feriados y cierres |
| **contactos** | nombre, celular, interes, mensaje, consentimiento_id, estado |
| **consentimientos** | titular, finalidad, version_politica, aceptado_en, retirado_en |
| **auditoria** | usuario_id, accion, tabla, registro_id, detalle jsonb, creado_en — **solo insert, desde funciones**; definición en Seguridad §4 |
| **intentos_login / limites_peticiones** | Bloqueo de acceso y límites de uso |
| **avisos** | tipo, canal, destinatario, datos, clave_unica, estado, intentos, enviado_en |
| **conversaciones / mensajes** | Historial del agente y estado `bot` o `humano`; `wa_message_id` único |

## Tablas propias

| Tabla | Campos principales |
|---|---|
| **sillones** | nombre, activo |
| **profesionales** | perfil_id, nombre, especialidad, activo |
| **tratamientos** | nombre, precio, duracion_min, visible_en_web, activo |
| **pacientes** | nombre, celular, correo, documento (opcional), fecha_nacimiento, representante, consentimiento_id |
| **citas** | paciente_id, sillon_id, profesional_id, tratamiento_id, periodo tstzrange, estado (`pendiente` / `confirmada` / `atendida` / `no_asistio` / `cancelada`), origen (`web` / `panel` / `whatsapp`) |
| **fichas** | paciente_id, antecedentes, alergias — **solo rol clínico** |
| **odontogramas** | paciente_id, version, creado_por, creado_en — **solo insert** |
| **odontograma_piezas** | odontograma_id, pieza (FDI), cara, estado |
| **evoluciones** | cita_id, nota, creado_por, creado_en — **solo insert** |
| **presupuestos** | paciente_id, odontograma_id, total, vigente_hasta, estado |
| **presupuesto_items** | presupuesto_id, tratamiento_id, pieza, precio |
| **abonos** | presupuesto_id, monto, metodo_pago, anulado, motivo_anulacion |
| **insumos** | nombre, unidad, stock_minimo |
| **insumo_lotes** | insumo_id, lote, vence, stock |

## Relaciones

```mermaid
erDiagram
  negocios ||--o{ sillones : tiene
  negocios ||--o{ profesionales : emplea
  negocios ||--o{ pacientes : atiende
  pacientes ||--o{ citas : agenda
  sillones ||--o{ citas : ocupa
  profesionales ||--o{ citas : atiende
  tratamientos ||--o{ citas : define
  pacientes ||--|| fichas : tiene
  pacientes ||--o{ odontogramas : versiona
  odontogramas ||--|{ odontograma_piezas : detalla
  odontogramas ||--o{ presupuestos : genera
  presupuestos ||--|{ presupuesto_items : incluye
  presupuestos ||--o{ abonos : recibe
  insumos ||--o{ insumo_lotes : guarda
```

## La regla principal, en la base

> Un sillón y un profesional nunca tienen dos citas a la misma hora.

Las restricciones de abajo necesitan la extensión `btree_gist`:

```sql
create extension if not exists btree_gist;

create table citas (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references negocios(id),
  sillon_id uuid not null,
  profesional_id uuid not null,
  periodo tstzrange not null check (not isempty(periodo)),
  estado text not null default 'pendiente'
    check (estado in ('pendiente','confirmada','atendida','no_asistio','cancelada')),
  constraint sillon_sin_cruce exclude using gist
    (sillon_id with =, periodo with &&) where (estado <> 'cancelada'),
  constraint profesional_sin_cruce exclude using gist
    (profesional_id with =, periodo with &&) where (estado <> 'cancelada')
);
```

Si dos personas reservan el mismo espacio a la vez, la base acepta la primera y rechaza la segunda.

## Funciones

El dinero, el stock y los cupos solo cambian mediante funciones. Cada una valida el rol, aplica la regla y escribe en `auditoria`.

| Función | Qué hace |
|---|---|
| `horarios_disponibles(tratamiento, fecha)` | Devuelve los espacios libres según sillón, profesional y duración |
| `reservar_cita(datos)` | Valida, crea el paciente si no existe y registra la cita |
| `guardar_odontograma(paciente, piezas)` | Crea una versión nueva; no edita la anterior |
| `generar_presupuesto(odontograma)` | Copia los precios vigentes del tarifario |
| `registrar_abono(presupuesto, monto, metodo)` | Suma al saldo y deja auditoría |

## Permisos (RLS)

RLS va activado en todas las tablas desde su creación. Ejemplo del patrón:

```sql
create function mi_negocio() returns uuid
language sql stable security definer set search_path = '' as $$
  select negocio_id from public.perfiles
  where id = (select auth.uid()) and activo
$$;

create function mi_rol() returns text
language sql stable security definer set search_path = '' as $$
  select rol from public.perfiles
  where id = (select auth.uid()) and activo
$$;

alter table citas enable row level security;

create policy citas_lectura on citas for select
  using (negocio_id = (select mi_negocio())
         and (select mi_rol()) in ('recepcion','clinico','gerencia'));

-- Sin políticas de insert, update ni delete: solo cambian mediante funciones

-- La ficha solo la lee el rol clínico
alter table fichas enable row level security;
create policy fichas_clinico on fichas for select
  using (negocio_id = (select mi_negocio()) and (select mi_rol()) = 'clinico');
```

Como en GymOS, para los roles con dos pasos estas funciones deben devolver `null` si la sesión no completó el segundo factor (`aal2`).

- Las vistas públicas `web_*` exponen solo columnas elegidas, sin costos ni datos personales.
- El usuario `anon` no lee ninguna tabla directamente.
- Toda función `security definer` fija su `search_path` y revoca `execute` a `public`.

## Tareas programadas

| Cuándo | Qué hace |
|---|---|
| Cada minuto | `enviar-avisos` toma los avisos pendientes; `clave_unica` evita duplicados |
| Cada día, 03:00 | Respaldo cifrado con `pg_dump` fuera de Supabase |
| Cada día, 04:00 | Limpieza: vencimientos, direcciones IP y datos que ya cumplieron su plazo |

## Pruebas mínimas

- Dos operaciones simultáneas no rompen la regla principal.
- Un usuario de otro negocio no lee ni modifica nada.
- Cada rol accede solo a lo que indica la tabla de roles del README.
- Una función pública con token vencido o usado no devuelve datos.

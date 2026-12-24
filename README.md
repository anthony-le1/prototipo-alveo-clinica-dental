# Alveo

Sistema web para clínicas dentales: **sitio público con agenda en línea**, **panel clínico** (agenda, pacientes, odontograma, presupuestos e insumos) y **agente de WhatsApp**.

**Estado:** prototipo visual terminado · sistema en diseño, todavía sin construir · **Actualizado:** 2026-12-24

![Portada de Alveo](docs/portada.jpg)

**Stack:** Next.js (App Router) · TypeScript · Tailwind · shadcn/ui · Supabase (PostgreSQL, RLS, Auth, Storage, Edge Functions) · Vercel

## Documentación

- [Base de datos](docs/BASE-DE-DATOS.md): tablas, reglas, permisos y funciones
- [Decisiones](docs/DECISIONES.md): qué se propone, por qué y qué falta preguntar
- [Prototipo](docs/PROTOTIPO.md): cómo abrirlo, manual de uso y créditos

## Qué resuelve

Hoy la agenda se lleva en cuaderno o por WhatsApp: hay dobles reservas, pacientes que no llegan y presupuestos que nadie sigue.

**La regla que no se puede romper:** un sillón y un profesional nunca tienen dos citas a la misma hora.

## Pilares

1. **La agenda no se cruza.** Lo garantiza la base de datos, no la pantalla.
2. **La ficha clínica es dato de salud.** Tiene permisos propios, separados de la agenda y de la caja.
3. **El odontograma guarda historia.** Cada visita crea una versión; las anteriores no se modifican.
4. **Listo para más de un cliente.** Toda tabla de negocio lleva `negocio_id`. Aunque se empiece con una sola clínica, queda listo para vender el mismo sistema a otra.
5. **Nada se borra.** Los registros se desactivan o se anulan con motivo. La excepción es el derecho de eliminación de datos personales, que se anonimizan.

## Arquitectura

```mermaid
flowchart LR
  subgraph Personas
    P0["Paciente"]
    U0["Recepción"]
    U1["Odontólogo"]
    U2["Gerencia"]
    W["Usuario de WhatsApp"]
  end
  subgraph Vercel["Vercel · Next.js"]
    SITIO["Sitio público<br/>Server Components"]
    PROXY["proxy.ts<br/>sesión y CSP"]
    PANEL["Panel privado<br/>TanStack Query"]
  end
  subgraph Supabase
    AUTH["Auth<br/>sesión y dos pasos"]
    DB[("PostgreSQL<br/>RLS, vistas web_*, funciones")]
    ST["Storage"]
    EFC["Edge Function<br/>solicitudes-web"]
    EFW["Edge Function<br/>whatsapp-webhook"]
    EFN["Edge Function<br/>enviar-avisos"]
    CRON["pg_cron"]
  end
  subgraph Terceros
    META["WhatsApp Cloud API"]
    RES["Resend"]
    TS["Turnstile"]
  end
  P0 --> SITIO
  U0 --> PROXY
  U1 --> PROXY
  U2 --> PROXY
  W --> META --> EFW --> DB
  EFW --> META
  SITIO -->|solo vistas web_*| DB
  SITIO --> EFC --> DB
  EFC -->|verifica| TS
  PROXY --> PANEL
  PANEL --> AUTH
  PANEL -->|RLS y funciones| DB
  PANEL --> ST
  CRON --> EFN
  DB --> EFN
  EFN --> META
  EFN --> RES
```

### Cómo se conecta cada pieza

| De | A | Por dónde | Protección |
|---|---|---|---|
| Sitio público | PostgreSQL | Vistas `web_*`, solo lectura | Sin costos ni datos personales |
| Sitio público | Edge Function `solicitudes-web` | Server Action: reservas, contactos y enlaces seguros | Turnstile, límite por IP y tokens que vencen |
| Panel | PostgreSQL | `supabase-js` con la sesión del usuario | RLS por negocio y por rol |
| Panel | Funciones SQL | `rpc()` | Validan rol, reglas y dejan auditoría |
| WhatsApp | Edge Function `whatsapp-webhook` | Webhook de Meta | Firma HMAC verificada |
| PostgreSQL | Edge Function `enviar-avisos` | Cola en tabla y `pg_cron` | Secreto en Vault; un aviso no se envía dos veces |
| GitHub | Vercel y Supabase | Integración continua | Migraciones versionadas; nada a mano en producción |

### Flujo principal

```mermaid
sequenceDiagram
  actor A as Paciente
  participant N as Next.js
  participant B as PostgreSQL
  participant E as enviar-avisos
  participant C as WhatsApp o correo
  A->>N: elige tratamiento y horario
  N->>N: valida los datos con Zod
  N->>B: reservar_cita()
  B->>B: revisa permisos y reglas
  alt No cumple la regla
    B-->>N: error controlado
    N-->>A: explica qué pasó y ofrece otra opción
  else Todo correcto
    B-->>N: resultado
    Note over B: guarda y audita
    B->>E: aviso pendiente en la cola
    E->>C: envía una sola vez
  end
  Note over A,C: la cita queda pendiente · confirmación y recordatorio 24 h antes
```

## Tecnologías

| Necesidad | Herramienta | Por qué |
|---|---|---|
| Sitio y panel | Next.js + TypeScript | Un solo lenguaje, buen SEO y vista previa al compartir por WhatsApp |
| Estilos | Tailwind CSS + shadcn/ui | Los colores del prototipo pasan a variables del tema |
| Datos en el panel | supabase-js + TanStack Query | Caché, reintentos y estados de carga |
| Formularios | React Hook Form + Zod | La misma validación en el navegador y en el servidor |
| Base de datos | PostgreSQL en Supabase | Permisos por fila y restricciones que impiden cruces |
| Archivos | Supabase Storage | Buckets públicos y privados con enlaces temporales |
| Tareas | pg_cron + Edge Functions | Avisos y limpieza sin un servidor propio |
| Correo | Resend | Avisos y recuperación de contraseña |
| WhatsApp | WhatsApp Business Cloud API | Canal oficial; menú y palabras clave, sin IA al inicio |
| Pruebas | Node test, pgTAP y Playwright | Cálculos, permisos y flujos completos |

Se usan las mismas versiones mayores que GymOS para compartir código y no mantener dos formas de hacer lo mismo.

### Qué se reutiliza de GymOS

- Migración base: perfiles, permisos por rol, auditoría, consentimientos y límites de peticiones.
- `src/proxy.ts`: sesión, cabeceras y CSP con nonce.
- Acceso: bloqueo tras 3 intentos, dos pasos (TOTP) y recuperación de contraseña.
- Formulario de contacto con Turnstile y consentimiento.
- Agente de WhatsApp: `supabase/functions/_shared/agente.ts` y el webhook con firma verificada.
- Integración continua: lint, formato, tipos, build y auditoría de dependencias.

## Módulos

| Módulo | Qué hace | Fase |
|---|---|---|
| Agenda y disponibilidad | Sillones, profesionales, duración por tratamiento, citas en línea | MVP |
| Pacientes | Datos de contacto, consentimiento, historial de citas | MVP |
| Ficha y odontograma | Estados por pieza (notación FDI), evoluciones versionadas | MVP |
| Presupuestos | Se generan desde el odontograma, con vigencia y seguimiento | MVP |
| Recordatorios | Aviso 24 h antes y confirmación | MVP |
| Insumos | Lote, vencimiento, stock mínimo y consumo por procedimiento | Fase 2 |
| Pagos en cuotas | Abonos y saldo por presupuesto | Fase 2 |
| Escaneo 3D | Modelo de la arcada por visita | Futuro |

## Roles

| Rol | Alcance |
|---|---|
| **Paciente** | Reserva en el sitio, sin cuenta. No ve su ficha en línea en la versión 1. |
| **Recepción** | Agenda, pacientes (datos de contacto) y cobros. **No ve la ficha clínica.** |
| **Odontólogo** | Su agenda, la ficha y el odontograma de sus pacientes, presupuestos. |
| **Gerencia** | Configuración, tarifario, insumos, usuarios y reportes. No accede a la ficha clínica salvo que también atienda. |

## Modelo de datos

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

Las tablas comunes (perfiles, auditoría, consentimientos y conversaciones) y el detalle de campos están en [Base de datos](docs/BASE-DE-DATOS.md).

### Estados de `citas`

```mermaid
stateDiagram-v2
  [*] --> pendiente
  pendiente --> confirmada : responde el recordatorio
  confirmada --> atendida
  confirmada --> no_asistio
  pendiente --> cancelada
  confirmada --> cancelada
  atendida --> [*]
```

## Seguridad y datos personales

**Acceso**
- Tres capas: `proxy.ts`, verificación en el servidor y RLS.
- Sin registro público: los usuarios entran por invitación. Bloqueo de 15 minutos tras 3 intentos y dos pasos para gerencia y rol clínico.
- Los secretos viven en Vercel y en Supabase, nunca en el repositorio ni en el navegador.

**Datos personales**
- La ficha, el odontograma y las alergias son **datos de salud**: piden consentimiento expreso, acceso solo al rol clínico y registro de quién los consultó.
- Los mensajes de WhatsApp y los correos **no llevan** diagnóstico ni tratamiento, solo fecha y hora.
- Los menores se registran con su representante.
- Antes de cargar pacientes reales, un abogado debe revisar el consentimiento, el tiempo de conservación de la historia clínica y el alojamiento fuera del país.
- Consentimiento separado por finalidad y sin marcar por defecto, según la Ley Orgánica de Protección de Datos Personales.

Esto es una guía técnica, no asesoría legal.

## Ambientes y costos

| Servicio | Al inicio | Con cliente |
|---|---|---|
| Vercel | Hobby, solo para demostraciones | Pro, porque Hobby no admite uso comercial |
| Supabase | Local con Docker; nube gratis para la demo | Pro, desde $25 al mes |
| Resend | Plan gratuito | Según volumen |
| WhatsApp | Número de prueba de Meta | Meta cobra por mensaje; lo paga la clínica |
| Dominio | Subdominio de Vercel | A nombre de la clínica |

- **Supabase gratis permite 2 proyectos activos por cuenta y pausa los que pasan una semana sin uso.** Por eso se desarrolla en local y solo se sube a la nube el que se va a mostrar o vender. [Precios](https://supabase.com/pricing)
- **Desde el 1 de octubre de 2026, Meta también cobra las respuestas dentro de la ventana de 24 horas.** El agente debe responder en pocos mensajes y hay que incluir ese costo en la propuesta. [Precios de WhatsApp](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing)

Precios revisados el 2026-12-24; confírmalos antes de cotizar.

## Estructura prevista

```text
src/
  app/(sitio)/            Sitio público
  app/panel/(privado)/    Panel, una carpeta por módulo
  components/             Interfaz compartida
  lib/                    Validaciones, fechas, dinero y clientes de Supabase
  proxy.ts                Sesión y cabeceras
supabase/
  migrations/             Cambios de la base, versionados
  functions/              solicitudes-web · whatsapp-webhook · enviar-avisos
  tests/                  Pruebas de permisos y reglas
docs/                     Esta documentación
```

Hoy la raíz contiene el prototipo. En la S0 se mueve a `docs/prototipo/` y queda como guía visual, igual que en GymOS.

## Plan de construcción

| Fase | Entrega | Se da por terminada cuando |
|---|---|---|
| S0 · Cimientos | Next.js, Supabase local, migración base, CI y cabeceras de seguridad | El proyecto compila y las políticas RLS pasan sus pruebas |
| S1 · Acceso | Login, dos pasos, roles, invitación de usuarios y auditoría | Un rol sin permiso no entra ni por la API |
| S2 · Sitio y tarifario | Sitio con tratamientos, precios y horario | La clínica cambia un precio y se ve en la web |
| S3 · Agenda | Sillones, profesionales, disponibilidad y reserva en línea | Dos reservas simultáneas del mismo espacio: solo entra una |
| S4 · Pacientes y ficha | Datos, consentimiento, ficha con permisos clínicos | Recepción no puede leer la ficha ni por la API |
| S5 · Odontograma y presupuestos | Versiones, presupuesto y abonos | Una versión anterior no se puede cambiar |
| S6 · WhatsApp y recordatorios | Agente y aviso 24 h antes | Sin recordatorios duplicados |
| S7 · Cierre | Pruebas completas, OWASP ZAP, accesibilidad, respaldo y manuales | Restaurar un respaldo funciona |

Las fechas se definen cuando un cliente confirme. Hasta entonces solo se usan datos ficticios.

**Fuera de la versión 1:** facturación electrónica, pagos en línea y aplicación móvil nativa.

## Ver el prototipo

```bash
python -m http.server 8000
```

Abre `http://localhost:8000`. El manual de uso está en [Prototipo](docs/PROTOTIPO.md).

---

Proyecto privado de Anthony L.

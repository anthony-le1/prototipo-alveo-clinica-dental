# Alveo

Sistema web para clínicas dentales: **sitio público con agenda en línea**, **panel clínico** (agenda, pacientes, odontograma, presupuestos e insumos) y **agente de WhatsApp**.

**Estado:** S6 y S7 (parcial) hechos: recordatorios, limpieza, respaldo y manual; sobre S5 (presupuestos), S4 (ficha y odontograma demo), sobre S3 (agenda sin cruces), S2 (sitio con precios editables) y S1 (acceso); prototipo visual en `docs/prototipo/` · **Actualizado:** 2026-12-25

![Portada de Alveo](docs/portada.jpg)

**Stack:** Next.js (App Router) · TypeScript · Tailwind · shadcn/ui · Supabase (PostgreSQL, RLS, Auth, Storage, Edge Functions) · Vercel

## Contenido

[Qué resuelve](#qué-resuelve) · [Pilares](#pilares) · [Diseño](#diseño) · [Arquitectura](#arquitectura) · [Tecnologías](#tecnologías) · [Módulos](#módulos) · [Roles](#roles) · [Modelo de datos](#modelo-de-datos) · [Seguridad](#seguridad-y-datos-personales) · [Costos](#ambientes-y-costos) · [Plan](#plan-de-construcción)

**En archivos aparte**

- [Base de datos](docs/BASE-DE-DATOS.md): tablas, reglas, permisos y funciones
- [Decisiones](docs/DECISIONES.md): qué se propone, por qué y qué falta preguntar
- [Seguridad](docs/SEGURIDAD.md): aislamiento, auditoría, respaldos e incidentes
- [Cumplimiento](docs/CUMPLIMIENTO.md): datos personales, obligaciones y lista previa a la primera venta
- [IA](docs/IA.md): qué puede hacer un modelo, qué no y qué exige activarlo
- [Contrato, borrador](docs/legal/CONTRATO-BORRADOR.md): para revisar con un abogado
- [CLAUDE.md](CLAUDE.md): reglas para trabajar en este repositorio
- [Prototipo](docs/PROTOTIPO.md): cómo abrirlo, manual de uso y créditos

**Alcance sin definir.** Puede venderse como página web, como web con agente de WhatsApp o como sistema con panel. Este README describe el alcance completo; los [niveles](docs/CUMPLIMIENTO.md) indican qué cambia.

## Qué resuelve

Hoy la agenda se lleva en cuaderno o por WhatsApp: hay dobles reservas, pacientes que no llegan y presupuestos que nadie sigue.

**La regla que no se puede romper:** un sillón y un profesional nunca tienen dos citas a la misma hora.

## Pilares

1. **La agenda no se cruza.** Lo garantiza la base de datos, no la pantalla.
2. **La ficha clínica es dato de salud.** Tiene permisos propios, separados de la agenda y de la caja.
3. **El odontograma guarda historia.** Cada visita crea una versión; las anteriores no se modifican.
4. **Listo para más de un cliente.** Toda tabla de negocio lleva `negocio_id`. Aunque se empiece con una sola clínica, queda listo para vender el mismo sistema a otra.
5. **Nada se borra.** Los registros se desactivan o se anulan con motivo. La excepción es el derecho de eliminación de datos personales, que se anonimizan.

## Diseño

> El prototipo es la referencia visual. Esta sección describe cómo es hoy y se actualiza cuando algo cambie. Si no coinciden, manda lo que diga el [registro de cambios](#registro-de-cambios-de-diseño); si el cambio no está anotado, manda el prototipo.

![Animación de la portada de Alveo](docs/pantallas/animacion.gif)

El GIF va a 5 cuadros por segundo para que pese poco; en el prototipo el movimiento es fluido.

**Estilo:** Minimalismo editorial, claro y clínico. Transmite calma: marfil, azul verdoso y mucho aire. Nada de blanco de hospital ni de sonrisas de catálogo.

**Frase de portada:** Una sonrisa, sin **prisa.**

### Color

![Paleta de Alveo](docs/pantallas/paleta.svg)

| Nombre | Valor | Dónde se usa |
|---|---|---|
| `fondo` | `#F6F4EF` | Fondo general, marfil |
| `superficie` | `#E7EDEF` | Secciones alternas y piezas del odontograma |
| `superficie-2` | `#DBE4E7` | Selección y bloques de la agenda |
| `tinta` | `#141A18` | Texto, botón principal y pestaña activa |
| `tinta-suave` | `#4C5651` | Texto secundario |
| `línea` | `#CCD7DA` | Separadores |
| `borde-control` | `#7A8C90` | Bordes de campos y botones |
| `acento` | `#1E6A74` | Azul verdoso: enlaces, foco y selección |
| `detalle` | `#B0714A` | Cobre: solo rótulos y cifras grandes |

Contraste calculado con la fórmula de WCAG 2.2:

| Uso | Colores | Contraste | Resultado |
|---|---|---|---|
| Texto | `#141A18` sobre `#F6F4EF` | 16,0:1 | Cumple para texto |
| Texto secundario | `#4C5651` sobre `#F6F4EF` | 6,9:1 | Cumple para texto |
| Botón principal | `#F6F4EF` sobre `#141A18` | 16,0:1 | Cumple para texto |
| Acento | `#1E6A74` sobre `#F6F4EF` | 5,6:1 | Cumple para texto |
| Detalle | `#B0714A` sobre `#F6F4EF` | 3,6:1 | Texto grande y detalles, no párrafos |
| Borde de control | `#7A8C90` sobre `#F6F4EF` | 3,1:1 | Cumple para controles |

### Tipografía

| Uso | Familia | Peso | Medida |
|---|---|---|---|
| Título de portada | Inter | 300, con la palabra clave en 700 | `clamp(2.6rem, 7.4vw, 6.3rem)`, interlineado 1.02, espaciado −0.035em |
| Títulos interiores y logotipo | Playfair Display | 400 y 500 | h1 `clamp(2.75rem, 6vw, 5rem)` · h2 `clamp(2rem, 4vw, 3.25rem)`, interlineado 1.1, espaciado −0.018em |
| Texto, tablas y formularios | Inter | 400 y 500 | `1.0625rem`, interlineado 1.7; tablas `0.9375rem` |

En el sistema se cargan con `next/font`, sin pedirlas a Google desde el navegador.

### Formas y espacios

| Elemento | Valor |
|---|---|
| Radio de botones, cajas y campos | 2 px |
| Radio en la portada | Tarjeta de 20 px |
| Botón de portada | Píldora, `999px` |
| Espacio entre secciones | `clamp(72px, 10vw, 180px)` |
| Retícula | 12 columnas, 24 px de separación |
| Menú | 76 px de alto; transparente sobre la foto y con fondo al bajar |
| Bordes | Líneas de 1 px; sin sombras dentro del sitio y del panel |
| Cortes de pantalla | 1180, 980, 860, 640 y 520 px |

### Portada

Foto a pantalla completa de una paciente en consulta, con velo azul petróleo. Título abajo a la izquierda. A la derecha, tarjeta de cristal **Agenda en línea** con tratamiento, fecha y profesional: cada fila cambia al tocarla y el precio se actualiza.

Tarjeta de cristal: degradado blanco de 20 % a 5 % sobre `rgba(14, 10, 7, 0.38)`, desenfoque de 22 px con saturación 1.6, borde blanco al 30 % y sombra `0 26px 60px`. Mide 268 px de ancho. Solo se usa sobre fotos.

### Pantallas

**Sitio público**

| | |
|---|---|
| ![Especialidades de Alveo](docs/pantallas/02-especialidades.jpg)<br/>**Especialidades.** Tres servicios con foto y duración | ![Recorrido de Alveo](docs/pantallas/03-recorrido.jpg)<br/>**Recorrido.** Arcada de 32 piezas que se revisa y se trata |
| ![Reserva de Alveo](docs/pantallas/04-reserva.jpg)<br/>**Reserva.** Tres pasos con horarios disponibles |  |

**Panel de gestión**

| | |
|---|---|
| ![Resumen de Alveo](docs/pantallas/05-panel-dash.jpg)<br/>**Resumen.** Indicadores, próximas citas y alertas | ![Agenda de Alveo](docs/pantallas/06-panel-agenda.jpg)<br/>**Agenda.** Un carril por sillón |
| ![Pacientes de Alveo](docs/pantallas/07-panel-pac.jpg)<br/>**Pacientes.** Búsqueda, última visita y plan | ![Odontograma de Alveo](docs/pantallas/08-panel-clin.jpg)<br/>**Odontograma.** Notación FDI; se marca pieza por pieza |
| ![Presupuestos de Alveo](docs/pantallas/09-panel-pres.jpg)<br/>**Presupuestos.** Vigencia y seguimiento | ![Insumos de Alveo](docs/pantallas/10-panel-inv.jpg)<br/>**Insumos.** Lote, nivel y consumo |

El **recorrido** tiene cinco actos que avanzan con el desplazamiento: La primera consulta → El diagnóstico → El plan de tratamiento → El tratamiento → El alta. Una cifra a la izquierda cambia con cada acto.

### Componentes

| Componente | Cómo es |
|---|---|
| **Menú** | Logotipo a la izquierda, enlaces al centro e interruptor **Sitio / Panel** a la derecha |
| **Botón principal y secundario** | Relleno sólido y solo borde; `0.875rem`, espaciado 0.08em, 16 × 32 px de relleno |
| **Indicador** | Rótulo pequeño en mayúsculas, cifra en Playfair Display y nota debajo; separados por líneas |
| **Tabla** | Encabezado de `0.625rem` en mayúsculas con espaciado 0.16em; filas con línea inferior |
| **Estado** | Glifo y texto juntos, nunca solo color |
| **Panel lateral** | Entra desde la derecha en 0,5 s, hasta 460 px de ancho, con acciones al pie |
| **Menú del panel** | Columna fija a la izquierda, agrupada por área y con contadores |
| **Fondo** | Dibujo lineal del rubro muy tenue detrás del contenido |
| **Odontograma** | 32 piezas en dos arcadas; el hallazgo se distingue por forma y por fondo |

### Movimiento

| Qué se mueve | Cuándo | Cómo | Técnica |
|---|---|---|---|
| **Destello en la sonrisa** | Cada 6 s | Tres brillos, uno tras otro, de 0,9 s cada uno | Canvas · `js/portada-animada.js` |
| **Título de portada** | Al cargar | Cada línea sube desde abajo en 1,05 s, con 0,16 s entre líneas | CSS |
| **Tarjeta o barra de portada** | Al cargar | Sube 22 px y aparece en 1 s, a los 1,25 s | CSS |
| **Foto de portada** | Al cargar | Acercamiento lento durante 22 s, una sola vez | CSS |
| **Títulos de sección** | Al llegar a ellos | Suben palabra por palabra, con 42 ms entre palabras | JS + CSS |
| **Recorrido** | Al desplazarse | La ilustración SVG avanza con el dedo o la rueda, sin tiempo fijo | JS + SVG |
| **Desplazamiento** | Siempre | Suave, con inercia | Lenis |
| **Botones y enlaces** | Al pasar el cursor | Cambio de fondo u opacidad en 0,3 s; el de portada sube 2 px | CSS |

- **Curva:** `cubic-bezier(.22, 1, .36, 1)`: arranca rápido y frena suave.
- **Movimiento reducido:** portada fija, sin destello, y título visible desde el inicio.
- **Rendimiento:** la animación de la portada se detiene cuando sale de la pantalla.

### Agente de WhatsApp

| | |
|---|---|
| ![Alveo en celular](docs/pantallas/celular-portada.jpg) | ![Agente de WhatsApp de Alveo en celular](docs/pantallas/celular-whatsapp.jpg) |

- **Posición:** abajo a la derecha. No oscurece ni tapa la página; el mismo botón abre y cierra.
- **Botón:** círculo de 54 px, verde `#25D366`.
- **Ventana:** 304 × 448 px como máximo, radio de 18 px; en celular, 276 px de ancho.
- **Verde de WhatsApp** `#008069` en la cabecera y en los mensajes de la persona, con texto blanco.
- **Colores de la marca** en el resto: fondo `#F8F7F3`, texto `#141A18`, mensajes del agente `#E7EDEF` y avisos urgentes `#8C3A2E`.
- **Contenido:** menú con opciones y chat con respuestas por palabras clave.

### Celular y accesibilidad

- Se usa completo en celular: las columnas pasan a una y las tablas se desplazan dentro de su caja.
- Todo se maneja con teclado, con foco visible.
- Ningún estado depende solo del color: lleva texto o glifo.
- Las animaciones decorativas no se anuncian a los lectores de pantalla.

### Cómo pasa el diseño al sistema

Estos son los valores del prototipo con los nombres que usa shadcn/ui. Van en `src/app/globals.css`:

```css
:root {
  --background: #F6F4EF;
  --foreground: #141A18;
  --card: #F6F4EF;
  --card-foreground: #141A18;
  --popover: #F6F4EF;
  --popover-foreground: #141A18;
  --primary: #141A18;
  --primary-foreground: #F6F4EF;
  --secondary: #E7EDEF;
  --secondary-foreground: #141A18;
  --muted: #DBE4E7;
  --muted-foreground: #4C5651;
  --accent: #E7EDEF;
  --accent-foreground: #141A18;
  --border: #CCD7DA;
  --input: #7A8C90;
  --ring: #1E6A74;
  --radius: 2px;

  /* propios de la marca */
  --marca-detalle: #B0714A;
}
```

- Cada componente usa estas variables; ningún color se escribe suelto. Así, cambiar un tono es cambiar una línea.
- Las animaciones en Canvas o WebGL se reutilizan como componentes de cliente que cargan después del texto. Lenis se conserva para el desplazamiento suave.
- El panel no lleva animaciones de portada: ahí importa trabajar rápido.

### Qué se mantiene y qué puede cambiar

**Se mantiene**
- La palabra clave destacada del título y su entrada por líneas.
- Playfair Display para títulos interiores e Inter para lo demás.
- Radios de 2 px dentro del sitio y del panel; formas redondeadas solo en la portada y en WhatsApp.
- Mucho aire, líneas finas y sin sombras en tablas y cajas.
- El destello discreto: es un detalle, no un efecto protagonista.

**Puede cambiar**
- Fotos, textos, precios y datos de ejemplo: hoy son ficticios.
- Nombre, logotipo y color de acento, cuando exista una marca real.
- Orden de las secciones y cantidad de módulos visibles, según lo que contrate el cliente.
- Las tablas en celular: pueden pasar a tarjetas si las pruebas con usuarios lo piden.

### Registro de cambios de diseño

Cada cambio se anota aquí, con su captura actualizada en `docs/pantallas/`.

| Fecha | Cambio | Motivo |
|---|---|---|
| 2026-12-24 | Se documenta el diseño del prototipo | Punto de partida |
| 2026-12-24 | El sitio pasa a Next.js con el mismo CSS. La tarjeta de portada muestra Duración en lugar de Fecha, y se agrega la sección Precios | Los datos salen del tarifario; las fechas llegan con la agenda (S3). Capturas sin actualizar todavía |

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
| Estilos | Tailwind CSS + shadcn/ui | Los valores del [diseño](#cómo-pasa-el-diseño-al-sistema) pasan a variables del tema |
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

**Inteligencia artificial:** apagada por defecto. Se activa por escrito, después de evaluar riesgos.

El detalle está en [Seguridad](docs/SEGURIDAD.md), [Cumplimiento](docs/CUMPLIMIENTO.md) e [IA](docs/IA.md). Es una guía técnica, no asesoría legal.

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

**S0 a S7 (parcial) se hicieron entre el 2026-12-24 y el 2026-12-25** por pedido de Anthony; el avance está en [Estado](docs/ESTADO.md). Lo que falta (WhatsApp con cuenta real, pruebas externas, despliegue) espera a que Anthony lo decida o un cliente confirme, y antes se revisan las preguntas de [Decisiones](docs/DECISIONES.md). Hasta entonces solo se usan datos ficticios.

**Fuera de la versión 1:** facturación electrónica, pagos en línea y aplicación móvil nativa.

## Ver el prototipo

```bash
cd docs/prototipo
python -m http.server 8000
```

Abre `http://localhost:8000`.

## Levantar el sistema en local

Necesita Node 24 y Docker Desktop abierto.

```bash
npm install
cp .env.example .env.local      # pega la anon key que muestra el paso siguiente
npx supabase start              # base local: API en :55021, Studio en :55023
npx supabase db reset           # migraciones y datos ficticios
npm run tipos:bd                # regenera src/types/database.ts
npm run dev                     # http://localhost:3001
npm run test:bd                 # pruebas de permisos y RLS
```

Cada prototipo usa puertos propios, así que pueden correr a la vez sin chocar con GymOS. El manual de uso está en [Prototipo](docs/PROTOTIPO.md).

---

Proyecto privado de Anthony L.

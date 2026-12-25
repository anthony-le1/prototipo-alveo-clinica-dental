# Estado de Alveo

> Léelo al iniciar y actualízalo al terminar cada tarea. Lo marcado como hecho **existe y funciona**.

**Última actualización:** 2026-12-24
**Fase actual:** S7 · Cierre hecho en lo que no depende de terceros (S0 a S6) (ver el plan en el [README](../README.md#plan-de-construcción))

## Hecho ✅

- Decisiones D-01 a D-15 aprobadas por Anthony el 2026-12-24 (`docs/DECISIONES.md`).
- Prototipo visual movido a `docs/prototipo/` (referencia de diseño; se abre con `python -m http.server`).
- Proyecto Next.js 16 (App Router, TypeScript, Tailwind 4) con las mismas versiones mayores que GymOS.
- Variables de color del README pasadas a `src/app/globals.css`; tipografías con `next/font`.
- Cabeceras de seguridad en `next.config.ts` y CSP con nonce en `src/proxy.ts` (copiados de GymOS).
- `src/proxy.ts` protege `/panel`: sin sesión redirige a `/panel/acceso` (la pantalla llega en S1).
- Cliente de Supabase en el servidor con cookies `HttpOnly` (`src/lib/supabase/`).
- shadcn/ui configurado (`components.json`); todavía sin componentes instalados.
- Supabase local con puertos propios (API :55021, Studio :55023).
- Migración base `supabase/migrations/20261224000000_s0_base.sql`: negocios, modulos, negocio_modulos, perfiles, intentos_login, auditoria, limites_peticiones y consentimientos, con RLS en todas, `mi_negocio()/mi_rol()`, `registrar_auditoria()` y `consumir_cuota()`. Catálogo de 8 módulos sacado del README.
- Roles: `recepcion`, `clinico`, `gerencia`.
- `supabase/seed.sql` con datos ficticios y un usuario de gerencia (contraseña `Demo12345!`).
- Pruebas de permisos en `supabase/tests/seguridad.sql` (`npm run test:bd`): RLS en todo, nada se borra, anon sin tablas ni funciones, aislamiento entre negocios y rol sin permisos de más.
- CI en `.github/workflows/ci.yml`: lint, Prettier, build, `npm audit` y pruebas de la base.

## S1 · Acceso ✅ (2026-12-24)

- Migración `20261224010000_s1_acceso.sql`: `mi_negocio()`/`mi_rol()` exigen `aal2` a gerencia y clínico; bloqueo de 3 intentos por 15 min; límite de 3 enlaces de recuperación por hora; `crear_perfil_invitado`, `cambiar_estado_perfil` y `cambiar_rol_perfil` con auditoría y protección (no tocarse a sí mismo, siempre una gerencia activa); trigger que hace la auditoría intocable también ante acceso directo a la base (en S0 solo la protegían los permisos); columna `perfiles.correo`.
- Los contadores de acceso solo los ejecuta `service_role` desde el servidor (D-16).
- Pantallas: `/panel/acceso`, `/panel/recuperar`, `/panel/recuperar/confirmar` (el token se gasta al pulsar el botón, no al abrir el correo), `/panel/nueva-contrasena`, `/panel/verificacion` (TOTP con QR), `/panel/sin-acceso`, `/panel/salir`, `/panel/usuarios` (invitar, cambiar rol, activar y desactivar) y `/panel/auditoria` (solo gerencia).
- Cierre por inactividad a los 30 minutos (`src/proxy.ts`). Sin registro público; contraseña mínima de 10 con mayúscula, minúscula y número.
- Plantillas de correo en `supabase/templates/`; `supabase/config.jsonc` con TOTP activo.
- Seed con un usuario por rol (`gerencia@`, `recepcion@`, `clinico@alveo-demo.test`, contraseña `Demo12345!`).
- Pruebas: `supabase/tests/acceso.sql` (aal2, bloqueo, cuota, usuarios, otro negocio, auditoría intocable) y `seguridad.sql` ajustada. Probado además a mano en la app: bloqueo al 3.er intento, 2FA con QR, invitación por correo (Mailpit), enlace de un solo uso, límite de recuperación y que un clínico sin 2FA no entra a `/panel/usuarios`.
- Dependencias nuevas (bibliotecas, no proveedores): `zod`, `react-hook-form`, `@hookform/resolvers`, `server-only`, `@base-ui/react` (la usa shadcn).

## Pendiente de S1 ⚠️

- Turnstile y límite por IP (D-17).
- Limpieza programada de `intentos_login` y `limites_peticiones` (ver Cumplimiento).
- El plan gratuito de Supabase en la nube: confirmar que TOTP esté incluido antes de la demo (el comentario del `config` local dice «Pro»).
- En `npm run dev`, Next imprime en la consola los argumentos de las Server Actions (incluida la contraseña tecleada). Solo ocurre en desarrollo; no usar datos reales ahí.
- Para reiniciar Supabase tras cambiar `config.jsonc`: `npx supabase stop && npx supabase start`.

## S2 · Sitio y tarifario ✅ (2026-12-24)

- Migración `20261224020000_s2_sitio_tarifario.sql`: `tratamientos`, `profesionales`, `horario_atencion` y `contactos` con RLS (lectura por negocio; escritura solo por funciones); `guardar_tratamiento` (solo gerencia con 2FA, audita cada cambio de precio), `marcar_contacto_atendido` y `solicitar_contacto` (solo `service_role`; guarda el consentimiento y limita 3 solicitudes por celular y hora, sin guardar la IP). Vistas públicas `web_negocio`, `web_tratamientos`, `web_profesionales` y `web_horario`: lo único que lee `anon`.
- Sitio público en `src/app/(sitio)/`, portado del prototipo con su CSS: portada con tarjeta «Agenda en línea» (tratamiento, duración, profesional y precio salen de la base), especialidades, **tarifario**, solicitud de cita en 3 pasos con consentimiento sin marcar, pie con horario y contacto, botón de WhatsApp y enlace al panel. El negocio que se muestra lo fija `NEGOCIO_SLUG`.
- Panel: `/panel/tarifario` (gerencia crea y edita tratamientos; se ve en el sitio al guardar) y `/panel/solicitudes` (recepción y gerencia ven las solicitudes y las marcan atendidas).
- Pruebas: `supabase/tests/sitio.sql` (anon solo ve vistas, oculto no aparece, solo gerencia con 2FA cambia precios, aislamiento entre negocios, consentimiento, límite por celular y quién lee las solicitudes). Probado a mano: solicitud desde el sitio → aparece en el panel; precio $35 → $40 en el panel → se ve en la web y queda en la auditoría.
- D-19 y D-20 en `docs/DECISIONES.md`.

## Pendiente de S2 ⚠️

- No se portó la sección animada «El recorrido» ni el agente de WhatsApp del prototipo (hoy hay un botón que abre WhatsApp). Siguen en `docs/prototipo/`.
- Turnstile en el formulario (D-17): hoy limitan la cuota por celular y por negocio, pero no hay captcha.
- Fotos del prototipo sin licencia confirmada (`docs/DECISIONES.md`, pendientes generales).
- El aviso de privacidad es un borrador (`v0.1-borrador`); lo aprueba un abogado antes de usar datos reales.
- Limpieza programada de `contactos` a los 12 meses (junto con la de S1).
- Las páginas inexistentes usan el 404 por defecto de Next (con dos layouts raíz hace falta `global-not-found` para personalizarlo).

## S3 · Agenda ✅ (2026-12-25)

- Migración `20261224030000_s3_agenda.sql`: `sillones`, `pacientes` y `citas`. **La regla vive en la base:** dos restricciones de exclusión impiden que un sillón o un profesional tengan dos citas que se crucen (las canceladas no cuentan); si dos personas piden a la vez, solo entra una. Las citas guardan el precio vigente al reservar.
- Disponibilidad cada 30 min según el horario y la duración del tratamiento; asigna sillón y profesional libres. Con 3 sillones y 2 profesionales (sembrados como en el prototipo), la tercera reserva de la misma hora se rechaza.
- Sitio: la reserva pasa de «solicitud» a **reserva real** (tratamiento → fecha → hora libre → datos con consentimiento). Queda *pendiente* hasta que la clínica la confirme por WhatsApp. Cuota: 3 reservas por celular y hora.
- Panel: `/panel/agenda` (por día; estados pendiente → confirmada → atendida / no asistió / cancelada), `/panel/agenda/nueva` y `/panel/pacientes` (menores con representante, consentimiento obligatorio). Recepción y gerencia ven todo; el clínico (2FA) solo sus citas y solo cierra las suyas.
- Pruebas: `supabase/tests/agenda.sql` (disponibilidad, cruces por sillón y profesional, citas contiguas, cancelar libera, transiciones, permisos por rol, límite por celular). Probado en el navegador: reserva desde el sitio → aparece en la agenda → recepción la confirma; paciente menor sin representante rechazado; cita creada desde el panel.
- Supuesto sin confirmar (pregunta para el primer cliente): 3 sillones, 2 profesionales, bloques de 30 min, sin buffer entre citas.

## Pendiente de S3 ⚠️

- Recordatorios y confirmación automática por WhatsApp (S6); hoy la clínica confirma a mano.
- Reprogramar una cita (hoy se cancela y se crea otra); bloqueos por feriados o ausencias del profesional.
- Elegir profesional o sillón en la reserva web (el sistema asigna). Anonimización de pacientes inactivos (plazo en CUMPLIMIENTO.md, tarea programada pendiente).
- Las solicitudes de contacto de S2 siguen en `/panel/solicitudes` pero el sitio ya no las genera.

## S4 y S5 (parcial) · Ficha y odontograma demo ✅ (2026-12-25)

- Migración `20261225000000_s4_ficha_odontograma.sql`: `fichas` (alergias, antecedentes), `evoluciones`, `odontogramas` y `odontograma_piezas` (notación FDI). **Datos de salud, solo ficticios (D-15).** Las tablas no tienen política de lectura: se accede solo por funciones (`ver_ficha`, `guardar_ficha`, `agregar_evolucion`, `guardar_odontograma`, `ver_odontograma`), que exigen rol clínico con 2FA y **registran en la auditoría cada lectura**. Recepción y gerencia no la abren ni por la API.
- Cada guardado del odontograma crea una **versión nueva**; las versiones y las evoluciones no se editan ni se borran (disparador `historia_intocable`).
- Panel: `/panel/pacientes/[id]` (solo clínico): odontograma de 32 piezas, ficha y evoluciones. Cada estado se distingue por una sigla, no solo por color. El clínico también ve la lista de pacientes.
- Pruebas: `supabase/tests/ficha.sql` (roles, 2FA, auditoría de lectura, versiones intocables, pieza FDI inválida). Probado en el navegador como clínico con TOTP.

## Pendiente de S4 y S5 ⚠️

- **Presupuestos y abonos** (resto de S5): no están hechos.
- El clínico hoy abre a cualquier paciente del negocio, no solo a los de su agenda. Antes de datos reales, restringirlo (o registrar el motivo de acceso).
- Imprimir o exportar la ficha, adjuntos y fotos: no incluidos.
- Antes de usar datos de salud reales: base legal, consentimiento expreso y revisión de abogado (`docs/CUMPLIMIENTO.md` §2).

## S5 (resto) · Presupuestos y abonos ✅ (2026-12-25)

- Migración `20261225010000_s5_presupuestos.sql`: `presupuestos`, `presupuesto_items` y `abonos`. El precio se copia del tarifario al crear (un cambio de tarifa no altera lo ofrecido). No llevan datos clínicos, así que recepción puede leerlos. Crea el clínico o gerencia; acepta o rechaza cualquier rol; abona recepción o gerencia, solo a presupuestos aceptados y sin pasar del total. Los abonos y los conceptos no se editan ni se borran; los abonos los leen solo recepción y gerencia.
- Panel: `/panel/presupuestos` y `/panel/presupuestos/nuevo`.
- Pruebas: `supabase/tests/presupuestos.sql` (precios congelados, saldo, vencimiento, permisos). Probado en el navegador: el clínico crea ($150), recepción acepta, rechaza un abono de $200 y registra uno de $100 (saldo $50).

## Pendiente de S5 ⚠️

- No se genera el presupuesto desde el odontograma (hoy se eligen los tratamientos a mano); vencimiento no cambia el estado, solo se muestra «vencido».
- Sin impresión ni envío del presupuesto, ni facturación electrónica (SRI): decisión del cliente.
- Cierre de caja, recibos y anulación de abonos con contrapartida: no incluidos.

## S6 · Recordatorios ✅ (2026-12-25)

- Migración `20261225020000_s6_recordatorios.sql`: cola `recordatorios` con restricción única por cita y tipo (**sin duplicados**), generación de las citas confirmadas de las próximas 24 h con consentimiento vigente, reintentos (3) y `ia_configuracion` (IA **apagada**; la base no deja activarla sin evaluación aprobada y tope de gasto).
- `POST /api/recordatorios` (secreto `CRON_SECRET`): genera y, si hay proveedor, envía. Panel `/panel/recordatorios`: sin proveedor, recepción abre el mensaje en WhatsApp con el texto ya escrito y lo marca como enviado.
- Pruebas: `supabase/tests/recordatorios.sql`. Probado: el endpoint rechaza sin secreto, genera 1 y la segunda llamada no duplica; recepción lo envía a mano.

## S7 · Cierre (parcial) ✅ (2026-12-25)

- Migración `20261225030000_s7_limpieza.sql` + `POST /api/limpieza`: contadores de acceso (7 días), ventanas de límite (2 días), contactos (12 meses) y pacientes inactivos 24 meses sin citas futuras (se anonimizan). Prueba: `supabase/tests/limpieza.sql`.
- `npm run test:respaldo`: respaldo y restauración en una base temporal (datos, RLS y auditoría intocable intactos).
- `docs/MANUAL.md`: manual de uso y operación.

## Pendiente (no se puede hacer sin terceros o sin decisión) ⚠️

- **WhatsApp automático:** el envío por API de Meta está escrito pero **sin probar con una cuenta real** (requiere cuenta, número y plantilla aprobada). El agente conversacional con menú no está hecho; la IA sigue apagada (docs/IA.md).
- **Programar las tareas** `/api/recordatorios` y `/api/limpieza` en el alojamiento (Vercel Cron o similar).
- **OWASP ZAP, auditoría de accesibilidad (WCAG) con herramienta y prueba de carga:** no ejecutadas. Se cuidaron etiquetas, foco y no depender del color, pero sin verificación automatizada.
- **Turnstile** en el formulario de reserva (D-17), **revisión legal**, **licencia de fotos**, y probar el respaldo contra el proyecto real de Supabase (en la nube, con TOTP disponible en el plan elegido).
- Despliegue a producción: sin hacer.
- Texto de las evoluciones clínicas no borrable al anonimizar (queda ligado a un paciente anonimizado).

## Siguiente ⏭️

- Con el primer cliente: responder `docs/DECISIONES.md` (preguntas), conectar WhatsApp, desplegar y pasar las pruebas de seguridad y accesibilidad.

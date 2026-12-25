# Estado de Alveo

> Léelo al iniciar y actualízalo al terminar cada tarea. Lo marcado como hecho **existe y funciona**.

**Última actualización:** 2026-12-24
**Fase actual:** S2 · Sitio y tarifario hecha (S0 y S1 cerradas) (ver el plan en el [README](../README.md#plan-de-construcción))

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

## Siguiente ⏭️

- **S3 · Agenda** (cuando Anthony lo pida): sillones, disponibilidad y reserva con la regla «dos reservas del mismo espacio: solo entra una» en la base. Aquí se reemplaza la solicitud por la reserva real.
- Antes de S3: responder las preguntas para el primer cliente de `docs/DECISIONES.md` (sillones y profesionales).

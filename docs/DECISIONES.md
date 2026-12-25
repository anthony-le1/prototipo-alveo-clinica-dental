# Decisiones de Alveo

Son **propuestas** hasta que Anthony las confirme. Al aprobar una, cambia su estado a «Aprobada» y anota la fecha. Vuelve al [README](../README.md).

| # | Decisión | Motivo | Estado |
|---|---|---|---|
| D-01 | Next.js + TypeScript para el sitio y el panel | Es el stack de GymOS: SEO, vista previa al compartir y un solo lenguaje | Aprobada 2026-12-24 |
| D-02 | Supabase sin backend propio | Autenticación, permisos, archivos y funciones en un mismo servicio | Aprobada 2026-12-24 |
| D-03 | `negocio_id` en todas las tablas desde el inicio | Añadirlo después obliga a migrar todo | Aprobada 2026-12-24 |
| D-04 | Las reglas críticas viven en PostgreSQL | Una validación solo en pantalla se puede saltar | Aprobada 2026-12-24 |
| D-05 | Agente de WhatsApp con menú y palabras clave | Predecible y de bajo costo; la IA se evalúa después | Aprobada 2026-12-24 |
| D-06 | Desarrollo en local; nube solo al mostrar o vender | El plan gratuito de Supabase permite 2 proyectos activos | Aprobada 2026-12-24 |
| D-07 | El rol clínico se separa del rol administrativo | Los datos de salud no deben quedar al alcance de recepción ni de gerencia | Aprobada 2026-12-24 |
| D-08 | El paciente no tiene cuenta en la versión 1 | Menos superficie de ataque sobre datos de salud | Aprobada 2026-12-24 |
| D-09 | La IA queda apagada; se activa por escrito y con evaluación de impacto | Lo exige la norma ecuatoriana de IA de 2026 | Aprobada 2026-12-24 |
| D-10 | El modelo propone y el servidor ejecuta | Un mensaje malicioso no puede cambiar permisos ni datos | Aprobada 2026-12-24 |
| D-11 | Respaldo cifrado de 30 días fuera de Supabase | Las copias de Supabase no incluyen los archivos | Aprobada 2026-12-24 |
| D-12 | La gran escala se calcula antes de aceptar datos reales | Puede obligar a tener delegado y auditoría | Aprobada 2026-12-24 |
| D-13 | Si hay panel, el negocio es responsable y la empresa de Anthony, encargada | Cada parte sabe qué debe cumplir | Aprobada 2026-12-24 |
| D-14 | Vender por niveles: web, web con agente o sistema con panel | No todos los clientes necesitan el panel; el contrato y las obligaciones cambian con cada nivel | Aprobada 2026-12-24 |
| D-15 | Empezar sin ficha clínica | Los datos de salud activan más obligaciones; ver Cumplimiento §2 | Aprobada 2026-12-24 |
| D-16 | Los contadores de acceso y la creación de cuentas usan `service_role` solo en el servidor de Next.js (`src/lib/supabase/admin.ts`, con `server-only`), sin Edge Function ni secreto en Vault | Menos piezas que GymOS y las funciones quedan cerradas a `anon` y `authenticated`. Si luego se quiere aislar `service_role` más, se pasa a una Edge Function | Aprobada 2026-12-24 (Claude, por defecto; Anthony puede revertirla) |
| D-17 | S1 no lleva Turnstile ni límite por IP en el acceso; se agregan con el formulario de contacto de S2 | La IP es dato personal (plazo de 7 días) y Turnstile exige claves de Cloudflare. Mientras tanto limitan el bloqueo por correo, la cuota de recuperación y los límites propios de Supabase Auth | Propuesta: confirmar |
| D-18 | Dos pasos (TOTP) obligatorio para gerencia **y clínico**; recepción no | README, sección Seguridad. Se exige en `mi_negocio()`/`mi_rol()` (aal2), no solo en pantalla | Aprobada 2026-12-24 (ya estaba en el README) |
| D-19 | El sitio y el panel son dos «layouts raíz» separados (`src/app/(sitio)` y `src/app/panel`); el CSS del prototipo vive solo en el sitio y Tailwind/shadcn solo en el panel | El CSS del prototipo tiene reglas globales (`h1`, `body`, `.card`…) que pisarían a Tailwind. Así el sitio conserva el diseño tal cual y el panel no se contamina | Aprobada 2026-12-24 (Claude, por defecto) |
| D-20 | La reserva del sitio en S2 es una **solicitud de cita** (tratamiento, franja y datos) que la clínica confirma por WhatsApp; la reserva con horarios reales llega con la agenda (S3) | Evita prometer «cero dobles reservas» antes de tener la regla en la base | Aprobada 2026-12-24 (Claude, por defecto) |
| D-21 | La agenda asume 3 sillones, 2 profesionales y bloques de 30 min mientras no haya cliente; la reserva web queda «pendiente» hasta que la clínica la confirma | Pedido de Anthony: general y basado en el prototipo. Todo se cambia con datos, no con código | Aprobada 2026-12-25 (Anthony, supuesto) |
| D-22 | Los recordatorios se pueden enviar a mano desde el panel (enlace de WhatsApp) mientras no haya proveedor; el envío por API queda desactivado sin variables de entorno | Permite demostrar y operar sin cuenta de Meta, y no obliga a elegir proveedor antes de tiempo | Aprobada 2026-12-25 (Claude, por defecto) |

## Preguntas para el primer cliente

Las respuestas pueden cambiar tablas o fases, así que conviene tenerlas antes de la S2.

- [ ] ¿Cuántos sillones y profesionales tiene la clínica?
- [ ] ¿Ya usan otro sistema o fichas en papel que haya que migrar?
- [ ] ¿Quién puede ver la ficha clínica además del odontólogo tratante?
- [ ] ¿Aceptan pagos en cuotas?
- [ ] ¿Quién emite hoy las facturas electrónicas?

## Pendientes generales

- [ ] Confirmar o reemplazar las fotos del prototipo sin licencia comprobada.
- [ ] Definir el nombre comercial y revisar que no esté registrado.
- [ ] Contrato y anticipo antes de cargar datos reales.

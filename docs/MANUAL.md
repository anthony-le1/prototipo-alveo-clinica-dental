# Manual de uso y operación

Guía corta para la clínica y para quien opera el sistema. Todos los datos de la demostración son ficticios.

## Para la clínica

| Rol | Qué hace |
|---|---|
| **Recepción** | Agenda (confirmar, cancelar, crear citas), pacientes, recordatorios, solicitudes, presupuestos (aceptar y registrar abonos). Entra solo con contraseña. |
| **Odontólogo (clínico)** | Su agenda, pacientes, ficha y odontograma, presupuestos nuevos. Necesita segundo factor (app de códigos). |
| **Gerencia** | Todo lo de recepción, más tarifario, usuarios y auditoría. Necesita segundo factor. |

**Un día normal**
1. Las reservas del sitio llegan a **Agenda** como *pendientes*. Escribe al paciente por WhatsApp y pulsa **Confirmar**.
2. En **Recordatorios** aparecen las citas confirmadas de las próximas 24 horas: **Abrir WhatsApp** y luego **Marcar enviado**. Si el envío automático está conectado, esto se hace solo.
3. Al terminar, el clínico marca **Atendida** o **No asistió**.
4. Si el paciente acepta un presupuesto, recepción lo marca *Aceptado* y registra los **abonos**.

**Cambiar un precio:** gerencia, **Tarifario**, cambia el precio y guarda. Se ve en el sitio al instante y queda en la auditoría. Los presupuestos ya hechos conservan el precio con el que se ofrecieron.

**Cuentas:** gerencia invita usuarios desde **Usuarios**; la persona recibe un correo para crear su contraseña. Tres intentos fallidos bloquean el acceso 15 minutos.

## Para quien opera el sistema

**Variables de entorno** (ver `.env.example`): claves de Supabase, `NEGOCIO_SLUG`, `CRON_SECRET` (mínimo 24 caracteres aleatorios) y, si se conecta WhatsApp, `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_ID`, `WHATSAPP_TEMPLATE`. Nunca van en el código ni en el navegador.

**Tareas programadas** (con `Authorization: Bearer <CRON_SECRET>`):

| Tarea | Frecuencia | Qué hace |
|---|---|---|
| `POST /api/recordatorios` | Cada hora | Genera los recordatorios de las próximas 24 h (sin duplicar) y los envía si hay proveedor |
| `POST /api/limpieza` | Una vez al día | Aplica los plazos de conservación: borra contadores y contactos viejos y anonimiza pacientes inactivos |

**Respaldo:** el plan de Supabase hace copias automáticas; en local, `npm run test:respaldo` hace un respaldo, lo restaura en una base temporal y comprueba que los datos, la seguridad por negocio (RLS) y la auditoría intocable siguen. Hacer esa prueba también contra el proyecto real antes de entregar.

**Pruebas:** `npm run test:bd` (permisos y reglas de la base), `npm run lint`, `npm run build`.

## Lo que no está resuelto

Ver `docs/ESTADO.md` (pendientes) y `docs/DECISIONES.md` (preguntas para el primer cliente). Antes de usar datos reales: revisión legal (`docs/CUMPLIMIENTO.md`), licencia de las fotos y una prueba de seguridad externa.

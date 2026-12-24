# Decisiones de Alveo

Son **propuestas** hasta que Anthony las confirme. Al aprobar una, cambia su estado a «Aprobada» y anota la fecha. Vuelve al [README](../README.md).

| # | Decisión | Motivo | Estado |
|---|---|---|---|
| D-01 | Next.js + TypeScript para el sitio y el panel | Es el stack de GymOS: SEO, vista previa al compartir y un solo lenguaje | Propuesta |
| D-02 | Supabase sin backend propio | Autenticación, permisos, archivos y funciones en un mismo servicio | Propuesta |
| D-03 | `negocio_id` en todas las tablas desde el inicio | Añadirlo después obliga a migrar todo | Propuesta |
| D-04 | Las reglas críticas viven en PostgreSQL | Una validación solo en pantalla se puede saltar | Propuesta |
| D-05 | Agente de WhatsApp con menú y palabras clave | Predecible y de bajo costo; la IA se evalúa después | Propuesta |
| D-06 | Desarrollo en local; nube solo al mostrar o vender | El plan gratuito de Supabase permite 2 proyectos activos | Propuesta |
| D-07 | El rol clínico se separa del rol administrativo | Los datos de salud no deben quedar al alcance de recepción ni de gerencia | Propuesta |
| D-08 | El paciente no tiene cuenta en la versión 1 | Menos superficie de ataque sobre datos de salud | Propuesta |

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

import "server-only";

// Envío de recordatorios por la API de WhatsApp Business (Meta). SIN PROBAR con una cuenta real.
// Sin las tres variables, el proveedor se considera apagado y la clínica envía a mano desde el panel.
// Meta exige una plantilla aprobada con 4 variables: nombre, clínica, fecha y hora.
export function proveedorConfigurado() {
  return Boolean(
    process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_ID && process.env.WHATSAPP_TEMPLATE,
  );
}

export async function enviarRecordatorio(datos: {
  celular: string;
  paciente: string;
  clinica: string;
  fecha: string;
  hora: string;
}): Promise<boolean> {
  const respuesta = await fetch(
    `https://graph.facebook.com/v21.0/${process.env.WHATSAPP_PHONE_ID}/messages`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: datos.celular,
        type: "template",
        template: {
          name: process.env.WHATSAPP_TEMPLATE,
          language: { code: "es" },
          components: [
            {
              type: "body",
              parameters: [datos.paciente, datos.clinica, datos.fecha, datos.hora].map((text) => ({
                type: "text",
                text,
              })),
            },
          ],
        },
      }),
      signal: AbortSignal.timeout(10_000),
    },
  );
  return respuesta.ok;
}

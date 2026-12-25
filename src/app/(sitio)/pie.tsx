import { DIAS, hora, type cargarSitio } from "@/lib/sitio/datos";

type Datos = Awaited<ReturnType<typeof cargarSitio>>;

export function Pie({
  negocio,
  horario,
}: {
  negocio: Datos["negocio"];
  horario: Datos["horario"];
}) {
  return (
    <footer className="foot">
      <div className="wrap">
        <div className="cols">
          <div>
            <span className="logo">{negocio?.nombre ?? "Alveo"}</span>
            <p className="small soft" style={{ marginTop: 16, maxWidth: "34ch" }}>
              Prototipo de demostración. Marca, personas y precios ficticios.
            </p>
          </div>
          <div>
            <h4>Sitio</h4>
            <ul>
              <li>
                <a className="quiet" href="#especialidades">
                  Especialidades
                </a>
              </li>
              <li>
                <a className="quiet" href="#tarifario">
                  Precios
                </a>
              </li>
              <li>
                <a className="quiet" href="#reserva">
                  Reservar
                </a>
              </li>
            </ul>
          </div>
          <div>
            <h4>Horario</h4>
            <ul>
              {horario.length === 0 && <li>Consulta por WhatsApp</li>}
              {horario.map((h) => (
                <li key={h.dia_semana}>
                  {DIAS[h.dia_semana!]} · {hora(h.abre!)}–{hora(h.cierra!)}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h4>Contacto</h4>
            <ul>
              {negocio?.direccion && <li>{negocio.direccion}</li>}
              {negocio?.correo && <li>{negocio.correo}</li>}
              {negocio?.whatsapp && <li>+{negocio.whatsapp}</li>}
            </ul>
          </div>
        </div>
        <div className="colofon">
          <span>Prototipo · diciembre 2026</span>
          <span>Playfair Display · Inter</span>
          <span style={{ marginLeft: "auto" }}>Sin datos reales de pacientes</span>
        </div>
      </div>
    </footer>
  );
}

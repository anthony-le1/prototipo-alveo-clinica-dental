import { cargarSitio, dinero } from "@/lib/sitio/datos";
import { Portada } from "./portada";
import { Reserva } from "./reserva";

const ESPECIALIDADES = [
  {
    img: "/img/c1.webp",
    alt: "Modelo dental con instrumental de profilaxis",
    nombre: "Odontología general",
    texto: "Profilaxis, resinas y controles con odontograma versionado en cada visita.",
  },
  {
    img: "/img/c2.webp",
    alt: "Instrumental de ortodoncia sobre bandeja",
    nombre: "Ortodoncia",
    texto: "Planes por fases, control de arcos y comparación fotográfica entre citas.",
  },
  {
    img: "/img/c3.webp",
    alt: "Pieza dental y espejo de exploración",
    nombre: "Implantología",
    texto: "Trazabilidad de lote, consentimientos firmados y seguimiento posquirúrgico.",
  },
];

export default async function Inicio() {
  const { tratamientos, profesionales, hayError } = await cargarSitio();

  return (
    <main>
      <Portada tratamientos={tratamientos} profesionales={profesionales} />

      <hr className="rule" />

      <section className="band" id="especialidades">
        <div className="wrap">
          <div className="g12" style={{ marginBottom: 56 }}>
            <div className="c6">
              <p className="eyebrow">Especialidades</p>
              <h2 style={{ marginTop: 20 }}>Un flujo por cada tipo de atención</h2>
            </div>
            <div className="c5 off1" style={{ alignSelf: "end" }}>
              <p className="small soft">
                Cada especialidad define sus tiempos de sillón, sus insumos y su ficha. El sistema
                los reserva por usted.
              </p>
            </div>
          </div>
          <div className="cards">
            {ESPECIALIDADES.map((e, i) => (
              <article className="card" key={e.nombre}>
                <div className="frame">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={e.img} alt={e.alt} loading="lazy" />
                </div>
                <span className="idx" style={{ marginTop: 22 }}>
                  0{i + 1}
                </span>
                <h3 style={{ marginTop: 6 }}>{e.nombre}</h3>
                <p>{e.texto}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <hr className="rule" />

      <section className="band" id="tarifario">
        <div className="wrap g12">
          <div className="c5">
            <p className="eyebrow">Precios</p>
            <h2 style={{ marginTop: 20 }}>Tratamientos y tarifas</h2>
            <p className="lead" style={{ marginTop: 20 }}>
              Precios por sesión, sin costos ocultos. La valoración define el plan completo.
            </p>
          </div>
          <div className="c6 off1 tarifa">
            {hayError ? (
              <p className="soft" role="alert">
                No pudimos cargar los precios. Escríbenos por WhatsApp.
              </p>
            ) : (
              <ul>
                {tratamientos.map((t) => (
                  <li key={t.id}>
                    <span className="nm">{t.nombre}</span>
                    {t.descripcion && <span className="ds">{t.descripcion}</span>}
                    <span className="pr">
                      {dinero(t.precio ?? 0)}
                      <small>{t.duracion_min} min</small>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>

      <section
        className="band"
        id="reserva"
        style={{ background: "var(--surface)", borderTop: "1px solid var(--line)" }}
      >
        <div className="wrap g12">
          <div className="c5 stack-l">
            <p className="eyebrow">Reserva en línea</p>
            <h2>Elige tu hora y la clínica te confirma</h2>
            <p className="lead">
              Elige el tratamiento y tu horario preferido. Te escribimos por WhatsApp para confirmar
              la cita.
            </p>
            <div className="row wr" style={{ gap: "1.5rem" }}>
              <span className="tag ring">Confirmación por WhatsApp</span>
              <span className="tag">Recordatorio 24 h antes</span>
            </div>
          </div>
          <div className="c6 off1">
            <Reserva tratamientos={tratamientos} />
          </div>
        </div>
      </section>
    </main>
  );
}

import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../api/api.js";
import { pedirGuardado, VIGENCIA_CATALOGO } from "../../api/cache.js";
import { usePedido } from "../../api/usePedido.js";
import { BARBERIA } from "../../config.js";
import { decimal } from "../../lib/formato.js";
import { estadoDelLocal, semanaResumida } from "../../lib/horarios.js";
import { BarraCta, EstadoPedido, LayoutCliente } from "../../componentes/cliente/LayoutCliente.jsx";
import { TarjetaServicio } from "../../componentes/cliente/TarjetaServicio.jsx";
import { TarjetaProducto } from "../../componentes/cliente/TarjetaProducto.jsx";
import { Logo } from "../../componentes/Logo.jsx";
import { BotonTema } from "../../componentes/BotonTema.jsx";

/** Lo de la home se guarda un rato: "Reservar" usa los mismos servicios sin volver a pedirlos. */
const catalogo = (ruta) => ({ clave: ruta, vigencia: VIGENCIA_CATALOGO });

/** En la home van algunos productos; el resto, en /productos. */
const PRODUCTOS_EN_INICIO = 6;

/**
 * Una sola fila que se desliza con el dedo: ocupa la mitad de alto que una grilla y la
 * tarjeta que queda cortada a la derecha avisa que hay más. Termina en "Ver todos".
 * La sección está siempre: sin productos (o si no cargaron) muestra un aviso, sin cartel de error.
 */
function FilaProductos({ lista }) {
  return (
    <section className="seccion" aria-labelledby="titulo-productos">
      <div className="seccion-cab">
        <h2 id="titulo-productos">Productos</h2>
        {lista.length > PRODUCTOS_EN_INICIO
          ? <Link className="eyebrow ver-todos" to="/productos">Ver los {lista.length} →</Link>
          : <span className="eyebrow">De venta en el salón</span>}
      </div>
      {lista.length === 0
        ? <div className="vacio">Pronto vas a ver acá nuestros productos.</div>
        : <div className="productos-fila">
        {lista.slice(0, PRODUCTOS_EN_INICIO).map((p) => <TarjetaProducto key={p.id} producto={p} />)}
        <Link className="producto producto-mas" to="/productos">
          <span className="producto-mas-flecha" aria-hidden="true">→</span>
          <span>Ver todos</span>
          <small>con detalle y precios</small>
        </Link>
      </div>}
    </section>
  );
}

export default function Inicio() {
  const servicios = usePedido(() => api("/servicios"), [], catalogo("/servicios"));
  const horarios = usePedido(() => api("/horarios"), [], catalogo("/horarios"));
  const resenas = usePedido(() => api("/resenas"), [], catalogo("/resenas"));
  const productos = usePedido(() => api("/productos"), [], catalogo("/productos"));

  // "Reservar" necesita también a los peluqueros: se piden ya, así el paso 2 aparece completo.
  useEffect(() => {
    pedirGuardado("/barberos", () => api("/barberos"), VIGENCIA_CATALOGO).catch(() => {});
  }, []);

  // Lo que va debajo de los servicios aparece recién cuando llegó todo (y ya no se va):
  // si cada parte apareciera cuando llega su respuesta, empujaría lo que el cliente ya está mirando.
  const todoListo = [servicios, horarios, resenas, productos].every((p) => !p.cargando);
  const [conResto, setConResto] = useState(todoListo);
  if (todoListo && !conResto) setConResto(true);

  const local = horarios.datos ? estadoDelLocal(horarios.datos) : null;

  return (
    <LayoutCliente>
      <header className="hero">
        <BotonTema className="boton-tema hero-tema" />
        <h1>
          <Logo ancho={232} className="sello" alt={BARBERIA.nombre} />
        </h1>
        <p>Reservá tu turno en 3 pasos. Sin llamadas, sin cuenta, sin esperar respuesta.</p>
        {!horarios.error && (
          // Mientras llega el horario, su lugar queda reservado (invisible) para que no salte nada.
          <div className={`estado-local${local ? "" : " esperando"}`} aria-hidden={local ? undefined : true}>
            <span className={local?.abierto ? "punto-vivo" : "punto-apagado"} aria-hidden="true" />
            <span>{local?.texto ?? "Horario de hoy"}</span>
          </div>
        )}
      </header>

      <section className="seccion">
        <div className="seccion-cab">
          <h2>Servicios</h2>
          <span className="eyebrow">Precios al día</span>
        </div>
        <EstadoPedido cargando={servicios.cargando && !servicios.datos} error={servicios.error}
                      alReintentar={servicios.recargar} />
        {servicios.datos && (
          <div className="servicios">
            {servicios.datos.map((s) => (
              <TarjetaServicio key={s.id} servicio={s} href={`/reservar?servicio=${s.id}`} />
            ))}
          </div>
        )}
      </section>

      {conResto && <Resto resenas={resenas} horarios={horarios} productos={productos} />}

      <BarraCta>
        <Link className="btn btn-primario btn-block" to="/reservar">Reservar turno</Link>
      </BarraCta>
    </LayoutCliente>
  );
}

/**
 * Reseñas, productos, dónde estamos y el pie. Las reseñas van pegadas a los servicios
 * (ayudan a decidir la reserva); los productos son un extra y se compran en el local,
 * así que van al lado de la dirección.
 */
function Resto({ resenas, horarios, productos }) {
  return (
    <>
      {resenas.datos?.encuestas > 0 && (
        <section className="seccion">
          <div className="seccion-cab">
            <h2>Lo que dicen</h2>
            <span className="eyebrow">{resenas.datos.encuestas} encuestas</span>
          </div>
          <div className="resumen">
            <div className="fila">
              <span>Satisfacción promedio</span>
              <strong className="texto-ambar">★ {decimal(resenas.datos.promedio)} de 5</strong>
            </div>
            <div className="fila">
              <span>Turnos atendidos este mes</span>
              <strong>{resenas.datos.atendidosMes}</strong>
            </div>
          </div>
          {resenas.datos.comentarios.map((c) => (
            <figure className="cita" key={c.fecha + c.cliente}>
              <blockquote>“{c.comentario}”</blockquote>
              <figcaption>
                <span className="texto-ambar">{"★".repeat(c.calificacion)}</span> {c.cliente}
              </figcaption>
            </figure>
          ))}
        </section>
      )}

      <FilaProductos lista={productos.datos ?? []} />

      <section className="seccion">
        <div className="seccion-cab"><h2>Dónde estamos</h2></div>
        <div className="local">
          <div><span>Dirección</span><strong>{BARBERIA.direccion}</strong></div>
          {horarios.datos && (
            <div>
              <span>Horarios</span>
              <strong>
                {semanaResumida(horarios.datos).map((linea) => <span className="linea" key={linea}>{linea}</span>)}
              </strong>
            </div>
          )}
          <div>
            <span>Teléfono</span>
            <strong><a href={`https://wa.me/${BARBERIA.whatsapp}`}>{BARBERIA.telefono}</a></strong>
          </div>
        </div>
      </section>

      <footer className="pie">
        <p>{BARBERIA.nombre}</p>
        <p className="pie-links">
          <Link to="/terminos">Términos y condiciones</Link>
          <Link to="/privacidad">Política de privacidad</Link>
        </p>
        <p style={{ marginTop: 8 }}><Link to="/admin">Acceso del equipo →</Link></p>
      </footer>
    </>
  );
}

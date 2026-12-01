import { Link, useNavigate } from "react-router-dom";
import { api } from "../../api/api.js";
import { VIGENCIA_CATALOGO } from "../../api/cache.js";
import { usePedido } from "../../api/usePedido.js";
import { BarraCta, EstadoPedido, LayoutCliente, Topbar } from "../../componentes/cliente/LayoutCliente.jsx";
import { TarjetaProducto } from "../../componentes/cliente/TarjetaProducto.jsx";

/** [Extensión] Todos los productos del local. Se compran en el local; acá se consultan por WhatsApp. */
export default function Productos() {
  const navegar = useNavigate();
  const productos = usePedido(() => api("/productos"), [], { clave: "/productos", vigencia: VIGENCIA_CATALOGO });

  return (
    <LayoutCliente titulo="Productos">
      <Topbar titulo="Productos" alVolver={() => (window.history.state?.idx > 0 ? navegar(-1) : navegar("/"))} />

      <section className="seccion seccion-primera">
        <p className="bajada-productos">
          Los productos que usamos en el salón, para que te lleves el resultado a casa.
          Tocá uno para consultarnos por WhatsApp.
        </p>
        <EstadoPedido cargando={productos.cargando && !productos.datos} error={productos.error}
                      alReintentar={productos.recargar} />
        {productos.datos?.length === 0 && <div className="vacio">Pronto vas a ver acá nuestros productos.</div>}
        {productos.datos?.length > 0 && (
          <div className="productos">
            {productos.datos.map((p) => <TarjetaProducto key={p.id} producto={p} conDetalle />)}
          </div>
        )}
      </section>

      <BarraCta>
        <Link className="btn btn-primario btn-block" to="/reservar">Reservar turno</Link>
      </BarraCta>
    </LayoutCliente>
  );
}

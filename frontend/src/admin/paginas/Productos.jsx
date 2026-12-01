import { useState } from "react";
import { urlDeApi } from "../../api/api.js";
import { pesos } from "../../lib/formato.js";
import { prepararFoto } from "../../lib/imagen.js";
import { useSesion, usePedidoAdmin } from "../sesion.jsx";
import { AvisoError, Cabecera, EstadoCarga, Interruptor, Modal } from "../componentes/ui.jsx";

/** Las fotos de producto se guardan enteras (sin recortar) sobre blanco, en 600x600. */
const FOTO_PRODUCTO = { lado: 600, ajuste: "contener", fondo: "#FFFFFF" };

/** [Extensión] Vidriera de productos: lo que ven los clientes en la web. Solo el dueño. */
export default function Productos() {
  const { pedir } = useSesion();
  const productos = usePedidoAdmin("/productos", { todos: true });
  const [editando, setEditando] = useState(null);   // {} = nuevo
  const [aviso, setAviso] = useState(null);

  async function accion(fn) {
    setAviso(null);
    try { await fn(); } catch (e) { setAviso(e.message); } finally { productos.recargar(); }
  }

  const lista = productos.datos ?? [];
  return (
    <>
      <Cabecera titulo="Productos" bajada="Lo que vendés en el salón. Los clientes los ven en la web y te consultan por WhatsApp.">
        <button type="button" className="btn btn-primario" onClick={() => setEditando({})}>+ Nuevo producto</button>
      </Cabecera>

      <AvisoError mensaje={aviso} alCerrar={() => setAviso(null)} />

      <section className="bloque">
        <header>
          <div><h2>Vidriera</h2></div>
          <span className="eyebrow">{lista.filter((p) => p.activo).length} de {lista.length} visibles</span>
        </header>
        <EstadoCarga pedido={productos} />
        {productos.datos && lista.length === 0 && (
          <div className="vacio">Todavía no cargaste productos. Sumá el primero con “+ Nuevo producto”.</div>
        )}
        {lista.length > 0 && (
          <table className="datos">
            <thead>
              <tr><th>Producto</th><th>Precio</th><th>Visible al cliente</th><th className="fin">Acciones</th></tr>
            </thead>
            <tbody>
              {lista.map((p) => (
                <tr key={p.id}>
                  <td>
                    <div className="celda-producto">
                      <Miniatura src={urlDeApi(p.foto)} />
                      <div>
                        <b>{p.nombre}</b>
                        <span className="sub">{[p.marca, p.descripcion].filter(Boolean).join(" · ")}</span>
                      </div>
                    </div>
                  </td>
                  <td className="num">{p.precio != null ? pesos(p.precio) : "Consultar"}</td>
                  <td>
                    <Interruptor activo={p.activo} textoSi="Visible" textoNo="Oculto"
                                 alCambiar={(activo) => accion(() => pedir(`/productos/${p.id}/estado`, { metodo: "PATCH", cuerpo: { activo } }))} />
                  </td>
                  <td className="fin">
                    <div className="acciones-turno" style={{ justifyContent: "flex-end" }}>
                      <button type="button" className="mini" onClick={() => setEditando(p)}>Editar</button>
                      <button type="button" className="mini no" onClick={() => {
                        if (window.confirm(`¿Borrar "${p.nombre}"? Si solo no lo tenés por un tiempo, mejor ocultalo.`)) {
                          accion(() => pedir(`/productos/${p.id}`, { metodo: "DELETE" }));
                        }
                      }}>Borrar</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <p className="nota-maqueta">
        No hay venta online: al tocar un producto, el cliente abre WhatsApp con la consulta ya escrita.
        Si un producto se agota, ocultalo y volvé a mostrarlo cuando llegue.
      </p>

      <ModalProducto producto={editando} alCerrar={() => setEditando(null)} alGuardar={async (cuerpo, foto) => {
        const guardado = await (editando.id
          ? pedir(`/productos/${editando.id}`, { metodo: "PUT", cuerpo })
          : pedir("/productos", { metodo: "POST", cuerpo }));
        // La foto va aparte (multipart) y recién ahora hay id si el producto es nuevo.
        if (foto.nueva) {
          const datos = new FormData();
          datos.append("archivo", foto.nueva, "foto.jpg");
          await pedir(`/productos/${guardado.id}/foto`, { metodo: "POST", cuerpo: datos });
        } else if (foto.quitar) {
          await pedir(`/productos/${guardado.id}/foto`, { metodo: "DELETE" });
        }
        setEditando(null);
        productos.recargar();
      }} />
    </>
  );
}

function Miniatura({ src, grande }) {
  const clase = `miniatura-producto${grande ? " grande" : ""}${src ? " con-foto" : ""}`;
  return <span className={clase} aria-hidden="true">{src ? <img src={src} alt="" loading="lazy" /> : "Sin foto"}</span>;
}

function ModalProducto({ producto, alCerrar, alGuardar }) {
  const [form, setForm] = useState(null);
  const [error, setError] = useState(null);
  const [foto, setFoto] = useState({ nueva: null, vistaPrevia: null, quitar: false });
  const [guardando, setGuardando] = useState(false);

  if (producto && !form) {
    setFoto({ nueva: null, vistaPrevia: null, quitar: false });
    setForm({ nombre: producto.nombre ?? "", marca: producto.marca ?? "", descripcion: producto.descripcion ?? "",
              precio: producto.precio != null ? String(Math.round(producto.precio)) : "" });
    setError(null);
  }
  if (!producto && form) setForm(null);

  const cambiar = (campo) => (e) => setForm((f) => ({ ...f, [campo]: e.target.value }));

  async function elegirFoto(e) {
    const archivo = e.target.files?.[0];
    e.target.value = "";                      // permite volver a elegir el mismo archivo
    if (!archivo) return;
    setError(null);
    try {
      const { blob, vistaPrevia } = await prepararFoto(archivo, FOTO_PRODUCTO);
      setFoto({ nueva: blob, vistaPrevia, quitar: false });
    } catch (err) {
      setError(err.message);
    }
  }

  async function guardar(e) {
    e.preventDefault();
    setGuardando(true);
    try {
      await alGuardar({
        nombre: form.nombre.trim(), marca: form.marca.trim() || null, descripcion: form.descripcion.trim() || null,
        precio: form.precio === "" ? null : Number(form.precio),
      }, foto);
    } catch (err) {
      setError(err.message);
    } finally {
      setGuardando(false);
    }
  }

  // Qué foto mostrar: la recién elegida, ninguna si se pidió quitar, o la que ya tenía.
  const fotoVisible = foto.vistaPrevia ?? (foto.quitar ? null : urlDeApi(producto?.foto));

  return (
    <Modal abierto={!!producto} alCerrar={alCerrar} titulo={producto?.id ? `Editar ${producto.nombre}` : "Nuevo producto"}
           bajada="Así lo ven los clientes en la web.">
      {form && producto && (
        <form onSubmit={guardar}>
          <div className="foto-perfil">
            <Miniatura src={fotoVisible} grande />
            <div>
              <span className="etiqueta-foto">Foto del producto</span>
              <p className="texto-ayuda">Entra entera, sobre fondo blanco. Mejor una foto del frente, con buena luz.</p>
              <div className="acciones-turno">
                <label className="mini boton-archivo">
                  {fotoVisible ? "Cambiar foto" : "Subir foto"}
                  <input type="file" accept="image/jpeg,image/png,image/webp" onChange={elegirFoto} />
                </label>
                {fotoVisible && (
                  <button type="button" className="mini no"
                          onClick={() => setFoto({ nueva: null, vistaPrevia: null, quitar: !!producto.foto })}>
                    Quitar foto
                  </button>
                )}
              </div>
            </div>
          </div>
          <label className="campo"><span>Nombre</span>
            <input value={form.nombre} onChange={cambiar("nombre")} required maxLength={80} placeholder="Cera mate fijación fuerte" />
          </label>
          <div className="fila-campos">
            <label className="campo"><span>Marca (opcional)</span>
              <input value={form.marca} onChange={cambiar("marca")} maxLength={60} />
            </label>
            <label className="campo"><span>Precio ($, opcional)</span>
              <input type="number" min="0" step="100" value={form.precio} onChange={cambiar("precio")}
                     placeholder="Sin precio: “Consultar”" />
            </label>
          </div>
          <label className="campo"><span>Descripción corta (opcional)</span>
            <textarea rows={3} value={form.descripcion} onChange={cambiar("descripcion")} maxLength={300}
                      placeholder="Para qué sirve, para qué tipo de pelo, tamaño…" />
          </label>
          <AvisoError mensaje={error} />
          <div className="modal-pie">
            <button type="button" className="btn btn-secundario" onClick={alCerrar}>Cancelar</button>
            <button type="submit" className="btn btn-primario" disabled={guardando}>{guardando ? "Guardando…" : "Guardar"}</button>
          </div>
        </form>
      )}
    </Modal>
  );
}

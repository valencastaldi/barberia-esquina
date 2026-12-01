import { useState } from "react";
import { urlDeApi } from "../../api/api.js";
import { BARBERIA } from "../../config.js";
import { pesos } from "../../lib/formato.js";

/** Link de WhatsApp con el mensaje ya escrito. */
export function consultaPorWhatsapp(producto) {
  const texto = `Hola! Quería consultar por ${producto.marca ? `${producto.marca} ` : ""}${producto.nombre}`;
  return `https://wa.me/${BARBERIA.whatsapp}?text=${encodeURIComponent(texto)}`;
}

/** Frasco dibujado: lo que se ve mientras el producto no tiene foto (o si no carga). */
function SinFoto() {
  return (
    <svg viewBox="0 0 48 48" width="40" height="40" fill="none" stroke="currentColor" strokeWidth="1.6"
         strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M19 5h10v6H19zM17 11h14l2 6v22a4 4 0 01-4 4H19a4 4 0 01-4-4V17z" />
      <path d="M15 24h18M15 33h18" />
    </svg>
  );
}

/**
 * Producto de la vidriera. Tocarlo abre WhatsApp con la consulta escrita:
 * no hay venta online, se compra en el local.
 */
export function TarjetaProducto({ producto, conDetalle = false }) {
  const [fallo, setFallo] = useState(false);
  const foto = !fallo && urlDeApi(producto.foto);

  return (
    <a className="producto" href={consultaPorWhatsapp(producto)} target="_blank" rel="noopener noreferrer"
       aria-label={`${producto.nombre}${producto.marca ? `, de ${producto.marca}` : ""}. Consultar por WhatsApp`}>
      <span className="producto-foto">
        {foto ? <img src={foto} alt="" loading="lazy" onError={() => setFallo(true)} /> : <SinFoto />}
      </span>
      <span className="producto-texto">
        {producto.marca && <span className="producto-marca">{producto.marca}</span>}
        <span className="producto-nombre">{producto.nombre}</span>
        {conDetalle && producto.descripcion && <span className="producto-detalle">{producto.descripcion}</span>}
        <span className="producto-pie">
          {producto.precio != null
            ? <span className="producto-precio">{pesos(producto.precio)}</span>
            : <span className="producto-consultar">Consultar precio</span>}
        </span>
      </span>
    </a>
  );
}

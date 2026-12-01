package com.barberiaesquina.turnos.servicio;

import com.barberiaesquina.turnos.modelo.Producto;
import com.barberiaesquina.turnos.modelo.ProductoFoto;
import com.barberiaesquina.turnos.repositorio.ProductoFotoRepositorio;
import com.barberiaesquina.turnos.repositorio.ProductoRepositorio;
import com.barberiaesquina.turnos.servicio.FotoBarberoServicio.Imagen;
import com.barberiaesquina.turnos.servicio.excepcion.NoEncontradoException;
import com.barberiaesquina.turnos.servicio.excepcion.ReglaNegocioException;
import com.barberiaesquina.turnos.web.dto.ProductoDtos;
import com.barberiaesquina.turnos.web.dto.ProductoDtos.Pedido;
import com.barberiaesquina.turnos.web.dto.ProductoDtos.Respuesta;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/** [Extensión] Vidriera de productos del local, con su foto. */
@Service
@Transactional
public class ProductoServicio {

    private final ProductoRepositorio productos;
    private final ProductoFotoRepositorio fotos;
    private final Calendario calendario;

    public ProductoServicio(ProductoRepositorio productos, ProductoFotoRepositorio fotos, Calendario calendario) {
        this.productos = productos;
        this.fotos = fotos;
        this.calendario = calendario;
    }

    @Transactional(readOnly = true)
    public List<Respuesta> listar(boolean incluirOcultos) {
        var lista = incluirOcultos ? productos.findAllByOrderByIdAsc() : productos.findByActivoTrueOrderByIdAsc();
        return lista.stream().map(Respuesta::de).toList();
    }

    public Respuesta crear(Pedido pedido) {
        Producto p = new Producto();
        aplicar(p, pedido);
        return Respuesta.de(productos.save(p));
    }

    public Respuesta actualizar(Long id, Pedido pedido) {
        Producto p = buscar(id);
        aplicar(p, pedido);
        return Respuesta.de(p);
    }

    public Respuesta cambiarEstado(Long id, boolean activo) {
        Producto p = buscar(id);
        p.setActivo(activo);
        return Respuesta.de(p);
    }

    /** Un producto no tiene historial (no se vende online), así que se puede borrar siempre. */
    public void eliminar(Long id) {
        Producto p = buscar(id);
        fotos.findById(id).ifPresent(fotos::delete);
        fotos.flush();   // la foto tiene FK al producto: tiene que irse antes
        productos.delete(p);
    }

    // ---------- Foto ----------

    @Transactional(readOnly = true)
    public Imagen verFoto(Long id) {
        return fotos.findById(id)
                .map(f -> new Imagen(f.getContenido(), f.getTipo()))
                .orElseThrow(() -> new NoEncontradoException("El producto no tiene foto"));
    }

    /** Devuelve la URL nueva de la foto. Mismas reglas que la foto de los peluqueros. */
    public String guardarFoto(Long id, byte[] contenido) {
        Producto p = buscar(id);
        if (contenido == null || contenido.length == 0) throw new ReglaNegocioException("El archivo está vacío");
        if (contenido.length > FotoBarberoServicio.TAMANO_MAXIMO) {
            throw new ReglaNegocioException("La foto no puede pesar más de 2 MB");
        }
        String tipo = FotoBarberoServicio.tipoReal(contenido);
        ProductoFoto foto = fotos.findById(id).orElseGet(() -> {
            ProductoFoto nueva = new ProductoFoto();
            nueva.setIdProducto(id);
            return nueva;
        });
        foto.setContenido(contenido);
        foto.setTipo(tipo);
        fotos.save(foto);
        p.setFotoActualizada(calendario.ahora());
        return ProductoDtos.urlFoto(p);
    }

    public void quitarFoto(Long id) {
        Producto p = buscar(id);
        fotos.findById(id).ifPresent(fotos::delete);
        p.setFotoActualizada(null);
    }

    private Producto buscar(Long id) {
        return productos.findById(id).orElseThrow(() -> NoEncontradoException.de("Producto", id));
    }

    private static void aplicar(Producto p, Pedido pedido) {
        p.setNombre(pedido.nombre().trim());
        p.setMarca(textoOpcional(pedido.marca()));
        p.setDescripcion(textoOpcional(pedido.descripcion()));
        p.setPrecio(pedido.precio());
    }

    private static String textoOpcional(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}

package com.barberiaesquina.turnos.web;

import com.barberiaesquina.turnos.seguridad.SesionActual;
import com.barberiaesquina.turnos.servicio.ProductoServicio;
import com.barberiaesquina.turnos.web.dto.ActivoPedido;
import com.barberiaesquina.turnos.web.dto.ProductoDtos.Pedido;
import com.barberiaesquina.turnos.web.dto.ProductoDtos.Respuesta;
import jakarta.validation.Valid;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.time.Duration;
import java.util.List;
import java.util.Map;

/** [Extensión] Productos que vende el local. */
@RestController
@RequestMapping("/api/v1/productos")
public class ProductoControlador {

    private final ProductoServicio productos;
    private final SesionActual sesion;
    private final CachePublica cache;

    public ProductoControlador(ProductoServicio productos, SesionActual sesion, CachePublica cache) {
        this.productos = productos;
        this.sesion = sesion;
        this.cache = cache;
    }

    /** Público: el cliente ve solo los visibles. Con ?todos=true el panel ve también los ocultos. */
    @GetMapping
    public ResponseEntity<List<Respuesta>> listar(@RequestParam(defaultValue = "false") boolean todos) {
        return cache.ok(productos.listar(todos && sesion.estaAutenticado()));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('DUENO')")
    public Respuesta crear(@Valid @RequestBody Pedido pedido) {
        return productos.crear(pedido);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('DUENO')")
    public Respuesta actualizar(@PathVariable Long id, @Valid @RequestBody Pedido pedido) {
        return productos.actualizar(id, pedido);
    }

    @PatchMapping("/{id}/estado")
    @PreAuthorize("hasRole('DUENO')")
    public Respuesta cambiarEstado(@PathVariable Long id, @Valid @RequestBody ActivoPedido pedido) {
        return productos.cambiarEstado(id, pedido.activo());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasRole('DUENO')")
    public void eliminar(@PathVariable Long id) {
        productos.eliminar(id);
    }

    // ---------- Foto ----------

    /** Público. La URL lleva ?v=… con la fecha de la foto, así que se guarda en caché por mucho tiempo. */
    @GetMapping("/{id}/foto")
    public ResponseEntity<byte[]> foto(@PathVariable Long id) {
        var imagen = productos.verFoto(id);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(imagen.tipo()))
                .cacheControl(CacheControl.maxAge(Duration.ofDays(365)).cachePublic().immutable())
                .body(imagen.contenido());
    }

    /** Multipart con el campo "archivo" (JPG, PNG o WEBP). Devuelve la URL nueva. */
    @PostMapping(value = "/{id}/foto", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('DUENO')")
    public Map<String, String> subirFoto(@PathVariable Long id, @RequestParam("archivo") MultipartFile archivo)
            throws IOException {
        return Map.of("foto", productos.guardarFoto(id, archivo.getBytes()));
    }

    @DeleteMapping("/{id}/foto")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasRole('DUENO')")
    public void quitarFoto(@PathVariable Long id) {
        productos.quitarFoto(id);
    }
}

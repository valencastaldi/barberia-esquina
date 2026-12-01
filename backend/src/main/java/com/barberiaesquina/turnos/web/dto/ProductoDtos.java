package com.barberiaesquina.turnos.web.dto;

import com.barberiaesquina.turnos.modelo.Producto;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.ZoneOffset;

public final class ProductoDtos {

    private ProductoDtos() {}

    /** Alta y edición. Sin precio se muestra "Consultar precio". */
    public record Pedido(
            @NotBlank @Size(max = 80) String nombre,
            @Size(max = 60) String marca,
            @Size(max = 300) String descripcion,
            @DecimalMin("0") @Digits(integer = 8, fraction = 2) BigDecimal precio
    ) {}

    /** foto = URL de la imagen o null. */
    public record Respuesta(Long id, String nombre, String marca, String descripcion, BigDecimal precio,
                            boolean activo, String foto) {
        public static Respuesta de(Producto p) {
            return new Respuesta(p.getId(), p.getNombre(), p.getMarca(), p.getDescripcion(), p.getPrecio(),
                    p.isActivo(), urlFoto(p));
        }
    }

    /** Con la fecha de la última carga (?v=…): si cambia la foto, cambia la URL y no se ve la vieja. */
    public static String urlFoto(Producto p) {
        if (p.getFotoActualizada() == null) return null;
        long version = p.getFotoActualizada().toEpochSecond(ZoneOffset.UTC);
        return "/api/v1/productos/" + p.getId() + "/foto?v=" + version;
    }
}

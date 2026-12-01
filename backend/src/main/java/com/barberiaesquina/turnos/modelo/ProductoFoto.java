package com.barberiaesquina.turnos.modelo;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** [Extensión] Foto de un producto (una por producto). */
@Entity
@Table(name = "producto_foto")
@Getter
@Setter
@NoArgsConstructor
public class ProductoFoto {

    @Id
    @Column(name = "id_producto")
    private Long idProducto;

    @Lob
    private byte[] contenido;

    private String tipo;
}

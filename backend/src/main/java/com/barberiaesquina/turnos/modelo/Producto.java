package com.barberiaesquina.turnos.modelo;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/** [Extensión] Producto que vende el local. Solo se muestra: no hay venta online. */
@Entity
@Table(name = "producto")
@Getter
@Setter
@NoArgsConstructor
public class Producto {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_producto")
    private Long id;

    private String nombre;
    private String marca;
    private String descripcion;

    /** null = "consultar precio". */
    private BigDecimal precio;

    private boolean activo = true;

    /** Cuándo se subió la foto; null = sin foto. */
    private LocalDateTime fotoActualizada;
}

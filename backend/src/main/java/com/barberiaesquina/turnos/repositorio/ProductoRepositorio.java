package com.barberiaesquina.turnos.repositorio;

import com.barberiaesquina.turnos.modelo.Producto;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ProductoRepositorio extends JpaRepository<Producto, Long> {

    List<Producto> findAllByOrderByIdAsc();

    List<Producto> findByActivoTrueOrderByIdAsc();
}

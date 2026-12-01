-- [EXT] Productos que vende el local (shampoo, ceras, tratamientos…).
-- Es una vidriera: el cliente los ve en la web y los consulta o compra en el local, no hay venta online.
CREATE TABLE producto (
    id_producto       BIGINT        NOT NULL AUTO_INCREMENT,
    nombre            VARCHAR(80)   NOT NULL,
    marca             VARCHAR(60)   NULL,
    descripcion       VARCHAR(300)  NULL,
    precio            DECIMAL(10,2) NULL,       -- NULL = "consultar precio"
    activo            BOOLEAN       NOT NULL DEFAULT TRUE,
    foto_actualizada  DATETIME      NULL,       -- va en la URL de la foto (?v=…), como en barbero
    CONSTRAINT pk_producto PRIMARY KEY (id_producto),
    CONSTRAINT ck_producto_precio CHECK (precio IS NULL OR precio >= 0)
);

-- La foto va aparte, igual que la de los peluqueros: listar productos no trae los bytes.
CREATE TABLE producto_foto (
    id_producto  BIGINT      NOT NULL,
    contenido    MEDIUMBLOB  NOT NULL,   -- el front la manda recortada a 600x600
    tipo         VARCHAR(20) NOT NULL,   -- image/jpeg, image/png o image/webp
    CONSTRAINT pk_producto_foto PRIMARY KEY (id_producto),
    CONSTRAINT fk_producto_foto_producto FOREIGN KEY (id_producto) REFERENCES producto (id_producto)
);

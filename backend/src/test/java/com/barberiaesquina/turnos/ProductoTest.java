package com.barberiaesquina.turnos;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.request.MockMultipartHttpServletRequestBuilder;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/** [Extensión] Vidriera de productos. */
class ProductoTest extends PruebaDeIntegracion {

    private static final byte[] PNG = {(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 13, 'I', 'H', 'D', 'R'};

    private long crear(String token, String cuerpo) throws Exception {
        String respuesta = mvc.perform(conToken(json(post("/api/v1/productos"), cuerpo), token))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return ((Number) JsonPath.read(respuesta, "$.id")).longValue();
    }

    private MockMultipartHttpServletRequestBuilder subir(long id, byte[] contenido, String token) {
        var pedido = multipart(HttpMethod.POST, "/api/v1/productos/{id}/foto", id)
                .file(new MockMultipartFile("archivo", "foto.png", "image/png", contenido));
        if (token != null) pedido.header("Authorization", "Bearer " + token);
        return pedido;
    }

    @Test
    void elDuenoCargaProductosYElClienteVeSoloLosVisibles() throws Exception {
        String dueno = login("agustin@test.com");
        long cera = crear(dueno, """
                {"nombre": " Cera mate ", "marca": "Reuzel", "descripcion": "Fijación fuerte", "precio": 12500}""");
        long shampoo = crear(dueno, """
                {"nombre": "Shampoo", "marca": "  ", "precio": null}""");

        mvc.perform(conToken(json(patch("/api/v1/productos/{id}/estado", shampoo), """
                {"activo": false}"""), dueno)).andExpect(status().isOk());

        // Sin login: solo los visibles, con el texto limpio y sin foto todavía.
        mvc.perform(get("/api/v1/productos"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].nombre").value("Cera mate"))
                .andExpect(jsonPath("$[0].marca").value("Reuzel"))
                .andExpect(jsonPath("$[0].precio").value(12500))
                .andExpect(jsonPath("$[0].foto").value(nullValue()));

        // El panel ve también los ocultos; la marca en blanco queda vacía y sin precio = consultar.
        mvc.perform(conToken(get("/api/v1/productos").param("todos", "true"), dueno))
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[1].marca").value(nullValue()))
                .andExpect(jsonPath("$[1].precio").value(nullValue()));

        mvc.perform(conToken(delete("/api/v1/productos/{id}", cera), dueno)).andExpect(status().isNoContent());
        mvc.perform(get("/api/v1/productos")).andExpect(jsonPath("$", hasSize(0)));
    }

    @Test
    void laFotoSeSubeSeVeSinLoginYSeBorraConElProducto() throws Exception {
        String dueno = login("agustin@test.com");
        long id = crear(dueno, """
                {"nombre": "Aceite para barba", "precio": 8000}""");

        mvc.perform(subir(id, PNG, dueno))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.foto", startsWith("/api/v1/productos/" + id + "/foto?v=")));
        mvc.perform(get("/api/v1/productos"))
                .andExpect(jsonPath("$[0].foto", startsWith("/api/v1/productos/" + id + "/foto?v=")));
        mvc.perform(get("/api/v1/productos/{id}/foto", id))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.IMAGE_PNG))
                .andExpect(content().bytes(PNG));

        // Borrar un producto con foto no choca con la FK de la foto.
        mvc.perform(conToken(delete("/api/v1/productos/{id}", id), dueno)).andExpect(status().isNoContent());
        mvc.perform(get("/api/v1/productos/{id}/foto", id)).andExpect(status().isNotFound());
    }

    @Test
    void soloElDuenoEditaYSoloSeAceptanImagenes() throws Exception {
        String dueno = login("agustin@test.com");
        long id = crear(dueno, """
                {"nombre": "Cera"}""");

        String barbero = login("santiago@test.com");
        mvc.perform(conToken(json(post("/api/v1/productos"), """
                {"nombre": "Otro"}"""), barbero)).andExpect(status().isForbidden());
        mvc.perform(json(post("/api/v1/productos"), """
                {"nombre": "Otro"}""")).andExpect(status().isUnauthorized());
        mvc.perform(subir(id, PNG, barbero)).andExpect(status().isForbidden());

        byte[] svg = "<svg xmlns='http://www.w3.org/2000/svg'><script>alert(1)</script></svg>".getBytes();
        mvc.perform(subir(id, svg, dueno))
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.detail").value("Subí una imagen JPG, PNG o WEBP"));

        mvc.perform(conToken(json(post("/api/v1/productos"), """
                {"nombre": "", "precio": -1}"""), dueno)).andExpect(status().isBadRequest());
    }
}

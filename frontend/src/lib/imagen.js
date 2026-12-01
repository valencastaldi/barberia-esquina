/**
 * Prepara una foto antes de subirla: la deja cuadrada y chica, en JPEG. Así pesa unos
 * 30-80 KB aunque venga de un celular de 12 MP, y al redibujarla se pierden los datos
 * ocultos del archivo (ubicación GPS, modelo del celular).
 *
 * Opciones:
 *  - lado:   tamaño final en px (400 para las fotos de perfil).
 *  - ajuste: "cubrir" recorta desde el centro (caras); "contener" entra entera y se
 *            rellena el resto con el fondo (productos: un frasco alto no pierde la tapa).
 *  - fondo:  color de relleno (y de las partes transparentes de un PNG).
 *
 * Devuelve { blob, vistaPrevia } o lanza un Error con un mensaje para mostrar.
 */
export async function prepararFoto(archivo, { lado = 400, ajuste = "cubrir", fondo = "#14171C" } = {}) {
  if (!/^image\/(jpeg|png|webp)$/.test(archivo.type)) {
    throw new Error("Elegí una imagen JPG, PNG o WEBP.");
  }
  if (archivo.size > 15 * 1024 * 1024) {
    throw new Error("La imagen es muy pesada (más de 15 MB).");
  }

  let imagen;
  try {
    // createImageBitmap respeta la orientación que guarda el celular (foto parada o acostada).
    imagen = await createImageBitmap(archivo, { imageOrientation: "from-image" });
  } catch {
    throw new Error("No pudimos leer la imagen. Probá con otra.");
  }

  const canvas = document.createElement("canvas");
  canvas.width = lado;
  canvas.height = lado;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = fondo;
  ctx.fillRect(0, 0, lado, lado);

  if (ajuste === "contener") {
    const escala = Math.min(lado / imagen.width, lado / imagen.height);
    const ancho = imagen.width * escala;
    const alto = imagen.height * escala;
    ctx.drawImage(imagen, (lado - ancho) / 2, (lado - alto) / 2, ancho, alto);
  } else {
    const corte = Math.min(imagen.width, imagen.height);
    ctx.drawImage(imagen, (imagen.width - corte) / 2, (imagen.height - corte) / 2, corte, corte, 0, 0, lado, lado);
  }
  imagen.close?.();

  const blob = await new Promise((listo) => canvas.toBlob(listo, "image/jpeg", 0.86));
  if (!blob) throw new Error("No pudimos procesar la imagen. Probá con otra.");
  return { blob, vistaPrevia: canvas.toDataURL("image/jpeg", 0.86) };
}

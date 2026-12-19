# sky-bounce

Juego arcade en español para móvil y escritorio. Abre index.html o ejecuta `python3 -m http.server 8000` y visita http://localhost:8000. No requiere compilación.

## Cómo jugar

Desliza un dedo, mueve el ratón o usa las flechas o A y D. Un rebote suma un punto y un golpe centrado suma dos. Encadena tres golpes centrados para obtener un escudo que evita una caída. Solo puedes guardar un escudo. La plataforma se estrecha y la pelota acelera hasta los 32 rebotes. Pulsa Esc o P para pausar.

Los cinco mejores resultados se guardan en localStorage por navegador y origen. Si el navegador bloquea el almacenamiento, las marcas duran hasta recargar.

## Ranking mundial

En la versión de GitHub Pages pulsa Subir marca al terminar y confirma Publicar. El servicio de Sites guarda el alias, la mejor puntuación, la fecha y una huella de un identificador aleatorio del navegador. Se envían también los rebotes y la duración para comprobar la coherencia de la marca. Se muestran los diez primeros y tu posición al enviar. En caso de empate gana quien llegó antes. Los alias pueden repetirse. Borrar los datos del navegador crea una identidad nueva. La validación es básica y no impide todas las trampas.

La tabla pública está en https://sky-bounce-ranking-kikomez.escosa-4242.chatgpt.site/ . El servidor es un Worker con D1 alojado aparte. El HTML descargable solo publica desde el dominio autorizado de GitHub Pages.

## Publicación

En Settings → Pages, selecciona Deploy from a branch, rama main y carpeta / (root). Guarda los cambios. La publicación desde un repositorio privado requiere un plan compatible. El sitio puede ser público aunque el código sea privado.

Con HTTPS puedes instalar el juego desde el navegador o añadirlo a la pantalla de inicio. Después de la primera carga completa funciona sin conexión. Incrementa cacheName en sw.js en cada versión para actualizar los archivos guardados.

La fuente Jersey 10 se distribuye con su licencia en FONT-LICENSE.txt.

El directorio backend contiene una copia del Worker y su migración SQL. Ejecuta `cd backend && node test.mjs` con Node 24. Los cambios en ese directorio requieren otro despliegue en Sites.

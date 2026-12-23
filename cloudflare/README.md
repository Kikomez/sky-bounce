# Sky Bounce en Cloudflare

Pages compila la rama `migration/sky-bounce-cloudflare` con Node 22.16 o posterior y `node cloudflare/pages.mjs`, salida `cloudflare/build/pages`. El proyecto sky-bounce tiene una única vinculación de producción `DB` para sky-bounce-db. Las vistas previas no deben tener acceso a la base de producción. La API solo responde en sky-bounce.pages.dev. La fase predeterminada es live. Para mantenimiento, establecer SKY_PHASE=read tanto en compilación como en ejecución y volver a desplegar.

Los cambios normales del juego se hacen en los archivos raíz de la rama de producción. El empaquetado adapta rutas, entrada, API y caché. Comprobar `revision.txt` y los siete modos de `/api/scores`. Ejecutar `npm test` desde backend, luego `node cloudflare/pages.mjs` y `python cloudflare/bridge-test.py` desde la raíz con Playwright y Chromium.

## Continuidad

El servicio de Sites reenvía peticiones de versiones antiguas. Mantener el servicio y la base de origen sin escrituras propias. No volver a servir la instantánea antigua como base activa. Cualquier reversión debe conservar los datos posteriores al traslado en D1. No publicar datos, claves, SQL de producción ni copias de jugadores en Git.

La dirección de GitHub Pages debe servir solo el contenido de `cloudflare/build/redirect`. Mantener su ruta y el acceso al almacenamiento local. Al cambiar bridge.js, bridge.html o redirect-sw.js actualizar también la publicación de GitHub Pages. Desde GitHub se copia el perfil automáticamente en la misma pestaña. La función /api/traslado devuelve el contenido cifrado sin persistirlo. El navegador descifra y conserva la copia de origen. Si el traslado falla, abrir ?archivo=1 en GitHub y usar el archivo cifrado y su código privado en /bienvenida, en un navegador sin otro perfil. No borrar la app instalada antes de verificar el progreso.

GitHub Pages publica la raíz de main. Sus cuatro archivos de entrada deben coincidir con build/redirect. Las entradas originales del juego están en cloudflare/game. Para publicar cambios del puente, copiar los cuatro archivos generados a la raíz del repositorio y actualizar main una vez comprobado el despliegue en Cloudflare. No cambiar la configuración de los demás proyectos.

# Sky Bounce en Cloudflare Pages

Destino exclusivo previsto `sky-bounce.pages.dev`. Mantener el servicio actual hasta comprobar que ese dominio pertenece al proyecto nuevo y verificar la copia de datos. No conectar un repositorio a Pages. Usar carga directa del directorio compilado. No tocar zonas, DNS, rutas ni vinculaciones de otros proyectos.

## Ensayo

- `node cloudflare/build.mjs` prepara el juego y las funciones de Pages en `cloudflare/build/public`. El directorio `redirect` es independiente y solo corresponde a la dirección antigua.
- `node cloudflare/api-test.mjs` comprueba la API con una base en memoria. `python cloudflare/bridge-test.py` prueba el traslado con orígenes simulados y datos ficticios.
- `node cloudflare/check.mjs` recibe por entrada estándar un objeto con las nueve tablas completas. Ensaya la restauración en memoria, comprueba los valores y genera huellas de los rankings. No guardar datos, credenciales ni SQL de producción en Git ni en el sitio.
- La herramienta de lectura de Sites puede truncar valores largos. Parar ante una fila omitida o truncada. Las salas caducadas pueden quedar en el origen histórico, nunca omitir resultados, perfiles ni copias. Verificar de nuevo las nueve tablas antes de la migración final.

## Cambio de servicio pendiente

1. Confirmar la cuenta y disponibilidad exacta del nombre. Crear exclusivamente un proyecto Pages de carga directa nuevo y una base D1 nueva para Sky Bounce. Registrar sus identificadores. Si un nombre está ocupado, detenerse. Vincular solo esa base como `DB`. No usar una base ni un proyecto preexistentes.
2. Mantener el destino sin escrituras. El adaptador solo atiende `/api/*` en la URL de producción prevista. Sin `SKY_PHASE` responde 503. Con `read` admite solo lectura pública de clasificaciones. Las vistas previas no tienen acceso a producción.
3. Preparar una ventana breve de cierre de escrituras en el origen, dejando terminar duelos activos. Evitar dos bases que acepten escrituras a la vez. Comprobar envíos en cola, historial, copias, salas, cambios de perfil y amistades. Obtener dos lecturas completas estables. Conservar la base original. No utilizar el ensayo anterior como copia definitiva.
4. Generar el SQL en privado con `createSnapshot` e importar únicamente en una base vacía tras verificar su identificador y esquema. Comparar todas las filas por clave y valor, los siete rankings y los resultados de la API. Una importación parcial no se reintenta sobre la misma base.
5. Activar `SKY_PHASE=live` únicamente tras la verificación. Encauzar las solicitudes de clientes antiguos hacia el mismo destino sin alterar los identificadores. Probar alta, reintento sin duplicados, historial y restauración con una identidad de prueba aislada. Mientras haya escrituras nuevas no volver a una copia anterior sin reconciliarlas.
6. Recién entonces publicar el contenido de `redirect` por separado en la antigua URL. Mantener el origen web antiguo para leer el almacenamiento de cada usuario. Evitar un reenvío HTTP inmediato cuando existe un perfil local. Validar Safari, la app instalada y ventanas emergentes. Mantener una vía alternativa para dispositivos que separen el almacenamiento o bloqueen ventanas.

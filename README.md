# Profe Pablo STEAM · Puntos y premios

El docente ingresa con su correo y contraseña. Solo las cuentas verificadas y autorizadas en la base pueden crear fichas, asignar puntos o registrar canjes. La sesión se mantiene en memoria hasta salir o recargar.

## Uso en clase

En **Mis cursos y estudiantes**, selecciona un curso y pulsa **Imprimir QR del curso**. Elige la impresora o guarda un PDF. Usa A4 vertical con escala al 100 % y sin encabezados ni pies de página del navegador. Cada hoja incluye hasta 12 tarjetas recortables con el alias, el curso y el QR de identificación. Los enlaces privados y saldos quedan fuera de la impresión.

Selecciona un curso para editar su nombre o eliminarlo. Eliminar un curso deja a sus estudiantes en **Sin curso**. Para cambiar un alias o eliminar un alumno, abre su ficha. Las fichas en la **Papelera de alumnos** conservan el historial y quedan fuera del escáner y de la consulta por enlace. Al restaurarlas vuelven al curso original, o a **Sin curso** si el curso ya no existe o el alias está ocupado. **Borrar definitivamente** elimina también el historial y requiere escribir ELIMINAR.

En **Mis cursos y estudiantes**, escribe un nombre y pulsa **Crear curso**. Selecciona el curso antes de crear fichas. Las fichas previas aparecen en **Sin curso**. Abre una ficha y elige un destino para asignarla o cambiarla de curso sin alterar el enlace, QR, saldo ni historial.

En **Escanear QR**, confirma el curso en el selector y abre la cámara. Presenta los códigos de los estudiantes uno tras otro. La cámara ignora el mismo código mientras siga siendo el último leído. El contador marca estudiantes distintos de la sesión y se reinicia al salir o cambiar de curso. Los puntos se conservan. Solo se aceptan códigos del curso elegido, también en el ingreso manual.

En **Docente → Catálogo de premios**, escribe el nombre y costo en puntos y pulsa **Publicar premio**. Puedes editarlo, ocultarlo o volver a publicarlo. Los cambios aparecen en los enlaces existentes en la siguiente actualización. El estudiante ve qué puede canjear y cuántos puntos le faltan. Para entregar el premio, abre su ficha desde **Mis estudiantes**, pulsa **Canjear** en el premio y confirma el descuento. Los canjes anteriores conservan su valor.

1. En **Docente**, activa tu cuenta con el correo autorizado, confirma el mensaje y vuelve a la aplicación para iniciar sesión.
2. Crea una ficha con un alias. En **Entregar acceso al estudiante**, copia el enlace privado y entrégalo individualmente.
3. El estudiante abre el enlace o lo pega en **Estudiante**. El saldo se actualiza cada cinco segundos. El QR visible solo contiene el identificador de la ficha.
4. En **Escanear QR**, lee la tarjeta para sumar un punto. También puedes ingresar el ID del QR manualmente. Se bloquean lecturas de la misma ficha en menos de diez segundos. Abrir una ficha desde la lista no suma puntos.
5. Para registrar un premio entregado, abre la ficha, escribe el concepto y el costo en puntos y confirma. El canje de una décima queda registrado en el historial. El docente debe aplicar cualquier cambio de calificación en su sistema de notas.

El enlace privado permite consultar el saldo y los diez últimos movimientos a quien lo posea. Si se comparte por error, usa **Renovar enlace**. Evita nombres completos, notas u otros datos personales en alias y conceptos.

## Configuración

- En un proyecto Supabase con confirmación de correo habilitada, ejecutar `supabase/schema.sql`. En Authentication, configurar Site URL con la dirección HTTPS de la aplicación. Para autorizar una cuenta, ejecutar en el editor SQL privado, sustituyendo el ejemplo por su correo en minúsculas.

  ```sql
  insert into steam_private.docentes(correo) values ('ejemplo@example.org') on conflict do nothing;
  ```
- En la primera consulta autorizada se vincula el identificador de la cuenta confirmada. Para revocar el acceso se elimina la fila correspondiente de `steam_private.docentes`.
- Crear `.env.local` con `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY`. Usar exclusivamente la clave publicable. No incluir claves privadas en el cliente.
- Ejecutar `npm ci` y `npm run dev`. Para probar el resultado final usar `npm run build` y `npm run preview`. Para publicar en GitHub Pages desde un clon con el remoto correcto, ejecutar `npm run deploy`. La rama de publicación es `gh-pages`.
- La prueba aislada de PostgreSQL se ejecuta con `node supabase/test.mjs` tras instalar `@electric-sql/pglite` como dependencia de pruebas. No requiere credenciales ni acceso a la base de producción.

# Profe Pablo STEAM

Prototipo en React y Vite para consultar fichas de estudiantes por QR. Los tres perfiles son ficticios y se incluyen en la aplicación. La selección de perfil solo cambia la vista. Cualquier visitante puede consultar todas las fichas.

## Ejecutar en desarrollo

Desde la carpeta `profepablo_steam`, con Node.js y npm instalados, ejecuta `npm ci` para instalar las dependencias y `npm run dev` para iniciar Vite. Abre la dirección local que imprima la terminal.

## Probar la consulta

1. Elige **Estudiante** y selecciona una ficha. Muestra el QR en otra pantalla o imprime el archivo descargado.
2. En el equipo con cámara, elige **Docente** y pulsa **Escanear QR**. Permite el acceso a la cámara desde localhost o HTTPS.
3. Comprueba el resultado con la tabla. También puedes escribir el código en **Buscar**.
4. Pulsa **Leer otro código** para repetir la prueba. Un QR ajeno a la demo debe mostrar un aviso.

| Código | Ficha |
| --- | --- |
| STEAM-001 | Sofía Torres |
| STEAM-002 | Mateo Díaz |
| STEAM-003 | Elena Ruiz |

## Preparar la publicación

Ejecuta `npm run build` y después `npm run preview` para comprobar la carpeta generada `dist`. Los recursos utilizan rutas relativas.

Para publicar con el script incluido, primero vincula el repositorio Git con el remoto `origin` de tu proyecto en GitHub y sube el código fuente. Desde `profepablo_steam`, `npm run deploy` compila y publica el contenido de `dist` en la rama `gh-pages`. Configura GitHub Pages para servir la raíz de esa rama.

## Antes de usar datos reales

La demo funciona sin Supabase. Los archivos de autenticación, rutas protegidas, cliente de Supabase y esquema SQL siguen pendientes. Mantén los datos personales fuera del repositorio y de la compilación pública. Antes de conectar fichas reales, implementa autenticación y permisos de lectura en la base de datos. El código QR identifica una ficha y por sí solo no acredita permisos.

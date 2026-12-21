# Guía: publicar el pago en línea y cargar los cursos de Chamilo

Hazlo solo cuando haya permiso para desplegar. Sigue el orden: primero el backend, luego los cursos y al final la web.

La web solo ofrece el pago en línea en los cursos que ya tienen su curso de Chamilo asignado. Los demás siguen con los medios de pago de siempre.

## 0. Publicar el backend

1. Guarda una copia de la base de datos.
2. Sigue `docs/despliegue-inscripcion.md` del repositorio `Idema_backend` (variables, `alembic upgrade head`, reinicio y cron).
3. En CulqiPanel, registra el webhook `https://idema.edu.pe/api/v1/webhooks/culqi` con el evento `charge.creation.succeeded` y activa Yape.
4. Configura el correo (SMTP). Sin él, el alumno no recibe su acceso a Chamilo.
5. Revisa las órdenes `pendiente` antiguas y anula las que no tengan un cargo en CulqiPanel: impiden volver a pagar ese curso en línea.

## 1. Cargar los cursos de Chamilo (backend)

1. Entra al cPanel con la cuenta `idemaedu` y abre **Terminal**.
2. Con **Administrador de archivos**, sube la lista a `~/idema_backend/lista.csv`. Necesita las columnas `slug` y `codigo_chamilo`; las filas sin código se saltan.
3. Primero revísala, sin guardar nada:
   ```bash
   cd ~/idema_backend
   .venv/bin/python cargar_cursos_chamilo.py lista.csv
   ```
   Tiene que decir `28 cursos listos (falta --guardar)`. Si muestra errores, no se guarda nada: corrige la lista y vuelve a correrlo.
4. Guarda:
   ```bash
   .venv/bin/python cargar_cursos_chamilo.py lista.csv --guardar
   ```
   Tiene que decir `28 cursos guardados`.

## 2. Publicar la web

1. Confirma que los cambios del pago estén en `main`.
2. En el servidor, confirma que `~/repositories/idema/.env` tenga `VITE_CULQI_PUBLIC_KEY` con la llave **pública** de Culqi. Nunca pongas la llave secreta.
3. En cPanel, entra a **Git Version Control**, abre `idema` y en **Pull or Deploy** haz **Update from Remote** y luego **Deploy HEAD Commit**.
4. Abre https://idema.edu.pe/cursos/bioseguridad. Tiene que salir el botón «Pagar con tarjeta o Yape».
5. Abre https://idema.edu.pe/api/v1/conceptos-cobro/publicos. Tiene que mostrar datos, no la página web.

## 3. Probar

1. Compra un curso barato con una tarjeta real.
2. Revisa que:
   - la web diga «Pago aprobado»;
   - el alumno reciba el correo con el acceso a Chamilo;
   - el pago aparezca en el Contable.

## Si algo sale mal

- **La web:** cPanel solo despliega el último commit de la rama. Revierte en GitHub el pull request del pago y repite **Update from Remote** y **Deploy HEAD Commit**. Si el backend falla, la web muestra sola los medios de pago de siempre.
- **Un pago sin inscripción:** cada hora se reintenta solo con `reintentar_inscripciones.py`.
- **Un pago sin confirmar:** busca el cargo en CulqiPanel. Si no existe, anula la orden en el panel y el alumno podrá pagar de nuevo.

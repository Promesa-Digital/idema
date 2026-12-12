# Guía: publicar el pago con tarjeta y cargar los cursos de Chamilo

Hazlo solo cuando haya permiso para desplegar. Sigue el orden: primero los cursos, después la web. Así nadie paga sin quedar inscrito.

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

1. Une el pull request `feature/pago-tarjeta-web-actual` a `main`.
2. En el servidor, confirma que `~/repositories/idema/.env` tenga `VITE_CULQI_PUBLIC_KEY` con la llave **pública** de Culqi. Nunca pongas la llave secreta.
3. En cPanel, entra a **Git Version Control**, abre `idema` y en **Pull or Deploy** haz **Update from Remote** y luego **Deploy HEAD Commit**.
4. Abre https://idema.edu.pe/cursos/bioseguridad. Tiene que salir el botón «Pagar con tarjeta».

## 3. Probar

1. Compra un curso barato con una tarjeta real.
2. Revisa que:
   - la web diga «Pago aprobado»;
   - el alumno reciba el correo con el acceso a Chamilo;
   - el pago aparezca en el Contable.

## Si algo sale mal

- **La web:** en Git Version Control, vuelve a desplegar el commit anterior (`a9a53dc`). Si el backend falla, la web muestra sola los medios de pago de siempre.
- **Un pago sin inscripción:** cada hora se reintenta solo con `reintentar_inscripciones.py`.

## Pendiente de José Manuel

- Configurar en Culqi el webhook a `https://idema.edu.pe/api/v1/webhooks/culqi`.
- Configurar el correo (SMTP) para que llegue el acceso al alumno.

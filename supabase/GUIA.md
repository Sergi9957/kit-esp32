# Activar las cuentas y los mensajes

Necesitas una cuenta de [Supabase](https://supabase.com/). El plan gratuito es suficiente.

## 1. Crea el proyecto

Crea un proyecto en una región de la Unión Europea y guarda la contraseña de la base de datos en tu gestor de contraseñas. No hace falta en la web.

## 2. Crea las tablas

Abre **SQL Editor**, pega entero [esquema.sql](esquema.sql) y ejecútalo una sola vez. El resultado muestra un código de invitación: es para tu propia cuenta. Caduca a los 7 días.

## 3. Ajusta el acceso

En **Authentication**:

- En el proveedor **Email**, desactiva **Confirm email**. El servicio de correo incluido solo escribe a miembros del proyecto, así que a los alumnos no les llegaría el mensaje.
- Pon la longitud mínima de contraseña en **12**.
- Comprueba que la verificación en dos pasos con aplicación (TOTP) está activada.

## 4. Conecta la web

Copia la dirección del proyecto y la clave **publicable** (`sb_publishable_…`) en [docs/config.js](../docs/config.js). Esa clave está pensada para ser pública. La clave **secreta** no debe estar nunca en este repositorio.

Después, en [docs/index.html](../docs/index.html) y [docs/_headers](../docs/_headers), cambia `https://*.supabase.co` por la dirección exacta de tu proyecto. Así la web solo podrá enviar datos a tu base de datos.

## 5. Conviértete en administrador

1. Regístrate en la web con el código del paso 2.
2. En **SQL Editor**, ejecuta esto con tu nombre de usuario:

```sql
update public.perfiles set rol = 'admin' where nombre = 'TU_NOMBRE';
```

3. Recarga la web, abre tu cuenta y activa la verificación en dos pasos.
4. Pulsa **Crear invitación** y dale el código a tu alumno.

## Mantenimiento

- **Pausa:** el plan gratuito detiene el proyecto tras una semana sin uso. Se reactiva desde el panel de Supabase.
- **Copias:** el plan gratuito no las hace. Descarga una **copia cifrada** desde tu cuenta cada semana y guarda la contraseña aparte. Para recuperarla, ábrela en tu cuenta y sigue [restaurar.sql](restaurar.sql). Las copias no incluyen correos ni contraseñas.
- **Contraseña olvidada:** ejecuta esto en **SQL Editor** con una contraseña temporal y pide al alumno que la cambie al entrar.

```sql
update auth.users
   set encrypted_password = extensions.crypt('CONTRASEÑA_TEMPORAL', extensions.gen_salt('bf'))
 where email = 'CORREO_DEL_ALUMNO';
```

- **Borrar una cuenta:** en **Authentication > Users**. Se borran también su progreso y sus mensajes.
- **Cerrar todas las sesiones:** si sospechas de un acceso ajeno, ejecuta esto en **SQL Editor**. Quien ya esté dentro puede seguir hasta una hora, lo que dura su acceso actual.

```sql
delete from auth.sessions;
```

- **Actividad:** las altas, las invitaciones y los cambios de rol quedan en `privado.registro`. Los inicios de sesión, en los registros de Authentication.

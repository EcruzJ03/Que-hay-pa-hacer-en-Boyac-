# Migraciones de Supabase

Las migraciones están separadas por responsabilidad única y deben ejecutarse en orden lexicográfico:

1. `0001_schema.sql`: extensiones, tipos, tablas, relaciones, índices, compatibilidad no destructiva y bucket `media`.
2. `0002_functions.sql`: autorización por rol, perfiles, sincronización de usuarios, timestamps e integridad de agenda y multimedia.
3. `0003_policies.sql`: grants de Data API, RLS para contenido público, usuarios, reservas, administradores y Storage.
4. `0004_triggers.sql`: triggers de `auth.users`, timestamps, validación de actividades y validación de referencias multimedia.

La cuenta administradora se determina exclusivamente por el dominio del correo registrado en `auth.users`: una dirección que termine en `@uptc.edu.co` recibe el rol `admin`; cualquier otra cuenta recibe `user`. No se usa `user_metadata` para autorizar operaciones.

Toda la multimedia editorial se registra en `media_assets` y se vincula mediante `destino_media`, `evento_media` o `slides.media_id`. Las imágenes pueden usar Storage o una URL externa. Los videos requieren `mime_type` de video y `duration_seconds` entre 0 y 10 segundos; la restricción está en la tabla y se refuerza con trigger al vincular el recurso.

Los eventos tienen fechas de inicio y fin, agenda por actividad, precios en COP, comidas, artistas posibles y campos explícitos para marcar información no verificada. Las políticas públicas ocultan automáticamente eventos cuyo `fecha_fin` ya pasó según el calendario de Colombia (`America/Bogota`).

No hay operaciones `DROP` ni `TRUNCATE`. Las columnas agregadas para compatibilidad usan `ADD COLUMN IF NOT EXISTS`. Antes de aplicar en producción conviene ejecutar las migraciones en un proyecto de staging y validar con el RLS Tester o `supabase db advisors`.

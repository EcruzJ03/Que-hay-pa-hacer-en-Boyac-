# ¿Qué hay pa’ hacer en Boyacá?

> Plataforma turística interactiva para descubrir destinos, eventos, gastronomía, rutas y experiencias de Boyacá, Colombia.

<p align="center">
  <img src="que_hay_para_hacer_en_boyaca/public/images/Jerico-login.jpeg" alt="Experiencia turística de Jericó, Boyacá" width="48%" />
  <img src="que_hay_para_hacer_en_boyaca/public/images/cienega-register.jpeg" alt="Experiencia turística de Ciénega, Boyacá" width="48%" />
</p>

## Descripción

**¿Qué hay pa’ hacer en Boyacá?** es una aplicación web orientada al turismo regional. Permite explorar los municipios del departamento, consultar sus atractivos turísticos, descubrir eventos próximos, conocer comidas típicas y planear recorridos personalizados.

La plataforma combina contenido editorial administrable, mapas interactivos, autenticación por roles, rutas guardadas, reservas, PQRSD, calificaciones y un asistente inteligente llamado **Sumercé Bot**.

El proyecto fue diseñado para mantener una experiencia visual cálida y cercana a la identidad boyacense, sin sacrificar rendimiento, accesibilidad ni escalabilidad técnica.

## Funcionalidades principales

### Exploración turística

- Catálogo de municipios y destinos de Boyacá.
- Información editorial por destino.
- Provincia, coordenadas, descripción y tipo de destino.
- Sitios turísticos asociados a cada municipio.
- Enlaces de ubicación para consultar los lugares directamente en el mapa.
- Galerías de imágenes y videos administrables.
- Detalles turísticos en ventanas accesibles y desplazables.
- Carrusel principal con imágenes y clips de video.

### Eventos próximos

- Módulo independiente para consultar eventos de Boyacá.
- Fechas, horarios, lugares y actividades.
- Misas, rutas navideñas, celebraciones, música, juegos y actividades culturales.
- Comidas disponibles asociadas a eventos.
- Precios en pesos colombianos.
- Etiquetas para diferenciar información oficial y datos por confirmar.
- Ocultamiento automático de eventos terminados.
- Filtros basados en fechas vigentes para Colombia.

### Mapa interactivo

- Visualización de destinos sobre el mapa.
- Coordenadas provenientes de Supabase.
- Selección de municipios y sitios turísticos.
- Enfoque del mapa según la ruta activa.
- Recorridos organizados por destino y orden de visita.
- Integración con las rutas manuales y las rutas creadas por Sumercé Bot.

### Sumercé Bot

Asistente turístico inteligente especializado en Boyacá.

Puede responder preguntas como:

- ¿Dónde quedan las termales?
- ¿Qué puedo visitar en Paipa?
- ¿Qué sitios turísticos hay cerca de Tunja?
- ¿Qué eventos próximos hay en Jericó?
- ¿Qué comidas típicas y precios están registrados?
- ¿Cómo puedo organizar una ruta de varios días?

También puede construir itinerarios personalizados teniendo en cuenta:

- Punto de partida.
- Destinos solicitados.
- Número de días.
- Tipo de transporte.
- Preferencias del viajero.
- Naturaleza, gastronomía, historia, termales, aventura o descanso.
- Eventos vigentes.
- Distancias y orden geográfico.

El planeador puede generar rutas de hasta 30 días y mostrar los destinos directamente sobre el mapa.

### Planeación de rutas

- Planeador manual de rutas.
- Planeador asistido por inteligencia artificial.
- Transporte en bus o vehículo particular.
- Organización por días.
- Máximo de 30 días de viaje.
- Guardado de rutas para usuarios autenticados.
- Progreso del recorrido destino por destino.
- Marcado de rutas terminadas.
- Calificación habilitada únicamente después de completar una ruta.
- Eliminación sincronizada de rutas guardadas.

### Usuarios y autenticación

- Registro e inicio de sesión con Supabase Auth.
- Sesiones persistentes.
- Roles de usuario y administrador.
- Acceso protegido al panel administrativo.
- Perfil de usuario.
- Navegación compartida entre perfil, rutas guardadas y atención al viajero.
- Validación de archivos para imágenes de perfil.

### Panel administrativo

El panel de administración permite gestionar el contenido turístico de la plataforma:

- Destinos.
- Descripciones municipales.
- Imágenes de portada.
- Galerías de imágenes.
- Clips de video de hasta 10 segundos.
- Carrusel principal.
- Usuarios registrados.
- Rutas terminadas.
- Calificaciones de rutas.
- Solicitudes PQRSD.

El contenido multimedia se almacena en Supabase Storage y sus referencias se registran en las tablas correspondientes.

### PQRSD

El sistema permite a los usuarios radicar:

- Peticiones.
- Quejas.
- Reclamos.
- Sugerencias.
- Denuncias.

Las solicitudes cuentan con:

- Radicado.
- Estado.
- Mensaje.
- Respuesta administrativa.
- Fecha de creación.
- Fecha de actualización.

Los administradores pueden consultar y responder las solicitudes desde el panel protegido.

## Arquitectura técnica

La aplicación utiliza una arquitectura orientada a servicios, con separación entre la interfaz, la lógica de negocio y el acceso a datos.

```text
src/
├── components/
│   ├── brand/
│   ├── site/
│   └── ui/
├── integrations/
│   └── supabase/
├── lib/
│   ├── api/
│   ├── services/
│   ├── mock/
│   └── planner.ts
├── routes/
│   ├── __root.tsx
│   ├── index.tsx
│   ├── admin.tsx
│   ├── eventos.tsx
│   ├── planear.tsx
│   ├── mi-ruta.tsx
│   ├── mi-viaje.tsx
│   ├── perfil.tsx
│   └── auth.tsx
├── router.tsx
├── routeTree.gen.ts
├── server.ts
└── start.ts

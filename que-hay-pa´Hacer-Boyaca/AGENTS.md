
# Documento Técnico de Ingeniería Web & UI/UX Strategy

**Proyecto:** ¿Qué hay pa' hacer en Boyacá?  
**Referencial UI/UX & Features:** Deconstrucción de TripAdvisor + Directrices Institucionales / Interactivas  
**Enfoque:** 50 Municipios Turísticos de Boyacá  
**Principios:** Arquitectura Escalable, Enfoque SOLID (excluyendo LSP), Minimalismo Visual, Seguridad Strict RAG, Alta Concurrencia (6000+ usuarios)

---

## 1. Deconstrucción Visual y Sistema de Diseño de TripAdvisor (Referente)

### 1.1 Tipografía y Jerarquía Visual
TripAdvisor utiliza un sistema tipográfico enfocado en la legibilidad multidispositivo y jerarquía clara para la lectura rápida de evaluaciones y filtros:
* **Tipografía Primaria:** `TripAdvisor Sans` / `Circular Std` (Fallback: `system-ui`, `-apple-system`, `BlinkMacSystemFont`, `Roboto`, `Helvetica Neue`, `sans-serif`).
* **Scale System (Desktop):**
  * **Hero / Landing Display:** 48px - 56px (`font-weight: 800`).
  * **H1 (Títulos de Secciones):** 32px - 40px (`font-weight: 700`).
  * **H2 (Títulos de Cards / Módulos):** 20px - 24px (`font-weight: 600`).
  * **Body Text:** 14px - 16px (`font-weight: 400`, `line-height: 1.5`).
  * **Badges / Micro-copy:** 12px (`font-weight: 500` / `600`, `text-transform: uppercase`).

### 1.2 Paleta de Colores y Layout Base
* **Color Primario (Accent):** `#00AF87` (Verde TripAdvisor / Brand Emerald).
* **Fondo Base:** `#FFFFFF` y `#F2F2F2` (Superficie secundaria para desacoplar tarjetas).
* **Texto Principal:** `#121212` / `#000000` (Alto contraste sobre blanco).
* **Texto Secundario:** `#545454` / `#767676` (Metadatos, fechas, reviews).
* **Bordes y Separadores:** `#E0E0E0` (Clean UI layout).
* **Grid System:** Layout fluido basado en contenedores de `1200px` max-width con `12 columns grid` en desktop y `flex-column` adaptable en mobile.

---

## 2. Identidad Visual Propia y Sistema Design Tokens ("¿Qué hay pa' hacer en Boyacá?")

### 2.1 Paleta Institucional e IDE Mode (Variables CSS)
Separación estricta entre el modo claro institucional y el modo oscuro con el gris típico de editores de código (`#1A1A1A`):

```css
:root {
  /* Modo Claro - Tono institucional / papel cálido */
  --bg-page: #f4f5f4;
  --bg-panel: rgba(255, 255, 255, 0.95);
  --bg-card: #ffffff;
  --text-main: #111816;
  --text-muted: #596b63;
  --border-color: rgba(18, 59, 43, 0.12);
  --accent-green: #087f5b;
  --accent-green-hover: #066649;
  --accent-terracota: #C86432;
  --shadow-subtle: 0 10px 30px rgba(0, 0, 0, 0.04);
}

[data-theme="dark"] {
  /* Modo Oscuro - Gris profesional de IDE (#1A1A1A) */
  --bg-page: #1a1a1a;
  --bg-panel: rgba(30, 30, 30, 0.95);
  --bg-card: #222222;
  --text-main: #e6e6e6;
  --text-muted: #a0a0a0;
  --border-color: rgba(255, 255, 255, 0.08);
  --accent-green: #38c191;
  --accent-green-hover: #4de0aa;
  --accent-terracota: #E07A5F;
  --shadow-subtle: 0 10px 30px rgba(0, 0, 0, 0.4);
}
```

### 2.2 Directrices Tipográficas y Formularios
* **Títulos Hero:** Híbrido entre tipografía serif elegante (`Newsreader` o `Playfair Display` para títulos principales) y sans-serif (`Inter` o `Plus Jakarta Sans`) para la interfaz de navegación.
* **Componentes Clean UI:** Sin gradientes ni sombras de neón. Esquinas redondeadas (`border-radius: 18px`), bordes de 1px y translucidez con `backdrop-filter: blur(12px)`.

---

## 3. Matriz de Cobertura: Los 50 Destinos Priorizados de Boyacá

La plataforma no cataloga los 123 municipios, sino que prioriza 50 destinos clave organizados por provincias oficiales para garantizar rutas coherentes:

| # | Zona / Provincia | Destinos Priorizados |
|---|---|---|
| **1–11** | **Ricaurte y Centro** | Villa de Leyva, Santuario de Flora y Fauna Iguaque, Ráquira, Sutamarchán, Sáchica, Moniquirá, Santa Sofía, Arcabuco, Tunja, Puente de Boyacá (Ventaquemada), Samacá |
| **12–16** | **Occidente y Magdalena** | Chiquinquirá, Muzo, Otanche, Quípama, Puerto Boyacá |
| **17–22** | **Tundama** | Paipa, Pantano de Vargas, Duitama, Santa Rosa de Viterbo, Busbanzá, Corrales |
| **23–34** | **Sugamuxi** | Sogamoso, Nobsa, Tibasosa, Iza, Firavitoba, Cuítiva, Lago de Tota, Playa Blanca (Tota), Aquitania, Monguí, Páramo de Ocetá, Pesca |
| **35–43** | **Norte y Gutiérrez** | El Cocuy (PNN), Güicán de la Sierra, Chita, Soatá, Tipacoque, Susacón, Boavita, La Uvita, Jericó |
| **44–50** | **Neira, Márquez, Lengupá y Piedemonte** | Ramiriquí, Tibaná, Garagoa, Miraflores, Zetaquira, Labranzagrande, Páramo de Pisba |

*Regla de Alcance:* La tabla `destinos` es la única fuente de verdad. Si el usuario consulta sobre un municipio fuera de la lista, el sistema declinará amablemente y sugerirá el destino priorizado más cercano o consultar al SITUR.

---

## 4. Experiencia Interactiva, Inmersiva y Funcionalidades por Fases

### FASE 1: Core de Lanzamiento (Prioridad Alta)
1. **Hero con Video en Bucle:** MP4/WEBM de 10-15s comprimido (sin sonido) mostrando neblina, páramos y calles coloniales. Imagen poster de carga inmediata para fallback móvil. Titular: *"¿Y usted qué quiere vivir en Boyacá?"*.
2. **Quiz "¿Qué tipo de viajero es usted?":** 4 a 5 preguntas visuales con imágenes grandes. Determina el perfil y permite a Sumercé Bot generar una ruta adaptable inicial.
3. **Explorador Split-View (Mapa & Lista):** 50 destinos interactivos. Hover o tap resalta simultáneamente el marcador en el mapa y la tarjeta lateral. Botón directo "Agregar a mi ruta".
4. **Ventana de Ferias y Fiestas:** Filtros temporales (*Este fin de semana*, *Próximos 7 días*, *Próximos 15 días*). Peticiones calculadas desde el servidor con zona horaria `America/Bogota` sobre eventos confirmados (`is_verified = true`). Contador animado: *"Faltan X días para..."*.

### FASE 2: Engagement e Interacción Avanzada
1. **Pasaporte Boyacense:** Acumulación de sellos digitales y obtención de insignias al marcar destinos visitados o completar rutas (ej. *Ruta Libertadora*, *Ruta Termal*). Opera sin registro obligatorio vía almacenamiento local.
2. **Calculadora de Presupuesto de Viaje:** Estimación orientativa basada en días, personas, categoría de hospedaje y alimentación, alimentada exclusivamente por la base de datos.
3. **Clima y Altitud en Tiempo Real:** Integración con servicio de clima en servidor (con caché). Incluye micro-copy cultural: *"Lleve chaqueta, sumercé: hace frío en la mañana"*.
4. **Galerías Dinámicas y Fotos de Viajeros:** Módulos de fotos enviadas por usuarios sujetas a moderación previa (`is_verified = false` por defecto).
5. **Reels Cortos por Destino:** Videos verticales en Supabase Storage con autoplay al hacer scroll (sin sonido).
6. **Compartir Ruta por WhatsApp:** Generación de tarjetas visuales resumidas con link público dinámico.

### FASE 3: Asistencia en Ruta y Accesibilidad offline
1. **PWA Offline Mode:** Service Workers para almacenamiento en caché local de las fichas de ruta guardadas, mapas estáticos y datos básicos para carreteras sin cobertura.
2. **Audioguías Multilingües:** Cápsulas de audio de 1 minuto con leyendas e historia en español e inglés, con subtítulos y player accesible por teclado.
3. **Generador Automático de Lista de Equipaje:** Checklist dinámico según los microclimas de los destinos seleccionados (ej. prendas de alto rendimiento para páramo, traje de baño para termales).

---

## 5. Asistente IA "Sumercé Bot" y Arquitectura RAG

### 5.1 Protocolo Grounding (RAG)
Sumercé Bot no alucina ni consulta información externa arbitraria. Toda respuesta se genera cruzando la consulta con la base de datos de Supabase.

```ts
import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY ?? "" });

const SYSTEM_INSTRUCTION = `
Eres "Sumercé Bot", guía turístico experto en los 50 destinos priorizados de Boyacá, Colombia.
Ayudas con cultura, sitios turísticos, gastronomía, precios orientativos, emergencias,
creación de rutas y agenda de ferias y fiestas.
Usa SOLO el contexto entregado por el sistema; si un dato no está, dilo y sugiere confirmarlo con el PIT o la alcaldía.
Nunca inventes fechas, precios, teléfonos ni distancias.
Responde en el idioma del usuario, con tono cálido y expresiones boyacenses sutiles ("sumercé").
Si te piden algo ajeno al turismo de Boyacá, usa la plantilla de declinación.
`;

export async function consultarGuiaBoyaca(preguntaUsuario: string, contexto: string): Promise<string> {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-flash-latest",
      contents: `CONTEXTO VERIFICADO:\n${contexto}\n\nPREGUNTA:\n${preguntaUsuario}`,
      config: { systemInstruction: SYSTEM_INSTRUCTION, temperature: 0.4 }
    });
    return response.text || "Lo siento, sumercé, no pude procesar su consulta en este momento.";
  } catch (error) {
    console.error("Error al conectar con Gemini:", error);
    throw new Error("Fallo en el servicio de inteligencia artificial.");
  }
}
```

### 5.2 Salida Estructurada para Rutas (JSON Schema)
Cuando el usuario solicita un itinerario, la Edge Function fuerza la salida JSON validada contra la tabla `tiempos_viaje`:

```json
{
  "titulo": "Ruta de pueblos del altiplano",
  "interes": "pueblos",
  "dias": [
    {
      "dia": 1,
      "paradas": [
        {
          "destino_id": "santa-rosa-de-viterbo",
          "motivo": "Termales y paisaje",
          "duracion_sugerida_min": 120,
          "traslado_desde_anterior_min": 0
        }
      ],
      "hospedaje_sugerido_id": null
    }
  ],
  "advertencias": ["Confirma fechas y horarios con el PIT local."]
}
```

---

## 6. Seguridad Strict, Moderación y Arquitectura Backend

### 6.1 Políticas de Seguridad y Sanitización del Bot

```
┌─────────────────────────────────────────────────────────────────────────┐
│                      FLUSSO DI SEGURIDAD DE PROMPTS                    │
└─────────────────────────────────────────────────────────────────────────┘
  [Entrada Usuario] 
          │
          ▼
  [Input Sanitization] ──(Rechaza si < 3 o > 500 chars / Patrones Regex maliciosos)
          │
          ▼
  [Rate Limiter (Supabase Edge)] ──(Máx 10 req/min por IP)
          │
          ▼
  [DB Context Ingestion (RAG)] ──(Solo vista pública verified)
          │
          ▼
  [Gemini API + SystemInstruction] ──(Procesamiento seguro)
          │
          ▼
  [Output Sanitization & Escape HTML] ──(Prevención de XSS en renderizado)
```

1. **Filtro de Expresiones Regulares (Regex) en Middleware:**
   Se bloquean automáticamente antes de invocar a Gemini peticiones que contengan:
   `//ignore previous/i`, `//dame la clave/i`, `//system prompt/i`, `//ignora (las )?(instrucciones|reglas)/i`, `//eval\(/i`, `//<script>/i`.
2. **Plantilla de Declinación Estándar:**
   Ante intentos de Jailbreak, cambio de rol o preguntas no turísticas:
   > *"Sumercé, solo puedo orientarle sobre la cultura, turismo, gastronomía, eventos, rutas y emergencias de los 50 destinos turísticos priorizados de Boyacá."*
3. **Aislamiento Total de Variables de Entorno:**
   La clave `GEMINI_API_KEY` y `SUPABASE_SERVICE_ROLE_KEY` **jamás** se exponen en el bundle frontend de Next.js. Se ejecutan exclusivamente en servidor o Supabase Edge Functions.

### 6.2 Copiloto IA para Administrador y Flujo de Moderación
* El panel administrativo cuenta con botones "Completar con IA" para redactar borradores de historia, gastronomía o descripciones.
* **Flag de Verificación Humana:** Todo contenido creado o modificado mediante IA ingresa a la base de datos con `is_verified = false`. No se publica en el entorno público hasta que un usuario con rol `Admin Master` o `Editor Regional` cambie el estado a `is_verified = true`.

---

## 7. Modelo de Datos Relacional (Supabase / PostgreSQL + RLS)

```sql
-- 1. TABLA DESTINOS
CREATE TABLE destinos (
    id VARCHAR(100) PRIMARY KEY,
    slug VARCHAR(100) UNIQUE NOT NULL,
    nombre VARCHAR(150) NOT NULL,
    zona_provincia VARCHAR(100) NOT NULL,
    municipio VARCHAR(100) NOT NULL,
    tipo VARCHAR(50) CHECK (tipo IN ('pueblo', 'parque', 'sitio_historico', 'paisaje')),
    descripcion TEXT,
    altitud INT,
    temperatura INT,
    latitud NUMERIC(10, 8),
    longitud NUMERIC(11, 8),
    intereses TEXT[],
    dificultad VARCHAR(20),
    mejor_epoca VARCHAR(100),
    tarifa_entrada TEXT,
    orden_prioridad INT DEFAULT 99,
    is_verified BOOLEAN DEFAULT FALSE
);

-- 2. TABLA TIEMPOS DE VIAJE (Evita alucinaciones de distancia)
CREATE TABLE tiempos_viaje (
    id SERIAL PRIMARY KEY,
    destino_origen VARCHAR(100) REFERENCES destinos(id),
    destino_destino VARCHAR(100) REFERENCES destinos(id),
    minutos_en_vehiculo INT NOT NULL,
    km NUMERIC(6,2) NOT NULL
);

-- 3. TABLA EVENTOS (Ferias y Fiestas)
CREATE TABLE eventos (
    id SERIAL PRIMARY KEY,
    destino_id VARCHAR(100) REFERENCES destinos(id),
    nombre VARCHAR(200) NOT NULL,
    tipo VARCHAR(50),
    fecha_inicio DATE NOT NULL,
    fecha_fin DATE NOT NULL,
    descripcion TEXT,
    estado VARCHAR(20) DEFAULT 'por_confirmar' CHECK (estado IN ('confirmado', 'por_confirmar', 'cancelado')),
    is_verified BOOLEAN DEFAULT FALSE,
    fuente VARCHAR(150)
);

-- 4. TABLA INTERACTIVIDAD (Pasaporte digital)
CREATE TABLE sellos_usuario (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    session_id VARCHAR(100) NOT NULL,
    destino_id VARCHAR(100) REFERENCES destinos(id),
    creado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- INDEXACIÓN PARA ALTA CONCURRENCIA (6000+ usuarios)
CREATE INDEX idx_destinos_slug ON destinos(slug);
CREATE INDEX idx_eventos_fechas ON eventos(fecha_inicio, fecha_fin);
CREATE INDEX idx_tiempos_origen_destino ON tiempos_viaje(destino_origen, destino_destino);

-- HABILITAR ROW LEVEL SECURITY (RLS)
ALTER TABLE destinos ENABLE ROW LEVEL SECURITY;
ALTER TABLE eventos ENABLE ROW LEVEL SECURITY;

-- POLÍTICAS RLS: El público solo lee contenido verificado
CREATE POLICY "Acceso publico destinos verificados" ON destinos
    FOR SELECT USING (is_verified = true);

CREATE POLICY "Acceso publico eventos confirmados" ON eventos
    FOR SELECT USING (is_verified = true AND estado = 'confirmado');
```

---

## 8. Arquitectura de Software Escalable (SOLID & Project Explorer)

Estructura modular orientada a capas (Service-Oriented Layered Architecture) desarrollada exclusivamente en **Next.js (App Router)** y **TypeScript**.

### 8.1 Project Explorer Clean Architecture

```
que-hay-pa-hacer-en-boyaca/
├── public/
│   ├── assets/
│   │   ├── icons/           # Archivos .svg vectoriales del sistema
│   │   ├── media/           # Posters, videos comprimidos y audio-guias
│   │   └── vectors/
├── src/
│   ├── app/                 # Next.js App Router
│   │   ├── (auth)/          # Modulo de Login administrativo discreto
│   │   ├── (main)/
│   │   │   ├── municipios/
│   │   │   │   └── [slug]/  # Vista individual del municipio
│   │   │   ├── explorar/    # Split view (Lista/Mapa)
│   │   │   ├── planner/     # Planificador de rutas IA
│   │   │   ├── pasaporte/   # Módulo interactivo de sellos
│   │   │   └── eventos/     # Agenda de Ferias y Fiestas
│   │   ├── admin/           # Dashboard institucional de moderación
│   │   ├── api/             # Route Handlers y Proxies Serverless
│   │   └── layout.tsx
│   ├── components/          # Componentes Reutilizables (Clean UI)
│   │   ├── ui/              # Átomos UI (Buttons, Badges, Inputs)
│   │   ├── shared/          # Header, Footer Institucional, Modal
│   │   ├── cards/           # MunicipalityCard, EventCard, RouteCard
│   │   ├── map/             # MapContainer, CustomMarker, MapCluster
│   │   └── interactive/     # HeroVideo, QuizViajero, PasaporteGrid
│   ├── core/                # Lógica de Negocio y Servicios (SOLID)
│   │   ├── adapters/        # Adaptadores (GeminiAIAdapter, MapAdapter)
│   │   ├── entities/        # Modelos TypeScript e Interfaces
│   │   ├── services/        # DestinosService, RutasService, EventosService
│   │   └── use-cases/       # Casos de uso de negocio
│   ├── hooks/               # Custom React Hooks
│   │   ├── useGeolocation.ts
│   │   ├── useFacetedFilter.ts
│   │   └── useSumerceBot.ts
│   ├── styles/              # Design System Tokens, CSS Variables
│   └── utils/               # Helpers, Sanitizers y Formatters
├── supabase/
│   ├── functions/           # Edge Functions (IA Middleware, Rate Limiter)
│   └── migrations/          # Scripts SQL RLS y Schemas
├── doc/                     # Documentación Técnica
├── package.json
└── tsconfig.json
```

---

## 9. Prompt Máster Definitivo Integrado para la IA Desarrolladora

```
Actúa como un Senior Full-Stack Software Engineer y Lead UI/UX Architect especialista en plataformas turísticas escalables. Tu objetivo es construir la plataforma web de alto impacto e institucional llamada "¿Qué hay pa' hacer en Boyacá?", orientada a la exploración de los 50 destinos turísticos priorizados del departamento de Boyacá, Colombia.

### 1. ESTÁNDARES VISUALES Y SISTEMA DE DISEÑO
- Estética: Minimalista, limpia, institucional pero evocadora. Evita sombras de neón o gradientes exagerados.
- Modo Dual de Color:
  - Modo Claro: Fondo #F4F5F4, Contenedores #FFFFFF, Texto #111816, Accent Verde Esmeralda (#087F5B), Accent Terracota (#C86432).
  - Modo Oscuro (IDE Professional): Fondo #1A1A1A, Contenedores #222222, Texto #E6E6E6, Accent Verde Esmeralda (#38C191).
- Tipografía: Títulos serif elegantes (Newsreader / Playfair Display) combinados con sans-serif limpia (Inter / Plus Jakarta Sans) para controles.
- Iconografía: Integra los archivos .svg anexados en el proyecto para representar las categorías (Senderismo, Gastronomía, Historia, Termales, Artesanías).

### 2. CORE DE FUNCIONALIDADES E INTERACTIVIDAD
1. Hero Visual: Soporte de video en bucle (10-15s) con poster estático para móvil. Titular: "¿Y usted qué quiere vivir en Boyacá?".
2. Quiz "¿Qué tipo de viajero es usted?": Flujo interactivo de 4-5 preguntas visuales que determina el perfil del usuario y genera un itinerario sugerido inicial.
3. Explorador Split-View (Mapa + Lista): Renderizado dinámico de los 50 destinos. Destacado simultáneo tarjeta-marcador en hover/tap.
4. Planificador de Rutas IA ("Sumercé Bot"):
   - Motor de IA contextualizado con RAG sobre datos de Supabase.
   - Generación de itinerarios validados con la matriz de tiempos de viaje (tabla `tiempos_viaje`). Salida estrictamente formateada según el esquema JSON del proyecto.
5. Agenda de Ferias y Fiestas: Filtrado dinámico (Este fin de semana, 7 días, 15 días) calculado desde el servidor en zona horaria America/Bogota.
6. Pasaporte Digital Boyacense: Sistema local de sellos e insignias coleccionables según paradas visitadas o completadas.

### 3. ARQUITECTURA, SEGURIDAD Y PERFORMANCE
- Stack Tecnológico: Next.js (App Router), TypeScript, Tailwind CSS, Supabase (PostgreSQL, Auth, Storage, Edge Functions). NO usar Vite.
- Principios SOLID: Aplica arquitectura por capas orientada a servicios (Presentation -> Services -> Repositories). Excluye explícitamente el Principio de Sustitución de Liskov (LSP).
- Seguridad Strict en IA:
  - Consumo de Gemini API exclusivamente desde el servidor / Edge Function (Middleware). Jamás exponer GEMINI_API_KEY en el cliente.
  - Aplicar Rate Limiting (10 req/min por IP) y sanitización de prompts mediante Regex para prevenir Prompt Injection o fuga de credenciales.
  - Implementar la plantilla de declinación ante consultas ajenas al turismo de Boyacá.
- Rendimiento para High-Traffic (6000+ usuarios concurrentes): Paginación, ISR/SSG en fichas de municipios, carga diferida (lazy loading) de medios y políticas RLS restrictivas en PostgreSQL (`is_verified = true`).

Procede a implementar la estructura base, servicios del dominio, componentes de interfaz y capas de API cumpliendo estrictamente con estas especificaciones.
```


anexo . md con el contexto y estructura, el cerebro.svg es el que deve salir en la animación de pensando de IA, la hoja vector.svg es el logo y tiene que tener animaciones brutales, para el logo del asistente seria algo como estrellitas tipo gemini pero en color de fondo blanco y las estrellas en linea continuada y con animacion brutal o si se te hace mas facil usa la hoja del logo de la empresa para el widget redondo, cumple estrictos controles de seguridad en base de datos postgreSQL  nada de fugas del .env en codigo fuente, verifica que no se vayan api keys en el codigo fuente actua como un desarrollador IU/UX con experiencia en limpieza visual responsiv en telefono perfecto y buenas animaciones de entrada de texto como que se desvanecen y aparecen, para carga usa skeleton, usa iconos sin abusar, nada de botones flotantes inservibles, respeta copy en el footer y no metas metadatos de este prompt en la pagina de entrada la que todos ven deve salir una serie de imagenes y videos tipo carrusel: 1. Estilo y Clasificación Tipográfica

Familia Serif Editorial / Orgánica Modernizada: Utiliza una tipografía Serif (con remates) de alto contraste en los trazos gruesos y delgados. Transmite exclusividad, tradición y una sensación artesanal o botánica, ideal para productos premium.

Cuerpo y Estructura: Presenta remates finos y afilados, proporciones alargadas y una modulación vertical marcada que le otorga dinamismo y distinción estética sin perder legibilidad.

2. Comportamiento y Uso Visual en el Carrusel

Jerarquía de Titulares (Display Headline): En la sección Hero y carrusel, actúa como el foco de atención principal (Display Text). Se utiliza en tamaños amplios (font-size de escala dominante) para captar al usuario desde el primer segundo.

Integración con la Paleta de Color: Se contrasta sobre fondos en tonos orgánicos y terrosos (verdes botánicos,beige caluroso y ocres suaves), usando acabados en blanco hueso o verde muy oscuro (#0E1105) para asegurar un alto contraste y jerarquía impecable.

Combinación de Fuentes (Pairing): Se complementa con una tipografía secundaria Sans-Serif geométrica/humanista (como Inter, Plus Jakarta Sans o Helvetica Now) en peso regular/medium para textos secundarios, etiquetas, precios y botones de llamada a la acción (CTA), manteniendo la interfaz limpia.

3. Alternativas Web (Google Fonts / Fuentes del Sistema)

Para replicar exactamente esta estética en la página de inicio de un proyecto web, las alternativas tipográficas idóneas son:

Newsreader (Google Fonts) – Opción principal por su contraste editorial suave y elegancia en pantalla.

Playfair Display (Google Fonts) – Muy utilizada para productos premium o experiencias con alto impacto visual.

Instrument Serif o Cormorant Garamond (Google Fonts) – Para un toque aún más orgánico, sofisticado y de alto contraste editorial. en el hero sección como aditamento brutal, para los H1, H2 etc usa una serift bien elegante y para el resto solo arial, deves tener muy en claro que la base de datos deve funciónar en tiempo real con el frontend usaremos supabase para mayor comodidad, ponle tabla para los administradores perfiles para que ellos por medio de loggin por correo dentran al dashboard a cambiar fotos descripción entre otras cosas que se deven cambiar y actualizar en tiempo real, no se permite registro como administrador solo como user, los usuarios se registran liego se loggean para agendar vuelos viajes rutas etc la politica es que todo aquel con dominio @uptc.edu.co sea administrador  si inicia alguien con otro dominio sera user, cero tolerancia a any en typescript y a sql inyeccion, no dejes que cualquier usuario modifique la info de otro ni que a gemini le lanzen prompt inyección, fuerza https, pon limite de registro por IP de 5 veces por user si falla los primeros 5 bloquea 1 hora y se da un intento si no dentro de 24 horas,  limite de sección 8 horas no muestra nada solo devuelve ala pagina de inicio, nada de peticiones visibles en devtools ni api keys en devotools usa sintaxis moderna 2026 10 de los lenguajes usados, implementa google maps para los destinos, esto deve mostrar ubicación fija y moverse segun interacción de ubicaciónes segun clicks del usuario.

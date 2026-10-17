# QR Chat

Aplicación Web Progresiva (PWA) de comunicación accesible punto a punto (P2P) y sin registro, diseñada para eliminar barreras en conversaciones presenciales entre personas sordas y oyentes, o personas que no comparten el mismo idioma.

---

## 🌟 Características Principales

- **Conexión Directa P2P sin Registro:**
  - Sin registros, cuentas ni servidores de base de datos intermedios.
  - Comunicación mediante WebRTC sobre la infraestructura de señalización de **PeerJS Cloud**.
  - El anfitrión genera un código QR; al escanearlo con la cámara del móvil, se inicia la sesión inmediatamente.

- **Resiliencia ante Fallos de Conectividad:**
  - Detección de estado de red (`offline`/`online`), errores de señalización o timeouts de negociación WebRTC.
  - Reintentos automáticos y manuales de reconexión.
  - Si la conexión no se puede establecer o no hay cobertura, la app ofrece de forma directa el **Modo 'Pasarse el móvil'**.

- **Modo 'Pasarse el móvil' (100% Sin Internet):**
  - **Modo Turnos:** Pantalla con avisos de turno claros (*Persona 1* / *Persona 2*) y botón de pase de teléfono.
  - **Modo Cara a Cara (Pantalla Dividida):** La mitad superior se orienta girada 180° para la persona sentada enfrente, permitiendo leer y escribir en tiempo real desde ambos ángulos.

- **Accesibilidad Visual (Texto en Pantalla Gigante):**
  - Al tocar cualquier mensaje dentro del chat, se amplía a pantalla completa en tipografía ultra-grande.
  - Controles de zoom (+ / -).
  - Modos de alto contraste (Negro puro, Blanco puro y Amarillo sobre Negro de alta accesibilidad).
  - Síntesis de voz (lectura en voz alta) y copiado rápido.

- **Almacenamiento Local y Gestión de Contactos:**
  - Las sesiones se guardan exclusivamente en el dispositivo mediante **IndexedDB** (con fallback automático a `localStorage`).
  - Las sesiones P2P finalizadas no se pueden retomar (conexiones efímeras), pero se conservan en el historial local.
  - Asignación y edición de nombres de contacto.
  - Vista agrupada por contacto (con recuento de mensajes y última fecha) o vista cronológica.
  - Eliminación individual de conversaciones o borrado total desde ajustes.

- **Bilingüe (Español / Inglés) y Temas (Dark / Light):**
  - Detección automática del idioma y tema del sistema operativo.
  - Selector manual en el panel de Ajustes.
  - Diseño minimalista en blanco y negro sin degradados (*no gradients*), con sutiles micro-animaciones y alto contraste.

- **PWA Instalable y Desplegable en la Nube:**
  - Service Worker con Workbox para funcionamiento offline del shell y del modo presencial.
  - Compatible con despliegue en **Vercel**, **Cloudflare Pages / Workers**, **Netlify** o cualquier alojamiento de estáticos.

---

## 🚀 Instalación y Desarrollo

### Requisitos

- Node.js 18+ o superior.
- npm 9+ o superior.

### Comandos

```bash
# Clonar o entrar al directorio del proyecto
cd qr-chat

# Instalar dependencias
npm install

# Iniciar servidor de desarrollo local
npm run dev

# Ejecutar suite de pruebas con Vitest
npm test

# Compilar para producción (tipado + bundle + PWA)
npm run build

# Previsualizar la compilación de producción
npm run preview
```

---

## 🏛️ Arquitectura del Sistema

```
qr-chat/
├── src/
│   ├── types/
│   │   └── chat.ts             # Tipos de datos de sesión, mensajes, estados de red y errores
│   ├── services/
│   │   ├── storage.ts          # Almacenamiento IndexedDB / localStorage y agrupación por contacto
│   │   └── peerService.ts      # Cliente WebRTC PeerJS con eventos, reintentos y timeouts
│   ├── i18n/
│   │   ├── translations.ts     # Diccionario de traducciones (ES / EN)
│   │   └── I18nContext.tsx     # Proveedor de internacionalización con detección del sistema
│   ├── theme/
│   │   └── ThemeContext.tsx    # Proveedor de tema claro/oscuro con detección del sistema
│   ├── components/
│   │   ├── common/
│   │   │   ├── Header.tsx           # Barra superior con estado de red, PWA y ajustes
│   │   │   ├── BigTextModal.tsx     # Visor accesible de texto en pantalla gigante
│   │   │   └── SettingsModal.tsx    # Modal de ajustes (idioma, tema y borrado de datos)
│   │   ├── home/
│   │   │   └── ChatList.tsx         # Botón grande de nuevo chat, filtros y agrupación
│   │   ├── session/
│   │   │   ├── NewChatModal.tsx     # Generación de QR anfitrión y alternativa secundaria
│   │   │   └── GuestConnectScreen.tsx # Pantalla de unión al escanear QR (#join=...)
│   │   ├── chat/
│   │   │   ├── ActiveChat.tsx       # Chat en vivo P2P con dictado de voz y frases rápidas
│   │   │   └── ArchivedChatViewer.tsx # Visor de chats pasados con zoom y borrado
│   │   └── faceToFace/
│   │       └── FaceToFaceChat.tsx   # Modo "Pasarse el móvil" por turnos y split-screen 180°
│   ├── test/
│   │   ├── setup.ts            # Configuración de Vitest y polyfills para JSDOM
│   │   ├── storage.test.ts     # Pruebas unitarias de almacenamiento y agrupación
│   │   ├── peerService.test.ts # Pruebas unitarias del servicio PeerJS
│   │   ├── i18nAndTheme.test.tsx # Pruebas de cambio de idioma y tema
│   │   └── appFlow.test.tsx    # Pruebas de integración del flujo de usuario
│   ├── App.tsx                 # Enrutamiento hash, orquestación de vistas y estado
│   └── main.tsx                # Entrada principal de React
├── public/
│   ├── favicon.svg             # Logotipo SVG de la aplicación
│   └── icons/                  # Iconos PWA estándar (192px y 512px)
├── vite.config.ts              # Configuración de Vite, Tailwind CSS v4 y VitePWA
└── vitest.config.ts            # Configuración de tests automatizados
```

---

## 🌐 Despliegue

La aplicación es una SPA estática que no requiere backend propio:

### Vercel
1. Conecta el repositorio o despliega la carpeta con `vercel`.
2. Comando de build: `npm run build`
3. Directorio de salida: `dist`

### Cloudflare Pages / Workers
1. En el panel de Cloudflare Pages, selecciona el proyecto.
2. Build command: `npm run build`
3. Build output directory: `dist`

Debido al enrutamiento basado en fragmento hash (`#join=<peerId>`), cualquier proveedor estático sirve la página sin necesidad de reglas complejas de reescritura en el servidor.

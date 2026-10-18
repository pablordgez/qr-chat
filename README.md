# QR Chat

Aplicación web progresiva (PWA) para facilitar la comunicación presencial entre personas sordas y oyentes, o personas que no hablan el mismo idioma.

<p align="center">
  <img src="docs/screenshot.png" alt="QR Chat" width="320" />
</p>

## ¿Cómo funciona?

1. **Chat directo por QR (WebRTC):** Enseña un código QR en tu pantalla. La otra persona lo escanea con la cámara de su móvil y se abre un chat directo entre ambos dispositivos, sin registrarse ni instalar nada.
2. **Modo "Pasarse el móvil" (100% offline):** Si no hay conexión o falla la red, permite escribir y pasarse el mismo teléfono por turnos o con pantalla dividida (180° para la persona de enfrente).
3. **Texto en pantalla gigante:** Toca cualquier mensaje para ampliarlo a pantalla completa en tipografía grande, con modo de alto contraste y lectura en voz alta.
4. **Traducción en el dispositivo:** Compatible con la API nativa de IA de Chrome (`chrome://flags/#translation-api`) para traducir mensajes entrantes sin enviar datos a servidores externos.
5. **Privacidad y almacenamiento local:** No requiere cuentas ni base de datos central. Las conversaciones se guardan exclusivamente en el almacenamiento local del dispositivo (IndexedDB).

> **Nota sobre privacidad:** La conexión P2P se realiza directamente entre ambos navegadores mediante WebRTC (a través de la señalización de PeerJS Cloud). Como en cualquier conexión P2P directa, las direcciones IP son visibles entre ambos dispositivos.

---

## Desarrollo local

```bash
# Instalar dependencias
npm install

# Iniciar servidor de desarrollo
npm run dev

# Ejecutar pruebas (Vitest)
npm test

# Compilar para producción
npm run build
```

---

## Despliegue

La aplicación es una SPA estática y puede desplegarse en cualquier servicio estático (Vercel, Cloudflare Pages, Netlify, GitHub Pages):

- **Build command:** `npm run build`
- **Output directory:** `dist`

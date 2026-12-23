# Tu kit ESP32-S3

Manual interactivo en español para la placa Freenove FNK0104B: un ESP32-S3 con pantalla táctil de 2,8 pulgadas.

- **Instalar:** siete pasos para preparar el Arduino IDE en Windows, Mac o Linux.
- **Proyectos:** trece, de fácil a difícil, con el código completo para copiar o descargar.
- **Taller 3D:** visor de piezas, descarga en STL y formulario de pedido por correo.
- **La placa:** mapa de componentes, pines y accesorios compatibles.
- **Simulador:** una pizarra táctil para probar en Wokwi, sin la placa.
- **Cuentas:** registro con invitación y progreso guardado en la nube.
- **Mensajes:** conversación privada entre cada alumno y el administrador, en tres canales.

El manual y el simulador funcionan sin cuenta. Para activar las cuentas y los mensajes, sigue la [guía de Supabase](supabase/GUIA.md).

## Verlo en tu ordenador

Es una web estática, sin instalación ni compilación:

```
python -m http.server 8000 --directory docs
```

Después abre http://localhost:8000.

## Archivos

| Archivo | Contenido |
| --- | --- |
| `docs/index.html` | Estructura de la página |
| `docs/estilos.css` | Diseño |
| `docs/contenido.js` | Textos, pasos, componentes y pines |
| `docs/codigo.js` | Código de los proyectos |
| `docs/pantallas.js` | Dibujo de la pantalla de cada proyecto |
| `docs/app.js` | Navegación, visor 3D y pedidos |
| `docs/simulador.js` | Archivos del proyecto de Wokwi |
| `docs/config.js` | Dirección y clave pública de Supabase |
| `docs/nube.js` | Sesión y llamadas a Supabase |
| `docs/comunidad.js` | Cuenta, mensajes y administración |
| `docs/marco.js` | Evita que otra web incruste esta |
| `docs/_headers` | Cabeceras de seguridad para Cloudflare Pages o Netlify |
| `supabase/esquema.sql` | Tablas, permisos y límites |
| `supabase/restaurar.sql` | Recuperación de una copia |
| `docs/lab.js`, `docs/fotos.js` | Laboratorio de sonido y preparador de fotos |
| `docs/piezas.js`, `docs/three.min.js` | Modelos 3D y three.js |

## Créditos

Medidas, pines y librerías: documentación de [Freenove](https://github.com/Freenove/Freenove_ESP32_S3_Display). Datos del tiempo: [Open-Meteo](https://open-meteo.com/). Simulador: [Wokwi](https://wokwi.com/). Interfaz pulida con [unslop](https://github.com/heydamir/unslop), de Damir Sokolovsky.
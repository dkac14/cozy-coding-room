# Cozy Coding Room: instrucciones de diseño

## Objetivo y orden de trabajo

Crear un GIF horizontal en pixel art de una habitación acogedora para el README de perfil de GitHub. La escena refleja la actividad real de la usuaria. La prioridad del rediseño es que **la chica se vea bien en una imagen fija**: la versión programática actual no cumple esa expectativa.

1. **Primero, rediseñar una sola imagen fija** de la escena, idealmente en *Focus Mode*, con el portátil y la lámpara encendidos. Resolver la pose, el encuadre, la perspectiva y la luz antes de entrar en los detalles de animación.
2. Revisar y refinar la imagen hasta aprobar el diseño del personaje y de la habitación. Comprobar que la chica se lee tanto al ampliar la imagen como al verla al tamaño de un README.
3. Después de aprobar la imagen, separar el fondo y los elementos móviles. Dibujar **cuadro a cuadro solo las poses que lo necesiten**, como el giro de cabeza y el movimiento de la mano entre el teclado y el ratón. No hace falta dibujar la habitación completa en cada fotograma.
4. Aplicar el diseño aprobado a los cuatro estados y regenerar el GIF. Mientras se revisa la imagen fija, conservar el GIF actual.

## Referencias

| Archivo | Qué tomar de la referencia |
| --- | --- |
| [`girl-reference.jpg`](../references/girl-reference.jpg) | Pelo negro ondulado y despeinado, moño informal, gafas negras, pecas y rasgos expresivos de inspiración anime. |
| [`view-reference.jpeg`](../references/view-reference.jpeg) | Cámara fija en tres cuartos desde atrás, postura sentada, disposición del escritorio y ambiente cálido con una ventana nocturna. |
| [`dogs-photo.png`](../references/dogs-photo.png) | Los tres perros y los pétalos de la foto enmarcada. |
| [`psyduck-reference.png`](../references/psyduck-reference.png) y [`piplup-reference.jpeg`](../references/piplup-reference.jpeg) | Formas y colores reconocibles de los peluches. |
| [`cozy-room-concept.png`](../output/preview/cozy-room-concept.png) | Boceto local de composición, pose e iluminación. Está en `output/preview/`, que Git ignora. El [SVG editable](../output/preview/cozy-room-concept.svg) está en la misma carpeta. Ninguno representa el acabado aprobado. |

## Qué corregir de la versión actual

- **Rostro y pelo.** La cara queda comprimida entre el cabello y las gafas. Dibujar primero la silueta de la cabeza y la conexión con la nuca; después, la mejilla, las gafas, el ojo y unas pocas pecas. Separar el cabello en grupos de ondas, con un moño que parezca unido al resto del pelo.
- **Pose y manos.** Los brazos se ven rígidos y las manos parecen flotar. Dar a los hombros una caída relajada, flexionar los codos y mostrar cómo cada antebrazo continúa hasta la muñeca. Dibujar el contacto con las teclas y el ratón, además de la pose de reposo.
- **Perspectiva.** La silla, el escritorio y la chica se leen como piezas separadas. Alinear portátil, teclado y ratón con el mismo plano del escritorio. Situar el respaldo detrás de la chica y usar sombras de contacto para apoyar los objetos.
- **Textura y luz.** El tramado uniforme de la pared compite con el personaje. Reservarlo para transiciones puntuales. Usar formas de color claras, luz cálida localizada de la lámpara y luz fría de la ventana y de la pantalla cuando corresponda.

## Diseño de la imagen fija

**Personaje.** Chica de inspiración anime con pelo negro ondulado, moño informal, gafas de marco negro, pecas y camiseta crema holgada. Está sentada trabajando, con una expresión natural de concentración y la mirada hacia el portátil. La vista principal es de tres cuartos trasera. Queda por decidir cuánto mostrar del rostro en esa pose: una mejilla y un ojo más visibles, o una vista más de espaldas, próxima a la referencia de cámara.

**Composición.** Formato horizontal 3:2, cámara fija sin paneo ni zoom. Probar el escritorio en diagonal, con la chica hacia el centro-derecha y el portátil a la izquierda. Dejar espacio visual alrededor del rostro y mantener los adornos como elementos secundarios.

**Elementos de la habitación:**

- Portátil sobre una base elevadora, **teclado externo morado y ratón morado separado**.
- Silla capitoné verde salvia, lámpara de escritorio, luces de guirnalda y ventana con una ciudad lejana.
- Póster de *First Impressions of Earth* de The Strokes, con franjas horizontales rojas, naranjas y crema.
- Peluches de Snoopy, Psyduck y Piplup, y una foto enmarcada de tres perros con pétalos de flores.
- Planta, libros o cuadernos y taza de café.

**Acabado.** Pixel art de píxeles nítidos, con formas intencionales y una paleta coherente. El boceto vectorial sirve para decidir encuadre y anatomía. Antes de animar, llevarlo a una imagen fija en pixel art y revisar especialmente el contorno del pelo, el gesto del rostro, los pliegues de la camiseta y el contacto de las manos.

## Cómo llevar el diseño aprobado a GIF

- Mantener el encuadre y las proporciones entre estados. Reutilizar el fondo, el mobiliario y los adornos; separar en capas el personaje, los periféricos, la pantalla y las luces.
- Preparar las poses clave de la cabeza: vista trasera → giro parcial → perfil hacia el portátil → vuelta. Incorporar parpadeo, respiración discreta y un leve movimiento de los mechones.
- Preparar poses de manos para reposo, tecleo y agarre del ratón. Dibujar poses de paso donde hagan falta, en especial al mover la mano derecha entre teclado y ratón. Mantener el brazo visible y conectado durante todo el movimiento.
- Renderizar a **360 × 240 px** y exportar a **1080 × 720 px** con escalado ×3 por vecino más cercano. Mantener **60 fotogramas a 10 fps**, un bucle continuo de **6 segundos** y el presupuesto de **3 MiB**, con reducción a ×2 y ×1 si hace falta.
- Mantener el generador Node.js y su integración con GitHub. La imagen de prueba puede usar `--simulate`; la versión en producción debe reflejar la actividad real configurada.

| Estado | Actividad | Escena y movimiento |
| --- | --- | --- |
| 0 · Resting | Cero contribuciones hoy | Atardecer, portátil y lámpara apagados. Sin tecleo. |
| 1 · Casual Coding | Baja | Atardecer, editor tenue y ráfagas de tecleo con la mano izquierda. |
| 2 · Focus Mode | Moderada | Anochecer, lámpara encendida. Tecleo con ambas manos y uso del ratón. |
| 3 · Deep Coding | Alta | Noche cerrada con brillo azul. Código, terminal con desplazamiento y minimapa. |

## Criterios para dar por terminada cada etapa

**Imagen fija:** la chica y su postura se entienden de un vistazo; las gafas y el pelo se distinguen; las manos se apoyan en sus objetivos; silla, pantalla y escritorio comparten perspectiva; la luz guía la mirada; y los objetos pedidos están presentes sin quitarle protagonismo al personaje.

**GIF:** respeta el diseño aprobado; mantiene una cámara fija y un personaje consistente entre poses; los estados se distinguen por la luz, la pantalla y la actividad; el último fotograma enlaza bien con el primero; y la exportación se valida con las dimensiones, la duración y el presupuesto acordados.

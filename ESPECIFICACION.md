# Boaz — Especificación

> **Boaz** · *Strength in him* · "En él hay fuerza" (Rut 2 · 1 Reyes 7:21)

> Estado: **en definición** (todavía no se desarrolla).
> Tecnología: Supabase (datos, usuarios, archivos, avisos) + página web instalable en el celular.

---

## 1. Base de la app

| Tema | Definición |
|---|---|
| Dispositivos | **Principal: iPhone.** También iPad y Mac, adaptada a cada tamaño de pantalla. |
| Usuarios | Solo tú, con correo y contraseña. El registro de usuarios nuevos se desactiva después. |
| Instalable | Se instala en la pantalla de inicio, abre a pantalla completa y muestra lo último sin internet. |
| Menú en el celular | Barra inferior con **Inicio · Agenda · Finanzas · Gym · Más**. En *Más* están las demás secciones. |
| Menú en el computador | Menú lateral con todas las secciones. |
| Agregar rápido | Botón **+** siempre visible. Entiende frases como "gasté 25000 en almuerzo" o "estudiar cálculo mañana". |
| Buscador | Busca en tareas, gastos, notas, ejercicios, etc. |
| Etiquetas | Etiquetas como #urgente o #universidad, compartidas entre secciones. |
| Recordatorios | Avisos en el celular. En iPhone solo funcionan con la app instalada en la pantalla de inicio. |
| Papelera | Lo borrado se puede recuperar durante 30 días. |
| Exportar | Descargar los datos en Excel o CSV. |
| Atajos de teclado | En el computador (N = nueva tarea, G = gasto, …). |
| Estilo | **Minimalista oscuro, sobrio tipo Apple, técnico pero cool.** Pocas cosas grandes y bien espaciadas. |
| Tipografía | Geist (títulos, cifras y texto; más suave que Anton) y Geist Mono (etiquetas y datos). Alternativas en prueba: Space Grotesk, Manrope. |
| Imágenes | Fondos abstractos creados con IA: luz desenfocada, movimiento, grano; tonos verde oliva y oro viejo. |
| Grano | Más marcado que en el primer boceto. |
| Tarjetas | Estilo dashboard: ícono en cuadro redondeado, título y periodo ("Últimos 7 días"), cifra grande con subtítulo, mini gráficas (barras redondeadas, líneas onduladas, medidores), selector Hoy/Semana/Mes, línea de tiempo con píldoras con brillo fino en el borde y tamaños variados (tipo bento). **Sin tarjetas blancas ni áreas blancas grandes**; el blanco solo en detalles pequeños. |
| Gustos personales | Versículo favorito: Salmo 42:1. Lugares: Medellín y Madrid. Frases: "By the blood of the Lamb", "Made in heaven". Palabras: Lamb, Brave. |
| Acento secundario | **Oro viejo** (#C9A24A; claro #D3B36A), en luces de fondo, logo y detalles. Reemplaza al ámbar. |
| Color principal | **Verde oliva / militar.** Solo verdes y amarillos, nada de azul. Áreas: Trabajo verde salvia #8FB08A, Estudios amarillo #E3C27E, Personal lima #CDD17E. Avisos en oro viejo; rojo #D2694F solo para alertas urgentes (tarea vencida, presupuesto superado). |
| Íconos | De líneas sencillas, sin emojis. |
| Sensación | Motivado, con claridad, en control, enérgico. |
| Referentes | Spotify, Instagram, BOX BOX, Farfetch, Hevy, Selia; imágenes de Pinterest con fotos en movimiento, grano y tipografía editorial. Evitar: Alibaba, Temu (saturado, ruidoso). |
| Semana | Empieza el lunes. |

---

## 2. Secciones

### 🏠 Inicio
- **Frase o versículo del día:** cambia cada día, al azar. Puedes elegir solo versículos, solo frases motivacionales o mezclarlos, marcar tus favoritos y agregar los tuyos.
- Tareas de hoy, hábitos del día, si hoy toca gym y cuánto puedes gastar hoy.
- **Puntaje del día** (0–100): suma tareas, hábitos, gym y presupuesto.
- **Resumen del mes:** tareas hechas, entrenos, ahorro y rachas.

### 📒 Agenda
- **Áreas:** Trabajo, Estudios, Personal y las que crees, cada una con su color.
- **Tarea:** título, área, notas, prioridad, etiquetas, tiempo estimado y subtareas.
- **Fechas:** un *día planeado* y una *fecha límite* opcional (el rango va del día planeado hasta el límite). Una tarea sin fecha va a **Algún día**.
- **Arrastre:** lo que no marcas pasa al día siguiente y muestra "↻ X días".
- **Tareas estancadas:** si una tarea lleva 5 días o más arrastrándose, la app pregunta si la haces, la reprogramas o la borras.
- **Tareas que se repiten:** diarias, ciertos días de la semana, cada mes, etc.
- **Hora del día** opcional.
- **Vistas:** día, semana, calendario mensual y matriz urgente/importante.
- **Planear el día:** cada mañana eliges qué haces hoy. La app avisa si el tiempo estimado se pasa de tu día.
- **Revisión semanal:** el domingo, qué hiciste, qué se quedó y planeas la semana siguiente.
- **Modo enfoque (Pomodoro):** temporizador sobre una tarea que guarda el tiempo dedicado.
- **Estadísticas:** porcentaje cumplido por área y los días de la semana en que rindes más.

### ✅ Hábitos
- Hábitos diarios o de ciertos días, con meta opcional (por ejemplo 2 litros, 20 min).
- Rachas y cuadro mensual de los días cumplidos.

### 💰 Finanzas
- **Cuentas:** efectivo, bancos y tarjetas de crédito (con fecha de corte y de pago).
- **Moneda principal: pesos colombianos (COP).**
- **Varias monedas:** cuentas o movimientos en USD, EUR u otras. Cada uno guarda su moneda original y la tasa de cambio del día, y todos los totales se muestran en pesos.
- **Movimientos:** ingresos, gastos y transferencias entre cuentas, con categoría y etiquetas. Las compras en otra moneda (por ejemplo, en un viaje o en línea) se registran en su moneda y se convierten a pesos.
- **Inversiones:** lo que tienes en dólares, euros, CDT, acciones o cripto, cuánto pusiste, cuánto vale hoy (en su moneda y en pesos) y si vas ganando o perdiendo.
- **Presupuesto mensual por categoría:** la barra se pone amarilla al 80 % y roja al pasarse.
- **Cuánto puedo gastar hoy:** lo que queda del presupuesto dividido entre los días que faltan del mes.
- **Gastos fijos que se repiten:** arriendo, servicios y suscripciones, con aviso antes de que venzan.
- **Compras en cuotas:** cada mes se genera la cuota.
- **Metas de ahorro**, **deudas** y **lo que te deben**.
- **Gastos hormiga:** gastos pequeños que se repiten, y cuánto suman al mes.
- **Comparación entre meses** y gráficas.
- **Lista de deseos:** con precio, prioridad y espera de 30 días antes de comprar.
- **Patrimonio:** lo que tienes menos lo que debes, y cómo cambia con el tiempo.

### 🏋️ Gym
- **Entrenamiento:** fecha, tipo, duración y notas.
- **Registro serie por serie:** peso y repeticiones de cada serie, con un botón para repetir la serie anterior.
- **Rutinas guardadas** (por ejemplo "Pierna A") y días de la semana planeados.
- **Sugerencia de peso** a partir de la vez anterior.
- **Temporizador de descanso.**
- **Récords personales** y **gráfica de progreso** por ejercicio.
- **Volumen semanal por músculo** y **calendario** de entrenos.
- **Cardio:** distancia, tiempo y ritmo.
- **Calculadora de discos.**
- **Cuerpo:** peso, medidas y **fotos de progreso** (privadas).

### 🍎 Nutrición
- Agua del día, proteína o calorías aproximadas y comidas.

### 😴 Sueño
- Hora de acostarte y levantarte, y cómo descansaste.

### ✈️ Viajes
- **Metas de viaje del año:** a dónde quieres ir, cuándo y cuánto cuesta, con el estado de cada uno (soñado → planeado → reservado → hecho).
- **Ahorro por viaje:** cada viaje tiene su meta de ahorro en Finanzas y su barra de avance.
- **Planear un viaje:** fechas, destino, presupuesto por rubro (vuelos, hospedaje, comida, actividades) y su moneda.
- **Itinerario día por día:** vuelos, hoteles, reservas y lugares por visitar.
- **Lista de equipaje** reutilizable y **pendientes antes del viaje** (pasaporte, visa, seguro…), que se conectan con Documentos y la Agenda.
- **Gastos del viaje:** los registras en la moneda del lugar y la app los convierte a pesos. Al final, comparas el presupuesto con lo real.
- **Mapa / historial** de lugares visitados, con fotos y notas.

### 🎓 Estudios
- Materias, horario, exámenes y entregas, notas y **promedio**.

### 🎯 Metas
- Metas grandes por área, con avance que viene de tareas, ahorro o gym.

### 💊 Salud
- Citas médicas, medicamentos con recordatorio y exámenes.

### 📚 Lecturas y cursos
- Libros con páginas leídas y cursos con su avance.

### 🔐 Documentos y vencimientos
- Pasaporte, licencia, SOAT, seguros, etc., con aviso antes de que venzan. **No se guardan contraseñas.**

### 👥 Personas
- Cumpleaños, llamadas o mensajes pendientes, y regalos.

### 🏠 Hogar
- Tareas de la casa que se repiten, lista de mercado y mantenimientos.

### 📝 Notas y listas
- Notas rápidas, compras, libros y películas pendientes.

### 📓 Journal
- **Entradas libres** cuando quieras: texto, ideas, reflexiones, oraciones, con fecha y etiquetas.
- Se puede **adjuntar una foto** y marcar el ánimo y la energía (opcional).
- Buscador y vista de **"un día como hoy"**: lo que escribiste hace un mes o un año.
- Desde aquí se puede guardar un **logro** o un **versículo favorito**.

### 🎉 Logros
- Registro de cosas buenas que lograste.

---

## 3. Conexiones entre secciones
- Pago del gym → se registra solo como gasto en Finanzas.
- Examen en Estudios → tarea de estudiar en la Agenda unos días antes.
- Meta de ahorro → tarea mensual de "transferir a ahorro".
- Viaje → meta de ahorro en Finanzas, pendientes en la Agenda y vencimiento del pasaporte o la visa en Documentos.
- Gastos fijos, documentos, cumpleaños y citas médicas → aparecen en la Agenda y llegan como recordatorio.
- Lo que haces en Gym, Hábitos y Finanzas → alimenta el puntaje del día y el resumen del mes.
- Sueño, ánimo y energía → se cruzan con cuánto rindes en tareas y en el gym.

---

## 4. Plan por etapas

| Etapa | Contenido |
|---|---|
| **1 · Base** | Usuario, app instalable, menú, tema, Inicio básico, Agenda (áreas, fechas, arrastre, subtareas, tareas que se repiten, vista de día y de semana), Hábitos, Finanzas (cuentas, movimientos, presupuesto, cuánto puedo gastar hoy), Gym (serie por serie, rutinas, sugerencia, temporizador, récords, peso), agregar rápido. |
| **2 · Profundizar** | Agenda: planear el día, revisión semanal, calendario, matriz, Pomodoro, estadísticas, tareas estancadas. Finanzas: gastos fijos, cuotas, ahorro, deudas, gráficas, gastos hormiga, lista de deseos, patrimonio. Gym: gráficas, volumen, cardio, medidas, fotos, calculadora. |
| **3 · Nuevas secciones** | Viajes, Inversiones, Estudios, Metas, Nutrición, Sueño, Salud, Lecturas, Documentos, Personas, Hogar, Notas, Diario, Logros. |
| **4 · Todo conectado** | Recordatorios en el celular, conexiones entre secciones, puntaje del día, resumen del mes, buscador, etiquetas, papelera, exportar, atajos. |

---

## 5. Decisiones pendientes
- [x] Dispositivos: iPhone principal, también iPad y Mac.
- [x] Estilo: minimalista oscuro.
- [x] Moneda: COP, con soporte para otras monedas.
- [x] Dirección visual: **Grano** (fondos con luz desenfocada, grano y tarjetas de vidrio) con tipografía Geist y Geist Mono (Anton se descartó por verse muy brusca, tipo app de gym). Fondos creados con IA. Sigue en ajuste.
- [x] Versículos: **NVI**.
- [x] Nombre de la app: **Boaz**. Logo: **Vidrio** (dos formas redondeadas translúcidas que se cruzan, como dos columnas abstractas), en **musgo (#6E7B4F) + oro viejo (#C9A24A)**; nombre en oro viejo claro (#D3B36A); sin blanco. Lema único en la entrada: *Strength in him.*
- [ ] Bocetos de pantallas para aprobar antes de programar.

## 6. Menú y organización (acordado)

- **Menú de abajo:** Inicio · Agenda · Finanzas · Gym · Más. El usuario puede escoger cuáles 4 van fijos.
- **Más**, en 4 grupos:
  - Alma y mente: Journal, Notas, Versículos guardados
  - Crecer: Metas, Estudios, Lecturas, Logros
  - Cuerpo: Hábitos, Nutrición, Sueño, Salud
  - Vida: Viajes, Personas, Hogar, Documentos
  - Configuración: Buscar, Papelera (30 días), Exportar, Ajustes
- **Etapa 1 diseñada:** Agenda, Agregar rápido, Finanzas (resumen, movimiento, presupuesto, inversiones), Gym, Hábitos, Más, Viajes, Journal, Metas.
- **Segunda etapa:** Nutrición, Sueño, Salud, Personas, Hogar, Documentos, Notas, Estudios, Lecturas, Logros (mismo estilo).
- **Metas conectadas:** avanzan solas con Gym, Finanzas, Hábitos y Viajes. Palabra del año (ej. "Brave").
- **Hábitos:** sí/no, cantidad o tiempo; agrupados por momento del día; racha con 1 día de gracia por semana; el del Gym se marca solo.
- **Colores:** solo verdes y amarillos. Rojo #D2694F solo para alertas urgentes.

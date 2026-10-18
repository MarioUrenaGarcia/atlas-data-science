---
id: deriva-de-concepto
titulo: Deriva de concepto
titulo_en: Concept drift
alias:
  - concept drift
  - cambio de concepto
  - deriva de la relación
modulo: 12
submodulo: '12.4'
orden: 12
nivel: intermedio
prerrequisitos:
  - cambio-en-la-distribucion-de-datos
etiquetas:
  - producción
  - reentrenamiento
  - series de tiempo
  - monitoreo
resumen: >
  Hay deriva de concepto cuando cambia la relación entre las entradas y la respuesta: los mismos datos de entrada
  llevan ahora a otra respuesta. Solo se corrige reentrenando con respuestas recientes.
formula: 'p_t(y \mid \mathbf{x}) \ne p_{t^\prime}(y \mid \mathbf{x})'
visualizacion:
  componente: DatasetProblemsViz
  parametros:
    modo: cambio
    tipo: concepto
    intensidad: 1.5
referencias:
  - clave: murphy
  - clave: hyndman-fpp
publicado: true
---

## Intuición

Una cooperativa de ahorro usa un modelo que imita a su comité de crédito: aprende, a partir del ingreso de cada solicitante, si el comité lo aprobará. Durante meses, el comité aprueba a quien gana más de 5 mil pesos al mes y el modelo aprende esa regla. Un día, por un alza de tasas, el comité endurece su política y solo aprueba a quien gana más de 7 mil.

Los solicitantes siguen siendo los mismos: el mismo rango de ingresos, en las mismas proporciones. Lo que cambió es el **significado** de esos datos. Un solicitante que gana 6 mil antes era aprobado y ahora es rechazado. El modelo no tiene manera de saberlo mirando las entradas, porque las entradas no cambiaron; solo lo descubre cuando llegan las decisiones del comité y no coinciden con sus predicciones.

Eso es la **deriva de concepto**. Es el caso más difícil del cambio en la distribución de datos, porque ni se ve en las entradas ni se corrige con fórmulas: la relación aprendida ya no es la verdadera, y la única salida es volver a aprender con datos recientes. Por eso los sistemas en producción se reentrenan periódicamente con una ventana de los datos más nuevos.

## Definición

:::definicion[Deriva de concepto]
Sea $p_t(y \mid \mathbf{x})$ la relación entre entradas y respuesta en el momento $t$. Hay **deriva de concepto** entre $t$ y $t^\prime$ si

$$
p_t(y \mid \mathbf{x}) \ne p_{t^\prime}(y \mid \mathbf{x})
$$

para un conjunto de entradas $\mathbf{x}$ con probabilidad positiva. La deriva puede ser **abrupta** (un cambio de política en una fecha), **gradual** (la relación se mueve poco a poco) o **recurrente** (patrones estacionales que vuelven).

Una estrategia común es el **reentrenamiento por ventana**: cada $R$ periodos, el modelo se reajusta con las últimas $W$ observaciones etiquetadas.
:::

:::nota[Qué significa cada símbolo]
- $t$, $t^\prime$: dos momentos en el tiempo.
- $\mathbf{x}$: entradas; $y$: respuesta.
- $p_t(y \mid \mathbf{x})$: probabilidad de cada respuesta dadas las entradas en el momento $t$.
- $R$: cada cuántos periodos se reentrena.
- $W$: tamaño de la ventana de datos recientes con que se reentrena.
:::

## Cómo usar la visualización

Cada punto es una solicitud diaria, con el ingreso en el eje vertical y el día en el horizontal; el color indica si el comité la aprobó. La línea punteada es el umbral real del comité, que en el día 120 sube según la intensidad elegida; la línea continua es el umbral que usa el modelo. El panel inferior muestra la exactitud móvil de los últimos 30 días. Con el reentrenamiento activado, el modelo se reajusta cada 30 días con las últimas 60 solicitudes.

Experimentos sugeridos: con intensidad 1.5, observar cómo cae la exactitud después del día 120; activar el reentrenamiento y ver que se recupera con unas semanas de retraso.

## Ejemplo

Los ingresos se distribuyen de manera uniforme entre 0 y 10 mil pesos, y el comité se equivoca o hace excepciones en 5 % de los casos.

1. Antes del cambio, el umbral real es 5 y el modelo también usa 5: exactitud 0.950 en los días 61 a 120.
2. El día 120, el umbral real pasa a $5 + 1.5 \times 1.5 = 7.25$.
3. Las solicitudes con ingreso entre 5 y 7.25, un 22.5 % del total, ahora se rechazan y el modelo las aprueba. Exactitud esperada: $0.775 \times 0.95 + 0.225 \times 0.05 = 0.747$; en esta simulación, 0.708.
4. Con reentrenamiento cada 30 días: en el día 150 la ventana mezcla datos viejos y nuevos y el umbral aprendido aún es malo; en el día 180 la ventana ya es toda posterior al cambio y el umbral sube a 7.2. La exactitud de los últimos 60 días vuelve a 0.933.

:::figura[Con reentrenamiento por ventana, la exactitud cae tras el día 120 y se recupera tras uno o dos reentrenamientos, cuando la ventana ya tiene suficientes datos del nuevo régimen.]{componente="DatasetProblemsViz"}
```yaml
modo: cambio
tipo: concepto
intensidad: 1.5
corregir: true
```
:::

## Propiedades

- **No se ve en las entradas.** La distribución del ingreso es la misma antes y después; vigilar $p(\mathbf{x})$ no basta.
- **Se detecta con retraso.** Hace falta esperar a que lleguen las respuestas verdaderas para medir el error.
- **El tamaño de la ventana es un compromiso.** Una ventana corta reacciona rápido pero es ruidosa; una larga es estable pero tarda en olvidar el régimen anterior.
- **El daño crece con el tamaño del cambio.** Más solicitudes quedan en la franja donde el modelo y el comité discrepan.

:::figura[Cambio más grande (intensidad 2): sin reentrenar, la exactitud tras el cambio baja a cerca de 0.66.]{componente="DatasetProblemsViz"}
```yaml
modo: cambio
tipo: concepto
intensidad: 2
```
:::

## Errores comunes

- **Confiar en el monitoreo de entradas.** Un tablero que solo compara distribuciones de variables no detecta este caso.
- **Reentrenar con todo el historial.** Si se mezclan años de datos del régimen anterior, el modelo aprende un promedio de dos reglas que ya no existe.
- **Atribuir la caída al azar.** Una caída sostenida de la exactitud móvil es una señal, no ruido; con 5 % de errores aleatorios, la exactitud no baja a 0.7 por casualidad.

:::figura[Sin cambio en la regla, la exactitud móvil fluctúa alrededor de 0.95 y el umbral del modelo se mantiene.]{componente="DatasetProblemsViz"}
```yaml
modo: cambio
tipo: concepto
intensidad: 0
```
:::

## Conexiones

Es el caso del [[cambio-en-la-distribucion-de-datos]] en que cambia $p(y \mid \mathbf{x})$, a diferencia del [[cambio-de-covariables]] y del [[cambio-de-etiquetas]]. Sus síntomas en las entradas son nulos, por lo que la [[deteccion-de-deriva]] debe complementarse con el seguimiento del error. La exactitud móvil es una [[media-aritmetica]] sobre una ventana. La evaluación con datos posteriores al entrenamiento es la que exige la [[particion-en-entrenamiento-validacion-y-prueba]] en problemas temporales.

## Formulario

:::formula[Deriva de concepto]
$$
p_t(y \mid \mathbf{x}) \ne p_{t^\prime}(y \mid \mathbf{x})
$$

- $p_t(y \mid \mathbf{x})$: relación entre entradas y respuesta en el momento $t$.
- $t$, $t^\prime$: dos momentos distintos.
:::

:::formula[Exactitud móvil]
$$
\text{exactitud}_t = \frac{1}{m} \sum_{s = t - m + 1}^{t} \mathbf{1}\{\hat{y}_s = y_s\}
$$

- $m$: tamaño de la ventana, 30 días en la visualización.
- $\hat{y}_s$, $y_s$: predicción y respuesta del día $s$.
- $\mathbf{1}\{\cdot\}$: indicadora, vale 1 si se cumple la condición y 0 si no.
:::

:::formula[Exactitud esperada tras un cambio de umbral]
$$
\text{exactitud} = (1 - f)(1 - \varepsilon) + f\,\varepsilon
$$

- $f$: fracción de casos en la franja entre el umbral viejo y el nuevo.
- $\varepsilon$: proporción de etiquetas que se apartan de la regla, 0.05 en el ejemplo.
:::

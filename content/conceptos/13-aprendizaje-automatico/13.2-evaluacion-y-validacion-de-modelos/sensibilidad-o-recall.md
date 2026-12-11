---
id: sensibilidad-o-recall
titulo: Sensibilidad o recall
titulo_en: Sensitivity or recall
alias:
  - recall
  - exhaustividad
  - tasa de verdaderos positivos
  - TPR
modulo: 13
submodulo: '13.2'
orden: 4
nivel: basico
prerrequisitos:
  - matriz-de-confusion
relaciones:
  - tipo: contrasta
    id: precision
etiquetas:
  - tasa de verdaderos positivos
  - falsos negativos
  - tamizaje
  - detección
  - clasificación
resumen: >
  Proporción de casos realmente positivos que el modelo detecta. Mide cuántos positivos se escapan y es
  la métrica clave cuando no detectar un caso es grave.
formula: '\text{sensibilidad} = \frac{VP}{VP + FN}'
visualizacion:
  componente: MetricThreshold
  parametros:
    modo: umbral
    metrica: sensibilidad
    valores:
      umbral: 1
      separacion: 2
      prevalencia: 0.1
      n: 1000
    casos:
      - nombre: 'Tamizaje de cáncer'
        descripcion: 'Con 10 % de casos y umbral 1, la prueba detecta a la gran mayoría de los enfermos a costa de bastantes falsas alarmas.'
        valores: {umbral: 1, separacion: 2, prevalencia: 0.1, n: 1000}
      - nombre: 'Umbral bajo para no perder casos'
        descripcion: 'Con umbral -0.5 la sensibilidad se acerca a 1, pero la mayoría de los sanos también da positivo.'
        valores: {umbral: -0.5, separacion: 2, prevalencia: 0.1, n: 1000}
      - nombre: 'Umbral alto'
        descripcion: 'Con umbral 3 casi no hay falsas alarmas, pero la mayoría de los enfermos pasa sin detectarse.'
        valores: {umbral: 3, separacion: 2, prevalencia: 0.1, n: 1000}
referencias:
  - clave: james-isl
  - clave: hastie-esl
publicado: true
---

## Intuición

En un programa de detección temprana de cáncer, lo peor que puede pasar es que una persona enferma reciba un resultado negativo y no vuelva a revisarse. La pregunta que importa es: de todas las personas enfermas, ¿a cuántas detecta la prueba? Esa proporción es la sensibilidad, que en aprendizaje automático suele llamarse recall.

La sensibilidad mira la fila de positivos reales de la matriz de confusión. Ignora por completo a los sanos: una prueba que da positivo a todo el mundo tiene sensibilidad perfecta y no sirve para nada. Por eso siempre se reporta junto con otra métrica que mire los falsos positivos, como la especificidad o la precisión.

Se controla con el umbral. Bajarlo hace que más casos se marquen como positivos: se escapan menos enfermos, pero aumentan las falsas alarmas. Elegir dónde ponerlo es una decisión sobre qué error es más tolerable.

## Definición

:::definicion[Sensibilidad o recall]
Con las casillas de la matriz de confusión,
$$
\text{sensibilidad} = \frac{VP}{VP + FN},
$$
que estima $P(\hat Y = 1 \mid Y = 1)$, la probabilidad de que un positivo sea detectado. También se llama tasa de verdaderos positivos; su complemento $FN/(VP + FN)$ es la tasa de falsos negativos.
:::

Si el modelo predice positivo cuando su puntuación $S$ supera el umbral $t$, la sensibilidad es $P(S \ge t \mid Y = 1)$, que decrece al aumentar $t$.

:::nota[Qué representa cada elemento]
- $VP$ = personas enfermas con resultado positivo.
- $FN$ = personas enfermas con resultado negativo, las que la prueba pierde.
- $VP + FN$ = todas las personas enfermas del estudio.
:::

:::nota[Qué hace cada parámetro]
- **$t$, umbral:** si disminuye, más casos se marcan como positivos y la sensibilidad sube.
- **$d$, separación:** si aumenta, para el mismo número de falsas alarmas se detectan más enfermos.
- **$\pi$, proporción de positivos:** no cambia la sensibilidad esperada, que solo mira a los positivos, pero sí cuántos enfermos hay para estimarla.
:::

:::nota[Qué significa cada símbolo]
- $VP$: verdaderos positivos; $FN$: falsos negativos; $Y$: clase real; $\hat Y$: predicción.
- $S$: puntuación del modelo; $t$: umbral; $P(\cdot \mid \cdot)$: probabilidad condicional.
:::

## Cómo usar la visualización

Los histogramas muestran las puntuaciones de sanos, en azul, y enfermos, en naranja. La sensibilidad es la parte del histograma naranja que queda a la derecha del umbral. La fórmula la calcula con las cuentas actuales y la tabla de abajo muestra la fila de enfermos: detectados y perdidos. La reproducción baja el umbral y la sensibilidad sube hasta 1; con el botón de reinicio el recorrido empieza en el umbral 6, donde vale 0.

Reproduce y observa cómo crece la sensibilidad. Carga el umbral bajo y compara la sensibilidad con la especificidad en el panel. Pasa al umbral alto y cuenta en la tabla los enfermos que se escapan.

## Ejemplo

Una prueba se aplica a 1000 personas; 50 están enfermas.

1. La prueba da positivo a 45 de las 50 enfermas: $VP = 45$ y $FN = 5$.
2. Sensibilidad: $45/(45 + 5) = 0.9$. Se escapa uno de cada diez enfermos.
3. Además da 95 positivos entre las 950 sanas: $FP = 95$; esto no cambia la sensibilidad.
4. Al bajar el umbral, la prueba detecta a 49 enfermos y da 200 falsos positivos: la sensibilidad sube a $49/50 = 0.98$.
5. Los 4 enfermos extra detectados cuestan 105 falsas alarmas más, unas 26 por cada uno. Si cada una lleva a un estudio de confirmación barato, el cambio vale la pena; si lleva a una cirugía, no.

:::figura[Umbral bajo para no perder casos: la mayor parte del histograma naranja queda a la derecha del umbral y la sensibilidad se acerca a 1, mientras muchos sanos también dan positivo.]{componente="MetricThreshold"}
```yaml
modo: umbral
metrica: sensibilidad
valores:
  umbral: -0.5
  separacion: 2
  prevalencia: 0.1
  n: 1000
```
:::

## Propiedades

- **No depende de la prevalencia:** solo mira a los positivos reales, así que se traslada entre poblaciones con distinta proporción de enfermos.
- **Monótona en el umbral:** bajar el umbral nunca reduce la sensibilidad.
- **Eje vertical de la curva ROC:** la curva ROC grafica la sensibilidad contra la tasa de falsos positivos.
- **Eje horizontal de la curva precisión-recall:** allí se enfrenta a la precisión.
- **Trivialmente maximizable:** marcar todo positivo da sensibilidad 1, por eso nunca se reporta sola.

:::figura[Curva ROC de la prueba: el eje vertical es la sensibilidad; el punto negro es el umbral actual.]{componente="MetricThreshold"}
```yaml
modo: umbral
metrica: sensibilidad
vista: roc
valores:
  umbral: 1
  separacion: 2
  prevalencia: 0.1
  n: 1000
```
:::

## Errores comunes

- **Confundir sensibilidad con precisión.** La sensibilidad pregunta cuántos enfermos se detectan; la precisión, cuántos de los positivos están enfermos.
- **Reportarla sola.** Una prueba que da positivo a todos tiene sensibilidad 1.
- **Estimarla con pocos positivos.** Con 10 enfermos, cada caso cambia la sensibilidad en 0.1 y la estimación es muy incierta.
- **Llamarla "precisión" por traducción.** En inglés, recall y precision son métricas distintas; conviene usar sus nombres con cuidado.

:::figura[Umbral alto: casi no hay falsas alarmas, pero la mayor parte del histograma naranja queda a la izquierda del umbral y la sensibilidad es baja.]{componente="MetricThreshold"}
```yaml
modo: umbral
metrica: sensibilidad
valores:
  umbral: 3
  separacion: 2
  prevalencia: 0.1
  n: 1000
```
:::

## Conexiones

Se lee en la fila de positivos de la [[matriz-de-confusion]] y se contrasta con la [[precision]] y con la [[especificidad]], su análoga para los negativos. Es el eje vertical de la [[curva-roc]] y forma, con la precisión, la métrica [[f1-y-f-beta|F1]]. Es una [[probabilidad-condicional]] dada la clase real.

## Formulario

:::formula[Sensibilidad]
$$
\text{sensibilidad} = \frac{VP}{VP + FN}
$$

- $VP$: positivos detectados; $FN$: positivos no detectados; el denominador son todos los positivos reales.
:::

:::formula[Tasa de falsos negativos]
$$
\text{TFN} = \frac{FN}{VP + FN} = 1 - \text{sensibilidad}
$$

- Proporción de positivos que el modelo pierde.
:::

:::formula[Sensibilidad como probabilidad]
$$
\text{sensibilidad} = P(S \ge t \mid Y = 1)
$$

- $S$: puntuación del modelo; $t$: umbral; $Y = 1$: caso positivo.
:::

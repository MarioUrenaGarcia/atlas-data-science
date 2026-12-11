---
id: clasificacion-vs-regresion
titulo: Clasificación vs regresión
titulo_en: Classification vs regression
alias:
  - tareas de clasificación y regresión
  - salida categórica y continua
modulo: 13
submodulo: '13.1'
orden: 7
nivel: basico
prerrequisitos:
  - aprendizaje-supervisado
relaciones:
  - tipo: relacionado
    id: funcion-de-perdida-en-aprendizaje-automatico
etiquetas:
  - clasificación
  - regresión
  - salida categórica
  - salida numérica
  - probabilidad de clase
resumen: >
  Las dos tareas del aprendizaje supervisado según la salida: en regresión se predice un número y en
  clasificación una categoría. Cambian la forma del modelo, la pérdida y la manera de medir el error.
formula: '\text{regresión: } \hat y = f(\mathbf{x}) \in \mathbb{R}, \qquad \text{clasificación: } \hat P(Y = c \mid \mathbf{x}),\ \hat y = \arg\max_{c} \hat P(Y = c \mid \mathbf{x})'
visualizacion:
  componente: LearningParadigms
  parametros:
    modo: clasificacion-regresion
    tarea: regresion
    valores:
      consulta: 5
      n: 40
      ruido: 8
    casos:
      - nombre: 'Predecir la calificación'
        descripcion: 'Regresión: la salida es la calificación del examen, un número entre 0 y 100, y la recta da una predicción para cualquier número de horas.'
        valores: {consulta: 5, n: 40, ruido: 8}
      - nombre: 'Alumno indeciso'
        descripcion: 'Con 4.8 horas la recta predice cerca de 59 puntos, justo bajo el límite para aprobar; la clasificación da una probabilidad de aprobar cercana a 0.6, lejos de 0 y de 1: el alumno puede caer de cualquier lado.'
        valores: {consulta: 4.8, n: 40, ruido: 8}
      - nombre: 'Calificaciones muy variables'
        descripcion: 'Con σ = 18 la recta casi no cambia, pero los puntos se alejan mucho de ella y la curva de aprobar se vuelve más tendida.'
        valores: {consulta: 5, n: 40, ruido: 18}
referencias:
  - clave: james-isl
  - clave: hastie-esl
publicado: true
---

## Intuición

Una escuela tiene las horas de estudio de sus alumnos y sus resultados en un examen. Con los mismos datos puede hacerse dos preguntas distintas. La primera es cuántos puntos sacará un alumno que estudió cinco horas: la respuesta es un número, y la tarea se llama regresión. La segunda es si ese alumno aprobará: la respuesta es una categoría, sí o no, y la tarea se llama clasificación.

La diferencia parece pequeña, pero cambia casi todo. En regresión importa qué tan lejos queda la predicción del valor real: equivocarse por dos puntos es mejor que por veinte. En clasificación solo importa acertar la categoría, aunque es útil que el modelo diga además qué tan seguro está, con una probabilidad. Por eso la regresión suele ajustar una curva a los valores y la clasificación una frontera entre las clases, o una curva de probabilidad que va de 0 a 1.

A veces una misma variable admite las dos lecturas, y elegir la tarea depende de para qué se usará la predicción.

## Definición

:::definicion[Regresión]
En aprendizaje supervisado, la tarea es de **regresión** cuando la salida $Y$ toma valores reales. Se busca $f(\mathbf{x}) \approx \mathbb{E}[Y \mid \mathbf{X} = \mathbf{x}]$ y el error se mide con una pérdida que depende de la distancia, como $(y - \hat y)^2$.
:::

:::definicion[Clasificación]
La tarea es de **clasificación** cuando $Y$ toma valores en un conjunto finito de clases $\{1, \dots, K\}$. Un clasificador asigna a cada entrada una clase $\hat y$, a menudo eligiendo la de mayor probabilidad estimada:
$$
\hat y(\mathbf{x}) = \arg\max_{c} \hat P(Y = c \mid \mathbf{X} = \mathbf{x}).
$$
El error básico es la tasa de errores $\mathbf{1}\{y \ne \hat y\}$.
:::

Con dos clases, un modelo común es la curva logística $\hat P(Y = 1 \mid x) = 1/(1 + e^{-(w_0 + w_1 x)})$, cuya frontera de decisión es el punto donde la probabilidad vale $1/2$.

:::nota[Qué representa cada elemento]
- $x$ = las horas de estudio de un alumno.
- En regresión, $Y$ = su calificación; en clasificación, $Y = 1$ si aprueba y $0$ si no.
- $\hat P(Y = 1 \mid x)$ = la probabilidad estimada de aprobar con $x$ horas.
:::

:::nota[Qué hace cada parámetro]
- **$x$, horas del alumno nuevo:** la entrada que se consulta. Si aumenta, sube la calificación predicha y la probabilidad de aprobar.
- **$n$, alumnos observados:** si aumenta, la recta y la curva logística se estiman con más precisión.
- **$\sigma$, variabilidad de la calificación:** si aumenta, los puntos se alejan de la recta y la curva logística se vuelve más tendida, porque las horas predicen peor quién aprueba.
:::

:::nota[Qué significa cada símbolo]
- $Y$: salida; $\hat y$: predicción; $\mathbf{x}$: vector de entradas; $K$: número de clases; $c$: una clase.
- $\mathbb{E}[Y \mid \mathbf{X} = \mathbf{x}]$: media de la salida para la entrada $\mathbf{x}$.
- $\hat P(Y = c \mid \mathbf{X} = \mathbf{x})$: probabilidad estimada de la clase $c$; $\mathbf{1}\{\cdot\}$: indicadora.
- $w_0$, $w_1$: coeficientes de la curva logística; $e$: base del logaritmo natural.
:::

## Cómo usar la visualización

El selector cambia la tarea con los mismos alumnos. En regresión, los puntos son calificaciones y la recta es el modelo; en clasificación, los puntos están en 1 si el alumno aprobó y en 0 si no, y la curva es la probabilidad de aprobar. La línea vertical marca al alumno nuevo y el punto grande es la predicción. El panel cambia de métricas según la tarea: error cuadrático en regresión, exactitud y pérdida logarítmica en clasificación.

Mueve las horas del alumno nuevo y compara las dos respuestas. Coloca la consulta en la frontera de decisión y observa que la recta predice cerca de 60. Sube la variabilidad y observa cómo se tiende la curva de clasificación.

## Ejemplo

Cuatro alumnos estudiaron 2, 4, 6 y 8 horas y sacaron 45, 55, 65 y 75 puntos. Se aprueba con 60.

1. Regresión: los puntos están sobre una recta. La pendiente es $(75 - 45)/(8 - 2) = 5$ puntos por hora y la ordenada, $45 - 5 \cdot 2 = 35$: $\hat y = 35 + 5x$.
2. Para un alumno con 7 horas se predicen $35 + 35 = 70$ puntos; si sacó 66, el error cuadrático es $4^2 = 16$.
3. Clasificación: las etiquetas son 0, 0, 1 y 1. Cualquier umbral entre 4 y 6 horas separa a los que aprueban; el punto medio, 5 horas, es una frontera natural.
4. Para el alumno con 7 horas se predice "aprueba". Si sacó 66, aprobó, y la pérdida cero-uno es 0: el error de cuatro puntos no importa en esta tarea.
5. Un alumno con 5 horas recibe 60 puntos en regresión, justo el mínimo, y queda en la frontera en clasificación: las dos tareas coinciden en que es el caso más dudoso.

:::figura[Clasificación de los mismos alumnos: la curva logística da la probabilidad de aprobar y cruza 1/2 en la frontera de decisión.]{componente="LearningParadigms"}
```yaml
modo: clasificacion-regresion
tarea: clasificacion
valores:
  consulta: 7
  n: 60
  ruido: 6
```
:::

## Propiedades

- **Pérdidas distintas:** regresión usa pérdidas de distancia, como la cuadrática o la absoluta; clasificación usa la tasa de errores o pérdidas sustitutas, como la logística.
- **Salidas probabilísticas:** un clasificador que da probabilidades permite elegir el umbral según el costo de cada error.
- **Relación entre ambas:** con dos clases, $P(Y = 1 \mid \mathbf{x}) = \mathbb{E}[Y \mid \mathbf{x}]$; estimar una probabilidad es una regresión sobre una salida de ceros y unos.
- **Discretizar pierde información:** convertir una calificación en aprobado o reprobado descarta cuánto faltó o sobró.
- **Variantes:** con varias clases se habla de clasificación multiclase; con salidas ordenadas, como malo, regular y bueno, de regresión ordinal.

:::figura[Calificaciones muy variables: con σ = 18 la recta casi no cambia, pero los puntos se dispersan y la predicción de un alumno concreto es mucho menos precisa.]{componente="LearningParadigms"}
```yaml
modo: clasificacion-regresion
tarea: regresion
valores:
  consulta: 6
  n: 60
  ruido: 18
```
:::

## Errores comunes

- **Usar regresión lineal para una salida de ceros y unos.** La recta puede predecir valores menores que 0 o mayores que 1, que no son probabilidades.
- **Tratar categorías codificadas con números como cantidades.** Si las clases "norte", "centro" y "sur" se codifican 1, 2 y 3, una regresión supondría que el centro está "entre" las otras dos.
- **Medir un clasificador con error cuadrático de la clase.** Lo que se compara es si la clase coincide, o la calidad de la probabilidad, no la distancia entre códigos.
- **Elegir la tarea sin pensar en el uso.** Si la decisión final es aprobar o no una beca, puede bastar clasificar; si se reparte un monto, hace falta un número.

:::figura[Alumno indeciso: con 5.2 horas, la frontera de decisión de esta muestra, la probabilidad de aprobar vale cerca de 1/2; al cambiar la tarea a regresión, la recta predice cerca de 61 puntos, junto al límite para aprobar.]{componente="LearningParadigms"}
```yaml
modo: clasificacion-regresion
tarea: clasificacion
valores:
  consulta: 5.2
  n: 40
  ruido: 8
```
:::

## Conexiones

Son las dos tareas del [[aprendizaje-supervisado]]. Cada una pide su propia [[funcion-de-perdida-en-aprendizaje-automatico|función de pérdida]], y la probabilidad de clase se interpreta con la [[probabilidad-condicional]]. Para dos clases, la salida es una [[distribucion-de-bernoulli]] cuyo parámetro depende de la entrada, y su media es una [[esperanza-matematica]] condicional.

## Formulario

:::formula[Regresión]
$$
\hat y = f(\mathbf{x}) \approx \mathbb{E}[Y \mid \mathbf{X} = \mathbf{x}], \qquad L(y, \hat y) = (y - \hat y)^2
$$

- $f$: modelo de regresión; $\mathbf{x}$: entrada; $\hat y$: valor predicho; $L$: pérdida cuadrática.
:::

:::formula[Clasificación]
$$
\hat y(\mathbf{x}) = \arg\max_{c} \hat P(Y = c \mid \mathbf{X} = \mathbf{x}), \qquad L(y, \hat y) = \mathbf{1}\{y \ne \hat y\}
$$

- $c$: una de las $K$ clases; $\hat P$: probabilidad estimada; $\mathbf{1}\{y \ne \hat y\}$: vale 1 si se equivoca.
:::

:::formula[Curva logística]
$$
\hat P(Y = 1 \mid x) = \frac{1}{1 + e^{-(w_0 + w_1 x)}}, \qquad \text{frontera: } x^{*} = -\frac{w_0}{w_1}
$$

- $w_0$, $w_1$: coeficientes; $x^{*}$: entrada donde la probabilidad vale 1/2.
:::

:::formula[Recta por dos puntos]
$$
b = \frac{y_2 - y_1}{x_2 - x_1}, \qquad a = y_1 - b\,x_1
$$

- $(x_1, y_1)$, $(x_2, y_2)$: dos puntos de la recta; $b$: pendiente; $a$: ordenada al origen.
:::

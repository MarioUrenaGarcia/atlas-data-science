---
id: campos-aleatorios-condicionales
titulo: Campos aleatorios condicionales (CRF)
titulo_en: Conditional random fields
alias:
  - CRF
  - CRF de cadena lineal
  - etiquetado de secuencias
modulo: 13
submodulo: '13.8'
orden: 10
nivel: avanzado
prerrequisitos:
  - campos-aleatorios-de-markov-como-modelos-graficos
etiquetas:
  - modelos gráficos
  - etiquetado de secuencias
  - forward-backward
  - Viterbi
resumen: >
  Un campo aleatorio condicional modela directamente las etiquetas dadas las observaciones, P(y | x), con
  potenciales que combinan evidencia local y compatibilidad entre etiquetas vecinas.
formula: 'P(\mathbf{y} \mid \mathbf{x}) = \frac{1}{Z(\mathbf{x})}\exp\Big(\sum_{t} s_t(y_t, \mathbf{x}) + \sum_{t} w(y_{t-1}, y_t)\Big)'
visualizacion:
  componente: GraphicalModelViz
  parametros:
    modo: crf
    palabras: [el, perro, corre, rápido]
    puntajes:
      - [1, 0]
      - [1.2, 0.4]
      - [0.2, 1]
      - [0.6, 0.5]
    etiquetas: [N, V]
referencias:
  - clave: murphy
  - clave: bishop
    capitulo: '8.3'
publicado: true
---

## Intuición

Para etiquetar cada palabra de una oración como sustantivo o verbo hay dos fuentes de información: la palabra misma ("corre" suele ser verbo) y sus vecinas (después de un artículo suele venir un sustantivo). Clasificar cada palabra por separado ignora la segunda fuente; un modelo de secuencias las combina.

Un campo aleatorio condicional asigna a cada etiquetado completo un puntaje: la suma de los puntajes locales de cada palabra con su etiqueta más los puntajes de transición entre etiquetas consecutivas. La probabilidad del etiquetado es la exponencial del puntaje dividida entre la suma sobre todos los etiquetados. A diferencia de un modelo generativo, nunca modela cómo se generan las palabras: se condiciona en la oración y solo se modelan las etiquetas, por lo que los puntajes locales pueden usar cualquier rasgo de la oración completa.

## Definición

:::definicion[CRF de cadena lineal]
Sean $\mathbf{x}$ una secuencia de observaciones y $\mathbf{y} = (y_1, \dots, y_T)$ sus etiquetas. Un CRF de cadena lineal define
$$
P(\mathbf{y} \mid \mathbf{x}) = \frac{1}{Z(\mathbf{x})}\exp\Big(\sum_{t=1}^{T} s_t(y_t, \mathbf{x}) + \sum_{t=2}^{T} w(y_{t-1}, y_t)\Big),
$$
donde $Z(\mathbf{x})$ suma la exponencial sobre todas las secuencias de etiquetas. Los puntajes suelen ser lineales en rasgos, $s_t(y, \mathbf{x}) = \boldsymbol{\theta}^\top \mathbf{f}(y, \mathbf{x}, t)$, y se entrenan maximizando la log verosimilitud condicional.
:::

Las marginales $P(y_t \mid \mathbf{x})$ y $Z(\mathbf{x})$ se calculan con el algoritmo forward-backward, y la secuencia más probable con el algoritmo de Viterbi, ambos en tiempo $T L^2$.

:::nota[Qué significa cada símbolo]
- $\mathbf{x}$: observaciones, por ejemplo las palabras de una oración.
- $\mathbf{y}$: etiquetas; $y_t$: etiqueta de la posición $t$; $T$: longitud.
- $s_t(y_t, \mathbf{x})$: puntaje local de la etiqueta $y_t$ en la posición $t$.
- $w(y_{t-1}, y_t)$: puntaje de transición entre etiquetas consecutivas.
- $Z(\mathbf{x})$: función de partición, que depende de las observaciones.
- $\boldsymbol{\theta}$: pesos; $\mathbf{f}$: rasgos.
- $L$: número de etiquetas posibles.
:::

## Cómo usar la visualización

La tabla muestra, para cada palabra, la probabilidad marginal de cada etiqueta dada la oración completa y, abajo, los puntajes locales; las celdas resaltadas son la secuencia de Viterbi. La transición vale $w$ si la etiqueta se repite y $-w$ si cambia. La reproducción sube $w$ de 0 a 3.

Con $w = 0$ cada palabra se etiqueta sola: "corre" es verbo con 0.690 y la mejor secuencia es N N V N. Con $w = 0.5$ la transición ya domina y la mejor secuencia pasa a N N N N; con $w = 3$ las marginales de V se acercan a 0.25 en las cuatro palabras, porque solo sobreviven las secuencias de una sola etiqueta.

## Ejemplo

Con $w = 0$ las posiciones son independientes y cada marginal es una función softmax de los dos puntajes locales.

1. "corre": $P(V) = \frac{e^{1}}{e^{0.2} + e^{1}} = \frac{2.718}{1.221 + 2.718} = 0.690$.
2. "el": $P(V) = \frac{e^{0}}{e^{1} + e^{0}} = 0.269$.
3. $\log Z = \log(e + 1) + \log(e^{1.2} + e^{0.4}) + \log(e^{0.2} + e) + \log(e^{0.6} + e^{0.5}) = 1.313 + 1.571 + 1.371 + 1.245 = 5.500$.
4. La secuencia de Viterbi toma la etiqueta de mayor puntaje en cada posición: N, N, V, N, con puntaje $1 + 1.2 + 1 + 0.6 = 3.8$.

:::figura[La oración "ana come pan bebe agua": con w = 0 la mejor secuencia es N V N V N, correcta; desde w = 0.5 la transición la convierte en V V V V V, y con w = 3 todas las marginales de V quedan cerca de 0.645.]{componente="GraphicalModelViz"}
```yaml
modo: crf
palabras: [ana, come, pan, bebe, agua]
puntajes:
  - [0.8, 0.2]
  - [0.3, 0.9]
  - [0.55, 0.45]
  - [0.2, 1.1]
  - [0.6, 0.4]
etiquetas: [N, V]
```
:::

## Propiedades

- **Discriminativo:** modela $P(\mathbf{y} \mid \mathbf{x})$ sin modelar $P(\mathbf{x})$, lo que permite rasgos traslapados de toda la secuencia.
- **Convexidad:** con puntajes lineales en los pesos, la log verosimilitud condicional es cóncava y el entrenamiento tiene un óptimo global.
- **Inferencia exacta en cadenas:** forward-backward y Viterbi son programación dinámica sobre la cadena; en grafos con ciclos se usan aproximaciones.
- **Relación con la regresión logística:** con una sola posición, el CRF es una regresión logística multinomial.

## Errores comunes

- **Fijar a mano pesos de transición grandes.** Con $w$ grande, la transición borra la evidencia local, como en la figura del ejemplo; los pesos se aprenden de datos etiquetados.
- **Confundir la secuencia más probable con las etiquetas más probables una por una.** Viterbi maximiza la probabilidad de la secuencia completa; tomar en cada posición la etiqueta de mayor marginal puede dar una secuencia distinta, incluso con transiciones imposibles.
- **Pensar que un CRF genera oraciones.** Como no modela $P(\mathbf{x})$, no sirve para generar observaciones; para eso se usan modelos generativos como los modelos ocultos de Markov.

## Conexiones

Es la versión condicional de los [[campos-aleatorios-de-markov-como-modelos-graficos]]. Su inferencia es [[propagacion-de-creencias]] sobre una cadena, y comparte con la [[entropia-cruzada]] la función de pérdida de entrenamiento, la log verosimilitud condicional negativa.

## Formulario

:::formula[CRF de cadena lineal]
$$
P(\mathbf{y} \mid \mathbf{x}) = \frac{1}{Z(\mathbf{x})}\exp\Big(\sum_t s_t(y_t, \mathbf{x}) + \sum_t w(y_{t-1}, y_t)\Big)
$$

- $s_t$: puntajes locales; $w$: puntajes de transición; $Z(\mathbf{x})$: normalización sobre todas las secuencias.
:::

:::formula[Recursión forward]
$$
\alpha_t(j) = e^{s_t(j)}\sum_{i}\alpha_{t-1}(i)\,e^{w(i, j)}, \qquad Z(\mathbf{x}) = \sum_j \alpha_T(j)
$$

- $\alpha_t(j)$: suma de las exponenciales de puntaje de los prefijos que terminan en la etiqueta $j$; $i$, $j$: etiquetas.
:::

:::formula[Viterbi]
$$
\delta_t(j) = s_t(j) + \max_i\big(\delta_{t-1}(i) + w(i, j)\big)
$$

- $\delta_t(j)$: mejor puntaje de un prefijo que termina en la etiqueta $j$.
:::

---
id: validacion-por-retencion-hold-out
titulo: Validación por retención (hold-out)
titulo_en: Hold-out validation
alias:
  - hold-out
  - división entrenamiento y prueba
  - partición simple
modulo: 13
submodulo: '13.2'
orden: 25
nivel: basico
prerrequisitos:
  - generalizacion
relaciones:
  - tipo: contrasta
    id: validacion-cruzada-k-fold
etiquetas:
  - conjunto de prueba
  - partición
  - variabilidad de la estimación
  - evaluación
  - generalización
resumen: >
  Se aparta una fracción de los datos, se entrena con el resto y se mide el error en la parte apartada.
  Es simple y rápida, pero su estimación depende de qué casos quedaron en cada lado.
formula: '\widehat{\text{err}}_{\text{prueba}} = \frac{1}{|T|}\sum_{i \in T} L\big(y_i, \hat f_{-T}(\mathbf{x}_i)\big)'
visualizacion:
  componente: CrossValidationViz
  parametros:
    modo: holdout
    valores:
      prueba: 0.2
      n: 40
      grado: 3
      ruido: 0.3
    casos:
      - nombre: 'Pocos datos de laboratorio'
        descripcion: 'Con 40 mediciones y 8 de prueba, cada división da una estimación distinta: el histograma de estimaciones es ancho.'
        valores: {prueba: 0.2, n: 40, grado: 3, ruido: 0.3}
      - nombre: 'Muchos datos'
        descripcion: 'Con 200 mediciones y 40 de prueba, las estimaciones de distintas divisiones se parecen más entre sí.'
        valores: {prueba: 0.2, n: 200, grado: 3, ruido: 0.3}
      - nombre: 'Prueba muy grande'
        descripcion: 'Reservar la mitad para prueba estabiliza la estimación, pero el modelo se entrena con menos datos.'
        valores: {prueba: 0.5, n: 40, grado: 3, ruido: 0.3}
referencias:
  - clave: james-isl
  - clave: hastie-esl
publicado: true
---

## Intuición

Un laboratorio tiene 40 mediciones y quiere saber qué tan bien predecirá su modelo mediciones futuras. La forma más directa es guardar algunas, por ejemplo 8, sin mostrárselas al modelo; entrenarlo con las otras 32 y medir su error en las 8 guardadas. Como el modelo nunca las vio, ese error es una estimación honesta de cómo le irá con datos nuevos.

El problema es que la estimación depende de cuáles 8 se guardaron. Si por azar quedaron mediciones fáciles, el error parece pequeño; si quedaron difíciles, parece grande. Con pocos datos de prueba, dos divisiones distintas pueden dar estimaciones muy diferentes, y una sola división no dice cuál de ellas está más cerca de la verdad.

Hay además un compromiso: más datos de prueba dan una estimación más estable, pero dejan menos datos para entrenar, así que el modelo evaluado es peor que el que se entrenaría con todo. Cuando los datos abundan, la retención funciona bien; cuando escasean, la validación cruzada aprovecha mejor cada dato.

## Definición

:::definicion[Validación por retención]
Se divide al azar el conjunto de índices $\{1, \dots, n\}$ en una parte de entrenamiento $E$ y una de prueba $T$, con $|T|$ igual a $f n$ redondeado al entero más cercano, para una fracción $f$. Se ajusta el modelo $\hat f_{-T}$ con los casos de $E$ y se estima el error con
$$
\widehat{\text{err}}_{\text{prueba}} = \frac{1}{|T|}\sum_{i \in T} L\big(y_i, \hat f_{-T}(\mathbf{x}_i)\big).
$$
:::

Cuando hay que elegir hiperparámetros, se usan tres partes: entrenamiento, validación para elegir y prueba para la estimación final.

:::nota[Qué representa cada elemento]
- $E$ = las mediciones con las que se entrena el modelo.
- $T$ = las mediciones guardadas, que el modelo nunca ve.
- $\widehat{\text{err}}_{\text{prueba}}$ = el error del modelo en las mediciones guardadas.
:::

:::nota[Qué hace cada parámetro]
- **$f$, fracción de prueba:** si aumenta, la estimación varía menos entre divisiones, pero el modelo se entrena con menos datos.
- **$n$, tamaño de la muestra:** si aumenta, hay más casos de prueba y de entrenamiento y la estimación se estabiliza.
- **$d$, grado del polinomio:** el modelo que se evalúa; cambia el error que se estima.
- **$\sigma$, ruido:** si aumenta, el error real sube y las estimaciones varían más.
:::

:::nota[Qué significa cada símbolo]
- $n$: número de casos; $f$: fracción para prueba; $E$, $T$: índices de entrenamiento y prueba; $|T|$: tamaño de la prueba.
- $\hat f_{-T}$: modelo ajustado sin los casos de $T$; $L$: pérdida.
:::

## Cómo usar la visualización

La franja de arriba muestra la última división: cada celda es una medición, ordenada por su valor de $x$, en naranja si quedó en prueba. Cada paso de la reproducción hace una división nueva de los mismos datos, ajusta un polinomio con el entrenamiento y anota su error en la prueba; el histograma acumula esas estimaciones y la línea punteada es el error real del modelo entrenado con todos los datos, medido en 400 datos nuevos. El panel da la media y la desviación de las estimaciones.

Agrega 50 divisiones y observa el ancho del histograma. Sube $n$ a 200 y compara. Cambia la fracción de prueba a 0.5 y observa el efecto en la dispersión.

## Ejemplo

Se tienen 10 casos y se reservan 3 para prueba. El modelo entrenado con los otros 7 comete en los 3 de prueba errores cuadráticos de $0.04$, $0.25$ y $0.09$.

1. Estimación del error: $(0.04 + 0.25 + 0.09)/3 \approx 0.127$.
2. Con otra división, los errores en prueba son $0.36$, $0.16$ y $0.49$: estimación $\approx 0.337$, casi el triple.
3. Con solo 3 casos de prueba, la desviación estándar de una estimación así es grande: si los errores individuales tienen desviación 0.2, la del promedio de 3 es $0.2/\sqrt{3} \approx 0.115$.
4. Con 30 casos de prueba, la misma desviación individual daría $0.2/\sqrt{30} \approx 0.037$.
5. Promediar las estimaciones de varias divisiones reduce esa variabilidad; esa es la idea de la validación cruzada.

:::figura[Muchos datos: con 200 mediciones y 40 de prueba, las estimaciones de distintas divisiones quedan más concentradas alrededor del error real.]{componente="CrossValidationViz"}
```yaml
modo: holdout
valores:
  prueba: 0.2
  n: 200
  grado: 3
  ruido: 0.3
```
:::

## Propiedades

- **Insesgada para el modelo entrenado con E:** si la prueba no se usó en ninguna decisión, su error estima sin sesgo el riesgo de $\hat f_{-T}$.
- **Pesimista para el modelo final:** el modelo final se entrena con todos los datos y suele ser algo mejor que $\hat f_{-T}$.
- **Varianza:** la estimación varía como el promedio de $|T|$ pérdidas, del orden de $1/\sqrt{|T|}$.
- **Barata:** requiere entrenar una sola vez, lo que importa con modelos costosos.
- **Partición estratificada:** con clases desbalanceadas conviene que la prueba conserve la proporción de cada clase.

:::figura[Prueba muy grande: con la mitad de los datos en prueba la estimación es más estable, pero se calcula sobre un modelo entrenado con solo 20 mediciones.]{componente="CrossValidationViz"}
```yaml
modo: holdout
valores:
  prueba: 0.5
  n: 40
  grado: 3
  ruido: 0.3
```
:::

## Errores comunes

- **Usar la prueba para elegir el modelo.** Si se prueban varios modelos y se reporta el mejor en la prueba, la estimación se vuelve optimista.
- **Confiar en una sola división con pocos datos.** La estimación puede depender más del azar que del modelo.
- **Dividir sin respetar la estructura de los datos.** Con datos en el tiempo o agrupados, la prueba debe ser posterior o de otros grupos.
- **Preprocesar con todos los datos antes de dividir.** Estandarizar o imputar con la prueba incluida filtra información.

:::figura[Modelo muy flexible: con grado 9 y 40 mediciones, el error de prueba varía muchísimo entre divisiones al agregar varias, porque el ajuste depende de qué puntos quedaron en el entrenamiento.]{componente="CrossValidationViz"}
```yaml
modo: holdout
valores:
  prueba: 0.2
  n: 40
  grado: 9
  ruido: 0.3
semilla: 525468
```
:::

## Conexiones

Es la forma más simple de estimar la [[generalizacion]] y se contrasta con la [[validacion-cruzada-k-fold]], que usa cada dato una vez para validar. Su variabilidad se explica con la [[ley-debil-de-los-grandes-numeros]] aplicada al promedio de las pérdidas en la prueba. Con clases raras conviene la versión [[validacion-cruzada-estratificada|estratificada]].

## Formulario

:::formula[Error de prueba]
$$
\widehat{\text{err}}_{\text{prueba}} = \frac{1}{|T|}\sum_{i \in T} L\big(y_i, \hat f_{-T}(\mathbf{x}_i)\big)
$$

- $T$: casos de prueba; $\hat f_{-T}$: modelo entrenado sin ellos; $L$: pérdida.
:::

:::formula[Tamaño de la prueba]
$$
|T| = \operatorname{redondeo}(f n)
$$

- $f$: fracción reservada; $n$: total de casos; el redondeo es al entero más cercano.
:::

:::formula[Desviación de la estimación]
$$
\operatorname{sd}(\widehat{\text{err}}) \approx \frac{s_L}{\sqrt{|T|}}
$$

- $s_L$: desviación estándar de las pérdidas individuales en la prueba.
:::

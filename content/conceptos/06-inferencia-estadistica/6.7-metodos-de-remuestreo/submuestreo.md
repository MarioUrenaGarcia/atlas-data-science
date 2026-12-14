---
id: submuestreo
titulo: Submuestreo
titulo_en: Subsampling
alias:
  - bootstrap m de n
  - submuestreo sin reemplazo
modulo: 6
submodulo: '6.7'
orden: 8
nivel: avanzado
prerrequisitos:
  - bootstrap-no-parametrico
  - convergencia-en-distribucion
etiquetas:
  - inferencia
  - remuestreo
  - teoría asintótica
  - estadísticos de orden
resumen: >
  Aproxima la distribución de un estadístico con subconjuntos de tamaño b mucho menor que n, sin
  reemplazo, reescalados con la tasa de convergencia; es válido en casos donde el bootstrap falla.
formula: 'L_{n,b}(x) = \frac{1}{N_b}\sum_{s} \mathbf{1}\big\{\tau_b(\hat{\theta}_{b,s} - \hat{\theta}_n) \le x\big\}'
visualizacion:
  componente: ResamplingViz
  parametros:
    modo: submuestreo
    n: 200
    b: 20
    estadistico: maximo
referencias:
  - clave: wasserman
  - clave: durrett
publicado: true
---

## Intuición

Un autobús pasa cada $\theta = 10$ minutos y un pasajero llega en un momento al azar, así que su espera es uniforme entre 0 y 10. Con 200 esperas registradas, la mayor de ellas estima $\theta$. Para saber cuánto puede fallar esa estimación, el bootstrap toma 200 esperas con reemplazo y calcula su máximo; pero en cerca de dos tercios de las réplicas aparece la espera máxima original, y la réplica reproduce exactamente la estimación. El histograma tiene una barra enorme en cero que la distribución verdadera, continua, no tiene.

El submuestreo evita el problema tomando subconjuntos más pequeños, por ejemplo de 20 esperas, sin reemplazo. Cada subconjunto es una muestra genuina de la población de tamaño 20, y su máximo se comporta como el de una muestra nueva de ese tamaño. Para trasladar lo que se observa con 20 datos a lo que pasa con 200, se reescala con la velocidad a la que el estimador converge, aquí proporcional al tamaño de muestra.

## Definición

:::definicion[Submuestreo]
Sea $\hat{\theta}_n$ un estimador tal que $\tau_n(\hat{\theta}_n - \theta)$ tiene una distribución límite $J$, con $\tau_n \to \infty$ (por ejemplo $\tau_n = \sqrt{n}$ o $\tau_n = n$). Se elige $b$ con $b \to \infty$ y $b/n \to 0$ y, para cada uno de los $N_b = \binom{n}{b}$ subconjuntos $s$ de tamaño $b$ (o una muestra al azar de ellos), se calcula $\hat{\theta}_{b,s}$. La aproximación de la distribución de $\tau_n(\hat{\theta}_n - \theta)$ es
$$
L_{n,b}(x) = \frac{1}{N_b}\sum_{s} \mathbf{1}\big\{\tau_b(\hat{\theta}_{b,s} - \hat{\theta}_n) \le x\big\}.
$$
Bajo esas condiciones, $L_{n,b}$ converge a $J$ en cada punto de continuidad, sin más supuestos que la existencia del límite.
:::

:::nota[Qué significa cada símbolo]
- $\hat{\theta}_n$: estimador con los $n$ datos; $\theta$: parámetro; $\tau_n$: tasa de convergencia; $J$: distribución límite.
- $b$: tamaño de los subconjuntos; $N_b$: número de subconjuntos posibles; $s$: un subconjunto; $\hat{\theta}_{b,s}$: estimador en él.
- $L_{n,b}$: distribución aproximada; $\mathbf{1}\{\cdot\}$: indicadora; $x$: punto donde se evalúa.
:::

## Cómo usar la visualización

Se registran esperas uniformes entre 0 y 10 minutos. Izquierda: réplicas bootstrap reescaladas, $n(\hat{\theta} - \hat{\theta}^{*})$. Derecha: réplicas de submuestreo con subconjuntos de $b$ esperas, $b(\hat{\theta} - \hat{\theta}^{*}_b)$. La curva verde es el límite verdadero, una exponencial con media 10. Las lecturas dan el porcentaje de réplicas bootstrap iguales a 0 y el cuantil 95 % de cada método.

Experimentos sugeridos:

1. Observar la barra del bootstrap en 0: cerca de dos tercios de las réplicas.
2. Variar $b$: con $b$ muy pequeño el reescalado es grueso; con $b$ cercano a $n$ los subconjuntos casi siempre contienen el máximo original.
3. Cambiar el estadístico a la media: el bootstrap y el submuestreo funcionan y coinciden con la normal límite.

## Ejemplo

Probabilidad de que una réplica bootstrap contenga el máximo de la muestra, con $n = 200$:

1. Cada extracción evita el máximo con probabilidad $1 - 1/200$.
2. Las 200 extracciones lo evitan con probabilidad $(1 - 1/200)^{200} = 0.367$.
3. Por lo tanto, en $1 - 0.367 = 63.3 \%$ de las réplicas $\hat{\theta}^{*} = \hat{\theta}$, y $P^{*}(n(\hat{\theta} - \hat{\theta}^{*}) = 0) \to 1 - e^{-1} = 0.632$, mientras que el límite verdadero da probabilidad 0 a ese valor.
4. Con subconjuntos de $b = 20$ sin reemplazo, la probabilidad de incluir el máximo es solo $20/200 = 0.10$.

:::figura[Submuestreo con b = 40: los subconjuntos contienen el máximo con más frecuencia y la aproximación se degrada respecto a b = 20.]{componente="ResamplingViz"}
```yaml
modo: submuestreo
n: 200
b: 40
estadistico: maximo
```
:::

## Propiedades

- **Válido en condiciones mínimas:** basta que exista una distribución límite y que se conozca la tasa $\tau_n$ (o que se estime).
- **Funciona donde el bootstrap falla:** extremos de la muestra, estimadores en el borde del espacio paramétrico, algunos estimadores no suaves.
- **Menos eficiente que el bootstrap** cuando este es válido: usa muestras de tamaño $b$ y converge más despacio.
- **Elección de $b$:** crítica; en la práctica se prueba una rejilla de valores y se busca una región donde los resultados sean estables.
- **Relación con el bootstrap $m$ de $n$:** remuestrear $m \ll n$ con reemplazo tiene propiedades parecidas.

:::figura[La media de las esperas: el bootstrap y el submuestreo reescalados coinciden con la normal límite, porque la media es un estadístico suave.]{componente="ResamplingViz"}
```yaml
modo: submuestreo
n: 200
b: 20
estadistico: media
```
:::

## Errores comunes

- **Reescalar con $\tau_n$ en lugar de $\tau_b$.** Cada subconjunto tiene tamaño $b$ y se reescala con su propia tasa.
- **Usar $b$ comparable a $n$.** Los subconjuntos dejan de ser muestras casi independientes de la población.
- **Remuestrear con reemplazo y llamarlo submuestreo:** el método se basa en que cada subconjunto es una muestra real de tamaño $b$.

:::figura[Subconjuntos muy pequeños (b = 6): su cuantil 95 % (24.9) queda incluso más cerca del límite (30.0) que con b = 20, pero cada réplica usa solo 6 esperas y depende mucho de cuáles salgan.]{componente="ResamplingViz"}
```yaml
modo: submuestreo
n: 200
b: 6
estadistico: maximo
```
:::

## Conexiones

Es la alternativa robusta al [[bootstrap-no-parametrico]] cuando este no es consistente. Se apoya en la [[convergencia-en-distribucion]] y en la teoría de [[estadisticos-de-orden]] para casos como el máximo.

## Formulario

:::formula[Distribución de submuestreo]
$$
L_{n,b}(x) = \frac{1}{N_b}\sum_{s} \mathbf{1}\big\{\tau_b(\hat{\theta}_{b,s} - \hat{\theta}_n) \le x\big\}
$$

- $L_{n,b}$: aproximación de la distribución; $N_b$: número de subconjuntos; $\tau_b$: tasa de convergencia con $b$ datos; $\hat{\theta}_{b,s}$: estimador en el subconjunto $s$; $\hat{\theta}_n$: estimador con todos.
:::

:::formula[Condiciones sobre el tamaño de los subconjuntos]
$$
b \to \infty,\qquad \frac{b}{n} \to 0,\qquad \frac{\tau_b}{\tau_n} \to 0
$$

- $b$: tamaño de subconjunto; $n$: tamaño de muestra; $\tau$: tasa de convergencia.
:::

:::formula[Máximo de una uniforme]
$$
n\,(\theta - \max_i X_i) \xrightarrow{d} \text{Exponencial con media } \theta
$$

- $X_i$: uniformes en $(0, \theta)$; $\max_i X_i$: estimador de $\theta$; $\xrightarrow{d}$: convergencia en distribución.
:::

:::formula[Réplicas bootstrap que contienen el máximo]
$$
1 - \Big(1 - \frac{1}{n}\Big)^n \to 1 - e^{-1} \approx 0.632
$$

- $n$: tamaño de muestra; $e$: base del logaritmo natural.
:::

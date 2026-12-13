---
id: filtro-de-particulas
titulo: Filtro de partículas
titulo_en: Particle filter
alias:
  - Monte Carlo secuencial
  - filtro bootstrap
  - remuestreo por importancia secuencial
  - SMC
modulo: 10
submodulo: '10.8'
orden: 5
nivel: avanzado
prerrequisitos:
  - algoritmo-forward-backward
  - estimacion-de-probabilidades-por-simulacion-monte-carlo
etiquetas:
  - filtrado
  - Monte Carlo secuencial
  - modelos de espacio de estados
  - remuestreo
resumen: >
  Aproxima la distribución filtrada de un estado oculto continuo con una nube de partículas ponderadas que se
  mueven con la dinámica, se pesan con la verosimilitud de cada observación y se remuestrean.
formula: 'w_t^{(i)} \propto w_{t-1}^{(i)}\, p(y_t \mid x_t^{(i)}), \qquad \hat{x}_t = \sum_{i=1}^{N} w_t^{(i)}\, x_t^{(i)}'
visualizacion:
  componente: HMMViz
  parametros:
    modo: particulas
    modeloEstado: lineal
    particulas: 200
    pasos: 50
referencias:
  - clave: murphy
  - clave: bishop
publicado: true
---

## Intuición

Un barco navega de noche. Su posición real no se conoce; se sabe cómo se mueve en promedio y se reciben lecturas de radar con ruido. Cuando el estado oculto es continuo y la dinámica o la medición no son lineales, la recursión del filtro no tiene una fórmula cerrada: la distribución de la posición puede tener cualquier forma, incluso dos jorobas.

El filtro de partículas representa esa distribución con muchas hipótesis, las partículas, cada una con un peso. En cada tiempo, cada partícula se mueve según la dinámica, con su propio ruido, como si fuera un barco simulado. Cuando llega la lectura del radar, cada partícula se pesa según qué tan compatible es con la lectura: las que quedan cerca ganan peso y las lejanas lo pierden. La estimación es el promedio ponderado.

Con el tiempo, unas cuantas partículas concentran casi todo el peso y las demás se vuelven inútiles. El remuestreo lo corrige: se sortean nuevas partículas con probabilidad proporcional al peso, de modo que las buenas se duplican y las malas desaparecen. Es la misma idea de la selección natural aplicada a hipótesis.

## Definición

:::definicion[Filtro de partículas bootstrap]
Sea un modelo de espacio de estados con dinámica $x_t \sim p(x_t \mid x_{t-1})$ y observación $y_t \sim p(y_t \mid x_t)$. Con $N$ partículas $x_0^{(i)} \sim p(x_0)$ y pesos $w_0^{(i)} = 1/N$, para cada $t = 1, 2, \dots$:

1. Propagación: $x_t^{(i)} \sim p(x_t \mid x_{t-1}^{(i)})$.
2. Ponderación: $w_t^{(i)} \propto w_{t-1}^{(i)}\, p(y_t \mid x_t^{(i)})$, normalizados para sumar uno.
3. Estimación: $\hat{x}_t = \sum_{i=1}^{N} w_t^{(i)}\, x_t^{(i)}$ aproxima $\mathbb{E}[X_t \mid y_{1:t}]$.
4. Remuestreo: si $N_{\text{ef}} = 1/\sum_i (w_t^{(i)})^2 < N/2$, se sortean $N$ partículas con probabilidades $w_t^{(i)}$ y se reinician los pesos en $1/N$.
:::

La nube ponderada $\{(x_t^{(i)}, w_t^{(i)})\}$ aproxima la distribución filtrada $p(x_t \mid y_{1:t})$, y el error de las estimaciones decrece como $1/\sqrt{N}$ en cada tiempo fijo.

:::nota[Qué significa cada símbolo]
- $x_t$: estado oculto continuo en el tiempo $t$; $y_t$: observación.
- $p(x_t \mid x_{t-1})$: ley de la dinámica; $p(y_t \mid x_t)$: verosimilitud de la observación.
- $N$: número de partículas; $x_t^{(i)}$: partícula $i$ en el tiempo $t$.
- $w_t^{(i)}$: peso normalizado de la partícula $i$.
- $\hat{x}_t$: estimación filtrada del estado.
- $N_{\text{ef}}$: tamaño efectivo de la muestra, entre 1 y $N$.
- $y_{1:t}$: observaciones hasta el tiempo $t$.
:::

## Cómo usar la visualización

La gráfica principal muestra el estado real, la media del filtro con una banda de dos desviaciones y, en el tiempo actual, las partículas como puntos con área proporcional a su peso. En el modelo lineal también aparecen las observaciones y el filtro de Kalman exacto en línea discontinua. La gráfica inferior traza el tamaño efectivo de la muestra con el umbral $N/2$ que dispara el remuestreo. El panel da la media, la desviación, el tamaño efectivo, los remuestreos y el error cuadrático medio.

Se controlan el modelo, el número de partículas, los dos ruidos y el remuestreo.

Experimentos sugeridos:

- En el modelo lineal con 200 partículas, verifica que la media del filtro casi coincide con la de Kalman.
- Cambia al modelo no lineal y observa que las partículas se parten en dos grupos, porque la observación $x^2/20$ no distingue el signo.
- Apaga el remuestreo y observa que el tamaño efectivo cae a casi 1 y el filtro se pierde.

## Ejemplo

En el modelo lineal $x_t = 0.95\,x_{t-1} + v_t$, $y_t = x_t + w_t$ con ruidos normales de desviación 1, tres partículas con pesos iguales se propagan a $x^{(1)} = -1$, $x^{(2)} = 0.5$, $x^{(3)} = 2$, y llega la observación $y = 1$.

1. Verosimilitudes, sin la constante: $e^{-(1 + 1)^2/2} = 0.135$, $e^{-(1 - 0.5)^2/2} = 0.883$, $e^{-(1 - 2)^2/2} = 0.607$.
2. Suma: $1.624$. Pesos normalizados: $0.083$, $0.543$, $0.373$.
3. Estimación: $\hat{x} = 0.083(-1) + 0.543(0.5) + 0.373(2) = 0.935$.
4. Tamaño efectivo: $1/(0.083^2 + 0.543^2 + 0.373^2) = 2.27$ de 3; como no baja de $1.5$, no se remuestrea.
5. Con 50 partículas, el mismo cálculo en cada tiempo da una media que sigue de cerca al filtro de Kalman.

:::figura[El ejemplo del modelo lineal con 50 partículas: la media del filtro sigue al estado real y queda cerca de la media exacta de Kalman.]{componente="HMMViz"}
```yaml
modo: particulas
modeloEstado: lineal
particulas: 50
pasos: 50
```
:::

## Propiedades

- **Distribuciones de cualquier forma.** La nube puede representar distribuciones con varias modas, que el filtro de Kalman no puede.
- **Consistencia.** Con $N \to \infty$ las estimaciones convergen a las del filtro exacto; el error típico decrece como $1/\sqrt{N}$.
- **Degeneración de pesos.** Sin remuestreo, la varianza de los pesos crece con el tiempo y una partícula termina con casi todo el peso.
- **Remuestreo sistemático.** Un solo número uniforme coloca $N$ apuntadores equiespaciados sobre los pesos acumulados, con menos ruido que el sorteo multinomial.

:::figura[Propiedad de formas arbitrarias: en el modelo no lineal, la observación x²/20 no revela el signo y las partículas se reparten en dos grupos simétricos.]{componente="HMMViz"}
```yaml
modo: particulas
modeloEstado: no-lineal
particulas: 500
pasos: 50
```
:::

## Errores comunes

- **Omitir el remuestreo.** Sin él, después de unos cuantos pasos el tamaño efectivo es casi 1 y el filtro equivale a seguir una sola trayectoria.
- **Remuestrear en cada paso sin necesidad.** El remuestreo agrega ruido y reduce la diversidad; se aplica cuando el tamaño efectivo cae por debajo de un umbral.
- **Usar pocas partículas con observaciones muy precisas.** Si el ruido de observación es pequeño, casi ninguna partícula cae donde la verosimilitud es alta y los pesos se concentran en una sola.

:::figura[Error común: sin remuestreo, el tamaño efectivo cae a casi 1 en pocos pasos y la banda del filtro deja de cubrir al estado real.]{componente="HMMViz"}
```yaml
modo: particulas
modeloEstado: lineal
particulas: 200
pasos: 50
remuestreo: false
```
:::

## Conexiones

Generaliza la pasada hacia adelante del [[algoritmo-forward-backward]] a estados continuos, aproximando las integrales con [[estimacion-de-probabilidades-por-simulacion-monte-carlo|simulación Monte Carlo]]. Cada actualización de pesos es el [[teorema-de-bayes]] aplicado a una muestra, y el [[modelo-oculto-de-markov]] es el caso con estados discretos donde el filtro es exacto. Para modelos lineales gaussianos la solución exacta es el filtro de Kalman, con el que se compara la visualización.

## Formulario

:::formula[Propagación]
$$
x_t^{(i)} \sim p(x_t \mid x_{t-1}^{(i)})
$$

- $x_t^{(i)}$: partícula $i$ en el tiempo $t$.
- $p(x_t \mid x_{t-1})$: ley de la dinámica del estado.
:::

:::formula[Ponderación]
$$
w_t^{(i)} = \frac{w_{t-1}^{(i)}\, p(y_t \mid x_t^{(i)})}{\sum_{k=1}^{N} w_{t-1}^{(k)}\, p(y_t \mid x_t^{(k)})}
$$

- $w_t^{(i)}$: peso normalizado de la partícula $i$.
- $p(y_t \mid x_t^{(i)})$: verosimilitud de la observación $y_t$ si el estado fuera $x_t^{(i)}$.
- $N$: número de partículas.
:::

:::formula[Estimación filtrada]
$$
\hat{x}_t = \sum_{i=1}^{N} w_t^{(i)}\, x_t^{(i)}
$$

- $\hat{x}_t$: aproximación de $\mathbb{E}[X_t \mid y_{1:t}]$.
- $w_t^{(i)}$, $x_t^{(i)}$: pesos y partículas.
:::

:::formula[Tamaño efectivo de la muestra]
$$
N_{\text{ef}} = \frac{1}{\sum_{i=1}^{N} (w_t^{(i)})^2}
$$

- $N_{\text{ef}}$: número de partículas equivalentes con pesos iguales; vale $N$ con pesos uniformes y 1 si una partícula tiene todo el peso.
- $w_t^{(i)}$: pesos normalizados.
:::

:::formula[Modelo lineal de la visualización]
$$
x_t = 0.95\,x_{t-1} + v_t, \qquad y_t = x_t + w_t, \qquad v_t \sim \mathcal{N}(0, \sigma_v^2), \quad w_t \sim \mathcal{N}(0, \sigma_w^2)
$$

- $x_t$: estado; $y_t$: observación.
- $v_t$: ruido del proceso con desviación $\sigma_v$.
- $w_t$: ruido de la observación con desviación $\sigma_w$ (no confundir con los pesos).
:::

---
id: filtro-de-kalman-unscented
titulo: Filtro de Kalman unscented
titulo_en: Unscented Kalman filter
alias:
  - UKF
  - transformación unscented
  - puntos sigma
modulo: 11
submodulo: '11.6'
orden: 6
nivel: avanzado
prerrequisitos:
  - filtro-de-kalman-extendido
etiquetas:
  - filtrado no lineal
  - puntos sigma
  - propagación de incertidumbre
  - Kalman
resumen: >
  El filtro de Kalman unscented propaga por las funciones no lineales un pequeño conjunto de puntos elegidos, los puntos
  sigma, y reconstruye con ellos la media y la covarianza, sin calcular derivadas.
formula: '\boldsymbol{\chi}_0 = \hat{\mathbf{x}},\quad \boldsymbol{\chi}_{\pm i} = \hat{\mathbf{x}} \pm \left(\sqrt{(n + \lambda)\mathbf{P}}\right)_i'
visualizacion:
  componente: KalmanTracker
  parametros:
    modo: unscented
referencias:
  - clave: murphy
publicado: true
---

## Intuición

Para saber cómo se deforma una nube de incertidumbre al pasar por una función curva, el filtro extendido aproxima la función por una recta. El **filtro unscented** hace lo contrario: deja la función tal cual y aproxima la nube. Elige unos pocos puntos representativos, el centro y dos puntos por cada dimensión a cada lado, colocados según la covarianza; los pasa por la función no lineal y calcula la media y la covarianza ponderadas de los puntos transformados.

Con solo $2n + 1$ puntos se captura la media y la covarianza transformadas con más precisión que la linealización, sobre todo cuando la función se dobla mucho, y sin necesidad de derivadas. Su costo es similar al del filtro extendido.

## Definición

:::definicion[Transformación unscented]
Para un estado de dimensión $n$ con media $\hat{\mathbf{x}}$ y covarianza $\mathbf{P}$, los **puntos sigma** son

$$
\boldsymbol{\chi}_0 = \hat{\mathbf{x}}, \qquad \boldsymbol{\chi}_{\pm i} = \hat{\mathbf{x}} \pm \left(\sqrt{(n + \lambda)\mathbf{P}}\right)_i, \quad i = 1, \dots, n,
$$

con pesos $W_0 = \lambda/(n + \lambda)$ y $W_{\pm i} = 1/(2(n + \lambda))$. Tras transformar $\boldsymbol{\gamma}_j = g(\boldsymbol{\chi}_j)$:

$$
\bar{\mathbf{y}} = \sum_j W_j\boldsymbol{\gamma}_j, \qquad \mathbf{P}_y = \sum_j W_j(\boldsymbol{\gamma}_j - \bar{\mathbf{y}})(\boldsymbol{\gamma}_j - \bar{\mathbf{y}})^\top.
$$

El filtro aplica esta transformación en la predicción (con $f$) y en la corrección (con $h$), y obtiene la ganancia a partir de la covarianza cruzada entre estado y observación.
:::

:::nota[Qué significa cada símbolo]
- $n$: dimensión del estado; $\lambda$: parámetro de dispersión de los puntos.
- $\left(\sqrt{\cdot}\right)_i$: columna $i$ de una raíz matricial, por ejemplo de Cholesky.
- $W_j$: pesos; $g$: función no lineal ($f$ o $h$).
- $\bar{\mathbf{y}}$, $\mathbf{P}_y$: media y covarianza transformadas.
:::

## Cómo usar la visualización

Una gaussiana en coordenadas polares, distancia 1 y ángulo de 90 grados, se transforma a cartesianas. En tres pasos se ven la nube real de 1500 puntos transformados con su elipse (punteada), la elipse del filtro extendido, que transforma solo la media y linealiza, y la elipse unscented con sus cinco puntos sigma transformados. Las lecturas comparan las tres medias. Un control aumenta la incertidumbre del ángulo y otro la de la distancia.

Experimentos sugeridos: con poca incertidumbre del ángulo, ver las tres elipses casi coincidir; con mucha, ver la media extendida fuera de la nube real, en altura 1, y la unscented más cerca de la media real.

## Ejemplo

Estado escalar $x \sim \mathcal{N}(0, 1)$, función $g(x) = x^2$, con $n = 1$ y $\lambda = 2$.

1. Puntos: $0$ y $\pm\sqrt{3}$. Pesos: $W_0 = 2/3$, $W_{\pm 1} = 1/6$.
2. Transformados: $0$, $3$, $3$. Media: $\tfrac{1}{6}(3 + 3) = 1$, igual a $\mathbb{E}[x^2] = 1$.
3. La linealización en $x = 0$ daría media 0: la derivada de $x^2$ ahí es cero.

:::figura[El ejemplo escalar: x normal estándar y g(x) = x² con λ = 2. Los puntos sigma 0 y ±1.732 con pesos 0.667 y 0.167 se transforman en 0, 3 y 3, y su media es 1; la linealización da 0.]{componente="KalmanTracker"}
```yaml
modo: unscented-escalar
lambda: 2
```
:::

## Propiedades

- **Sin derivadas.** Solo evalúa las funciones.
- **Exacto hasta segundo orden** en la media para funciones suaves.
- **Costo** similar al del filtro extendido: $2n + 1$ evaluaciones por paso.

:::figura[Con 5 grados de incertidumbre en el ángulo la nube casi no se curva y las tres medias quedan prácticamente en el mismo punto.]{componente="KalmanTracker"}
```yaml
modo: unscented
angulo: 5
```
:::

## Errores comunes

- **Elegir $\lambda$ que deja el peso central negativo y covarianzas no positivas.** Hay que vigilar la estabilidad numérica.
- **Creer que resuelve distribuciones multimodales.** Sigue representando la incertidumbre con una gaussiana.
- **Usar una raíz matricial cualquiera sin cuidado.** La de Cholesky es la usual.

## Conexiones

Alternativa al [[filtro-de-kalman-extendido]] dentro de la familia del [[filtro-de-kalman]]; usa la [[descomposicion-de-cholesky]] para colocar los puntos.

## Formulario

:::formula[Puntos sigma]
$$
\boldsymbol{\chi}_0 = \hat{\mathbf{x}}, \qquad \boldsymbol{\chi}_{\pm i} = \hat{\mathbf{x}} \pm \left(\sqrt{(n + \lambda)\mathbf{P}}\right)_i
$$

- $n$: dimensión; $\lambda$: dispersión; $\mathbf{P}$: covarianza.
:::

:::formula[Pesos]
$$
W_0 = \frac{\lambda}{n + \lambda}, \qquad W_{\pm i} = \frac{1}{2(n + \lambda)}
$$

- Suman uno.
:::

:::formula[Media y covarianza transformadas]
$$
\bar{\mathbf{y}} = \sum_j W_j\boldsymbol{\gamma}_j, \qquad \mathbf{P}_y = \sum_j W_j(\boldsymbol{\gamma}_j - \bar{\mathbf{y}})(\boldsymbol{\gamma}_j - \bar{\mathbf{y}})^\top
$$

- $\boldsymbol{\gamma}_j$: puntos transformados.
:::

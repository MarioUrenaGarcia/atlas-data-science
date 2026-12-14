---
id: regresion-logistica-bayesiana
titulo: Regresión logística bayesiana
titulo_en: Bayesian logistic regression
alias:
  - clasificador logístico bayesiano
  - logística con aproximación de Laplace
modulo: 7
submodulo: '7.1'
orden: 35
nivel: intermedio
prerrequisitos:
  - regresion-lineal-bayesiana
  - priors-debilmente-informativos
relaciones:
  - tipo: relacionado
    id: estimador-maximo-a-posteriori
  - tipo: relacionado
    id: distribucion-logistica
etiquetas:
  - regresión
  - respuesta binaria
  - aproximación de Laplace
  - probabilidad predictiva
resumen: >
  Regresión logística con prior sobre los coeficientes. La posterior no tiene forma cerrada; se aproxima
  con una normal en la moda (Laplace) o por muestreo, y la predicción promedia sobre los coeficientes.
formula: 'P(y = 1 \mid x, \mathbf{w}) = \sigma(w_0 + w_1 x),\quad p(\mathbf{w} \mid \mathbf{y}) \propto \prod_i \sigma(\eta_i)^{y_i}(1 - \sigma(\eta_i))^{1 - y_i}\,\mathcal{N}(\mathbf{w}; \mathbf{0}, s_0^2\mathbf{I})'
visualizacion:
  componente: BayesRegressionLab
  parametros:
    modo: logistica
    datos: [[1, 1], [8, 1], [3, 0], [6, 0], [2, 0], [9, 1], [5, 0], [4, 0], [7, 0], [0.5, 0], [6.5, 1], [3.5, 0], [5.5, 1], [2.5, 0], [8.5, 1], [4.5, 0], [7.5, 1], [1.5, 0], [9.5, 1], [5, 1]]
    escalaPrior: 5
    ejeX: horas de práctica
    ejeY: aprobó el examen de manejo (1 = sí)
    contexto: Horas de práctica de 20 aspirantes y si aprobaron el examen práctico de manejo; prior N(0, 5²) en ordenada y pendiente.
referencias:
  - clave: bishop
    capitulo: '4.5'
  - clave: gelman-bda
    capitulo: '16.2'
  - clave: murphy
publicado: true
---

## Intuición

Una escuela de manejo registra las horas de práctica de 20 aspirantes y si aprobaron el examen. Quiere saber cómo cambia la probabilidad de aprobar con la práctica y, sobre todo, cuánta incertidumbre hay en esa relación.

La regresión logística describe la probabilidad de aprobar con una curva en forma de S. En la versión bayesiana no hay una sola curva, sino una distribución de curvas plausibles: con pocos aspirantes, la S puede ser empinada o suave, centrada en 3 o en 7 horas. Cada nuevo aspirante descarta curvas incompatibles con su resultado.

A diferencia de la regresión lineal, aquí la posterior no tiene forma cerrada. La aproximación de Laplace la reemplaza por una normal centrada en la moda (el MAP) con la curvatura de la log-posterior en ese punto. Para predecir, no basta con la curva del MAP: se promedian todas las curvas, lo que suaviza la predicción en las zonas con poca información.

## Definición

:::definicion[Regresión logística bayesiana]
Con respuestas $y_i \in \{0, 1\}$, predictor $x_i$ y $\eta_i = w_0 + w_1 x_i$,
$$
P(y_i = 1 \mid x_i, \mathbf{w}) = \sigma(\eta_i), \qquad \mathbf{w} \sim \mathcal{N}(\mathbf{0}, s_0^2\mathbf{I}),
$$
y la posterior es $p(\mathbf{w} \mid \mathbf{y}) \propto \prod_i \sigma(\eta_i)^{y_i}(1 - \sigma(\eta_i))^{1 - y_i}\,\mathcal{N}(\mathbf{w}; \mathbf{0}, s_0^2\mathbf{I})$.
:::

donde $\sigma(z) = 1/(1 + e^{-z})$ es la función logística; $\mathbf{w} = (w_0, w_1)$ son la ordenada y la pendiente en la escala de los log-momios; $s_0$ es la desviación del prior.

**Aproximación de Laplace.** Se toma $\mathbf{w} \mid \mathbf{y} \approx \mathcal{N}(\hat{\mathbf{w}}, \mathbf{H}^{-1})$, con $\hat{\mathbf{w}}$ el MAP y $\mathbf{H} = \sum_i \sigma(\hat{\eta}_i)(1 - \sigma(\hat{\eta}_i))\boldsymbol{\phi}_i\boldsymbol{\phi}_i^\top + \mathbf{I}/s_0^2$ la matriz hessiana de menos la log-posterior, donde $\boldsymbol{\phi}_i = (1, x_i)^\top$.

**Predicción.** $P(y_* = 1 \mid x_*, \mathbf{y}) = \int \sigma(\boldsymbol{\phi}_*^\top\mathbf{w})\,p(\mathbf{w} \mid \mathbf{y})\,d\mathbf{w} \approx \sigma\!\left(\mu_* / \sqrt{1 + \pi v_*/8}\right)$, con $\mu_* = \boldsymbol{\phi}_*^\top\hat{\mathbf{w}}$ y $v_* = \boldsymbol{\phi}_*^\top\mathbf{H}^{-1}\boldsymbol{\phi}_*$.

## Cómo usar la visualización

Los aspirantes llegan uno a uno. A la izquierda: resultados (1 aprobó, 0 no; el último en ámbar), la probabilidad predictiva (naranja) y 12 curvas extraídas de la aproximación de Laplace (azules). A la derecha: la posterior de ordenada y pendiente como elipses; cada punto azul es una curva de la izquierda.

Experimentos sugeridos:

1. Con los primeros 3 aspirantes, observa que las curvas azules van desde casi planas hasta muy empinadas.
2. Avanza y observa que la elipse se alarga en diagonal: ordenada y pendiente están muy correlacionadas.
3. Al final, lee la probabilidad de aprobar con 5 horas: 0.439.

## Ejemplo

Veinte aspirantes; prior $\mathcal{N}(0, 5^2)$ para ordenada y pendiente.

1. MAP: $\hat{w}_0 = -2.99$ y $\hat{w}_1 = 0.55$ log-momios por hora.
2. Desviaciones de Laplace: $1.37$ para la ordenada y $0.24$ para la pendiente.
3. Horas para tener 50 % de probabilidad: $-\hat{w}_0/\hat{w}_1 = 5.47$.
4. Probabilidad predictiva con 5 horas: $0.439$.
5. Cada hora adicional multiplica los momios de aprobar por $e^{0.55} = 1.73$ según el MAP.

:::figura[Veinte aspirantes: curvas logísticas compatibles y posterior de los coeficientes]{componente="BayesRegressionLab"}
```yaml
modo: logistica
datos: [[1, 1], [8, 1], [3, 0], [6, 0], [2, 0], [9, 1], [5, 0], [4, 0], [7, 0], [0.5, 0], [6.5, 1], [3.5, 0], [5.5, 1], [2.5, 0], [8.5, 1], [4.5, 0], [7.5, 1], [1.5, 0], [9.5, 1], [5, 1]]
escalaPrior: 5
ejeX: horas de práctica
ejeY: aprobó el examen de manejo (1 = sí)
```
:::

## Propiedades

- **Sin forma cerrada.** El prior normal no es conjugado para la verosimilitud de Bernoulli; se usa Laplace, variacional o MCMC.
- **Separación perfecta.** Si un umbral separa todos los 0 de los 1, el estimador de máxima verosimilitud no existe; con prior normal el MAP es finito.
- **Predicción moderada.** Promediar sobre los coeficientes acerca la predicción a 0.5 donde la incertidumbre es grande.
- **Regularización.** El MAP coincide con la regresión logística con penalización $\lVert\mathbf{w}\rVert^2/(2s_0^2)$.
- **Calidad de Laplace.** Con pocos datos la posterior real es asimétrica y la aproximación normal puede subestimar sus colas.

:::figura[Separación perfecta con 6 aspirantes: el prior mantiene finitos los coeficientes]{componente="BayesRegressionLab"}
```yaml
modo: logistica
datos: [[1, 0], [2, 0], [3, 0], [7, 1], [8, 1], [9, 1]]
escalaPrior: 2.5
ejeX: horas de práctica
ejeY: aprobó el examen de manejo (1 = sí)
```
:::

## Errores comunes

- **Predecir con la curva del MAP.** Ignora la incertidumbre de los coeficientes y exagera la confianza lejos de los datos.
- **Usar un prior muy ancho en los log-momios.** Una desviación de 100 en una pendiente implica probabilidades casi siempre 0 o 1; ver la predictiva previa.
- **Interpretar la pendiente en la escala de probabilidad.** $w_1$ está en log-momios; el cambio en probabilidad por hora depende del punto de partida.

## Conexiones

Es el análogo binario de la [[regresion-lineal-bayesiana]] y usa la función de la [[distribucion-logistica]]. Su moda es un [[estimador-maximo-a-posteriori]] regularizado y su prior suele ser uno de los [[priors-debilmente-informativos]].

## Formulario

:::formula[Modelo]
$$
P(y = 1 \mid x, \mathbf{w}) = \sigma(w_0 + w_1 x) = \frac{1}{1 + e^{-(w_0 + w_1 x)}}
$$
- $w_0$: ordenada; $w_1$: pendiente, en log-momios.
- $\sigma$: función logística.
:::

:::formula[Aproximación de Laplace]
$$
\mathbf{w} \mid \mathbf{y} \approx \mathcal{N}(\hat{\mathbf{w}}, \mathbf{H}^{-1}), \qquad \mathbf{H} = \sum_i \hat{p}_i(1 - \hat{p}_i)\,\boldsymbol{\phi}_i\boldsymbol{\phi}_i^\top + \frac{\mathbf{I}}{s_0^2}
$$
- $\hat{\mathbf{w}}$: MAP; $\hat{p}_i = \sigma(\boldsymbol{\phi}_i^\top\hat{\mathbf{w}})$.
- $\boldsymbol{\phi}_i = (1, x_i)^\top$; $s_0$: desviación del prior.
:::

:::formula[Probabilidad predictiva aproximada]
$$
P(y_* = 1 \mid x_*, \mathbf{y}) \approx \sigma\!\left(\frac{\mu_*}{\sqrt{1 + \pi v_*/8}}\right)
$$
- $\mu_* = \boldsymbol{\phi}_*^\top\hat{\mathbf{w}}$: predictor lineal en el MAP.
- $v_* = \boldsymbol{\phi}_*^\top\mathbf{H}^{-1}\boldsymbol{\phi}_*$: su varianza aproximada.
:::

:::formula[Razón de momios por unidad de x]
$$
\frac{\text{momios}(x + 1)}{\text{momios}(x)} = e^{w_1}
$$
- $\text{momios}(x) = P(y = 1 \mid x)/P(y = 0 \mid x)$.
:::

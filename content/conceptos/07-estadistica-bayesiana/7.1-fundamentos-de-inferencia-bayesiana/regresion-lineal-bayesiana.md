---
id: regresion-lineal-bayesiana
titulo: Regresión lineal bayesiana
titulo_en: Bayesian linear regression
alias:
  - regresión bayesiana
  - regresión con prior normal
modulo: 7
submodulo: '7.1'
orden: 34
nivel: intermedio
prerrequisitos:
  - modelo-normal-normal
  - estimadores-de-minimos-cuadrados
relaciones:
  - tipo: relacionado
    id: distribucion-predictiva-posterior
  - tipo: relacionado
    id: estimador-maximo-a-posteriori
etiquetas:
  - regresión
  - prior normal
  - bandas de predicción
  - incertidumbre de coeficientes
resumen: >
  Regresión lineal en la que los coeficientes tienen un prior y una posterior. Con ruido normal de varianza
  conocida y prior normal, la posterior es normal y la predicción suma la incertidumbre de la recta y el ruido.
formula: '\mathbf{w} \mid \mathbf{y} \sim \mathcal{N}(\mathbf{m}_n, \mathbf{S}_n),\quad \mathbf{S}_n^{-1} = \frac{\mathbf{X}^\top\mathbf{X}}{\sigma^2} + \frac{\mathbf{I}}{s_0^2},\quad \mathbf{m}_n = \mathbf{S}_n\frac{\mathbf{X}^\top\mathbf{y}}{\sigma^2}'
visualizacion:
  componente: BayesRegressionLab
  parametros:
    modo: lineal
    datos: [[-5, 7.9], [3, 23.6], [-2, 25.3], [6, 30.7], [0, 23.5], [-4, 14.7], [4, 23.6], [1, 17.9], [-1, 20.1], [7, 26.6], [-3, 12.3], [2, 25.2]]
    escalaPrior: 30
    sigma: 3
    ejeX: temperatura respecto a 25 °C
    ejeY: helados vendidos (cientos)
    contexto: Ventas diarias de una heladería según la temperatura máxima, medida como diferencia respecto a 25 °C; el ruido diario tiene desviación conocida de 3 cientos.
referencias:
  - clave: bishop
    capitulo: '3.3'
  - clave: gelman-bda
    capitulo: '14.2'
  - clave: murphy
publicado: true
---

## Intuición

Una heladería quiere saber cuánto aumentan sus ventas por cada grado de temperatura. Con mínimos cuadrados obtendría una sola recta. El enfoque bayesiano, en cambio, mantiene una distribución sobre todas las rectas compatibles con los datos.

Antes de ver datos, el prior admite casi cualquier recta. Con el primer día observado, solo sobreviven las rectas que pasan cerca de ese punto; con el segundo, las que pasan cerca de ambos, y así sucesivamente. La nube de rectas se va estrechando como un abanico que se cierra. Donde hay muchos datos el abanico es angosto; en los extremos, donde hay pocos, se abre.

La predicción de las ventas de mañana combina dos incertidumbres: no se sabe con exactitud cuál es la recta, y aunque se supiera, cada día tiene su propio ruido. Por eso la banda de predicción es mucho más ancha que la banda de la recta.

## Definición

:::definicion[Regresión lineal bayesiana con varianza conocida]
Para $y_i = w_0 + w_1 x_i + \varepsilon_i$ con $\varepsilon_i \sim \mathcal{N}(0, \sigma^2)$ independientes y prior $\mathbf{w} = (w_0, w_1)^\top \sim \mathcal{N}(\mathbf{0}, s_0^2\mathbf{I})$,
$$
\mathbf{w} \mid \mathbf{y} \sim \mathcal{N}(\mathbf{m}_n, \mathbf{S}_n), \qquad \mathbf{S}_n^{-1} = \frac{\mathbf{X}^\top\mathbf{X}}{\sigma^2} + \frac{\mathbf{I}}{s_0^2}, \qquad \mathbf{m}_n = \mathbf{S}_n\,\frac{\mathbf{X}^\top\mathbf{y}}{\sigma^2}.
$$
:::

donde $w_0$ es la ordenada al origen y $w_1$ la pendiente; $\mathbf{X}$ es la matriz con filas $(1, x_i)$; $\mathbf{y}$ el vector de respuestas; $\sigma^2$ la varianza del ruido; $s_0^2$ la varianza del prior; $\mathbf{I}$ la matriz identidad; $\mathbf{m}_n$ y $\mathbf{S}_n$ la media y la covarianza posteriores.

La predictiva en un punto nuevo $x_*$, con $\boldsymbol{\phi}_* = (1, x_*)^\top$, es
$$
y_* \mid \mathbf{y} \sim \mathcal{N}\big(\boldsymbol{\phi}_*^\top \mathbf{m}_n,\ \sigma^2 + \boldsymbol{\phi}_*^\top \mathbf{S}_n \boldsymbol{\phi}_*\big).
$$

## Cómo usar la visualización

Los días llegan uno a uno. A la izquierda: los datos (el último en ámbar), la recta media (naranja), 12 rectas extraídas de la posterior (azules), la banda creíble al 95 % de la recta (sombreada) y la banda predictiva al 95 % (gris discontinua). A la derecha: la posterior de $(w_0, w_1)$ como elipses de una y dos desviaciones; cada punto azul es una de las rectas de la izquierda.

Experimentos sugeridos:

1. Con un solo dato, observa que las rectas giran alrededor de ese punto: la pendiente sigue indeterminada.
2. Avanza y observa que las elipses se encogen; con 12 días la pendiente queda en $1.40 \pm 0.23$.
3. Al final, compara en $x = 1$ la desviación de la recta, 0.87, con la de la predicción, 3.12.

## Ejemplo

Doce días; $\sigma = 3$ y prior $\mathcal{N}(0, 30^2)$ para cada coeficiente.

1. Posterior: $w_0 = 20.00 \pm 0.88$ y $w_1 = 1.40 \pm 0.23$ cientos de helados por grado, con correlación $-0.18$.
2. Con tres días, la pendiente era $1.72 \pm 0.52$.
3. Predicción para un día a 26 °C ($x = 1$): media $21.40$ cientos; desviación de la recta $0.87$ y desviación predictiva $\sqrt{9 + 0.87^2} = 3.12$.
4. Intervalo predictivo al 95 %: $21.40 \pm 1.96 \cdot 3.12 = [15.3,\ 27.5]$ cientos.

:::figura[Doce días de ventas: abanico de rectas posteriores y bandas]{componente="BayesRegressionLab"}
```yaml
modo: lineal
datos: [[-5, 7.9], [3, 23.6], [-2, 25.3], [6, 30.7], [0, 23.5], [-4, 14.7], [4, 23.6], [1, 17.9], [-1, 20.1], [7, 26.6], [-3, 12.3], [2, 25.2]]
escalaPrior: 30
sigma: 3
ejeX: temperatura respecto a 25 °C
ejeY: helados vendidos (cientos)
```
:::

## Propiedades

- **Ridge como MAP.** La media posterior coincide con el estimador ridge de penalización $\sigma^2/s_0^2$; con $s_0 \to \infty$ coincide con mínimos cuadrados.
- **Precisiones que se suman.** $\mathbf{S}_n^{-1}$ es la precisión del prior más la de los datos, como en el modelo normal-normal.
- **Actualización secuencial.** La posterior con $n$ datos es el prior para el dato $n + 1$.
- **Bandas con forma de reloj de arena.** La varianza de la recta, $\boldsymbol{\phi}_*^\top \mathbf{S}_n \boldsymbol{\phi}_*$, es mínima cerca del centro de los datos y crece hacia los extremos.
- **Varianza desconocida.** Con prior normal con gamma inversa sobre $(\mathbf{w}, \sigma^2)$ la posterior sigue siendo conjugada y las predicciones son $t$ de Student.

:::figura[Prior estrecho N(0, 1²): la ordenada se contrae de 20.0 a 11.3 y la pendiente compensa subiendo a 1.72]{componente="BayesRegressionLab"}
```yaml
modo: lineal
datos: [[-5, 7.9], [3, 23.6], [-2, 25.3], [6, 30.7], [0, 23.5], [-4, 14.7], [4, 23.6], [1, 17.9], [-1, 20.1], [7, 26.6], [-3, 12.3], [2, 25.2]]
escalaPrior: 1
sigma: 3
ejeX: temperatura respecto a 25 °C
ejeY: helados vendidos (cientos)
```
:::

## Errores comunes

- **Usar la banda de la recta como intervalo de predicción.** Para un día nuevo hay que sumar $\sigma^2$; la banda creíble solo describe la recta media.
- **Poner priors "vagos" en coeficientes de predictores sin estandarizar.** El significado de $s_0$ depende de las unidades de $x$.
- **Interpretar la pendiente sin mirar la correlación posterior.** Con $x$ lejos de 0, ordenada y pendiente están muy correlacionadas; centrar $x$ la reduce.

## Conexiones

Generaliza el [[modelo-normal-normal]] a varios coeficientes y da una versión bayesiana de los [[estimadores-de-minimos-cuadrados]] de la [[recta-de-regresion]]. Su media posterior es un [[estimador-maximo-a-posteriori]] con penalización ridge, y sus predicciones son un caso de la [[distribucion-predictiva-posterior]]. El análogo para respuestas binarias es la [[regresion-logistica-bayesiana]].

## Formulario

:::formula[Posterior de los coeficientes]
$$
\mathbf{S}_n^{-1} = \frac{\mathbf{X}^\top\mathbf{X}}{\sigma^2} + \frac{\mathbf{I}}{s_0^2}, \qquad \mathbf{m}_n = \mathbf{S}_n\,\frac{\mathbf{X}^\top\mathbf{y}}{\sigma^2}
$$
- $\mathbf{X}$: matriz de diseño con filas $(1, x_i)$; $\mathbf{y}$: respuestas.
- $\sigma^2$: varianza del ruido; $s_0^2$: varianza del prior.
- $\mathbf{m}_n$, $\mathbf{S}_n$: media y covarianza posteriores.
:::

:::formula[Predictiva en un punto nuevo]
$$
y_* \mid \mathbf{y} \sim \mathcal{N}\big(\boldsymbol{\phi}_*^\top\mathbf{m}_n,\ \sigma^2 + \boldsymbol{\phi}_*^\top\mathbf{S}_n\boldsymbol{\phi}_*\big)
$$
- $\boldsymbol{\phi}_* = (1, x_*)^\top$: vector del punto nuevo.
- $\sigma^2$: ruido; $\boldsymbol{\phi}_*^\top\mathbf{S}_n\boldsymbol{\phi}_*$: incertidumbre de la recta.
:::

:::formula[Equivalencia con ridge]
$$
\mathbf{m}_n = \big(\mathbf{X}^\top\mathbf{X} + \lambda\mathbf{I}\big)^{-1}\mathbf{X}^\top\mathbf{y}, \qquad \lambda = \frac{\sigma^2}{s_0^2}
$$
- $\lambda$: parámetro de penalización equivalente.
:::

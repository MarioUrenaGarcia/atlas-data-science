---
id: paradoja-de-stein
titulo: Paradoja de Stein
titulo_en: Stein's paradox
alias:
  - fenómeno de Stein
  - inadmisibilidad de la media muestral
modulo: 6
submodulo: '6.2'
orden: 35
nivel: avanzado
prerrequisitos:
  - estimadores-de-contraccion
etiquetas:
  - inferencia
  - admisibilidad
  - contracción
  - riesgo
resumen: >
  Al estimar a la vez tres o más medias normales con pérdida cuadrática total, usar cada observación como
  estimación de su media no es óptimo: existe un estimador con menor riesgo para todos los valores posibles.
formula: 'p \ge 3:\quad R\big(\boldsymbol{\theta}, \hat{\boldsymbol{\theta}}^{\text{JS}}\big) < R(\boldsymbol{\theta}, \mathbf{X}) = p\quad \text{para todo } \boldsymbol{\theta}'
visualizacion:
  componente: ShrinkageLab
  parametros:
    modo: riesgo
    p: 5
referencias:
  - clave: wasserman
  - clave: casella-berger
    capitulo: '7'
  - clave: hastie-esl
publicado: true
---

## Intuición

Se quieren estimar tres cantidades que no tienen nada que ver entre sí: el promedio de bateo de un jugador, la proporción de autos importados en una ciudad y la lluvia media de una región, cada una con una medición ruidosa. Lo natural es usar cada medición para su propia cantidad. Stein demostró en 1956 que, si el criterio es el error cuadrático total de las tres estimaciones, eso no es lo mejor: acercar las tres mediciones hacia un punto común reduce el error esperado total, sin importar cuáles sean los valores verdaderos.

La sorpresa está en que las cantidades no se relacionan, y aun así la información de unas ayuda a las otras. La explicación es geométrica: el vector de observaciones tiende a ser más largo que el vector verdadero, porque el ruido en $p$ direcciones suma longitud. Encogerlo un poco compensa ese exceso. La mejora es para el error total, no para cada componente por separado.

## Definición

:::teorema[Paradoja de Stein]
Sea $\mathbf{X} \sim \mathcal{N}_p(\boldsymbol{\theta}, \mathbf{I})$ con pérdida $L(\boldsymbol{\theta}, \mathbf{d}) = \|\mathbf{d} - \boldsymbol{\theta}\|^2$ y riesgo $R(\boldsymbol{\theta}, \mathbf{d}) = \mathbb{E}_{\boldsymbol{\theta}}\|\mathbf{d}(\mathbf{X}) - \boldsymbol{\theta}\|^2$. El estimador $\mathbf{X}$ tiene riesgo constante $p$. Si $p \ge 3$, el estimador de James-Stein
$$
\hat{\boldsymbol{\theta}}^{\text{JS}} = \Big(1 - \frac{p - 2}{\|\mathbf{X}\|^2}\Big)\mathbf{X}
$$
cumple $R(\boldsymbol{\theta}, \hat{\boldsymbol{\theta}}^{\text{JS}}) < p$ para todo $\boldsymbol{\theta}$: $\mathbf{X}$ es **inadmisible**. Para $p = 1$ y $p = 2$, $\mathbf{X}$ es admisible.
:::

El riesgo de James-Stein es $R = p - (p - 2)^2\,\mathbb{E}\big[1/\|\mathbf{X}\|^2\big]$. En $\boldsymbol{\theta} = \mathbf{0}$ vale exactamente 2, para cualquier $p \ge 3$; al crecer $\|\boldsymbol{\theta}\|$ se acerca a $p$ por debajo.

:::nota[Qué significa cada símbolo]
- $\mathbf{X}$: vector de $p$ observaciones; $\boldsymbol{\theta}$: vector de medias verdaderas; $p$: número de medias.
- $\mathcal{N}_p(\boldsymbol{\theta}, \mathbf{I})$: normal de $p$ dimensiones con matriz de covarianza identidad.
- $L$: pérdida cuadrática total; $R$: riesgo, la pérdida esperada; $\mathbf{d}$: un estimador.
- $\|\cdot\|$: norma euclidiana; $\hat{\boldsymbol{\theta}}^{\text{JS}}$: estimador de James-Stein.
:::

## Cómo usar la visualización

El eje horizontal es la distancia $\|\boldsymbol{\theta}\|$ de las medias verdaderas al origen, hacia donde se contrae. La recta horizontal es el riesgo de $\mathbf{X}$, igual a $p$. Las curvas son el riesgo exacto de James-Stein, calculado con su fórmula, y el riesgo simulado de su versión de parte positiva, que se van dibujando de izquierda a derecha.

Experimentos sugeridos:

1. Con $p = 5$, la curva de James-Stein, calculada con su fórmula exacta, empieza en 2 en el origen y siempre queda bajo la recta 5; la de parte positiva, simulada, empieza aún más abajo.
2. Subir $p$ a 20: la ganancia relativa cerca del origen es enorme (2 frente a 20).
3. Bajar $p$ a 3: la curva exacta sigue bajo la recta 3, pero lejos del origen la ganancia es de apenas unas centésimas.

## Ejemplo

Tres mediciones estandarizadas con varianza 1: $\mathbf{X} = (2,\ -1,\ 1.5)$.

1. $\|\mathbf{X}\|^2 = 4 + 1 + 2.25 = 7.25$.
2. Factor: $1 - (3 - 2)/7.25 = 0.862$.
3. Estimación: $\hat{\boldsymbol{\theta}}^{\text{JS}} = (1.724,\ -0.862,\ 1.293)$.
4. Riesgos: el de $\mathbf{X}$ es 3 para cualquier $\boldsymbol{\theta}$; el de James-Stein es menor que 3 para todo $\boldsymbol{\theta}$, e igual a 2 si $\boldsymbol{\theta} = \mathbf{0}$.
5. Para una realización concreta, James-Stein puede quedar más lejos de la verdad; la garantía es sobre el promedio.

:::figura[Tres medias con dispersión 1: las observaciones y su contracción hacia cero, repetidas muchas veces.]{componente="ShrinkageLab"}
```yaml
modo: james-stein
p: 3
dispersion: 1
```
:::

## Propiedades

- **Dominancia uniforme** para $p \ge 3$, no solo cerca del objetivo.
- **El objetivo puede ser cualquier punto fijo** elegido antes de ver los datos; la ganancia es mayor cerca de él.
- **La parte positiva**, que impide que el factor sea negativo, domina a su vez a James-Stein.
- **Interpretación bayesiana empírica:** el factor $1 - (p - 2)/\|\mathbf{X}\|^2$ estima $\tau^2/(\tau^2 + \sigma^2)$, la parte de la variación de las observaciones que se debe a la señal.

:::figura[Veinte medias: en el origen el riesgo exacto de James-Stein es 2 frente a 20 de las observaciones, y el de su parte positiva es todavía menor.]{componente="ShrinkageLab"}
```yaml
modo: riesgo
p: 20
```
:::

## Errores comunes

- **Creer que mejora cada componente.** Reduce el error total; una media concreta puede estimarse peor.
- **Pensar que necesita que las cantidades estén relacionadas.** La dominancia vale para cualquier vector $\boldsymbol{\theta}$; la relación solo hace la ganancia mayor.
- **Aplicarlo con $p = 1$ o $p = 2$.** Ahí no hay mejora uniforme posible.

:::figura[Medias verdaderas alrededor de 6 contraídas hacia cero: la ganancia en error total es pequeña porque el objetivo está lejos.]{componente="ShrinkageLab"}
```yaml
modo: james-stein
p: 10
dispersion: 1
centro: 6
objetivo: cero
```
:::

## Conexiones

La paradoja muestra que los [[estimadores-de-contraccion]] pueden dominar al estimador natural en [[error-cuadratico-medio]] total. Su estimador explícito es el [[estimador-de-james-stein]]. Contrasta con la optimalidad de los [[estimadores-insesgados-de-varianza-minima]], que solo compiten entre insesgados.

## Formulario

:::formula[Riesgo de las observaciones]
$$
R(\boldsymbol{\theta}, \mathbf{X}) = \mathbb{E}\|\mathbf{X} - \boldsymbol{\theta}\|^2 = p
$$

- $\mathbf{X}$: vector de observaciones; $\boldsymbol{\theta}$: vector de medias verdaderas; $p$: número de medias, cada una con varianza 1.
:::

:::formula[Riesgo de James-Stein]
$$
R\big(\boldsymbol{\theta}, \hat{\boldsymbol{\theta}}^{\text{JS}}\big) = p - (p - 2)^2\,\mathbb{E}\Big[\frac{1}{\|\mathbf{X}\|^2}\Big]
$$

- $\hat{\boldsymbol{\theta}}^{\text{JS}}$: estimador de James-Stein; $\boldsymbol{\theta}$: vector de medias verdaderas; $\mathbf{X}$: observaciones; $\|\mathbf{X}\|^2$: suma de sus cuadrados; $p$: número de medias. El riesgo es menor que $p$ para todo $\boldsymbol{\theta}$ cuando $p \ge 3$.
:::

:::formula[Estimador de James-Stein]
$$
\hat{\boldsymbol{\theta}}^{\text{JS}} = \Big(1 - \frac{p - 2}{\|\mathbf{X}\|^2}\Big)\mathbf{X}
$$

- $\mathbf{X}$: vector de observaciones, cada una con varianza 1; $p$: número de medias; $\|\mathbf{X}\|^2$: suma de cuadrados de las observaciones.
:::

:::formula[Factor bayesiano]
$$
\mathbb{E}\Big[1 - \frac{p - 2}{\|\mathbf{X}\|^2}\Big] = \frac{\tau^2}{\tau^2 + \sigma^2}
$$

- Válido cuando cada $\theta_i \sim \mathcal{N}(0, \tau^2)$ y cada $X_i \mid \theta_i \sim \mathcal{N}(\theta_i, \sigma^2)$ con $\sigma^2 = 1$; $\tau^2$: varianza de las medias verdaderas; $\sigma^2$: varianza del ruido; $p$: número de medias; $\mathbf{X}$: observaciones.
:::

:::formula[Riesgo en el origen]
$$
R\big(\mathbf{0}, \hat{\boldsymbol{\theta}}^{\text{JS}}\big) = 2
$$

- $R$: riesgo, el error cuadrático total esperado; $\hat{\boldsymbol{\theta}}^{\text{JS}}$: estimador de James-Stein; $\mathbf{0}$: vector de medias nulas; $\chi^2_p$: ji cuadrada con $p$ grados de libertad, la distribución de $\|\mathbf{X}\|^2$ cuando $\boldsymbol{\theta} = \mathbf{0}$; su inverso tiene media $1/(p - 2)$.
:::

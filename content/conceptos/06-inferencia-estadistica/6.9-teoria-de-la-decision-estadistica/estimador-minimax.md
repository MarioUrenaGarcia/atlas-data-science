---
id: estimador-minimax
titulo: Estimador minimax
titulo_en: Minimax estimator
alias:
  - regla minimax
  - criterio del peor caso
modulo: 6
submodulo: '6.9'
orden: 3
nivel: avanzado
prerrequisitos:
  - funcion-de-riesgo
etiquetas:
  - teoría de la decisión
  - minimax
  - peor caso
resumen: >
  Elige la regla cuyo riesgo máximo sobre todos los valores del parámetro es el menor posible. Para
  una proporción binomial con pérdida cuadrática es (X + √n/2)/(n + √n), de riesgo constante.
formula: '\delta^{*} = \arg\min_{\delta} \sup_{\theta} R(\theta, \delta)'
visualizacion:
  componente: DecisionRiskViz
  parametros:
    modo: riesgo
    n: 10
    perdida: cuadratica
    destacar: minimax
referencias:
  - clave: casella-berger
  - clave: wasserman
publicado: true
---

## Intuición

Si las curvas de riesgo de dos estimadores se cruzan, el mejor depende del valor verdadero, que no se conoce. Un criterio prudente es fijarse en lo peor que le puede pasar a cada uno: el punto más alto de su curva. El estimador minimax es el que tiene ese peor caso más bajo. Es la elección de quien no quiere sorpresas desagradables, sin importar dónde esté la proporción verdadera.

Para estimar una proporción de clientes con 10 encuestados, la proporción observada tiene su peor caso en $\theta = 1/2$, donde su varianza es máxima. Se puede bajar ese pico encogiendo un poco la estimación hacia 1/2: se gana en el centro y se pierde en los extremos. El equilibrio se alcanza con un estimador cuyo riesgo es igual para todo $\theta$, una curva plana, y ese es el minimax.

## Definición

:::definicion[Regla minimax]
Una regla $\delta^{*}$ es **minimax** si
$$
\sup_{\theta \in \Theta} R(\theta, \delta^{*}) = \inf_{\delta} \sup_{\theta \in \Theta} R(\theta, \delta).
$$
:::

:::teorema[Riesgo constante y Bayes implica minimax]
Si $\delta_\pi$ es la regla de Bayes para alguna previa $\pi$ y su riesgo es constante en $\theta$, entonces $\delta_\pi$ es minimax.
:::

:::demostracion
Sea $c$ el riesgo constante de $\delta_\pi$, que también es su riesgo de Bayes. Para cualquier otra regla $\delta$, $\sup_\theta R(\theta, \delta) \ge \int R(\theta, \delta)\,\pi(\theta)\,d\theta \ge \int R(\theta, \delta_\pi)\,\pi(\theta)\,d\theta = c = \sup_\theta R(\theta, \delta_\pi)$, porque un máximo nunca es menor que un promedio y $\delta_\pi$ minimiza el promedio.
:::

Para $X \sim \text{Bin}(n, \theta)$ con pérdida cuadrática, la media posterior con previa $\text{Beta}(\sqrt{n}/2, \sqrt{n}/2)$,
$$
\delta^{*}(X) = \frac{X + \sqrt{n}/2}{n + \sqrt{n}},\qquad R(\theta, \delta^{*}) = \frac{1}{4(\sqrt{n} + 1)^2},
$$
tiene riesgo constante y por lo tanto es minimax.

:::nota[Qué significa cada símbolo]
- $\delta$: regla de decisión; $\delta^{*}$: regla minimax; $\Theta$: espacio de parámetros; $R$: riesgo.
- $\sup$, $\inf$: máximo y mínimo (supremo e ínfimo); $\pi$: previa; $\delta_\pi$: regla de Bayes para $\pi$; $c$: riesgo constante.
- $X$: número de éxitos; $n$: ensayos; $\theta$: probabilidad de éxito.
:::

## Cómo usar la visualización

Se trazan las curvas de riesgo de cuatro reglas para estimar la proporción de clientes que renuevan, y al terminar aparecen líneas horizontales con el riesgo máximo de cada una. La curva más gruesa es la de menor riesgo máximo: la minimax, plana. Las lecturas comparan los riesgos máximos.

Experimentos sugeridos:

1. Comparar el pico de $X/n$ en $\theta = 0.5$ con la línea plana de la minimax.
2. Ver dónde gana $X/n$: cerca de 0 y de 1 su riesgo es menor que el de la minimax.
3. Subir $n$ a 100: la ventaja de la minimax en el peor caso se reduce, porque $1/(4(\sqrt{n}+1)^2)$ y $1/(4n)$ se acercan.

## Ejemplo

Con $n = 16$ y pérdida cuadrática:

1. Proporción observada: riesgo máximo en $\theta = 1/2$, igual a $0.25/16 = 0.0156$.
2. Minimax: $\delta^{*} = (X + 2)/20$, riesgo constante $1/(4 \times 25) = 0.0100$.
3. En $\theta = 0.1$: $X/n$ tiene riesgo $0.09/16 = 0.0056$, menor que el de la minimax.
4. La minimax gana en el peor caso (0.0100 contra 0.0156) a cambio de perder cerca de los extremos.

:::figura[Cien clientes: la curva plana de la minimax queda apenas por debajo del pico de X/n, y la ventaja del criterio del peor caso casi desaparece.]{componente="DecisionRiskViz"}
```yaml
modo: riesgo
n: 100
perdida: cuadratica
destacar: minimax
```
:::

## Propiedades

- **Pesimista:** protege contra el peor $\theta$, aunque sea poco plausible.
- **Riesgo constante como señal:** una regla de Bayes con riesgo constante es minimax; también lo es el límite de reglas de Bayes cuyo riesgo de Bayes converge al riesgo máximo.
- **Puede requerir aleatorización** en problemas con espacios finitos de decisiones.
- **No es única en general** y puede ser inadmisible en algunos problemas; el estimador de James-Stein muestra que la media muestral, minimax en dimensión 3 o más, es inadmisible.
- **Media normal:** con $X_i \sim \mathcal{N}(\mu, \sigma^2)$ y $\sigma$ conocida, $\bar{X}$ es minimax con pérdida cuadrática.

:::figura[Dos clientes: con tan pocos datos la minimax encoge mucho hacia 1/2 y su riesgo plano queda muy por debajo del pico de X/n.]{componente="DecisionRiskViz"}
```yaml
modo: riesgo
n: 2
perdida: cuadratica
destacar: minimax
```
:::

## Errores comunes

- **Pensar que minimax es "el mejor estimador".** Es el mejor según el peor caso; en la mayor parte de los valores de $\theta$ otro puede ser mejor.
- **Confundir minimax con riesgo constante.** El riesgo constante ayuda a encontrarlo, pero un minimax no siempre tiene riesgo constante.
- **Ignorar que el peor caso puede estar en valores irrelevantes.** Si se sabe que $\theta$ es pequeño, el criterio de Bayes con una previa informativa suele ser más útil.

:::figura[Pérdida absoluta con 10 clientes: el estimador minimax para pérdida cuadrática ya no tiene riesgo plano, y el menor riesgo máximo pasa a ser el de Laplace (0.1075 contra 0.1201).]{componente="DecisionRiskViz"}
```yaml
modo: riesgo
n: 10
perdida: absoluta
destacar: minimax
```
:::

## Conexiones

Resume la [[funcion-de-riesgo]] por su máximo. Se encuentra a través del [[estimador-de-bayes-y-riesgo-de-bayes]] con riesgo constante y puede requerir [[reglas-de-decision-aleatorizadas]]. Su relación con la [[admisibilidad]] la ilustra la [[paradoja-de-stein]].

## Formulario

:::formula[Regla minimax]
$$
\delta^{*} = \arg\min_{\delta} \sup_{\theta} R(\theta, \delta)
$$

- $\delta^{*}$: regla minimax; $R(\theta, \delta)$: riesgo; $\sup_\theta$: peor caso sobre el parámetro.
:::

:::formula[Minimax para una proporción binomial]
$$
\delta^{*}(X) = \frac{X + \sqrt{n}/2}{n + \sqrt{n}},\qquad R(\theta, \delta^{*}) = \frac{1}{4(\sqrt{n} + 1)^2}
$$

- $X$: éxitos en $n$ ensayos; el riesgo no depende de $\theta$.
:::

:::formula[Riesgo máximo de la proporción observada]
$$
\sup_\theta R\Big(\theta, \frac{X}{n}\Big) = \frac{1}{4n}
$$

- Se alcanza en $\theta = 1/2$, donde la varianza $\theta(1 - \theta)/n$ es máxima.
:::

:::formula[Cota que sustenta el teorema]
$$
\sup_\theta R(\theta, \delta) \ge \int R(\theta, \delta)\,\pi(\theta)\,d\theta
$$

- El máximo de una función es mayor o igual que cualquier promedio ponderado de ella; $\pi$: previa.
:::

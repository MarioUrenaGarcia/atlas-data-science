---
id: funcion-de-riesgo
titulo: Función de riesgo
titulo_en: Risk function
alias:
  - riesgo frecuentista
  - pérdida esperada de un estimador
modulo: 6
submodulo: '6.9'
orden: 2
nivel: avanzado
prerrequisitos:
  - funcion-de-perdida
etiquetas:
  - teoría de la decisión
  - riesgo
  - comparación de estimadores
resumen: >
  El riesgo R(θ, δ) es la pérdida promedio de una regla de decisión δ sobre todas las muestras
  posibles cuando el parámetro vale θ. Compara estimadores como curvas sobre el espacio de parámetros.
formula: 'R(\theta, \delta) = \mathbb{E}_\theta\big[L(\theta, \delta(X))\big] = \sum_x L(\theta, \delta(x))\,p(x \mid \theta)'
visualizacion:
  componente: DecisionRiskViz
  parametros:
    modo: riesgo
    n: 10
    perdida: cuadratica
    destacar: ninguno
referencias:
  - clave: casella-berger
  - clave: wasserman
publicado: true
---

## Intuición

Para estimar la proporción de clientes que renuevan se encuesta a 10 y se cuenta cuántos dicen que sí. Una regla de estimación es una receta que convierte ese conteo en un número: la proporción observada, la proporción corregida de Laplace, o incluso "siempre decir 1/2". ¿Cuál es mejor? Con una sola encuesta no se puede saber, porque la suerte influye. Lo que sí se puede calcular es cuánto se equivoca cada receta en promedio, sobre todas las encuestas que podrían salir, si la proporción verdadera fuera, por ejemplo, 0.3.

Ese promedio es el riesgo, y depende del valor verdadero. Cada regla queda descrita por una curva de riesgo sobre todos los valores posibles de $\theta$. "Siempre decir 1/2" tiene riesgo cero si $\theta = 0.5$ y enorme si $\theta = 0.05$; la proporción observada tiene riesgo moderado en todas partes. Las curvas suelen cruzarse, y por eso hacen falta criterios adicionales, como el peor caso o un promedio, para elegir.

## Definición

:::definicion[Función de riesgo]
Sea $X$ con distribución $p(x \mid \theta)$, $\delta$ una regla de decisión (una función de los datos) y $L$ una pérdida. La **función de riesgo** es
$$
R(\theta, \delta) = \mathbb{E}_\theta\big[L(\theta, \delta(X))\big] = \sum_x L(\theta, \delta(x))\,p(x \mid \theta).
$$
Con pérdida cuadrática y $\delta$ un estimador, $R(\theta, \delta) = \operatorname{Var}_\theta(\delta) + \operatorname{sesgo}_\theta(\delta)^2$, el error cuadrático medio. La regla $\delta_1$ **domina** a $\delta_2$ si $R(\theta, \delta_1) \le R(\theta, \delta_2)$ para todo $\theta$, con desigualdad estricta en algún $\theta$.
:::

:::nota[Qué significa cada símbolo]
- $X$: datos; $p(x \mid \theta)$: su probabilidad cuando el parámetro vale $\theta$; $\delta$: regla de decisión; $\delta(x)$: decisión con los datos $x$.
- $L$: pérdida; $R(\theta, \delta)$: riesgo; $\mathbb{E}_\theta$: esperanza sobre los datos con el parámetro $\theta$.
- $\operatorname{Var}_\theta$, $\operatorname{sesgo}_\theta$: varianza y sesgo del estimador cuando el parámetro es $\theta$.
:::

## Cómo usar la visualización

La línea vertical recorre la proporción verdadera $\theta$ de 0 a 1 y, a su paso, se trazan las curvas de riesgo de cuatro reglas: la proporción observada $X/n$, la de Laplace $(X+1)/(n+2)$, la minimax y la constante 1/2. Los puntos marcan el riesgo de cada regla en el $\theta$ actual. Las lecturas incluyen el riesgo máximo y el promedio con previa uniforme.

Experimentos sugeridos:

1. Observar que ninguna curva está siempre por debajo de las demás.
2. Subir $n$ a 50: todas las curvas bajan, salvo la de la regla constante, que no usa los datos.
3. Cambiar a pérdida absoluta: las formas cambian, pero los cruces persisten.

## Ejemplo

Con $n = 10$ y pérdida cuadrática:

1. Proporción observada: $R(\theta, X/n) = \theta(1 - \theta)/10$. En $\theta = 0.3$: $0.21/10 = 0.021$.
2. Laplace: $\delta = (X + 1)/12$, con sesgo $(1 - 2\theta)/12$ y varianza $10\theta(1 - \theta)/144$. En $\theta = 0.3$: $(2.1 + 0.16)/144 = 0.0157$.
3. Constante 1/2: $R = (0.5 - 0.3)^2 = 0.04$.
4. En $\theta = 0.5$ los riesgos son 0.025, 0.0174 y 0. En $\theta = 0.05$: 0.00475, 0.0089 y 0.2025. Ninguna regla gana en todos los casos.

:::figura[Cincuenta clientes encuestados: las curvas de las reglas que usan los datos bajan y se acercan entre sí, mientras la constante 1/2 sigue igual.]{componente="DecisionRiskViz"}
```yaml
modo: riesgo
n: 50
perdida: cuadratica
destacar: ninguno
```
:::

## Propiedades

- **Depende de $\theta$:** comparar reglas requiere comparar funciones, no números.
- **Error cuadrático medio:** con pérdida cuadrática el riesgo se descompone en varianza más sesgo al cuadrado.
- **Dominancia:** si una regla domina a otra, la segunda es inadmisible y no conviene usarla.
- **Criterios de resumen:** el riesgo máximo (minimax) y el riesgo promedio con una previa (Bayes) reducen la curva a un número.
- **Promedio sobre datos, no sobre $\theta$:** el riesgo es una propiedad frecuentista de la regla, calculada antes de ver los datos.

:::figura[Pérdida absoluta con 10 clientes: las curvas tienen otra forma, pero siguen cruzándose y ninguna regla domina a las demás.]{componente="DecisionRiskViz"}
```yaml
modo: riesgo
n: 10
perdida: absoluta
destacar: ninguno
```
:::

## Errores comunes

- **Comparar estimadores con un solo valor de $\theta$.** El que gana en un punto puede perder en otro.
- **Confundir riesgo con pérdida observada.** La pérdida de una encuesta concreta es aleatoria; el riesgo es su promedio.
- **Creer que el insesgado siempre tiene menor riesgo.** La regla de Laplace tiene sesgo y menor riesgo que $X/n$ en buena parte del intervalo.

:::figura[Una sola persona encuestada: la proporción observada solo puede valer 0 o 1 y su riesgo, θ(1 - θ), supera al de las reglas que encogen hacia 1/2 en casi todo el intervalo.]{componente="DecisionRiskViz"}
```yaml
modo: riesgo
n: 1
perdida: cuadratica
destacar: ninguno
```
:::

## Conexiones

Promedia la [[funcion-de-perdida]] sobre los datos; con pérdida cuadrática es el [[error-cuadratico-medio]]. Sus resúmenes llevan al [[estimador-minimax]] y al [[estimador-de-bayes-y-riesgo-de-bayes]], y la dominancia define la [[admisibilidad]].

## Formulario

:::formula[Función de riesgo]
$$
R(\theta, \delta) = \mathbb{E}_\theta\big[L(\theta, \delta(X))\big] = \sum_x L(\theta, \delta(x))\,p(x \mid \theta)
$$

- $\theta$: parámetro; $\delta$: regla; $X$: datos; $L$: pérdida; $p(x \mid \theta)$: probabilidad de los datos.
:::

:::formula[Riesgo cuadrático de un estimador]
$$
R(\theta, \delta) = \operatorname{Var}_\theta(\delta) + \big(\mathbb{E}_\theta[\delta] - \theta\big)^2
$$

- $\operatorname{Var}_\theta(\delta)$: varianza del estimador; $\mathbb{E}_\theta[\delta] - \theta$: su sesgo.
:::

:::formula[Riesgo de la proporción observada y de Laplace]
$$
R\Big(\theta, \frac{X}{n}\Big) = \frac{\theta(1-\theta)}{n},\qquad R\Big(\theta, \frac{X+1}{n+2}\Big) = \frac{n\theta(1-\theta) + (1 - 2\theta)^2}{(n+2)^2}
$$

- $X$: número de éxitos en $n$ ensayos; $\theta$: probabilidad de éxito.
:::

:::formula[Dominancia]
$$
R(\theta, \delta_1) \le R(\theta, \delta_2)\ \ \forall \theta,\quad \text{con } < \text{ para algún } \theta
$$

- $\delta_1$ domina a $\delta_2$; $\forall$: para todo.
:::

---
id: intervalo-de-maxima-densidad-posterior
titulo: Intervalo de máxima densidad posterior (HDI)
titulo_en: Highest density interval
alias:
  - HDI
  - HPD
  - región de máxima densidad posterior
modulo: 7
submodulo: '7.1'
orden: 23
nivel: intermedio
prerrequisitos:
  - intervalos-creibles
relaciones:
  - tipo: caso-particular
    id: intervalos-creibles
etiquetas:
  - estimación por intervalo
  - densidad posterior
  - asimetría
  - intervalo más corto
resumen: >
  Región creíble formada por los valores de mayor densidad posterior. Para un nivel dado es la más corta,
  y todo punto dentro es más creíble que cualquier punto fuera.
formula: 'R_{1-\alpha} = \{\theta : p(\theta \mid x) \ge k_\alpha\},\quad P(\theta \in R_{1-\alpha} \mid x) = 1 - \alpha'
visualizacion:
  componente: SummaryLab
  parametros:
    modo: hdi
    familia: gamma
    a: 2
    b: 1.5
    nivel: 0.95
    eje: fallas por año λ
    contexto: Tasa anual de fallas de una bomba de agua; la posterior Gamma(2, 1.5) está muy sesgada a la derecha.
referencias:
  - clave: gelman-bda
  - clave: mcelreath
  - clave: bishop
publicado: true
---

## Intuición

Una empresa de agua quiere un rango creíble para la tasa anual de fallas de una bomba. La posterior es muy asimétrica: los valores más creíbles están cerca de 0.7 fallas por año, pero hay una cola larga a la derecha. El intervalo de colas iguales deja fuera el 2.5 % más bajo, que incluye valores cercanos a cero con densidad alta, y a cambio se extiende mucho por la cola.

El intervalo de máxima densidad hace lo contrario: imagina que la curva es un terreno inundado y el nivel del agua baja poco a poco. Lo que va quedando por encima del agua son los valores más creíbles. Se detiene cuando esa zona encierra el 95 % de la probabilidad. El resultado es el intervalo más corto posible con ese nivel, y sus dos extremos tienen la misma altura.

En posteriores simétricas los dos intervalos coinciden. En sesgadas, el de máxima densidad se corre hacia la moda.

## Definición

:::definicion[Región de máxima densidad posterior]
La región de máxima densidad posterior de nivel $1 - \alpha$ es
$$
R_{1-\alpha} = \{\theta : p(\theta \mid x) \ge k_\alpha\},
$$
con $k_\alpha$ el mayor valor tal que $P(\theta \in R_{1-\alpha} \mid x) \ge 1 - \alpha$. Si la posterior es unimodal, $R_{1-\alpha}$ es un intervalo $[\ell, u]$ con $p(\ell \mid x) = p(u \mid x) = k_\alpha$.
:::

donde $\theta$ es el parámetro; $p(\theta \mid x)$ es la densidad posterior; $k_\alpha$ es el umbral de densidad (la altura del agua); $1 - \alpha$ es el nivel; $\ell$ y $u$ son los extremos.

Para una posterior unimodal, el HDI es el intervalo $[F^{-1}(q),\ F^{-1}(q + 1 - \alpha)]$ de menor longitud entre todos los $q \in [0, \alpha]$, donde $F^{-1}$ es la función cuantil posterior.

## Cómo usar la visualización

La línea ámbar es el umbral de densidad, que baja desde el pico; la zona azul es todo lo que queda por encima y la lectura "Probabilidad encerrada" mide su área. Al llegar al nivel elegido aparece, en la base, el intervalo de colas iguales para comparar. El control cambia el nivel.

Experimentos sugeridos:

1. Reproduce la animación y observa que la zona azul crece hacia ambos lados, pero más hacia la cola.
2. Al final compara los anchos: 3.149 para el HDI y 3.553 para el de colas iguales.
3. Cambia el nivel a 0.5 y observa que el HDI, de 0.290 a 1.279, rodea la moda.

## Ejemplo

Posterior $\lambda \mid x \sim \operatorname{Gamma}(2, 1.5)$, con moda $1/1.5 = 0.667$ y media $1.333$ fallas por año.

1. Colas iguales al 95 %: $[0.161,\ 3.714]$, ancho $3.553$.
2. HDI al 95 %: $[0.028,\ 3.177]$, ancho $3.149$; un 11 % más corto.
3. Altura en los extremos del HDI: $p(0.028) = p(3.177) = 0.061$.
4. El valor $\lambda = 0.1$ queda fuera del intervalo de colas iguales aunque es más creíble que $\lambda = 3.5$, que sí queda dentro. En el HDI no ocurre eso.

:::figura[Gamma(2, 1.5): el HDI al 95 % es más corto y se corre hacia la moda]{componente="SummaryLab"}
```yaml
modo: hdi
familia: gamma
a: 2
b: 1.5
nivel: 0.95
eje: fallas por año λ
```
:::

## Propiedades

- **Mínima longitud.** Entre todas las regiones con probabilidad $1 - \alpha$, el HDI tiene la menor medida (longitud en una dimensión).
- **Coherencia.** Todo punto dentro tiene mayor densidad que cualquier punto fuera.
- **No invariante.** Como depende de la densidad, cambia con la parametrización: el HDI de $\log\lambda$ no es el logaritmo del HDI de $\lambda$.
- **Multimodalidad.** Con posteriores multimodales el HDI puede ser una unión de intervalos disjuntos.
- **Por simulación.** Con extracciones ordenadas se toma la ventana de $\lceil m(1 - \alpha) \rceil$ extracciones consecutivas más angosta.

:::figura[Posterior simétrica Beta(30, 30): HDI y colas iguales coinciden]{componente="SummaryLab"}
```yaml
modo: hdi
familia: beta
a: 30
b: 30
nivel: 0.95
eje: proporción p
```
:::

## Errores comunes

- **Reportarlo para una transformación sin recalcularlo.** El HDI de la desviación estándar no es la raíz del HDI de la varianza.
- **Estimarlo con pocas extracciones.** El HDI muestral es más inestable que el de colas iguales porque depende de la región de baja densidad en los extremos.
- **Suponer que siempre es un intervalo.** Con dos modas separadas, el HDI puede ser dos tramos; forzarlo a un solo intervalo incluye valores poco creíbles.

## Conexiones

Es un caso particular de [[intervalos-creibles]] basado en la [[distribucion-posterior|densidad posterior]]. Comparte con el [[estimador-maximo-a-posteriori]] la dependencia de la parametrización: cuando el nivel tiende a 0, el HDI se reduce a la moda.

## Formulario

:::formula[Región de máxima densidad]
$$
R_{1-\alpha} = \{\theta : p(\theta \mid x) \ge k_\alpha\}, \qquad P(\theta \in R_{1-\alpha} \mid x) = 1 - \alpha
$$
- $k_\alpha$: umbral de densidad.
- $1 - \alpha$: nivel de credibilidad.
:::

:::formula[Caso unimodal]
$$
[\ell, u] = \arg\min_{q \in [0, \alpha]} \Big(F^{-1}(q + 1 - \alpha) - F^{-1}(q)\Big), \qquad p(\ell \mid x) = p(u \mid x)
$$
- $F^{-1}$: función cuantil posterior.
- $q$: probabilidad que queda a la izquierda del intervalo.
:::

:::formula[HDI por simulación]
$$
[\theta_{(j)},\ \theta_{(j + r - 1)}], \quad j = \arg\min_i \big(\theta_{(i + r - 1)} - \theta_{(i)}\big),\quad r = \lceil m(1 - \alpha) \rceil
$$
- $\theta_{(i)}$: extracciones ordenadas; $m$: número de extracciones.
- $r$: extracciones que debe contener la ventana.
:::

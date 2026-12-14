---
id: priors-conjugados
titulo: Priors conjugados
titulo_en: Conjugate priors
alias:
  - familia conjugada
  - prior conjugado
modulo: 7
submodulo: '7.1'
orden: 12
nivel: intermedio
prerrequisitos:
  - modelo-beta-binomial
  - modelo-gamma-poisson
  - familia-exponencial
relaciones:
  - tipo: relacionado
    id: modelo-normal-normal
  - tipo: relacionado
    id: modelo-dirichlet-multinomial
etiquetas:
  - modelos conjugados
  - forma cerrada
  - familia exponencial
  - hiperparámetros
resumen: >
  Familia de priors que, combinada con una verosimilitud dada, produce una posterior de la misma familia.
  La actualización se reduce a cambiar unos pocos hiperparámetros.
formula: 'p(\theta) \in \mathcal{F} \;\Rightarrow\; p(\theta \mid x) \propto p(x \mid \theta)\,p(\theta) \in \mathcal{F}'
visualizacion:
  componente: ConjugateLab
  parametros:
    modo: conjugados
    a: 1
    b: 1
    exitos: 4
    ensayos: 5
    contexto: Proporción de semillas que germinan en un lote; 4 de 5 semillas sembradas germinaron.
referencias:
  - clave: gelman-bda
    capitulo: '2.4'
  - clave: bishop
    capitulo: '2.4'
  - clave: murphy
publicado: true
---

## Intuición

Un vivero prueba un lote de semillas y quiere estimar qué proporción germina. Si su creencia inicial es una beta, la creencia después de sembrar es otra beta con los conteos sumados. Si en cambio la describe con otra curva, por ejemplo una normal en la escala logit, la posterior ya no tiene nombre: hay que calcularla punto por punto e integrar numéricamente.

Un prior conjugado es una familia de distribuciones que "encaja" con la verosimilitud: al multiplicarlas, el resultado pertenece a la misma familia. La actualización deja de ser un cálculo de integrales y se vuelve una regla para cambiar unos pocos números (los hiperparámetros), que suelen interpretarse como datos ficticios previos.

La conjugación es una comodidad de cálculo, no una propiedad de la realidad. Elegir un prior conjugado es razonable cuando la familia puede expresar lo que se cree; si no puede, conviene otro prior y un método numérico.

## Definición

:::definicion[Familia conjugada]
Sea $\{p(x \mid \theta)\}$ un modelo. Una familia $\mathcal{F}$ de distribuciones sobre $\theta$ es conjugada para ese modelo si para todo prior $p(\theta) \in \mathcal{F}$ y todo dato $x$ con $p(x) > 0$, la posterior
$$
p(\theta \mid x) = \frac{p(x \mid \theta)\,p(\theta)}{p(x)}
$$
también pertenece a $\mathcal{F}$.
:::

donde $\theta$ es el parámetro; $x$ son los datos; $p(x \mid \theta)$ es la verosimilitud; $p(\theta)$ es el prior; $p(x)$ es la evidencia.

Para un modelo de la [[familia-exponencial]], $p(x \mid \theta) = h(x)\exp\{\eta(\theta)^\top T(x) - A(\theta)\}$, la familia
$$
p(\theta \mid \chi, \nu) \propto \exp\{\eta(\theta)^\top \chi - \nu A(\theta)\}
$$
es conjugada, y $n$ datos la actualizan a $\chi + \sum_i T(x_i)$ y $\nu + n$. Aquí $\eta(\theta)$ es el parámetro natural, $T(x)$ el estadístico suficiente, $A(\theta)$ la función de partición logarítmica, $h(x)$ la medida base, $\chi$ el estadístico previo acumulado y $\nu$ el número de observaciones previas.

## Cómo usar la visualización

Hay dos paneles con los mismos datos. A la izquierda el prior es $\operatorname{Beta}(1, 1)$; a la derecha, una normal en la escala logit con el mismo centro. En cada panel la línea gruesa es la posterior exacta calculada en una rejilla de 801 puntos, y la punteada es la beta de la fórmula (izquierda) o la beta con la misma media y varianza (derecha). Las lecturas dan la diferencia máxima entre ambas curvas.

Experimentos sugeridos:

1. Avanza las semillas y observa que a la izquierda la diferencia se lee 0.000 en todos los pasos: solo queda el error numérico de la rejilla.
2. A la derecha, con 4 de 5 la diferencia es 0.229: ninguna beta coincide con la posterior.
3. En la figura de propiedades hay 20 semillas; observa que la diferencia del panel derecho baja a 0.014.

## Ejemplo

Prior $\operatorname{Beta}(1, 1)$; germinan $x = 4$ de $n = 5$ semillas.

1. Producto: $p^{0}(1-p)^{0} \cdot p^{4}(1-p)^{1} = p^{4}(1-p)^{1}$, núcleo de una $\operatorname{Beta}(5, 2)$.
2. Posterior: $\operatorname{Beta}(5, 2)$, con media $5/7 = 0.714$.
3. Con un prior logit-normal de centro 0 en la escala logit, la posterior tiene media $0.730$; la beta más cercana por momentos es $\operatorname{Beta}(4.88,\ 1.80)$ y aun así difiere de la posterior exacta hasta en $0.229$ unidades de densidad.

:::figura[Cuatro de cinco semillas: con el prior beta la fórmula es exacta]{componente="ConjugateLab"}
```yaml
modo: conjugados
a: 1
b: 1
exitos: 4
ensayos: 5
```
:::

Pares conjugados frecuentes:

| Verosimilitud | Prior conjugado | Actualización |
| --- | --- | --- |
| Binomial con $p$ | $\operatorname{Beta}(a, b)$ | $a + x$, $b + n - x$ |
| Poisson con $\lambda$ | $\operatorname{Gamma}(\alpha, \beta)$ | $\alpha + \sum x_i$, $\beta + n$ |
| Normal con $\mu$, $\sigma^2$ conocida | $\mathcal{N}(\mu_0, \tau_0^2)$ | precisiones sumadas |
| Multinomial con $\boldsymbol{\pi}$ | $\operatorname{Dir}(\boldsymbol{\alpha})$ | $\boldsymbol{\alpha} + \mathbf{n}$ |
| Normal con $\mu$ y $\sigma^2$ | normal con gamma inversa | cuatro hiperparámetros |
| Exponencial con tasa $\lambda$ | $\operatorname{Gamma}(\alpha, \beta)$ | $\alpha + n$, $\beta + \sum x_i$ |

## Propiedades

- **Hiperparámetros como datos ficticios.** En la familia exponencial, $\chi$ y $\nu$ se suman igual que $\sum T(x_i)$ y $n$, así que el prior equivale a $\nu$ observaciones previas.
- **Orden irrelevante y actualización en línea.** Basta guardar los hiperparámetros; no se necesitan los datos anteriores.
- **Evidencia en forma cerrada.** Con un prior conjugado, $p(x)$ es un cociente de constantes de normalización, lo que facilita los factores de Bayes.
- **Mezclas de conjugados.** Una mezcla finita de priors conjugados también es conjugada: la posterior es una mezcla con pesos actualizados. Esto permite expresar creencias con varias modas sin perder la forma cerrada.
- **Con muchos datos el prior importa poco.** La posterior con un prior no conjugado razonable se parece cada vez más a la conjugada.

:::figura[Veinte semillas con 14 germinadas: el panel no conjugado casi coincide con una beta]{componente="ConjugateLab"}
```yaml
modo: conjugados
a: 1
b: 1
exitos: 14
ensayos: 20
```
:::

## Errores comunes

- **Elegir un prior conjugado aunque no represente lo que se sabe.** La comodidad no justifica un prior que contradiga la información previa; con métodos de cadenas de Markov Monte Carlo (MCMC) cualquier prior es manejable.
- **Creer que la conjugación depende solo del prior.** Es una propiedad del par prior y verosimilitud: la gamma es conjugada para la tasa de una Poisson, pero no para el parámetro de forma de una distribución gamma.
- **Pensar que un prior conjugado es poco informativo.** Un $\operatorname{Beta}(50, 50)$ es conjugado y muy informativo; la conjugación no dice nada sobre cuánta información aporta el prior.

## Conexiones

Los ejemplos concretos son el [[modelo-beta-binomial]], el [[modelo-gamma-poisson]], el [[modelo-normal-normal]], el [[modelo-dirichlet-multinomial]] y el [[modelo-normal-con-gamma-inversa]]. La construcción general se apoya en la [[familia-exponencial]] y sus [[estadisticos-suficientes-naturales-y-parametros-naturales|estadísticos suficientes naturales]]. Cuando no hay conjugación, la [[distribucion-posterior]] se aproxima numéricamente.

## Formulario

:::formula[Definición de conjugación]
$$
p(\theta) \in \mathcal{F} \;\Rightarrow\; p(\theta \mid x) = \frac{p(x \mid \theta)\,p(\theta)}{p(x)} \in \mathcal{F}
$$
- $\mathcal{F}$: familia de distribuciones del parámetro $\theta$.
- $p(x \mid \theta)$: verosimilitud; $p(x)$: evidencia.
:::

:::formula[Prior conjugado de la familia exponencial]
$$
p(\theta \mid \chi, \nu) \propto \exp\{\eta(\theta)^\top \chi - \nu A(\theta)\}
$$
- $\eta(\theta)$: parámetro natural; $A(\theta)$: función de partición logarítmica.
- $\chi$: estadístico previo; $\nu$: número de observaciones previas.
:::

:::formula[Actualización en la familia exponencial]
$$
\chi_n = \chi + \sum_{i=1}^n T(x_i), \qquad \nu_n = \nu + n
$$
- $T(x_i)$: estadístico suficiente de la observación $i$.
- $n$: número de observaciones.
:::

:::formula[Beta con verosimilitud binomial]
$$
\operatorname{Beta}(a, b) \times p^{x}(1 - p)^{n - x} \propto \operatorname{Beta}(a + x,\ b + n - x)
$$
- $p$: probabilidad de éxito; $x$ éxitos en $n$ ensayos.
- $a, b$: parámetros del prior beta.
:::

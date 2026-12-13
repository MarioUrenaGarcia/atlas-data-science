---
id: distribucion-posterior
titulo: Distribución posterior
titulo_en: Posterior distribution
alias:
  - posterior
  - distribución a posteriori
modulo: 7
submodulo: '7.1'
orden: 4
nivel: intermedio
prerrequisitos:
  - verosimilitud-en-el-enfoque-bayesiano
etiquetas:
  - inferencia bayesiana
  - posterior
  - actualización de creencias
  - compromiso prior datos
resumen: >
  Distribución del parámetro condicionada a los datos observados. Combina el prior y la verosimilitud y
  resume toda la información disponible sobre el parámetro después del experimento.
formula: 'p(\theta \mid x) = \frac{p(x \mid \theta)\,p(\theta)}{p(x)}'
visualizacion:
  componente: PosteriorExplorer
  parametros:
    modo: posterior
    modelo: beta-binomial
    a: 15
    b: 5
    exitos: 6
    ensayos: 10
referencias:
  - clave: gelman-bda
  - clave: blitzstein-hwang
  - clave: mcelreath
publicado: true
---

## Intuición

Una entrenadora de baloncesto evalúa a una jugadora nueva en tiros libres. Por su historial en otra liga, cree que acierta alrededor del 75 %, aunque no está segura. En el primer entrenamiento la jugadora acierta 6 de 10.

La distribución posterior es la creencia actualizada sobre su porcentaje de acierto. Queda entre lo que se creía (75 %) y lo que se vio (60 %), más cerca de donde haya más información. Como el historial pesa lo mismo que unos 20 tiros y el entrenamiento aporta 10, la posterior queda más cerca del 75 % que del 60 %.

La posterior es una distribución completa, no un número. De ella salen la estimación puntual (media, mediana o moda), los intervalos creíbles, la probabilidad de cualquier afirmación sobre el parámetro ("acierta más del 65 %") y las predicciones de tiros futuros.

## Definición

:::definicion[Distribución posterior]
Con prior $p(\theta)$ y modelo $p(x \mid \theta)$, la distribución posterior del parámetro dados los datos $x$ es
$$
p(\theta \mid x) = \frac{p(x \mid \theta)\,p(\theta)}{p(x)}, \qquad p(x) = \int_\Theta p(x \mid \theta)\,p(\theta)\,d\theta,
$$
definida cuando $0 < p(x) < \infty$. Es una distribución de probabilidad sobre $\Theta$ para cada $x$ fijo.
:::

:::nota[Qué significa cada símbolo]
- $\theta$: parámetro; $\Theta$: espacio de parámetros; $x$: datos observados.
- $p(\theta)$: prior; $p(x \mid \theta)$: verosimilitud.
- $p(x)$: evidencia, constante de normalización.
- $p(\theta \mid x)$: posterior.
:::

En el modelo beta-binomial, con prior $\operatorname{Beta}(a, b)$ y $x$ éxitos en $n$ ensayos,
$$
p \mid x \sim \operatorname{Beta}(a + x,\ b + n - x).
$$

## Cómo usar la visualización

La vista dibuja el prior, la verosimilitud reescalada y la posterior, con la media posterior marcada y un intervalo creíble al 95 % sombreado. Los controles son $a$, $b$, los tiros y los aciertos.

Experimentos sugeridos:

1. Aumenta los tiros a 100 con 60 aciertos y observa que la posterior se acerca a la verosimilitud y se aleja del prior.
2. Reduce el prior a $a = 3$, $b = 1$ (misma media, menos peso) y observa que la posterior se desplaza hacia 0.6.
3. Pon 0 tiros y comprueba que la posterior coincide con el prior.

## Ejemplo

Prior: $p \sim \operatorname{Beta}(15, 5)$, con media $15/20 = 0.75$ e intervalo central al 95 % de $[0.544,\ 0.909]$.

Datos: 6 aciertos en 10 tiros.

Posterior: $\operatorname{Beta}(15 + 6,\ 5 + 4) = \operatorname{Beta}(21, 9)$.

- Media posterior: $21/30 = 0.70$.
- Moda posterior: $(21 - 1)/(30 - 2) = 0.714$.
- Intervalo creíble central al 95 %: $[0.528,\ 0.847]$.

La media posterior es el promedio ponderado $\frac{20}{30}(0.75) + \frac{10}{30}(0.60) = 0.70$: el prior pesa como 20 tiros y los datos como 10.

:::figura[Prior Beta(15, 5), verosimilitud de 6 de 10 y posterior Beta(21, 9)]{componente="PosteriorExplorer"}
```yaml
modo: posterior
modelo: beta-binomial
a: 15
b: 5
exitos: 6
ensayos: 10
```
:::

## Propiedades

- **Compromiso.** La media posterior suele quedar entre la media a priori y el estimador de los datos; en familias conjugadas es exactamente un promedio ponderado.
- **Menor incertidumbre en promedio.** Por la ley de la varianza total, $\operatorname{Var}(\theta) = \mathbb{E}[\operatorname{Var}(\theta \mid X)] + \operatorname{Var}(\mathbb{E}[\theta \mid X])$, así que la varianza posterior es, en promedio sobre los datos, menor o igual que la a priori. Para un dato concreto puede ser mayor, por ejemplo si contradice un prior seguro.
- **Consistencia.** Si el modelo es correcto y el prior asigna probabilidad positiva a todo entorno del valor verdadero, la posterior se concentra en ese valor cuando $n \to \infty$.
- **Normalidad asintótica.** Bajo condiciones de regularidad, la posterior se aproxima a $\mathcal{N}(\hat{\theta}, I_n(\hat{\theta})^{-1})$, con $\hat{\theta}$ el estimador de máxima verosimilitud e $I_n$ la información de Fisher observada.

:::figura[Con 60 aciertos de 100 la posterior se acerca a la verosimilitud]{componente="PosteriorExplorer"}
```yaml
modo: posterior
modelo: beta-binomial
a: 15
b: 5
exitos: 60
ensayos: 100
```
:::

## Errores comunes

- **Reportar solo la media posterior.** La posterior Beta(21, 9) tiene una desviación estándar de 0.082; ignorarla presenta la estimación como más precisa de lo que es.
- **Usar la posterior de un análisis como prior del mismo conjunto de datos.** Eso cuenta los datos dos veces. Solo se usa como prior para datos nuevos.
- **Confundir posterior con predictiva.** La posterior describe el porcentaje de acierto $p$; la distribución del número de aciertos en los próximos 10 tiros es la predictiva posterior, que es más dispersa porque suma la incertidumbre de $p$ y la variabilidad de los tiros.

## Conexiones

La posterior se construye con el [[teorema-de-bayes]] a partir de la [[distribucion-a-priori]], la [[verosimilitud-en-el-enfoque-bayesiano|verosimilitud]] y la [[evidencia-o-verosimilitud-marginal|evidencia]]. Sus resúmenes son el estimador máximo a posteriori (MAP), la media y la mediana posteriores y los intervalos creíbles. Cuando no tiene forma cerrada se aproxima con cadenas de Markov Monte Carlo (MCMC) o con inferencia variacional. Las predicciones salen de la distribución predictiva posterior.

## Formulario

:::formula[Distribución posterior]
$$
p(\theta \mid x) = \frac{p(x \mid \theta)\,p(\theta)}{p(x)}
$$
- $\theta$: parámetro; $x$: datos.
- $p(\theta)$: prior; $p(x \mid \theta)$: verosimilitud; $p(x)$: evidencia.
:::

:::formula[Posterior beta-binomial]
$$
p \mid x \sim \operatorname{Beta}(a + x,\ b + n - x)
$$
- $p$: probabilidad de éxito; $x$: éxitos en $n$ ensayos.
- $a, b$: parámetros del prior beta.
:::

:::formula[Media y moda de la posterior beta]
$$
\mathbb{E}[p \mid x] = \frac{a + x}{a + b + n}, \qquad \operatorname{moda} = \frac{a + x - 1}{a + b + n - 2}
$$
- La moda vale si $a + x > 1$ y $b + n - x > 1$.
- $a + b + n$: concentración total de la posterior.
:::

:::formula[Ley de la varianza total]
$$
\operatorname{Var}(\theta) = \mathbb{E}\big[\operatorname{Var}(\theta \mid X)\big] + \operatorname{Var}\big(\mathbb{E}[\theta \mid X]\big)
$$
- $\operatorname{Var}(\theta)$: varianza a priori.
- $\operatorname{Var}(\theta \mid X)$: varianza posterior, que depende de los datos aleatorios $X$.
- $\mathbb{E}[\theta \mid X]$: media posterior.
:::

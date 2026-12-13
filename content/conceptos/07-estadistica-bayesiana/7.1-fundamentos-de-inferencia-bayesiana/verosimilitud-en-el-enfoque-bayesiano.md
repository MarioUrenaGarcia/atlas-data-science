---
id: verosimilitud-en-el-enfoque-bayesiano
titulo: Verosimilitud en el enfoque bayesiano
titulo_en: Likelihood in Bayesian inference
alias:
  - verosimilitud bayesiana
  - modelo de los datos
modulo: 7
submodulo: '7.1'
orden: 3
nivel: intermedio
prerrequisitos:
  - distribucion-a-priori
etiquetas:
  - inferencia bayesiana
  - verosimilitud
  - principio de verosimilitud
  - modelo de datos
resumen: >
  Función del parámetro que mide qué tan probables son los datos observados bajo cada valor. En el enfoque
  bayesiano es el único canal por el que los datos modifican el prior.
formula: 'L(\theta; x) = p(x \mid \theta)'
visualizacion:
  componente: PosteriorExplorer
  parametros:
    modo: verosimilitud
    modelo: beta-binomial
    a: 1
    b: 1
    exitos: 3
    ensayos: 20
    marcador: 0.15
referencias:
  - clave: gelman-bda
  - clave: casella-berger
  - clave: mcelreath
publicado: true
---

## Intuición

Una estación meteorológica registra lluvia en 3 de 20 días de una temporada seca. La probabilidad diaria de lluvia $p$ es desconocida. Para cada valor posible de $p$ se puede preguntar qué tan probable habría sido ver exactamente esos datos. Si $p = 0.15$, ver 3 días de lluvia en 20 es bastante probable; si $p = 0.6$, casi imposible.

Esa función, que a cada $p$ le asigna la probabilidad de los datos observados, es la verosimilitud. En el enfoque bayesiano cumple un papel preciso: es lo que los datos aportan. El prior dice qué valores eran plausibles antes; la verosimilitud dice cuáles explican bien lo observado; la posterior es el producto de ambas, normalizado.

Aunque se calcula con una probabilidad, la verosimilitud no es una distribución sobre $p$. Su área bajo la curva no tiene por qué ser 1, y multiplicarla por una constante no cambia nada en la inferencia, porque la constante desaparece al normalizar la posterior.

## Definición

:::definicion[Verosimilitud]
Dado un modelo $p(x \mid \theta)$ y datos observados $x$ fijos, la verosimilitud es la función del parámetro
$$
L(\theta; x) = p(x \mid \theta), \qquad \theta \in \Theta.
$$
Para observaciones independientes $x_1, \dots, x_n$, $L(\theta; x) = \prod_{i=1}^{n} p(x_i \mid \theta)$.
:::

En el enfoque bayesiano la posterior se obtiene como
$$
p(\theta \mid x) = \frac{L(\theta; x)\,p(\theta)}{\int L(\theta'; x)\,p(\theta')\,d\theta'},
$$
de modo que dos verosimilitudes proporcionales, $L_1(\theta) = c\,L_2(\theta)$ con $c > 0$ constante, producen la misma posterior.

:::nota[Qué significa cada símbolo]
- $\theta$: parámetro; $\Theta$: espacio de parámetros; $\theta'$: variable de integración.
- $x$: datos observados, que se mantienen fijos; $x_i$: observación $i$-ésima.
- $L(\theta; x)$: verosimilitud; $p(x \mid \theta)$: probabilidad o densidad de los datos dado $\theta$.
- $p(\theta)$: prior; $p(\theta \mid x)$: posterior; $c$: constante positiva.
:::

## Cómo usar la visualización

La vista muestra tres curvas sobre el eje de $p$: el prior, la verosimilitud reescalada y la posterior. Un control mueve un marcador sobre $p$ y una lectura da el valor de la verosimilitud, sin reescalar, en ese punto. Los controles fijan los días observados, los días con lluvia y el prior.

Experimentos sugeridos:

1. Con prior uniforme, observa que la posterior y la verosimilitud reescalada son la misma curva.
2. Mueve el marcador y comprueba que el máximo de la verosimilitud está en $3/20 = 0.15$.
3. Multiplica los datos por 5 (15 de 100) y observa que la verosimilitud se estrecha alrededor del mismo máximo.

## Ejemplo

Con 3 días de lluvia en $n = 20$, el modelo binomial da
$$
L(p) = \binom{20}{3} p^3 (1 - p)^{17}.
$$
Algunos valores:

| $p$ | 0.05 | 0.10 | 0.15 | 0.20 | 0.30 |
| --- | --- | --- | --- | --- | --- |
| $L(p)$ | 0.060 | 0.190 | 0.243 | 0.205 | 0.072 |

El máximo está en $\hat{p} = 0.15$. El área bajo la curva es $\int_0^1 L(p)\,dp = 1/21 = 0.0476$, no 1: la verosimilitud no es una densidad sobre $p$.

Con prior uniforme, la posterior es $L(p)$ dividida entre su área, es decir, $\operatorname{Beta}(4, 18)$. El coeficiente $\binom{20}{3}$ se cancela en la normalización: con o sin él, la posterior es la misma.

:::figura[Verosimilitud de 3 días de lluvia en 20, con máximo en p = 0.15]{componente="PosteriorExplorer"}
```yaml
modo: verosimilitud
modelo: beta-binomial
a: 1
b: 1
exitos: 3
ensayos: 20
```
:::

## Propiedades

- **Principio de verosimilitud.** Si dos experimentos producen verosimilitudes proporcionales, la inferencia bayesiana es idéntica. Observar 3 éxitos en 20 ensayos fijados de antemano (binomial) o seguir hasta el tercer éxito y necesitar 20 ensayos (binomial negativa) da $L(p) \propto p^3 (1 - p)^{17}$ en ambos casos, y por tanto la misma posterior.
- **Concentración.** Con $n$ observaciones independientes, la log-verosimilitud es una suma de $n$ términos y la verosimilitud se concentra alrededor del estimador de máxima verosimilitud con ancho del orden de $1/\sqrt{n}$.
- **Datos independientes se acumulan multiplicando.** $L(\theta; x_1, x_2) = L(\theta; x_1)\,L(\theta; x_2)$, lo que permite actualizar la posterior por partes.

:::figura[Con 15 días de lluvia en 100 la verosimilitud se estrecha sobre el mismo máximo]{componente="PosteriorExplorer"}
```yaml
modo: verosimilitud
modelo: beta-binomial
a: 1
b: 1
exitos: 15
ensayos: 100
```
:::

## Errores comunes

- **Leer la verosimilitud como la probabilidad del parámetro.** $L(0.15) = 0.243$ no significa que $P(p = 0.15) = 0.243$. Es la probabilidad de los datos si $p = 0.15$. La probabilidad de $p$ dados los datos es la posterior, y requiere un prior.
- **Exigir que la verosimilitud integre 1.** Solo integra 1 sobre los datos para un $\theta$ fijo, no sobre $\theta$ para datos fijos.
- **Olvidar que la verosimilitud depende del modelo.** Si los días de lluvia no son independientes (por ejemplo, llueve en rachas), el modelo binomial y su verosimilitud son incorrectos, y la posterior hereda ese error.

## Conexiones

La definición general está en [[funcion-de-verosimilitud]] y su maximización en [[maxima-verosimilitud]]. Junto con la [[distribucion-a-priori]] produce la [[distribucion-posterior]], y su integral contra el prior es la [[evidencia-o-verosimilitud-marginal]]. La comparación entre enfoques está en [[paradigma-bayesiano-vs-frecuentista]].

## Formulario

:::formula[Verosimilitud de datos independientes]
$$
L(\theta; x) = \prod_{i=1}^{n} p(x_i \mid \theta)
$$
- $L(\theta; x)$: verosimilitud del parámetro $\theta$ con los datos $x = (x_1, \dots, x_n)$.
- $p(x_i \mid \theta)$: probabilidad o densidad de la observación $i$ dado $\theta$.
- $n$: número de observaciones.
:::

:::formula[Posterior a partir de la verosimilitud]
$$
p(\theta \mid x) = \frac{L(\theta; x)\,p(\theta)}{\int L(\theta'; x)\,p(\theta')\,d\theta'}
$$
- $p(\theta)$: prior; $p(\theta \mid x)$: posterior.
- El denominador es la evidencia; $\theta'$ es la variable de integración.
:::

:::formula[Verosimilitud binomial]
$$
L(p) = \binom{n}{x} p^{x} (1 - p)^{n - x}
$$
- $p$: probabilidad de éxito por ensayo; $x$: éxitos observados; $n$: ensayos.
- $\binom{n}{x}$: coeficiente binomial, constante en $p$.
:::

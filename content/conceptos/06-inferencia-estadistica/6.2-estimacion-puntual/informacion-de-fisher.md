---
id: informacion-de-fisher
titulo: Información de Fisher
titulo_en: Fisher information
alias:
  - información esperada
  - información de Fisher esperada
modulo: 6
submodulo: '6.2'
orden: 22
nivel: intermedio
prerrequisitos:
  - funcion-score
  - derivadas-de-orden-superior
etiquetas:
  - inferencia
  - información
  - verosimilitud
  - precisión
resumen: >
  Mide cuánta información aporta una observación sobre el parámetro: es la varianza de la score o, de forma
  equivalente, la curvatura esperada de la log-verosimilitud. Determina la precisión alcanzable al estimar.
formula: 'I(\theta) = \mathbb{E}_\theta\Big[\Big(\frac{\partial}{\partial\theta}\log f(X;\, \theta)\Big)^2\Big] = -\mathbb{E}_\theta\Big[\frac{\partial^2}{\partial\theta^2}\log f(X;\, \theta)\Big]'
visualizacion:
  componente: LikelihoodLab
  parametros:
    modo: informacion
    modelo: poisson
    theta: 3
    n: 40
referencias:
  - clave: casella-berger
    capitulo: '7'
  - clave: wasserman
  - clave: cover-thomas
publicado: true
---

## Intuición

Si la log-verosimilitud tiene un pico agudo, los datos distinguen con claridad el mejor valor del parámetro de sus vecinos: un pequeño cambio en el parámetro reduce mucho el ajuste. Si el pico es plano, muchos valores explican los datos casi igual de bien y la estimación es imprecisa. La agudeza del pico es su curvatura.

La **información de Fisher** es la curvatura que se espera, en promedio sobre las muestras posibles, por cada observación. Con $n$ observaciones independientes, la información total es $n$ veces la individual, y la precisión del mejor estimador posible es del orden de $1/\sqrt{n\,I(\theta)}$. Así, la información de Fisher traduce una propiedad del modelo (qué tan sensible es la distribución de los datos al parámetro) en un error estándar.

## Definición

:::definicion[Información de Fisher]
Para una observación $X$ con densidad o masa $f(x;\, \theta)$, la **información de Fisher** es
$$
I(\theta) = \mathbb{E}_\theta\big[U_1(\theta)^2\big],\qquad U_1(\theta) = \frac{\partial}{\partial\theta}\log f(X;\, \theta).
$$
Bajo condiciones de regularidad, también $I(\theta) = -\mathbb{E}_\theta\big[\tfrac{\partial^2}{\partial\theta^2}\log f(X;\, \theta)\big]$. Para una muestra de $n$ observaciones independientes, la información es $I_n(\theta) = n\,I(\theta)$.
:::

Las condiciones de regularidad piden que el soporte de $f$ no dependa de $\theta$ y que se pueda derivar dos veces bajo el signo de integral. Con varios parámetros, $\mathbf{I}(\boldsymbol{\theta})$ es una matriz.

:::nota[Qué significa cada símbolo]
- $I(\theta)$: información de Fisher de una observación; $I_n(\theta)$: de $n$ observaciones.
- $X$: una observación; $f(x;\, \theta)$: su densidad o masa; $\theta$: parámetro.
- $U_1(\theta)$: score de una observación; $\mathbb{E}_\theta$: esperanza cuando el parámetro vale $\theta$.
- $\frac{\partial^2}{\partial\theta^2}$: segunda derivada respecto al parámetro.
:::

## Cómo usar la visualización

Con 40 conteos de Poisson de tasa 3, la curva es la log-verosimilitud relativa y la línea discontinua su aproximación cuadrática en el máximo, cuya curvatura es la información observada. Las lecturas comparan esa curvatura con la información esperada $n\,I(\hat{\lambda}) = n/\hat{\lambda}$ y dan el error estándar aproximado.

Experimentos sugeridos:

1. Reproducir: la información crece proporcional a $n$ y el error estándar baja como $1/\sqrt{n}$.
2. Subir la tasa verdadera a 6: $I(\lambda) = 1/\lambda$ baja, la curva se ensancha y el error estándar sube.
3. Comparar las dos informaciones: en este modelo coinciden en el máximo.

## Ejemplo

Tasa de defectos $p$ en dos líneas de producción, con modelo de Bernoulli y $n = 100$ piezas en cada una.

1. Score de una pieza: $U_1(p) = x/p - (1 - x)/(1 - p)$.
2. Información: $I(p) = \mathbb{E}[U_1^2] = \frac{p}{p^2} + \frac{1 - p}{(1 - p)^2} = \frac{1}{p(1 - p)}$.
3. Línea con $p = 0.5$: $I = 4$ y $1/\sqrt{100 \times 4} = 0.05$.
4. Línea con $p = 0.1$: $I = 11.1$ y $1/\sqrt{100 \times 11.1} = 0.03$.
5. Lectura: con proporciones cercanas a 0 o 1, cada pieza informa más sobre $p$ y la proporción se estima con menor error absoluto.

:::figura[Línea con tasa de defectos 0.1 y 100 piezas simuladas: la curvatura es alta y el error estándar ronda 0.03; su valor exacto depende de la muestra.]{componente="LikelihoodLab"}
```yaml
modo: informacion
modelo: bernoulli
theta: 0.1
n: 100
```
:::

## Propiedades

- **Aditividad:** observaciones independientes suman su información.
- **No negativa:** $I(\theta) \ge 0$, por ser la varianza de la score.
- **Cambio de parámetro:** si $\theta = h(\eta)$, entonces $I_\eta(\eta) = I_\theta(h(\eta))\,h'(\eta)^2$.
- **Cota de Cramér-Rao:** ningún estimador insesgado tiene varianza menor que $1/(n\,I(\theta))$.
- **Varianza asintótica:** el estimador de máxima verosimilitud tiene varianza aproximada $1/(n\,I(\theta))$.

:::figura[Proporción de Bernoulli: la varianza simulada de la proporción muestral queda alrededor de 1/(n I(p)) en todos los tamaños, con error de simulación.]{componente="LikelihoodLab"}
```yaml
modo: cramer-rao
modelo: bernoulli
theta: 0.3
nMaximo: 200
```
:::

## Errores comunes

- **Confundirla con la información observada.** La de Fisher es un valor esperado que depende de $\theta$; la observada se calcula con los datos.
- **Olvidar que depende del parámetro desconocido.** En la práctica se evalúa en $\hat{\theta}$, lo que añade aproximación con muestras pequeñas.
- **Usarla cuando no hay regularidad.** En la uniforme en $(0, \theta)$ las dos expresiones no coinciden y la cota de Cramér-Rao no aplica.

:::figura[Proporción 0.1 con 20 piezas: el histograma de estimadores estandarizados forma una red de valores discretos y asimétrica, lejos de la curva normal.]{componente="LikelihoodLab"}
```yaml
modo: asintotica
modelo: bernoulli
theta: 0.1
n: 20
```
:::

## Conexiones

La información de Fisher es la varianza de la [[funcion-score]] y el valor esperado de la [[informacion-observada]], que usa [[derivadas-de-orden-superior]] de la [[log-verosimilitud]]. Fija la [[cota-de-cramer-rao]] y la varianza en las [[propiedades-asintoticas-del-estimador-de-maxima-verosimilitud]].

## Formulario

:::formula[Información de Fisher]
$$
I(\theta) = \mathbb{E}_\theta\big[U_1(\theta)^2\big] = -\mathbb{E}_\theta\Big[\frac{\partial^2}{\partial\theta^2}\log f(X;\, \theta)\Big]
$$

- $U_1$: score de una observación; $f$: densidad o masa; $X$: una observación; $\theta$: parámetro.
:::

:::formula[Muestra de tamaño n]
$$
I_n(\theta) = n\,I(\theta)
$$

- $n$: número de observaciones independientes.
:::

:::formula[Ejemplos]
$$
I_{\text{Bernoulli}}(p) = \frac{1}{p(1 - p)},\qquad I_{\text{Poisson}}(\lambda) = \frac{1}{\lambda},\qquad I_{\text{exponencial}}(\lambda) = \frac{1}{\lambda^2}
$$

- $p$: probabilidad de éxito; $\lambda$: tasa de la Poisson o de la exponencial.
:::

:::formula[Cambio de parámetro]
$$
I_\eta(\eta) = I_\theta\big(h(\eta)\big)\,h'(\eta)^2
$$

- $\theta = h(\eta)$: reparametrización; $h'$: su derivada.
:::

:::formula[Varianza asintótica del estimador]
$$
\operatorname{Var}(\hat{\theta}) \approx \frac{1}{n\,I(\theta)}
$$

- $\hat{\theta}$: estimador de máxima verosimilitud; $n$: tamaño.
:::

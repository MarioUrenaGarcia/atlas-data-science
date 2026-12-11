---
id: maxima-verosimilitud
titulo: Máxima verosimilitud
titulo_en: Maximum likelihood estimation
alias:
  - estimador de máxima verosimilitud
  - EMV
  - MLE
modulo: 6
submodulo: '6.2'
orden: 18
nivel: intermedio
prerrequisitos:
  - log-verosimilitud
  - maximos-y-minimos
etiquetas:
  - inferencia
  - estimación puntual
  - verosimilitud
  - optimización
resumen: >
  Elige como estimación el valor del parámetro que hace más probable la muestra observada, es decir, el que
  maximiza la función de verosimilitud. Es el método de estimación más usado en estadística.
formula: '\hat{\theta}_{\text{MV}} = \arg\max_{\theta} L(\theta;\, x_1, \dots, x_n) = \arg\max_{\theta} \sum_{i=1}^{n} \log f(x_i;\, \theta)'
visualizacion:
  componente: LikelihoodLab
  parametros:
    modo: verosimilitud
    modelo: poisson
    theta: 2.5
    nMaximo: 100
referencias:
  - clave: casella-berger
    capitulo: '7'
  - clave: wasserman
  - clave: blitzstein-hwang
publicado: true
---

## Intuición

Un centro de atención registra cuántas llamadas recibe en cinco minutos distintos: 3, 1, 4, 2 y 0. Si la tasa verdadera fuera de 10 llamadas por minuto, ver tan pocas sería casi imposible; si fuera de 0.1, ver cuatro llamadas en un minuto sería muy raro. Entre todas las tasas posibles hay una que hace que lo observado sea lo más probable posible. Esa es la estimación de **máxima verosimilitud**.

El método invierte la pregunta habitual de la probabilidad. En lugar de fijar el parámetro y preguntar qué datos son probables, fija los datos y pregunta qué parámetro los vuelve más probables. No afirma que ese parámetro sea el más probable (eso requeriría un enfoque bayesiano), sino que es el que mejor explica los datos dentro del modelo.

## Definición

:::definicion[Estimador de máxima verosimilitud]
Sea $L(\theta) = \prod_{i=1}^{n} f(x_i;\, \theta)$ la función de verosimilitud de una muestra. El **estimador de máxima verosimilitud** es
$$
\hat{\theta} = \arg\max_{\theta \in \Theta} L(\theta) = \arg\max_{\theta \in \Theta} \ell(\theta),\qquad \ell(\theta) = \sum_{i=1}^{n} \log f(x_i;\, \theta).
$$
:::

Cuando $\ell$ es derivable y el máximo está en el interior de $\Theta$, se encuentra resolviendo la **ecuación de verosimilitud** $\ell'(\theta) = 0$ y comprobando que $\ell''(\hat{\theta}) < 0$. Si el máximo está en la frontera, o si el soporte depende de $\theta$ (como en la uniforme), la derivada no sirve y hay que razonar directamente sobre $L$.

:::nota[Qué significa cada símbolo]
- $\theta$: parámetro; $\Theta$: conjunto de valores posibles del parámetro; $\hat{\theta}$: estimador de máxima verosimilitud.
- $x_1, \dots, x_n$: datos observados; $n$: tamaño de muestra.
- $f(x;\, \theta)$: densidad o función de masa del modelo.
- $L(\theta)$: verosimilitud; $\ell(\theta)$: log-verosimilitud; $\ell'$, $\ell''$: primera y segunda derivadas.
- $\arg\max$: valor del argumento donde se alcanza el máximo.
:::

## Cómo usar la visualización

Se simulan conteos de Poisson con tasa 2.5 y la curva muestra la verosimilitud relativa $L(\lambda)/L(\hat{\lambda})$ a medida que llegan datos. La línea continua marca el máximo, $\hat{\lambda} = \bar{x}$, y la discontinua la tasa verdadera. El interruptor cambia a escala logarítmica.

Experimentos sugeridos:

1. Reproducir: con una o dos observaciones la curva es ancha y el máximo salta; con 100 se vuelve angosta alrededor de 2.5.
2. Cambiar la tasa verdadera a 5: el máximo la sigue.
3. Cambiar la semilla varias veces con pocos datos para ver cuánto varía $\hat{\lambda}$ de una muestra a otra.

## Ejemplo

Llamadas por minuto: 3, 1, 4, 2 y 0, modeladas como Poisson con tasa $\lambda$.

1. Verosimilitud: $L(\lambda) = \prod e^{-\lambda}\lambda^{x_i}/x_i! \propto \lambda^{10}e^{-5\lambda}$, porque $\sum x_i = 10$ y $n = 5$.
2. Log-verosimilitud: $\ell(\lambda) = 10\log\lambda - 5\lambda + c$.
3. Ecuación de verosimilitud: $\ell'(\lambda) = 10/\lambda - 5 = 0$, de donde $\hat{\lambda} = 2$.
4. Segunda derivada: $\ell''(2) = -10/4 = -2.5 < 0$, así que es un máximo.
5. En general, $\hat{\lambda} = \bar{x}$.

:::figura[Conteos de Poisson simulados con tasa 2, como en el ejemplo: la verosimilitud se concentra cerca de 2 al crecer la muestra.]{componente="LikelihoodLab"}
```yaml
modo: verosimilitud
modelo: poisson
theta: 2
nMaximo: 30
```
:::

## Propiedades

Bajo condiciones de regularidad (soporte que no depende de $\theta$, derivabilidad, parámetro en el interior):

- **Consistencia:** $\hat{\theta} \to \theta$ en probabilidad.
- **Normalidad asintótica:** $\sqrt{n}(\hat{\theta} - \theta)$ tiende a $\mathcal{N}(0, 1/I(\theta))$.
- **Eficiencia asintótica:** su varianza alcanza la cota de Cramér-Rao en el límite.
- **Invariancia:** el estimador de $g(\theta)$ es $g(\hat{\theta})$.
- **Depende de los datos solo a través de un estadístico suficiente.**

:::figura[Normalidad asintótica: estimadores de una tasa de Poisson con muestras de 30, estandarizados, frente a la normal estándar.]{componente="LikelihoodLab"}
```yaml
modo: asintotica
modelo: poisson
theta: 2
n: 30
```
:::

## Errores comunes

- **Creer que siempre es insesgado.** El estimador de máxima verosimilitud de la varianza normal usa divisor $n$ y está sesgado; el de la tasa exponencial, $n/\sum x_i$, sobrestima en promedio por un factor $n/(n - 1)$.
- **Confundir verosimilitud con probabilidad del parámetro.** $\hat{\theta}$ maximiza la probabilidad de los datos, no la probabilidad de $\theta$.
- **Resolver $\ell'(\theta) = 0$ sin revisar.** La solución puede ser un mínimo, un máximo local o estar fuera de $\Theta$; en la uniforme el máximo está en $X_{(n)}$, donde $L$ no es derivable.

:::figura[Sesgo del estimador de la tasa exponencial: la lectura de la media de las estimaciones queda por encima de la tasa verdadera 1 con muestras pequeñas.]{componente="LikelihoodLab"}
```yaml
modo: cramer-rao
modelo: exponencial
theta: 1
nMaximo: 60
```
:::

## Conexiones

El método maximiza la [[funcion-de-verosimilitud]], en la práctica a través de la [[log-verosimilitud]] y la [[funcion-score]]. Su precisión la mide la [[informacion-de-fisher]], sus [[propiedades-asintoticas-del-estimador-de-maxima-verosimilitud]] justifican los intervalos aproximados y la [[invariancia-del-estimador-de-maxima-verosimilitud]] permite estimar funciones del parámetro. Cuando no hay solución explícita se recurre a la [[maximizacion-numerica-de-la-verosimilitud]] o al [[algoritmo-em]]. El [[metodo-de-momentos]] es su alternativa más sencilla.

## Formulario

:::formula[Estimador de máxima verosimilitud]
$$
\hat{\theta} = \arg\max_{\theta \in \Theta} \sum_{i=1}^{n} \log f(x_i;\, \theta)
$$

- $\theta$: parámetro; $\Theta$: espacio de parámetros; $f$: densidad o masa; $x_i$: datos; $n$: tamaño.
:::

:::formula[Ecuación de verosimilitud]
$$
\ell'(\hat{\theta}) = 0,\qquad \ell''(\hat{\theta}) < 0
$$

- $\ell$: log-verosimilitud; $\ell'$, $\ell''$: sus derivadas; $\hat{\theta}$: estimador.
:::

:::formula[Poisson]
$$
\hat{\lambda} = \bar{x} = \frac{1}{n}\sum_{i=1}^{n} x_i
$$

- $\lambda$: tasa de la Poisson; $\bar{x}$: media de los conteos.
:::

:::formula[Normalidad asintótica]
$$
\sqrt{n}\,(\hat{\theta} - \theta) \xrightarrow{d} \mathcal{N}\Big(0,\ \frac{1}{I(\theta)}\Big)
$$

- $I(\theta)$: información de Fisher por observación.
:::

:::formula[Sesgo del estimador de la tasa exponencial]
$$
\mathbb{E}\Big[\frac{n}{\sum X_i}\Big] = \frac{n}{n - 1}\lambda
$$

- $\lambda$: tasa; $n$: tamaño de muestra.
:::

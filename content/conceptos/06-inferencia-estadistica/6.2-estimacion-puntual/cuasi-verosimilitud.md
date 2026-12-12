---
id: cuasi-verosimilitud
titulo: Cuasi-verosimilitud
titulo_en: Quasi-likelihood
alias:
  - cuasi-Poisson
  - parámetro de dispersión
  - sobredispersión
modulo: 6
submodulo: '6.2'
orden: 33
nivel: avanzado
prerrequisitos:
  - m-estimadores
  - informacion-de-fisher
etiquetas:
  - inferencia
  - sobredispersión
  - ecuaciones de estimación
  - conteos
resumen: >
  Estima parámetros especificando solo la media y la relación entre varianza y media, sin una distribución
  completa. Con conteos sobredispersos conserva la estimación de Poisson y corrige sus errores estándar.
formula: 'U(\boldsymbol{\beta}) = \sum_{i=1}^{n}\frac{\partial\mu_i}{\partial\boldsymbol{\beta}}\,\frac{y_i - \mu_i}{\phi\,V(\mu_i)} = 0'
visualizacion:
  componente: LikelihoodLab
  parametros:
    modo: cuasi
    lambda: 4
    n: 40
    dispersion: 3
referencias:
  - clave: agresti
  - clave: wasserman
publicado: true
---

## Intuición

Un modelo de Poisson para el número de insectos por planta supone que la varianza de los conteos es igual a su media. En el campo casi nunca es así: unas plantas atraen muchos más insectos que otras y la varianza resulta varias veces mayor que la media. Este fenómeno se llama **sobredispersión**. La estimación de la media con el modelo de Poisson sigue siendo razonable, pero sus errores estándar son demasiado pequeños y los intervalos, demasiado optimistas.

La **cuasi-verosimilitud** mantiene la ecuación con la que Poisson estima la media, que solo usa la media y la forma de la varianza, y agrega un factor de dispersión $\phi$ que se estima con los datos. La estimación puntual no cambia; los errores estándar se multiplican por $\sqrt{\hat{\phi}}$. No hace falta proponer una distribución completa, solo cómo se relaciona la varianza con la media.

## Definición

:::definicion[Cuasi-verosimilitud]
Supongamos $\mathbb{E}[Y_i] = \mu_i(\boldsymbol{\beta})$ y $\operatorname{Var}(Y_i) = \phi\,V(\mu_i)$, con $V$ una función de varianza conocida y $\phi > 0$. El estimador de **cuasi-verosimilitud** resuelve la ecuación
$$
U(\boldsymbol{\beta}) = \sum_{i=1}^{n}\frac{\partial\mu_i}{\partial\boldsymbol{\beta}}\,\frac{y_i - \mu_i}{\phi\,V(\mu_i)} = 0,
$$
que no depende de $\phi$. La dispersión se estima con el estadístico de Pearson
$$
\hat{\phi} = \frac{1}{n - q}\sum_{i=1}^{n}\frac{(y_i - \hat{\mu}_i)^2}{V(\hat{\mu}_i)}.
$$
:::

Para conteos con media común $\lambda$ y $V(\mu) = \mu$ (cuasi-Poisson), la ecuación da $\hat{\lambda} = \bar{y}$, igual que Poisson, y el error estándar pasa de $\sqrt{\bar{y}/n}$ a $\sqrt{\hat{\phi}\,\bar{y}/n}$.

:::nota[Qué significa cada símbolo]
- $Y_i$, $y_i$: respuesta aleatoria y observada; $n$: número de observaciones.
- $\mu_i(\boldsymbol{\beta})$: media que depende de los parámetros $\boldsymbol{\beta}$; $\hat{\mu}_i$: media ajustada.
- $V(\mu)$: función de varianza; $\phi$: parámetro de dispersión; $\hat{\phi}$: su estimación.
- $U(\boldsymbol{\beta})$: función cuasi-score; $q$: número de parámetros de la media.
- $\lambda$: media común de los conteos; $\bar{y}$: media muestral.
:::

## Cómo usar la visualización

Se simulan muestras de 40 conteos con media 4 y varianza 3 veces la media. Para cada muestra se dibujan dos intervalos al 95 % para la media: el de Poisson y el de cuasi-verosimilitud. Los que no cubren la media verdadera aparecen en otro color; las lecturas acumulan la cobertura.

Experimentos sugeridos:

1. Reproducir: la cobertura de Poisson ronda el 74 % teórico (74.3 % con la semilla inicial), lejos del 95 %; la de cuasi-verosimilitud se acerca al 95 %.
2. Bajar la razón varianza entre media a 1: no hay sobredispersión y ambos intervalos cubren cerca del 95 %.
3. Bajar $n$ a 10 con razón 5: la dispersión estimada es muy variable y la cobertura cuasi también queda algo por debajo del nominal.

## Ejemplo

Insectos en 10 plantas: 0, 5, 1, 8, 2, 0, 6, 3, 1 y 4.

1. Media: $\hat{\lambda} = 30/10 = 3$, la misma con Poisson y con cuasi-Poisson.
2. Dispersión: $\sum (y_i - 3)^2/3 = 66/3 = 22$ y $\hat{\phi} = 22/9 = 2.44$.
3. Error estándar de Poisson: $\sqrt{3/10} = 0.548$; intervalo $3 \pm 1.07 = (1.93,\ 4.07)$.
4. Error estándar cuasi: $0.548\sqrt{2.44} = 0.856$; intervalo $3 \pm 1.68 = (1.32,\ 4.68)$.
5. La varianza observada es casi 2.5 veces la media: el intervalo de Poisson subestima la incertidumbre.

:::figura[Muestras de 10 conteos con media 3 y varianza 2.5 veces la media, como en el ejemplo: los intervalos de Poisson fallan con frecuencia.]{componente="LikelihoodLab"}
```yaml
modo: cuasi
lambda: 3
n: 10
dispersion: 2.5
```
:::

## Propiedades

- **Misma estimación puntual** que el modelo con $\phi = 1$; solo cambian los errores estándar.
- **Consistencia** si la media está bien especificada, aunque la varianza no lo esté del todo.
- **Se comporta como una verosimilitud:** $U$ tiene media cero y varianza igual a menos su derivada esperada, lo que permite pruebas y desviaciones análogas.
- **No es una verosimilitud de una distribución concreta** en general, así que no hay criterios como AIC en sentido estricto.

:::figura[Sin sobredispersión: con varianza igual a la media, los dos tipos de intervalo cubren cerca del 95 %.]{componente="LikelihoodLab"}
```yaml
modo: cuasi
lambda: 4
n: 40
dispersion: 1
```
:::

## Errores comunes

- **Ignorar la sobredispersión.** Los errores estándar de Poisson resultan demasiado pequeños y las pruebas rechazan de más.
- **Creer que corrige un modelo de la media equivocado.** Solo ajusta la varianza; si la media está mal especificada, el sesgo permanece.
- **Confiar en $\hat{\phi}$ con muy pocos datos.** Su variabilidad hace que la cobertura quede por debajo del nivel nominal.

:::figura[Diez conteos con varianza 5 veces la media: incluso la corrección cuasi queda por debajo del 95 % porque la dispersión estimada varía mucho.]{componente="LikelihoodLab"}
```yaml
modo: cuasi
lambda: 4
n: 10
dispersion: 5
```
:::

## Conexiones

La cuasi-verosimilitud es una ecuación de estimación como las de los [[m-estimadores]] y del [[metodo-generalizado-de-momentos]]. Imita la [[funcion-score]] de la [[maxima-verosimilitud]] y su varianza se relaciona con la [[informacion-de-fisher]]. Se aplica sobre todo a conteos de la [[distribucion-de-poisson]].

## Formulario

:::formula[Ecuación cuasi-score]
$$
\sum_{i=1}^{n}\frac{\partial\mu_i}{\partial\boldsymbol{\beta}}\,\frac{y_i - \mu_i}{\phi\,V(\mu_i)} = 0
$$

- $y_i$: respuesta $i$; $n$: número de observaciones; $\mu_i$: su media, que depende de $\boldsymbol{\beta}$; $V$: función de varianza, con $\operatorname{Var}(y_i) = \phi\,V(\mu_i)$; $\phi$: dispersión; $\boldsymbol{\beta}$: parámetros.
:::

:::formula[Dispersión de Pearson]
$$
\hat{\phi} = \frac{1}{n - q}\sum_{i=1}^{n}\frac{(y_i - \hat{\mu}_i)^2}{V(\hat{\mu}_i)}
$$

- $y_i$: respuestas; $n$: número de observaciones; $q$: número de parámetros de la media; $\hat{\mu}_i$: medias ajustadas; $V$: función de varianza.
:::

:::formula[Cuasi-Poisson con media común]
$$
\hat{\lambda} = \bar{y},\qquad \operatorname{ee}(\hat{\lambda}) = \sqrt{\frac{\hat{\phi}\,\bar{y}}{n}}
$$

- $\bar{y}$: media de los conteos; $n$: número de conteos; $\hat{\phi}$: dispersión estimada; $\operatorname{ee}$: error estándar.
:::

:::formula[Cobertura del intervalo de Poisson con sobredispersión]
$$
P\Big(|Z| \le \frac{1.96}{\sqrt{\phi}}\Big)
$$

- $Z$: normal estándar; $\phi$: dispersión, la razón entre la varianza y la media; 1.96: cuantil normal del intervalo al 95 %; con $\phi = 3$ da aproximadamente 0.74.
:::

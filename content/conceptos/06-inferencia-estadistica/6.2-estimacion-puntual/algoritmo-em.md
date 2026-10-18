---
id: algoritmo-em
titulo: Algoritmo EM
titulo_en: Expectation-maximization algorithm
alias:
  - esperanza-maximización
  - EM
  - algoritmo de esperanza y maximización
modulo: 6
submodulo: '6.2'
orden: 28
nivel: intermedio
prerrequisitos:
  - maxima-verosimilitud
  - mezclas-de-distribuciones
etiquetas:
  - inferencia
  - variables latentes
  - mezclas
  - algoritmos iterativos
resumen: >
  Maximiza la verosimilitud en modelos con datos faltantes o variables latentes alternando dos pasos:
  completar los datos con su valor esperado dado lo observado y maximizar como si estuvieran completos.
formula: 'Q(\theta \mid \theta_k) = \mathbb{E}_{Z \mid X,\, \theta_k}\big[\log f(X, Z;\, \theta)\big],\qquad \theta_{k+1} = \arg\max_\theta Q(\theta \mid \theta_k)'
visualizacion:
  componente: LikelihoodLab
  parametros:
    modo: em
    n: 300
    separacion: 3
referencias:
  - clave: bishop
    capitulo: '9'
  - clave: hastie-esl
    capitulo: '8'
  - clave: murphy
publicado: true
---

## Intuición

Un biólogo mide la longitud de 300 peces de un estanque donde conviven dos especies, pero no sabe a cuál pertenece cada pez. Si supiera la especie de cada uno, estimar la longitud media de cada especie sería trivial: promediar por grupo. Si conociera las medias de cada especie, podría calcular para cada pez la probabilidad de que sea de una u otra. Cada problema es fácil si se resuelve el otro.

El **algoritmo EM** aprovecha esa circularidad. Parte de una conjetura de los parámetros y alterna: en el paso E (esperanza) asigna a cada pez una probabilidad de pertenecer a cada especie; en el paso M (maximización) recalcula los parámetros con promedios ponderados por esas probabilidades. Cada vuelta mejora la verosimilitud o la deja igual, de modo que el algoritmo sube por la colina de la verosimilitud sin necesidad de derivadas segundas.

## Definición

:::definicion[Algoritmo EM]
Sean $X$ los datos observados, $Z$ los datos faltantes o latentes y $f(x, z;\, \theta)$ la densidad de los datos completos. A partir de $\theta_0$, se repite:

1. **Paso E:** calcular $Q(\theta \mid \theta_k) = \mathbb{E}\big[\log f(X, Z;\, \theta) \mid X,\ \theta_k\big]$.
2. **Paso M:** $\theta_{k+1} = \arg\max_\theta Q(\theta \mid \theta_k)$.

hasta que el cambio en $\theta$ o en $\ell(\theta)$ sea menor que una tolerancia.
:::

Para una mezcla de dos normales con peso $\pi$, medias $\mu_1, \mu_2$ y desviaciones $\sigma_1, \sigma_2$, el paso E calcula las **responsabilidades**
$$
r_i = \frac{\pi\,\phi(x_i;\, \mu_1, \sigma_1)}{\pi\,\phi(x_i;\, \mu_1, \sigma_1) + (1 - \pi)\,\phi(x_i;\, \mu_2, \sigma_2)},
$$
y el paso M actualiza $\pi = \frac{1}{n}\sum r_i$, $\mu_1 = \frac{\sum r_i x_i}{\sum r_i}$, $\mu_2 = \frac{\sum (1 - r_i)x_i}{\sum (1 - r_i)}$, y las varianzas como promedios ponderados de los cuadrados de las desviaciones.

:::nota[Qué significa cada símbolo]
- $X$: datos observados; $Z$: datos latentes (en la mezcla, el componente de cada punto).
- $f(x, z;\, \theta)$: densidad de los datos completos; $\theta$: parámetros; $\theta_k$: valor en la iteración $k$.
- $Q(\theta \mid \theta_k)$: log-verosimilitud completa esperada.
- $\pi$: peso del componente 1; $\mu_j$, $\sigma_j$: media y desviación del componente $j$.
- $\phi(x;\, \mu, \sigma)$: densidad normal; $r_i$: responsabilidad del componente 1 para el punto $x_i$; $n$: tamaño.
:::

## Cómo usar la visualización

Se simulan 300 datos de una mezcla con 40 % de una normal centrada en -1.5 y 60 % de una centrada en 1.5. A la izquierda, el histograma con los dos componentes ponderados y la mezcla de la iteración actual; a la derecha, la log-verosimilitud en cada iteración. El inicio es deliberadamente malo: medias juntas y pesos iguales.

Experimentos sugeridos:

1. Reproducir: como el arranque es casi simétrico, durante unas diez iteraciones la log-verosimilitud sube muy poco; después los componentes se separan, la log-verosimilitud da un salto y al final se estabiliza.
2. Subir la separación a 6: los grupos se distinguen fácilmente y el algoritmo converge en pocas iteraciones.
3. Bajar la separación a 1: los grupos se traslapan, la convergencia es lenta y las estimaciones son inestables.

## Ejemplo

Un paso de EM con tres datos, 1, 2 y 3, desde $\pi = 0.5$, $\mu_1 = 0$, $\mu_2 = 4$ y $\sigma_1 = \sigma_2 = 1$. Para simplificar, en este ejemplo las desviaciones se mantienen fijas en 1 y solo se actualizan el peso y las medias.

1. Densidades normales: $\phi(1;\, 0, 1) = 0.2420$ y $\phi(1;\, 4, 1) = 0.0044$.
2. Responsabilidades: $r_1 = 0.2420/(0.2420 + 0.0044) = 0.982$; por simetría $r_2 = 0.5$ y $r_3 = 0.018$.
3. Peso: $\pi = (0.982 + 0.5 + 0.018)/3 = 0.5$.
4. Media 1: $\mu_1 = (0.982 \times 1 + 0.5 \times 2 + 0.018 \times 3)/1.5 = 2.036/1.5 = 1.357$.
5. Media 2: $\mu_2 = (0.018 \times 1 + 0.5 \times 2 + 0.982 \times 3)/1.5 = 3.964/1.5 = 2.643$.
6. Las medias se acercaron a los datos, y la log-verosimilitud aumentó.

:::figura[Cincuenta datos de dos grupos bien separados: el algoritmo identifica los grupos en pocas iteraciones.]{componente="LikelihoodLab"}
```yaml
modo: em
n: 50
separacion: 4
```
:::

## Propiedades

- **Monotonía:** $\ell(\theta_{k+1}) \ge \ell(\theta_k)$ en cada iteración.
- **Convergencia** a un punto estacionario de la verosimilitud, que puede ser un máximo local.
- **Velocidad lineal:** más lenta que Newton-Raphson, y tanto más lenta cuanto mayor es la proporción de información faltante.
- **Sencillez:** cada paso M suele tener solución explícita, y los parámetros se mantienen en su espacio (pesos entre 0 y 1, varianzas positivas).
- **No da errores estándar** directamente; se obtienen con la información observada o con remuestreo.

:::figura[Mil datos con separación 2: la log-verosimilitud nunca baja de una iteración a la siguiente, aunque su ritmo de mejora cambia.]{componente="LikelihoodLab"}
```yaml
modo: em
n: 1000
separacion: 2
```
:::

## Errores comunes

- **Suponer que encuentra el máximo global.** Depende del inicio; se recomienda correrlo desde varios puntos.
- **Olvidar la degeneración.** Si una varianza se colapsa sobre un solo dato, la verosimilitud crece sin límite; hace falta un piso para las varianzas o una penalización.
- **Interpretar las responsabilidades como certezas.** Son probabilidades de pertenencia bajo el modelo ajustado, no clasificaciones.

:::figura[Separación 1 con 200 datos: los grupos se traslapan tanto que la mezcla ajustada apenas se distingue de una sola normal.]{componente="LikelihoodLab"}
```yaml
modo: em
n: 200
separacion: 1
```
:::

## Conexiones

El algoritmo EM es un método de [[maximizacion-numerica-de-la-verosimilitud]] para la [[maxima-verosimilitud]] en [[mezclas-de-distribuciones]] y otros modelos con variables latentes. Usa responsabilidades análogas a las probabilidades posteriores del [[teorema-de-bayes]] y su monotonía se prueba con la [[log-verosimilitud]].

## Formulario

:::formula[Paso E]
$$
Q(\theta \mid \theta_k) = \mathbb{E}\big[\log f(X, Z;\, \theta) \mid X,\ \theta_k\big]
$$

- $X$: observados; $Z$: latentes; $\theta_k$: parámetros actuales; $f$: densidad completa.
:::

:::formula[Paso M]
$$
\theta_{k+1} = \arg\max_\theta Q(\theta \mid \theta_k)
$$

- $\theta_{k+1}$: parámetros actualizados.
:::

:::formula[Responsabilidad en una mezcla de dos normales]
$$
r_i = \frac{\pi\,\phi(x_i;\, \mu_1, \sigma_1)}{\pi\,\phi(x_i;\, \mu_1, \sigma_1) + (1 - \pi)\,\phi(x_i;\, \mu_2, \sigma_2)}
$$

- $\pi$: peso del componente 1; $\phi$: densidad normal; $\mu_j$, $\sigma_j$: parámetros del componente $j$; $x_i$: dato.
:::

:::formula[Actualización de las medias]
$$
\mu_1 = \frac{\sum_i r_i x_i}{\sum_i r_i},\qquad \mu_2 = \frac{\sum_i (1 - r_i)x_i}{\sum_i (1 - r_i)}
$$

- $r_i$: responsabilidades del paso E.
:::

:::formula[Monotonía]
$$
\ell(\theta_{k+1}) \ge \ell(\theta_k)
$$

- $\ell$: log-verosimilitud de los datos observados.
:::

:::formula[Actualización de las varianzas]
$$
\sigma_1^2 = \frac{\sum_i r_i (x_i - \mu_1)^2}{\sum_i r_i},\qquad \sigma_2^2 = \frac{\sum_i (1 - r_i)(x_i - \mu_2)^2}{\sum_i (1 - r_i)}
$$

- $r_i$: responsabilidades; $\mu_1$, $\mu_2$: medias actualizadas.
:::

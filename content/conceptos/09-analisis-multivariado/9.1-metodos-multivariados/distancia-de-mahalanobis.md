---
id: distancia-de-mahalanobis
titulo: Distancia de Mahalanobis
titulo_en: Mahalanobis distance
alias:
  - distancia estadística
  - distancia generalizada
modulo: 9
submodulo: '9.1'
orden: 2
nivel: intermedio
prerrequisitos:
  - vector-de-medias-y-matriz-de-covarianza-muestral
  - distribucion-chi-cuadrada
relaciones:
  - tipo: caso-particular
    id: distancia-de-mahalanobis-en-la-normal-multivariada
  - tipo: relacionado
    id: elipses-de-confianza
etiquetas:
  - distancia
  - datos atípicos
  - matriz de covarianza
  - elipses
resumen: >
  Distancia de un punto al centro de una nube de datos que toma en cuenta la dispersión y la
  correlación de las variables: mide cuántas desviaciones estándar se aleja el punto en la
  dirección en que se aleja.
formula: 'D(\mathbf{x}) = \sqrt{(\mathbf{x} - \bar{\mathbf{x}})^\top \mathbf{S}^{-1} (\mathbf{x} - \bar{\mathbf{x}})}'
visualizacion:
  componente: MultivariateDataViz
  parametros:
    modo: mahalanobis
    n: 120
    semilla: 1
referencias:
  - clave: hastie-esl
publicado: true
---

## Intuición

En una población de adultos, medir 1.90 m de estatura y pesar 95 kg es poco común pero coherente: las personas altas suelen pesar más. Medir 1.55 m y pesar 95 kg está más o menos igual de lejos del promedio si se mide con regla, y sin embargo es mucho más raro, porque va en contra de la relación entre las dos variables. La distancia euclidiana no ve esa diferencia; la **distancia de Mahalanobis** sí.

La idea es medir la distancia en las unidades naturales de la nube. Primero se transforman los datos para que cada dirección tenga varianza 1 y no haya correlaciones; en ese espacio la nube es redonda y la distancia euclidiana ya es justa. Visto en las coordenadas originales, los puntos a la misma distancia de Mahalanobis forman elipses con la forma de la nube: alejarse a lo largo de la nube cuesta poco y alejarse a través de ella cuesta mucho.

## Definición

:::definicion[Distancia de Mahalanobis]
Para una muestra con vector de medias $\bar{\mathbf{x}}$ y matriz de covarianza $\mathbf{S}$ invertible, la distancia de Mahalanobis de un punto $\mathbf{x}$ al centro es
$$
D(\mathbf{x}) = \sqrt{(\mathbf{x} - \bar{\mathbf{x}})^\top \mathbf{S}^{-1} (\mathbf{x} - \bar{\mathbf{x}})},
$$
y entre dos puntos, $D(\mathbf{x}, \mathbf{y}) = \sqrt{(\mathbf{x} - \mathbf{y})^\top \mathbf{S}^{-1} (\mathbf{x} - \mathbf{y})}$. Con la población se usa $\boldsymbol{\mu}$ y $\boldsymbol{\Sigma}$ en lugar de $\bar{\mathbf{x}}$ y $\mathbf{S}$.
:::

Los puntos con $D(\mathbf{x}) = c$ forman un elipsoide centrado en $\bar{\mathbf{x}}$ cuyos ejes son los vectores propios de $\mathbf{S}$, con semiejes $c\sqrt{\lambda_k}$. Si los datos vienen de una normal con parámetros conocidos, $D^2$ tiene distribución ji cuadrada con $p$ grados de libertad.

:::figura[Un punto en $(3.2,\ 2.6)$, lejos del centro con regla (distancia euclidiana 4.45), está a lo largo de la nube: su distancia de Mahalanobis es solo 2.54, y en una normal 96 % de los puntos estaría más cerca.]{componente="MultivariateDataViz"}
```yaml
modo: mahalanobis
n: 120
puntos:
  - [3.2, 2.6]
semilla: 1
```
:::

:::nota[Qué significa cada símbolo]
- $\mathbf{x}$, $\mathbf{y}$: puntos con $p$ coordenadas; $p$: número de variables.
- $\bar{\mathbf{x}}$, $\mathbf{S}$: vector de medias y matriz de covarianza muestral; $\mathbf{S}^{-1}$: su inversa.
- $\boldsymbol{\mu}$, $\boldsymbol{\Sigma}$: los mismos objetos en la población.
- $\top$: transpuesta; $\lVert \cdot \rVert$: distancia euclidiana.
- $D$: distancia de Mahalanobis; $c$: un valor de esa distancia.
- $\lambda_k$: valores propios de $\mathbf{S}$; $\mathbf{L}$: factor de Cholesky, con $\mathbf{S} = \mathbf{L}\mathbf{L}^\top$.
- $\mathbf{z}$: punto transformado, $\mathbf{z} = \mathbf{L}^{-1}(\mathbf{x} - \bar{\mathbf{x}})$.
- $\chi^2_p$: distribución ji cuadrada con $p$ grados de libertad; $P$: probabilidad.
:::

## Cómo usar la visualización

La nube son 120 observaciones de dos variables con correlación positiva. Las elipses verdes son los puntos a distancia de Mahalanobis 1, 2 y 3 del centro, calculadas con $\bar{\mathbf{x}}$ y $\mathbf{S}$ de la muestra; los círculos punteados son las mismas distancias euclidianas. Los dos puntos se pueden arrastrar; para cada uno se lee su distancia euclidiana, su distancia de Mahalanobis y la fracción de una normal que quedaría más cerca, $1 - e^{-D^2/2}$.

Con la semilla inicial, el punto amarillo en $(2,\ 1.2)$ está a 2.66 en distancia euclidiana y a 1.69 en Mahalanobis; el naranja en $(1.2,\ -2)$ está más cerca con regla, a 2.38, pero a 5.69 en Mahalanobis, porque va contra la correlación. Arrastra los puntos a lo largo y a través de la nube y compara.

## Ejemplo

Dos variables tienen media $\boldsymbol{\mu} = (0, 0)$ y matriz de covarianza
$$
\boldsymbol{\Sigma} = \begin{pmatrix} 4 & 2 \\ 2 & 3 \end{pmatrix}, \qquad \boldsymbol{\Sigma}^{-1} = \frac{1}{8}\begin{pmatrix} 3 & -2 \\ -2 & 4 \end{pmatrix},
$$
porque $\det \boldsymbol{\Sigma} = 4 \cdot 3 - 2 \cdot 2 = 8$. Se comparan los puntos $\mathbf{a} = (2, 1)$ y $\mathbf{b} = (2, -1)$, ambos a distancia euclidiana $\sqrt{5} = 2.24$ del centro.

1. Para $\mathbf{a}$: $D^2 = \tfrac{1}{8}\big(3 \cdot 2^2 - 2 \cdot 2 \cdot 2 \cdot 1 + 4 \cdot 1^2\big) = \tfrac{1}{8}(12 - 8 + 4) = 1$, así que $D = 1$.
2. Para $\mathbf{b}$: $D^2 = \tfrac{1}{8}\big(12 + 8 + 4\big) = 3$, así que $D = \sqrt{3} = 1.73$.
3. En una normal con esos parámetros, $P(D^2 \le 1) = 1 - e^{-1/2} = 0.39$ y $P(D^2 \le 3) = 1 - e^{-3/2} = 0.78$.

El punto $\mathbf{b}$ es más inusual: va en contra de la correlación positiva.

:::figura[El ejemplo: con la media y la covarianza de la población, el punto $(2, 1)$ queda sobre la elipse de distancia 1 y el punto $(2, -1)$, igual de lejos con regla, a distancia 1.73.]{componente="MultivariateDataViz"}
```yaml
modo: mahalanobis
n: 200
media: [0, 0]
covarianza:
  - [4, 2]
  - [2, 3]
usarPoblacion: true
puntos:
  - [2, 1]
  - [2, -1]
semilla: 3
```
:::

## Propiedades

- **Distancia euclidiana tras blanquear:** con $\mathbf{S} = \mathbf{L}\mathbf{L}^\top$ y $\mathbf{z} = \mathbf{L}^{-1}(\mathbf{x} - \bar{\mathbf{x}})$, se cumple $D(\mathbf{x}) = \lVert \mathbf{z} \rVert$; la transformación vuelve la nube esférica.
- **Invarianza a escala:** si se cambian las unidades de una variable, o se aplica cualquier transformación lineal invertible a los datos, la distancia de Mahalanobis no cambia.
- **Caso independiente:** si $\mathbf{S}$ es diagonal, $D^2 = \sum_j (x_j - \bar{x}_j)^2 / s_{jj}$, la suma de los cuadrados de las puntuaciones $z$.
- **Distribución:** para datos normales con parámetros conocidos, $D^2 \sim \chi^2_p$; las elipses de distancia 1, 2 y 3 contienen, en dos dimensiones, 39.3 %, 86.5 % y 98.9 % de la población.

:::figura[Con 300 observaciones normales, las elipses de distancia 1, 2 y 3 contienen 41.0 %, 89.0 % y 96.7 % de la muestra, cerca de los valores teóricos 39.3 %, 86.5 % y 98.9 %.]{componente="MultivariateDataViz"}
```yaml
modo: mahalanobis
n: 300
semilla: 4
puntos:
  - [2.6, 1.4]
```
:::

## Errores comunes

- **Buscar datos atípicos con la distancia euclidiana.** Un punto puede estar cerca del centro con regla y ser muy raro porque contradice la correlación.
- **Usar media y covarianza contaminadas por los propios atípicos.** Los valores extremos inflan $\mathbf{S}$ y esconden su propia lejanía; se usan estimadores robustos.
- **Aplicarla con $\mathbf{S}$ singular o casi singular.** Si hay más variables que observaciones, o variables casi redundantes, la inversa no existe o amplifica el ruido.

:::figura[En la misma muestra, la observación en $(-0.14,\ -1.93)$ está a solo 2.01 del centro con regla, menos que el punto naranja en $(2.6,\ 1.4)$, a 2.89; pero su distancia de Mahalanobis es cercana a 3.6, la mayor de las 300 observaciones, contra 1.96 del naranja.]{componente="MultivariateDataViz"}
```yaml
modo: mahalanobis
n: 300
semilla: 4
puntos:
  - [-0.14, -1.93]
  - [2.6, 1.4]
```
:::

## Conexiones

La distancia de Mahalanobis usa el vector de medias y la [[vector-de-medias-y-matriz-de-covarianza-muestral|matriz de covarianza muestral]], y bajo normalidad su cuadrado sigue una [[distribucion-chi-cuadrada]]. Es la versión con datos de la [[distancia-de-mahalanobis-en-la-normal-multivariada]], y sus curvas de nivel son las [[elipses-de-confianza]]. La [[t-cuadrada-de-hotelling]] es la distancia de Mahalanobis entre la media muestral y una media hipotética, escalada por $n$.

## Formulario

:::formula[Distancia al centro]
$$
D(\mathbf{x}) = \sqrt{(\mathbf{x} - \bar{\mathbf{x}})^\top \mathbf{S}^{-1} (\mathbf{x} - \bar{\mathbf{x}})}
$$

- $\mathbf{x}$: punto; $\bar{\mathbf{x}}$: vector de medias; $\mathbf{S}^{-1}$: inversa de la matriz de covarianza; $\top$: transpuesta.
:::

:::formula[Distancia entre dos puntos]
$$
D(\mathbf{x}, \mathbf{y}) = \sqrt{(\mathbf{x} - \mathbf{y})^\top \mathbf{S}^{-1} (\mathbf{x} - \mathbf{y})}
$$

- $\mathbf{x}$, $\mathbf{y}$: los dos puntos; $\mathbf{S}$: matriz de covarianza que define la escala.
:::

:::formula[Blanqueo]
$$
D(\mathbf{x}) = \lVert \mathbf{L}^{-1}(\mathbf{x} - \bar{\mathbf{x}}) \rVert, \qquad \mathbf{S} = \mathbf{L}\mathbf{L}^\top
$$

- $\mathbf{L}$: factor de Cholesky de $\mathbf{S}$; $\lVert \cdot \rVert$: distancia euclidiana.
:::

:::formula[Caso diagonal]
$$
D^2(\mathbf{x}) = \sum_{j=1}^{p} \frac{(x_j - \bar{x}_j)^2}{s_{jj}}
$$

- $x_j$, $\bar{x}_j$: coordenada $j$ del punto y de la media; $s_{jj}$: varianza de la variable $j$; $p$: número de variables.
:::

:::formula[Distribución bajo normalidad]
$$
D^2 \sim \chi^2_p, \qquad P(D^2 \le c^2) = 1 - e^{-c^2/2} \ \text{ si } p = 2
$$

- $\chi^2_p$: ji cuadrada con $p$ grados de libertad; $c$: radio de Mahalanobis; vale con $\boldsymbol{\mu}$ y $\boldsymbol{\Sigma}$ conocidas.
:::

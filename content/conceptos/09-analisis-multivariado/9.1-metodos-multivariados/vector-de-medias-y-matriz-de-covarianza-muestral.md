---
id: vector-de-medias-y-matriz-de-covarianza-muestral
titulo: Vector de medias y matriz de covarianza muestral
titulo_en: Sample mean vector and sample covariance matrix
alias:
  - media muestral multivariada
  - matriz de varianzas y covarianzas muestral
  - matriz S
modulo: 9
submodulo: '9.1'
orden: 1
nivel: intermedio
prerrequisitos:
  - covarianza-muestral
  - matriz-de-covarianza
relaciones:
  - tipo: relacionado
    id: matriz-de-correlacion
  - tipo: relacionado
    id: distribucion-de-wishart
etiquetas:
  - datos multivariados
  - vector de medias
  - matriz de covarianza
  - estimación
resumen: >
  Resúmenes básicos de una muestra con varias variables: el vector que reúne la media de cada
  variable y la matriz que reúne sus varianzas y las covarianzas entre cada par.
formula: '\bar{\mathbf{x}} = \frac{1}{n}\sum_{i=1}^{n} \mathbf{x}_i, \qquad \mathbf{S} = \frac{1}{n-1}\sum_{i=1}^{n} (\mathbf{x}_i - \bar{\mathbf{x}})(\mathbf{x}_i - \bar{\mathbf{x}})^\top'
visualizacion:
  componente: MultivariateDataViz
  parametros:
    modo: medias
    n: 150
    semilla: 1
referencias:
  - clave: hastie-esl
publicado: true
---

## Intuición

Cuando se mide una sola cosa de cada persona, por ejemplo su estatura, dos números resumen bien la muestra: la media dice dónde está el centro y la varianza cuánto se dispersan los datos. Si de cada persona se miden tres cosas, estatura, peso y edad, cada observación es un punto en el espacio y la muestra es una nube. El centro de la nube es un punto, el **vector de medias**, cuya coordenada en cada eje es la media de esa variable.

La dispersión ya no cabe en un número. La nube puede estar estirada en una dirección diagonal porque las personas altas suelen pesar más; esa forma la describen las varianzas de cada variable junto con las covarianzas de cada par. Todas ellas se acomodan en la **matriz de covarianza muestral**: en la diagonal, las varianzas; fuera de ella, las covarianzas. Sus direcciones principales, que muestra la visualización como flechas, señalan hacia dónde se alarga la nube.

## Definición

:::definicion[Vector de medias y matriz de covarianza muestral]
Sean $\mathbf{x}_1, \dots, \mathbf{x}_n$ observaciones de $p$ variables, cada una un vector $\mathbf{x}_i = (x_{i1}, \dots, x_{ip})^\top$. El **vector de medias muestral** es
$$
\bar{\mathbf{x}} = \frac{1}{n}\sum_{i=1}^{n} \mathbf{x}_i,
$$
cuya coordenada $j$ es la media $\bar{x}_j$ de la variable $j$. La **matriz de covarianza muestral** es la matriz $p \times p$
$$
\mathbf{S} = \frac{1}{n-1}\sum_{i=1}^{n} (\mathbf{x}_i - \bar{\mathbf{x}})(\mathbf{x}_i - \bar{\mathbf{x}})^\top,
$$
cuya entrada $(j, k)$ es la covarianza muestral $s_{jk} = \frac{1}{n-1}\sum_i (x_{ij} - \bar{x}_j)(x_{ik} - \bar{x}_k)$; en la diagonal, $s_{jj}$ es la varianza muestral de la variable $j$.
:::

Si las observaciones son independientes y vienen de una distribución con vector de medias $\boldsymbol{\mu}$ y matriz de covarianza $\boldsymbol{\Sigma}$, entonces $\mathbb{E}[\bar{\mathbf{x}}] = \boldsymbol{\mu}$ y $\mathbb{E}[\mathbf{S}] = \boldsymbol{\Sigma}$: ambos son estimadores insesgados. El divisor $n - 1$ es el que logra que $\mathbf{S}$ sea insesgada.

:::figura[Con solo 10 observaciones de la misma población, las estimaciones están lejos de los valores reales: las varianzas muestrales son 2.26, 1.64 y 0.23, contra 1.5, 1.2 y 0.6, y las flechas de S no coinciden con los ejes punteados de Σ.]{componente="MultivariateDataViz"}
```yaml
modo: medias
n: 10
semilla: 1
```
:::

:::nota[Qué significa cada símbolo]
- $n$: número de observaciones; $p$: número de variables.
- $\mathbf{x}_i$: vector de las $p$ mediciones de la observación $i$; $x_{ij}$: su valor en la variable $j$.
- $\bar{\mathbf{x}}$: vector de medias muestral; $\bar{x}_j$: media de la variable $j$.
- $\mathbf{S}$: matriz de covarianza muestral; $s_{jk}$: su entrada en la fila $j$ y la columna $k$.
- $\top$: transpuesta, que convierte un vector columna en renglón.
- $\boldsymbol{\mu}$, $\boldsymbol{\Sigma}$: vector de medias y matriz de covarianza de la población; $\mathbb{E}$: esperanza.
- $\mathbf{R}$: matriz de correlación muestral; $\mathbf{D}$: matriz diagonal con las varianzas $s_{jj}$.
- $\mathbf{a}$: vector de coeficientes de una combinación lineal.
:::

## Cómo usar la visualización

La escena 3D muestra observaciones de tres variables que llegan de una en una desde una población normal con medias 0 y varianzas 1.5, 1.2 y 0.6. El punto amarillo es el vector de medias muestral; las flechas de colores son las direcciones principales de $\mathbf{S}$, de dos desviaciones estándar de largo, y las punteadas las de $\boldsymbol{\Sigma}$. Debajo están las dos matrices, sombreadas según el tamaño de cada entrada. La escena gira al arrastrarla o con los controles de ángulo.

Con la semilla inicial, a las 30 observaciones el vector de medias es $(0.06,\ -0.25,\ -0.23)$; con las 150, $(0.04,\ -0.02,\ -0.06)$, y las varianzas muestrales son 1.57, 1.25 y 0.68. Observa cómo las flechas se alinean con las punteadas al crecer $n$.

## Ejemplo

Cuatro estudiantes tienen calificaciones en matemáticas, física y química: $(6, 7, 5)$, $(8, 9, 7)$, $(5, 6, 6)$ y $(9, 8, 10)$.

1. Vector de medias: $\bar{\mathbf{x}} = \big(\tfrac{28}{4},\ \tfrac{30}{4},\ \tfrac{28}{4}\big) = (7,\ 7.5,\ 7)$.
2. Desviaciones respecto a la media: matemáticas $(-1, 1, -2, 2)$, física $(-0.5, 1.5, -1.5, 0.5)$ y química $(-2, 0, -1, 3)$.
3. Varianzas: $s_{11} = (1 + 1 + 4 + 4)/3 = 3.33$, $s_{22} = (0.25 + 2.25 + 2.25 + 0.25)/3 = 1.67$ y $s_{33} = (4 + 0 + 1 + 9)/3 = 4.67$.
4. Covarianzas: $s_{12} = (0.5 + 1.5 + 3 + 1)/3 = 2$, $s_{13} = (2 + 0 + 2 + 6)/3 = 3.33$ y $s_{23} = (1 + 0 + 1.5 + 1.5)/3 = 1.33$.
5. Así,
$$
\mathbf{S} = \begin{pmatrix} 3.33 & 2 & 3.33 \\ 2 & 1.67 & 1.33 \\ 3.33 & 1.33 & 4.67 \end{pmatrix}.
$$

Todas las covarianzas son positivas: a quien le va bien en una materia tiende a irle bien en las otras.

:::figura[El ejemplo de las calificaciones, centrado en el vector de medias $(7, 7.5, 7)$: la flecha más larga de S, la dirección en que la nube se estira, apunta hacia donde suben las tres materias a la vez.]{componente="MultivariateDataViz"}
```yaml
modo: medias
nombres: [matemáticas, física, química]
datos:
  - [6, 7, 5]
  - [8, 9, 7]
  - [5, 6, 6]
  - [9, 8, 10]
contexto: Cada punto es un estudiante; la escena está centrada en el vector de medias.
```
:::

## Propiedades

- **Simetría y semidefinición:** $\mathbf{S}$ es simétrica y semidefinida positiva, porque para todo vector $\mathbf{a}$, $\mathbf{a}^\top \mathbf{S} \mathbf{a}$ es la varianza muestral de la combinación $\mathbf{a}^\top \mathbf{x}$, que no puede ser negativa.
- **Singularidad con pocos datos:** las desviaciones $\mathbf{x}_i - \bar{\mathbf{x}}$ suman cero, así que $\mathbf{S}$ tiene rango a lo más $n - 1$. Si $n \le p$, $\mathbf{S}$ es singular y no tiene inversa.
- **Combinaciones lineales:** la combinación $\mathbf{a}^\top \mathbf{x}$ tiene media muestral $\mathbf{a}^\top \bar{\mathbf{x}}$ y varianza muestral $\mathbf{a}^\top \mathbf{S} \mathbf{a}$.
- **Relación con la correlación:** $\mathbf{R} = \mathbf{D}^{-1/2} \mathbf{S} \mathbf{D}^{-1/2}$, donde $\mathbf{D}$ tiene en la diagonal las varianzas.
- **Varianza total:** la traza de $\mathbf{S}$, la suma de las varianzas, mide la dispersión total de la nube.

:::figura[Tres observaciones en tres variables: las desviaciones caben en un plano y una de las direcciones principales tiene varianza 0, así que la matriz S es singular.]{componente="MultivariateDataViz"}
```yaml
modo: medias
datos:
  - [1, 0, 2]
  - [0, 1, 1]
  - [2, 2, 0]
```
:::

## Errores comunes

- **Dividir entre $n$ sin advertirlo.** Con $n$ en el divisor se obtiene el estimador de máxima verosimilitud bajo normalidad, que es sesgado; muchos programas usan $n - 1$ y otros $n$.
- **Comparar covarianzas de variables con escalas distintas.** Una covarianza grande puede deberse solo a que las variables se miden en unidades grandes; para comparar la fuerza de la relación se usa la correlación.
- **Invertir $\mathbf{S}$ con pocas observaciones.** Si $n \le p$ la inversa no existe, y si $n$ apenas supera a $p$ la inversa es muy inestable.

:::figura[Variables con varianzas 4, 1 y 0.25: con 150 observaciones, las covarianzas muestrales son 1.59 entre las dos primeras y 0.23 entre las dos últimas, pero sus correlaciones son 0.68 y 0.39. El tamaño de la covarianza depende de las escalas.]{componente="MultivariateDataViz"}
```yaml
modo: medias
n: 150
covarianza:
  - [4, 1.2, 0.4]
  - [1.2, 1, 0.2]
  - [0.4, 0.2, 0.25]
semilla: 2
```
:::

## Conexiones

El vector de medias y la matriz $\mathbf{S}$ generalizan la media, la [[covarianza-muestral]] y la varianza a varias variables, y estiman la [[matriz-de-covarianza]] de la población. Normalizando $\mathbf{S}$ se obtiene la [[matriz-de-correlacion]], y bajo normalidad $(n - 1)\mathbf{S}$ sigue una [[distribucion-de-wishart]]. Con ellos se construyen la [[distancia-de-mahalanobis]] y la [[t-cuadrada-de-hotelling]].

## Formulario

:::formula[Vector de medias]
$$
\bar{\mathbf{x}} = \frac{1}{n}\sum_{i=1}^{n} \mathbf{x}_i
$$

- $\mathbf{x}_i$: vector de $p$ mediciones de la observación $i$; $n$: número de observaciones.
- $\bar{\mathbf{x}}$: vector cuya coordenada $j$ es la media de la variable $j$.
:::

:::formula[Matriz de covarianza muestral]
$$
\mathbf{S} = \frac{1}{n-1}\sum_{i=1}^{n} (\mathbf{x}_i - \bar{\mathbf{x}})(\mathbf{x}_i - \bar{\mathbf{x}})^\top
$$

- $(\mathbf{x}_i - \bar{\mathbf{x}})(\mathbf{x}_i - \bar{\mathbf{x}})^\top$: matriz $p \times p$ con los productos de las desviaciones de la observación $i$; $\top$: transpuesta.
:::

:::formula[Entrada de la matriz]
$$
s_{jk} = \frac{1}{n-1}\sum_{i=1}^{n} (x_{ij} - \bar{x}_j)(x_{ik} - \bar{x}_k)
$$

- $x_{ij}$: valor de la variable $j$ en la observación $i$; $\bar{x}_j$: media de la variable $j$.
- $s_{jj}$ es la varianza de la variable $j$ y $s_{jk}$, con $j \ne k$, la covarianza entre $j$ y $k$.
:::

:::formula[Combinación lineal]
$$
\overline{\mathbf{a}^\top \mathbf{x}} = \mathbf{a}^\top \bar{\mathbf{x}}, \qquad s^2_{\mathbf{a}^\top \mathbf{x}} = \mathbf{a}^\top \mathbf{S}\, \mathbf{a}
$$

- $\mathbf{a}$: vector de $p$ coeficientes; $\mathbf{a}^\top \mathbf{x}$: combinación de las variables con esos coeficientes.
- $s^2$: varianza muestral de la combinación.
:::

:::formula[Correlación a partir de la covarianza]
$$
\mathbf{R} = \mathbf{D}^{-1/2} \mathbf{S}\, \mathbf{D}^{-1/2}
$$

- $\mathbf{D}$: matriz diagonal con las varianzas $s_{11}, \dots, s_{pp}$; $\mathbf{R}$: matriz de correlación muestral.
:::

:::formula[Insesgamiento]
$$
\mathbb{E}[\bar{\mathbf{x}}] = \boldsymbol{\mu}, \qquad \mathbb{E}[\mathbf{S}] = \boldsymbol{\Sigma}
$$

- $\boldsymbol{\mu}$, $\boldsymbol{\Sigma}$: vector de medias y matriz de covarianza de la población; $\mathbb{E}$: esperanza.
- Vale para observaciones independientes con la misma distribución.
:::

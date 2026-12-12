---
id: analisis-de-componentes-principales
titulo: Análisis de componentes principales (PCA)
titulo_en: Principal component analysis
alias:
  - PCA
  - ACP
  - componentes principales
  - transformación de Karhunen-Loève
modulo: 9
submodulo: '9.1'
orden: 4
nivel: intermedio
prerrequisitos:
  - vector-de-medias-y-matriz-de-covarianza-muestral
  - proyeccion-ortogonal
relaciones:
  - tipo: relacionado
    id: estandarizacion
  - tipo: relacionado
    id: aproximacion-de-bajo-rango
etiquetas:
  - reducción de dimensión
  - vectores propios
  - varianza
  - proyección
  - análisis multivariado
resumen: >
  Cambia las variables por combinaciones lineales no correlacionadas, ordenadas de mayor a menor
  varianza, para describir los datos con pocas direcciones que conservan casi toda su variación.
formula: '\mathbf{S}\,\mathbf{v}_k = \lambda_k \mathbf{v}_k, \qquad z_{ik} = \mathbf{v}_k^\top (\mathbf{x}_i - \bar{\mathbf{x}})'
visualizacion:
  componente: MultivariateDataViz
  parametros:
    modo: pca
    n: 150
    semilla: 1
referencias:
  - clave: hastie-esl
  - clave: james-isl
  - clave: bishop
publicado: true
---

## Intuición

Una nube de puntos en tres dimensiones casi nunca ocupa el espacio por igual. Suele parecerse a un disco o a un puro: alargada en una dirección, algo extendida en otra y delgada en la tercera. Si hay que fotografiarla, conviene mirarla desde el ángulo en que se ve más extendida, porque esa foto conserva la mayor parte de lo que distingue a un punto de otro.

El **análisis de componentes principales** encuentra ese ángulo. Busca la dirección en la que los datos varían más; después, entre las direcciones perpendiculares a ella, la que varía más; y así sucesivamente. Esas direcciones son las **componentes principales**. Proyectar los datos sobre las primeras es aplastar la nube contra el plano que mejor la representa: cada punto se mueve en línea recta hacia ese plano, y lo que se pierde es solo la variación en las direcciones descartadas.

Así, diez mediciones muy correlacionadas de un mismo paciente o de una misma pieza pueden resumirse con dos o tres números sin perder casi nada, y esos números son además no correlacionados entre sí.

## Definición

:::definicion[Componentes principales]
Sean $\mathbf{x}_1, \dots, \mathbf{x}_n$ observaciones de $p$ variables con vector de medias $\bar{\mathbf{x}}$ y matriz de covarianza muestral $\mathbf{S}$. Como $\mathbf{S}$ es simétrica y semidefinida positiva, el teorema espectral da
$$
\mathbf{S} = \mathbf{V} \boldsymbol{\Lambda} \mathbf{V}^\top, \qquad \boldsymbol{\Lambda} = \operatorname{diag}(\lambda_1, \dots, \lambda_p), \quad \lambda_1 \ge \lambda_2 \ge \dots \ge \lambda_p \ge 0,
$$
con $\mathbf{V} = (\mathbf{v}_1, \dots, \mathbf{v}_p)$ ortogonal. La $k$-ésima **componente principal** de la observación $i$ es su **puntuación**
$$
z_{ik} = \mathbf{v}_k^\top (\mathbf{x}_i - \bar{\mathbf{x}}).
$$
La dirección $\mathbf{v}_1$ maximiza la varianza muestral de $\mathbf{a}^\top \mathbf{x}$ entre los vectores unitarios $\mathbf{a}$; cada $\mathbf{v}_k$ la maximiza entre los vectores unitarios perpendiculares a $\mathbf{v}_1, \dots, \mathbf{v}_{k-1}$. La varianza de la componente $k$ es $\lambda_k$.
:::

Cuando las variables están en unidades distintas se trabaja con las variables estandarizadas, es decir, con la matriz de correlación $\mathbf{R}$ en lugar de $\mathbf{S}$. Conservar las $q$ primeras componentes equivale a proyectar cada observación centrada sobre el subespacio que generan $\mathbf{v}_1, \dots, \mathbf{v}_q$:
$$
\hat{\mathbf{x}}_i = \bar{\mathbf{x}} + \sum_{k=1}^{q} z_{ik}\, \mathbf{v}_k.
$$

:::nota[Qué significa cada símbolo]
- $\mathbf{x}_i$: observación $i$, un vector de $p$ variables; $n$: número de observaciones; $\bar{\mathbf{x}}$: vector de medias.
- $\mathbf{S}$: matriz de covarianza muestral; $\mathbf{R}$: matriz de correlación.
- $\mathbf{V}$: matriz ortogonal cuyas columnas $\mathbf{v}_k$ son los vectores propios unitarios de $\mathbf{S}$, las direcciones principales.
- $\boldsymbol{\Lambda}$: matriz diagonal con los valores propios; $\lambda_k$: valor propio $k$, la varianza de la componente $k$.
- $\operatorname{diag}(\cdot)$: matriz diagonal con esas entradas; $\top$: transpuesta.
- $\mathbf{a}$: vector unitario cualquiera; $\mathbf{a}^\top \mathbf{x}$: combinación lineal de las variables.
- $z_{ik}$: puntuación de la observación $i$ en la componente $k$.
- $q$: número de componentes conservadas; $\hat{\mathbf{x}}_i$: reconstrucción de $\mathbf{x}_i$ con esas componentes.
:::

## Cómo usar la visualización

La escena muestra en 3D real 150 observaciones centradas de tres variables correlacionadas. Las flechas naranja, verde y rosa son las direcciones de CP1, CP2 y CP3, de dos desviaciones estándar de largo cada una. Al reproducir, cada punto avanza en línea recta hacia el plano de CP1 y CP2; al terminar, los segmentos amarillos unen cada observación con su proyección. El encabezado sigue la varianza total de la nube en cada cuadro: las varianzas de las componentes conservadas no cambian, y la de la descartada se multiplica por $(1 - t)^2$.

Con la semilla inicial, $\lambda_1 = 2.59$, $\lambda_2 = 0.53$ y $\lambda_3 = 0.38$, y el plano conserva 3.12 de las 3.50 unidades de varianza, el 89.2 %. Arrastra la escena para mirar el plano de canto y observa que los segmentos amarillos son perpendiculares a él. Cambia la semilla y observa que las direcciones casi no se mueven.

## Ejemplo

Con la muestra de la visualización, la matriz de covarianza es
$$
\mathbf{S} = \begin{pmatrix} 1.570 & 1.020 & 0.408 \\ 1.020 & 1.251 & 0.352 \\ 0.408 & 0.352 & 0.678 \end{pmatrix}, \qquad \operatorname{tr}(\mathbf{S}) = 3.499.
$$

1. Sus valores propios son $\lambda_1 = 2.595$, $\lambda_2 = 0.527$ y $\lambda_3 = 0.378$; suman 3.499, la traza.
2. El primer vector propio es $\mathbf{v}_1 = (0.731,\ 0.626,\ 0.270)$. Se comprueba: la primera entrada de $\mathbf{S}\mathbf{v}_1$ es $1.570 \cdot 0.731 + 1.020 \cdot 0.626 + 0.408 \cdot 0.270 = 1.896$, y $\lambda_1 \cdot 0.731 = 1.897$.
3. La primera componente pesa casi igual a $x_1$ y $x_2$ y poco a $x_3$; la segunda, $\mathbf{v}_2 = (-0.213,\ -0.167,\ 0.963)$, es casi solo $x_3$.
4. La primera observación es $\mathbf{x}_1 = (0.206,\ 0.899,\ -0.175)$ y la media $\bar{\mathbf{x}} = (0.039,\ -0.022,\ -0.056)$. Su puntuación es $z_{11} = 0.731 \cdot 0.167 + 0.626 \cdot 0.921 + 0.270 \cdot (-0.119) = 0.666$.
5. La primera componente sola explica $2.595 / 3.499 = 74.1\,\%$ de la varianza.

:::figura[El ejemplo con una sola componente: cada punto se proyecta sobre la recta de CP1, su puntuación $z_{i1}$ es la posición sobre esa recta y la nube conserva 2.59 de 3.50 unidades de varianza, el 74.1 %.]{componente="MultivariateDataViz"}
```yaml
modo: pca
n: 150
semilla: 1
componentes: 1
```
:::

## Propiedades

- **Componentes no correlacionadas:** la covarianza muestral entre $z_{\cdot j}$ y $z_{\cdot k}$ es cero si $j \ne k$, y la varianza de $z_{\cdot k}$ es $\lambda_k$.
- **Varianza total conservada:** $\sum_k \lambda_k = \operatorname{tr}(\mathbf{S}) = \sum_j s_j^2$; con $q$ componentes se conserva la fracción $\sum_{k \le q} \lambda_k / \sum_k \lambda_k$.
- **Mejor aproximación:** entre todos los subespacios de dimensión $q$, el de las $q$ primeras componentes minimiza la suma de distancias cuadradas de las observaciones centradas a su proyección; esa suma vale $(n - 1)\sum_{k > q} \lambda_k$.
- **Signo arbitrario:** si $\mathbf{v}_k$ es dirección principal, también lo es $-\mathbf{v}_k$.
- **Sensible a la escala:** multiplicar una variable por una constante cambia las componentes; con la matriz de correlación todas las variables pesan lo mismo de entrada.

:::figura[Otra muestra de la misma población: $\lambda_1 = 2.91$, $\lambda_2 = 0.56$ y $\lambda_3 = 0.42$, y el plano conserva el 89.3 % de la varianza. La escena al terminar muestra que los residuos, en amarillo, son perpendiculares al plano: la proyección es ortogonal y por eso es la que menos distancia cuadrada deja.]{componente="MultivariateDataViz"}
```yaml
modo: pca
n: 150
semilla: 2
contexto: Otra muestra de la misma población. Arrastra la escena hasta ver el plano de canto.
```
:::

## Errores comunes

- **Aplicar PCA a variables en unidades muy distintas sin estandarizar.** La variable con más varianza numérica domina la primera componente solo por su unidad de medida. En la primera figura, la longitud en milímetros tiene varianza cercana a 100 y la primera componente es casi solo esa variable, con 99.2 % de la varianza; con las variables estandarizadas, la primera componente combina las tres y explica 72.4 %.
- **Leer las componentes como causas.** Una componente es una combinación lineal que resume varianza; no tiene por qué corresponder a un mecanismo real.
- **Esperar que capte relaciones no lineales.** PCA solo ve covarianzas: una nube en forma de anillo no se resume bien con ninguna proyección lineal.
- **Comparar signos entre programas.** Que una componente salga con el signo opuesto en otro cálculo no es un error.

:::figura[Sin estandarizar: la longitud, en milímetros y con varianza cercana a 100, se lleva la primera componente, que explica el 99.2 % y apunta casi en su dirección.]{componente="MultivariateDataViz"}
```yaml
modo: pca
n: 150
semilla: 1
covarianza: [[100, 9, 4], [9, 1.2, 0.3], [4, 0.3, 0.6]]
nombres: [longitud (mm), ancho (cm), grosor (cm)]
contexto: Medidas de 150 piezas en unidades distintas, solo centradas.
```
:::

:::figura[Las mismas piezas con las variables estandarizadas: la primera componente combina las tres medidas y explica el 72.4 %; la segunda, el 23.0 %.]{componente="MultivariateDataViz"}
```yaml
modo: pca
n: 150
semilla: 1
covarianza: [[100, 9, 4], [9, 1.2, 0.3], [4, 0.3, 0.6]]
nombres: [longitud, ancho, grosor]
estandarizar: true
```
:::

## Conexiones

Las componentes son los vectores propios de la matriz de [[vector-de-medias-y-matriz-de-covarianza-muestral|covarianza muestral]], que el [[teorema-espectral]] garantiza ortogonales, y la reducción es una [[proyeccion-ortogonal]]. Cuántas conservar se decide con la [[varianza-explicada-y-grafico-de-sedimentacion]]; las [[cargas-y-puntuaciones-de-componentes]] permiten interpretarlas y el [[biplot]] las dibuja junto con las variables. En la práctica se calculan con la [[pca-mediante-svd]], ligada a la [[aproximacion-de-bajo-rango]]. Con variables en unidades distintas se aplica antes la [[estandarizacion]].

## Formulario

:::formula[Descomposición espectral de la covarianza]
$$
\mathbf{S} = \mathbf{V} \boldsymbol{\Lambda} \mathbf{V}^\top, \qquad \mathbf{S}\,\mathbf{v}_k = \lambda_k \mathbf{v}_k
$$

- $\mathbf{S}$: matriz de covarianza muestral; $\mathbf{V}$: matriz ortogonal de direcciones principales $\mathbf{v}_k$.
- $\boldsymbol{\Lambda}$: matriz diagonal de valores propios; $\lambda_k$: varianza de la componente $k$, en orden decreciente.
:::

:::formula[Puntuación]
$$
z_{ik} = \mathbf{v}_k^\top (\mathbf{x}_i - \bar{\mathbf{x}})
$$

- $z_{ik}$: valor de la componente $k$ para la observación $i$; $\mathbf{x}_i$: observación; $\bar{\mathbf{x}}$: vector de medias.
:::

:::formula[Dirección de máxima varianza]
$$
\mathbf{v}_1 = \arg\max_{\|\mathbf{a}\| = 1} \operatorname{Var}(\mathbf{a}^\top \mathbf{x}) = \arg\max_{\|\mathbf{a}\| = 1} \mathbf{a}^\top \mathbf{S}\, \mathbf{a}
$$

- $\mathbf{a}$: vector de coeficientes; $\|\mathbf{a}\|$: su norma; $\operatorname{Var}$: varianza muestral.
:::

:::formula[Reconstrucción con q componentes]
$$
\hat{\mathbf{x}}_i = \bar{\mathbf{x}} + \sum_{k=1}^{q} z_{ik}\, \mathbf{v}_k, \qquad \sum_{i=1}^{n} \|\mathbf{x}_i - \hat{\mathbf{x}}_i\|^2 = (n - 1) \sum_{k=q+1}^{p} \lambda_k
$$

- $q$: componentes conservadas; $p$: número de variables; $n$: número de observaciones.
- $\hat{\mathbf{x}}_i$: proyección de la observación sobre el subespacio de las $q$ primeras direcciones.
:::

:::formula[Varianza total]
$$
\sum_{k=1}^{p} \lambda_k = \operatorname{tr}(\mathbf{S}) = \sum_{j=1}^{p} s_j^2
$$

- $\operatorname{tr}$: traza, suma de la diagonal; $s_j^2$: varianza muestral de la variable $j$.
:::

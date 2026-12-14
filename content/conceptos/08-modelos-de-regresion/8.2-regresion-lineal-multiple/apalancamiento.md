---
id: apalancamiento
titulo: Apalancamiento
titulo_en: Leverage
alias:
  - leverage
  - valor de palanca
  - elemento diagonal de la matriz sombrero
modulo: 8
submodulo: '8.2'
orden: 25
nivel: intermedio
prerrequisitos:
  - matriz-sombrero
relaciones:
  - tipo: relacionado
    id: distancia-de-cook
etiquetas:
  - diagnóstico
  - observaciones influyentes
  - matriz sombrero
  - valores atípicos
resumen: >
  Mide cuánto pesa la propia respuesta de una observación en su valor ajustado; es el elemento diagonal
  hᵢᵢ de la matriz sombrero y crece cuanto más lejos están sus predictores del centro de los datos.
formula: 'h_{ii} = \mathbf{x}_i^\top(\mathbf{X}^\top\mathbf{X})^{-1}\mathbf{x}_i'
visualizacion:
  componente: RegressionPlayground
  parametros:
    modo: apalancamiento
    valores:
      posicion: 1
      n: 20
referencias:
  - clave: james-isl
    capitulo: '3.3'
  - clave: hastie-esl
publicado: true
---

## Intuición

Una empresa de paquetería ajusta el tiempo de entrega contra la distancia recorrida con veinte rutas urbanas de 0 a 10 km y una ruta foránea de 20 km. La recta tiene que pasar cerca de todas, pero la ruta foránea está sola en su extremo: ninguna otra observación le disputa dónde debe quedar la recta a esa distancia. Como un niño sentado en la punta de un subibaja, esa observación mueve la recta mucho más que una sentada cerca del centro.

El **apalancamiento** cuantifica esa posición privilegiada. Depende solo de los valores de los predictores, no de la respuesta: la ruta foránea tiene apalancamiento alto aunque su tiempo de entrega caiga exactamente sobre la recta. Una observación con apalancamiento alto no es necesariamente un problema; es una observación con poder para jalar el ajuste si su respuesta resulta inusual.

## Definición

En el modelo $\mathbf{y} = \mathbf{X}\boldsymbol\beta + \boldsymbol\varepsilon$, con $\mathbf{X}$ de $n \times p$ y rango completo, la matriz sombrero es $\mathbf{H} = \mathbf{X}(\mathbf{X}^\top\mathbf{X})^{-1}\mathbf{X}^\top$ y los valores ajustados son $\hat{\mathbf{y}} = \mathbf{H}\mathbf{y}$. El **apalancamiento** de la observación $i$ es el elemento diagonal

$$h_{ii} = \mathbf{x}_i^\top(\mathbf{X}^\top\mathbf{X})^{-1}\mathbf{x}_i,$$

donde $\mathbf{x}_i$ es la fila $i$ de $\mathbf{X}$ escrita como vector columna, $n$ es el número de observaciones y $p$ el número de coeficientes, el intercepto incluido. Como $\hat y_i = \sum_j h_{ij} y_j$, el número $h_{ii}$ es el peso de $y_i$ en su propio ajuste: $\partial \hat y_i / \partial y_i = h_{ii}$.

En la regresión simple con intercepto,

$$h_{ii} = \frac{1}{n} + \frac{(x_i - \bar x)^2}{S_{xx}},$$

donde $\bar x$ es la media de los valores del predictor y $S_{xx} = \sum_j (x_j - \bar x)^2$. Una regla práctica marca como de apalancamiento alto a las observaciones con $h_{ii} > 2p/n$.

## Cómo usar la visualización

El panel izquierdo muestra las rutas ordinarias y una observación móvil, en otro color, que se puede arrastrar. La recta continua usa todas las observaciones y la punteada omite la móvil. El panel derecho grafica el apalancamiento de cada observación contra su valor de $x$, junto con la parábola $1/n + (x - \bar x)^2/S_{xx}$ y el umbral $2p/n$. La reproducción desliza la observación móvil desde el centro hasta la posición elegida en el selector.

Arrastra la observación móvil verticalmente y observa que su apalancamiento no cambia. Llévala hacia la derecha y observa cómo sube por la parábola. Aumenta $n$ y observa que el apalancamiento de todas baja.

## Ejemplo

Con cinco rutas a distancias $x = 2, 4, 6, 8, 20$ km:

1. Media: $\bar x = 40/5 = 8$.
2. Desviaciones: $-6, -4, -2, 0, 12$; sus cuadrados suman $S_{xx} = 36 + 16 + 4 + 0 + 144 = 200$.
3. Apalancamiento de la ruta de 20 km: $h = 1/5 + 144/200 = 0.2 + 0.72 = 0.92$.
4. Apalancamiento de la ruta de 8 km: $h = 0.2 + 0 = 0.2$, el mínimo posible con $n = 5$.
5. Los cinco valores, $0.38, 0.28, 0.22, 0.20, 0.92$, suman $2 = p$. Con el umbral $2p/n = 0.8$, solo la ruta de 20 km tiene apalancamiento alto: su propio tiempo de entrega pesa 92 % en su valor ajustado.

:::figura[Pocas rutas y una foránea: con cinco rutas ordinarias en 1, 3, 5, 7 y 9 km y la móvil en 20 km, h = 0.853, por encima del umbral 2p/n = 0.667, pero como cae sobre la recta de las demás la pendiente no cambia: 1.91 con ella y sin ella.]{componente="RegressionPlayground"}
```yaml
modo: apalancamiento
valores:
  posicion: 1
  n: 5
```
:::

## Propiedades

- **Rango:** $1/n \le h_{ii} \le 1$ cuando el modelo tiene intercepto.
- **Suma:** $\sum_i h_{ii} = \operatorname{tr}(\mathbf{H}) = p$, de modo que el apalancamiento promedio es $p/n$.
- **Solo depende de $\mathbf{X}$:** cambiar $y_i$ no cambia $h_{ii}$.
- **Varianza de los residuos:** $\operatorname{Var}(e_i) = \sigma^2(1 - h_{ii})$, donde $\sigma^2$ es la varianza del error. Las observaciones de apalancamiento alto tienen residuos más chicos por construcción, porque la recta se acerca a ellas.
- **Distancia de Mahalanobis:** con intercepto, $h_{ii} = 1/n + D_i^2/(n - 1)$, donde $D_i$ es la distancia de Mahalanobis de los predictores de la observación $i$ a su media.

:::figura[Más datos diluyen la palanca: con n = 60 rutas ordinarias, la misma ruta de 20 km baja a h = 0.318 y el umbral a 0.066.]{componente="RegressionPlayground"}
```yaml
modo: apalancamiento
valores:
  posicion: 1
  n: 60
```
:::

## Errores comunes

- **Confundir apalancamiento con influencia.** Un punto lejano en $x$ que cae sobre la recta tiene apalancamiento alto y casi no cambia el ajuste; la influencia combina apalancamiento con un residuo grande.
- **Buscar apalancamiento en la respuesta.** Un valor extremo de $y$ con $x$ típico tiene apalancamiento bajo, aunque sea atípico.
- **Revisar cada predictor por separado.** En regresión múltiple una combinación inusual de predictores, cada uno dentro de su rango, puede tener apalancamiento alto.

:::figura[Atípico en y, no en x: la observación en el centro pero 12 unidades arriba de la recta tiene h = 0.048, el apalancamiento más bajo de todos, aunque su residuo sea el mayor.]{componente="RegressionPlayground"}
```yaml
modo: apalancamiento
valores:
  posicion: 2
  n: 20
```
:::

## Conexiones

El apalancamiento es la diagonal de la [[matriz-sombrero]] y aparece en el panel de residuos contra apalancamiento de los [[graficos-de-diagnostico-de-residuos]]. Combinado con el residuo da la [[distancia-de-cook]] y el DFFITS de [[dffits-y-dfbetas]], y escala los [[residuos-estudentizados]]. Con un predictor, depende de la distancia a la media como la puntuación z de la [[deteccion-de-valores-atipicos-por-puntuacion-z-y-z-modificada]].

## Formulario

:::formula[Apalancamiento]
$$
h_{ii} = \mathbf{x}_i^\top(\mathbf{X}^\top\mathbf{X})^{-1}\mathbf{x}_i
$$

- $\mathbf{x}_i$: vector de predictores de la observación $i$, con el 1 del intercepto.
- $\mathbf{X}$: matriz de diseño de $n \times p$.
- $h_{ii}$: elemento diagonal $i$ de la matriz sombrero.
:::

:::formula[Apalancamiento en regresión simple]
$$
h_{ii} = \frac{1}{n} + \frac{(x_i - \bar x)^2}{S_{xx}}
$$

- $n$: número de observaciones.
- $x_i$: valor del predictor de la observación $i$.
- $\bar x$: media del predictor.
- $S_{xx}$: suma de cuadrados de las desviaciones del predictor.
:::

:::formula[Suma y umbral]
$$
\sum_{i=1}^{n} h_{ii} = p, \qquad h_{ii} > \frac{2p}{n} \Rightarrow \text{apalancamiento alto}
$$

- $p$: número de coeficientes, el intercepto incluido.
- $n$: número de observaciones.
:::

:::formula[Varianza del residuo]
$$
\operatorname{Var}(e_i) = \sigma^2 (1 - h_{ii})
$$

- $e_i$: residuo de la observación $i$.
- $\sigma^2$: varianza del error.
- $h_{ii}$: apalancamiento de la observación $i$.
:::

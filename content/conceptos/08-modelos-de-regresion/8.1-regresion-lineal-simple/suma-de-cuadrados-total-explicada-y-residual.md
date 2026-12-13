---
id: suma-de-cuadrados-total-explicada-y-residual
titulo: Suma de cuadrados total, explicada y residual
titulo_en: Total, explained and residual sum of squares
alias:
  - SST, SSR y SSE
  - descomposición de la variación
  - suma de cuadrados de la regresión
modulo: 8
submodulo: '8.1'
orden: 4
nivel: basico
prerrequisitos:
  - residuos
relaciones:
  - tipo: generaliza
    id: coeficiente-de-determinacion-r-cuadrada
etiquetas:
  - suma de cuadrados
  - variación
  - descomposición
  - regresión lineal
  - ANOVA
resumen: >
  La variación total de la respuesta alrededor de su media se separa exactamente en la parte que explica
  la recta y la parte que queda en los residuos: SST = SSR + SSE.
formula: '\sum_{i=1}^{n} (y_i - \bar{y})^2 = \sum_{i=1}^{n} (\hat{y}_i - \bar{y})^2 + \sum_{i=1}^{n} (y_i - \hat{y}_i)^2'
visualizacion:
  componente: RegressionPlayground
  parametros:
    modo: sumas
    nombres:
      x: temperatura de la mañana (°C)
      y: cafés calientes vendidos
    puntos: [[8, 95], [10, 95], [12, 85], [14, 82], [16, 75], [18, 67], [20, 61]]
referencias:
  - clave: james-isl
    capitulo: '3.1'
  - clave: montgomery-doe
publicado: true
---

## Intuición

Si no se supiera nada de la temperatura, la mejor predicción de las ventas de helado de cualquier día sería el promedio de ventas. El error de esa predicción ingenua, medido con cuadrados, es la **variación total**: cuánto se alejan las ventas de su media.

La recta usa la temperatura y predice mejor. Para cada día, la distancia de las ventas a la media se puede partir en dos tramos: de la media a la recta, que es lo que la temperatura explica, y de la recta al punto, que es el residuo. Lo notable es que, al sumar los cuadrados de todos los días, las dos partes suman exactamente la variación total: no se pierde ni sobra nada.

Esa contabilidad es la base de casi todas las medidas de ajuste. La fracción explicada da la R cuadrada, y comparar la parte explicada con la residual da la prueba F de la regresión y el análisis de varianza.

## Definición

:::definicion[Sumas de cuadrados]
Con valores ajustados $\hat{y}_i$ de la recta de mínimos cuadrados y media $\bar{y}$,
$$
\text{SST} = \sum_{i=1}^{n} (y_i - \bar{y})^2, \qquad
\text{SSR} = \sum_{i=1}^{n} (\hat{y}_i - \bar{y})^2, \qquad
\text{SSE} = \sum_{i=1}^{n} (y_i - \hat{y}_i)^2,
$$
y se cumple la identidad $\text{SST} = \text{SSR} + \text{SSE}$.
:::

donde SST es la suma de cuadrados total, SSR la explicada por la regresión, SSE la residual o del error, $y_i$ la respuesta observada, $\hat{y}_i$ el valor ajustado, $\bar{y}$ la media de las respuestas y $n$ el número de observaciones.

La identidad vale para la recta de mínimos cuadrados con ordenada al origen, porque el término cruzado $2\sum_i (\hat{y}_i - \bar{y})(y_i - \hat{y}_i)$ se anula por las ecuaciones normales. Para otra recta cualquiera no se cumple. Las siglas varían entre libros: algunos llaman SSR a la suma residual.

## Cómo usar la visualización

Arriba están los datos, la recta de mínimos cuadrados y la línea punteada de la media. Para la observación resaltada, la distancia a la media se parte en dos tramos: el naranja va de la media a la recta, la parte explicada, y el azul de la recta al punto, el residuo. Abajo, la barra gris acumula la suma total y la barra partida, la explicada y la residual. La reproducción, desde el botón de reinicio, suma las observaciones de una en una.

Reinicia y reproduce: con pocas observaciones las dos barras no coinciden; con todas, la partida mide lo mismo que la total. Observa qué tramo domina en los puntos lejanos de la media.

## Ejemplo

Los helados de cinco días tienen recta $\hat{y} = -22 + 8x$ y media $\bar{y} = 170$.

1. Desviaciones a la media: $-50, -20, -5, 30, 45$. $\text{SST} = 2500 + 400 + 25 + 900 + 2025 = 5850$.
2. Valores ajustados: $122, 146, 170, 194, 218$; sus distancias a la media son $-48, -24, 0, 24, 48$. $\text{SSR} = 2304 + 576 + 0 + 576 + 2304 = 5760$.
3. Residuos: $-2, 4, -5, 6, -3$. $\text{SSE} = 4 + 16 + 25 + 36 + 9 = 90$.
4. Comprobación: $5760 + 90 = 5850$.
5. La temperatura explica $5760/5850 \approx 98.5\,\%$ de la variación de las ventas.

:::figura[Helados del ejemplo: con los cinco días, la suma explicada, 5760, y la residual, 90, completan la total, 5850.]{componente="RegressionPlayground"}
```yaml
modo: sumas
nombres:
  x: temperatura máxima (°C)
  y: helados vendidos
puntos: [[18, 120], [21, 150], [24, 165], [27, 200], [30, 215]]
```
:::

## Propiedades

- **Identidad exacta:** $\text{SST} = \text{SSR} + \text{SSE}$ para la recta de mínimos cuadrados con ordenada.
- **Mínimos cuadrados maximiza SSR:** como SST no depende de la recta, minimizar SSE equivale a maximizar la parte explicada.
- **Fórmula de la parte explicada:** $\text{SSR} = \hat{\beta}_1^2 S_{xx} = S_{xy}^2 / S_{xx}$.
- **Grados de libertad:** se reparten igual, $n - 1 = 1 + (n - 2)$; dividir cada suma entre los suyos da los cuadrados medios de la tabla de análisis de varianza.
- **No suma por observación:** para un punto aislado, $(y_i - \bar{y})^2 \neq (\hat{y}_i - \bar{y})^2 + e_i^2$ en general; la identidad aparece al sumar.

:::figura[Viajes en auto: suma total 555.33, explicada 548.80 y residual 6.53; tras reiniciar, con los primeros viajes las barras todavía no cuadran.]{componente="RegressionPlayground"}
```yaml
modo: sumas
nombres:
  x: distancia del viaje (km)
  y: tiempo del viaje (min)
puntos: [[2, 14], [4, 19], [6, 27], [8, 31], [10, 38], [12, 41]]
```
:::

## Errores comunes

- **Esperar que la identidad valga sin ordenada al origen.** Si se fuerza la recta por el origen, hay que medir la variación alrededor de cero, no de la media.
- **Sumar las distancias de cada punto.** El tramo explicado y el residuo de un mismo punto no suman cuadrados; la cuenta cierra solo con todas las observaciones.
- **Leer SSE sin escala.** Un SSE de 90 puede ser pequeño o grande; hay que compararlo con SST o con el número de observaciones.

:::figura[La misma suma residual, otra escala: estas ventas tienen los mismos residuos que las de la visualización principal, SSE = 26, pero la total es solo 30.48, así que la recta explica apenas 4.48.]{componente="RegressionPlayground"}
```yaml
modo: sumas
nombres:
  x: temperatura de la mañana (°C)
  y: cafés calientes vendidos
puntos: [[8, 75.4], [10, 81], [12, 76.6], [14, 79.2], [16, 77.8], [18, 75.4], [20, 75]]
```
:::
- **Mezclar las siglas.** SSR significa suma explicada en unos textos y residual en otros; conviene revisar la definición antes de usar una fórmula.

## Conexiones

Parte la variación usando los [[residuos]] de la recta de [[minimos-cuadrados-ordinarios]] y la [[varianza-muestral]] de la respuesta, que es $\text{SST}/(n - 1)$. La fracción explicada es el [[coeficiente-de-determinacion-r-cuadrada]].

## Formulario

:::formula[Descomposición]
$$
\text{SST} = \text{SSR} + \text{SSE}
$$

- SST: variación total; SSR: variación explicada por la recta; SSE: variación residual.
:::

:::formula[Suma total]
$$
\text{SST} = \sum_{i=1}^{n} (y_i - \bar{y})^2
$$

- $y_i$: respuesta observada; $\bar{y}$: media de las respuestas; $n$: número de observaciones.
:::

:::formula[Suma explicada]
$$
\text{SSR} = \sum_{i=1}^{n} (\hat{y}_i - \bar{y})^2 = \hat{\beta}_1^2 S_{xx}
$$

- $\hat{y}_i$: valor ajustado; $\hat{\beta}_1$: pendiente estimada; $S_{xx} = \sum (x_i - \bar{x})^2$.
:::

:::formula[Suma residual]
$$
\text{SSE} = \sum_{i=1}^{n} (y_i - \hat{y}_i)^2
$$

- $y_i - \hat{y}_i$: residuo de la observación $i$.
:::

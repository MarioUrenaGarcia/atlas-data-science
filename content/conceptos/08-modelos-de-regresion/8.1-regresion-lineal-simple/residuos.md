---
id: residuos
titulo: Residuos
titulo_en: Residuals
alias:
  - residuales
  - errores ajustados
  - e_i
modulo: 8
submodulo: '8.1'
orden: 3
nivel: basico
prerrequisitos:
  - minimos-cuadrados-ordinarios
relaciones:
  - tipo: relacionado
    id: supuestos-del-modelo-lineal
etiquetas:
  - residuos
  - valores ajustados
  - diagnóstico
  - error
  - regresión lineal
resumen: >
  Diferencias entre cada valor observado de la respuesta y el que predice la recta ajustada. Son lo que el
  modelo no explica y la materia prima de casi todos los diagnósticos.
formula: 'e_i = y_i - \hat{y}_i = y_i - \hat{\beta}_0 - \hat{\beta}_1 x_i'
visualizacion:
  componente: RegressionPlayground
  parametros:
    modo: residuos
    nombres:
      x: distancia del viaje (km)
      y: tiempo del viaje (min)
    puntos: [[2, 14], [4, 19], [6, 27], [8, 31], [10, 38], [12, 41]]
referencias:
  - clave: james-isl
    capitulo: '3.3'
  - clave: hastie-esl
publicado: true
---

## Intuición

Una cafetería ajustó una recta a sus ventas de café caliente según la temperatura de la mañana: a más calor, menos cafés. Un martes con 10 grados la recta predijo 92 cafés y se vendieron 95. Esos 3 cafés de diferencia son el **residuo** de ese día: lo que la recta no alcanzó a explicar.

Cada observación tiene su residuo. Es positivo si el punto queda arriba de la recta, porque se vendió más de lo predicho, y negativo si queda abajo. Su tamaño es la distancia vertical entre el punto y la recta, medida en las unidades de la respuesta, en cafés.

Los residuos importan por dos razones. Primero, resumen qué tan bien ajusta la recta: si son pequeños, la recta describe bien los datos. Segundo, son la mejor ventana a los errores del modelo, que no se observan. Si la recta es adecuada, los residuos deben verse como ruido sin patrón; si dibujan una curva, un embudo o rachas, el modelo está pasando algo por alto.

## Definición

:::definicion[Residuo]
Dada la recta ajustada $\hat{y} = \hat{\beta}_0 + \hat{\beta}_1 x$, el **valor ajustado** de la observación $i$ es $\hat{y}_i = \hat{\beta}_0 + \hat{\beta}_1 x_i$ y su **residuo** es
$$
e_i = y_i - \hat{y}_i, \qquad i = 1, \dots, n.
$$
:::

donde $y_i$ es la respuesta observada, $x_i$ el valor de la variable explicativa, $\hat{\beta}_0$ y $\hat{\beta}_1$ los coeficientes estimados y $n$ el número de observaciones.

El residuo $e_i$ no es el error $\varepsilon_i = y_i - \beta_0 - \beta_1 x_i$ del modelo: el error usa la recta verdadera, que se desconoce, y el residuo la recta estimada. Los residuos estiman los errores, pero no son independientes entre sí, porque todos dependen de los mismos coeficientes estimados.

## Cómo usar la visualización

Arriba, cada segmento vertical une un punto con la recta: es su residuo, azul si el punto queda arriba y rojo si queda abajo. Abajo, el gráfico de residuos dibuja los mismos segmentos contra $x$, medidos desde cero. La reproducción recorre las observaciones; la actual se resalta en los dos gráficos y la fórmula calcula su residuo. El panel suma los residuos y sus productos con $x$.

Reinicia y reproduce para seguir cada residuo en las dos gráficas. Comprueba que la suma de los residuos es cero. Busca un patrón en el gráfico de abajo: si no lo hay, la recta describe bien la tendencia.

## Ejemplo

Temperatura de la mañana, en grados Celsius, y cafés calientes vendidos en siete días:

| $x$ | 8 | 10 | 12 | 14 | 16 | 18 | 20 |
|---|---|---|---|---|---|---|---|
| $y$ | 95 | 95 | 85 | 82 | 75 | 67 | 61 |

1. La recta de mínimos cuadrados es $\hat{y} = 122 - 3x$: cada grado más, unos 3 cafés menos.
2. Valores ajustados: $98, 92, 86, 80, 74, 68, 62$.
3. Residuos: $95 - 98 = -3$, $95 - 92 = 3$, $-1$, $2$, $1$, $-1$, $-1$.
4. Suman $-3 + 3 - 1 + 2 + 1 - 1 - 1 = 0$, y la suma de $x_i e_i$ también es cero: $-24 + 30 - 12 + 28 + 16 - 18 - 20 = 0$.
5. La suma de sus cuadrados es $9 + 9 + 1 + 4 + 1 + 1 + 1 = 26$, y la desviación residual $s = \sqrt{26/(7 - 2)} \approx 2.28$ cafés es el tamaño típico de un residuo.

:::figura[Cafés del ejemplo: residuos -3, 3, -1, 2, 1, -1 y -1 alrededor de la recta 122 - 3x; suman 0.]{componente="RegressionPlayground"}
```yaml
modo: residuos
nombres:
  x: temperatura de la mañana (°C)
  y: cafés calientes vendidos
puntos: [[8, 95], [10, 95], [12, 85], [14, 82], [16, 75], [18, 67], [20, 61]]
```
:::

## Propiedades

- **Suman cero:** con ordenada al origen, $\sum_i e_i = 0$, porque es la primera ecuación normal.
- **No están correlacionados con x:** $\sum_i x_i e_i = 0$, la segunda ecuación normal, y por eso tampoco con los valores ajustados.
- **Estiman la varianza del error:** $s^2 = \sum_i e_i^2 / (n - 2)$ es un estimador insesgado de $\sigma^2$; se divide entre $n - 2$ porque se estimaron dos coeficientes.
- **Tienen varianzas distintas:** $\operatorname{Var}(e_i) = \sigma^2 (1 - h_{ii})$, donde $h_{ii} = 1/n + (x_i - \bar{x})^2/S_{xx}$ es el apalancamiento de la observación; es más pequeña para los puntos lejanos en $x$, que jalan la recta hacia ellos.
- **Diagnóstico:** graficados contra $x$ o contra $\hat{y}$, deben formar una banda horizontal sin patrón.

:::figura[Un punto con apalancamiento: el auto de 15 años, mucho más usado que el resto, jala la recta hacia él; su residuo es de solo 0.61 km por litro, aunque se aparta de la tendencia de los otros seis.]{componente="RegressionPlayground"}
```yaml
modo: residuos
nombres:
  x: años de uso del auto
  y: rendimiento (km por litro)
puntos: [[1, 16], [2, 15.5], [3, 14.6], [4, 14.1], [5, 13.2], [6, 12.8], [15, 12]]
```
:::

## Errores comunes

- **Confundir residuo con error.** El error se refiere a la recta verdadera y no se observa; el residuo se refiere a la recta ajustada.
- **Juzgar el ajuste por la suma de residuos.** Siempre vale cero con ordenada al origen, sin importar qué tan bueno sea el ajuste; lo que informa es la suma de sus cuadrados o su patrón.
- **Buscar atípicos solo con el residuo crudo.** Un punto con mucho apalancamiento jala la recta y puede tener un residuo pequeño; conviene estandarizar los residuos.
- **Pasar por alto un patrón.** Residuos negativos en los extremos y positivos en medio indican una relación curva, aunque la suma de cuadrados parezca pequeña.

:::figura[Residuos con patrón: con otras ventas, la misma recta 122 - 3x deja residuos -3, -1, 3, 2, 3, -1 y -3, negativos en los extremos y positivos en medio.]{componente="RegressionPlayground"}
```yaml
modo: residuos
nombres:
  x: temperatura de la mañana (°C)
  y: cafés calientes vendidos
puntos: [[8, 95], [10, 91], [12, 89], [14, 82], [16, 77], [18, 67], [20, 59]]
```
:::

## Conexiones

Los residuos son lo que deja sin explicar la [[recta-de-regresion]] obtenida por [[minimos-cuadrados-ordinarios]]. Su suma de cuadrados es la suma residual en la [[suma-de-cuadrados-total-explicada-y-residual|descomposición de la variación]] y la base del [[coeficiente-de-determinacion-r-cuadrada]]. Sus patrones permiten revisar los [[supuestos-del-modelo-lineal]].

## Formulario

:::formula[Residuo]
$$
e_i = y_i - \hat{y}_i
$$

- $e_i$: residuo de la observación $i$; $y_i$: respuesta observada; $\hat{y}_i$: valor ajustado.
:::

:::formula[Valor ajustado]
$$
\hat{y}_i = \hat{\beta}_0 + \hat{\beta}_1 x_i
$$

- $\hat{\beta}_0$, $\hat{\beta}_1$: ordenada y pendiente estimadas; $x_i$: variable explicativa de la observación $i$.
:::

:::formula[Propiedades de las ecuaciones normales]
$$
\sum_{i=1}^{n} e_i = 0, \qquad \sum_{i=1}^{n} x_i e_i = 0
$$

- $n$: número de observaciones.
:::

:::formula[Varianza residual]
$$
s^2 = \frac{1}{n - 2}\sum_{i=1}^{n} e_i^2
$$

- $s^2$: estimador insesgado de la varianza del error $\sigma^2$; $n - 2$: grados de libertad tras estimar dos coeficientes.
:::

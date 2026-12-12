---
id: interpretacion-de-coeficientes
titulo: Interpretación de coeficientes
titulo_en: Interpretation of regression coefficients
alias:
  - interpretación de la pendiente
  - interpretación de la ordenada al origen
modulo: 8
submodulo: '8.1'
orden: 6
nivel: basico
prerrequisitos:
  - recta-de-regresion
relaciones:
  - tipo: relacionado
    id: regresion-hacia-la-media
etiquetas:
  - pendiente
  - ordenada al origen
  - unidades
  - centrado
  - regresión lineal
resumen: >
  La pendiente es el cambio promedio de la respuesta por cada unidad más de la variable explicativa; la
  ordenada al origen es la respuesta promedio cuando la explicativa vale cero, que puede no tener sentido.
formula: '\hat{\beta}_1 = \hat{y}(x + 1) - \hat{y}(x), \qquad \hat{\beta}_0 = \hat{y}(0)'
visualizacion:
  componente: RegressionPlayground
  parametros:
    modo: interpretacion
    nombres:
      x: temperatura máxima (°C)
      y: helados vendidos
    puntos: [[18, 120], [21, 150], [24, 165], [27, 200], [30, 215]]
referencias:
  - clave: james-isl
    capitulo: '3.1'
  - clave: degroot
publicado: true
---

## Intuición

La recta $\hat{y} = -22 + 8x$ resume las ventas de helado según la temperatura máxima. Sus dos números se leen en las unidades de la historia. La pendiente, 8, dice que en los días con un grado más se venden en promedio 8 helados más; es una tasa, helados por grado, y vale lo mismo en cualquier parte de la recta. La ordenada, $-22$, sería la venta promedio en un día con 0 grados.

Pero ningún día de los datos tuvo menos de 18 grados, y vender $-22$ helados es imposible. La ordenada al origen es la altura de la recta en $x = 0$, una extrapolación que aquí no significa nada. Su papel es fijar la altura de la recta, no describir un día real.

Hay un truco para que también tenga sentido: medir la temperatura respecto a su promedio. Con $x - 24$ en lugar de $x$, la recta es $\hat{y} = 170 + 8(x - 24)$ y el primer coeficiente, 170, es la venta promedio en un día de 24 grados, típico en los datos. La pendiente no cambia.

## Definición

:::definicion[Interpretación de los coeficientes]
En la recta ajustada $\hat{y} = \hat{\beta}_0 + \hat{\beta}_1 x$:

- $\hat{\beta}_1$ es la diferencia estimada en la respuesta media entre dos valores de $x$ que difieren en una unidad: $\hat{y}(x + 1) - \hat{y}(x) = \hat{\beta}_1$.
- $\hat{\beta}_0$ es la respuesta media estimada en $x = 0$.

Con la variable centrada, $\hat{y} = \hat{\gamma}_0 + \hat{\beta}_1 (x - \bar{x})$ y $\hat{\gamma}_0 = \bar{y}$.
:::

donde $\hat{y}$ es la respuesta predicha, $x$ la variable explicativa, $\bar{x}$ y $\bar{y}$ las medias muestrales y $\hat{\gamma}_0$ la ordenada con $x$ centrada.

Ambos coeficientes describen promedios condicionales, no lo que le pasa a una unidad cuando se cambia $x$; esa lectura causal requiere un experimento o supuestos adicionales.

## Cómo usar la visualización

El escalón naranja mide una unidad de $x$ y la subida de la recta en ese tramo, que es la pendiente; la reproducción lo desplaza a lo largo de los datos y la subida no cambia. El punto verde marca la ordenada: la altura de la recta en $x = 0$, o en la media de $x$ si se activa el interruptor de centrar. El eje horizontal se extiende hasta incluir ese punto.

Reproduce y comprueba que el escalón sube 8 en cualquier lugar. Observa cuánto hay que extender el eje para ver la ordenada en 0 grados. Activa el centrado y lee la ordenada nueva.

## Ejemplo

Recta de las ventas de helado: $\hat{y} = -22 + 8x$, con $x$ en grados Celsius entre 18 y 30.

1. Pendiente: de 20 a 21 grados la predicción pasa de 138 a 146, una diferencia de 8 helados; de 28 a 29, de 202 a 210, otra vez 8.
2. Diferencia de 5 grados: $5 \cdot 8 = 40$ helados más en promedio.
3. Ordenada: $\hat{y}(0) = -22$, fuera del rango observado y sin interpretación.
4. Centrando en $\bar{x} = 24$: $\hat{y} = 170 + 8(x - 24)$, y 170 es la venta media en un día de 24 grados.
5. Si la temperatura se midiera en grados Fahrenheit, con $x_F = 1.8x + 32$, la pendiente sería $8/1.8 \approx 4.44$ helados por grado Fahrenheit: depende de las unidades.

:::figura[Temperatura centrada: con la temperatura medida desde su media de 24 grados, la ordenada es 170, la venta media, y la pendiente sigue en 8.]{componente="RegressionPlayground"}
```yaml
modo: interpretacion
nombres:
  x: temperatura máxima (°C)
  y: helados vendidos
puntos: [[18, 120], [21, 150], [24, 165], [27, 200], [30, 215]]
valores:
  centrar: 1
```
:::

## Propiedades

- **Pendiente constante:** en una recta, el cambio por unidad es el mismo en todo el rango.
- **Unidades:** la pendiente tiene unidades de $y$ entre unidades de $x$; cambiar la escala de $x$ por un factor $c$ divide la pendiente entre $c$.

:::figura[Grados Fahrenheit: las mismas ventas contra la temperatura en grados Fahrenheit dan una pendiente de 4.44 helados por grado, 8 dividido entre 1.8.]{componente="RegressionPlayground"}
```yaml
modo: interpretacion
nombres:
  x: temperatura máxima (°F)
  y: helados vendidos
puntos: [[64.4, 120], [69.8, 150], [75.2, 165], [80.6, 200], [86, 215]]
```
:::
- **Centrar no cambia la pendiente:** solo traslada la ordenada a la media de $x$, donde vale $\bar{y}$.
- **Pendiente estandarizada:** si se miden $x$ y $y$ en desviaciones estándar, la pendiente es la correlación $r$.
- **Signo:** la pendiente tiene el signo de la correlación.

## Errores comunes

- **Leer la ordenada fuera del rango de los datos.** Predecir $-22$ helados a 0 grados es extrapolar, no interpretar.

:::figura[Pendiente negativa y ordenada lejana: en una cafetería, la recta 122 - 3x baja 3 cafés por grado, y su ordenada, 122 cafés a 0 grados, está fuera de las temperaturas observadas, de 8 a 20 grados.]{componente="RegressionPlayground"}
```yaml
modo: interpretacion
nombres:
  x: temperatura de la mañana (°C)
  y: cafés calientes vendidos
puntos: [[8, 95], [10, 95], [12, 85], [14, 82], [16, 75], [18, 67], [20, 61]]
```
:::
- **Leer la pendiente como efecto causal.** Que los días calurosos vendan más no prueba que subir la temperatura aumente las ventas por sí misma; puede ser que en vacaciones haga más calor.
- **Comparar pendientes con distintas unidades.** Una pendiente de 8 por grado Celsius y otra de 4.44 por grado Fahrenheit describen lo mismo.
- **Interpretar la pendiente para un individuo.** Es una diferencia entre promedios de grupos con distinto $x$, no lo que cambia en un día si se calienta.

## Conexiones

Da significado a los números de la [[recta-de-regresion]]. La pendiente en unidades estandarizadas es la correlación, lo que explica la [[regresion-hacia-la-media]].

## Formulario

:::formula[Pendiente como cambio por unidad]
$$
\hat{\beta}_1 = \hat{y}(x + 1) - \hat{y}(x)
$$

- $\hat{y}(x)$: respuesta media predicha en $x$; $\hat{\beta}_1$: pendiente estimada.
:::

:::formula[Ordenada al origen]
$$
\hat{\beta}_0 = \hat{y}(0)
$$

- Altura de la recta en $x = 0$.
:::

:::formula[Recta con x centrada]
$$
\hat{y} = \bar{y} + \hat{\beta}_1 (x - \bar{x})
$$

- $\bar{x}$, $\bar{y}$: medias muestrales; la nueva ordenada es $\bar{y}$.
:::

:::formula[Cambio de unidades]
$$
x' = c\,x + d \;\Rightarrow\; \hat{\beta}_1' = \hat{\beta}_1 / c
$$

- $c$, $d$: factor y desplazamiento del cambio de escala; $\hat{\beta}_1'$: pendiente en las unidades nuevas.
:::

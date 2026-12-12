---
id: recta-de-regresion
titulo: Recta de regresión
titulo_en: Regression line
alias:
  - recta de ajuste
  - línea de regresión
  - recta de mínimos cuadrados
modulo: 8
submodulo: '8.1'
orden: 1
nivel: basico
prerrequisitos:
  - coeficiente-de-correlacion-de-pearson
  - esperanza-condicional
relaciones:
  - tipo: relacionado
    id: minimos-cuadrados-ordinarios
etiquetas:
  - regresión lineal
  - pendiente
  - ordenada al origen
  - predicción
  - relación lineal
resumen: >
  Recta que describe cómo cambia en promedio una respuesta cuando cambia una variable explicativa.
  Su pendiente da el cambio medio de la respuesta por cada unidad de la explicativa.
formula: '\hat{y} = \hat{\beta}_0 + \hat{\beta}_1 x, \qquad \hat{\beta}_1 = r\,\frac{s_y}{s_x}, \qquad \hat{\beta}_0 = \bar{y} - \hat{\beta}_1 \bar{x}'
visualizacion:
  componente: RegressionPlayground
  parametros:
    modo: recta
    nombres:
      x: temperatura máxima (°C)
      y: helados vendidos
    puntos: [[18, 120], [21, 150], [24, 165], [27, 200], [30, 215]]
    valores:
      consulta: 22
    casos:
      - nombre: 'Día templado'
        descripcion: 'Con 22 grados la recta predice -22 + 8 por 22 = 154 helados.'
        valores: {consulta: 22}
      - nombre: 'Día del ejemplo'
        descripcion: 'Con 25 grados la recta predice 178 helados, como en el ejemplo resuelto.'
        valores: {consulta: 25}
      - nombre: 'Día promedio'
        descripcion: 'Con 24 grados, la temperatura media, la predicción es 170 helados, la venta media: la recta pasa por el centro de los datos.'
        valores: {consulta: 24}
referencias:
  - clave: james-isl
    capitulo: '3.1'
  - clave: degroot
publicado: true
---

## Intuición

Una heladería anota la temperatura máxima de cinco días y cuántos helados vendió. Los puntos suben de izquierda a derecha, pero no forman una línea perfecta: el día más caluroso no fue el de más ventas por un margen fijo. Aun así, a simple vista se puede trazar una recta que pase por en medio de la nube y que resuma la tendencia: por cada grado más, se venden unos ocho helados más.

La **recta de regresión** es esa recta, elegida con un criterio preciso. Para cada temperatura predice las ventas típicas de un día con esa temperatura, es decir, el promedio de ventas que se esperaría si hubiera muchos días con la misma temperatura. Los puntos reales quedan arriba o abajo de ella; esas distancias verticales son lo que la recta no explica.

Su utilidad está en dos números. La pendiente dice cuánto cambia la respuesta, en promedio, por cada unidad de la explicativa. La ordenada al origen fija la altura de la recta. Con ellos se puede predecir la respuesta para una temperatura nueva y medir qué tan fuerte es la relación.

## Definición

:::definicion[Recta de regresión]
Para pares observados $(x_1, y_1), \dots, (x_n, y_n)$, la recta de regresión de $y$ sobre $x$ es
$$
\hat{y} = \hat{\beta}_0 + \hat{\beta}_1 x,
\qquad
\hat{\beta}_1 = \frac{\sum_{i=1}^{n} (x_i - \bar{x})(y_i - \bar{y})}{\sum_{i=1}^{n} (x_i - \bar{x})^2} = r\,\frac{s_y}{s_x},
\qquad
\hat{\beta}_0 = \bar{y} - \hat{\beta}_1 \bar{x}.
$$
Es la recta que minimiza la suma de los cuadrados de las distancias verticales entre los puntos y la recta.
:::

donde $\hat{y}$ es el valor predicho, $\hat{\beta}_0$ la ordenada al origen, $\hat{\beta}_1$ la pendiente, $\bar{x}$ y $\bar{y}$ las medias muestrales, $r$ el coeficiente de correlación de Pearson y $s_x$, $s_y$ las desviaciones estándar muestrales.

La recta estima la media condicional $\mathbb{E}[Y \mid X = x]$ bajo el modelo $Y = \beta_0 + \beta_1 x + \varepsilon$ con $\mathbb{E}[\varepsilon] = 0$. Requiere que los $x_i$ no sean todos iguales; si lo son, la pendiente no está definida.

## Cómo usar la visualización

Los puntos azules son los días observados y se pueden arrastrar; la recta naranja se recalcula con cada movimiento. El punto del color del texto, sin borde de arrastre, marca el centro de los datos, $(\bar{x}, \bar{y})$, y la guía punteada lee la predicción en el valor $x_0$ elegido con el control. La reproducción, después del botón de reinicio, agrega los días de uno en uno desde los dos primeros, y la recta se va acomodando.

Arrastra el día más caluroso hacia abajo y observa cómo gira la recta alrededor del centro. Reinicia y reproduce para ver la recta con dos, tres y cinco días. Lleva $x_0$ a la media de las temperaturas y compara la predicción con la venta media.

## Ejemplo

Temperaturas máximas, en grados Celsius, y helados vendidos en cinco días:

| $x$ | 18 | 21 | 24 | 27 | 30 |
|---|---|---|---|---|---|
| $y$ | 120 | 150 | 165 | 200 | 215 |

1. Medias: $\bar{x} = 24$ y $\bar{y} = 850/5 = 170$.
2. Desviaciones de $x$: $-6, -3, 0, 3, 6$; de $y$: $-50, -20, -5, 30, 45$.
3. $\sum (x_i - \bar{x})(y_i - \bar{y}) = 300 + 60 + 0 + 90 + 270 = 720$ y $\sum (x_i - \bar{x})^2 = 36 + 9 + 0 + 9 + 36 = 90$.
4. Pendiente: $\hat{\beta}_1 = 720/90 = 8$ helados por grado. Ordenada: $\hat{\beta}_0 = 170 - 8 \cdot 24 = -22$.
5. Recta: $\hat{y} = -22 + 8x$. Para 25 grados predice $-22 + 200 = 178$ helados. Los residuos son $-2, 4, -5, 6, -3$ y suman cero.

:::figura[Predicción del ejemplo: con 25 grados, la guía punteada lee 178 helados sobre la recta -22 + 8x.]{componente="RegressionPlayground"}
```yaml
modo: recta
nombres:
  x: temperatura máxima (°C)
  y: helados vendidos
puntos: [[18, 120], [21, 150], [24, 165], [27, 200], [30, 215]]
valores:
  consulta: 25
```
:::

## Propiedades

- **Pasa por el centro de los datos:** el punto $(\bar{x}, \bar{y})$ siempre está sobre la recta.
- **Residuos que suman cero:** $\sum_i (y_i - \hat{y}_i) = 0$, y son ortogonales a los $x_i$: $\sum_i x_i (y_i - \hat{y}_i) = 0$.
- **Pendiente y correlación:** $\hat{\beta}_1 = r\, s_y / s_x$; tienen el mismo signo y la pendiente es cero exactamente cuando $r = 0$.
- **No es simétrica:** la recta de $x$ sobre $y$ tiene pendiente $r\, s_x / s_y$ en el plano $(y, x)$, y en el plano $(x, y)$ las dos rectas coinciden solo si $|r| = 1$.
- **Sensible a puntos extremos:** un punto lejano en $x$ puede girar la recta, porque pesa más en la suma de cuadrados.

:::figura[Un día lejano: agregar un día de 40 grados con solo 130 helados, por ejemplo un día de lluvia, baja la pendiente de 8 a cerca de 0.6.]{componente="RegressionPlayground"}
```yaml
modo: recta
nombres:
  x: temperatura máxima (°C)
  y: helados vendidos
puntos: [[18, 120], [21, 150], [24, 165], [27, 200], [30, 215], [40, 130]]
valores:
  consulta: 30
```
:::

## Errores comunes

- **Interpretar la pendiente como efecto causal.** La recta describe una asociación; vender más helados no sube la temperatura, y una tercera variable puede producir la relación.
- **Usar la recta de $y$ sobre $x$ para predecir $x$ a partir de $y$.** Hay que ajustar la recta de $x$ sobre $y$, que es distinta salvo correlación perfecta.
- **Extrapolar lejos de los datos.** Con temperaturas entre 18 y 30 grados, predecir las ventas a 5 grados da $-22 + 40 = 18$, un número que nada en los datos respalda.
- **Ignorar la forma de la nube.** Una recta se puede ajustar a cualquier conjunto de puntos, aunque la relación sea curva; antes de interpretarla conviene mirar el diagrama de dispersión.

:::figura[Relación curva: el error de un tiro libre según la distancia al punto ideal forma una U perfecta, pero la recta ajustada es horizontal, con pendiente 0.]{componente="RegressionPlayground"}
```yaml
modo: recta
nombres:
  x: distancia de tiro (m)
  y: error del tiro (cm)
puntos: [[1, 16], [2, 9], [3, 4], [4, 1], [5, 0], [6, 1], [7, 4], [8, 9], [9, 16]]
valores:
  consulta: 5
```
:::

## Conexiones

La pendiente se obtiene con [[minimos-cuadrados-ordinarios]] y es el [[coeficiente-de-correlacion-de-pearson]] reescalado por las desviaciones estándar. La recta estima la [[esperanza-condicional]] cuando la relación es lineal. Lo que no explica son los [[residuos]], y qué tanto explica lo mide el [[coeficiente-de-determinacion-r-cuadrada]].

## Formulario

:::formula[Recta ajustada]
$$
\hat{y} = \hat{\beta}_0 + \hat{\beta}_1 x
$$

- $\hat{y}$: respuesta predicha; $x$: variable explicativa; $\hat{\beta}_0$: ordenada al origen; $\hat{\beta}_1$: pendiente.
:::

:::formula[Pendiente]
$$
\hat{\beta}_1 = \frac{\sum_{i=1}^{n} (x_i - \bar{x})(y_i - \bar{y})}{\sum_{i=1}^{n} (x_i - \bar{x})^2} = r\,\frac{s_y}{s_x}
$$

- $x_i$, $y_i$: observaciones; $n$: número de pares; $\bar{x}$, $\bar{y}$: medias; $r$: correlación de Pearson; $s_x$, $s_y$: desviaciones estándar muestrales.
:::

:::formula[Ordenada al origen]
$$
\hat{\beta}_0 = \bar{y} - \hat{\beta}_1 \bar{x}
$$

- Garantiza que la recta pase por $(\bar{x}, \bar{y})$.
:::

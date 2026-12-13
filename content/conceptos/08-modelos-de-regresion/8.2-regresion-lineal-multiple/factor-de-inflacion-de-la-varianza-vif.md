---
id: factor-de-inflacion-de-la-varianza-vif
titulo: Factor de inflación de la varianza (VIF)
titulo_en: Variance inflation factor
alias:
  - VIF
  - FIV
  - tolerancia
modulo: 8
submodulo: '8.2'
orden: 16
nivel: intermedio
prerrequisitos:
  - multicolinealidad
  - coeficiente-de-determinacion-r-cuadrada
etiquetas:
  - multicolinealidad
  - diagnóstico
  - varianza de los coeficientes
  - regresión auxiliar
resumen: >
  Mide cuántas veces crece la varianza de un coeficiente por la relación lineal de su predictor con los demás;
  se calcula como 1/(1 - R²) de la regresión del predictor sobre el resto.
formula: '\text{VIF}_j = \frac{1}{1 - R_j^2}'
visualizacion:
  componente: RegressionPlayground
  parametros:
    modo: vif
    valores:
      dependencia: 0.9
      rho: 0.3
    casos:
      - nombre: 'Baños casi determinados'
        descripcion: 'Con dependencia 0.9, el número de baños se explica en buena parte por superficie y recámaras y su VIF pasa de 5.'
        valores: {dependencia: 0.9, rho: 0.3}
      - nombre: 'Sin dependencia'
        descripcion: 'Con dependencia 0 y correlación baja, todos los VIF quedan cerca de 1.'
        valores: {dependencia: 0, rho: 0.3}
      - nombre: 'Dependencia casi exacta'
        descripcion: 'Con dependencia 0.99, los tres VIF se disparan, incluso los de superficie y recámaras.'
        valores: {dependencia: 0.99, rho: 0.3}
referencias:
  - clave: james-isl
    capitulo: '3.3'
  - clave: montgomery-doe
publicado: true
---

## Intuición

Un modelo de precios de vivienda usa superficie, número de recámaras y número de baños. Las casas grandes tienen más recámaras y más baños, así que los tres predictores comparten información. ¿Cuánto daño hace esa superposición a la precisión de cada coeficiente?

La forma de medirlo es preguntar qué tan bien se puede adivinar un predictor a partir de los otros. Si el número de baños se predice casi perfecto con superficie y recámaras, aporta poca información propia y su coeficiente se estimará con mucha incertidumbre. Esa pregunta se contesta con una regresión auxiliar del predictor sobre los demás y su $R^2$.

El **factor de inflación de la varianza** convierte esa $R^2$ en un multiplicador: dice cuántas veces es mayor la varianza del coeficiente que si el predictor no tuviera relación con los demás. Un VIF de 1 significa nada de inflación; uno de 10, una varianza 10 veces mayor y un error estándar $\sqrt{10} \approx 3.2$ veces mayor.

## Definición

Para el predictor $x_j$ de un modelo con $p$ predictores, sea $R_j^2$ el coeficiente de determinación de la **regresión auxiliar** de $x_j$ sobre los otros $p - 1$ predictores (con ordenada). El factor de inflación de la varianza es

$$\text{VIF}_j = \frac{1}{1 - R_j^2},$$

y su recíproco, $1 - R_j^2$, se llama **tolerancia**. Con él, la varianza del coeficiente se escribe

$$\operatorname{Var}(\hat{\beta}_j) = \frac{\sigma^2}{(n - 1)\, s_j^2}\cdot \text{VIF}_j,$$

donde $\sigma^2$ es la varianza del error, $n$ el número de observaciones y $s_j^2$ la varianza muestral de $x_j$. Equivalentemente, si $\mathbf{R}$ es la matriz de correlaciones de los predictores, $\text{VIF}_j$ es el elemento diagonal $j$ de $\mathbf{R}^{-1}$.

El VIF vale al menos 1. Como guía usual, valores mayores que 5 o que 10 señalan multicolinealidad preocupante; son convenciones, no umbrales con justificación teórica.

## Cómo usar la visualización

Las barras son los VIF de tres predictores de un modelo de vivienda; las líneas rojas punteadas marcan los umbrales usuales 5 y 10. El número de baños se construye como una mezcla de superficie y recámaras más ruido propio, y el control de dependencia fija el peso de la mezcla. El otro control fija la correlación entre superficie y recámaras. El panel da cada VIF junto con la $R^2$ de su regresión auxiliar. La reproducción, tras el botón de reinicio, sube la dependencia desde 0 hasta el valor elegido.

Reproduce y observa que la barra de baños crece primero, y luego también las otras dos. Sube la correlación entre superficie y recámaras con dependencia 0 y mira qué barras se mueven.

## Ejemplo

En una muestra de casas, la regresión de baños sobre superficie y recámaras tiene $R^2 = 0.9$; la de superficie sobre recámaras y baños, $R^2 = 0.75$; la de recámaras sobre superficie y baños, $R^2 = 0.6$.

1. Baños: $\text{VIF} = 1/(1 - 0.9) = 10$; tolerancia 0.1.
2. Superficie: $\text{VIF} = 1/(1 - 0.75) = 4$.
3. Recámaras: $\text{VIF} = 1/(1 - 0.6) = 2.5$.
4. El error estándar del coeficiente de baños es $\sqrt{10} = 3.16$ veces el que tendría sin relación con los otros predictores; el de superficie, $\sqrt{4} = 2$ veces.
5. Con dos predictores de correlación $\rho = 0.95$, la regresión auxiliar tiene $R^2 = 0.9025$ y ambos VIF valen $1/0.0975 = 10.26$.

:::figura[Sin dependencia: con dependencia 0 y correlación 0.3 entre superficie y recámaras, los VIF son 1.12, 1.07 y 1.05, todos cerca de 1.]{componente="RegressionPlayground"}
```yaml
modo: vif
valores:
  dependencia: 0
  rho: 0.3
```
:::

## Propiedades

- **Rango:** $\text{VIF}_j \geq 1$, con igualdad cuando $x_j$ no tiene correlación con los demás predictores; tiende a infinito con dependencia exacta.
- **Inflación del error estándar:** el error estándar crece por $\sqrt{\text{VIF}_j}$.
- **Dos predictores:** $\text{VIF}_1 = \text{VIF}_2 = 1/(1 - \rho^2)$.
- **Detecta dependencias de varios predictores:** la regresión auxiliar usa todos los demás a la vez, así que capta combinaciones que las correlaciones de pares no muestran.
- **No depende de la respuesta:** solo usa los predictores; el mismo VIF vale para cualquier $y$.

:::figura[Dependencia casi exacta: con dependencia 0.99, los VIF de superficie, recámaras y baños suben a 26.60, 22.45 y 64.25; la dependencia de baños arrastra a los otros dos.]{componente="RegressionPlayground"}
```yaml
modo: vif
valores:
  dependencia: 0.99
  rho: 0.3
```
:::

## Errores comunes

- **Tomar 5 o 10 como reglas exactas.** Son convenciones; lo que importa es si el error estándar resultante permite responder la pregunta de interés.
- **Calcular el VIF de las potencias o interacciones sin centrar.** $x$ y $x^2$ tienen VIF altos por construcción; centrar $x$ lo reduce sin cambiar el ajuste.
- **Revisar solo correlaciones de pares.** Con tres o más predictores, un VIF alto puede aparecer sin ninguna correlación de pares alta.
- **Eliminar automáticamente el predictor con mayor VIF.** Puede ser el de mayor interés; antes conviene evaluar si la precisión obtenida basta.

:::figura[Correlación de pares sin dependencia extra: con correlación 0.9 entre superficie y recámaras y dependencia 0, sus VIF son 5.91 y 5.90, mientras el de baños queda en 1.01.]{componente="RegressionPlayground"}
```yaml
modo: vif
valores:
  dependencia: 0
  rho: 0.9
```
:::

## Conexiones

El VIF cuantifica la [[multicolinealidad]] mediante la [[coeficiente-de-determinacion-r-cuadrada|R cuadrada]] de una regresión auxiliar, y explica cuánto se agrandan los errores estándar de la [[inferencia-sobre-los-coeficientes]]. Su caso límite, un VIF infinito, es la [[trampa-de-las-variables-dummy]]. Los productos de la [[regresion-polinomial]] y los [[terminos-de-interaccion]] suelen tener VIF altos si no se centran las variables.

## Formulario

:::formula[Factor de inflación de la varianza]
$$
\text{VIF}_j = \frac{1}{1 - R_j^2}
$$

- $\text{VIF}_j$: factor de inflación del predictor $j$.
- $R_j^2$: $R^2$ de la regresión de $x_j$ sobre los demás predictores.
:::

:::formula[Tolerancia]
$$
\text{TOL}_j = 1 - R_j^2 = \frac{1}{\text{VIF}_j}
$$

- $\text{TOL}_j$: fracción de la variación de $x_j$ que no explican los demás predictores.
:::

:::formula[Varianza del coeficiente]
$$
\operatorname{Var}(\hat{\beta}_j) = \frac{\sigma^2}{(n - 1)\, s_j^2}\cdot \text{VIF}_j
$$

- $\hat{\beta}_j$: estimador del coeficiente del predictor $j$.
- $\sigma^2$: varianza del error.
- $n$: número de observaciones.
- $s_j^2$: varianza muestral de $x_j$.
:::

:::formula[VIF con dos predictores]
$$
\text{VIF}_1 = \text{VIF}_2 = \frac{1}{1 - \rho^2}
$$

- $\rho$: correlación entre los dos predictores.
:::

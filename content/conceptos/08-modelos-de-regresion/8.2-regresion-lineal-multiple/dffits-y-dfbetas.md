---
id: dffits-y-dfbetas
titulo: DFFITS y DFBETAS
titulo_en: DFFITS and DFBETAS
alias:
  - DFFIT
  - DFBETA
  - medidas de influencia por eliminación
modulo: 8
submodulo: '8.2'
orden: 27
nivel: avanzado
prerrequisitos:
  - distancia-de-cook
etiquetas:
  - diagnóstico
  - observaciones influyentes
  - eliminación de casos
  - coeficientes
resumen: >
  DFFITS mide cuánto cambia el valor ajustado de una observación al quitarla, y DFBETAS cuánto cambia cada
  coeficiente, ambos en errores estándar, para saber qué parte del modelo mueve cada punto.
formula: '\text{DFFITS}_i = t_i\sqrt{\frac{h_{ii}}{1 - h_{ii}}}'
visualizacion:
  componente: RegressionPlayground
  parametros:
    modo: dffits-dfbetas
    valores:
      posicion: 3
      n: 20
      estadistico: 0
referencias:
  - clave: hastie-esl
  - clave: james-isl
publicado: true
---

## Intuición

Un analista financiero estima la beta de una acción regresando sus rendimientos semanales contra los del mercado. Una semana de desplome general con un rendimiento atípico de la acción puede cambiar la beta estimada, y eso cambia la recomendación. La distancia de Cook avisa que la semana es influyente, pero no dice qué movió: ¿la beta, el intercepto, o solo el ajuste en esa semana?

**DFFITS** y **DFBETAS** responden por partes. DFFITS mira el valor ajustado de la propia observación: cuánto se movió la predicción de esa semana al quitarla, medido en errores estándar. DFBETAS mira cada coeficiente por separado: cuántos errores estándar se movió la beta, cuántos el intercepto. Así se distingue una semana que solo desplaza el nivel de la recta de una que cambia su inclinación, que es la que importa para la recomendación.

## Definición

Sea $\hat{\boldsymbol\beta}_{(i)}$ el estimador de mínimos cuadrados sin la observación $i$, $s_{(i)}$ la desviación residual estimada sin ella, $h_{ii}$ su apalancamiento y $t_i = e_i/(s_{(i)}\sqrt{1 - h_{ii}})$ su residuo estudentizado externo, con $e_i$ el residuo ordinario.

$$\text{DFFITS}_i = \frac{\hat y_i - \hat y_{i(i)}}{s_{(i)}\sqrt{h_{ii}}} = t_i\sqrt{\frac{h_{ii}}{1 - h_{ii}}},$$

donde $\hat y_i$ es el valor ajustado con todos los datos y $\hat y_{i(i)}$ el valor ajustado para $\mathbf{x}_i$ sin la observación $i$.

$$\text{DFBETAS}_{ij} = \frac{\hat\beta_j - \hat\beta_{j(i)}}{s_{(i)}\sqrt{c_{jj}}},$$

donde $\hat\beta_j$ es el coeficiente $j$ con todos los datos, $\hat\beta_{j(i)}$ el mismo sin la observación $i$ y $c_{jj}$ el elemento diagonal $j$ de $(\mathbf{X}^\top\mathbf{X})^{-1}$. Sin reajustar, $\hat{\boldsymbol\beta} - \hat{\boldsymbol\beta}_{(i)} = (\mathbf{X}^\top\mathbf{X})^{-1}\mathbf{x}_i\,e_i/(1 - h_{ii})$.

Umbrales usuales con $n$ observaciones y $p$ coeficientes: $|\text{DFFITS}_i| > 2\sqrt{p/n}$ y $|\text{DFBETAS}_{ij}| > 2/\sqrt{n}$.

## Cómo usar la visualización

El panel izquierdo muestra las semanas y una observación móvil arrastrable, con la recta de todos los datos y la recta sin la móvil. El panel derecho grafica, por observación, la medida elegida en el selector: DFFITS, DFBETAS de la pendiente o DFBETAS del intercepto, con sus umbrales positivo y negativo. La reproducción lleva la observación móvil desde el centro hasta la posición elegida.

Con la posición lejana y fuera de la recta, compara DFFITS con DFBETAS de la pendiente: ambos rebasan el umbral. Cambia a la posición central fuera de la recta y alterna entre las dos DFBETAS: el intercepto se mueve, la pendiente casi no.

## Ejemplo

En una regresión con $n = 25$ semanas y $p = 2$, la semana del desplome tiene $h = 0.30$, residuo estudentizado externo $t = -3.5$, y al quitarla la beta pasa de $1.40$ a $1.10$ con $s_{(i)}\sqrt{c_{11}} = 0.12$.

1. DFFITS: $-3.5\sqrt{0.30/0.70} = -3.5 \times 0.655 = -2.29$.
2. Umbral de DFFITS: $2\sqrt{2/25} = 0.57$; $|-2.29|$ lo rebasa con mucho.
3. DFBETAS de la beta: $(1.40 - 1.10)/0.12 = 2.5$.
4. Umbral de DFBETAS: $2/\sqrt{25} = 0.4$. La semana mueve la beta 2.5 errores estándar; la recomendación depende de ella.

:::figura[Una semana extrema: la observación lejana y fuera de la recta tiene DFFITS = -7.31, con umbral ±0.55.]{componente="RegressionPlayground"}
```yaml
modo: dffits-dfbetas
valores:
  posicion: 3
  n: 25
  estadistico: 0
```
:::

## Propiedades

- **Relación con Cook:** $D_i \approx \text{DFFITS}_i^2/p$ cuando $s_{(i)} \approx s$; ambos miden el cambio del ajuste.
- **Signo:** DFFITS y DFBETAS conservan el signo del cambio, a diferencia de $D_i$.
- **Una medida por coeficiente:** DFBETAS es una matriz de $n \times p$; un punto puede ser influyente para un coeficiente y no para otro.
- **Sin reajustes:** las fórmulas cerradas usan un solo ajuste y la identidad $(n - p - 1)s_{(i)}^2 = (n - p)s^2 - e_i^2/(1 - h_{ii})$.

:::figura[DFBETAS de la pendiente: la misma semana extrema mueve la pendiente -5.86 errores estándar, frente al umbral ±0.39.]{componente="RegressionPlayground"}
```yaml
modo: dffits-dfbetas
valores:
  posicion: 3
  n: 25
  estadistico: 1
```
:::

## Errores comunes

- **Revisar solo DFFITS.** Un punto puede tener DFFITS moderado y aun así cambiar mucho el coeficiente de interés; DFBETAS lo muestra.
- **Comparar DFBETAS de distintos coeficientes en sus unidades.** Están estandarizados por el error estándar de cada coeficiente, justamente para poder compararlos.
- **Aplicar el umbral $2/\sqrt{n}$ con muestras enormes.** Con miles de datos casi cualquier punto lo rebasa; conviene ordenar los valores y revisar los más extremos.

:::figura[Mueve el nivel, no la inclinación: la semana central fuera de la recta tiene DFBETAS del intercepto 0.56 y DFBETAS de la pendiente 0.]{componente="RegressionPlayground"}
```yaml
modo: dffits-dfbetas
valores:
  posicion: 2
  n: 25
  estadistico: 2
```
:::

## Conexiones

DFFITS y DFBETAS desagregan el cambio que resume la [[distancia-de-cook]], usan el [[apalancamiento]] y el residuo estudentizado externo de los [[residuos-estudentizados]], y sus errores estándar son los de la [[inferencia-sobre-los-coeficientes]].

## Formulario

:::formula[DFFITS]
$$
\text{DFFITS}_i = \frac{\hat y_i - \hat y_{i(i)}}{s_{(i)}\sqrt{h_{ii}}} = t_i\sqrt{\frac{h_{ii}}{1 - h_{ii}}}
$$

- $\hat y_i$: valor ajustado de la observación $i$ con todos los datos.
- $\hat y_{i(i)}$: valor ajustado para la observación $i$ sin ella.
- $s_{(i)}$: desviación residual sin la observación $i$.
- $h_{ii}$: apalancamiento de la observación $i$.
- $t_i$: residuo estudentizado externo.
:::

:::formula[DFBETAS]
$$
\text{DFBETAS}_{ij} = \frac{\hat\beta_j - \hat\beta_{j(i)}}{s_{(i)}\sqrt{c_{jj}}}
$$

- $\hat\beta_j$: coeficiente $j$ con todos los datos.
- $\hat\beta_{j(i)}$: coeficiente $j$ sin la observación $i$.
- $c_{jj}$: elemento diagonal $j$ de $(\mathbf{X}^\top\mathbf{X})^{-1}$.
- $s_{(i)}$: desviación residual sin la observación $i$.
:::

:::formula[Cambio de los coeficientes sin reajustar]
$$
\hat{\boldsymbol\beta} - \hat{\boldsymbol\beta}_{(i)} = \frac{(\mathbf{X}^\top\mathbf{X})^{-1}\mathbf{x}_i\,e_i}{1 - h_{ii}}
$$

- $\mathbf{X}$: matriz de diseño.
- $\mathbf{x}_i$: vector de predictores de la observación $i$.
- $e_i$: residuo ordinario de la observación $i$.
- $h_{ii}$: apalancamiento de la observación $i$.
:::

:::formula[Umbrales]
$$
|\text{DFFITS}_i| > 2\sqrt{\frac{p}{n}}, \qquad |\text{DFBETAS}_{ij}| > \frac{2}{\sqrt{n}}
$$

- $p$: número de coeficientes, el intercepto incluido.
- $n$: número de observaciones.
:::

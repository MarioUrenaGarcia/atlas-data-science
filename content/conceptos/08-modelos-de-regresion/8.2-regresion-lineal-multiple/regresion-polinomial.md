---
id: regresion-polinomial
titulo: Regresión polinomial
titulo_en: Polynomial regression
alias:
  - ajuste polinomial
  - regresión cuadrática
  - regresión cúbica
modulo: 8
submodulo: '8.2'
orden: 12
nivel: intermedio
prerrequisitos:
  - regresion-lineal-multiple-en-forma-matricial
relaciones:
  - tipo: relacionado
    id: sobreajuste-y-subajuste
  - tipo: relacionado
    id: caracteristicas-polinomiales
etiquetas:
  - no linealidad
  - polinomios
  - sobreajuste
  - regresión múltiple
  - complejidad del modelo
resumen: >
  Agrega potencias de x como columnas de la matriz de diseño para ajustar curvas; el modelo sigue siendo lineal
  en los coeficientes y se estima por mínimos cuadrados, pero grados altos sobreajustan.
formula: 'y = \beta_0 + \beta_1 x + \beta_2 x^2 + \dots + \beta_d x^d + \varepsilon'
visualizacion:
  componente: RegressionPlayground
  parametros:
    modo: polinomial
    nombres:
      x: horas desde las 8 de la mañana
      y: demanda eléctrica (cientos de MW)
    valores:
      complejidad: 3
      n: 40
      ruido: 1.5
    casos:
      - nombre: 'Grado 3'
        descripcion: 'Un polinomio cúbico sigue la subida y la bajada de la demanda con cuatro coeficientes.'
        valores: {complejidad: 3, n: 40, ruido: 1.5}
      - nombre: 'Recta'
        descripcion: 'Con grado 1, la recta no puede seguir la curva y ambos errores quedan altos.'
        valores: {complejidad: 1, n: 40, ruido: 1.5}
      - nombre: 'Grado 10 con pocos datos'
        descripcion: 'Con 15 observaciones y grado 10, la curva persigue el ruido y el error en datos nuevos se dispara.'
        valores: {complejidad: 10, n: 15, ruido: 1.5}
referencias:
  - clave: james-isl
    capitulo: '7.1'
  - clave: hastie-esl
publicado: true
---

## Intuición

La demanda eléctrica de una ciudad sube durante la mañana, alcanza un máximo a mediodía y baja por la tarde. Una recta no puede seguir esa forma. Pero la regresión lineal no exige que la relación con $x$ sea recta: exige que la respuesta sea una combinación lineal de columnas. Si además de $x$ se agrega una columna con $x^2$, el ajuste puede ser una parábola; con $x^3$, una cúbica.

Los coeficientes se siguen calculando con las mismas ecuaciones normales, porque cada potencia es solo una columna más. Lo que cambia es la flexibilidad. Un polinomio de grado bajo puede quedarse corto y no seguir la curva. Uno de grado muy alto tiene tantos coeficientes que puede pasar casi por cada punto, siguiendo el ruido en lugar de la tendencia: ajusta muy bien los datos con los que se estimó y muy mal datos nuevos.

Elegir el grado es elegir el equilibrio entre esos dos extremos.

## Definición

La **regresión polinomial** de grado $d$ es el modelo

$$y_i = \beta_0 + \beta_1 x_i + \beta_2 x_i^2 + \dots + \beta_d x_i^d + \varepsilon_i,$$

donde $y_i$ es la respuesta, $x_i$ el predictor, $\beta_0, \dots, \beta_d$ los coeficientes, $d$ el grado y $\varepsilon_i$ el error. En forma matricial, la matriz de diseño tiene las columnas $\mathbf{1}, \mathbf{x}, \mathbf{x}^2, \dots, \mathbf{x}^d$ (potencias elemento a elemento), y

$$\hat{\boldsymbol{\beta}} = (\mathbf{X}^\top\mathbf{X})^{-1}\mathbf{X}^\top\mathbf{y}.$$

El modelo es no lineal en $x$ pero lineal en los parámetros, por eso conserva toda la teoría de mínimos cuadrados: errores estándar, pruebas $t$ y $F$, bandas. Se necesitan al menos $d + 1$ valores distintos de $x$ para que $\mathbf{X}^\top\mathbf{X}$ sea invertible.

## Cómo usar la visualización

Los puntos son 40 mediciones de la demanda a lo largo del día; la curva punteada verde es la relación verdadera y la naranja el polinomio ajustado. El panel compara el error cuadrático medio en los datos de entrenamiento con el de 1000 datos nuevos, y con el piso que impone el ruido, $\sigma^2$. Los controles fijan el grado, el número de observaciones y el ruido. La reproducción, tras el botón de reinicio, sube el grado de uno en uno desde la recta.

Reproduce y observa que el error de entrenamiento baja en cada paso, mientras que el de datos nuevos baja y luego sube. Reduce las observaciones a 15 con grado 10 y mira cómo oscila la curva entre los puntos.

## Ejemplo

El consumo de combustible de un auto, en litros por 100 km, se midió a cinco velocidades: 60, 70, 80, 90 y 100 km/h. Con $x = (v - 80)/10$, los valores de $x$ son $-2, -1, 0, 1, 2$ y los consumos 8.7, 7.4, 6.6, 6.8 y 8.5.

1. Sumas: $\sum x_i = 0$, $\sum x_i^2 = 10$, $\sum x_i^3 = 0$, $\sum x_i^4 = 34$; $\sum y_i = 38$, $\sum x_i y_i = -1$, $\sum x_i^2 y_i = 83$.
2. Ecuaciones normales del modelo cuadrático: $5 b_0 + 10 b_2 = 38$, $10 b_1 = -1$ y $10 b_0 + 34 b_2 = 83$.
3. De la segunda, $b_1 = -0.1$. De la primera, $b_0 = 7.6 - 2 b_2$; sustituyendo en la tercera, $76 + 14 b_2 = 83$, así que $b_2 = 0.5$ y $b_0 = 6.6$.
4. Ajuste: $\hat{y} = 6.6 - 0.1 x + 0.5 x^2$, con suma de cuadrados de residuos 0.1; la recta $\hat{y} = 7.6 - 0.1 x$ deja 3.6.
5. El mínimo de la parábola está en $x = 0.1/(2 \times 0.5) = 0.1$, es decir, a 81 km/h.

:::figura[Grado moderado con muchos datos: con 200 observaciones y grado 4, el error en datos nuevos es 2.715, cerca del piso del ruido, 2.25.]{componente="RegressionPlayground"}
```yaml
modo: polinomial
nombres:
  x: horas desde las 8 de la mañana
  y: demanda eléctrica (cientos de MW)
valores:
  complejidad: 4
  n: 200
  ruido: 1.5
```
:::

## Propiedades

- **Lineal en los parámetros:** se estima con mínimos cuadrados ordinarios y toda la inferencia del modelo lineal aplica.
- **El error de entrenamiento nunca sube con el grado:** cada polinomio de grado $d$ es un caso particular del de grado $d + 1$.
- **El error en datos nuevos tiene forma de U:** baja mientras el modelo gana flexibilidad útil y sube cuando empieza a seguir el ruido.
- **Columnas muy correlacionadas:** $x$, $x^2$ y $x^3$ se parecen mucho en rangos positivos; centrar $x$ o usar polinomios ortogonales mejora el condicionamiento sin cambiar el ajuste.
- **Comportamiento en los extremos:** fuera del rango de los datos, un polinomio crece sin control; no sirve para extrapolar.

:::figura[Sobreajuste: con 15 observaciones y grado 10, el error de entrenamiento baja a 0.799, menos que el ruido, pero el error en datos nuevos pasa de 126 mil: entre los puntos la curva oscila sin control.]{componente="RegressionPlayground"}
```yaml
modo: polinomial
nombres:
  x: horas desde las 8 de la mañana
  y: demanda eléctrica (cientos de MW)
valores:
  complejidad: 10
  n: 15
  ruido: 1.5
```
:::

## Errores comunes

- **Pensar que es un modelo no lineal.** Es no lineal en $x$, pero lineal en los coeficientes; no requiere optimización iterativa.
- **Elegir el grado por el error de entrenamiento o la $R^2$.** Siempre mejoran con el grado; el grado se elige con datos nuevos, validación cruzada o criterios de información como el AIC.
- **Interpretar cada coeficiente por separado.** $\beta_1$ no es "el efecto de $x$": la pendiente en un punto es $\beta_1 + 2\beta_2 x + \dots$ y depende de $x$.
- **Usar un grado bajo por precaución.** Un modelo demasiado rígido también falla: deja residuos con patrón y sesga las predicciones.

:::figura[Subajuste: la recta, grado 1, tiene error de entrenamiento 6.768 y en datos nuevos 11.386, ambos lejos del piso de 2.25, porque no puede seguir la curva.]{componente="RegressionPlayground"}
```yaml
modo: polinomial
nombres:
  x: horas desde las 8 de la mañana
  y: demanda eléctrica (cientos de MW)
valores:
  complejidad: 1
  n: 40
  ruido: 1.5
```
:::

## Conexiones

La regresión polinomial usa [[caracteristicas-polinomiales]] dentro de la [[regresion-lineal-multiple-en-forma-matricial]], y es la puerta de entrada al [[sobreajuste-y-subajuste]]. Con tantos coeficientes como puntos, coincide con la [[interpolacion-polinomial]]. Los [[splines-de-regresion]] logran flexibilidad sin las oscilaciones de los grados altos, y las [[transformaciones-de-variables-en-regresion]] son otra forma de capturar curvatura.

## Formulario

:::formula[Modelo polinomial]
$$
y_i = \beta_0 + \beta_1 x_i + \beta_2 x_i^2 + \dots + \beta_d x_i^d + \varepsilon_i
$$

- $y_i$: respuesta de la observación $i$.
- $x_i$: predictor.
- $\beta_0, \dots, \beta_d$: coeficientes del polinomio.
- $d$: grado del polinomio.
- $\varepsilon_i$: error aleatorio.
:::

:::formula[Estimador de mínimos cuadrados]
$$
\hat{\boldsymbol{\beta}} = (\mathbf{X}^\top\mathbf{X})^{-1}\mathbf{X}^\top\mathbf{y}
$$

- $\hat{\boldsymbol{\beta}}$: vector de coeficientes estimados.
- $\mathbf{X}$: matriz de diseño con columnas $\mathbf{1}, \mathbf{x}, \dots, \mathbf{x}^d$.
- $\mathbf{y}$: vector de respuestas.
:::

:::formula[Pendiente en un punto]
$$
\frac{d\hat{y}}{dx} = b_1 + 2 b_2 x + \dots + d\, b_d x^{d-1}
$$

- $\hat{y}$: valor ajustado.
- $b_k$: coeficiente estimado de la potencia $k$.
- $x$: punto donde se evalúa la pendiente.
- $d$: grado del polinomio.
:::

:::formula[Error cuadrático medio]
$$
\text{ECM} = \frac{1}{m}\sum_{i=1}^{m} (y_i - \hat{y}_i)^2
$$

- $m$: número de observaciones evaluadas, de entrenamiento o nuevas.
- $y_i$: respuesta observada.
- $\hat{y}_i$: predicción del polinomio.
:::

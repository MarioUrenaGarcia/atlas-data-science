---
id: regresion-lineal-multiple-en-forma-matricial
titulo: Regresión lineal múltiple en forma matricial
titulo_en: Multiple linear regression in matrix form
alias:
  - modelo lineal general
  - y = Xβ + ε
  - regresión múltiple
modulo: 8
submodulo: '8.2'
orden: 1
nivel: intermedio
prerrequisitos:
  - minimos-cuadrados-ordinarios
  - matriz-identidad-y-matriz-inversa
  - matriz-transpuesta
relaciones:
  - tipo: generaliza
    id: recta-de-regresion
etiquetas:
  - regresión múltiple
  - matriz de diseño
  - mínimos cuadrados
  - álgebra lineal
  - plano de regresión
resumen: >
  Escribe la regresión con varias variables explicativas como y = Xβ + ε, con una fila de la matriz X por
  observación. La solución de mínimos cuadrados es β̂ = (XᵀX)⁻¹Xᵀy.
formula: '\mathbf{y} = \mathbf{X}\boldsymbol{\beta} + \boldsymbol{\varepsilon}, \qquad \hat{\boldsymbol{\beta}} = (\mathbf{X}^\top\mathbf{X})^{-1}\mathbf{X}^\top\mathbf{y}'
visualizacion:
  componente: RegressionPlayground
  parametros:
    modo: plano
    nombres:
      x: superficie (decenas de m²)
      x2: antigüedad (décadas)
      y: precio (cientos de miles de pesos)
    valores:
      b1: 1.5
      b2: -1
      ruido: 2
      n: 30
      rho: 0.3
    casos:
      - nombre: 'Treinta departamentos'
        descripcion: 'Con 30 departamentos el plano ajustado tiene coeficientes cercanos a los verdaderos, 1.5 y -1.'
        valores: {b1: 1.5, b2: -1, ruido: 2, n: 30, rho: 0.3}
      - nombre: 'Sin ruido'
        descripcion: 'Con desviación 0, los departamentos caen sobre el plano verdadero y el ajuste lo recupera exacto.'
        valores: {b1: 1.5, b2: -1, ruido: 0, n: 30, rho: 0.3}
      - nombre: 'Antigüedad sin efecto'
        descripcion: 'Con efecto 0 para la antigüedad, el plano queda casi horizontal en esa dirección.'
        valores: {b1: 1.5, b2: 0, ruido: 2, n: 30, rho: 0.3}
referencias:
  - clave: hastie-esl
    capitulo: '3.2'
  - clave: james-isl
    capitulo: '3.2'
publicado: true
---

## Intuición

El precio de un departamento no depende solo de su superficie: a igual superficie, uno más antiguo suele valer menos. Con dos variables explicativas, la recta se convierte en un plano: cada departamento es un punto en tres dimensiones, superficie, antigüedad y precio, y el modelo busca el plano que pasa más cerca de todos, midiendo las distancias verticales.

Con más variables ya no se puede dibujar, pero las cuentas siguen siendo las mismas. La forma matricial las escribe todas de una vez. Cada observación es un renglón de una tabla, la **matriz de diseño**, con un 1 para la ordenada y después los valores de las variables. Los coeficientes forman un vector, y el modelo completo cabe en una línea: respuesta igual a matriz por coeficientes más error.

La ventaja no es solo de notación. La solución de mínimos cuadrados queda en una sola fórmula, válida para cualquier número de variables, y las propiedades del estimador se obtienen con álgebra de matrices.

## Definición

:::definicion[Modelo lineal en forma matricial]
Con $n$ observaciones y $k$ variables explicativas, sea $\mathbf{y} \in \mathbb{R}^n$ el vector de respuestas, $\mathbf{X}$ la matriz de diseño de $n \times p$, con $p = k + 1$, cuya primera columna es de unos y cuya fila $i$ es $(1, x_{i1}, \dots, x_{ik})$. El modelo es
$$
\mathbf{y} = \mathbf{X}\boldsymbol{\beta} + \boldsymbol{\varepsilon}, \qquad \mathbb{E}[\boldsymbol{\varepsilon}] = \mathbf{0}, \qquad \operatorname{Var}(\boldsymbol{\varepsilon}) = \sigma^2 \mathbf{I}.
$$
Si $\mathbf{X}$ tiene rango $p$, el estimador de mínimos cuadrados es
$$
\hat{\boldsymbol{\beta}} = (\mathbf{X}^\top\mathbf{X})^{-1}\mathbf{X}^\top\mathbf{y}.
$$
:::

donde $\boldsymbol{\beta} = (\beta_0, \dots, \beta_k)^\top$ es el vector de coeficientes, $\boldsymbol{\varepsilon}$ el vector de errores, $\sigma^2$ su varianza común, $\mathbf{I}$ la matriz identidad de $n \times n$, $\mathbf{X}^\top$ la transpuesta de $\mathbf{X}$ y $(\cdot)^{-1}$ la inversa.

El coeficiente $\beta_j$ es el cambio en la respuesta media por unidad de $x_j$ manteniendo fijas las demás variables. La condición de rango falla si una columna es combinación lineal de otras; entonces $\mathbf{X}^\top\mathbf{X}$ no se puede invertir.

## Cómo usar la visualización

Cada departamento es un punto en tres dimensiones: superficie, antigüedad y precio. La superficie naranja es el plano ajustado, $\hat{y} = b_0 + b_1 x_1 + b_2 x_2$, y las sombras en el piso ubican cada punto en el plano de las dos variables. Debajo se escriben las primeras filas de la matriz de diseño, con su columna de unos. Los controles fijan los efectos verdaderos, el ruido, el número de departamentos y qué tanto depende la antigüedad de la superficie. La reproducción, tras el botón de reinicio, agrega las filas de una en una desde cuatro. La escena se gira arrastrando.

Gira la escena hasta ver el plano de canto. Reinicia y reproduce para ver el plano estabilizarse. Sube la dependencia entre predictores y observa los coeficientes.

## Ejemplo

Cinco departamentos con superficie $x_1$ (decenas de m²), antigüedad $x_2$ (décadas) y precio $y$ (decenas de miles de pesos):

| $x_1$ | 5 | 6 | 8 | 9 | 7 |
|---|---|---|---|---|---|
| $x_2$ | 1 | 3 | 2 | 4 | 0 |
| $y$ | 200 | 190 | 260 | 245 | 260 |

1. La matriz de diseño tiene filas $(1, 5, 1), (1, 6, 3), (1, 8, 2), (1, 9, 4), (1, 7, 0)$.
2. $\mathbf{X}^\top\mathbf{X} = \begin{pmatrix} 5 & 35 & 10 \\ 35 & 255 & 75 \\ 10 & 75 & 30 \end{pmatrix}$ y $\mathbf{X}^\top\mathbf{y} = (1155,\ 8245,\ 2270)^\top$.
3. Resolver $(\mathbf{X}^\top\mathbf{X})\hat{\boldsymbol{\beta}} = \mathbf{X}^\top\mathbf{y}$ da $\hat{\boldsymbol{\beta}} = (95,\ 24,\ -16)$.
4. Plano ajustado: $\hat{y} = 95 + 24 x_1 - 16 x_2$. Diez metros cuadrados más suben el precio 240 mil pesos a igual antigüedad; una década más lo baja 160 mil a igual superficie.
5. Valores ajustados: $199, 191, 255, 247, 263$; residuos $1, -1, 5, -2, -3$, con suma de cuadrados 40.

:::figura[Pocas filas, como en el ejemplo: con 6 departamentos el plano se ajusta, pero la ordenada sale en 0.95 con error estándar de 2.53; con tan pocos datos los coeficientes son poco precisos.]{componente="RegressionPlayground"}
```yaml
modo: plano
nombres:
  x: superficie (decenas de m²)
  x2: antigüedad (décadas)
  y: precio (cientos de miles de pesos)
valores:
  b1: 1.5
  b2: -1
  ruido: 2
  n: 6
  rho: 0.3
```
:::

## Propiedades

- **Una fórmula para todo:** la regresión simple es el caso $p = 2$, con $\mathbf{X}$ de columnas $\mathbf{1}$ y $\mathbf{x}$.
- **Insesgado:** $\mathbb{E}[\hat{\boldsymbol{\beta}}] = \boldsymbol{\beta}$ si el modelo es correcto.
- **Varianza:** $\operatorname{Var}(\hat{\boldsymbol{\beta}}) = \sigma^2 (\mathbf{X}^\top\mathbf{X})^{-1}$; su diagonal da los errores estándar de cada coeficiente.
- **Varianza del error:** $s^2 = \text{SSE}/(n - p)$ estima $\sigma^2$ sin sesgo.
- **Efectos parciales:** cada coeficiente mide la asociación de su variable con la respuesta una vez descontadas las demás, por eso puede diferir del de una regresión simple.

:::figura[Una variable sin efecto: con efecto verdadero 0 para la antigüedad, su coeficiente estimado es 0.04 y el plano casi no se inclina en esa dirección.]{componente="RegressionPlayground"}
```yaml
modo: plano
nombres:
  x: superficie (decenas de m²)
  x2: antigüedad (décadas)
  y: precio (cientos de miles de pesos)
valores:
  b1: 1.5
  b2: 0
  ruido: 2
  n: 30
  rho: 0.3
```
:::

## Errores comunes

- **Olvidar la columna de unos.** Sin ella, el plano se fuerza a pasar por el origen.
- **Interpretar un coeficiente sin "manteniendo lo demás fijo".** El 24 del ejemplo no es la diferencia de precio entre departamentos más grandes en general, porque los grandes también tienden a ser de otra antigüedad.
- **Calcular la inversa explícitamente en la práctica.** Numéricamente conviene resolver el sistema con una descomposición QR o de Cholesky.
- **Usar más coeficientes que observaciones.** Si $p > n$, $\mathbf{X}^\top\mathbf{X}$ no es invertible y hay infinitas soluciones.

:::figura[Predictores casi dependientes: si la antigüedad casi repite a la superficie, con correlación cercana a 1, los coeficientes salen en 3.51 y -3.12, lejos de 1.5 y -1, con errores estándar cercanos a 2.5.]{componente="RegressionPlayground"}
```yaml
modo: plano
nombres:
  x: superficie (decenas de m²)
  x2: antigüedad (décadas)
  y: precio (cientos de miles de pesos)
valores:
  b1: 1.5
  b2: -1
  ruido: 2
  n: 30
  rho: 0.95
```
:::

## Conexiones

Generaliza la [[recta-de-regresion]] y los [[minimos-cuadrados-ordinarios]] a varias variables con la [[matriz-transpuesta]] y la [[matriz-identidad-y-matriz-inversa|matriz inversa]]. La solución satisface las [[ecuaciones-normales]] y tiene una [[interpretacion-geometrica-como-proyeccion]].

## Formulario

:::formula[Modelo]
$$
\mathbf{y} = \mathbf{X}\boldsymbol{\beta} + \boldsymbol{\varepsilon}
$$

- $\mathbf{y}$: respuestas ($n \times 1$); $\mathbf{X}$: matriz de diseño ($n \times p$); $\boldsymbol{\beta}$: coeficientes ($p \times 1$); $\boldsymbol{\varepsilon}$: errores.
:::

:::formula[Estimador de mínimos cuadrados]
$$
\hat{\boldsymbol{\beta}} = (\mathbf{X}^\top\mathbf{X})^{-1}\mathbf{X}^\top\mathbf{y}
$$

- $\mathbf{X}^\top$: transpuesta; $(\cdot)^{-1}$: inversa, que existe si $\mathbf{X}$ tiene rango $p$.
:::

:::formula[Varianza del estimador]
$$
\operatorname{Var}(\hat{\boldsymbol{\beta}}) = \sigma^2 (\mathbf{X}^\top\mathbf{X})^{-1}, \qquad s^2 = \frac{\text{SSE}}{n - p}
$$

- $\sigma^2$: varianza del error; $s^2$: su estimador; SSE: suma de cuadrados residual; $n$: observaciones; $p$: coeficientes.
:::

---
id: heterocedasticidad
titulo: Heterocedasticidad
titulo_en: Heteroscedasticity
alias:
  - heteroscedasticidad
  - varianza no constante
  - heterocedasticidad de los errores
modulo: 8
submodulo: '8.2'
orden: 17
nivel: intermedio
prerrequisitos:
  - supuestos-del-modelo-lineal
  - teorema-de-gauss-markov
etiquetas:
  - varianza no constante
  - diagnóstico
  - supuestos
  - errores estándar
resumen: >
  Ocurre cuando la varianza del error cambia con los predictores; mínimos cuadrados sigue siendo insesgado,
  pero sus errores estándar usuales son incorrectos y deja de ser el estimador lineal más eficiente.
formula: '\operatorname{Var}(\varepsilon_i \mid \mathbf{x}_i) = \sigma_i^2 \neq \sigma^2'
visualizacion:
  componente: RegressionPlayground
  parametros:
    modo: heterocedasticidad
    forma: creciente
    nombres:
      x: ingreso mensual (miles de pesos)
      y: gasto en restaurantes (cientos de pesos)
    valores:
      intensidad: 0.6
      n: 80
    casos:
      - nombre: 'Abanico'
        descripcion: 'La dispersión del gasto crece con el ingreso: los residuos se abren como un abanico.'
        valores: {intensidad: 0.6, n: 80}
      - nombre: 'Varianza constante'
        descripcion: 'Con intensidad 0 la banda de residuos tiene el mismo ancho en todo el rango.'
        valores: {intensidad: 0, n: 80}
      - nombre: 'Abanico pronunciado'
        descripcion: 'Con intensidad 1 la dispersión a la derecha es varias veces la de la izquierda.'
        valores: {intensidad: 1, n: 80}
referencias:
  - clave: james-isl
    capitulo: '3.3'
  - clave: angrist-pischke
publicado: true
---

## Intuición

Las familias de ingreso bajo gastan poco en restaurantes y casi todas gastan parecido: no hay mucho margen. Las de ingreso alto gastan más en promedio, pero unas comen fuera cada semana y otras casi nunca. Al graficar gasto contra ingreso, la nube se abre hacia la derecha como un abanico: la variación alrededor de la recta crece con el ingreso.

El modelo lineal clásico supone lo contrario, que la dispersión de los errores es la misma para todos los valores de los predictores. Cuando eso falla se habla de **heterocedasticidad**. La recta de mínimos cuadrados sigue apuntando al lugar correcto en promedio, pero da el mismo peso a las observaciones precisas de la izquierda que a las ruidosas de la derecha, y la fórmula usual de su error estándar, que usa una sola varianza para todos, se equivoca. Los intervalos y las pruebas pueden ser demasiado optimistas o demasiado conservadores.

## Definición

En el modelo $y_i = \mathbf{x}_i^\top\boldsymbol{\beta} + \varepsilon_i$, los errores son **homocedásticos** si

$$\operatorname{Var}(\varepsilon_i \mid \mathbf{x}_i) = \sigma^2 \quad \text{para todo } i,$$

y **heterocedásticos** si la varianza depende de la observación:

$$\operatorname{Var}(\varepsilon_i \mid \mathbf{x}_i) = \sigma_i^2,$$

donde $\mathbf{x}_i$ es el vector de predictores de la observación $i$, $\boldsymbol{\beta}$ el vector de coeficientes, $\varepsilon_i$ el error y $\sigma_i^2$ su varianza, que puede ser una función de $\mathbf{x}_i$.

Con heterocedasticidad, la varianza del estimador de mínimos cuadrados es

$$\operatorname{Var}(\hat{\boldsymbol{\beta}} \mid \mathbf{X}) = (\mathbf{X}^\top\mathbf{X})^{-1}\,\mathbf{X}^\top\boldsymbol{\Sigma}\,\mathbf{X}\,(\mathbf{X}^\top\mathbf{X})^{-1}, \qquad \boldsymbol{\Sigma} = \operatorname{diag}(\sigma_1^2, \dots, \sigma_n^2),$$

donde $\mathbf{X}$ es la matriz de diseño. Solo si todas las $\sigma_i^2$ son iguales esta expresión se reduce a la fórmula clásica $\sigma^2(\mathbf{X}^\top\mathbf{X})^{-1}$.

## Cómo usar la visualización

Arriba están las observaciones con la recta ajustada; abajo, los residuos contra el ingreso, con líneas punteadas a dos desviaciones verdaderas del error. El panel da el cociente entre la dispersión de los residuos de la mitad derecha y la de la izquierda, y los estadísticos de Breusch-Pagan y de White. El selector cambia la forma de la dispersión; los controles fijan su intensidad y el número de observaciones. La reproducción, tras el botón de reinicio, agrega las observaciones de una en una.

Pon la intensidad en 0 y observa la banda de ancho constante. Súbela y mira cómo se abre el abanico mientras la recta casi no cambia.

## Ejemplo

Una regresión del gasto en restaurantes sobre el ingreso deja estos residuos, en cientos de pesos. Para las cuatro familias de menor ingreso: $-1, 1, -0.5, 0.5$. Para las cuatro de mayor ingreso: $-4, 3, -2, 3$.

1. Suma de cuadrados del grupo bajo: $1 + 1 + 0.25 + 0.25 = 2.5$; raíz del promedio, $\sqrt{2.5/4} = 0.79$.
2. Grupo alto: $16 + 9 + 4 + 9 = 38$; raíz del promedio, $\sqrt{38/4} = 3.08$.
3. La dispersión del grupo alto es $3.08/0.79 = 3.9$ veces la del bajo: indicio claro de heterocedasticidad.
4. Consecuencia: la fórmula clásica usa una varianza común, cercana al promedio de los dos grupos, $(2.5 + 38)/8 = 5.06$. Subestima el ruido de las familias de ingreso alto y sobreestima el de las de ingreso bajo.

:::figura[Varianza constante: con intensidad 0 la banda de residuos tiene el mismo ancho en todo el rango y la dispersión a la derecha es 1.10 veces la de la izquierda.]{componente="RegressionPlayground"}
```yaml
modo: heterocedasticidad
forma: creciente
nombres:
  x: ingreso mensual (miles de pesos)
  y: gasto en restaurantes (cientos de pesos)
valores:
  intensidad: 0
  n: 80
```
:::

## Propiedades

- **Insesgadez conservada:** la heterocedasticidad no sesga $\hat{\boldsymbol{\beta}}$; el supuesto que se pierde es el de varianza constante, no el de media cero.
- **Errores estándar incorrectos:** la fórmula $s^2(\mathbf{X}^\top\mathbf{X})^{-1}$ no estima la varianza verdadera; se corrige con [[errores-estandar-robustos-a-heterocedasticidad]].
- **Pérdida de eficiencia:** el [[teorema-de-gauss-markov]] ya no aplica; si se conocen las $\sigma_i^2$, ponderar cada observación por $1/\sigma_i^2$ da un estimador con menor varianza.
- **Formas típicas:** varianza que crece con la media (datos de ingresos, conteos), o mayor en los extremos del rango.
- **Detección:** gráficos de residuos contra valores ajustados o predictores, y pruebas como la [[prueba-de-breusch-pagan]] y la [[prueba-de-white]].

:::figura[Dispersión mayor en los extremos: la banda tiene forma de reloj de arena; como las dos mitades se parecen, el cociente derecha entre izquierda es solo 1.24, aunque los errores no son homocedásticos.]{componente="RegressionPlayground"}
```yaml
modo: heterocedasticidad
forma: en-u
nombres:
  x: ingreso mensual (miles de pesos)
  y: gasto en restaurantes (cientos de pesos)
valores:
  intensidad: 1
  n: 120
```
:::

## Errores comunes

- **Pensar que sesga los coeficientes.** El problema son los errores estándar y la eficiencia, no la estimación puntual.
- **Mirar la nube de datos en lugar de los residuos.** Con una pendiente fuerte, el abanico se aprecia mucho mejor en el gráfico de residuos.
- **Confundirla con falta de normalidad.** Los errores pueden ser normales con varianzas distintas, o no normales con varianza constante.
- **Corregirla siempre transformando.** El logaritmo funciona cuando la dispersión crece con la media; en otros casos basta con errores estándar robustos.

:::figura[Abanico pronunciado: con intensidad 1, la dispersión de los residuos a la derecha es 2.17 veces la de la izquierda.]{componente="RegressionPlayground"}
```yaml
modo: heterocedasticidad
forma: creciente
nombres:
  x: ingreso mensual (miles de pesos)
  y: gasto en restaurantes (cientos de pesos)
valores:
  intensidad: 1
  n: 80
```
:::

## Conexiones

La heterocedasticidad viola uno de los [[supuestos-del-modelo-lineal]] y se ve en los [[residuos]]. Al perder la varianza constante deja de valer el [[teorema-de-gauss-markov]]. Se detecta con la [[prueba-de-breusch-pagan]] y la [[prueba-de-white]], y se corrige en la inferencia con [[errores-estandar-robustos-a-heterocedasticidad]] o en la estimación ponderando las observaciones. Las [[transformaciones-de-variables-en-regresion]], como el logaritmo, pueden estabilizar la varianza.

## Formulario

:::formula[Homocedasticidad]
$$
\operatorname{Var}(\varepsilon_i \mid \mathbf{x}_i) = \sigma^2
$$

- $\varepsilon_i$: error de la observación $i$.
- $\mathbf{x}_i$: predictores de la observación $i$.
- $\sigma^2$: varianza común del error.
:::

:::formula[Heterocedasticidad]
$$
\operatorname{Var}(\varepsilon_i \mid \mathbf{x}_i) = \sigma_i^2
$$

- $\sigma_i^2$: varianza del error de la observación $i$, distinta entre observaciones.
:::

:::formula[Varianza del estimador con heterocedasticidad]
$$
\operatorname{Var}(\hat{\boldsymbol{\beta}} \mid \mathbf{X}) = (\mathbf{X}^\top\mathbf{X})^{-1}\,\mathbf{X}^\top\boldsymbol{\Sigma}\,\mathbf{X}\,(\mathbf{X}^\top\mathbf{X})^{-1}
$$

- $\hat{\boldsymbol{\beta}}$: estimador de mínimos cuadrados.
- $\mathbf{X}$: matriz de diseño.
- $\boldsymbol{\Sigma}$: matriz diagonal con las varianzas $\sigma_1^2, \dots, \sigma_n^2$.
:::

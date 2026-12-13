---
id: prueba-de-white
titulo: Prueba de White
titulo_en: White test
alias:
  - prueba general de heterocedasticidad de White
modulo: 8
submodulo: '8.2'
orden: 19
nivel: intermedio
prerrequisitos:
  - prueba-de-breusch-pagan
  - terminos-de-interaccion
etiquetas:
  - heterocedasticidad
  - prueba de hipótesis
  - regresión auxiliar
  - diagnóstico
resumen: >
  Generaliza Breusch-Pagan al incluir en la regresión auxiliar los cuadrados y productos de los predictores, de
  modo que detecta varianzas que cambian de forma no lineal; el estadístico es n R² con más grados de libertad.
formula: '\text{W} = n\,R^2_{\text{aux}} \;\overset{a}{\sim}\; \chi^2_{q}, \quad e_i^2 \sim x_{ij},\ x_{ij}^2,\ x_{ij}x_{il}'
visualizacion:
  componente: RegressionPlayground
  parametros:
    modo: white
    forma: en-u
    nombres:
      x: temperatura (decenas de °C)
      y: dureza de la pieza (unidades Shore)
    valores:
      intensidad: 1
      n: 120
    casos:
      - nombre: 'Variación en los extremos'
        descripcion: 'La dureza varía más con temperaturas bajas y altas; la parábola auxiliar lo capta.'
        valores: {intensidad: 1, n: 120}
      - nombre: 'Varianza constante'
        descripcion: 'Con intensidad 0, la parábola auxiliar queda plana y la prueba no rechaza.'
        valores: {intensidad: 0, n: 120}
      - nombre: 'Pocas piezas'
        descripcion: 'Con 30 piezas la prueba pierde potencia, en parte por los grados de libertad extra.'
        valores: {intensidad: 1, n: 30}
referencias:
  - clave: angrist-pischke
  - clave: james-isl
    capitulo: '3.3'
publicado: true
---

## Intuición

En un horno industrial, la dureza de las piezas depende de la temperatura de horneado. A temperaturas intermedias el proceso es estable; tanto con temperaturas bajas como altas la dureza varía mucho de una pieza a otra. La varianza es alta en los dos extremos y baja en medio.

La prueba de Breusch-Pagan regresa los residuos al cuadrado sobre la temperatura con una recta. Una recta no puede subir en los dos extremos a la vez: queda casi plana y la prueba no detecta nada. La **prueba de White** agrega a la regresión auxiliar los cuadrados de los predictores y sus productos cruzados. Con el término cuadrático, la regresión auxiliar puede ser una parábola que sube en ambos lados y capta el patrón.

El costo es que la regresión auxiliar tiene más términos, lo que reduce la potencia cuando hay muchos predictores o pocos datos.

## Definición

Sea el modelo lineal con predictores $x_{i1}, \dots, x_{ip}$ y residuos de mínimos cuadrados $e_i$, $i = 1, \dots, n$. La **prueba de White**:

1. Ajusta la regresión auxiliar de $e_i^2$ sobre una ordenada, los predictores, sus cuadrados y sus productos cruzados:

$$e_i^2 = \gamma_0 + \sum_{j} \gamma_j x_{ij} + \sum_{j \le l} \gamma_{jl}\, x_{ij} x_{il} + u_i,$$

donde los $\gamma$ son los coeficientes auxiliares, $x_{ij} x_{il}$ con $j = l$ son los cuadrados y con $j < l$ los productos cruzados, y $u_i$ es el error auxiliar.

2. Calcula $\text{W} = n\,R^2_{\text{aux}}$, con $R^2_{\text{aux}}$ el coeficiente de determinación de esa regresión.

3. Bajo homocedasticidad, $\text{W}$ tiene aproximadamente distribución ji cuadrada con $q$ grados de libertad, el número de términos de la regresión auxiliar sin la ordenada. Con $p$ predictores, $q = p + p(p + 1)/2$.

Se rechaza la homocedasticidad al nivel $\alpha$ si $\text{W} > \chi^2_{q,\,1-\alpha}$. La prueba no supone una forma particular de la heterocedasticidad ni normalidad de los errores.

## Cómo usar la visualización

Arriba están las piezas con la recta ajustada; abajo, los residuos al cuadrado contra la temperatura con la parábola de la regresión auxiliar de White. El panel da los dos estadísticos, White con 2 grados de libertad y Breusch-Pagan con 1, con sus valores $p$. Los controles fijan la forma y la intensidad de la dispersión y el número de piezas. La reproducción agrega las piezas de una en una.

Con la forma "mayor en los extremos", compara los dos valores $p$. Cambia a "creciente con x" y observa que entonces Breusch-Pagan, con un grado de libertad menos, suele dar un valor $p$ más chico.

## Ejemplo

Con $n = 80$ piezas y un solo predictor, la temperatura:

1. La regresión auxiliar de White usa $x$ y $x^2$: $q = 1 + 1 = 2$ grados de libertad.
2. Su coeficiente de determinación es $R^2_{\text{aux}} = 0.10$, así que $\text{W} = 80 \times 0.10 = 8.0$.
3. Valor crítico con $\alpha = 0.05$: $\chi^2_{2,\,0.95} = 5.99$. Como $8.0 > 5.99$, se rechaza la homocedasticidad; el valor $p$ es $e^{-8/2} = 0.018$.
4. La regresión auxiliar de Breusch-Pagan, solo con $x$, tiene $R^2 = 0.01$: $\text{BP} = 0.8$ y $P(\chi^2_1 > 0.8) = 0.37$. Esa prueba no rechaza.
5. Con tres predictores, la regresión auxiliar tendría $3 + 6 = 9$ términos: 3 lineales, 3 cuadrados y 3 productos.

:::figura[Dispersión creciente: si la varianza crece con la temperatura, la parábola auxiliar casi es una recta. Breusch-Pagan rechaza con 4.60 (valor p 0.032), pero White da 5.63 (valor p 0.060): con un patrón monótono, el grado de libertad extra le cuesta potencia.]{componente="RegressionPlayground"}
```yaml
modo: white
forma: creciente
nombres:
  x: temperatura (decenas de °C)
  y: dureza de la pieza (unidades Shore)
valores:
  intensidad: 0.6
  n: 120
```
:::

## Propiedades

- **Generalidad:** detecta heterocedasticidad que dependa de forma cuadrática de los predictores, incluidas las interacciones.
- **Grados de libertad que crecen rápido:** con $p$ predictores son $p(p + 3)/2$; con 10 predictores, 65.
- **Variante reducida:** usar como regresores auxiliares $\hat{y}_i$ y $\hat{y}_i^2$ da una prueba con 2 grados de libertad sin importar $p$.
- **Detecta también mala especificación:** si falta un término cuadrático en el modelo de la media, los residuos al cuadrado lo reflejan y la prueba puede rechazar por esa razón.

:::figura[Varianza constante: con intensidad 0, la parábola auxiliar queda plana y White da n R² = 1.74 con valor p 0.42.]{componente="RegressionPlayground"}
```yaml
modo: white
forma: en-u
nombres:
  x: temperatura (decenas de °C)
  y: dureza de la pieza (unidades Shore)
valores:
  intensidad: 0
  n: 120
```
:::

## Errores comunes

- **Olvidar los productos cruzados.** Sin ellos, la prueba con varios predictores no es la de White.
- **Usarla con muchos predictores y pocos datos.** Los grados de libertad pueden acercarse a $n$ y la prueba pierde potencia o no puede calcularse.
- **Atribuir siempre el rechazo a la varianza.** Una curvatura omitida en el modelo de la media también produce rechazo.
- **Preferirla siempre a Breusch-Pagan.** Cuando la heterocedasticidad es monótona, Breusch-Pagan usa menos grados de libertad y suele tener más potencia.

:::figura[Pocas piezas: con 30 piezas y la misma dispersión en los extremos, White da n R² = 0.41 con valor p 0.81: la prueba no detecta un patrón que con 120 piezas era claro.]{componente="RegressionPlayground"}
```yaml
modo: white
forma: en-u
nombres:
  x: temperatura (decenas de °C)
  y: dureza de la pieza (unidades Shore)
valores:
  intensidad: 1
  n: 30
```
:::

## Conexiones

La prueba de White extiende la [[prueba-de-breusch-pagan]] con cuadrados y [[terminos-de-interaccion]] en la regresión auxiliar, para detectar [[heterocedasticidad]] de forma general. Su autor propuso en el mismo trabajo los [[errores-estandar-robustos-a-heterocedasticidad]], que permiten hacer inferencia válida sin modelar la varianza.

## Formulario

:::formula[Regresión auxiliar de White]
$$
e_i^2 = \gamma_0 + \sum_{j} \gamma_j x_{ij} + \sum_{j \le l} \gamma_{jl}\, x_{ij} x_{il} + u_i
$$

- $e_i$: residuo de mínimos cuadrados de la observación $i$.
- $x_{ij}$: predictor $j$ de la observación $i$.
- $x_{ij} x_{il}$: cuadrado ($j = l$) o producto cruzado ($j < l$).
- $\gamma$: coeficientes de la regresión auxiliar.
- $u_i$: error de la regresión auxiliar.
:::

:::formula[Estadístico de White]
$$
\text{W} = n\,R^2_{\text{aux}}
$$

- $n$: número de observaciones.
- $R^2_{\text{aux}}$: coeficiente de determinación de la regresión auxiliar.
:::

:::formula[Grados de libertad]
$$
q = p + \frac{p(p + 1)}{2}
$$

- $q$: número de términos de la regresión auxiliar sin la ordenada.
- $p$: número de predictores del modelo original.
:::

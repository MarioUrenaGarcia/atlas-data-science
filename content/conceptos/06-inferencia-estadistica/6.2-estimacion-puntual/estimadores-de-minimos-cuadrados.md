---
id: estimadores-de-minimos-cuadrados
titulo: Estimadores de mínimos cuadrados
titulo_en: Least squares estimators
alias:
  - mínimos cuadrados ordinarios
  - MCO
  - OLS
modulo: 6
submodulo: '6.2'
orden: 30
nivel: intermedio
prerrequisitos:
  - estimador-y-estimacion
  - derivadas-parciales
etiquetas:
  - inferencia
  - mínimos cuadrados
  - regresión
  - estimación puntual
resumen: >
  Estiman los parámetros de un modelo eligiendo los valores que minimizan la suma de los cuadrados de los
  residuos. Para la localización dan la media; para una recta, la pendiente y el intercepto de regresión.
formula: '\hat{\boldsymbol{\beta}} = \arg\min_{\boldsymbol{\beta}} \sum_{i=1}^{n}\big(y_i - \mathbf{x}_i^\top\boldsymbol{\beta}\big)^2 = (\mathbf{X}^\top\mathbf{X})^{-1}\mathbf{X}^\top\mathbf{y}'
visualizacion:
  componente: ScatterPlayground
  parametros:
    conjunto: lineal-positiva
    puntos: 12
    recta: true
    residuos: true
    cuadrados: true
referencias:
  - clave: james-isl
    capitulo: '3'
  - clave: hastie-esl
    capitulo: '3'
  - clave: wasserman
publicado: true
---

## Intuición

Una agrónoma registra la dosis de fertilizante y el rendimiento de varias parcelas y quiere trazar la recta que mejor resume la relación. Cada recta posible deja a cada parcela a cierta distancia vertical, su residuo. Mínimos cuadrados elige la recta que hace más pequeña la suma de los cuadrados de esos residuos. Elevar al cuadrado trata igual los errores por arriba y por abajo y castiga mucho más los grandes que los pequeños.

El criterio tiene tres ventajas: la solución es explícita (no hace falta iterar), tiene una interpretación geométrica como proyección y, si los errores son normales, coincide con la máxima verosimilitud. Su debilidad es la contracara del cuadrado: un solo punto muy alejado puede mover mucho la recta.

## Definición

:::definicion[Estimador de mínimos cuadrados]
En el modelo $y_i = \mathbf{x}_i^\top\boldsymbol{\beta} + \varepsilon_i$, el **estimador de mínimos cuadrados** es
$$
\hat{\boldsymbol{\beta}} = \arg\min_{\boldsymbol{\beta}} \sum_{i=1}^{n}\big(y_i - \mathbf{x}_i^\top\boldsymbol{\beta}\big)^2.
$$
Si $\mathbf{X}^\top\mathbf{X}$ es invertible, $\hat{\boldsymbol{\beta}} = (\mathbf{X}^\top\mathbf{X})^{-1}\mathbf{X}^\top\mathbf{y}$, solución de las **ecuaciones normales** $\mathbf{X}^\top\mathbf{X}\boldsymbol{\beta} = \mathbf{X}^\top\mathbf{y}$.
:::

Para una recta $y = a + bx$:
$$
\hat{b} = \frac{\sum (x_i - \bar{x})(y_i - \bar{y})}{\sum (x_i - \bar{x})^2},\qquad \hat{a} = \bar{y} - \hat{b}\,\bar{x}.
$$
Para un solo parámetro de localización ($y_i = \theta + \varepsilon_i$), el estimador es la media $\bar{y}$.

:::nota[Qué significa cada símbolo]
- $y_i$: respuesta; $\mathbf{x}_i$: vector de variables explicativas de la observación $i$; $n$: número de observaciones.
- $\boldsymbol{\beta}$: vector de coeficientes; $\hat{\boldsymbol{\beta}}$: su estimador; $\varepsilon_i$: error.
- $\mathbf{X}$: matriz con filas $\mathbf{x}_i^\top$; $\mathbf{y}$: vector de respuestas; $\top$: transpuesta.
- $a$, $b$: intercepto y pendiente; $\bar{x}$, $\bar{y}$: medias de $x$ y de $y$.
:::

## Cómo usar la visualización

La nube de 12 puntos muestra la recta de mínimos cuadrados, los residuos como segmentos verticales y sus cuadrados como cuadros. El área total de los cuadros es la suma que se minimiza. Los puntos se pueden arrastrar.

Experimentos sugeridos:

1. Arrastrar un punto del centro hacia arriba: la recta sube un poco y el cuadrado de ese punto crece.
2. Arrastrar un punto del extremo derecho muy arriba: la pendiente cambia mucho, porque los puntos extremos tienen más palanca.
3. Comparar el área total antes y después: ninguna otra recta da un área menor que la ajustada.

## Ejemplo

Dosis $x$ (en kg por parcela) y rendimiento $y$ (en toneladas): $(1, 2)$, $(2, 3)$, $(3, 5)$ y $(4, 6)$.

1. Medias: $\bar{x} = 2.5$, $\bar{y} = 4$.
2. $\sum (x_i - \bar{x})(y_i - \bar{y}) = 3 + 0.5 + 0.5 + 3 = 7$ y $\sum (x_i - \bar{x})^2 = 5$.
3. Pendiente: $\hat{b} = 7/5 = 1.4$; intercepto: $\hat{a} = 4 - 1.4 \times 2.5 = 0.5$.
4. Ajustados: 1.9, 3.3, 4.7 y 6.1; residuos: 0.1, $-0.3$, 0.3 y $-0.1$, que suman cero.
5. Suma de cuadrados de los residuos: $0.01 + 0.09 + 0.09 + 0.01 = 0.2$.

:::figura[Seis puntos con tendencia lineal positiva: los cuadrados de los residuos son pequeños comparados con la variación de y.]{componente="ScatterPlayground"}
```yaml
conjunto: lineal-positiva
puntos: 6
recta: true
cuadrados: true
```
:::

## Propiedades

- **Teorema de Gauss-Markov:** si los errores tienen media cero, varianza constante y no están correlacionados, $\hat{\boldsymbol{\beta}}$ es el estimador lineal insesgado de menor varianza.
- **Máxima verosimilitud:** con errores normales independientes de varianza constante, mínimos cuadrados coincide con máxima verosimilitud.
- **Geometría:** $\mathbf{X}\hat{\boldsymbol{\beta}}$ es la proyección ortogonal de $\mathbf{y}$ sobre el espacio generado por las columnas de $\mathbf{X}$; los residuos son ortogonales a esas columnas y, con intercepto, suman cero.
- **Varianza:** $\operatorname{Var}(\hat{\boldsymbol{\beta}}) = \sigma^2(\mathbf{X}^\top\mathbf{X})^{-1}$, donde $\sigma^2$ es la varianza de los errores.

:::figura[Una nube con pendiente negativa: los residuos de la recta de mínimos cuadrados suman cero y no tienen tendencia con x.]{componente="ScatterPlayground"}
```yaml
conjunto: lineal-negativa
puntos: 15
recta: true
residuos: true
```
:::

## Errores comunes

- **Ignorar los atípicos.** Un punto lejano con mucha palanca puede dominar la recta; conviene revisar residuos o usar estimadores robustos.
- **Suponer varianza constante sin revisar.** Con errores heterocedásticos el estimador sigue siendo insesgado, pero ya no es el de menor varianza y sus errores estándar usuales son incorrectos.
- **Confundir buen ajuste con modelo correcto.** Mínimos cuadrados siempre encuentra la mejor recta, incluso si la relación es curva.

:::figura[Un atípico con palanca: la recta de mínimos cuadrados se inclina hacia él.]{componente="ScatterPlayground"}
```yaml
conjunto: atipico
recta: true
residuos: true
```
:::

:::figura[Errores heterocedásticos: la dispersión de los residuos crece con x y la varianza no es constante.]{componente="ScatterPlayground"}
```yaml
conjunto: heterocedastico
recta: true
residuos: true
```
:::

## Conexiones

Mínimos cuadrados es el [[m-estimadores|M-estimador]] con pérdida cuadrática y coincide con la [[maxima-verosimilitud]] bajo errores normales. Se obtiene igualando a cero [[derivadas-parciales]] y su geometría es la [[proyeccion-ortogonal]]. La recta de regresión simple es su caso más conocido.

## Formulario

:::formula[Criterio de mínimos cuadrados]
$$
\hat{\boldsymbol{\beta}} = \arg\min_{\boldsymbol{\beta}} \sum_{i=1}^{n}\big(y_i - \mathbf{x}_i^\top\boldsymbol{\beta}\big)^2
$$

- $y_i$: respuesta; $\mathbf{x}_i$: variables explicativas; $\boldsymbol{\beta}$: coeficientes; $n$: observaciones.
:::

:::formula[Solución matricial]
$$
\hat{\boldsymbol{\beta}} = (\mathbf{X}^\top\mathbf{X})^{-1}\mathbf{X}^\top\mathbf{y}
$$

- $\mathbf{X}$: matriz de diseño; $\mathbf{y}$: vector de respuestas.
:::

:::formula[Recta]
$$
\hat{b} = \frac{\sum (x_i - \bar{x})(y_i - \bar{y})}{\sum (x_i - \bar{x})^2},\qquad \hat{a} = \bar{y} - \hat{b}\,\bar{x}
$$

- $x_i$, $y_i$: datos; $n$: número de puntos; $a$: intercepto; $b$: pendiente; $\bar{x}$, $\bar{y}$: medias.
:::

:::formula[Varianza del estimador]
$$
\operatorname{Var}(\hat{\boldsymbol{\beta}}) = \sigma^2(\mathbf{X}^\top\mathbf{X})^{-1}
$$

- $\sigma^2$: varianza de los errores, constante; $\mathbf{X}$: matriz de diseño.
:::

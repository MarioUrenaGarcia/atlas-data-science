---
id: regresion-robusta
titulo: Regresión robusta
titulo_en: Robust regression
alias:
  - regresión M
  - mínimos cuadrados reponderados
  - regresión MM
modulo: 6
submodulo: '6.8'
orden: 7
nivel: intermedio
prerrequisitos:
  - estimador-m-de-huber
  - estimadores-de-minimos-cuadrados
etiquetas:
  - robustez
  - regresión
  - valores atípicos
  - apalancamiento
resumen: >
  Ajusta una recta minimizando una pérdida robusta de los residuos en lugar de su cuadrado. Resiste
  atípicos en la respuesta; contra puntos de apalancamiento necesita un inicio de alto punto de quiebre.
formula: '\hat{\boldsymbol{\beta}} = \arg\min_{\boldsymbol{\beta}} \sum_{i=1}^{n} \rho\Big(\frac{y_i - \mathbf{x}_i^\top\boldsymbol{\beta}}{\hat{s}}\Big)'
visualizacion:
  componente: RobustnessLab
  parametros:
    modo: regresion
    atipicos: 4
    tipo: vertical
    funcion: tukey
    inicio: lad
referencias:
  - clave: wasserman
  - clave: hastie-esl
publicado: true
---

## Intuición

Una compañía de gas relaciona el consumo mensual de 30 viviendas con su superficie. Cuatro lecturas del medidor se registraron mal y salieron muy altas. Mínimos cuadrados minimiza la suma de los residuos al cuadrado, y esos cuatro residuos enormes jalan la recta hacia arriba.

La regresión robusta cambia el cuadrado por una pérdida que crece despacio (Huber) o que se aplana (bicuadrada). Se calcula reponderando: se ajusta una recta, se miden los residuos en unidades de una escala robusta, las viviendas con residuos grandes reciben menos peso y se vuelve a ajustar. Tras unas iteraciones, las lecturas erróneas quedan con peso casi nulo y la recta sigue a las demás.

Hay un segundo tipo de dato problemático: una vivienda con superficie fuera de lo común, un punto de apalancamiento. Si además está mal registrada, puede atraer la recta tanto que su propio residuo queda pequeño y la reponderación no la detecta. Para esos casos hace falta un inicio que no se deje engañar.

## Definición

:::definicion[Regresión M]
Para datos $(\mathbf{x}_i, y_i)$, una pérdida $\rho$ con derivada $\psi$ y una escala robusta $\hat{s}$ de los residuos,
$$
\hat{\boldsymbol{\beta}} = \arg\min_{\boldsymbol{\beta}} \sum_{i=1}^{n} \rho\Big(\frac{y_i - \mathbf{x}_i^\top\boldsymbol{\beta}}{\hat{s}}\Big).
$$
Se resuelve por mínimos cuadrados reponderados: con residuos $r_i = y_i - \mathbf{x}_i^\top\boldsymbol{\beta}^{(t)}$ y pesos $w_i = \psi(r_i/\hat{s})/(r_i/\hat{s})$,
$$
\boldsymbol{\beta}^{(t+1)} = (\mathbf{X}^\top\mathbf{W}\mathbf{X})^{-1}\mathbf{X}^\top\mathbf{W}\mathbf{y},\qquad \mathbf{W} = \operatorname{diag}(w_1, \dots, w_n).
$$
El **estimador MM** arranca de un ajuste de punto de quiebre alto (por ejemplo, S o LTS), fija su escala y termina con iteraciones bicuadradas.
:::

:::nota[Qué significa cada símbolo]
- $\mathbf{x}_i$: vector de predictores del caso $i$ (con 1 para el intercepto); $y_i$: respuesta; $n$: número de casos.
- $\boldsymbol{\beta}$: coeficientes; $\rho$: pérdida robusta; $\psi$: su derivada; $\hat{s}$: escala robusta de los residuos.
- $r_i$: residuo; $w_i$: peso; $\mathbf{X}$: matriz de diseño; $\mathbf{W}$: matriz diagonal de pesos; $\mathbf{y}$: vector de respuestas.
:::

## Cómo usar la visualización

Cada punto es una vivienda y su tamaño es el peso que le da la regresión robusta en la iteración actual. La recta roja es mínimos cuadrados y no cambia; la azul es la regresión robusta, que avanza iteración por iteración desde la recta inicial; la verde punteada es la relación verdadera. Las lecturas comparan las pendientes y el peso medio de los registros erróneos.

Experimentos sugeridos:

1. Con atípicos verticales y pérdida bicuadrada, ver cómo los puntos ámbar se encogen hasta peso 0.
2. Cambiar a apalancamiento con inicio en mínimos cuadrados: la recta robusta casi no se mueve, porque arranca ya atraída por esos puntos.
3. Con apalancamiento, cambiar la pérdida a Huber: ni siquiera con el inicio de desviaciones absolutas se recupera la pendiente.

## Ejemplo

Primera iteración con pérdida de Huber ($k = 1.345$) para cuatro viviendas, con recta inicial $\hat{y} = 8 + 0.15x$ y escala $\hat{s} = 2$ m³:

1. Residuos: $(60, 17.5)$: $17.5 - 17 = 0.5$; $(100, 22.1)$: $-0.9$; $(120, 25.6)$: $-0.4$; $(80, 40)$: $40 - 20 = 20$.
2. Residuos estandarizados: $0.25$, $-0.45$, $-0.2$ y $10$.
3. Pesos de Huber: 1, 1, 1 y $1.345/10 = 0.13$.
4. La vivienda de 80 m² pesa ahora 13 % de lo que pesaba en mínimos cuadrados. Con la bicuadrada ($k = 4.685$) su peso sería 0.

:::figura[Cuatro viviendas de superficie enorme con consumo bajo y arranque en mínimos cuadrados: la recta inicial ya pasa cerca de ellas y la reponderación no las detecta.]{componente="RobustnessLab"}
```yaml
modo: regresion
atipicos: 4
tipo: apalancamiento
funcion: tukey
inicio: mco
```
:::

## Propiedades

- **Atípicos en la respuesta:** la regresión M los neutraliza con cualquier pérdida acotada en $\psi$.
- **Puntos de apalancamiento:** la regresión M sola tiene punto de quiebre 0; los estimadores LTS, S y MM llegan a 50 %.
- **Eficiencia:** MM con bicuadrada de $k = 4.685$ conserva 95 % de eficiencia con errores normales.
- **Diagnóstico:** los pesos finales señalan qué casos merecen revisión.
- **Inferencia:** los errores estándar se obtienen con una matriz sándwich, no con la fórmula de mínimos cuadrados.

:::figura[Apalancamiento con pérdida de Huber y arranque en desviaciones absolutas: la recta robusta sigue inclinada hacia las viviendas erróneas.]{componente="RobustnessLab"}
```yaml
modo: regresion
atipicos: 4
tipo: apalancamiento
funcion: huber
inicio: lad
```
:::

## Errores comunes

- **Creer que la regresión de Huber resiste cualquier atípico.** Protege contra residuos grandes, no contra puntos de apalancamiento.
- **Estimar la escala con la desviación estándar de los residuos** de mínimos cuadrados: está inflada por los mismos atípicos.
- **Reportar los errores estándar de mínimos cuadrados** después de un ajuste robusto.

:::figura[Sin registros erróneos: la regresión robusta y mínimos cuadrados casi coinciden, y casi todos los puntos conservan peso alto.]{componente="RobustnessLab"}
```yaml
modo: regresion
atipicos: 0
tipo: vertical
funcion: tukey
inicio: lad
```
:::

## Conexiones

Generaliza el [[estimador-m-de-huber]] y la [[funcion-bicuadrada-de-tukey]] a modelos lineales, en lugar de los [[estimadores-de-minimos-cuadrados]]. [[ransac]] es una alternativa combinatoria para datos con mucha contaminación.

## Formulario

:::formula[Regresión M]
$$
\hat{\boldsymbol{\beta}} = \arg\min_{\boldsymbol{\beta}} \sum_{i=1}^{n} \rho\Big(\frac{y_i - \mathbf{x}_i^\top\boldsymbol{\beta}}{\hat{s}}\Big)
$$

- $\boldsymbol{\beta}$: coeficientes; $\mathbf{x}_i$: predictores del caso $i$; $y_i$: respuesta; $\rho$: pérdida robusta; $\hat{s}$: escala robusta.
:::

:::formula[Pesos IRLS]
$$
w_i = \frac{\psi(r_i/\hat{s})}{r_i/\hat{s}},\qquad r_i = y_i - \mathbf{x}_i^\top\boldsymbol{\beta}^{(t)}
$$

- $w_i$: peso del caso $i$; $r_i$: residuo con los coeficientes de la iteración $t$; $\psi$: derivada de $\rho$.
:::

:::formula[Paso de mínimos cuadrados ponderados]
$$
\boldsymbol{\beta}^{(t+1)} = (\mathbf{X}^\top\mathbf{W}\mathbf{X})^{-1}\mathbf{X}^\top\mathbf{W}\mathbf{y}
$$

- $\mathbf{X}$: matriz de diseño; $\mathbf{W} = \operatorname{diag}(w_i)$: pesos; $\mathbf{y}$: respuestas.
:::

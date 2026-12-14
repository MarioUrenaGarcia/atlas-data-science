---
id: errores-estandar-robustos-a-heterocedasticidad
titulo: Errores estándar robustos a heterocedasticidad
titulo_en: Heteroscedasticity-consistent standard errors
alias:
  - errores estándar de White
  - errores estándar de Huber-White
  - estimador sándwich
  - HC0
  - HC1
  - HC3
modulo: 8
submodulo: '8.2'
orden: 20
nivel: intermedio
prerrequisitos:
  - heterocedasticidad
  - matriz-sombrero
etiquetas:
  - heterocedasticidad
  - errores estándar
  - inferencia
  - estimador sándwich
  - intervalos de confianza
resumen: >
  Estiman la varianza de los coeficientes de mínimos cuadrados sin suponer varianza constante, usando cada
  residuo al cuadrado en una fórmula tipo sándwich; mantienen válidos los intervalos y las pruebas.
formula: '\widehat{\operatorname{Var}}(\hat{\boldsymbol{\beta}}) = (\mathbf{X}^\top\mathbf{X})^{-1}\Big(\sum_{i=1}^{n} \hat{\omega}_i\, \mathbf{x}_i\mathbf{x}_i^\top\Big)(\mathbf{X}^\top\mathbf{X})^{-1}'
visualizacion:
  componente: RegressionPlayground
  parametros:
    modo: errores-robustos
    forma: en-u
    valores:
      intensidad: 1
      n: 50
    casos:
      - nombre: 'Heterocedasticidad fuerte'
        descripcion: 'Con dispersión mayor en los extremos, los intervalos clásicos cubren menos de 95 % y los robustos se acercan.'
        valores: {intensidad: 1, n: 50}
      - nombre: 'Varianza constante'
        descripcion: 'Con intensidad 0 los dos errores estándar coinciden en promedio y ambas coberturas rondan 95 %.'
        valores: {intensidad: 0, n: 50}
      - nombre: 'Muestra chica'
        descripcion: 'Con 15 observaciones la corrección robusta también se queda algo corta.'
        valores: {intensidad: 1, n: 15}
referencias:
  - clave: angrist-pischke
  - clave: wasserman
publicado: true
---

## Intuición

Con heterocedasticidad, la recta de mínimos cuadrados sigue siendo una buena estimación, pero la fórmula usual de su error estándar supone una varianza común para todas las observaciones. Si las observaciones de los extremos son mucho más ruidosas, y son justo las que más influyen en la pendiente, esa fórmula subestima la incertidumbre, y los intervalos de 95 % aciertan menos de lo que prometen.

Los **errores estándar robustos** no intentan modelar cómo cambia la varianza. Usan cada residuo al cuadrado como estimación local de la varianza en su punto y la combinan con el peso que ese punto tiene en la pendiente. Ningún residuo individual es una buena estimación, pero al sumar sobre muchas observaciones los errores se compensan y el resultado converge a la varianza verdadera del estimador.

El coeficiente estimado no cambia; cambia solo su error estándar, y con él los intervalos, las pruebas y los valores $p$.

## Definición

En el modelo $\mathbf{y} = \mathbf{X}\boldsymbol{\beta} + \boldsymbol{\varepsilon}$ con errores independientes de varianzas $\sigma_i^2$, la varianza del estimador de mínimos cuadrados es

$$\operatorname{Var}(\hat{\boldsymbol{\beta}}) = (\mathbf{X}^\top\mathbf{X})^{-1}\Big(\sum_{i=1}^{n} \sigma_i^2\, \mathbf{x}_i\mathbf{x}_i^\top\Big)(\mathbf{X}^\top\mathbf{X})^{-1},$$

donde $\mathbf{X}$ es la matriz de diseño, $\mathbf{x}_i$ su fila $i$ como vector columna y $n$ el número de observaciones. La forma "pan, relleno, pan" le da el nombre de **estimador sándwich**. El estimador robusto sustituye $\sigma_i^2$ por $\hat{\omega}_i$, una función del residuo $e_i$:

| Versión | $\hat{\omega}_i$ |
|---|---|
| HC0 (White) | $e_i^2$ |
| HC1 | $\frac{n}{n - p}\, e_i^2$ |
| HC3 | $\frac{e_i^2}{(1 - h_i)^2}$ |

donde $p$ es el número de coeficientes y $h_i$ el apalancamiento de la observación $i$, el elemento diagonal de la [[matriz-sombrero]]. El error estándar robusto de $\hat{\beta}_j$ es la raíz del elemento diagonal $j$. Los intervalos se construyen como $\hat{\beta}_j \pm t_{n-p,\,1-\alpha/2}\,\text{EE}_{\text{rob}}(\hat{\beta}_j)$, donde $t_{n-p,\,1-\alpha/2}$ es el cuantil de la $t$ de Student.

## Cómo usar la visualización

Cada muestra tiene $n$ observaciones cuya dispersión es mayor en los extremos del rango de $x$, donde más pesa en la pendiente, y da dos intervalos de 95 % para la pendiente verdadera, 2: el clásico, a la izquierda, y el robusto HC3, a la derecha. Los intervalos que no contienen el 2 se pintan de rojo. El panel compara la desviación real de la pendiente entre muestras con el promedio de cada error estándar, y acumula la cobertura de cada tipo de intervalo. Los controles fijan la intensidad de la heterocedasticidad y el tamaño de muestra; el botón agrega 500 muestras de golpe.

Agrega muestras con intensidad alta y compara las coberturas. Lleva la intensidad a 0 y comprueba que los dos métodos coinciden.

## Ejemplo

Una regresión simple con $x = 1, 2, 3, 4, 5$ deja residuos $e = (0.6, -0.3, -0.6, -0.3, 0.6)$, grandes en los extremos. Las desviaciones de $x$ respecto a su media son $-2, -1, 0, 1, 2$, con $\sum (x_i - \bar{x})^2 = 10$.

1. Clásico: $s^2 = (0.36 + 0.09 + 0.36 + 0.09 + 0.36)/3 = 0.42$ y $\text{EE} = \sqrt{0.42/10} = 0.205$.
2. HC0: para la pendiente, $\widehat{\operatorname{Var}} = \sum (x_i - \bar{x})^2 e_i^2 / \big(\sum (x_i - \bar{x})^2\big)^2 = (4 \times 0.36 + 0.09 + 0 + 0.09 + 4 \times 0.36)/100 = 0.0306$, así que $\text{EE} = 0.175$.
3. HC1: multiplica por $n/(n - p) = 5/3$: varianza 0.051 y $\text{EE} = 0.226$.
4. HC3: los apalancamientos son $h = (0.6, 0.3, 0.2, 0.3, 0.6)$. Dividiendo cada $e_i^2$ por $(1 - h_i)^2$: $(4 \times 0.36/0.16 + 2 \times 0.09/0.49)/100 = 0.0937$, y $\text{EE} = 0.306$.
5. Los residuos grandes están justo en los puntos de mayor apalancamiento; HC3 corrige que esos residuos subestiman su error verdadero y da el error estándar más grande.

:::figura[Varianza constante: con intensidad 0, los errores estándar clásico y robusto promedian 0.050 y 0.051, igual que la desviación real, 0.051; las coberturas de 92 % y 94.5 % en 200 muestras difieren de 95 % solo por azar.]{componente="RegressionPlayground"}
```yaml
modo: errores-robustos
forma: en-u
valores:
  intensidad: 0
  n: 50
```
:::

## Propiedades

- **No cambian los coeficientes:** solo cambia la estimación de su varianza.
- **Consistencia:** el estimador sándwich converge a la varianza verdadera con cualquier patrón de heterocedasticidad, siempre que las observaciones sean independientes.
- **Muestras chicas:** HC0 subestima la varianza; HC1 y sobre todo HC3 la corrigen mejor.
- **Sin heterocedasticidad:** coinciden en promedio con los clásicos, con algo más de variabilidad.
- **Pruebas de varios coeficientes:** la prueba $F$ se sustituye por una prueba de Wald con la matriz robusta.

:::figura[Muestra chica: con 15 observaciones e intensidad 1, la cobertura clásica es 87.5 % y la robusta 93 %: mejora mucho, pero se queda algo corta, porque con pocos datos el residuo al cuadrado estima mal cada varianza.]{componente="RegressionPlayground"}
```yaml
modo: errores-robustos
forma: en-u
valores:
  intensidad: 1
  n: 15
```
:::

## Errores comunes

- **Pensar que corrigen la estimación.** Con heterocedasticidad, mínimos cuadrados deja de ser eficiente; los errores robustos arreglan la inferencia, no la eficiencia.
- **Usarlos con errores correlacionados.** Suponen observaciones independientes; con datos agrupados o en el tiempo hacen falta versiones por grupos o de Newey-West.
- **Esperar que siempre sean mayores.** Pueden ser menores que los clásicos, por ejemplo cuando los residuos grandes están en puntos de poco apalancamiento.
- **Usar HC0 con muestras chicas.** Subestima la varianza; con pocos datos conviene HC3.

:::figura[Muchos datos: con 300 observaciones e intensidad 1, la cobertura clásica es 88 % y la robusta 96.5 %: con muestras grandes la corrección robusta funciona y la clásica sigue equivocada.]{componente="RegressionPlayground"}
```yaml
modo: errores-robustos
forma: en-u
valores:
  intensidad: 1
  n: 300
```
:::

## Conexiones

Los errores estándar robustos corrigen la [[inferencia-sobre-los-coeficientes]] cuando hay [[heterocedasticidad]], detectada por ejemplo con la [[prueba-de-white]]. La versión HC3 usa los apalancamientos de la [[matriz-sombrero]]. Son la alternativa a modelar la varianza y ponderar las observaciones, que recupera la eficiencia perdida pero exige conocer la forma de la varianza.

## Formulario

:::formula[Estimador sándwich]
$$
\widehat{\operatorname{Var}}(\hat{\boldsymbol{\beta}}) = (\mathbf{X}^\top\mathbf{X})^{-1}\Big(\sum_{i=1}^{n} \hat{\omega}_i\, \mathbf{x}_i\mathbf{x}_i^\top\Big)(\mathbf{X}^\top\mathbf{X})^{-1}
$$

- $\hat{\boldsymbol{\beta}}$: estimador de mínimos cuadrados.
- $\mathbf{X}$: matriz de diseño.
- $\mathbf{x}_i$: fila $i$ de la matriz de diseño, como vector columna.
- $\hat{\omega}_i$: estimación de la varianza del error de la observación $i$.
- $n$: número de observaciones.
:::

:::formula[Versiones HC0, HC1 y HC3]
$$
\hat{\omega}_i^{\text{HC0}} = e_i^2, \qquad \hat{\omega}_i^{\text{HC1}} = \frac{n}{n - p}\, e_i^2, \qquad \hat{\omega}_i^{\text{HC3}} = \frac{e_i^2}{(1 - h_i)^2}
$$

- $e_i$: residuo de la observación $i$.
- $p$: número de coeficientes.
- $h_i$: apalancamiento de la observación $i$.
:::

:::formula[Varianza robusta de la pendiente en regresión simple (HC0)]
$$
\widehat{\operatorname{Var}}(\hat{\beta}_1) = \frac{\sum_{i=1}^{n} (x_i - \bar{x})^2 e_i^2}{\Big(\sum_{i=1}^{n} (x_i - \bar{x})^2\Big)^2}
$$

- $x_i$: valor del predictor.
- $\bar{x}$: media del predictor.
- $e_i$: residuo.
:::

:::formula[Intervalo robusto]
$$
\hat{\beta}_j \pm t_{n-p,\,1-\alpha/2}\,\text{EE}_{\text{rob}}(\hat{\beta}_j)
$$

- $\hat{\beta}_j$: coeficiente estimado.
- $t_{n-p,\,1-\alpha/2}$: cuantil de la $t$ de Student con $n - p$ grados de libertad.
- $\text{EE}_{\text{rob}}(\hat{\beta}_j)$: raíz del elemento diagonal $j$ del estimador sándwich.
- $\alpha$: uno menos el nivel de confianza.
:::

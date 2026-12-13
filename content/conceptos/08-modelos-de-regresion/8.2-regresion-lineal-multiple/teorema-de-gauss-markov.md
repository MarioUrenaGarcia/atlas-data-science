---
id: teorema-de-gauss-markov
titulo: Teorema de Gauss-Markov
titulo_en: Gauss-Markov theorem
alias:
  - MELI
  - BLUE
  - mejor estimador lineal insesgado
modulo: 8
submodulo: '8.2'
orden: 5
nivel: intermedio
prerrequisitos:
  - regresion-lineal-multiple-en-forma-matricial
  - estimadores-insesgados-de-varianza-minima
relaciones:
  - tipo: contrasta
    id: estimadores-insesgados-de-varianza-minima
etiquetas:
  - eficiencia
  - estimador insesgado
  - varianza
  - mínimos cuadrados
  - optimalidad
resumen: >
  Con errores de media cero, varianza constante y no correlacionados, el estimador de mínimos cuadrados tiene
  la menor varianza entre todos los estimadores lineales e insesgados de los coeficientes.
formula: '\operatorname{Var}(\tilde{\boldsymbol{\beta}}) - \operatorname{Var}(\hat{\boldsymbol{\beta}}) \succeq \mathbf{0} \quad \text{para todo } \tilde{\boldsymbol{\beta}} = \mathbf{C}\mathbf{y} \text{ con } \mathbb{E}[\tilde{\boldsymbol{\beta}}] = \boldsymbol{\beta}'
visualizacion:
  componente: RegressionPlayground
  parametros:
    modo: gauss-markov
    valores:
      pendiente: 0.8
      ruido: 1.5
      n: 10
    casos:
      - nombre: 'Diez mediciones'
        descripcion: 'Con 10 mediciones, la varianza de la pendiente entre extremos es 2.04 veces la de mínimos cuadrados.'
        valores: {pendiente: 0.8, ruido: 1.5, n: 10}
      - nombre: 'Tres mediciones'
        descripcion: 'Con tres valores de x igualmente espaciados, los dos estimadores coinciden: mínimos cuadrados usa solo los extremos.'
        valores: {pendiente: 0.8, ruido: 1.5, n: 3}
      - nombre: 'Treinta mediciones'
        descripcion: 'Con 30 mediciones, la pendiente entre extremos desperdicia más: su varianza es 5.34 veces la de mínimos cuadrados.'
        valores: {pendiente: 0.8, ruido: 1.5, n: 30}
referencias:
  - clave: casella-berger
    capitulo: '11'
  - clave: hastie-esl
    capitulo: '3.2'
publicado: true
---

## Intuición

Un técnico calibra un termómetro midiendo su lectura a 10 temperaturas conocidas y quiere estimar cuánto sube la lectura por grado. Una forma sencilla es tomar solo la primera y la última medición y calcular la pendiente entre ellas. Otra es la pendiente de mínimos cuadrados con las 10. Si las mediciones no tienen sesgo sistemático, las dos aciertan en promedio: son estimadores insesgados. ¿Cuál conviene?

Las dos son lineales: combinan las lecturas con pesos fijos. La pendiente entre extremos da peso solo a dos lecturas y tira la información de las otras ocho; mínimos cuadrados reparte el peso entre todas, más a las de los extremos. El **teorema de Gauss-Markov** dice que, bajo supuestos modestos sobre los errores, no hay manera de repartir los pesos que gane a mínimos cuadrados: entre todos los estimadores lineales insesgados, es el de menor varianza.

Los supuestos no incluyen la normalidad. Basta que los errores tengan media cero, la misma varianza y no estén correlacionados.

## Definición

:::teorema[Gauss-Markov]
En el modelo $\mathbf{y} = \mathbf{X}\boldsymbol{\beta} + \boldsymbol{\varepsilon}$, con $\mathbf{X}$ fija de rango $p$, $\mathbb{E}[\boldsymbol{\varepsilon}] = \mathbf{0}$ y $\operatorname{Var}(\boldsymbol{\varepsilon}) = \sigma^2\mathbf{I}$, sea $\hat{\boldsymbol{\beta}} = (\mathbf{X}^\top\mathbf{X})^{-1}\mathbf{X}^\top\mathbf{y}$. Para todo estimador lineal $\tilde{\boldsymbol{\beta}} = \mathbf{C}\mathbf{y}$ que sea insesgado,
$$
\operatorname{Var}(\tilde{\boldsymbol{\beta}}) - \operatorname{Var}(\hat{\boldsymbol{\beta}}) \text{ es semidefinida positiva.}
$$
En particular, $\operatorname{Var}(\mathbf{a}^\top\tilde{\boldsymbol\beta}) \ge \operatorname{Var}(\mathbf{a}^\top\hat{\boldsymbol\beta})$ para todo vector $\mathbf{a}$: cada coeficiente, y cada combinación de ellos, se estima con menor varianza por mínimos cuadrados.
:::

donde $\mathbf{y}$ es el vector de respuestas, $\mathbf{X}$ la matriz de diseño, $\boldsymbol{\beta}$ los coeficientes, $\boldsymbol{\varepsilon}$ los errores, $\sigma^2$ su varianza, $\mathbf{I}$ la identidad, $\mathbf{C}$ una matriz de $p \times n$ que no depende de $\mathbf{y}$ y $\mathbf{a}$ un vector de $p$ entradas.

:::demostracion
Escribamos $\mathbf{C} = (\mathbf{X}^\top\mathbf{X})^{-1}\mathbf{X}^\top + \mathbf{D}$. Insesgadez exige $\mathbf{C}\mathbf{X} = \mathbf{I}$, es decir, $\mathbf{D}\mathbf{X} = \mathbf{0}$. Entonces $\operatorname{Var}(\tilde{\boldsymbol\beta}) = \sigma^2\mathbf{C}\mathbf{C}^\top = \sigma^2(\mathbf{X}^\top\mathbf{X})^{-1} + \sigma^2\mathbf{D}\mathbf{D}^\top$, porque los términos cruzados tienen $\mathbf{D}\mathbf{X} = \mathbf{0}$. Como $\mathbf{D}\mathbf{D}^\top$ es semidefinida positiva, la diferencia también lo es.
:::

## Cómo usar la visualización

Cada paso de la reproducción genera una calibración nueva, con lecturas en $x = 0, 1, \dots, n - 1$, y calcula las dos pendientes. El histograma naranja es el de mínimos cuadrados y el azul el de la pendiente entre extremos; las curvas son sus distribuciones teóricas y la línea punteada, la pendiente verdadera. El panel da la media y la desviación de cada uno y la razón de varianzas teórica. El botón agrega 200 calibraciones.

Agrega calibraciones y observa que los dos histogramas se centran en el mismo valor. Compara sus anchos. Prueba con tres y con treinta mediciones.

## Ejemplo

Diez lecturas en $x = 0, 1, \dots, 9$ con error de desviación $\sigma = 1.5$.

1. Mínimos cuadrados: $S_{xx} = \sum (x_i - 4.5)^2 = 82.5$, así que $\operatorname{Var}(\hat\beta_1) = \sigma^2/S_{xx} = 2.25/82.5 \approx 0.0273$ y su desviación, 0.165.
2. Extremos: $\tilde\beta_1 = (y_{10} - y_1)/9$, con varianza $2\sigma^2/81 = 4.5/81 \approx 0.0556$ y desviación 0.236.
3. Los dos son insesgados: $\mathbb{E}[\tilde\beta_1] = (\beta_0 + 9\beta_1 - \beta_0)/9 = \beta_1$.
4. Razón de varianzas: $0.0556/0.0273 \approx 2.04$; la pendiente entre extremos necesitaría el doble de calibraciones para igualar la precisión.
5. Con tres lecturas en $x = 0, 1, 2$, mínimos cuadrados da $(y_3 - y_1)/2$, exactamente la pendiente entre extremos: el teorema se cumple con igualdad.

:::figura[Tres lecturas: con x = 0, 1, 2 los dos estimadores son el mismo; los dos histogramas coinciden y la razón de varianzas es 1.]{componente="RegressionPlayground"}
```yaml
modo: gauss-markov
valores:
  pendiente: 0.8
  ruido: 1.5
  n: 3
```
:::

## Propiedades

- **No requiere normalidad:** solo media cero, varianza constante y no correlación de los errores.
- **Solo compite con estimadores lineales e insesgados:** un estimador sesgado, como ridge, puede tener menor error cuadrático medio.
- **Aplica a combinaciones:** las predicciones $\mathbf{x}_0^\top\hat{\boldsymbol\beta}$ también son de varianza mínima.
- **Falla con heterocedasticidad o correlación:** entonces el mejor estimador lineal insesgado es el de mínimos cuadrados generalizados.
- **Con normalidad gana más:** si los errores son normales, mínimos cuadrados es de varianza mínima entre todos los insesgados, lineales o no.

:::figura[Treinta lecturas: la pendiente entre extremos usa 2 de 30 lecturas y su varianza es 5.34 veces la de mínimos cuadrados; su histograma es mucho más ancho.]{componente="RegressionPlayground"}
```yaml
modo: gauss-markov
valores:
  pendiente: 0.8
  ruido: 1.5
  n: 30
```
:::

## Errores comunes

- **Creer que garantiza el mejor estimador posible.** Garantiza el mejor entre los lineales e insesgados; fuera de esa clase puede haber mejores.
- **Olvidar los supuestos.** Con varianzas distintas por observación, mínimos cuadrados sigue siendo insesgado pero deja de ser el de menor varianza.
- **Pensar que insesgado significa preciso.** Con mucho ruido, los dos estimadores aciertan en promedio y aun así varían mucho de una calibración a otra.
- **Confundirlo con un resultado asintótico.** Vale para cualquier tamaño de muestra.

:::figura[Mucho ruido: con desviación de 4 en las lecturas, los dos histogramas siguen centrados en 0.8, pero ambos son anchos; la razón de varianzas sigue en 2.04.]{componente="RegressionPlayground"}
```yaml
modo: gauss-markov
valores:
  pendiente: 0.8
  ruido: 4
  n: 10
```
:::

## Conexiones

Justifica el uso de la [[regresion-lineal-multiple-en-forma-matricial|regresión de mínimos cuadrados]] dentro de la clase lineal, en el espíritu de los [[estimadores-insesgados-de-varianza-minima]], que comparan contra todos los insesgados.

## Formulario

:::formula[Varianza de mínimos cuadrados]
$$
\operatorname{Var}(\hat{\boldsymbol{\beta}}) = \sigma^2(\mathbf{X}^\top\mathbf{X})^{-1}
$$

- $\hat{\boldsymbol{\beta}}$: estimador de mínimos cuadrados; $\sigma^2$: varianza del error; $\mathbf{X}$: matriz de diseño.
:::

:::formula[Estimador lineal insesgado]
$$
\tilde{\boldsymbol{\beta}} = \mathbf{C}\mathbf{y}, \qquad \mathbf{C}\mathbf{X} = \mathbf{I}
$$

- $\mathbf{C}$: matriz fija de $p \times n$; la condición $\mathbf{C}\mathbf{X} = \mathbf{I}$ equivale a la insesgadez.
:::

:::formula[Pendiente entre extremos]
$$
\tilde\beta_1 = \frac{y_n - y_1}{x_n - x_1}, \qquad \operatorname{Var}(\tilde\beta_1) = \frac{2\sigma^2}{(x_n - x_1)^2}
$$

- $x_1$, $x_n$: valores extremos de $x$; $y_1$, $y_n$: sus lecturas.
:::

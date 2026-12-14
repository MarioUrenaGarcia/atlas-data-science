---
id: minimos-cuadrados-generalizados
titulo: Mínimos cuadrados generalizados
titulo_en: Generalized least squares
alias:
  - MCG
  - GLS
  - estimador de Aitken
modulo: 8
submodulo: '8.2'
orden: 30
nivel: avanzado
prerrequisitos:
  - minimos-cuadrados-ponderados
  - autocorrelacion-de-los-residuos
  - descomposicion-de-cholesky
etiquetas:
  - autocorrelación
  - estimación
  - eficiencia
  - matriz de covarianza
resumen: >
  Estima los coeficientes cuando los errores tienen una matriz de covarianza Σ general, con correlación o
  varianzas distintas, blanqueando los datos con Σ; es el estimador lineal insesgado de menor varianza.
formula: '\hat{\boldsymbol\beta}_{\text{MCG}} = (\mathbf{X}^\top\boldsymbol\Sigma^{-1}\mathbf{X})^{-1}\mathbf{X}^\top\boldsymbol\Sigma^{-1}\mathbf{y}'
visualizacion:
  componente: RegressionPlayground
  parametros:
    modo: generalizados
    valores:
      predictor: 1
      rho: 0.8
      n: 30
      ruido: 1.5
referencias:
  - clave: shumway-stoffer
  - clave: hastie-esl
publicado: true
---

## Intuición

Un servicio meteorológico relaciona la evaporación diaria de un embalse con la velocidad del viento. Un día con evaporación mayor de la esperada suele venir seguido de otro igual: los errores de días vecinos están correlacionados. Mínimos cuadrados ordinarios trata cada día como información nueva e independiente, pero dos días consecutivos casi repiten el mismo error. El resultado es una pendiente que sigue siendo insesgada, pero menos precisa de lo posible, y un error estándar que puede ser demasiado optimista.

**Mínimos cuadrados generalizados** usa la estructura de la correlación para reescalar los datos. Con errores autorregresivos, en esencia compara cada día con lo que el día anterior ya anticipaba y ajusta la recta sobre esas diferencias, que sí son independientes. En general, transforma el problema en uno donde los errores no están correlacionados y tienen varianza constante, y ahí aplica mínimos cuadrados ordinarios. Los mínimos cuadrados ponderados son el caso en que la matriz de covarianza es diagonal.

## Definición

Considere $\mathbf{y} = \mathbf{X}\boldsymbol\beta + \boldsymbol\varepsilon$ con $\mathbb{E}[\boldsymbol\varepsilon \mid \mathbf{X}] = \mathbf{0}$ y $\operatorname{Var}(\boldsymbol\varepsilon \mid \mathbf{X}) = \boldsymbol\Sigma$, una matriz de $n \times n$ simétrica, definida positiva y conocida. Aquí $\mathbf{y}$ es el vector de respuestas, $\mathbf{X}$ la matriz de diseño de $n \times p$ con rango completo y $\boldsymbol\beta$ los coeficientes. El estimador de **mínimos cuadrados generalizados** minimiza $(\mathbf{y} - \mathbf{X}\boldsymbol\beta)^\top\boldsymbol\Sigma^{-1}(\mathbf{y} - \mathbf{X}\boldsymbol\beta)$:

$$\hat{\boldsymbol\beta}_{\text{MCG}} = (\mathbf{X}^\top\boldsymbol\Sigma^{-1}\mathbf{X})^{-1}\mathbf{X}^\top\boldsymbol\Sigma^{-1}\mathbf{y}, \qquad \operatorname{Var}(\hat{\boldsymbol\beta}_{\text{MCG}}) = (\mathbf{X}^\top\boldsymbol\Sigma^{-1}\mathbf{X})^{-1}.$$

Con la factorización de Cholesky $\boldsymbol\Sigma = \mathbf{L}\mathbf{L}^\top$, los datos blanqueados $\mathbf{L}^{-1}\mathbf{y}$ y $\mathbf{L}^{-1}\mathbf{X}$ tienen errores con covarianza identidad, y mínimos cuadrados ordinarios sobre ellos da $\hat{\boldsymbol\beta}_{\text{MCG}}$.

Para errores AR(1), $\Sigma_{ts} = \sigma^2\rho^{|t-s|}$, donde $\sigma^2$ es la varianza del error, $\rho$ la autocorrelación con $|\rho| < 1$ y $t, s$ los periodos.

## Cómo usar la visualización

El panel izquierdo muestra la última muestra simulada, con errores AR(1), y las rectas de mínimos cuadrados ordinarios y generalizados junto a la verdadera. El panel derecho acumula la pendiente de cada muestra para los dos métodos, con franjas de dos desviaciones exactas. El selector elige un predictor irregular, como el viento, o una tendencia en el tiempo. El panel de valores compara además el error estándar que reportan los mínimos cuadrados ordinarios con su dispersión real.

Con el predictor irregular, sube $\rho$ y observa que la nube de mínimos cuadrados generalizados se angosta respecto a la ordinaria. Cambia a la tendencia y observa que las nubes casi coinciden, pero el error estándar reportado se queda muy por debajo de la desviación real. Pon $\rho = 0$ y los dos métodos coinciden.

## Ejemplo

Con dos días, errores de varianza $\sigma^2 = 1$ y correlación $\rho = 0.5$, se estima la media $\mu$ de un nivel constante, así que $\mathbf{X} = (1, 1)^\top$ y se observan $\mathbf{y} = (20, 22)^\top$ mm.

1. $\boldsymbol\Sigma = \begin{pmatrix} 1 & 0.5 \\ 0.5 & 1 \end{pmatrix}$, $\boldsymbol\Sigma^{-1} = \frac{1}{0.75}\begin{pmatrix} 1 & -0.5 \\ -0.5 & 1 \end{pmatrix}$.
2. $\mathbf{X}^\top\boldsymbol\Sigma^{-1}\mathbf{X} = (1 - 0.5 - 0.5 + 1)/0.75 = 1.333$, así que $\operatorname{Var}(\hat\mu_{\text{MCG}}) = 0.75$.
3. Por simetría $\hat\mu_{\text{MCG}} = 21$, igual que la media ordinaria.
4. La varianza verdadera de la media ordinaria es $(1 + 1 + 2 \times 0.5)/4 = 0.75$, pero la fórmula de mínimos cuadrados ordinarios reporta $\sigma^2/n = 0.5$: subestima la incertidumbre en un tercio.
5. Con un nivel constante ambos estimadores coinciden; la ganancia de eficiencia aparece con predictores que varían de un periodo a otro, como en la visualización.

:::figura[Predictor irregular con autocorrelación moderada: con ρ = 0.5 y n = 30 días, la desviación exacta de la pendiente es 0.107 con mínimos cuadrados ordinarios y 0.089 con generalizados.]{componente="RegressionPlayground"}
```yaml
modo: generalizados
valores:
  predictor: 1
  rho: 0.5
  n: 30
  ruido: 1.5
```
:::

## Propiedades

- **Teorema de Aitken:** con $\boldsymbol\Sigma$ conocida, $\hat{\boldsymbol\beta}_{\text{MCG}}$ es el estimador lineal insesgado de menor varianza; es Gauss-Markov aplicado a los datos blanqueados.
- **Tendencias:** con una tendencia polinomial en el tiempo, mínimos cuadrados ordinarios es casi tan eficiente como los generalizados (resultado de Grenander); la ganancia es grande cuando el predictor varía de manera irregular.
- **Mínimos cuadrados ordinarios sigue insesgado** bajo correlación, con varianza $(\mathbf{X}^\top\mathbf{X})^{-1}\mathbf{X}^\top\boldsymbol\Sigma\mathbf{X}(\mathbf{X}^\top\mathbf{X})^{-1}$, que la fórmula usual $s^2(\mathbf{X}^\top\mathbf{X})^{-1}$ no reproduce.
- **Versión factible:** si $\boldsymbol\Sigma$ depende de parámetros desconocidos, como $\rho$, se estiman y se sustituyen, por ejemplo con el procedimiento de Cochrane-Orcutt; las propiedades valen en muestras grandes.
- **Casos particulares:** con $\boldsymbol\Sigma = \sigma^2\mathbf{I}$ se reduce a mínimos cuadrados ordinarios, y con $\boldsymbol\Sigma$ diagonal a ponderados.

:::figura[Sin correlación no hay diferencia: con ρ = 0, las dos nubes coinciden y la desviación exacta es 0.102 con ambos métodos.]{componente="RegressionPlayground"}
```yaml
modo: generalizados
valores:
  rho: 0
  n: 30
  ruido: 1.5
```
:::

## Errores comunes

- **Pensar que la autocorrelación sesga la pendiente de mínimos cuadrados ordinarios.** Si los predictores son exógenos, no la sesga; el problema es la precisión y, sobre todo, los errores estándar.
- **Usar una $\boldsymbol\Sigma$ mal especificada como si fuera exacta.** Los errores estándar de la fórmula dejan de ser válidos; conviene revisar los residuos blanqueados.
- **Calcular $\boldsymbol\Sigma^{-1}$ explícitamente con $n$ grande.** Es costoso e inestable; se resuelven sistemas con la factorización de Cholesky.

:::figura[Error estándar optimista: con una tendencia en el tiempo y ρ = 0.95, la desviación real de la pendiente de mínimos cuadrados ordinarios es 0.230, pero su fórmula reporta en promedio 0.046.]{componente="RegressionPlayground"}
```yaml
modo: generalizados
valores:
  rho: 0.95
  n: 30
  ruido: 1.5
```
:::

## Conexiones

Los mínimos cuadrados generalizados extienden los [[minimos-cuadrados-ponderados]] a errores correlacionados, responden a la [[autocorrelacion-de-los-residuos]] que detecta la [[prueba-de-durbin-watson]] y se calculan blanqueando con la [[descomposicion-de-cholesky]] de la [[matriz-de-covarianza]] de los errores. Su optimalidad es el [[teorema-de-gauss-markov]] aplicado a los datos transformados.

## Formulario

:::formula[Estimador de mínimos cuadrados generalizados]
$$
\hat{\boldsymbol\beta}_{\text{MCG}} = (\mathbf{X}^\top\boldsymbol\Sigma^{-1}\mathbf{X})^{-1}\mathbf{X}^\top\boldsymbol\Sigma^{-1}\mathbf{y}
$$

- $\mathbf{X}$: matriz de diseño de $n \times p$.
- $\boldsymbol\Sigma$: matriz de covarianza de los errores.
- $\mathbf{y}$: vector de respuestas.
:::

:::formula[Varianza del estimador]
$$
\operatorname{Var}(\hat{\boldsymbol\beta}_{\text{MCG}}) = (\mathbf{X}^\top\boldsymbol\Sigma^{-1}\mathbf{X})^{-1}
$$

- $\boldsymbol\Sigma$: matriz de covarianza de los errores.
:::

:::formula[Varianza de mínimos cuadrados ordinarios con errores correlacionados]
$$
\operatorname{Var}(\hat{\boldsymbol\beta}_{\text{MCO}}) = (\mathbf{X}^\top\mathbf{X})^{-1}\mathbf{X}^\top\boldsymbol\Sigma\mathbf{X}(\mathbf{X}^\top\mathbf{X})^{-1}
$$

- $\hat{\boldsymbol\beta}_{\text{MCO}}$: estimador de mínimos cuadrados ordinarios.
:::

:::formula[Blanqueo con Cholesky]
$$
\boldsymbol\Sigma = \mathbf{L}\mathbf{L}^\top, \qquad \mathbf{y}^* = \mathbf{L}^{-1}\mathbf{y}, \quad \mathbf{X}^* = \mathbf{L}^{-1}\mathbf{X}
$$

- $\mathbf{L}$: factor triangular inferior de Cholesky.
- $\mathbf{y}^*, \mathbf{X}^*$: datos transformados, con errores de covarianza identidad.
:::

:::formula[Covarianza AR(1)]
$$
\Sigma_{ts} = \sigma^2\rho^{|t-s|}
$$

- $\sigma^2$: varianza del error.
- $\rho$: autocorrelación de primer orden, con $|\rho| < 1$.
- $t, s$: periodos.
:::

---
id: elastic-net
titulo: Elastic net
titulo_en: Elastic net
alias:
  - red elástica
  - regularización L1 y L2
modulo: 8
submodulo: '8.3'
orden: 4
nivel: intermedio
prerrequisitos:
  - regresion-ridge
  - regresion-lasso
etiquetas:
  - regularización
  - norma L1
  - norma L2
  - predictores correlacionados
resumen: >
  Combina las penalizaciones del lasso y de ridge con un parámetro de mezcla α. Conserva la selección de
  variables del lasso y reparte el efecto entre predictores correlacionados como ridge.
formula: '\hat{\boldsymbol\beta}_\lambda = \arg\min_{\boldsymbol\beta}\ \frac{1}{2n}\lVert\mathbf{y} - \mathbf{X}\boldsymbol\beta\rVert_2^2 + \lambda\Big(\alpha\lVert\boldsymbol\beta\rVert_1 + \frac{1 - \alpha}{2}\lVert\boldsymbol\beta\rVert_2^2\Big)'
visualizacion:
  componente: RegularizationGeometry
  parametros:
    modo: elastic-net
    valores:
      lambda: 1
      alpha: 0.5
      b1: 2
      b2: 0.5
      rho: 0.3
referencias:
  - clave: hastie-esl
    capitulo: '3.4'
  - clave: murphy
publicado: true
---

## Intuición

En un estudio de expresión genética hay miles de genes y unas cuantas decenas de pacientes. Los genes que participan en un mismo proceso biológico se activan juntos, así que sus mediciones están muy correlacionadas. Un investigador quiere un modelo que use pocos genes, como el que daría el lasso, pero el lasso tiene un defecto en esta situación: de un grupo de genes casi gemelos suele quedarse con uno solo, elegido casi al azar, y descarta a los demás.

La **elastic net** suma las dos penalizaciones. La parte del lasso, con valores absolutos, sigue empujando coeficientes exactamente a cero y produce un modelo corto. La parte de ridge, con cuadrados, prefiere repartir el efecto entre variables parecidas en lugar de concentrarlo en una. El resultado es que los genes correlacionados tienden a entrar o salir juntos, con coeficientes parecidos.

Un parámetro $\alpha$ entre 0 y 1 decide la mezcla: con $\alpha = 1$ es el lasso, con $\alpha = 0$ es ridge, y en medio combina sus propiedades.

## Definición

Con predictores estandarizados y respuesta centrada, el estimador elastic net es

$$\hat{\boldsymbol\beta}_\lambda = \arg\min_{\boldsymbol\beta}\ \frac{1}{2n}\lVert\mathbf{y} - \mathbf{X}\boldsymbol\beta\rVert_2^2 + \lambda\Big(\alpha\lVert\boldsymbol\beta\rVert_1 + \frac{1 - \alpha}{2}\lVert\boldsymbol\beta\rVert_2^2\Big),$$

donde $\mathbf{X}$ es la matriz $n \times p$ de predictores, $\mathbf{y}$ el vector de respuestas, $\lambda \ge 0$ la intensidad total de la penalización, $\alpha \in [0, 1]$ la mezcla, $\lVert\boldsymbol\beta\rVert_1 = \sum_j|\beta_j|$ y $\lVert\boldsymbol\beta\rVert_2^2 = \sum_j\beta_j^2$.

El criterio es estrictamente convexo para $\alpha < 1$, así que la solución es única aunque haya predictores idénticos. En descenso por coordenadas, la actualización de cada coeficiente es

$$\hat\beta_j \leftarrow \frac{S\big(z_j,\ \lambda\alpha\big)}{1 + \lambda(1 - \alpha)},$$

donde $z_j = \frac{1}{n}\mathbf{x}_j^\top\mathbf{r}_{(j)}$ es la correlación del predictor $j$ con el residuo parcial $\mathbf{r}_{(j)}$ que excluye su contribución, y $S(z, \gamma) = \operatorname{signo}(z)(|z| - \gamma)_+$ es el umbral suave. El numerador viene del lasso y el denominador de ridge.

## Cómo usar la visualización

El panel izquierdo muestra las elipses de la pérdida y la región de la penalización, un rombo de esquinas redondeadas. Con $\alpha$ cerca de 1 la región se parece al rombo del lasso y con $\alpha$ cerca de 0 al disco de ridge. Al reproducir, $\lambda$ crece desde cero y la estimación recorre el camino punteado hacia el origen. El punto de mínimos cuadrados se puede arrastrar.

El panel derecho dibuja los dos coeficientes contra $\lambda$. Al bajar $\alpha$, los tramos rectos del lasso se curvan y el coeficiente pequeño tarda más en llegar a cero. Al subir $\rho$ con el punto de mínimos cuadrados cerca de la diagonal, los dos coeficientes bajan juntos.

## Ejemplo

Dos predictores con $\rho = 0.85$, mínimos cuadrados $\hat{\boldsymbol\beta} = (1.1, 0.9)$, $\lambda = 0.6$ y $\alpha = 0.5$. Entonces $\mathbf{C}\hat{\boldsymbol\beta} = (1.1 + 0.85 \cdot 0.9,\ 0.85 \cdot 1.1 + 0.9) = (1.865, 1.835)$.

1. Si ambos coeficientes son positivos, las condiciones de optimalidad dan $\big(\mathbf{C} + \lambda(1 - \alpha)\mathbf{I}\big)\boldsymbol\beta = \mathbf{C}\hat{\boldsymbol\beta} - \lambda\alpha(1, 1)$.
2. Es decir, $\begin{pmatrix}1.3 & 0.85\\ 0.85 & 1.3\end{pmatrix}\boldsymbol\beta = (1.565, 1.535)$, con determinante $1.69 - 0.7225 = 0.9675$.
3. $\beta_1 = (1.3 \cdot 1.565 - 0.85 \cdot 1.535)/0.9675 = 0.754$ y $\beta_2 = (1.3 \cdot 1.535 - 0.85 \cdot 1.565)/0.9675 = 0.688$.
4. El lasso con el mismo $\lambda = 0.6$ da $(0.776, 0.576)$: la elastic net deja los dos coeficientes más parecidos entre sí, a 0.066 de distancia en lugar de 0.200.

:::figura[El ejemplo en el plano: con λ = 0.6 y α = 0.5 la estimación es (0.754, 0.688), con los dos coeficientes casi iguales.]{componente="RegularizationGeometry"}
```yaml
modo: elastic-net
valores:
  lambda: 0.6
  alpha: 0.5
  b1: 1.1
  b2: 0.9
  rho: 0.85
```
:::

## Propiedades

- **Casos extremos:** $\alpha = 1$ da el lasso y $\alpha = 0$ da ridge.
- **Efecto de agrupamiento:** si dos predictores son idénticos, sus coeficientes elastic net son iguales para $\alpha < 1$; si están muy correlacionados, la diferencia de sus coeficientes está acotada por un múltiplo de $\sqrt{2(1 - \rho)}$.
- **Selección:** para $\alpha > 0$ y $\lambda$ suficientemente grande hay coeficientes exactamente en cero; todos son cero si $\lambda \ge \max_j\frac{1}{n}|\mathbf{x}_j^\top\mathbf{y}|/\alpha$.
- **Más de $n$ variables:** a diferencia del lasso, puede retener más variables que observaciones cuando $p > n$.
- **Dos parámetros:** $\lambda$ y $\alpha$ se eligen juntos, normalmente con validación cruzada sobre una rejilla.

:::figura[Casi lasso: con α = 0.9 y λ = 1.2, el segundo coeficiente queda exactamente en cero y el primero en 1.000.]{componente="RegularizationGeometry"}
```yaml
modo: elastic-net
valores:
  lambda: 1.2
  alpha: 0.9
  b1: 2
  b2: 0.4
  rho: 0.5
```
:::

## Errores comunes

- **Pensar que $\alpha$ y $\lambda$ hacen lo mismo.** $\lambda$ fija cuánto se penaliza en total y $\alpha$ qué forma tiene la penalización; con $\alpha$ fija, subir $\lambda$ encoge más, y con $\lambda$ fija, subir $\alpha$ produce más ceros.
- **Usar una elastic net con $\alpha$ muy pequeña esperando un modelo corto.** Casi no anula coeficientes: se comporta como ridge.
- **Comparar valores de $\lambda$ entre programas sin revisar la escala.** Algunas implementaciones multiplican la parte cuadrática por $1/2$ y otras no.

:::figura[Casi ridge: con α = 0.1 y λ = 1.2, ningún coeficiente se anula y la estimación es (0.904, 0.398).]{componente="RegularizationGeometry"}
```yaml
modo: elastic-net
valores:
  lambda: 1.2
  alpha: 0.1
  b1: 2
  b2: 0.4
  rho: 0.5
```
:::

## Conexiones

La elastic net interpola entre la [[regresion-ridge]] y la [[regresion-lasso]]; su región de penalización está entre el disco y el rombo de [[geometria-de-las-penalizaciones-l1-y-l2]]. Sus coeficientes se calculan a lo largo de la [[trayectoria-de-regularizacion]] con [[descenso-por-coordenadas]].

## Formulario

:::formula[Criterio elastic net]
$$
\hat{\boldsymbol\beta}_\lambda = \arg\min_{\boldsymbol\beta}\ \frac{1}{2n}\lVert\mathbf{y} - \mathbf{X}\boldsymbol\beta\rVert_2^2 + \lambda\Big(\alpha\lVert\boldsymbol\beta\rVert_1 + \frac{1 - \alpha}{2}\lVert\boldsymbol\beta\rVert_2^2\Big)
$$

- $\mathbf{y}$: vector de respuestas centradas.
- $\mathbf{X}$: matriz $n \times p$ de predictores estandarizados.
- $\boldsymbol\beta$: vector de coeficientes.
- $\lambda$: intensidad total de la penalización.
- $\alpha$: mezcla entre la norma $L_1$ (1) y la $L_2$ (0).
- $\lVert\cdot\rVert_1$, $\lVert\cdot\rVert_2$: normas $L_1$ y euclidiana.
:::

:::formula[Actualización por coordenadas]
$$
\hat\beta_j \leftarrow \frac{S\big(z_j,\ \lambda\alpha\big)}{1 + \lambda(1 - \alpha)}
$$

- $z_j$: correlación del predictor $j$ con el residuo parcial que excluye su contribución.
- $S(z, \gamma) = \operatorname{signo}(z)(|z| - \gamma)_+$: umbral suave.
:::

:::formula[Sistema con dos coeficientes positivos]
$$
\big(\mathbf{C} + \lambda(1 - \alpha)\mathbf{I}\big)\boldsymbol\beta = \mathbf{C}\hat{\boldsymbol\beta} - \lambda\alpha\,\mathbf{1}
$$

- $\mathbf{C}$: matriz de correlaciones de los predictores.
- $\hat{\boldsymbol\beta}$: estimación de mínimos cuadrados.
- $\mathbf{I}$: matriz identidad.
- $\mathbf{1}$: vector de unos.
:::

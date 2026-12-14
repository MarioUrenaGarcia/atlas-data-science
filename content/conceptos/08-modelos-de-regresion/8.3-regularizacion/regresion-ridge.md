---
id: regresion-ridge
titulo: Regresión ridge
titulo_en: Ridge regression
alias:
  - ridge
  - regresión de cresta
  - regularización L2
  - regularización de Tikhonov
modulo: 8
submodulo: '8.3'
orden: 2
nivel: intermedio
prerrequisitos:
  - sobreajuste-en-regresion
  - multicolinealidad
  - estimadores-de-contraccion
relaciones:
  - tipo: caso-particular
    id: regularizacion-concepto-general
  - tipo: contrasta
    id: regresion-lasso
etiquetas:
  - regularización
  - norma L2
  - contracción
  - multicolinealidad
resumen: >
  Estima los coeficientes minimizando la suma de cuadrados residual más λ veces la suma de sus cuadrados.
  Encoge todos los coeficientes hacia cero y estabiliza la estimación cuando los predictores están correlacionados.
formula: '\hat{\boldsymbol\beta}^{\text{ridge}}_\lambda = (\mathbf{X}^\top\mathbf{X} + n\lambda\mathbf{I})^{-1}\mathbf{X}^\top\mathbf{y}'
visualizacion:
  componente: RegularizationGeometry
  parametros:
    modo: ridge
    valores:
      lambda: 1.5
      b1: 2
      b2: 0.6
      rho: 0.4
referencias:
  - clave: hastie-esl
    capitulo: '3.4'
  - clave: james-isl
    capitulo: '6.2'
publicado: true
---

## Intuición

Una empresa eléctrica predice la demanda diaria con la temperatura máxima y la temperatura media. Ambas se mueven casi juntas, y mínimos cuadrados tiene problemas para repartir el efecto entre ellas: con una muestra puede dar $+8$ a una y $-5$ a la otra, y con la siguiente al revés. Las predicciones son razonables, pero los coeficientes son inestables y enormes.

La **regresión ridge** agrega una condición: además de ajustar bien, los coeficientes deben ser pequeños. Al criterio de mínimos cuadrados le suma un costo proporcional a la suma de los cuadrados de los coeficientes. Con ese costo, repartir $+8$ y $-5$ resulta caro, y la solución prefiere algo como $+1.6$ y $+1.4$, que ajusta casi igual de bien.

El precio es un poco de sesgo: los coeficientes quedan encogidos hacia cero. A cambio, su varianza baja mucho, y cuando la varianza era el problema el error total disminuye. La intensidad del encogimiento la controla un número $\lambda$: con $\lambda = 0$ se recupera mínimos cuadrados y con $\lambda$ muy grande todos los coeficientes se acercan a cero.

## Definición

Con predictores estandarizados (media cero y varianza uno) y respuesta centrada, el estimador ridge es

$$\hat{\boldsymbol\beta}^{\text{ridge}}_\lambda = \arg\min_{\boldsymbol\beta}\ \frac{1}{2n}\lVert\mathbf{y} - \mathbf{X}\boldsymbol\beta\rVert_2^2 + \frac{\lambda}{2}\lVert\boldsymbol\beta\rVert_2^2 = (\mathbf{X}^\top\mathbf{X} + n\lambda\mathbf{I})^{-1}\mathbf{X}^\top\mathbf{y},$$

donde $\mathbf{X}$ es la matriz $n \times p$ de predictores, $\mathbf{y}$ el vector de respuestas, $\lambda \ge 0$ el parámetro de penalización, $\lVert\boldsymbol\beta\rVert_2^2 = \sum_j \beta_j^2$ y $\mathbf{I}$ la identidad. El intercepto no se penaliza: se estima como la media de $y$.

La matriz $\mathbf{X}^\top\mathbf{X} + n\lambda\mathbf{I}$ es invertible para todo $\lambda > 0$, aunque haya colinealidad perfecta o $p > n$. Con $\mathbf{C} = \mathbf{X}^\top\mathbf{X}/n$ y $\hat{\boldsymbol\beta}$ la estimación de mínimos cuadrados, la misma solución se escribe $(\mathbf{C} + \lambda\mathbf{I})^{-1}\mathbf{C}\hat{\boldsymbol\beta}$. Algunos textos escriben la penalización sin el factor $n$; solo cambia la escala de $\lambda$.

## Cómo usar la visualización

El panel izquierdo es el plano de dos coeficientes. Las elipses son curvas de nivel de la pérdida de mínimos cuadrados alrededor de su mínimo $\hat{\boldsymbol\beta}$, inclinadas por la correlación $\rho$ entre predictores. El disco es la región que permite la penalización: la estimación ridge es el punto donde la elipse más pequeña que lo alcanza lo toca. Al reproducir, $\lambda$ crece desde cero y el punto recorre el camino punteado hacia el origen. El punto de mínimos cuadrados se puede arrastrar.

El panel derecho dibuja los dos coeficientes como funciones de $\lambda$. Al subir $\lambda$, ambos bajan suavemente y ninguno llega a cero. Al subir $\rho$, las elipses se alargan y el encogimiento iguala más los coeficientes.

## Ejemplo

Dos predictores estandarizados con correlación $\rho = 0.6$, estimación de mínimos cuadrados $\hat{\boldsymbol\beta} = (1.5, 1.0)$ y $\lambda = 0.5$:

1. $\mathbf{C}\hat{\boldsymbol\beta} = (1.5 + 0.6 \cdot 1.0,\ 0.6 \cdot 1.5 + 1.0) = (2.1, 1.9)$.
2. $\mathbf{C} + \lambda\mathbf{I} = \begin{pmatrix}1.5 & 0.6\\ 0.6 & 1.5\end{pmatrix}$, con determinante $2.25 - 0.36 = 1.89$.
3. $\hat\beta_1 = (1.5 \cdot 2.1 - 0.6 \cdot 1.9)/1.89 = 2.01/1.89 = 1.063$.
4. $\hat\beta_2 = (1.5 \cdot 1.9 - 0.6 \cdot 2.1)/1.89 = 1.59/1.89 = 0.841$.

Los dos coeficientes bajan, pero no en la misma proporción: el mayor pierde 29 % y el menor 16 %, porque ridge además los acerca entre sí.

:::figura[El ejemplo en el plano: con λ = 0.5 la elipse toca el disco en (1.063, 0.841).]{componente="RegularizationGeometry"}
```yaml
modo: ridge
valores:
  lambda: 0.5
  b1: 1.5
  b2: 1
  rho: 0.6
```
:::

## Propiedades

- **Contracción en la base de componentes principales:** si $\mathbf{X} = \mathbf{U}\mathbf{D}\mathbf{V}^\top$, cada componente del ajuste se multiplica por $d_j^2/(d_j^2 + n\lambda)$. Las direcciones de poca varianza, las culpables de la inestabilidad, son las que más se encogen.
- **Grados de libertad efectivos:** $\operatorname{gl}(\lambda) = \sum_j d_j^2/(d_j^2 + n\lambda)$, que va de $p$ con $\lambda = 0$ a 0 cuando $\lambda \to \infty$.
- **Sesgo y varianza:** el sesgo crece con $\lambda$ y la varianza baja; siempre existe un $\lambda > 0$ con menor error cuadrático medio que mínimos cuadrados.
- **Ningún coeficiente llega a cero** para $\lambda$ finito, salvo que ya lo fuera.
- **Forma restringida:** equivale a minimizar la suma de cuadrados sujeta a $\lVert\boldsymbol\beta\rVert_2 \le s$ para algún $s$ que depende de $\lambda$.

:::figura[Predictores muy correlacionados: con ρ = 0.9 y mínimos cuadrados en (2.2, -0.4), ridge con λ = 0.5 cambia el signo del segundo coeficiente y da (0.929, 0.496).]{componente="RegularizationGeometry"}
```yaml
modo: ridge
valores:
  lambda: 0.5
  b1: 2.2
  b2: -0.4
  rho: 0.9
```
:::

## Errores comunes

- **Aplicarlo sin estandarizar.** La penalización trata igual a todos los coeficientes; si un predictor está en metros y otro en kilómetros, se penalizan de forma muy distinta.
- **Penalizar el intercepto.** Haría depender el ajuste del origen de la respuesta.
- **Esperar que seleccione variables.** Ridge encoge, pero no anula: un coeficiente pequeño sigue en el modelo.
- **Interpretar los errores estándar de mínimos cuadrados.** El estimador ridge es sesgado y sus intervalos usuales no aplican.

:::figura[Encoge sin anular: con λ = 3, el coeficiente pequeño queda en 0.075, cerca de cero pero no en cero.]{componente="RegularizationGeometry"}
```yaml
modo: ridge
valores:
  lambda: 3
  b1: 2
  b2: 0.3
  rho: 0
```
:::

## Conexiones

Ridge es el caso con norma $L_2$ de la [[regularizacion-concepto-general]] y un [[estimadores-de-contraccion|estimador de contracción]] aplicado a la regresión. Es el remedio clásico de la [[multicolinealidad]] y del [[sobreajuste-en-regresion]]. Su contraparte con norma $L_1$ es la [[regresion-lasso]], y las dos se combinan en la [[elastic-net]]. La comparación visual de sus regiones está en [[geometria-de-las-penalizaciones-l1-y-l2]].

## Formulario

:::formula[Criterio ridge]
$$
\hat{\boldsymbol\beta}^{\text{ridge}}_\lambda = \arg\min_{\boldsymbol\beta}\ \frac{1}{2n}\lVert\mathbf{y} - \mathbf{X}\boldsymbol\beta\rVert_2^2 + \frac{\lambda}{2}\lVert\boldsymbol\beta\rVert_2^2
$$

- $\mathbf{y}$: vector de respuestas centradas.
- $\mathbf{X}$: matriz $n \times p$ de predictores estandarizados.
- $\boldsymbol\beta$: vector de coeficientes.
- $n$: número de observaciones.
- $\lambda$: parámetro de penalización, mayor o igual que cero.
- $\lVert\cdot\rVert_2$: norma euclidiana.
:::

:::formula[Solución cerrada]
$$
\hat{\boldsymbol\beta}^{\text{ridge}}_\lambda = (\mathbf{X}^\top\mathbf{X} + n\lambda\mathbf{I})^{-1}\mathbf{X}^\top\mathbf{y} = (\mathbf{C} + \lambda\mathbf{I})^{-1}\mathbf{C}\hat{\boldsymbol\beta}
$$

- $\mathbf{I}$: matriz identidad $p \times p$.
- $\mathbf{C} = \mathbf{X}^\top\mathbf{X}/n$: matriz de correlaciones de los predictores.
- $\hat{\boldsymbol\beta}$: estimación de mínimos cuadrados.
:::

:::formula[Grados de libertad efectivos]
$$
\operatorname{gl}(\lambda) = \sum_{j=1}^{p}\frac{d_j^2}{d_j^2 + n\lambda}
$$

- $d_j$: valores singulares de $\mathbf{X}$.
- $p$: número de predictores.
:::

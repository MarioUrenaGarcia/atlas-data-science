---
id: regresion-lasso
titulo: Regresión lasso
titulo_en: Lasso regression
alias:
  - lasso
  - regularización L1
  - least absolute shrinkage and selection operator
modulo: 8
submodulo: '8.3'
orden: 3
nivel: intermedio
prerrequisitos:
  - sobreajuste-en-regresion
  - normas-vectoriales
relaciones:
  - tipo: contrasta
    id: regresion-ridge
  - tipo: relacionado
    id: seleccion-de-caracteristicas-embebida
  - tipo: relacionado
    id: descenso-por-coordenadas
etiquetas:
  - regularización
  - norma L1
  - selección de variables
  - umbral suave
resumen: >
  Estima los coeficientes minimizando la suma de cuadrados residual más λ veces la suma de sus valores
  absolutos. Encoge los coeficientes y lleva varios exactamente a cero, así que también selecciona variables.
formula: '\hat{\boldsymbol\beta}^{\text{lasso}}_\lambda = \arg\min_{\boldsymbol\beta}\ \frac{1}{2n}\lVert\mathbf{y} - \mathbf{X}\boldsymbol\beta\rVert_2^2 + \lambda\lVert\boldsymbol\beta\rVert_1'
visualizacion:
  componente: RegularizationGeometry
  parametros:
    modo: lasso
    valores:
      lambda: 0.8
      b1: 2
      b2: 0.4
      rho: 0.5
referencias:
  - clave: hastie-esl
    capitulo: '3.4'
  - clave: james-isl
    capitulo: '6.2'
publicado: true
---

## Intuición

Un hospital quiere predecir los días de estancia de un paciente a partir de 40 indicadores de su expediente. Sospecha que solo unos cuantos importan y le gustaría un modelo corto, fácil de explicar al personal. Ridge encogería los 40 coeficientes, pero los dejaría todos en el modelo.

El **lasso** cambia el costo de la penalización: en lugar de la suma de los cuadrados de los coeficientes cobra la suma de sus valores absolutos. La diferencia parece menor y tiene una consecuencia grande. Con el cuadrado, bajar un coeficiente de 0.1 a 0 ahorra casi nada, así que ridge nunca termina el trabajo. Con el valor absoluto, cada unidad que se baja ahorra lo mismo, cerca de cero o lejos de él. Cuando la contribución de una variable al ajuste no compensa ese costo fijo, su coeficiente cae exactamente a cero y la variable sale del modelo.

Así, el lasso hace dos cosas a la vez: encoge los coeficientes que conserva y elimina los demás. Al aumentar $\lambda$, el modelo se queda con cada vez menos variables.

## Definición

Con predictores estandarizados y respuesta centrada, el estimador lasso es

$$\hat{\boldsymbol\beta}^{\text{lasso}}_\lambda = \arg\min_{\boldsymbol\beta}\ \frac{1}{2n}\lVert\mathbf{y} - \mathbf{X}\boldsymbol\beta\rVert_2^2 + \lambda\lVert\boldsymbol\beta\rVert_1,$$

donde $\lVert\boldsymbol\beta\rVert_1 = \sum_{j=1}^{p}|\beta_j|$ es la norma $L_1$, $\mathbf{X}$ la matriz $n \times p$ de predictores, $\mathbf{y}$ el vector de respuestas y $\lambda \ge 0$ el parámetro de penalización. El criterio es convexo pero no diferenciable en $\beta_j = 0$, y no tiene solución cerrada en general.

La solución cumple las condiciones de optimalidad $\frac{1}{n}\mathbf{x}_j^\top(\mathbf{y} - \mathbf{X}\hat{\boldsymbol\beta}) = \lambda\operatorname{signo}(\hat\beta_j)$ si $\hat\beta_j \ne 0$ y $\big|\frac{1}{n}\mathbf{x}_j^\top(\mathbf{y} - \mathbf{X}\hat{\boldsymbol\beta})\big| \le \lambda$ si $\hat\beta_j = 0$, donde $\mathbf{x}_j$ es la columna $j$. En palabras: una variable fuera del modelo es la que tiene correlación con el residuo menor que $\lambda$.

Con predictores ortogonales la solución es el **umbral suave** de mínimos cuadrados, $\hat\beta_j^{\text{lasso}} = \operatorname{signo}(\hat\beta_j)\,(|\hat\beta_j| - \lambda)_+$, donde $(a)_+ = \max(a, 0)$.

## Cómo usar la visualización

El panel izquierdo muestra las elipses de la pérdida de mínimos cuadrados y el rombo $|b_1| + |b_2| \le t$ que permite la penalización. La estimación lasso es donde la elipse más pequeña que alcanza el rombo lo toca. Al reproducir, $\lambda$ crece desde cero: el rombo se achica y el punto recorre el camino punteado, que tiene quiebres donde un coeficiente llega a cero. El punto de mínimos cuadrados se puede arrastrar.

El panel derecho dibuja los dos coeficientes contra $\lambda$: son rectas por tramos, y el menor toca cero y se queda ahí. Al acercar el punto de mínimos cuadrados a un eje, el coeficiente correspondiente se anula con un $\lambda$ menor.

## Ejemplo

Dos predictores con correlación $\rho = 0.5$ y mínimos cuadrados $\hat{\boldsymbol\beta} = (2, 0.4)$, de modo que $\mathbf{C}\hat{\boldsymbol\beta} = (2.2, 1.4)$:

1. Con $\lambda = 0.3$ y ambos coeficientes positivos, las condiciones dicen $\mathbf{C}\boldsymbol\beta = (2.2 - 0.3,\ 1.4 - 0.3) = (1.9, 1.1)$.
2. Resolviendo con $\mathbf{C}^{-1} = \frac{1}{0.75}\begin{pmatrix}1 & -0.5\\ -0.5 & 1\end{pmatrix}$: $\boldsymbol\beta = (1.8, 0.2)$. Ambos son positivos, así que la suposición era correcta.
3. Con $\lambda = 0.8$ se prueba $\beta_2 = 0$: la primera condición da $\beta_1 = 2.2 - 0.8 = 1.4$.
4. Se verifica la segunda: la correlación del segundo predictor con el residuo es $1.4 - 0.5 \cdot 1.4 = 0.7 \le 0.8$, así que $\beta_2 = 0$ es correcto. El lasso da $(1.4, 0)$: eliminó la segunda variable.

:::figura[Penalización baja: con λ = 0.3 la elipse toca una arista del rombo y la estimación es (1.8, 0.2), con ambas variables dentro.]{componente="RegularizationGeometry"}
```yaml
modo: lasso
valores:
  lambda: 0.3
  b1: 2
  b2: 0.4
  rho: 0.5
```
:::

## Propiedades

- **Soluciones dispersas:** para $\lambda$ suficientemente grande varios coeficientes son exactamente cero.
- **Todo en cero:** si $\lambda \ge \lambda_{\max} = \max_j \frac{1}{n}|\mathbf{x}_j^\top\mathbf{y}|$, la solución es $\hat{\boldsymbol\beta} = \mathbf{0}$.
- **A lo más $\min(n, p)$ variables activas** en una solución lasso típica, aunque $p$ sea mucho mayor que $n$.
- **Sesgo en los coeficientes grandes:** cada coeficiente que sobrevive queda encogido en $\lambda$ respecto a su valor sin penalizar, aunque sea muy grande.
- **Cálculo:** el descenso por coordenadas resuelve cada coordenada con un umbral suave y es el método usual.

:::figura[Penalización máxima: con λ = 2.3, mayor que λmax = 2.2, los dos coeficientes son exactamente cero.]{componente="RegularizationGeometry"}
```yaml
modo: lasso
valores:
  lambda: 2.3
  b1: 2
  b2: 0.4
  rho: 0.5
```
:::

## Errores comunes

- **Tomar las variables eliminadas como irrelevantes.** Con predictores correlacionados, el lasso suele quedarse con uno y eliminar a los demás casi al azar; otra muestra puede elegir distinto.
- **Usar los coeficientes lasso como estimaciones de los efectos.** Están encogidos; para estimar efectos se reajusta después, o se usa el lasso adaptativo.
- **Hacer inferencia usual después de seleccionar.** Los valores p calculados como si las variables se hubieran fijado de antemano son demasiado optimistas.
- **Olvidar estandarizar,** igual que con ridge.

:::figura[Sesgo del coeficiente grande: con predictores no correlacionados y λ = 0.8, el coeficiente de 2.5 baja a 1.7 y el de 0.3 se anula.]{componente="RegularizationGeometry"}
```yaml
modo: lasso
valores:
  lambda: 0.8
  b1: 2.5
  b2: 0.3
  rho: 0
```
:::

## Conexiones

El lasso es la regularización con norma $L_1$ ([[normas-vectoriales]]); contrasta con la [[regresion-ridge]], y ambas se combinan en la [[elastic-net]]. Su solución se calcula con [[descenso-por-coordenadas]] o con [[metodos-proximales-y-gradiente-proximal|gradiente proximal]], y es el método más usado de [[seleccion-de-caracteristicas-embebida]]. Por qué produce ceros se ve en [[geometria-de-las-penalizaciones-l1-y-l2]], y su recorrido completo en [[trayectoria-de-regularizacion]].

## Formulario

:::formula[Criterio lasso]
$$
\hat{\boldsymbol\beta}^{\text{lasso}}_\lambda = \arg\min_{\boldsymbol\beta}\ \frac{1}{2n}\lVert\mathbf{y} - \mathbf{X}\boldsymbol\beta\rVert_2^2 + \lambda\lVert\boldsymbol\beta\rVert_1
$$

- $\mathbf{y}$: vector de respuestas centradas.
- $\mathbf{X}$: matriz $n \times p$ de predictores estandarizados.
- $\boldsymbol\beta$: vector de coeficientes.
- $\lambda$: parámetro de penalización.
- $\lVert\boldsymbol\beta\rVert_1 = \sum_j |\beta_j|$: norma $L_1$.
:::

:::formula[Condiciones de optimalidad]
$$
\frac{1}{n}\mathbf{x}_j^\top(\mathbf{y} - \mathbf{X}\hat{\boldsymbol\beta}) = \lambda\operatorname{signo}(\hat\beta_j)\ \text{si } \hat\beta_j \ne 0, \qquad \Big|\frac{1}{n}\mathbf{x}_j^\top(\mathbf{y} - \mathbf{X}\hat{\boldsymbol\beta})\Big| \le \lambda\ \text{si } \hat\beta_j = 0
$$

- $\mathbf{x}_j$: columna $j$ de $\mathbf{X}$.
- $\mathbf{y} - \mathbf{X}\hat{\boldsymbol\beta}$: vector de residuos.
- $\operatorname{signo}$: función signo.
:::

:::formula[Umbral suave]
$$
\hat\beta_j^{\text{lasso}} = \operatorname{signo}(\hat\beta_j)\,(|\hat\beta_j| - \lambda)_+
$$

- $\hat\beta_j$: coeficiente de mínimos cuadrados con predictores ortogonales.
- $(a)_+ = \max(a, 0)$: parte positiva.
:::

:::formula[Valor mínimo de λ que anula todo]
$$
\lambda_{\max} = \max_j \frac{1}{n}\big|\mathbf{x}_j^\top\mathbf{y}\big|
$$

- $\mathbf{x}_j^\top\mathbf{y}/n$: covarianza del predictor $j$ con la respuesta.
:::

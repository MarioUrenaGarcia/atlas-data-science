---
id: trayectoria-de-regularizacion
titulo: Trayectoria de regularización
titulo_en: Regularization path
alias:
  - camino de regularización
  - trayectoria de los coeficientes
  - regularization path
modulo: 8
submodulo: '8.3'
orden: 6
nivel: intermedio
prerrequisitos:
  - regresion-lasso
  - regresion-ridge
relaciones:
  - tipo: relacionado
    id: elastic-net
etiquetas:
  - regularización
  - trayectoria
  - selección de variables
  - arranque en caliente
resumen: >
  Es el conjunto de soluciones de una regresión penalizada para todos los valores de λ, dibujado como una
  curva por coeficiente. Muestra en qué orden entran las variables y cuánto se encoge cada una.
formula: '\lambda \mapsto \hat{\boldsymbol\beta}_\lambda,\qquad \lambda \in [0, \lambda_{\max}]'
visualizacion:
  componente: RegularizationGeometry
  parametros:
    modo: trayectoria
    penalizacion: lasso
    semilla: 11
    valores:
      final: -1
      n: 60
      rho: 0.3
      sigma: 3
referencias:
  - clave: hastie-esl
    capitulo: '3.4'
  - clave: james-isl
    capitulo: '6.2'
publicado: true
---

## Intuición

Una aseguradora ajusta un modelo de costo de siniestros con ocho variables del asegurado y no sabe cuánta penalización usar. En lugar de calcular el lasso para un solo $\lambda$, lo calcula para cien valores, desde uno tan grande que todos los coeficientes son cero hasta uno tan pequeño que el ajuste es casi el de mínimos cuadrados, y dibuja cada coeficiente como una curva.

Esa figura es la **trayectoria de regularización**. Leída de penalización alta a baja cuenta una historia: primero entra la variable con mayor relación con la respuesta, después la siguiente, y así sucesivamente; cada coeficiente crece desde cero mientras $\lambda$ baja. Las variables que entran tarde, con coeficientes pequeños, son las candidatas a ser ruido. Con ridge la historia es otra: todas las curvas salen juntas de cero y crecen suavemente, sin que ninguna espere su turno.

La trayectoria es también la forma eficiente de calcular: la solución para un $\lambda$ es un excelente punto de partida para el siguiente, así que recorrer toda la rejilla cuesta poco más que resolver un solo problema.

## Definición

La **trayectoria de regularización** de un estimador penalizado es la función

$$\lambda \mapsto \hat{\boldsymbol\beta}_\lambda = \arg\min_{\boldsymbol\beta}\ \frac{1}{2n}\lVert\mathbf{y} - \mathbf{X}\boldsymbol\beta\rVert_2^2 + \lambda P(\boldsymbol\beta),$$

donde $\mathbf{X}$ es la matriz $n \times p$ de predictores estandarizados, $\mathbf{y}$ la respuesta centrada y $P$ la penalización: $\frac12\lVert\boldsymbol\beta\rVert_2^2$ para ridge, $\lVert\boldsymbol\beta\rVert_1$ para el lasso y la mezcla de ambas para la elastic net.

En la práctica se calcula sobre una rejilla logarítmica decreciente $\lambda_{\max} = \lambda_1 > \lambda_2 > \dots > \lambda_K = \varepsilon\lambda_{\max}$, donde $\lambda_{\max} = \max_j\frac{1}{n}|\mathbf{x}_j^\top\mathbf{y}|$ es el menor valor que anula todos los coeficientes del lasso y $\varepsilon$ suele ser $10^{-3}$. Cada solución se inicia desde la anterior (**arranque en caliente**).

Para el lasso la trayectoria es **lineal por tramos**: entre dos valores de $\lambda$ en los que cambia el conjunto de variables activas, cada coeficiente es una función afín de $\lambda$. Para ridge es suave, $\hat{\boldsymbol\beta}_\lambda = (\mathbf{X}^\top\mathbf{X} + n\lambda\mathbf{I})^{-1}\mathbf{X}^\top\mathbf{y}$.

## Cómo usar la visualización

El panel izquierdo muestra la trayectoria de los ocho coeficientes contra $\log_{10}\lambda$; de ellos, cuatro tienen efecto real y cuatro son ruido. Al reproducir, $\lambda$ baja desde la derecha hasta el valor elegido y las curvas se dibujan conforme pasa la línea vertical. El panel derecho muestra los coeficientes en el $\lambda$ actual como barras, el valor verdadero como una raya punteada y la estimación de mínimos cuadrados como un anillo.

Con lasso, las curvas salen de cero una por una; con ridge, todas a la vez. Al subir $\rho$ las curvas del lasso se cruzan y algunas entran y vuelven a salir. Al bajar $\sigma$ las variables de ruido entran mucho más tarde.

## Ejemplo

Un problema pequeño con predictores ortogonales y mínimos cuadrados $\hat{\boldsymbol\beta} = (2.0, -1.2, 0.5)$. El lasso es el umbral suave $\operatorname{signo}(\hat\beta_j)(|\hat\beta_j| - \lambda)_+$:

1. Para $\lambda \ge 2$ todos los coeficientes son cero: $\lambda_{\max} = 2$.
2. Entre $\lambda = 2$ y $1.2$ solo está activo $\beta_1 = 2 - \lambda$.
3. Entre $1.2$ y $0.5$ entra $\beta_2 = -(1.2 - \lambda)$.
4. Por debajo de $0.5$ entra $\beta_3 = 0.5 - \lambda$, y en $\lambda = 0$ se recupera mínimos cuadrados.

Las variables entran en orden de $|\hat\beta_j|$, y cada curva es una recta de pendiente $\pm1$ en $\lambda$. Con predictores correlacionados el orden y las pendientes cambian, pero la trayectoria sigue siendo lineal por tramos.

:::figura[Trayectoria de ridge con los mismos datos: en λ = 0.086 los ocho coeficientes son distintos de cero y los grados de libertad efectivos son 7.10.]{componente="RegularizationGeometry"}
```yaml
modo: trayectoria
penalizacion: ridge
semilla: 11
valores:
  final: -1
  n: 60
  rho: 0.3
  sigma: 3
```
:::

## Propiedades

- **Lineal por tramos para el lasso**, con quiebres en los valores de $\lambda$ donde una variable entra o sale; el algoritmo LARS la calcula exactamente.
- **No monótona en general:** con predictores correlacionados un coeficiente del lasso puede volver a cero al bajar $\lambda$, o cambiar de signo.
- **Grados de libertad:** para el lasso, el número de coeficientes distintos de cero estima sin sesgo los grados de libertad del ajuste; para ridge son $\sum_j d_j^2/(d_j^2 + n\lambda)$.
- **Costo:** con arranque en caliente y descenso por coordenadas, la rejilla completa cuesta pocas veces lo que una sola solución.

:::figura[Elastic net con α = 0.5 y los mismos datos: en λ = 0.094 los ocho coeficientes están activos, uno más que con el lasso, y las curvas son más suaves.]{componente="RegularizationGeometry"}
```yaml
modo: trayectoria
penalizacion: elastic-net
semilla: 11
valores:
  alpha: 0.5
  final: -1
  n: 60
  rho: 0.3
  sigma: 3
```
:::

## Errores comunes

- **Leer el orden de entrada como un orden de importancia causal.** Con predictores correlacionados, el orden depende de la muestra y una variable relevante puede entrar tarde porque otra la sustituye.
- **Elegir λ mirando la trayectoria.** La figura describe las soluciones; el valor de $\lambda$ se elige con validación cruzada o un criterio de información.
- **Comparar trayectorias de predictores sin estandarizar.** La escala de cada variable cambia cuándo entra.
- **Usar una rejilla demasiado gruesa** y perder los tramos donde entran las variables.

:::figura[Predictores muy correlacionados: con ρ = 0.9 y λ = 0.095 el lasso conserva 4 de los 8 coeficientes, con un error de 8.771 contra 29.089 de mínimos cuadrados.]{componente="RegularizationGeometry"}
```yaml
modo: trayectoria
penalizacion: lasso
semilla: 11
valores:
  final: -1
  n: 60
  rho: 0.9
  sigma: 3
```
:::

## Conexiones

La trayectoria resume en una figura la [[regresion-lasso]], la [[regresion-ridge]] y la [[elastic-net]] para todos los valores de $\lambda$. Su forma lineal por tramos se calcula con el [[descenso-por-coordenadas]] y arranque en caliente, y el punto de la trayectoria que se usa al final se elige con [[validacion-cruzada-k-fold]].

## Formulario

:::formula[Trayectoria]
$$
\lambda \mapsto \hat{\boldsymbol\beta}_\lambda = \arg\min_{\boldsymbol\beta}\ \frac{1}{2n}\lVert\mathbf{y} - \mathbf{X}\boldsymbol\beta\rVert_2^2 + \lambda P(\boldsymbol\beta)
$$

- $\lambda$: parámetro de penalización que recorre la rejilla.
- $\mathbf{y}$: respuesta centrada.
- $\mathbf{X}$: matriz $n \times p$ de predictores estandarizados.
- $P$: penalización, $\frac12\lVert\boldsymbol\beta\rVert_2^2$ (ridge), $\lVert\boldsymbol\beta\rVert_1$ (lasso) o su mezcla.
:::

:::formula[Inicio de la rejilla]
$$
\lambda_{\max} = \max_j \frac{1}{n}\big|\mathbf{x}_j^\top\mathbf{y}\big|, \qquad \lambda_K = \varepsilon\,\lambda_{\max}
$$

- $\mathbf{x}_j$: columna $j$ de $\mathbf{X}$.
- $n$: número de observaciones.
- $\varepsilon$: fracción del final de la rejilla, por lo común $10^{-3}$.
- $K$: número de valores de la rejilla.
:::

:::formula[Lasso con predictores ortogonales]
$$
\hat\beta_{j,\lambda} = \operatorname{signo}(\hat\beta_j)\,(|\hat\beta_j| - \lambda)_+
$$

- $\hat\beta_j$: coeficiente de mínimos cuadrados.
- $(a)_+ = \max(a, 0)$: parte positiva.
:::

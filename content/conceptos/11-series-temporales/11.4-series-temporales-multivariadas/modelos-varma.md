---
id: modelos-varma
titulo: Modelos VARMA
titulo_en: VARMA models
alias:
  - VARMA(p, q)
  - ARMA vectorial
modulo: 11
submodulo: '11.4'
orden: 10
nivel: avanzado
prerrequisitos:
  - vectores-autorregresivos-var
  - modelo-arma
etiquetas:
  - multivariado
  - parsimonia
  - identificabilidad
  - ARMA
resumen: >
  Un VARMA extiende el ARMA a varias series con matrices de coeficientes autorregresivos y de promedios móviles. Es más
  parsimonioso que un VAR largo, pero su identificación y estimación son mucho más delicadas.
formula: '\mathbf{y}_t = \sum_{j=1}^{p}\mathbf{A}_j\mathbf{y}_{t-j} + \boldsymbol\varepsilon_t + \sum_{j=1}^{q}\mathbf{M}_j\boldsymbol\varepsilon_{t-j}'
visualizacion:
  componente: ARMAGenerator
  parametros:
    modo: varma
    a: 0.3
    m: 0.9
referencias:
  - clave: shumway-stoffer
publicado: true
---

## Intuición

Así como un ARMA univariado describe con pocos parámetros lo que un AR necesitaría con muchos rezagos, un **VARMA** hace lo mismo con varias series. Los choques de cada variable pueden afectar a las demás con un retraso de uno o dos periodos, y eso se describe con matrices de promedios móviles en lugar de con muchos rezagos de un VAR.

En la práctica se usa menos de lo que su elegancia sugiere. La razón es la identificabilidad: distintas combinaciones de matrices AR y MA pueden producir exactamente el mismo proceso, y sin restricciones adicionales los parámetros no están determinados. La estimación requiere optimizaciones complicadas. Por eso, salvo que la parsimonia sea crucial, se prefiere un VAR con algunos rezagos más.

## Definición

:::definicion[Modelo VARMA(p, q)]
Para un vector $\mathbf{y}_t$ de $k$ series,

$$
\mathbf{y}_t = \mathbf{c} + \sum_{j=1}^{p}\mathbf{A}_j\mathbf{y}_{t-j} + \boldsymbol\varepsilon_t + \sum_{j=1}^{q}\mathbf{M}_j\boldsymbol\varepsilon_{t-j},
$$

o $\mathbf{A}(B)\,\mathbf{y}_t = \mathbf{c} + \mathbf{M}(B)\,\boldsymbol\varepsilon_t$. Es estacionario si las raíces de $\det \mathbf{A}(z) = 0$ están fuera del círculo unitario e invertible si lo están las de $\det \mathbf{M}(z) = 0$. Para que los parámetros sean identificables se usan formas canónicas, como la de ecuaciones o la de órdenes de Kronecker.
:::

:::nota[Qué significa cada símbolo]
- $\mathbf{A}_j$: matrices autorregresivas; $\mathbf{M}_j$: matrices de promedios móviles.
- $\mathbf{A}(B)$, $\mathbf{M}(B)$: polinomios matriciales en el operador de rezago.
- $\boldsymbol\varepsilon_t$: vector de innovaciones; $\mathbf{c}$: constantes.
- $\det$: determinante; $k$: número de series.
:::

## Cómo usar la visualización

Se simula un VARMA(1,1) de dos series con persistencia propia $a$ en ambas y un término MA $m_{12}$ por el que el choque de ayer de $y_2$ entra en $y_1$. Primero se ven las series y su correlación cruzada; después, un paso por orden, se ajustan VAR de orden 1 a 6 y se grafica la varianza residual de la ecuación de $y_1$ contra la varianza de la innovación, 1 (línea punteada). Al final se resalta el primer orden a menos de 2 % del mejor ajuste.

Experimentos sugeridos: poner $m_{12} = 0$ y ver que basta un VAR(1); con $m_{12}$ cerca de 0.95, observar cuántos rezagos necesita el VAR para igualar el ajuste; comparar los dos parámetros del VARMA con los coeficientes de cada VAR.

## Ejemplo

VARMA(1,1) con $\mathbf{A}_1 = \begin{pmatrix} 0.5 & 0 \\ 0 & 0.5 \end{pmatrix}$ y $\mathbf{M}_1 = \begin{pmatrix} 0 & 0.8 \\ 0 & 0 \end{pmatrix}$.

1. El choque de la segunda serie afecta a la primera al periodo siguiente con peso 0.8.
2. Para la primera serie, $y_{1,t} = 0.5\,y_{1,t-1} + \varepsilon_{1,t} + 0.8\,\varepsilon_{2,t-1}$.
3. Un VAR necesitaría rezagos de $y_2$ en la ecuación de $y_1$ para aproximar ese efecto, con pesos que decaen en lugar de un solo término.

:::figura[El VARMA del ejemplo: la varianza residual de y₁ es 1.061 con un VAR(1) y baja a 0.989 con un VAR(2), que ya es suficiente.]{componente="ARMAGenerator"}
```yaml
modo: varma
a: 0.5
m: 0.8
semilla: 1
```
:::

## Propiedades

- **Parsimonia.** Pocas matrices describen dinámicas que un VAR solo aproxima con muchos rezagos.
- **No unicidad.** Sin formas canónicas, distintos parámetros dan el mismo proceso.
- **Estimación.** Por máxima verosimilitud con métodos iterativos, a menudo inestables.

## Errores comunes

- **Ajustar un VARMA sin restricciones de identificación.** La optimización no converge o da parámetros arbitrarios.
- **Elegir VARMA cuando un VAR basta.** Se complica la estimación sin ganar pronóstico.
- **Ignorar la invertibilidad.** Las raíces del polinomio MA deben estar fuera del círculo.

:::figura[Con m₁₂ = 0 el modelo es un VAR(1): su varianza residual, 0.992, ya está a menos de 2 % de la mejor.]{componente="ARMAGenerator"}
```yaml
modo: varma
a: 0.5
m: 0
semilla: 1
```
:::

## Conexiones

Generaliza el [[modelo-arma]] a varias series y extiende los [[vectores-autorregresivos-var]] con términos de promedios móviles. Comparte con ellos las [[funciones-de-impulso-respuesta]].

## Formulario

:::formula[Modelo VARMA(p, q)]
$$
\mathbf{A}(B)\,\mathbf{y}_t = \mathbf{c} + \mathbf{M}(B)\,\boldsymbol\varepsilon_t
$$

- $\mathbf{A}(B) = \mathbf{I} - \sum_j \mathbf{A}_j B^j$; $\mathbf{M}(B) = \mathbf{I} + \sum_j \mathbf{M}_j B^j$.
:::

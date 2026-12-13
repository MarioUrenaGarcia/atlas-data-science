---
id: funciones-de-impulso-respuesta
titulo: Funciones de impulso-respuesta
titulo_en: Impulse response functions
alias:
  - IRF
  - respuesta a un choque
  - impulso-respuesta ortogonalizado
modulo: 11
submodulo: '11.4'
orden: 3
nivel: avanzado
prerrequisitos:
  - vectores-autorregresivos-var
  - descomposicion-de-cholesky
etiquetas:
  - choques
  - dinámica
  - multivariado
  - VAR
resumen: >
  La función de impulso-respuesta muestra cómo responde cada variable de un VAR, periodo a periodo, a un choque de una
  desviación estándar en una de las innovaciones. Los choques se ortogonalizan con la descomposición de Cholesky.
formula: '\boldsymbol\Theta_h = \boldsymbol\Psi_h\,\mathbf{L},\qquad \boldsymbol\Sigma = \mathbf{L}\mathbf{L}^\top'
visualizacion:
  componente: ARMAGenerator
  parametros:
    modo: impulso-respuesta
    matriz: [0.5, 0, 0.4, 0.3]
    rho: 0.5
referencias:
  - clave: shumway-stoffer
publicado: true
---

## Intuición

Un VAR tiene muchos coeficientes que, vistos uno por uno, dicen poco. La pregunta que interesa suele ser otra: si mañana la inflación sube por sorpresa, ¿qué les pasa a la tasa de interés y al desempleo en los siguientes meses? La **función de impulso-respuesta** contesta eso: se aplica un choque de una desviación estándar a una variable y se sigue su efecto sobre todas las demás, periodo por periodo, hasta que se desvanece.

Hay una complicación: las sorpresas de las distintas variables suelen estar correlacionadas, así que no tiene sentido mover una dejando las otras quietas. La solución estándar es ortogonalizar los choques con la descomposición de Cholesky de su matriz de covarianza. Eso impone un orden: la primera variable puede afectar a todas en el mismo periodo, la segunda a todas menos a la primera, y así. El orden es una suposición del analista y cambia las respuestas, por lo que debe justificarse.

## Definición

:::definicion[Impulso-respuesta ortogonalizado]
Un VAR estacionario tiene la representación $\mathbf{y}_t = \boldsymbol\mu + \sum_{h \ge 0} \boldsymbol\Psi_h \boldsymbol\varepsilon_{t-h}$, con $\boldsymbol\Psi_0 = \mathbf{I}$ y $\boldsymbol\Psi_h = \sum_{j=1}^{\min(h, p)} \mathbf{A}_j \boldsymbol\Psi_{h-j}$. Con la factorización de Cholesky $\boldsymbol\Sigma = \mathbf{L}\mathbf{L}^\top$, las respuestas ortogonalizadas son

$$
\boldsymbol\Theta_h = \boldsymbol\Psi_h\,\mathbf{L},
$$

y la entrada $(i, j)$ de $\boldsymbol\Theta_h$ es la respuesta de la variable $i$, $h$ periodos después, a un choque de una desviación estándar en la innovación ortogonal $j$.
:::

:::nota[Qué significa cada símbolo]
- $\boldsymbol\Psi_h$: matrices de la representación de promedios móviles.
- $\mathbf{A}_j$: matrices del VAR; $p$: orden.
- $\boldsymbol\Sigma$: covarianza de las innovaciones; $\mathbf{L}$: su factor de Cholesky, triangular inferior.
- $\boldsymbol\Theta_h$: respuestas ortogonalizadas a $h$ periodos.
:::

## Cómo usar la visualización

Los cuatro controles fijan la matriz del VAR(1), otro la correlación $\rho$ entre las innovaciones, un selector la variable que recibe el choque y otro el orden de Cholesky. Al reproducir, el choque de una desviación estándar llega en el periodo 0 y las respuestas de las dos variables se dibujan un periodo por paso; el encabezado da los valores del periodo actual y las lecturas, también las respuestas acumuladas.

Experimentos sugeridos: con innovaciones muy correlacionadas, cambiar el orden y comparar las respuestas en el periodo 0; poner la correlación en cero y ver que el orden ya no importa; acercar los efectos propios a 1 y ver respuestas que tardan en apagarse.

## Ejemplo

VAR(1) con $\mathbf{A}_1 = \begin{pmatrix} 0.5 & 0 \\ 0.4 & 0.3 \end{pmatrix}$ y $\boldsymbol\Sigma = \mathbf{I}$ (entonces $\mathbf{L} = \mathbf{I}$). Choque en la primera variable.

1. $h = 0$: respuesta $(1, 0)$.
2. $h = 1$: $\mathbf{A}_1(1, 0)^\top = (0.5, 0.4)$.
3. $h = 2$: $\mathbf{A}_1(0.5, 0.4)^\top = (0.25,\ 0.2 + 0.12) = (0.25, 0.32)$.
4. La segunda variable responde con un periodo de retraso, alcanza su máximo en $h = 1$, con 0.4, y luego decae: 0.32 en $h = 2$ y 0.196 en $h = 3$.

:::figura[El VAR del ejemplo con innovaciones independientes y choque en y₁: respuestas (1, 0), (0.5, 0.4) y (0.25, 0.32); y₂ alcanza su máximo en el periodo 1.]{componente="ARMAGenerator"}
```yaml
modo: impulso-respuesta
matriz: [0.5, 0, 0.4, 0.3]
rho: 0
choque: 1
```
:::

## Propiedades

- **Decaen a cero** si el VAR es estacionario.
- **Dependen del orden** cuando las innovaciones están correlacionadas.
- **Respuesta acumulada.** La suma de las respuestas da el efecto total sobre el nivel.

:::figura[Con ρ = 0.8, choque en y₂ y y₂ primero en el orden, y₁ responde 0.8 en el periodo 0; con el orden contrario su respuesta sería cero en todos los periodos.]{componente="ARMAGenerator"}
```yaml
modo: impulso-respuesta
matriz: [0.5, 0, 0.4, 0.3]
rho: 0.8
choque: 2
orden: "21"
```
:::

## Errores comunes

- **Elegir el orden sin justificarlo.** Las conclusiones pueden invertirse.
- **Interpretar respuestas sin bandas de confianza.** Con pocos datos son muy inciertas.
- **Usar respuestas no ortogonalizadas con choques correlacionados.** Mover una innovación sola no es un escenario realista.

## Conexiones

Se calculan a partir de los [[vectores-autorregresivos-var]] con la [[descomposicion-de-cholesky]] de la covarianza, y alimentan la [[descomposicion-de-varianza-del-error-de-pronostico]]. Generalizan los pesos $\psi$ del [[modelo-arma]].

## Formulario

:::formula[Matrices de promedios móviles]
$$
\boldsymbol\Psi_0 = \mathbf{I}, \qquad \boldsymbol\Psi_h = \sum_{j=1}^{\min(h, p)} \mathbf{A}_j \boldsymbol\Psi_{h-j}
$$

- $\mathbf{A}_j$: matrices del VAR.
:::

:::formula[Respuestas ortogonalizadas]
$$
\boldsymbol\Theta_h = \boldsymbol\Psi_h\,\mathbf{L}, \qquad \boldsymbol\Sigma = \mathbf{L}\mathbf{L}^\top
$$

- $\mathbf{L}$: factor de Cholesky de la covarianza de las innovaciones.
:::

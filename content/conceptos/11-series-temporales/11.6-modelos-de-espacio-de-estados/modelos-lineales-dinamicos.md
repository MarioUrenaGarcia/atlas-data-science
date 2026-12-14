---
id: modelos-lineales-dinamicos
titulo: Modelos lineales dinámicos
titulo_en: Dynamic linear models
alias:
  - DLM
  - regresión con coeficientes variables
  - modelos estructurales de series
modulo: 11
submodulo: '11.6'
orden: 9
nivel: avanzado
prerrequisitos:
  - modelo-de-tendencia-lineal-local
  - recta-de-regresion
etiquetas:
  - espacio de estados
  - coeficientes variables
  - bayesiano
  - modelos estructurales
resumen: >
  Los modelos lineales dinámicos combinan componentes de nivel, tendencia, estacionalidad y regresión con coeficientes
  que cambian en el tiempo, todo en forma de espacio de estados estimable con el filtro de Kalman.
formula: 'y_t = \mathbf{H}_t\boldsymbol\theta_t + v_t,\qquad \boldsymbol\theta_t = \mathbf{G}_t\boldsymbol\theta_{t-1} + \mathbf{w}_t'
visualizacion:
  componente: KalmanFilterViz
  parametros:
    modo: lineal-dinamico
    evolucion: 0.004
referencias:
  - clave: shumway-stoffer
publicado: true
---

## Intuición

La sensibilidad de las ventas de helado a la temperatura no es la misma en 2015 que en 2025: cambian los hábitos, los precios, la competencia. Una regresión común estima un solo coeficiente para todo el periodo. Un **modelo lineal dinámico** deja que el coeficiente evolucione lentamente, como una caminata aleatoria, y lo estima en cada momento con el filtro de Kalman.

La misma idea permite construir modelos por piezas: un bloque de nivel y tendencia, un bloque estacional que se repite cada doce meses pero puede cambiar de forma, un bloque de regresión con coeficientes variables. Cada bloque aporta estados y se apilan en un vector de estado grande. Esa construcción por componentes, interpretable y flexible, es la base de los modelos estructurales de series y de muchos sistemas bayesianos de pronóstico.

## Definición

:::definicion[Modelo lineal dinámico]
$$
y_t = \mathbf{H}_t\boldsymbol\theta_t + v_t, \quad v_t \sim \mathcal{N}(0, V_t), \qquad \boldsymbol\theta_t = \mathbf{G}_t\boldsymbol\theta_{t-1} + \mathbf{w}_t, \quad \mathbf{w}_t \sim \mathcal{N}(\mathbf{0}, \mathbf{W}_t).
$$

Ejemplo de regresión dinámica: $y_t = \alpha_t + \beta_t x_t + v_t$ con $\boldsymbol\theta_t = (\alpha_t, \beta_t)^\top$, $\mathbf{H}_t = (1, x_t)$ y $\mathbf{G}_t = \mathbf{I}$. Los componentes se combinan apilando estados: $\mathbf{G}_t = \operatorname{diag}(\mathbf{G}^{(1)}, \mathbf{G}^{(2)}, \dots)$ y $\mathbf{H}_t = (\mathbf{H}^{(1)}, \mathbf{H}^{(2)}, \dots)$.
:::

:::nota[Qué significa cada símbolo]
- $\boldsymbol\theta_t$: vector de estado (niveles, pendientes, factores estacionales, coeficientes).
- $\mathbf{H}_t$: vector de observación, puede incluir regresores; $\mathbf{G}_t$: matriz de evolución.
- $V_t$, $\mathbf{W}_t$: varianzas del ruido de observación y de evolución.
- $\alpha_t$, $\beta_t$: intercepto y pendiente variables; $x_t$: regresor.
:::

## Cómo usar la visualización

Se simulan 120 días de ventas que dependen de la temperatura, $y_t = 10 + \beta_t x_t + v_t$, con una sensibilidad que pasa de 2 a 2.6 en el día 60. El filtro de Kalman estima $\beta_t$ como un estado que sigue una caminata aleatoria con varianza de evolución $W$. Al reproducir, la estimación avanza con su banda del 95 % frente al coeficiente verdadero y a la pendiente fija de la regresión común; el encabezado escribe el paso de filtrado del día en curso.

Experimentos sugeridos: con $W = 0$, recuperar una pendiente casi fija como la de la regresión común; subirla y ver cómo la estimación detecta el cambio; con $W$ muy grande, ver un coeficiente que persigue el ruido.

## Ejemplo

Regresión dinámica con $\beta_{t-1 \mid t-1} = 2.0$, varianza 0.04, varianza de evolución 0.01, $\alpha_t = 10$ conocido, $V = 4$. Hoy $x_t = 30$ y $y_t = 76$.

1. Predicción: $\beta_{t \mid t-1} = 2.0$, varianza $0.05$.
2. Pronóstico: $10 + 60 = 70$; innovación 6; $S = 30^2 \times 0.05 + 4 = 49$.
3. Ganancia: $K = 0.05 \times 30/49 = 0.0306$; $\beta_{t \mid t} = 2.0 + 0.0306 \times 6 = 2.18$.

:::figura[El primer paso del ejemplo: varianza predicha 0.05, S = 49, ganancia 0.0306, innovación 6 y coeficiente filtrado 2.18.]{componente="KalmanFilterViz"}
```yaml
modo: lineal-dinamico
evolucion: 0.01
beta0: 2
varianza0: 0.04
primera: [30, 76]
```
:::

## Propiedades

- **Componentes interpretables.** Cada estado tiene significado.
- **Datos faltantes y cambios** se manejan de forma natural.
- **Inferencia bayesiana.** El filtro da la distribución posterior del estado en cada momento.

## Errores comunes

- **Varianzas de evolución demasiado grandes.** Los coeficientes persiguen el ruido.
- **Demasiados componentes con pocos datos.** Los estados no se identifican.
- **Interpretar el coeficiente filtrado al inicio.** Depende mucho de la distribución inicial.

:::figura[Con W = 0 el coeficiente no puede cambiar y la estimación se queda entre 2 y 2.6, como la regresión común.]{componente="KalmanFilterViz"}
```yaml
modo: lineal-dinamico
evolucion: 0
```
:::

## Conexiones

Generaliza el [[modelo-de-tendencia-lineal-local]] y la [[recta-de-regresion|regresión lineal simple]] con coeficientes variables, dentro del [[modelo-de-espacio-de-estados]] estimado con el [[filtro-de-kalman]].

## Formulario

:::formula[Modelo lineal dinámico]
$$
y_t = \mathbf{H}_t\boldsymbol\theta_t + v_t, \qquad \boldsymbol\theta_t = \mathbf{G}_t\boldsymbol\theta_{t-1} + \mathbf{w}_t
$$

- $\boldsymbol\theta_t$: estado; $\mathbf{H}_t$: observación; $\mathbf{G}_t$: evolución.
:::

:::formula[Regresión dinámica]
$$
y_t = \alpha_t + \beta_t x_t + v_t
$$

- $\alpha_t$, $\beta_t$: coeficientes que evolucionan como caminatas aleatorias.
:::

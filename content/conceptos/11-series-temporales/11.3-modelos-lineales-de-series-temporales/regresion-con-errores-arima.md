---
id: regresion-con-errores-arima
titulo: Regresión con errores ARIMA
titulo_en: Regression with ARIMA errors
alias:
  - regresión dinámica
  - regARIMA
  - errores autocorrelacionados
modulo: 11
submodulo: '11.3'
orden: 16
nivel: intermedio
prerrequisitos:
  - arimax-y-variables-exogenas
etiquetas:
  - regresión
  - autocorrelación
  - errores estándar
  - ARIMA
resumen: >
  La regresión con errores ARIMA modela la serie como una regresión sobre variables explicativas cuyo error sigue un ARIMA.
  Así los coeficientes conservan su interpretación y sus errores estándar toman en cuenta la autocorrelación.
formula: 'y_t = \beta_0 + \beta_1 x_t + \eta_t,\qquad \phi(B)(1 - B)^d\,\eta_t = \theta(B)\,\varepsilon_t'
visualizacion:
  componente: ForecastViz
  parametros:
    modo: regresion-arima
    rho: 0.9
referencias:
  - clave: hyndman-fpp
publicado: true
---

## Intuición

Una empresa eléctrica regresa el consumo diario sobre la temperatura. Los residuos de esa regresión no son independientes: si hoy se consumió más de lo que la temperatura explica, mañana probablemente también, porque hay factores persistentes que no están en el modelo. Ignorar esa autocorrelación tiene dos costos: los errores estándar de la regresión salen demasiado pequeños, así que coeficientes sin efecto parecen significativos, y el pronóstico desperdicia la información de los residuos recientes.

La **regresión con errores ARIMA** resuelve los dos problemas. Mantiene la regresión tal cual, con coeficientes que significan lo mismo que en una regresión común (cuánto cambia el consumo por grado), y modela el error con un ARIMA. Al pronosticar, se suma la parte de regresión, con los valores futuros de la temperatura, y el pronóstico del error, que aprovecha que el residuo de hoy dice algo del de mañana.

## Definición

:::definicion[Regresión con errores ARIMA]
El modelo tiene dos ecuaciones:

$$
y_t = \beta_0 + \beta_1 x_{1,t} + \cdots + \beta_k x_{k,t} + \eta_t, \qquad \phi(B)(1 - B)^d\,\eta_t = \theta(B)\,\varepsilon_t,
$$

con $\varepsilon_t$ ruido blanco. Los parámetros se estiman conjuntamente por máxima verosimilitud. Si $d = 1$, el modelo equivale a regresar $\nabla y_t$ sobre $\nabla x_{j,t}$ con errores ARMA.
:::

:::nota[Qué significa cada símbolo]
- $y_t$: serie; $x_{j,t}$: variables explicativas; $\beta_j$: sus coeficientes.
- $\eta_t$: error de regresión, autocorrelacionado.
- $\phi(B)$, $\theta(B)$: polinomios AR y MA del error; $d$: diferenciación.
- $\varepsilon_t$: ruido blanco.
:::

## Cómo usar la visualización

Se simulan 90 días de consumo que dependen de la temperatura más un error AR(1) con la autocorrelación $\rho$ del control; en los 10 días siguientes hay una ola de calor. Al reproducir, las series aparecen por tramos y en el último paso se dibujan dos pronósticos: el de la regresión común y el de la regresión con errores AR(1), que agrega $\hat{\rho}^h\,\hat{\eta}_n$. Las lecturas comparan la pendiente estimada por ambos métodos con su error estándar y dan $\hat{\rho}$.

Experimentos sugeridos: subir $\rho$ y ver cómo el error estándar de la regresión común se queda chico frente al de la regresión con errores AR(1); con $\rho = 0$, ver que ambos coinciden; comparar los pronósticos de los primeros días, donde pesa el último error.

## Ejemplo

Consumo $y_t = 50 + 2\,x_t + \eta_t$, con $\eta_t = 0.7\,\eta_{t-1} + \varepsilon_t$. Hoy $x = 30$ grados y $y = 116$.

1. Parte de regresión hoy: $50 + 60 = 110$; error de hoy: $\eta = 116 - 110 = 6$.
2. Mañana se esperan 32 grados: regresión $50 + 64 = 114$; error pronosticado $0.7 \times 6 = 4.2$.
3. Pronóstico: $114 + 4.2 = 118.2$. La regresión común habría dicho 114.

:::figura[Datos simulados con el modelo del ejemplo, ρ = 0.7: la pendiente es 2.35 con error estándar 0.20 por mínimos cuadrados y 2.34 con error estándar 0.30 con errores AR(1), con ρ estimada 0.72.]{componente="ForecastViz"}
```yaml
modo: regresion-arima
rho: 0.7
```
:::

## Propiedades

- **Coeficientes interpretables.** $\beta_j$ es el efecto de $x_j$ sobre $y$, como en una regresión común.
- **Errores estándar correctos.** Con autocorrelación positiva, los de la regresión común subestiman la incertidumbre.
- **Diferenciación conjunta.** Si $y$ y $x$ tienen raíz unitaria, diferenciar ambas evita regresiones espurias.

:::figura[Sin autocorrelación, ρ = 0, los dos métodos dan la misma pendiente y errores estándar parecidos, 0.15 y 0.13.]{componente="ForecastViz"}
```yaml
modo: regresion-arima
rho: 0
```
:::

## Errores comunes

- **Usar mínimos cuadrados comunes con errores autocorrelacionados.** Los coeficientes pueden ser insesgados, pero los intervalos y las pruebas están mal.
- **Confundirla con el ARMAX.** En el ARMAX los rezagos de $y$ cambian la interpretación de $\beta$.
- **Olvidar que se necesitan los $x$ futuros.** Igual que en el ARIMAX.

## Conexiones

Es la alternativa interpretable al [[arimax-y-variables-exogenas]], combina regresión con el [[modelo-arima]] para el error y es la base del preajuste del [[metodo-x-13arima-seats]]. Generaliza la idea en los [[modelos-de-funcion-de-transferencia]].

## Formulario

:::formula[Regresión con errores ARIMA]
$$
y_t = \beta_0 + \sum_{j=1}^{k}\beta_j x_{j,t} + \eta_t, \qquad \phi(B)(1 - B)^d\,\eta_t = \theta(B)\,\varepsilon_t
$$

- $\beta_j$: efectos de las variables; $\eta_t$: error ARIMA.
:::

:::formula[Pronóstico con error AR(1)]
$$
\hat{y}_{t+1} = \beta_0 + \beta_1 x_{t+1} + \phi\,\eta_t
$$

- $\eta_t$: error de regresión observado hoy; $\phi$: coeficiente AR del error.
:::

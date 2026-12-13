---
id: modelos-ets-error-tendencia-estacionalidad
titulo: Modelos ETS (error, tendencia, estacionalidad)
titulo_en: ETS models
alias:
  - ETS
  - modelos de espacio de estados de suavizamiento exponencial
  - innovations state space models
modulo: 11
submodulo: '11.2'
orden: 7
nivel: intermedio
prerrequisitos:
  - metodo-de-holt-winters-aditivo-y-multiplicativo
etiquetas:
  - suavizamiento
  - modelos estadísticos
  - intervalos de pronóstico
  - selección de modelos
resumen: >
  Los modelos ETS convierten los métodos de suavizamiento exponencial en modelos estadísticos con un error explícito, aditivo
  o multiplicativo. Así se obtienen verosimilitud, intervalos de pronóstico y criterios para elegir la combinación.
formula: 'y_t = \ell_{t-1} + \varepsilon_t,\quad \ell_t = \ell_{t-1} + \alpha\,\varepsilon_t\quad\text{(ETS(A,N,N))}'
visualizacion:
  componente: ForecastViz
  parametros:
    modo: ets
referencias:
  - clave: hyndman-fpp
publicado: true
---

## Intuición

Los métodos de suavizamiento exponencial dan un pronóstico puntual, pero no dicen cuánto puede equivocarse. Los **modelos ETS** agregan la pieza que falta: suponen que el error de pronóstico a un paso es ruido aleatorio con una distribución, y escriben cada método como un modelo que genera los datos. Con eso aparecen la verosimilitud, los intervalos de pronóstico y la posibilidad de comparar modelos con criterios de información.

Las tres letras describen la combinación: **E**rror aditivo (A) o multiplicativo (M); **T**endencia ninguna (N), aditiva (A) o aditiva amortiguada (Ad); e**S**tacionalidad ninguna, aditiva o multiplicativa. ETS(A,N,N) es el suavizamiento exponencial simple con error aditivo; ETS(A,A,A) es Holt-Winters aditivo. Dos modelos con el mismo método de pronóstico y distinto tipo de error dan los mismos pronósticos puntuales pero intervalos diferentes: con error multiplicativo, la incertidumbre crece con el nivel.

## Definición

:::definicion[Modelo ETS]
Un modelo ETS se escribe con una ecuación de observación y ecuaciones de estado, con innovaciones $\varepsilon_t$ independientes $\mathcal{N}(0, \sigma^2)$. Por ejemplo:

- **ETS(A,N,N):** $y_t = \ell_{t-1} + \varepsilon_t$, $\ell_t = \ell_{t-1} + \alpha\,\varepsilon_t$.
- **ETS(M,N,N):** $y_t = \ell_{t-1}(1 + \varepsilon_t)$, $\ell_t = \ell_{t-1}(1 + \alpha\,\varepsilon_t)$.
- **ETS(A,A,N):** $y_t = \ell_{t-1} + b_{t-1} + \varepsilon_t$, $\ell_t = \ell_{t-1} + b_{t-1} + \alpha\,\varepsilon_t$, $b_t = b_{t-1} + \beta\,\varepsilon_t$.

Los parámetros se estiman por máxima verosimilitud y los modelos se comparan con el AICc.
:::

:::nota[Qué significa cada símbolo]
- $y_t$: dato; $\ell_t$: nivel; $b_t$: pendiente.
- $\varepsilon_t$: innovación, el error de pronóstico a un paso; $\sigma^2$: su varianza.
- $\alpha$, $\beta$: parámetros de suavizamiento; en la forma de innovaciones, $\beta$ multiplica directamente al error.
- AICc: criterio de información de Akaike corregido.
:::

## Cómo usar la visualización

Se ajustan tres modelos ETS a la misma serie, uno por paso; el encabezado escribe la log-verosimilitud, el número de parámetros y el AICc del modelo recién ajustado, y la tabla los acumula. Al terminar se resalta el de menor AICc y la gráfica muestra su pronóstico con intervalos del 80 % y 95 %, obtenidos simulando 300 trayectorias futuras. Un selector elige la serie y otro el tipo de error, aditivo o multiplicativo.

Experimentos sugeridos: en la demanda de nivel alto, comparar el error aditivo y el multiplicativo y ver que el pronóstico puntual coincide, mientras el intervalo cambia; con los pasajeros de estacionalidad creciente, comprobar que el AICc favorece la estacionalidad multiplicativa.

## Ejemplo

Para ETS(A,N,N) con $\alpha = 0.3$, $\sigma = 4$ y nivel final $\ell_n = 50$:

1. Pronóstico puntual para cualquier horizonte: 50.
2. Varianza del error a $h$ pasos: $\sigma^2[1 + (h - 1)\alpha^2]$.
3. A un paso: $\sqrt{16} = 4$; intervalo del 95 %: $50 \pm 1.96 \times 4 = (42.2, 57.8)$.
4. A cinco pasos: $\sqrt{16 \times (1 + 4 \times 0.09)} = \sqrt{21.76} = 4.66$; intervalo $(40.9, 59.1)$.

:::figura[La demanda alrededor de un nivel alto con error aditivo: el modelo de menor AICc da un pronóstico casi plano con intervalos que se ensanchan con el horizonte.]{componente="ForecastViz"}
```yaml
modo: ets
serie: nivel
error: A
```
:::

## Propiedades

- **Mismos pronósticos, distintos intervalos.** El tipo de error no cambia la media en los modelos lineales, pero sí la incertidumbre.
- **Equivalencias con ARIMA.** Los modelos ETS lineales tienen un ARIMA equivalente; los multiplicativos no.
- **Selección automática.** Se ajustan todas las combinaciones admisibles y se elige la de menor AICc.

:::figura[La misma demanda con error multiplicativo: el pronóstico puntual del modelo elegido es el mismo método, pero los intervalos se calculan con errores relativos.]{componente="ForecastViz"}
```yaml
modo: ets
serie: nivel
error: M
```
:::

## Errores comunes

- **Comparar AICc entre series transformadas y sin transformar.** Las verosimilitudes no son comparables.
- **Combinar error multiplicativo con datos que tocan cero.** Los modelos multiplicativos requieren datos positivos.
- **Confundir ETS con los métodos.** El método da el pronóstico; el modelo da además la distribución.

:::figura[Usuarios cuyo crecimiento se frena: la tabla compara nivel, tendencia y tendencia amortiguada, y el AICc decide cuál conviene.]{componente="ForecastViz"}
```yaml
modo: ets
serie: tendencia
error: A
```
:::

## Conexiones

Formaliza el [[suavizamiento-exponencial-simple]], el [[metodo-de-holt]], la [[tendencia-amortiguada]] y el [[metodo-de-holt-winters-aditivo-y-multiplicativo]]. Comparte con el [[modelo-arima]] los [[criterios-de-informacion-en-series-temporales]] y es un caso de modelo de espacio de estados.

## Formulario

:::formula[ETS(A,N,N)]
$$
y_t = \ell_{t-1} + \varepsilon_t, \qquad \ell_t = \ell_{t-1} + \alpha\,\varepsilon_t
$$

- $\ell_t$: nivel; $\varepsilon_t$: innovación; $\alpha$: parámetro.
:::

:::formula[Varianza del pronóstico de ETS(A,N,N)]
$$
\operatorname{Var}(y_{n+h} - \hat{y}_{n+h \mid n}) = \sigma^2\left[1 + (h - 1)\,\alpha^2\right]
$$

- $\sigma^2$: varianza de las innovaciones; $h$: horizonte.
:::

:::formula[ETS(M,N,N)]
$$
y_t = \ell_{t-1}(1 + \varepsilon_t), \qquad \ell_t = \ell_{t-1}(1 + \alpha\,\varepsilon_t)
$$

- $\varepsilon_t$: error relativo; la incertidumbre crece con el nivel.
:::

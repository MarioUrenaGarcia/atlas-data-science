---
id: modelo-de-tendencia-lineal-local
titulo: Modelo de tendencia lineal local
titulo_en: Local linear trend model
alias:
  - tendencia local
  - modelo estructural de tendencia
modulo: 11
submodulo: '11.6'
orden: 8
nivel: avanzado
prerrequisitos:
  - modelo-de-nivel-local
etiquetas:
  - modelos estructurales
  - tendencia
  - espacio de estados
  - método de Holt
resumen: >
  El modelo de tendencia lineal local agrega al nivel una pendiente que también evoluciona como caminata aleatoria. Su
  filtro en estado estacionario equivale al método de Holt.
formula: 'y_t = \mu_t + \varepsilon_t,\quad \mu_t = \mu_{t-1} + \beta_{t-1} + \eta_t,\quad \beta_t = \beta_{t-1} + \zeta_t'
visualizacion:
  componente: KalmanFilterViz
  parametros:
    modo: tendencia-local
referencias:
  - clave: hyndman-fpp
  - clave: shumway-stoffer
publicado: true
---

## Intuición

Las suscripciones a un servicio de música crecen, pero no a ritmo constante: en una época se suman 2000 por mes, luego el crecimiento se frena a 800 y más tarde se recupera. Una recta ajustada a todos los datos no captura esos cambios de ritmo. El **modelo de tendencia lineal local** describe la serie con dos estados ocultos: el nivel actual y la pendiente actual. Cada mes el nivel avanza según la pendiente, más una perturbación, y la pendiente misma cambia un poco al azar.

Con varianzas pequeñas en la pendiente, la tendencia se parece a una recta que se ajusta lentamente; con varianzas grandes, sigue cada cambio de ritmo. El filtro de Kalman estima ambos estados a la vez y, en estado estacionario, reproduce las ecuaciones del método de Holt, con sus dos constantes de suavizamiento determinadas por las varianzas.

## Definición

:::definicion[Modelo de tendencia lineal local]
$$
y_t = \mu_t + \varepsilon_t, \qquad \mu_t = \mu_{t-1} + \beta_{t-1} + \eta_t, \qquad \beta_t = \beta_{t-1} + \zeta_t,
$$

con $\varepsilon_t$, $\eta_t$ y $\zeta_t$ normales independientes de varianzas $\sigma_\varepsilon^2$, $\sigma_\eta^2$ y $\sigma_\zeta^2$. En forma de espacio de estados, $\mathbf{x}_t = (\mu_t, \beta_t)^\top$,

$$
\mathbf{F} = \begin{pmatrix} 1 & 1 \\ 0 & 1 \end{pmatrix}, \quad \mathbf{H} = (1, 0), \quad \mathbf{Q} = \operatorname{diag}(\sigma_\eta^2, \sigma_\zeta^2), \quad R = \sigma_\varepsilon^2.
$$
:::

:::nota[Qué significa cada símbolo]
- $\mu_t$: nivel; $\beta_t$: pendiente.
- $\varepsilon_t$: ruido de medición; $\eta_t$: perturbación del nivel; $\zeta_t$: perturbación de la pendiente.
- $\mathbf{F}$, $\mathbf{H}$, $\mathbf{Q}$, $R$: matrices del modelo de espacio de estados.
:::

## Cómo usar la visualización

Se simulan 60 meses de suscripciones, en miles, cuya pendiente baja de golpe en el mes 31 y además varía con la varianza $\sigma_\zeta^2$. Arriba están los datos con el nivel filtrado y, en el último paso, el pronóstico de 12 meses con su banda del 95 %; abajo, la pendiente filtrada frente a la verdadera. Los controles ajustan las tres varianzas del modelo.

Experimentos sugeridos: con $\sigma_\zeta^2 = 0$, ver una pendiente estimada casi constante que tarda en reconocer el cambio; subirla y ver cómo sigue los cambios de ritmo; comparar el ancho de la banda de pronóstico en ambos casos.

## Ejemplo

Nivel filtrado $\hat{\mu}_{t \mid t} = 50000$ suscripciones y pendiente filtrada $\hat{\beta}_{t \mid t} = 1200$ por mes.

1. Pronóstico a un mes: $50000 + 1200 = 51200$.
2. A seis meses: $50000 + 6 \times 1200 = 57200$.
3. Con $\sigma_\zeta^2 > 0$, la varianza del pronóstico crece como el cubo del horizonte, porque la incertidumbre de la pendiente se acumula.

:::figura[Con el estado del ejemplo, nivel 50 mil y pendiente 1.2 mil por mes, el pronóstico es 51.2 mil a un mes y 57.2 mil a seis.]{componente="KalmanFilterViz"}
```yaml
modo: tendencia-local
estadoFinal: [50, 1.2]
```
:::

## Propiedades

- **Equivale a un ARIMA(0,2,2).**
- **Filtro estacionario igual al método de Holt.**
- **Casos particulares.** $\sigma_\zeta^2 = 0$ y $\sigma_\eta^2 = 0$: tendencia lineal determinista más ruido.

## Errores comunes

- **Estimar las tres varianzas con pocos datos.** La de la pendiente suele quedar mal determinada, a menudo en cero.
- **Extrapolar la pendiente a horizontes largos.** El crecimiento lineal indefinido rara vez es realista.
- **Olvidar que la pendiente también se suaviza.** El suavizador da una estimación más estable que el filtro.

:::figura[Sin varianza de la pendiente, el modelo la supone fija: tras el cambio del mes 31 la pendiente filtrada se ajusta muy despacio.]{componente="KalmanFilterViz"}
```yaml
modo: tendencia-local
varianzaPendiente: 0
```
:::

## Conexiones

Extiende el [[modelo-de-nivel-local]] con una pendiente, reproduce el [[metodo-de-holt]] y es un caso de [[modelos-lineales-dinamicos]].

## Formulario

:::formula[Tendencia lineal local]
$$
y_t = \mu_t + \varepsilon_t, \quad \mu_t = \mu_{t-1} + \beta_{t-1} + \eta_t, \quad \beta_t = \beta_{t-1} + \zeta_t
$$

- $\mu_t$: nivel; $\beta_t$: pendiente.
:::

:::formula[Pronóstico a h pasos]
$$
\hat{y}_{t+h \mid t} = \hat{\mu}_{t \mid t} + h\,\hat{\beta}_{t \mid t}
$$

- $h$: horizonte.
:::

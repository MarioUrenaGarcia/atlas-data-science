---
id: modelo-de-espacio-de-estados
titulo: Modelo de espacio de estados
titulo_en: State space model
alias:
  - modelo lineal gaussiano de espacio de estados
  - representación en espacio de estados
modulo: 11
submodulo: '11.6'
orden: 1
nivel: avanzado
prerrequisitos:
  - modelo-autorregresivo-ar-p
etiquetas:
  - estados ocultos
  - filtrado
  - modelos dinámicos
  - Kalman
resumen: >
  Un modelo de espacio de estados separa un estado oculto que evoluciona con su propia dinámica de las observaciones ruidosas
  que se hacen de él. Unifica ARIMA, suavizamiento exponencial y modelos estructurales en una sola forma.
formula: '\mathbf{x}_t = \mathbf{F}\mathbf{x}_{t-1} + \mathbf{w}_t,\qquad \mathbf{y}_t = \mathbf{H}\mathbf{x}_t + \mathbf{v}_t'
visualizacion:
  componente: KalmanTracker
  parametros:
    modo: espacio-de-estados
referencias:
  - clave: brockwell-davis
  - clave: shumway-stoffer
publicado: true
---

## Intuición

Un barco cruza la bahía y desde la costa se mide su posición con un radar impreciso. Lo que interesa, posición y velocidad verdaderas, no se observa; se observan mediciones con error. Un **modelo de espacio de estados** describe dos cosas por separado: cómo cambia el estado oculto de un instante al siguiente (el barco avanza según su velocidad, con pequeñas perturbaciones por el viento) y cómo se relaciona cada medición con el estado (la posición más un error del radar).

Esa separación resulta muy general. El nivel y la tendencia de unas ventas, el valor verdadero de una inflación que se mide con encuestas, la posición de un satélite: todos son estados ocultos con dinámica propia, observados con ruido. Muchos modelos de series, incluidos los ARIMA y el suavizamiento exponencial, pueden escribirse así, y entonces un solo algoritmo, el filtro de Kalman, sirve para estimar, pronosticar y manejar datos faltantes.

## Definición

:::definicion[Modelo lineal gaussiano de espacio de estados]
$$
\mathbf{x}_t = \mathbf{F}\mathbf{x}_{t-1} + \mathbf{w}_t, \qquad \mathbf{w}_t \sim \mathcal{N}(\mathbf{0}, \mathbf{Q}),
$$

$$
\mathbf{y}_t = \mathbf{H}\mathbf{x}_t + \mathbf{v}_t, \qquad \mathbf{v}_t \sim \mathcal{N}(\mathbf{0}, \mathbf{R}),
$$

con $\mathbf{w}_t$ y $\mathbf{v}_t$ independientes entre sí y en el tiempo, y un estado inicial $\mathbf{x}_0 \sim \mathcal{N}(\mathbf{m}_0, \mathbf{P}_0)$. La primera es la **ecuación de transición**; la segunda, la **ecuación de observación**.
:::

:::nota[Qué significa cada símbolo]
- $\mathbf{x}_t$: estado oculto; $\mathbf{y}_t$: observación.
- $\mathbf{F}$: matriz de transición; $\mathbf{H}$: matriz de observación.
- $\mathbf{w}_t$: ruido del proceso con covarianza $\mathbf{Q}$; $\mathbf{v}_t$: ruido de medición con covarianza $\mathbf{R}$.
- $\mathbf{m}_0$, $\mathbf{P}_0$: media y covarianza del estado inicial.
:::

## Cómo usar la visualización

Un punto se mueve en el plano con velocidad casi constante: su posición y su velocidad forman el estado oculto, la trayectoria negra es el estado verdadero y los círculos son mediciones ruidosas de la posición. Los controles ajustan el ruido del proceso, que hace irregular la trayectoria, y el de medición, que dispersa los círculos. Al reproducir, cada paso agrega el estado, su medición y la estimación del filtro (línea azul); las lecturas comparan el error de las mediciones con el de la estimación.

Experimentos sugeridos: subir el ruido de medición y ver cómo los círculos se alejan de la trayectoria mientras la estimación sigue cerca; subir el ruido del proceso y ver trayectorias más irregulares.

## Ejemplo

Un AR(1) observado con ruido: $x_t = 0.8x_{t-1} + w_t$, $y_t = x_t + v_t$, con $Q = 1$ y $R = 4$.

1. Estado escalar: $F = 0.8$, $H = 1$.
2. Varianza estacionaria del estado: $1/(1 - 0.64) = 2.78$.
3. Varianza de la observación: $2.78 + 4 = 6.78$; el 59 % de la variación observada es ruido de medición.

:::figura[El AR(1) observado del ejemplo, con F = 0.8, Q = 1 y R = 4: varianza del estado 2.78, de la observación 6.78 y 59 % de ruido de medición.]{componente="KalmanFilterViz"}
```yaml
modo: ar-observado
phi: 0.8
q: 1
r: 4
```
:::

## Propiedades

- **Generalidad.** ARMA, modelos estructurales, regresiones con coeficientes variables y suavizamiento exponencial tienen forma de espacio de estados.
- **No unicidad.** Un mismo proceso admite varias representaciones.
- **Datos faltantes.** Basta omitir el paso de actualización cuando no hay observación.

## Errores comunes

- **Confundir el ruido del proceso con el de medición.** Tienen efectos opuestos sobre cuánto se confía en los datos.
- **Suponer que el estado es observable.** Solo se estima.
- **Elegir $\mathbf{Q}$ y $\mathbf{R}$ arbitrariamente.** Deben estimarse o justificarse.

:::figura[Con ruido de medición de 8 m² los círculos se dispersan mucho, pero la estimación del filtro se mantiene cerca del estado porque confía más en la dinámica.]{componente="KalmanTracker"}
```yaml
modo: espacio-de-estados
q: 0.02
r: 8
```
:::

## Conexiones

Generaliza el [[modelo-autorregresivo-ar-p]] con [[matrices-y-operaciones-con-matrices|multiplicación de matrices]], se estima con el [[filtro-de-kalman]] y el [[suavizador-de-rauch-tung-striebel]], e incluye casos como el [[modelo-de-nivel-local]] y los [[modelos-lineales-dinamicos]].

## Formulario

:::formula[Ecuación de transición]
$$
\mathbf{x}_t = \mathbf{F}\mathbf{x}_{t-1} + \mathbf{w}_t, \quad \mathbf{w}_t \sim \mathcal{N}(\mathbf{0}, \mathbf{Q})
$$

- $\mathbf{F}$: transición; $\mathbf{Q}$: covarianza del ruido del proceso.
:::

:::formula[Ecuación de observación]
$$
\mathbf{y}_t = \mathbf{H}\mathbf{x}_t + \mathbf{v}_t, \quad \mathbf{v}_t \sim \mathcal{N}(\mathbf{0}, \mathbf{R})
$$

- $\mathbf{H}$: observación; $\mathbf{R}$: covarianza del ruido de medición.
:::

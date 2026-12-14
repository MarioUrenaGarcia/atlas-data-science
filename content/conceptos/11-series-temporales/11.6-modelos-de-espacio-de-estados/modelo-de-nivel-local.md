---
id: modelo-de-nivel-local
titulo: Modelo de nivel local
titulo_en: Local level model
alias:
  - caminata aleatoria más ruido
  - modelo estructural de nivel
modulo: 11
submodulo: '11.6'
orden: 7
nivel: avanzado
prerrequisitos:
  - filtro-de-kalman
  - caminata-aleatoria-como-serie-temporal
etiquetas:
  - modelos estructurales
  - nivel
  - suavizamiento exponencial
  - espacio de estados
resumen: >
  El modelo de nivel local supone que la serie es un nivel que evoluciona como caminata aleatoria, observado con ruido. Su
  filtro de Kalman en estado estacionario es el suavizamiento exponencial simple.
formula: 'y_t = \mu_t + \varepsilon_t,\qquad \mu_t = \mu_{t-1} + \eta_t'
visualizacion:
  componente: KalmanFilterViz
  parametros:
    modo: nivel-local
    q: 1
referencias:
  - clave: shumway-stoffer
  - clave: hyndman-fpp
publicado: true
---

## Intuición

El peso de una persona que se pesa cada mañana cambia despacio, con pequeñas variaciones de un día a otro que se acumulan; la báscula, además, agrega su propio error. Lo que se observa es la suma de un nivel que deriva sin rumbo fijo y un ruido de medición que no se acumula. Ese es el **modelo de nivel local**, el modelo de espacio de estados más simple.

Lo interesante es el cociente entre las dos varianzas. Si el nivel cambia mucho comparado con el ruido de la báscula, la mejor estimación del peso de hoy es casi la medición de hoy. Si la báscula es muy ruidosa y el peso cambia poco, conviene promediar muchas mediciones pasadas. El filtro de Kalman hace ese promedio con pesos que decaen geométricamente: es el suavizamiento exponencial, con un $\alpha$ que deja de ser arbitrario porque sale de las varianzas estimadas.

## Definición

:::definicion[Modelo de nivel local]
$$
y_t = \mu_t + \varepsilon_t, \quad \varepsilon_t \sim \mathcal{N}(0, \sigma_\varepsilon^2), \qquad \mu_t = \mu_{t-1} + \eta_t, \quad \eta_t \sim \mathcal{N}(0, \sigma_\eta^2).
$$

Es un modelo de espacio de estados con $F = H = 1$, $Q = \sigma_\eta^2$ y $R = \sigma_\varepsilon^2$. Su diferencia $\Delta y_t$ es un MA(1), así que $y_t$ es un ARIMA(0,1,1). El filtro en estado estacionario cumple $\hat{\mu}_{t \mid t} = \hat{\mu}_{t-1 \mid t-1} + K(y_t - \hat{\mu}_{t-1 \mid t-1})$, con $K$ función de $q = \sigma_\eta^2/\sigma_\varepsilon^2$.
:::

:::nota[Qué significa cada símbolo]
- $y_t$: observación; $\mu_t$: nivel oculto.
- $\varepsilon_t$: ruido de medición con varianza $\sigma_\varepsilon^2$; $\eta_t$: cambio del nivel con varianza $\sigma_\eta^2$.
- $q$: cociente señal a ruido; $K$: ganancia estacionaria.
:::

## Cómo usar la visualización

Se simula el peso diario de una persona: un nivel que deriva con varianza $q$ y mediciones con varianza 1. Se muestran el nivel verdadero, las mediciones, el nivel filtrado y, al terminar, el suavizado. El control fija $q$ en escala logarítmica, de 0.01 a 100; el encabezado calcula $P_\infty$ y la ganancia estacionaria, que es el $\alpha$ del suavizamiento exponencial simple equivalente.

Experimentos sugeridos: con $q$ pequeño, ver una estimación casi plana; con $q$ grande, ver que sigue cada medición; comprobar en las lecturas que $\alpha$ depende solo de $q$.

## Ejemplo

$\sigma_\eta^2 = 0.25$ y $\sigma_\varepsilon^2 = 1$, así que $q = 0.25$.

1. $P_\infty = (0.25 + \sqrt{0.0625 + 1})/2 = (0.25 + 1.031)/2 = 0.640$.
2. $K = 0.640/1.640 = 0.390$.
3. Con nivel estimado 70.0 kg y medición 71.0: nueva estimación $70.0 + 0.39 = 70.39$ kg.

:::figura[El caso del ejemplo con q = 0.25: P∞ = 0.640 y ganancia 0.390; cada medición mueve la estimación 39 % de la distancia que la separa de ella.]{componente="KalmanFilterViz"}
```yaml
modo: nivel-local
q: 0.25
```
:::

## Propiedades

- **Equivale a un ARIMA(0,1,1)** con $\theta$ determinado por $q$.
- **Pronóstico plano** igual al último nivel filtrado, con varianza que crece linealmente con el horizonte.
- **Casos límite.** $q = 0$: nivel constante y pronóstico igual a la media; $q \to \infty$: caminata aleatoria y pronóstico ingenuo.

:::figura[Con q = 0.01 la ganancia es 0.095 y la estimación es casi plana.]{componente="KalmanFilterViz"}
```yaml
modo: nivel-local
q: 0.01
```
:::

:::figura[Con q = 100 la ganancia es 0.990 y la estimación sigue cada medición.]{componente="KalmanFilterViz"}
```yaml
modo: nivel-local
q: 100
```
:::

## Errores comunes

- **Elegir $\alpha$ sin estimar $q$.** El modelo da un criterio con verosimilitud.
- **Usarlo para series con tendencia.** Se necesita el modelo de tendencia lineal local.
- **Ignorar la incertidumbre inicial.** Los primeros valores filtrados dependen mucho de ella.

## Conexiones

Es el caso más simple del [[modelo-de-espacio-de-estados]], combina una [[caminata-aleatoria-como-serie-temporal]] con ruido y su [[filtro-de-kalman]] reproduce el [[suavizamiento-exponencial-simple]]. Lo extiende el [[modelo-de-tendencia-lineal-local]].

## Formulario

:::formula[Modelo de nivel local]
$$
y_t = \mu_t + \varepsilon_t, \qquad \mu_t = \mu_{t-1} + \eta_t
$$

- $\mu_t$: nivel; $\varepsilon_t$, $\eta_t$: ruidos de medición y de nivel.
:::

:::formula[Ganancia estacionaria]
$$
K = \frac{P_\infty}{P_\infty + \sigma_\varepsilon^2}, \qquad P_\infty = \frac{\sigma_\eta^2 + \sqrt{\sigma_\eta^4 + 4\sigma_\eta^2\sigma_\varepsilon^2}}{2}
$$

- $P_\infty$: varianza de predicción estacionaria.
:::

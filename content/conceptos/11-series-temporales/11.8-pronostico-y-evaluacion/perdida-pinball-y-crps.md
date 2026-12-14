---
id: perdida-pinball-y-crps
titulo: Pérdida pinball y CRPS
titulo_en: Pinball loss and CRPS
alias:
  - pérdida cuantílica
  - continuous ranked probability score
  - regla de puntuación propia
modulo: 11
submodulo: '11.8'
orden: 6
nivel: avanzado
prerrequisitos:
  - pronostico-puntual-y-pronostico-probabilistico
  - metricas-de-pronostico-mae-rmse-mape-smape-mase
etiquetas:
  - evaluación probabilística
  - cuantiles
  - reglas de puntuación
  - pronóstico
resumen: >
  La pérdida pinball evalúa un pronóstico de cuantil castigando de forma asimétrica los excesos y faltantes. El CRPS evalúa
  una distribución predictiva completa y equivale a promediar la pérdida pinball sobre todos los cuantiles.
formula: 'L_\tau(y, q) = \begin{cases} \tau\,(y - q) & y \ge q \\ (1 - \tau)(q - y) & y < q \end{cases}'
visualizacion:
  componente: ForecastViz
  parametros:
    modo: pinball-crps
referencias:
  - clave: hyndman-fpp
publicado: true
---

## Intuición

Un pronóstico del cuantil 0.9 de la demanda debe quedar por encima del valor real nueve de cada diez veces. ¿Cómo se califica? Si el valor real queda por encima del pronóstico, fue un error grave, porque eso debería pasar poco; si queda por debajo, el error es leve. La **pérdida pinball** pondera así: los faltantes con peso $\tau$ y los excesos con peso $1 - \tau$. Su gráfica, dos rectas de pendientes distintas, recuerda la trayectoria de una bola de pinball.

Para evaluar una distribución completa se usa el **CRPS**. Mide la distancia entre la distribución acumulada pronosticada y una escalera que salta en el valor observado. Premia distribuciones que ponen su masa cerca del valor real y que no son más anchas de lo necesario. Si el pronóstico es un solo número, el CRPS se reduce al error absoluto, así que se puede comparar directamente con el MAE de un pronóstico puntual.

## Definición

:::definicion[Pérdida pinball y CRPS]
Para el cuantil $\tau$ pronosticado $q$ y el valor observado $y$,

$$
L_\tau(y, q) = \begin{cases} \tau\,(y - q) & y \ge q, \\ (1 - \tau)(q - y) & y < q. \end{cases}
$$

Para una distribución predictiva $F$,

$$
\mathrm{CRPS}(F, y) = \int_{-\infty}^{\infty}\left(F(z) - \mathbf{1}\{z \ge y\}\right)^2 dz = 2\int_0^1 L_\tau(y, F^{-1}(\tau))\,d\tau.
$$

Para $F = \mathcal{N}(\mu, \sigma^2)$, con $u = (y - \mu)/\sigma$: $\mathrm{CRPS} = \sigma\left[u(2\Phi(u) - 1) + 2\varphi(u) - 1/\sqrt{\pi}\right]$.
:::

:::nota[Qué significa cada símbolo]
- $\tau$: nivel del cuantil; $q$: cuantil pronosticado; $y$: valor observado.
- $F$: distribución predictiva acumulada; $F^{-1}$: su función cuantil.
- $\mathbf{1}\{z \ge y\}$: escalera que salta en $y$.
- $\Phi$, $\varphi$: distribución y densidad normal estándar.
:::

## Cómo usar la visualización

A la izquierda, la pérdida pinball del cuantil de nivel $\tau$ como función del valor pronosticado, con el punto del pronóstico elegido. A la derecha, la distribución acumulada del pronóstico normal, la escalera del valor observado y, en el último paso, el área entre ambas, que integrada al cuadrado da el CRPS. Los controles fijan $\tau$, el cuantil pronosticado, la media y la desviación del pronóstico y el valor observado.

Experimentos sugeridos: con el valor observado fijo, ensanchar la distribución y ver que el CRPS primero baja y luego sube; poner $\tau = 0.5$ y comprobar que la pinball es la mitad del error absoluto.

## Ejemplo

Pronóstico del cuantil 0.9 igual a 150; se observa 170, y otro día se observa 120.

1. Día con 170: $L = 0.9 \times 20 = 18$.
2. Día con 120: $L = 0.1 \times 30 = 3$.
3. Pronóstico normal $\mathcal{N}(100, 10^2)$ con $y = 100$: $u = 0$, $\mathrm{CRPS} = 10(0 + 2 \times 0.3989 - 0.5642) = 2.34$.

:::figura[El cuantil 0.9 del ejemplo pronosticado en 150 con observación 170: pérdida 0.9 × 20 = 18.]{componente="ForecastViz"}
```yaml
modo: pinball-crps
tau: 0.9
cuantil: 150
observado: 170
```
:::

:::figura[El mismo pronóstico con observación 120: pérdida 0.1 × 30 = 3.]{componente="ForecastViz"}
```yaml
modo: pinball-crps
tau: 0.9
cuantil: 150
observado: 120
```
:::

:::figura[El pronóstico normal del ejemplo, media 100 y desviación 10, con observación 100: CRPS 2.34.]{componente="ForecastViz"}
```yaml
modo: pinball-crps
media: 100
desviacion: 10
observado: 100
cuantil: 100
```
:::

## Propiedades

- **Propias.** Se minimizan en esperanza cuando se pronostica la verdadera distribución o cuantil.
- **CRPS en unidades de la serie**, comparable con el MAE.
- **Promedio de pinball.** Evaluar varios cuantiles aproxima el CRPS.

## Errores comunes

- **Evaluar cuantiles solo por su cobertura.** Un intervalo enorme cubre siempre pero no informa.
- **Comparar CRPS entre series de distinta escala** sin normalizar.
- **Olvidar el factor 2** en la relación entre CRPS y pinball.

## Conexiones

Evalúan el [[pronostico-puntual-y-pronostico-probabilistico]] y generalizan el MAE de las [[metricas-de-pronostico-mae-rmse-mape-smape-mase]]; sirven para comparar [[intervalos-de-pronostico]].

## Formulario

:::formula[Pérdida pinball]
$$
L_\tau(y, q) = \max\left(\tau(y - q),\ (1 - \tau)(q - y)\right)
$$

- $\tau$: cuantil; $q$: pronóstico; $y$: observado.
:::

:::formula[CRPS]
$$
\mathrm{CRPS}(F, y) = \int_{-\infty}^{\infty}\left(F(z) - \mathbf{1}\{z \ge y\}\right)^2 dz
$$

- $F$: distribución pronosticada.
:::

:::formula[CRPS normal]
$$
\mathrm{CRPS} = \sigma\left[u(2\Phi(u) - 1) + 2\varphi(u) - \frac{1}{\sqrt{\pi}}\right], \quad u = \frac{y - \mu}{\sigma}
$$

- $\mu$, $\sigma$: media y desviación pronosticadas.
:::

---
id: estimacion-de-modelos-arima
titulo: Estimación de modelos ARIMA
titulo_en: ARIMA estimation
alias:
  - máxima verosimilitud en ARIMA
  - Yule-Walker
  - mínimos cuadrados condicionales
  - Hannan-Rissanen
modulo: 11
submodulo: '11.3'
orden: 10
nivel: intermedio
prerrequisitos:
  - modelo-arima
  - estimador-y-estimacion
etiquetas:
  - estimación
  - verosimilitud
  - mínimos cuadrados
  - ARIMA
resumen: >
  Los coeficientes de un ARIMA se estiman con Yule-Walker o mínimos cuadrados para la parte AR, con métodos en dos etapas
  como Hannan-Rissanen para la parte MA, y en la práctica por máxima verosimilitud gaussiana.
formula: '\ell(\boldsymbol\phi, \boldsymbol\theta, \sigma^2) = -\frac{n}{2}\log(2\pi\sigma^2) - \frac{1}{2\sigma^2}\sum_{t} e_t^2(\boldsymbol\phi, \boldsymbol\theta)'
visualizacion:
  componente: ARMAGenerator
  parametros:
    modo: estimacion
    phi: 0.6
    theta: 0.4
    n: 200
referencias:
  - clave: brockwell-davis
  - clave: shumway-stoffer
publicado: true
---

## Intuición

Estimar un AR es casi una regresión común: el valor de hoy se regresa sobre los valores de ayer y anteayer, y los coeficientes de mínimos cuadrados son buenos estimadores. Otra forma, la de Yule-Walker, iguala las autocorrelaciones teóricas del modelo con las muestrales y despeja los coeficientes.

La parte MA es más difícil, porque depende de choques que no se observan. La idea de Hannan y Rissanen es estimarlos primero: un AR largo deja residuos que se parecen a los choques, y luego se hace una regresión usando esos residuos rezagados como si fueran datos. El método estándar es la máxima verosimilitud: para cada combinación de coeficientes se reconstruyen los errores de pronóstico a un paso y se busca la combinación que los hace más pequeños, ajustada por la varianza. Esa búsqueda es numérica, y los métodos rápidos dan buenos puntos de partida.

## Definición

:::definicion[Métodos de estimación]
- **Yule-Walker (AR(p)):** resolver $\boldsymbol\Gamma_p\,\boldsymbol\phi = \boldsymbol\gamma_p$ con las autocovarianzas muestrales, donde $\boldsymbol\Gamma_p$ es la matriz de $\hat{\gamma}(i - j)$ y $\boldsymbol\gamma_p = (\hat{\gamma}(1), \dots, \hat{\gamma}(p))^\top$.
- **Mínimos cuadrados condicionales:** minimizar $\sum_t e_t^2$, donde $e_t = y_t - \hat{y}_{t \mid t-1}$ se calcula recursivamente fijando en cero los choques anteriores al inicio.
- **Hannan-Rissanen (ARMA):** ajustar un AR de orden alto, tomar sus residuos $\hat{\varepsilon}_t$ y regresar $y_t$ sobre $y_{t-1}, \dots, y_{t-p}$ y $\hat{\varepsilon}_{t-1}, \dots, \hat{\varepsilon}_{t-q}$.
- **Máxima verosimilitud gaussiana:** maximizar

$$
\ell(\boldsymbol\phi, \boldsymbol\theta, \sigma^2) = -\frac{n}{2}\log(2\pi\sigma^2) - \frac{1}{2\sigma^2}\sum_{t} e_t^2(\boldsymbol\phi, \boldsymbol\theta),
$$

en su forma exacta mediante el filtro de Kalman o una aproximación condicional.
:::

:::nota[Qué significa cada símbolo]
- $\boldsymbol\phi$, $\boldsymbol\theta$: vectores de coeficientes AR y MA; $\sigma^2$: varianza del ruido.
- $\hat{\gamma}(h)$: autocovarianza muestral.
- $e_t$: error de pronóstico a un paso; $\hat{y}_{t \mid t-1}$: pronóstico de $y_t$ con datos hasta $t - 1$.
- $\hat{\varepsilon}_t$: residuos del AR largo, aproximaciones de los choques.
- $\ell$: logverosimilitud; $n$: número de observaciones.
:::

## Cómo usar la visualización

Se simula un ARMA(1,1) con los $\phi$ y $\theta$ verdaderos y la longitud $n$ de los controles. El fondo sombrea la suma de cuadrados condicional en el plano $(\phi, \theta)$: más oscuro donde es menor. Al reproducir aparecen, uno por paso, el punto verdadero, el estimador de Yule-Walker de un AR(1), que ignora la parte MA, el de Hannan-Rissanen y el mínimo de la suma de cuadrados en la rejilla. Las lecturas dan las coordenadas de cada uno.

Experimentos sugeridos: con $n = 100$, ver qué tan lejos queda cada estimador; con $n = 2000$, observar que Hannan-Rissanen y el mínimo se acercan al punto verdadero mientras Yule-Walker se queda en $\theta = 0$; con $\theta$ cerca de $-0.9$, ver la zona oscura alargada que hace difícil la estimación.

## Ejemplo

Para un AR(1), Yule-Walker da $\hat{\phi} = r_1$. Con $\hat{\gamma}(0) = 2.5$ y $\hat{\gamma}(1) = 1.5$:

1. $\hat{\phi} = 1.5/2.5 = 0.6$.
2. Varianza del ruido: $\hat{\sigma}^2 = \hat{\gamma}(0)(1 - \hat{\phi}^2) = 2.5 \times 0.64 = 1.6$.
3. Error estándar aproximado con $n = 100$: $\sqrt{(1 - 0.36)/100} = 0.08$; intervalo del 95 % de 0.44 a 0.76.

:::figura[Un AR(1) con φ = 0.6 y 100 datos: Yule-Walker da 0.637, dentro del intervalo de 0.44 a 0.76 del ejemplo.]{componente="ARMAGenerator"}
```yaml
modo: estimacion
phi: 0.6
theta: 0
n: 100
semilla: 1
```
:::

## Propiedades

- **Eficiencia.** Para un AR gaussiano, Yule-Walker, mínimos cuadrados y máxima verosimilitud son asintóticamente equivalentes; para modelos con MA, Yule-Walker es ineficiente.
- **Distribución asintótica.** En un AR(1), $\hat{\phi}$ es aproximadamente $\mathcal{N}(\phi, (1 - \phi^2)/n)$.
- **Puntos de partida.** Los métodos en dos etapas dan valores iniciales para la optimización de la verosimilitud.

:::figura[Con 2000 datos la zona de suma de cuadrados baja se estrecha alrededor del punto verdadero, y el estimador de un AR(1) queda lejos porque ignora θ.]{componente="ARMAGenerator"}
```yaml
modo: estimacion
phi: 0.6
theta: 0.4
n: 2000
```
:::

## Errores comunes

- **Usar Yule-Walker con raíces cerca del círculo unitario.** Puede dar estimaciones muy sesgadas en muestras pequeñas.
- **Ignorar los avisos de convergencia.** Una verosimilitud plana indica parámetros mal identificados, a menudo por raíces casi comunes.
- **Comparar verosimilitudes condicionales y exactas.** Difieren en los términos iniciales.

:::figura[Con φ = 0.5 y θ = -0.45 las raíces casi se cancelan: la suma de cuadrados forma un valle largo y los estimadores se dispersan a lo largo de él.]{componente="ARMAGenerator"}
```yaml
modo: estimacion
phi: 0.5
theta: -0.45
n: 200
```
:::

## Conexiones

Es el paso de estimación de la [[metodologia-de-box-jenkins]], aplica el [[estimador-y-estimacion]] por verosimilitud al [[modelo-arima]] y alimenta los [[criterios-de-informacion-en-series-temporales]] y el [[diagnostico-de-residuos-en-series-temporales]]. La verosimilitud exacta se calcula con el [[filtro-de-kalman]].

## Formulario

:::formula[Ecuaciones de Yule-Walker]
$$
\boldsymbol\Gamma_p\,\boldsymbol\phi = \boldsymbol\gamma_p
$$

- $\boldsymbol\Gamma_p$: matriz de autocovarianzas $\hat{\gamma}(i - j)$; $\boldsymbol\gamma_p$: vector de $\hat{\gamma}(1), \dots, \hat{\gamma}(p)$.
:::

:::formula[Logverosimilitud gaussiana condicional]
$$
\ell = -\frac{n}{2}\log(2\pi\sigma^2) - \frac{1}{2\sigma^2}\sum_{t} e_t^2
$$

- $e_t$: errores a un paso; $\sigma^2$: varianza; $n$: observaciones.
:::

:::formula[Error estándar del AR(1)]
$$
\operatorname{ee}(\hat{\phi}) \approx \sqrt{\frac{1 - \phi^2}{n}}
$$

- $\phi$: coeficiente; $n$: observaciones.
:::

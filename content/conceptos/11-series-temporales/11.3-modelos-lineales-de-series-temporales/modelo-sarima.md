---
id: modelo-sarima
titulo: Modelo SARIMA
titulo_en: Seasonal ARIMA model
alias:
  - ARIMA estacional
  - SARIMA(p,d,q)(P,D,Q)m
  - modelo de aerolínea
modulo: 11
submodulo: '11.3'
orden: 7
nivel: intermedio
prerrequisitos:
  - modelo-arima
  - diferenciacion-estacional
etiquetas:
  - estacionalidad
  - modelos lineales
  - pronóstico
  - ARIMA
resumen: >
  Un SARIMA agrega a un ARIMA polinomios en el rezago estacional B^m y diferencias estacionales. Así modela a la vez la
  dependencia entre periodos vecinos y entre la misma estación de ciclos sucesivos.
formula: '\Phi(B^m)\,\phi(B)\,(1 - B^m)^D (1 - B)^d\,y_t = \Theta(B^m)\,\theta(B)\,\varepsilon_t'
visualizacion:
  componente: ARMAGenerator
  parametros:
    modo: sarima
    theta: -0.2
    thetaEstacional: -0.8
referencias:
  - clave: hyndman-fpp
  - clave: shumway-stoffer
publicado: true
---

## Intuición

El número de pasajeros de una aerolínea en un mes depende del mes anterior, porque hay inercia, y del mismo mes del año pasado, porque las vacaciones caen en las mismas fechas. Un ARIMA ordinario captura lo primero; para lo segundo haría falta un rezago 12 con muchos coeficientes intermedios inútiles. El **SARIMA** agrega una segunda capa de términos que solo miran a la misma estación de años anteriores: un AR estacional que usa $y_{t-12}$, un MA estacional que usa $\varepsilon_{t-12}$ y diferencias estacionales $y_t - y_{t-12}$.

Las dos capas se multiplican, lo que produce también términos cruzados: un MA(1) ordinario por un MA(1) estacional da efectos en los rezagos 1, 12 y 13. El famoso **modelo de aerolínea**, SARIMA(0,1,1)(0,1,1)$_{12}$, con solo dos coeficientes, describe muy bien muchas series mensuales con tendencia y estacionalidad.

## Definición

:::definicion[Modelo SARIMA]
Una serie sigue un **SARIMA$(p, d, q)(P, D, Q)_m$** si

$$
\Phi(B^m)\,\phi(B)\,(1 - B^m)^D (1 - B)^d\,y_t = c + \Theta(B^m)\,\theta(B)\,\varepsilon_t,
$$

con $\phi$ y $\theta$ los polinomios ordinarios de grados $p$ y $q$, y $\Phi(B^m) = 1 - \Phi_1 B^m - \cdots - \Phi_P B^{Pm}$ y $\Theta(B^m) = 1 + \Theta_1 B^m + \cdots + \Theta_Q B^{Qm}$ los estacionales.
:::

:::nota[Qué significa cada símbolo]
- $m$: periodo estacional; $B^m y_t = y_{t-m}$.
- $p$, $d$, $q$: órdenes ordinarios; $P$, $D$, $Q$: órdenes estacionales.
- $\phi$, $\theta$: polinomios AR y MA ordinarios; $\Phi$, $\Theta$: estacionales.
- $c$: constante; $\varepsilon_t$: ruido blanco.
:::

## Cómo usar la visualización

Los controles fijan $\theta_1$ y $\Theta_1$ de un modelo de aerolínea con $m = 12$. Arriba se ven la serie mensual simulada, con tendencia y estacionalidad, y su doble diferencia $w_t = (1 - B)(1 - B^{12})\,y_t$. Al reproducir, la ACF muestral de $w_t$ se construye rezago por rezago junto a la teórica (puntos), con los rezagos 1, 11, 12 y 13 marcados. Las lecturas dan $\rho_w(1)$, $\rho_w(12)$ y $\rho_w(11) = \rho_w(13)$ teóricas.

Experimentos sugeridos: con $\Theta_1 = 0$, ver que desaparecen las barras de 11, 12 y 13 y solo queda la del rezago 1; con $\theta_1 = 0$, ver que solo queda la del 12; comparar la serie original, dominada por el patrón anual, con la doble diferencia, que ya no lo tiene.

## Ejemplo

Modelo de aerolínea: $(1 - B)(1 - B^{12})\,y_t = (1 + \theta B)(1 + \Theta B^{12})\,\varepsilon_t$.

1. Lado derecho desarrollado: $\varepsilon_t + \theta\,\varepsilon_{t-1} + \Theta\,\varepsilon_{t-12} + \theta\Theta\,\varepsilon_{t-13}$.
2. La serie doblemente diferenciada $w_t$ es un MA de orden 13 con solo dos parámetros libres.
3. Con $\theta = -0.4$ y $\Theta = -0.6$: $\rho_w(1) = \frac{-0.4}{1.16} = -0.345$ y $\rho_w(12) = \frac{-0.6}{1.36} = -0.441$.
4. $\rho_w(11) = \rho_w(13) = \rho_w(1)\,\rho_w(12) = 0.152$.

:::figura[El modelo del ejemplo con θ = -0.4 y Θ = -0.6: autocorrelaciones teóricas -0.345 en el rezago 1, -0.441 en el 12 y 0.152 en el 11 y el 13.]{componente="ARMAGenerator"}
```yaml
modo: sarima
theta: -0.4
thetaEstacional: -0.6
```
:::

## Propiedades

- **Multiplicación de polinomios.** Genera términos en rezagos combinados, como 13 = 12 + 1.
- **Identificación.** Los rezagos estacionales de la ACF y la PACF indican $P$ y $Q$ igual que los primeros rezagos indican $p$ y $q$.
- **Una sola diferencia estacional** suele bastar ($D \le 1$), y $d + D \le 2$ en la práctica.

:::figura[Sin parte estacional, Θ = 0, solo queda la autocorrelación del rezago 1: los términos en 11, 12 y 13 vienen del producto de polinomios.]{componente="ARMAGenerator"}
```yaml
modo: sarima
theta: -0.4
thetaEstacional: 0
```
:::

## Errores comunes

- **Usar un rezago 12 en un AR ordinario.** Requiere 12 coeficientes; la parte estacional lo hace con uno.
- **Combinar diferencia estacional y constante.** Produce una tendencia lineal en los pronósticos que puede no tener sentido.
- **Ajustar periodos largos.** Con $m = 52$ o $365$ el modelo se vuelve inestable; conviene usar regresores de Fourier.

## Conexiones

Extiende el [[modelo-arima]] con la [[diferenciacion-estacional]], se identifica con la [[funcion-de-autocorrelacion]] en rezagos estacionales y se ajusta con la [[metodologia-de-box-jenkins]]. Compite con el [[metodo-de-holt-winters-aditivo-y-multiplicativo]] en series estacionales.

## Formulario

:::formula[Modelo SARIMA]
$$
\Phi(B^m)\,\phi(B)\,(1 - B^m)^D (1 - B)^d\,y_t = c + \Theta(B^m)\,\theta(B)\,\varepsilon_t
$$

- $m$: periodo; $(P, D, Q)$: órdenes estacionales; $(p, d, q)$: ordinarios.
:::

:::formula[ACF del modelo de aerolínea]
$$
\rho_w(1) = \frac{\theta}{1 + \theta^2}, \quad \rho_w(m) = \frac{\Theta}{1 + \Theta^2}, \quad \rho_w(m \pm 1) = \rho_w(1)\,\rho_w(m)
$$

- $w_t = (1 - B)(1 - B^m)\,y_t$; $\theta$, $\Theta$: coeficientes MA ordinario y estacional.
:::

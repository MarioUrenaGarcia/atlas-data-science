---
id: autocovarianza
titulo: Autocovarianza
titulo_en: Autocovariance
alias:
  - función de autocovarianza
  - covarianza serial
modulo: 11
submodulo: '11.1'
orden: 13
nivel: intermedio
prerrequisitos:
  - rezagos-y-operador-de-rezago
  - covarianza
etiquetas:
  - dependencia temporal
  - covarianza
  - estacionariedad
  - rezagos
resumen: >
  La autocovarianza mide cómo varían juntos los valores de una serie separados por h periodos. En una serie estacionaria
  depende solo de la separación h, y en h = 0 es la varianza.
formula: '\gamma(h) = \operatorname{Cov}(Y_t, Y_{t+h}),\qquad \hat{\gamma}(h) = \frac{1}{n}\sum_{t=1}^{n-h} (y_t - \bar{y})(y_{t+h} - \bar{y})'
visualizacion:
  componente: TimeSeriesDecomposer
  parametros:
    modo: autocovarianza
referencias:
  - clave: brockwell-davis
  - clave: shumway-stoffer
publicado: false
---

## Intuición

La covarianza mide si dos variables tienden a estar arriba o abajo de su media al mismo tiempo. La autocovarianza aplica la misma idea a una sola serie comparada consigo misma, desplazada. Se toman todos los pares de valores separados por $h$ periodos, por ejemplo el consumo de electricidad de hoy y el de hace un día, y se pregunta si cuando uno está alto el otro también lo está.

En el consumo eléctrico diario, la autocovarianza con separación de un día es alta: días calurosos vienen en rachas. Con separación de siete días también suele ser alta, porque los lunes se parecen a los lunes. Con separaciones grandes se acerca a cero: el consumo de hoy dice poco sobre el de hace tres meses. La función que asigna a cada separación $h$ su autocovarianza resume toda la memoria lineal de la serie.

## Definición

:::definicion[Autocovarianza]
Para un proceso $\{Y_t\}$ con varianza finita, la **función de autocovarianza** es

$$
\gamma(t, t + h) = \operatorname{Cov}(Y_t, Y_{t+h}) = \mathbb{E}[(Y_t - \mu_t)(Y_{t+h} - \mu_{t+h})].
$$

Si el proceso es estacionario, solo depende de $h$ y se escribe $\gamma(h)$, con $\gamma(0) = \operatorname{Var}(Y_t)$ y $\gamma(-h) = \gamma(h)$. Con una muestra $y_1, \dots, y_n$ se estima con

$$
\hat{\gamma}(h) = \frac{1}{n}\sum_{t=1}^{n-h} (y_t - \bar{y})(y_{t+h} - \bar{y}), \qquad 0 \le h < n.
$$
:::

:::nota[Qué significa cada símbolo]
- $Y_t$: variable aleatoria en el momento $t$; $\mu_t = \mathbb{E}[Y_t]$.
- $h$: separación o rezago entre los dos momentos.
- $\gamma(h)$: autocovarianza teórica en el rezago $h$.
- $\hat{\gamma}(h)$: estimación muestral; $\bar{y}$: media muestral; $n$: número de observaciones.
:::

## Cómo usar la visualización

A la izquierda se dibujan la serie y una copia desplazada $h$ periodos, y a la derecha el diagrama de dispersión de los pares alineados, en desviaciones respecto a la media. Al reproducir, cada paso agrega un par: se marca en ambas gráficas y su producto se suma a la estimación, que el encabezado escribe con números. Los puntos de los cuadrantes que suman se distinguen de los que restan. El control fija el rezago y el selector elige una serie con rachas, ruido blanco o una serie estacional.

Experimentos sugeridos: con rezago 1 en la serie con rachas, observar que la nube sube hacia la derecha; aumentar el rezago y ver que la nube se vuelve redonda y $\hat{\gamma}(h)$ se acerca a cero; con la serie estacional, buscar el rezago que vuelve a alinear la nube.

## Ejemplo

Sea la serie $y = (2, 4, 6, 4, 2)$, con $n = 5$ y $\bar{y} = 3.6$.

1. Desviaciones: $(-1.6, 0.4, 2.4, 0.4, -1.6)$.
2. $\hat{\gamma}(0) = \frac{1}{5}(2.56 + 0.16 + 5.76 + 0.16 + 2.56) = \frac{11.2}{5} = 2.24$.
3. $\hat{\gamma}(1) = \frac{1}{5}[(-1.6)(0.4) + (0.4)(2.4) + (2.4)(0.4) + (0.4)(-1.6)] = \frac{0.64}{5} = 0.128$.
4. $\hat{\gamma}(2) = \frac{1}{5}[(-1.6)(2.4) + (0.4)(0.4) + (2.4)(-1.6)] = \frac{-7.52}{5} = -1.504$.

:::figura[La serie 2, 4, 6, 4, 2 con rezago 1: los cuatro productos suman 0.64 y la autocovarianza es 0.64/5 = 0.128.]{componente="TimeSeriesDecomposer"}
```yaml
modo: autocovarianza
datos: [2, 4, 6, 4, 2]
rezago: 1
```
:::

:::figura[La misma serie con rezago 2: dos de los tres productos son negativos, suman -7.52 y la autocovarianza es -1.504.]{componente="TimeSeriesDecomposer"}
```yaml
modo: autocovarianza
datos: [2, 4, 6, 4, 2]
rezago: 2
```
:::

## Propiedades

- **Simetría.** $\gamma(h) = \gamma(-h)$.
- **Cota.** $|\gamma(h)| \le \gamma(0)$.
- **Definida no negativa.** Para cualesquiera coeficientes $a_1, \dots, a_k$ y momentos $t_1, \dots, t_k$, $\sum_{i,j} a_i a_j \gamma(t_i - t_j) \ge 0$, porque es la varianza de $\sum a_i Y_{t_i}$. El divisor $n$ del estimador, en lugar de $n - h$, garantiza que la estimación conserve esta propiedad.

:::figura[Una serie estacional mensual con rezago 12: cada mes se alinea con el mismo mes del año anterior y la nube vuelve a subir hacia la derecha.]{componente="TimeSeriesDecomposer"}
```yaml
modo: autocovarianza
serie: estacional
rezago: 12
```
:::

## Errores comunes

- **Dividir entre $n - h$ creyendo que es mejor.** Da menos sesgo en cada rezago, pero puede producir una función que no es definida no negativa.
- **Interpretar la magnitud sin escalar.** La autocovarianza depende de las unidades; para comparar series se usa la [[funcion-de-autocorrelacion]].
- **Confiar en rezagos grandes.** Con $h$ cerca de $n$ quedan muy pocos pares y la estimación es muy variable.

:::figura[Ruido blanco con rezago 1: la nube de pares es redonda y la autocovarianza queda cerca de cero.]{componente="TimeSeriesDecomposer"}
```yaml
modo: autocovarianza
serie: ruido
rezago: 1
```
:::

:::figura[Rezago 20 en la serie con rachas: solo quedan 40 pares y la nube redonda da una estimación cercana a cero pero ruidosa.]{componente="TimeSeriesDecomposer"}
```yaml
modo: autocovarianza
serie: ar1
rezago: 20
```
:::

## Conexiones

Es la [[covarianza]] aplicada a la serie y su versión con el [[rezagos-y-operador-de-rezago|rezago]] $h$. Dividida entre $\gamma(0)$ da la [[funcion-de-autocorrelacion]], y que dependa solo de $h$ es parte de la [[estacionariedad-en-series-temporales]].

## Formulario

:::formula[Autocovarianza teórica]
$$
\gamma(h) = \operatorname{Cov}(Y_t, Y_{t+h})
$$

- $Y_t$, $Y_{t+h}$: valores del proceso separados por $h$ periodos.
:::

:::formula[Autocovarianza muestral]
$$
\hat{\gamma}(h) = \frac{1}{n}\sum_{t=1}^{n-h} (y_t - \bar{y})(y_{t+h} - \bar{y})
$$

- $y_t$: observaciones; $\bar{y}$: media muestral; $n$: número de observaciones; $h$: rezago.
:::

---
id: funcion-de-autocorrelacion
titulo: Función de autocorrelación (ACF)
titulo_en: Autocorrelation function (ACF)
alias:
  - ACF
  - autocorrelación
  - correlación serial
modulo: 11
submodulo: '11.1'
orden: 14
nivel: intermedio
prerrequisitos:
  - autocovarianza
  - coeficiente-de-correlacion-de-pearson
etiquetas:
  - dependencia temporal
  - correlación
  - identificación de modelos
  - rezagos
resumen: >
  La función de autocorrelación da, para cada rezago h, la correlación entre los valores de la serie separados por h
  periodos. Resume la memoria de la serie y ayuda a reconocer tendencia, estacionalidad y modelos MA.
formula: '\rho(h) = \frac{\gamma(h)}{\gamma(0)},\qquad r_h = \frac{\hat{\gamma}(h)}{\hat{\gamma}(0)}'
visualizacion:
  componente: ARMAGenerator
  parametros:
    modo: acf
referencias:
  - clave: hyndman-fpp
  - clave: brockwell-davis
publicado: true
---

## Intuición

La autocovarianza dice si los valores separados por $h$ periodos se mueven juntos, pero su tamaño depende de las unidades: no es lo mismo una serie en pesos que en miles de pesos. La **autocorrelación** la divide entre la varianza y la deja en la escala de una correlación, entre $-1$ y $1$.

Graficada contra el rezago, la autocorrelación es una huella de la serie. Una tendencia produce autocorrelaciones grandes que bajan muy despacio: el valor de hoy se parece al de ayer, al de hace una semana y al de hace un mes, simplemente porque todos están en la misma parte de la tendencia. La estacionalidad produce picos en los múltiplos del periodo: el consumo de este diciembre se parece al del diciembre pasado. Un proceso de promedios móviles de orden $q$ tiene autocorrelación hasta el rezago $q$ y después nada. Leer esa huella es el primer paso para elegir un modelo.

## Definición

:::definicion[Función de autocorrelación]
Para un proceso estacionario con autocovarianza $\gamma(h)$, la **función de autocorrelación** es

$$
\rho(h) = \frac{\gamma(h)}{\gamma(0)} = \operatorname{Corr}(Y_t, Y_{t+h}).
$$

Con una muestra se estima con las **autocorrelaciones muestrales**

$$
r_h = \frac{\hat{\gamma}(h)}{\hat{\gamma}(0)} = \frac{\sum_{t=1}^{n-h}(y_t - \bar{y})(y_{t+h} - \bar{y})}{\sum_{t=1}^{n}(y_t - \bar{y})^2}.
$$
:::

:::nota[Qué significa cada símbolo]
- $\rho(h)$: autocorrelación teórica en el rezago $h$; $\rho(0) = 1$.
- $\gamma(h)$: autocovarianza en el rezago $h$; $\gamma(0)$: varianza.
- $r_h$: autocorrelación muestral; $\hat{\gamma}$: autocovarianza muestral.
- $y_t$: observaciones; $\bar{y}$: media muestral; $n$: número de observaciones.
:::

## Cómo usar la visualización

Arriba se genera una serie de un modelo ARMA; abajo, las barras son las autocorrelaciones muestrales, que aparecen rezago por rezago al reproducir, y los puntos, las teóricas del modelo. La franja sombreada es la banda $\pm 1.96/\sqrt{n}$. Los controles cambian los coeficientes AR de rezagos 1 y 2, el coeficiente MA de rezago 1 y la longitud de la serie; si los coeficientes AR hacen al modelo no estacionario, la gráfica lo indica.

Experimentos sugeridos: con un AR(1) de coeficiente 0.8, observar el decaimiento geométrico $0.8^h$; con un MA(1), ver que solo la barra del rezago 1 sale de la banda; alargar la serie y notar que las barras muestrales se acercan a los puntos teóricos.

## Ejemplo

Para la serie $(2, 4, 6, 4, 2)$, la autocovarianza muestral es $\hat{\gamma}(0) = 2.24$, $\hat{\gamma}(1) = 0.128$ y $\hat{\gamma}(2) = -1.504$.

1. $r_1 = 0.128 / 2.24 = 0.057$.
2. $r_2 = -1.504 / 2.24 = -0.671$.
3. La serie sube y baja con un ciclo de unos cuatro periodos: los valores separados por dos periodos tienden a estar en lados opuestos de la media.

:::figura[Las autocorrelaciones de la serie 2, 4, 6, 4, 2: r1 = 0.057 y r2 = -0.671.]{componente="ARMAGenerator"}
```yaml
modo: acf
datos: [2, 4, 6, 4, 2]
rezagos: 2
```
:::

## Propiedades

- **Rango.** $-1 \le \rho(h) \le 1$ y $\rho(0) = 1$.
- **AR(1).** Si $Y_t = \phi Y_{t-1} + \varepsilon_t$ con $|\phi| < 1$, entonces $\rho(h) = \phi^h$.
- **MA(q).** La autocorrelación es cero para $h > q$.
- **Banda para ruido blanco.** Si la serie es ruido blanco, $r_h$ es aproximadamente $\mathcal{N}(0, 1/n)$ para $h \ge 1$.

:::figura[Un AR(1) con φ = 0.8 y 500 datos: las barras siguen de cerca los puntos teóricos 0.8, 0.64, 0.51 y decaen sin cortarse.]{componente="ARMAGenerator"}
```yaml
modo: acf
ar: [0.8]
n: 500
```
:::

:::figura[Un MA(1) con θ = 0.7: la autocorrelación teórica es 0.7/1.49 = 0.47 en el rezago 1 y cero después; las barras muestrales de los demás rezagos quedan cerca de la banda.]{componente="ARMAGenerator"}
```yaml
modo: acf
ar: []
ma: [0.7]
n: 300
```
:::

## Errores comunes

- **Calcular la ACF de una serie con tendencia y leerla como memoria.** El decaimiento lento refleja la tendencia; primero se diferencia.

:::figura[Una serie con tendencia lineal: sus autocorrelaciones decaen muy despacio porque la tendencia domina, no porque haya una memoria larga.]{componente="TimeSeriesDecomposer"}
```yaml
modo: correlograma
serie: tendencia
rezagos: 30
```
:::
- **Comparar cada barra con la banda como si fueran pruebas independientes.** Para una prueba conjunta se usa la [[prueba-de-ljung-box]].
- **Usar la banda de ruido blanco para un modelo MA.** Para juzgar $r_h$ con $h > q$ en un MA(q), la varianza aproximada es $(1 + 2\sum_{j=1}^{q} r_j^2)/n$, la fórmula de Bartlett.

## Conexiones

Es la [[autocovarianza]] escalada, y su relación con el [[coeficiente-de-correlacion-de-pearson]] es directa. Se grafica en el [[correlograma]], se complementa con la [[funcion-de-autocorrelacion-parcial]] y su comportamiento identifica el [[modelo-de-promedios-moviles-ma-q]] y el [[modelo-autorregresivo-ar-p]].

## Formulario

:::formula[Autocorrelación teórica]
$$
\rho(h) = \frac{\gamma(h)}{\gamma(0)}
$$

- $\gamma(h)$: autocovarianza en el rezago $h$; $\gamma(0)$: varianza.
:::

:::formula[Autocorrelación muestral]
$$
r_h = \frac{\sum_{t=1}^{n-h}(y_t - \bar{y})(y_{t+h} - \bar{y})}{\sum_{t=1}^{n}(y_t - \bar{y})^2}
$$

- $y_t$: observaciones; $\bar{y}$: media muestral; $n$: longitud; $h$: rezago.
:::

:::formula[Varianza de Bartlett para un MA(q)]
$$
\operatorname{Var}(r_h) \approx \frac{1}{n}\left(1 + 2\sum_{j=1}^{q} r_j^2\right), \quad h > q
$$

- $q$: orden del promedio móvil; $r_j$: autocorrelaciones muestrales hasta el rezago $q$.
:::

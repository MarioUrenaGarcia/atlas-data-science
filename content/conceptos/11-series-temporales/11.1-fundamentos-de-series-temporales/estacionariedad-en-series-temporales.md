---
id: estacionariedad-en-series-temporales
titulo: Estacionariedad en series temporales
titulo_en: Stationarity
alias:
  - estacionariedad débil
  - estacionariedad en covarianza
  - estacionariedad estricta
modulo: 11
submodulo: '11.1'
orden: 8
nivel: intermedio
prerrequisitos:
  - ruido-blanco
etiquetas:
  - estacionariedad
  - series temporales
  - supuestos
  - momentos
resumen: >
  Una serie es estacionaria cuando sus propiedades estadísticas no cambian con el tiempo: media y varianza constantes y
  covarianzas que dependen solo de la separación entre momentos.
formula: '\mathbb{E}[Y_t] = \mu,\quad \operatorname{Cov}(Y_t, Y_{t+h}) = \gamma(h)\ \text{para todo } t'
visualizacion:
  componente: TimeSeriesDecomposer
  parametros:
    modo: estacionariedad
    proceso: ruido
referencias:
  - clave: brockwell-davis
  - clave: hyndman-fpp
publicado: true
---

## Intuición

Con una serie se observa una sola historia: un único registro de la temperatura de 1990 a 2024, una sola trayectoria del precio del maíz. Para aprender algo general de una sola historia hay que suponer que sus reglas no cambian con el tiempo, de modo que cada tramo sea una muestra del mismo comportamiento. Ese supuesto es la **estacionariedad**.

Una serie estacionaria fluctúa alrededor de un nivel fijo, con una amplitud parecida en todos sus tramos, y la relación entre un valor y el de $h$ periodos antes es la misma en enero de 2010 que en julio de 2020. El ruido blanco y un AR(1) con coeficiente menor que 1 en valor absoluto lo son. Una serie con tendencia no lo es, porque su media cambia; tampoco una caminata aleatoria, cuya varianza crece sin límite, ni la venta de juguetes con su pico de diciembre, cuya media depende del mes. Muchas técnicas exigen estacionariedad, y lo usual es transformar la serie para alcanzarla.

## Definición

:::definicion[Estacionariedad débil]
Un proceso $\{Y_t\}$ con varianza finita es **débilmente estacionario** (o estacionario en covarianza) si

$$
\mathbb{E}[Y_t] = \mu \quad \text{y} \quad \operatorname{Cov}(Y_t, Y_{t+h}) = \gamma(h) \quad \text{para todo } t \text{ y todo } h.
$$

Es **estrictamente estacionario** si la distribución conjunta de $(Y_{t_1}, \dots, Y_{t_k})$ es igual a la de $(Y_{t_1 + s}, \dots, Y_{t_k + s})$ para cualesquiera momentos y cualquier desplazamiento $s$.
:::

:::nota[Qué significa cada símbolo]
- $Y_t$: variable del proceso en el momento $t$.
- $\mu$: media común a todos los momentos.
- $\gamma(h)$: autocovarianza, que solo depende del rezago $h$; $\gamma(0)$ es la varianza.
- $t_1, \dots, t_k$: momentos cualesquiera; $s$: desplazamiento en el tiempo.
:::

## Cómo usar la visualización

El selector elige un proceso: ruido blanco, AR(1), caminata aleatoria, serie con tendencia o con estacionalidad. Se simulan 300 trayectorias del mismo proceso y se dibujan 30; al reproducir, el tiempo avanza y en los momentos 20, 63 y 110 se forma el histograma de los valores de las 300 trayectorias, los tres con la misma escala. Las lecturas dan la media y la varianza en cada corte. En un proceso estacionario los tres histogramas coinciden.

Experimentos sugeridos: comparar los histogramas del AR(1) con los de la caminata aleatoria, cuya dispersión crece con el tiempo; con la serie con tendencia, ver que los histogramas se desplazan; subir $\phi$ del AR(1) cerca de 0.95 y notar que los cortes siguen coincidiendo, aunque más anchos.

## Ejemplo

Sea $Y_t = 0.6\,Y_{t-1} + \varepsilon_t$ con $\varepsilon_t$ ruido blanco de varianza 1.

1. Media: si $\mathbb{E}[Y_t] = \mu$ para todo $t$, entonces $\mu = 0.6\,\mu$, así que $\mu = 0$.
2. Varianza: $\gamma(0) = 0.36\,\gamma(0) + 1$, de donde $\gamma(0) = 1/0.64 = 1.5625$.
3. Covarianza: $\gamma(1) = 0.6\,\gamma(0) = 0.9375$ y, en general, $\gamma(h) = 0.6^h \cdot 1.5625$.
4. Para la caminata aleatoria $Y_t = Y_{t-1} + \varepsilon_t$ con $Y_0 = 0$, $\operatorname{Var}(Y_t) = t$: crece con el tiempo y el proceso no es estacionario.

:::figura[El AR(1) con φ = 0.6: en los tres cortes la media ronda 0 y la varianza ronda 1.56, el valor teórico 1/0.64.]{componente="TimeSeriesDecomposer"}
```yaml
modo: estacionariedad
proceso: ar1
phi: 0.6
```
:::

:::figura[La caminata aleatoria: la varianza entre trayectorias es de 20.6, 63.5 y 101.3 en los tres cortes, frente a los valores teóricos 20, 63 y 110; crece con el tiempo.]{componente="TimeSeriesDecomposer"}
```yaml
modo: estacionariedad
proceso: caminata
```
:::

## Propiedades

- **Estricta con varianza finita implica débil.** Lo contrario solo se cumple para procesos gaussianos.
- **Transformaciones.** La [[diferenciacion]] elimina tendencias y la [[diferenciacion-estacional]] patrones periódicos; las [[transformaciones-estabilizadoras-de-varianza]] estabilizan la dispersión.
- **AR(1).** Es estacionario si y solo si $|\phi| < 1$.

:::figura[Una serie con tendencia lineal: los tres histogramas tienen el mismo ancho, pero se desplazan a la derecha porque la media cambia con el tiempo.]{componente="TimeSeriesDecomposer"}
```yaml
modo: estacionariedad
proceso: tendencia
```
:::

## Errores comunes

- **Juzgar estacionariedad solo con la media.** Una serie con media constante pero varianza creciente tampoco es estacionaria.
- **Creer que estacionario significa sin dependencia.** Un AR(1) con $\phi = 0.9$ es estacionario y muy autocorrelacionado.

:::figura[Un AR(1) con φ = 0.9: cada trayectoria tiene rachas largas, pero los tres histogramas coinciden; el proceso es estacionario y muy autocorrelacionado.]{componente="TimeSeriesDecomposer"}
```yaml
modo: estacionariedad
proceso: ar1
phi: 0.9
```
:::
- **Confundir los ciclos con estacionalidad.** Un ciclo económico irregular puede ser compatible con estacionariedad; un patrón de periodo fijo no.

:::figura[Una serie con estacionalidad mensual: todas las trayectorias suben y bajan en los mismos meses, y los histogramas de los tres cortes quedan en lugares distintos.]{componente="TimeSeriesDecomposer"}
```yaml
modo: estacionariedad
proceso: estacional
```
:::

## Conexiones

El [[ruido-blanco]] es el ejemplo más simple; la [[caminata-aleatoria-como-serie-temporal]] es el contraejemplo clásico. La [[prueba-de-dickey-fuller-aumentada]] y la [[prueba-kpss]] la evalúan con hipótesis opuestas, y la [[autocovarianza]] que depende solo de $h$ es su segunda condición.

## Formulario

:::formula[Estacionariedad débil]
$$
\mathbb{E}[Y_t] = \mu, \qquad \operatorname{Cov}(Y_t, Y_{t+h}) = \gamma(h)
$$

- $\mu$: media constante; $\gamma(h)$: autocovarianza que depende solo del rezago $h$.
:::

:::formula[Varianza de un AR(1) estacionario]
$$
\gamma(0) = \frac{\sigma^2}{1 - \phi^2}, \qquad \gamma(h) = \phi^h \gamma(0)
$$

- $\phi$: coeficiente autorregresivo, con $|\phi| < 1$; $\sigma^2$: varianza del ruido.
:::

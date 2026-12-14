---
id: caminata-aleatoria-como-serie-temporal
titulo: Caminata aleatoria como serie temporal
titulo_en: Random walk
alias:
  - paseo aleatorio
  - caminata aleatoria con deriva
  - proceso de raíz unitaria
modulo: 11
submodulo: '11.1'
orden: 7
nivel: basico
prerrequisitos:
  - ruido-blanco
etiquetas:
  - raíz unitaria
  - no estacionariedad
  - pronóstico ingenuo
  - integración
resumen: >
  Una caminata aleatoria es la suma acumulada de ruido blanco: cada valor es el anterior más un choque. Su varianza crece
  con el tiempo, no regresa a un nivel fijo y su mejor pronóstico es el último valor observado.
formula: 'y_t = y_{t-1} + \delta + \varepsilon_t'
visualizacion:
  componente: TimeSeriesDecomposer
  parametros:
    modo: caminata
    paso: normal
referencias:
  - clave: hyndman-fpp
  - clave: shumway-stoffer
publicado: true
---

## Intuición

El tipo de cambio entre el peso y el dólar se parece mucho a una caminata aleatoria. El valor de mañana es el de hoy más un cambio impredecible, a veces arriba y a veces abajo, y ese cambio no depende de lo que pasó antes. Si se mira la gráfica, parece tener tendencias: tramos largos de subida y de bajada. Pero son tendencias que nadie puede anticipar; surgen porque los choques se acumulan y nunca se olvidan.

Esa memoria perfecta es lo que la hace no estacionaria. Un choque de hace un año sigue sumado al nivel de hoy con el mismo peso que el de ayer. Por eso la dispersión de las trayectorias posibles crece sin límite con el horizonte, y por eso su mejor pronóstico es simplemente el último valor: no hay nivel promedio al que regresar. Si los choques tienen una media distinta de cero, la caminata tiene **deriva** y sube o baja en promedio a ritmo constante.

## Definición

:::definicion[Caminata aleatoria]
Una **caminata aleatoria** es una serie que cumple

$$
y_t = y_{t-1} + \delta + \varepsilon_t, \qquad \varepsilon_t \sim \mathrm{RB}(0, \sigma^2),
$$

con un valor inicial $y_0$. Equivalentemente, $y_t = y_0 + \delta t + \sum_{j=1}^{t} \varepsilon_j$. Sin deriva ($\delta = 0$), $\mathbb{E}[y_t \mid y_0] = y_0$ y $\operatorname{Var}(y_t \mid y_0) = t\,\sigma^2$.
:::

:::nota[Qué significa cada símbolo]
- $y_t$: valor en el momento $t$; $y_0$: valor inicial.
- $\delta$: deriva, el cambio esperado por periodo.
- $\varepsilon_t$: ruido blanco con varianza $\sigma^2$.
- $\mathrm{RB}(0, \sigma^2)$: ruido blanco de media 0 y varianza $\sigma^2$.
:::

## Cómo usar la visualización

Se dibujan 40 de 200 caminatas de un precio que empieza en 100 pesos; la barra de pasos es el día, y a la derecha está el histograma de los 200 precios ese día con la normal teórica. Las líneas punteadas marcan la media más y menos dos desviaciones teóricas. Las lecturas comparan la media y la varianza observadas entre trayectorias con $100 + \delta t$ y $t\,\sigma^2$. Los controles cambian la deriva y el tipo de cambio diario.

Experimentos sugeridos: llevar el día de 25 a 100 y ver que el histograma se ensancha al doble, como la raíz de $t$; agregar deriva y observar que el abanico se inclina sin cambiar su ancho.

## Ejemplo

Un precio empieza en $y_0 = 100$ y cada día cambia $\pm 1$ peso con igual probabilidad.

1. Media al día 25: $\mathbb{E}[y_{25}] = 100$.
2. Varianza: cada cambio tiene varianza 1, así que $\operatorname{Var}(y_{25}) = 25$ y la desviación estándar es 5 pesos.
3. Al día 100, la desviación estándar es 10 pesos: cuadruplicar el horizonte duplica la incertidumbre.
4. Pronóstico para cualquier horizonte desde el día 25, si ese día el precio es 104: 104 pesos.

:::figura[El precio que sube o baja un peso por día: al día 25 la varianza entre trayectorias ronda 25 y al día 100 ronda 100, así que la desviación pasa de 5 a 10 pesos.]{componente="TimeSeriesDecomposer"}
```yaml
modo: caminata
paso: signo
deriva: 0
```
:::

## Propiedades

- **No estacionaria.** Su varianza crece con $t$; tiene una raíz unitaria en el polinomio $1 - B$.
- **Sus diferencias son ruido blanco.** $\nabla y_t = \delta + \varepsilon_t$.
- **Pronóstico ingenuo.** El mejor pronóstico a $h$ pasos es $y_n + h\,\delta$, con varianza del error $h\,\sigma^2$.
- **Autocorrelación muestral engañosa.** Su correlograma decae muy despacio, aunque los choques sean independientes.

:::figura[Con deriva de 0.2 pesos por día, el abanico se inclina: la media sube a 120 al día 100, pero el ancho del abanico es el mismo que sin deriva.]{componente="TimeSeriesDecomposer"}
```yaml
modo: caminata
deriva: 0.2
paso: normal
```
:::

:::figura[Correlograma de una caminata aleatoria: las autocorrelaciones empiezan cerca de 1 y bajan muy despacio aunque los choques son independientes.]{componente="TimeSeriesDecomposer"}
```yaml
modo: correlograma
serie: caminata
rezagos: 30
```
:::

:::figura[La primera diferencia de la misma caminata es ruido blanco: su correlograma queda dentro de la banda.]{componente="TimeSeriesDecomposer"}
```yaml
modo: correlograma
serie: diferencia
rezagos: 30
```
:::

## Errores comunes

- **Ver tendencias reales en una caminata.** Los tramos largos de subida son normales y no se extienden al futuro.
- **Regresar una caminata contra otra.** Dos caminatas independientes producen con frecuencia una correlación alta y significativa sin relación real: la regresión espuria.
- **Suponer que regresará a su promedio histórico.** No hay nivel de equilibrio.

:::figura[Muchas caminatas desde el mismo punto: algunas pasan largos tramos subiendo y otras bajando; esos tramos no indican una tendencia real ni un regreso al punto de partida.]{componente="TimeSeriesDecomposer"}
```yaml
modo: estacionariedad
proceso: caminata
```
:::

## Conexiones

Es la suma acumulada del [[ruido-blanco]] y el contraejemplo de la [[estacionariedad-en-series-temporales]]. Se vuelve estacionaria con la [[diferenciacion]], se detecta con la [[prueba-de-dickey-fuller-aumentada]] y su pronóstico es el método ingenuo, uno de los [[metodos-de-referencia-ingenuo-ingenuo-estacional-deriva-media|métodos de referencia]] del pronóstico.

## Formulario

:::formula[Caminata aleatoria con deriva]
$$
y_t = y_{t-1} + \delta + \varepsilon_t
$$

- $\delta$: deriva; $\varepsilon_t$: ruido blanco.
:::

:::formula[Momentos condicionales]
$$
\mathbb{E}[y_t \mid y_0] = y_0 + \delta t, \qquad \operatorname{Var}(y_t \mid y_0) = t\,\sigma^2
$$

- $y_0$: valor inicial; $t$: número de pasos; $\sigma^2$: varianza del ruido.
:::

---
id: ruido-blanco
titulo: Ruido blanco
titulo_en: White noise
alias:
  - ruido blanco gaussiano
  - innovaciones
  - white noise
modulo: 11
submodulo: '11.1'
orden: 6
nivel: basico
prerrequisitos:
  - serie-temporal
  - varianza
etiquetas:
  - series temporales
  - ruido
  - independencia
  - modelos de referencia
resumen: >
  El ruido blanco es una serie de valores con media cero, varianza constante y sin correlación entre momentos distintos.
  Es la serie más impredecible posible y el ingrediente de todos los modelos lineales.
formula: '\mathbb{E}[\varepsilon_t] = 0,\quad \operatorname{Var}(\varepsilon_t) = \sigma^2,\quad \operatorname{Cov}(\varepsilon_t, \varepsilon_s) = 0 \ (t \ne s)'
visualizacion:
  componente: TimeSeriesDecomposer
  parametros:
    modo: ruido-blanco
referencias:
  - clave: shumway-stoffer
  - clave: brockwell-davis
publicado: false
---

## Intuición

El ruido blanco es lo que queda cuando ya no hay nada que aprender. Piénsese en los errores de un buen pronóstico del clima: a veces la temperatura real queda arriba y a veces abajo, sin un sesgo, con una dispersión parecida de un día a otro, y saber el error de ayer no dice nada sobre el de hoy. Una serie así no tiene tendencia, no tiene patrón que se repita y su gráfica parece una franja horizontal de puntos que suben y bajan sin orden.

Tiene dos papeles. Es el modelo nulo: antes de buscar estructura en una serie, se pregunta si se distingue del ruido blanco. Y es la materia prima de los modelos: un AR, un MA o un ARIMA se construyen pasando ruido blanco por una receta lineal, y la prueba de que un modelo captó todo lo aprovechable es que sus residuos se parezcan al ruido blanco.

## Definición

:::definicion[Ruido blanco]
Una sucesión $\{\varepsilon_t\}$ es **ruido blanco** con varianza $\sigma^2$, y se escribe $\varepsilon_t \sim \mathrm{RB}(0, \sigma^2)$, si

$$
\mathbb{E}[\varepsilon_t] = 0, \qquad \operatorname{Var}(\varepsilon_t) = \sigma^2, \qquad \operatorname{Cov}(\varepsilon_t, \varepsilon_s) = 0 \quad (t \ne s).
$$

Si además los $\varepsilon_t$ son independientes e idénticamente distribuidos, es **ruido blanco independiente**; si su distribución es normal, **ruido blanco gaussiano**, y entonces ambas nociones coinciden.
:::

:::nota[Qué significa cada símbolo]
- $\varepsilon_t$: valor del ruido en el momento $t$.
- $\mathbb{E}[\cdot]$: esperanza; $\operatorname{Var}(\cdot)$: varianza; $\operatorname{Cov}(\cdot, \cdot)$: covarianza.
- $\sigma^2$: varianza común a todos los momentos.
- $t$, $s$: dos momentos distintos.
:::

## Cómo usar la visualización

La gráfica genera ruido blanco valor por valor; debajo se acumulan su histograma, con la curva de la distribución que lo genera, y su correlograma, que aparece a partir de 25 valores con la banda $\pm 1.96/\sqrt{n}$. El selector elige entre ruido normal y la suma de dos dados menos 7; los controles cambian la desviación estándar del ruido normal y el número de valores. Las lecturas dan la media, la desviación, la autocorrelación en el rezago 1 y cuántas barras salen de la banda.

Experimentos sugeridos: generar 200 valores y comprobar que casi todas las barras del correlograma quedan dentro de la banda; cambiar la semilla y notar que de vez en cuando una barra sale, como se espera con un 5 %; elegir los dados y ver que el histograma sigue la forma triangular de la suma.

## Ejemplo

Se lanzan dos dados y se registra $\varepsilon_t = $ suma $- 7$ en cada tiro.

1. Media: la suma de dos dados tiene media 7, así que $\mathbb{E}[\varepsilon_t] = 0$.
2. Varianza: la de cada dado es $35/12$, y la de la suma, $35/6 \approx 5.83$, la misma en cada tiro.
3. Los tiros son independientes, así que $\operatorname{Cov}(\varepsilon_t, \varepsilon_s) = 0$ para $t \ne s$.
4. La serie de tiros es ruido blanco independiente, aunque no gaussiano: sus valores son enteros entre $-5$ y $5$.

:::figura[Doscientos tiros de dos dados menos 7: valores enteros entre -5 y 5 con frecuencias triangulares, media cercana a cero, desviación cercana al valor teórico 2.42 y solo una de las 20 barras del correlograma fuera de la banda.]{componente="TimeSeriesDecomposer"}
```yaml
modo: ruido-blanco
distribucion: dados
n: 200
```
:::

## Propiedades

- **Autocorrelación nula.** Su función de autocorrelación vale 1 en el rezago 0 y 0 en todos los demás.
- **Es estacionario.** Media, varianza y covarianzas no dependen del tiempo.
- **Espectro plano.** Contiene todas las frecuencias con la misma potencia, de ahí el nombre por analogía con la luz blanca.
- **No correlación no implica independencia.** Hay sucesiones sin correlación cuyos cuadrados sí están correlacionados, como los rendimientos de un modelo GARCH.

:::figura[Ruido blanco normal con 500 valores: el histograma sigue la campana, la franja de los valores tiene el mismo ancho en todo el tiempo y las autocorrelaciones quedan cerca de cero.]{componente="TimeSeriesDecomposer"}
```yaml
modo: ruido-blanco
n: 500
desviacion: 1
```
:::

## Errores comunes

- **Tomar cualquier serie sin tendencia como ruido blanco.** Una serie puede fluctuar alrededor de una media y tener mucha autocorrelación.
- **Exigir que ninguna barra del correlograma salga de la banda.** Con 20 rezagos y una banda al 95 %, en promedio una barra sale por azar.
- **Confundir ruido blanco con ruido independiente.** La definición solo pide correlación cero.

:::figura[Una serie sin tendencia que no es ruido blanco: fluctúa alrededor de cero, pero su correlograma decae despacio y muchas barras salen de la banda.]{componente="TimeSeriesDecomposer"}
```yaml
modo: correlograma
serie: ar1
rezagos: 20
```
:::

## Conexiones

Es la [[serie-temporal]] más simple y el punto de partida de la [[caminata-aleatoria-como-serie-temporal]], que lo acumula. Su [[funcion-de-autocorrelacion]] es nula fuera del origen, lo que comprueban la [[prueba-de-ljung-box]] y el [[correlograma]]. Su [[varianza]] es constante, una forma de [[estacionariedad-en-series-temporales]].

## Formulario

:::formula[Ruido blanco]
$$
\mathbb{E}[\varepsilon_t] = 0, \quad \operatorname{Var}(\varepsilon_t) = \sigma^2, \quad \operatorname{Cov}(\varepsilon_t, \varepsilon_s) = 0 \ (t \ne s)
$$

- $\varepsilon_t$: ruido en el momento $t$; $\sigma^2$: su varianza.
- $t$, $s$: momentos distintos.
:::

:::formula[Banda de autocorrelaciones muestrales]
$$
\pm \frac{1.96}{\sqrt{n}}
$$

- $n$: longitud de la serie; 1.96 es el cuantil 0.975 de la normal estándar.
:::

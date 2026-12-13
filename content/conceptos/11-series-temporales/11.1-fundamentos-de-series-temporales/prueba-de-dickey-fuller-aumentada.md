---
id: prueba-de-dickey-fuller-aumentada
titulo: Prueba de Dickey-Fuller aumentada
titulo_en: Augmented Dickey-Fuller test
alias:
  - prueba ADF
  - prueba de raíz unitaria
  - Dickey-Fuller
modulo: 11
submodulo: '11.1'
orden: 19
nivel: intermedio
prerrequisitos:
  - caminata-aleatoria-como-serie-temporal
  - diferenciacion
etiquetas:
  - raíz unitaria
  - pruebas de hipótesis
  - estacionariedad
  - regresión
resumen: >
  La prueba ADF contrasta la hipótesis de una raíz unitaria (la serie se comporta como una caminata aleatoria) contra la
  de estacionariedad, con una regresión de la primera diferencia sobre el nivel rezagado y diferencias rezagadas.
formula: '\Delta y_t = \alpha + \beta t + \gamma\,y_{t-1} + \sum_{j=1}^{p} \delta_j\,\Delta y_{t-j} + \varepsilon_t,\quad H_0: \gamma = 0'
visualizacion:
  componente: ARMAGenerator
  parametros:
    modo: raiz-unitaria
referencias:
  - clave: hyndman-fpp
  - clave: shumway-stoffer
publicado: true
---

## Intuición

Antes de modelar una serie hay que decidir si se diferencia. La pregunta es si la serie regresa a un nivel, como un AR(1) estacionario, o si cada choque la mueve de forma permanente, como una caminata aleatoria. A simple vista es difícil: un AR(1) con coeficiente 0.95 y una caminata aleatoria se parecen mucho en cien datos.

La prueba de Dickey-Fuller reformula la pregunta como una regresión. Si $y_t = \phi\,y_{t-1} + \varepsilon_t$, restando $y_{t-1}$ de ambos lados queda $\Delta y_t = (\phi - 1)\,y_{t-1} + \varepsilon_t$. Con raíz unitaria, $\phi = 1$ y el coeficiente $\gamma = \phi - 1$ es cero: el nivel de ayer no ayuda a predecir el cambio de hoy. Si la serie regresa a su media, $\gamma$ es negativo: cuando el nivel está alto, el cambio tiende a ser hacia abajo. La versión **aumentada** agrega diferencias rezagadas para absorber la autocorrelación de corto plazo. El giro importante es que, bajo la hipótesis nula, el estadístico $t$ no sigue la distribución $t$ de Student, sino una propia, más cargada a la izquierda, con sus propios valores críticos.

## Definición

:::definicion[Prueba de Dickey-Fuller aumentada]
Se estima por mínimos cuadrados

$$
\Delta y_t = \alpha + \beta t + \gamma\,y_{t-1} + \sum_{j=1}^{p} \delta_j\,\Delta y_{t-j} + \varepsilon_t,
$$

donde los términos $\alpha$ y $\beta t$ se incluyen o no según el caso (sin términos, con constante, o con constante y tendencia). El estadístico es $\tau = \hat{\gamma}/\operatorname{ee}(\hat{\gamma})$. Se contrasta $H_0: \gamma = 0$ (raíz unitaria) contra $H_1: \gamma < 0$ (estacionariedad), y se rechaza $H_0$ si $\tau$ es menor que el valor crítico de la distribución de Dickey-Fuller, que depende del caso y del tamaño de muestra.
:::

:::nota[Qué significa cada símbolo]
- $\Delta y_t = y_t - y_{t-1}$: primera diferencia.
- $\alpha$: constante; $\beta t$: tendencia lineal determinista.
- $\gamma$: coeficiente del nivel rezagado; $\gamma = \phi - 1$ en un AR(1).
- $\delta_j$: coeficientes de las diferencias rezagadas; $p$: número de rezagos.
- $\tau$: estadístico de la prueba; $\operatorname{ee}(\hat{\gamma})$: error estándar de $\hat{\gamma}$.
:::

## Cómo usar la visualización

El control fija el coeficiente $\phi$ de un AR(1) entre 0.5 y 1 y la longitud $T$ de cada serie. Al reproducir se simulan 400 series, de 20 en 20; en cada una se calcula $\tau$ de la regresión con constante y se acumula su histograma, junto con la densidad normal estándar, el valor crítico de Dickey-Fuller al 5 % (línea continua) y el normal $-1.645$ (línea punteada). Las lecturas dan la proporción de series en que se rechaza la raíz unitaria con cada valor crítico.

Experimentos sugeridos: con $\phi = 1$, ver que el histograma queda corrido a la izquierda de la normal y que con el valor de Dickey-Fuller se rechaza cerca del 5 %; con $\phi = 0.95$ y 100 datos, notar que la prueba rechaza pocas veces: tiene baja potencia.

## Ejemplo

Se ajusta la regresión con constante a 200 datos mensuales del tipo de cambio y se obtiene $\hat{\gamma} = -0.021$ con error estándar $0.012$.

1. $\tau = -0.021/0.012 = -1.75$.
2. Valor crítico al 5 % con constante y $T = 200$: $-2.86154 - 2.8903/200 - 4.234/200^2 - 40.04/200^3 \approx -2.876$.
3. Como $-1.75 > -2.876$, no se rechaza la raíz unitaria: se diferencia la serie.
4. Con la distribución $t$ de Student se habría usado $-1.65$ y se habría rechazado por error.

:::figura[Con φ = 1 y T = 200, la distribución de τ está corrida a la izquierda de la normal: el valor de Dickey-Fuller, cerca de -2.88, rechaza alrededor del 5 % de las veces y el normal -1.645 rechaza con mucha más frecuencia.]{componente="ARMAGenerator"}
```yaml
modo: raiz-unitaria
phi: 1
n: 200
```
:::

## Propiedades

- **Distribución no estándar.** Bajo $H_0$, $\tau$ converge a una funcional del movimiento browniano; sus valores críticos asintóticos al 5 % son $-1.94$ (sin términos), $-2.86$ (constante) y $-3.41$ (constante y tendencia).
- **Elección de $p$.** Pocos rezagos dejan autocorrelación en los errores y distorsionan el tamaño; muchos reducen la potencia. Se eligen con un criterio de información.
- **Baja potencia.** Con raíces cercanas a 1 y pocas observaciones, la prueba rara vez rechaza.

:::figura[Con φ = 0.95 y T = 100, la serie es estacionaria, pero la prueba rechaza la raíz unitaria en una minoría de las simulaciones.]{componente="ARMAGenerator"}
```yaml
modo: raiz-unitaria
phi: 0.95
n: 100
```
:::

:::figura[Con φ = 0.8 y T = 100, la potencia sube: el histograma se corre a la izquierda y la prueba rechaza en la mayoría de las simulaciones.]{componente="ARMAGenerator"}
```yaml
modo: raiz-unitaria
phi: 0.8
n: 100
```
:::

## Errores comunes

- **Usar los valores críticos de la $t$ de Student.** Rechaza la raíz unitaria con demasiada frecuencia.
- **Omitir la tendencia en una serie con tendencia.** La prueba confunde la tendencia determinista con una raíz unitaria.
- **Leer "no rechazo" como "hay raíz unitaria".** Puede ser falta de potencia; por eso se combina con la [[prueba-kpss]].

## Conexiones

Pone a prueba la [[estacionariedad-en-series-temporales]] contra la [[caminata-aleatoria-como-serie-temporal]] y decide cuántas veces aplicar la [[diferenciacion]]. Se complementa con la [[prueba-kpss]], de hipótesis invertidas, y con la [[prueba-de-phillips-perron]], que corrige la autocorrelación de otra forma.

## Formulario

:::formula[Regresión de la prueba]
$$
\Delta y_t = \alpha + \beta t + \gamma\,y_{t-1} + \sum_{j=1}^{p} \delta_j\,\Delta y_{t-j} + \varepsilon_t
$$

- $\gamma$: coeficiente probado; $\delta_j$: coeficientes de las diferencias rezagadas; $\alpha$, $\beta$: términos deterministas opcionales.
:::

:::formula[Estadístico tau]
$$
\tau = \frac{\hat{\gamma}}{\operatorname{ee}(\hat{\gamma})}
$$

- $\hat{\gamma}$: estimación de mínimos cuadrados; $\operatorname{ee}$: su error estándar.
:::

:::formula[Valor crítico de MacKinnon]
$$
c(T) = b_0 + \frac{b_1}{T} + \frac{b_2}{T^2} + \frac{b_3}{T^3}
$$

- $T$: número de observaciones de la regresión; $b_0, \dots, b_3$: coeficientes tabulados para cada caso y nivel; con constante al 5 %, $b_0 = -2.86154$, $b_1 = -2.8903$, $b_2 = -4.234$, $b_3 = -40.04$.
:::

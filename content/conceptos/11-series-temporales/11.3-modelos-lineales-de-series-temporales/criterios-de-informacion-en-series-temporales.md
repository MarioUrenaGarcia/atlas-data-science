---
id: criterios-de-informacion-en-series-temporales
titulo: Criterios de información en series temporales
titulo_en: Information criteria for time series
alias:
  - AIC
  - AICc
  - BIC
  - criterio de Akaike
  - criterio bayesiano de Schwarz
modulo: 11
submodulo: '11.3'
orden: 11
nivel: intermedio
prerrequisitos:
  - estimacion-de-modelos-arima
etiquetas:
  - selección de modelos
  - verosimilitud
  - parsimonia
  - ARIMA
resumen: >
  Los criterios de información comparan modelos ajustados a los mismos datos sumando a menos dos veces la logverosimilitud
  una penalización por número de parámetros. AIC y AICc favorecen el pronóstico; BIC favorece modelos más pequeños.
formula: '\mathrm{AIC} = -2\ell + 2k,\quad \mathrm{AICc} = \mathrm{AIC} + \frac{2k(k + 1)}{n - k - 1},\quad \mathrm{BIC} = -2\ell + k\log n'
visualizacion:
  componente: ARMAGenerator
  parametros:
    modo: criterios
    modelo: 1
    n: 200
referencias:
  - clave: hyndman-fpp
  - clave: brockwell-davis
publicado: true
---

## Intuición

Un modelo con más parámetros siempre se ajusta mejor a los datos con que se estimó: un ARMA(5,5) tendrá residuos más pequeños que un AR(1) aunque la serie sea un AR(1). Pero esos parámetros extra se ajustan al ruido y empeoran los pronósticos. Los **criterios de información** ponen un precio a cada parámetro: miden el ajuste con la logverosimilitud y le suman una penalización que crece con el número de parámetros. Gana el modelo con el valor más bajo.

AIC cobra 2 por parámetro y busca el modelo que mejor pronosticaría datos nuevos. AICc agrega una corrección importante cuando hay pocos datos. BIC cobra $\log n$ por parámetro, más que AIC en cuanto hay más de 7 datos, y tiende a elegir modelos más pequeños; si el modelo verdadero está entre los candidatos, BIC lo encuentra con probabilidad que tiende a 1. En pronóstico de series se suele preferir AICc.

## Definición

:::definicion[Criterios de información]
Con logverosimilitud maximizada $\ell$, $k$ parámetros estimados (incluida la varianza) y $n$ observaciones:

$$
\mathrm{AIC} = -2\ell + 2k, \qquad \mathrm{AICc} = \mathrm{AIC} + \frac{2k(k + 1)}{n - k - 1}, \qquad \mathrm{BIC} = -2\ell + k\log n.
$$

Solo se comparan modelos ajustados a exactamente los mismos datos; en ARIMA, con el mismo orden de diferenciación.
:::

:::nota[Qué significa cada símbolo]
- $\ell$: logverosimilitud maximizada del modelo.
- $k$: número de parámetros estimados; en un ARMA(p, q) con constante, $k = p + q + 2$.
- $n$: número de observaciones usadas en la verosimilitud.
- $\log$: logaritmo natural.
:::

## Cómo usar la visualización

Se simula una serie del modelo elegido en el selector y se ajustan todos los ARMA$(p, q)$ con $p, q \le 3$. Al reproducir, la tabla se llena celda por celda con el criterio elegido, AIC, AICc o BIC, y el encabezado muestra la log-verosimilitud $\ell$, el número de parámetros $k$ y el valor del criterio del modelo en turno. Todos se calculan sobre la misma muestra de residuos, para que sean comparables. Al terminar se resalta el menor valor.

Experimentos sugeridos: con $n = 50$, comparar qué modelo eligen AIC y BIC; aumentar $n$ a 1000 y ver que BIC elige el modelo verdadero con más frecuencia al cambiar la semilla; buscar celdas con diferencias menores que 2 respecto del mínimo.

## Ejemplo

Con 100 datos de un AR(1), los criterios se calculan sobre los mismos 97 residuos. El AR(1) tiene $\ell = -149.16$ ($k = 3$) y el ARMA(2,1) tiene $\ell = -149.05$ ($k = 5$).

1. AIC: $298.32 + 6 = 304.3$ y $298.10 + 10 = 308.1$. Gana el AR(1).
2. AICc: $304.3 + \frac{24}{93} = 304.6$ y $308.1 + \frac{60}{91} = 308.8$.
3. BIC: $298.32 + 3\log 97 = 312.0$ y $298.10 + 5\log 97 = 321.0$. El AR(1) gana con más margen.

:::figura[La serie del ejemplo, de un AR(1) con 100 datos: el AR(1) tiene el menor AICc de la tabla, 304.6, frente a 308.8 del ARMA(2,1).]{componente="ARMAGenerator"}
```yaml
modo: criterios
modelo: 0
n: 100
semilla: 1
```
:::

## Propiedades

- **Diferencias, no valores.** Solo importa la diferencia entre modelos; diferencias menores que 2 se consideran poco relevantes.
- **AIC tiende a sobreajustar** en muestras pequeñas; AICc lo corrige.
- **BIC es consistente**: elige el modelo verdadero con probabilidad que tiende a 1 si está entre los candidatos.

:::figura[Con 50 datos de un AR(2), AICc elige un AR(3), con un parámetro de más.]{componente="ARMAGenerator"}
```yaml
modo: criterios
modelo: 1
n: 50
semilla: 2
```
:::

:::figura[Con 1000 datos del mismo AR(2), BIC elige el modelo verdadero, mientras AIC prefiere un ARMA(1,2).]{componente="ARMAGenerator"}
```yaml
modo: criterios
modelo: 1
n: 1000
criterio: bic
semilla: 1
```
:::

## Errores comunes

- **Comparar modelos con distinto $d$.** La diferenciación cambia los datos sobre los que se calcula la verosimilitud.
- **Comparar series transformadas y sin transformar.** Las verosimilitudes están en escalas distintas.
- **Elegir solo por AIC sin revisar residuos.** Un modelo puede ganar y aún dejar estructura.

## Conexiones

Usan la verosimilitud de la [[estimacion-de-modelos-arima]] para elegir entre variantes del [[modelo-arma]], se aplican en la [[seleccion-automatica-de-arima]] y también comparan [[modelos-ets-error-tendencia-estacionalidad]].

## Formulario

:::formula[Criterio de Akaike]
$$
\mathrm{AIC} = -2\ell + 2k
$$

- $\ell$: logverosimilitud; $k$: parámetros.
:::

:::formula[AIC corregido]
$$
\mathrm{AICc} = \mathrm{AIC} + \frac{2k(k + 1)}{n - k - 1}
$$

- $n$: observaciones.
:::

:::formula[Criterio bayesiano]
$$
\mathrm{BIC} = -2\ell + k\log n
$$

- $\log n$: penalización por parámetro.
:::

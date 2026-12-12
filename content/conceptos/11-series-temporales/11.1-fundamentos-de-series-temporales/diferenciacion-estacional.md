---
id: diferenciacion-estacional
titulo: Diferenciación estacional
titulo_en: Seasonal differencing
alias:
  - diferencia estacional
  - diferencias de periodo m
modulo: 11
submodulo: '11.1'
orden: 10
nivel: intermedio
prerrequisitos:
  - diferenciacion
  - componentes-de-una-serie
etiquetas:
  - estacionalidad
  - transformaciones
  - estacionariedad
  - SARIMA
resumen: >
  La diferencia estacional compara cada valor con el de la misma estación del ciclo anterior, y_t - y_{t-m}. Elimina un
  patrón estacional estable y, combinada con la diferencia ordinaria, deja muchas series listas para un modelo SARIMA.
formula: '\nabla_m y_t = y_t - y_{t-m} = (1 - B^m)\,y_t'
visualizacion:
  componente: TimeSeriesDecomposer
  parametros:
    modo: diferenciacion-estacional
referencias:
  - clave: hyndman-fpp
  - clave: shumway-stoffer
publicado: false
---

## Intuición

Las ventas de pan de muerto se disparan cada octubre y noviembre. Comparar noviembre con octubre dice poco, porque ambos meses son de temporada; compararlo con el noviembre del año pasado responde lo que interesa: si las ventas crecieron. Eso es la **diferencia estacional**: restar a cada valor el de la misma estación un ciclo antes.

Así como la primera diferencia elimina un nivel que se acumula, la diferencia estacional elimina un patrón que se repite. Si cada noviembre está 500 piezas arriba del promedio, al restar noviembre menos noviembre ese 500 se cancela. Lo que queda es el cambio interanual, que suele fluctuar alrededor de un valor estable. Si además hay tendencia, a veces hace falta una diferencia ordinaria adicional.

## Definición

:::definicion[Diferencia estacional]
Con periodo estacional $m$, la **diferencia estacional** es

$$
\nabla_m y_t = y_t - y_{t-m} = (1 - B^m)\,y_t,
$$

y la de orden $D$ es $(1 - B^m)^D y_t$. Combinada con $d$ diferencias ordinarias, la serie transformada es $(1 - B)^d (1 - B^m)^D y_t$.
:::

:::nota[Qué significa cada símbolo]
- $y_t$: serie; $m$: periodo estacional (12 en datos mensuales, 4 en trimestrales, 7 en diarios con patrón semanal).
- $B$: operador de rezago; $B^m y_t = y_{t-m}$.
- $D$: número de diferencias estacionales; $d$: número de diferencias ordinarias.
:::

## Cómo usar la visualización

Se muestran diez años de ventas mensuales con tendencia y un patrón estacional que cambia poco a poco de un año a otro, con su correlograma; al reproducir aparece debajo la diferencia estacional de rezago 12 y, si se activa el interruptor, también la diferencia ordinaria de esa diferencia, cada una con su correlograma. Las lecturas dan la desviación estándar de cada versión y su autocorrelación en el rezago 12.

Experimentos sugeridos: observar el pico del correlograma original en el rezago 12 y ver que desaparece en la diferencia estacional; activar la diferencia ordinaria y comparar su autocorrelación en el rezago 1 con la de la diferencia estacional sola.

## Ejemplo

Ventas trimestrales: $(20, 40, 60, 30, 24, 44, 64, 34)$, con $m = 4$.

1. Diferencias estacionales: $24 - 20 = 4$, $44 - 40 = 4$, $64 - 60 = 4$, $34 - 30 = 4$.
2. El patrón trimestral desaparece y queda un crecimiento interanual constante de 4 mil litros.
3. Una diferencia ordinaria adicional daría $0, 0, 0$: la serie no necesitaba más.

:::figura[Las ventas trimestrales y su diferencia estacional de rezago 4: el patrón desaparece y queda un crecimiento interanual de 4 en los cuatro trimestres.]{componente="TimeSeriesDecomposer"}
```yaml
modo: diferenciacion-estacional
datos: [20, 40, 60, 30, 24, 44, 64, 34]
periodo: 4
```
:::

:::figura[Con la diferencia ordinaria adicional, las ventas trimestrales quedan en 0, 0 y 0: una diferencia de más que no aporta nada.]{componente="TimeSeriesDecomposer"}
```yaml
modo: diferenciacion-estacional
datos: [20, 40, 60, 30, 24, 44, 64, 34]
periodo: 4
ordinaria: true
```
:::

## Propiedades

- **Elimina estacionalidad estable.** Un patrón $S_t$ con $S_{t+m} = S_t$ se cancela.
- **Pierde un ciclo completo.** Las primeras $m$ observaciones no tienen diferencia.
- **El orden no importa.** $(1 - B)(1 - B^m) = (1 - B^m)(1 - B)$.
- **Suma de diferencias ordinarias.** $\nabla_m y_t = \nabla y_t + \nabla y_{t-1} + \cdots + \nabla y_{t-m+1}$.

:::figura[La diferencia estacional de las ventas mensuales elimina el patrón de doce meses y pierde el primer año completo: empieza en el mes 13.]{componente="TimeSeriesDecomposer"}
```yaml
modo: diferenciacion-estacional
```
:::

## Errores comunes

- **Aplicar la estacional cuando la estacionalidad es determinista y estable.** Puede bastar con variables indicadoras por estación.

:::figura[Una serie con patrón estacional fijo más ruido: la diferencia estacional elimina el patrón, pero deja una autocorrelación cercana a -0.5 en el rezago 12, la huella de haber diferenciado algo que era determinista.]{componente="TimeSeriesDecomposer"}
```yaml
modo: diferenciacion-estacional
fija: true
```
:::
- **Diferenciar estacionalmente dos veces.** Casi nunca hace falta $D > 1$.

:::figura[Las ventas mensuales con la diferencia estacional y además la ordinaria: la segunda diferencia gana una autocorrelación negativa en el rezago 1, señal de que se diferenció de más.]{componente="TimeSeriesDecomposer"}
```yaml
modo: diferenciacion-estacional
ordinaria: true
```
:::
- **Usar un periodo equivocado.** Con datos diarios puede haber periodos de 7 y de 365 a la vez.

## Conexiones

Extiende la [[diferenciacion]] al patrón de los [[componentes-de-una-serie]] y es la $D$ del modelo SARIMA. Se juzga con el [[correlograma]] en los rezagos estacionales y con las [[frecuencia-periodo-y-graficas-estacionales|gráficas estacionales]].

## Formulario

:::formula[Diferencia estacional]
$$
\nabla_m y_t = y_t - y_{t-m} = (1 - B^m)\,y_t
$$

- $m$: periodo estacional; $B$: operador de rezago.
:::

:::formula[Diferencias combinadas]
$$
w_t = (1 - B)^d (1 - B^m)^D y_t
$$

- $d$: diferencias ordinarias; $D$: diferencias estacionales; $w_t$: serie transformada.
:::

---
id: metodos-de-referencia-ingenuo-ingenuo-estacional-deriva-media
titulo: Métodos de referencia (ingenuo, ingenuo estacional, deriva, media)
titulo_en: Benchmark forecasting methods
alias:
  - pronóstico ingenuo
  - naive
  - seasonal naive
  - método de la deriva
modulo: 11
submodulo: '11.8'
orden: 2
nivel: intermedio
prerrequisitos:
  - horizonte-de-pronostico
etiquetas:
  - pronóstico
  - referencias
  - evaluación
  - métodos simples
resumen: >
  Los métodos de referencia pronostican con reglas simples: la media histórica, el último valor, el valor de la misma
  estación anterior o una recta entre el primer y el último dato. Todo modelo debe superarlos para justificar su complejidad.
formula: '\hat{y}_{T+h \mid T} = y_T,\quad \hat{y}_{T+h \mid T} = y_{T+h-m(k+1)},\quad \hat{y}_{T+h \mid T} = y_T + h\,\frac{y_T - y_1}{T - 1}'
visualizacion:
  componente: ForecastViz
  parametros:
    modo: referencias
referencias:
  - clave: hyndman-fpp
publicado: true
---

## Intuición

Antes de presumir un modelo sofisticado hay que preguntar cuánto mejor es que una regla obvia. Para el precio de una acción, "mañana valdrá lo mismo que hoy" es sorprendentemente difícil de vencer. Para la venta mensual de juguetes, "este diciembre se venderá lo mismo que el diciembre pasado" captura casi toda la estacionalidad. Estas reglas son los **métodos de referencia**: no requieren estimar nada, se calculan en segundos y marcan la vara mínima.

Si un modelo complejo no supera al método de referencia adecuado en datos que no vio, no vale la pena usarlo. Los cuatro métodos clásicos cubren las situaciones típicas: la media para series sin estructura, el ingenuo para series que vagan, el ingenuo estacional para series con un patrón que se repite y la deriva para series con tendencia.

## Definición

:::definicion[Métodos de referencia]
Con datos $y_1, \dots, y_T$ y horizonte $h$:
- **Media:** $\hat{y}_{T+h \mid T} = \bar{y}$.
- **Ingenuo:** $\hat{y}_{T+h \mid T} = y_T$.
- **Ingenuo estacional:** $\hat{y}_{T+h \mid T} = y_{T+h-m(k+1)}$, con $m$ el periodo estacional y $k = \lfloor (h - 1)/m \rfloor$.
- **Deriva:** $\hat{y}_{T+h \mid T} = y_T + h\,\dfrac{y_T - y_1}{T - 1}$.
:::

:::nota[Qué significa cada símbolo]
- $\bar{y}$: media de los datos; $y_T$: último dato; $y_1$: primer dato.
- $m$: periodo estacional; $k$: número de años completos dentro del horizonte.
- $(y_T - y_1)/(T - 1)$: cambio promedio por periodo.
:::

## Cómo usar la visualización

Se muestra una serie trimestral con los últimos ocho trimestres reservados para prueba. Al reproducir, aparecen uno por paso los pronósticos de los cuatro métodos de referencia: ingenuo, ingenuo estacional, deriva y media; las lecturas dan el error absoluto medio de cada uno en la prueba. Un selector cambia a una serie solo estacional o a una caminata aleatoria.

Experimentos sugeridos: en la serie con tendencia y estacionalidad, ver qué método gana; en la caminata aleatoria, ver que el ingenuo es difícil de superar; en la serie estacional, comparar el ingenuo estacional con la media.

## Ejemplo

Ventas trimestrales: $y_1 = 80$ y los últimos cuatro trimestres $(100, 120, 90, 140)$, con $T = 20$.

1. Ingenuo: todos los trimestres futuros, 140.
2. Ingenuo estacional ($m = 4$): $(100, 120, 90, 140)$ para los siguientes cuatro.
3. Deriva: pendiente $(140 - 80)/19 = 3.16$; a un trimestre, 143.2; a cuatro, 152.6.

:::figura[Las ventas del ejemplo, de 80 en el primer trimestre a 140 en el vigésimo: ingenuo 140, ingenuo estacional 100, 120, 90 y 140, y deriva con pendiente 3.16, 143.2 a un trimestre y 152.6 a cuatro.]{componente="ForecastViz"}
```yaml
modo: referencias
datos: [80, 95, 85, 110, 88, 100, 92, 118, 90, 105, 96, 125, 95, 112, 94, 130, 100, 120, 90, 140]
```
:::

## Propiedades

- **Ingenuo** es el pronóstico óptimo para una caminata aleatoria.
- **Deriva** equivale a trazar la recta del primer al último dato.
- **Base de la métrica MASE**, que escala los errores con los del ingenuo.

:::figura[En una caminata aleatoria la mejor predicción es el último valor: el ingenuo compite con todos los demás métodos.]{componente="ForecastViz"}
```yaml
modo: referencias
serie: caminata
```
:::

## Errores comunes

- **Comparar contra la media cuando la serie es estacional.** La referencia adecuada es el ingenuo estacional.
- **No incluir referencias en la evaluación.** Un error pequeño no dice nada sin comparación.
- **Extrapolar la deriva muy lejos** con pocos datos o cambios de tendencia.

## Conexiones

Fijan la vara de cualquier pronóstico en el [[horizonte-de-pronostico]]; el ingenuo es el pronóstico de la [[caminata-aleatoria-como-serie-temporal]] y escala el MASE en las [[metricas-de-pronostico-mae-rmse-mape-smape-mase]].

## Formulario

:::formula[Ingenuo]
$$
\hat{y}_{T+h \mid T} = y_T
$$

- $y_T$: último dato.
:::

:::formula[Ingenuo estacional]
$$
\hat{y}_{T+h \mid T} = y_{T+h-m(k+1)}, \qquad k = \lfloor (h - 1)/m \rfloor
$$

- $m$: periodo estacional.
:::

:::formula[Deriva]
$$
\hat{y}_{T+h \mid T} = y_T + h\,\frac{y_T - y_1}{T - 1}
$$

- $y_1$: primer dato; $T$: número de datos.
:::

:::formula[Media]
$$
\hat{y}_{T+h \mid T} = \bar{y}
$$

- $\bar{y}$: media histórica.
:::

---
id: demanda-intermitente-y-metodo-de-croston
titulo: Demanda intermitente y método de Croston
titulo_en: Intermittent demand and Croston's method
alias:
  - método de Croston
  - demanda esporádica
  - SBA
modulo: 11
submodulo: '11.8'
orden: 11
nivel: avanzado
prerrequisitos:
  - suavizamiento-exponencial-simple
etiquetas:
  - inventarios
  - demanda
  - ceros
  - pronóstico
resumen: >
  Una demanda intermitente tiene muchos periodos con cero ventas. El método de Croston suaviza por separado el tamaño de
  las demandas no nulas y el intervalo entre ellas, y pronostica su cociente como tasa de demanda por periodo.
formula: '\hat{y}_{t+1} = \frac{\hat{z}_t}{\hat{p}_t}'
visualizacion:
  componente: ForecastViz
  parametros:
    modo: croston
referencias:
  - clave: hyndman-fpp
publicado: true
---

## Intuición

Una refaccionaria vende una bomba de agua para cierto modelo de camión: la mayoría de las semanas no vende ninguna, y de vez en cuando vende dos o tres. Un suavizamiento exponencial aplicado a esa serie se desploma hacia cero después de cada racha sin ventas y salta después de cada venta, sin capturar lo esencial: con qué frecuencia llegan pedidos y de qué tamaño son.

El **método de Croston** separa esas dos preguntas. Cada vez que hay una venta, actualiza con suavizamiento exponencial dos cantidades: el tamaño típico de una venta y el número típico de periodos entre ventas. El pronóstico es el cociente, la demanda promedio por periodo. En los periodos sin ventas no se actualiza nada, así que el pronóstico no se desploma. Una corrección posterior, la de Syntetos y Boylan, reduce un sesgo positivo del método original.

## Definición

:::definicion[Método de Croston]
Cuando $y_t > 0$, con $q$ los periodos transcurridos desde la última demanda no nula:

$$
\hat{z}_t = \hat{z}_{t-1} + \alpha(y_t - \hat{z}_{t-1}), \qquad \hat{p}_t = \hat{p}_{t-1} + \alpha(q - \hat{p}_{t-1});
$$

cuando $y_t = 0$, $\hat{z}_t = \hat{z}_{t-1}$ y $\hat{p}_t = \hat{p}_{t-1}$. El pronóstico, igual para todos los horizontes, es

$$
\hat{y}_{t+h \mid t} = \frac{\hat{z}_t}{\hat{p}_t}.
$$

La corrección SBA multiplica por $(1 - \alpha/2)$.
:::

:::nota[Qué significa cada símbolo]
- $y_t$: demanda del periodo $t$.
- $\hat{z}_t$: tamaño suavizado de las demandas no nulas.
- $\hat{p}_t$: intervalo suavizado entre demandas; $q$: intervalo más reciente.
- $\alpha$: constante de suavizamiento.
:::

## Cómo usar la visualización

Una serie semanal con muchos ceros se muestra en barras junto con dos pronósticos: el suavizamiento exponencial simple, que baja en cada semana sin venta, y el de Croston, que solo cambia cuando hay venta. Debajo, la evolución del tamaño estimado $\hat{z}$ y del intervalo estimado $\hat{p}$. Los controles fijan la probabilidad de demanda por semana y $\alpha$; un interruptor activa la corrección SBA.

Experimentos sugeridos: hacer la demanda muy esporádica y ver cómo el suavizamiento simple oscila mientras Croston se mantiene estable; activar SBA y comparar el pronóstico.

## Ejemplo

$\alpha = 0.2$, con $\hat{z} = 2.0$ y $\hat{p} = 4.0$ (pronóstico 0.5 por semana). Llega una venta de 3 unidades 6 semanas después de la venta anterior ($q = 6$).

1. $\hat{z} = 2.0 + 0.2(3 - 2.0) = 2.2$.
2. $\hat{p} = 4.0 + 0.2(6 - 4.0) = 4.4$.
3. Pronóstico: $2.2/4.4 = 0.5$ unidades por semana; con SBA, $0.5 \times 0.9 = 0.45$.

:::figura[La actualización del ejemplo: desde ẑ = 2 y p̂ = 4, una venta de 3 unidades tras 6 semanas lleva a ẑ = 2.2, p̂ = 4.4 y un pronóstico de 0.5 por semana.]{componente="ForecastViz"}
```yaml
modo: croston
datos: [0, 0, 0, 0, 0, 3]
inicial: [2, 4]
alpha: 0.2
```
:::

:::figura[La misma actualización con la corrección SBA: 0.5 × 0.9 = 0.45 por semana.]{componente="ForecastViz"}
```yaml
modo: croston
datos: [0, 0, 0, 0, 0, 3]
inicial: [2, 4]
alpha: 0.2
sba: true
```
:::

## Propiedades

- **No reacciona a los ceros**, solo a las demandas.
- **Sesgo positivo** del cociente; SBA lo corrige aproximadamente.
- **Pronóstico plano**: una tasa, no el momento de la próxima venta.

## Errores comunes

- **Evaluarlo con MAPE.** Los ceros lo vuelven indefinido.
- **Interpretar el pronóstico como venta esperada en una semana concreta** sin considerar su distribución.
- **Usarlo cuando la demanda no es intermitente.** Pierde frente a métodos usuales.

## Conexiones

Aplica dos veces el [[suavizamiento-exponencial-simple]]; se evalúa con el MASE de las [[metricas-de-pronostico-mae-rmse-mape-smape-mase]] y alimenta decisiones de inventario con el [[pronostico-puntual-y-pronostico-probabilistico]].

## Formulario

:::formula[Actualización del tamaño]
$$
\hat{z}_t = \hat{z}_{t-1} + \alpha(y_t - \hat{z}_{t-1})
$$

- Solo cuando $y_t > 0$.
:::

:::formula[Actualización del intervalo]
$$
\hat{p}_t = \hat{p}_{t-1} + \alpha(q - \hat{p}_{t-1})
$$

- $q$: periodos desde la última demanda.
:::

:::formula[Pronóstico de Croston y corrección SBA]
$$
\hat{y} = \frac{\hat{z}_t}{\hat{p}_t}, \qquad \hat{y}_{\text{SBA}} = \left(1 - \frac{\alpha}{2}\right)\frac{\hat{z}_t}{\hat{p}_t}
$$

- $\alpha$: constante de suavizamiento.
:::

---
id: metricas-de-pronostico-mae-rmse-mape-smape-mase
titulo: Métricas de pronóstico (MAE, RMSE, MAPE, sMAPE, MASE)
titulo_en: Forecast accuracy metrics
alias:
  - MAE
  - RMSE
  - MAPE
  - sMAPE
  - MASE
  - error absoluto escalado
modulo: 11
submodulo: '11.8'
orden: 5
nivel: intermedio
prerrequisitos:
  - metodos-de-referencia-ingenuo-ingenuo-estacional-deriva-media
etiquetas:
  - evaluación
  - métricas
  - errores
  - pronóstico
resumen: >
  Las métricas de pronóstico resumen los errores en datos de prueba. MAE y RMSE están en las unidades de la serie, MAPE y
  sMAPE son porcentuales y MASE escala el error con el del método ingenuo para comparar series distintas.
formula: '\mathrm{MASE} = \frac{\frac{1}{h}\sum_{j=1}^{h}|e_{T+j}|}{\frac{1}{T - m}\sum_{t=m+1}^{T}|y_t - y_{t-m}|}'
visualizacion:
  componente: ForecastViz
  parametros:
    modo: metricas
referencias:
  - clave: hyndman-fpp
publicado: true
---

## Intuición

Para comparar pronósticos hay que resumir sus errores en un número, y cada forma de resumir premia cosas distintas. El **error absoluto medio** (MAE) promedia las desviaciones y es fácil de interpretar: "nos equivocamos por 12 unidades en promedio". La **raíz del error cuadrático medio** (RMSE) castiga más los errores grandes, porque los eleva al cuadrado. Ambas están en las unidades de la serie, así que no sirven para comparar el pronóstico de ventas de tornillos con el de automóviles.

Las métricas porcentuales, como el **MAPE**, resuelven eso dividiendo cada error entre el valor real, pero explotan cuando el valor real es cercano a cero y penalizan de forma desigual los excesos y los faltantes. El **MASE** divide el error entre el error típico del método ingenuo en los datos de entrenamiento: un MASE menor que 1 significa que el pronóstico es mejor que repetir el último valor, en cualquier serie.

## Definición

:::definicion[Métricas]
Con errores $e_{T+j} = y_{T+j} - \hat{y}_{T+j \mid T}$, $j = 1, \dots, h$:

$$
\mathrm{MAE} = \frac{1}{h}\sum_j |e_{T+j}|, \qquad \mathrm{RMSE} = \sqrt{\frac{1}{h}\sum_j e_{T+j}^2},
$$
$$
\mathrm{MAPE} = \frac{100}{h}\sum_j \left|\frac{e_{T+j}}{y_{T+j}}\right|, \qquad \mathrm{sMAPE} = \frac{100}{h}\sum_j \frac{2|e_{T+j}|}{|y_{T+j}| + |\hat{y}_{T+j \mid T}|},
$$
$$
\mathrm{MASE} = \frac{\mathrm{MAE}}{\frac{1}{T - m}\sum_{t=m+1}^{T}|y_t - y_{t-m}|},
$$

con $m = 1$ para series no estacionales y $m$ el periodo para estacionales.
:::

:::nota[Qué significa cada símbolo]
- $e_{T+j}$: error en el horizonte $j$; $h$: número de pronósticos evaluados.
- $y_{T+j}$: valor real; $\hat{y}_{T+j \mid T}$: pronóstico.
- $T$: tamaño del entrenamiento; $m$: periodo del ingenuo de escala.
:::

## Cómo usar la visualización

Se comparan dos pronósticos de los mismos 12 periodos de prueba: A, ruidoso y sin sesgo, y B, con un sesgo constante. Al reproducir, el encabezado calcula una métrica por paso y las lecturas acumulan MAE, RMSE, MAPE, sMAPE y MASE para ambos. Un control convierte un valor real en atípico y un interruptor acerca otro a cero.

Experimentos sugeridos: crear un atípico grande y ver cómo el RMSE cambia mucho más que el MAE; acercar un valor real a cero y ver cómo se dispara el MAPE; comparar qué pronóstico gana con cada métrica.

## Ejemplo

Valores reales $(100, 80, 120)$, pronóstico $(110, 70, 120)$; en entrenamiento, el error medio del ingenuo es 15.

1. Errores: $(-10, 10, 0)$.
2. MAE $= 20/3 = 6.67$; RMSE $= \sqrt{200/3} = 8.16$.
3. MAPE $= \frac{100}{3}(0.10 + 0.125 + 0) = 7.5\,\%$.
4. MASE $= 6.67/15 = 0.44$: mejor que el ingenuo.

:::figura[Los valores del ejemplo, reales 100, 80 y 120 y pronóstico 110, 70 y 120: MAE 6.67, RMSE 8.16, MAPE 7.5 % y MASE 0.44.]{componente="ForecastViz"}
```yaml
modo: metricas
reales: [100, 80, 120]
pronostico: [110, 70, 120]
escala: 15
```
:::

## Propiedades

- **RMSE ≥ MAE**, con igualdad solo si todos los errores tienen la misma magnitud.
- **MAE se minimiza con la mediana** y RMSE con la media.
- **MASE** es comparable entre series y está definido aunque haya ceros.

## Errores comunes

- **Usar MAPE con valores cercanos a cero.**
- **Comparar RMSE entre series de escalas distintas.**
- **Evaluar con los datos de entrenamiento.** Las métricas deben calcularse fuera de la muestra.

:::figura[Con un valor atípico de 60 en la prueba el RMSE crece mucho más que el MAE, porque eleva el error al cuadrado.]{componente="ForecastViz"}
```yaml
modo: metricas
atipico: 60
```
:::

## Conexiones

Usan los [[metodos-de-referencia-ingenuo-ingenuo-estacional-deriva-media]] como escala, se calculan en la [[validacion-cruzada-temporal-con-origen-deslizante]] y se complementan con la [[perdida-pinball-y-crps]] para pronósticos probabilísticos.

## Formulario

:::formula[MAE]
$$
\mathrm{MAE} = \frac{1}{h}\sum_j |e_{T+j}|
$$

- $e_{T+j}$: errores.
:::

:::formula[RMSE]
$$
\mathrm{RMSE} = \sqrt{\frac{1}{h}\sum_j e_{T+j}^2}
$$

- Castiga más los errores grandes.
:::

:::formula[MAPE]
$$
\mathrm{MAPE} = \frac{100}{h}\sum_j \left|\frac{e_{T+j}}{y_{T+j}}\right|
$$

- No definido si algún $y_{T+j} = 0$.
:::

:::formula[sMAPE]
$$
\mathrm{sMAPE} = \frac{100}{h}\sum_j \frac{2|e_{T+j}|}{|y_{T+j}| + |\hat{y}_{T+j \mid T}|}
$$

- Versión simétrica del MAPE.
:::

:::formula[MASE]
$$
\mathrm{MASE} = \frac{\mathrm{MAE}}{\frac{1}{T - m}\sum_{t=m+1}^{T}|y_t - y_{t-m}|}
$$

- $m$: periodo del ingenuo de referencia.
:::

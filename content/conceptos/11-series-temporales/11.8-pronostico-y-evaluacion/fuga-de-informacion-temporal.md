---
id: fuga-de-informacion-temporal
titulo: Fuga de información temporal
titulo_en: Temporal data leakage
alias:
  - look-ahead bias
  - sesgo de anticipación
  - fuga del futuro
modulo: 11
submodulo: '11.8'
orden: 9
nivel: intermedio
prerrequisitos:
  - validacion-cruzada-temporal-con-origen-deslizante
  - fuga-de-datos
etiquetas:
  - evaluación
  - errores metodológicos
  - pronóstico
  - validación
resumen: >
  La fuga de información temporal ocurre cuando un pronóstico usa, directa o indirectamente, datos posteriores al momento en
  que se habría hecho. Produce evaluaciones optimistas que no se repiten en producción.
formula: '\hat{y}_{t+h} = g(\mathcal{F}_t),\qquad \mathcal{F}_t = \sigma(y_1, \dots, y_t, x_1, \dots, x_t)'
visualizacion:
  componente: ForecastViz
  parametros:
    modo: fuga-temporal
referencias:
  - clave: hyndman-fpp
publicado: true
---

## Intuición

Un analista estandariza una serie de ventas restando la media y dividiendo entre la desviación estándar de los cinco años de datos, y luego evalúa pronósticos para el último año. Sin darse cuenta, la media que usó ya contenía información del año que pronostica: si ese año las ventas subieron, la media lo refleja. El modelo "sabe" algo del futuro. Eso es **fuga de información temporal**, y es una de las causas más comunes de modelos que lucen excelentes en la evaluación y fracasan al usarse.

La fuga puede ser sutil. Promedios móviles centrados, que usan datos posteriores; valores imputados con interpolación entre el pasado y el futuro; variables que se publican con retraso, como el producto trimestral que se conoce semanas después; datos revisados que en su momento valían otra cosa. La regla es una sola: cada pronóstico debe poder calcularse con lo que se sabía en el instante en que se habría hecho.

## Definición

:::definicion[Fuga de información temporal]
Un pronóstico hecho en $t$ debe ser función solo de la información disponible en $t$:

$$
\hat{y}_{t+h} = g(\mathcal{F}_t), \qquad \mathcal{F}_t = \sigma(y_1, \dots, y_t, x_1, \dots, x_t).
$$

Hay fuga si algún componente del procedimiento (preprocesamiento, imputación, selección de variables, ajuste de hiperparámetros o regresores) depende de $y_s$ o $x_s$ con $s > t$, o de valores revisados después de $t$.
:::

:::nota[Qué significa cada símbolo]
- $\hat{y}_{t+h}$: pronóstico hecho en $t$ para $t + h$.
- $g$: procedimiento completo de pronóstico.
- $\mathcal{F}_t$: información disponible en $t$; $\sigma(\cdot)$: lo que se puede calcular con esas variables.
- $x_t$: regresores conocidos en $t$.
:::

## Cómo usar la visualización

Se ajusta una regresión a un paso sobre el valor anterior de una serie, con entrenamiento hasta $t = 120$, validación hasta 160 y un periodo nuevo hasta 200. Un interruptor agrega como regresor el promedio móvil centrado de cinco periodos, que en validación se calcula con los datos completos y contiene $y_{t+1}$ y $y_{t+2}$. En el periodo nuevo, como en producción, solo puede usar el pasado. Las lecturas comparan el error de validación con el del periodo nuevo.

Experimentos sugeridos: activar el promedio centrado y ver cómo el error de validación cae por debajo del ruido verdadero; comparar con el periodo nuevo; cambiar la semilla y ver que el patrón se repite.

## Ejemplo

Se usa como regresor el promedio móvil centrado de 5 periodos de la propia serie.

1. En $t$, ese promedio incluye $y_{t+1}$ y $y_{t+2}$.
2. En validación, el regresor contiene parte del valor que se quiere pronosticar, así que el error a un paso baja mucho frente al modelo sin él.
3. En producción, $y_{t+1}$ y $y_{t+2}$ no existen todavía: el regresor no se puede calcular y la mejora desaparece.

:::figura[Con el promedio centrado como regresor, el error de validación baja a 0.973, por debajo de la desviación del ruido, 1, que ningún pronóstico honesto puede superar; en el periodo nuevo sube a 1.010.]{componente="ForecastViz"}
```yaml
modo: fuga-temporal
centrado: true
```
:::

## Propiedades

- **Optimismo sistemático.** La fuga siempre hace parecer mejor al modelo.
- **Difícil de detectar** en el código; se revisa con la pregunta "¿esto se sabía en ese momento?".
- **Datos vintage.** Para variables revisadas, se usan las versiones publicadas en cada fecha.

## Errores comunes

- **Escalar o imputar con toda la serie** antes de partir.
- **Usar suavizadores bidireccionales** (centrados, Kalman suavizado) como regresores.
- **Ignorar el retraso de publicación** de los datos.

## Conexiones

Es la versión temporal de la [[fuga-de-datos]]; la [[validacion-cruzada-temporal-con-origen-deslizante]] y el [[backtesting]] bien hechos la evitan, y el [[suavizador-de-rauch-tung-striebel]] usado como regresor la provoca.

## Formulario

:::formula[Condición sin fuga]
$$
\hat{y}_{t+h} = g(\mathcal{F}_t)
$$

- $\mathcal{F}_t$: información disponible en $t$.
:::

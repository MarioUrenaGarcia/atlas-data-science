---
id: metricas-de-regresion-mae-mse-rmse-r-cuadrada-mape
titulo: Métricas de regresión (MAE, MSE, RMSE, R cuadrada, MAPE)
titulo_en: Regression metrics (MAE, MSE, RMSE, R squared, MAPE)
alias:
  - error absoluto medio
  - error cuadrático medio
  - raíz del error cuadrático medio
  - coeficiente de determinación
  - error porcentual absoluto medio
modulo: 13
submodulo: '13.2'
orden: 20
nivel: basico
prerrequisitos:
  - funcion-de-perdida-en-aprendizaje-automatico
relaciones:
  - tipo: relacionado
    id: perdida-de-huber
etiquetas:
  - error absoluto
  - error cuadrático
  - coeficiente de determinación
  - error porcentual
  - atípicos
resumen: >
  Medidas del error de un modelo de regresión: el error absoluto medio, el cuadrático medio y su raíz, la
  fracción de varianza explicada y el error porcentual. Cada una responde a una pregunta distinta.
formula: '\text{MAE} = \tfrac{1}{n}\textstyle\sum |e_i|, \quad \text{RMSE} = \sqrt{\tfrac{1}{n}\textstyle\sum e_i^2}, \quad R^2 = 1 - \frac{\sum e_i^2}{\sum (y_i - \bar y)^2}, \quad \text{MAPE} = \tfrac{100}{n}\textstyle\sum \left|\frac{e_i}{y_i}\right|'
visualizacion:
  componente: MetricThreshold
  parametros:
    modo: regresion
    ajuste: minimos-cuadrados
    valores:
      atipico: 0
      ruido: 2
      delta: 2
    casos:
      - nombre: 'Entregas por hora de operación'
        descripcion: 'Sin atípicos, el MAE y el RMSE son parecidos y la R cuadrada es alta, porque la recta explica casi toda la variación.'
        valores: {atipico: 0, ruido: 2, delta: 2}
      - nombre: 'Un día anómalo'
        descripcion: 'Un día con 30 entregas de más dispara el MSE y el RMSE mucho más que el MAE.'
        valores: {atipico: 30, ruido: 2, delta: 2}
      - nombre: 'Mucho ruido'
        descripcion: 'Con desviación 8 los errores crecen y la R cuadrada cae, aunque la relación de fondo sea la misma.'
        valores: {atipico: 0, ruido: 8, delta: 2}
referencias:
  - clave: james-isl
  - clave: hastie-esl
publicado: true
---

## Intuición

Una empresa de reparto predice cuántas entregas hará cada día según las horas de operación. Para juzgar el modelo hay varias preguntas posibles. ¿Por cuántas entregas se equivoca en un día típico? El error absoluto medio, MAE, responde en las mismas unidades: "en promedio, por 3 entregas". ¿Cuánto pesan los errores grandes? El error cuadrático medio, MSE, eleva cada error al cuadrado, así que un día con un error de 30 pesa como cien días con error de 3; su raíz, el RMSE, vuelve a las unidades originales.

Otra pregunta es qué tanto mejora el modelo respecto a no usar ninguna variable y predecir siempre el promedio. La R cuadrada mide la fracción de la variación de las entregas que el modelo explica: 0 si no es mejor que el promedio, 1 si no se equivoca nunca.

A veces importa el error relativo: equivocarse por 10 entregas es grave si se esperaban 20 y menor si se esperaban 500. El error porcentual absoluto medio, MAPE, promedia los errores como porcentaje del valor real, con el problema de que se dispara cuando los valores reales son cercanos a cero.

## Definición

:::definicion[Métricas de regresión]
Con valores reales $y_i$, predicciones $\hat y_i$ y residuos $e_i = y_i - \hat y_i$, $i = 1, \dots, n$:
$$
\text{MAE} = \frac{1}{n}\sum_{i=1}^{n} |e_i|, \qquad \text{MSE} = \frac{1}{n}\sum_{i=1}^{n} e_i^2, \qquad \text{RMSE} = \sqrt{\text{MSE}},
$$
$$
R^2 = 1 - \frac{\sum_i e_i^2}{\sum_i (y_i - \bar y)^2}, \qquad \text{MAPE} = \frac{100}{n}\sum_{i=1}^{n} \left|\frac{e_i}{y_i}\right| \ (\%),
$$
donde $\bar y$ es la media de los valores reales y el MAPE requiere $y_i \ne 0$.
:::

:::nota[Qué representa cada elemento]
- $y_i$ = entregas reales del día $i$; $\hat y_i$ = entregas predichas.
- $e_i$ = cuánto se equivocó el modelo ese día, con signo.
- $\sum (y_i - \bar y)^2$ = cuánto varían las entregas alrededor de su promedio, la variación por explicar.
:::

:::nota[Qué hace cada parámetro]
- **$\Delta$, desplazamiento del atípico:** si crece, el MSE y el RMSE suben mucho más que el MAE, y la R cuadrada baja.
- **$\sigma$, ruido:** si aumenta, todas las métricas de error crecen y la R cuadrada disminuye.
- **Ajuste:** con la pérdida de Huber la recta se deja arrastrar menos por el atípico.
:::

:::nota[Qué significa cada símbolo]
- $y_i$: valor real; $\hat y_i$: predicción; $e_i$: residuo; $\bar y$: media de los valores reales; $n$: número de casos.
- $\text{MAE}$, $\text{MSE}$, $\text{RMSE}$, $R^2$, $\text{MAPE}$: las cinco métricas definidas arriba.
:::

## Cómo usar la visualización

Los puntos son días de operación, con el día anómalo en naranja; la recta es el modelo y los segmentos grises, los residuos. El panel da las cinco métricas y la pendiente estimada, que en el proceso real vale 3. El control de desplazamiento empuja el día anómalo hacia arriba o abajo, el de ruido cambia la dispersión y el selector elige mínimos cuadrados o Huber. Si el punto atípico está desplazado, el botón de reinicio lo regresa a su lugar y la reproducción lo lleva poco a poco hasta el desplazamiento elegido.

Desplaza el atípico a 30 y compara cuánto suben el MAE y el RMSE. Sube el ruido y observa la R cuadrada. Cambia al ajuste de Huber con el atípico y compara la pendiente.

## Ejemplo

Tres días con entregas reales $3$, $5$ y $7$ y predicciones $2$, $5$ y $9$.

1. Residuos: $1$, $0$ y $-2$. MAE: $(1 + 0 + 2)/3 = 1$.
2. MSE: $(1 + 0 + 4)/3 \approx 1.667$; RMSE $\approx 1.291$, mayor que el MAE por el error de 2.
3. R cuadrada: la media es 5 y la suma de cuadrados alrededor de ella es $4 + 0 + 4 = 8$; $R^2 = 1 - 5/8 = 0.375$.
4. MAPE: $\frac{100}{3}\big(\frac{1}{3} + 0 + \frac{2}{7}\big) \approx 20.6\,\%$.
5. Si el tercer día hubiera tenido $y = 0.5$ en vez de 7 con la misma predicción, su error porcentual sería $|0.5 - 9|/0.5 = 17$, es decir, 1700 %: el MAPE se dispara con valores reales pequeños.

:::figura[Un día anómalo: con 30 entregas de más en un solo día, el MSE y el RMSE se disparan mientras el MAE sube mucho menos.]{componente="MetricThreshold"}
```yaml
modo: regresion
ajuste: minimos-cuadrados
valores:
  atipico: 30
  ruido: 2
  delta: 2
```
:::

## Propiedades

- **Orden entre MAE y RMSE:** siempre $\text{MAE} \le \text{RMSE}$; la diferencia crece con la dispersión de los errores.
- **Minimizadores:** el MSE se minimiza con la media condicional y el MAE con la mediana condicional.
- **R cuadrada:** en el ajuste de mínimos cuadrados con ordenada y en los datos de entrenamiento, está entre 0 y 1; en datos nuevos puede ser negativa.
- **Unidades:** MAE y RMSE están en las unidades de $y$; MSE en unidades al cuadrado; R cuadrada y MAPE no tienen unidades.
- **MAPE asimétrico:** con valores positivos, el MAPE castiga más sobreestimar que subestimar.

:::figura[Mucho ruido: con desviación 8 la R cuadrada cae aunque la relación de fondo entre horas y entregas sea la misma.]{componente="MetricThreshold"}
```yaml
modo: regresion
ajuste: minimos-cuadrados
valores:
  atipico: 0
  ruido: 8
  delta: 2
```
:::

## Errores comunes

- **Comparar MSE de problemas con distintas unidades.** No son comparables; conviene el RMSE junto con la escala de $y$ o la R cuadrada.
- **Leer la R cuadrada como bondad absoluta.** Una R cuadrada alta no garantiza buenas predicciones fuera de los datos ni una relación causal.
- **Usar el MAPE con valores cercanos a cero.** Se vuelve enorme o indefinido.
- **Reportar solo el RMSE con atípicos.** Puede reflejar casi exclusivamente unos pocos casos extremos.

:::figura[Atípico hacia abajo: un día con 30 entregas de menos infla el MSE de forma parecida a uno con 30 de más, porque el error se eleva al cuadrado y su signo no importa.]{componente="MetricThreshold"}
```yaml
modo: regresion
ajuste: minimos-cuadrados
valores:
  atipico: -30
  ruido: 2
  delta: 2
```
:::

## Conexiones

Son el riesgo empírico de las pérdidas cuadrática y absoluta de la [[funcion-de-perdida-en-aprendizaje-automatico|función de pérdida]]. La [[perdida-de-huber]] combina ambas y resiste los atípicos. La R cuadrada compara el error del modelo con la [[varianza]] de la variable, y el MSE y el MAE se minimizan con la [[media-aritmetica]] y la [[mediana]].

## Formulario

:::formula[MAE, MSE y RMSE]
$$
\text{MAE} = \frac{1}{n}\sum_{i=1}^{n} |e_i|, \qquad \text{MSE} = \frac{1}{n}\sum_{i=1}^{n} e_i^2, \qquad \text{RMSE} = \sqrt{\text{MSE}}
$$

- $e_i = y_i - \hat y_i$: residuo del caso $i$; $n$: número de casos.
:::

:::formula[R cuadrada]
$$
R^2 = 1 - \frac{\sum_i e_i^2}{\sum_i (y_i - \bar y)^2}
$$

- $\bar y$: media de los valores reales; el denominador es la variación total por explicar.
:::

:::formula[MAPE]
$$
\text{MAPE} = \frac{100}{n}\sum_{i=1}^{n} \left|\frac{y_i - \hat y_i}{y_i}\right|
$$

- Expresado en porcentaje; requiere $y_i \ne 0$.
:::

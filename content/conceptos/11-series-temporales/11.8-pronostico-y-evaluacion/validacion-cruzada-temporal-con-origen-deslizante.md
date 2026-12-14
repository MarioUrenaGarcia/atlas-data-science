---
id: validacion-cruzada-temporal-con-origen-deslizante
titulo: Validación cruzada temporal con origen deslizante
titulo_en: Time series cross-validation with rolling origin
alias:
  - origen deslizante
  - evaluación con origen móvil
  - validación walk-forward
modulo: 11
submodulo: '11.8'
orden: 7
nivel: intermedio
prerrequisitos:
  - metricas-de-pronostico-mae-rmse-mape-smape-mase
  - validacion-cruzada-k-fold
etiquetas:
  - evaluación
  - validación
  - orden temporal
  - pronóstico
resumen: >
  La validación cruzada temporal entrena con los datos hasta un origen, pronostica los siguientes periodos y repite moviendo
  el origen hacia adelante. Respeta el orden del tiempo y promedia el error sobre muchos orígenes.
formula: '\mathrm{CV}_h = \frac{1}{K}\sum_{k=1}^{K} L\left(y_{T_k + h},\ \hat{y}_{T_k + h \mid T_k}\right)'
visualizacion:
  componente: ForecastViz
  parametros:
    modo: origen-deslizante
referencias:
  - clave: hyndman-fpp
publicado: true
---

## Intuición

En la validación cruzada común se barajan los datos y se reparten en pliegues. Con series de tiempo eso hace trampa: el modelo podría entrenar con datos de marzo y pronosticar febrero, algo imposible en la práctica. La **validación con origen deslizante** imita lo que pasaría de verdad: se fija un origen, se entrena con todo lo anterior, se pronostica hacia adelante y se mide el error; luego se avanza el origen un periodo y se repite.

Cada repetición es un pequeño experimento de pronóstico realista, y promediarlas da una estimación del error mucho más estable que una sola partición en entrenamiento y prueba. También permite medir el error por horizonte: cuánto se equivoca el modelo a un paso, a dos, a doce.

## Definición

:::definicion[Validación con origen deslizante]
Con orígenes $T_1 < T_2 < \cdots < T_K$, para cada $k$:
1. ajustar el modelo con $y_1, \dots, y_{T_k}$ (ventana creciente) o con $y_{T_k - w + 1}, \dots, y_{T_k}$ (ventana fija de tamaño $w$);
2. pronosticar $\hat{y}_{T_k + h \mid T_k}$ para $h = 1, \dots, H$;
3. calcular la pérdida $L(y_{T_k + h}, \hat{y}_{T_k + h \mid T_k})$.

El error de validación por horizonte es

$$
\mathrm{CV}_h = \frac{1}{K}\sum_{k=1}^{K} L\left(y_{T_k + h},\ \hat{y}_{T_k + h \mid T_k}\right).
$$
:::

:::nota[Qué significa cada símbolo]
- $T_k$: origen $k$; $K$: número de orígenes.
- $w$: tamaño de la ventana fija; $H$: horizonte máximo.
- $L$: pérdida, por ejemplo error absoluto o cuadrático.
- $\mathrm{CV}_h$: error promedio a $h$ pasos.
:::

## Cómo usar la visualización

Las particiones se dibujan como filas: azul para los meses de entrenamiento y naranja para los meses pronosticados, con el origen avanzando un mes en cada fila. Al reproducir, las filas se agregan de una en una y la gráfica inferior acumula el error absoluto medio del suavizamiento exponencial por horizonte. Los controles fijan el primer origen y el horizonte; un interruptor cambia entre ventana creciente y ventana fija de 24 meses.

Experimentos sugeridos: comparar el error a un paso con el error a seis; con ventana fija, ver cómo cambia el entrenamiento en cada fila; mover el primer origen y ver cuántas particiones quedan.

## Ejemplo

Serie de 60 meses, primer origen en el mes 36, horizonte de 3 meses, avance de un mes.

1. Orígenes posibles: del mes 36 al 57, es decir, $K = 22$.
2. En cada uno se pronostican los meses $T_k + 1$ a $T_k + 3$.
3. El error a 3 pasos se promedia sobre 22 pronósticos, y el error a un paso también sobre 22.

:::figura[La serie del ejemplo de 60 meses con primer origen en el mes 36 y horizonte de 3: 22 particiones, con orígenes del mes 36 al 57.]{componente="ForecastViz"}
```yaml
modo: origen-deslizante
inicio: 36
horizonte: 3
```
:::

## Propiedades

- **Sin fuga temporal.** Siempre se entrena con el pasado.
- **Costo.** Requiere reajustar el modelo en cada origen.
- **Ventana fija** se adapta mejor a cambios estructurales; **creciente** usa más datos.

:::figura[Con ventana fija de 24 meses cada partición entrena con los mismos 24 meses más recientes y la franja azul se desplaza en lugar de crecer.]{componente="ForecastViz"}
```yaml
modo: origen-deslizante
inicio: 36
horizonte: 3
fija: true
```
:::

## Errores comunes

- **Barajar los datos** como en la validación cruzada común.
- **Elegir el modelo con los mismos orígenes con que se reporta el error final.**
- **Preprocesar con toda la serie** antes de partir: introduce información futura.

## Conexiones

Adapta la [[validacion-cruzada-k-fold]] al tiempo, usa las [[metricas-de-pronostico-mae-rmse-mape-smape-mase]], es la base del [[backtesting]] y evita la [[fuga-de-informacion-temporal]].

## Formulario

:::formula[Error de validación por horizonte]
$$
\mathrm{CV}_h = \frac{1}{K}\sum_{k=1}^{K} L(y_{T_k + h}, \hat{y}_{T_k + h \mid T_k})
$$

- $T_k$: orígenes; $L$: pérdida; $h$: horizonte.
:::

:::formula[Número de orígenes]
$$
K = T - T_1 - H + 1
$$

- $T$: longitud de la serie; $T_1$: primer origen; $H$: horizonte máximo; avance de un periodo.
:::

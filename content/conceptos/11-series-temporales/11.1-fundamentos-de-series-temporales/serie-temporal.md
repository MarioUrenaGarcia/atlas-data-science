---
id: serie-temporal
titulo: Serie temporal
titulo_en: Time series
alias:
  - serie de tiempo
  - serie cronológica
  - datos longitudinales de una sola unidad
modulo: 11
submodulo: '11.1'
orden: 1
nivel: basico
prerrequisitos:
  - variable-aleatoria
  - grafico-de-lineas
etiquetas:
  - series temporales
  - dependencia temporal
  - orden
  - observaciones secuenciales
resumen: >
  Una serie temporal es una sucesión de observaciones de una misma variable ordenadas en el tiempo. A diferencia de
  una muestra independiente, el orden importa: cada valor suele depender de los anteriores.
formula: '\{y_t\}_{t=1}^{n} = y_1, y_2, \dots, y_n'
visualizacion:
  componente: TimeSeriesDecomposer
  parametros:
    modo: serie
referencias:
  - clave: hyndman-fpp
  - clave: shumway-stoffer
publicado: false
---

## Intuición

Las ventas diarias de una panadería, la temperatura máxima de cada día en Monterrey o el número de pasajeros que entran cada hora al metro son series temporales: una misma cantidad medida una y otra vez, con una fecha pegada a cada medición. Lo que las distingue de una lista cualquiera de números es que el orden contiene información. Si se revuelven las ventas de un año, el promedio sigue siendo el mismo, pero se pierde todo lo que importa: que los sábados se vende más, que diciembre es el mejor mes y que las ventas de hoy se parecen a las de ayer.

Esa dependencia entre valores cercanos es a la vez el problema y la oportunidad. Es un problema porque muchas herramientas de la estadística suponen observaciones independientes, y con una serie ese supuesto casi nunca se cumple. Es una oportunidad porque, si el pasado se parece al futuro de alguna manera estable, se puede aprovechar para pronosticar. Casi todo el estudio de series temporales consiste en describir esa dependencia: qué patrón se repite, qué tendencia hay y qué parte es ruido impredecible.

## Definición

:::definicion[Serie temporal]
Una **serie temporal** es una sucesión de observaciones $y_1, y_2, \dots, y_n$ de una variable, registradas en momentos ordenados $t = 1, 2, \dots, n$, por lo general equiespaciados. Se modela como una realización de un **proceso estocástico** $\{Y_t\}$, una familia de variables aleatorias indexada por el tiempo, en la que $Y_t$ y $Y_s$ pueden ser dependientes.
:::

:::nota[Qué significa cada símbolo]
- $t$: índice de tiempo; $n$: número de observaciones.
- $y_t$: valor observado en el momento $t$.
- $Y_t$: variable aleatoria que modela el valor en el momento $t$, antes de observarlo.
- $\{Y_t\}$: el proceso completo, la colección de todas las $Y_t$.
:::

## Cómo usar la visualización

La gráfica muestra doce semanas de ventas diarias de una tienda, en miles de pesos, que se dibujan punto por punto al reproducir; la barra de pasos permite ir a cualquier día. Un interruptor revuelve el orden de los días y otro promedia cada semana. Las lecturas dan la media y la desviación estándar de lo dibujado, que no dependen del orden, y la correlación entre cada valor y el anterior, que sí depende.

Experimentos sugeridos: revolver los días y observar que desaparecen la tendencia y el patrón de fin de semana aunque la media y la desviación queden iguales; volver al orden original y comparar la correlación con el valor anterior; promediar por semana y ver que el patrón de fin de semana ya no se distingue.

## Ejemplo

Una tienda registra sus ventas de cinco días, en miles de pesos: 12, 14, 13, 16 y 18.

1. Media: $(12 + 14 + 13 + 16 + 18)/5 = 14.6$. No depende del orden.
2. Cambios de un día a otro: $14 - 12 = 2$, $13 - 14 = -1$, $16 - 13 = 3$, $18 - 16 = 2$. Hay una tendencia a subir.
3. Si se reordenan los mismos valores como 18, 12, 16, 13, 14, la media sigue siendo 14.6, pero los cambios son $-6, 4, -3, 1$ y la tendencia desaparece.

:::figura[Las ventas de cinco días en su orden: 12, 14, 13, 16 y 18 mil pesos, con media 14.6 y una subida casi constante.]{componente="TimeSeriesDecomposer"}
```yaml
modo: serie
datos: [12, 14, 13, 16, 18]
```
:::

:::figura[Los mismos cinco valores reordenados como 18, 12, 16, 13 y 14: la media sigue en 14.6, pero la serie sube y baja sin tendencia.]{componente="TimeSeriesDecomposer"}
```yaml
modo: serie
datos: [18, 12, 16, 13, 14]
```
:::

## Propiedades

- **El orden es parte de los datos.** Dos series con los mismos valores en distinto orden son series distintas.
- **Una sola realización.** De un proceso se observa en general una única trayectoria; las propiedades del proceso se infieren suponiendo que se mantienen en el tiempo, como en la [[estacionariedad-en-series-temporales]].
- **Frecuencia de muestreo.** La misma variable puede registrarse por hora, día o mes, y lo que parece ruido a una frecuencia puede ser patrón a otra.

:::figura[El orden es parte de los datos: las ventas diarias con los días revueltos conservan su media y su desviación, pero pierden la tendencia, el patrón de fin de semana y la correlación con el día anterior.]{componente="TimeSeriesDecomposer"}
```yaml
modo: serie
revuelta: true
```
:::

:::figura[Una sola realización: cada trayectoria delgada es una serie posible del mismo proceso; en la práctica se observa solo una y las propiedades del proceso se infieren de ella.]{componente="TimeSeriesDecomposer"}
```yaml
modo: estacionariedad
proceso: ar1
phi: 0.6
```
:::

:::figura[Frecuencia de muestreo: las mismas ventas promediadas por semana. El patrón de fin de semana, visible en los datos diarios, desaparece y queda la tendencia.]{componente="TimeSeriesDecomposer"}
```yaml
modo: serie
semanal: true
```
:::

## Errores comunes

- **Tratar las observaciones como independientes.** Intervalos y pruebas que suponen independencia subestiman la incertidumbre cuando hay autocorrelación positiva.
- **Revolver los datos al separar entrenamiento y prueba.** En una serie, la prueba debe ser posterior al entrenamiento; revolver produce fuga de información del futuro.
- **Ignorar la frecuencia.** Promediar datos horarios a diarios cambia los patrones que se pueden ver.

:::figura[Las observaciones de una serie no son independientes: en esta serie con rachas, los pares de valores separados un periodo se alinean sobre una recta creciente y la autocovarianza en el rezago 1 es positiva.]{componente="TimeSeriesDecomposer"}
```yaml
modo: autocovarianza
serie: ar1
rezago: 1
```
:::

## Conexiones

Cada valor es una [[variable-aleatoria]] y la serie se grafica con un [[grafico-de-lineas]]. Sus partes se estudian en [[componentes-de-una-serie]] y su dependencia con la [[autocovarianza]] y la [[funcion-de-autocorrelacion]].

## Formulario

:::formula[Serie temporal observada]
$$
\{y_t\}_{t=1}^{n} = y_1, y_2, \dots, y_n
$$

- $y_t$: valor observado en el momento $t$.
- $n$: número de observaciones.
:::

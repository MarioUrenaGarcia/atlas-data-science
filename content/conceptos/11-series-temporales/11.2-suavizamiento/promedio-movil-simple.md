---
id: promedio-movil-simple
titulo: Promedio móvil simple
titulo_en: Simple moving average
alias:
  - media móvil
  - promedio móvil
  - SMA
modulo: 11
submodulo: '11.2'
orden: 1
nivel: basico
prerrequisitos:
  - componentes-de-una-serie
  - media-aritmetica
etiquetas:
  - suavizamiento
  - ventana deslizante
  - tendencia
  - filtros
resumen: >
  El promedio móvil simple reemplaza cada valor por el promedio de los últimos k valores. Suaviza el ruido a costa de
  reaccionar con retraso a los cambios, y su pronóstico es el último promedio calculado.
formula: '\bar{y}_t^{(k)} = \frac{1}{k}\sum_{j=0}^{k-1} y_{t-j}'
visualizacion:
  componente: TimeSeriesDecomposer
  parametros:
    modo: promedio-movil
    tipo: simple
referencias:
  - clave: hyndman-fpp
publicado: true
---

## Intuición

Un gerente de un hospital mira los ingresos diarios a urgencias para decidir cuántas enfermeras programar. Los números saltan mucho de un día a otro, y reaccionar a cada salto sería un error. Una forma sencilla de ver el comportamiento de fondo es promediar los últimos siete días: cada día se agrega el nuevo dato y se quita el más viejo, y la ventana avanza.

Eso es el **promedio móvil simple**. Una ventana corta sigue de cerca la serie y deja pasar mucho ruido; una ventana larga da una curva suave, pero tarda en reflejar un cambio real: si los ingresos suben de golpe, el promedio de siete días tarda una semana en alcanzar el nuevo nivel. Además, como mira solo hacia atrás, el promedio queda corrido respecto a la serie: en una tendencia creciente, siempre va por debajo.

## Definición

:::definicion[Promedio móvil simple]
El **promedio móvil simple** de orden $k$ en el momento $t$ es

$$
\bar{y}_t^{(k)} = \frac{1}{k}\sum_{j=0}^{k-1} y_{t-j} = \frac{y_t + y_{t-1} + \cdots + y_{t-k+1}}{k},
$$

definido para $t \ge k$. Se actualiza con $\bar{y}_t^{(k)} = \bar{y}_{t-1}^{(k)} + (y_t - y_{t-k})/k$. Como pronóstico, $\hat{y}_{t+h} = \bar{y}_t^{(k)}$ para todo horizonte $h$.
:::

:::nota[Qué significa cada símbolo]
- $y_t$: valor de la serie en el momento $t$.
- $k$: tamaño de la ventana.
- $\bar{y}_t^{(k)}$: promedio de los últimos $k$ valores hasta $t$.
- $\hat{y}_{t+h}$: pronóstico a $h$ pasos.
:::

## Cómo usar la visualización

Una ventana sombreada recorre la serie al reproducir y deja tras de sí la curva del promedio; arriba, las barras muestran el peso de cada posición de la ventana, todos iguales, y el encabezado escribe el promedio de la ventana actual con sus números. El control cambia $k$, el selector elige la serie y un interruptor agrega el promedio centrado de la misma longitud. Las lecturas dan la desviación estándar de la serie y la del promedio, y el retraso $(k - 1)/2$.

Experimentos sugeridos: subir $k$ de 3 a 30 en la serie con salto y observar cómo se suaviza la curva y tarda más en alcanzar el nuevo nivel; con la serie de patrón semanal, usar $k = 7$ y ver cómo desaparece el patrón.

## Ejemplo

Ingresos diarios a urgencias: $(40, 52, 47, 61, 55)$, con $k = 3$.

1. En el día 3: $(40 + 52 + 47)/3 = 46.3$.
2. En el día 4: $46.3 + (61 - 40)/3 = 46.3 + 7 = 53.3$.
3. En el día 5: $53.3 + (55 - 52)/3 = 54.3$.
4. Pronóstico para el día 6 y siguientes: 54.3 ingresos.

:::figura[Los ingresos a urgencias con k = 3: el promedio vale 46.33 en el día 3, 53.33 en el día 4 y 54.33 en el día 5.]{componente="TimeSeriesDecomposer"}
```yaml
modo: promedio-movil
tipo: simple
datos: [40, 52, 47, 61, 55]
k: 3
```
:::

## Propiedades

- **Reducción de varianza.** Si la serie es ruido blanco de varianza $\sigma^2$, el promedio tiene varianza $\sigma^2/k$.
- **Retraso.** Con una tendencia lineal de pendiente $b$, el promedio queda $b(k - 1)/2$ por debajo de la serie.
- **Elimina estacionalidad de periodo $k$.** Si $k$ es igual al periodo, el patrón se cancela dentro de cada ventana.

:::figura[Con la serie de patrón semanal y k = 7, cada ventana contiene una semana completa: el patrón se cancela y el promedio queda casi plano.]{componente="TimeSeriesDecomposer"}
```yaml
modo: promedio-movil
tipo: simple
serie: semanal
k: 7
```
:::

:::figura[Una tendencia lineal de pendiente 0.5 con k = 9: el promedio simple queda 2 unidades por debajo de la serie, el retraso de 4 periodos, mientras el centrado la sigue sin retraso.]{componente="TimeSeriesDecomposer"}
```yaml
modo: promedio-movil
tipo: simple
serie: tendencia
k: 9
comparar: true
```
:::

## Errores comunes

- **Usar el promedio móvil como pronóstico de una serie con tendencia.** Queda siempre atrasado.
- **Comparar curvas de distinto $k$ como si estuvieran alineadas.** El retraso depende de $k$.
- **Olvidar que los primeros $k - 1$ valores no tienen promedio.**

:::figura[Tras el salto de nivel, el promedio de 21 días tarda tres semanas en alcanzar el nuevo nivel: como pronóstico, se queda atrás todo ese tiempo.]{componente="TimeSeriesDecomposer"}
```yaml
modo: promedio-movil
tipo: simple
serie: salto
k: 21
```
:::

## Conexiones

Aplica la [[media-aritmetica]] a una ventana deslizante. Sus variantes son el [[promedio-movil-ponderado]] y el [[promedio-movil-centrado]], que elimina el retraso, y el [[suavizamiento-exponencial-simple]] lo reemplaza con pesos que decaen. Sirve para estimar la tendencia de los [[componentes-de-una-serie]].

## Formulario

:::formula[Promedio móvil simple]
$$
\bar{y}_t^{(k)} = \frac{1}{k}\sum_{j=0}^{k-1} y_{t-j}
$$

- $k$: ventana; $y_{t-j}$: valores dentro de la ventana.
:::

:::formula[Actualización]
$$
\bar{y}_t^{(k)} = \bar{y}_{t-1}^{(k)} + \frac{y_t - y_{t-k}}{k}
$$

- $y_t$: valor que entra; $y_{t-k}$: valor que sale.
:::

:::formula[Retraso con tendencia lineal]
$$
y_t - \bar{y}_t^{(k)} = \frac{b(k - 1)}{2}
$$

- $b$: pendiente de la tendencia; $k$: ventana.
:::

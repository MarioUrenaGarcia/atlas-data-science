---
id: promedio-movil-centrado
titulo: Promedio móvil centrado
titulo_en: Centered moving average
alias:
  - media móvil centrada
  - promedio móvil 2 × m
modulo: 11
submodulo: '11.2'
orden: 3
nivel: basico
prerrequisitos:
  - promedio-movil-simple
etiquetas:
  - suavizamiento
  - tendencia
  - descomposición
  - filtros simétricos
resumen: >
  El promedio móvil centrado promedia valores a ambos lados del momento t, así que no tiene retraso. Con ventana par se usa
  el promedio 2 × m, que da medio peso a los extremos para quedar centrado.
formula: '\hat{T}_t = \frac{1}{m}\left(\tfrac{1}{2}y_{t-m/2} + \sum_{j=-m/2+1}^{m/2-1} y_{t+j} + \tfrac{1}{2}y_{t+m/2}\right)'
visualizacion:
  componente: TimeSeriesDecomposer
  parametros:
    modo: promedio-movil
    tipo: centrado
referencias:
  - clave: hyndman-fpp
publicado: true
---

## Intuición

Para estimar la tendencia de una serie ya observada no hace falta limitarse al pasado: para el valor de marzo se pueden usar febrero y abril. Un promedio que mira la misma distancia hacia atrás y hacia adelante queda centrado en el momento que describe, y en una tendencia recta no tiene retraso: el promedio de valores a la misma distancia arriba y abajo de una recta cae justo sobre ella.

Con una ventana impar, como cinco días, el centro es claro: dos antes, el día, dos después. Con ventana par, como doce meses, no hay centro: el promedio de enero a diciembre cae entre junio y julio. La solución es promediar dos promedios de doce meses vecinos, uno que termina en junio y otro en julio, lo que equivale a una ventana de trece meses con medio peso en los dos extremos. Ese promedio $2 \times 12$ incluye cada mes del año con el mismo peso total y por eso borra la estacionalidad, que es lo que lo hace útil para estimar la tendencia.

## Definición

:::definicion[Promedio móvil centrado]
Con ventana impar $k = 2q + 1$:

$$
\hat{T}_t = \frac{1}{k}\sum_{j=-q}^{q} y_{t+j}.
$$

Con ventana par $m$, el promedio **$2 \times m$** es

$$
\hat{T}_t = \frac{1}{m}\left(\tfrac{1}{2}y_{t-m/2} + \sum_{j=-m/2+1}^{m/2-1} y_{t+j} + \tfrac{1}{2}y_{t+m/2}\right).
$$

En ambos casos no está definido para las primeras y últimas $\lfloor m/2 \rfloor$ observaciones.
:::

:::nota[Qué significa cada símbolo]
- $y_{t+j}$: valores alrededor de $t$, con $j$ negativo antes y positivo después.
- $k = 2q + 1$: ventana impar; $q$: valores a cada lado.
- $m$: ventana par, en general el periodo estacional.
- $\hat{T}_t$: tendencia estimada en $t$.
:::

## Cómo usar la visualización

La ventana se dibuja centrada en el punto que recorre la serie, con sus pesos visibles arriba: iguales con orden impar y con medio peso en los extremos con orden par. El encabezado escribe el promedio de la ventana actual con sus números, y en los extremos indica que la ventana no cabe. Un interruptor agrega el promedio móvil simple de la misma longitud, que va atrasado.

Experimentos sugeridos: con la serie mensual estacional, usar $m = 12$ y comprobar que la curva no muestra el patrón anual; cambiar a $m = 11$ y ver que el patrón reaparece.

## Ejemplo

Ventas trimestrales $(20, 40, 60, 30, 24, 44)$, con $m = 4$.

1. En el tercer trimestre: $\frac{1}{4}\left(\frac{20}{2} + 40 + 60 + 30 + \frac{24}{2}\right) = \frac{1}{4}(10 + 130 + 12) = 38$.
2. En el cuarto: $\frac{1}{4}\left(\frac{40}{2} + 60 + 30 + 24 + \frac{44}{2}\right) = \frac{1}{4}(20 + 114 + 22) = 39$.
3. Los dos primeros y los dos últimos trimestres no tienen promedio centrado.

:::figura[Las ventas trimestrales con el promedio 2 × 4: vale 38 en el tercer trimestre y 39 en el cuarto, y no existe en los dos primeros ni en los dos últimos.]{componente="TimeSeriesDecomposer"}
```yaml
modo: promedio-movil
tipo: centrado
datos: [20, 40, 60, 30, 24, 44]
k: 4
```
:::

## Propiedades

- **Sin retraso con tendencia lineal.** Si $y_t = a + bt$, el promedio centrado es exactamente $a + bt$.
- **Elimina estacionalidad de periodo $m$.** Cada estación entra con peso total $1/m$.
- **No sirve para pronosticar.** Necesita valores futuros.

:::figura[Una tendencia lineal con el promedio centrado de orden 9 y el simple de la misma ventana: el centrado sigue la tendencia sin retraso y el simple queda debajo.]{componente="TimeSeriesDecomposer"}
```yaml
modo: promedio-movil
tipo: centrado
serie: tendencia
k: 9
comparar: true
```
:::

## Errores comunes

- **Usar un promedio de 12 meses sin centrar.** Queda desplazado medio mes y atrasado respecto a la tendencia.
- **Pensar que el promedio 2 × m tiene ventana m.** Abarca $m + 1$ observaciones.
- **Extrapolar la tendencia centrada al final de la serie.** Justo ahí no existe.

:::figura[La serie mensual con orden 11: la ventana no abarca un año completo y el patrón estacional reaparece en el promedio.]{componente="TimeSeriesDecomposer"}
```yaml
modo: promedio-movil
tipo: centrado
serie: estacional
k: 11
```
:::

## Conexiones

Corrige el retraso del [[promedio-movil-simple]] y es el primer paso de la [[descomposicion-aditiva-y-multiplicativa]]. La [[descomposicion-stl]] lo reemplaza con suavizamientos locales que sí llegan a los extremos.

## Formulario

:::formula[Ventana impar]
$$
\hat{T}_t = \frac{1}{2q + 1}\sum_{j=-q}^{q} y_{t+j}
$$

- $q$: valores a cada lado de $t$.
:::

:::formula[Promedio 2 × m]
$$
\hat{T}_t = \frac{1}{m}\left(\tfrac{1}{2}y_{t-m/2} + \sum_{j=-m/2+1}^{m/2-1} y_{t+j} + \tfrac{1}{2}y_{t+m/2}\right)
$$

- $m$: ventana par; los extremos reciben medio peso.
:::

---
id: descomposicion-aditiva-y-multiplicativa
titulo: Descomposición aditiva y multiplicativa
titulo_en: Additive and multiplicative decomposition
alias:
  - descomposición clásica
  - índices estacionales
  - desestacionalización
modulo: 11
submodulo: '11.1'
orden: 3
nivel: basico
prerrequisitos:
  - componentes-de-una-serie
etiquetas:
  - descomposición
  - estacionalidad
  - promedio móvil
  - desestacionalización
resumen: >
  La descomposición clásica estima la tendencia con un promedio móvil centrado, obtiene los índices estacionales
  promediando lo que queda en cada estación, y deja el residuo. Es aditiva o multiplicativa según cómo crezca la estacionalidad.
formula: 'y_t = T_t + S_t + R_t\quad\text{o}\quad y_t = T_t \times S_t \times R_t'
visualizacion:
  componente: TimeSeriesDecomposer
  parametros:
    modo: clasica
    tipo: aditiva
referencias:
  - clave: hyndman-fpp
publicado: false
---

## Intuición

Una heladería vende más en verano y menos en invierno, y además sus ventas crecen año con año. Si se quiere saber si este enero fue bueno, no sirve compararlo con julio, ni con el enero de hace cinco años. La **descomposición** separa la serie en una tendencia suave, un efecto estacional que se repite cada año y un residuo, para comparar cada mes contra lo que se esperaba de él.

La receta clásica es sencilla. Primero, un promedio móvil de doce meses centrado en cada mes borra el efecto estacional, porque en cada ventana entran todos los meses una vez, y deja la tendencia. Luego, a la serie se le quita la tendencia y se promedian los valores de todos los eneros, de todos los febreros, y así: esos promedios son los índices estacionales. Lo que sobra es el residuo. La forma de quitar depende del tipo de serie: si la diferencia entre verano e invierno es de unos 300 litros sin importar el nivel, se resta (aditiva); si es de un 40 % que crece con las ventas, se divide (multiplicativa).

## Definición

:::definicion[Descomposición clásica]
Con periodo estacional $m$:

1. **Tendencia:** $\hat{T}_t$ es el promedio móvil centrado de orden $m$; si $m$ es par, el promedio $2 \times m$, que da peso $1/(2m)$ a los extremos y $1/m$ a los demás.
2. **Serie sin tendencia:** $y_t - \hat{T}_t$ (aditiva) o $y_t / \hat{T}_t$ (multiplicativa).
3. **Índices estacionales:** $\hat{S}_j$ es el promedio de la serie sin tendencia en las observaciones de la estación $j$, centrado para que sumen 0 (aditiva) o promedien 1 (multiplicativa).
4. **Residuo:** $\hat{R}_t = y_t - \hat{T}_t - \hat{S}_t$ o $\hat{R}_t = y_t / (\hat{T}_t \hat{S}_t)$.
:::

:::nota[Qué significa cada símbolo]
- $y_t$: serie observada; $m$: periodo estacional.
- $\hat{T}_t$: tendencia estimada; $\hat{S}_t$: componente estacional estimado, igual a $\hat{S}_j$ si $t$ cae en la estación $j$.
- $\hat{R}_t$: residuo estimado.
- $j$: estación, de 1 a $m$.
:::

## Cómo usar la visualización

Arriba se muestran ocho años de ventas mensuales. Al reproducir, el promedio móvil centrado de $2 \times 12$ términos recorre la serie y dibuja la tendencia, con el encabezado mostrando el cálculo de cada punto; después se arman los doce índices estacionales barra por barra y, al final, aparece el residuo. El selector cambia entre la versión aditiva y la multiplicativa, y el interruptor hace que la amplitud estacional crezca con el nivel.

Experimentos sugeridos: con la amplitud creciente, comparar los residuos de las dos versiones y observar que la aditiva deja en el residuo un patrón estacional grande al principio y al final de la serie; notar que la tendencia no existe en los primeros ni en los últimos seis meses; con amplitud fija, ver que las dos versiones dejan residuos parecidos.

## Ejemplo

Ventas trimestrales de helado, en miles de litros, durante dos años: $(20, 40, 60, 30, 24, 44, 64, 34)$, con $m = 4$.

1. Tendencia en el tercer trimestre del año 1: promedio $2 \times 4$, $\frac{1}{8}(20) + \frac{1}{4}(40 + 60 + 30) + \frac{1}{8}(24) = 2.5 + 32.5 + 3 = 38$.
2. Serie sin tendencia en ese trimestre: $60 - 38 = 22$.
3. La tendencia de los cuatro trimestres centrales es 38, 39, 40 y 41. Restándola y centrando los promedios por trimestre, los índices estacionales son $-16$, $+3$, $+22$ y $-9$: el tercer trimestre vende 22 mil litros sobre la tendencia.
4. Venta desestacionalizada del tercer trimestre del año 1: $60 - 22 = 38$.

:::figura[La descomposición aditiva de las ventas de helado paso a paso: tendencia 38, 39, 40 y 41 en los trimestres centrales, índices de -16, 3, 22 y -9 mil litros, y residuo cero porque la serie no tiene ruido.]{componente="TimeSeriesDecomposer"}
```yaml
modo: clasica
tipo: aditiva
datos: [20, 40, 60, 30, 24, 44, 64, 34]
periodo: 4
```
:::

## Propiedades

- **Pierde los extremos.** El promedio centrado no da tendencia en las primeras y últimas $\lfloor m/2 \rfloor$ observaciones.
- **Estacionalidad fija.** Supone que el patrón estacional es el mismo en todos los años.
- **Logaritmo.** Una descomposición multiplicativa es una aditiva del logaritmo de la serie.

:::figura[Pierde los extremos y fija la estacionalidad: la tendencia empieza seis meses después del inicio y termina seis meses antes del final, y cada mes recibe el mismo índice todos los años.]{componente="TimeSeriesDecomposer"}
```yaml
modo: clasica
tipo: aditiva
creciente: false
```
:::

## Errores comunes

- **Usar la aditiva con estacionalidad proporcional.** El residuo hereda el crecimiento del patrón.
- **Ignorar la pérdida de los extremos.** Justo la parte más reciente de la serie, la más útil, queda sin tendencia.
- **Usarla para pronosticar directamente.** Es una herramienta descriptiva; para pronosticar se combina con un modelo para la tendencia.

:::figura[Versión aditiva aplicada a una estacionalidad proporcional: un índice fijo en unidades exagera el pico en los primeros años y se queda corto en los últimos, así que el residuo conserva un patrón estacional en ambos extremos.]{componente="TimeSeriesDecomposer"}
```yaml
modo: clasica
tipo: aditiva
creciente: true
```
:::

:::figura[La misma serie con la versión multiplicativa: los índices son cocientes alrededor de 1 y el residuo queda pequeño y sin patrón en todos los años.]{componente="TimeSeriesDecomposer"}
```yaml
modo: clasica
tipo: multiplicativa
creciente: true
```
:::

## Conexiones

Estima los [[componentes-de-una-serie]] con el promedio móvil centrado. La [[descomposicion-stl]] y el [[metodo-x-13arima-seats]] la mejoran con estacionalidad cambiante y extremos. Las [[transformaciones-estabilizadoras-de-varianza]] convierten un caso multiplicativo en aditivo.

## Formulario

:::formula[Descomposición aditiva y multiplicativa]
$$
y_t = T_t + S_t + R_t \qquad y_t = T_t \times S_t \times R_t
$$

- $T_t$: tendencia; $S_t$: estacionalidad; $R_t$: residuo.
:::

:::formula[Promedio móvil 2 × m para m par]
$$
\hat{T}_t = \frac{1}{m}\left(\tfrac{1}{2} y_{t-m/2} + \sum_{j=-m/2+1}^{m/2-1} y_{t+j} + \tfrac{1}{2} y_{t+m/2}\right)
$$

- $m$: periodo estacional par; $y_{t+j}$: valores alrededor de $t$.
:::

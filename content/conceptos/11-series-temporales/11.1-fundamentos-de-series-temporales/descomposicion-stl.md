---
id: descomposicion-stl
titulo: Descomposición STL
titulo_en: STL decomposition
alias:
  - STL
  - descomposición estacional y de tendencia con loess
  - seasonal and trend decomposition using loess
modulo: 11
submodulo: '11.1'
orden: 4
nivel: intermedio
prerrequisitos:
  - descomposicion-aditiva-y-multiplicativa
etiquetas:
  - descomposición
  - loess
  - estacionalidad cambiante
  - robustez
resumen: >
  STL separa una serie en tendencia, estacionalidad y residuo con suavizamientos loess sucesivos. Permite que el
  patrón estacional cambie con los años, no pierde los extremos y puede ser robusta a atípicos.
formula: 'y_t = T_t + S_t + R_t'
visualizacion:
  componente: TimeSeriesDecomposer
  parametros:
    modo: stl
referencias:
  - clave: hyndman-fpp
publicado: false
---

## Intuición

La descomposición clásica supone que el patrón estacional es idéntico todos los años. En el consumo de electricidad de una ciudad que se llena de aires acondicionados, eso no es cierto: el pico de verano crece año con año en relación con el invierno. STL resuelve el problema suavizando cada estación por separado. Toma todos los eneros y les ajusta una curva suave en el tiempo, hace lo mismo con los febreros, y así con cada mes. Si el efecto de julio crece poco a poco, la curva de los julios lo sigue.

El procedimiento alterna dos pasos. Con una tendencia provisional, quita la tendencia y suaviza cada subserie estacional para obtener la estacionalidad. Luego quita esa estacionalidad y suaviza la serie restante para obtener una mejor tendencia. Repite hasta estabilizar. Los suavizamientos son **loess**, regresiones locales ponderadas, que funcionan igual en los extremos que en el centro. Una versión robusta baja el peso de las observaciones con residuos grandes, de modo que un mes atípico no deforme los componentes.

## Definición

:::definicion[Descomposición STL]
STL estima una descomposición aditiva $y_t = T_t + S_t + R_t$ con dos ciclos anidados.

**Ciclo interno**, repetido unas pocas veces:
1. Serie sin tendencia: $y_t - T_t$.
2. Cada subserie estacional se suaviza con loess de ventana $n_s$ y se extiende un ciclo a cada lado.
3. A ese resultado se le quita su parte de baja frecuencia (promedios móviles de $m$, $m$ y 3 seguidos de un loess) para obtener $S_t$.
4. Serie desestacionalizada: $y_t - S_t$, suavizada con loess de ventana $n_t$ para obtener la nueva $T_t$.

**Ciclo externo** (opcional): con el residuo $R_t$ se calculan pesos de robustez $\rho_t = B(|R_t|/(6\,\mathrm{mediana}|R|))$, con $B(u) = (1 - u^2)^2$ para $u < 1$ y 0 en otro caso, que se usan en los loess del ciclo interno.
:::

:::nota[Qué significa cada símbolo]
- $T_t$, $S_t$, $R_t$: tendencia, estacionalidad y residuo.
- $m$: periodo estacional.
- $n_s$: ventana del loess estacional, en ciclos; controla qué tan rápido puede cambiar el patrón.
- $n_t$: ventana del loess de tendencia, en observaciones.
- $\rho_t$: peso de robustez; $B$: función bicuadrada.
:::

## Cómo usar la visualización

Se muestra una serie mensual de diez años con nivel 100 cuyo efecto de julio es de 50 unidades durante cinco años y salta a 90 a partir del sexto. Al reproducir aparecen, uno por uno, la estacionalidad, la tendencia y el residuo, y al final un panel con el efecto de julio que STL estima cada año junto al valor fijo de la descomposición clásica. El control de la ventana estacional $n_s$ va de 7 a 101; el interruptor de robustez activa el ciclo externo y otro inserta un valor atípico.

Experimentos sugeridos: con $n_s = 7$, ver que el efecto de julio sube de unos 47 a unos 85 alrededor del sexto año; con $n_s = 101$, ver que el cambio se reparte en una rampa recta a lo largo de los diez años; insertar el atípico y comparar la estacionalidad con y sin robustez.

## Ejemplo

Una serie mensual de 10 años, sin ruido, tiene nivel 100 en todos los meses salvo julio, cuyo efecto es de $+50$ unidades el primer año y crece 5 por año, hasta $+95$ en el décimo.

1. La descomposición clásica estima un índice fijo de julio de $+64.4$.
2. Con ese índice, el residuo de julio queda en $-18.5$ el primer año y en $+18.1$ el noveno: un patrón sistemático que debería estar en la estacionalidad.
3. STL con $n_s = 7$ estima un efecto de julio de $45.8$ el primer año y $87.1$ el décimo, y deja residuo cero en todos los meses.
4. Esos valores son $50 - 50/12$ y $95 - 95/12$: STL centra la estacionalidad de cada año y pasa a la tendencia la doceava parte del pico, porque un pico de julio también eleva el promedio anual.

:::figura[El ejemplo sin ruido: STL sigue el crecimiento del pico de julio de 45.8 a 87.1, mientras que la clásica lo fija en 64.4 y deja residuos de julio de -18.5 a 18.1.]{componente="TimeSeriesDecomposer"}
```yaml
modo: stl
patron: lineal
ruido: false
ventana: 7
```
:::

## Propiedades

- **Estacionalidad que cambia.** Controlada por $n_s$: cada subserie de meses se ajusta con una recta local, así que con $n_s$ chico el patrón sigue cambios rápidos y con $n_s$ muy grande cambia de forma lineal a lo largo de toda la serie.
- **Sin pérdida en los extremos.** Los loess estiman la tendencia en todo el rango.
- **Solo aditiva.** Para el caso multiplicativo se aplica a $\log y_t$.

:::figura[Con $n_s = 101$ el salto del efecto de julio se convierte en una rampa recta de unos 40 a unos 90 a lo largo de los diez años: la ventana es tan ancha que cada subserie se ajusta con una sola recta.]{componente="TimeSeriesDecomposer"}
```yaml
modo: stl
ventana: 101
```
:::

## Errores comunes

- **Elegir $n_s$ muy pequeño.** La estacionalidad absorbe ruido y cambia de un año a otro sin razón.
- **Aplicarla a una serie multiplicativa sin logaritmo.** El residuo crece con el nivel.
- **Usarla sin robustez con atípicos.** Un mes extraordinario deforma la estacionalidad de ese mes en los años vecinos.

:::figura[Un valor atípico de 80 unidades en marzo del sexto año, sin robustez: la estacionalidad de marzo, que ronda -5, sube a más de 12 en los años vecinos al atípico.]{componente="TimeSeriesDecomposer"}
```yaml
modo: stl
atipico: true
robusta: false
```
:::

:::figura[El mismo atípico con el ciclo de robustez: su peso baja a cero, la estacionalidad de marzo queda cerca de -5 todos los años y 78 de las 80 unidades del atípico quedan en el residuo.]{componente="TimeSeriesDecomposer"}
```yaml
modo: stl
atipico: true
robusta: true
```
:::

## Conexiones

Mejora la [[descomposicion-aditiva-y-multiplicativa]] y separa los [[componentes-de-una-serie]] con suavizamientos locales. Es una alternativa más sencilla al [[metodo-x-13arima-seats]] y se combina con las [[transformaciones-estabilizadoras-de-varianza]] para el caso multiplicativo.

## Formulario

:::formula[Descomposición aditiva de STL]
$$
y_t = T_t + S_t + R_t
$$

- $T_t$: tendencia; $S_t$: estacionalidad que puede cambiar; $R_t$: residuo.
:::

:::formula[Peso de robustez]
$$
\rho_t = B\!\left(\frac{|R_t|}{6\,\mathrm{mediana}|R|}\right), \qquad B(u) = (1 - u^2)^2\ \text{si } u < 1,\ 0 \text{ si no}
$$

- $R_t$: residuo; $B$: función bicuadrada; $\mathrm{mediana}|R|$: mediana de los residuos en valor absoluto.
:::

:::formula[Peso tricúbico del loess]
$$
w_i = \left(1 - \left|\frac{x_i - x}{h}\right|^3\right)^3
$$

- $x$: punto donde se estima; $x_i$: posiciones vecinas; $h$: distancia al vecino más lejano de la ventana.
:::

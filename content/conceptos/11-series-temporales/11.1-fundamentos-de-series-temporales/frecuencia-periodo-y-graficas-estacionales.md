---
id: frecuencia-periodo-y-graficas-estacionales
titulo: Frecuencia, periodo y gráficas estacionales
titulo_en: Frequency, period and seasonal plots
alias:
  - gráfica estacional
  - gráfica de subseries estacionales
  - periodo estacional
modulo: 11
submodulo: '11.1'
orden: 22
nivel: basico
prerrequisitos:
  - componentes-de-una-serie
etiquetas:
  - estacionalidad
  - visualización
  - periodo
  - frecuencia
resumen: >
  El periodo es el número de observaciones de un ciclo estacional y la frecuencia, su inverso. Las gráficas estacionales
  superponen los ciclos o separan las subseries de cada estación para mostrar el patrón y sus cambios.
formula: 'f = \frac{1}{m}'
visualizacion:
  componente: TimeSeriesDecomposer
  parametros:
    modo: graficas-estacionales
    vista: linea
referencias:
  - clave: hyndman-fpp
publicado: true
---

## Intuición

En datos mensuales, el patrón anual se repite cada 12 observaciones; en datos trimestrales, cada 4; en datos diarios con patrón semanal, cada 7. Ese número es el **periodo estacional** $m$. Su inverso, $1/m$, es la **frecuencia**: cuántos ciclos completos ocurren por observación. Un patrón anual en datos mensuales tiene frecuencia $1/12$.

La gráfica de línea de una serie larga deja ver que hay estacionalidad, pero cuesta comparar marzo contra marzo. Las **gráficas estacionales** reorganizan los mismos datos. Una superpone los años: el eje horizontal es el mes y cada año es una línea, así que se ve de inmediato si diciembre es siempre el pico y si el patrón se mantiene. Otra, la de **subseries**, junta todos los eneros en un mini gráfico, todos los febreros en otro, y así: muestra el nivel típico de cada mes con una línea horizontal y cómo cambia ese mes a lo largo de los años.

## Definición

:::definicion[Periodo, frecuencia y gráficas estacionales]
El **periodo estacional** $m$ es el número de observaciones de un ciclo estacional; la **frecuencia** asociada es $f = 1/m$ ciclos por observación.

- La **gráfica estacional** dibuja $y_t$ contra la posición de $t$ en el ciclo, $j = ((t - 1) \bmod m) + 1$, con una línea por ciclo.
- La **gráfica de subseries estacionales** dibuja, para cada estación $j$, la subserie $y_j, y_{j+m}, y_{j+2m}, \dots$ con su media.
:::

:::nota[Qué significa cada símbolo]
- $m$: periodo estacional; $f$: frecuencia en ciclos por observación.
- $t$: índice de tiempo; $j$: estación a la que pertenece $t$, de 1 a $m$.
- $\bmod$: residuo de la división entera.
- $y_j, y_{j+m}, \dots$: observaciones de la estación $j$ en ciclos sucesivos.
:::

## Cómo usar la visualización

Con seis años de lluvia mensual, el selector cambia entre la gráfica de línea, la estacional y la de subseries. Al reproducir, la de línea y la estacional agregan un año a la vez; en la estacional cada año se dibuja encima del anterior con un tono más intenso. La de subseries agrega un mes a la vez, con sus valores de los seis años en orden y una línea horizontal en su media, que el encabezado calcula. Las lecturas comparan la media y el rango de julio y de enero.

Experimentos sugeridos: en la gráfica estacional, buscar el año en que la temporada de lluvias fue más intensa; en la de subseries, comparar cuánto varían entre años los meses de lluvia y los de secas.

## Ejemplo

Datos de lluvia mensual de cuatro años, en milímetros, para julio: 180, 210, 150 y 200; para enero: 10, 5, 15 y 8.

1. Periodo: $m = 12$; frecuencia $1/12$.
2. Subserie de julio: media $(180 + 210 + 150 + 200)/4 = 185$ mm.
3. Subserie de enero: media $(10 + 5 + 15 + 8)/4 = 9.5$ mm.
4. La gráfica de subseries muestra la diferencia entre la temporada de lluvias y la de secas, y que julio varía mucho más entre años que enero.

:::figura[Gráfica de subseries de seis años de lluvia: los meses de junio a septiembre tienen medias altas y varían decenas de milímetros entre años; los de secas, medias bajas y variaciones de pocos milímetros.]{componente="TimeSeriesDecomposer"}
```yaml
modo: graficas-estacionales
vista: subseries
```
:::

## Propiedades

- **Varios periodos a la vez.** Datos horarios pueden tener periodos de 24 (diario) y 168 (semanal).
- **Periodos no enteros.** Datos semanales tienen un periodo anual de unas 52.18 semanas.
- **Relación con el espectro.** Un patrón de periodo $m$ produce picos en el periodograma en la frecuencia $1/m$ y sus múltiplos.


## Errores comunes

- **Confundir frecuencia de muestreo con frecuencia estacional.** Datos mensuales se muestrean 12 veces al año; su frecuencia estacional es $1/12$ ciclos por observación.
- **Elegir un periodo que no corresponde al fenómeno.** Ventas diarias pueden tener patrón semanal aunque se analicen por año.
- **Usar la gráfica estacional con pocos ciclos.** Con dos años no se distingue patrón de casualidad.

:::figura[Gráfica estacional: los seis años se superponen sobre los doce meses y todos comparten la temporada de lluvias de junio a septiembre, con diferencias de intensidad entre años.]{componente="TimeSeriesDecomposer"}
```yaml
modo: graficas-estacionales
vista: estacional
```
:::

## Conexiones

Muestra la estacionalidad de los [[componentes-de-una-serie]] y prepara la [[descomposicion-aditiva-y-multiplicativa]] y la [[diferenciacion-estacional]], que usan el mismo periodo $m$. La frecuencia se estudia a fondo en el [[periodograma]].

## Formulario

:::formula[Frecuencia estacional]
$$
f = \frac{1}{m}
$$

- $m$: periodo estacional en observaciones; $f$: ciclos por observación.
:::

:::formula[Estación de una observación]
$$
j = ((t - 1) \bmod m) + 1
$$

- $t$: índice de tiempo desde 1; $m$: periodo; $j$: estación.
:::

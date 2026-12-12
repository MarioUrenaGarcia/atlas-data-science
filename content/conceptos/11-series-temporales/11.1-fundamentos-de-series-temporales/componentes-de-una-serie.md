---
id: componentes-de-una-serie
titulo: Componentes de una serie (tendencia, estacionalidad, ciclo, ruido)
titulo_en: Time series components
alias:
  - tendencia
  - estacionalidad
  - ciclo
  - componente irregular
modulo: 11
submodulo: '11.1'
orden: 2
nivel: basico
prerrequisitos:
  - serie-temporal
etiquetas:
  - tendencia
  - estacionalidad
  - ciclo
  - ruido
resumen: >
  Una serie suele verse como la combinación de una tendencia de largo plazo, un patrón estacional de periodo fijo, ciclos
  de duración irregular y un residuo aleatorio. Separarlos ayuda a entenderla y a pronosticarla.
formula: 'y_t = T_t + S_t + C_t + R_t'
visualizacion:
  componente: TimeSeriesDecomposer
  parametros:
    modo: componentes
referencias:
  - clave: hyndman-fpp
  - clave: shumway-stoffer
publicado: false
---

## Intuición

El número de turistas que llegan cada mes a Cancún tiene varias historias encimadas. Hay un crecimiento de fondo que dura décadas, a medida que el destino se vuelve más conocido. Hay un patrón que se repite cada año: picos en invierno y en Semana Santa, meses flojos en septiembre. Hay vaivenes de varios años, ligados a la economía de los países de origen, que no tienen una duración fija. Y hay sobresaltos de un mes a otro que no se explican con nada de lo anterior.

Esas cuatro historias son los **componentes**: tendencia, estacionalidad, ciclo y ruido. La diferencia entre estacionalidad y ciclo suele confundirse: la estacionalidad tiene un periodo fijo y conocido (doce meses, siete días), mientras que el ciclo sube y baja sin calendario. Separar los componentes permite responder preguntas distintas: si el turismo está creciendo de verdad o solo es temporada alta, cuánto se espera en diciembre, qué parte de un mes malo fue mala suerte.

## Definición

:::definicion[Componentes de una serie]
Una serie $y_t$ se describe con los componentes

- **tendencia** $T_t$: movimiento de largo plazo del nivel;
- **estacionalidad** $S_t$: patrón que se repite con periodo fijo $m$, $S_{t+m} \approx S_t$;
- **ciclo** $C_t$: subidas y bajadas de duración variable, en general de más de un periodo estacional;
- **residuo** $R_t$: lo que queda, sin estructura aprovechable.

Se combinan de forma aditiva, $y_t = T_t + S_t + C_t + R_t$, o multiplicativa, $y_t = T_t \times S_t \times C_t \times R_t$. En la práctica, tendencia y ciclo suelen estimarse juntos como un componente de **tendencia-ciclo**.
:::

:::nota[Qué significa cada símbolo]
- $y_t$: valor observado en el momento $t$.
- $T_t$, $S_t$, $C_t$, $R_t$: tendencia, estacionalidad, ciclo y residuo en el momento $t$.
- $m$: periodo estacional, por ejemplo 12 en datos mensuales.
:::

## Cómo usar la visualización

Arriba está la serie de turistas mensuales, en miles, y abajo un panel por componente. Al reproducir, los componentes activos se suman uno por uno al nivel base de 100 mil y la serie de arriba se va armando; el encabezado escribe esa suma para julio del cuarto año, el mes marcado. Los interruptores activan cada componente y los controles cambian la pendiente de la tendencia, la amplitud estacional, la duración típica del ciclo y la desviación del ruido.

Experimentos sugeridos: dejar solo tendencia y estacionalidad y observar que el patrón se repite exacto cada doce meses; agregar el ciclo y notar que sus picos caen en distintas épocas del año; subir el ruido hasta que la estacionalidad casi no se distinga en la serie completa.

## Ejemplo

En una serie mensual aditiva, en julio de cierto año la tendencia vale 120 mil turistas, el efecto estacional de julio es $+15$ mil, el ciclo está en $-5$ mil por una recesión y el residuo de ese mes es $+2$ mil.

1. Valor observado: $120 + 15 - 5 + 2 = 132$ mil turistas.
2. Serie desestacionalizada: $132 - 15 = 117$ mil, el valor sin el efecto de julio.
3. Comparación con el julio anterior, cuando la tendencia era 110 mil y el ciclo $+3$ mil: el crecimiento de fondo fue de 10 mil, aunque el ciclo restó 8 mil.

:::figura[Solo tendencia y estacionalidad: cada julio vale la tendencia de ese mes más el mismo efecto estacional, y el patrón se repite exacto año con año.]{componente="TimeSeriesDecomposer"}
```yaml
modo: componentes
ciclo: false
ruido: false
```
:::

## Propiedades

- **La estacionalidad suma cero en un ciclo completo** en el caso aditivo, para no confundirse con el nivel: $\sum_{j=1}^{m} S_j = 0$.
- **La forma de combinación importa.** Si la amplitud estacional crece con el nivel, el modelo multiplicativo es el adecuado.
- **La separación no es única.** Distintos métodos de [[descomposicion-aditiva-y-multiplicativa|descomposición]] dan componentes algo distintos para la misma serie.

:::figura[Los doce índices estacionales de una descomposición aditiva: unos meses quedan arriba de cero y otros abajo, y en conjunto suman cero.]{componente="TimeSeriesDecomposer"}
```yaml
modo: clasica
tipo: aditiva
creciente: false
```
:::

:::figura[Una serie cuya amplitud estacional crece con el nivel, descompuesta de forma aditiva: el residuo conserva un patrón estacional al principio y al final de la serie, señal de que el modelo multiplicativo es el adecuado.]{componente="TimeSeriesDecomposer"}
```yaml
modo: clasica
tipo: aditiva
creciente: true
```
:::

## Errores comunes

- **Llamar ciclo a la estacionalidad.** Si el patrón tiene periodo fijo de calendario, es estacional.
- **Pronosticar el ciclo como si fuera periódico.** Su duración varía; extenderlo con un periodo fijo produce pronósticos engañosos.
- **Tratar el residuo como ruido sin revisarlo.** Si tiene autocorrelación, aún contiene estructura.

:::figura[Estacionalidad y ciclo juntos, sin tendencia ni ruido: los picos estacionales caen cada doce meses, mientras que los del ciclo llegan a intervalos que se alargan y se acortan.]{componente="TimeSeriesDecomposer"}
```yaml
modo: componentes
tendencia: false
ruido: false
amplitud: 20
duracionCiclo: 40
```
:::

:::figura[Un residuo con autocorrelación: varias barras del correlograma salen de la banda, así que todavía hay estructura que un modelo podría aprovechar.]{componente="TimeSeriesDecomposer"}
```yaml
modo: correlograma
serie: ar1
rezagos: 20
```
:::

## Conexiones

Se estiman con la [[descomposicion-aditiva-y-multiplicativa]] y la [[descomposicion-stl]]. La estacionalidad se explora con las [[frecuencia-periodo-y-graficas-estacionales|gráficas estacionales]] y se elimina con la [[diferenciacion-estacional]]; el residuo ideal es [[ruido-blanco]].

## Formulario

:::formula[Modelo aditivo]
$$
y_t = T_t + S_t + C_t + R_t
$$

- $T_t$: tendencia; $S_t$: estacionalidad; $C_t$: ciclo; $R_t$: residuo.
:::

:::formula[Modelo multiplicativo]
$$
y_t = T_t \times S_t \times C_t \times R_t
$$

- Los mismos componentes, que ahora actúan como factores; $S_t$ y $R_t$ oscilan alrededor de 1.
:::

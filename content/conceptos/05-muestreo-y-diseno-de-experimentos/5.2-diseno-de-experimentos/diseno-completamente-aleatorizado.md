---
id: diseno-completamente-aleatorizado
titulo: Diseño completamente aleatorizado
titulo_en: Completely randomized design
alias:
  - DCA
  - diseño de un factor
  - diseño totalmente al azar
modulo: 5
submodulo: '5.2'
orden: 7
nivel: intermedio
prerrequisitos:
  - replicacion
relaciones:
  - tipo: contrasta
    id: bloqueo
etiquetas:
  - diseño de experimentos
  - análisis de varianza
  - un factor
  - unidades homogéneas
resumen: >
  El diseño más simple: los tratamientos se sortean entre todas las unidades experimentales sin
  ninguna restricción. Es eficiente cuando las unidades son homogéneas y se analiza con un análisis de
  varianza de un factor.
formula: 'y_{ij} = \mu + \tau_j + \varepsilon_{ij}, \qquad F = \frac{\mathrm{SC}_{\text{trat}}/(t-1)}{\mathrm{SC}_{\text{error}}/(N-t)}'
visualizacion:
  componente: FieldExperiment
  parametros:
    diseno: dca
    filas: 5
    columnas: 4
    tratamientos:
      - nombre: Dieta estándar
        efecto: 0
      - nombre: Dieta alta en fibra
        efecto: 0.8
      - nombre: Dieta alta en proteína
        efecto: 1.4
      - nombre: Dieta mixta
        efecto: 2
    gradiente:
      filas: 0
      columnas: 0
    ruido: 1
    base: 24
    variable: Ganancia de peso del ratón
    unidad: g
    nombreUnidad: Jaula
    repeticiones: 300
referencias:
  - clave: montgomery-doe
    capitulo: '3'
publicado: true
---

## Intuición

Un laboratorio compara cuatro dietas en ratones. Tiene 20 jaulas idénticas, en el mismo cuarto, con ratones de la misma edad y cepa. No hay ninguna razón para pensar que unas jaulas sean distintas de otras. Lo más sencillo es escribir cinco veces el nombre de cada dieta en papelitos, revolverlos y asignar un papelito a cada jaula.

Eso es un **diseño completamente aleatorizado**: un solo sorteo, sin restricciones, entre todas las unidades. Su ventaja es la sencillez: se puede usar cualquier número de réplicas, incluso distinto por tratamiento, y el análisis es directo. Su supuesto es que las unidades son homogéneas; cuando no lo son (jaulas en distintos estantes, con distinta luz) la variación entre unidades entra completa al error, y un diseño con bloques sería más preciso.

## Definición

:::definicion[Diseño completamente aleatorizado]
Se tienen $t$ tratamientos y $N = \sum_j n_j$ unidades experimentales. Las $N$ unidades se asignan a los tratamientos mediante una aleatorización completa, con $n_j$ unidades para el tratamiento $j$. El modelo es
$$
y_{ij} = \mu + \tau_j + \varepsilon_{ij}, \qquad \varepsilon_{ij} \sim \mathcal{N}(0, \sigma^2) \text{ independientes},
$$
con $\sum_j n_j \tau_j = 0$.
:::

La variación total se descompone en variación entre tratamientos y variación dentro de ellos:
$$
\underbrace{\sum_{j}\sum_{i}(y_{ij} - \bar{y}_{\cdot\cdot})^2}_{\mathrm{SC}_{\text{total}}} = \underbrace{\sum_{j} n_j(\bar{y}_{\cdot j} - \bar{y}_{\cdot\cdot})^2}_{\mathrm{SC}_{\text{trat}}} + \underbrace{\sum_{j}\sum_{i}(y_{ij} - \bar{y}_{\cdot j})^2}_{\mathrm{SC}_{\text{error}}}.
$$
El estadístico $F = \frac{\mathrm{SC}_{\text{trat}}/(t-1)}{\mathrm{SC}_{\text{error}}/(N-t)}$ compara ambas; si los tratamientos no tienen efecto, sigue una distribución $F$ con $t - 1$ y $N - t$ grados de libertad.

:::nota[Qué significa cada símbolo]
- $t$: número de tratamientos; $n_j$: unidades del tratamiento $j$; $N$: total de unidades.
- $y_{ij}$: respuesta de la unidad $i$ con el tratamiento $j$.
- $\mu$: media general; $\tau_j$: efecto del tratamiento $j$.
- $\varepsilon_{ij}$: error experimental con varianza $\sigma^2$.
- $\bar{y}_{\cdot j}$: media del tratamiento $j$; $\bar{y}_{\cdot\cdot}$: media general de los datos.
- $\mathrm{SC}$: suma de cuadrados; $F$: estadístico de la prueba.
:::

## Cómo usar la visualización

Las 20 jaulas están en un cuarto homogéneo: el tono de cada jaula muestra su variación natural, sin ningún gradiente ni patrón espacial. Al reproducir, el sorteo asigna cinco jaulas a cada dieta, y el encabezado compara la dieta mixta (D) con la estándar (A). El histograma acumula esa comparación en 300 sorteos alrededor del efecto real de 2 g.

Experimentos sugeridos:

- Observa que la posición de cada dieta en la rejilla cambia en cada sorteo sin ningún patrón.
- Lleva el efecto real a 0 y observa cuánto varían las diferencias solo por el azar.
- Cambia la semilla: el histograma conserva su forma aunque cambien las jaulas.

## Ejemplo

Tres dietas con 4 jaulas cada una dan las siguientes ganancias de peso (g):

| Dieta | Jaulas | Media |
| --- | --- | --- |
| A | 22, 24, 23, 25 | 23.5 |
| B | 25, 26, 24, 25 | 25.0 |
| C | 27, 26, 28, 27 | 27.0 |

1. Media general: $\bar{y}_{\cdot\cdot} = 25.17$.
2. $\mathrm{SC}_{\text{trat}} = 4[(23.5 - 25.17)^2 + (25 - 25.17)^2 + (27 - 25.17)^2] = 4(2.78 + 0.03 + 3.36) = 24.67$.
3. $\mathrm{SC}_{\text{error}} = (1.5^2 + 0.5^2 + 0.5^2 + 1.5^2) + (0 + 1 + 1 + 0) + (0 + 1 + 1 + 0) = 5 + 2 + 2 = 9$.
4. $F = \frac{24.67/2}{9/9} = 12.33$, con 2 y 9 grados de libertad: muy por encima de lo que daría el azar (el valor crítico al 5 % es 4.26).

:::figura[Un solo sorteo de las cuatro dietas entre 20 jaulas: cada dieta ocupa cinco jaulas sin ningún patrón.]{componente="FieldExperiment"}
```yaml
diseno: dca
filas: 5
columnas: 4
tratamientos:
  - nombre: Dieta estándar
    efecto: 0
  - nombre: Dieta alta en fibra
    efecto: 0.8
  - nombre: Dieta alta en proteína
    efecto: 1.4
  - nombre: Dieta mixta
    efecto: 2
gradiente:
  filas: 0
  columnas: 0
ruido: 1
base: 24
variable: Ganancia de peso del ratón
unidad: g
nombreUnidad: Jaula
repeticiones: 1
```
:::

## Propiedades

- **Máxima flexibilidad:** cualquier número de tratamientos y de réplicas, iguales o distintas.
- **Máximos grados de libertad para el error**, $N - t$, porque no se gastan en bloques.
- **Eficiente solo con unidades homogéneas:** toda la variación entre unidades se suma al error.
- **Insesgado aunque las unidades no sean homogéneas**, gracias a la aleatorización; lo que se pierde es precisión, no validez.

:::figura[Propiedad de la pérdida de precisión: si las jaulas están en estantes con distinta luz (filas), el diseño completamente aleatorizado sigue centrado en el efecto, pero es mucho más disperso que un diseño en bloques por estante.]{componente="FieldExperiment"}
```yaml
diseno: dca
comparar: bloques
filas: 5
columnas: 4
tratamientos:
  - nombre: Dieta estándar
    efecto: 0
  - nombre: Dieta alta en fibra
    efecto: 0.8
  - nombre: Dieta alta en proteína
    efecto: 1.4
  - nombre: Dieta mixta
    efecto: 2
gradiente:
  filas: 6
  columnas: 0
ruido: 1
base: 24
variable: Ganancia de peso del ratón
unidad: g
nombreUnidad: Jaula
nombreBloque: Estante
repeticiones: 300
```
:::

## Errores comunes

- **Usarlo con unidades claramente heterogéneas** sin bloquear, desperdiciando precisión.
- **Restringir el sorteo "para que quede parejo"**, por ejemplo volviendo a sortear si una dieta cae toda en un estante. Si se quiere equilibrio, hay que bloquear y analizar con bloques.
- **Analizar con pruebas t entre todos los pares** en lugar de un análisis de varianza: con muchos tratamientos se multiplican los falsos positivos.

:::figura[Error de no bloquear unidades heterogéneas: las jaulas de los estantes altos reciben más luz y sus ratones ganan hasta 6 g más. El sorteo completo sigue centrado en el efecto real, pero su error estándar es mucho mayor que el de un diseño en bloques por estante, como muestran las lecturas.]{componente="FieldExperiment"}
```yaml
diseno: dca
comparar: bloques
filas: 5
columnas: 4
tratamientos:
  - nombre: Dieta estándar
    efecto: 0
  - nombre: Dieta alta en fibra
    efecto: 0.8
  - nombre: Dieta alta en proteína
    efecto: 1.4
  - nombre: Dieta mixta
    efecto: 2
gradiente:
  filas: 6
  columnas: 0
ruido: 1
base: 24
variable: Ganancia de peso del ratón
unidad: g
nombreUnidad: Jaula
nombreBloque: Estante
repeticiones: 300
```
:::

## Conexiones

El diseño completamente aleatorizado aplica la [[aleatorizacion]] sin restricciones y la [[replicacion]] en cada tratamiento. Se contrasta con el [[bloqueo]], que restringe el sorteo para ganar precisión. Su análisis es el análisis de varianza de un factor, cuyo estadístico sigue la [[distribucion-f-de-snedecor]] cuando no hay efecto de los tratamientos.

## Formulario

:::formula[Modelo del diseño completamente aleatorizado]
$$
y_{ij} = \mu + \tau_j + \varepsilon_{ij}
$$

- $y_{ij}$: respuesta de la unidad $i$ con el tratamiento $j$.
- $\mu$: media general; $\tau_j$: efecto del tratamiento $j$; $\varepsilon_{ij}$: error con varianza $\sigma^2$.
:::

:::formula[Descomposición de la suma de cuadrados]
$$
\mathrm{SC}_{\text{total}} = \mathrm{SC}_{\text{trat}} + \mathrm{SC}_{\text{error}}
$$

- $\mathrm{SC}_{\text{total}} = \sum_j\sum_i (y_{ij} - \bar{y}_{\cdot\cdot})^2$: variación total.
- $\mathrm{SC}_{\text{trat}} = \sum_j n_j(\bar{y}_{\cdot j} - \bar{y}_{\cdot\cdot})^2$: variación entre tratamientos.
- $\mathrm{SC}_{\text{error}} = \sum_j\sum_i (y_{ij} - \bar{y}_{\cdot j})^2$: variación dentro de los tratamientos.
- $\bar{y}_{\cdot j}$: media del tratamiento $j$; $\bar{y}_{\cdot\cdot}$: media general; $n_j$: unidades del tratamiento $j$.
:::

:::formula[Estadístico F]
$$
F = \frac{\mathrm{SC}_{\text{trat}}/(t-1)}{\mathrm{SC}_{\text{error}}/(N-t)}
$$

- $F$: estadístico de la prueba; bajo la hipótesis de efectos nulos sigue una distribución $F$ de Snedecor.
- $t$: número de tratamientos; $N$: número total de unidades.
- $t - 1$ y $N - t$: grados de libertad del numerador y del denominador.
:::

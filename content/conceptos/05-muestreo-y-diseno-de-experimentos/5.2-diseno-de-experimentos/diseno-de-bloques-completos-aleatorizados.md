---
id: diseno-de-bloques-completos-aleatorizados
titulo: Diseño de bloques completos aleatorizados
titulo_en: Randomized complete block design
alias:
  - DBCA
  - bloques al azar
  - RCBD
modulo: 5
submodulo: '5.2'
orden: 8
nivel: intermedio
prerrequisitos:
  - bloqueo
  - diseno-completamente-aleatorizado
relaciones:
  - tipo: contrasta
    id: diseno-completamente-aleatorizado
etiquetas:
  - bloques
  - análisis de varianza
  - diseño de experimentos
  - industria
resumen: >
  Cada bloque contiene todos los tratamientos una vez, asignados al azar dentro del bloque. El análisis
  separa la variación entre bloques de la del error, y las comparaciones entre tratamientos ganan precisión.
formula: 'y_{ij} = \mu + \tau_j + \beta_i + \varepsilon_{ij}, \qquad \mathrm{SC}_{\text{total}} = \mathrm{SC}_{\text{trat}} + \mathrm{SC}_{\text{bloq}} + \mathrm{SC}_{\text{error}}'
visualizacion:
  componente: FieldExperiment
  parametros:
    diseno: bloques
    disenos: [bloques, dca]
    comparar: dca
    filas: 5
    columnas: 4
    tratamientos:
      - nombre: Catalizador 1
        efecto: 0
      - nombre: Catalizador 2
        efecto: 0.6
      - nombre: Catalizador 3
        efecto: 1.1
      - nombre: Catalizador 4
        efecto: 1.5
    gradiente:
      filas: 6
      columnas: 0
    ruido: 0.5
    base: 80
    variable: Rendimiento de la reacción
    unidad: '%'
    nombreUnidad: Corrida
    nombreBloque: Lote
    repeticiones: 300
referencias:
  - clave: montgomery-doe
    capitulo: '4'
publicado: true
---

## Intuición

Una planta química quiere comparar cuatro catalizadores. Cada corrida de prueba usa materia prima de un lote, y los lotes varían en pureza: con un lote puro todos los catalizadores rinden más, con uno impuro todos rinden menos. Si cada catalizador se probara con lotes distintos, la diferencia de pureza se confundiría con la diferencia entre catalizadores.

En un **diseño de bloques completos aleatorizados**, cada lote se usa para probar los cuatro catalizadores, en un orden sorteado. El lote es el bloque y es "completo" porque contiene todos los tratamientos. Así, cada catalizador se prueba con todos los lotes, y al comparar dos catalizadores la pureza de cada lote aparece en ambos lados y se cancela. El análisis de varianza separa tres fuentes: diferencias entre catalizadores, diferencias entre lotes y el error que queda.

## Definición

:::definicion[Diseño de bloques completos aleatorizados]
Se tienen $t$ tratamientos y $b$ bloques de $t$ unidades. En cada bloque se asignan los $t$ tratamientos, uno por unidad, con una permutación aleatoria independiente de la de los demás bloques. El modelo es
$$
y_{ij} = \mu + \tau_j + \beta_i + \varepsilon_{ij}, \qquad \sum_j \tau_j = 0,\ \sum_i \beta_i = 0,
$$
donde $i$ indica el bloque y $j$ el tratamiento.
:::

La suma de cuadrados total se descompone en tres partes:
$$
\mathrm{SC}_{\text{total}} = \underbrace{b\sum_j(\bar{y}_{\cdot j} - \bar{y}_{\cdot\cdot})^2}_{\mathrm{SC}_{\text{trat}}} + \underbrace{t\sum_i(\bar{y}_{i\cdot} - \bar{y}_{\cdot\cdot})^2}_{\mathrm{SC}_{\text{bloq}}} + \mathrm{SC}_{\text{error}},
$$
con $t-1$, $b-1$ y $(t-1)(b-1)$ grados de libertad. Los tratamientos se comparan con $F = \frac{\mathrm{SC}_{\text{trat}}/(t-1)}{\mathrm{SC}_{\text{error}}/((t-1)(b-1))}$. La varianza de la diferencia entre dos tratamientos es $2\sigma^2/b$, con $\sigma^2$ la varianza dentro de los bloques.

:::nota[Qué significa cada símbolo]
- $t$: tratamientos; $b$: bloques.
- $y_{ij}$: respuesta en el bloque $i$ con el tratamiento $j$.
- $\mu$: media general; $\tau_j$: efecto del tratamiento; $\beta_i$: efecto del bloque.
- $\varepsilon_{ij}$: error con varianza $\sigma^2$.
- $\bar{y}_{\cdot j}$: media del tratamiento $j$; $\bar{y}_{i\cdot}$: media del bloque $i$; $\bar{y}_{\cdot\cdot}$: media general.
:::

## Cómo usar la visualización

Cada fila es un lote de materia prima, ordenados de menos a más puro; el tono indica el rendimiento esperado por la pureza. En cada lote se sortea el orden de los cuatro catalizadores. El histograma compara el catalizador 4 con el 1 en 300 sorteos; la línea negra muestra lo que pasaría si los catalizadores se sortearan sin respetar los lotes.

Experimentos sugeridos:

- Compara los errores estándar de los dos diseños en las lecturas.
- Cambia al diseño completamente aleatorizado y observa que algunos catalizadores caen dos veces en el mismo lote y nunca en otro.
- Lleva el efecto real a 0: con bloques, las diferencias falsas son mucho más pequeñas.

## Ejemplo

Tres catalizadores se prueban con tres lotes (rendimiento en %):

| Lote | Cat. 1 | Cat. 2 | Cat. 3 | Media del lote |
| --- | --- | --- | --- | --- |
| 1 | 74 | 76 | 78 | 76 |
| 2 | 79 | 80 | 84 | 81 |
| 3 | 81 | 84 | 84 | 83 |
| Media | 78 | 80 | 82 | 80 |

1. $\mathrm{SC}_{\text{trat}} = 3[(78-80)^2 + 0^2 + 2^2] = 24$, con 2 grados de libertad.
2. $\mathrm{SC}_{\text{bloq}} = 3[(76-80)^2 + 1^2 + 3^2] = 78$, con 2 grados de libertad.
3. $\mathrm{SC}_{\text{total}} = 106$, así que $\mathrm{SC}_{\text{error}} = 106 - 24 - 78 = 4$, con 4 grados de libertad.
4. $F = \frac{24/2}{4/4} = 12.0$, mayor que el valor crítico de 6.94 al 5 %: los catalizadores difieren.
5. Si se ignoraran los lotes, el error tendría $4 + 78 = 82$ con 6 grados de libertad y $F = \frac{12}{13.67} = 0.88$: la diferencia se perdería.

:::figura[Un solo sorteo: en cada lote aparecen los cuatro catalizadores, cada uno una vez, en orden aleatorio.]{componente="FieldExperiment"}
```yaml
diseno: bloques
filas: 5
columnas: 4
tratamientos:
  - nombre: Catalizador 1
    efecto: 0
  - nombre: Catalizador 2
    efecto: 0.6
  - nombre: Catalizador 3
    efecto: 1.1
  - nombre: Catalizador 4
    efecto: 1.5
gradiente:
  filas: 6
  columnas: 0
ruido: 0.5
base: 80
variable: Rendimiento de la reacción
unidad: '%'
nombreUnidad: Corrida
nombreBloque: Lote
repeticiones: 1
```
:::

## Propiedades

- **La comparación entre tratamientos no depende de los efectos de bloque**, que se cancelan.
- **Cuesta $b - 1$ grados de libertad del error**; con bloques muy distintos, el error que se elimina compensa con creces.
- **Supone que no hay interacción entre bloque y tratamiento:** cada catalizador debe ganar o perder lo mismo al cambiar de lote. Si no es así, la interacción queda dentro del error.
- **Con una unidad por bloque y tratamiento, no se puede estimar esa interacción** por separado.

:::figura[Propiedad de los bloques iguales: si los lotes fueran todos iguales, el bloqueo no reduce la dispersión de las estimaciones, que es prácticamente la misma que sin bloques. Su costo no se ve en el histograma: son los b - 1 grados de libertad que pierde la estimación del error, lo que hace un poco más ancho el intervalo de confianza.]{componente="FieldExperiment"}
```yaml
diseno: bloques
comparar: dca
filas: 5
columnas: 4
tratamientos:
  - nombre: Catalizador 1
    efecto: 0
  - nombre: Catalizador 2
    efecto: 0.6
  - nombre: Catalizador 3
    efecto: 1.1
  - nombre: Catalizador 4
    efecto: 1.5
gradiente:
  filas: 0
  columnas: 0
ruido: 0.5
base: 80
variable: Rendimiento de la reacción
unidad: '%'
nombreUnidad: Corrida
nombreBloque: Lote
repeticiones: 300
```
:::

## Errores comunes

- **Analizar como diseño completamente aleatorizado.** La variación entre lotes se suma al error, como en el paso 5 del ejemplo.
- **Usar bloques incompletos sin el análisis adecuado.** Si un lote no alcanza para los cuatro catalizadores, el bloque ya no es completo y las comparaciones requieren otro análisis.
- **Sortear una sola vez el orden y repetirlo en todos los bloques.** Cada bloque necesita su propio sorteo.

:::figura[Error de repetir un solo sorteo en todos los bloques: cada lote corre los catalizadores en el mismo orden y el reactor se calienta a lo largo del día, de modo que la última corrida rinde 1.5 % más que la primera. El orden se confunde con el catalizador y la estimación fija queda por encima del efecto real de 1.5 %.]{componente="FieldExperiment"}
```yaml
diseno: sistematico
comparar: bloques
filas: 5
columnas: 4
tratamientos:
  - nombre: Catalizador 1
    efecto: 0
  - nombre: Catalizador 2
    efecto: 0.6
  - nombre: Catalizador 3
    efecto: 1.1
  - nombre: Catalizador 4
    efecto: 1.5
gradiente:
  filas: 6
  columnas: 1.5
ruido: 0.5
base: 80
variable: Rendimiento de la reacción
unidad: '%'
nombreUnidad: Corrida
nombreBloque: Lote
repeticiones: 300
```
:::

## Conexiones

El diseño de bloques completos aleatorizados es la aplicación directa del [[bloqueo]] y contrasta con el [[diseno-completamente-aleatorizado]]: con las mismas unidades, el sorteo se hace dentro de cada bloque en lugar de sobre todas las unidades a la vez. Un solo bloque no es un caso particular útil, porque con una unidad por tratamiento no quedarían grados de libertad para el error. Cuando hay dos fuentes de variación que bloquear se usa el cuadrado latino. Su análisis de varianza es el modelo aditivo de dos factores sin interacción, y la prueba usa la [[distribucion-f-de-snedecor]].

## Formulario

:::formula[Modelo de bloques completos]
$$
y_{ij} = \mu + \tau_j + \beta_i + \varepsilon_{ij}
$$

- $y_{ij}$: respuesta del bloque $i$ con el tratamiento $j$.
- $\mu$: media general; $\tau_j$: efecto del tratamiento $j$; $\beta_i$: efecto del bloque $i$; $\varepsilon_{ij}$: error.
:::

:::formula[Sumas de cuadrados]
$$
\mathrm{SC}_{\text{trat}} = b\sum_j(\bar{y}_{\cdot j} - \bar{y}_{\cdot\cdot})^2, \qquad \mathrm{SC}_{\text{bloq}} = t\sum_i(\bar{y}_{i\cdot} - \bar{y}_{\cdot\cdot})^2
$$

- $b$: bloques; $t$: tratamientos; $i$: índice del bloque; $j$: índice del tratamiento.
- $\bar{y}_{\cdot j}$: media del tratamiento $j$; $\bar{y}_{i\cdot}$: media del bloque $i$; $\bar{y}_{\cdot\cdot}$: media general.
- $\mathrm{SC}_{\text{error}} = \mathrm{SC}_{\text{total}} - \mathrm{SC}_{\text{trat}} - \mathrm{SC}_{\text{bloq}}$, con $(t-1)(b-1)$ grados de libertad.
:::

:::formula[Estadístico F de tratamientos]
$$
F = \frac{\mathrm{SC}_{\text{trat}}/(t-1)}{\mathrm{SC}_{\text{error}}/((t-1)(b-1))}
$$

- $F$: estadístico de la prueba; $\mathrm{SC}_{\text{trat}}$, $\mathrm{SC}_{\text{error}}$: sumas de cuadrados de tratamientos y del error.
- $t$: tratamientos; $b$: bloques.
- Se compara con la distribución $F$ con $t - 1$ y $(t-1)(b-1)$ grados de libertad.
:::

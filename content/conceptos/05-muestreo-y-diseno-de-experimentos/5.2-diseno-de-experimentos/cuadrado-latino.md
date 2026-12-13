---
id: cuadrado-latino
titulo: Cuadrado latino
titulo_en: Latin square design
alias:
  - diseño en cuadrado latino
  - doble bloqueo
modulo: 5
submodulo: '5.2'
orden: 9
nivel: intermedio
prerrequisitos:
  - diseno-de-bloques-completos-aleatorizados
relaciones:
  - tipo: generaliza
    id: diseno-de-bloques-completos-aleatorizados
etiquetas:
  - doble bloqueo
  - diseño de experimentos
  - análisis de varianza
  - combinatoria
resumen: >
  Diseño para t tratamientos que bloquea dos fuentes de variación a la vez: se acomodan en una tabla de
  t por t de modo que cada tratamiento aparezca una sola vez en cada fila y en cada columna.
formula: 'y_{ijk} = \mu + \rho_i + \gamma_j + \tau_k + \varepsilon_{ijk}'
visualizacion:
  componente: FieldExperiment
  parametros:
    diseno: cuadrado-latino
    disenos: [cuadrado-latino, bloques, dca]
    comparar: bloques
    filas: 4
    columnas: 4
    tratamientos:
      - nombre: Sin aditivo
        efecto: 0
      - nombre: Aditivo 1
        efecto: 0.3
      - nombre: Aditivo 2
        efecto: 0.5
      - nombre: Aditivo 3
        efecto: 0.8
    gradiente:
      filas: 2
      columnas: 2.5
    ruido: 0.2
    base: 14
    variable: Rendimiento de combustible
    unidad: km/l
    nombreUnidad: Prueba
    nombreBloque: Conductor
    nombreColumna: Auto
    repeticiones: 300
referencias:
  - clave: montgomery-doe
    capitulo: '4'
publicado: true
---

## Intuición

Una empresa de transporte prueba cuatro aditivos de gasolina. Cada prueba la hace un conductor con un auto. Los conductores manejan distinto (unos aceleran más que otros) y los autos rinden distinto (unos están mejor afinados). Hay dos fuentes de variación ajenas al aditivo, y bloquear solo por conductor dejaría la variación entre autos en el error.

El **cuadrado latino** bloquea las dos a la vez con 16 pruebas: se arma una tabla con los conductores en las filas y los autos en las columnas, y se coloca un aditivo en cada casilla de manera que cada aditivo aparezca exactamente una vez con cada conductor y una vez con cada auto, como en un sudoku de cuatro símbolos. Así, cada aditivo se prueba con todos los conductores y con todos los autos, y al compararlos se cancelan tanto las diferencias de manejo como las de afinación.

## Definición

:::definicion[Cuadrado latino]
Un **cuadrado latino** de orden $t$ es una tabla de $t \times t$ con $t$ símbolos en la que cada símbolo aparece exactamente una vez en cada fila y una vez en cada columna. En el diseño experimental, las filas y columnas son dos factores de bloqueo con $t$ niveles cada uno, y los símbolos son los tratamientos. El modelo es
$$
y_{ijk} = \mu + \rho_i + \gamma_j + \tau_k + \varepsilon_{ijk},
$$
donde $k$ es el tratamiento que el cuadrado asigna a la casilla $(i, j)$.
:::

El cuadrado se elige al azar entre los cuadrados latinos de orden $t$ (en la práctica, permutando al azar las filas, las columnas y los símbolos de un cuadrado base). La suma de cuadrados total se descompone en filas, columnas, tratamientos y error, con $t - 1$ grados de libertad para cada uno de los tres primeros y $(t-1)(t-2)$ para el error.

:::nota[Qué significa cada símbolo]
- $t$: número de tratamientos, de filas y de columnas.
- $y_{ijk}$: respuesta en la fila $i$ y la columna $j$, donde se aplicó el tratamiento $k$.
- $\mu$: media general.
- $\rho_i$: efecto de la fila $i$ (conductor); $\gamma_j$: efecto de la columna $j$ (auto).
- $\tau_k$: efecto del tratamiento $k$ (aditivo); $\varepsilon_{ijk}$: error experimental.
:::

## Cómo usar la visualización

Las filas son conductores y las columnas autos; el tono indica el rendimiento esperado por la combinación, que cambia en ambas direcciones. Al reproducir se arma un cuadrado latino al azar: en cada fila y en cada columna aparecen las cuatro letras una vez. El histograma compara el aditivo 3 con la gasolina sin aditivo en 300 sorteos; la línea negra muestra el diseño que solo bloquea por conductor.

Experimentos sugeridos:

- Comprueba en la rejilla que ninguna letra se repite en una fila ni en una columna.
- Compara los errores estándar del cuadrado latino y del diseño en bloques por conductor.
- Cambia al diseño completamente aleatorizado: la dispersión aumenta todavía más.

## Ejemplo

Un cuadrado latino de orden 3 para tres aditivos A, B y C con tres conductores y tres autos:

| | Auto 1 | Auto 2 | Auto 3 |
| --- | --- | --- | --- |
| Conductor 1 | A | B | C |
| Conductor 2 | B | C | A |
| Conductor 3 | C | A | B |

1. Cada aditivo aparece una vez por fila y una vez por columna: 9 pruebas en lugar de las 27 de un factorial completo de conductor, auto y aditivo.
2. Para aleatorizar, se permutan las filas (por ejemplo 2, 3, 1), luego las columnas y por último las letras.
3. Grados de libertad: filas 2, columnas 2, tratamientos 2, error $(3-1)(3-2) = 2$; total 8.
4. Con $t = 3$ quedan solo 2 grados de libertad para el error, por eso los cuadrados latinos se usan sobre todo con $t$ de 4 a 8 o se repiten varias veces.

:::figura[Un solo cuadrado latino de cuatro aditivos: cada letra aparece una vez con cada conductor y una vez con cada auto.]{componente="FieldExperiment"}
```yaml
diseno: cuadrado-latino
filas: 4
columnas: 4
tratamientos:
  - nombre: Sin aditivo
    efecto: 0
  - nombre: Aditivo 1
    efecto: 0.3
  - nombre: Aditivo 2
    efecto: 0.5
  - nombre: Aditivo 3
    efecto: 0.8
gradiente:
  filas: 2
  columnas: 2.5
ruido: 0.2
base: 14
variable: Rendimiento de combustible
unidad: km/l
nombreUnidad: Prueba
nombreBloque: Conductor
nombreColumna: Auto
repeticiones: 1
```
:::

## Propiedades

- **Elimina dos fuentes de variación** con solo $t^2$ unidades.
- **Supone aditividad:** no debe haber interacción entre filas, columnas y tratamientos; si un aditivo funciona mejor con cierto auto, el efecto queda mezclado con el error.
- **Tiene pocos grados de libertad para el error** con $t$ pequeño: $(t-1)(t-2)$.
- **Requiere el mismo número de niveles** en los dos factores de bloqueo y en los tratamientos.

:::figura[Propiedad del doble bloqueo: si solo hay variación entre conductores, el cuadrado latino rinde lo mismo que los bloques por conductor: la pequeña diferencia entre sus errores estándar es ruido de la simulación. Su costo está en los t - 1 grados de libertad del error que gasta en los autos, que no cambian la dispersión del estimador pero sí el valor crítico de la prueba; la ventaja aparece cuando también varían los autos.]{componente="FieldExperiment"}
```yaml
diseno: cuadrado-latino
comparar: bloques
filas: 4
columnas: 4
tratamientos:
  - nombre: Sin aditivo
    efecto: 0
  - nombre: Aditivo 1
    efecto: 0.3
  - nombre: Aditivo 2
    efecto: 0.5
  - nombre: Aditivo 3
    efecto: 0.8
gradiente:
  filas: 2
  columnas: 0
ruido: 0.2
base: 14
variable: Rendimiento de combustible
unidad: km/l
nombreUnidad: Prueba
nombreBloque: Conductor
nombreColumna: Auto
repeticiones: 300
```
:::

## Errores comunes

- **Usar siempre el mismo cuadrado** (por ejemplo el cíclico A, B, C, D desplazado) sin aleatorizar: si la variación tiene un patrón diagonal, puede coincidir con los tratamientos.
- **Aplicarlo cuando hay interacción** entre un factor de bloqueo y los tratamientos.
- **Confundirlo con un factorial:** el cuadrado latino no permite estimar interacciones entre los tres factores; solo efectos principales.

:::figura[Error de no sortear: un arreglo fijo que da cada aditivo siempre al mismo auto. El efecto del auto se suma al del aditivo, y la estimación es la misma en cada repetición y está lejos del efecto real de 0.8 km/l; el cuadrado latino sorteado se centra en él.]{componente="FieldExperiment"}
```yaml
diseno: sistematico
comparar: cuadrado-latino
filas: 4
columnas: 4
tratamientos:
  - nombre: Sin aditivo
    efecto: 0
  - nombre: Aditivo 1
    efecto: 0.3
  - nombre: Aditivo 2
    efecto: 0.5
  - nombre: Aditivo 3
    efecto: 0.8
gradiente:
  filas: 2
  columnas: 2.5
ruido: 0.2
base: 14
variable: Rendimiento de combustible
unidad: km/l
nombreUnidad: Prueba
nombreBloque: Conductor
nombreColumna: Auto
repeticiones: 300
```
:::

## Conexiones

El cuadrado latino extiende el [[diseno-de-bloques-completos-aleatorizados]] a dos factores de bloqueo. Combinatoriamente es un arreglo de [[permutaciones]] en el que cada fila y cada columna es una permutación de los símbolos, y se relaciona con los diseños factoriales fraccionados, que también estudian muchos factores con pocas corridas a costa de suponer que ciertas interacciones no existen.

## Formulario

:::formula[Modelo del cuadrado latino]
$$
y_{ijk} = \mu + \rho_i + \gamma_j + \tau_k + \varepsilon_{ijk}
$$

- $y_{ijk}$: respuesta en la fila $i$ y la columna $j$, que recibió el tratamiento $k$.
- $\mu$: media general; $\rho_i$: efecto de la fila; $\gamma_j$: efecto de la columna; $\tau_k$: efecto del tratamiento.
- $\varepsilon_{ijk}$: error experimental.
:::

:::formula[Grados de libertad]
$$
t^2 - 1 = (t-1) + (t-1) + (t-1) + (t-1)(t-2)
$$

- $t$: número de tratamientos, igual al de filas y columnas; $t^2$: número de casillas.
- Los sumandos son, en orden, los grados de libertad de filas, columnas, tratamientos y error.
:::

:::formula[Cuadrado cíclico de partida]
$$
k(i, j) = (i + j) \bmod t
$$

- $i$, $j$: fila y columna, numeradas desde 0; $t$: número de tratamientos.
- $k(i, j)$: símbolo asignado a la casilla; $\bmod$: residuo de la división entre $t$.
- Se aleatoriza permutando al azar filas, columnas y símbolos.
:::

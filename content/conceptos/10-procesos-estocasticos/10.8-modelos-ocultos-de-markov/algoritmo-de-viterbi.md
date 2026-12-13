---
id: algoritmo-de-viterbi
titulo: Algoritmo de Viterbi
titulo_en: Viterbi algorithm
alias:
  - decodificación de Viterbi
  - camino más probable
  - rejilla de Viterbi
modulo: 10
submodulo: '10.8'
orden: 3
nivel: avanzado
prerrequisitos:
  - modelo-oculto-de-markov
etiquetas:
  - modelos ocultos de Markov
  - decodificación
  - programación dinámica
  - secuencias
resumen: >
  Encuentra el camino de estados ocultos más probable dadas las observaciones de un HMM, por programación
  dinámica sobre una rejilla de estados y tiempos, en O(N^2 T) operaciones.
formula: '\delta_t(j) = \log b_j(o_t) + \max_i \big[\delta_{t-1}(i) + \log a_{ij}\big]'
visualizacion:
  componente: HMMViz
  parametros:
    modo: viterbi
    escenario: casino
    pasos: 40
    semilla: 12
referencias:
  - clave: bishop
  - clave: murphy
publicado: true
---

## Intuición

Un sistema de dictado recibe una señal de audio y debe producir la secuencia de palabras que la generó. No basta con elegir, en cada instante, el sonido más probable por separado: el resultado podría ser una secuencia imposible. Se busca la secuencia completa más probable.

Con dos estados y 40 tiempos hay $2^{40}$, más de un billón, de caminos posibles. El algoritmo de Viterbi evita revisarlos todos con una observación simple: si el mejor camino completo pasa por el estado $j$ en el tiempo $t$, entonces su tramo hasta $t$ es el mejor camino que termina en $j$ en $t$. Basta con guardar, para cada estado y cada tiempo, la probabilidad del mejor camino que llega ahí y de dónde vino.

El cálculo llena una rejilla de izquierda a derecha, una columna por tiempo. Al terminar, se elige el mejor estado final y se recorren hacia atrás las flechas guardadas. Es el mismo principio que encuentra la ruta más corta en un mapa: la mejor ruta a un destino contiene la mejor ruta a cada punto intermedio.

## Definición

:::definicion[Algoritmo de Viterbi]
Para un modelo $\lambda = (\pi, \mathbf{A}, \mathbf{B})$ y observaciones $o_{1:T}$, en escala logarítmica:

1. Inicio: $\delta_1(j) = \log \pi_j + \log b_j(o_1)$.
2. Recursión, para $t = 2, \dots, T$:
$$
\delta_t(j) = \log b_j(o_t) + \max_i \big[\delta_{t-1}(i) + \log a_{ij}\big], \qquad \psi_t(j) = \arg\max_i \big[\delta_{t-1}(i) + \log a_{ij}\big].
$$
3. Final: $\hat{x}_T = \arg\max_j \delta_T(j)$ y $\log P(\hat{x}_{1:T}, o_{1:T}) = \max_j \delta_T(j)$.
4. Retroceso, para $t = T - 1, \dots, 1$: $\hat{x}_t = \psi_{t+1}(\hat{x}_{t+1})$.
:::

El resultado $\hat{x}_{1:T} = \arg\max_{x_{1:T}} P(x_{1:T} \mid o_{1:T})$ es el estimador de máxima probabilidad a posteriori del camino completo.

:::nota[Qué significa cada símbolo]
- $\delta_t(j)$: logaritmo de la probabilidad del mejor camino que termina en el estado $j$ en el tiempo $t$, junto con las observaciones hasta $t$.
- $\psi_t(j)$: mejor estado anterior para llegar a $j$ en $t$ (el apuntador).
- $\hat{x}_t$: estado del camino de Viterbi en el tiempo $t$.
- $\pi_j$, $a_{ij}$, $b_j(o_t)$: ley inicial, transiciones y emisiones.
- $\arg\max$: valor del índice que alcanza el máximo.
- $T$: longitud de la secuencia; $N$: número de estados.
:::

## Cómo usar la visualización

La rejilla tiene una fila por estado y una columna por tiempo. En la primera fase se llena una columna por paso: la intensidad de cada nodo refleja su $\delta_t(j)$ frente al otro estado, y las líneas grises son los apuntadores $\psi$ al mejor predecesor. En la segunda fase, el retroceso sigue los apuntadores desde el final y dibuja el camino de Viterbi en color. La tira inferior compara el estado real, el camino de Viterbi y el estado más probable en cada tiempo según forward-backward. El panel da los aciertos de cada uno.

Se elige el escenario y el número de observaciones.

Experimentos sugeridos:

- En el casino, observa que el camino de Viterbi forma bloques largos de un mismo dado, como los periodos reales.
- Compara los aciertos de Viterbi con los del estado más probable en cada tiempo: suelen ser parecidos, pero no idénticos.
- Observa en la rejilla que muchos apuntadores convergen hacia atrás en un solo camino antes del final.

## Ejemplo

En el modelo del clima, con $\pi = (0.4, 0.6)$ para (soleado, lluvioso), transiciones $\begin{pmatrix} 0.6 & 0.4 \\ 0.3 & 0.7 \end{pmatrix}$ y emisiones $(0.6, 0.3, 0.1)$ y $(0.1, 0.4, 0.5)$ para (caminar, tiendas, limpiar), se observa caminar, tiendas, limpiar. Se trabaja con probabilidades en vez de logaritmos.

1. Día 1: soleado $0.4 \cdot 0.6 = 0.24$; lluvioso $0.6 \cdot 0.1 = 0.06$.
2. Día 2, soleado: $0.3 \cdot \max(0.24 \cdot 0.6,\ 0.06 \cdot 0.3) = 0.3 \cdot 0.144 = 0.0432$, viene de soleado. Lluvioso: $0.4 \cdot \max(0.24 \cdot 0.4,\ 0.06 \cdot 0.7) = 0.4 \cdot 0.096 = 0.0384$, viene de soleado.
3. Día 3, soleado: $0.1 \cdot \max(0.0432 \cdot 0.6,\ 0.0384 \cdot 0.3) = 0.00259$. Lluvioso: $0.5 \cdot \max(0.0432 \cdot 0.4,\ 0.0384 \cdot 0.7) = 0.5 \cdot 0.02688 = 0.01344$, viene de lluvioso.
4. El mejor final es lluvioso con $0.01344$; retrocediendo: día 2 lluvioso, día 1 soleado.
5. El camino más probable es soleado, lluvioso, lluvioso, con probabilidad conjunta $0.01344$, el 40 % de la verosimilitud total $0.0336$.

:::figura[El ejemplo del clima en una secuencia de 12 días: la rejilla se llena columna por columna y el retroceso traza el camino más probable de días soleados y lluviosos.]{componente="HMMViz"}
```yaml
modo: viterbi
escenario: clima
pasos: 12
```
:::

## Propiedades

- **Costo lineal en $T$.** $O(N^2 T)$ operaciones y $O(NT)$ memoria para los apuntadores.
- **Escala logarítmica.** Sumar logaritmos en vez de multiplicar probabilidades evita el desbordamiento por números pequeños y no cambia el máximo.
- **Coherencia del camino.** El camino de Viterbi solo usa transiciones con probabilidad positiva, porque maximiza la probabilidad conjunta.
- **Convergencia de apuntadores.** Los caminos sobrevivientes suelen coincidir hacia atrás después de cierto retraso, lo que permite decodificar en línea con una ventana.

:::figura[Propiedad de coherencia: en 60 bases de ADN, el camino de Viterbi marca islas CpG como bloques continuos, sin saltar de un estado a otro en cada base.]{componente="HMMViz"}
```yaml
modo: viterbi
escenario: adn
pasos: 60
```
:::

## Errores comunes

- **Confundir el camino de Viterbi con la secuencia de estados más probables uno por uno.** El primero maximiza $P(x_{1:T} \mid o_{1:T})$; la segunda maximiza cada $P(X_t \mid o_{1:T})$ por separado. Pueden diferir, y la segunda puede incluir transiciones imposibles.
- **Leer $\max_j \delta_T(j)$ como la verosimilitud.** Es la probabilidad del mejor camino, no la suma sobre todos; en el ejemplo es 0.0134 contra 0.0336.
- **Esperar que el camino de Viterbi sea el real.** Es el más probable, pero en problemas con emisiones parecidas falla en una fracción grande de los tiempos.

:::figura[Error común: el camino de Viterbi y los estados más probables uno por uno no son lo mismo. En 60 tiros del casino, compara las dos filas inferiores con el estado real.]{componente="HMMViz"}
```yaml
modo: viterbi
escenario: casino
pasos: 60
semilla: 42
```
:::

## Conexiones

Decodifica el [[modelo-oculto-de-markov]] y es la versión con máximos del [[algoritmo-forward-backward]], que usa sumas. Busca el máximo a posteriori de un camino, como el [[teorema-de-bayes]] lo hace para un parámetro, y su variante con caminos decodificados sirve para estimar parámetros como alternativa al [[algoritmo-de-baum-welch]]. La rejilla es un caso de programación dinámica sobre el [[diagrama-de-estados]].

## Formulario

:::formula[Inicio]
$$
\delta_1(j) = \log \pi_j + \log b_j(o_1)
$$

- $\delta_1(j)$: puntaje del estado $j$ en el primer tiempo.
- $\pi_j$: probabilidad inicial; $b_j(o_1)$: emisión de la primera observación.
:::

:::formula[Recursión de Viterbi]
$$
\delta_t(j) = \log b_j(o_t) + \max_i \big[\delta_{t-1}(i) + \log a_{ij}\big]
$$

- $\delta_t(j)$: log-probabilidad del mejor camino que termina en $j$ en el tiempo $t$.
- $a_{ij}$: probabilidad de transición; $b_j(o_t)$: probabilidad de emisión.
- $\max_i$: máximo sobre el estado anterior.
:::

:::formula[Apuntador]
$$
\psi_t(j) = \arg\max_i \big[\delta_{t-1}(i) + \log a_{ij}\big]
$$

- $\psi_t(j)$: mejor estado anterior para llegar a $j$ en $t$.
:::

:::formula[Retroceso]
$$
\hat{x}_T = \arg\max_j \delta_T(j), \qquad \hat{x}_t = \psi_{t+1}(\hat{x}_{t+1})
$$

- $\hat{x}_t$: estado del camino más probable en el tiempo $t$.
- $T$: último tiempo.
:::

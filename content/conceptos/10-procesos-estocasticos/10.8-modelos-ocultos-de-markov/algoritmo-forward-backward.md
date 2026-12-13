---
id: algoritmo-forward-backward
titulo: Algoritmo forward-backward
titulo_en: Forward-backward algorithm
alias:
  - algoritmo hacia adelante y hacia atrás
  - algoritmo forward
  - filtrado y suavizado en HMM
modulo: 10
submodulo: '10.8'
orden: 2
nivel: avanzado
prerrequisitos:
  - modelo-oculto-de-markov
  - teorema-de-bayes
etiquetas:
  - modelos ocultos de Markov
  - filtrado
  - suavizado
  - programación dinámica
resumen: >
  Calcula por recursión la verosimilitud de las observaciones de un HMM y la probabilidad de cada estado
  oculto, filtrada con el pasado y suavizada con toda la secuencia, en O(N^2 T) operaciones.
formula: '\gamma_t(i) = P(X_t = i \mid o_{1:T}) = \frac{\alpha_t(i)\, \beta_t(i)}{\sum_j \alpha_t(j)\, \beta_t(j)}'
visualizacion:
  componente: HMMViz
  parametros:
    modo: forward-backward
    escenario: casino
    pasos: 60
    semilla: 23
referencias:
  - clave: bishop
  - clave: murphy
publicado: true
---

## Intuición

En el casino con un dado cargado, un observador quiere saber, tiro por tiro, la probabilidad de que el dado en la mesa sea el cargado. Puede hacerlo mientras el juego avanza: con cada tiro actualiza su creencia usando el teorema de Bayes, después de moverla un paso con la matriz de transición. Esa es la pasada hacia adelante, y lo que produce se llama probabilidad filtrada: usa solo los tiros pasados y el actual.

Si el observador espera al final de la noche y revisa toda la secuencia, puede hacerlo mejor. Un seis aislado en el tiro 20 se interpreta distinto si los tiros 21 a 25 también fueron seises. La pasada hacia atrás recorre la secuencia desde el final y resume cuánto apoyan los tiros futuros a cada estado. Al combinar las dos pasadas se obtiene la probabilidad suavizada, que usa toda la información.

Las dos pasadas evitan sumar sobre todos los caminos ocultos posibles. En lugar de $2^{60}$ caminos, cada tiempo se actualiza con unas pocas multiplicaciones, porque toda la información relevante del pasado cabe en un vector de $N$ probabilidades.

## Definición

:::definicion[Variables hacia adelante y hacia atrás]
Para un modelo $\lambda = (\pi, \mathbf{A}, \mathbf{B})$ y observaciones $o_{1:T}$:
$$
\alpha_t(i) = P(o_{1:t}, X_t = i), \qquad \beta_t(i) = P(o_{t+1:T} \mid X_t = i).
$$
Se calculan con las recursiones
$$
\alpha_1(i) = \pi_i\, b_i(o_1), \qquad \alpha_{t}(j) = b_j(o_{t}) \sum_{i=1}^{N} \alpha_{t-1}(i)\, a_{ij},
$$
$$
\beta_T(i) = 1, \qquad \beta_t(i) = \sum_{j=1}^{N} a_{ij}\, b_j(o_{t+1})\, \beta_{t+1}(j).
$$
:::

Con ellas, la verosimilitud es $P(o_{1:T}) = \sum_i \alpha_T(i)$, la probabilidad filtrada es $P(X_t = i \mid o_{1:t}) = \alpha_t(i)/\sum_j \alpha_t(j)$ y la suavizada es
$$
\gamma_t(i) = P(X_t = i \mid o_{1:T}) = \frac{\alpha_t(i)\, \beta_t(i)}{\sum_j \alpha_t(j)\, \beta_t(j)}.
$$
En la práctica se normaliza $\alpha_t$ en cada paso para evitar que los números se vuelvan demasiado pequeños; las constantes de normalización $c_t = P(o_t \mid o_{1:t-1})$ dan $\log P(o_{1:T}) = \sum_t \log c_t$.

:::nota[Qué significa cada símbolo]
- $\alpha_t(i)$: probabilidad de las observaciones hasta $t$ y de estar en el estado $i$ en $t$.
- $\beta_t(i)$: probabilidad de las observaciones posteriores a $t$ si en $t$ se está en $i$.
- $\gamma_t(i)$: probabilidad suavizada del estado $i$ en $t$ dada toda la secuencia.
- $\pi_i$, $a_{ij}$, $b_j(k)$: ley inicial, transiciones y emisiones del modelo.
- $o_t$: observación en $t$; $o_{1:t}$, observaciones del 1 al $t$.
- $N$: número de estados; $T$: longitud de la secuencia.
- $c_t$: constante de normalización, la probabilidad predictiva de $o_t$.
:::

## Cómo usar la visualización

La tira superior muestra el estado real, las observaciones y dos filas de probabilidades: la filtrada, que se llena de izquierda a derecha durante la pasada hacia adelante, y la suavizada, que se llena de derecha a izquierda durante la pasada hacia atrás. La altura de cada columna es la probabilidad del segundo estado. La gráfica inferior traza ambas curvas contra el estado real en escalón. El panel muestra la verosimilitud acumulada y el porcentaje de aciertos de cada probabilidad.

Se elige el escenario y el número de observaciones.

Experimentos sugeridos:

- En el casino, observa que la curva filtrada reacciona tarde al inicio de un periodo cargado y la suavizada lo anticipa.
- Compara los porcentajes de aciertos: la suavizada acierta más que la filtrada.
- Cambia al ADN y observa que las probabilidades suben despacio, porque cada base aporta poca evidencia.

## Ejemplo

Clima oculto (soleado, lluvioso) con $\pi = (0.4, 0.6)$, $a = \begin{pmatrix} 0.6 & 0.4 \\ 0.3 & 0.7 \end{pmatrix}$ y emisiones para (caminar, tiendas, limpiar) de $(0.6, 0.3, 0.1)$ con sol y $(0.1, 0.4, 0.5)$ con lluvia. Se observa caminar, tiendas, limpiar.

1. $\alpha_1 = (0.4 \cdot 0.6,\ 0.6 \cdot 0.1) = (0.24, 0.06)$; normalizada, $(0.8, 0.2)$ y $c_1 = 0.30$.
2. Predicción del día 2: $(0.8 \cdot 0.6 + 0.2 \cdot 0.3,\ 0.8 \cdot 0.4 + 0.2 \cdot 0.7) = (0.54, 0.46)$.
3. Corrección con tiendas: $(0.54 \cdot 0.3,\ 0.46 \cdot 0.4) = (0.162, 0.184)$; $c_2 = 0.346$ y la filtrada es $(0.468, 0.532)$.
4. El día 3, con limpiar, $c_3 = 0.324$ y la filtrada es $(0.136, 0.864)$. La verosimilitud es $0.30 \cdot 0.346 \cdot 0.324 = 0.0336$.
5. Con la pasada hacia atrás, la probabilidad suavizada de lluvia el día 2 sube de 0.532 a 0.624, porque el día 3 se limpió la casa, lo que sugiere lluvia persistente.

:::figura[El ejemplo del clima con 20 días: la fila suavizada aprovecha los días siguientes y se separa de la filtrada cuando la actividad del día siguiente cambia la interpretación.]{componente="HMMViz"}
```yaml
modo: forward-backward
escenario: clima
pasos: 20
```
:::

## Propiedades

- **Costo lineal en $T$.** Cada pasada cuesta $O(N^2 T)$, contra $O(N^T)$ de la suma directa.
- **Filtrado en línea.** La pasada hacia adelante se puede correr conforme llegan los datos; la suavizada requiere la secuencia completa.
- **Suavizado no peor.** La suavizada condiciona en más información, así que en promedio acierta más el estado real que la filtrada.
- **Insumo de Baum-Welch.** Las $\gamma_t(i)$ y las probabilidades conjuntas $\xi_t(i, j)$ de dos tiempos consecutivos son el paso E del algoritmo de Baum-Welch.

:::figura[Propiedad de costo lineal: con 100 bases de ADN las dos pasadas se calculan en un instante, aunque hay 2 a la 100 caminos ocultos.]{componente="HMMViz"}
```yaml
modo: forward-backward
escenario: adn
pasos: 100
```
:::

## Errores comunes

- **Confundir filtrada con suavizada.** La filtrada responde "qué dado hay ahora, con lo visto hasta ahora"; la suavizada, "qué dado hubo, sabiendo toda la noche". Para decisiones en tiempo real solo sirve la filtrada.
- **No normalizar.** Sin escalamiento, $\alpha_t$ cae como $c^t$ y con unas cuantas centenas de tiempos se vuelve cero en aritmética de punto flotante.
- **Tomar el estado más probable en cada tiempo como un camino coherente.** La secuencia de estados más probables uno por uno puede incluir transiciones con probabilidad cero; el camino más probable en conjunto lo da Viterbi.

:::figura[Error común: confundir filtrada y suavizada. En 30 tiros del casino, la filtrada tarda varios tiros en reconocer el dado cargado; la suavizada marca antes el inicio del periodo.]{componente="HMMViz"}
```yaml
modo: forward-backward
escenario: casino
pasos: 30
semilla: 28
```
:::

## Conexiones

Resuelve el problema de evaluación y filtrado del [[modelo-oculto-de-markov]] aplicando en cada paso el [[teorema-de-bayes]] y la [[ley-de-probabilidad-total]] con la [[matriz-de-transicion]]. Sus probabilidades alimentan el [[algoritmo-de-baum-welch]], y su contraparte para el camino más probable es el [[algoritmo-de-viterbi]]. Con estados continuos y ruido gaussiano la misma recursión es el filtro de Kalman, y en el caso general se aproxima con el [[filtro-de-particulas]].

## Formulario

:::formula[Recursión hacia adelante]
$$
\alpha_1(i) = \pi_i\, b_i(o_1), \qquad \alpha_t(j) = b_j(o_t) \sum_{i=1}^{N} \alpha_{t-1}(i)\, a_{ij}
$$

- $\alpha_t(j)$: probabilidad de $o_{1:t}$ y de $X_t = j$.
- $\pi_i$: probabilidad inicial; $a_{ij}$: transición; $b_j(o_t)$: emisión.
- $N$: número de estados.
:::

:::formula[Recursión hacia atrás]
$$
\beta_T(i) = 1, \qquad \beta_t(i) = \sum_{j=1}^{N} a_{ij}\, b_j(o_{t+1})\, \beta_{t+1}(j)
$$

- $\beta_t(i)$: probabilidad de $o_{t+1:T}$ dado $X_t = i$.
- $a_{ij}$, $b_j(o_{t+1})$: transición y emisión.
- $T$: último tiempo.
:::

:::formula[Probabilidad suavizada]
$$
\gamma_t(i) = \frac{\alpha_t(i)\, \beta_t(i)}{\sum_j \alpha_t(j)\, \beta_t(j)}
$$

- $\gamma_t(i)$: probabilidad de $X_t = i$ dadas todas las observaciones.
- $\alpha_t$, $\beta_t$: variables hacia adelante y hacia atrás.
:::

:::formula[Verosimilitud con escalamiento]
$$
\log P(o_{1:T}) = \sum_{t=1}^{T} \log c_t, \qquad c_t = P(o_t \mid o_{1:t-1})
$$

- $c_t$: constante que normaliza $\alpha_t$; es la probabilidad predictiva de la observación $t$.
- $T$: longitud de la secuencia.
:::

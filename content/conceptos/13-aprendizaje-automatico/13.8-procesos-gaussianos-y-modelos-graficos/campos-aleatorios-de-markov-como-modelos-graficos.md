---
id: campos-aleatorios-de-markov-como-modelos-graficos
titulo: Campos aleatorios de Markov como modelos gráficos
titulo_en: Markov random fields as graphical models
alias:
  - MRF
  - modelo gráfico no dirigido
  - red de Markov
  - modelo de Ising
modulo: 13
submodulo: '13.8'
orden: 9
nivel: avanzado
prerrequisitos:
  - modelos-graficos-probabilisticos
etiquetas:
  - modelos gráficos
  - grafos no dirigidos
  - potenciales
  - función de partición
resumen: >
  Un campo aleatorio de Markov usa un grafo no dirigido y potenciales sobre grupos de vecinos. Sirve cuando
  las dependencias son simétricas, como pixeles vecinos que tienden a parecerse.
formula: 'P(\mathbf{x}) = \frac{1}{Z}\prod_{C}\psi_C(\mathbf{x}_C), \qquad Z = \sum_{\mathbf{x}}\prod_{C}\psi_C(\mathbf{x}_C)'
visualizacion:
  componente: GraphicalModelViz
  parametros:
    modo: mrf
    grafo: cadena
referencias:
  - clave: bishop
    capitulo: '8.3'
  - clave: murphy
publicado: true
---

## Intuición

En una imagen en blanco y negro con ruido, cada pixel tiende a tener el mismo color que sus vecinos, pero ninguno es la causa del otro: la relación es simétrica. Un grafo dirigido obligaría a escoger flechas arbitrarias. Un campo aleatorio de Markov conecta los vecinos con aristas sin dirección y asigna a cada grupo de vecinos un potencial, un número positivo que es grande para las combinaciones compatibles y pequeño para las que chocan.

La probabilidad de una imagen completa es el producto de los potenciales, dividido entre la suma de ese producto sobre todas las imágenes posibles, la función de partición. Los potenciales no son probabilidades: un potencial alto en una arista dice que esa combinación es preferida, pero el efecto final depende de todos los demás. Con un acoplamiento fuerte, las preferencias locales se propagan y los pixeles terminan pareciéndose.

## Definición

:::definicion[Campo aleatorio de Markov]
Sea $H$ un grafo no dirigido sobre las variables $X_1, \dots, X_n$. Un campo aleatorio de Markov asigna a cada clique $C$ un potencial $\psi_C(\mathbf{x}_C) \ge 0$ y define
$$
P(\mathbf{x}) = \frac{1}{Z}\prod_{C}\psi_C(\mathbf{x}_C), \qquad Z = \sum_{\mathbf{x}}\prod_{C}\psi_C(\mathbf{x}_C).
$$
En el caso de pares de pixeles binarios se usan potenciales de nodo $\phi_i(x_i)$ y de arista $\psi(x_i, x_j) = e^{J}$ si $x_i = x_j$ y $e^{-J}$ si no.
:::

Propiedad de Markov global: si todo camino entre $A$ y $B$ pasa por $S$, entonces $\mathbf{X}_A \perp\!\!\!\perp \mathbf{X}_B \mid \mathbf{X}_S$.

:::nota[Qué significa cada símbolo]
- $H$: grafo no dirigido; $X_i$: variables; $\mathbf{x}$: una asignación de todas.
- $C$: clique del grafo; $\mathbf{x}_C$: valores de sus variables.
- $\psi_C$: potencial; $\phi_i$: potencial de un nodo; $\psi(x_i, x_j)$: potencial de una arista.
- $J$: acoplamiento, que premia a los vecinos iguales cuando es positivo.
- $Z$: función de partición.
- $A$, $B$, $S$: conjuntos de nodos; $\mathbf{X}_A$: sus variables.
:::

## Cómo usar la visualización

Cuatro pixeles binarios forman una cadena $a - b - c - d$. El pixel $a$ prefiere el valor 1 con potencial $(1, 3)$ y el $d$ prefiere el 0 con $(2, 1)$; los del medio son neutros. Cada nodo muestra $P(x = 1)$, calculada exactamente sumando las 16 asignaciones. La reproducción aumenta el acoplamiento $J$ de 0 a 2.

Con $J = 0$ los pixeles son independientes: $P(a = 1) = 0.750$, los del medio 0.500 y $P(d = 1) = 0.333$, con $Z = 48$. Al subir $J$ las preferencias se mezclan: con $J = 2$ todos quedan entre 0.567 y 0.618, y la configuración con los cuatro en 1 pasa de 0.063 a 0.557.

## Ejemplo

Se calcula la función de partición y la marginal de $a$ con $J = 0$.

1. Sin acoplamiento, $\psi = 1$ en todas las aristas y $Z = \prod_i (\phi_i(0) + \phi_i(1)) = 4 \cdot 2 \cdot 2 \cdot 3 = 48$.
2. $P(a = 1) = 3/4 = 0.75$, la proporción de su propio potencial.
3. $P(\text{todos } 1) = (3 \cdot 1 \cdot 1 \cdot 1)/48 = 0.0625$.
4. Con $J = 1$, las asignaciones con vecinos iguales ganan un factor $e$ por arista y las distintas pierden uno; la suma de las 16 asignaciones da $Z = 163.38$ y $P(a = 1)$ baja a 0.690, arrastrado por el $d$.

:::figura[Los mismos cuatro pixeles en un ciclo, con a y d también vecinos: con J = 1 las marginales ya están entre 0.569 y 0.618, y con J = 2 las cuatro valen prácticamente 0.600.]{componente="GraphicalModelViz"}
```yaml
modo: mrf
grafo: ciclo
```
:::

## Propiedades

- **Hammersley-Clifford:** una distribución positiva cumple las independencias del grafo si y solo si se factoriza en potenciales sobre sus cliques.
- **Manto de Markov:** cada nodo es independiente del resto dados sus vecinos.
- **Función de partición:** calcular $Z$ exige sumar sobre todas las asignaciones, $2^n$ con variables binarias, y es el principal obstáculo computacional.
- **Modelo de Ising:** el caso de pixeles binarios con acoplamiento uniforme sobre una rejilla, que viene de la física estadística.

## Errores comunes

- **Leer los potenciales como probabilidades.** El potencial de $a$ prefiere el 1 en proporción $3 : 1$, pero su marginal depende de los vecinos.

:::figura[La cadena con acoplamiento inicial 1.5: P(a = 1) es 0.644, no el 0.75 que daría su propio potencial, porque el pixel d, que prefiere el 0, lo jala a través de la cadena.]{componente="GraphicalModelViz"}
```yaml
modo: mrf
grafo: cadena
acoplamiento: 1.5
```
:::

- **Olvidar la normalización global.** Cambiar un solo potencial cambia $Z$ y, con ello, la probabilidad de todas las asignaciones.
- **Suponer que se puede convertir un grafo dirigido en uno no dirigido sin perder información.** Al quitar las flechas de un colisionador hay que unir a los padres (moralización) y se pierde la independencia marginal entre ellos.

## Conexiones

Es la versión no dirigida de los [[modelos-graficos-probabilisticos]]. Su variante condicional son los [[campos-aleatorios-condicionales]], y sus marginales se calculan con [[propagacion-de-creencias]] o con [[eliminacion-de-variables]]. Comparte con el [[principio-de-maxima-entropia]] la forma exponencial de los potenciales.

## Formulario

:::formula[Distribución de Gibbs]
$$
P(\mathbf{x}) = \frac{1}{Z}\prod_{C}\psi_C(\mathbf{x}_C)
$$

- $C$: cliques; $\psi_C$: potenciales; $Z$: función de partición.
:::

:::formula[Potencial de arista con acoplamiento]
$$
\psi(x_i, x_j) = \begin{cases} e^{J} & x_i = x_j \\ e^{-J} & x_i \ne x_j \end{cases}
$$

- $J$: acoplamiento; $x_i$, $x_j$: valores de dos vecinos.
:::

:::formula[Función de partición]
$$
Z = \sum_{\mathbf{x}}\prod_{C}\psi_C(\mathbf{x}_C)
$$

- La suma recorre todas las asignaciones posibles $\mathbf{x}$.
:::

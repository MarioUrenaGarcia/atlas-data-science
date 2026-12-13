---
id: matriz-de-transicion
titulo: Matriz de transición
titulo_en: Transition matrix
alias:
  - matriz estocástica
  - matriz de probabilidades de transición
  - kernel de transición
modulo: 10
submodulo: '10.3'
orden: 2
nivel: intermedio
prerrequisitos:
  - propiedad-de-markov
  - matrices-estocasticas
etiquetas:
  - cadenas de Markov
  - matrices estocásticas
  - probabilidades de transición
  - álgebra lineal
resumen: >
  Matriz P cuya entrada pᵢⱼ es la probabilidad de pasar del estado i al j en un paso. Sus entradas son
  no negativas y cada renglón suma 1; junto con la distribución inicial determina la cadena.
formula: '\mathbf{P} = (p_{ij}), \quad p_{ij} = P(X_{n+1} = j \mid X_n = i), \quad p_{ij} \ge 0,\ \sum_j p_{ij} = 1'
visualizacion:
  componente: MarkovChainViz
  parametros:
    estados:
      - Baja
      - Media
      - Alta
    matriz:
      - [0.6, 0.3, 0.1]
      - [0.2, 0.6, 0.2]
      - [0.1, 0.3, 0.6]
    inicial: 0
referencias:
  - clave: norris
  - clave: karlin-taylor
publicado: true
---

## Intuición

Un estudio de movilidad social clasifica a las familias en ingreso bajo, medio o alto y observa a qué clase pertenecen sus hijos una generación después. El resultado se resume en una tabla de tres por tres: el renglón dice de dónde se parte y la columna a dónde se llega. Por ejemplo, de cada 100 familias de ingreso bajo, 60 tienen hijos en la misma clase, 30 suben a la media y 10 a la alta.

Esa tabla es la matriz de transición de una cadena de Markov. Cada renglón es una distribución de probabilidad sobre el siguiente estado, así que sus entradas son números entre 0 y 1 que suman 1. Leerla por renglones responde "¿qué le pasa a quien está aquí?"; leerla por columnas responde "¿de dónde llegan quienes terminan aquí?".

Lo notable es que esta tabla resume toda la dinámica. Multiplicar la matriz por sí misma da las probabilidades a dos generaciones; multiplicar un vector de proporciones por la matriz da cómo se reparte la población en la siguiente generación. Las preguntas sobre la cadena se vuelven preguntas de álgebra lineal.

## Definición

:::definicion[Matriz de transición]
Para una cadena de Markov homogénea con estados $S = \{1, \dots, m\}$, la matriz de transición es
$$
\mathbf{P} = (p_{ij})_{i,j \in S}, \qquad p_{ij} = P(X_{n+1} = j \mid X_n = i).
$$
Es una matriz **estocástica**: $p_{ij} \ge 0$ y $\sum_{j} p_{ij} = 1$ para cada renglón $i$.
:::

Si la distribución de $X_n$ es el vector fila $\boldsymbol{\mu}_n$, la de $X_{n+1}$ es
$$
\boldsymbol{\mu}_{n+1} = \boldsymbol{\mu}_n \mathbf{P}, \qquad \mu_{n+1}(j) = \sum_i \mu_n(i)\,p_{ij}.
$$

:::nota[Qué significa cada símbolo]
- $\mathbf{P}$: matriz de transición; renglón $i$, columna $j$.
- $p_{ij}$: probabilidad de ir de $i$ a $j$ en un paso.
- $S$: espacio de estados con $m$ elementos.
- $\sum_j p_{ij} = 1$: cada renglón es una distribución de probabilidad.
- $\boldsymbol{\mu}_n$: vector fila con las probabilidades de cada estado en el instante $n$.
- $\mu_n(i)$: probabilidad de estar en $i$ en el instante $n$.
:::

## Cómo usar la visualización

Una ficha salta entre los estados del diagrama siguiendo la matriz de transición. En el editor de la matriz se puede cambiar cualquier peso; cada renglón se normaliza para que sume 1 y la tabla normalizada se muestra al lado. Las barras comparan la frecuencia de visitas de la ficha, la distribución después de $n$ pasos y la distribución estacionaria.

Experimentos sugeridos:

- Observa la ficha durante unos pasos y verifica que desde Baja casi nunca salta directamente a Alta: ese peso es pequeño.
- Cambia el renglón de Alta a pesos 0, 0, 1 y observa que la ficha, una vez en Alta, ya no sale: el estado se vuelve absorbente.
- Iguala todos los pesos de todos los renglones y observa que las tres barras se vuelven iguales a 1/3.

## Ejemplo

Con la matriz de movilidad social

$$
\mathbf{P} = \begin{pmatrix} 0.6 & 0.3 & 0.1 \\ 0.2 & 0.6 & 0.2 \\ 0.1 & 0.3 & 0.6 \end{pmatrix}
$$

(renglones y columnas en el orden Baja, Media, Alta):

1. Cada renglón suma 1: $0.6 + 0.3 + 0.1 = 1$, $0.2 + 0.6 + 0.2 = 1$, $0.1 + 0.3 + 0.6 = 1$.
2. Si hoy la población se reparte como $\boldsymbol{\mu}_0 = (0.5, 0.3, 0.2)$, en la siguiente generación la proporción de clase media es $0.5 \cdot 0.3 + 0.3 \cdot 0.6 + 0.2 \cdot 0.3 = 0.15 + 0.18 + 0.06 = 0.39$.
3. El vector completo es $\boldsymbol{\mu}_1 = (0.38, 0.39, 0.23)$.
4. La probabilidad de que una familia de ingreso bajo tenga nietos de ingreso alto es la entrada (Baja, Alta) de $\mathbf{P}^2$: $0.6 \cdot 0.1 + 0.3 \cdot 0.2 + 0.1 \cdot 0.6 = 0.18$.

:::figura[El ejemplo de movilidad social: la ficha parte de Baja; la tabla normalizada es la matriz P del ejemplo.]{componente="MarkovChainViz"}
```yaml
estados:
  - Baja
  - Media
  - Alta
matriz:
  - [0.6, 0.3, 0.1]
  - [0.2, 0.6, 0.2]
  - [0.1, 0.3, 0.6]
inicial: 0
semilla: 12
```
:::

## Propiedades

- **Vector propio de unos.** $\mathbf{P}\mathbf{1} = \mathbf{1}$: el valor 1 es valor propio de toda matriz estocástica, y todos sus valores propios cumplen $|\lambda| \le 1$.
- **Potencias.** $\mathbf{P}^n$ es estocástica y su entrada $(i, j)$ es la probabilidad de ir de $i$ a $j$ en $n$ pasos.
- **Producto.** El producto de matrices estocásticas es estocástico.
- **Doblemente estocástica.** Si además las columnas suman 1, la distribución uniforme es estacionaria.
- **Casos extremos.** $\mathbf{P} = \mathbf{I}$ deja cada estado fijo; una matriz de permutación mueve la ficha de forma determinista.

:::figura[Propiedad de las matrices doblemente estocásticas: en un torneo de rotación de tres equipos con columnas que suman 1, las visitas se reparten por igual entre los tres estados.]{componente="MarkovChainViz"}
```yaml
estados:
  - Equipo 1
  - Equipo 2
  - Equipo 3
matriz:
  - [0.2, 0.5, 0.3]
  - [0.3, 0.2, 0.5]
  - [0.5, 0.3, 0.2]
inicial: 0
```
:::

:::figura[Caso extremo: una matriz de permutación mueve la ficha en un ciclo determinista; la distribución después de n pasos oscila aunque las frecuencias de visita tiendan a 1/3.]{componente="MarkovChainViz"}
```yaml
estados:
  - Turno A
  - Turno B
  - Turno C
matriz:
  - [0, 1, 0]
  - [0, 0, 1]
  - [1, 0, 0]
inicial: 0
```
:::

## Errores comunes

- **Leer la matriz por columnas.** En la convención usual, el renglón es el estado de origen y la columna el de destino; las columnas no tienen por qué sumar 1.
- **Multiplicar el vector por la derecha.** Con distribuciones como vectores fila se calcula $\boldsymbol{\mu}\mathbf{P}$; $\mathbf{P}\boldsymbol{\mu}^\top$ da otra cosa.
- **Confundir $\mathbf{P}^2$ con elevar cada entrada al cuadrado.** La probabilidad en dos pasos suma sobre los estados intermedios.

:::figura[Error común: renglones contra columnas. Con un renglón de Alta casi absorbente (0.05, 0.05, 0.9), la columna de Alta suma más de 1 y la ficha se acumula en Alta.]{componente="MarkovChainViz"}
```yaml
estados:
  - Baja
  - Media
  - Alta
matriz:
  - [0.6, 0.3, 0.1]
  - [0.2, 0.6, 0.2]
  - [0.05, 0.05, 0.9]
inicial: 0
```
:::

## Conexiones

Es una de las [[matrices-estocasticas]] que codifica la [[propiedad-de-markov]] homogénea. Su manipulación usa la [[multiplicacion-de-matrices-como-transformacion-lineal]], y la distribución estacionaria es un vector propio izquierdo, como se ve en [[valores-y-vectores-propios]]. La [[caminatas-aleatorias-en-grafos|caminata en un grafo]] tiene matriz $\mathbf{D}^{-1}\mathbf{A}$, y la [[ruina-del-jugador-como-proceso|ruina del jugador]] tiene una matriz con dos renglones absorbentes.

## Formulario

:::formula[Entrada de la matriz]
$$
p_{ij} = P(X_{n+1} = j \mid X_n = i)
$$

- $p_{ij}$: entrada del renglón $i$ y la columna $j$.
- $i$: estado de origen (renglón); $j$: estado de destino (columna).
- $X_n$: estado en el instante $n$.
:::

:::formula[Matriz estocástica]
$$
p_{ij} \ge 0, \qquad \sum_{j \in S} p_{ij} = 1
$$

- $p_{ij}$: probabilidades de transición.
- $S$: espacio de estados.
- Cada renglón es una distribución de probabilidad.
:::

:::formula[Evolución de la distribución]
$$
\boldsymbol{\mu}_{n+1} = \boldsymbol{\mu}_n \mathbf{P}
$$

- $\boldsymbol{\mu}_n$, $\boldsymbol{\mu}_{n+1}$: vectores fila de probabilidades en instantes consecutivos.
- $\mathbf{P}$: matriz de transición.
:::

:::formula[Vector de unos]
$$
\mathbf{P}\mathbf{1} = \mathbf{1}
$$

- $\mathbf{P}$: matriz de transición.
- $\mathbf{1}$: vector columna de unos; muestra que 1 es valor propio.
:::

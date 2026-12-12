---
id: distribucion-estacionaria
titulo: Distribución estacionaria
titulo_en: Stationary distribution
alias:
  - distribución invariante
  - distribución de equilibrio
  - vector propio izquierdo
modulo: 10
submodulo: '10.3'
orden: 15
nivel: intermedio
prerrequisitos:
  - distribucion-despues-de-n-pasos
  - irreducibilidad
etiquetas:
  - cadenas de Markov
  - equilibrio
  - vectores propios
  - largo plazo
resumen: >
  Distribución π que no cambia al dar un paso: πP = π con entradas no negativas que suman 1. En una
  cadena finita irreducible existe, es única y da la fracción de tiempo en cada estado.
formula: '\boldsymbol{\pi}\mathbf{P} = \boldsymbol{\pi}, \qquad \pi_j = \sum_i \pi_i\, p_{ij}, \qquad \sum_j \pi_j = 1'
visualizacion:
  componente: MarkovChainViz
  parametros:
    estados:
      - Centro
      - Universidad
      - Parque
    matriz:
      - [0.5, 0.3, 0.2]
      - [0.4, 0.4, 0.2]
      - [0.3, 0.3, 0.4]
    inicial: 2
referencias:
  - clave: norris
  - clave: ross-procesos
publicado: true
---

## Intuición

Un sistema de bicicletas compartidas tiene tres estaciones. Cada bicicleta que sale de una estación termina en alguna de las tres según los destinos de los usuarios. Si al inicio del día todas las bicicletas estuvieran en el Parque, en pocas horas se habrían repartido; después de un rato, la proporción en cada estación deja de cambiar aunque las bicicletas sigan moviéndose.

Esa proporción estable es la distribución estacionaria. No significa que las bicicletas se detengan, sino que en cada estación entran tantas como salen: el flujo neto es cero. Si el reparto es estacionario hoy, también lo será mañana.

La distribución estacionaria tiene una segunda lectura, sobre una sola bicicleta seguida durante mucho tiempo: la fracción del tiempo que pasa en cada estación se acerca a la misma distribución. Y una tercera: el tiempo medio que tarda en regresar a una estación es el inverso de su probabilidad estacionaria. Por eso es la herramienta principal para describir el comportamiento de largo plazo de una cadena.

## Definición

:::definicion[Distribución estacionaria]
Un vector fila $\boldsymbol{\pi} = (\pi_j)_{j \in S}$ es una distribución estacionaria de la cadena con matriz $\mathbf{P}$ si
$$
\pi_j \ge 0, \qquad \sum_{j \in S}\pi_j = 1, \qquad \boldsymbol{\pi}\mathbf{P} = \boldsymbol{\pi}.
$$
:::

Las ecuaciones $\pi_j = \sum_i \pi_i p_{ij}$ se llaman ecuaciones de balance global: lo que entra a $j$ en un paso es igual a lo que hay en $j$. Si $X_0 \sim \boldsymbol{\pi}$, entonces $X_n \sim \boldsymbol{\pi}$ para todo $n$.

:::teorema[Existencia y unicidad]
Una cadena finita e irreducible tiene una única distribución estacionaria, con $\pi_j > 0$ y $\pi_j = 1/m_j$, donde $m_j$ es el tiempo medio de regreso a $j$.
:::

:::nota[Qué significa cada símbolo]
- $\boldsymbol{\pi}$: vector fila de la distribución estacionaria.
- $\pi_j$: probabilidad estacionaria del estado $j$.
- $S$: espacio de estados.
- $\mathbf{P}$: matriz de transición; $p_{ij}$ sus entradas.
- $X_n$: estado en el instante $n$; $\sim$: tiene distribución.
- $m_j$: tiempo medio de regreso a $j$.
:::

## Cómo usar la visualización

Una bicicleta recorre las tres estaciones. Las barras comparan la frecuencia con la que ha estado en cada estación, la distribución después de $n$ pasos partiendo del Parque y la distribución estacionaria, punteada. El panel muestra $\boldsymbol{\pi}$ y la distancia de las otras dos distribuciones a ella. El editor permite cambiar los pesos de la matriz.

Experimentos sugeridos:

- Observa que la distribución después de $n$ pasos alcanza a la estacionaria en pocos pasos, mientras que las frecuencias de visita tardan más.
- Cambia el renglón del Parque a pesos 0.1, 0.1, 0.8 y observa que su probabilidad estacionaria crece.

## Ejemplo

Con la matriz de viajes (Centro, Universidad, Parque)
$$
\mathbf{P} = \begin{pmatrix} 0.5 & 0.3 & 0.2 \\ 0.4 & 0.4 & 0.2 \\ 0.3 & 0.3 & 0.4 \end{pmatrix}:
$$

1. La columna del Parque da $\pi_P = 0.2\pi_C + 0.2\pi_U + 0.4\pi_P$. Como $\pi_C + \pi_U = 1 - \pi_P$, queda $0.6\pi_P = 0.2(1 - \pi_P)$, de donde $\pi_P = 0.25$.
2. La columna de la Universidad: $\pi_U = 0.3\pi_C + 0.4\pi_U + 0.3\pi_P$, es decir $0.6\pi_U = 0.3\pi_C + 0.075$.
3. Con $\pi_C = 0.75 - \pi_U$: $0.6\pi_U = 0.225 - 0.3\pi_U + 0.075$, así que $\pi_U = 0.3/0.9 = 0.333$ y $\pi_C = 0.417$.
4. $\boldsymbol{\pi} = (5/12,\ 4/12,\ 3/12)$. Con 120 bicicletas, a largo plazo hay unas 50 en el Centro, 40 en la Universidad y 30 en el Parque.
5. Una bicicleta que sale del Parque regresa a él, en promedio, en $1/\pi_P = 4$ viajes.

:::figura[El ejemplo de las bicicletas: partiendo del Parque, las frecuencias se acercan a 5/12, 4/12 y 3/12.]{componente="MarkovChainViz"}
```yaml
estados:
  - Centro
  - Universidad
  - Parque
matriz:
  - [0.5, 0.3, 0.2]
  - [0.4, 0.4, 0.2]
  - [0.3, 0.3, 0.4]
inicial: 2
semilla: 30
```
:::

## Propiedades

- **Vector propio izquierdo.** $\boldsymbol{\pi}$ es un vector propio izquierdo de $\mathbf{P}$ con valor propio 1, normalizado para sumar 1.
- **Dos estados.** Con $p_{12} = a$ y $p_{21} = b$, $\boldsymbol{\pi} = \big(b/(a+b),\ a/(a+b)\big)$.
- **Doblemente estocástica.** Si las columnas suman 1, la uniforme es estacionaria.
- **No unicidad.** Con varias clases cerradas hay infinitas distribuciones estacionarias, mezclas de las de cada clase.
- **Tiempo de regreso.** $\pi_j = 1/m_j$ en cadenas irreducibles recurrentes positivas.

:::figura[Propiedad de dos estados: una máquina que falla con probabilidad 0.1 y se repara con 0.3 está funcionando 0.3/0.4 = 75 % del tiempo.]{componente="MarkovChainViz"}
```yaml
estados:
  - Funciona
  - Falla
matriz:
  - [0.9, 0.1]
  - [0.3, 0.7]
inicial: 1
```
:::

:::figura[Propiedad de no unicidad: dos parejas de estados sin comunicación entre sí; la ficha se queda en la pareja donde empezó y la distribución límite depende del inicio.]{componente="MarkovChainViz"}
```yaml
estados:
  - Norte A
  - Norte B
  - Sur A
  - Sur B
matriz:
  - [0.5, 0.5, 0, 0]
  - [0.5, 0.5, 0, 0]
  - [0, 0, 0.5, 0.5]
  - [0, 0, 0.5, 0.5]
inicial: 0
```
:::

## Errores comunes

- **Resolver $\mathbf{P}\boldsymbol{\pi}^\top = \boldsymbol{\pi}^\top$.** Eso da un vector propio derecho, que para una matriz estocástica es el vector de unos.
- **Olvidar la normalización.** Las ecuaciones $\boldsymbol{\pi}\mathbf{P} = \boldsymbol{\pi}$ tienen una ecuación redundante; se reemplaza por $\sum_j \pi_j = 1$.
- **Creer que estacionaria significa que la cadena se detiene.** La cadena sigue moviéndose; lo que no cambia es la distribución.

:::figura[Error común: la cadena no se detiene. En un torneo de ajedrez con tres jugadores que se turnan la mesa, la ficha sigue saltando aunque las frecuencias ya estén en equilibrio.]{componente="MarkovChainViz"}
```yaml
estados:
  - Ana
  - Beto
  - Carla
matriz:
  - [0.2, 0.4, 0.4]
  - [0.5, 0.1, 0.4]
  - [0.3, 0.5, 0.2]
inicial: 0
```
:::

## Conexiones

Es el punto fijo de la [[distribucion-despues-de-n-pasos]], existe y es única con [[irreducibilidad]], y se calcula como en [[valores-y-vectores-propios]] o con el [[metodo-de-la-potencia]]. En las [[caminatas-aleatorias-en-grafos]] es proporcional al grado, y en la [[recurrencia-positiva-y-nula]] se relaciona con el tiempo medio de regreso. Para matrices doblemente estocásticas entre las [[matrices-estocasticas]] es uniforme.

## Formulario

:::formula[Ecuación de equilibrio]
$$
\boldsymbol{\pi}\mathbf{P} = \boldsymbol{\pi}, \qquad \sum_{j \in S} \pi_j = 1
$$

- $\boldsymbol{\pi}$: distribución estacionaria, vector fila.
- $\mathbf{P}$: matriz de transición.
- $\pi_j$: probabilidad estacionaria de $j$.
- $S$: espacio de estados.
:::

:::formula[Balance global]
$$
\pi_j = \sum_{i \in S} \pi_i\, p_{ij}
$$

- $\pi_i$, $\pi_j$: probabilidades estacionarias.
- $p_{ij}$: probabilidad de transición de $i$ a $j$.
:::

:::formula[Dos estados]
$$
\boldsymbol{\pi} = \left(\frac{b}{a + b},\ \frac{a}{a + b}\right)
$$

- $a = p_{12}$: probabilidad de pasar del estado 1 al 2.
- $b = p_{21}$: probabilidad de pasar del estado 2 al 1.
:::

:::formula[Tiempo medio de regreso]
$$
\pi_j = \frac{1}{m_j}
$$

- $m_j$: tiempo medio de regreso a $j$.
- $\pi_j$: probabilidad estacionaria de $j$.
:::

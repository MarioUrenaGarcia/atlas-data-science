---
id: reversibilidad-y-balance-detallado
titulo: Reversibilidad y balance detallado
titulo_en: Reversibility and detailed balance
alias:
  - ecuaciones de balance detallado
  - cadena reversible
  - cadena invertida en el tiempo
modulo: 10
submodulo: '10.3'
orden: 19
nivel: intermedio
prerrequisitos:
  - distribucion-estacionaria
etiquetas:
  - cadenas de Markov
  - balance detallado
  - reversibilidad
  - flujos de probabilidad
resumen: >
  Una cadena es reversible si en equilibrio el flujo de i a j iguala al de j a i en cada par de estados:
  πᵢpᵢⱼ = πⱼpⱼᵢ. Si una distribución cumple esas ecuaciones, es estacionaria.
formula: '\pi_i\, p_{ij} = \pi_j\, p_{ji} \quad \text{para todos } i, j'
visualizacion:
  componente: MarkovAnalysis
  parametros:
    modo: reversibilidad
    estados:
      - Cámara A
      - Cámara B
      - Cámara C
    matriz:
      - [0.5, 0.5, 0]
      - [0.25, 0.5, 0.25]
      - [0, 0.5, 0.5]
    nombre: Laberinto en línea
    cadenas:
      - nombre: Circuito con sentido preferido
        matriz:
          - [0.1, 0.8, 0.1]
          - [0.1, 0.1, 0.8]
          - [0.8, 0.1, 0.1]
    pasos: 20000
referencias:
  - clave: norris
  - clave: karlin-taylor
publicado: true
---

## Intuición

Un ratón de laboratorio se mueve al azar entre tres cámaras conectadas en fila. Si se filma su recorrido durante horas y se proyecta la película al revés, no hay forma de notar la diferencia: el ratón pasa de A a B tantas veces como de B a A. En cambio, si las cámaras forman un circuito y el ratón prefiere girar en un sentido, la película proyectada al revés mostraría al ratón girando en el sentido contrario: la diferencia sería evidente.

La primera cadena es reversible y la segunda no, aunque ambas tienen una distribución estacionaria. La diferencia está en los flujos: en equilibrio, el número de saltos de $i$ a $j$ por unidad de tiempo es $\pi_i p_{ij}$. En una cadena reversible ese flujo es igual al de $j$ a $i$ en cada par de estados; en la otra, hay una corriente neta que circula.

Las ecuaciones de balance detallado son más fuertes que las de equilibrio global, pero también más fáciles de resolver: cada una relaciona solo dos estados. Por eso, cuando se sospecha que una cadena es reversible, se busca una distribución que las cumpla, y si existe, es la estacionaria.

## Definición

:::definicion[Balance detallado y reversibilidad]
Una distribución $\boldsymbol{\pi}$ satisface el **balance detallado** respecto a $\mathbf{P}$ si
$$
\pi_i\, p_{ij} = \pi_j\, p_{ji} \qquad \text{para todos } i, j \in S.
$$
Una cadena irreducible es **reversible** si su distribución estacionaria satisface el balance detallado.
:::

:::teorema[Balance detallado implica estacionaria]
Si $\boldsymbol{\pi}$ satisface el balance detallado, entonces $\boldsymbol{\pi}\mathbf{P} = \boldsymbol{\pi}$.
:::

:::demostracion
Sumando sobre $i$: $\sum_i \pi_i p_{ij} = \sum_i \pi_j p_{ji} = \pi_j \sum_i p_{ji} = \pi_j$.
:::

Si $X_0 \sim \boldsymbol{\pi}$, la cadena invertida en el tiempo tiene matriz $p^\ast_{ij} = \pi_j p_{ji}/\pi_i$; la cadena es reversible exactamente cuando $p^\ast_{ij} = p_{ij}$.

:::nota[Qué significa cada símbolo]
- $\pi_i$, $\pi_j$: probabilidades estacionarias de $i$ y $j$.
- $p_{ij}$: probabilidad de pasar de $i$ a $j$.
- $\pi_i p_{ij}$: flujo de probabilidad de $i$ a $j$ en equilibrio.
- $S$: espacio de estados.
- $\mathbf{P}$, $\boldsymbol{\pi}$: matriz de transición y distribución estacionaria.
- $p^\ast_{ij}$: probabilidad de transición de la cadena invertida en el tiempo.
:::

## Cómo usar la visualización

La cadena se simula durante miles de pasos y se cuentan los saltos en cada dirección. Para cada par de estados conectados, las barras azules son la frecuencia de saltos de $i$ a $j$ y las naranjas la de $j$ a $i$, con los flujos exactos $\pi_i p_{ij}$ y $\pi_j p_{ji}$ marcados. La fórmula de arriba compara los dos flujos del primer par. El panel indica si la cadena satisface el balance detallado.

El selector cambia entre el laberinto en línea y un circuito con sentido preferido.

Experimentos sugeridos:

- En el laberinto, observa que en cada par las dos barras tienen la misma altura.
- Cambia al circuito y observa que de A a B hay muchos más saltos que de B a A, aunque la estacionaria es uniforme.

## Ejemplo

El ratón está en tres cámaras en fila; desde A o C pasa a B con probabilidad 0.5, y desde B pasa a cada extremo con probabilidad 0.25.

1. Balance entre A y B: $\pi_A \cdot 0.5 = \pi_B \cdot 0.25$, así que $\pi_B = 2\pi_A$.
2. Balance entre B y C: $\pi_B \cdot 0.25 = \pi_C \cdot 0.5$, así que $\pi_C = \pi_B/2 = \pi_A$.
3. Normalizando, $\pi_A + 2\pi_A + \pi_A = 1$: $\boldsymbol{\pi} = (0.25,\ 0.5,\ 0.25)$.
4. Flujos: de A a B, $0.25 \cdot 0.5 = 0.125$; de B a A, $0.5 \cdot 0.25 = 0.125$. Iguales.
5. En el circuito con sentido preferido, la estacionaria es uniforme y el flujo de A a B es $\tfrac13 \cdot 0.8 = 0.267$, mientras que el de B a A es $\tfrac13 \cdot 0.1 = 0.033$: no es reversible.

:::figura[El ejemplo del ratón: en el laberinto en línea los saltos en cada dirección se igualan en 0.125.]{componente="MarkovAnalysis"}
```yaml
modo: reversibilidad
estados:
  - Cámara A
  - Cámara B
  - Cámara C
matriz:
  - [0.5, 0.5, 0]
  - [0.25, 0.5, 0.25]
  - [0, 0.5, 0.5]
pasos: 30000
```
:::

## Propiedades

- **Cadenas de nacimiento y muerte.** Toda cadena que solo se mueve a estados vecinos en una línea es reversible.
- **Caminatas en grafos.** La caminata simple en un grafo no dirigido es reversible con $\pi_v \propto \deg(v)$.
- **Criterio de Kolmogorov.** Una cadena es reversible si y solo si para todo ciclo $i_1, \dots, i_k, i_1$ el producto de probabilidades en un sentido iguala al producto en el otro.
- **Valores propios reales.** La matriz de una cadena reversible es semejante a una matriz simétrica, así que sus valores propios son reales.
- **Construcción de cadenas.** Los métodos de muestreo por cadenas de Markov fijan una distribución objetivo y diseñan transiciones que cumplen el balance detallado respecto a ella.

:::figura[Propiedad de las caminatas en grafos: un turista que recorre cuatro plazas conectadas al azar cumple el balance detallado en cada calle.]{componente="MarkovAnalysis"}
```yaml
modo: reversibilidad
estados:
  - Zócalo
  - Alameda
  - Mercado
  - Catedral
matriz:
  - [0, 1, 1, 1]
  - [1, 0, 1, 0]
  - [1, 1, 0, 0]
  - [1, 0, 0, 0]
pasos: 30000
```
:::

## Errores comunes

- **Creer que toda distribución estacionaria cumple el balance detallado.** El circuito con sentido preferido tiene estacionaria uniforme y flujos desiguales.
- **Resolver solo balance detallado en una cadena no reversible.** Las ecuaciones no tienen solución; hay que resolver el balance global $\boldsymbol{\pi}\mathbf{P} = \boldsymbol{\pi}$.
- **Pensar que reversible significa simétrica.** $p_{ij}$ y $p_{ji}$ pueden ser distintas; lo que se iguala son los flujos $\pi_i p_{ij}$ y $\pi_j p_{ji}$.

:::figura[Error común: estacionaria sin balance detallado. En el circuito, la estacionaria es uniforme pero los saltos de A a B superan con mucho a los de B a A.]{componente="MarkovAnalysis"}
```yaml
modo: reversibilidad
estados:
  - Cámara A
  - Cámara B
  - Cámara C
matriz:
  - [0.1, 0.8, 0.1]
  - [0.1, 0.1, 0.8]
  - [0.8, 0.1, 0.1]
pasos: 30000
```
:::

## Conexiones

Es una condición más fuerte que la de [[distribucion-estacionaria]] y se cumple en las [[caminatas-aleatorias-en-grafos]], donde la estacionaria es proporcional al grado. El criterio de los valores propios reales se apoya en el [[teorema-espectral]] para matrices simétricas, y la cadena invertida se obtiene con el [[teorema-de-bayes]] aplicado a dos instantes consecutivos.

## Formulario

:::formula[Balance detallado]
$$
\pi_i\, p_{ij} = \pi_j\, p_{ji}
$$

- $\pi_i$, $\pi_j$: probabilidades estacionarias.
- $p_{ij}$, $p_{ji}$: probabilidades de transición en cada sentido.
:::

:::formula[Balance global]
$$
\sum_{i \in S} \pi_i\, p_{ij} = \pi_j
$$

- $S$: espacio de estados.
- $\pi_j$: probabilidad estacionaria de $j$.
- $p_{ij}$: probabilidad de pasar de $i$ a $j$.
:::

:::formula[Cadena invertida en el tiempo]
$$
p^\ast_{ij} = \frac{\pi_j\, p_{ji}}{\pi_i}
$$

- $p^\ast_{ij}$: transición de $i$ a $j$ en la película al revés.
- $\pi_i$, $\pi_j$: probabilidades estacionarias.
- $p_{ji}$: transición original de $j$ a $i$.
:::

:::formula[Criterio de Kolmogorov]
$$
p_{i_1 i_2}\,p_{i_2 i_3}\cdots p_{i_k i_1} = p_{i_1 i_k}\,p_{i_k i_{k-1}}\cdots p_{i_2 i_1}
$$

- $i_1, \dots, i_k$: estados que forman un ciclo.
- Izquierda: probabilidad de recorrer el ciclo en un sentido; derecha, en el otro.
:::

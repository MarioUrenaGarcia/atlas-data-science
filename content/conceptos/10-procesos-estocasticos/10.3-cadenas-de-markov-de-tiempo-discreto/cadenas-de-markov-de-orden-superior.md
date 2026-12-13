---
id: cadenas-de-markov-de-orden-superior
titulo: Cadenas de Markov de orden superior
titulo_en: Higher-order Markov chains
alias:
  - cadena de orden k
  - modelo de n-gramas
  - estado ampliado
modulo: 10
submodulo: '10.3'
orden: 24
nivel: intermedio
prerrequisitos:
  - distribucion-estacionaria
etiquetas:
  - cadenas de Markov
  - memoria
  - estado ampliado
  - secuencias
resumen: >
  En una cadena de orden k el siguiente estado depende de los k anteriores. Tomando como estado el
  vector de los últimos k valores, se convierte en una cadena de Markov ordinaria sobre mᵏ estados.
formula: 'P(X_{n+1} = j \mid X_n, \dots, X_0) = P(X_{n+1} = j \mid X_n, \dots, X_{n-k+1}); \quad Y_n = (X_{n-k+1}, \dots, X_n)'
visualizacion:
  componente: MarkovAnalysis
  parametros:
    modo: orden-superior
    estados:
      - S
      - L
    nucleo:
      - [[0.9, 0.1], [0.4, 0.6]]
      - [[0.6, 0.4], [0.2, 0.8]]
    pasos: 5000
referencias:
  - clave: norris
  - clave: ross-procesos
publicado: true
---

## Intuición

En muchas ciudades las rachas de lluvia duran más de lo que un modelo de un solo día predice: después de dos días seguidos de lluvia, la probabilidad de un tercero es mayor que después de un solo día lluvioso. El clima de hoy no resume todo lo relevante; también importa el de ayer. Un modelo así no cumple la propiedad de Markov con los estados "sol" y "lluvia".

La solución es ampliar lo que se entiende por estado. Si el estado es la pareja (clima de ayer, clima de hoy), el paso siguiente depende solo de esa pareja y la propiedad de Markov se recupera. Las parejas posibles son cuatro: sol y sol, sol y lluvia, lluvia y sol, lluvia y lluvia. De la pareja (ayer, hoy) solo se puede pasar a una pareja que empiece con el clima de hoy.

Este truco es general: una dependencia de los últimos $k$ valores se convierte en una cadena ordinaria sobre vectores de longitud $k$. Es la idea de los modelos de texto por $n$-gramas, en los que la siguiente letra o palabra depende de las anteriores. El precio es el tamaño: con $m$ valores posibles hay $m^k$ estados ampliados.

## Definición

:::definicion[Cadena de orden k]
Un proceso $\{X_n\}$ con valores en $S$, $|S| = m$, es una cadena de Markov de orden $k$ si
$$
P(X_{n+1} = j \mid X_n, X_{n-1}, \dots, X_0) = P(X_{n+1} = j \mid X_n, \dots, X_{n-k+1}).
$$
:::

El proceso de vectores $Y_n = (X_{n-k+1}, \dots, X_n)$ es una cadena de Markov de primer orden sobre $S^k$, con transiciones
$$
P\big(Y_{n+1} = (i_2, \dots, i_k, j) \mid Y_n = (i_1, \dots, i_k)\big) = q(j \mid i_1, \dots, i_k),
$$
y probabilidad cero hacia cualquier vector que no empiece con $(i_2, \dots, i_k)$.

:::nota[Qué significa cada símbolo]
- $X_n$: valor del proceso en el instante $n$.
- $k$: orden, número de valores pasados que influyen.
- $S$: conjunto de valores; $m$ su número de elementos.
- $Y_n$: estado ampliado, vector de los últimos $k$ valores.
- $S^k$: conjunto de vectores de longitud $k$, con $m^k$ elementos.
- $i_1, \dots, i_k$: valores del estado ampliado actual.
- $j$: valor siguiente.
- $q(j \mid i_1, \dots, i_k)$: probabilidad del siguiente valor dados los $k$ anteriores, el núcleo de la cadena.
:::

## Cómo usar la visualización

Se genera una sucesión de climas, S (sol) y L (lluvia), con memoria de dos días; la cinta muestra los últimos valores. A la izquierda está la cadena ampliada sobre las parejas SS, SL, LS y LL, con una ficha que salta de pareja en pareja y la probabilidad estacionaria de cada una. A la derecha, para cada pareja, la frecuencia observada del clima siguiente comparada con el núcleo. La fórmula de arriba muestra la transición desde la pareja actual.

Experimentos sugeridos:

- Observa que desde la pareja SL solo se puede pasar a LS o a LL: la nueva pareja empieza con el clima de hoy.
- Deja correr la simulación y verifica que la frecuencia de lluvia tras LL se acerca a 0.8, mientras que tras SL es 0.6.

## Ejemplo

Un modelo de lluvia de orden 2 usa $q(L \mid S, S) = 0.1$, $q(L \mid S, L) = 0.6$, $q(L \mid L, S) = 0.4$ y $q(L \mid L, L) = 0.8$, donde el primer argumento es el clima de ayer.

1. Estados ampliados: SS, SL, LS, LL. Desde SS se va a SS con 0.9 o a SL con 0.1.
2. Desde SL (ayer sol, hoy lluvia) se va a LS con 0.4 o a LL con 0.6.
3. Resolviendo la estacionaria de la cadena ampliada: $\pi_{SS} = 6/11$, $\pi_{SL} = 1/11$, $\pi_{LS} = 1/11$, $\pi_{LL} = 3/11$.
4. Fracción de días con lluvia: $\pi_{SL} + \pi_{LL} = 4/11 = 0.364$.
5. Probabilidad de lluvia mañana sabiendo solo que hoy llueve: $\frac{\pi_{SL} q(L \mid S, L) + \pi_{LL} q(L \mid L, L)}{\pi_{SL} + \pi_{LL}} = \frac{0.6/11 + 2.4/11}{4/11} = 0.75$, un promedio que oculta la diferencia entre 0.6 y 0.8.

:::figura[El ejemplo de la lluvia: la frecuencia de lluvia tras LL se acerca a 0.8 y tras SL a 0.6; a largo plazo llueve 4 de cada 11 días.]{componente="MarkovAnalysis"}
```yaml
modo: orden-superior
estados:
  - S
  - L
nucleo:
  - [[0.9, 0.1], [0.4, 0.6]]
  - [[0.6, 0.4], [0.2, 0.8]]
pasos: 20000
```
:::

## Propiedades

- **Reducción a primer orden.** Toda cadena de orden $k$ es una cadena ordinaria sobre $S^k$; todas las herramientas de cadenas se aplican.
- **Crecimiento del espacio.** El número de estados ampliados es $m^k$ y el de parámetros $m^k(m - 1)$.
- **Matriz rala.** Desde cada estado ampliado solo hay $m$ destinos posibles.
- **Marginal estacionaria.** La fracción de tiempo de cada valor se obtiene sumando la estacionaria ampliada sobre los vectores que terminan en él.
- **Orden 1 como caso particular.** Si $q$ no depende de los valores más antiguos, la cadena es de orden 1.

:::figura[Propiedad de crecimiento del espacio: con tres valores, un texto de vocales A, E, O con memoria de dos letras tiene nueve estados ampliados.]{componente="MarkovAnalysis"}
```yaml
modo: orden-superior
estados:
  - A
  - E
  - O
nucleo:
  - [[0.1, 0.6, 0.3], [0.5, 0.2, 0.3], [0.4, 0.4, 0.2]]
  - [[0.3, 0.3, 0.4], [0.6, 0.1, 0.3], [0.2, 0.5, 0.3]]
  - [[0.5, 0.3, 0.2], [0.3, 0.4, 0.3], [0.2, 0.2, 0.6]]
pasos: 20000
```
:::

## Errores comunes

- **Usar un modelo de orden 1 cuando hay memoria.** Se promedian situaciones distintas, como en el ejemplo, donde 0.75 mezcla 0.6 y 0.8.
- **Permitir transiciones imposibles en la cadena ampliada.** De $(i_1, i_2)$ solo se puede ir a vectores que empiecen con $i_2$.
- **Subestimar el número de parámetros.** Con 27 letras y orden 3 hay $27^3 = 19683$ contextos, cada uno con 26 probabilidades libres.

:::figura[Error común: orden 1 con memoria oculta. Si el núcleo no depende del día anterior, todas las parejas que terminan igual tienen las mismas frecuencias; aquí sí dependen y las barras de SL y LL difieren.]{componente="MarkovAnalysis"}
```yaml
modo: orden-superior
estados:
  - S
  - L
nucleo:
  - [[0.9, 0.1], [0.4, 0.6]]
  - [[0.6, 0.4], [0.2, 0.8]]
pasos: 3000
semilla: 9
```
:::

## Conexiones

Extiende la [[propiedad-de-markov]] a memorias de varios pasos y, mediante el estado ampliado, reduce todo a cadenas ordinarias con [[distribucion-estacionaria]] y [[matriz-de-transicion]] propias. El conjunto $S^k$ es un [[producto-cartesiano]], y su tamaño $m^k$ se cuenta con el [[principio-del-producto]].

## Formulario

:::formula[Cadena de orden k]
$$
P(X_{n+1} = j \mid X_n, \dots, X_0) = P(X_{n+1} = j \mid X_n, \dots, X_{n-k+1})
$$

- $X_n$: valor en el instante $n$.
- $k$: orden de la memoria.
- $j$: valor siguiente.
:::

:::formula[Estado ampliado]
$$
Y_n = (X_{n-k+1}, \dots, X_n) \in S^k
$$

- $Y_n$: vector de los últimos $k$ valores.
- $S^k$: vectores de longitud $k$ con valores en $S$.
:::

:::formula[Transición ampliada]
$$
P\big(Y_{n+1} = (i_2, \dots, i_k, j) \mid Y_n = (i_1, \dots, i_k)\big) = q(j \mid i_1, \dots, i_k)
$$

- $i_1, \dots, i_k$: valores del estado ampliado actual.
- $j$: valor siguiente.
- $q$: núcleo de la cadena de orden $k$.
:::

:::formula[Número de estados y parámetros]
$$
|S^k| = m^k, \qquad \text{parámetros libres} = m^k(m - 1)
$$

- $m$: número de valores posibles.
- $k$: orden.
:::

:::formula[Marginal estacionaria]
$$
P(X = j) = \sum_{(i_1, \dots, i_{k-1})} \pi_{(i_1, \dots, i_{k-1}, j)}
$$

- $\boldsymbol{\pi}$: distribución estacionaria de la cadena ampliada; $\pi_{(i_1, \dots, i_k)}$ es su entrada para cada vector de estados.
- $j$: valor cuya frecuencia se calcula.
:::

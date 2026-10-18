---
id: propiedad-de-markov
titulo: Propiedad de Markov
titulo_en: Markov property
alias:
  - falta de memoria
  - cadena de Markov
  - proceso markoviano
modulo: 10
submodulo: '10.3'
orden: 1
nivel: intermedio
prerrequisitos:
  - proceso-estocastico
  - probabilidad-condicional
etiquetas:
  - cadenas de Markov
  - memoria
  - probabilidad condicional
  - procesos discretos
resumen: >
  Un proceso tiene la propiedad de Markov si, conocido el presente, el futuro es independiente del
  pasado: P(Xₙ₊₁ = j | Xₙ = i, Xₙ₋₁, ..., X₀) = P(Xₙ₊₁ = j | Xₙ = i).
formula: 'P(X_{n+1} = j \mid X_n = i, X_{n-1} = i_{n-1}, \dots, X_0 = i_0) = P(X_{n+1} = j \mid X_n = i)'
visualizacion:
  componente: MarkovAnalysis
  parametros:
    modo: memoria
    estados:
      - Sol
      - Nube
      - Lluvia
    matriz:
      - [0.7, 0.2, 0.1]
      - [0.3, 0.4, 0.3]
      - [0.2, 0.3, 0.5]
    nucleo:
      - [[0.9, 0.05, 0.05], [0.3, 0.4, 0.3], [0.2, 0.3, 0.5]]
      - [[0.5, 0.4, 0.1], [0.1, 0.8, 0.1], [0.2, 0.3, 0.5]]
      - [[0.7, 0.2, 0.1], [0.3, 0.4, 0.3], [0.05, 0.05, 0.9]]
referencias:
  - clave: norris
  - clave: ross-procesos
publicado: true
---

## Intuición

Para pronosticar el clima de mañana con un modelo sencillo basta saber el clima de hoy: si hoy está soleado, mañana probablemente también; si hoy llueve, aumenta la probabilidad de lluvia. En ese modelo, saber que ayer y antier también llovió no agrega información, porque todo lo relevante del pasado ya está resumido en el estado de hoy.

Esa es la propiedad de Markov: el presente contiene toda la información del pasado que sirve para predecir el futuro. No dice que el futuro sea independiente del pasado, sino que lo es una vez que se conoce el presente. Hoy depende de ayer y mañana depende de hoy, pero mañana no depende de ayer más allá de lo que ayer influyó en hoy.

La propiedad es una decisión de modelación, no una ley de la naturaleza. Un modelo de clima real tiene memoria más larga, por ejemplo en las rachas de sequía. Cuando hace falta, se amplía la definición del estado (incluyendo el clima de ayer, la temperatura, la temporada) hasta que la propiedad se cumpla. La ganancia es enorme: toda la dinámica queda descrita por una tabla de probabilidades de transición.

## Definición

:::definicion[Cadena de Markov de tiempo discreto]
Un proceso $\{X_n\}_{n \ge 0}$ con espacio de estados $S$ finito o numerable es una cadena de Markov si para todo $n \ge 0$ y todos los estados $i_0, \dots, i_{n-1}, i, j$ con $P(X_n = i, X_{n-1} = i_{n-1}, \dots, X_0 = i_0) > 0$,
$$
P(X_{n+1} = j \mid X_n = i, X_{n-1} = i_{n-1}, \dots, X_0 = i_0) = P(X_{n+1} = j \mid X_n = i).
$$
Es **homogénea** si esa probabilidad no depende de $n$; se escribe $p_{ij}$.
:::

Una consecuencia es la fórmula para la probabilidad de una trayectoria:
$$
P(X_0 = i_0, X_1 = i_1, \dots, X_n = i_n) = \mu_0(i_0)\, p_{i_0 i_1}\, p_{i_1 i_2} \cdots p_{i_{n-1} i_n},
$$
donde $\mu_0$ es la distribución inicial.

:::nota[Qué significa cada símbolo]
- $X_n$: estado de la cadena en el instante $n$.
- $S$: espacio de estados.
- $i_0, \dots, i_{n-1}$: estados del pasado.
- $i$: estado presente; $j$: estado siguiente.
- $p_{ij}$: probabilidad de pasar de $i$ a $j$ en un paso.
- $\mu_0(i_0)$: probabilidad de empezar en $i_0$.
- $P(\cdot \mid \cdot)$: probabilidad condicional.
:::

## Cómo usar la visualización

Dos procesos sobre los mismos estados (Sol, Nube, Lluvia) corren lado a lado: una cadena de Markov y un proceso cuyo siguiente estado depende también del anterior. Para el estado actual elegido, las barras muestran la frecuencia del siguiente estado separada según el estado anterior, con la probabilidad del modelo como línea punteada. Las cintas de colores muestran los últimos estados de cada proceso.

El selector fija el estado actual $X_n$. El panel reporta la brecha: la mayor diferencia entre las frecuencias condicionales al cambiar el estado anterior.

Experimentos sugeridos:

- Deja correr varios miles de pasos y observa que en la cadena de Markov los tres grupos de barras se igualan y la brecha baja hacia 0.
- En el proceso con memoria, con estado actual Sol, observa que la probabilidad de Sol mañana es mucho mayor si ayer también fue Sol: la brecha no desaparece.

## Ejemplo

Un modelo de clima diario usa la matriz de transición

| hoy \ mañana | Sol | Nube | Lluvia |
| --- | --- | --- | --- |
| Sol | 0.7 | 0.2 | 0.1 |
| Nube | 0.3 | 0.4 | 0.3 |
| Lluvia | 0.2 | 0.3 | 0.5 |

1. Hoy está nublado y ayer llovió. Por la propiedad de Markov, la probabilidad de lluvia mañana es $p_{\text{Nube},\text{Lluvia}} = 0.3$, sin importar el clima de ayer.
2. Probabilidad de la secuencia Sol, Sol, Nube, Lluvia empezando con Sol: $p_{SS}\,p_{SN}\,p_{NL} = 0.7 \cdot 0.2 \cdot 0.3 = 0.042$.
3. Probabilidad de lluvia pasado mañana si hoy hay sol, sumando sobre mañana: $0.7 \cdot 0.1 + 0.2 \cdot 0.3 + 0.1 \cdot 0.5 = 0.07 + 0.06 + 0.05 = 0.18$.
4. Si en los datos se observara que tras dos días de sol la probabilidad de sol es 0.9 y tras nube y luego sol es 0.5, el clima no cumpliría la propiedad con estos estados, y habría que incluir el día anterior en el estado.

:::figura[El ejemplo del clima: en la cadena de Markov, con estado actual Sol, las frecuencias de mañana se acercan a 0.7, 0.2 y 0.1 sea cual sea el clima de ayer; con el selector en Nube, la lluvia queda cerca de 0.3.]{componente="MarkovAnalysis"}
```yaml
modo: memoria
estados:
  - Sol
  - Nube
  - Lluvia
matriz:
  - [0.7, 0.2, 0.1]
  - [0.3, 0.4, 0.3]
  - [0.2, 0.3, 0.5]
nucleo:
  - [[0.9, 0.05, 0.05], [0.3, 0.4, 0.3], [0.2, 0.3, 0.5]]
  - [[0.5, 0.4, 0.1], [0.1, 0.8, 0.1], [0.2, 0.3, 0.5]]
  - [[0.7, 0.2, 0.1], [0.3, 0.4, 0.3], [0.05, 0.05, 0.9]]
pasos: 20000
```
:::

## Propiedades

- **Probabilidad de trayectorias.** La ley de la cadena queda determinada por $\mu_0$ y los $p_{ij}$, mediante el producto de probabilidades de transición.
- **Pasado y futuro condicionalmente independientes.** Dado $X_n$, el vector $(X_{n+1}, X_{n+2}, \dots)$ es independiente de $(X_0, \dots, X_{n-1})$.
- **Propiedad de Markov fuerte.** La misma independencia vale en un tiempo de paro $\tau$: dado $X_\tau = i$, el proceso después de $\tau$ es una cadena que arranca en $i$.
- **Ampliación del estado.** Un proceso con memoria de $k$ pasos se vuelve markoviano si el estado es el vector de los últimos $k$ valores.
- **Funciones de una cadena.** Una función $f(X_n)$ de una cadena de Markov, en general, no es markoviana.

:::figura[Propiedad de ampliación del estado: en un proceso de dos estados con memoria de dos pasos, la frecuencia de mañana dado hoy cambia según ayer; al usar pares de días como estado el proceso vuelve a ser de Markov.]{componente="MarkovAnalysis"}
```yaml
modo: memoria
estados:
  - Compra
  - No compra
matriz:
  - [0.6, 0.4]
  - [0.25, 0.75]
nucleo:
  - [[0.8, 0.2], [0.35, 0.65]]
  - [[0.4, 0.6], [0.15, 0.85]]
pasos: 20000
```
:::

## Errores comunes

- **Creer que la propiedad de Markov significa independencia entre instantes.** $X_{n+1}$ depende de $X_n$, y por medio de él de todo el pasado; lo que se pierde es la dependencia adicional.
- **Suponerla sin revisar los datos.** Si las frecuencias del siguiente estado cambian según el estado anterior, el modelo con esos estados no es de Markov.
- **Confundir homogeneidad con propiedad de Markov.** Una cadena puede ser de Markov con probabilidades que cambian con $n$, por ejemplo por temporada.

:::figura[Error común: memoria oculta. Con estado actual Sol, el proceso con memoria da sol mañana con probabilidad 0.9 si ayer hubo sol, 0.5 si ayer hubo nube y 0.7 si ayer llovió.]{componente="MarkovAnalysis"}
```yaml
modo: memoria
estados:
  - Sol
  - Nube
  - Lluvia
matriz:
  - [0.7, 0.2, 0.1]
  - [0.3, 0.4, 0.3]
  - [0.2, 0.3, 0.5]
nucleo:
  - [[0.9, 0.05, 0.05], [0.3, 0.4, 0.3], [0.2, 0.3, 0.5]]
  - [[0.5, 0.4, 0.1], [0.1, 0.8, 0.1], [0.2, 0.3, 0.5]]
  - [[0.7, 0.2, 0.1], [0.3, 0.4, 0.3], [0.05, 0.05, 0.9]]
pasos: 30000
semilla: 7
```
:::

## Conexiones

Es una condición sobre la [[probabilidad-condicional]] de un [[proceso-estocastico]] en tiempo discreto, y la [[regla-de-la-cadena-de-probabilidad]] da la fórmula del producto para trayectorias. La [[caminata-aleatoria-simple]] y la [[caminatas-aleatorias-en-grafos|caminata en un grafo]] son cadenas de Markov, y la versión fuerte se aplica en los [[tiempos-de-paro]]. La [[falacia-del-jugador]] es la creencia equivocada de que un proceso sin memoria la tiene.

## Formulario

:::formula[Propiedad de Markov]
$$
P(X_{n+1} = j \mid X_n = i, X_{n-1}, \dots, X_0) = P(X_{n+1} = j \mid X_n = i)
$$

- $X_n$: estado en el instante $n$; $X_{n-1}, \dots, X_0$: estados del pasado.
- $i$: estado presente; $j$: estado siguiente.
- $P(\cdot \mid \cdot)$: probabilidad condicional.
:::

:::formula[Probabilidad de transición homogénea]
$$
p_{ij} = P(X_{n+1} = j \mid X_n = i) \quad \text{para todo } n
$$

- $p_{ij}$: probabilidad de pasar de $i$ a $j$ en un paso, igual en todo instante $n$.
- $X_n$, $X_{n+1}$: estados en instantes consecutivos.
:::

:::formula[Probabilidad de una trayectoria]
$$
P(X_0 = i_0, \dots, X_n = i_n) = \mu_0(i_0) \prod_{k=1}^{n} p_{i_{k-1} i_k}
$$

- $i_0, \dots, i_n$: estados visitados.
- $\mu_0(i_0)$: probabilidad de empezar en $i_0$.
- $\prod$: producto de las transiciones sucesivas.
- $p_{i_{k-1} i_k}$: probabilidad del paso $k$.
:::

:::formula[Dos pasos]
$$
P(X_{n+2} = j \mid X_n = i) = \sum_{k \in S} p_{ik}\,p_{kj}
$$

- $i$, $j$: estados de partida y de llegada.
- $k$: estado intermedio; $S$: espacio de estados.
- $p_{ik}$, $p_{kj}$: probabilidades de cada paso.
:::

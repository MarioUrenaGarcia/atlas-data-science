---
id: caminatas-aleatorias-en-grafos
titulo: Caminatas aleatorias en grafos
titulo_en: Random walks on graphs
alias:
  - paseo aleatorio en una red
  - caminata simple en un grafo
modulo: 10
submodulo: '10.2'
orden: 9
nivel: basico
prerrequisitos:
  - caminata-aleatoria-simple
  - matrices-estocasticas
etiquetas:
  - grafos
  - redes
  - distribución estacionaria
  - grado de un nodo
resumen: >
  En cada paso la caminata salta del nodo actual a un vecino elegido al azar. En un grafo conexo, la
  fracción de tiempo en cada nodo tiende a su grado entre el doble del número de aristas.
formula: 'P(X_{n+1} = w \mid X_n = v) = \frac{\mathbf{1}\{v \sim w\}}{\deg(v)}, \qquad \pi_v = \frac{\deg(v)}{2m}'
visualizacion:
  componente: RandomWalkLab
  parametros:
    modo: grafo
    grafo: red-social
    inicial: 0
referencias:
  - clave: newman
  - clave: norris
publicado: true
---

## Intuición

Un rumor pasa de persona en persona dentro de un grupo de amigos: quien lo tiene se lo cuenta a uno de sus amigos al azar, y ese amigo hace lo mismo. Si se sigue el rumor durante mucho tiempo, ¿en manos de quién pasa más tiempo?

La respuesta es sorprendentemente sencilla: el tiempo que el rumor pasa con cada persona es proporcional a su número de amigos. Quien tiene cuatro amigos lo recibe el doble de veces que quien tiene dos, sin importar dónde estén en la red. La razón es que una persona con muchos amigos tiene muchas puertas de entrada: cada amistad es un canal por el que el rumor puede llegar.

Este modelo, una caminata aleatoria sobre un grafo, generaliza a la caminata en los enteros (que es una caminata en un grafo con forma de línea infinita) y aparece en muchas aplicaciones: la difusión de información en redes sociales, la exploración de páginas web, el muestreo de nodos en redes grandes y los algoritmos que ordenan nodos por importancia.

## Definición

:::definicion[Caminata aleatoria simple en un grafo]
Sea $G = (V, E)$ un grafo no dirigido con $m = |E|$ aristas y sin nodos aislados, y sea $\deg(v)$ el número de vecinos de $v$. La caminata aleatoria simple es la cadena de Markov $\{X_n\}$ en $V$ con
$$
P(X_{n+1} = w \mid X_n = v) = \frac{\mathbf{1}\{v \sim w\}}{\deg(v)}.
$$
:::

Su matriz de transición es $\mathbf{P} = \mathbf{D}^{-1}\mathbf{A}$, donde $\mathbf{A}$ es la matriz de adyacencia y $\mathbf{D}$ la matriz diagonal de grados. La distribución
$$
\pi_v = \frac{\deg(v)}{2m}
$$
es estacionaria: $\boldsymbol{\pi}\mathbf{P} = \boldsymbol{\pi}$. Si el grafo es conexo, es la única, y la fracción del tiempo que la caminata pasa en cada nodo converge a ella.

:::nota[Qué significa cada símbolo]
- $G = (V, E)$: grafo con conjunto de nodos $V$ y de aristas $E$.
- $m$: número de aristas.
- $v \sim w$: $v$ y $w$ son vecinos (hay una arista entre ellos).
- $\mathbf{1}\{v \sim w\}$: vale 1 si son vecinos y 0 si no.
- $\deg(v)$: grado de $v$, su número de vecinos.
- $X_n$: nodo en el que está la caminata en el paso $n$.
- $\mathbf{A}$: matriz de adyacencia; $\mathbf{D}$: matriz diagonal de grados.
- $\mathbf{P}$: matriz de transición.
- $\boldsymbol{\pi}$: distribución estacionaria, vector fila con entradas $\pi_v$.
:::

## Cómo usar la visualización

Una ficha amarilla salta entre los nodos del grafo; la última arista recorrida se resalta. El halo alrededor de cada nodo crece con su frecuencia de visitas. A la derecha, las barras muestran la frecuencia de visitas de cada nodo y el marcador azul, el valor $\deg(v)/2m$. La fórmula de arriba evalúa la distribución estacionaria en el nodo actual.

El selector cambia el grafo: un camino, una estrella, un ciclo y una pequeña red social.

Experimentos sugeridos:

- Con la red social, deja correr la simulación y observa que el nodo 4, con un solo amigo, es el menos visitado y los nodos 3 y 5, con cuatro, los más visitados.
- Con la estrella, observa que la ficha pasa por el centro uno de cada dos pasos: $\pi_{\text{centro}} = 5/10$.
- Con el ciclo, observa que todas las frecuencias tienden a 1/6 aunque la ficha alterna entre nodos pares e impares.

## Ejemplo

En una red de 8 personas con 11 amistades, los grados son 2, 3, 4, 1, 4, 3, 3, 2, que suman $22 = 2m$.

1. La persona 3 tiene 4 amigos: $\pi_3 = 4/22 = 0.182$.
2. La persona 4 tiene un solo amigo: $\pi_4 = 1/22 = 0.045$.
3. A largo plazo, el rumor pasa cuatro veces más tiempo con la persona 3 que con la persona 4.
4. El tiempo medio de regreso a un nodo es $1/\pi_v$: el rumor tarda en promedio 22 pasos en volver a la persona 4 y 5.5 en volver a la persona 3.
5. Verificación del balance: el flujo de 3 a 4 es $\pi_3 \cdot \tfrac14 = 1/22$ y el de 4 a 3 es $\pi_4 \cdot 1 = 1/22$; son iguales en cada arista.

:::figura[El ejemplo de la red de 8 personas: las frecuencias de visita se acercan a 2, 3, 4, 1, 4, 3, 3 y 2 veintidosavos.]{componente="RandomWalkLab"}
```yaml
modo: grafo
grafo: red-social
inicial: 3
```
:::

## Propiedades

- **Estacionaria proporcional al grado.** $\pi_v = \deg(v)/2m$; si el grafo es regular, es uniforme.
- **Reversibilidad.** $\pi_v P(v, w) = \pi_w P(w, v) = 1/(2m)$ para cada arista: el flujo en cada dirección es el mismo.
- **Tiempo de regreso.** El tiempo esperado para volver a $v$ partiendo de $v$ es $2m/\deg(v)$.
- **Periodicidad en grafos bipartitos.** Si el grafo es bipartito, como un ciclo par, la caminata alterna entre las dos partes y $P(X_n = v)$ no converge, aunque las frecuencias de visita sí.
- **Conexión con la caminata en los enteros.** La caminata simple simétrica es la caminata en el grafo con nodos $\mathbb{Z}$ y aristas entre enteros consecutivos.

:::figura[Propiedad de la estacionaria proporcional al grado: en la estrella, el centro tiene grado 5 y recibe la mitad de las visitas.]{componente="RandomWalkLab"}
```yaml
modo: grafo
grafo: estrella
inicial: 1
```
:::

:::figura[Propiedad de periodicidad: en el ciclo de 6 nodos la ficha alterna entre nodos pares e impares, pero las frecuencias tienden a 1/6.]{componente="RandomWalkLab"}
```yaml
modo: grafo
grafo: ciclo
inicial: 0
```
:::

## Errores comunes

- **Pensar que la caminata visita todos los nodos por igual.** Solo ocurre si todos tienen el mismo grado; en el camino de 6 nodos, los extremos reciben la mitad de visitas que los nodos internos.
- **Confundir la frecuencia de visitas con la probabilidad en un instante.** En un grafo bipartito la segunda oscila y no converge.
- **Olvidar que el grafo debe ser conexo.** Si tiene varias componentes, la caminata nunca sale de la suya y la distribución límite depende del punto de partida.

:::figura[Error común: visitas uniformes. En el camino de 6 nodos los extremos tienen grado 1 y reciben 1/10 de las visitas, los internos 1/5.]{componente="RandomWalkLab"}
```yaml
modo: grafo
grafo: camino
inicial: 0
```
:::

## Conexiones

Generaliza la [[caminata-aleatoria-simple]] a cualquier red. Su matriz de transición es una de las [[matrices-estocasticas]] y la distribución estacionaria es un vector propio izquierdo de valor propio 1, como se estudia en [[valores-y-vectores-propios]]; el [[metodo-de-la-potencia]] permite calcularla en redes grandes. El ordenamiento de páginas web por importancia se basa en una variante con saltos aleatorios.

## Formulario

:::formula[Probabilidad de transición]
$$
P(X_{n+1} = w \mid X_n = v) = \frac{\mathbf{1}\{v \sim w\}}{\deg(v)}
$$

- $X_n$: nodo en el paso $n$.
- $v$, $w$: nodos actual y siguiente.
- $\mathbf{1}\{v \sim w\}$: vale 1 si son vecinos y 0 si no.
- $\deg(v)$: grado de $v$.
:::

:::formula[Matriz de transición]
$$
\mathbf{P} = \mathbf{D}^{-1}\mathbf{A}
$$

- $\mathbf{P}$: matriz de transición.
- $\mathbf{A}$: matriz de adyacencia.
- $\mathbf{D}$: matriz diagonal de grados; $\mathbf{D}^{-1}$ su inversa.
:::

:::formula[Distribución estacionaria]
$$
\pi_v = \frac{\deg(v)}{2m}, \qquad \boldsymbol{\pi}\mathbf{P} = \boldsymbol{\pi}
$$

- $\pi_v$: fracción de tiempo a largo plazo en el nodo $v$.
- $\deg(v)$: grado de $v$.
- $m$: número de aristas; $2m = \sum_v \deg(v)$.
- $\boldsymbol{\pi}$: vector fila de la distribución estacionaria.
- $\mathbf{P}$: matriz de transición.
:::

:::formula[Tiempo medio de regreso]
$$
\mathbb{E}_v[\tau_v^+] = \frac{1}{\pi_v} = \frac{2m}{\deg(v)}
$$

- $\tau_v^+$: primer regreso a $v$.
- $\mathbb{E}_v$: esperanza partiendo de $v$.
- $\pi_v$: probabilidad estacionaria de $v$.
- $m$: número de aristas; $\deg(v)$: grado de $v$.
:::

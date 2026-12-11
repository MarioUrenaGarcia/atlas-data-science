---
id: propagacion-de-creencias
titulo: Propagación de creencias
titulo_en: Belief propagation
alias:
  - suma-producto
  - paso de mensajes
  - loopy belief propagation
  - algoritmo de Pearl
modulo: 13
submodulo: '13.8'
orden: 11
nivel: avanzado
prerrequisitos:
  - campos-aleatorios-de-markov-como-modelos-graficos
etiquetas:
  - inferencia
  - paso de mensajes
  - modelos gráficos
  - programación dinámica
resumen: >
  La propagación de creencias calcula marginales enviando mensajes entre nodos vecinos. En árboles es exacta
  tras tantas rondas como el diámetro; en grafos con ciclos es una aproximación que puede no converger.
formula: 'm_{i \to j}(x_j) \propto \sum_{x_i}\phi_i(x_i)\,\psi(x_i, x_j)\prod_{k \in N(i)\setminus j} m_{k \to i}(x_i)'
visualizacion:
  componente: GraphicalModelViz
  parametros:
    modo: propagacion
    grafo: cadena
referencias:
  - clave: bishop
    capitulo: '8.4'
  - clave: pearl
  - clave: murphy
publicado: true
---

## Intuición

En una fila de personas, cada una quiere saber cuántas hay en total, pero solo puede hablar con sus vecinos. La de un extremo le dice a la siguiente "conmigo, una"; esa le dice a la próxima "dos", y así hasta el otro extremo, y lo mismo en sentido contrario. Después de dos pasadas cada persona combina lo que oyó de cada lado con ella misma y conoce el total, sin que nadie haya visto la fila completa.

La propagación de creencias hace lo mismo con probabilidades. Cada nodo envía a cada vecino un mensaje que resume lo que el resto del grafo, de su lado, dice sobre el valor del vecino. La creencia de un nodo es su evidencia local multiplicada por todos los mensajes que recibe. En un árbol, al terminar las rondas, las creencias son exactamente las marginales. Si el grafo tiene ciclos, la información regresa a su origen y se cuenta de más; aun así, el algoritmo suele dar buenas aproximaciones.

## Definición

:::definicion[Suma-producto en un campo de pares]
En un modelo $P(\mathbf{x}) \propto \prod_i \phi_i(x_i)\prod_{(i,j)}\psi(x_i, x_j)$, el mensaje del nodo $i$ al vecino $j$ es
$$
m_{i \to j}(x_j) \propto \sum_{x_i}\phi_i(x_i)\,\psi(x_i, x_j)\prod_{k \in N(i)\setminus j} m_{k \to i}(x_i),
$$
y la creencia del nodo $i$ es
$$
b_i(x_i) \propto \phi_i(x_i)\prod_{k \in N(i)} m_{k \to i}(x_i).
$$
En la versión síncrona todos los mensajes se recalculan a la vez a partir de los de la ronda anterior.
:::

:::nota[Qué significa cada símbolo]
- $\phi_i$: potencial del nodo $i$; $\psi$: potencial de arista.
- $x_i$, $x_j$: valores de los nodos $i$ y $j$.
- $m_{i \to j}$: mensaje de $i$ a $j$, una función del valor de $j$.
- $N(i)$: vecinos de $i$; $N(i) \setminus j$: vecinos salvo $j$.
- $b_i$: creencia del nodo $i$, que aproxima su marginal.
- $\propto$: proporcional; los mensajes se normalizan para sumar 1.
:::

## Cómo usar la visualización

La cadena tiene cuatro pixeles con acoplamiento $J = 0.8$; el $a$ prefiere el 1 y el $d$ el 0. Sobre cada arista se escriben los dos mensajes, como la probabilidad que asignan al valor 1. Los nodos muestran la creencia actual y las lecturas la comparan con el valor exacto. La reproducción avanza una ronda síncrona por paso.

Al inicio los mensajes son uniformes y las creencias son las evidencias locales, con error máximo 0.0973. En la ronda 1 la creencia de $b$ sube a 0.666 por el mensaje de $a$; en la ronda 3, el diámetro de la cadena, todas coinciden con las marginales exactas, 0.712, 0.597, 0.500 y 0.402, y ya no cambian.

## Ejemplo

Se calcula el primer mensaje de $a$ a $b$, con $\phi_a = (1, 3)$, $\psi = e^{0.8}$ para valores iguales y $e^{-0.8}$ para distintos.

1. $m_{a \to b}(0) = 1 \cdot e^{0.8} + 3 \cdot e^{-0.8} = 2.2255 + 1.3480 = 3.5735$.
2. $m_{a \to b}(1) = 1 \cdot e^{-0.8} + 3 \cdot e^{0.8} = 0.4493 + 6.6766 = 7.1259$.
3. Normalizado: $m_{a \to b}(1) = 7.1259/10.6994 = 0.666$.
4. En la ronda 1 el mensaje de $c$ todavía es uniforme y $\phi_b = (1, 1)$, así que la creencia de $b$ es ese mismo 0.666.

:::figura[Ciclo con acoplamiento débil, J = 0.3: el error máximo baja de 0.0736 a 0.0004 en la ronda 3 y se estabiliza en 0.0022; con dependencias débiles la propagación en ciclos es una buena aproximación.]{componente="GraphicalModelViz"}
```yaml
modo: propagacion
grafo: ciclo
acoplamiento: 0.3
```
:::

## Propiedades

- **Exactitud en árboles:** en un grafo sin ciclos las creencias convergen a las marginales exactas tras un número de rondas igual al diámetro.
- **Costo:** cada mensaje cuesta $L^2$ operaciones con $L$ valores por nodo, así que una ronda es lineal en el número de aristas.
- **Versión máx-producto:** cambiando la suma por un máximo se obtiene la asignación más probable; en una cadena es el algoritmo de Viterbi.

:::figura[La cadena con acoplamiento fuerte, J = 2: en la ronda 3 las creencias son exactas, 0.618, 0.601, 0.584 y 0.567, aunque en la ronda 1 la de b se pasó hasta 0.741.]{componente="GraphicalModelViz"}
```yaml
modo: propagacion
grafo: cadena
acoplamiento: 2
```
:::

- **Puntos fijos:** en grafos con ciclos los puntos fijos de la propagación corresponden a puntos estacionarios de la energía libre de Bethe.

## Errores comunes

- **Suponer que en grafos con ciclos siempre converge.** Con acoplamiento fuerte la evidencia da vueltas al ciclo y se refuerza a sí misma.

:::figura[El ciclo con J = 2: las creencias oscilan sin estabilizarse y el error máximo, que en la ronda 3 es 0.1902, llega a 0.3252 en la ronda 12, mientras las marginales exactas son todas cercanas a 0.600.]{componente="GraphicalModelViz"}
```yaml
modo: propagacion
grafo: ciclo
acoplamiento: 2
```
:::

- **Usar las creencias de las primeras rondas en un árbol.** Antes de completar el diámetro, cada nodo solo ha recibido información de una parte del grafo.
- **Olvidar excluir al destinatario.** El mensaje de $i$ a $j$ no incluye el mensaje que $j$ envió a $i$; incluirlo duplica la evidencia aun en árboles.

## Conexiones

Calcula marginales de [[campos-aleatorios-de-markov-como-modelos-graficos]] y de [[redes-bayesianas]] en forma de árbol; en una cadena se reduce al algoritmo forward-backward de los [[campos-aleatorios-condicionales]]. Es una forma organizada de [[eliminacion-de-variables]] que reutiliza los cálculos para todas las marginales a la vez.

## Formulario

:::formula[Mensaje suma-producto]
$$
m_{i \to j}(x_j) \propto \sum_{x_i}\phi_i(x_i)\,\psi(x_i, x_j)\prod_{k \in N(i)\setminus j} m_{k \to i}(x_i)
$$

- $\phi_i$: potencial del nodo; $\psi$: potencial de arista; $N(i)\setminus j$: vecinos de $i$ salvo $j$.
:::

:::formula[Creencia]
$$
b_i(x_i) \propto \phi_i(x_i)\prod_{k \in N(i)} m_{k \to i}(x_i)
$$

- $b_i$: creencia del nodo $i$; el producto incluye los mensajes de todos sus vecinos.
:::

:::formula[Mensaje máx-producto]
$$
m_{i \to j}(x_j) \propto \max_{x_i}\phi_i(x_i)\,\psi(x_i, x_j)\prod_{k \in N(i)\setminus j} m_{k \to i}(x_i)
$$

- Igual que el anterior con un máximo en lugar de la suma; da la asignación más probable.
:::

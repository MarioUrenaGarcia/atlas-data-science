---
id: acoplamiento-de-cadenas
titulo: Acoplamiento de cadenas
titulo_en: Coupling of Markov chains
alias:
  - acoplamiento
  - desigualdad de acoplamiento
  - acoplamiento de Doeblin
modulo: 10
submodulo: '10.3'
orden: 23
nivel: avanzado
prerrequisitos:
  - tiempo-de-mezcla
etiquetas:
  - cadenas de Markov
  - acoplamiento
  - variación total
  - convergencia
resumen: >
  Construir dos copias de una cadena en el mismo espacio de probabilidad que se mueven juntas desde
  que se encuentran. La probabilidad de no haberse encontrado acota la distancia entre sus leyes.
formula: '\big\|\mathbf{P}^n(x,\cdot) - \mathbf{P}^n(y,\cdot)\big\|_{TV} \le P(T > n), \qquad T = \min\{n : X_n = Y_n\}'
visualizacion:
  componente: MarkovAnalysis
  parametros:
    modo: acoplamiento
    estados:
      - Libre
      - Ocupada
      - Atascada
    matriz:
      - [0.6, 0.3, 0.1]
      - [0.4, 0.5, 0.1]
      - [0.5, 0.2, 0.3]
    x: 0
    y: 2
    corridas: 600
referencias:
  - clave: norris
  - clave: durrett
publicado: true
---

## Intuición

Dos impresoras idénticas de una oficina siguen el mismo modelo de fallas: cada hora pueden estar libres, ocupadas o atascadas. Una empieza el día libre y la otra atascada. ¿Cuánto tarda en olvidarse esa diferencia inicial? Una forma de responder es imaginar que las dos impresoras se simulan a la vez: se mueven de forma independiente hasta que, en algún momento, coinciden en el mismo estado; a partir de ahí se las obliga a moverse juntas.

Cada impresora, vista por separado, sigue exactamente su cadena de Markov, porque el pegarse no cambia las probabilidades de cada una. Pero una vez juntas, ya no hay forma de distinguirlas. Así, la diferencia entre sus distribuciones en el instante $n$ solo puede venir de los casos en que todavía no se han encontrado.

Esto da una cota poderosa: la distancia entre las dos leyes es a lo más la probabilidad de que no se hayan encontrado. Para demostrar que una cadena converge rápido basta con construir un acoplamiento en el que las copias se encuentren pronto, sin calcular ningún valor propio.

## Definición

:::definicion[Acoplamiento]
Un acoplamiento de dos cadenas con matriz $\mathbf{P}$ que parten de $x$ y de $y$ es un proceso $\{(X_n, Y_n)\}$ en el que $\{X_n\}$ es una cadena con matriz $\mathbf{P}$ que parte de $x$ y $\{Y_n\}$ una que parte de $y$. Es un **acoplamiento con encuentro** si $X_n = Y_n$ para todo $n \ge T$, donde $T = \min\{n : X_n = Y_n\}$.
:::

:::teorema[Desigualdad de acoplamiento]
Para cualquier acoplamiento con encuentro,
$$
\big\|\mathbf{P}^n(x,\cdot) - \mathbf{P}^n(y,\cdot)\big\|_{TV} \le P(X_n \ne Y_n) = P(T > n).
$$
:::

:::demostracion
Para cualquier conjunto $A$, $P(X_n \in A) - P(Y_n \in A) \le P(X_n \in A, Y_n \notin A) \le P(X_n \ne Y_n)$, y la variación total es el máximo sobre $A$ de la diferencia.
:::

El acoplamiento de Doeblin mueve las dos copias de forma independiente hasta $T$ y después juntas.

:::nota[Qué significa cada símbolo]
- $X_n$, $Y_n$: las dos copias de la cadena en el instante $n$.
- $x$, $y$: estados iniciales de cada copia.
- $\mathbf{P}$: matriz de transición; $\mathbf{P}^n(x,\cdot)$ la ley de $X_n$.
- $T$: tiempo de encuentro.
- $\|\cdot\|_{TV}$: distancia de variación total.
- $A$: subconjunto de estados.
:::

## Cómo usar la visualización

Se repiten muchas corridas acopladas: en cada una, las dos copias parten de estados distintos y se mueven independientes hasta encontrarse. La gráfica izquierda dibuja la última corrida; la derecha compara la proporción de corridas que todavía no se habían encontrado en el paso $n$ con la distancia exacta entre las leyes. La fórmula del encabezado verifica la desigualdad en un paso fijo.

Experimentos sugeridos:

- Observa que la curva de $P(T > n)$ queda siempre por encima de la distancia exacta.
- Mira varias corridas y verifica que, una vez que las copias coinciden, sus trazos ya no se separan.

## Ejemplo

Una máquina funciona o está en falla, con $p_{12} = 0.1$ y $p_{21} = 0.3$. Una copia empieza funcionando y otra en falla.

1. En cada paso, mientras estén separadas, se encuentran si las dos van al mismo estado: ambas a "funciona" ($0.9 \cdot 0.3 = 0.27$) o ambas a "falla" ($0.1 \cdot 0.7 = 0.07$). Probabilidad de encuentro: $0.34$.
2. El tiempo de encuentro es geométrico: $P(T > n) = 0.66^n$.
3. La distancia exacta entre las leyes es $|\lambda_2|^n = 0.6^n$.
4. Para $n = 5$: distancia $0.6^5 = 0.078$ y cota $0.66^5 = 0.125$. La desigualdad se cumple.
5. Para $n = 10$: $0.006$ contra $0.016$. La cota del acoplamiento es más débil que la exacta, pero se obtuvo sin valores propios.

:::figura[El ejemplo de la máquina: la proporción de corridas sin encuentro decae como 0.66ⁿ y queda por encima de la distancia exacta 0.6ⁿ.]{componente="MarkovAnalysis"}
```yaml
modo: acoplamiento
estados:
  - Funciona
  - Falla
matriz:
  - [0.9, 0.1]
  - [0.3, 0.7]
x: 0
y: 1
corridas: 1500
```
:::

## Propiedades

- **Desigualdad de acoplamiento.** $\|\mathbf{P}^n(x,\cdot) - \mathbf{P}^n(y,\cdot)\|_{TV} \le P(T > n)$ para cualquier acoplamiento con encuentro.
- **Cota del tiempo de mezcla.** $d(n) \le \max_{x, y} P_{x,y}(T > n)$, así que si las copias se encuentran en un tiempo esperado $t$, la cadena se mezcla en a lo más $4t$ pasos por la desigualdad de Markov.
- **Acoplamiento óptimo.** Siempre existe un acoplamiento que alcanza la igualdad, aunque puede ser difícil de construir.
- **Prueba de convergencia.** En una cadena finita irreducible y aperiódica, el acoplamiento de Doeblin encuentra las copias con probabilidad 1, lo que demuestra el teorema de convergencia.
- **Periodicidad.** En una cadena periódica, copias que empiezan en grupos cíclicos distintos nunca se encuentran con el acoplamiento independiente.

:::figura[Propiedad de periodicidad: en un ciclo de dos turnos, dos copias que empiezan en turnos distintos se mueven siempre desfasadas y nunca se encuentran.]{componente="MarkovAnalysis"}
```yaml
modo: acoplamiento
estados:
  - Día
  - Noche
matriz:
  - [0, 1]
  - [1, 0]
x: 0
y: 1
corridas: 100
```
:::

## Errores comunes

- **Creer que las copias deben ser independientes.** Pueden estar correlacionadas de cualquier forma, siempre que cada una por separado siga la cadena.
- **Tomar la cota como igualdad.** El acoplamiento independiente suele dar una cota mayor que la distancia real.
- **Olvidar que, tras el encuentro, las copias deben moverse juntas.** Si se separan de nuevo, la desigualdad usa $P(X_n \ne Y_n)$, no $P(T > n)$.

:::figura[Error común: tomar la cota como igualdad. En un modelo de tres estados de ánimo con mucha persistencia, la cola del tiempo de encuentro queda muy por encima de la distancia exacta.]{componente="MarkovAnalysis"}
```yaml
modo: acoplamiento
estados:
  - Alegre
  - Neutral
  - Triste
matriz:
  - [0.8, 0.15, 0.05]
  - [0.1, 0.8, 0.1]
  - [0.05, 0.15, 0.8]
x: 0
y: 2
corridas: 800
```
:::

## Conexiones

Da una prueba probabilística de la [[convergencia-a-la-distribucion-estacionaria]] y una cota del [[tiempo-de-mezcla]]. El tiempo de encuentro es un [[tiempo-de-primera-llegada]] de la cadena producto, y en el ejemplo sigue una [[distribucion-geometrica]]. La cota del tiempo de mezcla usa la [[desigualdad-de-markov]] aplicada a $T$.

## Formulario

:::formula[Tiempo de encuentro]
$$
T = \min\{n : X_n = Y_n\}
$$

- $T$: primer instante en que las copias coinciden.
- $X_n$, $Y_n$: copias de la cadena.
:::

:::formula[Desigualdad de acoplamiento]
$$
\big\|\mathbf{P}^n(x,\cdot) - \mathbf{P}^n(y,\cdot)\big\|_{TV} \le P(T > n)
$$

- $\mathbf{P}^n(x,\cdot)$, $\mathbf{P}^n(y,\cdot)$: leyes de la cadena tras $n$ pasos desde $x$ y desde $y$.
- $\|\cdot\|_{TV}$: variación total.
- $T$: tiempo de encuentro.
:::

:::formula[Encuentro en dos estados]
$$
P(\text{encuentro en un paso}) = \sum_{k} p_{xk}\,p_{yk}
$$

- $p_{xk}$, $p_{yk}$: probabilidades de que cada copia vaya al estado $k$.
- $k$: estado de destino común.
:::

:::formula[Cota del tiempo de mezcla]
$$
d(n) \le \max_{x, y} P_{x,y}(T > n)
$$

- $d(n)$: distancia del peor estado inicial a la estacionaria.
- $P_{x,y}$: probabilidad con las copias en $x$ y en $y$ al inicio.
:::

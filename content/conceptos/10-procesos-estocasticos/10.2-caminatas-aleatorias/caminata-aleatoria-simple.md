---
id: caminata-aleatoria-simple
titulo: Caminata aleatoria simple
titulo_en: Simple random walk
alias:
  - paseo aleatorio
  - caminata de Bernoulli
  - caminata del borracho
modulo: 10
submodulo: '10.2'
orden: 1
nivel: basico
prerrequisitos:
  - proceso-estocastico
  - distribucion-binomial
etiquetas:
  - caminatas aleatorias
  - procesos discretos
  - distribución binomial
  - sumas de variables
resumen: >
  Proceso Sₙ = ξ₁ + ... + ξₙ en el que cada paso vale +1 con probabilidad p y -1 con probabilidad
  1 - p, de forma independiente. Su posición tras n pasos es una binomial trasladada.
formula: 'S_n = \sum_{i=1}^{n} \xi_i, \qquad P(\xi_i = 1) = p,\ P(\xi_i = -1) = 1 - p'
visualizacion:
  componente: RandomWalkLab
  parametros:
    modo: particula
    p: 0.5
    pasos: 40
    caminantes: 600
referencias:
  - clave: ross-procesos
  - clave: blitzstein-hwang
publicado: true
---

## Intuición

Una persona está parada en una banqueta numerada. Cada minuto lanza una moneda: si cae sol da un paso a la derecha y si cae águila da un paso a la izquierda. Su posición después de una hora es el resultado de 60 decisiones al azar, independientes entre sí.

Ese es el modelo más sencillo de algo que se mueve al azar, y aparece en muchos contextos: la diferencia de goles acumulada en una serie de partidos parejos, la ganancia de un jugador que apuesta un peso a la vez, el número de clientes en una fila que llegan y se van, la posición de una molécula en un tubo delgado.

Tras muchos pasos, la persona no suele estar ni muy lejos ni exactamente en el origen. Las posiciones posibles después de $n$ pasos tienen la misma paridad que $n$, la más probable es la más cercana al punto de partida, y la dispersión típica crece como la raíz de $n$, no como $n$: los pasos en direcciones opuestas se cancelan en parte. Esa ley de la raíz cuadrada es la firma de todos los procesos construidos con sumas de pasos independientes.

## Definición

:::definicion[Caminata aleatoria simple]
Sean $\xi_1, \xi_2, \dots$ variables independientes con $P(\xi_i = 1) = p$ y $P(\xi_i = -1) = q = 1 - p$. La caminata aleatoria simple que parte de 0 es
$$
S_0 = 0, \qquad S_n = \xi_1 + \xi_2 + \cdots + \xi_n, \quad n \ge 1.
$$
:::

Si $U_n$ es el número de pasos hacia arriba entre los primeros $n$, entonces $U_n \sim \text{Binomial}(n, p)$ y $S_n = U_n - (n - U_n) = 2U_n - n$. Por eso
$$
P(S_n = k) = \binom{n}{\frac{n+k}{2}} p^{\frac{n+k}{2}} q^{\frac{n-k}{2}}
$$
para $k \in \{-n, -n+2, \dots, n\}$, y cero para los demás valores.

:::nota[Qué significa cada símbolo]
- $\xi_i$: paso número $i$, igual a $+1$ o $-1$.
- $p$: probabilidad de un paso hacia arriba; $q = 1 - p$ la de un paso hacia abajo.
- $S_n$: posición después de $n$ pasos.
- $U_n$: número de pasos hacia arriba entre los primeros $n$.
- $k$: una posición posible, con la misma paridad que $n$.
- $\binom{n}{j}$: número de formas de elegir cuáles $j$ de los $n$ pasos van hacia arriba.
:::

## Cómo usar la visualización

Cientos de caminantes salen del origen al mismo tiempo y dan un paso por tic. Arriba se dibujan las trayectorias de algunos de ellos, con uno destacado en color; abajo, el histograma de las posiciones de todos los caminantes en el paso actual, con la probabilidad exacta $P(S_n = k)$ marcada sobre cada barra.

Los controles fijan la probabilidad de subir $p$, el número de pasos y el número de caminantes. El panel compara la media y la varianza observadas con $n(2p - 1)$ y $4np(1-p)$.

Experimentos sugeridos:

- Observa que en cada paso las posiciones ocupadas tienen todas la misma paridad: con $n$ par solo hay caminantes en posiciones pares.
- Aumenta los pasos de 40 a 160 y observa que la anchura del histograma se duplica, no se cuadruplica: crece como $\sqrt{n}$.
- Sube $p$ a 0.7 y observa que el histograma entero se desplaza a la derecha.

## Ejemplo

Dos equipos de basquetbol muy parejos juegan una serie de 10 juegos; en cada juego gana el equipo A con probabilidad 0.5. Sea $S_n$ la ventaja de A (juegos ganados menos perdidos) después de $n$ juegos.

1. $S_{10} = 2U_{10} - 10$ con $U_{10} \sim \text{Binomial}(10, 0.5)$.
2. Probabilidad de que la serie termine empatada: $P(S_{10} = 0) = \binom{10}{5} / 2^{10} = 252 / 1024 = 0.246$.
3. Probabilidad de que A termine con ventaja de 4: $P(S_{10} = 4) = \binom{10}{7} / 2^{10} = 120 / 1024 = 0.117$.
4. Media y varianza: $\mathbb{E}[S_{10}] = 0$ y $\operatorname{Var}(S_{10}) = 4 \cdot 10 \cdot 0.25 = 10$, así que la ventaja típica es $\sqrt{10} = 3.2$ juegos.
5. Una ventaja impar, como 3, es imposible después de 10 juegos.

:::figura[El ejemplo de la serie: 1000 series de 10 juegos con p = 0.5; la barra del 0 se acerca a 0.246 y la del 4 a 0.117.]{componente="RandomWalkLab"}
```yaml
modo: particula
p: 0.5
pasos: 10
caminantes: 1000
```
:::

## Propiedades

- **Momentos.** $\mathbb{E}[S_n] = n(p - q) = n(2p - 1)$ y $\operatorname{Var}(S_n) = 4npq$.
- **Paridad.** $S_n$ tiene la paridad de $n$.
- **Incrementos independientes y estacionarios.** $S_{m+n} - S_m$ es independiente de $S_0, \dots, S_m$ y tiene la ley de $S_n$.
- **Propiedad de Markov.** El siguiente paso depende solo de la posición actual: $P(S_{n+1} = k + 1 \mid S_n = k, \text{pasado}) = p$.
- **Límite normal.** $(S_n - n(2p-1))/\sqrt{4npq}$ converge en distribución a una normal estándar; tras reescalar el tiempo y el espacio, la caminata se aproxima al movimiento browniano.

:::figura[Propiedad de la escala √n: con 160 pasos y p = 0.5 el histograma tiene el doble de anchura que con 40.]{componente="RandomWalkLab"}
```yaml
modo: particula
p: 0.5
pasos: 160
caminantes: 1500
```
:::

:::figura[Propiedad de los momentos: con p = 0.7 la media crece como 0.4 n y la varianza como 0.84 n.]{componente="RandomWalkLab"}
```yaml
modo: particula
p: 0.7
pasos: 60
caminantes: 800
```
:::

## Errores comunes

- **Esperar que la caminata simétrica se quede cerca de 0.** La posición típica se aleja como $\sqrt{n}$; lo que se acerca a 0 es $S_n / n$.
- **Olvidar la paridad.** $P(S_n = k) = 0$ si $n$ y $k$ tienen distinta paridad; al usar la aproximación normal hay que repartir la probabilidad entre posiciones separadas por 2.
- **Confundir $S_n$ con el número de éxitos.** $S_n = 2U_n - n$; la varianza de $S_n$ es cuatro veces la de $U_n$.

:::figura[Error común: la posición no se queda cerca de 0. Con 200 pasos simétricos el histograma ocupa aproximadamente de -28 a 28, dos desviaciones de √200 = 14.]{componente="RandomWalkLab"}
```yaml
modo: particula
p: 0.5
pasos: 200
caminantes: 1200
```
:::

## Conexiones

Es un [[proceso-estocastico]] de tiempo y estados discretos cuya posición es una [[distribucion-binomial]] trasladada; sus incrementos cumplen [[incrementos-independientes-y-estacionarios]]. El [[problema-de-la-ruina-del-jugador]] la detiene en dos barreras y la [[falacia-del-jugador]] describe una confusión frecuente sobre sus pasos. La [[ley-fuerte-de-los-grandes-numeros]] dice que $S_n/n \to 2p - 1$, el [[teorema-central-del-limite]] describe sus fluctuaciones y la [[ley-del-logaritmo-iterado]] da el tamaño exacto de sus mayores excursiones.

## Formulario

:::formula[Caminata aleatoria simple]
$$
S_n = \sum_{i=1}^{n} \xi_i, \qquad P(\xi_i = 1) = p,\ P(\xi_i = -1) = q
$$

- $S_n$: posición después de $n$ pasos.
- $n$: número de pasos.
- $\xi_i$: paso $i$, igual a $+1$ o $-1$, independiente de los demás.
- $p$: probabilidad de subir.
- $q = 1 - p$: probabilidad de bajar.
:::

:::formula[Distribución de la posición]
$$
P(S_n = k) = \binom{n}{\frac{n+k}{2}} p^{\frac{n+k}{2}} q^{\frac{n-k}{2}}
$$

- $S_n$: posición tras $n$ pasos.
- $k$: posición con la paridad de $n$, $|k| \le n$.
- $\frac{n+k}{2}$: pasos hacia arriba necesarios para llegar a $k$; $\frac{n-k}{2}$, pasos hacia abajo.
- $\binom{n}{j}$: formas de elegir los $j$ pasos hacia arriba.
- $p$, $q$: probabilidades de subir y bajar.
:::

:::formula[Relación con la binomial]
$$
S_n = 2U_n - n, \qquad U_n \sim \text{Binomial}(n, p)
$$

- $S_n$: posición.
- $U_n$: número de pasos hacia arriba entre los primeros $n$.
- $n$: número de pasos.
- $p$: probabilidad de subir.
:::

:::formula[Media y varianza]
$$
\mathbb{E}[S_n] = n(2p - 1), \qquad \operatorname{Var}(S_n) = 4npq
$$

- $\mathbb{E}$, $\operatorname{Var}$: esperanza y varianza.
- $S_n$: posición tras $n$ pasos.
- $n$: número de pasos.
- $p$, $q$: probabilidades de subir y bajar.
:::

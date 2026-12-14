---
id: filtraciones
titulo: Filtraciones
titulo_en: Filtrations
alias:
  - filtración natural
  - flujo de información
  - proceso adaptado
modulo: 10
submodulo: '10.1'
orden: 5
nivel: avanzado
prerrequisitos:
  - trayectorias-o-realizaciones
  - particiones-de-un-conjunto
etiquetas:
  - información
  - sigma-álgebras
  - proceso adaptado
  - martingalas
resumen: >
  Familia creciente de σ-álgebras 𝓕ₜ que representa la información disponible hasta el instante t.
  Un proceso es adaptado si su valor en t se conoce con la información de 𝓕ₜ.
formula: '\mathcal{F}_s \subseteq \mathcal{F}_t \subseteq \mathcal{F} \quad (s \le t), \qquad \mathcal{F}_t^X = \sigma(X_u : u \le t)'
visualizacion:
  componente: ProcessFoundations
  parametros:
    modo: filtracion
    evento: toca-el-dos
    resultado: SSAS
referencias:
  - clave: durrett
  - clave: karlin-taylor
publicado: true
---

## Intuición

Antes de un partido de basquetbol de cuatro cuartos, un aficionado no sabe si su equipo ganará. Al terminar el primer cuarto sabe algo más; al terminar el tercero, a veces ya sabe el resultado y a veces no. La información crece con el tiempo y nunca se pierde.

Una filtración es la forma matemática de llevar la cuenta de esa información. En cada instante $t$ agrupa los resultados posibles del azar en bloques que no se pueden distinguir con lo observado hasta $t$: dos resultados están en el mismo bloque si coinciden en todo lo que ya se vio. Un evento se "conoce" en el instante $t$ cuando ningún bloque queda partido por él, es decir, cuando con lo observado ya se puede decir si ocurrió o no.

Con cada observación los bloques se dividen en bloques más pequeños. Esta imagen de particiones que se refinan es exacta cuando hay finitos resultados; en general se usa el lenguaje de σ-álgebras, que son las colecciones de eventos que se pueden decidir con la información disponible. La filtración permite definir con precisión qué significa no ver el futuro, idea central de los tiempos de paro y las martingalas.

## Definición

:::definicion[Filtración]
Sea $(\Omega, \mathcal{F}, P)$ un espacio de probabilidad y $T$ un conjunto índice ordenado. Una filtración es una familia $\{\mathcal{F}_t\}_{t \in T}$ de σ-álgebras contenidas en $\mathcal{F}$ tal que
$$
\mathcal{F}_s \subseteq \mathcal{F}_t \quad \text{para todo } s \le t.
$$
:::

Un proceso $\{X_t\}$ es **adaptado** a la filtración si cada $X_t$ es medible respecto a $\mathcal{F}_t$, es decir, si su valor se puede determinar con la información disponible en $t$. La **filtración natural** del proceso es la más pequeña a la que está adaptado:
$$
\mathcal{F}_t^X = \sigma(X_u : u \le t),
$$
la σ-álgebra generada por la historia del proceso hasta $t$.

Con $n$ volados y $\Omega = \{S, A\}^n$, la filtración natural de los volados en el instante $k$ consta de las uniones de los $2^k$ bloques de resultados que comparten sus primeros $k$ volados. Un evento $A$ pertenece a $\mathcal{F}_k$ si y solo si cada bloque está completamente dentro de $A$ o completamente fuera.

:::nota[Qué significa cada símbolo]
- $\Omega$: espacio muestral; $\omega$ uno de sus resultados.
- $\mathcal{F}$: σ-álgebra de todos los eventos con probabilidad.
- $\mathcal{F}_t$: eventos que se pueden decidir con la información disponible en $t$.
- $\subseteq$: contención; la información no se pierde con el tiempo.
- $\sigma(X_u : u \le t)$: σ-álgebra generada por los valores del proceso hasta $t$.
- $\mathcal{F}_t^X$: filtración natural del proceso $X$.
- $k$: número de volados ya observados; $n$: número total de volados.
:::

## Cómo usar la visualización

Se lanzan cuatro volados. A la derecha están los 16 resultados posibles, agrupados en los bloques de la información disponible en el instante $k$: al principio un solo bloque, después 2, 4, 8 y 16. Cada bloque se colorea según el evento elegido: verde si todo el bloque está en el evento, gris si ninguno de sus resultados lo está y ocre si el bloque está partido. A la izquierda se ve la caminata del resultado verdadero $\omega$ hasta el instante $k$.

Los controles eligen el evento y el resultado verdadero.

Experimentos sugeridos:

- Elige "El primer volado es sol" y observa que en $k = 1$ ningún bloque queda partido: el evento pertenece a $\mathcal{F}_1$.
- Elige "La caminata llega a 2 en algún momento" con el resultado SSAS y observa que en $k = 2$ el bloque de $\omega$ ya está en verde, aunque otros bloques siguen partidos.

## Ejemplo

En un torneo corto de tenis de mesa, un jugador disputa cuatro puntos; gana cada punto (S) o lo pierde (A). Sea $S_k$ la diferencia de puntos ganados menos perdidos tras $k$ puntos y $A$ el evento "la diferencia llega a 2 en algún momento".

1. En $k = 0$ no se ha visto nada: un solo bloque con 16 resultados. $A$ ocurre en algunos y en otros no, así que $A \notin \mathcal{F}_0$.
2. En $k = 1$ hay dos bloques, $S\cdot\cdot\cdot$ y $A\cdot\cdot\cdot$, de 8 resultados cada uno. Ambos están partidos: $A \notin \mathcal{F}_1$.
3. En $k = 2$ hay cuatro bloques. El bloque $SS\cdot\cdot$ está completo dentro de $A$, porque $S_2 = 2$. El bloque $AA\cdot\cdot$ está completo fuera, porque desde $-2$ no se puede llegar a 2 en dos puntos. Los bloques $SA\cdot\cdot$ y $AS\cdot\cdot$ siguen partidos: $SASS$ llega a 2 y $SAAS$ no.
4. En $k = 4$ todo está decidido y $A \in \mathcal{F}_4$. El primer $k$ con $A \in \mathcal{F}_k$ es 4.
5. Si el resultado verdadero es $\omega = SSAS$, el jugador sabe en $k = 2$ que $A$ ocurrió, aunque $A$ como evento no pertenezca a $\mathcal{F}_2$.

:::figura[El ejemplo del tenis de mesa: con ω = SSAS el bloque de ω ya está dentro del evento en k = 2, pero dos bloques siguen partidos.]{componente="ProcessFoundations"}
```yaml
modo: filtracion
evento: toca-el-dos
resultado: SSAS
```
:::

## Propiedades

- **Monotonía.** $\mathcal{F}_s \subseteq \mathcal{F}_t$ para $s \le t$: todo evento decidido en $s$ sigue decidido en $t$.
- **Refinamiento de particiones.** Con finitos resultados, cada $\mathcal{F}_k$ corresponde a una partición de $\Omega$, y la de $\mathcal{F}_{k+1}$ divide cada bloque de la de $\mathcal{F}_k$.
- **Adaptación.** Un proceso es adaptado a su filtración natural; también lo es cualquier función de su historia, como el máximo acumulado $\max_{u \le t} X_u$.
- **Información más rica.** Una filtración puede contener más información que la del proceso; por ejemplo, la de dos procesos observados juntos.
- **Base de otros conceptos.** Los tiempos de paro, la esperanza condicional $\mathbb{E}[X \mid \mathcal{F}_t]$ y las martingalas se definen respecto a una filtración.

:::figura[Propiedad de monotonía: "el primer volado es sol" queda decidido en k = 1 y sigue decidido en todos los instantes posteriores.]{componente="ProcessFoundations"}
```yaml
modo: filtracion
evento: primer-sol
resultado: SAAS
```
:::

:::figura[Propiedad de refinamiento: "el tercer volado es sol" no se decide hasta k = 3, aunque no dependa de los primeros dos volados.]{componente="ProcessFoundations"}
```yaml
modo: filtracion
evento: tercer-sol
resultado: ASSA
```
:::

:::figura[Propiedad de adaptación: el valor de la caminata en n = 2 se decide en k = 2, como cualquier función de los primeros dos volados.]{componente="ProcessFoundations"}
```yaml
modo: filtracion
evento: regreso-al-cero
resultado: SASA
```
:::

## Errores comunes

- **Confundir "el evento pertenece a $\mathcal{F}_k$" con "ya sé si ocurrió para mi resultado".** Lo segundo puede pasar antes que lo primero, como en el ejemplo; pertenecer a $\mathcal{F}_k$ exige que se sepa para todos los resultados.
- **Pensar que la información puede disminuir.** Una familia de σ-álgebras que no es creciente no es una filtración.
- **Creer que un evento sobre el futuro está en $\mathcal{F}_t$ porque su probabilidad se conoce.** Conocer $P(A)$ no es conocer si $A$ ocurrió.

:::figura[Error común: "al menos tres soles" puede quedar decidido antes de k = 4 en algunos bloques, pero solo pertenece a la filtración cuando ningún bloque está partido.]{componente="ProcessFoundations"}
```yaml
modo: filtracion
evento: tres-soles
resultado: SSSA
```
:::

## Conexiones

Cada $\mathcal{F}_k$ con finitos resultados es una de las [[particiones-de-un-conjunto]] del espacio muestral, y las [[trayectorias-o-realizaciones]] observadas hasta $k$ determinan el bloque en el que está $\omega$. La [[probabilidad-condicional]] dada la información de un bloque es el caso elemental de la esperanza condicional respecto a $\mathcal{F}_k$. Las filtraciones son la base de los [[tiempos-de-paro]], de las [[martingala|martingalas]] y de la [[integral-de-ito]].

## Formulario

:::formula[Filtración]
$$
\mathcal{F}_s \subseteq \mathcal{F}_t \subseteq \mathcal{F} \quad (s \le t)
$$

- $\mathcal{F}_s$, $\mathcal{F}_t$: información disponible en los instantes $s$ y $t$.
- $\mathcal{F}$: todos los eventos del espacio de probabilidad.
- $\subseteq$: contención; la información no se pierde.
- $s \le t$: el instante $s$ es anterior a $t$.
:::

:::formula[Filtración natural]
$$
\mathcal{F}_t^X = \sigma(X_u : u \le t)
$$

- $\mathcal{F}_t^X$: información generada por el proceso $X$ hasta $t$.
- $X_u$: valor del proceso en el instante $u$.
- $u \le t$: todos los instantes hasta $t$.
- $\sigma(\cdot)$: σ-álgebra generada.
:::

:::formula[Proceso adaptado]
$$
\{X_t \le x\} \in \mathcal{F}_t \quad \text{para todo } x \in \mathbb{R},\ t \in T
$$

- $\{X_t \le x\}$: evento "el valor en $t$ no supera $x$".
- $x$: umbral real.
- $\mathcal{F}_t$: información disponible en $t$.
- $T$: conjunto índice.
:::

:::formula[Bloques de la información de k volados]
$$
\text{número de bloques en } \mathcal{F}_k = 2^k, \qquad \text{tamaño de cada bloque} = 2^{n-k}
$$

- $\mathcal{F}_k$: información después de $k$ volados.
- $n$: volados totales.
- $k$: volados observados.
- $2^k$: maneras de que salgan los primeros $k$ volados.
- $2^{n-k}$: continuaciones posibles de cada bloque.
:::

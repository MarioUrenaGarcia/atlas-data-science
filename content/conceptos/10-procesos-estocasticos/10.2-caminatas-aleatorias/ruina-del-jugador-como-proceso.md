---
id: ruina-del-jugador-como-proceso
titulo: Ruina del jugador como proceso
titulo_en: Gambler's ruin as a process
alias:
  - caminata con barreras absorbentes
  - duración del juego
  - problema de la ruina
modulo: 10
submodulo: '10.2'
orden: 7
nivel: basico
prerrequisitos:
  - tiempo-de-primera-llegada
  - problema-de-la-ruina-del-jugador
etiquetas:
  - caminatas aleatorias
  - barreras absorbentes
  - duración esperada
  - análisis de primer paso
resumen: >
  Caminata que se detiene al tocar 0 o N. La distribución del capital se drena hacia las barreras; la
  probabilidad de ruina y la duración esperada resuelven ecuaciones en diferencias de primer paso.
formula: 'q_k = \frac{r^k - r^N}{1 - r^N},\ r = \tfrac{q}{p}; \qquad \mathbb{E}[D_k] = k(N - k) \text{ si } p = \tfrac12'
visualizacion:
  componente: RandomWalkLab
  parametros:
    modo: ruina
    capital: 5
    meta: 10
    p: 0.47
    jugadores: 400
referencias:
  - clave: ross-procesos
  - clave: karlin-taylor
publicado: true
---

## Intuición

Una jugadora llega al casino con 5 fichas y se propone retirarse cuando tenga 10 o cuando se quede sin nada. Cada apuesta le hace ganar o perder una ficha. Su capital es una caminata aleatoria con dos barreras: al tocar cualquiera de ellas, el proceso se congela.

Verlo como proceso permite responder más que "con qué probabilidad se arruina". Se puede seguir cómo se reparte el capital de muchas jugadoras idénticas apuesta tras apuesta: al principio todas están en 5; después la distribución se ensancha, y poco a poco la masa de probabilidad se va escurriendo hacia los dos extremos, como agua que se sale por ambos lados de una canaleta. Al final todo queda acumulado en 0 o en 10.

Las dos preguntas clásicas, la probabilidad de ruina y la duración esperada del juego, se resuelven con la misma idea: después de la primera apuesta, la jugadora está en la misma situación con una ficha más o una menos. Esa observación produce ecuaciones en diferencias cuyas soluciones son fórmulas explícitas.

## Definición

:::definicion[Ruina del jugador]
Sea $X_n$ el capital después de $n$ apuestas, con $X_0 = k \in \{1, \dots, N - 1\}$. Mientras $0 < X_n < N$, $X_{n+1} = X_n + 1$ con probabilidad $p$ y $X_n - 1$ con probabilidad $q = 1 - p$; los estados 0 y $N$ son **absorbentes**: si $X_n \in \{0, N\}$, entonces $X_{n+1} = X_n$. La duración del juego es $D = \min\{n : X_n \in \{0, N\}\}$.
:::

La probabilidad de ruina $q_k = P(X_D = 0 \mid X_0 = k)$ y la duración esperada $d_k = \mathbb{E}[D \mid X_0 = k]$ satisfacen, por análisis del primer paso,
$$
q_k = p\,q_{k+1} + q\,q_{k-1}, \quad q_0 = 1,\ q_N = 0; \qquad d_k = 1 + p\,d_{k+1} + q\,d_{k-1}, \quad d_0 = d_N = 0.
$$
Sus soluciones, con $r = q/p$, son
$$
q_k = \begin{cases} \dfrac{r^k - r^N}{1 - r^N}, & p \ne \tfrac12, \\[2mm] 1 - \dfrac{k}{N}, & p = \tfrac12, \end{cases}
\qquad
d_k = \begin{cases} \dfrac{k}{q - p} - \dfrac{N}{q - p}\cdot\dfrac{1 - r^k}{1 - r^N}, & p \ne \tfrac12, \\[2mm] k(N - k), & p = \tfrac12. \end{cases}
$$

:::nota[Qué significa cada símbolo]
- $X_n$: capital después de $n$ apuestas.
- $k$: capital inicial.
- $N$: meta; al llegar a $N$ la jugadora se retira.
- $p$, $q$: probabilidades de ganar y perder cada apuesta.
- $r = q/p$: cociente que mide la desventaja.
- $D$: número de apuestas hasta tocar 0 o $N$.
- $q_k$: probabilidad de arruinarse empezando con $k$.
- $d_k$: duración esperada empezando con $k$.
:::

## Cómo usar la visualización

Cientos de jugadoras empiezan con el mismo capital y apuestan al mismo ritmo. Arriba se ven las trayectorias de algunas, que se congelan al tocar 0 (ruina) o $N$ (meta). Abajo a la izquierda, la distribución del capital después de $n$ apuestas, con la probabilidad exacta; abajo a la derecha, la probabilidad de ruina y la duración esperada como funciones del capital inicial, con el capital elegido marcado. El panel compara fracciones arruinadas y duraciones observadas con las teóricas.

Los controles fijan el capital inicial, la meta, $p$ y el número de jugadoras.

Experimentos sugeridos:

- Observa cómo la masa de las barras centrales se vacía hacia las barras de los extremos.
- Con $p = 0.5$, mueve el capital inicial y verifica que la ruina es $1 - k/N$, una recta.
- Con $p = 0.47$, sube la meta a 30 con capital 15: la ruina pasa de 0.65 a 0.86.

## Ejemplo

Una jugadora tiene 5 fichas, se retira con 10 y gana cada apuesta con $p = 0.47$.

1. $r = 0.53/0.47 = 1.1277$.
2. $r^5 = 1.8234$ y $r^{10} = 3.3249$.
3. Probabilidad de ruina: $q_5 = (1.8234 - 3.3249)/(1 - 3.3249) = 1.5015/2.3249 = 0.646$.
4. Duración esperada: $d_5 = \frac{5}{0.06} - \frac{10}{0.06}\cdot\frac{1 - 1.8234}{1 - 3.3249} = 83.33 - 166.67 \cdot 0.3542 = 24.3$ apuestas.
5. En un juego justo serían $q_5 = 0.5$ y $d_5 = 5 \cdot 5 = 25$: una desventaja de tres centésimas sube la ruina en 15 puntos porcentuales.

:::figura[El ejemplo de la jugadora: capital 5, meta 10, p = 0.47. La fracción arruinada se acerca a 0.646 y la duración media a 24.3 apuestas.]{componente="RandomWalkLab"}
```yaml
modo: ruina
capital: 5
meta: 10
p: 0.47
jugadores: 1000
```
:::

## Propiedades

- **Absorción segura.** $P(D < \infty) = 1$ para todo $p$: el juego siempre termina.
- **Juego justo.** $q_k = 1 - k/N$, lineal en $k$, y $d_k = k(N - k)$, máxima en el centro.
- **Desventaja amplificada.** Con $p < \tfrac12$ y $N \to \infty$, $q_k \to 1$: contra una banca infinitamente rica la ruina es segura.
- **Martingalas.** En el juego justo $X_n$ es una martingala y $\mathbb{E}[X_D] = k$ da $q_k$; en general lo es $r^{X_n}$.
- **Distribución transitoria.** La ley de $X_n$ se obtiene multiplicando $n$ veces por la matriz de transición de la cadena con barreras absorbentes.

:::figura[Propiedad del juego justo: con p = 0.5, capital 5 y meta 10, la ruina es 0.5 y la duración esperada 25; la curva de ruina es una recta.]{componente="RandomWalkLab"}
```yaml
modo: ruina
capital: 5
meta: 10
p: 0.5
jugadores: 1000
```
:::

:::figura[Propiedad de la desventaja amplificada: con p = 0.47, capital 15 y meta 30, la ruina sube a 0.86, aunque la proporción entre capital y meta es la misma.]{componente="RandomWalkLab"}
```yaml
modo: ruina
capital: 15
meta: 30
p: 0.47
jugadores: 800
```
:::

## Errores comunes

- **Pensar que duplicar la meta y el capital no cambia la ruina.** En el juego justo no la cambia, pero con desventaja la aumenta mucho.
- **Suponer que un juego justo es inofensivo para quien tiene poco capital.** Con capital 1 y meta 10 la ruina es 0.9.
- **Confundir la duración esperada con una duración típica.** La duración tiene una distribución sesgada; muchas partidas terminan pronto y algunas duran mucho más que $d_k$.

:::figura[Error común: poco capital en un juego justo. Con capital 1 y meta 10 nueve de cada diez jugadoras se arruinan, la mayoría en las primeras diez apuestas.]{componente="RandomWalkLab"}
```yaml
modo: ruina
capital: 1
meta: 10
p: 0.5
jugadores: 1000
```
:::

## Conexiones

Generaliza el [[problema-de-la-ruina-del-jugador]] al seguir toda la distribución del capital en el tiempo. La duración es el [[tiempo-de-primera-llegada]] al conjunto $\{0, N\}$, un ejemplo de los [[tiempos-de-paro]]. El análisis del primer paso usa la [[ley-de-probabilidad-total]], y las ecuaciones en diferencias se resuelven igual que las de la [[serie-geometrica]] cuando $r \ne 1$.

## Formulario

:::formula[Ecuación de la ruina]
$$
q_k = p\,q_{k+1} + q\,q_{k-1}, \qquad q_0 = 1,\ q_N = 0
$$

- $q_k$: probabilidad de ruina desde el capital $k$.
- $p$: probabilidad de ganar cada apuesta; $q = 1 - p$, de perderla.
- $N$: meta.
:::

:::formula[Probabilidad de ruina]
$$
q_k = \frac{r^k - r^N}{1 - r^N}\ (p \ne \tfrac12), \qquad q_k = 1 - \frac{k}{N}\ (p = \tfrac12)
$$

- $q_k$: probabilidad de ruina.
- $k$: capital inicial.
- $N$: meta.
- $r = q/p$: cociente de probabilidades de perder y ganar.
:::

:::formula[Ecuación de la duración]
$$
d_k = 1 + p\,d_{k+1} + q\,d_{k-1}, \qquad d_0 = d_N = 0
$$

- $d_k$: duración esperada desde el capital $k$.
- $p$, $q$: probabilidades de ganar y perder.
- $N$: meta.
:::

:::formula[Duración esperada]
$$
d_k = \frac{k}{q - p} - \frac{N}{q - p}\cdot\frac{1 - r^k}{1 - r^N}\ (p \ne \tfrac12), \qquad d_k = k(N - k)\ (p = \tfrac12)
$$

- $d_k$: duración esperada.
- $k$: capital inicial; $N$: meta.
- $p$, $q$: probabilidades de ganar y perder.
- $r = q/p$.
:::

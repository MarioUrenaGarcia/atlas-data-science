---
id: proceso-estocastico
titulo: Proceso estocástico
titulo_en: Stochastic process
alias:
  - proceso aleatorio
  - función aleatoria
modulo: 10
submodulo: '10.1'
orden: 1
nivel: intermedio
prerrequisitos:
  - variable-aleatoria
etiquetas:
  - procesos estocásticos
  - variables aleatorias
  - trayectorias
  - evolución en el tiempo
resumen: >
  Familia de variables aleatorias {Xₜ} indexada por el tiempo y definida sobre un mismo espacio de
  probabilidad. Al fijar t se obtiene una variable aleatoria; al fijar el resultado ω, una trayectoria.
formula: '\{X_t\}_{t \in T}, \qquad X : T \times \Omega \to S, \quad (t, \omega) \mapsto X_t(\omega)'
visualizacion:
  componente: ProcessFoundations
  parametros:
    modo: familia
    proceso: caminata
    corte: 0.6
    realizaciones: 120
referencias:
  - clave: ross-procesos
  - clave: karlin-taylor
publicado: true
---

## Intuición

La temperatura de una ciudad a mediodía cambia de un día a otro de una forma que no se puede predecir con exactitud. Antes de que empiece el año, la temperatura de cada día es una variable aleatoria; cuando el año termina, lo que queda registrado es una sola curva, una de las muchas que pudieron ocurrir.

Un proceso estocástico es el objeto que reúne ambas lecturas. Se puede ver como una colección de variables aleatorias, una por cada instante, que comparten el mismo azar de fondo: la temperatura del 3 de marzo y la del 4 de marzo dependen del mismo clima. También se puede ver como una función aleatoria del tiempo: cada resultado posible del azar produce una curva completa.

Esta doble lectura es la clave del tema. Las preguntas del tipo "cuál es la distribución del valor en el día 60" se responden fijando el tiempo. Las preguntas del tipo "cuántas veces se rebasa los 30 grados en el año" o "cuándo ocurre la primera helada" se refieren a la curva completa y requieren conocer cómo se relacionan los valores en instantes distintos, no solo la distribución de cada uno por separado.

## Definición

:::definicion[Proceso estocástico]
Sea $(\Omega, \mathcal{F}, P)$ un espacio de probabilidad, $T$ un conjunto de índices y $S$ un espacio de estados. Un proceso estocástico es una familia $\{X_t\}_{t \in T}$ de variables aleatorias $X_t : \Omega \to S$, todas definidas sobre el mismo $\Omega$.
:::

Equivalentemente, es una función de dos argumentos
$$
X : T \times \Omega \to S, \qquad (t, \omega) \mapsto X_t(\omega),
$$
tal que para cada $t$ fijo la función $\omega \mapsto X_t(\omega)$ es una variable aleatoria. Al fijar $\omega$, la función $t \mapsto X_t(\omega)$ se llama trayectoria o realización del proceso.

Cuando $T = \{0, 1, 2, \dots\}$ se habla de un proceso de tiempo discreto y se escribe $X_n$; cuando $T = [0, \infty)$, de un proceso de tiempo continuo. El requisito de un espacio de probabilidad común es lo que permite hablar de probabilidades que involucran varios instantes, como $P(X_1 > 0, X_2 > 0)$.

:::nota[Qué significa cada símbolo]
- $\Omega$: espacio muestral, el conjunto de todos los resultados posibles del azar.
- $\omega$: un resultado particular de $\Omega$.
- $\mathcal{F}$: colección de eventos a los que se asigna probabilidad.
- $P$: medida de probabilidad sobre $\mathcal{F}$.
- $T$: conjunto índice, casi siempre el tiempo.
- $t$: un elemento de $T$, un instante.
- $S$: espacio de estados, el conjunto de valores que puede tomar el proceso.
- $X_t$: variable aleatoria que da el estado del proceso en el instante $t$.
- $X_t(\omega)$: valor del proceso en el instante $t$ cuando ocurrió el resultado $\omega$.
:::

## Cómo usar la visualización

La gráfica superior muestra trayectorias de un proceso que se generan una por una: cada nuevo resultado $\omega$ produce una curva completa, dibujada en color, mientras las anteriores quedan en gris. La línea vertical marca un instante fijo $n_0$; los valores de todas las trayectorias en ese instante se acumulan en las barras inferiores, junto con las probabilidades exactas.

El selector cambia el proceso (caminata aleatoria, AR(1), Poisson, browniano o la cadena del clima), el control del instante mueve el corte y el número de resultados fija cuántas trayectorias se generan.

Experimentos sugeridos:

- Aumenta el número de resultados a 400 y observa que las barras del corte se acercan a las probabilidades exactas: la columna de valores es una variable aleatoria.
- Mueve el instante fijo al principio y al final con la caminata y observa que la dispersión de la distribución crece con el tiempo.
- Cambia al AR(1) y observa que, a diferencia de la caminata, la dispersión deja de crecer.

## Ejemplo

Un proceso muy sencillo: se lanza una moneda equilibrada en cada minuto $n = 1, 2, 3$ y se registra $X_n$, la diferencia entre soles y águilas acumulada hasta el minuto $n$, con $X_0 = 0$.

1. El espacio muestral tiene $2^3 = 8$ resultados, por ejemplo $\omega = SAS$.
2. Fijando $\omega = SAS$ se obtiene la trayectoria $X_0 = 0$, $X_1 = 1$, $X_2 = 0$, $X_3 = 1$.
3. Fijando $n = 2$ se obtiene una variable aleatoria: $X_2 = 2$ en los resultados $SS\cdot$ (2 de 8), $X_2 = 0$ en $SA\cdot$ y $AS\cdot$ (4 de 8) y $X_2 = -2$ en $AA\cdot$ (2 de 8). Así $P(X_2 = 2) = 0.25$, $P(X_2 = 0) = 0.5$ y $P(X_2 = -2) = 0.25$.
4. Una pregunta sobre varios instantes: $P(X_1 > 0, X_2 > 0)$ requiere los resultados que empiezan con $SS$, de modo que vale $2/8 = 0.25$, mientras que $P(X_1 > 0)\,P(X_2 > 0) = 0.5 \cdot 0.25 = 0.125$. Los valores en distintos instantes no son independientes.

:::figura[El ejemplo de la moneda: cada resultado ω de tres volados determina una trayectoria completa; con 40 resultados sorteados aparecen a lo sumo las 8 trayectorias posibles.]{componente="ProcessFoundations"}
```yaml
modo: realizacion
pasos: 3
realizaciones: 40
p: 0.5
```
:::

## Propiedades

- **Dos lecturas equivalentes.** Fijar $t$ da una variable aleatoria $X_t$; fijar $\omega$ da una trayectoria $t \mapsto X_t(\omega)$. Las dos son vistas de la misma función $X(t, \omega)$.
- **Clasificación por índice y estados.** Según $T$ y $S$ sean discretos o continuos se obtienen cuatro familias: cadenas de Markov, procesos de conteo, series de tiempo con valores reales y procesos de difusión.
- **La ley no está determinada por las marginales.** Conocer la distribución de cada $X_t$ por separado no basta; se necesitan las distribuciones conjuntas de varios instantes, llamadas distribuciones finito-dimensionales.
- **Momentos como funciones del tiempo.** La media $\mu(t) = \mathbb{E}[X_t]$ y la covarianza $K(s, t) = \operatorname{Cov}(X_s, X_t)$ son funciones deterministas que resumen al proceso.

:::figura[Propiedad: los cuatro tipos de proceso según el conjunto índice y el espacio de estados, simulados al mismo ritmo.]{componente="ProcessFoundations"}
```yaml
modo: galeria
trayectorias: 3
```
:::

:::figura[Propiedad: con un proceso de Poisson, cada resultado ω es una escalera de conteo y el corte vertical en un instante fijo produce una variable aleatoria con distribución de Poisson.]{componente="ProcessFoundations"}
```yaml
modo: familia
proceso: poisson
corte: 0.5
realizaciones: 200
```
:::

:::figura[Propiedad: dos procesos con la misma distribución normal en cada instante pero con nubes de pares muy distintas; las marginales no determinan al proceso.]{componente="ProcessFoundations"}
```yaml
modo: finito-dimensional
s: 0.4
t: 0.9
realizaciones: 300
```
:::

## Errores comunes

- **Pensar que un proceso es una sola variable aleatoria que cambia.** Es una familia de variables, una por instante, ligadas por el mismo $\omega$. La dependencia entre instantes es parte del modelo.
- **Confundir la trayectoria observada con el proceso.** Una serie de datos es una sola realización. Las propiedades del proceso, como $\mathbb{E}[X_t]$, se refieren al conjunto de todas las trayectorias posibles, no al promedio a lo largo de la curva observada.
- **Suponer independencia entre instantes.** En casi todos los procesos de interés los valores en instantes cercanos están correlacionados, como en el ejemplo de la moneda.

:::figura[Error común: el promedio de una sola trayectoria a lo largo del tiempo no es la media del proceso en un instante. Con la cadena del clima, el corte vertical reúne muchas trayectorias en un mismo día.]{componente="ProcessFoundations"}
```yaml
modo: familia
proceso: markov
corte: 0.3
realizaciones: 150
```
:::

## Conexiones

Generaliza la noción de [[variable-aleatoria]] a una familia indexada por el tiempo, construida sobre un [[espacio-muestral]] común. Cada valor $X_t$ tiene su propia [[funcion-de-distribucion-acumulada]] y sus momentos, como la [[esperanza-matematica]] y la [[varianza]]. Las caminatas aleatorias, las cadenas de Markov, el proceso de Poisson y el movimiento browniano son los ejemplos centrales de este módulo, y la [[ley-fuerte-de-los-grandes-numeros]] describe el comportamiento de una trayectoria particular de promedios.

## Formulario

:::formula[Proceso estocástico]
$$
\{X_t\}_{t \in T}, \qquad X_t : \Omega \to S
$$

- $X_t$: variable aleatoria que da el estado del proceso en el instante $t$.
- $t$: instante, elemento del conjunto índice.
- $T$: conjunto índice (tiempo).
- $\Omega$: espacio muestral común a todas las variables.
- $S$: espacio de estados.
:::

:::formula[Función de dos argumentos]
$$
X : T \times \Omega \to S, \qquad (t, \omega) \mapsto X_t(\omega)
$$

- $X$: el proceso visto como función de dos argumentos.
- $T \times \Omega$: pares formados por un instante y un resultado.
- $t$: instante.
- $\omega$: resultado del azar.
- $S$: espacio de estados.
- $X_t(\omega)$: valor del proceso en $t$ para el resultado $\omega$.
:::

:::formula[Función de media]
$$
\mu(t) = \mathbb{E}[X_t]
$$

- $\mu(t)$: valor esperado del proceso en el instante $t$.
- $\mathbb{E}$: esperanza.
- $X_t$: valor del proceso en el instante $t$.
:::

:::formula[Función de covarianza]
$$
K(s, t) = \operatorname{Cov}(X_s, X_t) = \mathbb{E}[(X_s - \mu(s))(X_t - \mu(t))]
$$

- $s, t$: dos instantes.
- $K(s, t)$: covarianza entre los valores del proceso en $s$ y en $t$.
- $\operatorname{Cov}$: covarianza.
- $X_s$, $X_t$: valores del proceso en $s$ y en $t$.
- $\mu(s)$, $\mu(t)$: medias del proceso en esos instantes.
- $\mathbb{E}$: esperanza.
:::

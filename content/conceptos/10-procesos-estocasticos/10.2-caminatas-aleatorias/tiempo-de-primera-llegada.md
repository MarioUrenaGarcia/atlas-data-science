---
id: tiempo-de-primera-llegada
titulo: Tiempo de primera llegada
titulo_en: First passage time
alias:
  - tiempo de primer paso
  - tiempo de alcance
  - tiempo de golpe
modulo: 10
submodulo: '10.2'
orden: 6
nivel: basico
prerrequisitos:
  - caminata-simetrica-y-asimetrica
  - tiempos-de-paro
etiquetas:
  - caminatas aleatorias
  - tiempos de paro
  - colas pesadas
  - teorema del tiempo de llegada
resumen: >
  Primer instante Tₐ en que la caminata alcanza el nivel a. Cumple P(Tₐ = n) = (a/n)P(Sₙ = a); en el
  juego justo es finito con probabilidad 1 pero tiene esperanza infinita.
formula: 'T_a = \min\{n \ge 0 : S_n = a\}, \qquad P(T_a = n) = \frac{|a|}{n}\,P(S_n = a)'
visualizacion:
  componente: RandomWalkLab
  parametros:
    modo: primera-llegada
    nivel: 3
    p: 0.5
    horizonte: 200
    caminantes: 1000
referencias:
  - clave: durrett
  - clave: ross-procesos
publicado: true
---

## Intuición

Un estudiante va 3 puntos abajo en una competencia de preguntas y cada pregunta la gana o la pierde con la misma probabilidad. ¿Cuántas preguntas tardará en emparejarse con su rival que va 3 arriba? O, en otra lectura, ¿cuánto tarda una acción en subir 3 pesos?

El tiempo de primera llegada es la respuesta: el primer instante en que la caminata toca un nivel fijo. Es un tiempo aleatorio que se reconoce al momento de ocurrir, es decir, un tiempo de paro. Su distribución tiene dos rasgos notables en el juego justo. Primero, la llegada es segura: tarde o temprano la caminata alcanza cualquier nivel. Segundo, la espera puede ser enorme: la probabilidad de tardar más de $n$ pasos decae solo como $1/\sqrt{n}$, tan despacio que el tiempo promedio de espera es infinito.

Si la caminata tiene deriva hacia el nivel, la espera promedio se vuelve finita y vale la distancia dividida entre la velocidad de la deriva. Si la deriva va en contra, puede que nunca llegue.

## Definición

:::definicion[Tiempo de primera llegada]
Para la caminata aleatoria simple $S_n$ que parte de 0 y un entero $a \ne 0$,
$$
T_a = \min\{n \ge 0 : S_n = a\},
$$
con $T_a = \infty$ si el nivel nunca se alcanza.
:::

:::teorema[Teorema del tiempo de llegada]
Para todo $n \ge 1$,
$$
P(T_a = n) = \frac{|a|}{n}\,P(S_n = a).
$$
:::

Además, con $q = 1 - p$ y $a > 0$:
$$
P(T_a < \infty) = \begin{cases} 1, & p \ge \tfrac12, \\ (p/q)^a, & p < \tfrac12, \end{cases} \qquad
\mathbb{E}[T_a] = \begin{cases} \dfrac{a}{2p - 1}, & p > \tfrac12, \\ \infty, & p \le \tfrac12. \end{cases}
$$

:::nota[Qué significa cada símbolo]
- $S_n$: posición de la caminata después de $n$ pasos.
- $a$: nivel objetivo, entero distinto de 0.
- $T_a$: primer instante en que $S_n = a$.
- $|a|$: distancia al nivel.
- $p$, $q$: probabilidades de subir y bajar.
- $P(T_a < \infty)$: probabilidad de llegar alguna vez.
- $a/(2p - 1)$: distancia entre la velocidad de la deriva.
:::

## Cómo usar la visualización

Mil caminantes avanzan al mismo tiempo y cada uno se detiene al tocar el nivel $a$ (línea punteada). Abajo, el histograma de los tiempos de llegada se llena conforme pasa el tiempo, con la probabilidad exacta $P(T_a = n)$ marcada. La fórmula de arriba evalúa el teorema del tiempo de llegada en el paso actual. El panel compara la fracción que ya llegó con $P(T_a \le n)$ y muestra la probabilidad de llegar alguna vez y la esperanza.

Los controles fijan el nivel, la probabilidad de subir, el horizonte y el número de caminantes.

Experimentos sugeridos:

- Con $p = 0.5$, observa que al final del horizonte todavía falta una fracción apreciable de caminantes: la cola es pesada.
- Sube $p$ a 0.6 y observa que casi todos llegan antes del paso 50 y que la esperanza se vuelve finita, $a/0.2$.
- Baja $p$ a 0.4 y observa que la fracción que llega se estanca cerca de $(2/3)^a$.

## Ejemplo

Un estudiante necesita ganar 3 preguntas más que su rival; cada pregunta la gana con probabilidad 0.5.

1. Lo antes que puede lograrlo es en 3 preguntas: $P(T_3 = 3) = \frac{3}{3}P(S_3 = 3) = 1/8 = 0.125$.
2. En 4 preguntas es imposible, por paridad.
3. En 5 preguntas: $P(S_5 = 3) = \binom{5}{4}/32 = 5/32$ y $P(T_3 = 5) = \frac{3}{5} \cdot \frac{5}{32} = 0.0938$.
4. Probabilidad de lograrlo en a lo sumo 5 preguntas: $0.125 + 0.0938 = 0.219$.
5. La probabilidad de lograrlo alguna vez es 1, pero la esperanza de $T_3$ es infinita. Si el estudiante ganara cada pregunta con probabilidad 0.6, esperaría $3/0.2 = 15$ preguntas.

:::figura[El ejemplo del estudiante: llegadas al nivel 3 con p = 0.5. Las dos primeras barras valen 0.125 y 0.094.]{componente="RandomWalkLab"}
```yaml
modo: primera-llegada
nivel: 3
p: 0.5
horizonte: 120
caminantes: 2000
```
:::

## Propiedades

- **Tiempo de paro.** $\{T_a = n\}$ depende solo de $S_1, \dots, S_n$.
- **Distribución acumulada por reflexión.** $P(T_a \le n) = P(\max_{k \le n} S_k \ge a)$, que en el caso simétrico vale $2P(S_n > a) + P(S_n = a)$.
- **Cola pesada.** Para $p = \tfrac12$, $P(T_a > n) \approx a\sqrt{2/(\pi n)}$, de modo que $\mathbb{E}[T_a] = \infty$.
- **Suma de llegadas.** $T_a$ es la suma de $a$ copias independientes de $T_1$, porque para llegar a $a$ hay que llegar primero a 1, luego a 2, y así sucesivamente.
- **Caso con deriva favorable.** Si $p > \tfrac12$, $\mathbb{E}[T_a] = a/(2p-1)$ y $\operatorname{Var}(T_a) = 4apq/(2p-1)^3$.

:::figura[Propiedad con deriva favorable: con p = 0.6 las llegadas al nivel 3 se concentran y la esperanza es 15.]{componente="RandomWalkLab"}
```yaml
modo: primera-llegada
nivel: 3
p: 0.6
horizonte: 120
caminantes: 1500
```
:::

:::figura[Caso con deriva en contra: con p = 0.4 solo una fracción (2/3)³ = 0.296 llega alguna vez al nivel 3.]{componente="RandomWalkLab"}
```yaml
modo: primera-llegada
nivel: 3
p: 0.4
horizonte: 300
caminantes: 1500
```
:::

## Errores comunes

- **Creer que llegada segura implica espera promedio finita.** En el juego justo $P(T_a < \infty) = 1$ y $\mathbb{E}[T_a] = \infty$.
- **Estimar la esperanza con el promedio de una simulación truncada.** El promedio de los tiempos observados depende del horizonte y crece sin estabilizarse.
- **Olvidar la paridad.** $T_a$ solo toma valores con la paridad de $a$.

:::figura[Error común: espera promedio. Con nivel 1 y horizonte 1000, cerca de 2.5 % de los caminantes sigue sin llegar, y son ellos los que hacen infinita la esperanza.]{componente="RandomWalkLab"}
```yaml
modo: primera-llegada
nivel: 1
p: 0.5
horizonte: 1000
caminantes: 2000
```
:::

## Conexiones

Es el ejemplo central de los [[tiempos-de-paro]] en la [[caminata-simetrica-y-asimetrica]]. Su distribución acumulada se obtiene con el [[principio-de-reflexion]], y la cola pesada explica la [[recurrencia-y-transitoriedad]] nula de la caminata en una dimensión. En la [[paradoja-de-san-petersburgo]] y en el [[problema-de-la-ruina-del-jugador]] aparecen tiempos de llegada con esperanzas sorprendentes.

## Formulario

:::formula[Tiempo de primera llegada]
$$
T_a = \min\{n \ge 0 : S_n = a\}
$$

- $T_a$: primer instante en que la caminata toca $a$.
- $n$: número de pasos.
- $S_n$: posición tras $n$ pasos.
- $a$: nivel objetivo.
:::

:::formula[Teorema del tiempo de llegada]
$$
P(T_a = n) = \frac{|a|}{n}\,P(S_n = a)
$$

- $T_a$: tiempo de primera llegada a $a$.
- $n$: instante con la paridad de $a$, $n \ge |a|$.
- $|a|$: distancia al nivel.
- $S_n$: posición tras $n$ pasos.
:::

:::formula[Probabilidad de llegar]
$$
P(T_a < \infty) = \min\!\left(1, (p/q)^a\right), \qquad a > 0
$$

- $T_a$: tiempo de primera llegada.
- $p$, $q$: probabilidades de subir y bajar.
- $a$: nivel positivo.
:::

:::formula[Esperanza con deriva favorable]
$$
\mathbb{E}[T_a] = \frac{a}{2p - 1}, \qquad p > \tfrac12
$$

- $\mathbb{E}[T_a]$: tiempo esperado de llegada.
- $a$: distancia al nivel.
- $2p - 1$: deriva por paso.
:::

:::formula[Cola en el juego justo]
$$
P(T_a > n) \approx a\sqrt{\frac{2}{\pi n}}
$$

- $T_a$: tiempo de primera llegada.
- $a$: nivel.
- $n$: número de pasos; la cola decae como $n^{-1/2}$.
:::

---
id: principio-de-reflexion
titulo: Principio de reflexión
titulo_en: Reflection principle
alias:
  - método de reflexión
  - principio de reflexión de André
  - distribución del máximo de una caminata
modulo: 10
submodulo: '10.2'
orden: 4
nivel: intermedio
prerrequisitos:
  - caminata-simetrica-y-asimetrica
  - tiempos-de-paro
etiquetas:
  - caminatas aleatorias
  - máximo
  - conteo de trayectorias
  - biyección
resumen: >
  Reflejar una caminata simétrica a partir de su primera llegada a un nivel a produce otra caminata
  igual de probable. De ahí sale P(máx Sₖ ≥ a) = 2P(Sₙ > a) + P(Sₙ = a).
formula: 'P\Big(\max_{k \le n} S_k \ge a\Big) = 2P(S_n > a) + P(S_n = a)'
visualizacion:
  componente: ReflectionPrinciple
  parametros:
    pasos: 20
    nivel: 3
    caminatas: 400
referencias:
  - clave: durrett
  - clave: karlin-taylor
publicado: true
---

## Intuición

El precio de una acción sube o baja un peso cada día con la misma probabilidad. Un inversionista quiere saber qué tan probable es que en las próximas dos semanas el precio llegue, en algún momento, a ganar 3 pesos. Calcular la probabilidad de que termine arriba de 3 pesos es fácil con la binomial; la pregunta sobre el máximo parece mucho más difícil, porque depende de toda la trayectoria.

El principio de reflexión resuelve esto con un truco de espejo. Tome cualquier trayectoria que toque el nivel 3 y termine debajo de él. Desde el primer instante en que tocó el 3, refleje el resto del camino como en un espejo horizontal colocado en ese nivel: cada subida se vuelve bajada y viceversa. El resultado es una trayectoria que termina arriba de 3. Como la caminata es simétrica, la trayectoria reflejada es exactamente igual de probable que la original.

Esta correspondencia uno a uno permite contar las trayectorias que tocaron el nivel y terminaron abajo contando las que terminan arriba, que sí se calculan con la binomial. Por eso la probabilidad de alcanzar un nivel es aproximadamente el doble de la de terminar arriba de él.

## Definición

:::teorema[Principio de reflexión]
Sea $S_n$ la caminata aleatoria simple simétrica que parte de 0, $M_n = \max_{0 \le k \le n} S_k$ su máximo y $a \ge 1$ un entero. Para todo entero $b \le a$,
$$
P(M_n \ge a,\ S_n = b) = P(S_n = 2a - b).
$$
Sumando sobre $b$,
$$
P(M_n \ge a) = 2P(S_n > a) + P(S_n = a).
$$
:::

:::demostracion
Sea $\tau_a = \min\{k : S_k = a\}$, un tiempo de paro. A cada trayectoria con $\tau_a \le n$ y $S_n = b$ se le asocia la trayectoria que coincide con ella hasta $\tau_a$ y después usa los pasos opuestos: $S'_k = 2a - S_k$ para $k \ge \tau_a$. La nueva trayectoria termina en $2a - b \ge a$ y también toca $a$ por primera vez en $\tau_a$, así que la correspondencia es una biyección entre las trayectorias que tocan $a$ y terminan en $b$ y las que terminan en $2a - b$ (estas siempre tocan $a$). Las dos tienen la misma probabilidad $2^{-n}$. Por último, $P(M_n \ge a) = \sum_{b < a} P(S_n = 2a - b) + \sum_{b \ge a} P(S_n = b) = P(S_n > a) + P(S_n \ge a)$.
:::

:::nota[Qué significa cada símbolo]
- $S_n$: posición de la caminata simétrica después de $n$ pasos.
- $M_n$: máximo de la caminata en los instantes $0, 1, \dots, n$.
- $a$: nivel que se quiere alcanzar.
- $b$: posición final de la caminata.
- $2a - b$: posición final de la trayectoria reflejada.
- $\tau_a$: primer instante en que la caminata llega a $a$.
- $S'_k$: trayectoria reflejada.
:::

## Cómo usar la visualización

Se generan caminatas una tras otra. Cuando la caminata actual toca el nivel $a$, se sombrea el tramo posterior a la primera llegada y se dibuja su reflejo. En las barras de abajo, cada barra cuenta las caminatas que tocaron $a$ y terminaron en $b$; el marcador azul es $P(S_n = 2a - b)$ para $b \le a$ y $P(S_n = b)$ para $b > a$; las barras verdes ($b < a$) son las que se cuentan por su reflejo. El panel compara la fracción de caminatas con máximo mayor o igual que $a$ con el valor exacto.

Con una sola caminata (control $K = 1$) la trayectoria se revela paso a paso.

Experimentos sugeridos:

- Compara la lectura "2P(Sₙ > a) + P(Sₙ = a)" con "P(Sₙ ≥ a), sin reflexión": la probabilidad de tocar el nivel es casi el doble.
- Observa que las barras verdes, a la izquierda de $a$, son la imagen en espejo de las de la derecha.
- Baja los pasos a 10 y el nivel a 2 y verifica que la fracción se acerca a 0.5488, el valor del ejemplo.

## Ejemplo

Una acción sube o baja un peso por día con probabilidad 1/2, durante $n = 10$ días. ¿Cuál es la probabilidad de que en algún día gane al menos 2 pesos respecto al precio inicial?

1. Con la binomial, $P(S_{10} = 2) = \binom{10}{6}/2^{10} = 210/1024 = 0.2051$.
2. $P(S_{10} > 2) = P(S_{10} \in \{4, 6, 8, 10\}) = (120 + 45 + 10 + 1)/1024 = 176/1024 = 0.1719$.
3. Principio de reflexión: $P(M_{10} \ge 2) = 2(0.1719) + 0.2051 = 0.5488$.
4. En cambio $P(S_{10} \ge 2) = 0.3770$: la probabilidad de tocar el nivel es mucho mayor que la de terminar arriba de él.
5. Conteo directo con la biyección: de las 252 trayectorias que terminan en 0, las que tocan el 2 son tantas como las que terminan en 4, es decir $\binom{10}{7} = 120$.

:::figura[El ejemplo de la acción: una trayectoria de 10 días que toca el nivel 2 y su reflejo a partir de la primera llegada.]{componente="ReflectionPrinciple"}
```yaml
pasos: 10
nivel: 2
caminatas: 1
semilla: 16
```
:::

:::figura[El ejemplo de la acción con 2000 repeticiones: la fracción que tocó el nivel 2 se acerca a 0.5488.]{componente="ReflectionPrinciple"}
```yaml
pasos: 10
nivel: 2
caminatas: 2000
```
:::

## Propiedades

- **Distribución del máximo.** $P(M_n = a) = P(S_n = a) + P(S_n = a + 1)$, porque solo una de las dos tiene la paridad de $n$.
- **Tiempo de primera llegada.** $\{M_n \ge a\} = \{\tau_a \le n\}$, así que el principio da la distribución acumulada de $\tau_a$.
- **Teorema de la boleta.** El número de trayectorias de $(0, 0)$ a $(n, b)$, con $b > 0$, que se mantienen estrictamente positivas es $\frac{b}{n}\binom{n}{(n+b)/2}$; se obtiene restando las que tocan 0, contadas por reflexión.
- **Versión continua.** Para el movimiento browniano, $P(\max_{s \le t} W_s \ge a) = 2P(W_t \ge a)$.
- **Solo para caminatas simétricas.** Con $p \ne \tfrac12$ la trayectoria reflejada tiene otra probabilidad y la identidad cambia por un factor $(q/p)^{a - b}$.

:::figura[Propiedad del máximo: con 60 pasos y nivel 6, la probabilidad de tocar el nivel es 0.44, contra 0.26 de terminar en el nivel o arriba.]{componente="ReflectionPrinciple"}
```yaml
pasos: 60
nivel: 6
caminatas: 1500
```
:::

## Errores comunes

- **Calcular la probabilidad de alcanzar un nivel como la de terminar arriba de él.** Se subestima casi a la mitad: muchas trayectorias tocan el nivel y luego bajan.
- **Reflejar desde el principio de la trayectoria.** La reflexión empieza en la primera llegada al nivel; reflejar antes cambia el punto de partida.
- **Aplicarlo a caminatas asimétricas sin corregir.** La biyección conserva el número de trayectorias, pero no su probabilidad cuando $p \ne \tfrac12$.

:::figura[Error común: tocar contra terminar arriba. Con 100 pasos y nivel 10, cerca de 0.32 de las caminatas toca el nivel y solo cerca de 0.18 termina en él o arriba.]{componente="ReflectionPrinciple"}
```yaml
pasos: 100
nivel: 10
caminatas: 1500
```
:::

## Conexiones

Se aplica a la [[caminata-simetrica-y-asimetrica]] en el caso simétrico, reflejando en un tiempo que es uno de los [[tiempos-de-paro]]. Es un argumento biyectivo como los de [[funciones-inyectivas-suprayectivas-y-biyectivas]], y sus conteos son coeficientes de la [[distribucion-binomial]]. La [[ley-del-logaritmo-iterado]] describe el crecimiento del máximo a largo plazo y el [[teorema-de-donsker]] lleva el principio a su versión para el movimiento browniano.

## Formulario

:::formula[Principio de reflexión puntual]
$$
P(M_n \ge a,\ S_n = b) = P(S_n = 2a - b), \qquad b \le a
$$

- $M_n$: máximo de la caminata simétrica hasta el paso $n$.
- $S_n$: posición tras $n$ pasos.
- $a$: nivel entero positivo.
- $b$: posición final; $2a - b$, la de la trayectoria reflejada.
:::

:::formula[Probabilidad de alcanzar un nivel]
$$
P(M_n \ge a) = 2P(S_n > a) + P(S_n = a)
$$

- $M_n$: máximo hasta $n$.
- $S_n$: posición tras $n$ pasos.
- $a$: nivel entero positivo.
:::

:::formula[Trayectoria reflejada]
$$
S'_k = \begin{cases} S_k, & k \le \tau_a \\ 2a - S_k, & k > \tau_a \end{cases}
$$

- $S'_k$: trayectoria reflejada en el paso $k$.
- $S_k$: trayectoria original.
- $\tau_a$: primer paso en que la caminata llega a $a$.
- $a$: nivel del espejo.
:::

:::formula[Teorema de la boleta]
$$
\#\{\text{trayectorias positivas de } (0,0) \text{ a } (n, b)\} = \frac{b}{n}\binom{n}{\frac{n+b}{2}}
$$

- $\#$: número de trayectorias.
- $n$: número de pasos.
- $b > 0$: posición final.
- $\binom{n}{\frac{n+b}{2}}$: total de trayectorias de 0 a $b$ en $n$ pasos.
:::

:::formula[Versión browniana]
$$
P\Big(\max_{s \le t} W_s \ge a\Big) = 2P(W_t \ge a)
$$

- $W_s$: movimiento browniano estándar en el instante $s$.
- $s$: instantes entre 0 y $t$.
- $t$: horizonte.
- $a > 0$: nivel.
:::

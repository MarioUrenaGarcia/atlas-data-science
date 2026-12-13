---
id: movimiento-browniano-como-limite-de-caminatas-aleatorias
titulo: Movimiento browniano como límite de caminatas aleatorias
titulo_en: Brownian motion as a scaling limit of random walks
alias:
  - teorema de Donsker
  - principio de invariancia
  - límite de escala de caminatas
modulo: 10
submodulo: '10.7'
orden: 2
nivel: avanzado
prerrequisitos:
  - movimiento-browniano
  - caminata-aleatoria-simple
  - teorema-central-del-limite
etiquetas:
  - movimiento browniano
  - caminatas aleatorias
  - principio de invariancia
  - límite de escala
resumen: >
  Una caminata aleatoria con pasos de media cero y varianza finita, con el tiempo comprimido por n y el
  espacio por raíz de n, converge al movimiento browniano como proceso completo (teorema de Donsker).
formula: 'S^{(n)}(t) = \frac{S_{\lfloor n t \rfloor}}{\sigma \sqrt{n}} \ \Longrightarrow \ W_t'
visualizacion:
  componente: BrownianLimit
  parametros:
    modo: refinamiento
    nivelMaximo: 10
referencias:
  - clave: durrett
  - clave: karlin-taylor
publicado: true
---

## Intuición

Una caminata aleatoria da un paso hacia arriba o hacia abajo en cada unidad de tiempo. Vista de lejos, con miles de pasos en la pantalla, la escalera se confunde con una curva irregular. Si se dibujan $n$ pasos en el intervalo $[0, 1]$, cada paso dura $1/n$, y para que la curva no se salga de la pantalla ni se aplaste en una línea, la altura de cada paso debe ser $1/\sqrt{n}$: es la escala en la que la suma de $n$ pasos tiene varianza 1.

Con esa doble compresión, la caminata se parece cada vez más a un movimiento browniano. No solo su valor final se vuelve normal, como dice el teorema central del límite; la trayectoria completa, con sus subidas, bajadas y máximos, se acerca a la de un movimiento browniano. Ese es el teorema de Donsker.

Lo notable es que el límite no depende de los pasos: volados, dados centrados o tiempos exponenciales centrados producen el mismo movimiento browniano, siempre que tengan media cero y varianza finita. Por eso se llama principio de invariancia, y por eso el movimiento browniano aparece en tantos lugares.

## Definición

:::teorema[Teorema de Donsker]
Sean $X_1, X_2, \dots$ independientes e idénticamente distribuidas con $\mathbb{E}[X_i] = 0$ y $\operatorname{Var}(X_i) = \sigma^2 \in (0, \infty)$, y $S_k = X_1 + \dots + X_k$. El proceso reescalado
$$
S^{(n)}(t) = \frac{S_{\lfloor n t \rfloor}}{\sigma \sqrt{n}}, \qquad t \in [0, 1],
$$
converge en distribución, como proceso en el espacio de trayectorias, al movimiento browniano estándar $(W_t)_{t \in [0, 1]}$.
:::

En consecuencia, para cualquier funcional continuo $F$ de la trayectoria, $F(S^{(n)}) \Rightarrow F(W)$: el máximo, el tiempo pasado sobre cero o el valor final de la caminata reescalada convergen a los del movimiento browniano.

:::nota[Qué significa cada símbolo]
- $X_i$: paso $i$ de la caminata, con media 0 y varianza $\sigma^2$.
- $S_k$: posición de la caminata después de $k$ pasos.
- $n$: número de pasos que se comprimen en el intervalo $[0, 1]$.
- $\lfloor n t \rfloor$: mayor entero que no supera $n t$, el número de pasos dados hasta el tiempo $t$.
- $S^{(n)}(t)$: caminata reescalada en tiempo y espacio.
- $\Longrightarrow$: convergencia en distribución de procesos.
- $F$: funcional de la trayectoria, como el máximo.
:::

## Cómo usar la visualización

Se fija una trayectoria browniana muy fina, en gris. Dentro de ella se construyen caminatas con pasos de tamaño $1/\sqrt{n}$: cada paso ocurre cuando la trayectoria se aleja esa distancia de la caminata. Al reproducir, $n$ se duplica en cada etapa y la escalera azul se dibuja de izquierda a derecha. La gráfica izquierda inferior muestra la distancia máxima entre la caminata y la trayectoria contra $n$; la derecha, la ley exacta de la caminata en $t = 1$ contra la normal estándar.

Se controlan el número de etapas y la semilla.

Experimentos sugeridos:

- Observa que con $n = 8$ la escalera apenas sigue la forma de la trayectoria y con $n = 1024$ casi la cubre.
- Verifica en la gráfica logarítmica que la distancia máxima baja con $n$.
- Observa que el histograma de la ley en $t = 1$ se ajusta cada vez mejor a la campana normal.

## Ejemplo

Una caminata con volados de $\pm 1$ tiene $\sigma = 1$. Con $n = 100$ pasos en $[0, 1]$:

1. Cada paso dura $1/100$ y mide $1/\sqrt{100} = 0.1$.
2. En $t = 1$, $S^{(100)}(1) = S_{100}/10$ tiene media 0 y varianza 1.
3. Probabilidad de que $S^{(100)}(1) \ge 1$: exacta, $P(S_{100} \ge 10) = 0.184$; con el límite browniano sin corrección, $P(W_1 \ge 1) = 0.159$. Como $S_{100}$ solo toma valores pares, el umbral real está entre 8 y 10: con la corrección de continuidad, $P(W_1 \ge 0.9) = 0.184$.
4. Para el máximo: $P(\max_{t \le 1} S^{(100)}(t) \ge 1)$ se aproxima con $P(\max_{t \le 1} W_t \ge 1) = 2 P(W_1 \ge 1) = 0.317$.
5. Al aumentar $n$, las dos probabilidades de la caminata se acercan a las del movimiento browniano.

:::figura[El ejemplo de los volados: el histograma de S_n / √n en t = 1 se ajusta a la normal estándar conforme n se duplica, y las trayectorias reescaladas se vuelven brownianas.]{componente="BrownianLimit"}
```yaml
modo: distribucion
pasos: signo
exponente: 0.5
nivelMaximo: 9
caminatas: 2000
```
:::

## Propiedades

- **Invariancia.** El límite es el mismo para cualquier ley de pasos con media cero y varianza finita.
- **Funcionales continuos.** Máximos, tiempos sobre cero y otros funcionales de la caminata convergen a los del movimiento browniano; así se obtiene, por ejemplo, la ley del arcoseno.
- **Escala correcta.** El exponente 1/2 es el único que da un límite no trivial: con un exponente menor la caminata explota y con uno mayor se aplasta en cero.
- **Construcción del movimiento browniano.** El teorema da una forma de simularlo y de probar su existencia como límite de objetos discretos.

:::figura[Propiedad de invariancia con pasos de dado centrado: aunque los pasos toman seis valores, S_n / √n converge a la misma normal y las trayectorias se ven brownianas.]{componente="BrownianLimit"}
```yaml
modo: distribucion
pasos: dado
exponente: 0.5
nivelMaximo: 9
caminatas: 2000
```
:::

:::figura[Propiedad de invariancia con pasos exponenciales centrados, que son asimétricos: el límite sigue siendo la normal estándar.]{componente="BrownianLimit"}
```yaml
modo: distribucion
pasos: exponencial
exponente: 0.5
nivelMaximo: 9
caminatas: 2000
```
:::

## Errores comunes

- **Usar la escala $1/n$ en el espacio.** Con $S_n/n$ la trayectoria se aplasta en cero, por la ley de los grandes números; la escala que conserva la variabilidad es $1/\sqrt{n}$.
- **Pensar que solo converge el valor final.** El teorema central del límite habla del valor en $t = 1$; el de Donsker, de toda la trayectoria, lo que permite aproximar máximos y tiempos de cruce.
- **Aplicarlo con varianza infinita.** Si los pasos tienen colas pesadas sin varianza finita, el límite es un proceso de Lévy estable con saltos, no el movimiento browniano.

:::figura[Error común: escala incorrecta. Con el exponente 1 en lugar de 1/2, la caminata reescalada S_n / n se aplasta en cero conforme n crece.]{componente="BrownianLimit"}
```yaml
modo: distribucion
pasos: signo
exponente: 1
nivelMaximo: 9
caminatas: 2000
```
:::

## Conexiones

Generaliza el [[teorema-central-del-limite]] de un valor a toda la trayectoria de la [[caminata-aleatoria-simple]], y su límite es el [[movimiento-browniano]]. Explica por qué la [[ley-del-arcoseno]] y el [[principio-de-reflexion]] de las caminatas tienen versiones brownianas, y por qué las [[propiedades-de-las-trayectorias-brownianas]] se intuyen desde caminatas finas. Con pasos de varianza infinita el límite es uno de los [[procesos-de-levy]] estables.

## Formulario

:::formula[Caminata reescalada]
$$
S^{(n)}(t) = \frac{S_{\lfloor n t \rfloor}}{\sigma \sqrt{n}}
$$

- $S_k$: suma de los primeros $k$ pasos.
- $n$: pasos por unidad de tiempo.
- $\sigma$: desviación estándar de un paso.
- $\lfloor n t \rfloor$: pasos dados hasta el tiempo $t$.
:::

:::formula[Teorema de Donsker]
$$
S^{(n)} \Longrightarrow W \quad \text{en } [0, 1]
$$

- $S^{(n)}$: caminata reescalada como proceso.
- $W$: movimiento browniano estándar.
- $\Longrightarrow$: convergencia en distribución de procesos.
:::

:::formula[Máximo del movimiento browniano]
$$
P\Big(\max_{t \le 1} W_t \ge a\Big) = 2\,P(W_1 \ge a)
$$

- $a > 0$: nivel.
- $W_1$: valor del movimiento browniano en $t = 1$.
:::

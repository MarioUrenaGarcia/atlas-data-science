---
id: tiempo-de-mezcla
titulo: Tiempo de mezcla
titulo_en: Mixing time
alias:
  - tiempo de mezclado
  - tiempo de relajación
  - brecha espectral
modulo: 10
submodulo: '10.3'
orden: 18
nivel: avanzado
prerrequisitos:
  - convergencia-a-la-distribucion-estacionaria
etiquetas:
  - cadenas de Markov
  - mezcla
  - variación total
  - brecha espectral
resumen: >
  Número de pasos necesarios para que la ley de la cadena quede a distancia de variación total menor
  que un umbral, usualmente 1/4, de la estacionaria, sin importar el estado inicial.
formula: 't_{\text{mix}}(\varepsilon) = \min\{n : d(n) \le \varepsilon\}, \qquad d(n) = \max_i \big\|\mathbf{P}^n(i,\cdot) - \boldsymbol{\pi}\big\|_{TV}'
visualizacion:
  componente: MarkovAnalysis
  parametros:
    modo: mezcla
    cadena: ciclo
    tamano: 12
referencias:
  - clave: norris
  - clave: durrett
publicado: true
---

## Intuición

Un guardia de seguridad patrulla un circuito de casetas dispuestas en círculo. Cada hora se queda en su caseta o camina a una vecina, al azar. Si al inicio del turno está en la caseta 1, después de una hora su posición es muy predecible; después de muchas horas, cualquier caseta es igual de probable. ¿Cuántas horas hacen falta para que su posición inicial ya no importe?

El tiempo de mezcla responde esa pregunta con precisión. Se mide la distancia entre la ley de la cadena y la estacionaria, tomando el peor punto de partida, y se cuenta cuántos pasos tarda en bajar de un umbral, que por convención es 1/4. Después de ese tiempo la cadena está "bien mezclada": la información del inicio es poca.

Lo interesante es cómo crece con el tamaño del sistema. En el circuito de casetas el guardia se mueve como una caminata aleatoria, que recorre una distancia del orden de la raíz del tiempo; para cubrir un circuito de $N$ casetas necesita del orden de $N^2$ horas. Duplicar el circuito cuadruplica el tiempo de mezcla. En otras cadenas, como el barajado de cartas, el tiempo crece mucho más despacio, y entender esas diferencias es el tema central de la teoría de mezcla.

## Definición

:::definicion[Tiempo de mezcla]
Para una cadena irreducible y aperiódica con estacionaria $\boldsymbol{\pi}$, sea
$$
d(n) = \max_{i \in S} \big\|\mathbf{P}^n(i,\cdot) - \boldsymbol{\pi}\big\|_{TV}.
$$
El tiempo de mezcla con tolerancia $\varepsilon$ es $t_{\text{mix}}(\varepsilon) = \min\{n \ge 0 : d(n) \le \varepsilon\}$, y se escribe $t_{\text{mix}} = t_{\text{mix}}(1/4)$.
:::

Como $d$ es no creciente y $d(kn) \le (2d(n))^k$, se cumple $t_{\text{mix}}(\varepsilon) \le \lceil \log_2(1/\varepsilon) \rceil\, t_{\text{mix}}$. Para cadenas reversibles, con $\lambda_\ast$ el mayor módulo de los valores propios distintos de 1 y $t_{\text{rel}} = 1/(1 - \lambda_\ast)$ el tiempo de relajación,
$$
(t_{\text{rel}} - 1)\log\frac{1}{2\varepsilon} \le t_{\text{mix}}(\varepsilon) \le t_{\text{rel}}\log\frac{1}{\varepsilon\,\pi_{\min}}.
$$

:::nota[Qué significa cada símbolo]
- $d(n)$: distancia del peor estado inicial a la estacionaria tras $n$ pasos.
- $\mathbf{P}^n(i,\cdot)$: ley de $X_n$ partiendo de $i$.
- $\boldsymbol{\pi}$: distribución estacionaria; $\pi_{\min}$ su entrada más pequeña.
- $\|\cdot\|_{TV}$: distancia de variación total.
- $S$: espacio de estados.
- $\varepsilon$: tolerancia.
- $t_{\text{mix}}(\varepsilon)$: tiempo de mezcla.
- $\lambda_\ast$: mayor módulo de los valores propios distintos de 1.
- $t_{\text{rel}}$: tiempo de relajación.
- $\lceil \cdot \rceil$: redondeo hacia arriba.
:::

## Cómo usar la visualización

La gráfica de la izquierda muestra $d(n)$ para la caminata perezosa en un ciclo de $N$ estados, con el umbral 1/4 punteado; el punto marca el tiempo de mezcla cuando la curva lo cruza. La de la derecha muestra el tiempo de mezcla para ciclos de 4 a 40 estados junto con una parábola de referencia proporcional a $N^2$, con el tamaño actual resaltado. El panel reporta $t_{\text{mix}}$, $|\lambda_2|$, el tiempo de relajación y el cociente $t_{\text{mix}}/N^2$.

El control fija el número de estados $N$.

Experimentos sugeridos:

- Con $N = 12$, verifica que la curva cruza 1/4 en el paso 14.
- Duplica $N$ a 24 y observa que el tiempo de mezcla se multiplica por cerca de 4, mientras $t_{\text{mix}}/N^2$ se mantiene cerca de 0.1.

## Ejemplo

El guardia patrulla $N = 12$ casetas: cada hora se queda con probabilidad 1/2 o se mueve a cada vecina con probabilidad 1/4.

1. La estacionaria es uniforme, $\pi_i = 1/12$, porque la matriz es doblemente estocástica.
2. Los valores propios son $\tfrac12 + \tfrac12\cos(2\pi k/12)$; el segundo mayor es $\tfrac12 + \tfrac12\cos(30°) = 0.933$.
3. Tiempo de relajación: $t_{\text{rel}} = 1/(1 - 0.933) = 14.9$ horas.
4. El cálculo directo de $d(n)$ da $t_{\text{mix}} = 14$ horas: a partir de ahí la posición del guardia está a menos de 1/4 de la uniforme.
5. Con 24 casetas, el segundo valor propio es $\tfrac12 + \tfrac12\cos(15°) = 0.983$ y el tiempo de mezcla sube a cerca de 4 veces.

:::figura[El ejemplo del guardia: en un circuito de 12 casetas, d(n) cruza 1/4 en el paso 14.]{componente="MarkovAnalysis"}
```yaml
modo: mezcla
cadena: ciclo
tamano: 12
```
:::

## Propiedades

- **Monotonía.** $d(n)$ no crece, así que después del tiempo de mezcla la cadena sigue mezclada.
- **Submultiplicatividad.** Con $\bar d(n)$ la mayor distancia entre dos renglones de $\mathbf{P}^n$, se cumple $\bar d(m + n) \le \bar d(m)\,\bar d(n)$ y $d(n) \le \bar d(n) \le 2d(n)$; de ahí $d(kn) \le (2d(n))^k$ y las tolerancias menores se alcanzan con pocas repeticiones.
- **Cota espectral.** El tiempo de mezcla está entre $t_{\text{rel}}$ y $t_{\text{rel}}\log(1/\pi_{\min})$, salvo constantes.
- **Escala difusiva.** En el ciclo de $N$ estados $t_{\text{mix}}$ crece como $N^2$.
- **Corte abrupto.** En algunas cadenas, como ciertos barajados, $d(n)$ pasa de casi 1 a casi 0 en una ventana estrecha alrededor de $t_{\text{mix}}$.

:::figura[Propiedad de escala difusiva: con 24 casetas el tiempo de mezcla es cerca de cuatro veces el de 12.]{componente="MarkovAnalysis"}
```yaml
modo: mezcla
cadena: ciclo
tamano: 24
```
:::

:::figura[Propiedad de la cota espectral: dos cadenas sobre las mismas tres zonas de un almacén, una con mucho movimiento y otra con estados persistentes; la segunda tiene |λ₂| cercano a 1 y tarda mucho más en mezclarse.]{componente="MarkovAnalysis"}
```yaml
modo: mezcla
cadena: matriz
estados:
  - Zona A
  - Zona B
  - Zona C
matriz:
  - [0.4, 0.3, 0.3]
  - [0.3, 0.4, 0.3]
  - [0.3, 0.3, 0.4]
nombre: Mucho movimiento
cadenas:
  - nombre: Estados persistentes
    matriz:
      - [0.96, 0.02, 0.02]
      - [0.02, 0.96, 0.02]
      - [0.02, 0.02, 0.96]
```
:::

## Errores comunes

- **Medir desde un solo estado inicial.** El tiempo de mezcla usa el peor caso; desde un estado favorable la cadena puede parecer mezclada antes.
- **Confundir tiempo de mezcla con tiempo de recorrido.** Visitar todos los estados no garantiza que la ley esté cerca de la estacionaria, ni al revés.
- **Ignorar la periodicidad.** Una cadena periódica nunca se mezcla. La caminata que da un paso a la izquierda o a la derecha en un ciclo con número par de estados alterna entre posiciones pares e impares y tiene periodo 2; por eso se usa la versión perezosa, que se queda quieta con probabilidad 1/2. Con un número impar de estados la caminata sin pausa ya es aperiódica.

:::figura[Error común: periodicidad. Un guardia que recorre 4 casetas en círculo sin detenerse alterna entre casetas pares e impares y su distancia d(n) se queda en 1/2: nunca se mezcla. La versión con pausa, elegible en el selector, llega a 1/4 en el primer paso y después la distancia se reduce a la mitad en cada paso.]{componente="MarkovAnalysis"}
```yaml
modo: mezcla
cadena: matriz
estados:
  - Caseta 1
  - Caseta 2
  - Caseta 3
  - Caseta 4
matriz:
  - [0, 0.5, 0, 0.5]
  - [0.5, 0, 0.5, 0]
  - [0, 0.5, 0, 0.5]
  - [0.5, 0, 0.5, 0]
nombre: Sin pausa
cadenas:
  - nombre: Con pausa
    matriz:
      - [0.5, 0.25, 0, 0.25]
      - [0.25, 0.5, 0.25, 0]
      - [0, 0.25, 0.5, 0.25]
      - [0.25, 0, 0.25, 0.5]
pasos: 40
```
:::

## Conexiones

Cuantifica la [[convergencia-a-la-distribucion-estacionaria]] con la distancia de variación total. La velocidad se lee en los [[valores-y-vectores-propios]] de la matriz, y la escala $N^2$ del ciclo es la misma escala difusiva de la [[caminata-aleatoria-simple]]. Las [[caminatas-aleatorias-en-grafos]] perezosas son el ejemplo estándar para estudiar mezcla.

## Formulario

:::formula[Distancia del peor estado inicial]
$$
d(n) = \max_{i \in S} \big\|\mathbf{P}^n(i,\cdot) - \boldsymbol{\pi}\big\|_{TV}
$$

- $d(n)$: distancia tras $n$ pasos.
- $i$: estado inicial; $S$: espacio de estados.
- $\mathbf{P}^n(i,\cdot)$: renglón $i$ de $\mathbf{P}^n$.
- $\boldsymbol{\pi}$: distribución estacionaria.
- $\|\cdot\|_{TV}$: variación total.
:::

:::formula[Tiempo de mezcla]
$$
t_{\text{mix}}(\varepsilon) = \min\{n \ge 0 : d(n) \le \varepsilon\}
$$

- $\varepsilon$: tolerancia; por convención $1/4$.
- $d(n)$: distancia del peor estado inicial.
- $n$: número de pasos.
:::

:::formula[Tiempo de relajación]
$$
t_{\text{rel}} = \frac{1}{1 - \lambda_\ast}
$$

- $\lambda_\ast$: mayor módulo de los valores propios distintos de 1.
- $1 - \lambda_\ast$: brecha espectral.
:::

:::formula[Cotas espectrales para cadenas reversibles]
$$
(t_{\text{rel}} - 1)\log\frac{1}{2\varepsilon} \le t_{\text{mix}}(\varepsilon) \le t_{\text{rel}}\log\frac{1}{\varepsilon\,\pi_{\min}}
$$

- $t_{\text{rel}}$: tiempo de relajación.
- $\varepsilon$: tolerancia.
- $\pi_{\min}$: menor probabilidad estacionaria.
- $\log$: logaritmo natural.
:::

:::formula[Valores propios del ciclo perezoso]
$$
\lambda_k = \frac12 + \frac12\cos\frac{2\pi k}{N}, \qquad k = 0, \dots, N - 1
$$

- $N$: número de estados del ciclo.
- $k$: índice del valor propio.
- $\cos$: coseno; $\pi$: la constante 3.1416.
:::

:::formula[Submultiplicatividad]
$$
\bar d(m + n) \le \bar d(m)\,\bar d(n), \qquad d(n) \le \bar d(n) \le 2d(n)
$$

- $\bar d(n)$: mayor distancia de variación total entre dos renglones de $\mathbf{P}^n$.
- $d(n)$: distancia del peor estado inicial a la estacionaria.
- $m$, $n$: números de pasos.
:::

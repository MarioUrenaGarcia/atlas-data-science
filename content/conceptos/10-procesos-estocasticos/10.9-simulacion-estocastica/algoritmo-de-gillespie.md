---
id: algoritmo-de-gillespie
titulo: Algoritmo de Gillespie
titulo_en: Gillespie algorithm
alias:
  - algoritmo de simulación estocástica
  - método directo de Gillespie
  - SSA
modulo: 10
submodulo: '10.9'
orden: 2
nivel: intermedio
prerrequisitos:
  - simulacion-de-eventos-discretos
etiquetas:
  - simulación
  - reacciones químicas
  - epidemias
  - cadenas de Markov
resumen: >
  Simulación exacta de un sistema de reacciones con conteos discretos: el tiempo a la siguiente reacción
  es exponencial con la propensión total a₀ y cada reacción ocurre con probabilidad aⱼ/a₀.
formula: 'a_0(\mathbf{x}) = \sum_j a_j(\mathbf{x}), \qquad \tau = -\frac{\log(1 - u_1)}{a_0}, \qquad P(\text{reacción } j) = \frac{a_j(\mathbf{x})}{a_0(\mathbf{x})}'
visualizacion:
  componente: SimulationLab
  parametros:
    modo: gillespie
    sistema: inmigracion-muerte
    escala: 50
referencias:
  - clave: ross-procesos
  - clave: norris
publicado: true
---

## Intuición

Dentro de una célula se producen moléculas de una proteína a un ritmo constante y cada molécula se degrada por su cuenta. Con millones de moléculas, una ecuación diferencial describe bien la cantidad promedio. Pero dentro de una célula puede haber solo unas decenas, y entonces el azar importa: hay momentos con 40 y otros con 60, y algunas células se apartan mucho del promedio.

El algoritmo de Gillespie simula exactamente ese azar. El sistema es una cadena de Markov de tiempo continuo en la que cada reacción tiene una propensión, la tasa a la que ocurre en el estado actual. Como en una carrera de relojes exponenciales, el tiempo hasta la siguiente reacción es exponencial con la suma de las propensiones, y la reacción que ocurre se elige al azar en proporción a su propensión.

Cada paso usa dos números aleatorios: uno para cuánto esperar y otro para qué reacción ocurre. Repitiendo, se obtiene una trayectoria con la misma ley que el sistema real. El mismo algoritmo simula epidemias (contagios y recuperaciones), poblaciones de presas y depredadores o colas, siempre que las tasas dependan solo del estado actual.

## Definición

:::definicion[Método directo de Gillespie]
Un sistema con estado $\mathbf{x}$ (conteos de cada especie) y reacciones $j = 1, \dots, m$ con propensiones $a_j(\mathbf{x})$ y vectores de cambio $\boldsymbol{\nu}_j$ se simula repitiendo:

1. Calcular $a_0(\mathbf{x}) = \sum_{j=1}^{m} a_j(\mathbf{x})$; si es 0, terminar.
2. Generar $u_1, u_2$ uniformes en $(0, 1)$.
3. Tiempo a la siguiente reacción: $\tau = -\log(1 - u_1)/a_0$.
4. Elegir la reacción $j$ con $\sum_{i < j} a_i < u_2 a_0 \le \sum_{i \le j} a_i$.
5. Actualizar $t \leftarrow t + \tau$ y $\mathbf{x} \leftarrow \mathbf{x} + \boldsymbol{\nu}_j$.
:::

La trayectoria es una realización exacta de la cadena de Markov de tiempo continuo con tasas $a_j$. Cuando las poblaciones son grandes, se acerca a la solución de las ecuaciones de tasas $\frac{d\mathbf{x}}{dt} = \sum_j \boldsymbol{\nu}_j\,a_j(\mathbf{x})$.

:::nota[Qué significa cada símbolo]
- $\mathbf{x}$: vector de conteos de cada especie.
- $j$: índice de reacción; $m$: número de reacciones.
- $a_j(\mathbf{x})$: propensión de la reacción $j$, su tasa en el estado $\mathbf{x}$.
- $a_0(\mathbf{x})$: propensión total.
- $\boldsymbol{\nu}_j$: cambio en los conteos que produce la reacción $j$.
- $u_1$, $u_2$: números uniformes en $(0, 1)$.
- $\tau$: tiempo hasta la siguiente reacción.
- $t$: reloj de la simulación.
:::

## Cómo usar la visualización

Cada paso dispara una reacción. La gráfica de la izquierda dibuja los conteos simulados como escaleras y, punteada, la solución de las ecuaciones de tasas. Las barras de la derecha muestran la probabilidad de cada reacción en el último paso, $a_j/a_0$. El encabezado calcula $a_0$, $\tau$ y la reacción elegida con los números de ese paso.

Los controles eligen el sistema y el tamaño de la población.

Experimentos sugeridos:

- En la producción de proteína, observa que la trayectoria sube hacia 50 y luego fluctúa alrededor de la curva determinista.
- Cambia a la epidemia con 1000 personas y verifica que la trayectoria casi coincide con la curva; con 20, se aparta mucho.
- En presas y depredadores, observa que las oscilaciones simuladas cambian de amplitud y pueden terminar con la extinción de una especie.

## Ejemplo

Una proteína se produce a tasa $k = 25$ moléculas por minuto y cada molécula se degrada con tasa $\gamma = 0.5$ por minuto. Hay $x = 40$ moléculas.

1. Propensiones: producción $a_1 = 25$, degradación $a_2 = 0.5 \times 40 = 20$; total $a_0 = 45$.
2. Con $u_1 = 0.30$: $\tau = -\log(0.70)/45 = 0.0079$ minutos.
3. Con $u_2 = 0.62$: $u_2 a_0 = 27.9 > 25$, así que ocurre la degradación y $x$ pasa a 39.
4. A largo plazo, el número medio es $k/\gamma = 50$ y, de hecho, la distribución estacionaria es Poisson(50), con desviación $\sqrt{50} = 7.1$.
5. La ecuación de tasas da $x(t) = 50(1 - e^{-0.5t})$ desde $x(0) = 0$: a los 4 minutos vale 43.2.

:::figura[El ejemplo de la proteína: desde cero moléculas, la trayectoria sube como 50(1 - e^(-0.5t)) y fluctúa alrededor de 50 con desviación cercana a 7.]{componente="SimulationLab"}
```yaml
modo: gillespie
sistema: inmigracion-muerte
escala: 50
```
:::

## Propiedades

- **Exactitud.** No hay error de discretización: la trayectoria tiene exactamente la ley de la cadena de Markov.
- **Límite de poblaciones grandes.** Al escalar las poblaciones, la trayectoria normalizada converge a la solución de las ecuaciones de tasas.
- **Costo.** Cada reacción cuesta un paso; con poblaciones grandes hay muchas reacciones por unidad de tiempo y se usan aproximaciones como el salto tau.
- **Extinciones.** Con poblaciones chicas, el azar puede extinguir una especie o una epidemia, algo que la ecuación determinista no predice.

:::figura[Propiedad del límite de poblaciones grandes: una epidemia SIR en una ciudad de 1000 personas (β = 0.5, γ = 0.2) sigue de cerca la curva determinista, que termina con cerca de 89 % de la población infectada.]{componente="SimulationLab"}
```yaml
modo: gillespie
sistema: epidemia
escala: 1000
```
:::

:::figura[Propiedad de las oscilaciones: conejos y zorros (Lotka-Volterra) oscilan como la solución determinista, pero con amplitudes que cambian al azar.]{componente="SimulationLab"}
```yaml
modo: gillespie
sistema: depredadores
escala: 100
```
:::

## Errores comunes

- **Usar la ecuación determinista con poblaciones chicas.** Con 20 personas y 3 infectados, una epidemia con $R_0 = 2.5$ puede apagarse sola con probabilidad cercana a $(1/2.5)^3 = 0.064$, y su tamaño final varía mucho.
- **Usar un tiempo fijo entre reacciones.** Los tiempos son exponenciales con tasa $a_0$, que cambia con el estado.
- **Elegir la reacción con probabilidades iguales.** Cada reacción se elige en proporción a su propensión.

:::figura[Error común: población chica. Una epidemia en un pueblo de 20 personas, con las mismas tasas, se aparta mucho de la curva determinista y su tamaño final depende del azar.]{componente="SimulationLab"}
```yaml
modo: gillespie
sistema: epidemia
escala: 20
semilla: 3
```
:::

## Conexiones

Simula una [[cadenas-de-markov-de-tiempo-continuo|cadena de tiempo continuo]] con el mecanismo de relojes del [[generador-infinitesimal]] y los [[tiempos-de-permanencia-exponenciales]]. Es una [[simulacion-de-eventos-discretos]] en la que el único evento pendiente es la siguiente reacción. La producción y degradación es un [[procesos-de-nacimiento-y-muerte|proceso de nacimiento y muerte]] con estacionaria de [[distribucion-de-poisson|Poisson]], y la epidemia temprana se parece a un [[procesos-de-ramificacion-de-galton-watson|proceso de Galton-Watson]].

## Formulario

:::formula[Propensión total]
$$
a_0(\mathbf{x}) = \sum_{j=1}^{m} a_j(\mathbf{x})
$$

- $a_0$: tasa total de reacciones en el estado $\mathbf{x}$.
- $a_j$: propensión de la reacción $j$.
- $m$: número de reacciones.
:::

:::formula[Tiempo a la siguiente reacción]
$$
\tau = -\frac{\log(1 - u_1)}{a_0(\mathbf{x})} \sim \operatorname{Exp}(a_0)
$$

- $\tau$: tiempo de espera.
- $u_1$: número uniforme en $(0, 1)$.
- $\log$: logaritmo natural.
:::

:::formula[Elección de la reacción]
$$
P(\text{reacción } j) = \frac{a_j(\mathbf{x})}{a_0(\mathbf{x})}
$$

- $a_j$: propensión de la reacción $j$.
- $a_0$: propensión total.
:::

:::formula[Ecuaciones de tasas]
$$
\frac{d\mathbf{x}}{dt} = \sum_{j=1}^{m} \boldsymbol{\nu}_j\,a_j(\mathbf{x})
$$

- $\mathbf{x}$: conteos, tratados como continuos.
- $\boldsymbol{\nu}_j$: cambio que produce la reacción $j$.
- $t$: tiempo.
:::

:::formula[Producción y degradación]
$$
x(t) = \frac{k}{\gamma} + \Big(x(0) - \frac{k}{\gamma}\Big)e^{-\gamma t}
$$

- $k$: tasa de producción.
- $\gamma$: tasa de degradación por molécula.
- $x(0)$: conteo inicial.
:::

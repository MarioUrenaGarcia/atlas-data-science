---
id: proceso-de-poisson-no-homogeneo
titulo: Proceso de Poisson no homogéneo
titulo_en: Nonhomogeneous Poisson process
alias:
  - proceso de Poisson con intensidad variable
  - adelgazamiento de Lewis y Shedler
modulo: 10
submodulo: '10.4'
orden: 4
nivel: intermedio
prerrequisitos:
  - superposicion-y-descomposicion-de-procesos-de-poisson
etiquetas:
  - proceso de Poisson
  - intensidad
  - adelgazamiento
  - simulación
resumen: >
  Proceso de conteo con incrementos independientes cuya tasa λ(t) cambia con el tiempo. El número de
  eventos en (a, b] es Poisson con media igual a la integral de λ(t) en ese intervalo.
formula: 'N(b) - N(a) \sim \text{Poisson}\Big(\int_a^b \lambda(t)\,dt\Big), \qquad \Lambda(t) = \int_0^t \lambda(u)\,du'
visualizacion:
  componente: PointProcessTimeline
  parametros:
    modo: no-homogeneo
    perfil: hora-pico
    pico: 4
    horizonte: 14
    corridas: 150
referencias:
  - clave: ross-procesos
  - clave: karlin-taylor
publicado: true
---

## Intuición

A una sucursal bancaria no llegan clientes a ritmo constante: hay pocos a la apertura, un pico a media mañana, otro a la hora de la salida del trabajo y calma entre ellos. Un proceso de Poisson con una sola tasa no describe ese día; hace falta una tasa que cambie con la hora.

El proceso de Poisson no homogéneo conserva lo esencial del azar puro (las llegadas en intervalos disjuntos son independientes y no llegan dos a la vez), pero permite que la intensidad $\lambda(t)$ suba y baje. El número esperado de llegadas en un intervalo ya no es tasa por duración, sino el área bajo la curva de intensidad en ese intervalo.

Una forma elegante de simularlo es el adelgazamiento: se generan candidatos con un proceso de Poisson homogéneo a la tasa máxima y se acepta cada candidato con probabilidad $\lambda(t)/\lambda^\ast$. Gráficamente, se lanzan puntos al azar en un rectángulo y se conservan los que caen bajo la curva de intensidad.

## Definición

:::definicion[Proceso de Poisson no homogéneo]
Un proceso de conteo $\{N(t)\}_{t \ge 0}$ es un proceso de Poisson no homogéneo con función de intensidad $\lambda(t) \ge 0$ si $N(0) = 0$, tiene incrementos independientes y
$$
N(b) - N(a) \sim \text{Poisson}\big(\Lambda(b) - \Lambda(a)\big), \qquad \Lambda(t) = \int_0^t \lambda(u)\,du,
$$
para todo $0 \le a < b$. La función $\Lambda$ se llama función de media o intensidad acumulada.
:::

:::teorema[Adelgazamiento de Lewis y Shedler]
Si $\lambda(t) \le \lambda^\ast$ y en un proceso de Poisson homogéneo con tasa $\lambda^\ast$ cada candidato en el instante $t$ se acepta con probabilidad $\lambda(t)/\lambda^\ast$, independientemente, los candidatos aceptados forman un proceso de Poisson no homogéneo con intensidad $\lambda(t)$.
:::

:::nota[Qué significa cada símbolo]
- $N(t)$: número de eventos en $[0, t]$.
- $\lambda(t)$: intensidad en el instante $t$, tasa instantánea de eventos.
- $\Lambda(t)$: número esperado de eventos en $[0, t]$, el área bajo $\lambda$.
- $a$, $b$: extremos de un intervalo.
- $u$: variable de integración.
- $\lambda^\ast$: cota superior de la intensidad, tasa de los candidatos.
:::

## Cómo usar la visualización

Los candidatos de un proceso homogéneo con tasa $\lambda^\ast$ aparecen como puntos $(t, U\lambda^\ast)$ en un rectángulo; los que caen bajo la curva $\lambda(t)$ se aceptan y bajan a la línea de tiempo, los demás se descartan. La escalera de aceptados sigue a la curva $\Lambda(t)$. Tras muchas corridas, el histograma de $N(T)$ se compara con la Poisson de media $\Lambda(T)$.

Los controles eligen la forma de la intensidad (dos horas pico, senoidal, creciente o escalón) y su valor máximo.

Experimentos sugeridos:

- Observa que en las horas pico la mayoría de los candidatos se acepta y en las horas de calma casi todos se descartan.
- Verifica que la fracción de candidatos aceptados se acerca a $\Lambda(T)/(\lambda^\ast T)$.

## Ejemplo

Una tienda abre 12 horas: en las primeras 6 llegan en promedio 1 cliente por hora y en las últimas 6, 4 por hora.

1. Intensidad: $\lambda(t) = 1$ para $t < 6$ y $\lambda(t) = 4$ para $6 \le t \le 12$.
2. Llegadas esperadas en el día: $\Lambda(12) = 6 \cdot 1 + 6 \cdot 4 = 30$, así que $N(12) \sim \text{Poisson}(30)$.
3. Llegadas entre las horas 5 y 8: $\Lambda(8) - \Lambda(5) = 1 \cdot 1 + 2 \cdot 4 = 9$.
4. Probabilidad de que no llegue nadie en la primera hora: $e^{-1} = 0.368$; en la primera hora de la tarde, $e^{-4} = 0.018$.
5. Simulación por adelgazamiento con $\lambda^\ast = 4$: se generan en promedio 48 candidatos y se acepta $30/48 = 62.5\,\%$.

:::figura[El ejemplo de la tienda: intensidad en escalón de 1 a 4 clientes por hora en un día de 12 horas; N(12) es Poisson(30).]{componente="PointProcessTimeline"}
```yaml
modo: no-homogeneo
perfil: escalon
pico: 4
horizonte: 12
corridas: 200
```
:::

## Propiedades

- **Conteos de Poisson.** El número de eventos en cualquier intervalo es Poisson con media igual al área de la intensidad.
- **Cambio de reloj.** Si $\Lambda$ es creciente, $\tilde N(s) = N(\Lambda^{-1}(s))$ es un proceso de Poisson homogéneo con tasa 1.
- **Tiempos entre llegadas no exponenciales.** $P(\text{sin llegadas en } (t, t + s]) = e^{-(\Lambda(t+s) - \Lambda(t))}$, que depende de $t$.
- **Llegadas dadas.** Dado $N(T) = n$, los instantes son $n$ variables independientes con densidad $\lambda(t)/\Lambda(T)$ en $[0, T]$.
- **Adelgazamiento.** La fracción de candidatos aceptados es $\Lambda(T)/(\lambda^\ast T)$; conviene una cota $\lambda^\ast$ ajustada.

:::figura[Propiedad del adelgazamiento: con intensidad senoidal, casi la mitad de los candidatos se descarta porque el área bajo la curva es la mitad del rectángulo.]{componente="PointProcessTimeline"}
```yaml
modo: no-homogeneo
perfil: senoidal
pico: 3
horizonte: 12
corridas: 150
```
:::

:::figura[Propiedad de los tiempos no exponenciales: con intensidad creciente, las llegadas se espesan con el tiempo y los huecos del principio son mucho más largos que los del final.]{componente="PointProcessTimeline"}
```yaml
modo: no-homogeneo
perfil: creciente
pico: 5
horizonte: 10
corridas: 150
```
:::

## Errores comunes

- **Usar tasa por duración.** El número esperado es la integral de $\lambda(t)$, no $\lambda(t_0)$ por la duración.
- **Suponer tiempos entre llegadas exponenciales.** Solo lo son si la intensidad es constante.
- **Elegir una cota $\lambda^\ast$ menor que el máximo de la intensidad.** El adelgazamiento deja de ser correcto: se pierden llegadas donde $\lambda(t) > \lambda^\ast$.

:::figura[Error común: tasa por duración. Con dos horas pico, multiplicar la intensidad de un instante por 14 horas da un número muy distinto del área bajo la curva.]{componente="PointProcessTimeline"}
```yaml
modo: no-homogeneo
perfil: hora-pico
pico: 6
horizonte: 14
corridas: 200
```
:::

## Conexiones

Generaliza el [[proceso-de-poisson]] permitiendo intensidad variable; el adelgazamiento es la [[superposicion-y-descomposicion-de-procesos-de-poisson]] con probabilidades que dependen del tiempo. La media es una [[integral-definida-como-area]] de la intensidad, y el adelgazamiento es un caso del método de aceptación y rechazo, pariente de la [[estimacion-de-pi-por-monte-carlo]].

## Formulario

:::formula[Conteos en un intervalo]
$$
N(b) - N(a) \sim \text{Poisson}\big(\Lambda(b) - \Lambda(a)\big)
$$

- $N(b) - N(a)$: eventos en $(a, b]$.
- $a$, $b$: extremos del intervalo.
- $\Lambda$: intensidad acumulada.
- $\text{Poisson}(\cdot)$: distribución de Poisson con la media indicada.
:::

:::formula[Intensidad acumulada]
$$
\Lambda(t) = \int_0^t \lambda(u)\,du
$$

- $\Lambda(t)$: número esperado de eventos en $[0, t]$.
- $\lambda(u)$: intensidad en el instante $u$.
- $u$: variable de integración.
- $t$: instante final.
:::

:::formula[Probabilidad de aceptación]
$$
P(\text{aceptar un candidato en } t) = \frac{\lambda(t)}{\lambda^\ast}
$$

- $t$: instante del candidato.
- $\lambda(t)$: intensidad en $t$.
- $\lambda^\ast$: cota superior de la intensidad, tasa de los candidatos.
:::

:::formula[Hueco sin llegadas]
$$
P(\text{sin llegadas en } (t, t + s]) = e^{-(\Lambda(t + s) - \Lambda(t))}
$$

- $t$: inicio del hueco; $s$: su longitud.
- $\Lambda$: intensidad acumulada.
- $e$: base del logaritmo natural.
:::

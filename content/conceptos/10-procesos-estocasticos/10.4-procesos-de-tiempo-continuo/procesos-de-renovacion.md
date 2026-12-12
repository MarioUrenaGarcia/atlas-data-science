---
id: procesos-de-renovacion
titulo: Procesos de renovación
titulo_en: Renewal processes
alias:
  - proceso de renovación
  - teoría de renovación
  - renewal process
modulo: 10
submodulo: '10.4'
orden: 13
nivel: intermedio
prerrequisitos:
  - proceso-de-poisson
  - ley-fuerte-de-los-grandes-numeros
etiquetas:
  - procesos puntuales
  - función de renovación
  - confiabilidad
  - tiempos entre llegadas
resumen: >
  Proceso de conteo cuyos tiempos entre eventos son independientes e idénticamente distribuidos con
  cualquier ley positiva; a largo plazo cuenta eventos a tasa 1/μ, con μ el tiempo medio entre eventos.
formula: 'N(t) = \max\{n : S_n \le t\}, \qquad \frac{N(t)}{t} \to \frac{1}{\mu}, \qquad m(t) = \mathbb{E}[N(t)]'
visualizacion:
  componente: PointProcessTimeline
  parametros:
    modo: renovacion
    distribucion: gamma
    media: 2
    horizonte: 60
    corridas: 120
referencias:
  - clave: ross-procesos
  - clave: karlin-taylor
publicado: true
---

## Intuición

Un sensor de calidad del aire funciona con una batería. Cuando se agota, un técnico la reemplaza de inmediato por una nueva del mismo tipo. Las duraciones de las baterías son aleatorias, independientes y con la misma distribución, pero no necesariamente exponencial: una batería nueva casi nunca falla en la primera semana.

Contar los reemplazos a lo largo del tiempo da un proceso de renovación. Cada reemplazo "renueva" el sistema: a partir de ese instante todo vuelve a empezar como si fuera nuevo. El proceso de Poisson es el caso particular en que los tiempos entre eventos son exponenciales; aquí se permite cualquier ley.

La pregunta práctica es cuántos reemplazos habrá en cinco años. La respuesta de primer orden es intuitiva: si una batería dura en promedio dos meses, a largo plazo se cambia una cada dos meses. La teoría de renovación precisa ese resultado, dice cuánto se desvía el conteo esperado de la recta $t/\mu$ y cómo fluctúa alrededor de ella.

## Definición

:::definicion[Proceso de renovación]
Sean $X_1, X_2, \dots$ variables independientes e idénticamente distribuidas, positivas, con media $\mu = \mathbb{E}[X_i] < \infty$. Los instantes de renovación son $S_0 = 0$ y $S_n = X_1 + \cdots + X_n$, y el proceso de renovación es
$$
N(t) = \max\{n \ge 0 : S_n \le t\},
$$
el número de renovaciones en $(0, t]$. La función de renovación es $m(t) = \mathbb{E}[N(t)]$.
:::

:::teorema[Teoremas de renovación]
Con probabilidad 1, $N(t)/t \to 1/\mu$ (ley fuerte). Además $m(t)/t \to 1/\mu$ (teorema elemental de renovación) y, si $\sigma^2 = \operatorname{Var}(X_i) < \infty$ y la ley no es aritmética,
$$
m(t) = \frac{t}{\mu} + \frac{\sigma^2 - \mu^2}{2\mu^2} + o(1).
$$
:::

:::nota[Qué significa cada símbolo]
- $X_i$: tiempo entre la renovación $i - 1$ y la $i$.
- $\mu$, $\sigma^2$: media y varianza de los $X_i$.
- $S_n$: instante de la renovación $n$.
- $N(t)$: número de renovaciones hasta el instante $t$.
- $m(t)$: función de renovación, el número esperado de renovaciones hasta $t$.
- $o(1)$: término que tiende a 0 cuando $t$ crece.
- "No aritmética": que los $X_i$ no tomen valores solo en múltiplos de un número fijo.
:::

## Cómo usar la visualización

Las renovaciones caen en la línea de tiempo y el conteo sube en escalera. El panel izquierdo sigue $N(t)/t$, que se acerca a $1/\mu$. El panel derecho promedia $N(t)$ sobre las corridas terminadas y lo compara con la función de renovación exacta $m(t)$ y con la recta asintótica.

Los controles cambian la ley de los tiempos entre renovaciones, de casi constante a lognormal en ráfagas, y su media.

Experimentos sugeridos:

- Con la ley gamma, verifica que $N(t)/t$ se acerca a 0.5 y que $m(60)$ es cercano a 29.6, no a 30.
- Cambia a la ley lognormal y observa que $N(t)/t$ tarda mucho más en estabilizarse.
- Cambia a exponencial y verifica que $m(t)$ coincide con la recta $t/\mu$.

## Ejemplo

Las baterías del sensor duran en promedio $\mu = 2$ meses con desviación $\sigma = 1$ mes (una gamma de forma 4).

1. Tasa de largo plazo: $1/\mu = 0.5$ reemplazos por mes.
2. En cinco años ($t = 60$ meses): $m(60) \approx \frac{60}{2} + \frac{1 - 4}{2 \cdot 4} = 30 - 0.375 = 29.6$.
3. La corrección $(\sigma^2 - \mu^2)/(2\mu^2)$ es negativa porque $\sigma < \mu$, es decir, el coeficiente de variación es menor que 1: los tiempos son más regulares que los exponenciales y la primera batería, nueva, retrasa los reemplazos. Con coeficiente de variación mayor que 1 la corrección sería positiva.
4. Varianza aproximada del conteo: $\operatorname{Var}(N(t)) \approx \sigma^2 t / \mu^3 = 60/8 = 7.5$, con desviación 2.7.
5. Con 95 % de probabilidad aproximada, en cinco años habrá entre 24 y 35 reemplazos.

:::figura[El ejemplo del sensor: el promedio de N(t) sobre las corridas sigue a m(t), que queda 0.375 por debajo de la recta t/2.]{componente="PointProcessTimeline"}
```yaml
modo: renovacion
distribucion: gamma
media: 2
horizonte: 60
corridas: 200
semilla: 9
```
:::

## Propiedades

- **Ecuación de renovación.** $m(t) = F(t) + \int_0^t m(t - x)\,dF(x)$, que se obtiene condicionando en la primera renovación.
- **Teorema central del límite.** $N(t)$ es aproximadamente normal con media $t/\mu$ y varianza $\sigma^2 t/\mu^3$.
- **Recompensa de renovación.** Si cada ciclo da una recompensa $R_i$, la recompensa por unidad de tiempo tiende a $\mathbb{E}[R]/\mu$.
- **Caso de Poisson.** Con tiempos exponenciales, $\sigma = \mu$ y $m(t) = t/\mu$ exactamente.
- **Teorema de Blackwell.** Para ley no aritmética, $m(t + h) - m(t) \to h/\mu$: a largo plazo, una ventana de longitud $h$ contiene en promedio $h/\mu$ renovaciones.
- **Teorema clave de renovación.** Si $g$ es directamente integrable en el sentido de Riemann, $\int_0^t g(t - x)\,dm(x) \to \frac{1}{\mu}\int_0^\infty g(x)\,dx$; de él salen las leyes límite de la edad y de la vida residual.

:::figura[Propiedad del caso de Poisson: llamadas a una línea de emergencia con tiempos exponenciales de media 1 minuto; el promedio de N(t) sigue la recta t sin corrección.]{componente="PointProcessTimeline"}
```yaml
modo: renovacion
distribucion: exponencial
media: 1
horizonte: 40
corridas: 200
```
:::

## Errores comunes

- **Suponer que $m(t) = t/\mu$ siempre.** Solo es exacto para el proceso de Poisson; con tiempos regulares, $m(t)$ queda cerca de medio evento por debajo de la recta.
- **Confundir la tasa $1/\mu$ con $\mathbb{E}[1/X]$.** La tasa de largo plazo es el inverso de la media, no la media del inverso.
- **Creer que toda llegada sin memoria es de renovación y viceversa.** Un proceso de renovación con tiempos no exponenciales sí tiene memoria: el tiempo hasta la siguiente renovación depende de cuánto pasó desde la última.

:::figura[Error común: m(t) igual a t/μ. Un autobús que pasa casi cada 3 minutos tiene m(t) cerca de t/3 - 0.5, medio autobús por debajo de la recta.]{componente="PointProcessTimeline"}
```yaml
modo: renovacion
distribucion: casi-constante
media: 3
horizonte: 60
corridas: 150
```
:::

:::figura[Error común: convergencia rápida de N(t)/t. Con descargas de un servidor que llegan en ráfagas (lognormal, CV 2), la tasa empírica oscila mucho antes de acercarse a 1/μ.]{componente="PointProcessTimeline"}
```yaml
modo: renovacion
distribucion: lognormal
media: 1
horizonte: 100
corridas: 120
```
:::

## Conexiones

Generaliza el [[proceso-de-poisson]], cuyos [[tiempos-entre-llegadas-exponenciales]] se sustituyen por cualquier ley. Su ley fuerte es la [[ley-fuerte-de-los-grandes-numeros]] aplicada a los $S_n$, y su aproximación normal viene del [[teorema-central-del-limite]]. La [[paradoja-de-la-inspeccion]] estudia el intervalo que contiene a un instante fijo, y los [[procesos-semi-markov]] combinan renovaciones con cambios de estado.

## Formulario

:::formula[Proceso de renovación]
$$
S_n = X_1 + \cdots + X_n, \qquad N(t) = \max\{n \ge 0 : S_n \le t\}
$$

- $X_i$: tiempos entre renovaciones, independientes y con la misma ley.
- $S_n$: instante de la renovación $n$, con $S_0 = 0$.
- $n$: número de renovaciones.
- $N(t)$: número de renovaciones hasta el instante $t$.
:::

:::formula[Ley fuerte y teorema elemental]
$$
\frac{N(t)}{t} \to \frac{1}{\mu} \ \text{c.s.}, \qquad \frac{m(t)}{t} \to \frac{1}{\mu}
$$

- $N(t)$: renovaciones hasta $t$.
- $\mu$: media de los $X_i$.
- $m(t) = \mathbb{E}[N(t)]$: función de renovación.
- c.s.: con probabilidad 1.
:::

:::formula[Corrección de segundo orden]
$$
m(t) = \frac{t}{\mu} + \frac{\sigma^2 - \mu^2}{2\mu^2} + o(1)
$$

- $m(t)$: función de renovación.
- $t$: tiempo; $\mu$: media de los $X_i$.
- $\sigma^2$: varianza de los $X_i$.
- $o(1)$: término que tiende a 0 cuando $t$ crece.
:::

:::formula[Teorema de Blackwell]
$$
m(t + h) - m(t) \to \frac{h}{\mu}
$$

- $m$: función de renovación.
- $h$: longitud de una ventana fija.
- $\mu$: media de los $X_i$; la ley no debe ser aritmética.
:::

:::formula[Teorema clave de renovación]
$$
\int_0^t g(t - x)\,dm(x) \to \frac{1}{\mu}\int_0^\infty g(x)\,dx
$$

- $g$: función directamente integrable en el sentido de Riemann.
- $m$: función de renovación; $dm(x)$: su incremento.
- $x$: variable de integración; $t$: tiempo que crece.
- $\mu$: media de los $X_i$.
:::

:::formula[Ecuación de renovación]
$$
m(t) = F(t) + \int_0^t m(t - x)\,dF(x)
$$

- $m(t)$: función de renovación.
- $F$: función de distribución de los $X_i$; $dF(x)$: su incremento.
- $x$: duración de la primera renovación.
:::

:::formula[Aproximación normal]
$$
N(t) \approx \mathcal{N}\Big(\frac{t}{\mu},\ \frac{\sigma^2 t}{\mu^3}\Big)
$$

- $N(t)$: renovaciones hasta $t$.
- $\mathcal{N}(a, b)$: normal con media $a$ y varianza $b$.
- $t$: tiempo transcurrido.
- $\mu$, $\sigma^2$: media y varianza de los $X_i$.
:::

:::formula[Recompensa de renovación]
$$
\frac{R(t)}{t} \to \frac{\mathbb{E}[R_1]}{\mu}
$$

- $R(t)$: recompensa acumulada hasta $t$.
- $R_1$: recompensa de un ciclo; $\mathbb{E}[R_1]$: su media.
- $\mu$: duración media de un ciclo.
:::

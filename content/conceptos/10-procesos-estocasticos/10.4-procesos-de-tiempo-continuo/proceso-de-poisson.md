---
id: proceso-de-poisson
titulo: Proceso de Poisson
titulo_en: Poisson process
alias:
  - proceso de Poisson homogéneo
  - proceso de conteo de Poisson
modulo: 10
submodulo: '10.4'
orden: 1
nivel: intermedio
prerrequisitos:
  - incrementos-independientes-y-estacionarios
  - distribucion-de-poisson
etiquetas:
  - procesos de conteo
  - llegadas aleatorias
  - tiempo continuo
  - distribución de Poisson
resumen: >
  Proceso de conteo N(t) con incrementos independientes y estacionarios en el que el número de
  eventos en un intervalo de longitud t tiene distribución de Poisson con media λt.
formula: 'N(t + s) - N(s) \sim \text{Poisson}(\lambda t), \qquad P(N(t) = k) = e^{-\lambda t}\frac{(\lambda t)^k}{k!}'
visualizacion:
  componente: PointProcessTimeline
  parametros:
    modo: poisson
    tasa: 1
    horizonte: 10
    corridas: 200
referencias:
  - clave: ross-procesos
  - clave: karlin-taylor
publicado: true
---

## Intuición

Las llamadas a una línea de emergencias llegan sin aviso, cada una por una razón distinta y sin coordinarse con las demás. En promedio llegan tres por hora, pero en una hora concreta pueden llegar cero, dos o siete. Contar cuántas han llegado desde el inicio del turno produce una función del tiempo que sube un escalón con cada llamada.

El proceso de Poisson es el modelo de ese contador cuando las llegadas son "completamente al azar": el número de llamadas en un intervalo no depende de lo que pasó en otros intervalos, la tasa es la misma a cualquier hora, y dos llamadas nunca llegan exactamente al mismo instante. Con solo esas tres ideas, el número de llegadas en un intervalo de longitud $t$ queda forzado a tener distribución de Poisson con media $\lambda t$.

Por eso el modelo aparece en contextos muy distintos: clientes que entran a una tienda, desintegraciones radiactivas, accidentes en una carretera, pedidos en una plataforma, fallas de un sistema. Es el punto de partida de toda la teoría de colas y de los procesos de tiempo continuo.

## Definición

:::definicion[Proceso de Poisson]
Un proceso de conteo $\{N(t)\}_{t \ge 0}$ es un proceso de Poisson con tasa $\lambda > 0$ si:

1. $N(0) = 0$.
2. Tiene incrementos independientes.
3. Para todos $s, t \ge 0$, $N(t + s) - N(s) \sim \text{Poisson}(\lambda t)$:
$$
P\big(N(t + s) - N(s) = k\big) = e^{-\lambda t}\frac{(\lambda t)^k}{k!}, \qquad k = 0, 1, 2, \dots
$$
:::

Una definición equivalente usa intervalos pequeños: $P(N(h) = 1) = \lambda h + o(h)$ y $P(N(h) \ge 2) = o(h)$ cuando $h \to 0$, además de incrementos independientes y estacionarios. Otra equivalente: los tiempos entre llegadas son independientes con distribución exponencial de parámetro $\lambda$.

:::nota[Qué significa cada símbolo]
- $N(t)$: número de eventos en el intervalo $[0, t]$.
- $\lambda$: tasa, número esperado de eventos por unidad de tiempo.
- $s$, $t$: inicio y longitud de un intervalo.
- $N(t + s) - N(s)$: número de eventos en $(s, s + t]$.
- $k$: número de eventos.
- $k!$: factorial de $k$.
- $e$: base del logaritmo natural.
- $o(h)$: cantidad que, dividida entre $h$, tiende a 0.
:::

## Cómo usar la visualización

Las llegadas caen como puntos sobre la línea de tiempo mientras la escalera $N(t)$ sube un escalón por llegada; la recta punteada es $\lambda t$. Cada corrida repite el experimento; las anteriores quedan tenues. Abajo, el histograma de $N(T)$ al final de cada corrida se compara con la distribución de Poisson con media $\lambda T$.

Los controles fijan la tasa $\lambda$ y el horizonte $T$.

Experimentos sugeridos:

- Observa que en una misma corrida hay rachas de llegadas juntas y huecos largos: así se ve el azar puro.
- Verifica que la media y la varianza simuladas de $N(T)$ son ambas cercanas a $\lambda T$.
- Aumenta el horizonte y observa que las escaleras se pegan, en proporción, a la recta $\lambda t$.

## Ejemplo

A una línea de emergencias llegan en promedio $\lambda = 3$ llamadas por hora. Se analiza un bloque de $t = 2$ horas.

1. $N(2) \sim \text{Poisson}(3 \cdot 2) = \text{Poisson}(6)$.
2. Probabilidad de exactamente 4 llamadas: $e^{-6}\,6^4/4! = 0.00248 \cdot 1296/24 = 0.134$.
3. Probabilidad de ninguna llamada: $e^{-6} = 0.0025$.
4. Media y varianza: ambas iguales a 6; la desviación estándar es $\sqrt{6} = 2.45$ llamadas.
5. Por incrementos independientes, que en la primera hora lleguen 5 llamadas no cambia la ley de la segunda hora: $N(2) - N(1) \sim \text{Poisson}(3)$.

:::figura[El ejemplo de la línea de emergencias: tasa 3 por hora en un bloque de 2 horas; el histograma de N(2) se acerca a Poisson(6).]{componente="PointProcessTimeline"}
```yaml
modo: poisson
tasa: 3
horizonte: 2
corridas: 300
```
:::

## Propiedades

- **Media y varianza iguales.** $\mathbb{E}[N(t)] = \operatorname{Var}(N(t)) = \lambda t$.
- **Ley de los grandes números.** $N(t)/t \to \lambda$ casi seguramente.
- **Tiempos exponenciales.** Los tiempos entre llegadas son independientes con distribución $\text{Exp}(\lambda)$, de media $1/\lambda$.
- **Llegadas uniformes.** Dado $N(t) = n$, los instantes de las $n$ llegadas se distribuyen como $n$ uniformes independientes en $[0, t]$, ordenadas.
- **Covarianza.** $\operatorname{Cov}(N(s), N(t)) = \lambda \min(s, t)$.

:::figura[Propiedad de la ley de los grandes números: con horizonte 40 las escaleras se pegan, en proporción, a la recta λt.]{componente="PointProcessTimeline"}
```yaml
modo: poisson
tasa: 1
horizonte: 40
corridas: 100
```
:::

## Errores comunes

- **Esperar llegadas espaciadas uniformemente.** El azar puro produce rachas y huecos; un patrón muy regular indica otro proceso.
- **Confundir la tasa con el conteo.** $\lambda$ es un promedio por unidad de tiempo; el conteo de un intervalo es aleatorio y puede ser 0 aunque $\lambda t$ sea grande.
- **Usarlo cuando la tasa cambia con la hora.** Con tasa variable se necesita el proceso de Poisson no homogéneo.

:::figura[Error común: conteo contra tasa. Con tasa 0.5 durante 10 unidades la media es 5, pero la probabilidad de que no llegue nadie es e^(-5), cerca de 0.7 %, y entre las 400 corridas aparecen unas cuantas sin llegadas.]{componente="PointProcessTimeline"}
```yaml
modo: poisson
tasa: 0.5
horizonte: 10
corridas: 400
```
:::

## Conexiones

Es el ejemplo central de [[incrementos-independientes-y-estacionarios]] con incrementos que siguen la [[distribucion-de-poisson]]. Sus tiempos entre llegadas siguen la [[distribucion-exponencial]], cuya [[propiedad-de-perdida-de-memoria]] explica la independencia del futuro, y el tiempo hasta la llegada número $n$ sigue la [[distribucion-de-erlang]]. La [[aproximacion-de-poisson-a-la-binomial]] lo conecta con muchos ensayos raros.

## Formulario

:::formula[Distribución del conteo]
$$
P(N(t) = k) = e^{-\lambda t}\frac{(\lambda t)^k}{k!}
$$

- $P(\cdot)$: probabilidad.
- $N(t)$: número de eventos en $[0, t]$.
- $\lambda$: tasa, eventos esperados por unidad de tiempo.
- $t$: longitud del intervalo.
- $k$: número de eventos, $k = 0, 1, 2, \dots$; $k!$: su factorial.
- $e$: base del logaritmo natural.
:::

:::formula[Incrementos]
$$
N(t + s) - N(s) \sim \text{Poisson}(\lambda t)
$$

- $N(t + s) - N(s)$: eventos en el intervalo $(s, s + t]$.
- $s$: inicio del intervalo; $t$: su longitud.
- $\lambda$: tasa.
- $\text{Poisson}(\lambda t)$: distribución de Poisson con media $\lambda t$.
:::

:::formula[Media y varianza]
$$
\mathbb{E}[N(t)] = \operatorname{Var}(N(t)) = \lambda t
$$

- $\mathbb{E}[N(t)]$: número esperado de eventos en $[0, t]$.
- $\operatorname{Var}(N(t))$: varianza del conteo.
- $\lambda$: tasa; $t$: longitud del intervalo.
:::

:::formula[Intervalos pequeños]
$$
P(N(h) = 1) = \lambda h + o(h), \qquad P(N(h) \ge 2) = o(h)
$$

- $N(h)$: eventos en un intervalo de longitud $h$.
- $h$: longitud de un intervalo pequeño.
- $\lambda$: tasa.
- $o(h)$: término despreciable frente a $h$ cuando $h \to 0$.
:::

:::formula[Covarianza]
$$
\operatorname{Cov}(N(s), N(t)) = \lambda \min(s, t)
$$

- $\operatorname{Cov}$: covarianza.
- $N(s)$, $N(t)$: conteos hasta los instantes $s$ y $t$.
- $\lambda$: tasa.
- $\min(s, t)$: el menor de los dos instantes.
:::

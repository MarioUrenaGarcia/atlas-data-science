---
id: tiempos-de-permanencia-exponenciales
titulo: Tiempos de permanencia exponenciales
titulo_en: Exponential holding times
alias:
  - tiempos de estancia
  - tiempos de espera en un estado
  - holding times
modulo: 10
submodulo: '10.4'
orden: 9
nivel: intermedio
prerrequisitos:
  - generador-infinitesimal
etiquetas:
  - cadenas de Markov
  - distribución exponencial
  - pérdida de memoria
  - tiempo continuo
resumen: >
  En una cadena de Markov de tiempo continuo, cada visita al estado i dura un tiempo exponencial de
  tasa qᵢ, independiente del pasado y del estado al que se salte después.
formula: 'H_i \sim \operatorname{Exp}(q_i), \qquad P(H_i > s + t \mid H_i > s) = e^{-q_i t}'
visualizacion:
  componente: ContinuousMarkovViz
  parametros:
    modo: permanencia
    estados:
      - Despejado
      - Nublado
      - Lluvia
    tasas:
      - [0, 0.5, 0.1]
      - [0.6, 0, 0.4]
      - [0.5, 1.5, 0]
    inicial: 2
    horizonte: 2000
referencias:
  - clave: norris
  - clave: ross-procesos
publicado: true
---

## Intuición

Una estación meteorológica clasifica el cielo como despejado, nublado o con lluvia. Si el clima se modela con una cadena de Markov de tiempo continuo, cada episodio de lluvia dura un tiempo aleatorio y después el cielo cambia. La pregunta es qué forma tiene la duración de ese episodio.

La propiedad de Markov la determina. Si la lluvia lleva ya tres horas, el futuro solo puede depender de que está lloviendo ahora, no de cuánto lleva lloviendo. Eso obliga a que el tiempo restante tenga la misma ley que el tiempo completo: la duración no envejece. La única distribución continua con esa propiedad es la exponencial.

Por eso, en cada estado la cadena espera un tiempo exponencial cuya tasa es la suma de las tasas de salida. Estados con tasa de salida alta tienen visitas cortas y frecuentes; estados con tasa baja, visitas largas. La duración es además independiente del estado al que se salte después y de todo lo ocurrido antes.

## Definición

:::teorema[Permanencias exponenciales]
Sea $\{X(t)\}_{t \ge 0}$ una cadena de Markov de tiempo continuo con generador $\mathbf{Q}$ y tasas de salida $q_i = -q_{ii}$. Si la cadena entra al estado $i$, el tiempo $H_i$ que permanece ahí cumple
$$
H_i \sim \operatorname{Exp}(q_i), \qquad P(H_i > t) = e^{-q_i t}, \qquad \mathbb{E}[H_i] = \frac{1}{q_i},
$$
y $H_i$ es independiente de la historia anterior y del estado siguiente. Si $q_i = 0$, el estado es absorbente y $H_i = \infty$.
:::

La razón es la pérdida de memoria: por la propiedad de Markov, $P(H_i > s + t \mid H_i > s) = P(H_i > t)$ para todos $s, t \ge 0$, y la única solución continua y decreciente de $G(s + t) = G(s)G(t)$ con $G(0) = 1$ es $G(t) = e^{-q_i t}$.

:::nota[Qué significa cada símbolo]
- $X(t)$: estado en el instante $t$.
- $\mathbf{Q}$: generador; $q_{ii}$: su entrada diagonal.
- $q_i$: tasa total de salida del estado $i$.
- $H_i$: duración de una visita al estado $i$.
- $\operatorname{Exp}(q_i)$: distribución exponencial de tasa $q_i$.
- $s$: tiempo que la visita ya lleva; $t$: tiempo adicional.
- $G(t) = P(H_i > t)$: función de supervivencia de la permanencia.
- $\mathbb{E}[H_i]$: duración media.
:::

## Cómo usar la visualización

Se simula una larga trayectoria del clima y se recogen las visitas completas al estado observado. El panel izquierdo es el histograma de sus duraciones con la densidad $\operatorname{Exp}(q_i)$ encima. El panel derecho toma solo las visitas que ya duraron más que $s$ y grafica cuánto les faltaba: la misma exponencial.

Los controles eligen el estado observado y el tiempo ya transcurrido $s$.

Experimentos sugeridos:

- En Lluvia, verifica que la duración media observada se acerca a 0.5 días.
- Sube $s$ hasta 1 y observa que el tiempo restante medio sigue cerca de 0.5: la lluvia no está "por terminar".
- Cambia a Despejado y observa visitas más largas, con media $1/0.6 = 1.67$ días.

## Ejemplo

Las tasas por día del modelo de clima son: de Despejado a Nublado 0.5 y a Lluvia 0.1; de Nublado a Despejado 0.6 y a Lluvia 0.4; de Lluvia a Despejado 0.5 y a Nublado 1.5.

1. Tasas de salida: $q_D = 0.6$, $q_N = 1$, $q_L = 2$.
2. Duración media de un episodio de lluvia: $1/2 = 0.5$ días, es decir 12 horas.
3. Probabilidad de que una lluvia dure más de un día: $e^{-2 \cdot 1} = 0.135$.
4. Si ya lleva 18 horas ($s = 0.75$), la probabilidad de que dure 6 horas más ($t = 0.25$) es $e^{-2 \cdot 0.25} = 0.607$, igual que para una lluvia recién iniciada.
5. Al terminar, la lluvia da paso a Nublado con probabilidad $1.5/2 = 0.75$, sin importar cuánto duró.

:::figura[El ejemplo del clima: las visitas a Lluvia duran en promedio 0.5 días y su histograma sigue la densidad exponencial de tasa 2.]{componente="ContinuousMarkovViz"}
```yaml
modo: permanencia
estados:
  - Despejado
  - Nublado
  - Lluvia
tasas:
  - [0, 0.5, 0.1]
  - [0.6, 0, 0.4]
  - [0.5, 1.5, 0]
inicial: 2
horizonte: 2000
semilla: 4
```
:::

## Propiedades

- **Pérdida de memoria.** $P(H_i > s + t \mid H_i > s) = e^{-q_i t}$: el tiempo restante no depende de $s$.
- **Mínimo de relojes.** $H_i = \min_{j \ne i} E_{ij}$ con $E_{ij} \sim \operatorname{Exp}(q_{ij})$ independientes, de modo que su tasa es $q_i = \sum_{j \ne i} q_{ij}$.
- **Independencia del destino.** El estado siguiente es independiente de $H_i$.
- **Fracción de tiempo.** A largo plazo, la fracción de tiempo en $i$ es $\pi_i$, que equivale a visitas por unidad de tiempo multiplicadas por $1/q_i$.
- **Varianza.** $\operatorname{Var}(H_i) = 1/q_i^2$: la desviación estándar es igual a la media.

:::figura[Propiedad de mínimo de relojes: desde Nublado compiten un reloj de tasa 0.6 hacia Despejado y uno de tasa 0.4 hacia Lluvia; la permanencia es exponencial de tasa 1 y el primero gana 60 % de las veces.]{componente="ContinuousMarkovViz"}
```yaml
modo: relojes
estados:
  - Despejado
  - Nublado
  - Lluvia
tasas:
  - [0, 0.5, 0.1]
  - [0.6, 0, 0.4]
  - [0.5, 1.5, 0]
inicial: 1
carreras: 2000
```
:::

:::figura[Propiedad de pérdida de memoria: en un servidor que alterna entre Activo (tasa de salida 0.25 por hora) y Mantenimiento (tasa 2), las visitas a Activo que ya duraron s horas tienen un tiempo restante con media 4, igual que al inicio.]{componente="ContinuousMarkovViz"}
```yaml
modo: permanencia
estados:
  - Activo
  - Mantenimiento
tasas:
  - [0, 0.25]
  - [2, 0]
inicial: 0
horizonte: 500
```
:::

## Errores comunes

- **Pensar que una estancia larga está por terminar.** Con permanencias exponenciales, el tiempo restante no se acorta con la espera; la intuición del "ya le toca" corresponde a duraciones que envejecen.
- **Usar como tasa de permanencia una sola tasa de transición.** La duración en $i$ tiene tasa $q_i$, la suma de todas las tasas de salida, no $q_{ij}$.
- **Modelar con Markov duraciones que no son exponenciales.** Si las duraciones son casi constantes, como un ciclo de semáforo, el proceso es semi-Markov y la propiedad de Markov falla.

:::figura[Error común: duraciones que no son exponenciales. Un semáforo con fases de duración constante (Verde 1.5, Ámbar 0.1 y Rojo 1 minutos) recorre sus estados como una cadena, pero sus permanencias no tienen memoria exponencial.]{componente="ContinuousMarkovViz"}
```yaml
modo: semi-markov
estados:
  - Verde
  - Ámbar
  - Rojo
saltos:
  - [0, 1, 0]
  - [0, 0, 1]
  - [1, 0, 0]
permanencias:
  - ley: constante
    media: 1.5
  - ley: constante
    media: 0.1
  - ley: constante
    media: 1
horizonte: 30
```
:::

## Conexiones

Es la [[propiedad-de-perdida-de-memoria]] de la [[distribucion-exponencial]] aplicada a cada estado de una [[cadenas-de-markov-de-tiempo-continuo|cadena de tiempo continuo]], con tasas leídas del [[generador-infinitesimal]]. En el [[proceso-de-poisson]], los [[tiempos-entre-llegadas-exponenciales]] son el caso con una sola salida por estado. La [[cadena-embebida]] describe a dónde se salta al terminar cada permanencia, y los [[procesos-semi-markov]] quitan el requisito de que sea exponencial.

## Formulario

:::formula[Ley de la permanencia]
$$
H_i \sim \operatorname{Exp}(q_i), \qquad P(H_i > t) = e^{-q_i t}, \qquad q_i = \sum_{j \ne i} q_{ij}
$$

- $H_i$: duración de una visita al estado $i$.
- $\operatorname{Exp}(q_i)$: exponencial de tasa $q_i$.
- $q_i$: tasa total de salida de $i$.
- $q_{ij}$: tasa de transición de $i$ a $j$.
- $t$: duración.
:::

:::formula[Media y varianza]
$$
\mathbb{E}[H_i] = \frac{1}{q_i}, \qquad \operatorname{Var}(H_i) = \frac{1}{q_i^2}
$$

- $\mathbb{E}[H_i]$: duración media de una visita a $i$.
- $\operatorname{Var}(H_i)$: varianza de la duración.
- $q_i$: tasa total de salida.
:::

:::formula[Pérdida de memoria]
$$
P(H_i > s + t \mid H_i > s) = e^{-q_i t}
$$

- $H_i$: duración de la visita.
- $s$: tiempo que la visita ya lleva.
- $t$: tiempo adicional.
- $q_i$: tasa total de salida.
:::

:::formula[Mínimo de relojes]
$$
H_i = \min_{j \ne i} E_{ij}, \qquad E_{ij} \sim \operatorname{Exp}(q_{ij})
$$

- $H_i$: duración de la visita a $i$.
- $E_{ij}$: reloj exponencial hacia el destino $j$.
- $q_{ij}$: tasa de ese reloj.
- $\min$: el primer reloj que suena.
:::

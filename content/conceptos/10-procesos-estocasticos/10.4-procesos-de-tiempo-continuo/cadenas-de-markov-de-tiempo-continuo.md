---
id: cadenas-de-markov-de-tiempo-continuo
titulo: Cadenas de Markov de tiempo continuo
titulo_en: Continuous-time Markov chains
alias:
  - proceso de saltos de Markov
  - cadena de Markov en tiempo continuo
modulo: 10
submodulo: '10.4'
orden: 7
nivel: intermedio
prerrequisitos:
  - propiedad-de-markov
  - tiempos-entre-llegadas-exponenciales
etiquetas:
  - cadenas de Markov
  - tiempo continuo
  - tasas de transición
  - distribución estacionaria
resumen: >
  Proceso con estados discretos que cambia de estado en instantes aleatorios de tiempo continuo, con
  permanencias exponenciales y saltos que dependen solo del estado actual.
formula: 'P(X(t + h) = j \mid X(t) = i) = q_{ij}h + o(h)\ (j \ne i), \qquad \boldsymbol{\pi}\mathbf{Q} = \mathbf{0}'
visualizacion:
  componente: ContinuousMarkovViz
  parametros:
    modo: trayectoria
    estados:
      - Operando
      - Falla
      - Reparación
    tasas:
      - [0, 0.2, 0]
      - [0, 0, 1]
      - [0.5, 0, 0]
    horizonte: 500
referencias:
  - clave: ross-procesos
  - clave: norris
publicado: true
---

## Intuición

Una máquina de una fábrica opera hasta que falla; al fallar se espera al técnico y luego se repara. Los cambios no ocurren en días fijos sino en cualquier momento: la falla puede llegar a media mañana, la reparación puede tardar dos horas o diez. Un modelo de tiempo discreto obligaría a escoger una unidad de tiempo artificial.

Una cadena de Markov de tiempo continuo describe estos sistemas directamente. En cada estado hay "relojes" con tasas: la máquina operando falla a razón de 0.2 por hora, la máquina en falla recibe al técnico a razón de 1 por hora, y la reparación termina a razón de 0.5 por hora. Mientras está en un estado, la cadena espera un tiempo exponencial y después salta. Como la exponencial no tiene memoria, el futuro depende solo del estado actual, no de cuánto tiempo lleva en él: es la propiedad de Markov en tiempo continuo.

La trayectoria es una escalera con escalones de duración aleatoria. A largo plazo, la fracción del tiempo que la máquina pasa en cada estado se estabiliza en la distribución estacionaria, que se obtiene igualando, para cada estado, el flujo que entra con el flujo que sale.

## Definición

:::definicion[Cadena de Markov de tiempo continuo]
Un proceso $\{X(t)\}_{t \ge 0}$ con estados en un conjunto discreto $S$ es una cadena de Markov de tiempo continuo homogénea si para todos $s, t \ge 0$ y estados $i, j$,
$$
P\big(X(t + s) = j \mid X(s) = i, \{X(u) : u < s\}\big) = P(X(t) = j \mid X(0) = i) = p_{ij}(t).
$$
:::

Con tasas $q_{ij} \ge 0$ para $j \ne i$ y $q_i = \sum_{j \ne i} q_{ij}$, la dinámica es: en el estado $i$ la cadena permanece un tiempo $\operatorname{Exp}(q_i)$ y luego salta a $j$ con probabilidad $q_{ij}/q_i$. Para $h$ pequeño, $p_{ij}(h) = q_{ij}h + o(h)$ si $j \ne i$. Si la cadena es irreducible y finita, tiene una distribución estacionaria única que cumple
$$
\pi_j\, q_j = \sum_{i \ne j} \pi_i\, q_{ij}, \qquad \text{es decir, } \boldsymbol{\pi}\mathbf{Q} = \mathbf{0}.
$$

:::nota[Qué significa cada símbolo]
- $X(t)$: estado en el instante $t$.
- $S$: conjunto de estados.
- $p_{ij}(t)$: probabilidad de estar en $j$ tras un tiempo $t$ partiendo de $i$.
- $q_{ij}$: tasa de transición de $i$ a $j$.
- $q_i$: tasa total de salida de $i$.
- $\operatorname{Exp}(q_i)$: exponencial con media $1/q_i$.
- $h$: intervalo de tiempo pequeño; $o(h)$: término despreciable frente a $h$.
- $\boldsymbol{\pi}$, $\pi_j$: distribución estacionaria.
- $\mathbf{Q}$: matriz generadora; $\mathbf{0}$: vector de ceros.
:::

## Cómo usar la visualización

El diagrama muestra los estados con las tasas sobre las flechas y una ficha en el estado actual. Abajo, la trayectoria se dibuja como escalera en el tiempo. Las barras comparan la fracción del tiempo transcurrido en cada estado con la distribución estacionaria. La fórmula indica la ley de la permanencia en el estado actual.

Experimentos sugeridos:

- Observa que las estancias en Operando son largas y variables (media 5 horas) y las de Falla más cortas (media 1 hora).
- Deja correr la simulación hasta el final y verifica que las fracciones de tiempo se acercan a 0.625, 0.125 y 0.25.

## Ejemplo

La máquina tiene tasas por hora: Operando a Falla 0.2, Falla a Reparación 1, Reparación a Operando 0.5.

1. Permanencias medias: $1/0.2 = 5$ horas operando, $1/1 = 1$ hora esperando al técnico, $1/0.5 = 2$ horas en reparación.
2. Balance de Falla: lo que entra, $0.2\,\pi_O$, es igual a lo que sale, $1 \cdot \pi_F$, así que $\pi_F = 0.2\,\pi_O$.
3. Balance de Reparación: $1 \cdot \pi_F = 0.5\,\pi_R$, así que $\pi_R = 2\pi_F = 0.4\,\pi_O$.
4. Normalizando: $\pi_O(1 + 0.2 + 0.4) = 1$, de donde $\boldsymbol{\pi} = (0.625,\ 0.125,\ 0.25)$.
5. La máquina está disponible 62.5 % del tiempo. El mismo resultado se obtiene con ciclos: un ciclo dura en promedio $5 + 1 + 2 = 8$ horas, de las cuales 5 son de operación.

:::figura[El ejemplo de la máquina: a lo largo de 500 horas la fracción del tiempo operando se acerca a 0.625.]{componente="ContinuousMarkovViz"}
```yaml
modo: trayectoria
estados:
  - Operando
  - Falla
  - Reparación
tasas:
  - [0, 0.2, 0]
  - [0, 0, 1]
  - [0.5, 0, 0]
horizonte: 500
semilla: 6
```
:::

## Propiedades

- **Permanencias exponenciales.** El tiempo en el estado $i$ es $\operatorname{Exp}(q_i)$, independiente de lo demás.
- **Cadena de saltos.** Los estados visitados forman una cadena de tiempo discreto con probabilidades $q_{ij}/q_i$.
- **Ecuaciones de Kolmogorov.** $\mathbf{P}(t) = e^{t\mathbf{Q}}$ resuelve $\mathbf{P}'(t) = \mathbf{P}(t)\mathbf{Q} = \mathbf{Q}\mathbf{P}(t)$.
- **Sin periodicidad.** En tiempo continuo no hay periodos: en una cadena finita irreducible, $p_{ij}(t) \to \pi_j$ siempre.
- **Teorema ergódico.** La fracción del tiempo en $j$ converge a $\pi_j$.

:::figura[Propiedad de convergencia sin periodicidad: un servidor que alterna entre Libre y Ocupado a tasas 3 y 2 pasa 40 % del tiempo libre.]{componente="ContinuousMarkovViz"}
```yaml
modo: trayectoria
estados:
  - Libre
  - Ocupado
tasas:
  - [0, 3]
  - [2, 0]
horizonte: 40
```
:::

## Errores comunes

- **Confundir tasas con probabilidades.** Una tasa puede ser mayor que 1; lo que es probabilidad es $q_{ij}/q_i$ o $q_{ij}h$ para $h$ pequeño.
- **Calcular la estacionaria con la cadena de saltos.** La estacionaria de la cadena de saltos cuenta visitas, no tiempo; hay que pesar por las permanencias medias.
- **Suponer permanencias no exponenciales.** Si el tiempo en un estado depende de cuánto lleva ahí, el proceso no es de Markov.

:::figura[Error común: visitas contra tiempo. Un turista que visita Museo (estancia media 3 horas) y Cafetería (media 0.5 horas) alternadamente visita ambos por igual, pero pasa 86 % del tiempo en el museo.]{componente="ContinuousMarkovViz"}
```yaml
modo: trayectoria
estados:
  - Museo
  - Cafetería
tasas:
  - [0, 0.333]
  - [2, 0]
horizonte: 60
```
:::

## Conexiones

Extiende la [[propiedad-de-markov]] al tiempo continuo usando los [[tiempos-entre-llegadas-exponenciales]] como permanencias. Su distribución de largo plazo es el análogo de la [[distribucion-estacionaria]] de tiempo discreto, y el [[proceso-de-poisson]] es la cadena más simple, con saltos siempre hacia arriba. La [[propiedad-de-perdida-de-memoria]] es lo que la hace markoviana.

## Formulario

:::formula[Probabilidad de transición]
$$
p_{ij}(t) = P(X(t + s) = j \mid X(s) = i)
$$

- $p_{ij}(t)$: probabilidad de pasar de $i$ a $j$ en un tiempo $t$.
- $X(t)$: estado en el instante $t$.
- $s$: instante inicial; $t$: tiempo transcurrido.
- $i$, $j$: estados.
:::

:::formula[Tasas en intervalos pequeños]
$$
p_{ij}(h) = q_{ij}h + o(h), \quad j \ne i
$$

- $p_{ij}(h)$: probabilidad de ir de $i$ a $j$ en un tiempo $h$.
- $q_{ij}$: tasa de transición de $i$ a $j$.
- $h$: intervalo pequeño; $o(h)$: término despreciable frente a $h$.
:::

:::formula[Permanencia y salto]
$$
T_i \sim \operatorname{Exp}(q_i), \qquad P(\text{salto a } j) = \frac{q_{ij}}{q_i}, \qquad q_i = \sum_{j \ne i} q_{ij}
$$

- $T_i$: tiempo de permanencia en $i$.
- $\operatorname{Exp}(q_i)$: exponencial de tasa $q_i$.
- $q_i$: tasa total de salida de $i$.
- $q_{ij}$: tasa de $i$ a $j$.
:::

:::formula[Balance global]
$$
\pi_j\, q_j = \sum_{i \ne j} \pi_i\, q_{ij}, \qquad \boldsymbol{\pi}\mathbf{Q} = \mathbf{0}
$$

- $\pi_j$, $\boldsymbol{\pi}$: fracción de tiempo de largo plazo en $j$ y vector estacionario.
- $q_j$: tasa total de salida de $j$; $q_{ij}$: tasa de $i$ a $j$.
- $\mathbf{Q}$: matriz generadora.
- $\mathbf{0}$: vector de ceros.
:::

---
id: modelo-oculto-de-markov
titulo: Modelo oculto de Markov (HMM)
titulo_en: Hidden Markov model
alias:
  - HMM
  - cadena de Markov oculta
  - modelo de Markov escondido
modulo: 10
submodulo: '10.8'
orden: 1
nivel: avanzado
prerrequisitos:
  - matriz-de-transicion
etiquetas:
  - modelos ocultos de Markov
  - cadenas de Markov
  - variables latentes
  - secuencias
resumen: >
  Modelo en el que una cadena de Markov no se observa y en cada tiempo emite un símbolo con una ley que
  depende del estado oculto. Se describe con la ley inicial, la matriz de transición y la matriz de emisión.
formula: 'P(x_{1:T}, o_{1:T}) = \pi_{x_1}\, b_{x_1}(o_1) \prod_{t=2}^{T} a_{x_{t-1} x_t}\, b_{x_t}(o_t)'
visualizacion:
  componente: HMMViz
  parametros:
    modo: modelo
    escenario: casino
    pasos: 40
    semilla: 4
referencias:
  - clave: bishop
  - clave: murphy
  - clave: ross-procesos
publicado: true
---

## Intuición

Un casino usa casi siempre un dado honesto, pero de vez en cuando lo cambia por uno cargado que da seis la mitad de las veces, y tiempo después regresa al honesto. El jugador solo ve los números que salen; no ve qué dado está en la mesa. Una racha de seises sugiere el dado cargado, pero un dado honesto también produce rachas.

Ese es un modelo oculto de Markov. Hay una cadena de Markov que no se observa, el dado en uso, que cambia de estado según una matriz de transición. En cada tiempo, el estado oculto emite una observación con su propia ley: el dado honesto reparte las caras por igual y el cargado favorece el seis. Lo observado depende del pasado solo a través del estado oculto.

La misma estructura aparece en muchos lugares: el clima de cada día inferido de lo que hace una persona, las regiones de un genoma ricas en C y G inferidas de la secuencia de bases, la palabra que se pronuncia inferida de la señal de audio. En todos, la pregunta es qué se puede decir de la cadena escondida a partir de lo que se ve.

## Definición

:::definicion[Modelo oculto de Markov]
Un modelo oculto de Markov con estados $\{1, \dots, N\}$ y símbolos $\{1, \dots, M\}$ es un par de procesos $(X_t, O_t)_{t \ge 1}$ tal que

1. $X_t$ es una cadena de Markov con ley inicial $\pi_i = P(X_1 = i)$ y matriz de transición $a_{ij} = P(X_{t+1} = j \mid X_t = i)$;
2. dado $X_t = j$, la observación $O_t$ es independiente de todo lo demás y tiene ley $b_j(k) = P(O_t = k \mid X_t = j)$.

Los parámetros son $\lambda = (\pi, \mathbf{A}, \mathbf{B})$, y la probabilidad conjunta de un camino oculto y las observaciones es
$$
P(x_{1:T}, o_{1:T}) = \pi_{x_1}\, b_{x_1}(o_1) \prod_{t=2}^{T} a_{x_{t-1} x_t}\, b_{x_t}(o_t).
$$
:::

La verosimilitud de las observaciones suma esa probabilidad sobre los $N^T$ caminos ocultos, $P(o_{1:T}) = \sum_{x_{1:T}} P(x_{1:T}, o_{1:T})$, una suma que el algoritmo forward calcula en $O(N^2 T)$ operaciones.

:::nota[Qué significa cada símbolo]
- $X_t$: estado oculto en el tiempo $t$; $x_t$ es un valor concreto.
- $O_t$: observación en el tiempo $t$; $o_t$ es un valor concreto.
- $N$: número de estados ocultos; $M$: número de símbolos observables.
- $\pi_i$: probabilidad de empezar en el estado $i$.
- $a_{ij}$: probabilidad de pasar del estado $i$ al $j$; forman la matriz $\mathbf{A}$.
- $b_j(k)$: probabilidad de emitir el símbolo $k$ desde el estado $j$; forman la matriz $\mathbf{B}$.
- $\lambda$: conjunto de parámetros del modelo.
- $x_{1:T}$, $o_{1:T}$: secuencias de estados y de observaciones del tiempo 1 al $T$.
- $T$: longitud de la secuencia.
:::

## Cómo usar la visualización

Arriba está el diagrama del modelo: los dos estados ocultos con sus probabilidades de quedarse y de cambiar, y bajo cada estado su ley de emisión. Al reproducir, la cadena avanza un paso a la vez: el estado activo se resalta, la barra del símbolo emitido se ilumina y la tira inferior agrega el estado y la observación. El panel compara la fracción de tiempo en el segundo estado con la fracción estacionaria y cuenta los cambios de estado.

El selector elige el escenario (casino, clima o ADN); se controlan el número de observaciones y si se muestran los estados ocultos.

Experimentos sugeridos:

- En el casino, observa que los periodos con dado cargado duran en promedio 10 tiros y los honestos 20.
- Apaga "Mostrar los estados ocultos" y trata de adivinar dónde estuvo el dado cargado; luego enciéndelo y compara.
- Cambia al ADN y observa que las islas CpG son largas pero sus bases se distinguen poco de las de fuera.

## Ejemplo

En el casino, $\pi = (2/3, 1/3)$ para (honesto, cargado), $a_{HH} = 0.95$, $a_{HC} = 0.05$, $a_{CH} = 0.10$, $a_{CC} = 0.90$; el dado honesto da cada cara con probabilidad $1/6$ y el cargado da seis con probabilidad $0.5$ y cada otra cara con $0.1$. Se calcula la probabilidad de que los tiros sean 6, 6, 1 y los dados sean honesto, cargado, cargado.

1. Primer tiempo: $\pi_H\, b_H(6) = \frac{2}{3} \cdot \frac{1}{6} = 0.1111$.
2. Segundo tiempo: $a_{HC}\, b_C(6) = 0.05 \cdot 0.5 = 0.025$.
3. Tercer tiempo: $a_{CC}\, b_C(1) = 0.9 \cdot 0.1 = 0.09$.
4. Producto: $0.1111 \cdot 0.025 \cdot 0.09 = 0.00025$.
5. Duración media de cada periodo: $1/(1 - a_{HH}) = 20$ tiros honestos y $1/(1 - a_{CC}) = 10$ tiros cargados; a largo plazo el dado cargado está en la mesa $0.05/(0.05 + 0.10) = 1/3$ del tiempo.

:::figura[El ejemplo del casino: los periodos de dado cargado, en el segundo color, duran unos 10 tiros y traen muchos seises; en 60 tiros hay varios cambios de dado, y a largo plazo la fracción de tiempo con dado cargado tiende a 1/3.]{componente="HMMViz"}
```yaml
modo: modelo
escenario: casino
pasos: 60
```
:::

## Propiedades

- **Independencia condicional.** Dado el estado $X_t$, la observación $O_t$ es independiente del resto de estados y observaciones.
- **Las observaciones no son de Markov.** La secuencia $O_t$ por sí sola tiene memoria larga: un seis aumenta la probabilidad de otro seis varios tiros después, porque sugiere que el dado cargado sigue en la mesa.
- **Duración geométrica.** El tiempo en cada estado es geométrico con media $1/(1 - a_{ii})$.
- **Tres problemas clásicos.** Evaluar $P(o_{1:T})$ y filtrar (forward-backward), decodificar el camino más probable (Viterbi) y estimar $\lambda$ (Baum-Welch).

:::figura[Propiedad de las observaciones sin estados: en el escenario del clima, el observador solo ve si la persona camina, va de tiendas o limpia, y debe inferir el clima oculto.]{componente="HMMViz"}
```yaml
modo: modelo
escenario: clima
pasos: 40
mostrarEstados: false
```
:::

## Errores comunes

- **Confundir el modelo oculto con una cadena de Markov sobre las observaciones.** Las observaciones no cumplen la propiedad de Markov; la memoria viaja por el estado oculto.
- **Creer que el estado se lee directamente de la observación.** Un seis puede venir del dado honesto con probabilidad $1/6$; en el ADN, una C aparece dentro y fuera de las islas, con probabilidades 0.35 y 0.20. Las emisiones se traslapan y el estado solo se infiere con probabilidad.
- **Usar $N^T$ caminos para calcular la verosimilitud.** Con $N = 2$ y $T = 100$ hay $2^{100}$ caminos; la recursión forward evita esa suma.

:::figura[Error común: leer el estado de una sola observación. En el ADN, las bases de una isla CpG y de fuera se parecen mucho, y solo las rachas largas de C y G delatan la isla.]{componente="HMMViz"}
```yaml
modo: modelo
escenario: adn
pasos: 100
```
:::

## Conexiones

La parte oculta es una cadena con [[propiedad-de-markov]] descrita por una [[matriz-de-transicion]] y un [[diagrama-de-estados]]; a largo plazo ocupa cada estado según su [[distribucion-estacionaria]]. Las emisiones se manejan con [[probabilidad-condicional]] y la inferencia del estado con el [[teorema-de-bayes]]. Sus tres problemas se resuelven con el [[algoritmo-forward-backward]], el [[algoritmo-de-viterbi]] y el [[algoritmo-de-baum-welch]]; cuando el estado es continuo se usa el [[filtro-de-particulas]].

## Formulario

:::formula[Probabilidad conjunta de estados y observaciones]
$$
P(x_{1:T}, o_{1:T}) = \pi_{x_1}\, b_{x_1}(o_1) \prod_{t=2}^{T} a_{x_{t-1} x_t}\, b_{x_t}(o_t)
$$

- $x_{1:T}$: camino de estados ocultos.
- $o_{1:T}$: observaciones.
- $\pi_{x_1}$: probabilidad del estado inicial.
- $a_{x_{t-1} x_t}$: probabilidad de transición entre estados consecutivos.
- $b_{x_t}(o_t)$: probabilidad de emitir $o_t$ desde $x_t$.
- $T$: longitud de la secuencia.
:::

:::formula[Verosimilitud de las observaciones]
$$
P(o_{1:T}) = \sum_{x_{1:T}} P(x_{1:T}, o_{1:T})
$$

- $P(o_{1:T})$: probabilidad de las observaciones bajo el modelo.
- La suma recorre los $N^T$ caminos ocultos posibles.
:::

:::formula[Duración media en un estado]
$$
\mathbb{E}[\text{duración en } i] = \frac{1}{1 - a_{ii}}
$$

- $a_{ii}$: probabilidad de permanecer en el estado $i$ un paso más.
:::

:::formula[Fracción estacionaria con dos estados]
$$
\pi^{\ast}_2 = \frac{a_{12}}{a_{12} + a_{21}}
$$

- $\pi^{\ast}_2$: fracción del tiempo que la cadena oculta pasa en el estado 2 a largo plazo.
- $a_{12}$, $a_{21}$: probabilidades de cambiar de estado.
:::

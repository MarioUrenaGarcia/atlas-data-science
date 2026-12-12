---
id: recurrencia-positiva-y-nula
titulo: Recurrencia positiva y nula
titulo_en: Positive and null recurrence
alias:
  - tiempo medio de regreso
  - recurrencia nula
  - recurrencia positiva
modulo: 10
submodulo: '10.3'
orden: 10
nivel: avanzado
prerrequisitos:
  - estados-recurrentes-y-transitorios
  - tiempo-de-primera-llegada
etiquetas:
  - cadenas de Markov
  - tiempo de regreso
  - espacios infinitos
  - distribución estacionaria
resumen: >
  Un estado recurrente es positivo si su tiempo medio de regreso es finito y nulo si es infinito. Solo
  en cadenas con infinitos estados puede haber recurrencia nula; entonces no hay distribución estacionaria.
formula: 'm_i = \mathbb{E}[\tau_i^+ \mid X_0 = i]; \quad \text{positiva si } m_i < \infty, \ \text{nula si } m_i = \infty'
visualizacion:
  componente: MarkovAnalysis
  parametros:
    modo: reflejada
    p: 0.4
    pasos: 20000
referencias:
  - clave: norris
  - clave: durrett
publicado: true
---

## Intuición

En una fila de atención con un solo empleado, cada minuto puede llegar un cliente o terminar una atención. El número de personas en la fila sube o baja de uno en uno y nunca baja de cero. La pregunta clave para el negocio es si la fila se vacía con frecuencia.

Si los clientes llegan más despacio de lo que se atienden, la fila se vacía una y otra vez, y el tiempo promedio entre dos momentos de fila vacía es un número finito: la recurrencia es positiva. Si llegan más rápido, la fila crece sin límite y deja de vaciarse: el estado vacío es transitorio. En el caso frontera, con llegadas y atenciones igual de frecuentes, ocurre algo sutil: la fila se vacía con certeza una y otra vez, pero el tiempo promedio entre vaciamientos es infinito. Es recurrencia nula.

La distinción importa porque la proporción de tiempo que la cadena pasa en un estado es el inverso del tiempo medio de regreso. Con recurrencia nula esa proporción es cero aunque el estado se visite infinitas veces, y por eso no existe distribución estacionaria.

## Definición

:::definicion[Recurrencia positiva y nula]
Sea $i$ un estado recurrente y $m_i = \mathbb{E}[\tau_i^+ \mid X_0 = i]$ su tiempo medio de regreso. El estado es **recurrente positivo** si $m_i < \infty$ y **recurrente nulo** si $m_i = \infty$.
:::

Ambas son propiedades de clase. En una cadena irreducible y recurrente positiva existe una única distribución estacionaria y
$$
\pi_i = \frac{1}{m_i}.
$$
En una cadena finita todos los estados recurrentes son positivos; la recurrencia nula solo aparece con infinitos estados.

Para la caminata en $\{0, 1, 2, \dots\}$ que sube con probabilidad $p$ y baja con $1 - p$ (quedándose en 0 en lugar de bajar), el estado 0 es recurrente positivo si $p < \tfrac12$, con $m_0 = (1 - p)/(1 - 2p)$; recurrente nulo si $p = \tfrac12$; y transitorio si $p > \tfrac12$.

:::nota[Qué significa cada símbolo]
- $i$: estado recurrente.
- $\tau_i^+$: tiempo de regreso a $i$.
- $X_0$: estado inicial.
- $m_i$: tiempo medio de regreso a $i$.
- $\pi_i$: probabilidad estacionaria de $i$.
- $p$: probabilidad de subir en la caminata reflejada.
- $m_0$: tiempo medio de regreso a 0.
:::

## Cómo usar la visualización

La caminata reflejada en 0 corre durante muchos pasos. Arriba se ve su posición; abajo, el promedio acumulado de los tiempos de regreso a 0, junto al valor teórico $(1 - p)/(1 - 2p)$ cuando es finito. El panel clasifica el estado 0 y cuenta los regresos.

El control fija la probabilidad de subir $p$.

Experimentos sugeridos:

- Con $p = 0.4$, observa que el promedio de los tiempos de regreso se estabiliza cerca de 3.
- Con $p = 0.5$, observa que los regresos siguen ocurriendo pero el promedio crece sin estabilizarse: recurrencia nula.
- Con $p = 0.6$, observa que la caminata se aleja y los regresos se acaban.

## Ejemplo

En una caseta de cobro, cada minuto la fila aumenta en uno con probabilidad $p = 0.4$ y disminuye en uno (si no está vacía) con probabilidad 0.6.

1. $p < \tfrac12$, así que el estado vacío es recurrente positivo.
2. Tiempo medio entre dos instantes con fila vacía: $m_0 = (1 - 0.4)/(1 - 0.8) = 0.6/0.2 = 3$ minutos.
3. Proporción del tiempo con fila vacía: $\pi_0 = 1/3$.
4. La distribución estacionaria es geométrica: con $r = p/(1 - p) = 2/3$, $\pi_k = (1 - r)r^k = \tfrac13 (2/3)^k$. Por ejemplo $\pi_2 = 0.148$.
5. Si $p$ subiera a 0.5, la fila seguiría vaciándose, pero el tiempo medio entre vaciamientos sería infinito.

:::figura[El ejemplo de la caseta: con p = 0.4 el tiempo medio de regreso a la fila vacía se estabiliza cerca de 3 minutos.]{componente="MarkovAnalysis"}
```yaml
modo: reflejada
p: 0.4
pasos: 30000
```
:::

## Propiedades

- **Propiedad de clase.** Los estados de una clase son todos recurrentes positivos, todos recurrentes nulos o todos transitorios.
- **Cadenas finitas.** Toda clase cerrada finita es recurrente positiva.
- **Estacionaria y tiempos de regreso.** Una cadena irreducible tiene distribución estacionaria si y solo si es recurrente positiva, y entonces $\pi_i = 1/m_i$.
- **Caminata simétrica.** La caminata simple simétrica en $\mathbb{Z}$ y en $\mathbb{Z}^2$ es recurrente nula.
- **Frecuencia de visitas.** Si $i$ es recurrente nulo, la fracción del tiempo en $i$ tiende a 0.

:::figura[Caso nulo: con p = 0.5 la fila se vacía una y otra vez, pero el promedio de los tiempos de regreso crece sin estabilizarse.]{componente="MarkovAnalysis"}
```yaml
modo: reflejada
p: 0.5
pasos: 100000
```
:::

:::figura[Caso transitorio: con p = 0.6 la fila crece y después de unos pocos regresos no vuelve a vaciarse.]{componente="MarkovAnalysis"}
```yaml
modo: reflejada
p: 0.6
pasos: 20000
```
:::

## Errores comunes

- **Pensar que recurrente implica tiempo medio finito.** Con $p = 0.5$ el regreso es seguro y su esperanza infinita.
- **Buscar recurrencia nula en cadenas finitas.** No existe: en espacios finitos los estados recurrentes son positivos.
- **Estimar $m_i$ con pocos regresos en el caso nulo.** El promedio observado depende del horizonte y sigue creciendo.

:::figura[Error común: estimar con pocos regresos. Con p = 0.48, cerca del caso nulo, el promedio tarda mucho en acercarse a su valor teórico de 13.]{componente="MarkovAnalysis"}
```yaml
modo: reflejada
p: 0.48
pasos: 50000
```
:::

## Conexiones

Refina los [[estados-recurrentes-y-transitorios]] según la esperanza del tiempo de regreso, que es un [[tiempo-de-primera-llegada]]. La caminata reflejada es una [[caminata-simetrica-y-asimetrica]] con barrera en 0, y su estacionaria es una [[distribucion-geometrica]]. La [[recurrencia-y-transitoriedad]] de Pólya en una y dos dimensiones es recurrencia nula.

## Formulario

:::formula[Tiempo medio de regreso]
$$
m_i = \mathbb{E}[\tau_i^+ \mid X_0 = i]
$$

- $m_i$: tiempo medio de regreso a $i$.
- $\mathbb{E}$: esperanza.
- $\tau_i^+$: primer regreso a $i$.
- $X_0$: estado inicial.
:::

:::formula[Estacionaria y regreso]
$$
\pi_i = \frac{1}{m_i}
$$

- $\pi_i$: probabilidad estacionaria de $i$ en una cadena irreducible recurrente positiva.
- $m_i$: tiempo medio de regreso.
:::

:::formula[Caminata reflejada en 0]
$$
m_0 = \frac{1 - p}{1 - 2p}, \qquad p < \tfrac12
$$

- $m_0$: tiempo medio de regreso a 0.
- $p$: probabilidad de subir.
:::

:::formula[Estacionaria geométrica]
$$
\pi_k = (1 - r)\,r^k, \qquad r = \frac{p}{1 - p}
$$

- $\pi_k$: probabilidad estacionaria del estado $k$.
- $k$: posición, $k = 0, 1, 2, \dots$
- $r$: cociente entre las probabilidades de subir y bajar.
- $p$: probabilidad de subir.
:::

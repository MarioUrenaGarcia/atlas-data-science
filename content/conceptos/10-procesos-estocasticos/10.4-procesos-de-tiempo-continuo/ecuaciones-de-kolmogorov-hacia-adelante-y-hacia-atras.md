---
id: ecuaciones-de-kolmogorov-hacia-adelante-y-hacia-atras
titulo: Ecuaciones de Kolmogorov hacia adelante y hacia atrás
titulo_en: Kolmogorov forward and backward equations
alias:
  - ecuación maestra
  - ecuaciones de Kolmogorov
  - forward and backward equations
modulo: 10
submodulo: '10.4'
orden: 11
nivel: avanzado
prerrequisitos:
  - generador-infinitesimal
  - ecuaciones-de-chapman-kolmogorov
etiquetas:
  - cadenas de Markov
  - ecuaciones diferenciales
  - exponencial de matriz
  - probabilidades de transición
resumen: >
  Sistemas de ecuaciones diferenciales P'(t) = P(t)Q (hacia adelante) y P'(t) = QP(t) (hacia atrás)
  que determinan las probabilidades de transición; su solución es P(t) = exp(tQ).
formula: '\mathbf{P}''(t) = \mathbf{P}(t)\mathbf{Q}, \qquad \mathbf{P}''(t) = \mathbf{Q}\mathbf{P}(t), \qquad \mathbf{P}(t) = e^{t\mathbf{Q}}'
visualizacion:
  componente: ContinuousMarkovViz
  parametros:
    modo: kolmogorov
    estados:
      - Básico
      - Premium
      - Pausa
    tasas:
      - [0, 0.3, 0.2]
      - [0.4, 0, 0.1]
      - [1, 0, 0]
    horizonte: 8
    corridas: 600
referencias:
  - clave: norris
  - clave: karlin-taylor
  - clave: ross-procesos
publicado: true
---

## Intuición

Una plataforma de música tiene suscriptores en plan Básico, Premium o en Pausa, y se mueven entre planes con ciertas tasas por mes. La empresa quiere saber, para un cliente que hoy está en Básico, la probabilidad de que dentro de tres meses esté en Premium. El generador da las tasas instantáneas; lo que se busca es la probabilidad tras un tiempo finito.

Las ecuaciones de Kolmogorov conectan ambas cosas. La versión hacia adelante mira el último instante: la probabilidad de estar en Premium cambia porque entra flujo desde los otros planes y sale flujo de Premium, cada uno a su tasa. Es una contabilidad de entradas y salidas, la misma de una ecuación de conservación.

La versión hacia atrás mira el primer instante: desde Básico, en un intervalo pequeño, o no pasa nada o se salta a otro plan, y desde ahí se recorre el resto del camino. Las dos describen la misma familia de matrices, la exponencial del generador. Con el tiempo, todas las filas convergen a la distribución estacionaria, sin importar el plan inicial.

## Definición

:::teorema[Ecuaciones de Kolmogorov]
Sea $\{X(t)\}$ una cadena de Markov de tiempo continuo con espacio de estados finito, generador $\mathbf{Q}$ y matriz de transición $\mathbf{P}(t) = (p_{ij}(t))$. Entonces, con $\mathbf{P}(0) = \mathbf{I}$,
$$
p_{ij}'(t) = \sum_{k} p_{ik}(t)\, q_{kj} \quad \text{(hacia adelante)}, \qquad p_{ij}'(t) = \sum_{k} q_{ik}\, p_{kj}(t) \quad \text{(hacia atrás)},
$$
es decir, $\mathbf{P}'(t) = \mathbf{P}(t)\mathbf{Q} = \mathbf{Q}\mathbf{P}(t)$, y la solución única es
$$
\mathbf{P}(t) = e^{t\mathbf{Q}} = \sum_{n=0}^{\infty} \frac{t^n \mathbf{Q}^n}{n!}.
$$
:::

Las dos se deducen de Chapman-Kolmogorov, $\mathbf{P}(t + h) = \mathbf{P}(t)\mathbf{P}(h) = \mathbf{P}(h)\mathbf{P}(t)$, y de $\mathbf{P}(h) = \mathbf{I} + h\mathbf{Q} + o(h)$. En espacios infinitos la ecuación hacia atrás vale siempre para cadenas no explosivas, mientras que la hacia adelante requiere condiciones adicionales de regularidad.

:::nota[Qué significa cada símbolo]
- $X(t)$: estado en el instante $t$.
- $\mathbf{P}(t)$, $p_{ij}(t)$: matriz de transición y probabilidad de ir de $i$ a $j$ en un tiempo $t$.
- $p_{ij}'(t)$, $\mathbf{P}'(t)$: derivadas respecto a $t$.
- $\mathbf{Q}$, $q_{kj}$: generador y su entrada (tasa de $k$ a $j$, o $-q_k$ en la diagonal).
- $k$: estado intermedio.
- $\mathbf{I}$: matriz identidad.
- $e^{t\mathbf{Q}}$: exponencial de matriz.
- $n$: índice de la serie; $n!$: factorial.
- $h$: intervalo pequeño; $o(h)$: término despreciable frente a $h$.
:::

## Cómo usar la visualización

Desde el plan inicial elegido se dibujan las curvas exactas $p_{ij}(t)$ para cada destino, calculadas con la exponencial de matriz, y se avanza en el tiempo. Los puntos son la fracción de 600 suscriptores simulados que están en cada plan en ese instante. Las líneas punteadas marcan la distribución estacionaria.

Experimentos sugeridos:

- Desde Básico, observa que la probabilidad de Premium sube desde 0 y se estabiliza cerca de 0.32.
- Cambia el plan inicial a Pausa y verifica que las curvas parten de otro punto pero llegan al mismo límite.
- Compara la pendiente inicial de cada curva con la tasa $q_{ij}$ del generador.

## Ejemplo

Una turbina eólica está Encendida o Apagada. Se apaga por falla a tasa $\lambda = 0.5$ por día y se repara a tasa $\mu = 2$ por día, así que
$$
\mathbf{Q} = \begin{pmatrix} -0.5 & 0.5 \\ 2 & -2 \end{pmatrix}.
$$

1. Ecuación hacia adelante para $p_{EE}$: $p_{EE}'(t) = -0.5\,p_{EE}(t) + 2\,p_{EA}(t)$.
2. Como $p_{EA} = 1 - p_{EE}$: $p_{EE}'(t) = 2 - 2.5\,p_{EE}(t)$, con $p_{EE}(0) = 1$.
3. Solución: $p_{EE}(t) = 0.8 + 0.2\,e^{-2.5t}$.
4. A un día: $p_{EE}(1) = 0.8 + 0.2\,e^{-2.5} = 0.816$. A medio día: $0.8 + 0.2\,e^{-1.25} = 0.857$.
5. El límite es $\mu/(\lambda + \mu) = 0.8$ y la rapidez de convergencia la fija $\lambda + \mu = 2.5$, el valor absoluto del eigenvalor no nulo de $\mathbf{Q}$.

:::figura[El ejemplo de la turbina: p_EE(t) = 0.8 + 0.2 e^(-2.5t) baja de 1 a 0.816 en un día, y las fracciones simuladas siguen la curva.]{componente="ContinuousMarkovViz"}
```yaml
modo: kolmogorov
estados:
  - Encendida
  - Apagada
tasas:
  - [0, 0.5]
  - [2, 0]
horizonte: 2
corridas: 800
```
:::

## Propiedades

- **Pendiente inicial.** $p_{ij}'(0) = q_{ij}$: las curvas salen con la pendiente del generador.
- **Semigrupo.** $\mathbf{P}(s + t) = \mathbf{P}(s)\mathbf{P}(t)$, la versión continua de Chapman-Kolmogorov.
- **Convergencia exponencial.** Los eigenvalores no nulos de $\mathbf{Q}$ tienen parte real negativa; el de parte real más cercana a 0 fija la rapidez con que $\mathbf{P}(t)$ se acerca a su límite.
- **Límite.** En una cadena finita irreducible, cada fila de $\mathbf{P}(t)$ tiende a $\boldsymbol{\pi}$.
- **Ecuación para distribuciones.** Si $\boldsymbol{\alpha}(t)$ es la distribución en $t$, entonces $\boldsymbol{\alpha}'(t) = \boldsymbol{\alpha}(t)\mathbf{Q}$.

:::figura[Propiedad de límite: desde Pausa la suscripción pasa casi seguro a Básico al principio, pero todas las curvas llegan a π = (0.538, 0.323, 0.140).]{componente="ContinuousMarkovViz"}
```yaml
modo: kolmogorov
estados:
  - Básico
  - Premium
  - Pausa
tasas:
  - [0, 0.3, 0.2]
  - [0.4, 0, 0.1]
  - [1, 0, 0]
inicial: 2
horizonte: 8
corridas: 600
```
:::

## Errores comunes

- **Usar $\mathbf{I} + t\mathbf{Q}$ para tiempos grandes.** Es solo la aproximación de primer orden; para $t$ grande puede dar valores negativos. La solución exacta es $e^{t\mathbf{Q}}$.
- **Calcular $e^{t\mathbf{Q}}$ entrada por entrada.** La exponencial de matriz no es la exponencial de cada entrada.
- **Confundir el orden de los productos.** Hacia adelante, $\mathbf{Q}$ multiplica por la derecha (último salto); hacia atrás, por la izquierda (primer salto). Para distribuciones iniciales se usa $\boldsymbol{\alpha}(t) = \boldsymbol{\alpha}(0)\,e^{t\mathbf{Q}}$.

:::figura[Error común: aproximación lineal. En una línea de producción que alterna entre Ajuste y Producción a tasas 6 y 4 por hora, las curvas se estabilizan en menos de una hora, mientras que 1 + tq₁₁ = 1 - 6t ya es negativa en t = 0.2.]{componente="ContinuousMarkovViz"}
```yaml
modo: kolmogorov
estados:
  - Ajuste
  - Producción
tasas:
  - [0, 6]
  - [4, 0]
horizonte: 1
corridas: 600
```
:::

## Conexiones

Son la versión diferencial de las [[ecuaciones-de-chapman-kolmogorov]] para una [[cadenas-de-markov-de-tiempo-continuo|cadena de tiempo continuo]] con [[generador-infinitesimal]] $\mathbf{Q}$. Su solución usa la exponencial de matriz, que se calcula con [[valores-y-vectores-propios]] o con la [[serie-de-taylor-y-de-maclaurin|serie de Taylor]], y su límite es la [[distribucion-estacionaria]]. Los [[procesos-de-nacimiento-y-muerte]] son un caso con ecuaciones especialmente simples.

## Formulario

:::formula[Hacia adelante]
$$
p_{ij}'(t) = \sum_k p_{ik}(t)\, q_{kj}, \qquad \mathbf{P}'(t) = \mathbf{P}(t)\mathbf{Q}
$$

- $p_{ij}(t)$: probabilidad de ir de $i$ a $j$ en un tiempo $t$.
- $p_{ij}'(t)$, $\mathbf{P}'(t)$: derivadas respecto a $t$.
- $k$: estado en el instante anterior al último salto.
- $q_{kj}$: entrada del generador.
- $\mathbf{P}(t)$: matriz de transición; $\mathbf{Q}$: generador.
:::

:::formula[Hacia atrás]
$$
p_{ij}'(t) = \sum_k q_{ik}\, p_{kj}(t), \qquad \mathbf{P}'(t) = \mathbf{Q}\mathbf{P}(t)
$$

- $p_{ij}'(t)$: derivada de la probabilidad de transición.
- $q_{ik}$: entrada del generador desde el estado inicial $i$.
- $k$: estado al que se llega tras el primer salto.
- $p_{kj}(t)$: probabilidad de ir de $k$ a $j$ en un tiempo $t$.
- $\mathbf{P}(t)$, $\mathbf{Q}$: matriz de transición y generador.
:::

:::formula[Solución]
$$
\mathbf{P}(t) = e^{t\mathbf{Q}} = \sum_{n=0}^{\infty}\frac{t^n\mathbf{Q}^n}{n!}, \qquad \mathbf{P}(0) = \mathbf{I}
$$

- $\mathbf{P}(t)$: matriz de transición en un tiempo $t$.
- $e^{t\mathbf{Q}}$: exponencial de matriz.
- $\mathbf{Q}^n$: potencia $n$ del generador; $n!$: factorial.
- $\mathbf{I}$: matriz identidad.
:::

:::formula[Cadena de dos estados]
$$
p_{00}(t) = \frac{\mu}{\lambda + \mu} + \frac{\lambda}{\lambda + \mu}\, e^{-(\lambda + \mu)t}
$$

- $p_{00}(t)$: probabilidad de estar en 0 en el instante $t$ partiendo de 0.
- $\lambda$: tasa de 0 a 1.
- $\mu$: tasa de 1 a 0.
- $t$: tiempo.
:::

:::formula[Evolución de la distribución]
$$
\boldsymbol{\alpha}(t) = \boldsymbol{\alpha}(0)\, e^{t\mathbf{Q}}, \qquad \boldsymbol{\alpha}'(t) = \boldsymbol{\alpha}(t)\mathbf{Q}
$$

- $\boldsymbol{\alpha}(t)$: vector renglón con la distribución del estado en $t$.
- $\boldsymbol{\alpha}(0)$: distribución inicial.
- $\boldsymbol{\alpha}'(t)$: su derivada.
- $\mathbf{Q}$: generador.
:::

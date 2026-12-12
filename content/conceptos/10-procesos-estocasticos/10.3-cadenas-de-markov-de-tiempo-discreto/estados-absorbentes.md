---
id: estados-absorbentes
titulo: Estados absorbentes
titulo_en: Absorbing states
alias:
  - cadena absorbente
  - forma canónica
  - estado trampa
modulo: 10
submodulo: '10.3'
orden: 11
nivel: intermedio
prerrequisitos:
  - estados-recurrentes-y-transitorios
etiquetas:
  - cadenas de Markov
  - absorción
  - forma canónica
  - estados transitorios
resumen: >
  Un estado es absorbente si pᵢᵢ = 1: al llegar, la cadena ya no sale. Una cadena es absorbente si
  desde cada estado se puede llegar a uno absorbente; entonces la absorción ocurre con probabilidad 1.
formula: 'p_{ii} = 1; \qquad \mathbf{P} = \begin{pmatrix} \mathbf{Q} & \mathbf{R} \\ \mathbf{0} & \mathbf{I} \end{pmatrix}'
visualizacion:
  componente: MarkovAnalysis
  parametros:
    modo: absorcion
    vista: masa
    estados:
      - Al corriente
      - Atraso 30
      - Atraso 60
      - Pagado
      - Castigado
    matriz:
      - [0.85, 0.1, 0, 0.05, 0]
      - [0.5, 0.2, 0.3, 0, 0]
      - [0.2, 0.1, 0.4, 0, 0.3]
      - [0, 0, 0, 1, 0]
      - [0, 0, 0, 0, 1]
    inicial: 0
referencias:
  - clave: ross-procesos
  - clave: karlin-taylor
publicado: true
---

## Intuición

Un banco sigue mes a mes el estado de sus créditos: al corriente, con 30 días de atraso o con 60 días de atraso. Un crédito puede ponerse al día o atrasarse más, pero hay dos situaciones de las que no se regresa: el crédito se liquida por completo o el banco lo castiga como incobrable. Esos dos estados son absorbentes.

Un estado absorbente es una trampa: la única flecha que sale de él es un lazo con probabilidad 1. Si todos los demás estados pueden, por algún camino, llegar a una trampa, la cadena termina atrapada con certeza; la única incógnita es en cuál trampa y cuándo.

Para responder esas preguntas conviene ordenar los estados poniendo primero los transitorios y al final los absorbentes. La matriz de transición queda partida en bloques: uno con los movimientos entre estados transitorios, otro con los saltos hacia las trampas, un bloque de ceros (de una trampa no se sale) y la identidad. Esa forma canónica es la base de todos los cálculos de absorción.

## Definición

:::definicion[Estado absorbente y cadena absorbente]
El estado $i$ es **absorbente** si $p_{ii} = 1$. Una cadena es **absorbente** si tiene al menos un estado absorbente y desde todo estado se puede llegar a alguno.
:::

Ordenando los $t$ estados transitorios antes de los $a$ absorbentes, la matriz toma la **forma canónica**
$$
\mathbf{P} = \begin{pmatrix} \mathbf{Q} & \mathbf{R} \\ \mathbf{0} & \mathbf{I} \end{pmatrix},
$$
donde $\mathbf{Q}$ es de $t \times t$ y $\mathbf{R}$ de $t \times a$. Entonces
$$
\mathbf{P}^n = \begin{pmatrix} \mathbf{Q}^n & (\mathbf{I} + \mathbf{Q} + \cdots + \mathbf{Q}^{n-1})\mathbf{R} \\ \mathbf{0} & \mathbf{I} \end{pmatrix}, \qquad \mathbf{Q}^n \to \mathbf{0}.
$$

:::nota[Qué significa cada símbolo]
- $p_{ii}$: probabilidad de quedarse en $i$.
- $t$: número de estados transitorios; $a$: número de absorbentes.
- $\mathbf{P}$: matriz de transición en forma canónica.
- $\mathbf{Q}$: transiciones entre estados transitorios.
- $\mathbf{R}$: transiciones de transitorios a absorbentes.
- $\mathbf{0}$: bloque de ceros; $\mathbf{I}$: identidad de $a \times a$.
- $\mathbf{P}^n$, $\mathbf{Q}^n$: potencias $n$.
:::

## Cómo usar la visualización

El diagrama marca los estados absorbentes con doble anillo. La masa de probabilidad parte del estado inicial y, paso a paso, se va escurriendo hacia las trampas: las barras muestran cuánta probabilidad está todavía en estados transitorios y cuánta se ha acumulado en cada estado absorbente. Al mismo tiempo, cientos de corridas simuladas terminan en una u otra trampa. Las matrices $\mathbf{Q}$ y $\mathbf{R}$ de la forma canónica aparecen debajo.

El selector cambia el estado inicial.

Experimentos sugeridos:

- Observa que la masa en estados transitorios decrece hacia 0: tarde o temprano todos los créditos se liquidan o se castigan.
- Cambia el estado inicial a Atraso 60 y observa que la proporción castigada crece.

## Ejemplo

Con la matriz mensual de la visualización (Al corriente, Atraso 30, Atraso 60, Pagado, Castigado):

1. Pagado y Castigado tienen $p_{ii} = 1$: son absorbentes. Los otros tres son transitorios.
2. Forma canónica: $\mathbf{Q} = \begin{pmatrix} 0.85 & 0.1 & 0 \\ 0.5 & 0.2 & 0.3 \\ 0.2 & 0.1 & 0.4 \end{pmatrix}$, $\mathbf{R} = \begin{pmatrix} 0.05 & 0 \\ 0 & 0 \\ 0 & 0.3 \end{pmatrix}$.
3. Desde Al corriente, la probabilidad de estar ya absorbido tras un mes es $0.05$ (todo en Pagado).
4. Para terminar castigado hay que pasar por Atraso 60, lo que desde Al corriente toma al menos tres meses. Tras dos meses, la masa absorbida está toda en Pagado: $0.05 + 0.85 \cdot 0.05 = 0.0925$.
5. A largo plazo, partiendo de Al corriente, 71.4 % de los créditos se pagan y 28.6 % se castigan, como se calcula con las probabilidades de absorción.

:::figura[El ejemplo del banco: la masa de probabilidad se escurre desde Al corriente hacia Pagado y Castigado.]{componente="MarkovAnalysis"}
```yaml
modo: absorcion
vista: masa
estados:
  - Al corriente
  - Atraso 30
  - Atraso 60
  - Pagado
  - Castigado
matriz:
  - [0.85, 0.1, 0, 0.05, 0]
  - [0.5, 0.2, 0.3, 0, 0]
  - [0.2, 0.1, 0.4, 0, 0.3]
  - [0, 0, 0, 1, 0]
  - [0, 0, 0, 0, 1]
inicial: 0
corridas: 600
```
:::

## Propiedades

- **Absorción segura.** En una cadena absorbente finita, la probabilidad de seguir en estados transitorios tras $n$ pasos tiende a 0 geométricamente.
- **Clases.** Cada estado absorbente es una clase cerrada de un solo estado; los demás estados de una cadena absorbente son transitorios.
- **Forma canónica.** Las potencias de $\mathbf{P}$ conservan la estructura de bloques, con $\mathbf{Q}^n \to \mathbf{0}$.
- **Distribución límite dependiente del inicio.** El límite de $\mathbf{P}^n$ existe, pero sus renglones difieren según el estado inicial.
- **Ejemplos clásicos.** La ruina del jugador, los juegos de mesa con meta, la genética de poblaciones y los modelos de supervivencia son cadenas absorbentes.

:::figura[Propiedad de la distribución límite: partiendo de Atraso 60 la probabilidad de terminar castigado es mayor que partiendo de Al corriente.]{componente="MarkovAnalysis"}
```yaml
modo: absorcion
vista: masa
estados:
  - Al corriente
  - Atraso 30
  - Atraso 60
  - Pagado
  - Castigado
matriz:
  - [0.85, 0.1, 0, 0.05, 0]
  - [0.5, 0.2, 0.3, 0, 0]
  - [0.2, 0.1, 0.4, 0, 0.3]
  - [0, 0, 0, 1, 0]
  - [0, 0, 0, 0, 1]
inicial: 2
corridas: 600
```
:::

## Errores comunes

- **Llamar absorbente a un estado con lazo grande o a una clase cerrada con varios estados.** Absorbente exige $p_{ii} = 1$; una clase cerrada puede no tener ningún estado absorbente.
- **Suponer absorción segura sin revisar caminos.** Si un grupo de estados transitorios no puede llegar a ningún estado absorbente, la cadena no es absorbente.
- **Olvidar reordenar los estados.** La forma canónica requiere poner los transitorios primero; si no, $\mathbf{Q}$ y $\mathbf{R}$ quedan mezclados.

:::figura[Error común: un lazo grande no vuelve absorbente a un estado. En este modelo de maquinaria, Nuevo se queda con probabilidad 0.8 pero no es absorbente; la única trampa es Baja, a la que acaban llegando todas las máquinas.]{componente="MarkovAnalysis"}
```yaml
modo: absorcion
vista: masa
estados:
  - Nuevo
  - Falla
  - Baja
matriz:
  - [0.8, 0.15, 0.05]
  - [0.5, 0.3, 0.2]
  - [0, 0, 1]
inicial: 0
corridas: 400
```
:::

## Conexiones

Son el caso más simple de clase cerrada en [[estados-recurrentes-y-transitorios]]. La [[ruina-del-jugador-como-proceso]] y el [[problema-de-la-ruina-del-jugador]] son cadenas absorbentes con dos trampas. Las potencias en bloques usan las [[ecuaciones-de-chapman-kolmogorov]], y la suma $\mathbf{I} + \mathbf{Q} + \mathbf{Q}^2 + \cdots$ es la versión matricial de la [[serie-geometrica]].

## Formulario

:::formula[Estado absorbente]
$$
p_{ii} = 1
$$

- $i$: estado.
- $p_{ii}$: probabilidad de permanecer en $i$.
:::

:::formula[Forma canónica]
$$
\mathbf{P} = \begin{pmatrix} \mathbf{Q} & \mathbf{R} \\ \mathbf{0} & \mathbf{I} \end{pmatrix}
$$

- $\mathbf{P}$: matriz de transición con los transitorios primero.
- $\mathbf{Q}$: transiciones entre transitorios.
- $\mathbf{R}$: transiciones de transitorios a absorbentes.
- $\mathbf{0}$: ceros; $\mathbf{I}$: identidad.
:::

:::formula[Potencias en forma canónica]
$$
\mathbf{P}^n = \begin{pmatrix} \mathbf{Q}^n & (\mathbf{I} + \mathbf{Q} + \cdots + \mathbf{Q}^{n-1})\mathbf{R} \\ \mathbf{0} & \mathbf{I} \end{pmatrix}
$$

- $\mathbf{Q}^n$: probabilidades de seguir entre transitorios tras $n$ pasos.
- $\mathbf{I} + \mathbf{Q} + \cdots + \mathbf{Q}^{n-1}$: visitas esperadas a transitorios en los primeros $n$ pasos.
- $\mathbf{R}$: saltos a los absorbentes.
- $n$: número de pasos.
:::

:::formula[Absorción segura]
$$
\mathbf{Q}^n \to \mathbf{0} \quad (n \to \infty)
$$

- $\mathbf{Q}^n$: masa que sigue en estados transitorios tras $n$ pasos.
- $n \to \infty$: el número de pasos crece sin límite.
- $\mathbf{0}$: matriz de ceros.
:::

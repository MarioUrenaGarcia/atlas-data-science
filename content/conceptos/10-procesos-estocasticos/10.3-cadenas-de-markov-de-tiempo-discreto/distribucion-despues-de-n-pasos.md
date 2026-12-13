---
id: distribucion-despues-de-n-pasos
titulo: Distribución después de n pasos
titulo_en: Distribution after n steps
alias:
  - distribución marginal de una cadena
  - ley de Xn
  - evolución de la distribución
modulo: 10
submodulo: '10.3'
orden: 5
nivel: intermedio
prerrequisitos:
  - ecuaciones-de-chapman-kolmogorov
etiquetas:
  - cadenas de Markov
  - distribución marginal
  - vectores de probabilidad
  - proyección
resumen: >
  La ley de Xₙ es el vector fila μₙ = μ₀Pⁿ: se obtiene multiplicando la distribución inicial por la
  matriz de transición n veces, y coincide con la proporción de una población que sigue la cadena.
formula: '\boldsymbol{\mu}_n = \boldsymbol{\mu}_{n-1}\mathbf{P} = \boldsymbol{\mu}_0\mathbf{P}^n, \qquad \mu_n(j) = \sum_i \mu_0(i)\,p_{ij}^{(n)}'
visualizacion:
  componente: MarkovAnalysis
  parametros:
    modo: distribucion
    estados:
      - Marca A
      - Marca B
      - Marca C
    matriz:
      - [0.8, 0.1, 0.1]
      - [0.15, 0.75, 0.1]
      - [0.1, 0.2, 0.7]
    inicial: [0.5, 0.3, 0.2]
    pasos: 20
referencias:
  - clave: norris
  - clave: blitzstein-hwang
publicado: true
---

## Intuición

Una empresa de telefonía sabe qué fracción de clientes cambia de marca cada año: de los que tienen la marca A, 80 % se queda, 10 % se va a B y 10 % a C, y así para las otras marcas. Hoy las tres marcas tienen 50 %, 30 % y 20 % del mercado. ¿Cómo estará repartido el mercado dentro de cinco años?

La respuesta se obtiene paso a paso. La participación de A el año próximo es la suma de los clientes que se quedan en A y los que llegan desde B y C. Repetir el cálculo año tras año produce la sucesión de distribuciones del mercado.

Esto tiene dos lecturas equivalentes. Para un cliente individual, el vector da la probabilidad de que tenga cada marca dentro de $n$ años, partiendo de una marca elegida al azar con las proporciones de hoy. Para la población, da las proporciones esperadas del mercado. Con muchos clientes independientes, las proporciones observadas se pegan a ese vector, como se ve en la visualización con cientos de caminantes.

## Definición

:::definicion[Distribución después de n pasos]
Sea $\boldsymbol{\mu}_0$ el vector fila de la distribución inicial, $\mu_0(i) = P(X_0 = i)$. La distribución de $X_n$ es
$$
\boldsymbol{\mu}_n = \boldsymbol{\mu}_0\mathbf{P}^n, \qquad \mu_n(j) = P(X_n = j) = \sum_{i \in S} \mu_0(i)\, p_{ij}^{(n)},
$$
y satisface la recursión $\boldsymbol{\mu}_n = \boldsymbol{\mu}_{n-1}\mathbf{P}$.
:::

:::nota[Qué significa cada símbolo]
- $\boldsymbol{\mu}_n$: vector fila con las probabilidades de cada estado en el instante $n$.
- $\mu_n(j)$: probabilidad de estar en $j$ en el instante $n$.
- $\boldsymbol{\mu}_0$: distribución inicial.
- $\mathbf{P}$: matriz de transición; $\mathbf{P}^n$ su potencia $n$.
- $p_{ij}^{(n)}$: probabilidad de ir de $i$ a $j$ en $n$ pasos.
- $S$: espacio de estados.
:::

## Cómo usar la visualización

El vector $\boldsymbol{\mu}_n$ se multiplica por $\mathbf{P}$ una vez por paso; la fórmula de arriba muestra la multiplicación con los números del paso actual. Al mismo tiempo, cientos de caminantes independientes se mueven por la cadena: las barras naranjas son la proporción de caminantes en cada estado y las azules, el vector calculado. La gráfica de abajo traza la probabilidad de cada estado contra $n$, con la distribución estacionaria punteada.

Experimentos sugeridos:

- Observa que en cada paso las barras de caminantes y las calculadas se parecen, con diferencias de unas cuantas centésimas debidas al azar de 400 caminantes.
- Sigue la gráfica de abajo y observa que las tres curvas se estabilizan en pocos pasos.

## Ejemplo

Con la matriz anual de cambios de marca (A, B, C)
$$
\mathbf{P} = \begin{pmatrix} 0.8 & 0.1 & 0.1 \\ 0.15 & 0.75 & 0.1 \\ 0.1 & 0.2 & 0.7 \end{pmatrix}, \qquad \boldsymbol{\mu}_0 = (0.5,\ 0.3,\ 0.2):
$$

1. Marca A el próximo año: $0.5 \cdot 0.8 + 0.3 \cdot 0.15 + 0.2 \cdot 0.1 = 0.4 + 0.045 + 0.02 = 0.465$.
2. Marca B: $0.5 \cdot 0.1 + 0.3 \cdot 0.75 + 0.2 \cdot 0.2 = 0.315$. Marca C: $0.5 \cdot 0.1 + 0.3 \cdot 0.1 + 0.2 \cdot 0.7 = 0.22$.
3. $\boldsymbol{\mu}_1 = (0.465,\ 0.315,\ 0.22)$, que suma 1.
4. Un año más: $\boldsymbol{\mu}_2 = \boldsymbol{\mu}_1\mathbf{P} = (0.441,\ 0.327,\ 0.232)$.
5. La marca A pierde participación aunque retiene a 80 % de sus clientes, porque recibe pocos de las otras marcas en proporción a su tamaño.

:::figura[El ejemplo del mercado de telefonía: la participación de A baja de 0.5 a 0.465 y luego a 0.441, y los caminantes siguen las mismas proporciones.]{componente="MarkovAnalysis"}
```yaml
modo: distribucion
estados:
  - Marca A
  - Marca B
  - Marca C
matriz:
  - [0.8, 0.1, 0.1]
  - [0.15, 0.75, 0.1]
  - [0.1, 0.2, 0.7]
inicial: [0.5, 0.3, 0.2]
pasos: 10
caminantes: 1000
```
:::

## Propiedades

- **Linealidad.** Si $\boldsymbol{\mu}_0 = a\boldsymbol{\nu} + (1 - a)\boldsymbol{\eta}$, entonces $\boldsymbol{\mu}_n = a\,\boldsymbol{\nu}\mathbf{P}^n + (1 - a)\,\boldsymbol{\eta}\mathbf{P}^n$.
- **Estado inicial fijo.** Si $X_0 = i$ con certeza, $\boldsymbol{\mu}_n$ es el renglón $i$ de $\mathbf{P}^n$.
- **Conservación.** Cada $\boldsymbol{\mu}_n$ tiene entradas no negativas que suman 1.
- **Valor esperado de una función.** $\mathbb{E}[f(X_n)] = \boldsymbol{\mu}_n\mathbf{f}$, donde $\mathbf{f}$ es el vector columna con los valores $f(i)$.
- **Punto fijo.** Si $\boldsymbol{\mu}_0$ es estacionaria, $\boldsymbol{\mu}_n = \boldsymbol{\mu}_0$ para todo $n$.

:::figura[Propiedad del estado inicial fijo: en una línea de ensamblaje con estados Ajuste, Producción y Paro, partiendo de Ajuste con certeza la distribución recorre el renglón Ajuste de cada potencia de P.]{componente="MarkovAnalysis"}
```yaml
modo: distribucion
estados:
  - Ajuste
  - Producción
  - Paro
matriz:
  - [0.2, 0.7, 0.1]
  - [0.05, 0.9, 0.05]
  - [0.5, 0, 0.5]
inicial: [1, 0, 0]
pasos: 15
```
:::

:::figura[Propiedad de punto fijo: si el mercado empieza en su distribución estacionaria, 11/28, 10/28 y 7/28, las barras no cambian con los años.]{componente="MarkovAnalysis"}
```yaml
modo: distribucion
estados:
  - Marca A
  - Marca B
  - Marca C
matriz:
  - [0.8, 0.1, 0.1]
  - [0.15, 0.75, 0.1]
  - [0.1, 0.2, 0.7]
inicial: [11, 10, 7]
pasos: 10
```
:::

## Errores comunes

- **Multiplicar por la columna.** $\boldsymbol{\mu}_{n+1}(j)$ usa la columna $j$ de $\mathbf{P}$, es decir, las probabilidades de llegar a $j$ desde cada estado; no el renglón $j$.
- **Confundir la distribución con la trayectoria.** $\boldsymbol{\mu}_n$ describe la probabilidad en el instante $n$; una sola trayectoria está en un único estado.
- **Esperar que la proporción de caminantes sea exacta.** Con $K$ caminantes, la proporción observada fluctúa alrededor de $\mu_n(j)$ con desviación $\sqrt{\mu_n(j)(1 - \mu_n(j))/K}$.

:::figura[Error común: proporciones exactas. Con solo 60 caminantes, las barras observadas se alejan visiblemente del vector calculado.]{componente="MarkovAnalysis"}
```yaml
modo: distribucion
estados:
  - Marca A
  - Marca B
  - Marca C
matriz:
  - [0.8, 0.1, 0.1]
  - [0.15, 0.75, 0.1]
  - [0.1, 0.2, 0.7]
inicial: [0.5, 0.3, 0.2]
pasos: 10
caminantes: 60
```
:::

## Conexiones

Aplica las [[ecuaciones-de-chapman-kolmogorov]] a una distribución inicial, con la [[matriz-de-transicion]] como operador lineal. La [[ley-de-probabilidad-total]] justifica cada paso, y el valor esperado de una función del estado se calcula con la [[esperanza-matematica]] sobre $\boldsymbol{\mu}_n$. La convergencia de la proporción de caminantes es la [[ley-debil-de-los-grandes-numeros]].

## Formulario

:::formula[Distribución en n pasos]
$$
\boldsymbol{\mu}_n = \boldsymbol{\mu}_0\mathbf{P}^n
$$

- $\boldsymbol{\mu}_n$: vector fila de probabilidades en el instante $n$.
- $\boldsymbol{\mu}_0$: distribución inicial.
- $\mathbf{P}^n$: potencia $n$ de la matriz de transición.
:::

:::formula[Recursión]
$$
\mu_n(j) = \sum_{i \in S} \mu_{n-1}(i)\,p_{ij}
$$

- $\mu_n(j)$: probabilidad de estar en $j$ en el instante $n$.
- $\mu_{n-1}(i)$: probabilidad de estar en $i$ un paso antes.
- $p_{ij}$: probabilidad de transición de $i$ a $j$.
- $S$: espacio de estados.
:::

:::formula[Esperanza de una función del estado]
$$
\mathbb{E}[f(X_n)] = \boldsymbol{\mu}_n\mathbf{f} = \sum_{j \in S} \mu_n(j) f(j)
$$

- $f$: función de los estados; $\mathbf{f}$ el vector columna de sus valores.
- $X_n$: estado en el instante $n$.
- $\boldsymbol{\mu}_n$, $\mu_n(j)$: distribución de $X_n$.
:::

:::formula[Fluctuación de la proporción observada]
$$
\sqrt{\frac{\mu_n(j)\,(1 - \mu_n(j))}{K}}
$$

- $K$: número de caminantes independientes.
- $\mu_n(j)$: probabilidad del estado $j$ en el instante $n$.
:::

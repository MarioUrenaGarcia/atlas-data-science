---
id: modelos-graficos-probabilisticos
titulo: Modelos gráficos probabilísticos
titulo_en: Probabilistic graphical models
alias:
  - PGM
  - modelos gráficos
  - factorización de distribuciones
modulo: 13
submodulo: '13.8'
orden: 6
nivel: avanzado
prerrequisitos:
  - regla-de-la-cadena-de-probabilidad
  - independencia-condicional
etiquetas:
  - modelos gráficos
  - independencia condicional
  - factorización
  - inferencia probabilística
resumen: >
  Un modelo gráfico representa una distribución conjunta con un grafo: los nodos son variables y las
  aristas, dependencias directas. La distribución se factoriza en piezas locales con muchos menos parámetros.
formula: 'P(x_1, \dots, x_n) = \prod_{i=1}^{n} P(x_i \mid \mathrm{pa}(x_i))'
visualizacion:
  componente: GraphicalModelViz
  parametros:
    modo: factorizacion
    red: aspersor
referencias:
  - clave: bishop
    capitulo: '8'
  - clave: murphy
publicado: true
---

## Intuición

Para describir por completo la relación entre cuatro variables binarias, como si está nublado, si se encendió el aspersor, si llovió y si el pasto está mojado, una tabla conjunta necesita una probabilidad para cada una de las 16 combinaciones, 15 números libres. Con 30 variables serían más de mil millones. Pero en la práctica cada variable depende directamente de unas pocas: el pasto se moja por el aspersor y por la lluvia, y la nubosidad solo influye en el pasto a través de ellos.

Un modelo gráfico dibuja esas dependencias directas como un grafo y, a cambio, permite escribir la distribución conjunta como un producto de piezas pequeñas, una por variable o por grupo de variables vecinas. Las piezas se especifican y se estiman por separado, y el grafo dice además qué independencias se cumplen, lo que permite organizar los cálculos de inferencia. Hay dos familias: los grafos dirigidos o redes bayesianas, con tablas condicionales, y los no dirigidos o campos de Markov, con potenciales.

## Definición

:::definicion[Modelo gráfico dirigido]
Sea $G$ un grafo dirigido acíclico con un nodo por variable $X_1, \dots, X_n$, y $\mathrm{pa}(X_i)$ el conjunto de padres de $X_i$. Una distribución se factoriza según $G$ si
$$
P(x_1, \dots, x_n) = \prod_{i=1}^{n} P(x_i \mid \mathrm{pa}(x_i)).
$$
:::

:::definicion[Modelo gráfico no dirigido]
Sea $H$ un grafo no dirigido y $\mathcal{C}$ el conjunto de sus cliques. La distribución se factoriza según $H$ si
$$
P(\mathbf{x}) = \frac{1}{Z}\prod_{C \in \mathcal{C}} \psi_C(\mathbf{x}_C), \qquad Z = \sum_{\mathbf{x}}\prod_{C}\psi_C(\mathbf{x}_C),
$$
con potenciales $\psi_C \ge 0$.
:::

:::nota[Qué significa cada símbolo]
- $X_i$: variables aleatorias; $x_i$: sus valores; $n$: número de variables.
- $G$: grafo dirigido acíclico; $\mathrm{pa}(x_i)$: valores de los padres de $X_i$.
- $H$: grafo no dirigido; $\mathcal{C}$: sus cliques, conjuntos de nodos conectados entre sí.
- $\psi_C$: potencial de la clique $C$; $\mathbf{x}_C$: valores de sus variables.
- $Z$: constante de normalización o función de partición.
:::

## Cómo usar la visualización

El grafo es la red del aspersor: la nubosidad influye en el aspersor y en la lluvia, y ambos en el pasto. La reproducción recorre las 16 asignaciones; los nodos que valen 1 se llenan. El primer encabezado multiplica una entrada de cada tabla y el segundo dice cuál es cada factor.

La primera asignación, todo en 0, tiene probabilidad $0.5 \cdot 0.5 \cdot 0.8 \cdot 1 = 0.2$; la de lluvia sin pasto mojado vale 0.005. Las lecturas comparan los 15 parámetros de la tabla completa con los 9 de la red: $1 + 2 + 2 + 4$.

## Ejemplo

En la red de diagnóstico, una gripe con probabilidad 0.1 causa fiebre, tos y una prueba positiva, independientes entre sí dada la gripe.

1. Factorización: $P(g, f, t, p) = P(g)\,P(f \mid g)\,P(t \mid g)\,P(p \mid g)$.
2. Parámetros: $1 + 2 + 2 + 2 = 7$, frente a 15 de la tabla completa.
3. La asignación sin gripe ni síntomas tiene probabilidad $0.9 \cdot 0.95 \cdot 0.9 \cdot 0.95 = 0.731$.
4. Sin gripe, con tos y sin los otros síntomas: $0.9 \cdot 0.95 \cdot 0.1 \cdot 0.95 = 0.0812$.

:::figura[Red de diagnóstico: la tabla completa necesitaría 15 parámetros y la red usa 7; la asignación sin gripe ni síntomas tiene probabilidad 0.7310 y la que solo tiene tos, 0.0812.]{componente="GraphicalModelViz"}
```yaml
modo: factorizacion
red: diagnostico
```
:::

## Propiedades

- **Ahorro de parámetros:** con $n$ variables binarias y a lo más $d$ padres por nodo, la red usa a lo más $n\,2^d$ parámetros en lugar de $2^n - 1$.
- **Independencias:** en un grafo dirigido cada variable es independiente de sus no descendientes dados sus padres; la [[d-separacion]] da todas las independencias que el grafo garantiza.
- **Inferencia:** las preguntas del tipo $P(X \mid \text{evidencia})$ se responden sumando la conjunta; el grafo permite hacerlo con [[eliminacion-de-variables]] o [[propagacion-de-creencias]].

:::figura[Red del aspersor al observar que llovió: la probabilidad de nublado sube de 0.500 a 0.800, la del aspersor baja de 0.300 a 0.180 y la del pasto mojado sube de 0.647 a 0.916; la evidencia viaja hacia las causas y hacia los efectos.]{componente="GraphicalModelViz"}
```yaml
modo: red
red: aspersor
evidencias:
  - lluvia: 1
```
:::

- **Dirigidos y no dirigidos:** algunos conjuntos de independencias solo se representan con un tipo de grafo; por ejemplo, la independencia que rompe un colisionador al observarse solo cabe en un grafo dirigido.

## Errores comunes

- **Leer las flechas como causalidad.** Una red bayesiana codifica independencias condicionales; una misma distribución admite varios grafos con flechas en sentidos distintos. La lectura causal exige supuestos adicionales.
- **Pensar que la ausencia de arista implica independencia marginal.** Nublado y pasto no están unidos, pero son dependientes a través del aspersor y la lluvia.
- **Olvidar la normalización en los grafos no dirigidos.** Los potenciales no son probabilidades; la constante $Z$ suma sobre todas las asignaciones y suele ser lo más caro de calcular.

## Conexiones

Generaliza la [[regla-de-la-cadena-de-probabilidad]] usando [[independencia-condicional]] para simplificar cada factor. Sus dos familias son las [[redes-bayesianas]] y los [[campos-aleatorios-de-markov-como-modelos-graficos]]; los [[campos-aleatorios-condicionales]] modelan una distribución condicional, y la inferencia se hace con [[eliminacion-de-variables]] y [[propagacion-de-creencias]].

## Formulario

:::formula[Factorización dirigida]
$$
P(x_1, \dots, x_n) = \prod_{i=1}^{n} P(x_i \mid \mathrm{pa}(x_i))
$$

- $x_i$: valor de la variable $i$; $\mathrm{pa}(x_i)$: valores de sus padres en el grafo.
:::

:::formula[Factorización no dirigida]
$$
P(\mathbf{x}) = \frac{1}{Z}\prod_{C}\psi_C(\mathbf{x}_C), \qquad Z = \sum_{\mathbf{x}}\prod_{C}\psi_C(\mathbf{x}_C)
$$

- $C$: cliques del grafo; $\psi_C$: potenciales no negativos; $Z$: función de partición.
:::

:::formula[Número de parámetros]
$$
\sum_{i=1}^{n} 2^{|\mathrm{pa}(X_i)|} \quad \text{contra} \quad 2^{n} - 1
$$

- $|\mathrm{pa}(X_i)|$: número de padres de la variable binaria $X_i$; $n$: número de variables.
:::

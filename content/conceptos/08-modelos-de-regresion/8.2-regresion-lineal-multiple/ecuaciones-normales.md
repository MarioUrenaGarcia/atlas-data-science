---
id: ecuaciones-normales
titulo: Ecuaciones normales
titulo_en: Normal equations
alias:
  - sistema normal
  - XᵀXβ = Xᵀy
modulo: 8
submodulo: '8.2'
orden: 2
nivel: intermedio
prerrequisitos:
  - regresion-lineal-multiple-en-forma-matricial
  - gradiente
relaciones:
  - tipo: relacionado
    id: interpretacion-geometrica-como-proyeccion
etiquetas:
  - mínimos cuadrados
  - sistema lineal
  - gradiente
  - optimización
  - regresión múltiple
resumen: >
  Sistema lineal XᵀXβ = Xᵀy que cumplen los coeficientes de mínimos cuadrados. Sale de igualar a cero el
  gradiente de la suma de cuadrados y dice que los residuos son ortogonales a cada columna de X.
formula: '\mathbf{X}^\top\mathbf{X}\,\hat{\boldsymbol{\beta}} = \mathbf{X}^\top\mathbf{y} \iff \mathbf{X}^\top(\mathbf{y} - \mathbf{X}\hat{\boldsymbol{\beta}}) = \mathbf{0}'
visualizacion:
  componente: RegressionPlayground
  parametros:
    modo: superficie
    puntos: [[1, 30], [2, 38], [3, 45], [4, 51]]
    valores:
      ordenada: -11
      pendiente: 17
    casos:
      - nombre: 'Lejos del mínimo'
        descripcion: 'Desde b₀ = -11 y b₁ = 17 la suma de cuadrados es 862; el descenso llega cerca del mínimo, 1, en 150 pasos.'
        valores: {ordenada: -11, pendiente: 17}
      - nombre: 'Desde el origen'
        descripcion: 'Desde b₀ = 0 y b₁ = 0 la suma es 6970 y el camino cruza todo el tazón.'
        valores: {ordenada: 0, pendiente: 0}
      - nombre: 'Banderazo exagerado'
        descripcion: 'Desde b₀ = 40 y b₁ = 0 el camino baja primero la ordenada y luego sube la pendiente.'
        valores: {ordenada: 40, pendiente: 0}
referencias:
  - clave: hastie-esl
    capitulo: '3.2'
  - clave: strang
publicado: true
---

## Intuición

La suma de cuadrados de los residuos depende de los coeficientes. Si se dibuja como función de la ordenada y la pendiente, tiene forma de tazón: es una función cuadrática y, si los datos no son degenerados, tiene un único punto más bajo. En ese fondo el tazón está plano: moverse un poco en cualquier dirección no baja la suma. Matemáticamente, ahí las derivadas parciales valen cero.

Las **ecuaciones normales** son exactamente esas condiciones. Como la suma de cuadrados es cuadrática, sus derivadas son lineales en los coeficientes, y pedir que valgan cero da un sistema lineal con tantas ecuaciones como coeficientes. Resolverlo da la solución de mínimos cuadrados sin buscar a tientas.

Cada ecuación tiene además una lectura directa: la derivada respecto al coeficiente $j$ es, salvo un factor, la suma de los residuos multiplicados por la variable $j$. Que valga cero significa que los residuos no conservan ninguna relación lineal con esa variable: todo lo que la variable podía explicar ya está en el ajuste. De ahí el nombre: los residuos son normales, perpendiculares, a las columnas.

## Definición

:::definicion[Ecuaciones normales]
Para la suma de cuadrados $S(\boldsymbol{\beta}) = \lVert \mathbf{y} - \mathbf{X}\boldsymbol{\beta} \rVert^2$, el gradiente es $\nabla S(\boldsymbol{\beta}) = -2\mathbf{X}^\top(\mathbf{y} - \mathbf{X}\boldsymbol{\beta})$. Igualarlo a cero da las ecuaciones normales
$$
\mathbf{X}^\top\mathbf{X}\,\hat{\boldsymbol{\beta}} = \mathbf{X}^\top\mathbf{y},
$$
equivalentes a $\mathbf{X}^\top\mathbf{e} = \mathbf{0}$ con $\mathbf{e} = \mathbf{y} - \mathbf{X}\hat{\boldsymbol{\beta}}$. Si $\mathbf{X}$ tiene rango completo, $\mathbf{X}^\top\mathbf{X}$ es definida positiva, la solución es única y es el mínimo global.
:::

donde $\mathbf{y}$ es el vector de respuestas, $\mathbf{X}$ la matriz de diseño, $\boldsymbol{\beta}$ el vector de coeficientes, $\lVert\cdot\rVert$ la norma euclidiana, $\nabla$ el gradiente, $\mathbf{X}^\top$ la transpuesta y $\mathbf{e}$ el vector de residuos.

En la regresión simple son dos ecuaciones: $\sum e_i = 0$ y $\sum x_i e_i = 0$.

## Cómo usar la visualización

La superficie es la suma de cuadrados de los residuos para cada par de coeficientes, con la ordenada en un eje horizontal y la pendiente en el otro; sus curvas de nivel se proyectan en el piso. El punto marca los coeficientes de partida, elegidos con los controles. La reproducción baja por el tazón con pasos de descenso por gradiente y deja su camino dibujado. El panel muestra las dos derivadas parciales, que se acercan a cero, y la solución exacta de las ecuaciones normales.

Reproduce desde distintos puntos de partida. Observa cómo se encogen las derivadas. Gira la escena para ver el valle desde arriba.

## Ejemplo

Una tarifa de taxi según los kilómetros recorridos: $(1, 30), (2, 38), (3, 45), (4, 51)$, en pesos.

1. $\mathbf{X}^\top\mathbf{X} = \begin{pmatrix} n & \sum x_i \\ \sum x_i & \sum x_i^2 \end{pmatrix} = \begin{pmatrix} 4 & 10 \\ 10 & 30 \end{pmatrix}$.
2. $\mathbf{X}^\top\mathbf{y} = (\sum y_i,\ \sum x_i y_i) = (164,\ 445)$.
3. Sistema: $4b_0 + 10b_1 = 164$ y $10b_0 + 30b_1 = 445$. De la primera, $b_0 = 41 - 2.5b_1$; sustituyendo, $410 + 5b_1 = 445$, así que $b_1 = 7$ y $b_0 = 23.5$.
4. Tarifa: un banderazo de 23.5 pesos más 7 pesos por kilómetro. Residuos $-0.5, 0.5, 0.5, -0.5$.
5. Comprobación: $\sum e_i = 0$ y $\sum x_i e_i = -0.5 + 1 + 1.5 - 2 = 0$; la suma de cuadrados mínima es 1.

:::figura[Taxi del ejemplo desde el origen: el descenso parte de una suma de 6970 y en 150 pasos llega a 1.15, cerca de los 23.5 y 7 que dan las ecuaciones normales de una vez.]{componente="RegressionPlayground"}
```yaml
modo: superficie
puntos: [[1, 30], [2, 38], [3, 45], [4, 51]]
valores:
  ordenada: 0
  pendiente: 0
```
:::

## Propiedades

- **Lineales:** aunque provienen de una optimización, son un sistema lineal de $p$ ecuaciones.
- **Ortogonalidad:** $\mathbf{X}^\top\mathbf{e} = \mathbf{0}$; con ordenada al origen, los residuos suman cero.
- **Única solución:** si las columnas de $\mathbf{X}$ son linealmente independientes; si no, hay infinitas soluciones con la misma suma mínima.
- **Condicionamiento:** si las columnas casi dependen unas de otras, el tazón se alarga en un valle y el sistema es inestable.

:::figura[Valle alargado: con distancias de 9 a 11 km, muy parecidas entre sí, el tazón se vuelve un valle angosto; tras 150 pasos el descenso sigue con suma 2356, lejos del mínimo 0.5.]{componente="RegressionPlayground"}
```yaml
modo: superficie
puntos: [[9, 30], [10, 32], [10, 33], [11, 35]]
```
:::
- **Solución numérica:** en la práctica se resuelven con la descomposición QR de $\mathbf{X}$, que evita formar $\mathbf{X}^\top\mathbf{X}$.

## Errores comunes

- **Pensar que hace falta un algoritmo iterativo.** El descenso por gradiente llega al mínimo poco a poco; las ecuaciones normales dan la solución exacta de una vez.

:::figura[Un banderazo exagerado: desde 40 pesos y pendiente 0, el descenso necesita los 150 pasos para llegar a una suma de 1.005; resolver el sistema da 23.5 y 7 directamente.]{componente="RegressionPlayground"}
```yaml
modo: superficie
puntos: [[1, 30], [2, 38], [3, 45], [4, 51]]
valores:
  ordenada: 40
  pendiente: 0
```
:::
- **Confundir $\mathbf{X}^\top\mathbf{X}\boldsymbol\beta = \mathbf{X}^\top\mathbf{y}$ con $\mathbf{X}\boldsymbol\beta = \mathbf{y}$.** El segundo sistema casi nunca tiene solución; el primero siempre la tiene.
- **Creer que los residuos deben ser cero.** Lo que vale cero son sus productos con las columnas de $\mathbf{X}$, no los residuos mismos.
- **Formar e invertir $\mathbf{X}^\top\mathbf{X}$ con datos mal escalados.** Se pierden cifras significativas; centrar y escalar las variables ayuda.

## Conexiones

Son la condición de [[gradiente]] nulo de la suma de cuadrados en la [[regresion-lineal-multiple-en-forma-matricial]] y la forma algebraica de la [[interpretacion-geometrica-como-proyeccion]].

## Formulario

:::formula[Ecuaciones normales]
$$
\mathbf{X}^\top\mathbf{X}\,\hat{\boldsymbol{\beta}} = \mathbf{X}^\top\mathbf{y}
$$

- $\mathbf{X}$: matriz de diseño; $\mathbf{y}$: respuestas; $\hat{\boldsymbol{\beta}}$: coeficientes de mínimos cuadrados; $\mathbf{X}^\top$: transpuesta.
:::

:::formula[Gradiente de la suma de cuadrados]
$$
\nabla S(\boldsymbol{\beta}) = -2\,\mathbf{X}^\top(\mathbf{y} - \mathbf{X}\boldsymbol{\beta})
$$

- $S$: suma de cuadrados de los residuos; $\nabla$: vector de derivadas parciales.
:::

:::formula[Ortogonalidad de los residuos]
$$
\mathbf{X}^\top\mathbf{e} = \mathbf{0}, \qquad \mathbf{e} = \mathbf{y} - \mathbf{X}\hat{\boldsymbol{\beta}}
$$

- $\mathbf{e}$: vector de residuos; $\mathbf{0}$: vector de ceros de dimensión $p$.
:::

:::formula[Caso de la regresión simple]
$$
\begin{pmatrix} n & \sum x_i \\ \sum x_i & \sum x_i^2 \end{pmatrix}\begin{pmatrix} b_0 \\ b_1 \end{pmatrix} = \begin{pmatrix} \sum y_i \\ \sum x_i y_i \end{pmatrix}
$$

- $n$: número de observaciones; $b_0$, $b_1$: ordenada y pendiente.
:::

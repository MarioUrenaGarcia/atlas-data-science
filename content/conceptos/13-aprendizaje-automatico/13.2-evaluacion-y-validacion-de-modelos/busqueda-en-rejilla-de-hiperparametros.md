---
id: busqueda-en-rejilla-de-hiperparametros
titulo: Búsqueda en rejilla de hiperparámetros
titulo_en: Grid search
alias:
  - grid search
  - búsqueda exhaustiva de hiperparámetros
modulo: 13
submodulo: '13.2'
orden: 34
nivel: basico
prerrequisitos:
  - curvas-de-validacion
relaciones:
  - tipo: contrasta
    id: busqueda-aleatoria-de-hiperparametros
etiquetas:
  - hiperparámetros
  - rejilla
  - validación cruzada
  - presupuesto de evaluaciones
  - selección de modelos
resumen: >
  Evalúa todas las combinaciones de una lista de valores para cada hiperparámetro y elige la de menor error
  de validación. Es simple y reproducible, pero su costo crece de forma exponencial con el número de hiperparámetros.
formula: '\hat{\boldsymbol{\lambda}} = \arg\min_{\boldsymbol{\lambda} \in V_1 \times \cdots \times V_p} \text{CV}(\boldsymbol{\lambda}), \qquad \text{evaluaciones} = \prod_{j=1}^{p} |V_j|'
visualizacion:
  componente: HyperparameterSearch
  parametros:
    modo: rejilla
    valores:
      lado: 3
    casos:
      - nombre: 'Rejilla de 3 por 3'
        descripcion: 'Nueve evaluaciones que solo prueban 0.17, 0.5 y 0.83 del hiperparámetro importante: el valle angosto cerca de 0.63 queda entre dos líneas y el mejor error es cercano a 0.74.'
        valores: {lado: 3}
      - nombre: 'Rejilla de 4 por 4'
        descripcion: 'Con 16 evaluaciones, una línea cae en 0.625, justo en el valle: el mejor error baja a cerca de 0.20, por suerte de dónde quedaron las líneas.'
        valores: {lado: 4}
      - nombre: 'Rejilla de 5 por 5'
        descripcion: 'Con 25 evaluaciones las líneas quedan en 0.5 y 0.7, a los lados del valle, y el mejor error es cercano a 0.50: más presupuesto no garantiza un mejor resultado.'
        valores: {lado: 5}
referencias:
  - clave: james-isl
  - clave: goodfellow
publicado: true
---

## Intuición

Un modelo tiene dos hiperparámetros, por ejemplo la tasa de aprendizaje y la fuerza de una penalización. La búsqueda en rejilla elige algunos valores para cada uno, digamos tres, y prueba todas las combinaciones: nueve modelos, cada uno evaluado con validación cruzada. Se queda con la combinación de menor error. Es la estrategia más directa y se puede repetir exactamente.

Tiene dos limitaciones. La primera es el costo: con tres valores por hiperparámetro y cinco hiperparámetros ya son $3^5 = 243$ modelos, y con diez valores, cien mil. La segunda es menos evidente: aunque se evalúen nueve combinaciones, solo se prueban tres valores distintos de cada hiperparámetro. Si uno de ellos importa mucho y su buen rango es angosto, puede caer entre dos líneas de la rejilla, y ninguna de las nueve evaluaciones lo encuentra.

Por eso la rejilla funciona bien con uno o dos hiperparámetros y rangos conocidos, y se complementa con búsquedas más eficientes cuando hay muchos.

## Definición

:::definicion[Búsqueda en rejilla]
Para cada hiperparámetro $j = 1, \dots, p$ se fija una lista finita de valores $V_j$. La búsqueda evalúa $\text{CV}(\boldsymbol{\lambda})$ en todas las combinaciones $\boldsymbol{\lambda} \in V_1 \times \cdots \times V_p$ y elige
$$
\hat{\boldsymbol{\lambda}} = \arg\min_{\boldsymbol{\lambda} \in V_1 \times \cdots \times V_p} \text{CV}(\boldsymbol{\lambda}),
$$
con un costo de $\prod_{j=1}^{p} |V_j|$ evaluaciones.
:::

:::nota[Qué representa cada elemento]
- $\boldsymbol{\lambda}$ = una combinación de valores de los hiperparámetros.
- $V_j$ = los valores que se prueban del hiperparámetro $j$.
- $\text{CV}(\boldsymbol{\lambda})$ = el error de validación del modelo con esa combinación.
:::

:::nota[Qué hace cada parámetro]
- **$g$, valores por eje:** con dos hiperparámetros, el presupuesto es $g^2$; si $g$ aumenta, se prueban más valores del importante, pero que alguno caiga en el valle depende de dónde quedan las líneas.
:::

:::nota[Qué significa cada símbolo]
- $p$: número de hiperparámetros; $V_j$: valores del hiperparámetro $j$; $|V_j|$: cuántos son.
- $\boldsymbol{\lambda}$: combinación; $\hat{\boldsymbol{\lambda}}$: la elegida; $\text{CV}$: error de validación cruzada.
:::

## Cómo usar la visualización

El fondo representa el error de validación de un modelo según dos hiperparámetros: más oscuro es menor. El eje horizontal es un hiperparámetro importante, con un valle angosto cerca de 0.63, y el vertical uno que casi no importa. Los puntos son las combinaciones probadas, el naranja la mejor, y las marcas bajo la gráfica, los valores distintos del hiperparámetro importante que se probaron. La reproducción evalúa las combinaciones de una en una; el selector permite comparar con la búsqueda aleatoria con el mismo presupuesto.

Con $g = 3$, observa que las nueve evaluaciones solo prueban tres valores en el eje horizontal. Cambia a $g = 4$ y luego a $g = 5$ y compara el mejor error. Cambia el método a búsqueda aleatoria con el mismo presupuesto.

## Ejemplo

El error de validación es $0.2 + 0.6\big(1 - e^{-(a - 0.63)^2/(2 \cdot 0.06^2)}\big) + 0.05(b - 0.5)^2$, con mínimo 0.2 en $a = 0.63$, $b = 0.5$.

1. Rejilla de 3 por 3 con valores $0.167$, $0.5$ y $0.833$ en cada eje: el mejor $a$ disponible es $0.5$, a $0.13$ del valle.
2. En $a = 0.5$, $b = 0.5$: $e^{-0.13^2/0.0072} \approx e^{-2.35} \approx 0.095$, así que el error es $0.2 + 0.6 \cdot 0.905 \approx 0.74$.
3. Rejilla de 4 por 4, valores $0.125$, $0.375$, $0.625$ y $0.875$: el valor $0.625$ está casi en el valle y el mejor error es cercano a $0.203$.
4. Rejilla de 5 por 5, valores $0.1$ a $0.9$ cada $0.2$: los más cercanos son $0.5$ y $0.7$, y el mejor error es cercano a $0.496$, peor que con 16 evaluaciones.
5. El resultado depende de si una línea de la rejilla cae en el valle, no solo del número de evaluaciones.

:::figura[Rejilla de 5 por 5: con 25 evaluaciones las líneas quedan a los lados del valle y el mejor error es peor que con la rejilla de 4 por 4.]{componente="HyperparameterSearch"}
```yaml
modo: rejilla
valores:
  lado: 5
```
:::

## Propiedades

- **Costo exponencial:** con $p$ hiperparámetros y $g$ valores cada uno, son $g^{p}$ evaluaciones.
- **Pocos valores distintos:** cada hiperparámetro solo toma $g$ valores, aunque haya $g^{p}$ evaluaciones.
- **Reproducible y paralelizable:** las evaluaciones son independientes y se pueden repartir.
- **Escala de los valores:** para hiperparámetros como tasas de aprendizaje o penalizaciones conviene una rejilla en escala logarítmica.
- **Refinamiento:** se suele hacer una rejilla gruesa y después otra más fina alrededor del mejor punto.

:::figura[Rejilla de 4 por 4: una línea cae en 0.625, dentro del valle, y el mejor error se acerca al mínimo posible.]{componente="HyperparameterSearch"}
```yaml
modo: rejilla
valores:
  lado: 4
```
:::

## Errores comunes

- **Pensar que más puntos siempre ayudan.** Con una rejilla, pasar de 16 a 25 evaluaciones puede empeorar el resultado si las líneas dejan de caer en el valle.
- **Usar escala lineal para parámetros que varían en órdenes de magnitud.** Probar 0.1, 0.2 y 0.3 para una tasa que debería estar entre 0.0001 y 0.1 desperdicia la búsqueda.
- **Reportar el error del mejor punto como error esperado.** Es optimista; hace falta una prueba aparte o validación anidada.
- **Buscar en rejilla con muchos hiperparámetros.** El costo se vuelve prohibitivo; la búsqueda aleatoria o bayesiana escalan mejor.

:::figura[Búsqueda aleatoria con 9 evaluaciones: con el mismo presupuesto que la rejilla de 3 por 3, los puntos prueban nueve valores distintos del hiperparámetro importante.]{componente="HyperparameterSearch"}
```yaml
modo: aleatoria
valores:
  lado: 3
```
:::

## Conexiones

Generaliza a varios hiperparámetros la elección del mínimo de las [[curvas-de-validacion]]. Se contrasta con la [[busqueda-aleatoria-de-hiperparametros]], que usa mejor el presupuesto cuando pocos hiperparámetros importan, y con la [[optimizacion-bayesiana-de-hiperparametros]]. Su error reportado necesita la [[validacion-cruzada-anidada]] para ser honesto. Elegir el mínimo es un [[problema-de-optimizacion]] resuelto por enumeración.

## Formulario

:::formula[Elección en rejilla]
$$
\hat{\boldsymbol{\lambda}} = \arg\min_{\boldsymbol{\lambda} \in V_1 \times \cdots \times V_p} \text{CV}(\boldsymbol{\lambda})
$$

- $V_j$: valores probados del hiperparámetro $j$; $\text{CV}$: error de validación cruzada.
:::

:::formula[Costo]
$$
\text{evaluaciones} = \prod_{j=1}^{p} |V_j| = g^{p} \text{ si } |V_j| = g
$$

- $p$: número de hiperparámetros; $g$: valores por hiperparámetro.
:::

:::formula[Error de validación del ejemplo]
$$
\text{err}(a, b) = 0.2 + 0.6\Big(1 - e^{-(a - 0.63)^2/(2 \cdot 0.06^2)}\Big) + 0.05(b - 0.5)^2
$$

- $a$: hiperparámetro importante; $b$: hiperparámetro casi irrelevante; mínimo 0.2 en $(0.63, 0.5)$.
:::

---
id: busqueda-aproximada-de-vecinos-lsh-hnsw
titulo: Búsqueda aproximada de vecinos (LSH, HNSW)
titulo_en: Approximate nearest neighbor search (LSH, HNSW)
alias:
  - hashing sensible a la localidad
  - LSH
  - HNSW
  - grafos de mundo pequeño navegables
modulo: 13
submodulo: '13.4'
orden: 5
nivel: avanzado
prerrequisitos:
  - arboles-kd-y-ball-trees
  - maldicion-de-la-dimensionalidad
etiquetas:
  - búsqueda de vecinos
  - hashing
  - grafos
  - eficiencia
resumen: >
  Métodos que sacrifican exactitud por velocidad al buscar vecinos en grandes volúmenes de datos de alta
  dimensión: LSH agrupa puntos cercanos en cubetas con funciones hash aleatorias y HNSW navega un grafo jerárquico.
formula: 'P\big[h(\mathbf{x}) = h(\mathbf{z})\big] = \Big(1 - \frac{\theta(\mathbf{x}, \mathbf{z})}{\pi}\Big)^{b}, \qquad P[\text{coincidir en alguna de } L \text{ tablas}] = 1 - \big(1 - (1 - \theta/\pi)^b\big)^L'
visualizacion:
  componente: InstanceLab
  parametros:
    modo: lsh
    bits: 6
    tablas: 10
    puntos: 300
referencias:
  - clave: murphy
publicado: true
---

## Intuición

Un buscador de imágenes guarda millones de vectores de cientos de dimensiones y debe devolver las imágenes más parecidas a una consulta en milisegundos. Comparar con todas es demasiado lento, y los árboles KD no ayudan en tantas dimensiones. La salida es aceptar respuestas casi exactas: encontrar, con alta probabilidad, un vecino muy cercano aunque no siempre el más cercano.

El hashing sensible a la localidad (LSH) logra esto con funciones hash que, a diferencia de las usuales, hacen que los puntos cercanos choquen. Con rectas al azar que pasan por el centro de los datos, cada punto recibe un bit por recta según el lado en que queda; puntos cercanos casi siempre quedan del mismo lado de todas y comparten código. Al consultar, solo se comparan los puntos de la misma cubeta. Como dos puntos cercanos a veces quedan separados por una recta, se usan varias tablas independientes y se juntan sus candidatos.

HNSW sigue otra idea: construye un grafo donde cada punto se conecta con sus vecinos, en varias capas cada vez más ralas, como una red de carreteras con autopistas arriba y calles abajo. La búsqueda avanza de manera voraz por las autopistas y baja de capa al acercarse.

## Definición

:::definicion[LSH con hiperplanos aleatorios]
Con vectores aleatorios $\mathbf{a}_1, \dots, \mathbf{a}_b$ y un centro $\mathbf{c}$, la función hash es
$$
h(\mathbf{x}) = \big(\mathbf{1}\{\mathbf{a}_1^\top(\mathbf{x} - \mathbf{c}) \ge 0\}, \dots, \mathbf{1}\{\mathbf{a}_b^\top(\mathbf{x} - \mathbf{c}) \ge 0\}\big).
$$
Se construyen $L$ tablas independientes; los candidatos de una consulta $\mathbf{q}$ son los puntos que comparten código con ella en al menos una tabla, y la respuesta es el candidato más cercano.
:::

Para dos puntos con ángulo $\theta$ entre $\mathbf{x} - \mathbf{c}$ y $\mathbf{z} - \mathbf{c}$, cada bit coincide con probabilidad $1 - \theta/\pi$, de modo que comparten código en una tabla con probabilidad $(1 - \theta/\pi)^b$.

:::nota[Qué significa cada símbolo]
- $h(\mathbf{x})$: código de $b$ bits del punto $\mathbf{x}$.
- $\mathbf{a}_i$: dirección aleatoria de la recta o hiperplano $i$; $\mathbf{c}$: centro.
- $b$: bits por tabla; $L$: número de tablas.
- $\theta(\mathbf{x}, \mathbf{z})$: ángulo entre los dos puntos vistos desde el centro.
- $\mathbf{q}$: punto de consulta.
:::

## Cómo usar la visualización

A la izquierda, los puntos que comparten cubeta con la consulta en alguna tabla se iluminan; las rectas son las de la última tabla agregada y el anillo rojo marca el vecino exacto. Cada paso agrega una tabla y el conjunto de candidatos crece. A la derecha, la fracción de consultas de prueba que encuentran el vecino exacto y la fracción de puntos revisados, contra el número de tablas.

Se controlan los bits por tabla, el número de tablas y el número de puntos.

Experimentos sugeridos:

- Observa que con una tabla de 4 bits la consulta revisa pocos puntos y a veces no encuentra el vecino exacto.
- Agrega tablas y verifica que la recuperación sube mientras la fracción revisada crece despacio.
- Sube los bits a 8 y observa que las cubetas se vuelven pequeñas: hacen falta más tablas para la misma recuperación.

## Ejemplo

Dos puntos forman un ángulo de $30°$ desde el centro, $\theta/\pi = 1/6$.

1. Probabilidad de que coincida un bit: $1 - 1/6 = 0.833$.
2. Con $b = 4$ bits: comparten cubeta en una tabla con probabilidad $0.833^4 = 0.482$.
3. Con $L = 8$ tablas: comparten cubeta en alguna con probabilidad $1 - (1 - 0.482)^8 = 0.995$.
4. Dos puntos a $90°$: un bit coincide con probabilidad $0.5$, una tabla $0.0625$ y alguna de 8 tablas $1 - 0.9375^8 = 0.40$.
5. Más bits separan mejor los puntos lejanos y más tablas recuperan los cercanos; los dos se ajustan juntos.

:::figura[El ejemplo con tablas de 4 bits: al agregar tablas, la consulta comparte cubeta con más puntos y la fracción de consultas que encuentran su vecino exacto se acerca a uno.]{componente="InstanceLab"}
```yaml
modo: lsh
bits: 4
tablas: 8
puntos: 300
```
:::

## Propiedades

- **Compromiso entre exactitud y costo.** Más tablas aumentan la recuperación y el número de candidatos.
- **Independencia de la dimensión.** El costo de LSH depende poco de $d$, a diferencia de los árboles KD.
- **Garantías probabilísticas.** Para un factor $c > 1$, LSH encuentra con alta probabilidad un punto a distancia menor que $c$ veces la del vecino exacto.
- **HNSW.** En la práctica alcanza recuperaciones muy altas con búsquedas logarítmicas, a cambio de más memoria y una construcción más costosa.

:::figura[Propiedad del número de bits: con 7 bits por tabla cada tabla es más selectiva, y con 16 tablas se recupera el vecino exacto revisando menos de la mitad de los puntos.]{componente="InstanceLab"}
```yaml
modo: lsh
bits: 7
tablas: 16
puntos: 400
```
:::

## Errores comunes

- **Esperar el vecino exacto siempre.** Son métodos aproximados; se mide su recuperación.
- **Usar una sola tabla con muchos bits.** Las cubetas quedan tan pequeñas que los vecinos verdaderos casi nunca coinciden con la consulta.
- **Aplicarlos a conjuntos pequeños.** Con pocos miles de puntos, la fuerza bruta es suficiente y exacta.

:::figura[Error común: pocas tablas con muchos bits. Con 8 bits y 3 tablas, la consulta revisa menos de una quinta parte de los puntos y algunas consultas de prueba no encuentran su vecino exacto.]{componente="InstanceLab"}
```yaml
modo: lsh
bits: 8
tablas: 3
puntos: 300
```
:::

## Conexiones

Responden a la [[maldicion-de-la-dimensionalidad]], donde los [[arboles-kd-y-ball-trees]] pierden eficacia, y aceleran [[k-vecinos-mas-cercanos-knn]] en grandes volúmenes. El ángulo que mide el LSH de hiperplanos se relaciona con el [[producto-punto]] y la similitud coseno.

## Formulario

:::formula[Código LSH]
$$
h(\mathbf{x}) = \big(\mathbf{1}\{\mathbf{a}_i^\top(\mathbf{x} - \mathbf{c}) \ge 0\}\big)_{i=1}^{b}
$$

- $\mathbf{a}_i$: direcciones aleatorias; $\mathbf{c}$: centro; $b$: bits.
:::

:::formula[Probabilidad de colisión en una tabla]
$$
P[h(\mathbf{x}) = h(\mathbf{z})] = \Big(1 - \frac{\theta}{\pi}\Big)^b
$$

- $\theta$: ángulo entre los puntos visto desde el centro.
:::

:::formula[Probabilidad de colisión en alguna tabla]
$$
1 - \Big(1 - \big(1 - \tfrac{\theta}{\pi}\big)^b\Big)^L
$$

- $L$: número de tablas independientes.
:::

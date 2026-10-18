---
id: aprendizaje-no-supervisado
titulo: Aprendizaje no supervisado
titulo_en: Unsupervised learning
alias:
  - aprendizaje sin etiquetas
  - aprendizaje descriptivo
modulo: 13
submodulo: '13.1'
orden: 3
nivel: basico
prerrequisitos:
  - que-es-aprender-a-partir-de-datos
relaciones:
  - tipo: contrasta
    id: aprendizaje-supervisado
etiquetas:
  - sin etiquetas
  - estructura
  - agrupamiento
  - k-means
  - densidad
resumen: >
  Aprendizaje a partir de datos sin etiquetas: el algoritmo busca por sí mismo estructura en las
  entradas, como grupos, direcciones de mayor variación o la forma de su distribución.
formula: '\mathcal{D} = \{\mathbf{x}_i\}_{i=1}^{n}, \qquad J = \sum_{i=1}^{n} \lVert \mathbf{x}_i - \boldsymbol{\mu}_{c_i} \rVert^2'
visualizacion:
  componente: LearningParadigms
  parametros:
    modo: no-supervisado
    valores:
      k: 3
      n: 150
      dispersion: 1
    casos:
      - nombre: 'Segmentos de clientes'
        descripcion: 'Tres grupos de clientes bien separados por gasto y frecuencia de compra: k-means con k = 3 suele encontrarlos en pocas iteraciones, aunque con centros iniciales desafortunados puede quedarse en un óptimo local.'
        valores: {k: 3, n: 150, dispersion: 0.8}
      - nombre: 'Pedir demasiados grupos'
        descripcion: 'Con k = 5 el algoritmo parte algún grupo natural en dos: siempre entrega k grupos, existan o no.'
        valores: {k: 5, n: 150, dispersion: 0.8}
      - nombre: 'Grupos traslapados'
        descripcion: 'Con dispersión 2 los grupos se enciman y los que encuentra k-means ya no coinciden con los que generaron los datos.'
        valores: {k: 3, n: 150, dispersion: 2}
referencias:
  - clave: hastie-esl
  - clave: bishop
  - clave: murphy
publicado: true
---

## Intuición

Una cadena de tiendas tiene el historial de compras de miles de clientes, pero nadie los ha clasificado. No hay una etiqueta que diga "cliente frecuente" o "cliente ocasional". Aun así, al graficar el gasto contra la frecuencia de compra aparecen nubes de puntos separadas. El aprendizaje no supervisado busca ese tipo de estructura sin que nadie diga cuál es la respuesta correcta.

Sin etiquetas no hay error que medir contra una respuesta conocida, así que el objetivo cambia: describir los datos de forma útil. Puede ser agruparlos, como en este caso, resumirlos en pocas direcciones, estimar su densidad o detectar casos raros. Un algoritmo clásico de agrupamiento es k-means: coloca $k$ centros, asigna cada cliente al centro más cercano, mueve cada centro al promedio de sus clientes y repite hasta que nada cambia.

El precio de no tener etiquetas es que el resultado depende de decisiones del analista, como el número de grupos o la medida de distancia, y no hay un criterio único para decir si un agrupamiento es el correcto.

## Definición

:::definicion[Aprendizaje no supervisado]
Se tiene una muestra $\mathcal{D} = \{\mathbf{x}_1, \dots, \mathbf{x}_n\}$ de vectores $\mathbf{x}_i \in \mathbb{R}^{d}$ independientes con distribución $P$ desconocida, sin variable de salida. El aprendizaje no supervisado busca describir $P$ o su estructura: grupos de puntos parecidos, una representación en menos dimensiones, una estimación de la densidad o los puntos atípicos.
:::

:::definicion[Objetivo de k-means]
Dados $k$ centros $\boldsymbol{\mu}_1, \dots, \boldsymbol{\mu}_k$ y una asignación $c_i \in \{1, \dots, k\}$ de cada punto, k-means busca minimizar la suma de distancias al cuadrado
$$
J = \sum_{i=1}^{n} \lVert \mathbf{x}_i - \boldsymbol{\mu}_{c_i} \rVert^2
$$
alternando dos pasos: asignar cada punto al centro más cercano y mover cada centro a la media de sus puntos.
:::

:::nota[Qué representa cada elemento]
- $\mathbf{x}_i$ = un cliente descrito por su gasto y su frecuencia de compra, sin etiqueta.
- $c_i$ = el grupo que el algoritmo le asigna.
- $\boldsymbol{\mu}_j$ = el cliente promedio del grupo $j$.
:::

:::nota[Qué hace cada parámetro]
- **$k$, número de grupos:** cuántos centros se colocan. Si aumenta, el menor $J$ posible baja, aunque los grupos nuevos no correspondan a nada real; el algoritmo puede quedarse en un óptimo local con un $J$ algo mayor.
- **Dispersión de los grupos:** qué tan compactos son. Si aumenta, los grupos se traslapan y el agrupamiento encontrado se aleja del que generó los datos.
- **Centros iniciales:** el punto de partida; distintos inicios pueden llevar a soluciones distintas.
:::

:::nota[Qué significa cada símbolo]
- $\mathcal{D}$: muestra sin etiquetas; $n$: tamaño; $d$: dimensión.
- $k$: número de grupos; $c_i$: grupo del punto $i$; $\boldsymbol{\mu}_j$: centro del grupo $j$.
- $J$: suma de distancias al cuadrado de cada punto a su centro; $\lVert \cdot \rVert$: norma euclidiana.
:::

## Cómo usar la visualización

Los puntos llegan sin etiqueta, en gris, y los rombos son los centros iniciales, tomados al azar entre los puntos. Cada paso de la reproducción alterna asignar los puntos al centro más cercano, que les da color, y mover los centros a la media de su grupo. La fórmula de arriba muestra el paso actual y el valor de $J$. El interruptor revela los grupos que generaron los datos, que el algoritmo nunca vio.

Reproduce paso a paso y observa que $J$ nunca sube. Compara al final los grupos encontrados con los verdaderos. Pide cinco grupos y comprueba que el algoritmo parte un grupo natural en dos.

## Ejemplo

Seis clientes gastaron, en miles de pesos al mes, 2, 3, 4, 10, 11 y 12. Se buscan $k = 2$ grupos con centros iniciales 2 y 5.

1. Asignación: 2 y 3 quedan con el centro 2; 4, 10, 11 y 12 con el centro 5, porque 4 está a distancia 1 de 5 y a 2 de 2.
2. Actualización: el primer centro pasa a $(2 + 3)/2 = 2.5$ y el segundo a $(4 + 10 + 11 + 12)/4 = 9.25$.
3. Nueva asignación: 4 está a 1.5 de 2.5 y a 5.25 de 9.25, así que cambia al primer grupo.
4. Actualización: los centros pasan a $(2 + 3 + 4)/3 = 3$ y $(10 + 11 + 12)/3 = 11$.
5. Una asignación más no cambia nada: el algoritmo terminó. $J = (1 + 0 + 1) + (1 + 0 + 1) = 4$. Los dos grupos son clientes de gasto bajo y de gasto alto.

:::figura[Segmentos de clientes: tres grupos compactos; tras unas pocas alternancias de asignar y mover, los colores se acercan a los grupos que generaron los datos, salvo que el inicio sea desafortunado.]{componente="LearningParadigms"}
```yaml
modo: no-supervisado
valores:
  k: 3
  n: 120
  dispersion: 0.7
```
:::

## Propiedades

- **J nunca sube:** cada paso de k-means mantiene o reduce la suma de distancias al cuadrado, así que el algoritmo termina en un número finito de pasos.
- **Óptimo local:** el resultado depende de los centros iniciales; se suele correr varias veces y quedarse con el menor $J$.
- **Más grupos, menor J:** el menor $J$ posible baja al aumentar $k$, hasta valer cero con $k = n$ si los puntos son distintos; por eso $J$ no sirve por sí solo para elegir $k$.
- **Sin respuesta única:** distintos algoritmos y distancias producen agrupamientos distintos e igualmente defendibles.
- **Tareas:** además de agrupar, el aprendizaje no supervisado reduce dimensión, estima densidades y detecta anomalías.

:::figura[Más grupos que los reales: con k = 5 el algoritmo entrega cinco grupos y parte uno de los grupos naturales en tres; J es menor, pero el agrupamiento no es mejor.]{componente="LearningParadigms"}
```yaml
modo: no-supervisado
valores:
  k: 5
  n: 150
  dispersion: 0.8
```
:::

## Errores comunes

- **Tomar los grupos como hechos.** k-means siempre entrega $k$ grupos, aunque los datos no tengan grupos.
- **Elegir k con el menor J.** El menor $J$ alcanzable baja siempre al aumentar $k$, hasta valer cero con un grupo por punto; se necesitan otros criterios, como el codo o la silueta.
- **Olvidar la escala.** Si el gasto está en pesos y la frecuencia en visitas, el gasto domina la distancia y decide solo los grupos.
- **Validar contra una etiqueta que no existe.** Sin etiquetas, el agrupamiento se juzga por su utilidad y su estabilidad, no por una exactitud.

:::figura[Grupos traslapados: con dispersión 2 los grupos encontrados ya no coinciden con los que generaron los datos; activa el interruptor para comparar.]{componente="LearningParadigms"}
```yaml
modo: no-supervisado
valores:
  k: 3
  n: 150
  dispersion: 2
```
:::

## Conexiones

Se contrasta con el [[aprendizaje-supervisado]], que sí tiene etiquetas, y ambos son formas de [[que-es-aprender-a-partir-de-datos|aprender a partir de datos]]. Combinar unos pocos ejemplos etiquetados con muchos sin etiqueta es el [[aprendizaje-semisupervisado]]. La media de cada grupo es la [[media-aritmetica]] de sus puntos, y la forma de la nube recuerda a la [[distribucion-normal-multivariada]] de cada grupo.

## Formulario

:::formula[Muestra sin etiquetas]
$$
\mathcal{D} = \{\mathbf{x}_i\}_{i=1}^{n}, \qquad \mathbf{x}_i \in \mathbb{R}^{d}
$$

- $\mathbf{x}_i$: vector de características del punto $i$; $n$: número de puntos; $d$: dimensión.
:::

:::formula[Objetivo de k-means]
$$
J = \sum_{i=1}^{n} \lVert \mathbf{x}_i - \boldsymbol{\mu}_{c_i} \rVert^2
$$

- $J$: suma de distancias al cuadrado; $c_i$: grupo asignado al punto $i$; $\boldsymbol{\mu}_{c_i}$: centro de ese grupo.
:::

:::formula[Paso de asignación]
$$
c_i = \arg\min_{j \in \{1, \dots, k\}} \lVert \mathbf{x}_i - \boldsymbol{\mu}_j \rVert^2
$$

- $k$: número de grupos; $\boldsymbol{\mu}_j$: centro del grupo $j$; $\arg\min$: el índice $j$ más cercano.
:::

:::formula[Paso de actualización]
$$
\boldsymbol{\mu}_j = \frac{1}{|C_j|} \sum_{i \in C_j} \mathbf{x}_i
$$

- $C_j$: conjunto de puntos asignados al grupo $j$; $|C_j|$: cuántos son.
:::

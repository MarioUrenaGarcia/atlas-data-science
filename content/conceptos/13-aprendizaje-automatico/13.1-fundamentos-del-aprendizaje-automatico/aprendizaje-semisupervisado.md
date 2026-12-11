---
id: aprendizaje-semisupervisado
titulo: Aprendizaje semisupervisado
titulo_en: Semi-supervised learning
alias:
  - aprendizaje con pocas etiquetas
  - propagación de etiquetas
modulo: 13
submodulo: '13.1'
orden: 4
nivel: basico
prerrequisitos:
  - aprendizaje-supervisado
  - aprendizaje-no-supervisado
relaciones:
  - tipo: relacionado
    id: aprendizaje-autosupervisado
etiquetas:
  - pocas etiquetas
  - datos sin etiqueta
  - grafo de similitud
  - suavidad
  - propagación
resumen: >
  Aprendizaje que combina unos pocos ejemplos etiquetados con muchos sin etiqueta. Los datos sin
  etiqueta revelan la forma de las clases y permiten extender las etiquetas conocidas a sus vecinos.
formula: 's_i \leftarrow \frac{\sum_{j \ne i} w_{ij}\, s_j}{\sum_{j \ne i} w_{ij}}, \qquad w_{ij} = \exp\!\left(-\frac{\lVert \mathbf{x}_i - \mathbf{x}_j \rVert^2}{2h^2}\right)'
visualizacion:
  componente: LearningParadigms
  parametros:
    modo: semisupervisado
    datos: lunas
    valores:
      etiquetados: 2
      n: 200
      ancho: 0.15
    casos:
      - nombre: 'Radiografías revisadas'
        descripcion: 'Solo dos imágenes por diagnóstico tienen etiqueta de un especialista: la propagación sigue la forma de cada luna y supera al clasificador que usa solo las etiquetadas.'
        valores: {etiquetados: 2, n: 200, ancho: 0.15}
      - nombre: 'Similitud demasiado ancha'
        descripcion: 'Con ancho 0.4 cada punto se parece a puntos de la otra luna y las etiquetas cruzan de una clase a otra.'
        valores: {etiquetados: 2, n: 200, ancho: 0.4}
      - nombre: 'Más etiquetas'
        descripcion: 'Con cinco etiquetas por clase el clasificador supervisado ya funciona bien y la ventaja de usar los datos sin etiqueta se reduce.'
        valores: {etiquetados: 5, n: 200, ancho: 0.15}
referencias:
  - clave: murphy
  - clave: bishop
publicado: true
---

## Intuición

Un hospital tiene diez mil radiografías de tórax, pero un especialista solo alcanzó a diagnosticar unas cuantas. Entrenar un clasificador con esas pocas imágenes desperdicia el resto. Las radiografías sin diagnóstico no dicen qué enfermedad muestran, pero sí cómo se distribuyen: forman nubes con huecos entre ellas. El aprendizaje semisupervisado aprovecha esa información.

La idea central es un supuesto de suavidad: dos casos muy parecidos, o unidos por una cadena de casos parecidos, suelen tener la misma etiqueta. Si se dibuja un grafo que une cada caso con sus vecinos cercanos, las etiquetas conocidas pueden "fluir" por las aristas hacia los casos sin etiqueta, como tinta que se extiende por un papel. La tinta recorre fácilmente las regiones densas y se detiene en los huecos, que es justo donde suelen estar las fronteras entre clases.

Cuando el supuesto es cierto, unos pocos casos etiquetados bastan para clasificar bien todos los demás. Cuando no lo es, por ejemplo si dos clases se tocan en una región densa, la tinta cruza la frontera y el resultado puede ser peor que usar solo las etiquetas.

## Definición

:::definicion[Aprendizaje semisupervisado]
Se tiene una muestra etiquetada $\{(\mathbf{x}_i, y_i)\}_{i=1}^{\ell}$ y una muestra sin etiquetas $\{\mathbf{x}_i\}_{i=\ell+1}^{\ell+u}$ de la misma distribución, con $u$ mucho mayor que $\ell$. El aprendizaje semisupervisado usa ambas para construir un predictor de $y$, apoyándose en un supuesto que relacione la distribución de $\mathbf{x}$ con la de $y$, como el de suavidad o el de agrupamiento.
:::

:::definicion[Propagación de etiquetas]
Sea $s_i \in [0, 1]$ la puntuación del punto $i$ para la clase 1. Los puntos etiquetados fijan $s_i = y_i$ y los demás empiezan en $1/2$. En cada pasada, cada punto sin etiqueta toma el promedio de las puntuaciones de los demás, ponderado por la similitud
$$
s_i \leftarrow \frac{\sum_{j \ne i} w_{ij}\, s_j}{\sum_{j \ne i} w_{ij}}, \qquad w_{ij} = \exp\!\left(-\frac{\lVert \mathbf{x}_i - \mathbf{x}_j \rVert^2}{2h^2}\right).
$$
Al final, el punto se asigna a la clase 1 si $s_i \ge 1/2$.
:::

:::nota[Qué representa cada elemento]
- Puntos etiquetados = las radiografías diagnosticadas por el especialista.
- Puntos sin etiqueta = las radiografías sin diagnóstico, que solo aportan su posición.
- $s_i$ = qué tanto se inclina el método a asignar la radiografía $i$ a la clase 1.
:::

:::nota[Qué hace cada parámetro]
- **$m$, etiquetados por clase:** cuántos casos tienen diagnóstico. Si aumenta, mejora todo método, y la ventaja de usar los datos sin etiqueta se reduce.
- **$h$, ancho de la similitud:** a qué distancia dos puntos se consideran vecinos. Si aumenta, las etiquetas viajan más lejos pero pueden saltar a la otra clase; si es muy pequeño, el grafo se rompe en pedazos.
- **$n$, total de puntos:** si aumenta, las regiones densas quedan mejor dibujadas y la propagación sigue mejor la forma de las clases.
:::

:::nota[Qué significa cada símbolo]
- $\ell$: número de ejemplos etiquetados; $u$: número sin etiqueta; $y_i$: etiqueta 0 o 1.
- $s_i$: puntuación del punto $i$; $w_{ij}$: similitud entre los puntos $i$ y $j$.
- $h$: ancho de la similitud; $\lVert \mathbf{x}_i - \mathbf{x}_j \rVert$: distancia euclidiana; $\exp$: exponencial.
:::

## Cómo usar la visualización

Los cuadros con borde grueso son los puntos etiquetados y los círculos grises, los que no tienen etiqueta. Cada paso de la reproducción hace una pasada de propagación: los puntos se tiñen con la clase hacia la que se inclinan, con más intensidad cuanto más seguros. El fondo muestra la clase que resulta en cada zona. El panel compara la exactitud de la propagación con la de un clasificador de un vecino que solo usa los puntos etiquetados.

Reproduce y observa cómo el color avanza a lo largo de cada luna. Sube el ancho a 0.4 y observa que las etiquetas cruzan de una luna a la otra. Aumenta las etiquetas por clase y compara las dos exactitudes.

## Ejemplo

Cinco artículos de un foro están ordenados de modo que cada uno solo se parece a sus vecinos inmediatos, con similitud 1 entre vecinos y 0 entre los demás. El primero está etiquetado como "tema técnico" ($s = 1$) y el quinto como "tema social" ($s = 0$). Los tres de en medio empiezan en $1/2$.

1. Primera pasada: $s_2 = (1 + 0.5)/2 = 0.75$, $s_3 = (0.5 + 0.5)/2 = 0.5$ y $s_4 = (0.5 + 0)/2 = 0.25$.
2. Segunda pasada: $s_2 = (1 + 0.5)/2 = 0.75$, $s_3 = (0.75 + 0.25)/2 = 0.5$ y $s_4 = (0.5 + 0)/2 = 0.25$: nada cambia, el método convergió.
3. Las puntuaciones bajan de forma lineal de 1 a 0 a lo largo de la cadena.
4. El segundo artículo se asigna al tema técnico y el cuarto al social; el tercero queda exactamente en la frontera, a la misma distancia de ambos.
5. Un clasificador que solo usara los dos artículos etiquetados no podría decidir nada sobre los otros tres sin una noción de cercanía; aquí la cadena de artículos sin etiqueta es la que transmite la información.

:::figura[Propagación a lo largo de las lunas: con dos puntos etiquetados por clase, tras diez pasadas el color ya avanzó por la región densa de cada luna; al reproducir sigue extendiéndose y se detiene en el hueco entre ellas.]{componente="LearningParadigms"}
```yaml
modo: semisupervisado
datos: lunas
valores:
  etiquetados: 2
  n: 240
  ancho: 0.12
  pasadas: 10
```
:::

## Propiedades

- **Supuestos necesarios:** sin una relación entre la distribución de $\mathbf{x}$ y la etiqueta, los datos sin etiqueta no aportan nada sobre $y$.
- **Solución armónica:** la propagación converge a puntuaciones en las que cada punto sin etiqueta es el promedio ponderado de sus vecinos.
- **Frontera en los huecos:** las fronteras resultantes tienden a pasar por regiones de baja densidad.
- **Ventaja decreciente:** al crecer el número de etiquetas, la mejora respecto al aprendizaje supervisado se reduce.
- **Riesgo:** si el supuesto falla, los datos sin etiqueta pueden empeorar al clasificador.

:::figura[Supuesto que falla: dos nubes normales que se traslapan no dejan una región vacía entre ellas; con una etiqueta por clase la propagación no supera al clasificador que usa solo los puntos etiquetados.]{componente="LearningParadigms"}
```yaml
modo: semisupervisado
datos: gaussianas
valores:
  etiquetados: 1
  n: 160
  ancho: 0.5
  pasadas: 60
```
:::

## Errores comunes

- **Creer que más datos sin etiqueta siempre ayudan.** Solo ayudan si su estructura coincide con la de las clases.
- **Elegir un ancho de similitud sin cuidado.** Un ancho grande une clases distintas y uno pequeño deja puntos aislados sin recibir etiqueta.
- **Evaluar con los puntos que se propagaron.** Para medir el desempeño se necesitan etiquetas reales de casos que el método no vio como etiquetados.
- **Confundirlo con el aprendizaje no supervisado.** Aquí sí hay etiquetas, aunque sean pocas, y el objetivo es predecirlas.

:::figura[Ancho excesivo: con ancho 0.4 los puntos de una luna se parecen a los de la otra y las etiquetas cruzan la frontera; la exactitud queda al nivel o por debajo de la del clasificador con solo los etiquetados.]{componente="LearningParadigms"}
```yaml
modo: semisupervisado
datos: lunas
valores:
  etiquetados: 2
  n: 200
  ancho: 0.4
  pasadas: 60
```
:::

## Conexiones

Combina el [[aprendizaje-supervisado]], que aporta las etiquetas, con el [[aprendizaje-no-supervisado]], que aporta la estructura de los datos sin etiqueta. Se relaciona con el [[aprendizaje-autosupervisado]], que también aprovecha datos sin etiquetar, pero inventando tareas a partir de ellos. El supuesto de suavidad es un ejemplo de [[sesgo-inductivo]]: sin él, nada se podría decir de los puntos sin etiqueta.

## Formulario

:::formula[Pasada de propagación]
$$
s_i \leftarrow \frac{\sum_{j \ne i} w_{ij}\, s_j}{\sum_{j \ne i} w_{ij}}
$$

- $s_i$: puntuación de clase 1 del punto sin etiqueta $i$; $s_j$: puntuación de otro punto; $w_{ij}$: similitud entre ellos.
:::

:::formula[Similitud gaussiana]
$$
w_{ij} = \exp\!\left(-\frac{\lVert \mathbf{x}_i - \mathbf{x}_j \rVert^2}{2h^2}\right)
$$

- $\mathbf{x}_i$, $\mathbf{x}_j$: posiciones de los dos puntos; $h$: ancho; $\exp$: función exponencial.
:::

:::formula[Regla de decisión]
$$
\hat y_i = \mathbf{1}\{s_i \ge 1/2\}
$$

- $\hat y_i$: clase asignada al punto $i$; $\mathbf{1}\{\cdot\}$: indicadora.
:::

:::formula[Solución en una cadena]
$$
s_i = \frac{s_{i-1} + s_{i+1}}{2} \;\Rightarrow\; s_i \text{ lineal en } i
$$

- Con similitud 1 solo entre vecinos, cada puntuación es el promedio de las dos contiguas; $s_{i-1}$, $s_{i+1}$: puntuaciones de los vecinos.
:::

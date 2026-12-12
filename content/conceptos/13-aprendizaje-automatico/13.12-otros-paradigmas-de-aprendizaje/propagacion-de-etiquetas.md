---
id: propagacion-de-etiquetas
titulo: Propagación de etiquetas
titulo_en: Label propagation
alias:
  - label propagation
  - difusión de etiquetas
  - aprendizaje semisupervisado basado en grafos
modulo: 13
submodulo: '13.12'
orden: 2
nivel: intermedio
prerrequisitos:
  - distancias
  - matrices-estocasticas
relaciones:
  - tipo: contrasta
    id: autoentrenamiento
  - tipo: relacionado
    id: co-entrenamiento
etiquetas:
  - aprendizaje semisupervisado
  - grafo de similitud
  - funciones armónicas
  - vecinos más cercanos
resumen: >
  Método semisupervisado que construye un grafo de similitud entre todos los ejemplos y reparte las
  etiquetas conocidas a lo largo de sus aristas hasta que cada ejemplo sin etiqueta promedia a sus
  vecinos.
formula: 'f_i = \frac{\sum_j w_{ij}\, f_j}{\sum_j w_{ij}} \quad \text{para cada } i \text{ sin etiqueta}'
visualizacion:
  componente: SemiSupervisedViz
  parametros:
    modo: propagacion
    conjunto: lunas
    etiquetados: 1
    semilla: 4
referencias:
  - clave: murphy
publicado: true
---

## Intuición

En una ciudad se sabe la preferencia de voto de dos vecinos, uno en cada extremo, y del resto solo se sabe quién platica con quién. Una forma razonable de adivinar es suponer que cada persona se parece al promedio de la gente con la que más convive: quien convive sobre todo con conocidos del primer vecino probablemente comparte su preferencia. Si cada persona ajusta su estimación al promedio de sus contactos, una y otra vez, la información de los dos vecinos conocidos fluye por la red hasta llegar a todos.

La **propagación de etiquetas** hace exactamente eso con datos. Une cada ejemplo con sus vecinos más parecidos, da más peso a los más cercanos y deja que las etiquetas conocidas se difundan por el grafo. Como la información viaja por los caminos densos de datos, una clase puede seguir la forma curva de su grupo, algo que un clasificador entrenado solo con las pocas etiquetas no puede ver.

## Definición

:::definicion[Propagación de etiquetas]
Sean $\mathbf{x}_1, \dots, \mathbf{x}_n$ todos los ejemplos, de los cuales los del conjunto $L$ tienen etiqueta $y_i \in \{0, 1\}$ y los demás no. Se construye un grafo de similitud: cada ejemplo se une con sus $k$ vecinos más cercanos, con peso
$$
w_{ij} = \exp\!\left(-\frac{\lVert \mathbf{x}_i - \mathbf{x}_j \rVert^2}{2\sigma^2}\right),
$$
y el grafo se simetriza. A cada ejemplo se le asigna una puntuación $f_i$, la probabilidad estimada de la clase 1: $f_i = y_i$ si $i \in L$ y $f_i^{(0)} = 0.5$ en otro caso. En cada iteración, para cada $i \notin L$,
$$
f_i^{(t+1)} = \frac{\sum_j w_{ij}\, f_j^{(t)}}{\sum_j w_{ij}},
$$
y los ejemplos de $L$ conservan su etiqueta. Al converger se predice la clase 1 si $f_i \ge 0.5$.
:::

El límite es la única función que vale $y_i$ en los ejemplos etiquetados y en cada ejemplo sin etiqueta es el promedio ponderado de sus vecinos, llamada función armónica en el grafo. Si un grupo de ejemplos no está conectado con ningún ejemplo etiquetado, su puntuación no cambia nunca.

:::figura[Un disco rodeado por un anillo, con un solo ejemplo etiquetado de cada clase: la propagación clasifica bien 83.1 % de los puntos sin etiqueta, mientras que asignar a cada punto la clase del ejemplo etiquetado más cercano acierta en 62.7 %.]{componente="SemiSupervisedViz"}
```yaml
modo: propagacion
conjunto: anillos
etiquetados: 1
semilla: 4
```
:::

:::nota[Qué significa cada símbolo]
- $\mathbf{x}_i$: vector de variables del ejemplo $i$; $n$: número total de ejemplos.
- $L$: conjunto de índices de los ejemplos con etiqueta; $y_i$: etiqueta del ejemplo $i$.
- $k$: número de vecinos con los que se une cada ejemplo.
- $w_{ij}$: peso de la arista entre $i$ y $j$, cero si no están unidos.
- $\lVert \mathbf{x}_i - \mathbf{x}_j \rVert$: distancia euclidiana; $\sigma$: ancho del peso gaussiano.
- $\exp(z) = e^z$.
- $f_i^{(t)}$: puntuación del ejemplo $i$ en la iteración $t$; $f_i$ sin superíndice: su valor final.
- $\mathbf{D}$: matriz diagonal con $D_{ii} = \sum_j w_{ij}$; $\mathbf{W}$: matriz de pesos; $\mathbf{P} = \mathbf{D}^{-1}\mathbf{W}$: matriz de transición.
:::

## Cómo usar la visualización

Hay 120 puntos en forma de dos lunas y solo uno por clase tiene etiqueta (círculos grandes). Las líneas grises son las aristas del grafo de 6 vecinos. Cada paso es una iteración: los puntos se colorean con la clase de su puntuación y con más intensidad cuanto más lejos está de 0.5. El encabezado escribe la regla de actualización con el número de iteración y el mayor cambio de puntuación, que decide cuándo parar.

Con la semilla inicial, en 151 iteraciones las dos clases avanzan cada una por su luna y la exactitud sobre los 118 puntos sin etiqueta llega a 100 %, contra 74.6 % del vecino más cercano entre los dos puntos etiquetados. Baja los vecinos a 2: el grafo se rompe en pedazos y solo 22 puntos reciben información. Sube $\sigma$ a 2 y los vecinos a 12: los pesos se parecen entre sí y la convergencia tarda 92 iteraciones.

## Ejemplo

Seis estaciones de monitoreo se ubican a lo largo de un río, a un kilómetro una de otra. La primera reportó agua limpia (clase 0) y la última agua contaminada (clase 1); las otras cuatro no tienen análisis. Cada estación se une con su vecina más cercana, así que el grafo es una cadena con todos los pesos iguales, $w = e^{-1/2} \approx 0.607$, y cada estación interior promedia a sus dos vecinas.

1. Se parte de $f = (0,\ 0.5,\ 0.5,\ 0.5,\ 0.5,\ 1)$.
2. Iteración 1: $f_2 = (0 + 0.5)/2 = 0.25$, $f_3 = f_4 = 0.5$, $f_5 = (0.5 + 1)/2 = 0.75$.
3. Iteración 2: $f = (0,\ 0.25,\ 0.375,\ 0.625,\ 0.75,\ 1)$.
4. Iteración 3: $f = (0,\ 0.1875,\ 0.4375,\ 0.5625,\ 0.8125,\ 1)$.
5. El límite es la función armónica de la cadena, una recta entre los extremos: $f = (0,\ 0.2,\ 0.4,\ 0.6,\ 0.8,\ 1)$.

Las estaciones 2 y 3 quedan como limpias y las 4 y 5 como contaminadas, con la seguridad que indica su distancia a cada extremo.

:::figura[El ejemplo del río: seis estaciones en cadena, la primera limpia y la última contaminada. Las puntuaciones avanzan iteración tras iteración hacia 0.2, 0.4, 0.6 y 0.8.]{componente="SemiSupervisedViz"}
```yaml
modo: propagacion
vecinos: 1
sigma: 1
datos:
  - { x: 0, y: 0, clase: 0, dada: true }
  - { x: 1, y: 0, clase: 0 }
  - { x: 2, y: 0, clase: 0 }
  - { x: 3, y: 0, clase: 1 }
  - { x: 4, y: 0, clase: 1 }
  - { x: 5, y: 0, clase: 1, dada: true }
contexto: Cada punto es una estación; la distancia horizontal es la distancia a lo largo del río, en kilómetros.
```
:::

## Propiedades

- **Forma matricial:** con $\mathbf{P} = \mathbf{D}^{-1}\mathbf{W}$, una matriz estocástica por filas, la iteración es $\mathbf{f} \leftarrow \mathbf{P}\mathbf{f}$ seguida de volver a fijar los ejemplos etiquetados.
- **Paseo aleatorio:** $f_i$ es la probabilidad de que un paseo aleatorio que sale de $i$ y salta según $\mathbf{P}$ llegue a un ejemplo de la clase 1 antes que a uno de la clase 0.
- **Solución cerrada:** si se ordenan primero los etiquetados, el límite es $\mathbf{f}_U = (\mathbf{I} - \mathbf{P}_{UU})^{-1}\mathbf{P}_{UL}\,\mathbf{y}_L$, siempre que todo componente del grafo contenga algún ejemplo etiquetado.
- **Supuesto de grupos:** funciona cuando las clases forman regiones densas separadas por zonas con pocos datos. Si las clases se traslapan, la información cruza la frontera y el método puede ser peor que un clasificador simple.
- **Elección del grafo:** $k$ y $\sigma$ deciden qué ejemplos se comunican y con cuánta fuerza; son los hiperparámetros principales del método.

:::figura[Dos nubes que se traslapan, con un ejemplo etiquetado por clase: la información cruza la zona de traslape y la propagación acierta en 89.0 % de los puntos sin etiqueta, menos que el 93.2 % del vecino más cercano.]{componente="SemiSupervisedViz"}
```yaml
modo: propagacion
conjunto: manchas
etiquetados: 1
semilla: 3
```
:::

## Errores comunes

- **Usar un grafo desconectado.** Los grupos de ejemplos sin camino hacia un ejemplo etiquetado conservan la puntuación 0.5 y no reciben clase.
- **Elegir $\sigma$ sin mirar la escala de los datos.** Con $\sigma$ muy pequeño casi todos los pesos valen cero; con $\sigma$ muy grande todos los vecinos pesan igual y el grafo deja de distinguir lo cercano de lo lejano.
- **Confundirla con el autoentrenamiento.** Aquí no hay un clasificador que se reentrena: todas las puntuaciones se ajustan juntas, y ningún ejemplo recibe una etiqueta definitiva antes de terminar.

:::figura[Con solo 2 vecinos por ejemplo el grafo se parte en pedazos: tras converger, solo 22 de los 118 puntos sin etiqueta recibieron información, y el resto sigue en gris.]{componente="SemiSupervisedViz"}
```yaml
modo: propagacion
conjunto: lunas
etiquetados: 1
vecinos: 2
semilla: 4
```
:::

## Conexiones

La propagación de etiquetas mide la similitud con [[distancias]] y su iteración es la de una [[matrices-estocasticas|matriz estocástica]] con algunos estados fijos, como en un paseo aleatorio con estados absorbentes. A diferencia del [[autoentrenamiento]], no depende de un clasificador: reparte la información por la geometría de todos los datos. El [[co-entrenamiento]] es otra forma de aprovechar ejemplos sin etiqueta, basada en dos vistas de cada ejemplo.

## Formulario

:::formula[Pesos del grafo]
$$
w_{ij} = \exp\!\left(-\frac{\lVert \mathbf{x}_i - \mathbf{x}_j \rVert^2}{2\sigma^2}\right)
$$

- $\mathbf{x}_i$, $\mathbf{x}_j$: dos ejemplos unidos en el grafo de $k$ vecinos; $w_{ij} = 0$ si no lo están.
- $\lVert \cdot \rVert$: distancia euclidiana; $\sigma$: ancho del peso; $\exp(z) = e^z$.
:::

:::formula[Iteración]
$$
f_i^{(t+1)} = \frac{\sum_j w_{ij}\, f_j^{(t)}}{\sum_j w_{ij}}, \qquad i \notin L
$$

- $f_i^{(t)}$: puntuación, o probabilidad estimada de la clase 1, del ejemplo $i$ en la iteración $t$.
- $L$: ejemplos etiquetados, que conservan $f_i = y_i$; los demás empiezan en 0.5.
:::

:::formula[Forma matricial]
$$
\mathbf{P} = \mathbf{D}^{-1}\mathbf{W}, \qquad \mathbf{f}_U = (\mathbf{I} - \mathbf{P}_{UU})^{-1}\mathbf{P}_{UL}\,\mathbf{y}_L
$$

- $\mathbf{W}$: matriz de pesos $w_{ij}$; $\mathbf{D}$: matriz diagonal con las sumas por fila de $\mathbf{W}$.
- $\mathbf{P}$: matriz de transición del paseo aleatorio; $\mathbf{I}$: matriz identidad.
- $U$: índices sin etiqueta; $\mathbf{P}_{UU}$ y $\mathbf{P}_{UL}$: bloques de $\mathbf{P}$ con filas en $U$ y columnas en $U$ o en $L$.
- $\mathbf{y}_L$: etiquetas conocidas; $\mathbf{f}_U$: puntuaciones límite de los ejemplos sin etiqueta.
:::

---
id: autoentrenamiento
titulo: Autoentrenamiento
titulo_en: Self-training
alias:
  - self-training
  - pseudoetiquetado
  - autoaprendizaje
modulo: 13
submodulo: '13.12'
orden: 1
nivel: intermedio
prerrequisitos:
  - probabilidad-condicional
relaciones:
  - tipo: contrasta
    id: propagacion-de-etiquetas
  - tipo: relacionado
    id: co-entrenamiento
  - tipo: relacionado
    id: aprendizaje-activo
etiquetas:
  - aprendizaje semisupervisado
  - pseudoetiquetas
  - umbral de confianza
  - sesgo de confirmación
resumen: >
  Método semisupervisado que entrena un clasificador con las pocas etiquetas disponibles, etiqueta
  los ejemplos no etiquetados en los que confía más y vuelve a entrenar con ellos, ronda tras ronda.
formula: '\hat{y}_i = \arg\max_c \hat{p}(c \mid \mathbf{x}_i) \ \text{ si } \ \max_c \hat{p}(c \mid \mathbf{x}_i) \ge \tau'
visualizacion:
  componente: SemiSupervisedViz
  parametros:
    modo: autoentrenamiento
    conjunto: lunas
    etiquetados: 3
    semilla: 4
referencias:
  - clave: murphy
publicado: true
---

## Intuición

Un inspector nuevo de una fábrica aprende a separar piezas buenas de defectuosas con solo seis ejemplos que le muestra su jefa. Después revisa por su cuenta una caja de piezas sin clasificar: las que se parecen muchísimo a sus ejemplos las aparta con su etiqueta y las agrega a su colección de referencia; las dudosas las deja para después. Con más referencias, las piezas dudosas de antes empiezan a parecerse claramente a alguna de ellas, y el proceso continúa.

Eso es el **autoentrenamiento**: el propio modelo produce etiquetas, llamadas pseudoetiquetas, para los datos sin etiquetar y aprende de ellas. Funciona cuando las predicciones muy seguras casi siempre son correctas y los datos de cada clase forman regiones continuas, porque entonces las etiquetas avanzan por esas regiones. Su riesgo es el mismo que el del inspector que se equivoca con una pieza: el error entra a la colección de referencia y empuja a cometer errores parecidos, un fenómeno llamado sesgo de confirmación.

## Definición

:::definicion[Autoentrenamiento]
Sean $L = \{(\mathbf{x}_i, y_i)\}$ un conjunto pequeño de ejemplos etiquetados y $U = \{\mathbf{x}_j\}$ uno grande sin etiquetas. Se elige un clasificador que estima probabilidades $\hat{p}(c \mid \mathbf{x})$, un umbral de confianza $\tau \in (0.5, 1)$ y un máximo $m$ de ejemplos por ronda. En cada ronda:

1. Se entrena el clasificador con $L$.
2. Para cada $\mathbf{x}_j \in U$ se calcula la confianza $\max_c \hat{p}(c \mid \mathbf{x}_j)$.
3. Entre los ejemplos con confianza al menos $\tau$ se eligen los $m$ más seguros, repartidos por igual entre las clases predichas, y se pasan de $U$ a $L$ con la pseudoetiqueta
$$
\hat{y}_j = \arg\max_c \hat{p}(c \mid \mathbf{x}_j).
$$

El proceso se detiene cuando ningún ejemplo de $U$ alcanza el umbral.
:::

El método no supone nada sobre el clasificador más allá de que entregue probabilidades. Su éxito depende de un supuesto sobre los datos: que los ejemplos cercanos y de alta confianza compartan la clase verdadera. Repartir los ejemplos de cada ronda entre las clases evita que la clase más fácil llene el conjunto de entrenamiento.

:::figura[Dos nubes que se traslapan un poco, con 3 ejemplos etiquetados por clase: en 15 rondas el autoentrenamiento pone 110 pseudoetiquetas, 4 de ellas equivocadas, y la exactitud sobre todos los puntos sube de 90.8 % a 95.0 %.]{componente="SemiSupervisedViz"}
```yaml
modo: autoentrenamiento
conjunto: manchas
etiquetados: 3
semilla: 1
```
:::

:::nota[Qué significa cada símbolo]
- $L$: conjunto de ejemplos con etiqueta conocida, verdadera o asignada por el método.
- $U$: conjunto de ejemplos sin etiqueta.
- $\mathbf{x}_i$: vector de variables de un ejemplo; $y_i$: su etiqueta verdadera.
- $c$: una clase posible; $\hat{p}(c \mid \mathbf{x})$: probabilidad que el clasificador asigna a la clase $c$ para el ejemplo $\mathbf{x}$.
- $\arg\max_c$: la clase que hace máxima la probabilidad.
- $\hat{y}_j$: pseudoetiqueta asignada a $\mathbf{x}_j$.
- $\tau$: umbral de confianza; $m$: número máximo de pseudoetiquetas por ronda.
- $k$: número de vecinos del clasificador de la visualización.
:::

## Cómo usar la visualización

Hay 120 puntos con forma de dos lunas entrelazadas y solo 3 por clase tienen etiqueta (círculos grandes). El clasificador es un $k$ vecinos más cercanos ponderado por la distancia, y el fondo sombrea la clase que predice. Cada ronda agrega hasta 8 pseudoetiquetas (círculos pequeños, resaltados en la última ronda); una cruz marca una pseudoetiqueta que contradice la clase verdadera. El encabezado da la regla con el umbral actual y los valores comparan la exactitud con y sin pseudoetiquetas.

Con la semilla inicial, la primera ronda baja la exactitud de 95.8 % a 88.3 %, porque las primeras pseudoetiquetas se concentran cerca de los puntos dados, pero en 15 rondas se etiquetan los 114 puntos sin un solo error y la exactitud llega a 100 %. Sube el umbral a 0.95: ningún punto lo alcanza y el método no arranca. Prueba otras semillas y observa que el resultado depende mucho de dónde caen los ejemplos iniciales.

## Ejemplo

Un taller registra dos variables de vibración de motores. Los motores sanos quedan en el centro del plano y los desgastados en un anillo alrededor; solo 6 motores, 3 de cada tipo, fueron revisados por un técnico. Se aplica autoentrenamiento con $k = 5$ vecinos, $\tau = 0.9$ y hasta 8 pseudoetiquetas por ronda sobre 120 motores.

1. Solo con los 6 motores revisados, el clasificador acierta en 71.7 % de los 120.
2. Ronda 1: solo 4 motores, todos del centro, superan la confianza 0.9 y reciben la pseudoetiqueta "sano"; la exactitud sube a 76.7 %.
3. Ronda 3: hay 12 pseudoetiquetas, 2 equivocadas, y la exactitud llega a su máximo, 91.7 %.
4. Ronda 18: ya no hay motores por encima del umbral. Quedan 107 pseudoetiquetas, 16 equivocadas, y la exactitud final es 85.0 %.

El método mejoró mucho sobre los 6 ejemplos, pero las últimas rondas, que etiquetaron motores cada vez más cerca de la frontera entre sano y desgastado, deshicieron parte de la ganancia.

:::figura[El ejemplo de los motores: 3 motores revisados de cada tipo, sanos al centro y desgastados en el anillo. La exactitud pasa de 71.7 % a 91.7 % en la ronda 3 y termina en 85.0 % con 16 pseudoetiquetas equivocadas.]{componente="SemiSupervisedViz"}
```yaml
modo: autoentrenamiento
conjunto: anillos
etiquetados: 3
semilla: 1
contexto: Cada punto es un motor; las dos coordenadas son sus mediciones de vibración.
```
:::

## Propiedades

- **Cuándo ayuda:** si las clases forman regiones separadas por zonas de baja densidad, las pseudoetiquetas avanzan dentro de cada región y casi no cruzan la frontera.
- **Sin garantía de mejora:** cada error se usa como si fuera una etiqueta verdadera, así que el resultado puede quedar por debajo del clasificador entrenado solo con $L$.
- **Papel del umbral:** un umbral muy alto puede no dejar pasar ningún ejemplo; uno bajo deja pasar ejemplos cercanos a la frontera, que son los más propensos a error. Su mejor valor depende de los datos y del clasificador.
- **Calibración:** el umbral solo tiene sentido si $\hat{p}$ refleja la probabilidad real de acierto; con un clasificador demasiado seguro de sí mismo entran muchos errores.
- **Pseudoetiquetado en redes:** la misma idea se usa en redes neuronales, donde las pseudoetiquetas se recalculan en cada época.

:::figura[Las mismas dos nubes con otra semilla: el método agrega 109 pseudoetiquetas, 10 de ellas equivocadas, y la exactitud baja de 90.8 % a 89.2 %. El autoentrenamiento no garantiza una mejora.]{componente="SemiSupervisedViz"}
```yaml
modo: autoentrenamiento
conjunto: manchas
etiquetados: 3
semilla: 6
```
:::

## Errores comunes

- **Suponer que las pseudoetiquetas son tan buenas como las verdaderas.** Un error temprano atrae etiquetas equivocadas a su alrededor y se refuerza ronda tras ronda.
- **Evaluar con los datos pseudoetiquetados.** Para saber si el método ayudó hay que medir con datos etiquetados por personas que no participaron en el entrenamiento.
- **Arrancar con muy pocas etiquetas.** Con un solo ejemplo por clase, el primer clasificador suele equivocarse en regiones enteras y el método propaga esos errores.

:::figura[Sesgo de confirmación con un solo ejemplo etiquetado por clase: el método etiqueta los 118 puntos restantes, 43 de ellos mal, y la exactitud baja de 69.2 % a 64.2 %.]{componente="SemiSupervisedViz"}
```yaml
modo: autoentrenamiento
conjunto: lunas
etiquetados: 1
semilla: 7
```
:::

## Conexiones

El autoentrenamiento es la forma más simple de aprendizaje semisupervisado y decide con la [[probabilidad-condicional]] que estima el clasificador. La [[propagacion-de-etiquetas]] reparte la información por un grafo de similitud en lugar de confiar en un clasificador; el [[co-entrenamiento]] usa dos clasificadores que se etiquetan mutuamente para reducir el sesgo de confirmación, y el [[aprendizaje-activo]] hace lo contrario: pide a una persona las etiquetas de los ejemplos en los que el modelo está menos seguro.

## Formulario

:::formula[Pseudoetiqueta]
$$
\hat{y}_j = \arg\max_c \hat{p}(c \mid \mathbf{x}_j)
$$

- $\mathbf{x}_j$: ejemplo sin etiqueta; $c$: una clase posible.
- $\hat{p}(c \mid \mathbf{x}_j)$: probabilidad estimada por el clasificador entrenado con $L$.
- $\arg\max_c$: la clase con mayor probabilidad; $\hat{y}_j$: la pseudoetiqueta resultante.
:::

:::formula[Regla de aceptación]
$$
\max_c \hat{p}(c \mid \mathbf{x}_j) \ge \tau
$$

- $\max_c \hat{p}(c \mid \mathbf{x}_j)$: confianza del clasificador en su predicción.
- $\tau$: umbral de confianza, entre 0.5 y 1 para dos clases.
- De los ejemplos que cumplen la regla se aceptan a lo más $m$ por ronda, repartidos entre las clases.
:::

:::formula[Clasificador de la visualización]
$$
\hat{p}(1 \mid \mathbf{x}) = \frac{\sum_{i \in N_k(\mathbf{x})} w_i\, y_i}{\sum_{i \in N_k(\mathbf{x})} w_i}, \qquad w_i = \frac{1}{n_{y_i}\,\big(\lVert \mathbf{x} - \mathbf{x}_i \rVert + 0.05\big)}
$$

- $N_k(\mathbf{x})$: los $k$ ejemplos de $L$ más cercanos a $\mathbf{x}$; $y_i \in \{0, 1\}$: sus etiquetas.
- $w_i$: peso de cada vecino, mayor cuanto más cerca está; $\lVert \cdot \rVert$: distancia euclidiana.
- $n_{y_i}$: número de ejemplos de $L$ con la clase de $\mathbf{x}_i$, que equilibra el peso de las clases.
:::

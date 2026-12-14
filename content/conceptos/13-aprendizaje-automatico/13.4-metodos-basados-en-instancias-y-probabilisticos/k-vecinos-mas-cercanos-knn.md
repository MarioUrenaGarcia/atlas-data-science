---
id: k-vecinos-mas-cercanos-knn
titulo: K vecinos más cercanos (kNN)
titulo_en: k-nearest neighbors
alias:
  - kNN
  - vecinos más cercanos
  - clasificación por vecindad
modulo: 13
submodulo: '13.4'
orden: 1
nivel: basico
prerrequisitos:
  - distancias
  - clasificacion-vs-regresion
etiquetas:
  - clasificación
  - métodos basados en instancias
  - aprendizaje perezoso
  - no paramétrico
resumen: >
  Clasifica un caso nuevo por mayoría entre las k observaciones de entrenamiento más cercanas. No ajusta
  parámetros: guarda los datos y decide al momento de predecir.
formula: '\hat{y}(\mathbf{x}) = \arg\max_c \sum_{i \in N_k(\mathbf{x})} \mathbf{1}\{y_i = c\}'
visualizacion:
  componente: InstanceLab
  parametros:
    modo: knn
    k: 5
    metrica: euclidiana
    dispersion: 1.2
    puntos: 90
referencias:
  - clave: james-isl
  - clave: hastie-esl
publicado: true
---

## Intuición

Para adivinar el precio de una casa, una agente inmobiliaria busca las casas vendidas más parecidas: misma zona, tamaño y antigüedad similares, y toma lo que predominó entre ellas. El método de k vecinos más cercanos hace exactamente eso con cualquier problema de clasificación: para un caso nuevo, busca los k casos de entrenamiento más cercanos según una distancia y asigna la clase más frecuente entre ellos.

No hay fase de entrenamiento: el modelo es el propio conjunto de datos. Todo el trabajo ocurre al predecir, por eso se le llama aprendizaje perezoso. Tampoco supone una forma para la frontera entre clases; la frontera surge de dónde están los datos y puede ser tan irregular como ellos.

El número k controla la suavidad. Con k = 1, la región de cada clase sigue a cada punto de entrenamiento, incluso a los ruidosos. Con k grande, cada predicción promedia muchos vecinos y la frontera se suaviza, a costa de ignorar detalles reales.

## Definición

:::definicion[Clasificador kNN]
Dado un conjunto de entrenamiento $\{(\mathbf{x}_i, y_i)\}_{i=1}^{n}$, una distancia $d$ y un entero $k \ge 1$, sea $N_k(\mathbf{x})$ el conjunto de índices de los $k$ puntos más cercanos a $\mathbf{x}$. La clase predicha es
$$
\hat{y}(\mathbf{x}) = \arg\max_{c} \sum_{i \in N_k(\mathbf{x})} \mathbf{1}\{y_i = c\},
$$
y la proporción de vecinos de cada clase estima $P(Y = c \mid \mathbf{x})$.
:::

Para regresión, la predicción es el promedio de los $y_i$ de los vecinos. Los empates en la votación se resuelven, por ejemplo, con el vecino más cercano o eligiendo $k$ impar en problemas de dos clases.

:::nota[Qué significa cada símbolo]
- $\mathbf{x}_i$, $y_i$: variables y clase del caso de entrenamiento $i$; $n$: número de casos.
- $\mathbf{x}$: caso nuevo que se clasifica.
- $d$: distancia entre casos, por ejemplo la euclidiana.
- $k$: número de vecinos.
- $N_k(\mathbf{x})$: índices de los $k$ vecinos más cercanos.
- $c$: una clase; $\mathbf{1}\{y_i = c\}$: vale 1 si el vecino $i$ es de la clase $c$.
:::

## Cómo usar la visualización

El círculo negro es el punto de consulta. Cada paso de la animación revela el siguiente vecino más cercano, lo une con una línea del color de su clase y agranda la bola de la métrica hasta alcanzarlo. El panel cuenta los votos por clase. El fondo muestra las regiones de decisión de kNN con el valor completo de k: cada celda tiene el color de la clase que ganaría si la consulta estuviera ahí.

Se controlan k, la métrica de distancia y la dispersión de los grupos.

Experimentos sugeridos:

- Con k = 1, observa que las regiones tienen islas alrededor de puntos aislados.
- Sube k a 15 y observa que las regiones se suavizan y desaparecen las islas.
- Sube la dispersión y observa que los votos del punto de consulta se reparten entre más clases.

## Ejemplo

Un banco clasifica solicitudes de crédito por ingreso y antigüedad laboral, ya escaladas. Las 5 solicitudes más cercanas a una nueva están a distancias 0.3, 0.5, 0.6, 0.8 y 1.1, con resultados pagó, pagó, no pagó, pagó y no pagó.

1. Con $k = 1$: el vecino más cercano pagó; se predice "paga".
2. Con $k = 3$: votos 2 pagó y 1 no pagó; se predice "paga" con proporción $2/3$.
3. Con $k = 5$: votos 3 contra 2; se predice "paga" con proporción $3/5 = 0.6$.
4. Ponderando por $1/d$: pesos $3.33 + 2 + 1.25 = 6.58$ para pagó y $1.67 + 0.91 = 2.58$ para no pagó; proporción $6.58/9.16 = 0.72$.
5. Sin escalar las variables, el ingreso en pesos dominaría la distancia y la antigüedad casi no influiría.

:::figura[El ejemplo de la votación: los cinco vecinos de la consulta se revelan uno a uno y el conteo de votos decide su clase.]{componente="InstanceLab"}
```yaml
modo: knn
k: 5
metrica: euclidiana
dispersion: 1
puntos: 90
```
:::

## Propiedades

- **No paramétrico.** La complejidad del modelo crece con los datos; no hay una forma fija de frontera.
- **Consistencia.** Si $k \to \infty$ y $k/n \to 0$, el error de kNN tiende al error de Bayes.
- **Cota para 1-NN.** Con muchos datos, el error del vecino más cercano es a lo más el doble del error de Bayes.
- **Costo.** Predecir requiere comparar con los $n$ puntos, salvo que se usen estructuras como los árboles KD.
- **Maldición de la dimensionalidad.** En muchas dimensiones todas las distancias se parecen y los vecinos dejan de ser cercanos.

:::figura[Propiedad de flexibilidad: con k = 1, las regiones siguen cada punto de entrenamiento, incluidas islas alrededor de puntos aislados.]{componente="InstanceLab"}
```yaml
modo: knn
k: 1
metrica: euclidiana
dispersion: 1.4
puntos: 90
```
:::

## Errores comunes

- **No escalar las variables.** La variable con mayor rango domina la distancia.
- **Pensar que no hay sobreajuste porque no hay entrenamiento.** Con $k = 1$ el error de entrenamiento es cero y el modelo memoriza el ruido.
- **Usar kNN en muchas dimensiones sin reducirlas.** Con decenas de variables irrelevantes, los vecinos dejan de ser informativos.

:::figura[Error común: confiar en una votación con grupos muy mezclados. Con dispersión 2.5 los vecinos de la consulta pertenecen a varias clases y la decisión es poco firme.]{componente="InstanceLab"}
```yaml
modo: knn
k: 7
metrica: euclidiana
dispersion: 2.5
puntos: 90
```
:::

## Conexiones

Se basa en las [[distancias]] y resuelve problemas de [[clasificacion-vs-regresion|clasificación o regresión]]. El valor de $k$ se elige como en [[eleccion-de-k]] y la distancia como en [[metricas-de-distancia-en-knn]]; para acelerarlo se usan los [[arboles-kd-y-ball-trees]]. Su límite es el [[clasificador-de-bayes-optimo]], y sufre la [[maldicion-de-la-dimensionalidad]].

## Formulario

:::formula[Regla de kNN]
$$
\hat{y}(\mathbf{x}) = \arg\max_c \sum_{i \in N_k(\mathbf{x})} \mathbf{1}\{y_i = c\}
$$

- $N_k(\mathbf{x})$: índices de los $k$ vecinos más cercanos de $\mathbf{x}$.
- $c$: clase; $y_i$: clase del vecino $i$.
:::

:::formula[Estimación de la probabilidad de clase]
$$
\hat{P}(Y = c \mid \mathbf{x}) = \frac{1}{k}\sum_{i \in N_k(\mathbf{x})} \mathbf{1}\{y_i = c\}
$$

- Proporción de vecinos de la clase $c$.
:::

:::formula[kNN para regresión]
$$
\hat{f}(\mathbf{x}) = \frac{1}{k}\sum_{i \in N_k(\mathbf{x})} y_i
$$

- $y_i$: respuesta numérica del vecino $i$.
:::

---
id: regresion-logistica-como-clasificador
titulo: Regresión logística como clasificador
titulo_en: Logistic regression as a classifier
alias:
  - clasificador logístico
  - regresión logística binaria
modulo: 13
submodulo: '13.3'
orden: 3
nivel: basico
prerrequisitos:
  - perceptron
  - funcion-sigmoide-y-funcion-softplus
  - entropia-cruzada
etiquetas:
  - clasificación
  - probabilidad
  - modelos lineales
  - entropía cruzada
resumen: >
  Clasificador que transforma un puntaje lineal en una probabilidad con la función sigmoide y se entrena
  minimizando la entropía cruzada. Clasifica con un umbral sobre la probabilidad.
formula: 'P(Y = 1 \mid \mathbf{x}) = \sigma\big(w_0 + \mathbf{w}^\top \mathbf{x}\big) = \frac{1}{1 + e^{-(w_0 + \mathbf{w}^\top \mathbf{x})}}'
visualizacion:
  componente: LinearClassifierLab
  parametros:
    modo: logistica
    separacion: 2.5
    tasa: 0.5
    puntos: 80
referencias:
  - clave: james-isl
  - clave: hastie-esl
  - clave: bishop
publicado: true
---

## Intuición

Un hospital quiere estimar la probabilidad de que un paciente tenga una enfermedad a partir de dos marcadores sanguíneos. El perceptrón solo diría sí o no, sin matices: un paciente apenas del lado positivo de la frontera recibiría el mismo diagnóstico que uno muy alejado. La regresión logística conserva el puntaje lineal del perceptrón, pero lo pasa por la función sigmoide, que lo convierte en un número entre 0 y 1: cerca de la frontera la probabilidad es cercana a 1/2 y lejos de ella se acerca a 0 o a 1.

Los pesos se eligen para que los casos observados sean lo más probables posible bajo el modelo, lo que equivale a minimizar la entropía cruzada entre las etiquetas y las probabilidades. Para clasificar se compara la probabilidad con un umbral, usualmente 1/2.

La frontera sigue siendo lineal: la probabilidad es constante sobre cada recta paralela a la frontera, así que las curvas de igual probabilidad son rectas paralelas. Lo que agrega el modelo es la graduación de la confianza.

## Definición

:::definicion[Regresión logística]
Para etiquetas $y \in \{0, 1\}$, el modelo es
$$
P(Y = 1 \mid \mathbf{x}) = \sigma(z), \qquad z = w_0 + \mathbf{w}^\top \mathbf{x}, \qquad \sigma(z) = \frac{1}{1 + e^{-z}},
$$
y los pesos minimizan la entropía cruzada media
$$
L(\tilde{\mathbf{w}}) = -\frac{1}{n}\sum_{i=1}^{n} \big(y_i \log p_i + (1 - y_i)\log(1 - p_i)\big), \qquad p_i = \sigma(\tilde{\mathbf{w}}^\top \tilde{\mathbf{x}}_i).
$$
La clase predicha con umbral $t$ es $\hat{y} = \mathbf{1}\{p \ge t\}$.
:::

Minimizar $L$ es lo mismo que maximizar la verosimilitud de un modelo de Bernoulli con probabilidad $p_i$. El cociente de momios crece en un factor $e^{w_j}$ por cada unidad que aumenta $x_j$.

:::nota[Qué significa cada símbolo]
- $\mathbf{x}$: variables; $\mathbf{w}$: pesos; $w_0$: sesgo.
- $z$: puntaje lineal, también llamado logit.
- $\sigma$: función sigmoide.
- $y_i \in \{0, 1\}$: etiqueta del caso $i$; $p_i$: probabilidad predicha.
- $L$: entropía cruzada media; $n$: número de casos.
- $t$: umbral de clasificación.
- $e^{w_j}$: factor multiplicativo de los momios por unidad de $x_j$.
:::

## Cómo usar la visualización

El fondo muestra la clase predicha, con color más intenso donde la probabilidad está más lejos de 1/2. La línea sólida es la frontera, donde la probabilidad vale 1/2, y las discontinuas son los contornos de probabilidad 0.1, 0.25, 0.75 y 0.9, paralelos a la frontera. Cada paso de la animación es una iteración de descenso de gradiente; los puntos con anillo están mal clasificados. A la derecha se traza la entropía cruzada por iteración.

Se controlan la separación, la tasa de aprendizaje y el número de puntos.

Experimentos sugeridos:

- Observa que los contornos se acercan entre sí conforme avanza el entrenamiento: la transición entre clases se vuelve más brusca.
- Sube la separación a 6 y observa que la pérdida baja mucho más y los contornos casi se juntan en la frontera.
- Baja la separación a 1 y observa que los contornos quedan muy separados: el modelo es poco confiado.

## Ejemplo

Un modelo de diagnóstico tiene $w_0 = -6$, $w_1 = 0.8$ (marcador A) y $w_2 = 0.5$ (marcador B).

1. Paciente con $A = 5$ y $B = 2$: $z = -6 + 4 + 1 = -1$; $p = \sigma(-1) = 0.269$.
2. Con umbral 1/2 se clasifica como sano; con umbral 0.2, como enfermo.
3. Paciente con $A = 6$ y $B = 4$: $z = -6 + 4.8 + 2 = 0.8$; $p = 0.690$.
4. Cada unidad de $A$ multiplica los momios por $e^{0.8} = 2.23$.
5. Frontera con umbral 1/2: $0.8 A + 0.5 B = 6$; contorno de probabilidad 0.9: $0.8 A + 0.5 B = 6 + \log 9 = 8.20$.

:::figura[El ejemplo de dos grupos traslapados: tras el entrenamiento, la frontera queda entre los grupos y los contornos de probabilidad son rectas paralelas a ella.]{componente="LinearClassifierLab"}
```yaml
modo: logistica
separacion: 2.5
tasa: 0.5
puntos: 80
```
:::

## Propiedades

- **Probabilidades calibradas.** Con el modelo correcto, las probabilidades predichas coinciden en promedio con las frecuencias observadas.
- **Frontera lineal.** Con umbral $t$, la frontera es $w_0 + \mathbf{w}^\top \mathbf{x} = \log\frac{t}{1 - t}$.
- **Pérdida convexa.** La entropía cruzada es convexa en los pesos: no tiene mínimos locales que no sean globales.
- **Datos separables.** Si las clases son perfectamente separables, los pesos crecen sin límite y la probabilidad tiende a 0 o 1; la regularización lo evita.

:::figura[Propiedad de datos casi separables: con separación 6, la pérdida se acerca a cero y los contornos se juntan alrededor de la frontera.]{componente="LinearClassifierLab"}
```yaml
modo: logistica
separacion: 6
tasa: 0.5
puntos: 80
```
:::

## Errores comunes

- **Llamarla regresión porque predice un número.** Es un clasificador; el número que predice es una probabilidad.
- **Usar siempre el umbral 1/2.** Cuando los errores tienen costos distintos, el umbral debe elegirse según esos costos.
- **Interpretar los pesos como cambios en la probabilidad.** Son cambios en el logaritmo de los momios; el efecto sobre la probabilidad depende del punto.

:::figura[Error común: confiar en probabilidades extremas con clases traslapadas. Con separación 1 el modelo da probabilidades cercanas a 1/2 en casi todo el plano y su exactitud es modesta.]{componente="LinearClassifierLab"}
```yaml
modo: logistica
separacion: 1
tasa: 0.5
puntos: 80
```
:::

## Conexiones

Suaviza el [[perceptron]] con la [[funcion-sigmoide-y-funcion-softplus|función sigmoide]] y se entrena minimizando la [[entropia-cruzada]], que coincide con la [[perdida-logaritmica]] y con la [[maxima-verosimilitud]] de un modelo de Bernoulli. Se optimiza con [[descenso-de-gradiente-para-regresion-logistica]], su frontera se estudia en [[frontera-de-decision-lineal]] y se generaliza a varias clases con la [[funcion-softmax]].

## Formulario

:::formula[Modelo logístico]
$$
P(Y = 1 \mid \mathbf{x}) = \sigma(w_0 + \mathbf{w}^\top \mathbf{x}), \qquad \sigma(z) = \frac{1}{1 + e^{-z}}
$$

- $w_0$, $\mathbf{w}$: sesgo y pesos; $\sigma$: sigmoide; $z$: logit.
:::

:::formula[Entropía cruzada media]
$$
L = -\frac{1}{n}\sum_{i=1}^{n} \big(y_i \log p_i + (1 - y_i)\log(1 - p_i)\big)
$$

- $y_i$: etiqueta; $p_i$: probabilidad predicha; $n$: casos.
:::

:::formula[Frontera con umbral t]
$$
w_0 + \mathbf{w}^\top \mathbf{x} = \log\frac{t}{1 - t}
$$

- $t$: umbral de probabilidad; con $t = 1/2$ el lado derecho es 0.
:::

:::formula[Cociente de momios]
$$
\frac{p(x_j + 1)/(1 - p(x_j + 1))}{p(x_j)/(1 - p(x_j))} = e^{w_j}
$$

- $p(x_j)$: probabilidad con el valor $x_j$ y las demás variables fijas.
:::

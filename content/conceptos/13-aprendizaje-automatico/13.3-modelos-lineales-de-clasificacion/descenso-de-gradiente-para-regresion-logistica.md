---
id: descenso-de-gradiente-para-regresion-logistica
titulo: Descenso de gradiente para regresión logística
titulo_en: Gradient descent for logistic regression
alias:
  - entrenamiento de la regresión logística
  - descenso de gradiente estocástico para clasificación
  - minilotes
modulo: 13
submodulo: '13.3'
orden: 5
nivel: intermedio
prerrequisitos:
  - regresion-logistica-como-clasificador
  - descenso-de-gradiente
etiquetas:
  - optimización
  - clasificación
  - descenso de gradiente
  - minilotes
resumen: >
  Entrena la regresión logística moviendo los pesos en contra del gradiente de la entropía cruzada, cuya forma
  es el promedio de (p - y) por el punto. Con minilotes cada paso usa solo una parte de los datos.
formula: '\nabla L(\tilde{\mathbf{w}}) = \frac{1}{n}\sum_{i=1}^{n} \big(\sigma(\tilde{\mathbf{w}}^\top \tilde{\mathbf{x}}_i) - y_i\big)\, \tilde{\mathbf{x}}_i, \qquad \tilde{\mathbf{w}} \leftarrow \tilde{\mathbf{w}} - \eta\, \nabla L'
visualizacion:
  componente: LinearClassifierLab
  parametros:
    modo: gradiente
    tasa: 0.5
    lote: 8
    separacion: 2
    puntos: 100
referencias:
  - clave: bishop
  - clave: goodfellow
  - clave: murphy
publicado: true
---

## Intuición

La regresión logística no tiene una fórmula cerrada para sus pesos: hay que buscarlos. La entropía cruzada mide qué tan mal predice el modelo, y su gradiente indica en qué dirección crece más rápido. El descenso de gradiente da pasos en la dirección contraria, cuesta abajo.

El gradiente de la regresión logística tiene una forma muy legible. Cada punto contribuye con su error, la probabilidad predicha menos la etiqueta, multiplicado por sus variables. Un punto positivo al que el modelo le da probabilidad baja empuja los pesos hacia sus variables; uno que ya está bien predicho casi no empuja. Es la versión suave de la regla del perceptrón, en la que todos los puntos participan con un peso proporcional a su error.

Con muchos datos, calcular el gradiente completo en cada paso es caro. El descenso por minilotes estima el gradiente con unos cuantos puntos al azar: cada paso es barato y ruidoso, y el camino zigzaguea alrededor del camino del gradiente completo, pero como la pérdida es convexa ambos llegan al mismo mínimo.

## Definición

:::definicion[Descenso de gradiente para la regresión logística]
Con $p_i = \sigma(\tilde{\mathbf{w}}^\top \tilde{\mathbf{x}}_i)$ y la entropía cruzada media $L$, el gradiente es
$$
\nabla L(\tilde{\mathbf{w}}) = \frac{1}{n}\sum_{i=1}^{n} (p_i - y_i)\, \tilde{\mathbf{x}}_i.
$$
El descenso de gradiente con tasa $\eta$ itera $\tilde{\mathbf{w}}_{t+1} = \tilde{\mathbf{w}}_t - \eta\, \nabla L(\tilde{\mathbf{w}}_t)$. Con minilotes $B_t$ de tamaño $b$ elegidos al azar,
$$
\tilde{\mathbf{w}}_{t+1} = \tilde{\mathbf{w}}_t - \eta\, \frac{1}{b}\sum_{i \in B_t} (p_i - y_i)\, \tilde{\mathbf{x}}_i.
$$
:::

La pérdida es convexa porque su matriz hessiana, $\frac{1}{n}\sum_i p_i(1 - p_i)\, \tilde{\mathbf{x}}_i \tilde{\mathbf{x}}_i^\top$, es semidefinida positiva. Con una tasa suficientemente pequeña, el descenso con gradiente completo converge al mínimo.

:::nota[Qué significa cada símbolo]
- $\tilde{\mathbf{w}}$: pesos con el sesgo; $\tilde{\mathbf{w}}_t$: pesos en la iteración $t$.
- $\tilde{\mathbf{x}}_i$: variables aumentadas del caso $i$; $y_i \in \{0, 1\}$: etiqueta.
- $p_i$: probabilidad predicha; $p_i - y_i$: error del caso $i$.
- $\nabla L$: gradiente de la entropía cruzada media.
- $\eta$: tasa de aprendizaje.
- $B_t$: minilote de la iteración $t$; $b$: su tamaño; $n$: número de casos.
:::

## Cómo usar la visualización

El panel izquierdo muestra la pérdida en el plano de los pesos $(w_1, w_2)$, con el sesgo fijo en su valor óptimo: más oscuro es menor pérdida. La línea gruesa es el camino del descenso con gradiente completo y la delgada el de minilotes; el punto marca el mínimo. A la derecha se traza la pérdida de ambos por iteración, con la pérdida mínima en línea discontinua.

Se controlan la tasa de aprendizaje, el tamaño del minilote y la separación entre las clases.

Experimentos sugeridos:

- Con minilotes de 8 puntos, observa que el camino zigzaguea pero termina cerca del mínimo, igual que el de gradiente completo.
- Baja la tasa a 0.05 y observa que los dos caminos avanzan muy despacio.
- Sube el minilote a 100, el total de puntos, y verifica que los dos caminos coinciden.

## Ejemplo

Dos puntos de una variable: $x = 1$ con $y = 1$ y $x = -1$ con $y = 0$. Pesos iniciales $(w_0, w_1) = (0, 0)$ y tasa $\eta = 1$.

1. Probabilidades iniciales: $p_1 = p_2 = \sigma(0) = 0.5$; pérdida $\log 2 = 0.693$.
2. Contribuciones al gradiente: $(0.5 - 1)(1, 1) = (-0.5, -0.5)$ y $(0.5 - 0)(1, -1) = (0.5, -0.5)$.
3. Gradiente: promedio $(0, -0.5)$.
4. Paso: $(w_0, w_1) = (0, 0) - 1 \cdot (0, -0.5) = (0, 0.5)$.
5. Nuevas probabilidades: $p_1 = \sigma(0.5) = 0.622$ y $p_2 = 0.378$; la pérdida baja a $-\log 0.622 = 0.474$.

:::figura[El ejemplo con tasa 0.5 y minilotes de 8 puntos: el camino de minilotes zigzaguea alrededor del de gradiente completo y ambos se acercan al mínimo.]{componente="LinearClassifierLab"}
```yaml
modo: gradiente
tasa: 0.5
lote: 8
separacion: 2
puntos: 100
```
:::

## Propiedades

- **Convexidad.** No hay mínimos locales; cualquier punto inicial lleva al mínimo global con una tasa adecuada.
- **Error como peso.** Los puntos bien clasificados con confianza aportan casi nada al gradiente.
- **Ruido de los minilotes.** El gradiente de un minilote es insesgado, con varianza proporcional a $1/b$; el camino fluctúa y conviene reducir la tasa al final.
- **Datos separables.** Sin regularización la pérdida no tiene mínimo finito y los pesos crecen sin límite.

:::figura[Propiedad de gradiente completo: con minilote igual al número de puntos, los dos caminos coinciden y descienden suavemente.]{componente="LinearClassifierLab"}
```yaml
modo: gradiente
tasa: 0.5
lote: 100
separacion: 2
puntos: 100
```
:::

## Errores comunes

- **Elegir una tasa demasiado grande.** El camino oscila o diverge; demasiado pequeña, avanza con lentitud.
- **Esperar que el descenso por minilotes baje en cada paso.** Su pérdida sube y baja; lo que baja es la tendencia.
- **Olvidar escalar las variables.** Con variables de escalas muy distintas, los contornos de la pérdida son alargados y el descenso zigzaguea.

:::figura[Error común: tasa demasiado pequeña. Con η = 0.05, en 120 iteraciones los caminos apenas recorren parte de la distancia al mínimo.]{componente="LinearClassifierLab"}
```yaml
modo: gradiente
tasa: 0.05
lote: 8
separacion: 2
puntos: 100
```
:::

## Conexiones

Aplica el [[descenso-de-gradiente]] y la [[optimizacion-estocastica]] a la [[regresion-logistica-como-clasificador|regresión logística]], con la [[tasa-de-aprendizaje]] como hiperparámetro central. Su gradiente usa la derivada de la [[funcion-sigmoide-y-funcion-softplus|sigmoide]] y de la [[entropia-cruzada]], y su regla es la versión suave del [[algoritmo-de-aprendizaje-del-perceptron]]. La misma forma de gradiente aparece en la [[funcion-softmax]].

## Formulario

:::formula[Gradiente de la entropía cruzada]
$$
\nabla L(\tilde{\mathbf{w}}) = \frac{1}{n}\sum_{i=1}^{n} \big(\sigma(\tilde{\mathbf{w}}^\top \tilde{\mathbf{x}}_i) - y_i\big)\, \tilde{\mathbf{x}}_i
$$

- $\sigma$: sigmoide; $\tilde{\mathbf{x}}_i$: caso aumentado; $y_i$: etiqueta.
:::

:::formula[Paso de descenso de gradiente]
$$
\tilde{\mathbf{w}}_{t+1} = \tilde{\mathbf{w}}_t - \eta\, \nabla L(\tilde{\mathbf{w}}_t)
$$

- $\eta$: tasa de aprendizaje; $t$: iteración.
:::

:::formula[Paso con minilotes]
$$
\tilde{\mathbf{w}}_{t+1} = \tilde{\mathbf{w}}_t - \eta\, \frac{1}{b}\sum_{i \in B_t} (p_i - y_i)\, \tilde{\mathbf{x}}_i
$$

- $B_t$: minilote aleatorio de tamaño $b$; $p_i$: probabilidad predicha.
:::

:::formula[Hessiana]
$$
\nabla^2 L = \frac{1}{n}\sum_{i=1}^{n} p_i(1 - p_i)\, \tilde{\mathbf{x}}_i \tilde{\mathbf{x}}_i^\top
$$

- Semidefinida positiva, lo que hace convexa la pérdida.
:::

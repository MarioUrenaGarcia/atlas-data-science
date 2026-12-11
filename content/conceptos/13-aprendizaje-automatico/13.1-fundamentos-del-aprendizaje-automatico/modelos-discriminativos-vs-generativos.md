---
id: modelos-discriminativos-vs-generativos
titulo: Modelos discriminativos vs generativos
titulo_en: Discriminative vs generative models
alias:
  - modelos generativos
  - modelos discriminativos
  - análisis discriminante y regresión logística
modulo: 13
submodulo: '13.1'
orden: 23
nivel: intermedio
prerrequisitos:
  - clasificacion-vs-regresion
  - teorema-de-bayes
  - distribucion-normal-multivariada
relaciones:
  - tipo: contrasta
    id: modelos-parametricos-y-no-parametricos
etiquetas:
  - generativo
  - discriminativo
  - regresión logística
  - análisis discriminante
  - error de Bayes
resumen: >
  Un modelo generativo aprende cómo cada clase produce sus datos, p(x | y) y P(y), y clasifica con el
  teorema de Bayes; uno discriminativo aprende directamente P(y | x) o la frontera entre clases.
formula: '\text{generativo: } P(y \mid \mathbf{x}) = \frac{p(\mathbf{x} \mid y)\,P(y)}{\sum_{c} p(\mathbf{x} \mid c)\,P(c)}, \qquad \text{discriminativo: } P(y = 1 \mid \mathbf{x}) = \frac{1}{1 + e^{-\mathbf{w}^\top \mathbf{x} - b}}'
visualizacion:
  componente: LearningParadigms
  parametros:
    modo: discriminativo-generativo
    valores:
      dispersion: 1
    casos:
      - nombre: 'Detección de fraude con pocos casos'
        descripcion: 'Al reproducir hasta unas 20 transacciones etiquetadas, el modelo generativo, que supone una normal por clase, suele quedar más cerca de la frontera de Bayes que la regresión logística.'
        valores: {dispersion: 1}
      - nombre: 'Clases muy separadas'
        descripcion: 'Con dispersión 0.5 las clases casi no se traslapan: ambos métodos llegan a errores muy bajos.'
        valores: {dispersion: 0.5}
      - nombre: 'Clases traslapadas'
        descripcion: 'Con dispersión 2 el error de Bayes sube y ningún método puede bajar de él, por muchos datos que lleguen.'
        valores: {dispersion: 2}
referencias:
  - clave: bishop
  - clave: hastie-esl
  - clave: murphy
publicado: true
---

## Intuición

Un banco quiere distinguir transacciones normales de fraudulentas según el monto y la hora. Hay dos estrategias. La primera es estudiar cada clase por separado: cómo se reparten los montos y horas de las transacciones normales, cómo los de las fraudulentas y qué tan frecuente es cada una. Con esas descripciones, el teorema de Bayes dice qué clase es más probable para una transacción nueva. Es el enfoque generativo: el modelo podría incluso generar transacciones ficticias de cada clase.

La segunda estrategia ignora cómo son las transacciones y se concentra en la pregunta: dada una transacción, qué tan probable es que sea fraude. Aprende directamente la frontera entre las clases, por ejemplo con regresión logística. Es el enfoque discriminativo.

Cada uno tiene su ventaja. El generativo aprovecha más la información cuando sus supuestos sobre las clases son correctos, y por eso suele aprender más rápido con pocos datos. El discriminativo hace menos supuestos y, con muchos datos, suele alcanzar o superar al generativo, sobre todo si las clases no tienen la forma que el generativo supone.

## Definición

:::definicion[Modelo generativo]
Un clasificador **generativo** modela la distribución conjunta mediante $p(\mathbf{x} \mid y)$ y $P(y)$, y clasifica con el teorema de Bayes:
$$
P(y \mid \mathbf{x}) = \frac{p(\mathbf{x} \mid y)\,P(y)}{\sum_{c} p(\mathbf{x} \mid c)\,P(c)}.
$$
El análisis discriminante lineal supone $\mathbf{X} \mid Y = c \sim \mathcal{N}(\boldsymbol{\mu}_c, \boldsymbol{\Sigma})$ con covarianza común; entonces la frontera es lineal.
:::

:::definicion[Modelo discriminativo]
Un clasificador **discriminativo** modela directamente $P(y \mid \mathbf{x})$ o una función de decisión, sin modelar $p(\mathbf{x})$. La regresión logística supone
$$
P(Y = 1 \mid \mathbf{x}) = \frac{1}{1 + e^{-(\mathbf{w}^\top \mathbf{x} + b)}}
$$
y estima $\mathbf{w}$ y $b$ maximizando la verosimilitud condicional.
:::

Bajo el supuesto del análisis discriminante lineal, la probabilidad posterior también tiene forma logística; los dos modelos comparten la forma de la frontera y difieren en cómo la estiman.

:::nota[Qué representa cada elemento]
- $\mathbf{x}$ = el monto y la hora de una transacción; $y$ = si es fraude.
- $p(\mathbf{x} \mid y)$ = cómo se distribuyen las transacciones de cada clase, las elipses de la visualización.
- La frontera = la línea donde ambas clases son igual de probables.
:::

:::nota[Qué hace cada parámetro]
- **$s$, desviación de cada clase:** cuánto se extiende cada nube. Si aumenta, las clases se traslapan, el error de Bayes sube y ambos métodos empeoran.
- **Número de ejemplos:** crece con la reproducción. Con pocos, el generativo suele estar más cerca de la frontera de Bayes; con muchos, ambos convergen a ella cuando el supuesto normal es correcto.
:::

:::nota[Qué significa cada símbolo]
- $p(\mathbf{x} \mid y)$: densidad de las entradas en la clase $y$; $P(y)$: proporción de la clase; $c$: una clase.
- $\boldsymbol{\mu}_c$: media de la clase $c$; $\boldsymbol{\Sigma}$: covarianza común; $\mathcal{N}$: distribución normal.
- $\mathbf{w}$, $b$: coeficientes de la regresión logística; $e$: base del logaritmo natural.
:::

## Cómo usar la visualización

Las dos clases provienen de normales con la misma covarianza, así que la frontera óptima, la de Bayes, es la recta punteada negra. La recta verde es la frontera de la regresión logística y la rosa la del modelo generativo, con elipses que muestran las normales que estimó para cada clase. Cada paso de la reproducción agrega un ejemplo de cada clase. El panel compara los errores de ambos en 1000 puntos nuevos con el error de Bayes.

Observa las primeras etapas, con muy pocos ejemplos. Reproduce y comprueba que ambas fronteras se acercan a la de Bayes. Cambia la dispersión y observa cómo cambia el error de Bayes.

## Ejemplo

Se tienen alturas de dos especies de planta, en decímetros: especie A con 1, 2 y 3; especie B con 5, 6 y 7. Se supone igual proporción de ambas.

1. Modelo generativo con normales de varianza común: medias $\mu_A = 2$ y $\mu_B = 6$; varianza combinada $\hat\sigma^2 = (1 + 0 + 1 + 1 + 0 + 1)/(6 - 2) = 1$.
2. Log cociente de probabilidades: $\ln \frac{P(B \mid x)}{P(A \mid x)} = \frac{\mu_B - \mu_A}{\hat\sigma^2}\big(x - \tfrac{\mu_A + \mu_B}{2}\big) = 4(x - 4)$. La frontera está en $x = 4$.
3. Para una planta de 3.5 dm: $4(3.5 - 4) = -2$, así que $P(B \mid 3.5) = 1/(1 + e^{2}) \approx 0.119$; se clasifica como A.
4. Regresión logística con los mismos datos: como las especies están perfectamente separadas, la verosimilitud crece sin límite al aumentar la pendiente, y la estimación no converge a un valor finito; cualquier frontera entre 3 y 5 separa los datos.
5. El modelo generativo, gracias a su supuesto sobre la forma de cada clase, da una respuesta concreta y probabilidades moderadas; el discriminativo necesita regularización para hacerlo.

:::figura[Muchos ejemplos: tras varias decenas de pares, las fronteras discriminativa y generativa casi coinciden con la de Bayes y sus errores se acercan al mínimo posible.]{componente="LearningParadigms"}
```yaml
modo: discriminativo-generativo
valores:
  dispersion: 1
  pares: 60
```
:::

## Propiedades

- **Misma frontera, distinta estimación:** con normales de covarianza común, la posterior es logística; ambos modelos buscan la misma forma de frontera.
- **Eficiencia del generativo:** si su supuesto es correcto, el generativo se acerca a la frontera óptima con menos datos, aunque con poquísimos ejemplos su estimación de la covarianza es inestable.
- **Robustez del discriminativo:** si el supuesto falla, el discriminativo suele dar mejores resultados con muchos datos.
- **Más parámetros en el generativo:** en dos dimensiones, el modelo normal estima dos medias, una covarianza y una proporción, ocho números (cuatro coordenadas de medias, tres entradas distintas de la covarianza y la proporción), contra tres de la logística.
- **Usos del generativo:** permite tratar datos faltantes, detectar casos atípicos y generar ejemplos, cosas que el discriminativo no hace.

:::figura[Clases traslapadas: con dispersión 2 el error de Bayes sube a cerca de 0.26 y ninguna de las dos fronteras puede bajar de él.]{componente="LearningParadigms"}
```yaml
modo: discriminativo-generativo
valores:
  dispersion: 2
  pares: 20
```
:::

## Errores comunes

- **Creer que generativo significa que genera imágenes.** El término se refiere a modelar cómo se producen los datos de cada clase, aunque nunca se generen ejemplos.
- **Pensar que uno siempre domina al otro.** Depende del tamaño de muestra y de qué tan correctos son los supuestos del generativo.
- **Olvidar la proporción de clases.** En el generativo, $P(y)$ desplaza la frontera; con fraude raro, ignorarla produce demasiadas alarmas.
- **Aplicar regresión logística sin regularizar a clases separables.** Los coeficientes crecen sin límite y las probabilidades se vuelven 0 o 1.

:::figura[Clases muy separadas: con dispersión 0.5 ambos métodos alcanzan errores casi nulos con pocos ejemplos.]{componente="LearningParadigms"}
```yaml
modo: discriminativo-generativo
valores:
  dispersion: 0.5
```
:::

## Conexiones

El enfoque generativo aplica el [[teorema-de-bayes]] con modelos como la [[distribucion-normal-multivariada]] para cada clase. Ambos resuelven la tarea de clasificación de [[clasificacion-vs-regresion]]. Se contrasta con la distinción entre [[modelos-parametricos-y-no-parametricos]], que es independiente: hay generativos y discriminativos de ambos tipos. La probabilidad que estiman es una [[probabilidad-condicional]].

## Formulario

:::formula[Clasificación generativa]
$$
P(y \mid \mathbf{x}) = \frac{p(\mathbf{x} \mid y)\,P(y)}{\sum_{c} p(\mathbf{x} \mid c)\,P(c)}
$$

- $p(\mathbf{x} \mid y)$: densidad de la clase $y$; $P(y)$: proporción; el denominador suma sobre todas las clases $c$.
:::

:::formula[Regresión logística]
$$
P(Y = 1 \mid \mathbf{x}) = \frac{1}{1 + e^{-(\mathbf{w}^\top \mathbf{x} + b)}}
$$

- $\mathbf{w}$: vector de coeficientes; $b$: ordenada; $\mathbf{w}^\top \mathbf{x}$: producto punto.
:::

:::formula[Log cociente con normales de varianza común en una dimensión]
$$
\ln \frac{P(B \mid x)}{P(A \mid x)} = \frac{\mu_B - \mu_A}{\sigma^2}\Big(x - \frac{\mu_A + \mu_B}{2}\Big) + \ln \frac{P(B)}{P(A)}
$$

- $\mu_A$, $\mu_B$: medias de cada clase; $\sigma^2$: varianza común; $P(A)$, $P(B)$: proporciones.
:::

:::formula[Error de Bayes con dos normales isotrópicas]
$$
\text{error}^{*} = \Phi\Big(-\frac{\Delta}{2}\Big), \qquad \Delta = \frac{\lVert \boldsymbol{\mu}_1 - \boldsymbol{\mu}_0 \rVert}{\sigma}
$$

- $\Phi$: función de distribución de la normal estándar; $\Delta$: distancia entre medias en desviaciones; vale con proporciones iguales.
:::

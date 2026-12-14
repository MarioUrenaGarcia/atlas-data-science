---
id: lda-y-qda-como-clasificadores
titulo: LDA y QDA como clasificadores
titulo_en: LDA and QDA as classifiers
alias:
  - análisis discriminante lineal
  - análisis discriminante cuadrático
  - LDA
  - QDA
modulo: 13
submodulo: '13.4'
orden: 11
nivel: intermedio
prerrequisitos:
  - clasificador-de-bayes-optimo
etiquetas:
  - clasificación
  - modelos generativos
  - análisis discriminante
  - fronteras cuadráticas
resumen: >
  Clasificadores generativos que modelan cada clase con una normal multivariada. LDA usa una covarianza común
  y produce fronteras lineales; QDA estima una covarianza por clase y produce fronteras cuadráticas.
formula: '\delta_k(\mathbf{x}) = -\tfrac{1}{2}\log|\boldsymbol{\Sigma}_k| - \tfrac{1}{2}(\mathbf{x} - \boldsymbol{\mu}_k)^\top \boldsymbol{\Sigma}_k^{-1}(\mathbf{x} - \boldsymbol{\mu}_k) + \log \pi_k, \qquad \hat{y} = \arg\max_k \delta_k(\mathbf{x})'
visualizacion:
  componente: InstanceLab
  parametros:
    modo: gaussiano
    escenario: distintas
    covarianza: separada
    puntos: 120
referencias:
  - clave: hastie-esl
  - clave: james-isl
publicado: true
---

## Intuición

Un modelo generativo responde a la pregunta "¿cómo se ven los datos de cada clase?" y después usa el teorema de Bayes para clasificar. LDA y QDA responden con lo más sencillo: cada clase es una nube con forma de campana, una normal multivariada, con su propio centro. La diferencia está en la forma de las nubes.

LDA supone que todas las clases tienen la misma forma y orientación, la misma covarianza, y solo difieren en el centro. Con ese supuesto, los términos cuadráticos se cancelan y las fronteras entre clases son rectas o hiperplanos. QDA permite que cada clase tenga su propia forma: una puede ser compacta y otra extendida o inclinada. Las fronteras resultantes son curvas cónicas: elipses, parábolas o hipérbolas.

QDA es más flexible, pero necesita estimar muchos más parámetros: con pocas observaciones o muchas variables, sus covarianzas se estiman mal y LDA, más rígida, generaliza mejor. Es el dilema entre sesgo y varianza aplicado a la forma de las clases.

## Definición

:::definicion[QDA y LDA]
Con $\mathbf{X} \mid Y = k \sim \mathcal{N}(\boldsymbol{\mu}_k, \boldsymbol{\Sigma}_k)$ y $P(Y = k) = \pi_k$, la regla de Bayes maximiza la función discriminante
$$
\delta_k(\mathbf{x}) = -\tfrac{1}{2}\log|\boldsymbol{\Sigma}_k| - \tfrac{1}{2}(\mathbf{x} - \boldsymbol{\mu}_k)^\top \boldsymbol{\Sigma}_k^{-1}(\mathbf{x} - \boldsymbol{\mu}_k) + \log \pi_k.
$$
QDA estima $\boldsymbol{\mu}_k$, $\boldsymbol{\Sigma}_k$ y $\pi_k$ por clase. LDA impone $\boldsymbol{\Sigma}_k = \boldsymbol{\Sigma}$ para todas, estimada con la covarianza combinada, y entonces
$$
\delta_k(\mathbf{x}) = \mathbf{x}^\top \boldsymbol{\Sigma}^{-1}\boldsymbol{\mu}_k - \tfrac{1}{2}\boldsymbol{\mu}_k^\top \boldsymbol{\Sigma}^{-1}\boldsymbol{\mu}_k + \log \pi_k,
$$
que es lineal en $\mathbf{x}$.
:::

:::nota[Qué significa cada símbolo]
- $\boldsymbol{\mu}_k$: media de la clase $k$; $\boldsymbol{\Sigma}_k$: su covarianza; $\boldsymbol{\Sigma}$: covarianza común.
- $|\boldsymbol{\Sigma}_k|$: determinante; $\boldsymbol{\Sigma}_k^{-1}$: inversa.
- $\pi_k$: probabilidad a priori de la clase $k$.
- $\delta_k(\mathbf{x})$: función discriminante de la clase $k$.
- $\hat{y}$: clase predicha.
:::

## Cómo usar la visualización

La animación estima las medias de cada clase (cuadrados), después las elipses de dos desviaciones y finalmente las regiones de decisión. Con QDA cada clase tiene su elipse y la frontera es curva; con LDA las dos elipses tienen la misma forma y la frontera es recta. El panel compara los errores de entrenamiento y en datos nuevos con el error de Bayes.

Se controlan el escenario, el modelo y el número de puntos.

Experimentos sugeridos:

- En el escenario de covarianzas distintas, compara QDA y LDA: la frontera curva de QDA sigue mejor a la clase extendida.
- En el escenario de covarianzas iguales, verifica que LDA y QDA dan fronteras casi iguales.
- Baja los puntos a 20 y observa que QDA se vuelve inestable.

## Ejemplo

Una variable con dos clases de a priori iguales: $\mathcal{N}(0, 1)$ y $\mathcal{N}(2, 4)$.

1. LDA, con varianza común, pondría la frontera en el punto medio de las medias: $x = 1$.
2. QDA iguala las dos densidades: $-\tfrac{x^2}{2} = -\tfrac{(x - 2)^2}{8} - \log 2$.
3. Multiplicando por 8 y ordenando: $3x^2 + 4x - 4 - 8\log 2 = 0$, es decir, $3x^2 + 4x - 9.545 = 0$.
4. Raíces: $x = 1.238$ y $x = -2.571$.
5. QDA asigna la clase 1 a ambas colas, porque la clase de mayor varianza es más probable lejos del centro; ninguna frontera lineal captura eso.

:::figura[El ejemplo en dos dimensiones con covarianzas distintas: QDA estima una elipse por clase y obtiene una frontera curva que rodea a la clase compacta.]{componente="InstanceLab"}
```yaml
modo: gaussiano
escenario: distintas
covarianza: separada
puntos: 160
```
:::

## Propiedades

- **Número de parámetros.** LDA estima $Kd + d(d + 1)/2$ parámetros; QDA, $K\big(d + d(d + 1)/2\big)$.
- **LDA es lineal.** Sus fronteras son hiperplanos y su posterior es logística, como en la regresión logística, aunque ajustada de otra forma.
- **QDA es cuadrática.** Sus fronteras son cónicas.
- **Reducción de dimensión.** LDA proyecta los datos en a lo más $K - 1$ direcciones discriminantes.
- **Regularización.** El análisis discriminante regularizado mezcla las dos: $\boldsymbol{\Sigma}_k(\lambda) = \lambda \boldsymbol{\Sigma}_k + (1 - \lambda)\boldsymbol{\Sigma}$.

:::figura[Propiedad de linealidad de LDA: con variables correlacionadas y la misma covarianza en ambas clases, LDA da una frontera recta que coincide con la regla óptima.]{componente="InstanceLab"}
```yaml
modo: gaussiano
escenario: correlacionadas
covarianza: compartida
puntos: 120
```
:::

## Errores comunes

- **Usar QDA con pocos datos.** Las covarianzas por clase se estiman con mucho error y la frontera se ajusta al ruido.
- **Usar LDA cuando las clases tienen formas muy distintas.** La frontera recta no puede rodear a una clase compacta.
- **Confundir LDA el clasificador con LDA la asignación latente de Dirichlet.** Son métodos distintos con la misma sigla.

:::figura[Error común: LDA con covarianzas muy distintas. La frontera recta no puede rodear a la clase compacta y su error en datos nuevos queda por arriba del de QDA.]{componente="InstanceLab"}
```yaml
modo: gaussiano
escenario: distintas
covarianza: compartida
puntos: 120
```
:::

## Conexiones

Son modelos generativos con la [[distribucion-normal-multivariada]] que aproximan el [[clasificador-de-bayes-optimo]]. El [[naive-bayes-gaussiano]] usa covarianzas diagonales, la [[regresion-logistica-como-clasificador|regresión logística]] tiene la misma forma de posterior que LDA, y la elección entre LDA y QDA es un caso del [[dilema-sesgo-varianza]]. La [[distancia-de-mahalanobis]] aparece en su función discriminante.

## Formulario

:::formula[Discriminante de QDA]
$$
\delta_k(\mathbf{x}) = -\tfrac{1}{2}\log|\boldsymbol{\Sigma}_k| - \tfrac{1}{2}(\mathbf{x} - \boldsymbol{\mu}_k)^\top \boldsymbol{\Sigma}_k^{-1}(\mathbf{x} - \boldsymbol{\mu}_k) + \log \pi_k
$$

- $\boldsymbol{\mu}_k$, $\boldsymbol{\Sigma}_k$: media y covarianza de la clase; $\pi_k$: a priori.
:::

:::formula[Discriminante de LDA]
$$
\delta_k(\mathbf{x}) = \mathbf{x}^\top \boldsymbol{\Sigma}^{-1}\boldsymbol{\mu}_k - \tfrac{1}{2}\boldsymbol{\mu}_k^\top \boldsymbol{\Sigma}^{-1}\boldsymbol{\mu}_k + \log \pi_k
$$

- $\boldsymbol{\Sigma}$: covarianza común.
:::

:::formula[Covarianza combinada]
$$
\hat{\boldsymbol{\Sigma}} = \frac{1}{n - K}\sum_{k=1}^{K}\sum_{i: y_i = k} (\mathbf{x}_i - \hat{\boldsymbol{\mu}}_k)(\mathbf{x}_i - \hat{\boldsymbol{\mu}}_k)^\top
$$

- $n$: casos; $K$: clases; $\hat{\boldsymbol{\mu}}_k$: media estimada de la clase.
:::

:::formula[Análisis discriminante regularizado]
$$
\boldsymbol{\Sigma}_k(\lambda) = \lambda\, \boldsymbol{\Sigma}_k + (1 - \lambda)\, \boldsymbol{\Sigma}, \qquad 0 \le \lambda \le 1
$$

- $\lambda$: peso de la covarianza propia de cada clase.
:::

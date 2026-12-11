---
id: regularizacion-concepto-general
titulo: Regularización (concepto general)
titulo_en: Regularization
alias:
  - penalización
  - contracción
  - ridge
modulo: 13
submodulo: '13.1'
orden: 14
nivel: intermedio
prerrequisitos:
  - capacidad-de-un-modelo
relaciones:
  - tipo: relacionado
    id: navaja-de-occam-en-aprendizaje-automatico
etiquetas:
  - penalización
  - contracción
  - ridge
  - hiperparámetro
  - capacidad efectiva
resumen: >
  Técnicas que limitan la complejidad de un modelo para mejorar su generalización. La forma más común
  añade al riesgo empírico una penalización por coeficientes grandes, controlada por un parámetro λ.
formula: '\hat f_\lambda = \arg\min_{f \in \mathcal{H}} \Big[\hat R_n(f) + \lambda\,\Omega(f)\Big], \qquad \Omega(f) = \lVert \mathbf{w} \rVert^2'
visualizacion:
  componente: BiasVarianceViz
  parametros:
    modo: regularizacion
    objetivo: seno
    valores:
      logLambda: -8
      grado: 12
      n: 15
      ruido: 0.3
    casos:
      - nombre: 'Sin penalización'
        descripcion: 'Un polinomio de grado 12 con 15 puntos y λ casi nulo oscila entre los puntos: sobreajuste.'
        valores: {logLambda: -8, grado: 12, n: 15, ruido: 0.3}
      - nombre: 'Penalización moderada'
        descripcion: 'Con λ = 0.1 los coeficientes se encogen, la curva se suaviza y el error de prueba baja mucho.'
        valores: {logLambda: -1, grado: 12, n: 15, ruido: 0.3}
      - nombre: 'Penalización excesiva'
        descripcion: 'Con λ = 100 la penalización aplasta la curva hacia una constante: subajuste.'
        valores: {logLambda: 2, grado: 12, n: 15, ruido: 0.3}
referencias:
  - clave: hastie-esl
  - clave: james-isl
  - clave: goodfellow
  - clave: bishop
publicado: true
---

## Intuición

Un modelo muy flexible ajustado a pocos datos tiende a sobreajustar: sus coeficientes se vuelven enormes para hacer pasar la curva por cada punto, y entre los puntos la curva se dispara. Una solución es cambiar a un modelo más simple. Otra, más fina, es conservar el modelo flexible pero ponerle un precio a la complejidad: el ajuste debe explicar los datos, y además pagar por cada coeficiente grande.

Eso es la regularización. Al riesgo empírico se le suma un término que crece con el tamaño de los coeficientes, multiplicado por un parámetro $\lambda$. Con $\lambda$ cero no hay precio y el modelo sobreajusta; con $\lambda$ enorme el precio es tan alto que los coeficientes casi desaparecen y el modelo queda plano. Entre ambos extremos hay valores que suavizan la curva lo justo. A diferencia de cambiar el grado, que salta de un modelo a otro, $\lambda$ ajusta la capacidad de forma continua.

La regularización tiene muchas formas: penalizar los coeficientes, detener el entrenamiento antes, añadir ruido o apagar partes de una red. Todas buscan lo mismo: que el modelo no use toda su capacidad para memorizar la muestra.

## Definición

:::definicion[Riesgo empírico regularizado]
Dada una familia $\mathcal{H}$, una pérdida $L$ y una función de penalización $\Omega(f) \ge 0$ que mide la complejidad de $f$, la regla regularizada es
$$
\hat f_\lambda = \arg\min_{f \in \mathcal{H}} \Big[\frac{1}{n}\sum_{i=1}^{n} L(y_i, f(\mathbf{x}_i)) + \lambda\,\Omega(f)\Big], \qquad \lambda \ge 0.
$$
:::

:::definicion[Penalización ridge]
Para un modelo lineal en parámetros, $f(\mathbf{x}) = w_0 + \sum_{j \ge 1} w_j \phi_j(\mathbf{x})$, la penalización ridge es $\Omega = \sum_{j \ge 1} w_j^2$; la ordenada $w_0$ no se penaliza. Con pérdida cuadrática el mínimo tiene solución cerrada. En el caso de una sola variable sin ordenada, al minimizar la suma $\sum_i (y_i - w x_i)^2 + \lambda w^2$, que equivale a la forma promediada con $\lambda$ multiplicado por $n$,
$$
\hat w_\lambda = \frac{\sum_i x_i y_i}{\sum_i x_i^2 + \lambda}.
$$
:::

:::nota[Qué representa cada elemento]
- $\hat R_n(f)$ = qué tan mal explica la curva los puntos.
- $\lambda\,\Omega(f)$ = el precio por la complejidad, aquí el tamaño de los coeficientes.
- $\hat f_\lambda$ = la curva que mejor equilibra ambos términos.
:::

:::nota[Qué hace cada parámetro]
- **$\lambda$, fuerza de la penalización:** si aumenta, los coeficientes se encogen, la curva se suaviza, el error de entrenamiento sube y el de prueba primero baja y después sube.
- **$d$, grado del polinomio:** la capacidad máxima de la familia. Si aumenta, hace falta más $\lambda$ para el mismo grado de suavidad.
- **$n$, puntos:** si aumenta, el término de error pesa más y el $\lambda$ óptimo suele bajar.
:::

:::nota[Qué significa cada símbolo]
- $\hat f_\lambda$: regla regularizada; $\lambda$: parámetro de regularización; $\Omega$: penalización.
- $w_j$: coeficientes; $w_0$: ordenada sin penalizar; $\phi_j$: funciones base, como potencias de $x$.
- $\lVert \mathbf{w} \rVert$: norma euclidiana del vector de coeficientes.
:::

## Cómo usar la visualización

La pestaña "Ajuste penalizado" muestra el polinomio de grado 12 ajustado con penalización ridge sobre los puntos de entrenamiento, junto a la función verdadera. La pestaña "Error contra λ" grafica los errores de entrenamiento y de prueba contra $\log_{10} \lambda$, con una línea en el valor actual. La reproducción sube $\lambda$ en cuartos de orden de magnitud. El panel da la norma de los coeficientes y el $\lambda$ con menor error de prueba.

Parte sin penalización y observa las oscilaciones. Sube $\lambda$ y observa cómo baja la norma de los coeficientes. Abre la curva de error y localiza el mínimo; después lleva $\lambda$ a 100 y observa el subajuste.

## Ejemplo

Se ajusta $y = wx$, sin ordenada, a tres puntos: $(1, 2)$, $(2, 3)$ y $(3, 7)$, con penalización ridge.

1. Sumas: $\sum x_i y_i = 2 + 6 + 21 = 29$ y $\sum x_i^2 = 1 + 4 + 9 = 14$.
2. Sin penalización, $\lambda = 0$: $\hat w = 29/14 \approx 2.071$.
3. Con $\lambda = 7$: $\hat w = 29/21 \approx 1.381$, un tercio menos.
4. Con $\lambda = 14$: $\hat w = 29/28 \approx 1.036$, la mitad.
5. Al crecer $\lambda$, $\hat w \to 0$: la penalización encoge el coeficiente hacia cero de forma continua, sin anularlo nunca del todo. El error de entrenamiento sube, porque la recta se aparta de los puntos, a cambio de una regla menos sensible a cada dato.

:::figura[Penalización moderada: con λ = 0.1 el polinomio de grado 12 pierde sus oscilaciones y sigue la forma del seno.]{componente="BiasVarianceViz"}
```yaml
modo: regularizacion
objetivo: seno
valores:
  logLambda: -1
  grado: 12
  n: 15
  ruido: 0.3
```
:::

## Propiedades

- **Contracción:** al crecer $\lambda$, la norma de los coeficientes ridge decrece de forma monótona.
- **Sesgo por varianza:** la penalización introduce sesgo y reduce la varianza; si la reducción de varianza es mayor, el error de prueba baja.
- **Capacidad continua:** $\lambda$ mueve la capacidad efectiva sin cambiar la familia.
- **Hiperparámetro:** $\lambda$ no se aprende minimizando el riesgo empírico, que siempre preferiría $\lambda = 0$; se elige con validación.
- **Interpretación bayesiana:** la penalización ridge equivale a suponer coeficientes con distribución previa normal centrada en cero.
- **Escala:** la penalización depende de las unidades de las variables, por lo que suelen estandarizarse antes.

:::figura[Curva de error contra λ: el error de entrenamiento solo sube con la penalización y el de prueba forma una U con mínimo en valores intermedios.]{componente="BiasVarianceViz"}
```yaml
modo: regularizacion
objetivo: seno
vista: curva
valores:
  logLambda: -3
  grado: 12
  n: 20
  ruido: 0.3
```
:::

## Errores comunes

- **Elegir λ con el error de entrenamiento.** Siempre favorece a $\lambda = 0$, el que más sobreajusta.
- **Penalizar la ordenada.** Encoger $w_0$ hacia cero sesga las predicciones hacia cero sin reducir la complejidad.
- **Olvidar estandarizar.** Una variable medida en miles recibe, en la práctica, menos penalización que una medida en unidades.
- **Creer que más regularización siempre es más segura.** Con $\lambda$ excesivo el modelo subajusta.

:::figura[Penalización excesiva: con λ = 100 la curva queda casi plana y falla igual en entrenamiento que en prueba.]{componente="BiasVarianceViz"}
```yaml
modo: regularizacion
objetivo: seno
valores:
  logLambda: 2
  grado: 12
  n: 15
  ruido: 0.3
```
:::

## Conexiones

Modifica la [[minimizacion-del-riesgo-empirico]] para controlar la [[capacidad-de-un-modelo]], y se elige su fuerza para equilibrar el [[dilema-sesgo-varianza]]. Formaliza la preferencia por reglas simples de la [[navaja-de-occam-en-aprendizaje-automatico|navaja de Occam]] y es la defensa principal contra el [[sobreajuste-y-subajuste|sobreajuste]]. Su versión bayesiana conecta con el [[teorema-de-bayes]], y su cálculo es un [[problema-de-optimizacion]].

## Formulario

:::formula[Riesgo regularizado]
$$
\hat f_\lambda = \arg\min_{f \in \mathcal{H}} \Big[\hat R_n(f) + \lambda\,\Omega(f)\Big]
$$

- $\hat R_n(f)$: riesgo empírico; $\Omega(f)$: penalización de complejidad; $\lambda \ge 0$: su peso; $\mathcal{H}$: familia.
:::

:::formula[Penalización ridge]
$$
\Omega(f) = \sum_{j \ge 1} w_j^2
$$

- $w_j$: coeficientes del modelo lineal en parámetros; la ordenada $w_0$ no entra.
:::

:::formula[Ridge con una variable y sin ordenada]
$$
\hat w_\lambda = \frac{\sum_{i} x_i y_i}{\sum_{i} x_i^2 + \lambda}
$$

- $x_i$, $y_i$: datos; $\lambda$: parámetro de regularización; $\hat w_\lambda$: pendiente encogida.
:::

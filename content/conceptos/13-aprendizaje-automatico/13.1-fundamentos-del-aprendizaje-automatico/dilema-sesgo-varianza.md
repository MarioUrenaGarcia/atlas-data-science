---
id: dilema-sesgo-varianza
titulo: Dilema sesgo-varianza
titulo_en: Bias-variance tradeoff
alias:
  - compromiso sesgo-varianza
  - descomposición sesgo-varianza
modulo: 13
submodulo: '13.1'
orden: 12
nivel: basico
prerrequisitos:
  - sobreajuste-y-subajuste
  - varianza
relaciones:
  - tipo: relacionado
    id: capacidad-de-un-modelo
etiquetas:
  - sesgo
  - varianza
  - ruido irreducible
  - error esperado
  - complejidad
resumen: >
  El error esperado de un modelo en un punto se descompone en sesgo al cuadrado, varianza y ruido.
  Los modelos simples tienen sesgo alto y varianza baja; los flexibles, lo contrario.
formula: '\mathbb{E}\big[(Y - \hat f(x))^2\big] = \big(\mathbb{E}[\hat f(x)] - f(x)\big)^2 + \operatorname{Var}\big(\hat f(x)\big) + \sigma^2'
visualizacion:
  componente: BiasVarianceViz
  parametros:
    modo: descomposicion
    objetivo: seno
    valores:
      grado: 1
      n: 20
      ruido: 0.3
    casos:
      - nombre: 'Modelo rígido'
        descripcion: 'Con una recta, los ajustes de distintos conjuntos se parecen entre sí pero todos fallan igual: el sesgo domina el error.'
        valores: {grado: 1, n: 20, ruido: 0.3}
      - nombre: 'Equilibrio'
        descripcion: 'Con grado 3 los ajustes siguen la forma del seno y varían poco: sesgo y varianza son ambos pequeños.'
        valores: {grado: 3, n: 20, ruido: 0.3}
      - nombre: 'Modelo nervioso'
        descripcion: 'Con grado 5 y 20 puntos cada conjunto produce una curva distinta, sobre todo en los extremos: la varianza domina, aunque el promedio de los ajustes siga cerca del seno.'
        valores: {grado: 5, n: 20, ruido: 0.3}
referencias:
  - clave: hastie-esl
  - clave: james-isl
  - clave: bishop
publicado: true
---

## Intuición

Un modelo se entrena con una muestra concreta, pero esa muestra podría haber sido otra. Si se repitiera el experimento muchas veces, con muestras distintas del mismo proceso, se obtendría un modelo distinto cada vez. El dilema sesgo-varianza mira esa colección imaginaria de modelos y separa dos maneras de equivocarse.

El sesgo es el error del modelo promedio: si todos los modelos de la colección se equivocan en la misma dirección, el problema no es la mala suerte, sino que la familia no puede representar el proceso. La varianza es cuánto difieren los modelos entre sí: si cada muestra produce una curva muy distinta, cualquier modelo concreto puede estar lejos de los demás, aunque el promedio sea bueno. La imagen clásica es una diana: el sesgo es qué tan lejos del centro cae el promedio de los dardos y la varianza, qué tan dispersos están.

Una recta para datos curvos tiene mucho sesgo y poca varianza. Un polinomio de grado alto tiene poco sesgo y mucha varianza. Como el error total suma ambos, lo mejor suele estar en un punto intermedio.

## Definición

:::teorema[Descomposición sesgo-varianza]
Sea $Y = f(x) + \varepsilon$ con $\mathbb{E}[\varepsilon] = 0$ y $\operatorname{Var}(\varepsilon) = \sigma^2$, y sea $\hat f$ un modelo aprendido con una muestra aleatoria independiente de $\varepsilon$. Para cada $x$ fija,
$$
\mathbb{E}\big[(Y - \hat f(x))^2\big] = \underbrace{\big(\mathbb{E}[\hat f(x)] - f(x)\big)^2}_{\text{sesgo}^2} + \underbrace{\operatorname{Var}\big(\hat f(x)\big)}_{\text{varianza}} + \underbrace{\sigma^2}_{\text{ruido}},
$$
donde la esperanza es sobre la muestra de entrenamiento y sobre el ruido del caso nuevo.
:::

:::demostracion
Sea $\bar f(x) = \mathbb{E}[\hat f(x)]$. Escribimos $Y - \hat f(x) = \varepsilon + (f(x) - \bar f(x)) + (\bar f(x) - \hat f(x))$. Los tres términos tienen productos cruzados de esperanza cero: $\varepsilon$ es independiente de la muestra y tiene media 0, y $\bar f(x) - \hat f(x)$ tiene media 0. Al elevar al cuadrado y tomar esperanza quedan $\sigma^2 + (f(x) - \bar f(x))^2 + \mathbb{E}[(\hat f(x) - \bar f(x))^2]$.
:::

:::nota[Qué representa cada elemento]
- $f(x)$ = el valor real del proceso en $x$, el centro de la diana.
- $\hat f(x)$ = la predicción de un modelo entrenado con una muestra concreta, un dardo.
- $\mathbb{E}[\hat f(x)]$ = la predicción promedio sobre todas las muestras posibles.
:::

:::nota[Qué hace cada parámetro]
- **$d$, grado del polinomio:** la flexibilidad. Si aumenta, el sesgo baja y la varianza sube.
- **$n$, puntos por conjunto:** si aumenta, la varianza baja; el sesgo casi no cambia, porque depende de la familia.
- **$\sigma$, ruido:** fija el término irreducible $\sigma^2$ y además aumenta la varianza, porque los ajustes persiguen ruidos distintos.
:::

:::nota[Qué significa cada símbolo]
- $Y$: salida en un caso nuevo; $f$: función verdadera; $\varepsilon$: ruido; $\sigma^2$: su varianza.
- $\hat f$: modelo aprendido; $\bar f(x) = \mathbb{E}[\hat f(x)]$: modelo promedio.
- $\mathbb{E}$: esperanza; $\operatorname{Var}$: varianza.
:::

## Cómo usar la visualización

Cada paso de la reproducción genera un conjunto de entrenamiento nuevo del mismo proceso y ajusta un polinomio; las curvas claras son esos ajustes, la gruesa es su promedio y la punteada, la función verdadera. El panel calcula, promediando sobre $x$, el sesgo al cuadrado, la diferencia entre la curva promedio y la verdadera, y la varianza, la dispersión de las curvas claras. La fórmula de arriba los suma con el ruido. El botón agrega 25 conjuntos a la vez.

Con la recta, agrega conjuntos y observa que el sesgo domina. Pasa a grado 3 y compara. Sube a grado 5 y observa cómo se abre el abanico de curvas en los extremos; con grado 10 y solo 20 puntos algunos ajustes se disparan y el promedio deja de parecerse al seno.

## Ejemplo

Cuatro modelos, entrenados con cuatro muestras distintas de un mismo proceso, predicen en un punto $x_0$ donde el valor real es $f(x_0) = 2$. Sus predicciones son $2.6$, $2.2$, $2.8$ y $2.4$. El ruido tiene varianza $\sigma^2 = 0.1$.

1. Predicción promedio: $(2.6 + 2.2 + 2.8 + 2.4)/4 = 2.5$. Sesgo: $2.5 - 2 = 0.5$; sesgo al cuadrado, $0.25$.
2. Varianza: desviaciones $0.1$, $-0.3$, $0.3$ y $-0.1$ respecto al promedio; $(0.01 + 0.09 + 0.09 + 0.01)/4 = 0.05$.
3. Error cuadrático medio respecto a $f(x_0)$: $(0.36 + 0.04 + 0.64 + 0.16)/4 = 0.30$, que es exactamente $0.25 + 0.05$.
4. Error esperado al predecir un caso nuevo, que trae su propio ruido: $0.25 + 0.05 + 0.1 = 0.40$.
5. En este caso conviene atacar el sesgo, por ejemplo con un modelo más flexible: aunque la varianza subiera al doble, si el sesgo bajara a cero el error sería $0.1 + 0.1 = 0.2$.

:::figura[Diana del ejemplo: dardos con sesgo y poca dispersión; la fórmula comprueba con los dardos simulados que el error cuadrático medio es la suma del sesgo al cuadrado y la varianza.]{componente="BiasVarianceViz"}
```yaml
modo: dardos
valores:
  sesgo: 0.5
  dispersion: 0.16
```
:::

## Propiedades

- **Exacta para la pérdida cuadrática:** la descomposición en tres sumandos vale para cada $x$ y, al promediar, para el error total.
- **Ruido irreducible:** $\sigma^2$ no depende del modelo; ningún método puede bajar de ahí.
- **Tendencias opuestas:** al aumentar la flexibilidad, el sesgo suele bajar y la varianza subir, y el error total forma una U.
- **Más datos reducen la varianza:** con la familia fija, la varianza decrece al crecer $n$; el sesgo no.
- **Promediar reduce la varianza:** promediar modelos entrenados con muestras distintas conserva el sesgo y baja la varianza, la idea detrás de los ensambles.

:::figura[Modelo nervioso: con grado 5 y 20 puntos el abanico de ajustes se abre en los extremos y la varianza supera al sesgo, aunque el promedio siga cerca del seno.]{componente="BiasVarianceViz"}
```yaml
modo: descomposicion
objetivo: seno
valores:
  grado: 5
  n: 20
  ruido: 0.3
```
:::

:::figura[Cuatro casos de la diana: cada caso carga una combinación de sesgo y dispersión.]{componente="BiasVarianceViz"}
```yaml
modo: dardos
valores:
  sesgo: 0
  dispersion: 0.3
casos:
  - nombre: 'Sesgo bajo, varianza baja'
    descripcion: 'Los dardos se agrupan en el centro: el caso ideal.'
    valores: {sesgo: 0, dispersion: 0.05}
  - nombre: 'Sesgo bajo, varianza alta'
    descripcion: 'Promedio en el centro, dardos dispersos: como un polinomio de grado alto.'
    valores: {sesgo: 0, dispersion: 0.3}
  - nombre: 'Sesgo alto, varianza baja'
    descripcion: 'Dardos agrupados lejos del centro: como una recta para datos curvos.'
    valores: {sesgo: 0.6, dispersion: 0.05}
  - nombre: 'Sesgo alto, varianza alta'
    descripcion: 'Lejos y dispersos: el peor caso.'
    valores: {sesgo: 0.6, dispersion: 0.3}
```
:::

## Errores comunes

- **Pensar que sesgo y varianza se miden con un solo modelo.** Ambos se refieren a la colección de modelos que producirían muestras distintas.
- **Confundir este sesgo con un sesgo de muestreo.** Aquí el sesgo es la distancia entre la predicción promedio y el valor verdadero en cada punto. Un modelo demasiado rígido tiene mucho sesgo aunque las muestras sean perfectamente aleatorias, y conseguir datos mejor muestreados no lo corrige: hace falta un modelo más flexible.
- **Suponer que la U siempre aparece.** Con modelos muy sobreparametrizados, el error puede volver a bajar después del pico, el doble descenso.
- **Atribuir todo el error al modelo.** Si $\sigma^2$ es grande, ni el mejor equilibrio produce errores pequeños.

:::figura[Modelo rígido: con una recta los ajustes casi coinciden entre sí, pero todos se apartan del seno de la misma manera; el sesgo domina.]{componente="BiasVarianceViz"}
```yaml
modo: descomposicion
objetivo: seno
valores:
  grado: 1
  n: 40
  ruido: 0.3
```
:::

## Conexiones

Explica el [[sobreajuste-y-subajuste]]: el subajuste es exceso de sesgo y el sobreajuste, exceso de varianza. Usa la [[varianza]] y la [[esperanza-matematica]] sobre muestras de entrenamiento. La flexibilidad que mueve el equilibrio es la [[capacidad-de-un-modelo]], y la [[regularizacion-concepto-general|regularización]] cambia varianza por un poco de sesgo. Con modelos muy grandes, la U clásica da paso al [[doble-descenso]].

## Formulario

:::formula[Descomposición del error esperado]
$$
\mathbb{E}\big[(Y - \hat f(x))^2\big] = \big(\mathbb{E}[\hat f(x)] - f(x)\big)^2 + \operatorname{Var}\big(\hat f(x)\big) + \sigma^2
$$

- $Y$: salida de un caso nuevo en $x$; $\hat f(x)$: predicción del modelo aprendido; $f(x)$: valor verdadero.
- $\mathbb{E}[\hat f(x)]$: predicción promedio sobre muestras; $\operatorname{Var}(\hat f(x))$: su varianza; $\sigma^2$: varianza del ruido.
:::

:::formula[Sesgo y varianza con m modelos]
$$
\widehat{\text{sesgo}} = \bar y - f(x_0), \qquad \widehat{\operatorname{Var}} = \frac{1}{m}\sum_{k=1}^{m} (\hat y_k - \bar y)^2
$$

- $\hat y_k$: predicción del modelo $k$ en $x_0$; $\bar y$: su promedio; $m$: número de modelos.
:::

:::formula[Error cuadrático medio de las predicciones]
$$
\frac{1}{m}\sum_{k=1}^{m} (\hat y_k - f(x_0))^2 = \widehat{\text{sesgo}}^2 + \widehat{\operatorname{Var}}
$$

- Identidad exacta para cualquier conjunto de predicciones $\hat y_1, \dots, \hat y_m$.
:::

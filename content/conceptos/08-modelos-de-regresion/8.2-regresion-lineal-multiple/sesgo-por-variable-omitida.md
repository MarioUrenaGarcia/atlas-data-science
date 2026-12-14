---
id: sesgo-por-variable-omitida
titulo: Sesgo por variable omitida
titulo_en: Omitted variable bias
alias:
  - sesgo de variable omitida
  - sesgo por omisión
modulo: 8
submodulo: '8.2'
orden: 31
nivel: intermedio
prerrequisitos:
  - regresion-lineal-multiple-en-forma-matricial
  - interpretacion-de-coeficientes
relaciones:
  - tipo: relacionado
    id: correlacion-espuria
etiquetas:
  - sesgo
  - especificación del modelo
  - confusión
  - causalidad
resumen: >
  Al dejar fuera del modelo una variable que afecta a la respuesta y está correlacionada con un predictor
  incluido, el coeficiente de ese predictor absorbe parte del efecto omitido: β₁ + β₂δ en lugar de β₁.
formula: '\mathbb{E}[\tilde\beta_1] = \beta_1 + \beta_2\,\delta, \quad \delta = \frac{\operatorname{Cov}(x_1, x_2)}{\operatorname{Var}(x_1)}'
visualizacion:
  componente: RegressionPlayground
  parametros:
    modo: variable-omitida
    valores:
      rho: 0.6
      beta2: 1.5
      n: 50
referencias:
  - clave: angrist-pischke
  - clave: james-isl
publicado: true
---

## Intuición

Un estudio de salud regresa la presión arterial contra el número de tazas de café al día y encuentra una pendiente grande. Pero quienes toman más café también fuman más, y el tabaquismo eleva la presión por su cuenta. Si el tabaquismo no está en el modelo, la regresión no tiene forma de separar los dos efectos: atribuye al café todo lo que en los datos se mueve junto con el café, incluida la parte que en realidad viene del cigarro.

Eso es el **sesgo por variable omitida**. Aparece cuando la variable que falta cumple dos condiciones a la vez: afecta a la respuesta y está correlacionada con un predictor incluido. Si falta cualquiera de las dos, no hay sesgo. El tamaño del sesgo es el producto de ambas cosas: cuánto afecta la variable omitida a la respuesta por cuánto se mueve junto con el predictor. Agregar más datos no lo corrige: el coeficiente converge, con toda precisión, al valor equivocado.

## Definición

Suponga que el modelo verdadero es

$$y = \beta_0 + \beta_1 x_1 + \beta_2 x_2 + \varepsilon,$$

donde $y$ es la respuesta, $x_1$ y $x_2$ son predictores, $\beta_0, \beta_1, \beta_2$ los coeficientes y $\varepsilon$ un error con media cero no correlacionado con $x_1$ ni con $x_2$. Si se ajusta la regresión corta de $y$ sobre $x_1$ sola, su pendiente $\tilde\beta_1$ cumple

$$\mathbb{E}[\tilde\beta_1 \mid x_1] = \beta_1 + \beta_2\,\hat\delta, \qquad \hat\delta = \frac{\sum_i (x_{1i} - \bar x_1)(x_{2i} - \bar x_2)}{\sum_i (x_{1i} - \bar x_1)^2},$$

donde $\hat\delta$ es la pendiente de la regresión auxiliar de $x_2$ sobre $x_1$ y $\bar x_1, \bar x_2$ las medias muestrales. El sesgo es $\beta_2\hat\delta$; en la población, $\delta = \operatorname{Cov}(x_1, x_2)/\operatorname{Var}(x_1)$. Con varios predictores incluidos, la fórmula se extiende a $\mathbb{E}[\tilde{\boldsymbol\beta}_1] = \boldsymbol\beta_1 + (\mathbf{X}_1^\top\mathbf{X}_1)^{-1}\mathbf{X}_1^\top\mathbf{X}_2\,\boldsymbol\beta_2$, donde $\mathbf{X}_1$ contiene los predictores incluidos y $\mathbf{X}_2$ los omitidos.

## Cómo usar la visualización

Cada muestra genera $x_1$ y $x_2$ estandarizados con correlación $\rho$, de modo que $\delta = \rho$, y la respuesta con $\beta_1 = 1$. El panel izquierdo muestra la última muestra, con los puntos de $x_2 > 0$ en otro color, la recta de la regresión corta y la de la larga. El panel derecho acumula las pendientes de $x_1$ en ambas regresiones; la marca sobre la fila corta es su valor esperado $\beta_1 + \beta_2\rho$.

Pon $\rho = 0$ y observa que ambas nubes se centran en 1. Cambia el signo de $\beta_2$ y observa que el sesgo cambia de dirección. Aumenta $n$: las nubes se angostan, pero la corta sigue lejos de 1.

## Ejemplo

En el estudio de café y presión, suponga que el modelo verdadero es $y = 110 + 1\,x_1 + 6\,x_2$, con $y$ en mmHg, $x_1$ tazas de café al día y $x_2$ cajetillas de cigarros al día. En la muestra, la regresión de cajetillas sobre tazas tiene pendiente $\hat\delta = 0.5$.

1. Efecto directo del café: $\beta_1 = 1$ mmHg por taza.
2. Efecto del tabaquismo: $\beta_2 = 6$ mmHg por cajetilla.
3. Sesgo: $\beta_2\hat\delta = 6 \times 0.5 = 3$ mmHg por taza.
4. La regresión corta estima en promedio $1 + 3 = 4$ mmHg por taza: cuatro veces el efecto real.
5. Si el tabaquismo no estuviera relacionado con el café ($\hat\delta = 0$), la regresión corta sería insesgada aunque omitiera una variable importante.

:::figura[Sesgo hacia arriba: con correlación 0.5 y efecto omitido 2, la regresión corta se centra en 1.96, cerca del valor esperado 1 + 2 × 0.5 = 2, mientras la larga queda en 0.99.]{componente="RegressionPlayground"}
```yaml
modo: variable-omitida
valores:
  rho: 0.5
  beta2: 2
  n: 50
```
:::

## Propiedades

- **Dos condiciones necesarias:** $\beta_2 \neq 0$ y $\delta \neq 0$; si una es cero, no hay sesgo.
- **Dirección:** el signo del sesgo es el signo de $\beta_2\,\delta$.
- **No desaparece con $n$:** $\tilde\beta_1$ es inconsistente; converge a $\beta_1 + \beta_2\delta$.
- **Varianza:** la regresión corta puede tener menor varianza que la larga, porque no paga el costo de la multicolinealidad; hay un compromiso entre sesgo y varianza.
- **Variables omitidas sin correlación:** omitir una variable no correlacionada no sesga, pero aumenta la varianza del error y reduce la precisión.

:::figura[Sin correlación no hay sesgo: con ρ = 0 y el mismo efecto omitido, las dos nubes se centran cerca de 1 (0.97 y 1.00); la corta solo es más dispersa.]{componente="RegressionPlayground"}
```yaml
modo: variable-omitida
valores:
  rho: 0
  beta2: 1.5
  n: 50
```
:::

## Errores comunes

- **Creer que un $R^2$ alto descarta el sesgo.** El ajuste puede ser bueno y el coeficiente estar sesgado.
- **Pensar que más datos lo corrigen.** Solo hacen más precisa la estimación equivocada.
- **Agregar cualquier variable disponible.** Incluir una variable que es consecuencia del predictor (un mediador o un colisionador) también distorsiona el coeficiente; la decisión requiere un argumento causal.
- **Interpretar un coeficiente cercano a cero como ausencia de efecto.** Un sesgo de signo contrario puede cancelar un efecto real.

:::figura[Efecto oculto: con ρ = 0.6 y efecto omitido -1.5, el sesgo es -0.9 y la regresión corta se centra en 0.06, casi cero, aunque el efecto verdadero de x₁ es 1.]{componente="RegressionPlayground"}
```yaml
modo: variable-omitida
valores:
  rho: 0.6
  beta2: -1.5
  n: 50
```
:::

## Conexiones

El sesgo por variable omitida explica por qué la [[interpretacion-de-coeficientes]] en la [[regresion-lineal-multiple-en-forma-matricial]] es "manteniendo constantes los demás predictores" y no un efecto total. Está detrás de muchas [[correlacion-espuria|correlaciones espurias]], se relaciona con la [[multicolinealidad]] por el compromiso entre sesgo y varianza del [[dilema-sesgo-varianza]], y comparte con el [[error-de-medicion-en-las-variables-explicativas]] el problema de un predictor correlacionado con el error.

## Formulario

:::formula[Modelo verdadero]
$$
y = \beta_0 + \beta_1 x_1 + \beta_2 x_2 + \varepsilon
$$

- $y$: respuesta.
- $x_1$: predictor incluido.
- $x_2$: predictor omitido.
- $\beta_0, \beta_1, \beta_2$: coeficientes verdaderos.
- $\varepsilon$: error con media cero.
:::

:::formula[Valor esperado de la pendiente corta]
$$
\mathbb{E}[\tilde\beta_1 \mid x_1] = \beta_1 + \beta_2\,\hat\delta
$$

- $\tilde\beta_1$: pendiente de la regresión de $y$ sobre $x_1$ sola.
- $\hat\delta$: pendiente de la regresión de $x_2$ sobre $x_1$.
:::

:::formula[Pendiente auxiliar]
$$
\hat\delta = \frac{\sum_i (x_{1i} - \bar x_1)(x_{2i} - \bar x_2)}{\sum_i (x_{1i} - \bar x_1)^2}
$$

- $x_{1i}, x_{2i}$: valores de los predictores en la observación $i$.
- $\bar x_1, \bar x_2$: medias muestrales.
:::

:::formula[Forma matricial]
$$
\mathbb{E}[\tilde{\boldsymbol\beta}_1] = \boldsymbol\beta_1 + (\mathbf{X}_1^\top\mathbf{X}_1)^{-1}\mathbf{X}_1^\top\mathbf{X}_2\,\boldsymbol\beta_2
$$

- $\mathbf{X}_1$: matriz de los predictores incluidos.
- $\mathbf{X}_2$: matriz de los predictores omitidos.
- $\boldsymbol\beta_1, \boldsymbol\beta_2$: coeficientes verdaderos de cada grupo.
:::

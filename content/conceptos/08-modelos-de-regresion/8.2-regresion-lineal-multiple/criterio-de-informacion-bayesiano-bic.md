---
id: criterio-de-informacion-bayesiano-bic
titulo: Criterio de información bayesiano (BIC)
titulo_en: Bayesian information criterion
alias:
  - BIC
  - criterio de Schwarz
  - SBC
modulo: 8
submodulo: '8.2'
orden: 36
nivel: intermedio
prerrequisitos:
  - criterio-de-informacion-de-akaike-aic
etiquetas:
  - selección de modelos
  - verosimilitud
  - inferencia bayesiana
  - consistencia
resumen: >
  Compara modelos con BIC = -2 log L + k log n: cobra log n por parámetro, más que el AIC desde n = 8, y
  aproxima la probabilidad posterior de cada modelo; con suficientes datos elige el modelo verdadero.
formula: '\operatorname{BIC} = -2\log\hat L + k\log n'
visualizacion:
  componente: RegressionPlayground
  parametros:
    modo: bic
    valores:
      n: 200
      efecto: 0.6
      rho: 0.3
referencias:
  - clave: hastie-esl
  - clave: gelman-bda
  - clave: wasserman
publicado: true
---

## Intuición

Un laboratorio de genética busca cuáles de seis marcadores explican la estatura de una variedad de trigo, convencido de que solo unos pocos tienen efecto real. Aquí el objetivo no es predecir lo mejor posible, sino identificar los marcadores correctos. Un criterio que agrega marcadores de ruido "por si acaso" produce hallazgos falsos.

El **BIC** cobra más caro cada parámetro, $\log n$ en lugar de 2, y el cobro crece con el tamaño de muestra. La idea viene de la estadística bayesiana: el BIC aproxima qué tan probable es cada modelo después de ver los datos. Un parámetro extra tiene que ganarse su lugar con una mejora del ajuste que crezca con los datos, y un parámetro de ruido, cuya mejora no crece, termina por quedar fuera. Por eso, con suficientes datos y si el modelo verdadero está entre los candidatos, el BIC lo encuentra casi siempre. El precio es que con pocos datos puede quedarse corto y omitir efectos reales pero pequeños.

## Definición

Para un modelo con $k$ parámetros, $n$ observaciones y log-verosimilitud maximizada $\log\hat L$,

$$\operatorname{BIC} = -2\log\hat L + k\log n.$$

Se elige el modelo de menor BIC. En regresión lineal normal, salvo constantes, $\operatorname{BIC} = n\log(\text{SCR}/n) + k\log n$, donde SCR es la suma de cuadrados residual.

**Justificación:** con probabilidades previas iguales para los modelos y priors suaves sobre los parámetros, la aproximación de Laplace a la verosimilitud marginal da

$$\log P(\text{datos} \mid \mathcal{M}) = -\tfrac{1}{2}\operatorname{BIC} + O(1),$$

donde $\mathcal{M}$ es el modelo y $O(1)$ un término acotado al crecer $n$. Así, $e^{-\operatorname{BIC}/2}$ es proporcional, aproximadamente, a la probabilidad posterior de cada modelo, y la diferencia de BIC entre dos modelos aproxima $-2$ veces el logaritmo del factor de Bayes.

## Cómo usar la visualización

Cada muestra tiene seis predictores candidatos, de los cuales $x_1$, $x_2$ y $x_3$ tienen efecto real. Se ajustan los 64 modelos y se elige el de menor BIC. El panel izquierdo muestra el BIC de los modelos de la última muestra, y el derecho cuenta cuántos predictores tuvo el modelo elegido en cada muestra, con el tamaño verdadero resaltado. El panel de valores compara con el AIC y el $C_p$.

Aumenta $n$ y observa que la barra del tamaño verdadero concentra casi todas las muestras, mientras que el AIC sigue agregando ruido. Reduce $n$ y la escala de los efectos y observa que el BIC empieza a quedarse corto antes que el AIC.

## Ejemplo

Con $n = 100$ y los mismos modelos que en el ejemplo del AIC: el modelo A tiene $k = 3$ y SCR = 400; el B, $k = 5$ y SCR = 380. La penalización por parámetro es $\log 100 = 4.605$.

1. A: $\text{BIC} = 100\log 4 + 3(4.605) = 138.63 + 13.82 = 152.45$.
2. B: $\text{BIC} = 100\log 3.8 + 5(4.605) = 133.50 + 23.03 = 156.53$.
3. Diferencia: $156.53 - 152.45 = 4.08$ a favor de A, el modelo más simple.
4. Probabilidad posterior aproximada de A frente a B: $1/(1 + e^{-4.08/2}) = 0.88$.
5. El AIC prefería B por poco; el BIC, que cobra 4.6 por parámetro, prefiere A con claridad.

:::figura[Pocos datos: con n = 30, el BIC elige el modelo verdadero en 23 % de las 40 muestras iniciales y le falta algún predictor real en 70 %.]{componente="RegressionPlayground"}
```yaml
modo: bic
valores:
  n: 30
  efecto: 0.6
  rho: 0.3
```
:::

## Propiedades

- **Consistente:** si el modelo verdadero está entre los candidatos, la probabilidad de elegirlo tiende a 1 cuando $n \to \infty$.
- **Más parsimonioso que el AIC:** $\log n > 2$ para $n \ge 8$, así que elige modelos iguales o más chicos.
- **No eficiente para predecir:** cuando ningún candidato es el verdadero, puede elegir modelos demasiado simples para predecir bien.
- **Aproximación gruesa:** ignora la forma de las priors; la verosimilitud marginal exacta puede diferir bastante con $n$ chico.

:::figura[Muchos datos: con n = 400, el BIC acierta exactamente en 100 % de las 40 muestras iniciales, mientras el AIC lo hace en 68 %.]{componente="RegressionPlayground"}
```yaml
modo: bic
valores:
  n: 400
  efecto: 0.6
  rho: 0.3
```
:::

## Errores comunes

- **Pensar que "bayesiano" requiere especificar priors.** El BIC es una aproximación que no las usa explícitamente.
- **Usar el BIC para predecir cuando ningún modelo es el verdadero.** El AIC o la validación cruzada suelen predecir mejor.
- **Usar como $n$ el número de parámetros o de grupos.** Es el número de observaciones; en datos agrupados la elección de $n$ es delicada.
- **Comparar BIC de modelos ajustados a datos distintos.** Igual que el AIC, solo se comparan modelos con la misma respuesta y las mismas filas.

:::figura[Efectos chicos: con la escala de los efectos en 0.3 y n = 120, al modelo que elige el BIC le falta algún predictor real en 90 % de las 40 muestras iniciales; para predecir, quedarse corto también cuesta.]{componente="RegressionPlayground"}
```yaml
modo: bic
valores:
  n: 120
  efecto: 0.3
  rho: 0.3
```
:::

## Conexiones

El BIC modifica el [[criterio-de-informacion-de-akaike-aic]] con una penalización que crece con $n$, aproxima la [[log-verosimilitud]] marginal de la estadística bayesiana y se usa como criterio en la [[seleccion-del-mejor-subconjunto]] y en la [[seleccion-de-variables-hacia-adelante-hacia-atras-y-por-pasos]]. Junto con el [[cp-de-mallows]] y el AIC, representa una postura distinta en el [[dilema-sesgo-varianza]].

## Formulario

:::formula[BIC]
$$
\operatorname{BIC} = -2\log\hat L + k\log n
$$

- $\hat L$: verosimilitud maximizada.
- $k$: número de parámetros estimados.
- $n$: número de observaciones.
:::

:::formula[BIC en regresión lineal normal]
$$
\operatorname{BIC} = n\log\frac{\text{SCR}}{n} + k\log n + \text{constante}
$$

- $\text{SCR}$: suma de cuadrados residual.
:::

:::formula[Aproximación a la verosimilitud marginal]
$$
\log P(\text{datos} \mid \mathcal{M}) = -\tfrac{1}{2}\operatorname{BIC} + O(1)
$$

- $\mathcal{M}$: modelo.
- $O(1)$: término acotado al crecer $n$.
:::

:::formula[Probabilidad posterior aproximada]
$$
P(\mathcal{M}_m \mid \text{datos}) \approx \frac{e^{-\operatorname{BIC}_m/2}}{\sum_j e^{-\operatorname{BIC}_j/2}}
$$

- $\operatorname{BIC}_m$: BIC del modelo $m$.
- $j$: índice de los modelos comparados, con probabilidades previas iguales.
:::

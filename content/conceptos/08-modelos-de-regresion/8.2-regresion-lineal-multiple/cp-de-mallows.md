---
id: cp-de-mallows
titulo: Cp de Mallows
titulo_en: Mallows' Cp
alias:
  - Cp
  - estadístico Cp
  - criterio de Mallows
modulo: 8
submodulo: '8.2'
orden: 37
nivel: intermedio
prerrequisitos:
  - seleccion-del-mejor-subconjunto
relaciones:
  - tipo: relacionado
    id: criterio-de-informacion-de-akaike-aic
etiquetas:
  - selección de modelos
  - error de predicción
  - sesgo
  - regresión lineal
resumen: >
  Estima el error cuadrático total de predicción de un submodelo en unidades de σ²: Cp = SCR/σ̂² - n + 2p.
  Un modelo sin sesgo tiene Cp cercano a su número de coeficientes p.
formula: 'C_p = \frac{\text{SCR}_p}{\hat\sigma^2} - n + 2p'
visualizacion:
  componente: RegressionPlayground
  parametros:
    modo: cp
    valores:
      n: 60
      efecto: 0.6
      rho: 0.3
referencias:
  - clave: james-isl
    capitulo: '6.1'
  - clave: hastie-esl
publicado: true
---

## Intuición

Una planta de cemento predice la resistencia a la compresión con cinco variables de la mezcla y quiere un modelo más corto que use solo las indispensables. Quitar variables tiene dos efectos opuestos. Si la variable quitada importaba, el modelo queda sesgado y sus predicciones se desvían de forma sistemática. Si no importaba, el modelo gana precisión, porque estima menos coeficientes y cada uno con menos ruido.

El **$C_p$ de Mallows** pone ambos efectos en una sola cuenta: estima el error total de predicción del submodelo, sesgo más varianza, medido en unidades de la varianza del error. La varianza se cobra con $2p$, dos veces el número de coeficientes. El sesgo se detecta comparando la suma de cuadrados residual del submodelo con la que se esperaría si no tuviera sesgo. La lectura es directa: un modelo sin sesgo tiene $C_p$ cercano a $p$; uno con $C_p$ muy por encima de $p$ está omitiendo algo importante.

## Definición

Sea un modelo completo con todos los predictores candidatos, del que se obtiene $\hat\sigma^2 = \text{SCR}_{\text{completo}}/(n - p_{\text{completo}})$, con $n$ el número de observaciones y $p_{\text{completo}}$ su número de coeficientes. Para un submodelo con $p$ coeficientes (el intercepto incluido) y suma de cuadrados residual $\text{SCR}_p$,

$$C_p = \frac{\text{SCR}_p}{\hat\sigma^2} - n + 2p.$$

$C_p$ estima $\Gamma_p = \frac{1}{\sigma^2}\sum_{i=1}^{n}\mathbb{E}\big[(\hat y_i - \mu_i)^2\big]$, el error cuadrático total de los valores ajustados respecto a las medias verdaderas $\mu_i$, en unidades de $\sigma^2$, la varianza del error. Si el submodelo no tiene sesgo, $\mathbb{E}[\text{SCR}_p] = (n - p)\sigma^2$ y $\Gamma_p = p$, así que $C_p \approx p$. Se elige el submodelo de menor $C_p$, o uno con pocos coeficientes y $C_p \le p$.

Una forma equivalente usada en algunos textos es $C_p' = \frac{1}{n}(\text{SCR}_p + 2p\hat\sigma^2)$, que da el mismo orden entre modelos.

## Cómo usar la visualización

Cada muestra tiene seis predictores candidatos, de los cuales $x_1$, $x_2$ y $x_3$ tienen efecto real; $\hat\sigma^2$ sale del modelo con los seis. El panel izquierdo muestra el $C_p$ de los modelos de la última muestra con la recta $C_p = p$: los modelos sesgados quedan muy por encima, y los que contienen a los tres reales quedan cerca de la recta. El panel derecho cuenta cuántos predictores tuvo el modelo de menor $C_p$ en cada muestra.

Observa que el modelo completo cae exactamente en la recta. Aumenta $n$ y compara la tasa de aciertos con la del AIC en el panel de valores: son casi iguales.

## Ejemplo

Con $n = 40$ mezclas y cinco predictores, el modelo completo tiene $p = 6$ y da $\hat\sigma^2 = 2.0$.

1. Submodelo con $p = 3$ y SCR = 78: $C_p = 78/2 - 40 + 6 = 5.0$, mayor que $p = 3$: hay indicios de sesgo.
2. Submodelo con $p = 4$ y SCR = 70: $C_p = 35 - 40 + 8 = 3.0$, menor que $p = 4$: sin indicios de sesgo.
3. Modelo completo: $\text{SCR} = 2.0 \times 34 = 68$ y $C_p = 34 - 40 + 12 = 6 = p$, como siempre.
4. El submodelo de $p = 4$ tiene el menor $C_p$ y se elige.

:::figura[Cp con pocos datos: con n = 40, el modelo de menor Cp es exactamente el verdadero en 33 % de las 40 muestras iniciales.]{componente="RegressionPlayground"}
```yaml
modo: cp
valores:
  n: 40
  efecto: 0.6
  rho: 0.3
```
:::

## Propiedades

- **Modelo completo:** siempre tiene $C_p = p_{\text{completo}}$ exactamente.
- **Equivalencia con el AIC:** con $\sigma^2$ conocida, el $C_p$ y el AIC de un modelo lineal normal ordenan los modelos igual; en la práctica eligen casi siempre lo mismo.
- **Depende del modelo completo:** si el modelo completo omite variables importantes, $\hat\sigma^2$ está inflada y el criterio favorece modelos chicos.
- **Requiere $n > p_{\text{completo}}$** para estimar $\hat\sigma^2$.

:::figura[Igual que el AIC: con n = 200, el Cp elige el modelo verdadero en 50 % de las 40 muestras iniciales y el AIC en 50 %.]{componente="RegressionPlayground"}
```yaml
modo: cp
valores:
  n: 200
  efecto: 0.6
  rho: 0.3
```
:::

## Errores comunes

- **Elegir siempre el modelo con $C_p$ más cercano a $p$.** El modelo completo cumple $C_p = p$ trivialmente; se busca un $C_p$ bajo con pocos coeficientes.
- **Olvidar que $p$ incluye el intercepto.** Contarlo o no desplaza la recta de referencia.
- **Usar $\hat\sigma^2$ del propio submodelo.** Debe venir de un modelo que se crea sin sesgo, normalmente el completo.
- **Aplicarlo fuera de la regresión lineal con errores de varianza constante.** Para otros modelos se usan AIC o validación cruzada.

:::figura[Efectos débiles: con la escala de los efectos en 0.3, al modelo de menor Cp le falta algún predictor real en 90 % de las 40 muestras iniciales.]{componente="RegressionPlayground"}
```yaml
modo: cp
valores:
  n: 60
  efecto: 0.3
  rho: 0.3
```
:::

## Conexiones

El $C_p$ de Mallows es el criterio clásico de la [[seleccion-del-mejor-subconjunto]] en regresión lineal, equivale al [[criterio-de-informacion-de-akaike-aic]] con varianza conocida y es más permisivo que el [[criterio-de-informacion-bayesiano-bic]]. Separa el error de predicción en sesgo y varianza, como el [[dilema-sesgo-varianza]], y puede guiar la [[seleccion-de-variables-hacia-adelante-hacia-atras-y-por-pasos]].

## Formulario

:::formula[Cp de Mallows]
$$
C_p = \frac{\text{SCR}_p}{\hat\sigma^2} - n + 2p
$$

- $\text{SCR}_p$: suma de cuadrados residual del submodelo.
- $\hat\sigma^2$: varianza del error estimada con el modelo completo.
- $n$: número de observaciones.
- $p$: número de coeficientes del submodelo, el intercepto incluido.
:::

:::formula[Varianza del modelo completo]
$$
\hat\sigma^2 = \frac{\text{SCR}_{\text{completo}}}{n - p_{\text{completo}}}
$$

- $\text{SCR}_{\text{completo}}$: suma de cuadrados residual con todos los predictores.
- $p_{\text{completo}}$: número de coeficientes del modelo completo.
:::

:::formula[Cantidad que estima]
$$
\Gamma_p = \frac{1}{\sigma^2}\sum_{i=1}^{n}\mathbb{E}\big[(\hat y_i - \mu_i)^2\big]
$$

- $\hat y_i$: valor ajustado por el submodelo.
- $\mu_i$: media verdadera de la respuesta en la observación $i$.
- $\sigma^2$: varianza del error.
:::

:::formula[Referencia sin sesgo]
$$
\mathbb{E}[\text{SCR}_p] = (n - p)\,\sigma^2 \;\Rightarrow\; C_p \approx p
$$

- $\text{SCR}_p$: suma de cuadrados residual de un submodelo sin sesgo.
:::

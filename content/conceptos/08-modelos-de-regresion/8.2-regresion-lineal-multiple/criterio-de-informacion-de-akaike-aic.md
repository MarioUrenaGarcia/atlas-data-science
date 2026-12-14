---
id: criterio-de-informacion-de-akaike-aic
titulo: Criterio de información de Akaike (AIC)
titulo_en: Akaike information criterion
alias:
  - AIC
  - criterio de Akaike
modulo: 8
submodulo: '8.2'
orden: 35
nivel: intermedio
prerrequisitos:
  - log-verosimilitud
  - seleccion-del-mejor-subconjunto
relaciones:
  - tipo: relacionado
    id: divergencia-de-kullback-leibler
etiquetas:
  - selección de modelos
  - verosimilitud
  - teoría de la información
  - predicción
resumen: >
  Compara modelos con AIC = -2 log L + 2k: premia el ajuste y cobra 2 por cada parámetro. Estima la pérdida
  de información frente al proceso real y busca el modelo que mejor predeciría datos nuevos.
formula: '\operatorname{AIC} = -2\log\hat L + 2k'
visualizacion:
  componente: RegressionPlayground
  parametros:
    modo: aic
    valores:
      n: 60
      efecto: 0.6
      rho: 0.3
referencias:
  - clave: hastie-esl
  - clave: mcelreath
  - clave: wasserman
publicado: true
---

## Intuición

Una aseguradora compara dos modelos para el monto de los siniestros: uno con tres variables y otro con cinco. El de cinco siempre ajusta un poco mejor a los datos históricos, porque tiene más perillas que mover. La pregunta útil no es cuál se parece más al pasado, sino cuál predecirá mejor los siniestros del próximo año.

El **AIC** responde con una corrección: toma la medida de ajuste, menos dos veces la log-verosimilitud, y le suma 2 por cada parámetro. Esa suma no es arbitraria. Akaike demostró que el ajuste a los propios datos es optimista en aproximadamente un parámetro por cada parámetro estimado, y que corregir ese optimismo da una estimación de qué tan bien predecirá el modelo datos nuevos. El modelo con menor AIC es el que se espera que pierda menos información al aproximar el proceso real. Un parámetro extra entra al modelo si mejora la log-verosimilitud en más de una unidad.

## Definición

Para un modelo con $k$ parámetros estimados por máxima verosimilitud y log-verosimilitud maximizada $\log\hat L$,

$$\operatorname{AIC} = -2\log\hat L + 2k.$$

Entre varios modelos ajustados a los mismos datos se elige el de menor AIC. En regresión lineal con errores normales, $n$ observaciones y suma de cuadrados residual SCR,

$$\operatorname{AIC} = n\log\frac{\text{SCR}}{n} + 2k + n(1 + \log 2\pi),$$

donde $k$ cuenta los coeficientes y la varianza del error; la última suma es constante entre modelos y puede omitirse.

**Justificación:** $\operatorname{AIC}/(2n)$ estima, salvo constantes, la divergencia de Kullback-Leibler esperada entre el proceso que generó los datos y el modelo ajustado, evaluada en datos nuevos. La corrección $2k$ es el sesgo de la log-verosimilitud dentro de la muestra cuando el modelo es correcto y $n$ es grande. Con muestras chicas se usa $\operatorname{AIC}_c = \operatorname{AIC} + \frac{2k(k + 1)}{n - k - 1}$.

## Cómo usar la visualización

Cada muestra tiene seis predictores candidatos, de los cuales $x_1$, $x_2$ y $x_3$ tienen efecto real. Se ajustan los 64 modelos y se elige el de menor AIC. El panel izquierdo muestra el AIC de los 64 modelos de la última muestra, con el elegido y el verdadero marcados. El panel derecho cuenta cuántos predictores tuvo el modelo elegido en cada muestra; la barra del tamaño verdadero, 3, va resaltada. El panel de valores compara la tasa de aciertos con la del BIC y la del $C_p$.

Aumenta $n$ y observa que el AIC sigue eligiendo modelos con predictores de más en una fracción estable de las muestras. Reduce la escala de los efectos y observa que empiezan a faltar predictores reales.

## Ejemplo

Con $n = 100$ siniestros, el modelo A tiene $k = 3$ y SCR = 400; el modelo B tiene $k = 5$ y SCR = 380.

1. A: $\text{AIC} = 100\log(400/100) + 2(3) = 138.63 + 6 = 144.63$.
2. B: $\text{AIC} = 100\log(380/100) + 2(5) = 133.50 + 10 = 143.50$.
3. Diferencia: $\Delta = 144.63 - 143.50 = 1.13$ a favor de B.
4. Pesos de Akaike: $w \propto e^{-\Delta/2}$; B recibe $1/(1 + e^{-0.565}) = 0.64$ y A, 0.36.
5. Una diferencia de 1.13 es pequeña: ambos modelos tienen respaldo, y B gana solo porque los dos parámetros extra reducen la SCR en 5 %.

:::figura[Con n = 200: el AIC elige exactamente el modelo verdadero en 60 % de las 40 muestras iniciales y agrega predictores de ruido en 35 %.]{componente="RegressionPlayground"}
```yaml
modo: aic
valores:
  n: 200
  efecto: 0.6
  rho: 0.3
```
:::

## Propiedades

- **Eficiente para predecir:** cuando ningún modelo candidato es el verdadero, el AIC elige asintóticamente el que minimiza el error de predicción.
- **No consistente:** aunque el modelo verdadero esté entre los candidatos, la probabilidad de elegir uno con parámetros de más no tiende a cero; con un predictor de ruido, se incluye con probabilidad cercana a $P(\chi^2_1 > 2) \approx 0.16$.
- **Solo diferencias:** el valor absoluto no significa nada; se comparan diferencias entre modelos ajustados a los mismos datos.
- **Equivalencias:** en regresión lineal con varianza conocida coincide con el $C_p$ de Mallows, y asintóticamente con la validación cruzada dejando uno fuera.

:::figura[Con n = 400: aun con muchos datos, el AIC agrega predictores de ruido en 38 % de las 40 muestras iniciales; acierta exactamente en 63 %.]{componente="RegressionPlayground"}
```yaml
modo: aic
valores:
  n: 400
  efecto: 0.6
  rho: 0.3
```
:::

## Errores comunes

- **Comparar AIC de modelos con respuestas distintas.** Un modelo para $y$ y otro para $\log y$, o ajustados a distintas filas, no son comparables.
- **Leer el AIC como prueba de hipótesis.** No da valores $p$; las diferencias menores de 2 indican modelos con respaldo similar.
- **Esperar que encuentre el modelo verdadero.** Busca el mejor para predecir, y por eso tolera parámetros de más.
- **Usar AIC con $n$ chico y muchos parámetros.** Subestima el optimismo; se usa $\operatorname{AIC}_c$.

:::figura[Efectos débiles: con la escala de los efectos en 0.3 y n = 60, al modelo elegido le falta algún predictor real en 58 % de las 40 muestras iniciales.]{componente="RegressionPlayground"}
```yaml
modo: aic
valores:
  n: 60
  efecto: 0.3
  rho: 0.3
```
:::

## Conexiones

El AIC corrige la [[log-verosimilitud]] por el número de parámetros y estima la [[divergencia-de-kullback-leibler]] frente al proceso real. Se usa como criterio en la [[seleccion-del-mejor-subconjunto]] y en la [[seleccion-de-variables-hacia-adelante-hacia-atras-y-por-pasos]], contrasta con el [[criterio-de-informacion-bayesiano-bic]] por su penalización más leve y coincide con el [[cp-de-mallows]] en regresión lineal. Su objetivo predictivo lo emparenta con la [[validacion-cruzada-k-fold]].

## Formulario

:::formula[AIC]
$$
\operatorname{AIC} = -2\log\hat L + 2k
$$

- $\hat L$: verosimilitud maximizada del modelo.
- $k$: número de parámetros estimados.
:::

:::formula[AIC en regresión lineal normal]
$$
\operatorname{AIC} = n\log\frac{\text{SCR}}{n} + 2k + n(1 + \log 2\pi)
$$

- $n$: número de observaciones.
- $\text{SCR}$: suma de cuadrados residual.
- $k$: número de coeficientes más uno por la varianza del error.
:::

:::formula[AIC corregido]
$$
\operatorname{AIC}_c = \operatorname{AIC} + \frac{2k(k + 1)}{n - k - 1}
$$

- $k$: número de parámetros.
- $n$: número de observaciones.
:::

:::formula[Pesos de Akaike]
$$
w_m = \frac{e^{-\Delta_m/2}}{\sum_{j} e^{-\Delta_j/2}}, \qquad \Delta_m = \operatorname{AIC}_m - \min_j \operatorname{AIC}_j
$$

- $\operatorname{AIC}_m$: AIC del modelo $m$.
- $\Delta_m$: diferencia con el menor AIC.
- $w_m$: peso relativo del modelo $m$.
:::

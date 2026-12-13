---
id: estimador-de-james-stein
titulo: Estimador de James-Stein
titulo_en: James-Stein estimator
alias:
  - James-Stein
  - estimador de Stein
  - James-Stein de parte positiva
modulo: 6
submodulo: '6.2'
orden: 36
nivel: avanzado
prerrequisitos:
  - paradoja-de-stein
etiquetas:
  - inferencia
  - contracción
  - bayes empírico
  - estimación simultánea
resumen: >
  Estima varias medias normales a la vez contrayendo las observaciones hacia un punto común con un factor
  calculado de los propios datos. Para tres o más medias tiene menor error cuadrático total que las observaciones.
formula: '\hat{\theta}_i^{\text{JS}} = m + \Big(1 - \frac{(p - 2)\,\sigma^2}{\sum_{j=1}^{p}(X_j - m)^2}\Big)(X_i - m)'
visualizacion:
  componente: ShrinkageLab
  parametros:
    modo: james-stein
    p: 10
    dispersion: 1
    objetivo: cero
referencias:
  - clave: wasserman
  - clave: hastie-esl
  - clave: gelman-bda
publicado: true
---

## Intuición

Una secretaría de educación tiene el puntaje medio de varias escuelas en una prueba, cada uno medido con error por el tamaño limitado de cada grupo. Las escuelas con puntajes extremos probablemente tuvieron, además de un buen o mal desempeño real, algo de suerte o mala suerte. El estimador de James-Stein corrige ese exceso acercando todos los puntajes hacia el promedio general.

Lo notable es que la intensidad de la corrección la deciden los datos. Si los puntajes están muy dispersos, la variación se debe sobre todo a diferencias reales y la contracción es leve. Si están apiñados, casi toda la variación es ruido y la contracción es fuerte. El factor de contracción mide la proporción de la dispersión observada que no se explica por el ruido.

## Definición

:::definicion[Estimador de James-Stein]
Sean $X_i \sim \mathcal{N}(\theta_i, \sigma^2)$ independientes, $i = 1, \dots, p$, con $\sigma^2$ conocida. Hacia un punto fijo $m$ (por ejemplo, 0) y con $p \ge 3$:
$$
\hat{\theta}_i^{\text{JS}} = m + \Big(1 - \frac{(p - 2)\,\sigma^2}{\sum_{j}(X_j - m)^2}\Big)(X_i - m).
$$
Hacia la media de las observaciones $\bar{X}$, con $p \ge 4$, se usa $p - 3$ en lugar de $p - 2$.
:::

La **versión de parte positiva** reemplaza el factor por $\max(0, \cdot)$, para que nunca invierta el signo de $X_i - m$, y tiene riesgo aún menor. Desde el punto de vista bayesiano empírico, si $\theta_i \sim \mathcal{N}(m, \tau^2)$, la media posterior contrae con factor $\tau^2/(\tau^2 + \sigma^2)$, y James-Stein estima ese factor con los datos.

:::nota[Qué significa cada símbolo]
- $X_i$: observación de la media $i$; $\theta_i$: media verdadera; $p$: número de medias.
- $\sigma^2$: varianza conocida de cada observación; $m$: punto hacia el que se contrae.
- $\hat{\theta}_i^{\text{JS}}$: estimación de James-Stein; $\bar{X}$: media de las $p$ observaciones.
- $\tau^2$: varianza de las medias verdaderas en el modelo bayesiano empírico.
:::

## Cómo usar la visualización

Diez medias verdaderas (círculos vacíos) con dispersión 1 alrededor de 0. En cada repetición se genera una observación ruidosa por media (gris) y su estimación de James-Stein de parte positiva (color), unidas por un segmento que muestra la contracción hacia la línea del objetivo. Las lecturas acumulan el error cuadrático total medio de ambas.

Experimentos sugeridos:

1. Reproducir: el error total medio de las observaciones se acerca a 10 y el de James-Stein queda claramente por debajo.
2. Subir la dispersión de las medias a 4: el factor se acerca a 1 y la ganancia se reduce.
3. Bajar la dispersión a 0: las medias son iguales, la contracción es fuerte y la ganancia, máxima.

## Ejemplo

Puntajes estandarizados de cinco escuelas, con $\sigma = 1$: 1.2, $-0.4$, 0.8, 2.0 y $-0.6$, contraídos hacia su media.

1. Media: $\bar{x} = 3.0/5 = 0.6$.
2. Desviaciones: 0.6, $-1.0$, 0.2, 1.4 y $-1.2$; suma de cuadrados $0.36 + 1 + 0.04 + 1.96 + 1.44 = 4.8$.
3. Factor (con $p - 3 = 2$): $1 - 2/4.8 = 0.583$.
4. Estimaciones: $0.6 + 0.583 \times$ desviación $= 0.95$, $0.02$, $0.72$, $1.42$ y $-0.10$.
5. La escuela con 2.0 baja a 1.42 y la de $-0.6$ sube a $-0.10$: los extremos se moderan.

:::figura[Cinco medias alrededor de 0.6 contraídas hacia la media de las observaciones, como en el ejemplo.]{componente="ShrinkageLab"}
```yaml
modo: james-stein
p: 5
dispersion: 1
centro: 0.6
objetivo: media
```
:::

## Propiedades

- **Domina a las observaciones** en error cuadrático total para $p \ge 3$ (hacia un punto fijo) o $p \ge 4$ (hacia la media).
- **Sesgado:** cada componente se desplaza hacia el objetivo.
- **El objetivo importa:** contraer hacia la media de las observaciones adapta el objetivo a los datos.
- **Mayor ganancia con muchas medias parecidas:** cuando $p$ es grande y las medias verdaderas están cerca entre sí.

:::figura[Medias alrededor de 6 contraídas hacia la media de las observaciones: al adaptar el objetivo, la ganancia reaparece.]{componente="ShrinkageLab"}
```yaml
modo: james-stein
p: 10
dispersion: 1
centro: 6
objetivo: media
```
:::

:::figura[Cuarenta medias poco dispersas: la contracción es fuerte y el error total baja mucho.]{componente="ShrinkageLab"}
```yaml
modo: james-stein
p: 40
dispersion: 0.5
```
:::

## Errores comunes

- **Usarlo para una sola media.** Con $p \le 2$ no hay ganancia uniforme.
- **Olvidar que $\sigma^2$ debe ser conocida o estimada con cuidado.** Si se sobreestima, el factor contrae de más; si se subestima, contrae de menos y la ganancia se pierde.
- **Esperar una gran mejora con medias muy distintas.** Si la dispersión real es grande frente al ruido, el factor se acerca a 1 y James-Stein casi coincide con las observaciones.

:::figura[Medias verdaderas muy dispersas: el factor es cercano a 1 y la mejora es pequeña.]{componente="ShrinkageLab"}
```yaml
modo: james-stein
p: 10
dispersion: 4
```
:::

## Conexiones

James-Stein es el estimador explícito de la [[paradoja-de-stein]] y el ejemplo central de los [[estimadores-de-contraccion]]. Su interpretación bayesiana empírica conecta con la distribución posterior de un modelo jerárquico. Se juzga con el [[error-cuadratico-medio]] total.

## Formulario

:::formula[James-Stein hacia un punto fijo]
$$
\hat{\theta}_i^{\text{JS}} = m + \Big(1 - \frac{(p - 2)\,\sigma^2}{\sum_j (X_j - m)^2}\Big)(X_i - m)
$$

- $\hat{\theta}_i^{\text{JS}}$: estimación de la media $i$; $X_i$: observación de la media $i$; $m$: punto fijo; $p \ge 3$: número de medias; $\sigma^2$: varianza de cada observación.
:::

:::formula[James-Stein hacia la media]
$$
\hat{\theta}_i = \bar{X} + \Big(1 - \frac{(p - 3)\,\sigma^2}{\sum_j (X_j - \bar{X})^2}\Big)(X_i - \bar{X})
$$

- $\hat{\theta}_i$: estimación de la media $i$; $X_i$: observaciones; $\bar{X}$: su media; $p \ge 4$: número de medias; $\sigma^2$: varianza de cada observación.
:::

:::formula[Parte positiva]
$$
\hat{\theta}_i^{\text{JS+}} = m + \max\Big(0,\ 1 - \frac{(p - 2)\,\sigma^2}{\sum_j (X_j - m)^2}\Big)(X_i - m)
$$

- $X_i$, $X_j$: observaciones; $m$: punto fijo; $p$: número de medias; $\sigma^2$: varianza de cada observación; el máximo con 0 impide que el factor sea negativo.
:::

:::formula[Factor bayesiano]
$$
\mathbb{E}[\theta_i \mid X_i] = m + \frac{\tau^2}{\tau^2 + \sigma^2}(X_i - m)
$$

- $\theta_i$: media verdadera; $X_i$: su observación; $m$: centro común; $\tau^2$: varianza de las medias verdaderas alrededor de $m$; $\sigma^2$: varianza de cada observación.
:::

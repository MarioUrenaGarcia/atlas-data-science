---
id: sobreajuste-en-regresion
titulo: Sobreajuste en regresión
titulo_en: Overfitting in regression
alias:
  - sobreajuste
  - overfitting
  - sobreparametrización
modulo: 8
submodulo: '8.3'
orden: 1
nivel: intermedio
prerrequisitos:
  - r-cuadrada-ajustada
relaciones:
  - tipo: caso-particular
    id: sobreajuste-y-subajuste
  - tipo: relacionado
    id: dilema-sesgo-varianza
etiquetas:
  - sobreajuste
  - error de predicción
  - regresión lineal
  - número de predictores
resumen: >
  Un modelo de regresión con demasiados predictores para el número de observaciones ajusta el ruido de la
  muestra: su error de entrenamiento baja hacia cero mientras su error en datos nuevos crece.
formula: '\mathbb{E}[\text{ECM}_{\text{nuevo}}] = \sigma^2\Big(1 + \frac{1}{n} + \frac{p}{n - p - 2}\Big)'
visualizacion:
  componente: RegularizationGeometry
  parametros:
    modo: sobreajuste
    valores:
      n: 30
      sigma: 1
      p: 27
referencias:
  - clave: hastie-esl
    capitulo: '7'
  - clave: james-isl
    capitulo: '6'
publicado: true
---

## Intuición

Un laboratorio quiere predecir el rendimiento de un cultivo con 30 parcelas medidas. Tiene a la mano decenas de variables: lluvia, temperatura, tipo de suelo, fecha de siembra y muchas más que en realidad no influyen. Si las mete todas en una regresión, el ajuste mejora siempre: cada variable nueva, aunque sea puro ruido, encuentra alguna coincidencia con las fluctuaciones aleatorias de esas 30 parcelas y la aprovecha.

Con tantas variables como parcelas, la regresión pasa exactamente por todos los puntos y el error de entrenamiento es cero. Pero esas coincidencias no se repiten en las parcelas del año siguiente. El modelo memorizó el ruido de la muestra, y en datos nuevos predice peor que un modelo con solo las tres variables que importan. Eso es el **sobreajuste**: buen desempeño aparente en los datos usados para ajustar, mal desempeño en los demás.

En regresión el fenómeno se puede medir con exactitud. Cada coeficiente estimado de más agrega varianza a las predicciones, y esa varianza crece sin límite cuando el número de predictores se acerca al número de observaciones.

## Definición

Sea un modelo lineal con intercepto y $p$ predictores ajustado por mínimos cuadrados con $n$ observaciones. El **error de entrenamiento** es $\text{ECM}_{\text{ent}} = \frac{1}{n}\sum_{i=1}^{n}(y_i - \hat y_i)^2$, el promedio de los residuos al cuadrado, y el **error de prueba** es el promedio de $(y_0 - \hat y_0)^2$ sobre observaciones nuevas $(\mathbf{x}_0, y_0)$ que no se usaron en el ajuste.

Hay **sobreajuste** cuando el modelo tiene más parámetros de los que los datos pueden estimar con precisión, de modo que el error de prueba es mucho mayor que el de entrenamiento y mayor que el de un modelo más simple.

Si el modelo contiene todos los predictores relevantes, los errores son independientes con varianza $\sigma^2$ y los predictores son normales independientes, entonces

$$\mathbb{E}[\text{ECM}_{\text{ent}}] = \sigma^2\,\frac{n - p - 1}{n}, \qquad \mathbb{E}[\text{ECM}_{\text{nuevo}}] = \sigma^2\Big(1 + \frac{1}{n} + \frac{p}{n - p - 2}\Big),$$

donde la segunda vale para $p < n - 2$. La diferencia entre ambas crece con $p$: la primera baja a cero y la segunda explota.

## Cómo usar la visualización

El panel izquierdo muestra el error cuadrático medio contra el número de predictores. Una serie de puntos es el error de entrenamiento y la otra el error en 200 observaciones nuevas, como indica la leyenda; las curvas punteadas son sus valores esperados. Solo los tres primeros predictores tienen efecto; los demás son ruido. Al reproducir se agrega un predictor por paso.

El panel derecho compara predicción y valor observado: los puntos llenos son de entrenamiento y los anillos de prueba. Con muchos predictores los puntos llenos se pegan a la diagonal y los anillos se dispersan.

Al aumentar $n$, el mínimo del error de prueba se vuelve más plano y la explosión se aleja. Al aumentar $\sigma$, el costo de cada predictor de ruido crece.

## Ejemplo

Con $n = 30$ parcelas, $\sigma = 1$ y el modelo correcto de $p = 3$ predictores:

1. Error de entrenamiento esperado: $1 \cdot \frac{30 - 3 - 1}{30} = 0.867$.
2. Error de prueba esperado: $1 \cdot \big(1 + \frac{1}{30} + \frac{3}{25}\big) = 1.153$.
3. Con $p = 20$ predictores, 17 de ellos de ruido: entrenamiento $\frac{9}{30} = 0.3$ y prueba $1 + 0.033 + \frac{20}{8} = 3.533$.
4. El modelo grande parece tres veces mejor en entrenamiento y es tres veces peor en datos nuevos.

:::figura[Modelo correcto: con n = 30 y los tres predictores reales, el error de prueba de la muestra es 0.979, cerca del esperado 1.153.]{componente="RegularizationGeometry"}
```yaml
modo: sobreajuste
valores:
  n: 30
  sigma: 1
  p: 3
```
:::

## Propiedades

- **El error de entrenamiento nunca sube** al agregar predictores: el modelo más grande contiene al más chico.
- **El error de prueba tiene forma de U:** baja mientras entran predictores relevantes (menos sesgo) y sube cuando entran irrelevantes (más varianza).
- **La varianza agregada depende de $p/n$:** con $n$ grande, unos cuantos predictores de ruido casi no dañan; con $p$ cerca de $n$, cualquier predictor extra es costoso.
- **Con $p + 1 = n$ el ajuste es exacto** y el error de entrenamiento es cero, sin importar qué predictores sean.

:::figura[Más datos: con n = 60, incluso 40 predictores dan un error de prueba de 1.854, la mitad de los 3.513 que dan 27 predictores con n = 30.]{componente="RegularizationGeometry"}
```yaml
modo: sobreajuste
valores:
  n: 60
  sigma: 1
  p: 40
```
:::

## Errores comunes

- **Juzgar un modelo por su R² de entrenamiento.** La $R^2$ nunca baja al agregar predictores y llega a 1 con $p = n - 1$; mide ajuste, no capacidad de predicción.
- **Creer que una variable sin efecto no hace daño.** Su coeficiente estimado no es cero y agrega ruido a cada predicción.
- **Evaluar con los mismos datos del ajuste.** El error de prueba debe medirse en observaciones que no participaron en la estimación.

:::figura[R² engañosa: con n = 15 y 12 predictores, la R² de entrenamiento es 0.998 mientras el error en datos nuevos es 5.946, seis veces el del modelo correcto.]{componente="RegularizationGeometry"}
```yaml
modo: sobreajuste
valores:
  n: 15
  sigma: 1
  p: 12
```
:::

## Conexiones

El sobreajuste en regresión es el caso lineal del [[sobreajuste-y-subajuste]] y una expresión del [[dilema-sesgo-varianza]]. La [[r-cuadrada-ajustada]] y los criterios de información intentan corregirlo penalizando el número de predictores; la [[regresion-ridge]] y la [[regresion-lasso]] lo atacan encogiendo los coeficientes en lugar de quitarlos.

## Formulario

:::formula[Error de entrenamiento]
$$
\text{ECM}_{\text{ent}} = \frac{1}{n}\sum_{i=1}^{n}(y_i - \hat y_i)^2
$$

- $n$: número de observaciones de entrenamiento.
- $y_i$: respuesta observada.
- $\hat y_i$: valor ajustado por el modelo.
:::

:::formula[Error de entrenamiento esperado]
$$
\mathbb{E}[\text{ECM}_{\text{ent}}] = \sigma^2\,\frac{n - p - 1}{n}
$$

- $\sigma^2$: varianza del error del modelo verdadero.
- $p$: número de predictores, sin contar el intercepto.
- $n$: número de observaciones.
:::

:::formula[Error de prueba esperado]
$$
\mathbb{E}[\text{ECM}_{\text{nuevo}}] = \sigma^2\Big(1 + \frac{1}{n} + \frac{p}{n - p - 2}\Big)
$$

- $\sigma^2$: varianza del error, el mínimo alcanzable.
- $1/n$: costo de estimar el intercepto.
- $p/(n - p - 2)$: costo de estimar los $p$ coeficientes con predictores aleatorios; vale para $p < n - 2$.
:::

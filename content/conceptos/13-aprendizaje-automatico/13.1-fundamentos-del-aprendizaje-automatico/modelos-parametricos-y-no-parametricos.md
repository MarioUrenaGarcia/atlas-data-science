---
id: modelos-parametricos-y-no-parametricos
titulo: Modelos paramétricos y no paramétricos
titulo_en: Parametric and nonparametric models
alias:
  - modelos no paramétricos
  - métodos basados en memoria
modulo: 13
submodulo: '13.1'
orden: 22
nivel: intermedio
prerrequisitos:
  - sesgo-inductivo
relaciones:
  - tipo: contrasta
    id: modelos-discriminativos-vs-generativos
etiquetas:
  - número de parámetros
  - vecinos más cercanos
  - regresión lineal
  - flexibilidad
  - memoria
resumen: >
  Un modelo paramétrico resume los datos en un número fijo de parámetros; uno no paramétrico deja que su
  tamaño crezca con los datos. Los primeros son eficientes si su forma es correcta; los segundos, más flexibles.
formula: '\text{paramétrico: } \hat f(x) = f(x; \hat{\boldsymbol{\theta}}),\ \dim\boldsymbol{\theta} \text{ fijo}; \qquad \text{no paramétrico: } \hat f(x) = \frac{1}{k}\sum_{i \in N_k(x)} y_i'
visualizacion:
  componente: BiasVarianceViz
  parametros:
    modo: sesgo-inductivo
    objetivo: seno
    modelos: [lineal, vecinos]
    valores:
      margen: 0
      ruido: 0.25
    casos:
      - nombre: 'Precios de vivienda por zona'
        descripcion: 'La relación es curva: la recta conserva sus 2 parámetros y no la sigue, mientras los vecinos se adaptan conforme llegan más ventas.'
        valores: {margen: 0, ruido: 0.25}
      - nombre: 'Datos muy ruidosos'
        descripcion: 'Con ruido 0.8 los vecinos copian el ruido de cada punto y su curva es escalonada; la recta es estable aunque equivocada.'
        valores: {margen: 0, ruido: 0.8}
      - nombre: 'Huecos en los extremos'
        descripcion: 'Sin datos en los extremos, los vecinos repiten el último valor y la recta prolonga su tendencia.'
        valores: {margen: 0.25, ruido: 0.25}
referencias:
  - clave: hastie-esl
  - clave: james-isl
  - clave: murphy
publicado: true
---

## Intuición

Una inmobiliaria quiere estimar el precio de una casa según su distancia al centro. Puede suponer que el precio baja en línea recta con la distancia y resumir miles de ventas en dos números: el precio en el centro y cuánto baja por kilómetro. Ese es un modelo paramétrico: su forma está fija de antemano y los datos solo deciden los valores de unos pocos parámetros. Si la relación de verdad es una recta, dos números bastan y el modelo aprende con pocos datos; si no lo es, ningún volumen de datos lo corrige.

La alternativa es no suponer una forma: para estimar el precio de una casa, buscar las cinco ventas más parecidas y promediar sus precios. Ese modelo no tiene un número fijo de parámetros; en cierto sentido, sus parámetros son todos los datos, y su flexibilidad crece a medida que se acumulan ventas. Es no paramétrico. Se adapta a cualquier forma, pero necesita muchos datos, guarda todos los ejemplos y es más sensible al ruido de cada punto.

El nombre puede confundir: los modelos no paramétricos sí tienen parámetros, como el número de vecinos, pero su complejidad no está acotada de antemano.

## Definición

:::definicion[Modelo paramétrico]
Un modelo es **paramétrico** si pertenece a una familia $\{f(x; \boldsymbol{\theta}) : \boldsymbol{\theta} \in \Theta\}$ con $\Theta \subset \mathbb{R}^{p}$ y $p$ fijo, independiente del número de datos. Aprender es estimar $\hat{\boldsymbol{\theta}}$; las predicciones solo dependen de los datos a través de $\hat{\boldsymbol{\theta}}$.
:::

:::definicion[Modelo no paramétrico]
Un modelo es **no paramétrico** si la complejidad de la regla aprendida puede crecer con $n$. Ejemplos son los $k$ vecinos más cercanos, que usan todos los datos en cada predicción,
$$
\hat f(x) = \frac{1}{k}\sum_{i \in N_k(x)} y_i,
$$
los árboles sin límite de profundidad y los estimadores de densidad por núcleos.
:::

:::nota[Qué representa cada elemento]
- $x$ = la distancia de una casa al centro; $y$ = su precio.
- $\hat{\boldsymbol{\theta}}$ = en la recta, el precio en el centro y la pendiente.
- $N_k(x)$ = las $k$ ventas con distancia más parecida a la de la casa consultada.
:::

:::nota[Qué hace cada parámetro]
- **Número de puntos:** crece con la reproducción. La recta sigue con 2 parámetros; los vecinos guardan todos los puntos y su curva sigue mejor la forma real.
- **$\sigma$, ruido:** si aumenta, los vecinos reflejan más el ruido local, mientras la recta, que promedia todo, se mueve poco.
- **$a$, franja sin datos:** si aumenta, se ve cómo extrapola cada familia: la recta prolonga la tendencia y los vecinos repiten el valor más cercano.
:::

:::nota[Qué significa cada símbolo]
- $f(x; \boldsymbol{\theta})$: modelo con parámetros $\boldsymbol{\theta}$; $\Theta$: valores posibles; $p$: número de parámetros.
- $\hat{\boldsymbol{\theta}}$: parámetros estimados; $k$: número de vecinos; $N_k(x)$: índices de los vecinos de $x$.
:::

## Cómo usar la visualización

Se comparan una recta, paramétrica, y tres vecinos más cercanos, no paramétrico, sobre los mismos datos. La reproducción agrega puntos de uno en uno. El panel da, para cada modelo, su error respecto a la función verdadera dentro y fuera de los datos, y cuántos parámetros usa: la recta siempre 2, los vecinos tantos puntos como haya.

Reproduce y observa que la curva de vecinos se acerca a la verdadera mientras la recta se queda igual de lejos. Sube el ruido y observa la curva escalonada de los vecinos. Abre huecos en los extremos y compara cómo extrapola cada uno.

## Ejemplo

Cuatro ventas, con distancia en kilómetros y precio en millones: $(1, 3)$, $(2, 5)$, $(3, 4)$ y $(4, 8)$. Se estima el precio a 2.4 km.

1. Recta: $\bar x = 2.5$, $\bar y = 5$, $S_{xx} = 5$ y $S_{xy} = 7$, así que $\hat f(x) = 1.5 + 1.4x$ y $\hat f(2.4) = 4.86$. El modelo guarda 2 números.
2. Un vecino: la venta más cercana a 2.4 es la de 2 km, así que predice 5. El modelo guarda las 4 ventas.
3. Llega una quinta venta, $(2.5, 9)$. La nueva recta tiene la misma pendiente, $1.4$, y ordenada $2.3$: $\hat f(2.4) = 5.66$. Cambió 0.8.
4. El vecino más cercano a 2.4 es ahora la venta de 2.5 km: predice 9. Cambió 4.
5. El modelo no paramétrico responde de inmediato a un dato local, para bien si el dato refleja algo real de esa zona, para mal si es ruido. El paramétrico reparte la influencia del dato nuevo en toda la recta.

:::figura[Datos muy ruidosos: con ruido 0.8 la curva de vecinos salta de un punto a otro, mientras la recta, con solo dos parámetros, apenas se mueve.]{componente="BiasVarianceViz"}
```yaml
modo: sesgo-inductivo
objetivo: seno
modelos: [lineal, vecinos]
valores:
  margen: 0
  ruido: 0.8
```
:::

## Propiedades

- **Eficiencia con forma correcta:** si el proceso pertenece a la familia, un modelo paramétrico tiene un error de estimación del orden de $\sigma^2 p/n$, donde $\sigma^2$ es la varianza del ruido, mucho menor que el de un no paramétrico con los mismos datos.
- **Consistencia universal:** con $k \to \infty$ y $k/n \to 0$, el método de vecinos converge a la mejor regla para cualquier proceso; un paramétrico mal especificado no.
- **Maldición de la dimensión:** en muchas dimensiones, los no paramétricos necesitan cantidades enormes de datos porque los vecinos quedan lejos.
- **Costo:** los paramétricos predicen con un cálculo fijo; los no paramétricos suelen recorrer o indexar todos los datos.
- **Interpretación:** los parámetros de un modelo paramétrico suelen tener significado, como la pendiente; los no paramétricos se interpretan a través de sus predicciones.

:::figura[Proceso escalonado: con un salto en el centro, los vecinos y el árbol reproducen el escalón y la recta lo suaviza; ningún parámetro de la recta puede representar un salto.]{componente="BiasVarianceViz"}
```yaml
modo: sesgo-inductivo
objetivo: escalon
modelos: [lineal, vecinos, arbol]
valores:
  margen: 0
  ruido: 0.2
```
:::

## Errores comunes

- **Creer que no paramétrico significa sin parámetros.** Tiene parámetros, como $k$, y su complejidad crece con los datos.
- **Pensar que no paramétrico es siempre mejor.** Con pocos datos o muchas dimensiones, un buen modelo paramétrico suele ganar.
- **Confundirlo con la estadística no paramétrica clásica.** Allí el término se refiere a no suponer una distribución; aquí, a no fijar la forma de la regla.
- **Olvidar el costo de guardar los datos.** Un modelo de vecinos con millones de ejemplos necesita estructuras especiales para predecir rápido.

:::figura[Huecos en los extremos: sin datos en los bordes, la recta prolonga su tendencia y los vecinos repiten el último valor observado.]{componente="BiasVarianceViz"}
```yaml
modo: sesgo-inductivo
objetivo: seno
modelos: [lineal, vecinos]
valores:
  margen: 0.25
  ruido: 0.25
```
:::

## Conexiones

Son dos formas opuestas de [[sesgo-inductivo]]: fijar la forma o dejarla crecer. La [[capacidad-de-un-modelo]] de un no paramétrico aumenta con $n$, lo que cambia el [[dilema-sesgo-varianza]]. Se contrasta con la distinción entre [[modelos-discriminativos-vs-generativos]], que se refiere a qué se modela y no a cuántos parámetros. El método de vecinos es el del [[aprendizaje-supervisado]] básico.

## Formulario

:::formula[Modelo paramétrico]
$$
\hat f(x) = f(x; \hat{\boldsymbol{\theta}}), \qquad \hat{\boldsymbol{\theta}} \in \Theta \subset \mathbb{R}^{p}
$$

- $p$: número fijo de parámetros; $\hat{\boldsymbol{\theta}}$: valores estimados con los datos.
:::

:::formula[Vecinos más cercanos en regresión]
$$
\hat f(x) = \frac{1}{k}\sum_{i \in N_k(x)} y_i
$$

- $k$: número de vecinos; $N_k(x)$: los $k$ datos más cercanos a $x$; $y_i$: sus salidas.
:::

:::formula[Recta de mínimos cuadrados]
$$
b = \frac{S_{xy}}{S_{xx}}, \qquad a = \bar y - b\,\bar x
$$

- $S_{xy} = \sum_i (x_i - \bar x)(y_i - \bar y)$; $S_{xx} = \sum_i (x_i - \bar x)^2$; $\bar x$, $\bar y$: medias.
:::

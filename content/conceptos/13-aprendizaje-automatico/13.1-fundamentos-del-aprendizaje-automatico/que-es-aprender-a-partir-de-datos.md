---
id: que-es-aprender-a-partir-de-datos
titulo: Qué es aprender a partir de datos
titulo_en: Learning from data
alias:
  - aprendizaje automático
  - aprendizaje estadístico
  - machine learning
modulo: 13
submodulo: '13.1'
orden: 1
nivel: basico
prerrequisitos:
  - esperanza-matematica
relaciones:
  - tipo: relacionado
    id: aprendizaje-supervisado
etiquetas:
  - aprendizaje automático
  - hipótesis
  - datos de entrenamiento
  - generalización
  - modelo
resumen: >
  Aprender a partir de datos es elegir, dentro de una familia de funciones, la que mejor explica
  ejemplos observados de un proceso desconocido, con el fin de predecir bien casos nuevos del mismo proceso.
formula: '\mathcal{D} = \{(x_i, y_i)\}_{i=1}^{n} \;\longmapsto\; \hat f \in \mathcal{H}, \qquad R(\hat f) = \mathbb{E}\big[L(Y, \hat f(X))\big]'
visualizacion:
  componente: LearningParadigms
  parametros:
    modo: aprender
    valores:
      grado: 3
      ruido: 0.25
    casos:
      - nombre: 'Consumo eléctrico diario'
        descripcion: 'Un ciclo suave con ruido moderado: un polinomio de grado 3 se acerca a la curva desconocida conforme llegan días de registro.'
        valores: {grado: 3, ruido: 0.25, verdad: 1}
      - nombre: 'Sensor muy ruidoso'
        descripcion: 'Con ruido de 0.8 el error esperado en datos nuevos no puede bajar de σ² = 0.64, el piso del ruido, por más ejemplos que lleguen.'
        valores: {grado: 3, ruido: 0.8, verdad: 1}
      - nombre: 'Modelo demasiado rígido'
        descripcion: 'Una recta no puede seguir el ciclo: aunque lleguen 100 ejemplos, el error se queda lejos del piso del ruido.'
        valores: {grado: 1, ruido: 0.25, verdad: 1}
referencias:
  - clave: hastie-esl
  - clave: james-isl
  - clave: murphy
publicado: true
---

## Intuición

Una compañía eléctrica quiere anticipar el consumo de mañana. No conoce la fórmula que convierte la hora, el clima y el día de la semana en kilowatts, pero tiene años de registros. Aprender a partir de datos consiste en usar esos registros para construir una regla de predicción que funcione en días que todavía no ocurren.

Tres piezas intervienen siempre. Los datos son ejemplos de un proceso desconocido, con ruido. La familia de hipótesis es el conjunto de reglas entre las que se elige, por ejemplo todas las rectas o todos los polinomios de grado 3. El criterio de error dice qué tan mala es una predicción. Aprender es elegir, con los datos, la regla de la familia que comete menos error.

Lo que interesa no es el error en los ejemplos ya vistos, que siempre se puede reducir memorizándolos, sino el error en casos nuevos del mismo proceso. Por eso la pregunta central del aprendizaje automático es cuándo una regla que funciona en los datos observados también funciona fuera de ellos.

## Definición

:::definicion[Problema de aprendizaje]
Sea $(X, Y)$ un par aleatorio con distribución conjunta $P$ desconocida, donde $X$ es la entrada y $Y$ la salida. Se observa una muestra $\mathcal{D} = \{(x_1, y_1), \dots, (x_n, y_n)\}$ de pares independientes con distribución $P$. Dada una familia de hipótesis $\mathcal{H}$ de funciones $f$ que asignan a cada entrada una predicción, y una función de pérdida $L(y, \hat y) \ge 0$, **aprender** es usar $\mathcal{D}$ para elegir $\hat f \in \mathcal{H}$ con riesgo pequeño:
$$
R(f) = \mathbb{E}\big[L(Y, f(X))\big].
$$
:::

El riesgo $R$ no se puede calcular porque $P$ es desconocida; solo se puede estimar con datos. Se supone que los casos nuevos vienen de la misma distribución $P$ que los ejemplos; si el proceso cambia, nada garantiza que lo aprendido siga sirviendo.

:::nota[Qué representa cada elemento]
- $\mathcal{D}$ = los ejemplos registrados, como pares (día, consumo).
- $\hat f$ = la regla aprendida, que predice el consumo de un día nuevo.
- $R(\hat f)$ = el error promedio que esa regla comete sobre todos los días posibles, no solo los registrados.
:::

:::nota[Qué hace cada parámetro]
- **$n$, número de ejemplos:** cuántos datos se usan para elegir. Si aumenta, la regla elegida suele acercarse a la mejor de la familia y el error en datos nuevos baja.
- **$\mathcal{H}$, familia de hipótesis:** las reglas disponibles. Si se hace más flexible, puede representar procesos más complejos, pero necesita más datos para elegir bien.
- **Ruido:** la parte de $Y$ que no depende de $X$. Si aumenta, sube el error mínimo que ninguna regla puede evitar.
:::

:::nota[Qué significa cada símbolo]
- $X$: entrada aleatoria; $Y$: salida aleatoria; $P$: su distribución conjunta.
- $x_i$, $y_i$: entrada y salida del ejemplo $i$; $n$: número de ejemplos.
- $\mathcal{H}$: familia de hipótesis; $f$: una hipótesis; $\hat f$: la elegida con los datos.
- $L(y, \hat y)$: pérdida de predecir $\hat y$ cuando el valor real es $y$.
- $R(f)$: riesgo o error esperado de $f$; $\mathbb{E}$: esperanza sobre $(X, Y) \sim P$.
:::

## Cómo usar la visualización

Un proceso desconocido produce ejemplos con ruido, uno por paso de reproducción. Después de cada ejemplo se vuelve a ajustar un polinomio del grado elegido. La línea punteada es la función verdadera, que se puede ocultar para ver el problema como lo ve el algoritmo. El panel muestra el error en 200 datos nuevos y el piso del ruido $\sigma^2$. La pestaña "Curva de aprendizaje" grafica ese error contra el número de ejemplos.

Reproduce y observa que el polinomio se estabiliza conforme llegan datos. Abre la curva de aprendizaje y comprueba que el error baja hacia el piso del ruido. Carga el caso del modelo rígido y observa que el error se queda arriba del piso.

## Ejemplo

Una heladería registra la temperatura máxima $x$, en grados, y las ventas $y$, en litros, de cuatro días: $(20, 30)$, $(25, 42)$, $(30, 50)$ y $(35, 62)$. La familia de hipótesis son las rectas $f(x) = a + bx$ y la pérdida es el error cuadrático.

1. Medias: $\bar x = 27.5$ y $\bar y = 46$.
2. $S_{xx} = (-7.5)^2 + (-2.5)^2 + 2.5^2 + 7.5^2 = 125$ y $S_{xy} = (-7.5)(-16) + (-2.5)(-4) + (2.5)(4) + (7.5)(16) = 260$.
3. La recta de menor error es $b = 260 / 125 = 2.08$ y $a = 46 - 2.08 \cdot 27.5 = -11.2$: $\hat f(x) = -11.2 + 2.08x$.
4. Predicciones en los días vistos: 30.4, 40.8, 51.2 y 61.6. Los errores cuadráticos son 0.16, 1.44, 1.44 y 0.16, con promedio 0.8.
5. Llega un día nuevo con $x = 28$ y ventas reales de 49 litros. La regla predice $-11.2 + 2.08 \cdot 28 = 47.04$; el error cuadrático es $1.96^2 \approx 3.84$, mayor que el promedio en los días vistos. Esa diferencia es la que estudia la teoría de la generalización.

:::figura[Ventas contra temperatura: un proceso casi lineal aprendido con una recta; el error en datos nuevos baja rápido porque la familia contiene una regla muy cercana a la verdadera.]{componente="LearningParadigms"}
```yaml
modo: aprender
objetivo: lineal
valores:
  grado: 1
  ruido: 0.2
```
:::

## Propiedades

- **Piso del ruido:** si $L$ es la pérdida cuadrática, ninguna regla tiene riesgo menor que $\mathbb{E}[\operatorname{Var}(Y \mid X)]$, la parte de $Y$ que $X$ no explica.
- **Regla óptima:** con pérdida cuadrática, el riesgo mínimo sobre todas las funciones lo alcanza $f^{*}(x) = \mathbb{E}[Y \mid X = x]$.
- **Más datos ayudan:** con la familia fija, el riesgo de la regla aprendida suele bajar al crecer $n$ y se acerca al de la mejor regla de la familia.
- **La familia limita:** si $f^{*}$ no está en $\mathcal{H}$, queda un error de aproximación que ningún volumen de datos elimina.
- **Supuesto de estabilidad:** las garantías dependen de que los casos nuevos sigan la misma distribución $P$ que los ejemplos.

:::figura[La familia limita: con una curva escalonada y polinomios de grado 3, el error en datos nuevos se estanca arriba del piso del ruido porque ninguna hipótesis de la familia tiene la forma del escalón.]{componente="LearningParadigms"}
```yaml
modo: aprender
objetivo: escalon
valores:
  grado: 3
  ruido: 0.2
```
:::

## Errores comunes

- **Medir el éxito con los datos de entrenamiento.** Un error bajo en los ejemplos vistos no garantiza un error bajo en casos nuevos; se mide con datos que el algoritmo no usó.
- **Creer que más datos lo arreglan todo.** Si la familia de hipótesis no puede representar el proceso, el error se estanca aunque $n$ crezca.
- **Olvidar el ruido.** Esperar error cero en datos nuevos es imposible si la salida tiene variación que la entrada no explica.
- **Aplicar la regla a un proceso distinto.** Un modelo de ventas aprendido en verano no tiene por qué funcionar en invierno.

:::figura[Ruido alto: con desviación 0.8, la curva aprendida se estabiliza, pero su error en datos nuevos se queda cerca del piso del ruido, σ² = 0.64 en promedio; en el conjunto de prueba de esta figura, el ruido solo ya da cerca de 0.53.]{componente="LearningParadigms"}
```yaml
modo: aprender
valores:
  grado: 3
  ruido: 0.8
  verdad: 0
```
:::

## Conexiones

Formaliza la idea con una [[variable-aleatoria]] para la entrada y otra para la salida, y mide el error con la [[esperanza-matematica]]. Se divide en [[aprendizaje-supervisado]], [[aprendizaje-no-supervisado]] y [[aprendizaje-por-refuerzo-vision-general|aprendizaje por refuerzo]], según qué información traen los datos. El criterio de error es la [[funcion-de-perdida-en-aprendizaje-automatico|función de pérdida]], y elegir la regla con menor error en los datos es la [[minimizacion-del-riesgo-empirico]]. La pregunta de si funciona fuera de los datos es la [[generalizacion]].

## Formulario

:::formula[Datos y regla aprendida]
$$
\mathcal{D} = \{(x_i, y_i)\}_{i=1}^{n} \;\longmapsto\; \hat f \in \mathcal{H}
$$

- $\mathcal{D}$: muestra de entrenamiento; $x_i$: entrada del ejemplo $i$; $y_i$: su salida; $n$: tamaño de la muestra.
- $\mathcal{H}$: familia de hipótesis; $\hat f$: hipótesis elegida con los datos.
:::

:::formula[Riesgo]
$$
R(f) = \mathbb{E}\big[L(Y, f(X))\big]
$$

- $R(f)$: error esperado de la hipótesis $f$ en casos nuevos.
- $L(y, \hat y)$: pérdida; $X$, $Y$: entrada y salida aleatorias con distribución $P$; $\mathbb{E}$: esperanza.
:::

:::formula[Regla óptima con pérdida cuadrática]
$$
f^{*}(x) = \mathbb{E}[Y \mid X = x], \qquad R(f^{*}) = \mathbb{E}\big[\operatorname{Var}(Y \mid X)\big]
$$

- $f^{*}$: mejor predicción posible; $\mathbb{E}[Y \mid X = x]$: media de la salida para la entrada $x$.
- $\operatorname{Var}(Y \mid X)$: varianza de la salida que la entrada no explica.
:::

:::formula[Recta de mínimos cuadrados]
$$
b = \frac{S_{xy}}{S_{xx}}, \qquad a = \bar y - b\,\bar x
$$

- $a$: ordenada al origen; $b$: pendiente; $\bar x$, $\bar y$: medias de entradas y salidas.
- $S_{xy} = \sum_i (x_i - \bar x)(y_i - \bar y)$; $S_{xx} = \sum_i (x_i - \bar x)^2$.
:::

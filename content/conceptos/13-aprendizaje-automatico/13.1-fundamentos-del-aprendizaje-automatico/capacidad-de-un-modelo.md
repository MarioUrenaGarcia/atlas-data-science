---
id: capacidad-de-un-modelo
titulo: Capacidad de un modelo
titulo_en: Model capacity
alias:
  - complejidad del modelo
  - flexibilidad del modelo
  - expresividad
modulo: 13
submodulo: '13.1'
orden: 13
nivel: intermedio
prerrequisitos:
  - dilema-sesgo-varianza
relaciones:
  - tipo: relacionado
    id: dimension-vc
etiquetas:
  - complejidad
  - flexibilidad
  - número de parámetros
  - interpolación
  - curva en U
resumen: >
  Medida de qué tan variadas son las funciones que una familia de modelos puede representar. Más
  capacidad permite ajustar formas más complejas, pero también el ruido de los datos.
formula: 'd^{*} = \arg\min_{d} R(\hat f_d), \qquad \hat R_n(\hat f_{d+1}) \le \hat R_n(\hat f_d)'
visualizacion:
  componente: BiasVarianceViz
  parametros:
    modo: curvas
    objetivo: seno
    valores:
      grado: 3
      n: 20
      ruido: 0.3
      promedio: 1
    casos:
      - nombre: 'Capacidad intermedia'
        descripcion: 'Promediando 30 conjuntos de 20 puntos, el error de prueba es mínimo en grados intermedios y sube a ambos lados.'
        valores: {grado: 3, n: 20, ruido: 0.3, promedio: 1}
      - nombre: 'Más datos'
        descripcion: 'Con 100 puntos por conjunto la U se aplana a la derecha: la misma capacidad sobreajusta menos.'
        valores: {grado: 8, n: 100, ruido: 0.3, promedio: 1}
      - nombre: 'Un solo conjunto'
        descripcion: 'Sin promediar, la curva de prueba de un solo conjunto es irregular: el mejor grado depende de la muestra.'
        valores: {grado: 3, n: 20, ruido: 0.3, promedio: 0}
referencias:
  - clave: goodfellow
  - clave: hastie-esl
  - clave: murphy
publicado: true
---

## Intuición

Las rectas solo pueden describir relaciones que suben o bajan a ritmo constante; las parábolas, además, una curva con un máximo o un mínimo; los polinomios de grado diez, casi cualquier ondulación. Esa variedad de formas que una familia de modelos puede producir es su capacidad. Es como el tamaño del vocabulario de un traductor: con pocas palabras no puede expresar matices; con muchísimas, puede inventar matices que el texto original no tenía.

Una familia de capacidad baja no alcanza a describir el proceso y subajusta. Una de capacidad alta puede describirlo, pero también puede describir el ruido de los datos, y si los datos son pocos, lo hace. Por eso la capacidad adecuada no es una propiedad del proceso solo, sino del proceso junto con la cantidad de datos disponibles: con más datos, se puede usar más capacidad sin sobreajustar.

En familias como los polinomios, la capacidad crece con el número de parámetros. En otras, como los árboles o las redes neuronales, depende también de la profundidad, de la penalización o de cuánto tiempo se entrena. La teoría ofrece medidas precisas, como la dimensión VC o la complejidad de Rademacher.

## Definición

:::definicion[Capacidad]
La **capacidad** de una familia de hipótesis $\mathcal{H}$ es su habilidad para ajustarse a conjuntos de datos variados: cuantas más configuraciones de salidas pueda reproducir sobre $n$ entradas, mayor es su capacidad. En familias anidadas $\mathcal{H}_0 \subset \mathcal{H}_1 \subset \cdots$, como los polinomios de grado $0, 1, 2, \dots$, la capacidad crece con el índice y el error de entrenamiento no aumenta:
$$
\hat R_n(\hat f_{d+1}) \le \hat R_n(\hat f_d).
$$
:::

La capacidad efectiva, la que realmente usa el algoritmo, puede ser menor que la de la familia completa si el entrenamiento se detiene antes o si se penaliza la complejidad.

:::nota[Qué representa cada elemento]
- $\mathcal{H}_d$ = los polinomios de grado $d$, una familia con $d + 1$ parámetros.
- $\hat f_d$ = el polinomio de grado $d$ que mejor ajusta los datos.
- $d^{*}$ = el grado, es decir, la capacidad, con menor error de prueba.
:::

:::nota[Qué hace cada parámetro]
- **$d$, grado marcado:** la capacidad que se examina. Si aumenta, el error de entrenamiento baja; el de prueba baja hasta $d^{*}$ y después sube.
- **$n$, puntos de entrenamiento:** si aumenta, la subida del error de prueba se retrasa y $d^{*}$ puede crecer.
- **Promediar:** si se activa, las curvas son el promedio de 30 conjuntos y muestran el comportamiento esperado, no la suerte de una muestra.
:::

:::nota[Qué significa cada símbolo]
- $\mathcal{H}_d$: familia de grado $d$; $\hat f_d$: ajuste de mínimos cuadrados en esa familia.
- $\hat R_n$: error de entrenamiento; $R$: error de prueba; $d^{*}$: capacidad óptima.
:::

## Cómo usar la visualización

El eje horizontal es el grado del polinomio, una medida de la capacidad. La curva azul es el error de entrenamiento y la naranja el de prueba, promediados sobre 30 conjuntos si el interruptor está activo. La zona izquierda del grado óptimo es subajuste y la derecha sobreajuste. La línea vertical marca el grado elegido y la reproducción la recorre de 0 a 15.

Reproduce y observa que la curva azul solo baja. Sube $n$ a 100 y observa que la curva naranja se mantiene baja hasta grados mayores. Apaga el promedio y observa cuánto varía la curva de un solo conjunto.

## Ejemplo

Se tienen tres mediciones en $x = 0, 1, 2$ con valores $1$, $3$ y $2$. Se compara la capacidad de las rectas con la de las parábolas.

1. Una recta tiene dos parámetros. Para pasar por $(0, 1)$ y $(1, 3)$ debe ser $y = 1 + 2x$, que en $x = 2$ vale 5, no 2: no puede reproducir los tres valores.
2. Una parábola $y = ax^2 + bx + c$ tiene tres parámetros. De $x = 0$ sale $c = 1$; de $x = 1$, $a + b = 2$; de $x = 2$, $4a + 2b = 1$.
3. Restando el doble de la segunda ecuación: $2a = -3$, así que $a = -1.5$ y $b = 3.5$. La parábola $y = -1.5x^2 + 3.5x + 1$ pasa por los tres puntos.
4. El argumento sirve para cualquier trío de valores: las parábolas pueden reproducir todas las configuraciones de tres puntos con $x$ distintas; las rectas, no.
5. Eso es más capacidad, para bien y para mal: si los valores 1, 3 y 2 tienen ruido, la parábola lo reproduce también.

:::figura[Más datos: con 100 puntos por conjunto, el error de prueba promedio se mantiene cerca del de entrenamiento hasta grados altos; la capacidad útil creció con los datos.]{componente="BiasVarianceViz"}
```yaml
modo: curvas
objetivo: seno
valores:
  grado: 8
  n: 100
  ruido: 0.3
  promedio: 1
```
:::

## Propiedades

- **Familias anidadas:** si $\mathcal{H}_d \subset \mathcal{H}_{d+1}$, el error de entrenamiento no sube con $d$.
- **Interpolación:** los polinomios de grado $d$ reproducen cualquier conjunto de $d + 1$ valores en entradas distintas.
- **Capacidad y datos:** el grado óptimo crece con $n$; con datos ilimitados conviene una capacidad suficiente para el proceso.
- **No es solo el número de parámetros:** la penalización, la profundidad o el tiempo de entrenamiento cambian la capacidad efectiva.
- **Medidas formales:** la dimensión VC y la complejidad de Rademacher cuantifican la capacidad y aparecen en las cotas de generalización.

:::figura[Un solo conjunto: sin promediar, la curva de prueba es irregular y el mejor grado depende de la muestra concreta.]{componente="BiasVarianceViz"}
```yaml
modo: curvas
objetivo: seno
valores:
  grado: 3
  n: 20
  ruido: 0.3
  promedio: 0
```
:::

## Errores comunes

- **Igualar capacidad con número de parámetros.** Dos modelos con los mismos parámetros pueden tener capacidades distintas según cómo se usen.
- **Buscar siempre la mayor capacidad.** Sin datos suficientes, más capacidad empeora el error de prueba.
- **Fijar la capacidad sin mirar n.** La capacidad que funciona con mil datos puede sobreajustar con cien.
- **Elegir la capacidad con los datos de prueba.** El grado óptimo se elige con validación; si se elige con la prueba, su error deja de ser honesto.

:::figura[Capacidad y forma del proceso: con un proceso escalonado, el error de prueba mejora lentamente con el grado porque ningún polinomio de grado bajo tiene esa forma.]{componente="BiasVarianceViz"}
```yaml
modo: curvas
objetivo: escalon
valores:
  grado: 5
  n: 40
  ruido: 0.2
  promedio: 1
```
:::

## Conexiones

Es la variable que mueve el [[dilema-sesgo-varianza]]: más capacidad, menos sesgo y más varianza. Elegirla mal produce [[sobreajuste-y-subajuste]], y la [[regularizacion-concepto-general|regularización]] la controla de forma continua. Sus medidas formales son la [[dimension-vc]] y la [[complejidad-de-rademacher]], que alimentan las [[cotas-de-generalizacion]]. Con capacidades mucho mayores que el número de datos aparece el [[doble-descenso]].

## Formulario

:::formula[Error de entrenamiento en familias anidadas]
$$
\mathcal{H}_d \subset \mathcal{H}_{d+1} \;\Rightarrow\; \hat R_n(\hat f_{d+1}) \le \hat R_n(\hat f_d)
$$

- $\mathcal{H}_d$: familia de capacidad $d$; $\hat f_d$: su ajuste; $\hat R_n$: error de entrenamiento.
:::

:::formula[Capacidad óptima]
$$
d^{*} = \arg\min_{d} R(\hat f_d)
$$

- $R(\hat f_d)$: error de prueba del ajuste de capacidad $d$; $d^{*}$: capacidad con menor error de prueba.
:::

:::formula[Parábola por tres puntos]
$$
c = y_0, \qquad a + b = y_1 - c, \qquad 4a + 2b = y_2 - c
$$

- $y_0$, $y_1$, $y_2$: valores en $x = 0, 1, 2$; $a$, $b$, $c$: coeficientes de $y = ax^2 + bx + c$.
:::

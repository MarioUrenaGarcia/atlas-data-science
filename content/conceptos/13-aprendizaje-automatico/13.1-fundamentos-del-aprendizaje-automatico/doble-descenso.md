---
id: doble-descenso
titulo: Doble descenso
titulo_en: Double descent
alias:
  - descenso doble
  - umbral de interpolación
  - régimen sobreparametrizado
modulo: 13
submodulo: '13.1'
orden: 24
nivel: avanzado
prerrequisitos:
  - capacidad-de-un-modelo
relaciones:
  - tipo: relacionado
    id: regularizacion-concepto-general
etiquetas:
  - sobreparametrización
  - interpolación
  - norma mínima
  - capacidad
  - curva de riesgo
resumen: >
  Comportamiento del error de prueba que, al crecer la capacidad, baja, sube hasta un pico cuando el
  modelo apenas puede interpolar los datos y vuelve a bajar en el régimen con más parámetros que datos.
formula: '\hat{\mathbf{w}} = \arg\min\{\lVert \mathbf{w} \rVert : \mathbf{X}_p \mathbf{w} = \mathbf{y}\} = \mathbf{X}_p^\top(\mathbf{X}_p\mathbf{X}_p^\top)^{-1}\mathbf{y} \quad (p > n)'
visualizacion:
  componente: BiasVarianceViz
  parametros:
    modo: doble-descenso
    valores:
      p: 5
      n: 20
      ruido: 0.3
      caida: 0.5
    casos:
      - nombre: 'Muchas variables débiles'
        descripcion: 'Sesenta mediciones de un sensor con veinte casos: el error baja con pocas variables, se dispara en p = 20 y vuelve a bajar con 50 o 60.'
        valores: {p: 5, n: 20, ruido: 0.3, caida: 0.5}
      - nombre: 'Poco por explicar'
        descripcion: 'Con ruido casi nulo y la señal concentrada en las primeras variables, el pico en p = n es pequeño y angosto, y el mejor resultado queda antes del umbral.'
        valores: {p: 18, n: 20, ruido: 0.05, caida: 1.5}
      - nombre: 'Señal concentrada'
        descripcion: 'Si los coeficientes caen rápido, las primeras variables explican casi todo y el primer mínimo queda por debajo del segundo.'
        valores: {p: 5, n: 20, ruido: 0.3, caida: 1.5}
referencias:
  - clave: murphy
  - clave: goodfellow
publicado: true
---

## Intuición

La curva clásica del dilema sesgo-varianza dice que, al aumentar la capacidad de un modelo, el error de prueba primero baja y después sube sin remedio. Sin embargo, las redes neuronales modernas tienen muchos más parámetros que datos, se ajustan perfectamente al entrenamiento y aun así generalizan bien. El doble descenso reconcilia ambas observaciones: al seguir aumentando la capacidad más allá del punto en que el modelo puede pasar por todos los datos, el error de prueba vuelve a bajar.

El pico ocurre justo en el umbral de interpolación, cuando hay apenas los parámetros necesarios para ajustar los datos exactamente. Ahí existe una única solución que interpola, y para hacerlo debe absorber todo el ruido con coeficientes enormes, como un puente sostenido por un solo cable tenso. Con más parámetros que datos hay infinitas soluciones que interpolan, y el algoritmo elige la de norma más pequeña. Esa solución reparte el ruido entre muchas direcciones, cada una con poco peso, y la predicción en casos nuevos se vuelve más tranquila.

El fenómeno depende de cómo se elige entre las soluciones que interpolan. La de norma mínima, a la que llega el descenso de gradiente partiendo de cero en modelos lineales, actúa como una regularización implícita.

## Definición

:::definicion[Mínimos cuadrados de norma mínima]
Con $n$ ejemplos y las primeras $p$ variables, sea $\mathbf{X}_p \in \mathbb{R}^{n \times p}$ la matriz de entradas. Si $p \le n$ y $\mathbf{X}_p$ tiene rango completo, la solución de mínimos cuadrados es única: $\hat{\mathbf{w}} = (\mathbf{X}_p^\top \mathbf{X}_p)^{-1}\mathbf{X}_p^\top \mathbf{y}$. Si $p > n$, hay infinitas soluciones con $\mathbf{X}_p \mathbf{w} = \mathbf{y}$ y se elige la de menor norma:
$$
\hat{\mathbf{w}} = \mathbf{X}_p^\top(\mathbf{X}_p\mathbf{X}_p^\top)^{-1}\mathbf{y}.
$$
:::

:::definicion[Doble descenso]
Se llama **doble descenso** a la forma del error de prueba $R(\hat{\mathbf{w}}_p)$ como función de $p$: una primera región en U para $p < n$, un pico cerca de $p = n$, el **umbral de interpolación**, y un segundo descenso para $p > n$.
:::

:::nota[Qué representa cada elemento]
- Las variables = mediciones de un sensor, todas un poco informativas, con más peso las primeras.
- $\mathbf{X}_p$ = las primeras $p$ mediciones de los $n$ casos de entrenamiento.
- $\hat{\mathbf{w}}$ = los pesos de la regresión, de norma mínima cuando hay más variables que casos.
:::

:::nota[Qué hace cada parámetro]
- **$p$, variables usadas:** la capacidad. Si aumenta hasta $n$, el error primero baja y luego se dispara; si sigue aumentando, vuelve a bajar.
- **$n$, puntos de entrenamiento:** mueve la posición del pico, que está en $p = n$.
- **$\sigma$, ruido:** si aumenta, el pico crece, porque en el umbral se interpola el ruido; las variables que el modelo no usa actúan también como ruido.
- **$a$, caída de los coeficientes:** si aumenta, las primeras variables concentran la señal; si es cero, todas aportan igual.
:::

:::nota[Qué significa cada símbolo]
- $n$: número de ejemplos; $p$: número de variables usadas; $\mathbf{X}_p$: matriz de entradas; $\mathbf{y}$: vector de salidas.
- $\hat{\mathbf{w}}$: pesos estimados; $\lVert \mathbf{w} \rVert$: norma euclidiana; $\mathbf{X}^\top$: transpuesta; $(\cdot)^{-1}$: inversa.
- $\beta_j \propto j^{-a}$: coeficiente verdadero de la variable $j$; $R(\hat{\mathbf{w}}_p)$: error de prueba con $p$ variables.
:::

## Cómo usar la visualización

La curva es el error de prueba promedio, sobre 25 conjuntos de datos, de la regresión de norma mínima con las primeras $p$ de 60 variables; la línea punteada vertical marca $p = n$. El punto sobre la curva es el valor de $p$ elegido, y la reproducción lo recorre de 1 a 60. El panel da el régimen, el error, la norma media de los pesos y los mínimos a cada lado del umbral.

Reproduce y observa la subida al acercarse a $p = n$ y la bajada después. Mira cómo crece la norma de los pesos cerca del pico. Baja el ruido, sube la caída de los coeficientes y observa que el pico se vuelve más angosto; cambia $n$ y observa que el pico se desplaza con él.

## Ejemplo

Se resuelve un sistema con más incógnitas que datos y se ve por qué el umbral es peligroso.

1. Un solo dato, $\mathbf{x} = (1, 2)$ con $y = 5$, y dos pesos: cualquier $\mathbf{w}$ con $w_1 + 2w_2 = 5$ interpola, por ejemplo $(5, 0)$, con norma 5, o $(1, 2)$.
2. Norma mínima: $\hat{\mathbf{w}} = \mathbf{x}^\top (\mathbf{x}\mathbf{x}^\top)^{-1} y = (1, 2) \cdot 5/5 = (1, 2)$, con norma $\sqrt{5} \approx 2.24$, la menor posible.
3. En el umbral, con un dato y un peso: si la entrada es pequeña, $x = 0.1$, el valor verdadero $y = 0.1$ y el ruido $0.2$, se observa $y = 0.3$ y la única solución es $\hat w = 0.3/0.1 = 3$, el triple del peso real 1.
4. Para una entrada nueva $x = 1$, esa solución predice 3 cuando el valor real es 1: el ruido de 0.2 se convirtió en un error de 2, porque se dividió entre una entrada pequeña.
5. Con una segunda variable, $\mathbf{x} = (0.1, 0.3)$, la solución de norma mínima es $\hat{\mathbf{w}} = (0.1, 0.3) \cdot 0.3/0.1 = (0.3, 0.9)$: el ruido se reparte en dos direcciones y el peso de la primera variable, 0.3, queda mucho más cerca de 1 que el 3 anterior.

:::figura[Poco por explicar: con ruido casi nulo y la señal concentrada en las primeras variables, el pico en p = n es pequeño y angosto; aquí el mejor resultado está antes del umbral, porque las variables extra casi no tienen señal.]{componente="BiasVarianceViz"}
```yaml
modo: doble-descenso
valores:
  p: 18
  n: 20
  ruido: 0.05
  caida: 1.5
```
:::

## Propiedades

- **Pico en el umbral:** cerca de $p = n$ la matriz $\mathbf{X}_p\mathbf{X}_p^\top$ está mal condicionada y la norma de la solución, y con ella la varianza, explota.
- **Regularización implícita:** la solución de norma mínima es el límite de ridge cuando $\lambda \to 0$ y es a la que converge el descenso de gradiente partiendo de cero.
- **Lo no explicado causa el pico:** en el umbral se interpola todo lo que el modelo no explica, el ruido y el efecto de las variables omitidas; cuanto menor es esa parte, más angosto es el pico.
- **Regularizar lo suaviza:** con una penalización ridge bien elegida, la curva se vuelve monótona y el pico desaparece.
- **No contradice el sesgo y la varianza:** la descomposición sigue valiendo; lo que cambia es que la varianza baja de nuevo en el régimen sobreparametrizado.

:::figura[Umbral desplazado: con 30 puntos de entrenamiento el pico se mueve a p = 30, porque está donde el número de variables iguala al de datos.]{componente="BiasVarianceViz"}
```yaml
modo: doble-descenso
valores:
  p: 30
  n: 30
  ruido: 0.3
  caida: 0.5
```
:::

## Errores comunes

- **Concluir que más parámetros siempre ayudan.** El segundo descenso depende de la regularización implícita y de la estructura del problema; no siempre baja del primer mínimo.
- **Confundir el pico con sobreajuste clásico.** En el pico el modelo interpola con coeficientes enormes; más allá también interpola, pero con coeficientes pequeños.
- **Ignorar el método de ajuste.** Otra solución que interpole, distinta de la de norma mínima, puede generalizar muy mal.
- **Elegir p justo en el umbral.** Es la peor zona; si se usa un modelo de tamaño parecido al número de datos, conviene regularizar.

:::figura[Señal concentrada: con coeficientes que caen rápido, las primeras variables explican casi todo y el mínimo antes del umbral queda por debajo del de después.]{componente="BiasVarianceViz"}
```yaml
modo: doble-descenso
valores:
  p: 5
  n: 20
  ruido: 0.3
  caida: 1.5
```
:::

## Conexiones

Extiende la curva en U del [[dilema-sesgo-varianza]] más allá del punto en que la [[capacidad-de-un-modelo]] permite interpolar. La solución de norma mínima es un caso límite de la [[regularizacion-concepto-general|regularización]] ridge y es la que alcanza el [[descenso-de-gradiente]] desde cero. Muestra que el [[sobreajuste-y-subajuste|sobreajuste]] no depende solo del número de parámetros, sino de cómo se elige entre las soluciones.

## Formulario

:::formula[Mínimos cuadrados con p menor o igual que n]
$$
\hat{\mathbf{w}} = (\mathbf{X}_p^\top \mathbf{X}_p)^{-1}\mathbf{X}_p^\top \mathbf{y}
$$

- $\mathbf{X}_p$: matriz de $n$ filas, una por ejemplo, y $p$ columnas, una por variable; $\mathbf{X}_p^\top$: su transpuesta; $(\cdot)^{-1}$: matriz inversa; $\mathbf{y}$: vector de las $n$ salidas; $\hat{\mathbf{w}}$: solución única.
:::

:::formula[Norma mínima con p mayor que n]
$$
\hat{\mathbf{w}} = \mathbf{X}_p^\top(\mathbf{X}_p\mathbf{X}_p^\top)^{-1}\mathbf{y}
$$

- $\hat{\mathbf{w}}$: coeficientes estimados; $\mathbf{X}_p$: matriz de $n$ filas, una por ejemplo, y $p$ columnas, una por variable; $\mathbf{y}$: vector de las $n$ salidas; $\mathbf{X}_p^\top$: transpuesta; $(\mathbf{X}_p\mathbf{X}_p^\top)^{-1}$: inversa de la matriz de $n$ por $n$, que existe cuando las filas son linealmente independientes; $\lVert \mathbf{w} \rVert$: norma euclidiana. Entre todas las soluciones de $\mathbf{X}_p\mathbf{w} = \mathbf{y}$, es la de menor $\lVert \mathbf{w} \rVert$.
:::

:::formula[Límite de ridge]
$$
\hat{\mathbf{w}}_{\text{norma mín}} = \lim_{\lambda \to 0^{+}} (\mathbf{X}_p^\top \mathbf{X}_p + \lambda \mathbf{I})^{-1}\mathbf{X}_p^\top \mathbf{y}
$$

- $\lambda$: parámetro de regularización; $\mathbf{I}$: matriz identidad de $p$ por $p$; $\top$: transpuesta; $(\cdot)^{-1}$: inversa, que existe para todo $\lambda > 0$.
:::

:::formula[Coeficientes de las variables]
$$
\beta_j = Z_j\, j^{-a}, \qquad Z_j \sim \mathcal{N}(0, 1)
$$

- $\beta_j$: coeficiente verdadero de la variable $j$; $a$: caída; $Z_j$: factor aleatorio normal estándar.
:::

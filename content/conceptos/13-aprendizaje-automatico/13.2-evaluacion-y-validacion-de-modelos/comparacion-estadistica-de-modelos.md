---
id: comparacion-estadistica-de-modelos
titulo: Comparación estadística de modelos
titulo_en: Statistical comparison of models
alias:
  - prueba t pareada entre modelos
  - prueba de McNemar
  - significancia de diferencias entre modelos
modulo: 13
submodulo: '13.2'
orden: 33
nivel: basico
prerrequisitos:
  - validacion-cruzada-k-fold
relaciones:
  - tipo: relacionado
    id: validacion-cruzada-anidada
etiquetas:
  - prueba pareada
  - McNemar
  - valor p
  - variabilidad entre pliegues
  - selección de modelos
resumen: >
  Procedimientos para decidir si la diferencia de desempeño entre dos modelos es real o puede explicarse por
  el azar de los datos, comparándolos en los mismos pliegues o en los mismos casos.
formula: 't = \frac{\bar d}{s_d / \sqrt{k}}, \quad d_j = \widehat{\text{err}}_j(A) - \widehat{\text{err}}_j(B), \qquad \chi^2_{\text{McN}} = \frac{(|b - c| - 1)^2}{b + c}'
visualizacion:
  componente: CrossValidationViz
  parametros:
    modo: comparacion
    valores:
      gradoA: 3
      gradoB: 5
      k: 10
      n: 80
      ruido: 0.3
    casos:
      - nombre: 'Dos modelos de precio parecidos'
        descripcion: 'Polinomios de grado 3 y 5 con 80 datos: las diferencias por pliegue van en ambas direcciones y la prueba no encuentra una diferencia clara.'
        valores: {gradoA: 3, gradoB: 5, k: 10, n: 80, ruido: 0.3}
      - nombre: 'Un modelo claramente peor'
        descripcion: 'Una recta contra un polinomio de grado 3: casi todas las líneas bajan hacia B y el valor p es muy pequeño.'
        valores: {gradoA: 1, gradoB: 3, k: 10, n: 80, ruido: 0.3}
      - nombre: 'Pocos datos'
        descripcion: 'Con 30 datos y 5 pliegues, incluso diferencias reales pueden no alcanzar significancia.'
        valores: {gradoA: 1, gradoB: 3, k: 5, n: 30, ruido: 0.6}
referencias:
  - clave: james-isl
  - clave: casella-berger
publicado: true
---

## Intuición

Dos modelos de precios se evalúan con validación cruzada: uno tiene un error medio de 0.120 y el otro de 0.115. ¿Es mejor el segundo, o la diferencia se debe a qué datos tocaron en cada pliegue? Con otra muestra el orden podría invertirse. Antes de cambiar de modelo, conviene preguntar si la diferencia es mayor que la que produciría el azar.

La clave es comparar en pareja. Si ambos modelos se evalúan en los mismos pliegues, cada pliegue da una diferencia, y lo que importa es si esas diferencias son consistentemente de un mismo signo. Un pliegue difícil sube el error de ambos y la diferencia lo cancela. Con las diferencias por pliegue se puede aplicar una prueba t pareada: si su promedio es grande comparado con su variación, la diferencia probablemente es real.

Para clasificadores evaluados en un mismo conjunto de prueba, la prueba de McNemar compara los casos en que discrepan: cuántos acierta solo uno y cuántos solo el otro. Si discrepan pocas veces o de manera equilibrada, no hay evidencia de que uno sea mejor.

## Definición

:::definicion[Prueba t pareada sobre pliegues]
Sean $\widehat{\text{err}}_j(A)$ y $\widehat{\text{err}}_j(B)$ los errores de dos modelos en el pliegue $j$ de una misma validación cruzada de $k$ pliegues, y $d_j$ su diferencia. Con $\bar d$ la media y $s_d$ la desviación estándar de las $d_j$,
$$
t = \frac{\bar d}{s_d / \sqrt{k}},
$$
que se compara con una distribución $t$ de Student con $k - 1$ grados de libertad.
:::

:::definicion[Prueba de McNemar]
En un mismo conjunto de prueba, sea $b$ el número de casos que acierta A y falla B, y $c$ los que falla A y acierta B. Con la corrección por continuidad,
$$
\chi^2_{\text{McN}} = \frac{(|b - c| - 1)^2}{b + c},
$$
que se compara con una chi cuadrada con un grado de libertad.
:::

Las diferencias entre pliegues no son independientes, porque los pliegues comparten datos de entrenamiento; la prueba t sobre pliegues tiende por ello a dar valores p demasiado pequeños.

:::nota[Qué representa cada elemento]
- $d_j$ = cuánto mejor o peor le fue a un modelo que al otro en el pliegue $j$.
- $b$, $c$ = los casos en que los modelos discrepan, a favor de uno o del otro.
- El valor p = qué tan raro sería un resultado así si los modelos fueran igual de buenos.
:::

:::nota[Qué hace cada parámetro]
- **$d_A$, $d_B$, grados de los modelos:** cuanto más distintos en desempeño, más líneas bajan hacia el mismo lado y menor el valor p.
- **$k$, pliegues:** más pliegues dan más diferencias para la prueba, pero más correlacionadas.
- **$n$, tamaño de la muestra:** con más datos, las diferencias por pliegue son menos ruidosas.
- **$\sigma$, ruido:** si aumenta, las diferencias son más ruidosas y es más difícil detectar una diferencia real.
:::

:::nota[Qué significa cada símbolo]
- $k$: número de pliegues; $d_j$: diferencia de errores en el pliegue $j$; $\bar d$, $s_d$: su media y su desviación estándar.
- $t$: estadístico t pareado; $b$, $c$: discordancias; $\chi^2_{\text{McN}}$: estadístico de McNemar.
:::

## Cómo usar la visualización

Cada línea une el error de un pliegue con el modelo A, a la izquierda, y con el modelo B, a la derecha; es naranja si B fue mejor en ese pliegue y azul si lo fue A. La línea resaltada es el pliegue actual, que la reproducción recorre. El panel da los errores medios, cuántos pliegues gana B, la diferencia media, el estadístico t y su valor p.

Compara los grados 3 y 5 y observa líneas en ambas direcciones. Carga el caso de un modelo claramente peor. Reduce los datos y el número de pliegues y observa cómo sube el valor p.

## Ejemplo

Dos modelos se evalúan con los mismos 5 pliegues; las diferencias A menos B de sus errores son $0.02$, $0.01$, $0.03$, $0.02$ y $0.02$.

1. Media: $\bar d = 0.10/5 = 0.02$. Todas son positivas: B fue mejor en los cinco pliegues.
2. Desviación: $s_d = \sqrt{(0 + 0.0001 + 0.0001 + 0 + 0)/4} \approx 0.0071$.
3. Estadístico: $t = 0.02/(0.0071/\sqrt{5}) \approx 6.3$, con 4 grados de libertad; el valor p bilateral es cercano a 0.003.
4. En un conjunto de prueba, A acierta y B falla 8 casos, y A falla y B acierta 20: $\chi^2 = (|8 - 20| - 1)^2/28 = 121/28 \approx 4.32$, con valor p cercano a 0.04.
5. Si las discordancias fueran 13 y 15, $\chi^2 = 1/28 \approx 0.036$ y no habría evidencia de diferencia.

:::figura[Un modelo claramente peor: una recta contra un polinomio de grado 3; casi todas las líneas bajan hacia B y el valor p es muy pequeño.]{componente="CrossValidationViz"}
```yaml
modo: comparacion
valores:
  gradoA: 1
  gradoB: 3
  k: 10
  n: 80
  ruido: 0.3
```
:::

## Propiedades

- **Emparejar reduce la varianza:** las dificultades comunes de cada pliegue se cancelan en la diferencia.
- **Dependencia entre pliegues:** las diferencias no son independientes y la prueba t sobre pliegues es optimista; existen correcciones, como la de Nadeau y Bengio.
- **McNemar usa solo las discordancias:** los casos en que ambos aciertan o ambos fallan no aportan información sobre cuál es mejor.
- **Significancia no es relevancia:** con muchos datos, diferencias minúsculas resultan significativas sin importar en la práctica.
- **Comparaciones múltiples:** al comparar muchos modelos, la probabilidad de encontrar una diferencia por azar crece.

:::figura[Pocos datos: con 30 datos y 5 pliegues, aun una diferencia real entre una recta y un polinomio de grado 3 puede dar un valor p por encima de 0.05, aquí cercano a 0.11.]{componente="CrossValidationViz"}
```yaml
modo: comparacion
valores:
  gradoA: 1
  gradoB: 3
  k: 5
  n: 30
  ruido: 0.6
```
:::

## Errores comunes

- **Comparar errores medios sin variabilidad.** Una diferencia de 0.005 puede ser ruido.
- **Usar pliegues distintos para cada modelo.** Se pierde el emparejamiento y la comparación se vuelve mucho menos sensible.
- **Tratar los pliegues como independientes sin advertirlo.** El valor p de la prueba t pareada simple subestima la incertidumbre.
- **Probar muchos modelos y reportar solo el significativo.** Hay que corregir por comparaciones múltiples o usar un conjunto de prueba aparte.

:::figura[Modelos parecidos: los grados 3 y 5 se reparten las victorias entre pliegues y la diferencia media es pequeña comparada con su variación.]{componente="CrossValidationViz"}
```yaml
modo: comparacion
valores:
  gradoA: 3
  gradoB: 5
  k: 10
  n: 80
  ruido: 0.3
```
:::

## Conexiones

Usa los errores por pliegue de la [[validacion-cruzada-k-fold]] y, cuando además se eligen hiperparámetros, conviene hacerla dentro de una [[validacion-cruzada-anidada]]. La prueba t pareada usa la [[distribucion-t-de-student]] y la de McNemar, la [[distribucion-chi-cuadrada]]. Sus resultados son evidencia estadística, no garantías, como cualquier contraste de hipótesis.

## Formulario

:::formula[Prueba t pareada]
$$
t = \frac{\bar d}{s_d / \sqrt{k}}, \qquad d_j = \widehat{\text{err}}_j(A) - \widehat{\text{err}}_j(B)
$$

- $\bar d$: media de las diferencias; $s_d$: su desviación estándar; $k$: pliegues; se compara con $t_{k-1}$.
:::

:::formula[Prueba de McNemar]
$$
\chi^2_{\text{McN}} = \frac{(|b - c| - 1)^2}{b + c}
$$

- $b$: casos que solo A acierta; $c$: casos que solo B acierta; se compara con $\chi^2_1$.
:::

:::formula[Corrección de Nadeau y Bengio]
$$
t_{\text{corr}} = \frac{\bar d}{\sqrt{\big(\frac{1}{k} + \frac{n_{\text{val}}}{n_{\text{ent}}}\big)\,s_d^2}}
$$

- $n_{\text{val}}$, $n_{\text{ent}}$: tamaños de validación y de entrenamiento de cada pliegue; infla la varianza para compensar la dependencia.
:::

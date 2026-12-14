---
id: estadisticos-u
titulo: Estadísticos U
titulo_en: U-statistics
alias:
  - estadísticos U de Hoeffding
  - estimadores insesgados por pares
modulo: 6
submodulo: '6.6'
orden: 14
nivel: avanzado
prerrequisitos:
  - prueba-u-de-mann-whitney
  - sesgo-de-un-estimador
  - varianza-muestral
etiquetas:
  - inferencia
  - no paramétrica
  - estimación insesgada
  - teoría asintótica
resumen: >
  Promedian una función simétrica h sobre todos los subconjuntos de r observaciones. Son estimadores
  insesgados de E[h], de varianza mínima entre los insesgados en modelos no paramétricos, y asintóticamente normales.
formula: 'U_n = \binom{n}{r}^{-1} \sum_{i_1 < \dots < i_r} h(X_{i_1}, \dots, X_{i_r})'
visualizacion:
  componente: RankTestLab
  parametros:
    modo: estadistico-u
    n: 10
    nucleo: varianza
referencias:
  - clave: wasserman
  - clave: durrett
publicado: true
---

## Intuición

Para estimar la varianza de una población basta con dos observaciones: si $X_1$ y $X_2$ son independientes, $(X_1 - X_2)^2/2$ tiene esperanza exactamente $\sigma^2$. Con dos datos ese estimador es muy ruidoso, pero con $n$ datos se puede calcular para cada uno de los $\binom{n}{2}$ pares y promediar. El promedio sigue siendo insesgado y su varianza es mucho menor. Ese promedio es, exactamente, la varianza muestral con denominador $n - 1$.

Un estadístico U generaliza la receta: se elige una función $h$ de unas pocas observaciones cuyo valor esperado es la cantidad de interés (el **núcleo**) y se promedia sobre todos los subconjuntos posibles. Así se obtienen la varianza muestral, la diferencia media de Gini, el estadístico de Mann-Whitney o la $\tau$ de Kendall, y una sola teoría explica su sesgo, su varianza y su distribución asintótica.

## Definición

:::definicion[Estadístico U]
Sean $X_1, \dots, X_n$ independientes con distribución $F$ y $h: \mathbb{R}^r \to \mathbb{R}$ una función simétrica con $\theta = \mathbb{E}[h(X_1, \dots, X_r)]$. El estadístico U de orden $r$ es
$$
U_n = \binom{n}{r}^{-1} \sum_{1 \le i_1 < \dots < i_r \le n} h(X_{i_1}, \dots, X_{i_r}),
$$
y cumple $\mathbb{E}[U_n] = \theta$. Con $h_1(x) = \mathbb{E}[h(x, X_2, \dots, X_r)]$ y $\zeta_1 = \operatorname{Var}(h_1(X_1)) > 0$, el teorema de Hoeffding da
$$
\sqrt{n}\,(U_n - \theta) \xrightarrow{d} \mathcal{N}(0,\ r^2 \zeta_1).
$$
:::

:::nota[Qué significa cada símbolo]
- $X_i$: observaciones; $F$: su distribución; $n$: tamaño de muestra; $r$: orden (número de argumentos del núcleo).
- $h$: núcleo simétrico; $\theta$: parámetro estimado; $\binom{n}{r}$: número de subconjuntos de tamaño $r$.
- $i_1 < \dots < i_r$: índices de un subconjunto; $U_n$: estadístico U.
- $h_1$: proyección del núcleo sobre un argumento; $\zeta_1$: su varianza; $\xrightarrow{d}$: convergencia en distribución.
:::

## Cómo usar la visualización

La matriz tiene una casilla por cada par de observaciones (fila $i$, columna $j$, con $i < j$); los números de la izquierda son los datos. En cada paso se evalúa el núcleo en un par y la casilla se colorea según su valor. A la derecha, el promedio acumulado de los valores calculados; con todos los pares es el estadístico U. La línea verde es el valor poblacional cuando tiene forma cerrada.

Experimentos sugeridos:

1. Con el núcleo de varianza, comprobar en las lecturas que U coincide con $s^2$ y no con la varianza que divide entre $n$.
2. Cambiar al núcleo de Gini con población exponencial y comparar el resultado con el valor poblacional, 1.
3. Con población Cauchy y el núcleo de varianza, ver que el promedio salta sin estabilizarse: $\theta$ no existe.

## Ejemplo

Cuatro tiempos de reparación (h): 2, 3, 5, 6. Núcleo $h(a, b) = |a - b|$, la diferencia media de Gini.

1. Pares: $|2-3| = 1$, $|2-5| = 3$, $|2-6| = 4$, $|3-5| = 2$, $|3-6| = 3$, $|5-6| = 1$.
2. $U_4 = (1 + 3 + 4 + 2 + 3 + 1)/6 = 14/6 = 2.33$ h.
3. Con $h(a, b) = (a - b)^2/2$: $(0.5 + 4.5 + 8 + 2 + 4.5 + 0.5)/6 = 20/6 = 3.33$, que es la varianza muestral $s^2$: media 4, desviaciones $-2, -1, 1, 2$, suma de cuadrados 10, entre $n - 1 = 3$.

:::figura[Núcleo de Gini con población exponencial: la matriz se llena y el promedio de las diferencias absolutas termina en 0.79, contra el valor poblacional 1; con 14 datos la diferencia es variación muestral.]{componente="RankTestLab"}
```yaml
modo: estadistico-u
n: 14
nucleo: gini
forma: exponencial
```
:::

## Propiedades

- **Insesgadez:** $\mathbb{E}[U_n] = \theta$ para todo $n \ge r$.
- **Varianza mínima:** en la familia no paramétrica de todas las distribuciones, $U_n$ es el estimador insesgado de varianza mínima de $\theta$, porque es función de los estadísticos de orden, que son suficientes y completos.
- **Varianza exacta:** $\operatorname{Var}(U_n) = \binom{n}{r}^{-1}\sum_{c=1}^{r}\binom{r}{c}\binom{n-r}{r-c}\zeta_c$, cuyo término dominante es $r^2\zeta_1/n$.
- **Ejemplos:** media ($r = 1$, $h(x) = x$), varianza muestral ($h = (x_1 - x_2)^2/2$), estadístico de Wilcoxon de una muestra ($h = \mathbf{1}\{x_1 + x_2 > 0\}$), Mann-Whitney como estadístico U de dos muestras.

:::figura[Núcleo de Wilcoxon, 1{xᵢ + xⱼ > 0}: cada casilla vale 0 o 1 y el promedio, 0.49 en esta muestra de 12, estima la probabilidad de que la suma de dos observaciones sea positiva, que en la población vale 0.76.]{componente="RankTestLab"}
```yaml
modo: estadistico-u
n: 12
nucleo: wilcoxon
forma: normal
```
:::

## Errores comunes

- **Incluir los pares de un dato consigo mismo.** El estadístico V que los incluye tiene sesgo de orden $1/n$; la varianza que divide entre $n$ es un ejemplo.
- **Usar un núcleo no simétrico sin simetrizarlo.** Se promedia $h$ sobre todas las permutaciones de sus argumentos antes de formar $U_n$.
- **Aplicar la normal asintótica con $\zeta_1 = 0$** (caso degenerado): la ley límite deja de ser normal y la escala es $n$, no $\sqrt{n}$.

:::figura[Población Cauchy con el núcleo de varianza: algunos pares dan valores enormes y el promedio no se estabiliza, porque la varianza poblacional no existe.]{componente="RankTestLab"}
```yaml
modo: estadistico-u
n: 16
nucleo: varianza
forma: cauchy
```
:::

## Conexiones

La [[prueba-u-de-mann-whitney]] es el estadístico U de dos muestras con núcleo $\mathbf{1}\{x > y\}$; la [[varianza-muestral]] es el de orden 2 más conocido, y su insesgadez resuelve el [[sesgo-de-un-estimador]] de la versión que divide entre $n$. El [[estimador-de-hodges-lehmann]] es la mediana de los mismos promedios de pares que forman el núcleo de Wilcoxon.

## Formulario

:::formula[Estadístico U de orden r]
$$
U_n = \binom{n}{r}^{-1} \sum_{1 \le i_1 < \dots < i_r \le n} h(X_{i_1}, \dots, X_{i_r})
$$

- $U_n$: estadístico U; $n$: tamaño de muestra; $r$: orden; $h$: núcleo simétrico; $X_{i_k}$: observaciones del subconjunto.
:::

:::formula[Insesgadez]
$$
\mathbb{E}[U_n] = \theta = \mathbb{E}[h(X_1, \dots, X_r)]
$$

- $\theta$: parámetro que estima el núcleo; $\mathbb{E}$: esperanza.
:::

:::formula[Varianza muestral como estadístico U]
$$
s^2 = \binom{n}{2}^{-1} \sum_{i < j} \frac{(X_i - X_j)^2}{2}
$$

- $s^2$: varianza muestral con denominador $n - 1$; $X_i$, $X_j$: par de observaciones.
:::

:::formula[Normalidad asintótica de Hoeffding]
$$
\sqrt{n}\,(U_n - \theta) \xrightarrow{d} \mathcal{N}(0,\ r^2\zeta_1),\qquad \zeta_1 = \operatorname{Var}\big(h_1(X_1)\big),\ h_1(x) = \mathbb{E}[h(x, X_2, \dots, X_r)]
$$

- $h_1$: proyección del núcleo; $\zeta_1$: su varianza; $\xrightarrow{d}$: convergencia en distribución; $\mathcal{N}$: normal.
:::

:::formula[Varianza exacta]
$$
\operatorname{Var}(U_n) = \binom{n}{r}^{-1}\sum_{c=1}^{r}\binom{r}{c}\binom{n-r}{r-c}\zeta_c
$$

- $\zeta_c$: covarianza entre dos evaluaciones del núcleo que comparten $c$ observaciones; $c$: número de observaciones compartidas.
:::

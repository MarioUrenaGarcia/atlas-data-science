---
id: estimador-de-hodges-lehmann
titulo: Estimador de Hodges-Lehmann
titulo_en: Hodges-Lehmann estimator
alias:
  - mediana de los promedios de Walsh
  - estimador HL
modulo: 6
submodulo: '6.6'
orden: 9
nivel: intermedio
prerrequisitos:
  - prueba-de-rangos-con-signo-de-wilcoxon
  - prueba-u-de-mann-whitney
etiquetas:
  - inferencia
  - no paramétrica
  - estimación
  - robustez
  - rangos
resumen: >
  Estima el centro de una distribución simétrica como la mediana de los promedios de todos los pares,
  y el desplazamiento entre dos grupos como la mediana de todas las diferencias entre ellos.
formula: '\hat{\theta}_{HL} = \operatorname{mediana}_{i \le j} \frac{X_i + X_j}{2},\qquad \hat{\Delta}_{HL} = \operatorname{mediana}_{i, j}(Y_j - X_i)'
visualizacion:
  componente: RankTestLab
  parametros:
    modo: hodges-lehmann
    muestras: 1
    n: 8
    efecto: 1
    atipicos: 1
referencias:
  - clave: wasserman
  - clave: casella-berger
publicado: true
---

## Intuición

Una empresa prueba una ruta nueva y registra cuántos minutos ahorra en 8 viajes; uno de ellos coincidió con un accidente y "ahorró" $-20$ minutos. La media se desploma por ese viaje. La mediana lo ignora, pero también desperdicia información: solo mira el dato del centro.

El estimador de Hodges-Lehmann toma un camino intermedio. Forma todos los promedios de pares de viajes (incluyendo cada viaje consigo mismo), que se llaman promedios de Walsh, y toma su mediana. El viaje anómalo contamina los promedios en que participa, pero esos promedios quedan en una cola y la mediana de todos ellos casi no se mueve. Con datos normales, en cambio, el resultado es casi tan preciso como la media. Para dos grupos se hace lo mismo con las diferencias entre cada viaje de una ruta y cada viaje de la otra.

## Definición

:::definicion[Estimador de Hodges-Lehmann de una muestra]
Para $X_1, \dots, X_n$ simétricas alrededor de $\theta$, los **promedios de Walsh** son $W_{ij} = (X_i + X_j)/2$ con $1 \le i \le j \le n$, en total $n(n+1)/2$. El estimador es
$$
\hat{\theta}_{HL} = \operatorname{mediana}\{W_{ij} : i \le j\}.
$$
Es el valor $\theta$ que hace que la suma de rangos con signo de $X_i - \theta$ quede en su valor esperado $n(n+1)/4$.
:::

:::definicion[Estimador de Hodges-Lehmann de dos muestras]
Para $X_1, \dots, X_m$ y $Y_1, \dots, Y_n$ con $Y \overset{d}{=} X + \Delta$, el estimador del desplazamiento es
$$
\hat{\Delta}_{HL} = \operatorname{mediana}\{Y_j - X_i : 1 \le i \le m,\ 1 \le j \le n\},
$$
el valor $\Delta$ que pone el estadístico de Mann-Whitney de $X$ contra $Y - \Delta$ en su centro $mn/2$.
:::

:::nota[Qué significa cada símbolo]
- $X_i$, $Y_j$: observaciones; $n$, $m$: tamaños de muestra; $\theta$: centro de simetría.
- $W_{ij}$: promedio de Walsh del par $(i, j)$; $\hat{\theta}_{HL}$: estimador de una muestra.
- $\Delta$: desplazamiento entre las distribuciones; $\overset{d}{=}$: igualdad en distribución; $\hat{\Delta}_{HL}$: estimador de dos muestras.
:::

## Cómo usar la visualización

Arriba están los minutos ahorrados en cada viaje. En cada paso se toma un par de viajes, se marca con un arco y su promedio cae a la pila de abajo. La línea ámbar es la mediana de los promedios calculados hasta ese momento; al terminar aparecen la media (rosa) y la mediana de los viajes (verde olivo). En el modo de dos muestras, la pila son las diferencias entre rutas.

Experimentos sugeridos:

1. Quitar los viajes con retraso: las tres líneas se acercan.
2. Subir a 3 los viajes con retraso: la media se aleja mucho y Hodges-Lehmann apenas se mueve.
3. Cambiar a dos muestras y comparar la diferencia de medias con el desplazamiento de Hodges-Lehmann.

## Ejemplo

Cuatro mediciones de la concentración de un contaminante (ppm): 2, 3, 5, 14.

1. Promedios de Walsh ($i \le j$): $2, 2.5, 3.5, 8, 3, 4, 8.5, 5, 9.5, 14$ (diez en total).
2. Ordenados: 2, 2.5, 3, 3.5, 4, 5, 8, 8.5, 9.5, 14.
3. La mediana de diez valores es el promedio del quinto y el sexto: $(4 + 5)/2 = 4.5$.
4. Comparación: media 6, mediana 4. El valor 14 arrastra la media; Hodges-Lehmann queda cerca de la mediana sin descartar la información de los demás datos.

:::figura[Ocho viajes con uno muy retrasado: los promedios en que participa forman un grupo aparte a la izquierda, la media se desploma a 1.59 min y Hodges-Lehmann queda en 4.15 min, junto al grueso de los datos.]{componente="RankTestLab"}
```yaml
modo: hodges-lehmann
muestras: 1
n: 8
efecto: 1
atipicos: 1
semilla: 9
```
:::

## Propiedades

- **Punto de quiebre** de $1 - 1/\sqrt{2} \approx 0.29$: hace falta contaminar cerca del 29 % de los datos para llevarlo a valores arbitrarios (la media se rompe con uno solo).
- **Eficiencia:** $3/\pi \approx 0.955$ frente a la media con datos normales, y mucho mayor con colas pesadas.
- **Intervalo de confianza:** los promedios de Walsh ordenados, cortados en los cuantiles de la ley de $W^+$, dan un intervalo para $\theta$ asociado a la prueba de Wilcoxon.
- **Equivariancia:** si a todos los datos se les suma $c$, el estimador aumenta en $c$; si se multiplican por $a$, se multiplica por $a$.

:::figura[Dos rutas con un desplazamiento real de 4 minutos y dos viajes muy retrasados en la ruta nueva: la diferencia de medias se infla a 11.96 min, mientras la mediana de las 64 diferencias queda en 6.15 min.]{componente="RankTestLab"}
```yaml
modo: hodges-lehmann
muestras: 2
n: 8
efecto: 1
atipicos: 2
```
:::

## Errores comunes

- **Olvidar los pares de un dato consigo mismo** ($i = j$); sin ellos el estimador cambia ligeramente y ya no corresponde a la prueba de Wilcoxon.
- **Usarlo con distribuciones muy asimétricas** como si estimara la mediana: en ese caso estima la pseudomediana, que no coincide con ella.
- **Calcular en dos muestras la diferencia de medianas** en lugar de la mediana de las diferencias; son estimadores distintos.

:::figura[Sin viajes retrasados y datos normales: la media (3.25 min) y Hodges-Lehmann (3.20 min) prácticamente coinciden; la mediana, más variable, queda en 3.90 min.]{componente="RankTestLab"}
```yaml
modo: hodges-lehmann
muestras: 1
n: 10
efecto: 1
atipicos: 0
```
:::

## Conexiones

Es el estimador asociado a la [[prueba-de-rangos-con-signo-de-wilcoxon]] y, en dos muestras, a la [[prueba-u-de-mann-whitney]]. Combina la robustez de la [[mediana]] con una eficiencia cercana a la de la media.

## Formulario

:::formula[Hodges-Lehmann de una muestra]
$$
\hat{\theta}_{HL} = \operatorname{mediana}_{1 \le i \le j \le n} \frac{X_i + X_j}{2}
$$

- $\hat{\theta}_{HL}$: estimador del centro; $X_i$, $X_j$: observaciones; $n$: tamaño de muestra; hay $n(n+1)/2$ promedios.
:::

:::formula[Hodges-Lehmann de dos muestras]
$$
\hat{\Delta}_{HL} = \operatorname{mediana}_{i, j}(Y_j - X_i)
$$

- $\hat{\Delta}_{HL}$: estimador del desplazamiento; $X_i$: observaciones del grupo 1; $Y_j$: del grupo 2; hay $mn$ diferencias.
:::

:::formula[Punto de quiebre]
$$
\varepsilon^{*} = 1 - \frac{1}{\sqrt{2}} \approx 0.29
$$

- $\varepsilon^{*}$: fracción de datos contaminados que puede tolerar el estimador antes de romperse.
:::

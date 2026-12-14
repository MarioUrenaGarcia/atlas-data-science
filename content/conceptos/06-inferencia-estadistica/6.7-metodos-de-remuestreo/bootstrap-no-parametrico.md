---
id: bootstrap-no-parametrico
titulo: Bootstrap no paramétrico
titulo_en: Nonparametric bootstrap
alias:
  - bootstrap
  - remuestreo con reemplazo
  - bootstrap de Efron
modulo: 6
submodulo: '6.7'
orden: 1
nivel: intermedio
prerrequisitos:
  - error-estandar
  - distribucion-empirica
etiquetas:
  - inferencia
  - remuestreo
  - simulación
  - error estándar
resumen: >
  Aproxima la distribución muestral de un estadístico remuestreando con reemplazo la propia muestra:
  la distribución empírica hace el papel de la población desconocida.
formula: '\widehat{\operatorname{ee}}_{\text{boot}} = \sqrt{\frac{1}{B-1}\sum_{b=1}^{B}\big(\hat{\theta}^{*}_b - \bar{\theta}^{*}\big)^2}'
visualizacion:
  componente: ResamplingViz
  parametros:
    modo: bootstrap
    n: 12
    estadistico: media
    replicas: 200
    comparar: true
    semilla: 14
referencias:
  - clave: wasserman
  - clave: hastie-esl
publicado: true
---

## Intuición

Para saber cuánto variaría la mediana del consumo de agua de 12 hogares, lo ideal sería volver a la ciudad muchas veces, sacar otros 12 hogares y ver cómo cambia la mediana. Eso es imposible: solo hay una muestra.

El bootstrap usa la muestra como si fuera la ciudad. Pone los 12 consumos en una urna y extrae 12 con reemplazo: algunos hogares salen dos o tres veces y otros no salen. Con esa muestra de imitación calcula la mediana, y repite cientos de veces. La dispersión de esas medianas imita la que tendría la mediana si se pudieran tomar muestras nuevas de la población. Funciona porque, con un tamaño de muestra razonable, la muestra se parece a la población, y remuestrear de ella se parece a muestrear de la población. El método no requiere fórmulas, así que sirve para estadísticos cuyo error estándar no tiene expresión sencilla, como la mediana o un cociente.

## Definición

:::definicion[Bootstrap no paramétrico]
Sea $X_1, \dots, X_n$ una muestra de $F$ y $\hat{\theta} = T(X_1, \dots, X_n)$ un estimador. Sea $\hat{F}_n$ la distribución empírica, que asigna probabilidad $1/n$ a cada observación. Para $b = 1, \dots, B$:

1. Extraer $X^{*}_{1}, \dots, X^{*}_{n}$ de $\hat{F}_n$, es decir, $n$ veces con reemplazo de la muestra.
2. Calcular la réplica $\hat{\theta}^{*}_b = T(X^{*}_1, \dots, X^{*}_n)$.

La distribución de las réplicas aproxima la distribución muestral de $\hat{\theta}$. El error estándar y el sesgo se estiman con
$$
\widehat{\operatorname{ee}}_{\text{boot}} = \sqrt{\frac{1}{B-1}\sum_{b=1}^{B}\big(\hat{\theta}^{*}_b - \bar{\theta}^{*}\big)^2},\qquad \widehat{\text{sesgo}} = \bar{\theta}^{*} - \hat{\theta}.
$$
:::

:::nota[Qué significa cada símbolo]
- $X_i$: observación; $F$: distribución poblacional; $n$: tamaño de muestra; $T$: regla que calcula el estimador.
- $\hat{\theta}$: estimación con la muestra original; $\hat{F}_n$: distribución empírica.
- $X^{*}_i$: observación remuestreada; $B$: número de réplicas; $\hat{\theta}^{*}_b$: réplica $b$; $\bar{\theta}^{*}$: promedio de las réplicas.
- $\widehat{\operatorname{ee}}_{\text{boot}}$: error estándar bootstrap; $\widehat{\text{sesgo}}$: sesgo estimado.
:::

## Cómo usar la visualización

Arriba están los consumos mensuales (m³) de los hogares de la muestra. En cada paso se forma una réplica: los hogares atenuados no salieron y los marcados con x2 o x3 salieron repetidos. El estadístico de cada réplica cae al histograma de abajo. La línea ámbar es la estimación con la muestra original; la línea verde escalonada es la distribución muestral real, obtenida con 2000 muestras nuevas de la población, algo que en la práctica no se tiene.

Experimentos sugeridos:

1. Comparar el error estándar bootstrap con el real en las lecturas: suelen parecerse aunque el histograma esté centrado en la muestra y no en la población.
2. Cambiar el estadístico a la mediana: el histograma se vuelve irregular, porque la mediana de una réplica solo puede tomar unos cuantos valores.
3. Subir el tamaño de muestra a 30: el bootstrap y la distribución real se acercan.

## Ejemplo

Cinco hogares consumen 8, 11, 12, 15 y 24 m³; media $\bar{x} = 14$.

1. Una réplica posible: 11, 24, 11, 8, 15 (el hogar de 11 salió dos veces, el de 12 ninguna). Su media es 13.8.
2. Tras $B = 1000$ réplicas, la desviación estándar de las medias resulta cercana a 2.5 m³.
3. Fórmula de comparación: la media tiene error estándar $\sigma/\sqrt{n}$; con la desviación de la distribución empírica, $\hat{\sigma} = \sqrt{\frac{1}{5}\sum(x_i - 14)^2} = \sqrt{30} = 5.48$, se obtiene $5.48/\sqrt{5} = 2.45$ m³. El bootstrap de la media reproduce esa fórmula sin usarla.

:::figura[Bootstrap de la mediana de 12 hogares: las réplicas solo toman unos cuantos valores y el histograma es irregular, pero su dispersión aproxima la de la distribución real.]{componente="ResamplingViz"}
```yaml
modo: bootstrap
n: 12
estadistico: mediana
replicas: 400
comparar: true
```
:::

## Propiedades

- **Principio de sustitución:** reemplaza $F$ por $\hat{F}_n$ en la cantidad que se quiere conocer; el remuestreo solo calcula por simulación lo que sería difícil calcular a mano.
- **Consistencia:** para estadísticos suaves, como medias, cuantiles centrales o coeficientes de regresión, la distribución bootstrap converge a la verdadera.
- **Número de réplicas:** para un error estándar bastan unos cientos; para intervalos con percentiles extremos conviene $B \ge 1000$.
- **Hay $\binom{2n-1}{n}$ remuestreos distintos;** con $n = 12$ son 1352078, por eso se usa una muestra al azar de ellos.
- **Falla** con estadísticos que dependen de los extremos (el máximo) o con datos dependientes si se remuestrean observaciones sueltas.

:::figura[Bootstrap de la media con intervalo percentil: las réplicas se centran en la media de la muestra, no en el valor de la población.]{componente="ResamplingViz"}
```yaml
modo: bootstrap
n: 20
estadistico: media
replicas: 400
intervalo: true
comparar: true
```
:::

## Errores comunes

- **Creer que el bootstrap genera información nueva.** Solo reutiliza la muestra; si la muestra está sesgada, las réplicas también.
- **Esperar que el histograma esté centrado en el valor poblacional.** Está centrado en la estimación de la muestra.
- **Remuestrear menos o más de $n$ observaciones** en cada réplica: el tamaño debe ser el original para imitar la variabilidad correcta.

:::figura[Muestra de 5 hogares: con tan pocos datos la distribución empírica describe mal a la población y el error estándar bootstrap puede alejarse del real.]{componente="ResamplingViz"}
```yaml
modo: bootstrap
n: 5
estadistico: media
replicas: 400
comparar: true
```
:::

## Conexiones

Estima el [[error-estandar]] a partir de la [[distribucion-empirica]]. Sus variantes son el [[bootstrap-parametrico]], el [[bootstrap-por-bloques]] y los intervalos [[intervalo-bootstrap-percentil]], [[intervalo-bootstrap-bca]] e [[intervalo-bootstrap-t]]. El [[jackknife]] es un antecesor determinista.

## Formulario

:::formula[Réplica bootstrap]
$$
\hat{\theta}^{*}_b = T(X^{*}_1, \dots, X^{*}_n),\qquad X^{*}_i \sim \hat{F}_n
$$

- $\hat{\theta}^{*}_b$: réplica $b$; $T$: estadístico; $X^{*}_i$: extracción con reemplazo; $\hat{F}_n$: distribución empírica.
:::

:::formula[Error estándar bootstrap]
$$
\widehat{\operatorname{ee}}_{\text{boot}} = \sqrt{\frac{1}{B-1}\sum_{b=1}^{B}\big(\hat{\theta}^{*}_b - \bar{\theta}^{*}\big)^2}
$$

- $B$: número de réplicas; $\bar{\theta}^{*} = \frac{1}{B}\sum_b \hat{\theta}^{*}_b$: promedio de las réplicas.
:::

:::formula[Sesgo bootstrap]
$$
\widehat{\text{sesgo}} = \bar{\theta}^{*} - \hat{\theta}
$$

- $\hat{\theta}$: estimación con la muestra original.
:::

:::formula[Distribución empírica]
$$
\hat{F}_n(x) = \frac{1}{n}\sum_{i=1}^{n}\mathbf{1}\{X_i \le x\}
$$

- $\hat{F}_n(x)$: proporción de observaciones menores o iguales que $x$; $\mathbf{1}\{\cdot\}$: indicadora.
:::

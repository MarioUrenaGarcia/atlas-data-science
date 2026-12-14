---
id: bootstrap-parametrico
titulo: Bootstrap paramétrico
titulo_en: Parametric bootstrap
alias:
  - remuestreo desde el modelo ajustado
modulo: 6
submodulo: '6.7'
orden: 2
nivel: intermedio
prerrequisitos:
  - bootstrap-no-parametrico
  - maxima-verosimilitud
etiquetas:
  - inferencia
  - remuestreo
  - simulación
  - modelos paramétricos
resumen: >
  En lugar de remuestrear los datos, ajusta un modelo paramétrico a la muestra y simula muestras nuevas
  de ese modelo; es más preciso si el modelo es correcto y engañoso si no lo es.
formula: 'X^{*}_1, \dots, X^{*}_n \sim F_{\hat{\theta}},\qquad \hat{\theta}^{*}_b = T(X^{*}_1, \dots, X^{*}_n)'
visualizacion:
  componente: ResamplingViz
  parametros:
    modo: parametrico
    n: 12
    estadistico: media
    modelo: normal
    replicas: 300
referencias:
  - clave: wasserman
  - clave: casella-berger
publicado: true
---

## Intuición

El bootstrap no paramétrico solo puede volver a sacar los consumos de agua que ya observó. Si se sabe, o se está dispuesto a suponer, que los consumos siguen cierta familia de distribuciones, se puede hacer algo distinto: estimar sus parámetros con la muestra y simular muestras completamente nuevas del modelo ajustado. Las réplicas ya no repiten los mismos números, sino que inventan valores plausibles según el modelo.

Cuando el modelo es correcto, este bootstrap aprovecha esa información y da estimaciones más estables, sobre todo con muestras pequeñas o con estadísticos que dependen de las colas. Cuando el modelo es incorrecto, el bootstrap paramétrico hereda el error: describe la variabilidad que tendría el estadístico si los datos vinieran del modelo, no de la población real.

## Definición

:::definicion[Bootstrap paramétrico]
Sea $\{F_\theta\}$ un modelo paramétrico y $\hat{\theta}$ una estimación de $\theta$ con la muestra, por ejemplo la de máxima verosimilitud. Para $b = 1, \dots, B$:

1. Simular $X^{*}_1, \dots, X^{*}_n$ independientes de $F_{\hat{\theta}}$.
2. Calcular $\hat{\tau}^{*}_b = T(X^{*}_1, \dots, X^{*}_n)$.

El error estándar, el sesgo y los intervalos se obtienen de las réplicas $\hat{\tau}^{*}_b$ igual que en el bootstrap no paramétrico.
:::

:::nota[Qué significa cada símbolo]
- $F_\theta$: distribución del modelo con parámetro $\theta$; $\hat{\theta}$: estimación del parámetro con la muestra.
- $X^{*}_i$: valor simulado del modelo ajustado; $n$: tamaño de muestra; $B$: número de réplicas.
- $T$: estadístico de interés; $\hat{\tau}^{*}_b$: su valor en la réplica $b$.
:::

## Cómo usar la visualización

Arriba están los consumos de la muestra y, debajo, la densidad del modelo ajustado a ellos: una normal con la media y la desviación de la muestra, o una exponencial con la media de la muestra. Cada réplica son 12 valores nuevos simulados de ese modelo, y su estadístico cae en el histograma. La línea verde escalonada es la distribución muestral real de la población, que es una gamma.

Experimentos sugeridos:

1. Con el modelo normal y la media, comparar el error estándar bootstrap con el real.
2. Cambiar al modelo exponencial: tiene más dispersión que la población real, y el error estándar bootstrap se infla.
3. Cambiar el estadístico a la desviación estándar con cada modelo: el error de especificación pesa todavía más.

## Ejemplo

Se registran 10 tiempos de vida de focos con media $\bar{x} = 800$ h y se supone una exponencial. Se quiere el error estándar de la mediana muestral.

1. El estimador de máxima verosimilitud de la media es $\hat{\mu} = 800$ h.
2. Cada réplica: 10 tiempos simulados de una exponencial con media 800 h y su mediana.
3. Con muchas réplicas, la desviación estándar de las medianas se acerca a la aproximación teórica para la exponencial, $\frac{1}{2\sqrt{n}\,f(m)} = \frac{1}{2\sqrt{10}\cdot 0.000625} = 253$ h, donde $f(m) = \frac{1}{800}e^{-m/800} = \frac{1}{1600} = 0.000625$ es la densidad en la mediana $m = 800\log 2$. El bootstrap no paramétrico, en cambio, solo puede formar medianas con los 10 valores observados.
4. Si los focos en realidad tuvieran tiempos casi normales alrededor de 800 h con desviación de 150 h, el error estándar de la mediana sería $\sqrt{\pi/2} \cdot 150/\sqrt{10} = 1.2533 \cdot 47.4 = 59$ h: el modelo exponencial lo cuadruplicaría.

:::figura[Modelo exponencial para una población gamma: el modelo tiene más dispersión que la realidad y el histograma bootstrap queda más ancho que la distribución real.]{componente="ResamplingViz"}
```yaml
modo: parametrico
n: 12
estadistico: media
modelo: exponencial
replicas: 300
```
:::

## Propiedades

- **Más eficiente si el modelo es correcto:** usa la forma del modelo además de los datos.
- **Genera valores nuevos:** las réplicas no se limitan a los valores observados, lo que ayuda con estadísticos discretos como la mediana o con colas.
- **Sensible a la especificación:** el resultado describe el modelo ajustado, no necesariamente la población.
- **Uso en pruebas:** simulando bajo el modelo de la hipótesis nula se obtienen valores p para estadísticos sin distribución conocida, por ejemplo en pruebas de bondad de ajuste con parámetros estimados.

:::figura[Modelo normal con la desviación estándar como estadístico: el modelo no reproduce la asimetría de la población y la dispersión de las réplicas difiere de la real.]{componente="ResamplingViz"}
```yaml
modo: parametrico
n: 12
estadistico: desviacion
modelo: normal
replicas: 300
```
:::

## Errores comunes

- **Olvidar que el modelo es un supuesto.** Conviene revisar el ajuste (gráfica de cuantiles, pruebas de bondad de ajuste) antes de confiar en las réplicas.
- **Simular con el parámetro verdadero en lugar del estimado.** El parámetro verdadero es desconocido; se usa $\hat{\theta}$.
- **No reestimar dentro de cada réplica** cuando el estadístico depende de parámetros ajustados: cada réplica repite todo el procedimiento.

:::figura[Modelo normal y la media con 30 hogares: con más datos el modelo ajustado y la población se parecen más en lo que importa a la media, y las dos distribuciones casi coinciden.]{componente="ResamplingViz"}
```yaml
modo: parametrico
n: 30
estadistico: media
modelo: normal
replicas: 300
```
:::

## Conexiones

Es la variante con modelo del [[bootstrap-no-parametrico]]; el modelo se ajusta típicamente por [[maxima-verosimilitud]]. Se usa para calibrar pruebas como la [[prueba-de-lilliefors]], cuya distribución nula depende de parámetros estimados.

## Formulario

:::formula[Réplica paramétrica]
$$
X^{*}_1, \dots, X^{*}_n \sim F_{\hat{\theta}},\qquad \hat{\tau}^{*}_b = T(X^{*}_1, \dots, X^{*}_n)
$$

- $F_{\hat{\theta}}$: modelo con el parámetro estimado; $X^{*}_i$: valores simulados; $T$: estadístico; $\hat{\tau}^{*}_b$: réplica $b$.
:::

:::formula[Error estándar paramétrico]
$$
\widehat{\operatorname{ee}} = \sqrt{\frac{1}{B-1}\sum_{b=1}^{B}\big(\hat{\tau}^{*}_b - \bar{\tau}^{*}\big)^2}
$$

- $B$: número de réplicas; $\bar{\tau}^{*}$: promedio de las réplicas.
:::

:::formula[Modelo exponencial ajustado]
$$
F_{\hat{\mu}}(x) = 1 - e^{-x/\hat{\mu}},\qquad \hat{\mu} = \bar{x}
$$

- $\hat{\mu}$: media estimada por máxima verosimilitud; $\bar{x}$: media muestral; $x \ge 0$.
:::

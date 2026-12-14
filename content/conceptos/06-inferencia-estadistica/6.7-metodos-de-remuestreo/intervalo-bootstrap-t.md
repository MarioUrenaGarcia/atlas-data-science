---
id: intervalo-bootstrap-t
titulo: Intervalo bootstrap-t
titulo_en: Bootstrap-t interval
alias:
  - bootstrap estudentizado
  - intervalo t bootstrap
modulo: 6
submodulo: '6.7'
orden: 5
nivel: avanzado
prerrequisitos:
  - intervalo-bootstrap-percentil
etiquetas:
  - inferencia
  - remuestreo
  - intervalos de confianza
  - estudentización
resumen: >
  Estima con el bootstrap la distribución del estadístico estudentizado (estimación menos parámetro,
  entre su error estándar) y usa sus cuantiles en lugar de los de la t de Student.
formula: '\Big[\hat{\theta} - t^{*}_{(1-\alpha/2)}\,\widehat{\operatorname{ee}},\ \ \hat{\theta} - t^{*}_{(\alpha/2)}\,\widehat{\operatorname{ee}}\Big]'
visualizacion:
  componente: ResamplingViz
  parametros:
    modo: intervalos
    n: 15
    estadistico: media
    metodo: bootstrap-t
    replicas: 1000
referencias:
  - clave: wasserman
  - clave: casella-berger
publicado: true
---

## Intuición

El intervalo t clásico para una media usa que $(\bar{X} - \mu)/(S/\sqrt{n})$ sigue una t de Student, algo que solo es exacto con datos normales. Con consumos de agua sesgados a la derecha, ese cociente es asimétrico: las muestras con media alta suelen tener también desviación alta, y el cociente rara vez toma valores positivos grandes, mientras que los negativos grandes son más frecuentes.

El bootstrap-t no supone la forma de ese cociente: la estima. En cada réplica calcula el mismo cociente, réplica menos estimación original entre el error estándar de la réplica, y usa los cuantiles del histograma resultante en lugar de los de la t. Así el intervalo se vuelve asimétrico justo en la dirección que necesita. Para estadísticos sin fórmula de error estándar, el error de cada réplica se estima con un jackknife dentro de la réplica.

## Definición

:::definicion[Intervalo bootstrap-t]
Sea $\hat{\theta}$ un estimador con error estándar estimado $\widehat{\operatorname{ee}}$. Para cada réplica bootstrap $b$ se calculan $\hat{\theta}^{*}_b$ y su error estándar $\widehat{\operatorname{ee}}^{*}_b$, con la misma fórmula o con un jackknife dentro de la réplica, y el estadístico estudentizado
$$
t^{*}_b = \frac{\hat{\theta}^{*}_b - \hat{\theta}}{\widehat{\operatorname{ee}}^{*}_b}.
$$
Si $t^{*}_{(q)}$ es el cuantil $q$ de los $t^{*}_b$, el intervalo de nivel $1 - \alpha$ es
$$
C_{t^{*}} = \Big[\hat{\theta} - t^{*}_{(1-\alpha/2)}\,\widehat{\operatorname{ee}},\ \ \hat{\theta} - t^{*}_{(\alpha/2)}\,\widehat{\operatorname{ee}}\Big].
$$
:::

:::nota[Qué significa cada símbolo]
- $\hat{\theta}$: estimación original; $\widehat{\operatorname{ee}}$: su error estándar estimado; $\hat{\theta}^{*}_b$: réplica $b$.
- $\widehat{\operatorname{ee}}^{*}_b$: error estándar calculado dentro de la réplica $b$; $t^{*}_b$: réplica estudentizada.
- $t^{*}_{(q)}$: cuantil $q$ de las réplicas estudentizadas; $\alpha$: uno menos el nivel de confianza; $C_{t^{*}}$: intervalo.
:::

Nótese el cruce: el cuantil superior de $t^{*}$ define el extremo inferior del intervalo, porque $\theta \ge \hat{\theta} - t\,\widehat{\operatorname{ee}}$ equivale a $(\hat{\theta} - \theta)/\widehat{\operatorname{ee}} \le t$.

## Cómo usar la visualización

El primer histograma acumula las réplicas de la media de 15 hogares, con los cuatro intervalos debajo y el bootstrap-t arriba. El segundo muestra las réplicas estudentizadas $t^{*}$ con la densidad t de Student de $n - 1$ grados de libertad; las líneas naranjas son los cuantiles 2.5 % y 97.5 % de $t^{*}$ y las punteadas, los de la t.

Experimentos sugeridos:

1. Comparar las líneas naranjas con las punteadas: con consumos sesgados, el cuantil inferior de $t^{*}$ queda más lejos de 0.
2. Bajar la muestra a 6 hogares: la asimetría de $t^{*}$ crece y el intervalo se alarga hacia arriba.
3. Cambiar a la mediana: el error estándar de cada réplica sale del jackknife, que con la mediana es poco fiable, y $t^{*}$ se vuelve errático.

## Ejemplo

Media de 20 tiempos de respuesta de un servidor: $\bar{x} = 120$ ms, $\widehat{\operatorname{ee}} = s/\sqrt{20} = 9$ ms. Con 1000 réplicas, los cuantiles de $t^{*}$ son $t^{*}_{(0.025)} = -2.65$ y $t^{*}_{(0.975)} = 1.80$.

1. Extremo inferior: $120 - 1.80 \times 9 = 103.8$ ms.
2. Extremo superior: $120 - (-2.65) \times 9 = 143.9$ ms.
3. Intervalo t clásico, con $t_{19,\,0.975} = 2.093$: $120 \pm 18.8 = [101.2,\ 138.8]$ ms. El bootstrap-t es asimétrico: se extiende más hacia arriba, donde los tiempos sesgados permiten medias grandes.

:::figura[Seis hogares: las réplicas estudentizadas tienen una cola izquierda larga y el intervalo bootstrap-t se extiende mucho más arriba que el normal.]{componente="ResamplingViz"}
```yaml
modo: intervalos
n: 6
estadistico: media
metodo: bootstrap-t
replicas: 1000
```
:::

## Propiedades

- **Exactitud de segundo orden:** error de cobertura de orden $n^{-1}$ cuando el estadístico estudentizado es aproximadamente pivotal.
- **No es invariante ante transformaciones:** el resultado depende de la escala; conviene trabajar en la escala donde el error estándar sea estable (por ejemplo, logaritmo para una varianza).
- **Requiere un error estándar fiable en cada réplica;** con estimadores como la mediana, el jackknife interno falla y el método se degrada.
- **Puede dar intervalos muy largos** con muestras pequeñas, cuando alguna réplica tiene error estándar casi nulo.

:::figura[Cobertura de cien intervalos bootstrap-t para la media con muestras de 12 hogares: 91 de 100, contra 86 del percentil y del normal.]{componente="ResamplingViz"}
```yaml
modo: cobertura
n: 12
estadistico: media
metodo: bootstrap-t
```
:::

## Errores comunes

- **Usar el error estándar original en todas las réplicas.** Cada réplica necesita el suyo; si no, el método se reduce a un percentil desplazado.
- **Restar los cuantiles en el orden equivocado.** El cuantil superior de $t^{*}$ da el extremo inferior del intervalo.
- **Aplicarlo a la mediana o a cuantiles** sin un buen estimador del error estándar.

:::figura[La mediana con bootstrap-t: el error estándar jackknife de cada réplica es poco fiable y las réplicas estudentizadas quedan dispersas y discretas.]{componente="ResamplingViz"}
```yaml
modo: intervalos
n: 15
estadistico: mediana
metodo: bootstrap-t
replicas: 1000
```
:::

## Conexiones

Extiende la idea del [[estadistico-pivote]] y es la versión bootstrap del intervalo t. Junto con el [[intervalo-bootstrap-bca]] corrige las deficiencias del [[intervalo-bootstrap-percentil]]; el error estándar de cada réplica puede salir del [[jackknife]].

## Formulario

:::formula[Réplica estudentizada]
$$
t^{*}_b = \frac{\hat{\theta}^{*}_b - \hat{\theta}}{\widehat{\operatorname{ee}}^{*}_b}
$$

- $t^{*}_b$: réplica estudentizada; $\hat{\theta}^{*}_b$: réplica del estimador; $\hat{\theta}$: estimación original; $\widehat{\operatorname{ee}}^{*}_b$: error estándar de la réplica.
:::

:::formula[Intervalo bootstrap-t]
$$
C_{t^{*}} = \Big[\hat{\theta} - t^{*}_{(1-\alpha/2)}\,\widehat{\operatorname{ee}},\ \ \hat{\theta} - t^{*}_{(\alpha/2)}\,\widehat{\operatorname{ee}}\Big]
$$

- $t^{*}_{(q)}$: cuantil $q$ de las réplicas estudentizadas; $\widehat{\operatorname{ee}}$: error estándar de la estimación original; $\alpha$: uno menos el nivel.
:::

:::formula[Intervalo t clásico, para comparar]
$$
\bar{x} \pm t_{n-1,\,1-\alpha/2}\,\frac{s}{\sqrt{n}}
$$

- $\bar{x}$: media muestral; $s$: desviación estándar muestral; $n$: tamaño de muestra; $t_{n-1,\,q}$: cuantil de la t de Student con $n - 1$ grados de libertad.
:::

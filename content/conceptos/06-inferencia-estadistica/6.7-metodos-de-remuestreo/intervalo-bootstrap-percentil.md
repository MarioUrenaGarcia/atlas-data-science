---
id: intervalo-bootstrap-percentil
titulo: Intervalo bootstrap percentil
titulo_en: Bootstrap percentile interval
alias:
  - intervalo percentil
  - método de percentiles de Efron
modulo: 6
submodulo: '6.7'
orden: 3
nivel: intermedio
prerrequisitos:
  - bootstrap-no-parametrico
  - intervalo-de-confianza
etiquetas:
  - inferencia
  - remuestreo
  - intervalos de confianza
  - cuantiles
resumen: >
  Usa como intervalo de confianza los percentiles alfa/2 y 1 - alfa/2 de las réplicas bootstrap. Es
  sencillo y respeta transformaciones monótonas, pero puede cubrir menos de lo anunciado con muestras chicas.
formula: '\big[\hat{\theta}^{*}_{(\alpha/2)},\ \hat{\theta}^{*}_{(1-\alpha/2)}\big]'
visualizacion:
  componente: ResamplingViz
  parametros:
    modo: intervalos
    n: 15
    estadistico: media
    metodo: percentil
    replicas: 1000
referencias:
  - clave: wasserman
  - clave: hastie-esl
publicado: true
---

## Intuición

Después de calcular mil réplicas bootstrap de la media del consumo de agua, la idea más directa para un intervalo al 95 % es quedarse con el 95 % central del histograma: cortar el 2.5 % de las réplicas más pequeñas y el 2.5 % de las más grandes. Lo que queda entre esos dos cortes es el intervalo percentil.

Funciona bien cuando la distribución del estimador es aproximadamente simétrica y está centrada en el valor verdadero, o cuando existe alguna transformación que la vuelve así: como los percentiles se transforman junto con el estimador, el método da el mismo resultado se calcule en la escala original o en la transformada, sin necesidad de conocer esa transformación. Cuando el estimador tiene sesgo o su variabilidad depende del parámetro, la cobertura real se aleja del nivel anunciado, y conviene una corrección como BCa.

## Definición

:::definicion[Intervalo bootstrap percentil]
Sean $\hat{\theta}^{*}_1, \dots, \hat{\theta}^{*}_B$ las réplicas bootstrap de un estimador $\hat{\theta}$ y $\hat{\theta}^{*}_{(q)}$ su cuantil empírico de orden $q$. El intervalo percentil de nivel $1 - \alpha$ es
$$
C_{\text{perc}} = \big[\hat{\theta}^{*}_{(\alpha/2)},\ \hat{\theta}^{*}_{(1-\alpha/2)}\big].
$$
:::

Es exacto si existe una transformación creciente $g$ tal que $g(\hat{\theta}) - g(\theta)$ tiene una distribución simétrica alrededor de 0 que no depende de $\theta$.

:::nota[Qué significa cada símbolo]
- $\hat{\theta}$: estimador con la muestra original; $\hat{\theta}^{*}_b$: réplica bootstrap $b$; $B$: número de réplicas.
- $\hat{\theta}^{*}_{(q)}$: cuantil $q$ de las réplicas; $\alpha$: uno menos el nivel de confianza.
- $C_{\text{perc}}$: intervalo percentil; $g$: transformación creciente; $\theta$: parámetro verdadero.
:::

## Cómo usar la visualización

Las réplicas bootstrap de la media de 15 hogares se acumulan en el histograma. A partir de 40 réplicas aparecen debajo los cuatro intervalos al 95 %; el de arriba es el percentil, que va del cuantil 2.5 % al 97.5 % de las réplicas. La línea ámbar es la estimación de la muestra y la verde punteada el valor real de la población.

Experimentos sugeridos:

1. Observar cómo los extremos del intervalo se estabilizan conforme crece el número de réplicas.
2. Cambiar el estadístico a la varianza que divide entre $n$: el intervalo percentil queda corrido respecto al BCa por el sesgo del estimador.
3. Reducir la muestra a 6 hogares: el intervalo se vuelve muy ancho y asimétrico.

## Ejemplo

Se tienen $B = 1000$ réplicas de la mediana del tiempo de traslado de 25 empleados. Ordenadas de menor a mayor, la réplica 25 vale 31.0 min y la 976 vale 42.5 min.

1. Con $\alpha = 0.05$, el cuantil 0.025 corresponde aproximadamente a la posición $0.025 \times 1000 = 25$ y el cuantil 0.975 a la posición 975 o 976 según la regla de interpolación.
2. Intervalo percentil al 95 %: $[31.0,\ 42.5]$ min.
3. Si se quisiera el intervalo para el logaritmo de la mediana, bastaría con tomar logaritmos de los extremos: $[\log 31.0,\ \log 42.5] = [3.434,\ 3.750]$.

:::figura[Intervalos para la media con 1000 réplicas: el percentil y el normal casi coinciden cuando el histograma es simétrico.]{componente="ResamplingViz"}
```yaml
modo: intervalos
n: 25
estadistico: media
metodo: percentil
replicas: 1000
```
:::

## Propiedades

- **Respeta transformaciones monótonas:** el intervalo para $g(\theta)$ es $g$ aplicada a los extremos.
- **Queda dentro del rango posible** del parámetro, porque sus extremos son valores del estimador.
- **Cobertura de primer orden:** su error de cobertura es de orden $n^{-1/2}$; BCa y bootstrap-t lo reducen a orden $n^{-1}$.
- **No corrige sesgo:** si las réplicas están corridas respecto a $\hat{\theta}$, el intervalo hereda ese corrimiento.

:::figura[Cien muestras de 12 hogares con su intervalo percentil para la media: en una población asimétrica la cobertura queda por debajo del 95 % (aquí 86 de 100), mientras el bootstrap-t llega a 93.]{componente="ResamplingViz"}
```yaml
modo: cobertura
n: 12
estadistico: media
metodo: percentil
```
:::

## Errores comunes

- **Usar pocas réplicas.** Los percentiles extremos son inestables con $B < 1000$.
- **Leerlo como intervalo de credibilidad.** Es un intervalo de confianza; el histograma bootstrap no es una distribución posterior.
- **Aplicarlo a estadísticos donde el bootstrap falla,** como el máximo de una muestra.

:::figura[Intervalo percentil para la varianza que divide entre n: el histograma es asimétrico y el intervalo queda a la izquierda del BCa, que corrige el sesgo.]{componente="ResamplingViz"}
```yaml
modo: intervalos
n: 15
estadistico: varianza
metodo: percentil
replicas: 1000
```
:::

## Conexiones

Es el intervalo más simple construido con el [[bootstrap-no-parametrico]] y una forma de [[intervalo-de-confianza]] sin fórmula de error estándar. Lo mejoran el [[intervalo-bootstrap-bca]] y el [[intervalo-bootstrap-t]].

## Formulario

:::formula[Intervalo percentil]
$$
C_{\text{perc}} = \big[\hat{\theta}^{*}_{(\alpha/2)},\ \hat{\theta}^{*}_{(1-\alpha/2)}\big]
$$

- $\hat{\theta}^{*}_{(q)}$: cuantil $q$ de las réplicas bootstrap; $\alpha$: uno menos el nivel de confianza.
:::

:::formula[Invariancia ante transformaciones]
$$
C_{\text{perc}}\big(g(\theta)\big) = \big[g(\hat{\theta}^{*}_{(\alpha/2)}),\ g(\hat{\theta}^{*}_{(1-\alpha/2)})\big]
$$

- $g$: transformación creciente; el intervalo transformado se obtiene aplicando $g$ a los extremos.
:::

:::formula[Intervalo normal con error estándar bootstrap]
$$
\hat{\theta} \pm z_{1-\alpha/2}\,\widehat{\operatorname{ee}}_{\text{boot}}
$$

- $z_{1-\alpha/2}$: cuantil de la normal estándar (1.96 al 95 %); $\widehat{\operatorname{ee}}_{\text{boot}}$: desviación estándar de las réplicas.
:::

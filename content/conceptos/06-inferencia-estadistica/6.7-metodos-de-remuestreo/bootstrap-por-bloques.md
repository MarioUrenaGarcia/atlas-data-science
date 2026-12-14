---
id: bootstrap-por-bloques
titulo: Bootstrap por bloques
titulo_en: Block bootstrap
alias:
  - bootstrap de bloques móviles
  - moving block bootstrap
modulo: 6
submodulo: '6.7'
orden: 6
nivel: intermedio
prerrequisitos:
  - bootstrap-no-parametrico
etiquetas:
  - inferencia
  - remuestreo
  - series de tiempo
  - dependencia
resumen: >
  Para datos dependientes en el tiempo, remuestrea tramos consecutivos de longitud l en lugar de
  observaciones sueltas; así cada réplica conserva la autocorrelación dentro de los bloques.
formula: 'X^{*} = \big(X_{s_1+1}, \dots, X_{s_1+l},\ X_{s_2+1}, \dots, X_{s_2+l},\ \dots\big)'
visualizacion:
  componente: ResamplingViz
  parametros:
    modo: bloques
    longitud: 6
    phi: 0.7
    semilla: 10
referencias:
  - clave: shumway-stoffer
  - clave: wasserman
publicado: true
---

## Intuición

Las anomalías de temperatura diaria tienen memoria: un día más cálido de lo normal suele ir seguido de otro igual. Si se remuestrean los días sueltos, cada réplica es una sucesión sin memoria, con cambios bruscos entre días que en la realidad casi nunca ocurren. La media de esas réplicas varía mucho menos de lo que varía la media de una serie real, y el bootstrap ordinario subestima el error estándar.

El bootstrap por bloques corta la serie en tramos de $l$ días consecutivos, elige tramos al azar con reemplazo y los pega hasta completar la longitud original. Dentro de cada tramo la memoria se conserva; solo se pierde en las uniones. Con bloques suficientemente largos, la dependencia que se pierde es poca y el error estándar se estima bien. Con bloques demasiado largos hay pocas maneras distintas de combinarlos y las réplicas se parecen demasiado entre sí.

## Definición

:::definicion[Bootstrap de bloques móviles]
Sea $X_1, \dots, X_n$ una serie estacionaria y $l$ una longitud de bloque. Los bloques móviles son $B_s = (X_{s+1}, \dots, X_{s+l})$ para $s = 0, \dots, n - l$. Una réplica se forma eligiendo $k = \lceil n/l \rceil$ inicios $s_1, \dots, s_k$ uniformes e independientes en $\{0, \dots, n - l\}$, concatenando $B_{s_1}, \dots, B_{s_k}$ y recortando a longitud $n$. El estadístico se calcula en cada réplica y se procede como en el bootstrap ordinario.
:::

Para la media de una serie con autocovarianzas $\gamma(h)$, la varianza verdadera es
$$
\operatorname{Var}(\bar{X}) = \frac{1}{n}\sum_{|h| < n}\Big(1 - \frac{|h|}{n}\Big)\gamma(h),
$$
que incluye todos los términos de autocovarianza; el bootstrap ordinario solo recupera $\gamma(0)/n$.

:::nota[Qué significa cada símbolo]
- $X_t$: valor de la serie en el día $t$; $n$: longitud; $l$: longitud del bloque; $B_s$: bloque que empieza después de $s$.
- $k$: número de bloques por réplica; $s_j$: inicio del bloque $j$; $\lceil \cdot \rceil$: redondeo hacia arriba.
- $\bar{X}$: media de la serie; $\gamma(h)$: autocovarianza en el rezago $h$; $\gamma(0)$: varianza.
:::

## Cómo usar la visualización

Arriba está la serie de 60 días con los tramos que tomó la réplica actual sombreados. En medio, la réplica: los mismos tramos pegados, cada uno de su color. El histograma acumula las medias de las réplicas por bloques; la línea escalonada roja es el bootstrap ordinario, que remuestrea días sueltos, y la curva verde la distribución real de la media. Las lecturas comparan los tres errores estándar.

Experimentos sugeridos:

1. Poner $l = 1$: el método se reduce al bootstrap ordinario y subestima el error estándar.
2. Subir $l$ a 10 con $\varphi = 0.7$: el error estándar por bloques se acerca al real.
3. Poner $\varphi = 0$: sin memoria, los dos bootstraps y el valor real coinciden.

## Ejemplo

Una serie AR(1) con $\varphi = 0.7$ y varianza marginal $\gamma(0) = 1$ tiene $\gamma(h) = 0.7^{|h|}$. Para $n = 60$:

1. Bootstrap ordinario: aproxima $\operatorname{Var}(\bar{X})$ por $\gamma(0)/n = 1/60 = 0.0167$, error estándar 0.129.
2. Valor real, aproximando para $n$ grande: $\operatorname{Var}(\bar{X}) \approx \frac{\gamma(0)}{n}\cdot\frac{1 + \varphi}{1 - \varphi} = \frac{1}{60}\cdot\frac{1.7}{0.3} = 0.0944$, error estándar 0.307.
3. El bootstrap ordinario se queda en 42 % del error estándar real. Los bloques recuperan buena parte de la diferencia porque cada uno conserva $\gamma(1), \dots, \gamma(l-1)$.

:::figura[Bloques de un día: el método se reduce al bootstrap ordinario y su histograma queda tan angosto como el de los días sueltos.]{componente="ResamplingViz"}
```yaml
modo: bloques
longitud: 1
phi: 0.7
```
:::

## Propiedades

- **Consistencia:** con $l \to \infty$ y $l/n \to 0$, la varianza bootstrap de la media converge a la verdadera.
- **Longitud de bloque:** para la varianza de la media, el orden óptimo es $l \propto n^{1/3}$.
- **Sesgo en los extremos:** las primeras y últimas observaciones aparecen en menos bloques; variantes como el bootstrap circular o el estacionario (bloques de longitud aleatoria) lo corrigen.
- **Sin modelo:** no requiere ajustar un ARMA; solo supone estacionariedad y dependencia que se desvanece con el rezago.

:::figura[Sin autocorrelación (φ = 0): el bootstrap ordinario, el de bloques y la distribución real coinciden.]{componente="ResamplingViz"}
```yaml
modo: bloques
longitud: 6
phi: 0
```
:::

## Errores comunes

- **Usar el bootstrap ordinario en series de tiempo.** Con autocorrelación positiva produce intervalos demasiado angostos.
- **Elegir bloques del tamaño de la serie.** Con $l$ cercano a $n$ casi todas las réplicas son la serie misma y la variabilidad se pierde.
- **Aplicarlo a series no estacionarias** con tendencia o estacionalidad sin quitarlas antes.

:::figura[Autocorrelación negativa (φ = -0.6): los días tienden a alternarse, la media varía menos que con datos independientes y el bootstrap ordinario ahora sobrestima el error.]{componente="ResamplingViz"}
```yaml
modo: bloques
longitud: 6
phi: -0.6
```
:::

## Conexiones

Adapta el [[bootstrap-no-parametrico]] a datos con [[autocovarianza]] distinta de cero, como los del [[modelo-autorregresivo-ar-p]]. Requiere [[estacionariedad-en-series-temporales]].

## Formulario

:::formula[Réplica por bloques]
$$
X^{*} = \big(B_{s_1}, B_{s_2}, \dots, B_{s_k}\big)\ \text{recortada a } n,\qquad B_s = (X_{s+1}, \dots, X_{s+l})
$$

- $B_s$: bloque de $l$ valores consecutivos; $s_j$: inicios elegidos al azar; $k = \lceil n/l \rceil$; $n$: longitud de la serie.
:::

:::formula[Varianza de la media de una serie estacionaria]
$$
\operatorname{Var}(\bar{X}) = \frac{1}{n}\sum_{|h| < n}\Big(1 - \frac{|h|}{n}\Big)\gamma(h)
$$

- $\gamma(h)$: autocovarianza en el rezago $h$; $\bar{X}$: media de la serie.
:::

:::formula[Caso AR(1)]
$$
\operatorname{Var}(\bar{X}) \approx \frac{\gamma(0)}{n}\cdot\frac{1 + \varphi}{1 - \varphi}
$$

- $\varphi$: coeficiente autorregresivo; $\gamma(0)$: varianza marginal; la aproximación vale para $n$ grande.
:::

:::formula[Orden de la longitud de bloque]
$$
l \propto n^{1/3}
$$

- $l$: longitud de bloque que minimiza el error cuadrático del estimador de la varianza de la media.
:::

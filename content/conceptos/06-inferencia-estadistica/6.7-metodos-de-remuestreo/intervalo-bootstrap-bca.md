---
id: intervalo-bootstrap-bca
titulo: Intervalo bootstrap BCa
titulo_en: Bias-corrected and accelerated bootstrap interval
alias:
  - BCa
  - intervalo con corrección de sesgo y aceleración
modulo: 6
submodulo: '6.7'
orden: 4
nivel: avanzado
prerrequisitos:
  - intervalo-bootstrap-percentil
etiquetas:
  - inferencia
  - remuestreo
  - intervalos de confianza
  - corrección de sesgo
resumen: >
  Corrige los percentiles del intervalo bootstrap con dos constantes: z0, que mide el sesgo de las
  réplicas, y a, que mide cómo cambia el error estándar con el parámetro. Su cobertura mejora a orden 1/n.
formula: '\alpha_1 = \Phi\Big(\hat{z}_0 + \frac{\hat{z}_0 + z_{\alpha/2}}{1 - \hat{a}(\hat{z}_0 + z_{\alpha/2})}\Big)'
visualizacion:
  componente: ResamplingViz
  parametros:
    modo: intervalos
    n: 15
    estadistico: varianza
    metodo: bca
    replicas: 2000
referencias:
  - clave: wasserman
  - clave: hastie-esl
publicado: true
---

## Intuición

El intervalo percentil toma el 95 % central de las réplicas, y eso supone que las réplicas están bien centradas y que su dispersión no depende del valor del parámetro. Con la varianza de unos consumos de agua asimétricos ninguna de las dos cosas se cumple: las réplicas tienden a quedar de un lado de la estimación y, cuando la varianza verdadera es mayor, también lo es la variabilidad de su estimador.

BCa no cambia las réplicas; cambia qué percentiles se toman. Primero mide qué fracción de réplicas queda por debajo de la estimación original: si es más de la mitad, hay sesgo, y la constante $\hat{z}_0$ lo cuantifica. Después mide, con el jackknife, qué tan asimétrica es la influencia de las observaciones: la aceleración $\hat{a}$. Con esas dos constantes recalcula los niveles, por ejemplo usar el percentil 4.1 % y el 99.2 % en lugar del 2.5 % y el 97.5 %.

## Definición

:::definicion[Intervalo BCa]
Sean $\hat{\theta}^{*}_1, \dots, \hat{\theta}^{*}_B$ las réplicas bootstrap de $\hat{\theta}$ y $\hat{\theta}_{(i)}$ los valores jackknife, con promedio $\bar{\theta}_{(\cdot)}$. Se definen
$$
\hat{z}_0 = \Phi^{-1}\Big(\frac{\#\{b : \hat{\theta}^{*}_b < \hat{\theta}\}}{B}\Big),\qquad
\hat{a} = \frac{\sum_{i=1}^{n}\big(\bar{\theta}_{(\cdot)} - \hat{\theta}_{(i)}\big)^3}{6\Big[\sum_{i=1}^{n}\big(\bar{\theta}_{(\cdot)} - \hat{\theta}_{(i)}\big)^2\Big]^{3/2}},
$$
y los niveles ajustados
$$
\alpha_1 = \Phi\Big(\hat{z}_0 + \frac{\hat{z}_0 + z_{\alpha/2}}{1 - \hat{a}(\hat{z}_0 + z_{\alpha/2})}\Big),\qquad
\alpha_2 = \Phi\Big(\hat{z}_0 + \frac{\hat{z}_0 + z_{1-\alpha/2}}{1 - \hat{a}(\hat{z}_0 + z_{1-\alpha/2})}\Big).
$$
El intervalo es $C_{\text{BCa}} = \big[\hat{\theta}^{*}_{(\alpha_1)},\ \hat{\theta}^{*}_{(\alpha_2)}\big]$. Con $\hat{z}_0 = \hat{a} = 0$ se reduce al percentil.
:::

:::nota[Qué significa cada símbolo]
- $\hat{\theta}$: estimación original; $\hat{\theta}^{*}_b$: réplica bootstrap; $B$: número de réplicas; $n$: tamaño de muestra.
- $\Phi$, $\Phi^{-1}$: función de distribución normal estándar y su inversa; $z_q = \Phi^{-1}(q)$.
- $\hat{z}_0$: corrección de sesgo; $\hat{a}$: aceleración; $\hat{\theta}_{(i)}$: estimación sin la observación $i$; $\bar{\theta}_{(\cdot)}$: su promedio.
- $\alpha_1$, $\alpha_2$: niveles ajustados de los percentiles; $C_{\text{BCa}}$: intervalo BCa.
:::

## Cómo usar la visualización

El histograma acumula 2000 réplicas de la varianza (que divide entre $n$) del consumo de 15 hogares. Debajo aparecen los cuatro intervalos al 95 %, con el BCa arriba. El encabezado y las lecturas muestran $\hat{z}_0$ y $\hat{a}$. La línea verde punteada es la varianza verdadera de la población.

Experimentos sugeridos:

1. Comparar los extremos del BCa con los del percentil: el BCa se corre a la derecha, hacia donde el estimador subestima.
2. Cambiar el estadístico a la media: $\hat{z}_0$ y $\hat{a}$ quedan cerca de 0 y los dos intervalos casi coinciden.
3. Abrir el modo de cobertura con el método BCa y la varianza, y compararlo con el percentil.

## Ejemplo

Con $B = 2000$ réplicas, 1160 quedan por debajo de $\hat{\theta}$, y el jackknife da $\hat{a} = 0.05$. Intervalo al 90 % ($z_{0.05} = -1.645$).

1. $\hat{z}_0 = \Phi^{-1}(1160/2000) = \Phi^{-1}(0.58) = 0.202$.
2. Extremo inferior: $\hat{z}_0 + z_{0.05} = -1.443$; $1 - 0.05 \times (-1.443) = 1.072$; $\alpha_1 = \Phi(0.202 - 1.443/1.072) = \Phi(-1.144) = 0.126$.
3. Extremo superior: $\hat{z}_0 + z_{0.95} = 1.847$; $1 - 0.05 \times 1.847 = 0.908$; $\alpha_2 = \Phi(0.202 + 2.034) = \Phi(2.236) = 0.987$.
4. El intervalo BCa usa los cuantiles 12.6 % y 98.7 % de las réplicas, en lugar del 5 % y el 95 % del percentil.

:::figura[Intervalos para la desviación estándar de 15 hogares: el BCa se desplaza respecto al percentil y su extremo superior se aleja más.]{componente="ResamplingViz"}
```yaml
modo: intervalos
n: 15
estadistico: desviacion
metodo: bca
replicas: 2000
```
:::

## Propiedades

- **Exactitud de segundo orden:** su error de cobertura es de orden $n^{-1}$, contra $n^{-1/2}$ del percentil.
- **Invariante ante transformaciones monótonas,** como el percentil.
- **Automático:** no requiere conocer la transformación que normaliza al estimador; $\hat{z}_0$ y $\hat{a}$ la sustituyen.
- **Costo:** necesita muchas réplicas ($B \ge 1000$), porque usa percentiles más extremos que el nominal, y un jackknife adicional.

:::figura[Cobertura de cien intervalos BCa para la varianza con muestras de 12 hogares: aun con la corrección la cobertura queda en 73 de 100 (66 con el percentil), porque con 12 datos de una población asimétrica la varianza es difícil de estimar.]{componente="ResamplingViz"}
```yaml
modo: cobertura
n: 12
estadistico: varianza
metodo: bca
```
:::

## Errores comunes

- **Calcularlo con pocas réplicas.** Los niveles ajustados pueden caer en percentiles extremos que con $B$ pequeño son muy ruidosos.
- **Confundir $\hat{z}_0$ con el sesgo en las unidades del estimador.** Es una cantidad en escala normal estándar.
- **Pensar que garantiza la cobertura nominal con muestras chicas.** Mejora el orden del error, pero no lo elimina.

:::figura[Media del consumo: con un estimador poco sesgado, ẑ₀ y â son pequeños y el BCa casi coincide con el percentil.]{componente="ResamplingViz"}
```yaml
modo: intervalos
n: 15
estadistico: media
metodo: bca
replicas: 2000
```
:::

## Conexiones

Corrige el [[intervalo-bootstrap-percentil]] y usa el [[jackknife]] para estimar la aceleración. Comparte la exactitud de segundo orden con el [[intervalo-bootstrap-t]].

## Formulario

:::formula[Corrección de sesgo]
$$
\hat{z}_0 = \Phi^{-1}\Big(\frac{\#\{b : \hat{\theta}^{*}_b < \hat{\theta}\}}{B}\Big)
$$

- $\Phi^{-1}$: inversa de la normal estándar; $\#$: número de réplicas por debajo de la estimación original; $B$: número de réplicas.
:::

:::formula[Aceleración]
$$
\hat{a} = \frac{\sum_{i}\big(\bar{\theta}_{(\cdot)} - \hat{\theta}_{(i)}\big)^3}{6\big[\sum_{i}\big(\bar{\theta}_{(\cdot)} - \hat{\theta}_{(i)}\big)^2\big]^{3/2}}
$$

- $\hat{\theta}_{(i)}$: estimación jackknife sin la observación $i$; $\bar{\theta}_{(\cdot)}$: su promedio.
:::

:::formula[Niveles ajustados]
$$
\alpha_j = \Phi\Big(\hat{z}_0 + \frac{\hat{z}_0 + z_{q_j}}{1 - \hat{a}(\hat{z}_0 + z_{q_j})}\Big),\qquad q_1 = \alpha/2,\ q_2 = 1 - \alpha/2
$$

- $\Phi$: distribución normal estándar; $z_{q}$: su cuantil $q$; $\alpha$: uno menos el nivel de confianza.
:::

:::formula[Intervalo BCa]
$$
C_{\text{BCa}} = \big[\hat{\theta}^{*}_{(\alpha_1)},\ \hat{\theta}^{*}_{(\alpha_2)}\big]
$$

- $\hat{\theta}^{*}_{(q)}$: cuantil $q$ de las réplicas bootstrap.
:::

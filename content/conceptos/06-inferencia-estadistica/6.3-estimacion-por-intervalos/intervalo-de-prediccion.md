---
id: intervalo-de-prediccion
titulo: Intervalo de predicción
titulo_en: Prediction interval
alias:
  - intervalo para una observación futura
  - intervalo de pronóstico
modulo: 6
submodulo: '6.3'
orden: 10
nivel: intermedio
prerrequisitos:
  - intervalo-de-confianza-para-la-media-z-y-t
etiquetas:
  - inferencia
  - intervalos
  - predicción
  - observaciones futuras
resumen: >
  Acota el valor de una observación nueva, no el de un parámetro. Suma la incertidumbre de estimar la media y
  la variabilidad propia de cada observación, así que es mucho más ancho que el intervalo para la media.
formula: '\bar{X} \pm t_{n-1,\,1-\alpha/2}\,S\sqrt{1 + \frac{1}{n}}'
visualizacion:
  componente: IntervalCoverage
  parametros:
    modo: prediccion
    tipo: prediccion
    n: 10
    mu: 100
    sigma: 15
referencias:
  - clave: hyndman-fpp
  - clave: casella-berger
    capitulo: '9'
  - clave: james-isl
    capitulo: '3'
publicado: true
---

## Intuición

Con 10 entregas cuya media fue 33 minutos, el intervalo de confianza dice dónde está el tiempo medio de todas las entregas: entre 29.7 y 36.3 minutos. Pero un cliente quiere saber cuánto tardará su propio pedido. Eso es una observación individual, que varía alrededor de la media con toda la dispersión de los datos. El **intervalo de predicción** responde esa pregunta y es mucho más ancho: entre 22 y 44 minutos.

Dos fuentes de incertidumbre se suman. La primera es no conocer la media exacta, que disminuye con más datos. La segunda es que cada pedido es distinto, y esa no disminuye: aun con millones de registros, un pedido concreto seguirá variando con la desviación $\sigma$ del proceso.

## Definición

:::definicion[Intervalo de predicción normal]
Si $X_1, \dots, X_n, X_{n+1}$ son independientes y $\mathcal{N}(\mu, \sigma^2)$, entonces $X_{n+1} - \bar{X} \sim \mathcal{N}\big(0,\ \sigma^2(1 + 1/n)\big)$ y
$$
\frac{X_{n+1} - \bar{X}}{S\sqrt{1 + 1/n}} \sim t_{n-1},
$$
de modo que $P\big(X_{n+1} \in \bar{X} \pm t_{n-1,\,1-\alpha/2}\,S\sqrt{1 + 1/n}\big) = 1 - \alpha$.
:::

La probabilidad es sobre ambas cosas a la vez: la muestra que define el intervalo y la observación nueva. A diferencia del intervalo de confianza, el objetivo es una variable aleatoria, no un parámetro fijo.

:::nota[Qué significa cada símbolo]
- $X_1, \dots, X_n$: muestra; $X_{n+1}$: observación nueva; $n$: tamaño.
- $\bar{X}$, $S$: media y desviación muestrales; $\mu$, $\sigma$: media y desviación de la población.
- $t_{n-1,\,1-\alpha/2}$: cuantil de Student; $\sqrt{1 + 1/n}$: suma de la variabilidad individual (1) y la de estimar la media ($1/n$).
:::

## Cómo usar la visualización

Cada renglón es un intervalo de predicción al 95 % calculado con 10 datos de una normal con media 100 y desviación 15; el círculo hueco es la observación nueva que debe caer dentro. El selector compara con el intervalo de confianza para la media y con el de tolerancia.

Experimentos sugeridos:

1. Reproducir: cerca del 95 % de las observaciones nuevas caen dentro de su intervalo de predicción.
2. Cambiar a "Confianza para la media": los intervalos son unas 3.3 veces más estrechos; cubren la media verdadera el 95 % de las veces, no las observaciones individuales.
3. Subir $n$ a 200: el intervalo de predicción se estrecha poco; se estabiliza en $\mu \pm 1.96\sigma$.

## Ejemplo

Tiempos de entrega con $n = 10$, $\bar{x} = 33$ y $s = 4.667$ minutos.

1. Cuantil: $t_{9,\,0.975} = 2.262$.
2. Factor: $\sqrt{1 + 1/10} = 1.049$.
3. Semiancho: $2.262 \times 4.667 \times 1.049 = 11.07$.
4. Intervalo de predicción al 95 %: $(21.93,\ 44.07)$ minutos.
5. Intervalo de confianza para la media: $(29.66,\ 36.34)$, unas $\sqrt{11} = 3.3$ veces más estrecho.

:::figura[Entregas simuladas con media 33 y desviación 5: los intervalos de predicción cubren el pedido siguiente el 95 % de las veces.]{componente="IntervalCoverage"}
```yaml
modo: prediccion
tipo: prediccion
n: 10
mu: 33
sigma: 5
```
:::

## Propiedades

- **Límite con muchos datos:** el semiancho tiende a $z_{1-\alpha/2}\,\sigma$, no a cero.
- **Razón de anchos:** el de predicción es $\sqrt{n + 1}$ veces el de confianza para la media.
- **Muy dependiente de la normalidad:** a diferencia del intervalo para la media, no lo rescata el teorema central del límite, porque se refiere a una sola observación.
- **En regresión** incluye la varianza del error además de la de la recta estimada.

:::figura[Doscientas observaciones previas: el intervalo de predicción casi no se estrecha, porque la variabilidad individual permanece.]{componente="IntervalCoverage"}
```yaml
modo: prediccion
tipo: prediccion
n: 200
mu: 33
sigma: 5
```
:::

## Errores comunes

- **Usar el intervalo de confianza para la media como si fuera de predicción.** Cubre la media, no los valores individuales.
- **Esperar que se estreche indefinidamente con más datos.** La variabilidad de cada observación no se reduce.
- **Aplicarlo a datos muy asimétricos con la fórmula normal.** Las colas de la predicción quedan mal calibradas.

:::figura[El intervalo de confianza para la media con 10 entregas: cubre la media el 95 % de las veces, pero es unas 3.3 veces más estrecho que el de predicción y no sirve para un pedido individual.]{componente="IntervalCoverage"}
```yaml
modo: prediccion
tipo: confianza
n: 10
mu: 33
sigma: 5
```
:::

## Conexiones

Contrasta con el [[intervalo-de-confianza-para-la-media-z-y-t]] y con la [[interpretacion-correcta-de-un-intervalo-de-confianza]]. El [[intervalo-de-tolerancia]] responde una pregunta parecida, pero para una proporción de la población. Usa la [[distribucion-t-de-student]].

## Formulario

:::formula[Intervalo de predicción]
$$
\bar{X} \pm t_{n-1,\,1-\alpha/2}\,S\sqrt{1 + \frac{1}{n}}
$$

- $\bar{X}$, $S$: media y desviación muestrales; $n$: tamaño; $t$: cuantil de Student.
:::

:::formula[Varianza del error de predicción]
$$
\operatorname{Var}(X_{n+1} - \bar{X}) = \sigma^2\Big(1 + \frac{1}{n}\Big)
$$

- $X_{n+1}$: observación nueva; $\sigma^2$: varianza poblacional.
:::

:::formula[Razón de anchos]
$$
\frac{\text{ancho de predicción}}{\text{ancho de confianza}} = \sqrt{n + 1}
$$

- Con $n = 10$, la razón es $\sqrt{11} = 3.32$.
:::

---
id: regresion-de-nadaraya-watson
titulo: Regresión de Nadaraya-Watson
titulo_en: Nadaraya-Watson kernel regression
alias:
  - regresión por kernel
  - promedio local ponderado
  - estimador de núcleo de la media condicional
modulo: 6
submodulo: '6.6'
orden: 12
nivel: intermedio
prerrequisitos:
  - estimacion-de-densidad-por-kernel
  - esperanza-condicional
etiquetas:
  - no paramétrica
  - regresión
  - suavizado
  - núcleo
resumen: >
  Estima la media condicional E[Y | X = x] como un promedio ponderado de las respuestas, con pesos
  dados por un núcleo que favorece a las observaciones cuyo x está cerca del punto de interés.
formula: '\hat{m}_h(x) = \frac{\sum_{i=1}^{n} K\big(\frac{x - x_i}{h}\big)\,y_i}{\sum_{i=1}^{n} K\big(\frac{x - x_i}{h}\big)}'
visualizacion:
  componente: SmoothingLab
  parametros:
    modo: nadaraya-watson
    n: 60
    h: 3
referencias:
  - clave: wasserman
  - clave: hastie-esl
publicado: true
---

## Intuición

El consumo eléctrico de una casa depende de la temperatura exterior: sube en los días fríos por la calefacción y en los calurosos por el aire acondicionado. Para estimar el consumo típico a 25 °C no hace falta proponer una parábola; basta con mirar los días con temperatura cercana a 25 °C y promediar su consumo. Los días a 24 o 26 °C cuentan mucho; los días a 10 °C, nada.

Nadaraya-Watson formaliza ese promedio: cada día recibe un peso dado por un núcleo centrado en la temperatura de interés, con ancho de banda $h$. Repitiendo el cálculo en cada temperatura se obtiene una curva completa, que sigue la forma de los datos sin fijarla de antemano. Igual que en la estimación de densidades, $h$ decide entre una curva nerviosa que persigue cada punto y una curva tan suave que borra la forma de U.

## Definición

:::definicion[Estimador de Nadaraya-Watson]
Sean $(x_1, y_1), \dots, (x_n, y_n)$ observaciones de $(X, Y)$ y $m(x) = \mathbb{E}[Y \mid X = x]$. Con núcleo $K$ y ancho de banda $h$,
$$
\hat{m}_h(x) = \sum_{i=1}^{n} w_i(x)\,y_i,\qquad w_i(x) = \frac{K\big(\frac{x - x_i}{h}\big)}{\sum_{j=1}^{n} K\big(\frac{x - x_j}{h}\big)}.
$$
Los pesos son no negativos y suman 1. Equivale a sustituir en $m(x) = \int y\,f(x, y)\,dy / f(x)$ las densidades por sus estimaciones por kernel.
:::

:::nota[Qué significa cada símbolo]
- $x_i$, $y_i$: predictor y respuesta del caso $i$; $n$: número de casos; $m(x)$: media condicional verdadera.
- $K$: núcleo; $h$: ancho de banda; $w_i(x)$: peso del caso $i$ al estimar en $x$; $\hat{m}_h(x)$: estimación.
- $f(x, y)$: densidad conjunta; $f(x)$: densidad marginal de $X$.
:::

## Cómo usar la visualización

Cada punto es un día: temperatura y consumo en kWh. La línea vertical recorre las temperaturas; en cada posición los puntos crecen según su peso y las barras del fondo muestran los pesos. El punto ámbar es el promedio ponderado y la curva azul se traza con esas estimaciones. La curva verde punteada es la media verdadera. Las lecturas dan el número efectivo de puntos que intervienen, $1/\sum w_i^2$.

Experimentos sugeridos:

1. Bajar $h$ a 0.5 °C: la curva persigue cada punto y los puntos efectivos caen a uno o dos.
2. Subir $h$ a 12 °C: la curva se aplana y pierde la forma de U.
3. Observar los extremos (0 y 36 °C): con cualquier $h$, la curva se queda corta respecto a la media verdadera.

## Ejemplo

Cuatro días con temperatura y consumo: (10, 18), (14, 15), (18, 12), (30, 20). Estimación en $x = 14$ con núcleo gaussiano y $h = 4$:

1. Distancias en anchos de banda: $-1$, $0$, $1$, $4$.
2. Núcleos: $0.2420$, $0.3989$, $0.2420$, $0.0001$; suma $0.8830$.
3. Pesos: $0.274$, $0.452$, $0.274$, $0.0002$.
4. $\hat{m}_4(14) = 0.274 \cdot 18 + 0.452 \cdot 15 + 0.274 \cdot 12 + 0.0002 \cdot 20 = 15.0$ kWh. El día de 30 °C prácticamente no participa.

:::figura[Ancho de banda de 0.8 °C: la curva sigue el ruido de cada día y casi no promedia.]{componente="SmoothingLab"}
```yaml
modo: nadaraya-watson
n: 60
h: 0.8
```
:::

## Propiedades

- **Estimador lineal:** $\hat{m}_h(x)$ es una combinación lineal de las $y_i$, con pesos que solo dependen de las $x_i$.
- **Sesgo y varianza:** el sesgo es de orden $h^2$ y depende de $m''$ y de la pendiente de la densidad de $X$; la varianza es de orden $1/(nh)$.
- **Sesgo en los bordes:** cerca del mínimo o del máximo de las $x$ solo hay vecinos de un lado y la estimación se jala hacia el interior; es de orden $h$, no $h^2$.
- **Es una regresión local de grado 0:** minimiza $\sum_i w_i(x)(y_i - a)^2$ en una constante $a$; ajustar una recta local da loess y elimina el sesgo de orden $h$ en los bordes.

:::figura[Ancho de banda de 12 °C: la curva promedia demasiados días y aplana la forma de U.]{componente="SmoothingLab"}
```yaml
modo: nadaraya-watson
n: 60
h: 12
```
:::

## Errores comunes

- **Extrapolar.** Fuera del rango de las $x$ observadas, la estimación tiende al promedio de los extremos.
- **Elegir $h$ sin validar.** Conviene la validación cruzada, que compara las predicciones dejando fuera cada punto.
- **Interpretar los picos de una curva con $h$ pequeño** como efectos reales de la temperatura.

:::figura[Núcleo uniforme con el mismo ancho de banda: cada estimación es el promedio simple de los días dentro de la ventana y la curva sale escalonada.]{componente="SmoothingLab"}
```yaml
modo: nadaraya-watson
n: 60
h: 3
nucleo: uniform
```
:::

## Conexiones

Aplica la [[estimacion-de-densidad-por-kernel]] a la [[esperanza-condicional]]. Su versión con rectas locales es [[loess]], y el ancho de banda se elige con las ideas de [[ancho-de-banda-y-regla-de-silverman]].

## Formulario

:::formula[Estimador de Nadaraya-Watson]
$$
\hat{m}_h(x) = \frac{\sum_{i=1}^{n} K\big(\frac{x - x_i}{h}\big)\,y_i}{\sum_{i=1}^{n} K\big(\frac{x - x_i}{h}\big)}
$$

- $\hat{m}_h(x)$: media condicional estimada en $x$; $K$: núcleo; $h$: ancho de banda; $x_i$, $y_i$: datos; $n$: número de casos.
:::

:::formula[Pesos locales]
$$
w_i(x) = \frac{K\big(\frac{x - x_i}{h}\big)}{\sum_{j=1}^{n} K\big(\frac{x - x_j}{h}\big)},\qquad \sum_{i=1}^{n} w_i(x) = 1
$$

- $w_i(x)$: peso del caso $i$ en el punto $x$; $j$: índice de la suma del denominador.
:::

:::formula[Número efectivo de puntos]
$$
n_{\text{ef}}(x) = \frac{1}{\sum_{i=1}^{n} w_i(x)^2}
$$

- $n_{\text{ef}}(x)$: cuántas observaciones con peso igual equivaldrían a los pesos actuales.
:::

:::formula[Mínimos cuadrados locales de grado 0]
$$
\hat{m}_h(x) = \arg\min_{a} \sum_{i=1}^{n} w_i(x)\,(y_i - a)^2
$$

- $a$: constante local; $\arg\min$: valor de $a$ que minimiza la suma ponderada de cuadrados.
:::

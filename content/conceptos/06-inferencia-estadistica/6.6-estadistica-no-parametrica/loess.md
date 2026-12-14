---
id: loess
titulo: LOESS
titulo_en: LOESS (locally estimated scatterplot smoothing)
alias:
  - lowess
  - regresión local
  - regresión polinomial local
modulo: 6
submodulo: '6.6'
orden: 13
nivel: intermedio
prerrequisitos:
  - regresion-de-nadaraya-watson
  - estimadores-de-minimos-cuadrados
etiquetas:
  - no paramétrica
  - regresión
  - suavizado
  - regresión local
resumen: >
  En cada punto ajusta una recta (o parábola) por mínimos cuadrados ponderados con los vecinos más
  cercanos, con pesos tricúbicos; la curva une esas predicciones locales y corrige el sesgo en los bordes.
formula: '\hat{m}(x_0) = \hat{\beta}_0(x_0) + \hat{\beta}_1(x_0)\,x_0,\quad (\hat{\beta}_0, \hat{\beta}_1) = \arg\min \sum_i w_i(x_0)(y_i - \beta_0 - \beta_1 x_i)^2'
visualizacion:
  componente: SmoothingLab
  parametros:
    modo: loess
    n: 60
    span: 0.4
    comparar: true
referencias:
  - clave: hastie-esl
  - clave: james-isl
publicado: true
---

## Intuición

Nadaraya-Watson estima el consumo eléctrico a cierta temperatura promediando los días cercanos. En el centro de los datos eso funciona, pero en el extremo frío solo hay vecinos más cálidos, que consumen menos, y el promedio se queda corto.

LOESS cambia el promedio por una recta. En cada temperatura toma la fracción $\alpha$ de los días más cercanos, les da pesos que caen suavemente con la distancia y ajusta una recta por mínimos cuadrados ponderados. La predicción de esa recta en el punto es la estimación. Una recta local puede inclinarse, así que en los bordes sigue la tendencia en lugar de aplanarse hacia el interior. El parámetro $\alpha$ (span) juega el papel del ancho de banda: una fracción pequeña sigue los detalles; una grande se acerca a una sola recta para todos los datos.

## Definición

:::definicion[LOESS de grado 1]
Sean $(x_i, y_i)$, $i = 1, \dots, n$, y $q = \lceil \alpha n \rceil$ con $0 < \alpha \le 1$. Para estimar en $x_0$ sea $d(x_0)$ la distancia de $x_0$ a su $q$-ésimo vecino más cercano y
$$
w_i(x_0) = T\Big(\frac{|x_i - x_0|}{d(x_0)}\Big),\qquad T(u) = (1 - u^3)^3\,\mathbf{1}\{u < 1\}.
$$
Se resuelve
$$
(\hat{\beta}_0, \hat{\beta}_1) = \arg\min_{\beta_0, \beta_1} \sum_{i=1}^{n} w_i(x_0)\,(y_i - \beta_0 - \beta_1 x_i)^2
$$
y $\hat{m}(x_0) = \hat{\beta}_0 + \hat{\beta}_1 x_0$. Con grado 2 se agrega $\beta_2 x_i^2$.
:::

:::nota[Qué significa cada símbolo]
- $x_i$, $y_i$: datos; $n$: número de casos; $\alpha$: fracción de vecinos (span); $q$: número de vecinos.
- $x_0$: punto donde se estima; $d(x_0)$: distancia al $q$-ésimo vecino; $w_i(x_0)$: peso del caso $i$.
- $T$: función tricúbica; $u$: distancia relativa; $\mathbf{1}\{u < 1\}$: indicadora.
- $\beta_0$, $\beta_1$: intercepto y pendiente de la recta local; $\hat{m}(x_0)$: estimación en $x_0$.
:::

## Cómo usar la visualización

Los puntos son días con su temperatura y consumo. La línea vertical recorre las temperaturas; en cada posición, los puntos y las barras del fondo muestran los pesos tricúbicos y la recta ámbar es la recta local ajustada a esos vecinos. Su valor en la línea vertical es la estimación, que va trazando la curva azul. Con la casilla de comparación aparece Nadaraya-Watson con una ventana parecida.

Experimentos sugeridos:

1. Detener la animación en 0 °C y en 36 °C: la recta local se inclina y queda más cerca de la media verdadera que Nadaraya-Watson.
2. Bajar la fracción a 0.15: la curva se vuelve nerviosa.
3. Subirla a 1: la curva se acerca a una parábola muy suave que ya no sigue bien la U.

## Ejemplo

Estimación en $x_0 = 0$ °C con tres vecinos y pesos ya calculados: (0, 23) peso 1, (2, 21) peso 0.67, (4, 19) peso 0.10.

1. Promedios ponderados: $\sum w = 1.77$, $\bar{x}_w = (0 + 1.34 + 0.40)/1.77 = 0.983$, $\bar{y}_w = (23 + 14.07 + 1.90)/1.77 = 22.02$.
2. Pendiente: los tres puntos están sobre la recta $y = 23 - x$, así que $\hat{\beta}_1 = -1$ y $\hat{\beta}_0 = 23$.
3. LOESS estima $\hat{m}(0) = 23$ kWh.
4. Nadaraya-Watson con los mismos pesos da $\bar{y}_w = 22.02$ kWh: casi un kilowatt-hora por debajo, porque solo tiene vecinos del lado cálido.

:::figura[En el extremo frío LOESS sigue la subida del consumo; la comparación con Nadaraya-Watson muestra el sesgo de borde de un promedio local.]{componente="SmoothingLab"}
```yaml
modo: loess
n: 60
span: 0.3
comparar: true
semilla: 14
```
:::

## Propiedades

- **Sesgo de orden $h^2$ también en los bordes,** a diferencia de Nadaraya-Watson.
- **Estimador lineal en las $y_i$:** la curva completa es $\hat{\mathbf{y}} = \mathbf{S}\mathbf{y}$, con $\operatorname{tr}(\mathbf{S})$ como número efectivo de parámetros.
- **Ventana adaptativa:** al usar vecinos más cercanos y no una distancia fija, la ventana se ensancha donde hay pocos datos.
- **Versión robusta:** iteraciones que reducen el peso de los residuos grandes (pesos bicuadrados) protegen contra valores atípicos.
- **Se usa dentro de otros métodos,** como la descomposición STL de series de tiempo.

:::figura[Fracción de vecinos de 0.15: cada recta local usa pocos días y la curva reacciona al ruido.]{componente="SmoothingLab"}
```yaml
modo: loess
n: 60
span: 0.15
```
:::

## Errores comunes

- **Confundir la fracción $\alpha$ con un ancho fijo.** Es una proporción de puntos; la ventana cambia de tamaño a lo largo del eje.
- **Usarlo para extrapolar.** La recta local del borde se prolonga sin ningún dato que la respalde.
- **Olvidar que no da una fórmula.** Si se necesita una ecuación interpretable, LOESS sirve para explorar la forma, no para resumirla.

:::figura[Fracción de 1: todas las rectas locales usan todos los días y la curva casi no se dobla; la forma de U se pierde en parte.]{componente="SmoothingLab"}
```yaml
modo: loess
n: 60
span: 1
comparar: false
```
:::

## Conexiones

Extiende la [[regresion-de-nadaraya-watson]] de constantes locales a rectas locales, ajustadas con [[estimadores-de-minimos-cuadrados]] ponderados. Su parámetro de suavizado plantea el mismo dilema que el [[ancho-de-banda-y-regla-de-silverman]].

## Formulario

:::formula[Pesos tricúbicos]
$$
w_i(x_0) = \Big(1 - \Big(\frac{|x_i - x_0|}{d(x_0)}\Big)^3\Big)^3\ \text{ si } |x_i - x_0| < d(x_0),\ \text{ y } 0 \text{ si no}
$$

- $w_i(x_0)$: peso del caso $i$; $x_i$: su predictor; $x_0$: punto de estimación; $d(x_0)$: distancia al $q$-ésimo vecino.
:::

:::formula[Recta local por mínimos cuadrados ponderados]
$$
(\hat{\beta}_0, \hat{\beta}_1) = \arg\min_{\beta_0, \beta_1} \sum_{i=1}^{n} w_i(x_0)\,(y_i - \beta_0 - \beta_1 x_i)^2
$$

- $\beta_0$, $\beta_1$: intercepto y pendiente locales; $y_i$: respuesta; $n$: número de casos.
:::

:::formula[Pendiente local]
$$
\hat{\beta}_1 = \frac{\sum_i w_i (x_i - \bar{x}_w)(y_i - \bar{y}_w)}{\sum_i w_i (x_i - \bar{x}_w)^2},\qquad \hat{\beta}_0 = \bar{y}_w - \hat{\beta}_1 \bar{x}_w
$$

- $\bar{x}_w$, $\bar{y}_w$: promedios ponderados de $x$ y de $y$ con los pesos $w_i = w_i(x_0)$.
:::

:::formula[Estimación y número de vecinos]
$$
\hat{m}(x_0) = \hat{\beta}_0 + \hat{\beta}_1 x_0,\qquad q = \lceil \alpha n \rceil
$$

- $\hat{m}(x_0)$: estimación en $x_0$; $\alpha$: fracción de vecinos; $\lceil \cdot \rceil$: redondeo hacia arriba.
:::

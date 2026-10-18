---
id: regresion-con-procesos-gaussianos
titulo: Regresión con procesos gaussianos
titulo_en: Gaussian process regression
alias:
  - GP
  - kriging
  - proceso gaussiano
modulo: 13
submodulo: '13.8'
orden: 1
nivel: avanzado
prerrequisitos:
  - marginales-y-condicionales-de-la-normal-multivariada
etiquetas:
  - procesos gaussianos
  - regresión bayesiana
  - incertidumbre
  - métodos de kernel
resumen: >
  Un proceso gaussiano es una distribución sobre funciones. Al condicionar en datos observados se obtiene
  una media que interpola y una banda de incertidumbre que se estrecha cerca de los datos.
formula: '\bar f_* = \mathbf{k}_*^\top(\mathbf{K} + \sigma_n^2\mathbf{I})^{-1}\mathbf{y}, \qquad \mathbb{V}[f_*] = k(x_*, x_*) - \mathbf{k}_*^\top(\mathbf{K} + \sigma_n^2\mathbf{I})^{-1}\mathbf{k}_*'
visualizacion:
  componente: GaussianProcessViz
  parametros:
    modo: regresion
    puntos:
      - [-4, -0.8]
      - [-2.5, 0.6]
      - [-1, 0.9]
      - [0.5, -0.2]
      - [2, -1]
      - [3.5, 0.4]
referencias:
  - clave: bishop
    capitulo: '6.4'
  - clave: murphy
publicado: true
---

## Intuición

Un ingeniero mide la temperatura de un horno en cinco momentos y necesita estimarla en cualquier otro instante, diciendo además qué tan seguro está. En lugar de elegir una fórmula, como una recta o un polinomio, puede describir qué tipo de curvas le parecen razonables: suaves, que cambian poco en lapsos cortos. Un proceso gaussiano hace exactamente eso: es una distribución de probabilidad sobre funciones completas.

Antes de ver datos, cualquier curva suave es posible, y en cada instante la temperatura tiene la misma incertidumbre. Cada medición elimina las curvas que no pasan cerca de ella. Las que sobreviven coinciden cerca de los datos y se separan lejos de ellos. Su promedio es la predicción y su dispersión, la incertidumbre. Todo se calcula con fórmulas cerradas, porque condicionar una distribución normal multivariada en algunas de sus coordenadas da otra normal.

## Definición

:::definicion[Proceso gaussiano]
Un proceso gaussiano $f \sim \mathcal{GP}(m, k)$ es una colección de variables aleatorias $f(x)$ tal que para cualquier conjunto finito de entradas $x_1, \dots, x_n$ el vector $(f(x_1), \dots, f(x_n))$ tiene distribución normal multivariada con media $m(x_i)$ y covarianza $k(x_i, x_j)$. La función $k$ debe producir matrices semidefinidas positivas.
:::

En regresión se observan $y_i = f(x_i) + \varepsilon_i$, con $\varepsilon_i \sim \mathcal{N}(0, \sigma_n^2)$ independientes, y se toma $m = 0$. La distribución de $f_* = f(x_*)$ dados los datos es normal con
$$
\bar f_* = \mathbf{k}_*^\top(\mathbf{K} + \sigma_n^2\mathbf{I})^{-1}\mathbf{y}, \qquad \mathbb{V}[f_*] = k(x_*, x_*) - \mathbf{k}_*^\top(\mathbf{K} + \sigma_n^2\mathbf{I})^{-1}\mathbf{k}_*.
$$

:::nota[Qué significa cada símbolo]
- $f$: función desconocida; $\mathcal{GP}(m, k)$: proceso gaussiano con media $m$ y covarianza $k$.
- $x_1, \dots, x_n$: entradas observadas; $\mathbf{y}$: vector de salidas $y_i$.
- $\varepsilon_i$: ruido de medición; $\sigma_n^2$: su varianza.
- $\mathbf{K}$: matriz con entradas $k(x_i, x_j)$.
- $x_*$: entrada donde se predice; $f_*$: valor de la función ahí.
- $\mathbf{k}_*$: vector con entradas $k(x_*, x_i)$.
- $\bar f_*$: media posterior; $\mathbb{V}[f_*]$: varianza posterior.
- $\mathbf{I}$: matriz identidad.
:::

## Cómo usar la visualización

La curva gruesa es la media posterior y la zona sombreada, la banda de más o menos dos desviaciones estándar; las tres curvas delgadas son funciones muestreadas de la distribución posterior. El núcleo es gaussiano con escala 1 y el ruido tiene varianza 0.01. La reproducción agrega las seis observaciones una por una; la semilla cambia las funciones muestreadas.

Sin datos la banda mide lo mismo en todas partes y en $x = 0$ la desviación es 1. Con las seis observaciones la media en 0 queda en 0.255 con desviación 0.301, y las muestras pasan casi por los puntos; cerca de $x = 5$, lejos de los datos, la desviación sigue en 0.941.

## Ejemplo

Se observa un solo dato, $y_1 = 1$ en $x_1 = 0$, con núcleo $k(x, x') = e^{-(x - x')^2/2}$ y ruido $\sigma_n^2 = 0.01$.

1. $\mathbf{K} + \sigma_n^2 = 1 + 0.01 = 1.01$.
2. En $x_* = 0$: $k_* = 1$, así que $\bar f_* = 1/1.01 = 0.990$ y $\mathbb{V}[f_*] = 1 - 1/1.01 = 0.0099$, con desviación 0.0995.
3. En $x_* = 1$: $k_* = e^{-1/2} = 0.6065$, así que $\bar f_* = 0.6065/1.01 = 0.6005$.
4. La varianza ahí es $1 - 0.6065^2/1.01 = 0.6358$, con desviación 0.797: a una unidad del dato ya hay bastante incertidumbre.

:::figura[Un dato en (0, 1) y después otro en (2, -0.5): con el primero la media en 0 es 0.990 y la desviación 0.100; el segundo apenas la cambia, 0.989 y 0.099, porque está lejos.]{componente="GaussianProcessViz"}
```yaml
modo: regresion
puntos:
  - [0, 1]
  - [2, -0.5]
```
:::

## Propiedades

- **Interpolación con ruido pequeño:** cuando $\sigma_n^2 \to 0$, la media pasa exactamente por los datos y la varianza en ellos tiende a cero.
- **Ruido:** con $\sigma_n^2$ mayor, la media suaviza los datos y la banda no se cierra en ellos.

:::figura[Las mismas seis observaciones con ruido de varianza 0.25: la banda no se cierra sobre los puntos y en x = 0 la desviación final es 0.496, contra 0.301 con ruido 0.01.]{componente="GaussianProcessViz"}
```yaml
modo: regresion
puntos:
  - [-4, -0.8]
  - [-2.5, 0.6]
  - [-1, 0.9]
  - [0.5, -0.2]
  - [2, -1]
  - [3.5, 0.4]
ruido: 0.25
```
:::

- **Media lineal en los datos:** $\bar f_*$ es una combinación lineal de los $y_i$, un suavizador lineal.
- **Costo:** resolver el sistema con la descomposición de Cholesky cuesta del orden de $n^3$ operaciones, lo que limita el método a unos miles de datos.
- **Verosimilitud marginal:** $\log p(\mathbf{y}) = -\tfrac{1}{2}\mathbf{y}^\top(\mathbf{K} + \sigma_n^2\mathbf{I})^{-1}\mathbf{y} - \tfrac{1}{2}\log|\mathbf{K} + \sigma_n^2\mathbf{I}| - \tfrac{n}{2}\log 2\pi$, que sirve para elegir hiperparámetros.

## Errores comunes

- **Confiar en la media lejos de los datos.** Con media previa cero, la predicción regresa a 0 y la banda al ancho del prior en cuanto la distancia a los datos supera unas cuantas escalas de longitud; eso no es una tendencia, es falta de información.

:::figura[Cuatro observaciones, todas a la izquierda de x = -1: en x = 0 la media es apenas 0.026 y la desviación 0.919, y hacia la derecha la banda recupera el ancho del prior.]{componente="GaussianProcessViz"}
```yaml
modo: regresion
puntos:
  - [-4.5, 1]
  - [-3.5, 1.4]
  - [-2.5, 0.9]
  - [-1.5, 0.3]
```
:::

- **Leer la banda como el intervalo de nuevas observaciones.** La varianza $\mathbb{V}[f_*]$ es la de la función; una nueva medición agrega $\sigma_n^2$.
- **Invertir $\mathbf{K}$ directamente.** Es numéricamente inestable; se usa la descomposición de Cholesky de $\mathbf{K} + \sigma_n^2\mathbf{I}$, a veces con un pequeño término agregado a la diagonal.

## Conexiones

Se basa en las [[marginales-y-condicionales-de-la-normal-multivariada]] y exige que la covarianza produzca [[matrices-definidas-positivas-y-semidefinidas]]. La forma de las funciones la deciden las [[funciones-de-covarianza-para-procesos-gaussianos]], sus parámetros se eligen como en [[hiperparametros-de-procesos-gaussianos]], la [[clasificacion-con-procesos-gaussianos]] cambia la verosimilitud y los [[procesos-gaussianos-dispersos]] reducen el costo. El cálculo usa la [[descomposicion-de-cholesky]].

## Formulario

:::formula[Media posterior]
$$
\bar f_* = \mathbf{k}_*^\top(\mathbf{K} + \sigma_n^2\mathbf{I})^{-1}\mathbf{y}
$$

- $\mathbf{k}_*$: covarianzas entre $x_*$ y los datos; $\mathbf{K}$: covarianzas entre los datos; $\sigma_n^2$: varianza del ruido; $\mathbf{y}$: observaciones.
:::

:::formula[Varianza posterior]
$$
\mathbb{V}[f_*] = k(x_*, x_*) - \mathbf{k}_*^\top(\mathbf{K} + \sigma_n^2\mathbf{I})^{-1}\mathbf{k}_*
$$

- $k(x_*, x_*)$: varianza previa en $x_*$; el segundo término es lo que los datos reducen.
:::

:::formula[Log verosimilitud marginal]
$$
\log p(\mathbf{y}) = -\tfrac{1}{2}\mathbf{y}^\top\mathbf{K}_y^{-1}\mathbf{y} - \tfrac{1}{2}\log|\mathbf{K}_y| - \tfrac{n}{2}\log 2\pi, \qquad \mathbf{K}_y = \mathbf{K} + \sigma_n^2\mathbf{I}
$$

- $n$: número de datos; $|\mathbf{K}_y|$: determinante de la covarianza de las observaciones.
:::

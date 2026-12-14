---
id: estimacion-de-densidad-por-kernel
titulo: Estimación de densidad por kernel
titulo_en: Kernel density estimation
alias:
  - KDE
  - estimador de núcleo
  - ventana de Parzen-Rosenblatt
modulo: 6
submodulo: '6.6'
orden: 10
nivel: intermedio
prerrequisitos:
  - histograma
  - funcion-de-densidad-de-probabilidad
  - estadistica-no-parametrica
etiquetas:
  - no paramétrica
  - densidad
  - suavizado
  - núcleo
resumen: >
  Estima una densidad colocando sobre cada observación una pequeña curva (el núcleo) de ancho h y
  sumándolas. Da una curva suave, sin elegir una familia paramétrica ni la posición de los intervalos.
formula: '\hat{f}_h(x) = \frac{1}{nh} \sum_{i=1}^{n} K\Big(\frac{x - x_i}{h}\Big)'
visualizacion:
  componente: SmoothingLab
  parametros:
    modo: kde
    n: 20
    factor: 1
    forma: bimodal
    verdadera: true
referencias:
  - clave: wasserman
  - clave: hastie-esl
publicado: true
---

## Intuición

Un centro de atención registra la duración de 20 llamadas. Un histograma resume esos datos en barras, pero su forma depende de dónde empiezan los intervalos y de su ancho, y el resultado es escalonado. La estimación por kernel cambia las barras por montoncitos de arena: sobre cada llamada se coloca una curva pequeña y suave, centrada en su duración, que contiene $1/n$ de probabilidad. Donde hay muchas llamadas juntas, los montoncitos se apilan y la suma es alta; donde hay pocas, la suma es baja.

El ancho de cada montoncito, el **ancho de banda** $h$, decide cuánto se suaviza. Con $h$ muy pequeño, cada llamada produce su propio pico; con $h$ muy grande, todo se funde en una sola joroba y se pierde, por ejemplo, que hay llamadas cortas y llamadas largas. La forma exacta de la curva, el **núcleo**, importa mucho menos que su ancho.

## Definición

:::definicion[Estimador de densidad por kernel]
Sean $x_1, \dots, x_n$ observaciones de una densidad $f$. Un **núcleo** $K$ es una función no negativa que integra 1, por ejemplo la densidad normal estándar o el núcleo de Epanechnikov $K(u) = \tfrac{3}{4}(1 - u^2)\,\mathbf{1}\{|u| \le 1\}$. Con ancho de banda $h > 0$,
$$
\hat{f}_h(x) = \frac{1}{nh} \sum_{i=1}^{n} K\Big(\frac{x - x_i}{h}\Big).
$$
Cada sumando $\frac{1}{nh}K\big(\frac{x - x_i}{h}\big)$ es un núcleo reescalado que integra $1/n$, así que $\hat{f}_h$ es una densidad.
:::

:::nota[Qué significa cada símbolo]
- $x_i$: observación $i$; $n$: tamaño de muestra; $f$: densidad verdadera; $x$: punto donde se estima.
- $K$: núcleo; $u$: argumento del núcleo, la distancia a la observación medida en anchos de banda.
- $h$: ancho de banda; $\hat{f}_h$: estimación de la densidad; $\mathbf{1}\{|u| \le 1\}$: indicadora de $|u| \le 1$.
:::

## Cómo usar la visualización

Las rayitas sobre el eje son las duraciones de las llamadas, en minutos. En cada paso se agrega el núcleo de una llamada (curva ámbar) y la curva azul, la suma, crece. Al final el área bajo la curva azul vale 1; la curva verde punteada es la densidad verdadera de la población. El ancho de banda se fija como múltiplo de la regla de Silverman.

Experimentos sugeridos:

1. Bajar el múltiplo a 0.3: aparece un pico por cada grupo pequeño de llamadas.
2. Subirlo a 3: desaparece la segunda joroba de llamadas largas.
3. Cambiar el núcleo a uniforme o triangular con el mismo ancho: la curva cambia poco.

## Ejemplo

Tres mediciones de la estatura de plántulas (cm): 4, 5 y 8, con núcleo gaussiano y $h = 1$. Densidad estimada en $x = 5$:

1. Distancias en anchos de banda: $(5 - 4)/1 = 1$, $0$, $(5 - 8)/1 = -3$.
2. Núcleo normal: $K(1) = 0.2420$, $K(0) = 0.3989$, $K(-3) = 0.0044$.
3. $\hat{f}_1(5) = \frac{1}{3 \cdot 1}(0.2420 + 0.3989 + 0.0044) = 0.2151$ por cm.
4. En $x = 8$: $K(4) = 0.0001$, $K(3) = 0.0044$, $K(0) = 0.3989$, de modo que $\hat{f}_1(8) = 0.1345$. La plántula aislada de 8 cm genera su propio pico, más bajo que el de las dos plántulas cercanas.

:::figura[Veinte llamadas con un ancho de banda pequeño: cada llamada produce un pico visible y la estimación es ruidosa.]{componente="SmoothingLab"}
```yaml
modo: kde
n: 20
factor: 0.3
forma: bimodal
verdadera: true
```
:::

## Propiedades

- **Sesgo y varianza:** para $h$ pequeño y $n$ grande, $\operatorname{sesgo}\,\hat{f}_h(x) \approx \frac{h^2}{2}\sigma_K^2 f''(x)$ y $\operatorname{Var}\,\hat{f}_h(x) \approx \frac{f(x) R(K)}{nh}$.
- **Ancho de banda óptimo:** minimizar el error cuadrático integrado medio da $h \propto n^{-1/5}$ y un error de orden $n^{-4/5}$, más lento que el $n^{-1}$ de un modelo paramétrico correcto.
- **El núcleo importa poco:** con el ancho de banda óptimo, cualquier núcleo usual tiene una eficiencia de al menos 92 % respecto al de Epanechnikov (95 % el gaussiano).
- **Suavidad heredada:** la estimación es tan suave como el núcleo; con el gaussiano es infinitamente derivable.
- **Sesgo en los bordes:** si la variable no puede ser negativa (una duración), el núcleo derrama probabilidad bajo 0.

:::figura[Doscientas llamadas con la regla de Silverman: la estimación reproduce las dos jorobas de la densidad verdadera.]{componente="SmoothingLab"}
```yaml
modo: kde
n: 200
factor: 1
forma: bimodal
verdadera: true
```
:::

## Errores comunes

- **Elegir el núcleo con cuidado y el ancho de banda a ojo.** El ancho de banda domina el resultado.
- **Leer los picos de una estimación con $h$ pequeño como modos reales.** Pueden ser ruido de pocas observaciones.
- **Ignorar el borde** en variables positivas: la estimación pone densidad en valores imposibles.

:::figura[El mismo ancho de banda con núcleo uniforme: la suma de rectángulos es escalonada, pero la forma general coincide con la del núcleo gaussiano.]{componente="SmoothingLab"}
```yaml
modo: kde
n: 20
factor: 1
nucleo: uniform
forma: bimodal
verdadera: true
```
:::

## Conexiones

Suaviza el [[histograma]] y estima una [[funcion-de-densidad-de-probabilidad]] sin suponer su forma. La elección de $h$ se estudia en [[ancho-de-banda-y-regla-de-silverman]], y la misma idea aplicada a medias condicionales da la [[regresion-de-nadaraya-watson]]. El [[grafico-de-densidad]] es su uso descriptivo.

## Formulario

:::formula[Estimador de densidad por kernel]
$$
\hat{f}_h(x) = \frac{1}{nh} \sum_{i=1}^{n} K\Big(\frac{x - x_i}{h}\Big)
$$

- $\hat{f}_h(x)$: densidad estimada en $x$; $n$: número de observaciones; $h$: ancho de banda; $K$: núcleo; $x_i$: observación $i$.
:::

:::formula[Núcleo gaussiano y de Epanechnikov]
$$
K_G(u) = \frac{1}{\sqrt{2\pi}} e^{-u^2/2},\qquad K_E(u) = \tfrac{3}{4}(1 - u^2)\,\mathbf{1}\{|u| \le 1\}
$$

- $u$: distancia a la observación en unidades de $h$; $K_G$: núcleo gaussiano; $K_E$: núcleo de Epanechnikov; $\mathbf{1}\{\cdot\}$: indicadora.
:::

:::formula[Sesgo y varianza aproximados]
$$
\operatorname{sesgo} \approx \frac{h^2}{2}\sigma_K^2 f''(x),\qquad \operatorname{Var} \approx \frac{f(x) R(K)}{nh}
$$

- $\sigma_K^2 = \int u^2 K(u)\,du$: varianza del núcleo; $f''(x)$: segunda derivada de la densidad verdadera; $R(K) = \int K(u)^2\,du$: rugosidad del núcleo.
:::

:::formula[Orden del ancho de banda y del error]
$$
h_{\text{ópt}} \propto n^{-1/5},\qquad \text{ECIM}(h_{\text{ópt}}) \propto n^{-4/5}
$$

- $h_{\text{ópt}}$: ancho de banda que minimiza el error cuadrático integrado medio $\text{ECIM}$; $n$: tamaño de muestra.
:::

---
id: procesos-gaussianos-dispersos
titulo: Procesos gaussianos dispersos
titulo_en: Sparse Gaussian processes
alias:
  - puntos inductores
  - aproximación de bajo rango
  - DTC
  - procesos gaussianos escalables
modulo: 13
submodulo: '13.8'
orden: 5
nivel: avanzado
prerrequisitos:
  - regresion-con-procesos-gaussianos
etiquetas:
  - procesos gaussianos
  - escalabilidad
  - puntos inductores
  - aproximación de bajo rango
resumen: >
  Un proceso gaussiano disperso resume la función con sus valores en m puntos inductores, con m mucho menor
  que n. El costo baja de n³ a n m² operaciones a cambio de una aproximación.
formula: '\bar f_* \approx \mathbf{k}_{*m}\big(\sigma_n^2\mathbf{K}_{mm} + \mathbf{K}_{mn}\mathbf{K}_{nm}\big)^{-1}\mathbf{K}_{mn}\mathbf{y}'
visualizacion:
  componente: GaussianProcessViz
  parametros:
    modo: dispersos
    datos: 60
    semilla: 3
referencias:
  - clave: murphy
  - clave: bishop
    capitulo: '6.4'
publicado: true
---

## Intuición

Un proceso gaussiano exacto con cien mil mediciones de un sensor exige factorizar una matriz de cien mil por cien mil, del orden de $10^{15}$ operaciones. Pero una función suave no necesita tantos números para describirse: basta conocer sus valores en unos cuantos lugares bien elegidos y rellenar el resto con la covarianza.

Los procesos gaussianos dispersos hacen eso. Eligen $m$ entradas, los puntos inductores, y tratan los valores de la función ahí como un resumen por el que pasa toda la información: los datos informan a los puntos inductores y los puntos inductores informan a las predicciones. Las matrices grandes se reemplazan por aproximaciones de rango $m$, y el costo pasa a ser lineal en $n$. Si $m$ es demasiado chico, la aproximación no sigue los detalles de la función; al crecer $m$, la media se acerca a la exacta.

## Definición

:::definicion[Aproximación con puntos inductores]
Sean $z_1, \dots, z_m$ entradas inductoras, $\mathbf{K}_{mm}$ su matriz de covarianzas, $\mathbf{K}_{nm}$ las covarianzas entre datos e inductores y $\mathbf{Q}_{nn} = \mathbf{K}_{nm}\mathbf{K}_{mm}^{-1}\mathbf{K}_{mn}$, la aproximación de rango $m$ de $\mathbf{K}_{nn}$. La aproximación DTC (deterministic training conditional) predice con
$$
\bar f_* = \sigma_n^{-2}\,\mathbf{k}_{*m}\boldsymbol{\Sigma}\mathbf{K}_{mn}\mathbf{y}, \qquad \mathbb{V}[f_*] = k_{**} - \mathbf{k}_{*m}\mathbf{K}_{mm}^{-1}\mathbf{k}_{m*} + \mathbf{k}_{*m}\boldsymbol{\Sigma}\mathbf{k}_{m*},
$$
con $\boldsymbol{\Sigma} = (\mathbf{K}_{mm} + \sigma_n^{-2}\mathbf{K}_{mn}\mathbf{K}_{nm})^{-1}$. El costo es del orden de $n m^2$.
:::

:::nota[Qué significa cada símbolo]
- $n$: número de datos; $m$: número de puntos inductores.
- $z_j$: entradas inductoras.
- $\mathbf{K}_{mm}$, $\mathbf{K}_{nm}$, $\mathbf{K}_{mn}$: covarianzas entre inductores, entre datos e inductores y su transpuesta.
- $\mathbf{Q}_{nn}$: aproximación de bajo rango de la covarianza de los datos.
- $\mathbf{k}_{*m}$: covarianzas entre $x_*$ y los inductores; $\mathbf{k}_{m*}$: su transpuesta; $k_{**} = k(x_*, x_*)$.
- $\boldsymbol{\Sigma}$: covarianza posterior de los valores inductores, escalada.
- $\sigma_n^2$: varianza del ruido; $\mathbf{y}$: observaciones.
:::

## Cómo usar la visualización

Se generan 60 datos de $\sin(1.5x)$ con ruido de desviación 0.3. La curva punteada es la media exacta, la gruesa con su banda es la media dispersa y los cuadros sobre el eje marcan los puntos inductores. La reproducción agrega un punto inductor por paso, de 1 a 15, repartidos de manera uniforme en $[-4.5, 4.5]$; la semilla cambia los datos.

Con pocos inductores la media dispersa es casi plana y la mayor diferencia con la exacta pasa de 1. A partir de 6 inductores empieza a seguir la onda, con diferencia 0.779, y con 15 la diferencia baja a 0.139, con un costo relativo $m^2/n^2 = 0.0625$.

## Ejemplo

Se comparan los costos para $n = 60$ datos.

1. Exacto: del orden de $n^3 = 216{,}000$ operaciones.
2. Disperso con $m = 10$: del orden de $n m^2 = 6000$, unas 36 veces menos.
3. Con $n = 100{,}000$ y $m = 500$: $n^3 = 10^{15}$ contra $n m^2 = 2.5 \times 10^{10}$, cuarenta mil veces menos.
4. En la visualización con 120 datos y la misma semilla, la diferencia máxima con la media exacta es 0.260 con 10 inductores y 0.104 con 15.

:::figura[120 datos con la semilla 3: con 10 puntos inductores la media dispersa se separa de la exacta a lo más 0.260, y con 15, a lo más 0.104, mientras el costo relativo es de apenas 0.016.]{componente="GaussianProcessViz"}
```yaml
modo: dispersos
datos: 120
semilla: 3
```
:::

## Propiedades

- **Bajo rango:** la aproximación reemplaza $\mathbf{K}_{nn}$ por $\mathbf{Q}_{nn}$, de rango a lo más $m$.
- **Inductores en los datos:** si los inductores coinciden con las entradas observadas, la media coincide con la exacta.
- **Variantes:** FITC agrega la diagonal exacta de $\mathbf{K}_{nn} - \mathbf{Q}_{nn}$; el método variacional de Titsias optimiza la posición de los inductores maximizando una cota inferior de la verosimilitud marginal.
- **Varianza:** DTC puede subestimar la incertidumbre lejos de los inductores; por eso la varianza incluye el término $k_{**} - \mathbf{k}_{*m}\mathbf{K}_{mm}^{-1}\mathbf{k}_{m*}$.

## Errores comunes

- **Usar muy pocos inductores para una función que cambia rápido.** La media dispersa no puede tener más detalle del que permiten los inductores; con una onda de período 4.2 hacen falta varios por período.

:::figura[Solo 20 datos con la misma semilla: con 5 inductores la diferencia máxima es 1.421 y la media dispersa no sigue la onda; con 15 baja a 0.052, porque con pocos datos la media exacta también es simple.]{componente="GaussianProcessViz"}
```yaml
modo: dispersos
datos: 20
semilla: 3
```
:::

- **Pensar que más datos exigen más inductores en la misma proporción.** El número de inductores necesario depende de la complejidad de la función, no del número de datos.
- **Confundir los inductores con un submuestreo de los datos.** Todos los datos intervienen a través de $\mathbf{K}_{mn}\mathbf{y}$; los inductores solo fijan el rango de la aproximación.

## Conexiones

Aproxima la [[regresion-con-procesos-gaussianos]] con matrices de bajo rango, como la [[aproximacion-de-bajo-rango]] del álgebra lineal. Sus parámetros se eligen con la verosimilitud marginal de [[hiperparametros-de-procesos-gaussianos]], y los cálculos usan la [[descomposicion-de-cholesky]] de matrices de tamaño $m$.

## Formulario

:::formula[Media DTC]
$$
\bar f_* = \mathbf{k}_{*m}\big(\sigma_n^2\mathbf{K}_{mm} + \mathbf{K}_{mn}\mathbf{K}_{nm}\big)^{-1}\mathbf{K}_{mn}\mathbf{y}
$$

- $\mathbf{k}_{*m}$: covarianzas entre $x_*$ e inductores; $\mathbf{K}_{mm}$, $\mathbf{K}_{mn}$: covarianzas; $\sigma_n^2$: ruido; $\mathbf{y}$: datos.
:::

:::formula[Aproximación de bajo rango]
$$
\mathbf{Q}_{nn} = \mathbf{K}_{nm}\mathbf{K}_{mm}^{-1}\mathbf{K}_{mn}
$$

- $\mathbf{Q}_{nn}$: aproximación de rango $m$ de $\mathbf{K}_{nn}$.
:::

:::formula[Costo]
$$
\mathcal{O}(n^3) \;\longrightarrow\; \mathcal{O}(n m^2)
$$

- $n$: datos; $m$: inductores; $\mathcal{O}$: orden de crecimiento.
:::

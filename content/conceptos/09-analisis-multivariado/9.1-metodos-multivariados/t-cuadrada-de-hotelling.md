---
id: t-cuadrada-de-hotelling
titulo: T cuadrada de Hotelling
titulo_en: Hotelling's T-squared
alias:
  - T² de Hotelling
  - prueba T² de Hotelling
  - prueba t multivariada
modulo: 9
submodulo: '9.1'
orden: 3
nivel: intermedio
prerrequisitos:
  - distancia-de-mahalanobis
  - distribucion-f-de-snedecor
relaciones:
  - tipo: generaliza
    id: distribucion-t-de-student
  - tipo: relacionado
    id: elipses-de-confianza
etiquetas:
  - prueba de hipótesis
  - vector de medias
  - región de confianza
  - distribución F
resumen: >
  Prueba para decidir si el vector de medias de varias variables es igual a un vector dado, que
  generaliza la prueba t a varias variables y toma en cuenta sus correlaciones.
formula: 'T^2 = n\,(\bar{\mathbf{x}} - \boldsymbol{\mu}_0)^\top \mathbf{S}^{-1} (\bar{\mathbf{x}} - \boldsymbol{\mu}_0)'
visualizacion:
  componente: MultivariateDataViz
  parametros:
    modo: hotelling
    n: 30
    semilla: 1
referencias:
  - clave: casella-berger
  - clave: hastie-esl
publicado: true
---

## Intuición

Una fábrica produce tornillos con un diámetro y una longitud especificados. Con una muestra de 30 tornillos se quiere saber si la máquina está descalibrada. Una salida tentadora es hacer una prueba t para el diámetro y otra para la longitud. Pero esto tiene dos problemas: al hacer dos pruebas, la probabilidad de alguna falsa alarma sube; y las dos medidas están correlacionadas, de modo que una combinación que cada prueba por separado acepta puede ser, en conjunto, muy improbable.

La **T cuadrada de Hotelling** resuelve ambos problemas con una sola prueba. Mide qué tan lejos está el vector de medias de la muestra del vector especificado, con la distancia de Mahalanobis, que toma en cuenta la dispersión y la correlación, y multiplica por el tamaño de muestra, como hace la prueba t. Su región de aceptación es una elipse en lugar de un rectángulo.

## Definición

:::definicion[Prueba T² de Hotelling para una muestra]
Sean $\mathbf{x}_1, \dots, \mathbf{x}_n$ independientes con distribución normal de $p$ variables, vector de medias $\boldsymbol{\mu}$ y matriz de covarianza $\boldsymbol{\Sigma}$, ambas desconocidas, con $n > p$. Para probar $H_0: \boldsymbol{\mu} = \boldsymbol{\mu}_0$ se calcula
$$
T^2 = n\,(\bar{\mathbf{x}} - \boldsymbol{\mu}_0)^\top \mathbf{S}^{-1} (\bar{\mathbf{x}} - \boldsymbol{\mu}_0).
$$
Bajo $H_0$,
$$
F = \frac{n - p}{p\,(n - 1)}\, T^2 \sim F_{p,\ n - p},
$$
y se rechaza al nivel $\alpha$ si $F$ supera el cuantil $1 - \alpha$ de esa distribución, es decir, si $T^2 > \frac{p\,(n - 1)}{n - p} F_{p,\ n-p}(1 - \alpha)$.
:::

Con $p = 1$, $T^2$ es el cuadrado del estadístico $t$ de una muestra. La **región de confianza** para $\boldsymbol{\mu}$ está formada por los $\boldsymbol{\mu}_0$ que la prueba no rechaza: una elipse centrada en $\bar{\mathbf{x}}$ con la forma de $\mathbf{S}/n$.

:::figura[Con otra muestra de la misma población, el vector de medias $(0.63,\ 0.27)$ queda lejos de $\boldsymbol{\mu}_0 = (0, 0)$: $T^2 = 8.30$, mayor que el valor crítico 6.92, con valor p 0.029. El punto amarillo queda fuera de la elipse y se rechaza $H_0$.]{componente="MultivariateDataViz"}
```yaml
modo: hotelling
n: 30
semilla: 2
```
:::

:::nota[Qué significa cada símbolo]
- $\mathbf{x}_i$: observación $i$, un vector de $p$ variables; $n$: tamaño de la muestra.
- $\bar{\mathbf{x}}$, $\mathbf{S}$: vector de medias y matriz de covarianza muestral; $\mathbf{S}^{-1}$: su inversa.
- $\boldsymbol{\mu}$, $\boldsymbol{\Sigma}$: vector de medias y matriz de covarianza de la población.
- $H_0$: hipótesis nula; $\boldsymbol{\mu}_0$: vector de medias que propone.
- $T^2$: estadístico de Hotelling; $F$: su versión escalada.
- $F_{p,\ n-p}$: distribución F con $p$ y $n - p$ grados de libertad; $F_{p,\ n-p}(1 - \alpha)$: su cuantil $1 - \alpha$.
- $\alpha$: nivel de significancia; $t$: estadístico de la prueba t de una variable.
- $\top$: transpuesta; $\det$: determinante.
:::

## Cómo usar la visualización

Se toman 30 observaciones de dos variables correlacionadas de una población con media $(0.4,\ 0.1)$; los puntos llegan de uno en uno. El punto negro es $\bar{\mathbf{x}}$; la elipse verde es la región de confianza del 95 % para $\boldsymbol{\mu}$, y el rectángulo punteado combina los dos intervalos t de cada variable. El punto amarillo es $\boldsymbol{\mu}_0$ y se puede arrastrar: el encabezado compara $T^2$ con su valor crítico y los valores dan $F$, el valor p y la decisión.

Con la semilla inicial y las 30 observaciones, $\bar{\mathbf{x}} = (0.01,\ -0.22)$ y, para $\boldsymbol{\mu}_0 = (0, 0)$, $T^2 = 5.24$, menor que el valor crítico 6.92: con valor p 0.098, no se rechaza. Arrastra $\boldsymbol{\mu}_0$ dentro del rectángulo pero fuera de la elipse y observa que la prueba conjunta rechaza.

## Ejemplo

En la muestra de la figura de la definición, con $n = 30$ y $p = 2$, el vector de medias es $\bar{\mathbf{x}} = (0.625,\ 0.272)$ y
$$
\mathbf{S} = \begin{pmatrix} 1.627 & 1.024 \\ 1.024 & 1.052 \end{pmatrix}.
$$
Se prueba $H_0: \boldsymbol{\mu} = (0, 0)$ al nivel $\alpha = 0.05$.

1. $\det \mathbf{S} = 1.627 \cdot 1.052 - 1.024^2 = 0.663$, así que $\mathbf{S}^{-1} = \frac{1}{0.663}\begin{pmatrix} 1.052 & -1.024 \\ -1.024 & 1.627 \end{pmatrix}$.
2. Con $\mathbf{d} = \bar{\mathbf{x}} - \boldsymbol{\mu}_0 = (0.625,\ 0.272)$: $\mathbf{d}^\top \mathbf{S}^{-1} \mathbf{d} = \frac{1.052 \cdot 0.391 - 2 \cdot 1.024 \cdot 0.625 \cdot 0.272 + 1.627 \cdot 0.074}{0.663} = \frac{0.183}{0.663} = 0.276$.
3. $T^2 = 30 \cdot 0.276 = 8.3$.
4. $F = \frac{30 - 2}{2 \cdot 29} \cdot 8.3 = 4.01$, que supera el cuantil 0.95 de $F_{2,\ 28}$, 3.34: se rechaza $H_0$, con valor p 0.029.
5. Por separado, la prueba t del primer componente da $t = 0.625/\sqrt{1.627/30} = 2.68$ y la del segundo $t = 0.272/\sqrt{1.052/30} = 1.45$, con valores p 0.012 y 0.157.

:::figura[El ejemplo: el vector de medias $(0.63,\ 0.27)$ y la elipse de confianza que deja fuera al origen, con $T^2 = 8.30$.]{componente="MultivariateDataViz"}
```yaml
modo: hotelling
n: 30
semilla: 2
nombres: [diámetro, longitud]
contexto: Cada punto es un tornillo; las coordenadas son las desviaciones de su diámetro y su longitud respecto a la especificación, en centésimas de milímetro.
```
:::

## Propiedades

- **Caso de una variable:** con $p = 1$, $T^2 = t^2$ y $F_{1,\ n-1} = t^2_{n-1}$.
- **Invarianza:** $T^2$ no cambia si las variables se reescalan o se aplica cualquier transformación lineal invertible a los datos y a $\boldsymbol{\mu}_0$.
- **Región de confianza elíptica:** los $\boldsymbol{\mu}_0$ no rechazados forman un elipsoide con la forma de $\mathbf{S}$, que se encoge como $1/\sqrt{n}$.
- **Potencia:** con más observaciones la elipse se encoge y la prueba detecta diferencias más pequeñas.
- **Dos muestras:** para comparar los vectores de medias de dos grupos se usa $T^2 = \frac{n_1 n_2}{n_1 + n_2} (\bar{\mathbf{x}}_1 - \bar{\mathbf{x}}_2)^\top \mathbf{S}_p^{-1} (\bar{\mathbf{x}}_1 - \bar{\mathbf{x}}_2)$, con la covarianza combinada $\mathbf{S}_p$.

:::figura[La misma población con 100 observaciones: la elipse es más pequeña y $\boldsymbol{\mu}_0 = (0, 0)$ ya queda fuera, con $T^2 = 9.70$ contra un valor crítico de 6.24 y valor p 0.010.]{componente="MultivariateDataViz"}
```yaml
modo: hotelling
n: 100
semilla: 1
```
:::

## Errores comunes

- **Hacer una prueba t por variable.** Se infla la probabilidad de alguna falsa alarma y se ignora la correlación entre las variables.
- **Confundir la elipse con el rectángulo de intervalos.** Un $\boldsymbol{\mu}_0$ puede estar dentro de los dos intervalos t y aun así ser rechazado por la prueba conjunta.
- **Usarla con $n \le p$.** $\mathbf{S}$ no tiene inversa y la prueba no está definida; con $n$ apenas mayor que $p$, su potencia es muy baja.

:::figura[Con la muestra inicial, $\boldsymbol{\mu}_0 = (0.35,\ -0.5)$ queda dentro del rectángulo: las pruebas t por separado dan valores p 0.165 y 0.133. Pero va contra la correlación y queda fuera de la elipse: $T^2 = 26.7$ y valor p 0.0001.]{componente="MultivariateDataViz"}
```yaml
modo: hotelling
n: 30
mu0: [0.35, -0.5]
semilla: 1
```
:::

## Conexiones

La T cuadrada de Hotelling es $n$ veces el cuadrado de la [[distancia-de-mahalanobis]] entre $\bar{\mathbf{x}}$ y $\boldsymbol{\mu}_0$, y se refiere a la [[distribucion-f-de-snedecor]]. Generaliza el estadístico que sigue la [[distribucion-t-de-student]], y su región de aceptación es una de las [[elipses-de-confianza]].

## Formulario

:::formula[Estadístico de una muestra]
$$
T^2 = n\,(\bar{\mathbf{x}} - \boldsymbol{\mu}_0)^\top \mathbf{S}^{-1} (\bar{\mathbf{x}} - \boldsymbol{\mu}_0)
$$

- $n$: tamaño de muestra; $\bar{\mathbf{x}}$: vector de medias; $\boldsymbol{\mu}_0$: media propuesta; $\mathbf{S}^{-1}$: inversa de la covarianza muestral.
:::

:::formula[Conversión a F]
$$
F = \frac{n - p}{p\,(n - 1)}\, T^2 \sim F_{p,\ n - p} \ \text{ bajo } H_0
$$

- $p$: número de variables; $F_{p,\ n-p}$: distribución F con $p$ y $n - p$ grados de libertad.
- Requiere observaciones independientes y normales, y $n > p$.
:::

:::formula[Valor crítico]
$$
T^2_{\text{crít}} = \frac{p\,(n - 1)}{n - p}\, F_{p,\ n-p}(1 - \alpha)
$$

- $\alpha$: nivel de significancia; $F_{p,\ n-p}(1 - \alpha)$: cuantil $1 - \alpha$ de la distribución F.
:::

:::formula[Región de confianza]
$$
\Big\{ \boldsymbol{\mu} : n\,(\bar{\mathbf{x}} - \boldsymbol{\mu})^\top \mathbf{S}^{-1} (\bar{\mathbf{x}} - \boldsymbol{\mu}) \le T^2_{\text{crít}} \Big\}
$$

- Elipsoide de los vectores de medias compatibles con los datos al nivel $1 - \alpha$.
:::

:::formula[Dos muestras]
$$
T^2 = \frac{n_1 n_2}{n_1 + n_2}\, (\bar{\mathbf{x}}_1 - \bar{\mathbf{x}}_2)^\top \mathbf{S}_p^{-1} (\bar{\mathbf{x}}_1 - \bar{\mathbf{x}}_2), \qquad \frac{n_1 + n_2 - p - 1}{p\,(n_1 + n_2 - 2)}\, T^2 \sim F_{p,\ n_1 + n_2 - p - 1}
$$

- $n_1$, $n_2$: tamaños de los grupos; $\bar{\mathbf{x}}_1$, $\bar{\mathbf{x}}_2$: sus vectores de medias.
- $\mathbf{S}_p = \frac{(n_1 - 1)\mathbf{S}_1 + (n_2 - 1)\mathbf{S}_2}{n_1 + n_2 - 2}$: covarianza combinada, que supone covarianzas iguales en los dos grupos.
:::

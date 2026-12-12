---
id: biplot
titulo: Biplot
titulo_en: Biplot
alias:
  - biplot de componentes principales
  - biplot de Gabriel
modulo: 9
submodulo: '9.1'
orden: 7
nivel: intermedio
prerrequisitos:
  - cargas-y-puntuaciones-de-componentes
relaciones:
  - tipo: relacionado
    id: aproximacion-de-bajo-rango
  - tipo: relacionado
    id: matriz-de-correlacion
etiquetas:
  - visualización
  - componentes principales
  - correlación
  - análisis multivariado
resumen: >
  Gráfico que dibuja en el plano de las dos primeras componentes a la vez las observaciones, como
  puntos, y las variables, como flechas, de modo que los ángulos entre flechas aproximan correlaciones.
formula: '\hat{r}_{jl} = \boldsymbol{\ell}_j^\top \boldsymbol{\ell}_l = \|\boldsymbol{\ell}_j\|\,\|\boldsymbol{\ell}_l\| \cos\theta_{jl}'
visualizacion:
  componente: MultivariateDataViz
  parametros:
    modo: biplot
    n: 150
    semilla: 5
    cargasModelo: [[0.85, 0], [0.8, 0.1], [0.1, 0.8], [0, 0.85], [0.5, 0.5]]
    nombres: [ingreso, escolaridad, lluvia, humedad, consumo de agua]
    pares: [[0, 1], [0, 3], [0, 4]]
    contexto: Cinco indicadores de 150 municipios, estandarizados. Cada punto es un municipio.
referencias:
  - clave: hastie-esl
  - clave: james-isl
publicado: true
---

## Intuición

Un análisis de componentes principales produce dos resultados: dónde cae cada observación en el plano de las componentes y cómo se relaciona cada variable con ellas. El **biplot** los pone en una sola imagen. Las observaciones son puntos; las variables son flechas que salen del origen.

Las flechas se leen como una brújula. Dos variables cuyas flechas apuntan casi en la misma dirección están muy correlacionadas; dos flechas en ángulo recto indican correlación cercana a cero, y en direcciones opuestas, correlación negativa. El largo de la flecha dice qué tan bien representa el plano a esa variable: una flecha corta pertenece a una variable que vive sobre todo en otras componentes, y su dirección dice poco.

Los puntos se leen contra las flechas: un municipio que cae lejos en la dirección de la flecha del ingreso tiene ingreso alto, y uno que cae del lado opuesto lo tiene bajo. Así, en un solo dibujo se ven los grupos de variables, los grupos de observaciones y qué variables explican esos grupos.

## Definición

:::definicion[Biplot de correlación]
Sean $\lambda_1 \ge \lambda_2$ las dos mayores varianzas del análisis de componentes principales de variables estandarizadas, $z_{ik}$ las puntuaciones y $\ell_{jk}$ las cargas. El **biplot de correlación** dibuja en un mismo plano:

- cada observación $i$ como el punto $\left(z_{i1}/\sqrt{\lambda_1},\ z_{i2}/\sqrt{\lambda_2}\right)$, con varianza 1 en cada eje;
- cada variable $j$ como la flecha del origen a $\boldsymbol{\ell}_j = (\ell_{j1},\ \ell_{j2})$, multiplicada por un factor fijo para que se vea a la escala de los puntos.
:::

Con estas escalas, el producto punto de dos flechas es la correlación que reproduce la aproximación de dos componentes,
$$
\hat{r}_{jl} = \boldsymbol{\ell}_j^\top \boldsymbol{\ell}_l = \|\boldsymbol{\ell}_j\|\, \|\boldsymbol{\ell}_l\| \cos \theta_{jl},
$$
y el largo $\|\boldsymbol{\ell}_j\| \le 1$ es la raíz de la fracción de la varianza de la variable $j$ que explica el plano.

:::nota[Qué significa cada símbolo]
- $\lambda_1$, $\lambda_2$: varianzas de las dos primeras componentes.
- $z_{i1}$, $z_{i2}$: puntuaciones de la observación $i$; divididas entre $\sqrt{\lambda_k}$ quedan con varianza 1.
- $\ell_{jk}$: carga de la variable $j$ en la componente $k$, su correlación con esa componente; $\boldsymbol{\ell}_j$: flecha de la variable $j$.
- $\hat{r}_{jl}$: correlación entre las variables $j$ y $l$ que reproduce el plano; $r_{jl}$: correlación observada.
- $\|\cdot\|$: largo de un vector; $\theta_{jl}$: ángulo entre las flechas de $j$ y $l$; $\cos$: coseno.
- $\top$: transpuesta, de modo que $\boldsymbol{\ell}_j^\top \boldsymbol{\ell}_l$ es el producto punto.
:::

## Cómo usar la visualización

Primero aparecen los 150 municipios como puntos; después crecen las flechas de las cinco variables. El círculo discontinuo marca el largo 1: una flecha que lo alcanza es una variable que el plano representa por completo. Los pares resaltados en color se comparan en los valores: ángulo entre sus flechas, correlación que reproduce el plano y correlación real. Al terminar, el encabezado calcula $\hat{r}$ para ingreso y escolaridad.

Con la semilla inicial el plano explica 80.7 % de la varianza. Las flechas de ingreso y escolaridad forman 8° y las de lluvia y humedad apuntan a otro lado; observa que la flecha del consumo de agua queda entre los dos grupos, a 41° del ingreso, porque depende de ambos. Todas las flechas apuntan hacia la derecha: observa que los puntos de ese lado son municipios con valores altos en casi todos los indicadores, sobre todo en consumo de agua.

## Ejemplo

Las cargas en las dos primeras componentes son $\boldsymbol{\ell}_{\text{ingreso}} = (0.721,\ -0.565)$, $\boldsymbol{\ell}_{\text{escolaridad}} = (0.787,\ -0.450)$ y $\boldsymbol{\ell}_{\text{humedad}} = (0.446,\ 0.797)$.

1. Ingreso y escolaridad: $\hat{r} = 0.721 \cdot 0.787 + (-0.565) \cdot (-0.450) = 0.567 + 0.254 = 0.82$. La correlación observada es 0.73.
2. Largos: $\|\boldsymbol{\ell}_{\text{ingreso}}\| = \sqrt{0.721^2 + 0.565^2} = 0.916$ y $\|\boldsymbol{\ell}_{\text{escolaridad}}\| = 0.906$; el plano explica $0.916^2 = 84\,\%$ de la varianza del ingreso.
3. Ángulo: $\cos\theta = 0.82 / (0.916 \cdot 0.906) = 0.99$, así que $\theta \approx 8^\circ$.
4. Ingreso y humedad: $\hat{r} = 0.721 \cdot 0.446 + (-0.565) \cdot 0.797 = -0.13$, con ángulo de 99°. La correlación observada es $-0.09$: casi independientes.

:::figura[El ejemplo: las flechas de ingreso y escolaridad casi se enciman y la de humedad forma con la del ingreso un ángulo un poco mayor que recto.]{componente="MultivariateDataViz"}
```yaml
modo: biplot
n: 150
semilla: 5
cargasModelo: [[0.85, 0], [0.8, 0.1], [0.1, 0.8], [0, 0.85], [0.5, 0.5]]
nombres: [ingreso, escolaridad, lluvia, humedad, consumo de agua]
pares: [[0, 1], [0, 3]]
```
:::

## Propiedades

- **Aproximación de rango dos:** los productos punto de las flechas forman $\mathbf{L}_2 \mathbf{L}_2^\top$, la mejor aproximación de rango 2 de la matriz de correlación en norma de Frobenius.
- **Sobreestimación típica:** como el plano reúne la parte más correlacionada de los datos, $\hat{r}$ suele exagerar las correlaciones fuertes: 0.82 contra 0.73 en el ejemplo.
- **Calidad por variable:** $\|\boldsymbol{\ell}_j\|^2$ es la comunalidad de la variable en dos componentes; los ángulos solo son confiables entre flechas largas.
- **Proyección de puntos:** la proyección de un punto sobre la dirección de una flecha aproxima el valor estandarizado de esa variable en esa observación.
- **Otras escalas:** el biplot de forma escala distinto puntos y flechas para que las distancias entre puntos aproximen distancias entre observaciones; los ángulos entre flechas pierden la lectura de correlación.

:::figura[Una estructura parecida en datos de clima: temperatura y horas de sol forman 6°, con $\hat{r} = 0.80$ y $r = 0.70$.]{componente="MultivariateDataViz"}
```yaml
modo: biplot
n: 150
semilla: 6
cargasModelo: [[0.85, 0], [0.8, 0.1], [0.1, 0.8], [0, 0.85], [0.15, 0.1]]
nombres: [temperatura, horas de sol, lluvia, humedad, viento]
pares: [[0, 1]]
contexto: Cinco variables de 150 estaciones meteorológicas, estandarizadas.
```
:::

## Errores comunes

- **Leer correlación en el ángulo de una flecha corta.** En la figura de abajo, la flecha del viento mide 0.46: el plano explica solo 21 % de su varianza. Forma 10° con la temperatura, lo que sugeriría correlación alta, pero $\hat{r} = 0.41$ y la correlación real es 0.24.
- **Medir distancias entre puntos y flechas.** Un punto cerca de la punta de una flecha no significa nada en sí; lo que cuenta es su proyección sobre la dirección de la flecha.
- **Ignorar la varianza que no está en el plano.** Si las dos componentes explican poco, todo el biplot es una aproximación pobre.
- **Mezclar escalas.** El factor que agranda las flechas es arbitrario; solo importan sus direcciones y largos relativos.

:::figura[Una flecha corta engaña: el viento queda a 10° de la temperatura, pero su flecha mide 0.46 y su correlación real con la temperatura es solo 0.24.]{componente="MultivariateDataViz"}
```yaml
modo: biplot
n: 150
semilla: 6
cargasModelo: [[0.85, 0], [0.8, 0.1], [0.1, 0.8], [0, 0.85], [0.15, 0.1]]
nombres: [temperatura, horas de sol, lluvia, humedad, viento]
pares: [[0, 4], [2, 4]]
```
:::

## Conexiones

El biplot dibuja juntas las [[cargas-y-puntuaciones-de-componentes]] del [[analisis-de-componentes-principales]]. Sus flechas son una [[aproximacion-de-bajo-rango]] de la [[matriz-de-correlacion]], y las coordenadas de puntos y flechas salen directamente de la [[pca-mediante-svd]]. Cuánta información deja fuera lo dice la [[varianza-explicada-y-grafico-de-sedimentacion]].

## Formulario

:::formula[Coordenadas de los puntos]
$$
\left( \frac{z_{i1}}{\sqrt{\lambda_1}},\ \frac{z_{i2}}{\sqrt{\lambda_2}} \right)
$$

- $z_{ik}$: puntuación de la observación $i$ en la componente $k$; $\lambda_k$: varianza de esa componente.
:::

:::formula[Flecha de una variable]
$$
\boldsymbol{\ell}_j = (\ell_{j1},\ \ell_{j2}), \qquad \ell_{jk} = v_{jk}\sqrt{\lambda_k}
$$

- $\ell_{jk}$: carga, correlación entre la variable $j$ y la componente $k$; $v_{jk}$: coeficiente de la variable $j$.
:::

:::formula[Correlación reproducida]
$$
\hat{r}_{jl} = \boldsymbol{\ell}_j^\top \boldsymbol{\ell}_l = \ell_{j1}\ell_{l1} + \ell_{j2}\ell_{l2} = \|\boldsymbol{\ell}_j\|\, \|\boldsymbol{\ell}_l\| \cos\theta_{jl}
$$

- $\hat{r}_{jl}$: correlación aproximada; $\theta_{jl}$: ángulo entre las flechas; $\|\cdot\|$: largo.
:::

:::formula[Calidad de representación]
$$
\|\boldsymbol{\ell}_j\|^2 = \ell_{j1}^2 + \ell_{j2}^2 \le 1
$$

- Fracción de la varianza de la variable $j$ que explican las dos primeras componentes.
:::

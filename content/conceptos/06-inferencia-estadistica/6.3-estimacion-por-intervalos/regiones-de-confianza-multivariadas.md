---
id: regiones-de-confianza-multivariadas
titulo: Regiones de confianza multivariadas
titulo_en: Multivariate confidence regions
alias:
  - elipse de confianza
  - región de confianza de Hotelling
  - región de confianza conjunta
modulo: 6
submodulo: '6.3'
orden: 12
nivel: avanzado
prerrequisitos:
  - intervalo-de-confianza
  - distancia-de-mahalanobis-en-la-normal-multivariada
etiquetas:
  - inferencia
  - multivariado
  - elipses
  - confianza conjunta
resumen: >
  Cuando se estiman varios parámetros a la vez, una región de confianza conjunta los contiene a todos con el
  nivel indicado. Para la media normal es una elipse; el rectángulo de intervalos separados cubre menos.
formula: 'n\,(\bar{\mathbf{x}} - \boldsymbol{\mu})^\top \boldsymbol{\Sigma}^{-1}(\bar{\mathbf{x}} - \boldsymbol{\mu}) \le \chi^2_{p,\,1-\alpha}'
visualizacion:
  componente: IntervalCoverage
  parametros:
    modo: region
    n: 10
    rho: 0.6
referencias:
  - clave: wasserman
  - clave: casella-berger
    capitulo: '9'
publicado: true
---

## Intuición

Un estudio estima a la vez la estatura media y el peso medio de una población. Dos intervalos al 95 %, uno para cada media, forman un rectángulo; pero la probabilidad de que ambos acierten a la vez es menor que 95 %, porque cada uno puede fallar por su lado. Además, estatura y peso están correlacionados: si la media muestral de estatura salió alta, probablemente la de peso también, y el rectángulo no aprovecha esa información.

Una **región de confianza conjunta** resuelve las dos cosas. Para medias normales es una elipse inclinada según la correlación: contiene los pares de medias compatibles con los datos medidos con la distancia de Mahalanobis, y acierta con el nivel nominal para el par completo.

## Definición

:::definicion[Región de confianza para la media normal multivariada]
Sea $\bar{\mathbf{X}}$ la media de $n$ vectores de $\mathcal{N}_p(\boldsymbol{\mu}, \boldsymbol{\Sigma})$.

- **Con $\boldsymbol{\Sigma}$ conocida:** $\big\{\boldsymbol{\mu} : n(\bar{\mathbf{x}} - \boldsymbol{\mu})^\top \boldsymbol{\Sigma}^{-1}(\bar{\mathbf{x}} - \boldsymbol{\mu}) \le \chi^2_{p,\,1-\alpha}\big\}$.
- **Con $\boldsymbol{\Sigma}$ desconocida (Hotelling):** $\big\{\boldsymbol{\mu} : n(\bar{\mathbf{x}} - \boldsymbol{\mu})^\top \mathbf{S}^{-1}(\bar{\mathbf{x}} - \boldsymbol{\mu}) \le \frac{p(n - 1)}{n - p}F_{p,\,n-p;\,1-\alpha}\big\}$.
:::

Ambas son elipsoides centrados en $\bar{\mathbf{x}}$ con ejes en las direcciones de los vectores propios de la matriz de covarianza. Si solo se quieren intervalos para cada coordenada con confianza conjunta, la corrección de Bonferroni usa el nivel $1 - \alpha/p$ en cada uno.

:::nota[Qué significa cada símbolo]
- $\bar{\mathbf{x}}$: vector de medias muestrales; $\boldsymbol{\mu}$: vector de medias poblacionales; $p$: dimensión; $n$: tamaño.
- $\boldsymbol{\Sigma}$: matriz de covarianza poblacional; $\mathbf{S}$: matriz de covarianza muestral; $^{-1}$: inversa; $^\top$: transpuesta.
- $\chi^2_{p,\,1-\alpha}$: cuantil de la ji cuadrada con $p$ grados de libertad; $F_{p,\,n-p;\,1-\alpha}$: cuantil de la $F$.
:::

## Cómo usar la visualización

Pares normales con varianzas 1 y correlación 0.6; la media verdadera es el origen. Cada muestra de 10 pares da una media (punto) y su región: la elipse conjunta y el rectángulo de dos intervalos al 95 %. Las lecturas comparan las coberturas.

Experimentos sugeridos:

1. Reproducir: la elipse cubre el origen cerca del 95 % de las veces; el rectángulo, menos.
2. Poner la correlación en 0: la cobertura del rectángulo se acerca a $0.95^2 = 0.9025$.
3. Subir la correlación a 0.9: la elipse se vuelve muy alargada y el rectángulo incluye zonas de las esquinas que la elipse excluye.

## Ejemplo

Estatura y peso estandarizados, con varianzas 1 y correlación 0.6 conocidas, $n = 25$ y $\bar{\mathbf{x}} = (0.3,\ 0.2)$. ¿Es compatible $\boldsymbol{\mu} = (0, 0)$?

1. Forma cuadrática: $n\,\frac{x^2 - 2\rho xy + y^2}{1 - \rho^2} = 25 \times \frac{0.09 - 0.072 + 0.04}{0.64} = 2.27$.
2. Cuantil: $\chi^2_{2,\,0.95} = 5.99$; como $2.27 < 5.99$, el origen está dentro de la elipse.
3. Intervalos separados: $0.3 \pm 0.392$ y $0.2 \pm 0.392$; ambos contienen 0.
4. Con Bonferroni, cada intervalo usaría $z_{0.9875} = 2.24$ en lugar de 1.96.

:::figura[Veinticinco pares con correlación 0.6, como en el ejemplo: la elipse es más pequeña e inclinada.]{componente="IntervalCoverage"}
```yaml
modo: region
n: 25
rho: 0.6
```
:::

## Propiedades

- **Cobertura conjunta exacta** bajo normalidad.
- **Forma elíptica:** la orientación sigue la correlación; los ejes son proporcionales a las raíces de los valores propios de $\boldsymbol{\Sigma}$.
- **Dualidad:** contiene los $\boldsymbol{\mu}_0$ que la prueba $T^2$ de Hotelling no rechaza.
- **Proyecciones:** las proyecciones de la elipse dan intervalos simultáneos de Scheffé para todas las combinaciones lineales.

:::figura[Sin correlación: la elipse es un círculo y el rectángulo cubre cerca del 90 %, el producto de dos coberturas de 95 %.]{componente="IntervalCoverage"}
```yaml
modo: region
n: 10
rho: 0
```
:::

## Errores comunes

- **Usar intervalos separados para afirmaciones conjuntas.** La cobertura conjunta es menor que la de cada intervalo.
- **Ignorar la correlación.** Un punto puede estar dentro del rectángulo y lejos de los datos en la dirección que importa.
- **Usar el cuantil normal en cada eje para la elipse.** El cuantil correcto es el de la ji cuadrada con $p$ grados de libertad (o la $F$ de Hotelling).

:::figura[Correlación 0.9: el rectángulo incluye esquinas que la elipse excluye y, aun así, cubre menos que ella (en esta simulación, 94.2 % contra 96.4 %).]{componente="IntervalCoverage"}
```yaml
modo: region
n: 10
rho: 0.9
```
:::

## Conexiones

Generaliza el [[intervalo-de-confianza]] a varias dimensiones con la [[distancia-de-mahalanobis-en-la-normal-multivariada]] y la [[distribucion-normal-multivariada]]. Las [[bandas-de-confianza-simultaneas]] resuelven el mismo problema de confianza conjunta para curvas completas.

## Formulario

:::formula[Elipse con covarianza conocida]
$$
n\,(\bar{\mathbf{x}} - \boldsymbol{\mu})^\top \boldsymbol{\Sigma}^{-1}(\bar{\mathbf{x}} - \boldsymbol{\mu}) \le \chi^2_{p,\,1-\alpha}
$$

- $n$: tamaño de muestra; $\bar{\mathbf{x}}$: vector de medias muestrales; $\boldsymbol{\mu}$: vector de medias verdaderas; $\boldsymbol{\Sigma}$: covarianza conocida; $p$: dimensión; $\chi^2_{p,\,1-\alpha}$: cuantil de la ji cuadrada con $p$ grados de libertad.
:::

:::formula[Región de Hotelling]
$$
n\,(\bar{\mathbf{x}} - \boldsymbol{\mu})^\top \mathbf{S}^{-1}(\bar{\mathbf{x}} - \boldsymbol{\mu}) \le \frac{p(n - 1)}{n - p}F_{p,\,n-p;\,1-\alpha}
$$

- $n$: tamaño de muestra; $\bar{\mathbf{x}}$: vector de medias muestrales; $\boldsymbol{\mu}$: vector de medias verdaderas; $p$: dimensión; $\mathbf{S}$: covarianza muestral; $F_{p,\,n-p;\,1-\alpha}$: cuantil de Snedecor con $p$ y $n - p$ grados de libertad.
:::

:::formula[Bonferroni]
$$
\bar{x}_j \pm z_{1-\alpha/(2p)}\,\frac{\sigma_j}{\sqrt{n}},\quad j = 1, \dots, p
$$

- $\bar{x}_j$: media muestral de la coordenada $j$; $\sigma_j$: su desviación; $n$: tamaño; $p$: número de coordenadas; $z_{1-\alpha/(2p)}$: cuantil normal; $1 - \alpha$: cobertura conjunta mínima garantizada.
:::

:::formula[Caso bivariado con varianzas 1]
$$
(\bar{\mathbf{x}} - \boldsymbol{\mu})^\top \boldsymbol{\Sigma}^{-1}(\bar{\mathbf{x}} - \boldsymbol{\mu}) = \frac{x^2 - 2\rho xy + y^2}{1 - \rho^2}
$$

- $x$, $y$: componentes de $\bar{\mathbf{x}} - \boldsymbol{\mu}$; $\rho$: correlación.
:::

---
id: metodo-generalizado-de-momentos
titulo: Método generalizado de momentos
titulo_en: Generalized method of moments
alias:
  - GMM
  - MGM
  - método de momentos generalizado
modulo: 6
submodulo: '6.2'
orden: 31
nivel: avanzado
prerrequisitos:
  - metodo-de-momentos
  - propiedades-asintoticas-del-estimador-de-maxima-verosimilitud
etiquetas:
  - inferencia
  - momentos
  - econometría
  - sobreidentificación
resumen: >
  Generaliza el método de momentos cuando hay más condiciones de momentos que parámetros: minimiza una forma
  cuadrática ponderada de los momentos muestrales y permite probar si las condiciones son compatibles.
formula: '\hat{\boldsymbol{\theta}} = \arg\min_{\boldsymbol{\theta}}\ \bar{\mathbf{g}}(\boldsymbol{\theta})^\top\,\mathbf{W}\,\bar{\mathbf{g}}(\boldsymbol{\theta}),\qquad \bar{\mathbf{g}}(\boldsymbol{\theta}) = \frac{1}{n}\sum_{i=1}^{n}\mathbf{g}(x_i,\, \boldsymbol{\theta})'
visualizacion:
  componente: EstimatingEquationsLab
  parametros:
    modo: gmm
    lambda: 3
    nMaximo: 1000
    dispersion: 1
referencias:
  - clave: angrist-pischke
  - clave: wasserman
publicado: true
---

## Intuición

Si los conteos de llamadas por minuto siguen una Poisson con media $\lambda$, se cumplen a la vez dos igualdades: la media es $\lambda$ y el segundo momento es $\lambda + \lambda^2$. Cada una por separado da un estimador de momentos, y con una muestra finita los dos no coinciden. Hay más ecuaciones que incógnitas: el sistema está **sobreidentificado** y no se puede satisfacer exactamente.

El **método generalizado de momentos** busca el valor de $\lambda$ que deja a las dos ecuaciones lo más cerca posible de cumplirse, midiendo la distancia con una ponderación. Una ponderación bien elegida da más peso a las condiciones más precisas. Además, el tamaño de la discrepancia que queda en el óptimo sirve de prueba: si las ecuaciones no pueden acercarse a cero a la vez, el modelo que las implica es dudoso.

## Definición

:::definicion[Estimador GMM]
Sean $\mathbf{g}(x, \boldsymbol{\theta})$ un vector de $m$ funciones con $\mathbb{E}_{\boldsymbol{\theta}_0}[\mathbf{g}(X, \boldsymbol{\theta}_0)] = \mathbf{0}$ y $\mathbf{W}$ una matriz $m \times m$ definida positiva. El **estimador GMM** es
$$
\hat{\boldsymbol{\theta}} = \arg\min_{\boldsymbol{\theta}}\ Q(\boldsymbol{\theta}),\qquad Q(\boldsymbol{\theta}) = \bar{\mathbf{g}}(\boldsymbol{\theta})^\top\,\mathbf{W}\,\bar{\mathbf{g}}(\boldsymbol{\theta}),\qquad \bar{\mathbf{g}}(\boldsymbol{\theta}) = \frac{1}{n}\sum_{i=1}^{n}\mathbf{g}(x_i,\, \boldsymbol{\theta}).
$$
:::

Si $m$ es igual al número de parámetros, $Q$ alcanza cero y GMM coincide con el método de momentos. Si $m$ es mayor, la elección de $\mathbf{W}$ importa: la **ponderación óptima** es $\mathbf{W} = \mathbf{S}^{-1}$, con $\mathbf{S}$ la covarianza de $\mathbf{g}(X, \boldsymbol{\theta}_0)$, estimada en dos etapas (primero con $\mathbf{W} = \mathbf{I}$). Con ella, el **estadístico J de Hansen**, $J = n\,Q(\hat{\boldsymbol{\theta}})$, tiene distribución aproximada $\chi^2$ con $m$ menos el número de parámetros grados de libertad cuando el modelo es correcto.

:::nota[Qué significa cada símbolo]
- $\boldsymbol{\theta}$: parámetros; $\boldsymbol{\theta}_0$: valor verdadero; $\hat{\boldsymbol{\theta}}$: estimador GMM.
- $\mathbf{g}(x, \boldsymbol{\theta})$: vector de $m$ condiciones de momentos; $\bar{\mathbf{g}}(\boldsymbol{\theta})$: su promedio muestral.
- $\mathbf{W}$: matriz de ponderación; $\mathbf{I}$: identidad; $\mathbf{S}$: covarianza de las condiciones.
- $Q(\boldsymbol{\theta})$: criterio que se minimiza; $J$: estadístico de sobreidentificación; $\chi^2$: ji cuadrada.
- $x_1, \dots, x_n$: datos; $n$: tamaño.
:::

## Cómo usar la visualización

Conteos de Poisson con media 3 llegan en tandas. A la izquierda, las trayectorias de cuatro estimaciones: momentos con la media, momentos con el segundo momento, GMM con ponderación identidad y GMM con ponderación óptima. A la derecha, el criterio $n\,Q(\lambda)$ con la ponderación óptima, cuyo mínimo es el estadístico $J$, y la línea de 3.84 (cuantil 95 % de una $\chi^2_1$).

Experimentos sugeridos:

1. Reproducir: las cuatro trayectorias convergen a 3 y $J$ queda casi siempre por debajo de 3.84.
2. Subir la razón varianza entre media a 3: los datos dejan de ser Poisson, las dos condiciones se contradicen y $J$ crece con $n$ hasta superar el umbral.
3. Comparar la trayectoria con el segundo momento: es la más ruidosa, porque $x^2$ es muy variable.

## Ejemplo

Diez conteos: 1, 3, 2, 2, 0, 4, 2, 1, 3 y 2, con condiciones $g_1 = x - \lambda$ y $g_2 = x^2 - \lambda - \lambda^2$.

1. Momentos muestrales: $\bar{x} = 2$ y $\overline{x^2} = 52/10 = 5.2$.
2. Con la primera condición: $\hat{\lambda} = 2$. Con la segunda: $\lambda + \lambda^2 = 5.2$, de donde $\hat{\lambda} = (-1 + \sqrt{21.8})/2 = 1.834$.
3. GMM con $\mathbf{W} = \mathbf{I}$: minimizar $(2 - \lambda)^2 + (5.2 - \lambda - \lambda^2)^2$ da $\hat{\lambda} = 1.842$.
4. Segunda etapa con la ponderación óptima estimada: $\hat{\lambda} = 1.793$. Como las dos condiciones están correlacionadas, la ponderación óptima puede llevar la estimación fuera del intervalo entre las dos estimaciones separadas.
5. $J = 10 \times Q(1.793) = 2.23 < 3.84$: no hay evidencia contra el modelo de Poisson.

:::figura[Muestras pequeñas de conteos de Poisson con media 2, como en el ejemplo: las estimaciones discrepan al principio y luego convergen.]{componente="EstimatingEquationsLab"}
```yaml
modo: gmm
lambda: 2
nMaximo: 200
```
:::

## Propiedades

- **Consistencia y normalidad asintótica** bajo condiciones de identificación y regularidad.
- **Eficiencia** entre los estimadores que usan las mismas condiciones cuando $\mathbf{W} = \mathbf{S}^{-1}$.
- **Contiene a otros métodos:** momentos ($m$ igual al número de parámetros), mínimos cuadrados ($\mathbf{g} = \mathbf{x}(y - \mathbf{x}^\top\boldsymbol{\beta})$, con $y$ la respuesta, $\mathbf{x}$ las variables explicativas y $\boldsymbol{\beta}$ los coeficientes), máxima verosimilitud ($\mathbf{g}$ igual a la score) y variables instrumentales.
- **No requiere especificar la distribución completa**, solo las condiciones de momentos.

:::figura[Media 6 con 2000 conteos: con muchos datos las cuatro estimaciones prácticamente coinciden; J queda bajo 3.84 casi siempre y lo supera en algún tamaño ocasional, como se espera al nivel 5 %.]{componente="EstimatingEquationsLab"}
```yaml
modo: gmm
lambda: 6
nMaximo: 2000
```
:::

## Errores comunes

- **Interpretar un J pequeño como prueba de que el modelo es correcto.** Solo indica que las condiciones usadas no se contradicen; otras podrían fallar.
- **Usar la ponderación óptima con muestras pequeñas sin cuidado.** Estimar $\mathbf{S}$ con pocos datos introduce sesgo.
- **Olvidar que con ponderación identidad las unidades importan.** Condiciones en escalas distintas pesan de forma desigual.

:::figura[Conteos sobredispersos, con varianza 3 veces la media: las dos condiciones de Poisson no pueden cumplirse a la vez y J supera el umbral.]{componente="EstimatingEquationsLab"}
```yaml
modo: gmm
lambda: 3
nMaximo: 1000
dispersion: 3
```
:::

## Conexiones

GMM generaliza el [[metodo-de-momentos]] e incluye a los [[estimadores-de-minimos-cuadrados]] y a la [[maxima-verosimilitud]] como casos particulares. Su teoría asintótica es paralela a las [[propiedades-asintoticas-del-estimador-de-maxima-verosimilitud]]. Comparte la idea de ecuaciones de estimación con los [[m-estimadores]]. En el ejemplo se usa la [[distribucion-de-poisson]].

## Formulario

:::formula[Criterio GMM]
$$
Q(\boldsymbol{\theta}) = \bar{\mathbf{g}}(\boldsymbol{\theta})^\top\,\mathbf{W}\,\bar{\mathbf{g}}(\boldsymbol{\theta})
$$

- $\boldsymbol{\theta}$: vector de parámetros; $\bar{\mathbf{g}}(\boldsymbol{\theta}) = \frac{1}{n}\sum_i \mathbf{g}(x_i, \boldsymbol{\theta})$: promedio de las condiciones de momentos; $\mathbf{g}$: vector de $m$ condiciones; $x_i$: datos; $\mathbf{W}$: matriz de ponderación $m \times m$ definida positiva.
:::

:::formula[Estimador GMM]
$$
\hat{\boldsymbol{\theta}} = \arg\min_{\boldsymbol{\theta}} Q(\boldsymbol{\theta})
$$

- $\hat{\boldsymbol{\theta}}$: estimador; $Q$: criterio GMM; $\boldsymbol{\theta}$: parámetros.
:::

:::formula[Ponderación óptima]
$$
\mathbf{W} = \mathbf{S}^{-1},\qquad \mathbf{S} = \operatorname{Var}\big(\mathbf{g}(X, \boldsymbol{\theta}_0)\big)
$$

- $\mathbf{W}$: ponderación; $\mathbf{S}$: covarianza de las condiciones en el valor verdadero $\boldsymbol{\theta}_0$; $\mathbf{g}$: condiciones de momentos; $X$: observación aleatoria.
:::

:::formula[Estadístico J]
$$
J = n\,Q(\hat{\boldsymbol{\theta}}) \approx \chi^2_{m - q}
$$

- $n$: tamaño; $Q$: criterio GMM; $\hat{\boldsymbol{\theta}}$: estimador con ponderación óptima; $\chi^2_{m-q}$: ji cuadrada con $m - q$ grados de libertad; $m$: número de condiciones; $q$: número de parámetros.
:::

:::formula[Condiciones de Poisson]
$$
\mathbb{E}[X - \lambda] = 0,\qquad \mathbb{E}[X^2 - \lambda - \lambda^2] = 0
$$

- $\lambda$: media de la Poisson; $X$: conteo.
:::

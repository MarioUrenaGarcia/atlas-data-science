---
id: minimos-cuadrados-ponderados
titulo: Mínimos cuadrados ponderados
titulo_en: Weighted least squares
alias:
  - MCP
  - WLS
  - regresión ponderada
modulo: 8
submodulo: '8.2'
orden: 29
nivel: intermedio
prerrequisitos:
  - heterocedasticidad
  - ecuaciones-normales
relaciones:
  - tipo: contrasta
    id: errores-estandar-robustos-a-heterocedasticidad
  - tipo: relacionado
    id: eficiencia-relativa
etiquetas:
  - heterocedasticidad
  - estimación
  - eficiencia
  - pesos
resumen: >
  Minimiza la suma de residuos al cuadrado multiplicados por pesos inversos a la varianza de cada
  observación; con heterocedasticidad de forma conocida da el estimador lineal insesgado de menor varianza.
formula: '\hat{\boldsymbol\beta}_{\text{MCP}} = (\mathbf{X}^\top\mathbf{W}\mathbf{X})^{-1}\mathbf{X}^\top\mathbf{W}\mathbf{y}'
visualizacion:
  componente: RegressionPlayground
  parametros:
    modo: ponderados
    valores:
      gamma: 1.5
      n: 30
      ruido: 1.5
referencias:
  - clave: james-isl
  - clave: hastie-esl
  - clave: wasserman
publicado: true
---

## Intuición

Una secretaría de educación relaciona el puntaje promedio de cada escuela con las horas de tutoría que ofrece. Una escuela con 400 alumnos tiene un promedio mucho más estable que una con 15: la varianza de un promedio es la varianza individual dividida entre el número de alumnos. Si todas las escuelas pesan igual en el ajuste, las escuelas chicas, cuyos promedios saltan mucho por azar, mueven la recta tanto como las grandes.

**Mínimos cuadrados ponderados** asigna a cada observación un peso inverso a su varianza: las mediciones precisas cuentan más y las ruidosas menos. Es lo mismo que haría un juez que promedia las opiniones de varios peritos dando más crédito a los que han demostrado ser más exactos. Con los pesos correctos, el estimador sigue siendo insesgado y su varianza es la menor posible entre los estimadores lineales insesgados; con mínimos cuadrados ordinarios también es insesgado, pero desperdicia información.

## Definición

Considere el modelo $\mathbf{y} = \mathbf{X}\boldsymbol\beta + \boldsymbol\varepsilon$ con errores independientes, de media cero y $\operatorname{Var}(\varepsilon_i) = \sigma^2/w_i$. Aquí $\mathbf{y}$ es el vector de $n$ respuestas, $\mathbf{X}$ la matriz de diseño de $n \times p$, $\boldsymbol\beta$ los coeficientes, $\sigma^2$ una constante y $w_i > 0$ un peso conocido. El estimador de **mínimos cuadrados ponderados** minimiza

$$\sum_{i=1}^{n} w_i\,(y_i - \mathbf{x}_i^\top\boldsymbol\beta)^2,$$

donde $\mathbf{x}_i$ es la fila $i$ de $\mathbf{X}$. Con $\mathbf{W} = \operatorname{diag}(w_1, \dots, w_n)$, las ecuaciones normales ponderadas $\mathbf{X}^\top\mathbf{W}\mathbf{X}\boldsymbol\beta = \mathbf{X}^\top\mathbf{W}\mathbf{y}$ dan

$$\hat{\boldsymbol\beta}_{\text{MCP}} = (\mathbf{X}^\top\mathbf{W}\mathbf{X})^{-1}\mathbf{X}^\top\mathbf{W}\mathbf{y}, \qquad \operatorname{Var}(\hat{\boldsymbol\beta}_{\text{MCP}}) = \sigma^2(\mathbf{X}^\top\mathbf{W}\mathbf{X})^{-1}.$$

Equivale a aplicar mínimos cuadrados ordinarios a los datos transformados $\sqrt{w_i}\,y_i$ y $\sqrt{w_i}\,\mathbf{x}_i$, cuyos errores tienen varianza constante.

## Cómo usar la visualización

El panel izquierdo muestra la última muestra simulada: la dispersión crece con $x$ como $x^\gamma$ y cada punto se dibuja más grande y opaco cuanto mayor es su peso. Las rectas de mínimos cuadrados ordinarios y ponderados se comparan con la verdadera. El panel derecho acumula, muestra tras muestra, la pendiente estimada por cada método, con una franja de dos desviaciones exactas.

Pon $\gamma = 0$ y observa que las dos nubes coinciden. Sube $\gamma$ a 2 y observa que la nube ponderada se angosta mientras la ordinaria se ensancha, ambas centradas en la pendiente verdadera. Lee la eficiencia relativa en el panel de valores.

## Ejemplo

Tres escuelas con horas de tutoría $x = 1, 2, 3$, puntajes promedio $y = 60, 70, 68$ y $25, 100, 25$ alumnos. Como la varianza de un promedio es $\sigma^2/m$, con $m$ el número de alumnos, los pesos son $w = 25, 100, 25$.

1. Suma de pesos: $W = 150$. Medias ponderadas: $\bar x_w = (25 + 200 + 75)/150 = 2$ y $\bar y_w = (1500 + 7000 + 1700)/150 = 68$.
2. $S_{xy,w} = 25(-1)(-8) + 100(0)(2) + 25(1)(0) = 200$.
3. $S_{xx,w} = 25(1) + 100(0) + 25(1) = 50$.
4. Pendiente ponderada: $200/50 = 4$ puntos por hora; intercepto $68 - 4 \times 2 = 60$.
5. Sin pesos, la pendiente sería $(-1)(-6) + 0 + (1)(2) = 8$ entre $S_{xx} = 2$, es decir 4 también, pero el intercepto sería $66 - 8 = 58$: la escuela grande atrae la recta ponderada hacia su promedio de 70.

:::figura[Dispersión proporcional a x: con γ = 1 y n = 30, la desviación exacta de la pendiente es 0.134 con mínimos cuadrados ordinarios y 0.088 con ponderados.]{componente="RegressionPlayground"}
```yaml
modo: ponderados
valores:
  gamma: 1
  n: 30
  ruido: 1.5
```
:::

## Propiedades

- **Óptimo con pesos correctos:** si $w_i \propto 1/\operatorname{Var}(\varepsilon_i)$, el teorema de Gauss-Markov aplicado a los datos transformados hace a $\hat{\boldsymbol\beta}_{\text{MCP}}$ el estimador lineal insesgado de menor varianza.
- **Insesgado con cualquier peso:** pesos incorrectos no introducen sesgo si $\mathbb{E}[\boldsymbol\varepsilon \mid \mathbf{X}] = \mathbf{0}$, solo pierden eficiencia y vuelven inválidos los errores estándar de la fórmula.
- **Pesos estimados:** cuando la varianza se modela a partir de los residuos de un primer ajuste, se obtienen mínimos cuadrados ponderados factibles, válidos en muestras grandes.
- **Caso particular de los generalizados:** es mínimos cuadrados generalizados con matriz de covarianza diagonal.

:::figura[Sin heterocedasticidad no hay ganancia: con γ = 0 los pesos son iguales, las dos nubes coinciden y la eficiencia relativa es 1.00.]{componente="RegressionPlayground"}
```yaml
modo: ponderados
valores:
  gamma: 0
  n: 30
  ruido: 1.5
```
:::

## Errores comunes

- **Ponderar por la varianza en lugar de por su inverso.** Daría más peso a las observaciones más ruidosas y empeoraría la estimación.
- **Leer el $R^2$ ponderado como el ordinario.** Se calcula con sumas ponderadas y no es comparable con el de un ajuste sin pesos.
- **Confundir pesos de precisión con pesos de muestreo.** Los pesos de una encuesta corrigen la representatividad y requieren otros errores estándar.
- **Creer que los errores robustos y los pesos son lo mismo.** Los errores robustos corrigen la inferencia de mínimos cuadrados ordinarios sin cambiar las estimaciones; los pesos cambian las estimaciones y ganan precisión.

:::figura[Heterocedasticidad fuerte: con γ = 2 y n = 60, la eficiencia relativa sube a 9.64; mínimos cuadrados ordinarios necesitaría unas 9.64 veces más datos para igualar la precisión.]{componente="RegressionPlayground"}
```yaml
modo: ponderados
valores:
  gamma: 2
  n: 60
  ruido: 1.5
```
:::

## Conexiones

Los mínimos cuadrados ponderados responden a la [[heterocedasticidad]] modificando las [[ecuaciones-normales]] y recuperan la optimalidad del [[teorema-de-gauss-markov]]; la ganancia se mide con la [[eficiencia-relativa]]. La alternativa que conserva las estimaciones ordinarias son los [[errores-estandar-robustos-a-heterocedasticidad]], y la generalización a errores correlacionados son los [[minimos-cuadrados-generalizados]].

## Formulario

:::formula[Criterio ponderado]
$$
\sum_{i=1}^{n} w_i\,(y_i - \mathbf{x}_i^\top\boldsymbol\beta)^2
$$

- $w_i$: peso de la observación $i$, inverso a su varianza.
- $y_i$: respuesta de la observación $i$.
- $\mathbf{x}_i$: vector de predictores de la observación $i$.
- $\boldsymbol\beta$: vector de coeficientes.
:::

:::formula[Estimador de mínimos cuadrados ponderados]
$$
\hat{\boldsymbol\beta}_{\text{MCP}} = (\mathbf{X}^\top\mathbf{W}\mathbf{X})^{-1}\mathbf{X}^\top\mathbf{W}\mathbf{y}
$$

- $\mathbf{X}$: matriz de diseño de $n \times p$.
- $\mathbf{W}$: matriz diagonal de pesos.
- $\mathbf{y}$: vector de respuestas.
:::

:::formula[Varianza del estimador]
$$
\operatorname{Var}(\hat{\boldsymbol\beta}_{\text{MCP}}) = \sigma^2(\mathbf{X}^\top\mathbf{W}\mathbf{X})^{-1}
$$

- $\sigma^2$: constante tal que $\operatorname{Var}(\varepsilon_i) = \sigma^2/w_i$.
:::

:::formula[Pendiente ponderada en regresión simple]
$$
\hat\beta_1 = \frac{\sum_i w_i (x_i - \bar x_w)(y_i - \bar y_w)}{\sum_i w_i (x_i - \bar x_w)^2}
$$

- $\bar x_w, \bar y_w$: medias ponderadas del predictor y de la respuesta.
- $x_i, y_i$: valores de la observación $i$.
:::

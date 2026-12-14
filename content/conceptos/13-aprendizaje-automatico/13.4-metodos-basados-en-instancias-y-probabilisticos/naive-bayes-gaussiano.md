---
id: naive-bayes-gaussiano
titulo: Naive Bayes gaussiano
titulo_en: Gaussian naive Bayes
alias:
  - Bayes ingenuo gaussiano
  - clasificador bayesiano ingenuo con variables continuas
modulo: 13
submodulo: '13.4'
orden: 7
nivel: basico
prerrequisitos:
  - clasificador-de-bayes-optimo
  - independencia-condicional
etiquetas:
  - clasificación
  - modelos generativos
  - independencia condicional
  - Bayes ingenuo
resumen: >
  Clasificador generativo que supone que, dentro de cada clase, las variables continuas son independientes y
  normales. Estima una media y una varianza por variable y clase, y aplica el teorema de Bayes.
formula: 'P(Y = k \mid \mathbf{x}) \propto \pi_k \prod_{j=1}^{d} \frac{1}{\sigma_{jk}\sqrt{2\pi}} \exp\!\Big(-\frac{(x_j - \mu_{jk})^2}{2\sigma_{jk}^2}\Big)'
visualizacion:
  componente: InstanceLab
  parametros:
    modo: gaussiano
    escenario: distintas
    covarianza: diagonal
    puntos: 120
referencias:
  - clave: bishop
  - clave: murphy
  - clave: hastie-esl
publicado: true
---

## Intuición

Un médico estima si un paciente tiene gripe a partir de su temperatura y su pulso. Para usar el teorema de Bayes necesitaría la distribución conjunta de las dos mediciones en cada grupo, lo que exige muchos datos. Bayes ingenuo simplifica: supone que, sabiendo si el paciente tiene gripe o no, la temperatura y el pulso son independientes. Así basta estimar, para cada grupo, la distribución de cada medición por separado.

Con variables continuas se supone que cada una es normal dentro de cada clase: una media y una varianza por variable y por clase. La probabilidad de una clase es proporcional a su frecuencia por el producto de las densidades normales de cada variable. Geométricamente, cada clase queda descrita por una elipse alineada con los ejes.

El supuesto casi nunca es cierto, y aun así el clasificador funciona bien en muchos problemas, porque para decidir la clase basta con que la clase correcta tenga el puntaje más alto, aunque las probabilidades estén mal calibradas.

## Definición

:::definicion[Naive Bayes gaussiano]
Para cada clase $k$ y variable $j$ se estiman $\hat\mu_{jk}$ y $\hat\sigma_{jk}^2$, la media y la varianza de $x_j$ en la clase $k$, y $\hat\pi_k$, la proporción de la clase. El clasificador es
$$
\hat{y}(\mathbf{x}) = \arg\max_k \Big(\log \hat\pi_k + \sum_{j=1}^{d} \log \mathcal{N}(x_j; \hat\mu_{jk}, \hat\sigma_{jk}^2)\Big).
$$
:::

Es equivalente a un modelo generativo con una normal multivariada por clase con covarianza diagonal. Las fronteras son cuadráticas en general y lineales si las varianzas no dependen de la clase.

:::nota[Qué significa cada símbolo]
- $\mathbf{x} = (x_1, \dots, x_d)$: variables continuas del caso; $d$: número de variables.
- $k$: clase; $\hat\pi_k$: su proporción en los datos.
- $\hat\mu_{jk}$, $\hat\sigma_{jk}^2$: media y varianza estimadas de la variable $j$ en la clase $k$.
- $\mathcal{N}(x; \mu, \sigma^2)$: densidad normal.
- $\hat{y}$: clase predicha.
:::

## Cómo usar la visualización

La animación estima las medias de cada clase, después las elipses de dos desviaciones, que con covarianza diagonal quedan alineadas con los ejes, y finalmente las regiones de decisión. El panel compara el error de entrenamiento, el error en datos nuevos y el error de Bayes.

Se controlan el escenario, el modelo y el número de puntos.

Experimentos sugeridos:

- Con covarianzas distintas, observa que las elipses son paralelas a los ejes y la frontera es curva.
- Cambia al escenario de variables correlacionadas y observa que las elipses no siguen la forma inclinada de los datos.
- Compara el error en datos nuevos con el de QDA, que usa covarianzas completas.

## Ejemplo

Gripe o no gripe con temperatura y pulso. En los pacientes con gripe: temperatura $\mathcal{N}(38.5, 0.5^2)$ y pulso $\mathcal{N}(95, 8^2)$; sin gripe: $\mathcal{N}(36.8, 0.4^2)$ y $\mathcal{N}(75, 8^2)$; a priori, 30 % con gripe.

1. Paciente con 37.6 grados y 88 latidos.
2. Con gripe: $\varphi$ de la temperatura $0.158$, del pulso $0.0340$; puntaje $0.3 \cdot 0.158 \cdot 0.0340 = 0.00161$.
3. Sin gripe: $0.135$ y $0.0133$; puntaje $0.7 \cdot 0.135 \cdot 0.0133 = 0.00126$.
4. Probabilidad de gripe: $0.00161/(0.00161 + 0.00126) = 0.56$.
5. La temperatura es ambigua, pero el pulso alto inclina la balanza hacia la gripe.

:::figura[El ejemplo de dos clases con varianzas distintas: el modelo describe cada clase con una elipse alineada con los ejes y obtiene una frontera curva.]{componente="InstanceLab"}
```yaml
modo: gaussiano
escenario: distintas
covarianza: diagonal
puntos: 120
```
:::

## Propiedades

- **Pocos parámetros.** $2d$ por clase, contra $d + d(d+1)/2$ de una normal completa.
- **Entrenamiento inmediato.** Basta calcular medias y varianzas; no hay optimización iterativa.
- **Frontera cuadrática alineada.** Sin términos cruzados $x_i x_j$ en el puntaje.
- **Buena clasificación con probabilidades mal calibradas.** Al multiplicar factores no independientes, las probabilidades tienden a 0 o 1.

:::figura[Propiedad de frontera casi lineal: con covarianzas iguales y esféricas, el supuesto de independencia se cumple y el modelo coincide con la regla de Bayes.]{componente="InstanceLab"}
```yaml
modo: gaussiano
escenario: iguales
covarianza: diagonal
puntos: 120
```
:::

## Errores comunes

- **Creer que necesita variables independientes para funcionar.** Necesita independencia dentro de cada clase para que sus probabilidades sean correctas, pero clasifica bien en muchos casos aunque no se cumpla.
- **Confiar en sus probabilidades.** Suelen ser demasiado extremas; si importan, hay que calibrarlas.
- **Aplicarlo a variables muy correlacionadas.** Cuenta la misma información varias veces y exagera la evidencia.

:::figura[Error común: variables correlacionadas. Las elipses alineadas con los ejes no capturan la inclinación de los datos y el error queda por arriba del de Bayes.]{componente="InstanceLab"}
```yaml
modo: gaussiano
escenario: correlacionadas
covarianza: diagonal
puntos: 120
```
:::

## Conexiones

Aproxima el [[clasificador-de-bayes-optimo]] con el supuesto de [[independencia-condicional]] y normales en cada clase. Es un caso de [[modelos-discriminativos-vs-generativos|modelo generativo]] y se relaciona con [[lda-y-qda-como-clasificadores]], que usan covarianzas completas. Para variables discretas están el [[naive-bayes-multinomial]] y el [[naive-bayes-de-bernoulli]].

## Formulario

:::formula[Puntaje de Bayes ingenuo gaussiano]
$$
\log \hat\pi_k + \sum_{j=1}^{d} \Big(-\log \hat\sigma_{jk} - \frac{(x_j - \hat\mu_{jk})^2}{2\hat\sigma_{jk}^2}\Big) + \text{cte.}
$$

- $\hat\pi_k$: a priori; $\hat\mu_{jk}$, $\hat\sigma_{jk}$: media y desviación de la variable $j$ en la clase $k$.
:::

:::formula[Estimadores]
$$
\hat\mu_{jk} = \frac{1}{n_k}\sum_{i: y_i = k} x_{ij}, \qquad \hat\sigma_{jk}^2 = \frac{1}{n_k - 1}\sum_{i: y_i = k} (x_{ij} - \hat\mu_{jk})^2
$$

- $n_k$: casos de la clase $k$; $x_{ij}$: variable $j$ del caso $i$.
:::

:::formula[Supuesto de independencia condicional]
$$
f_k(\mathbf{x}) = \prod_{j=1}^{d} f_{jk}(x_j)
$$

- $f_{jk}$: densidad de la variable $j$ en la clase $k$.
:::

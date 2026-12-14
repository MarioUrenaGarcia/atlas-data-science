---
id: clasificador-de-bayes-optimo
titulo: Clasificador de Bayes óptimo
titulo_en: Bayes optimal classifier
alias:
  - regla de Bayes
  - error de Bayes
  - clasificador bayesiano óptimo
modulo: 13
submodulo: '13.4'
orden: 6
nivel: intermedio
prerrequisitos:
  - teorema-de-bayes
  - distribucion-normal-multivariada
etiquetas:
  - clasificación
  - teoría de la decisión
  - error irreducible
  - modelos generativos
resumen: >
  Regla que asigna a cada punto la clase de mayor probabilidad posterior. Ningún clasificador tiene menor
  error esperado; su error, el error de Bayes, es el mínimo alcanzable con esas variables.
formula: '\hat{y}^{\ast}(\mathbf{x}) = \arg\max_k P(Y = k \mid \mathbf{x}) = \arg\max_k \pi_k f_k(\mathbf{x}), \qquad \text{Err}^{\ast} = 1 - \mathbb{E}\big[\max_k P(Y = k \mid \mathbf{X})\big]'
visualizacion:
  componente: InstanceLab
  parametros:
    modo: gaussiano
    escenario: distintas
    optimo: true
    puntos: 120
referencias:
  - clave: hastie-esl
  - clave: bishop
publicado: true
---

## Intuición

Si se conocieran exactamente las distribuciones de los datos de cada clase y qué tan frecuente es cada clase, la mejor decisión posible en cada punto sería simple: elegir la clase más probable dado lo observado. Esa regla es el clasificador de Bayes óptimo. No es un algoritmo que se pueda entrenar, porque las distribuciones verdaderas no se conocen, sino un ideal contra el cual se comparan todos los clasificadores reales.

Aun la regla óptima se equivoca cuando las clases se traslapan: en un punto donde la clase A tiene probabilidad 0.7 y la B 0.3, elegir A acierta solo 70 % de las veces. El error de la regla óptima, el error de Bayes, es el piso que ningún modelo puede romper con esas variables; la única forma de bajarlo es medir variables más informativas.

Muchos clasificadores pueden verse como intentos de aproximar esta regla: kNN estima las probabilidades con proporciones de vecinos y los modelos generativos, como LDA, QDA o Bayes ingenuo, estiman las densidades de cada clase.

## Definición

:::definicion[Clasificador de Bayes]
Con probabilidades a priori $\pi_k = P(Y = k)$ y densidades por clase $f_k(\mathbf{x})$, la regla de Bayes es
$$
\hat{y}^{\ast}(\mathbf{x}) = \arg\max_k P(Y = k \mid \mathbf{x}) = \arg\max_k \pi_k f_k(\mathbf{x}).
$$
Su error es el error de Bayes,
$$
\text{Err}^{\ast} = 1 - \mathbb{E}\Big[\max_k P(Y = k \mid \mathbf{X})\Big] = \int \Big(\sum_k \pi_k f_k(\mathbf{x}) - \max_k \pi_k f_k(\mathbf{x})\Big)\, d\mathbf{x}.
$$
:::

Para cualquier clasificador $g$, $P(g(\mathbf{X}) \ne Y) \ge \text{Err}^{\ast}$. Con costos de error distintos, la regla óptima minimiza el costo esperado en lugar de maximizar la probabilidad.

:::nota[Qué significa cada símbolo]
- $\hat{y}^{\ast}$: clase asignada por la regla de Bayes.
- $\pi_k$: probabilidad a priori de la clase $k$.
- $f_k(\mathbf{x})$: densidad de las variables en la clase $k$.
- $P(Y = k \mid \mathbf{x})$: probabilidad posterior de la clase $k$.
- $\text{Err}^{\ast}$: error de Bayes.
- $g$: cualquier otro clasificador.
:::

## Cómo usar la visualización

Se generan puntos de dos clases normales con parámetros conocidos. La animación marca las medias verdaderas, luego las elipses que contienen cerca del 86 % de cada clase y finalmente las regiones de la regla de Bayes, sombreadas por la diferencia entre las dos probabilidades posteriores. Los puntos con anillo son los que incluso la regla óptima clasifica mal. El panel compara el error en la muestra, el error en datos nuevos y el error de Bayes calculado por integración.

Se controlan el escenario, el modelo y el número de puntos; con la regla óptima, el modelo no se usa.

Experimentos sugeridos:

- Con covarianzas distintas, observa que la frontera óptima es curva.
- Verifica que el error en datos nuevos se acerca al error de Bayes.
- Cambia al escenario de covarianzas iguales y observa que la frontera óptima se vuelve recta.

## Ejemplo

Dos clases en una variable: $X \mid Y = 0 \sim \mathcal{N}(0, 1)$ y $X \mid Y = 1 \sim \mathcal{N}(2, 1)$.

1. Con $\pi_0 = \pi_1 = 0.5$, la frontera está donde las densidades son iguales: $x = 1$.
2. Error de Bayes: $0.5\, P(X > 1 \mid Y = 0) + 0.5\, P(X < 1 \mid Y = 1) = \Phi(-1) = 0.159$.
3. Con $\pi_0 = 0.8$ y $\pi_1 = 0.2$: se elige la clase 0 si $0.8\, \varphi(x) > 0.2\, \varphi(x - 2)$, es decir, si $x < 1 + \tfrac{1}{2}\log 4 = 1.693$.
4. Error: $0.8 \cdot 0.045 + 0.2 \cdot 0.379 = 0.112$.
5. Ningún clasificador que use solo $X$ puede tener error esperado menor que 0.112 en ese problema.

:::figura[El ejemplo de la regla óptima con covarianzas distintas: la frontera es curva y el error en datos nuevos se acerca al error de Bayes.]{componente="InstanceLab"}
```yaml
modo: gaussiano
escenario: distintas
optimo: true
puntos: 120
```
:::

## Propiedades

- **Optimalidad.** Minimiza la probabilidad de error entre todos los clasificadores que usan las mismas variables.
- **Fronteras gaussianas.** Con clases normales de igual covarianza la frontera es lineal; con covarianzas distintas, cuadrática.
- **Error irreducible.** El error de Bayes es positivo cuando las clases se traslapan.
- **Referencia de consistencia.** kNN con $k \to \infty$ y $k/n \to 0$ alcanza el error de Bayes; 1-NN, a lo más el doble.

:::figura[Propiedad de fronteras lineales: con covarianzas iguales, la regla óptima es una recta.]{componente="InstanceLab"}
```yaml
modo: gaussiano
escenario: iguales
optimo: true
puntos: 120
```
:::

## Errores comunes

- **Creer que un buen modelo puede llegar a error cero.** Si las clases se traslapan, el error mínimo es el de Bayes.
- **Confundirlo con Bayes ingenuo.** Bayes ingenuo es un modelo concreto con un supuesto de independencia; la regla de Bayes es el óptimo teórico.
- **Ignorar las probabilidades a priori.** Con clases desbalanceadas, la regla óptima favorece a la clase frecuente.

:::figura[Error común: esperar error cero. Con variables correlacionadas y clases cercanas, aun la regla óptima clasifica mal los puntos de la zona de traslape.]{componente="InstanceLab"}
```yaml
modo: gaussiano
escenario: correlacionadas
optimo: true
puntos: 120
```
:::

## Conexiones

Aplica el [[teorema-de-bayes]] con densidades como la [[distribucion-normal-multivariada]]. Es el límite de [[k-vecinos-mas-cercanos-knn]] y el objetivo que aproximan [[lda-y-qda-como-clasificadores]] y el [[naive-bayes-gaussiano]]. Su error es la parte irreducible del [[dilema-sesgo-varianza]].

## Formulario

:::formula[Regla de Bayes]
$$
\hat{y}^{\ast}(\mathbf{x}) = \arg\max_k \pi_k f_k(\mathbf{x})
$$

- $\pi_k$: a priori; $f_k$: densidad de la clase $k$.
:::

:::formula[Error de Bayes]
$$
\text{Err}^{\ast} = \int \Big(\sum_k \pi_k f_k(\mathbf{x}) - \max_k \pi_k f_k(\mathbf{x})\Big)\, d\mathbf{x}
$$

- Masa de probabilidad de las clases que no ganan en cada punto.
:::

:::formula[Frontera con dos normales de varianza unitaria]
$$
x^{\ast} = \frac{\mu_0 + \mu_1}{2} + \frac{\log(\pi_0/\pi_1)}{\mu_1 - \mu_0}
$$

- $\mu_0 < \mu_1$: medias; $\pi_0$, $\pi_1$: probabilidades a priori.
:::

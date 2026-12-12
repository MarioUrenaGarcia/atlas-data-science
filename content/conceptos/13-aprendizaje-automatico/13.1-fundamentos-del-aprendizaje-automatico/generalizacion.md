---
id: generalizacion
titulo: Generalización
titulo_en: Generalization
alias:
  - error de generalización
  - brecha de generalización
  - error de prueba
modulo: 13
submodulo: '13.1'
orden: 10
nivel: basico
prerrequisitos:
  - minimizacion-del-riesgo-empirico
relaciones:
  - tipo: relacionado
    id: sobreajuste-y-subajuste
etiquetas:
  - error de prueba
  - brecha de generalización
  - datos nuevos
  - conjunto de prueba
  - tamaño de muestra
resumen: >
  Capacidad de una regla aprendida para funcionar en datos nuevos del mismo proceso. Se mide con el
  error de prueba, y la diferencia con el error de entrenamiento es la brecha de generalización.
formula: '\text{brecha}(\hat f) = R(\hat f) - \hat R_n(\hat f), \qquad R(\hat f) \approx \frac{1}{m}\sum_{j=1}^{m} L\big(y_j^{\text{prueba}}, \hat f(\mathbf{x}_j^{\text{prueba}})\big)'
visualizacion:
  componente: BiasVarianceViz
  parametros:
    modo: ajuste
    objetivo: seno
    valores:
      grado: 5
      n: 12
      ruido: 0.3
    casos:
      - nombre: 'Pocas mediciones'
        descripcion: 'Doce mediciones y un polinomio de grado 5: el error de entrenamiento es bajo, pero el de prueba es varias veces mayor; la brecha es grande.'
        valores: {grado: 5, n: 12, ruido: 0.3}
      - nombre: 'Muchas mediciones'
        descripcion: 'Con 60 mediciones el mismo polinomio tiene errores de entrenamiento y de prueba parecidos: la regla generaliza.'
        valores: {grado: 5, n: 60, ruido: 0.3}
      - nombre: 'Interpolación'
        descripcion: 'Con 6 puntos y grado 5 la curva pasa por todos: error de entrenamiento casi cero y error de prueba enorme.'
        valores: {grado: 5, n: 6, ruido: 0.3}
referencias:
  - clave: hastie-esl
  - clave: james-isl
  - clave: murphy
publicado: true
---

## Intuición

Un estudiante que memoriza las respuestas de un examen de práctica puede sacar diez en ese examen y reprobar el real, con preguntas parecidas pero no idénticas. Haber aprendido no es repetir lo visto, sino responder bien lo nuevo. En aprendizaje automático, esa capacidad de funcionar en casos que no se usaron para aprender se llama generalización.

Como la regla se ajustó para tener poco error en los datos de entrenamiento, ese error es una medida optimista. La forma honesta de evaluar es reservar datos que el algoritmo nunca vio, el conjunto de prueba, y medir ahí. La diferencia entre el error de prueba y el de entrenamiento es la brecha de generalización: una brecha grande indica que la regla se ajustó a particularidades de la muestra que no se repiten.

Dos cosas controlan esa brecha. La cantidad de datos: con más ejemplos, las particularidades de la muestra se diluyen. Y la flexibilidad de la familia de reglas: una familia muy flexible puede ajustarse a cualquier detalle, incluido el ruido, y necesita más datos para no hacerlo.

## Definición

:::definicion[Error de generalización y brecha]
Sea $\hat f$ la regla aprendida con una muestra de tamaño $n$. Su **error de generalización** es su riesgo $R(\hat f) = \mathbb{E}[L(Y, \hat f(\mathbf{X}))]$ sobre un caso nuevo independiente de la muestra. La **brecha de generalización** es
$$
\text{brecha}(\hat f) = R(\hat f) - \hat R_n(\hat f),
$$
donde $\hat R_n$ es el riesgo empírico en la muestra de entrenamiento.
:::

En la práctica, $R(\hat f)$ se estima con un conjunto de prueba de $m$ casos que no participaron en el ajuste:
$$
R(\hat f) \approx \frac{1}{m}\sum_{j=1}^{m} L\big(y_j^{\text{prueba}}, \hat f(\mathbf{x}_j^{\text{prueba}})\big).
$$
Esta estimación es insesgada solo si los casos de prueba no se usaron para ninguna decisión del ajuste.

:::nota[Qué representa cada elemento]
- Puntos de entrenamiento = las mediciones con las que se ajusta el polinomio.
- Puntos de prueba = mediciones nuevas del mismo proceso, que el ajuste no vio.
- Brecha = cuánto peor le va a la regla en las mediciones nuevas que en las suyas.
:::

:::nota[Qué hace cada parámetro]
- **$n$, puntos de entrenamiento:** si aumenta, la brecha se reduce y los dos errores se acercan.
- **$d$, grado del polinomio:** la flexibilidad de la familia. Si aumenta con $n$ fijo, el error de entrenamiento baja y la brecha crece.
- **$\sigma$, ruido:** si aumenta, hay más particularidades que un modelo flexible puede memorizar y la brecha crece.
- **$\lambda$, penalización:** si aumenta, limita la flexibilidad efectiva y reduce la brecha.
:::

:::nota[Qué significa cada símbolo]
- $\hat f$: regla aprendida; $R(\hat f)$: su riesgo en casos nuevos; $\hat R_n(\hat f)$: su error de entrenamiento.
- $n$: tamaño de la muestra de entrenamiento; $m$: tamaño del conjunto de prueba.
- $\mathbf{x}_j^{\text{prueba}}$, $y_j^{\text{prueba}}$: entrada y salida del caso de prueba $j$; $L$: pérdida.
:::

## Cómo usar la visualización

Los puntos oscuros son el entrenamiento y los claros, 200 puntos de prueba del mismo proceso. La curva naranja es el polinomio ajustado y la punteada, la función verdadera. El panel da el error cuadrático medio en entrenamiento y en prueba, su diferencia, y el grado con menor error de prueba para estos datos. La reproducción sube el grado de uno en uno.

Con doce puntos y grado 5, compara los dos errores. Sube $n$ a 60 y observa que la brecha casi desaparece. Baja $n$ a 6 y observa que la curva pasa por todos los puntos de entrenamiento y falla en los de prueba.

## Ejemplo

Se miden tres puntos de un proceso: $(1, 2.5)$, $(2, 3.5)$ y $(3, 6.5)$. Después llegan dos de prueba: $(1.5, 3.2)$ y $(2.5, 5.1)$. Se comparan dos reglas.

1. Regla A, la recta de mínimos cuadrados: $\hat f_A(x) = 1/6 + 2x$. Sus residuos en entrenamiento son $1/3$, $-2/3$ y $1/3$, con error cuadrático medio $0.222$.
2. Regla B, la parábola que pasa por los tres puntos: $\hat f_B(x) = x^2 - 2x + 3.5$. Su error de entrenamiento es 0.
3. En prueba, A predice $3.167$ y $5.167$: errores al cuadrado $0.001$ y $0.004$, promedio $0.003$.
4. B predice $2.75$ y $4.75$: errores al cuadrado $0.2025$ y $0.1225$, promedio $0.1625$.
5. Brechas: A tiene $0.003 - 0.222 \approx -0.22$, una diferencia debida al azar de dos puntos de prueba; B tiene $0.1625 - 0 = 0.1625$. La regla que no se equivocaba en nada fue la que peor generalizó.

:::figura[Brecha y tamaño de muestra: promediando sobre 30 conjuntos de 40 puntos, las curvas de error de entrenamiento y de prueba se separan cada vez más al subir el grado.]{componente="BiasVarianceViz"}
```yaml
modo: curvas
objetivo: seno
valores:
  grado: 5
  n: 40
  ruido: 0.3
  promedio: 1
```
:::

## Propiedades

- **Optimismo del entrenamiento:** en promedio sobre muestras, $\mathbb{E}[\hat R_n(\hat f)] \le \mathbb{E}[R(\hat f)]$ cuando $\hat f$ minimiza el riesgo empírico.
- **Menor brecha con más datos:** con la familia fija, la brecha tiende a cero al crecer $n$.
- **Mayor brecha con más flexibilidad:** con $n$ fijo, familias más flexibles suelen tener brechas mayores.
- **El conjunto de prueba se gasta:** si se usa para elegir entre muchos modelos, su error deja de ser una estimación insesgada.
- **Mismo proceso:** la generalización se refiere a casos de la misma distribución; ante un cambio de distribución, el error de prueba original no aplica.

:::figura[Muchas mediciones: con 60 puntos el polinomio de grado 5 sigue la función verdadera y los errores de entrenamiento y de prueba quedan cerca del ruido.]{componente="BiasVarianceViz"}
```yaml
modo: ajuste
objetivo: seno
valores:
  grado: 5
  n: 60
  ruido: 0.3
```
:::

## Errores comunes

- **Reportar el error de entrenamiento como desempeño.** Es optimista, a veces de manera extrema.
- **Usar la prueba para ajustar.** Elegir el grado o los hiperparámetros con el conjunto de prueba lo convierte en parte del entrenamiento; para eso existe un conjunto de validación.
- **Leer una sola división como definitiva.** Con pocos datos de prueba, el error estimado varía mucho de una división a otra.
- **Creer que una brecha negativa es una virtud.** Un error de prueba menor que el de entrenamiento suele deberse al azar de la división.

:::figura[Interpolación: con 6 puntos y grado 5 la curva pasa por todos los de entrenamiento, oscila entre ellos y falla en los de prueba.]{componente="BiasVarianceViz"}
```yaml
modo: ajuste
objetivo: seno
valores:
  grado: 5
  n: 6
  ruido: 0.3
```
:::

## Conexiones

Pregunta si la [[minimizacion-del-riesgo-empirico]] produce reglas con riesgo bajo. Cuando falla por exceso de flexibilidad se habla de [[sobreajuste-y-subajuste|sobreajuste]], y su descomposición en dos fuentes de error es el [[dilema-sesgo-varianza]]. La flexibilidad de la familia se mide con la [[capacidad-de-un-modelo]], y las garantías teóricas sobre la brecha son las [[cotas-de-generalizacion]]. Que el error de una regla fija converja a su riesgo es la [[ley-debil-de-los-grandes-numeros]].

## Formulario

:::formula[Brecha de generalización]
$$
\text{brecha}(\hat f) = R(\hat f) - \hat R_n(\hat f)
$$

- $R(\hat f)$: riesgo de la regla aprendida en casos nuevos; $\hat R_n(\hat f)$: su error en los $n$ datos de entrenamiento.
:::

:::formula[Estimación con un conjunto de prueba]
$$
R(\hat f) \approx \frac{1}{m}\sum_{j=1}^{m} L\big(y_j^{\text{prueba}}, \hat f(\mathbf{x}_j^{\text{prueba}})\big)
$$

- $m$: número de casos de prueba; $\mathbf{x}_j^{\text{prueba}}$, $y_j^{\text{prueba}}$: caso $j$ de prueba; $L$: pérdida.
:::

:::formula[Error cuadrático medio]
$$
\widehat{\text{ECM}} = \frac{1}{k}\sum_{i=1}^{k} \big(y_i - \hat f(x_i)\big)^2
$$

- $k$: número de puntos evaluados; $y_i$: valor real; $\hat f(x_i)$: predicción.
:::

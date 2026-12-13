---
id: actualizacion-secuencial
titulo: Actualización secuencial
titulo_en: Sequential Bayesian updating
alias:
  - aprendizaje bayesiano secuencial
  - la posterior de hoy es el prior de mañana
modulo: 7
submodulo: '7.1'
orden: 6
nivel: intermedio
prerrequisitos:
  - evidencia-o-verosimilitud-marginal
  - independencia-condicional
etiquetas:
  - inferencia bayesiana
  - aprendizaje en línea
  - actualización de creencias
  - datos en flujo
resumen: >
  Incorporar los datos uno a uno usando la posterior de cada paso como prior del siguiente. Con datos
  condicionalmente independientes da la misma posterior que procesarlos todos juntos.
formula: 'p(\theta \mid x_{1:n}) \propto p(x_n \mid \theta)\,p(\theta \mid x_{1:n-1})'
visualizacion:
  componente: PosteriorExplorer
  parametros:
    modo: secuencial
    modelo: beta-binomial
    a: 2
    b: 2
    secuencia: [1, 1, 0, 1, 1, 1, 0, 1]
referencias:
  - clave: gelman-bda
  - clave: murphy
  - clave: mcelreath
publicado: true
---

## Intuición

Una persona que acaba de mudarse quiere saber con qué frecuencia el autobús de su ruta llega a tiempo. No espera a juntar un mes de datos: cada mañana anota si llegó puntual y ajusta su creencia. El primer día puntual sube un poco su estimación; un retraso la baja; con el paso de los días los cambios se vuelven más pequeños, porque cada dato nuevo pesa menos frente a todo lo acumulado.

Eso es la actualización secuencial: la posterior al final de un día se convierte en el prior del día siguiente. No hace falta guardar todos los datos, solo la posterior actual, que en un modelo conjugado se reduce a un par de números.

El resultado final no depende de cómo se agrupen los datos: procesarlos uno por uno, en bloques o todos juntos da la misma posterior, siempre que las observaciones sean independientes dado el parámetro. Tampoco depende del orden en que lleguen.

## Definición

:::definicion[Actualización secuencial]
Si las observaciones $x_1, x_2, \dots$ son condicionalmente independientes dado $\theta$, entonces
$$
p(\theta \mid x_{1:n}) = \frac{p(x_n \mid \theta)\,p(\theta \mid x_{1:n-1})}{p(x_n \mid x_{1:n-1})}, \qquad p(\theta \mid x_{1:0}) = p(\theta),
$$
donde el denominador es la predictiva posterior del nuevo dato:
$$
p(x_n \mid x_{1:n-1}) = \int p(x_n \mid \theta)\,p(\theta \mid x_{1:n-1})\,d\theta.
$$
:::

:::nota[Qué significa cada símbolo]
- $\theta$: parámetro; $x_i$: observación $i$-ésima.
- $x_{1:n}$: observaciones $x_1, \dots, x_n$; $x_{1:0}$: ninguna observación.
- $p(\theta \mid x_{1:n-1})$: posterior tras $n - 1$ datos, usada como prior del paso $n$.
- $p(x_n \mid \theta)$: verosimilitud del nuevo dato.
- $p(x_n \mid x_{1:n-1})$: predicción del dato $n$ con la información anterior.
:::

En el modelo beta-Bernoulli, con estado $\operatorname{Beta}(a, b)$, un éxito suma 1 a $a$ y un fracaso suma 1 a $b$. La probabilidad predicha de éxito en el siguiente dato es $a/(a + b)$.

## Cómo usar la visualización

La vista anima la llegada de los datos uno a uno: cada paso dibuja la posterior anterior en tono tenue, la nueva en color y la predicción que se hizo para ese dato. Un panel inferior acumula la media posterior y su intervalo creíble a lo largo de los pasos. Los controles fijan el prior y la secuencia; la barra de pasos permite avanzar y retroceder.

Experimentos sugeridos:

1. Reproduce los 8 días y compara la posterior final con la lectura "Todos los datos juntos": son idénticas.
2. Invierte el orden de la secuencia y observa que el camino de la media cambia, pero el punto final no.
3. Cambia el prior a $a = b = 20$ y observa que cada dato mueve la media mucho menos que con $\operatorname{Beta}(2, 2)$.

## Ejemplo

Prior: $\operatorname{Beta}(2, 2)$, media 0.5. Secuencia de 8 días (1 = puntual): 1, 1, 0, 1, 1, 1, 0, 1.

| Día | Dato | Predicción de puntual | Posterior | Media | Intervalo al 95 % |
| --- | --- | --- | --- | --- | --- |
| 1 | 1 | 0.500 | Beta(3, 2) | 0.600 | [0.194, 0.932] |
| 2 | 1 | 0.600 | Beta(4, 2) | 0.667 | [0.284, 0.947] |
| 3 | 0 | 0.667 | Beta(4, 3) | 0.571 | [0.223, 0.882] |
| 4 | 1 | 0.571 | Beta(5, 3) | 0.625 | [0.290, 0.901] |
| 5 | 1 | 0.625 | Beta(6, 3) | 0.667 | [0.349, 0.915] |
| 6 | 1 | 0.667 | Beta(7, 3) | 0.700 | [0.400, 0.925] |
| 7 | 0 | 0.700 | Beta(7, 4) | 0.636 | [0.348, 0.878] |
| 8 | 1 | 0.636 | Beta(8, 4) | 0.667 | [0.390, 0.891] |

Procesar los 8 datos juntos, 6 puntuales y 2 tardíos, da $\operatorname{Beta}(2 + 6,\ 2 + 2) = \operatorname{Beta}(8, 4)$, la misma posterior.

El producto de las probabilidades predichas para lo que ocurrió es
$$
0.5 \times 0.6 \times (1 - 0.667) \times 0.571 \times 0.625 \times 0.667 \times (1 - 0.7) \times 0.636 = 0.004545,
$$
que coincide con la evidencia de la secuencia completa, $B(8, 4)/B(2, 2)$.

:::figura[Ocho días de autobús procesados uno a uno, del prior Beta(2, 2) a la posterior Beta(8, 4)]{componente="PosteriorExplorer"}
```yaml
modo: secuencial
modelo: beta-binomial
a: 2
b: 2
secuencia: [1, 1, 0, 1, 1, 1, 0, 1]
```
:::

:::figura[La misma secuencia en orden inverso recorre otro camino y termina en Beta(8, 4)]{componente="PosteriorExplorer"}
```yaml
modo: secuencial
modelo: beta-binomial
a: 2
b: 2
secuencia: [1, 0, 1, 1, 1, 0, 1, 1]
```
:::

## Propiedades

- **Equivalencia con el procesamiento por lotes.** Por independencia condicional, $p(x_{1:n} \mid \theta) = \prod_i p(x_i \mid \theta)$, y aplicar la regla de Bayes dato por dato o de una vez da la misma posterior.
- **Invariancia al orden.** La posterior final depende de los datos solo a través del producto de verosimilitudes, que no depende del orden. En modelos conjugados depende solo de estadísticos suficientes, como el número de éxitos.
- **Predicciones como subproducto.** Cada paso produce una predicción para el siguiente dato, y el producto de esas predicciones es la evidencia.
- **Memoria constante.** En familias conjugadas basta guardar los parámetros de la posterior actual, sin conservar los datos.

## Errores comunes

- **Aplicarla con datos dependientes.** Si los retrasos vienen en rachas (por obras en la ruta), las observaciones no son independientes dado $p$ y la regla simple subestima la incertidumbre. Hace falta un modelo con dependencia, como una cadena de Markov o un modelo de estados ocultos.
- **Volver a usar un dato ya procesado.** Si un día se registra dos veces, la posterior lo cuenta doble y se vuelve demasiado segura.
- **Esperar que la media se estabilice siempre.** Si la tasa cambia con el tiempo (un cambio de horario), la posterior sigue promediando todo el pasado. Para seguir parámetros que cambian se necesitan modelos dinámicos, como el filtro de Kalman o el filtro de partículas.

## Conexiones

Cada paso aplica la regla que produce la [[distribucion-posterior]], y el producto de las predicciones es la [[evidencia-o-verosimilitud-marginal]]. La predicción de cada paso es la distribución predictiva posterior. Su supuesto clave es la [[independencia-condicional]] de los datos dado el parámetro, justificada por la [[intercambiabilidad]] y el [[teorema-de-de-finetti]]. Los modelos conjugados, como el modelo beta-binomial, hacen que cada paso sea una suma.

## Formulario

:::formula[Paso de actualización]
$$
p(\theta \mid x_{1:n}) = \frac{p(x_n \mid \theta)\,p(\theta \mid x_{1:n-1})}{p(x_n \mid x_{1:n-1})}
$$
- $p(\theta \mid x_{1:n-1})$: prior del paso $n$, igual a la posterior del paso anterior.
- $p(x_n \mid \theta)$: verosimilitud del dato nuevo $x_n$.
- $p(x_n \mid x_{1:n-1})$: predicción del dato nuevo, constante de normalización.
:::

:::formula[Predicción de un paso]
$$
p(x_n \mid x_{1:n-1}) = \int p(x_n \mid \theta)\,p(\theta \mid x_{1:n-1})\,d\theta
$$
- Promedia la verosimilitud del dato nuevo sobre la posterior actual de $\theta$.
:::

:::formula[Paso beta-Bernoulli]
$$
\operatorname{Beta}(a, b) \xrightarrow{\ x\ } \operatorname{Beta}(a + x,\ b + 1 - x), \qquad P(x = 1) = \frac{a}{a + b}
$$
- $a, b$: parámetros de la posterior actual.
- $x \in \{0, 1\}$: dato nuevo (1 éxito, 0 fracaso).
- $a/(a + b)$: probabilidad predicha de éxito.
:::

:::formula[Evidencia como producto de predicciones]
$$
p(x_{1:n}) = \prod_{i=1}^{n} p(x_i \mid x_{1:i-1})
$$
- $p(x_{1:n})$: evidencia de toda la secuencia.
- Cada factor es la predicción del dato $i$ con los anteriores.
:::

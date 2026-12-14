---
id: chequeos-predictivos-posteriores
titulo: Chequeos predictivos posteriores
titulo_en: Posterior predictive checks
alias:
  - PPC
  - valor p predictivo posterior
  - réplicas predictivas
modulo: 7
submodulo: '7.1'
orden: 26
nivel: intermedio
prerrequisitos:
  - distribucion-predictiva-posterior
  - modelo-gamma-poisson
relaciones:
  - tipo: relacionado
    id: distribucion-predictiva-previa
etiquetas:
  - validación del modelo
  - simulación
  - sobredispersión
  - diagnóstico
resumen: >
  Comparación entre los datos observados y datos replicados de la predictiva posterior mediante un
  estadístico. Si el valor observado es atípico entre las réplicas, el modelo no reproduce ese rasgo.
formula: 'p_B = P\big(T(\tilde{y}) \ge T(y) \mid y\big)'
visualizacion:
  componente: PredictiveLab
  parametros:
    modo: chequeo
    datos: [0, 0, 3, 0, 1, 0, 0, 5, 0, 0, 2, 0, 0, 0, 7, 0, 1, 0, 0, 0, 4, 0, 0, 0, 6, 0, 0, 2, 0, 0]
    alpha: 1
    beta: 1
    estadistico: ceros
    contexto: Ingresos diarios por intoxicación alimentaria en un hospital durante 30 días, modelados como Poisson con prior Gamma(1, 1).
referencias:
  - clave: gelman-bda
  - clave: mcelreath
  - clave: murphy
publicado: true
---

## Intuición

Un hospital registra los ingresos diarios por intoxicación alimentaria durante 30 días y los modela con una Poisson. El ajuste da una tasa de alrededor de un ingreso diario. ¿Es bueno el modelo?

Una forma directa de averiguarlo es preguntarle al modelo ajustado: "si tú fueras cierto, ¿qué datos verías?". Se generan muchos conjuntos de 30 días con la predictiva posterior y se compara alguna característica de interés con la de los datos reales. Si los datos reales tienen 21 días sin ingresos y las réplicas casi nunca pasan de 15, el modelo no explica la cantidad de ceros. En la realidad los ingresos llegan en brotes: muchos días tranquilos y algunos con varios casos, algo que una Poisson con tasa fija no produce.

El chequeo no da un veredicto global; señala qué rasgo de los datos el modelo no reproduce y orienta cómo mejorarlo (aquí, un modelo con sobredispersión o con exceso de ceros).

## Definición

:::definicion[Chequeo predictivo posterior]
Se generan réplicas $\tilde{y}^{(s)} \sim p(\tilde{y} \mid y)$, $s = 1, \dots, S$, del mismo tamaño que los datos, y se compara un estadístico de prueba $T$ en los datos y en las réplicas. El valor p predictivo posterior es
$$
p_B = P\big(T(\tilde{y}) \ge T(y) \mid y\big) \approx \frac{1}{S}\sum_{s=1}^{S} \mathbf{1}\{T(\tilde{y}^{(s)}) \ge T(y)\}.
$$
:::

donde $y$ son los datos observados; $\tilde{y}$ un conjunto replicado; $T$ el estadístico (número de ceros, máximo, varianza entre media); $S$ el número de réplicas; $\mathbf{1}\{\cdot\}$ la función indicadora. Valores de $p_B$ cercanos a 0 o a 1 indican que el modelo no reproduce ese rasgo.

Cada réplica se obtiene en dos etapas: $\lambda^{(s)} \sim p(\lambda \mid y)$ y luego $\tilde{y}_i^{(s)} \sim \operatorname{Poisson}(\lambda^{(s)})$ para $i = 1, \dots, n$.

## Cómo usar la visualización

A la izquierda, las barras son la fracción de días con cada conteo en los datos y los puntos, la de la última réplica. A la derecha se acumula el estadístico de las réplicas; la línea vertical es el valor observado. La lectura "Valor p predictivo" es la fracción de réplicas que igualan o superan al observado.

Experimentos sugeridos:

1. Avanza y observa que las réplicas tienen alrededor de 11 días sin ingresos, lejos de los 21 observados.
2. Mira el panel izquierdo: la réplica pone muchos días con 1 o 2 ingresos, mientras los datos tienen ceros y brotes.
3. En la figura de propiedades el estadístico es varianza entre media: 3.77 en los datos y cerca de 1 en las réplicas.

## Ejemplo

Datos: 30 días con suma 31 y 21 días sin ingresos. Prior $\operatorname{Gamma}(1, 1)$.

1. Posterior: $\lambda \mid y \sim \operatorname{Gamma}(1 + 31,\ 1 + 30) = \operatorname{Gamma}(32, 31)$, con media $1.03$.
2. Ceros esperados bajo una Poisson con esa tasa: $30\,e^{-1.03} \approx 10.7$.
3. Con 400 réplicas, casi ninguna tiene 21 o más ceros: $p_B$ vale 0.000 en la vista principal y 0.005 (2 de 400) en la figura del ejemplo.
4. Conclusión: el modelo de Poisson no reproduce el exceso de días sin casos ni los brotes.

:::figura[Treinta días de ingresos: casi ninguna réplica alcanza los 21 días sin casos]{componente="PredictiveLab"}
```yaml
modo: chequeo
datos: [0, 0, 3, 0, 1, 0, 0, 5, 0, 0, 2, 0, 0, 0, 7, 0, 1, 0, 0, 0, 4, 0, 0, 0, 6, 0, 0, 2, 0, 0]
alpha: 1
beta: 1
estadistico: ceros
```
:::

## Propiedades

- **Elegir estadísticos que el modelo no ajusta directamente.** La media de una Poisson siempre se reproduce bien porque determina $\lambda$; los ceros, el máximo o la dispersión son más reveladores.
- **No es un valor p clásico.** Usa los datos dos veces (para ajustar y para comparar), así que $p_B$ tiende a concentrarse cerca de 0.5 y es conservador.
- **Estadísticos que dependen del parámetro.** Se pueden usar discrepancias $T(y, \theta)$, como el estadístico ji cuadrada, evaluadas con el mismo $\theta^{(s)}$ de cada réplica.
- **Gráficas antes que números.** Superponer réplicas y datos suele mostrar la falla con más claridad que $p_B$.

:::figura[Varianza entre media: 3.77 en los datos frente a cerca de 1 en las réplicas]{componente="PredictiveLab"}
```yaml
modo: chequeo
datos: [0, 0, 3, 0, 1, 0, 0, 5, 0, 0, 2, 0, 0, 0, 7, 0, 1, 0, 0, 0, 4, 0, 0, 0, 6, 0, 0, 2, 0, 0]
alpha: 1
beta: 1
estadistico: varianza
```
:::

## Errores comunes

- **Chequear con la media.** Un modelo que ajusta la media la reproducirá casi siempre; un $p_B$ cercano a 0.5 en la media no dice nada.
- **Interpretar $p_B = 0.5$ como prueba de que el modelo es correcto.** Solo indica que ese rasgo se reproduce; otros pueden fallar.
- **Usar réplicas con el parámetro estimado fijo.** Las réplicas deben incluir la incertidumbre del parámetro; de lo contrario son demasiado parecidas entre sí.

## Conexiones

Usa la [[distribucion-predictiva-posterior]] del [[modelo-gamma-poisson]] en este ejemplo. Su análogo antes de ver datos es revisar la [[distribucion-predictiva-previa]]. Cuando detecta sobredispersión, el siguiente paso suele ser la [[distribucion-binomial-negativa]] o un modelo con exceso de ceros.

## Formulario

:::formula[Valor p predictivo posterior]
$$
p_B = P\big(T(\tilde{y}) \ge T(y) \mid y\big) \approx \frac{1}{S}\sum_{s=1}^S \mathbf{1}\{T(\tilde{y}^{(s)}) \ge T(y)\}
$$
- $T$: estadístico de prueba; $y$: datos; $\tilde{y}^{(s)}$: réplica $s$.
- $S$: número de réplicas; $\mathbf{1}\{\cdot\}$: indicadora.
:::

:::formula[Réplica en el modelo gamma-Poisson]
$$
\lambda^{(s)} \sim \operatorname{Gamma}\!\left(\alpha + \sum_i y_i,\ \beta + n\right), \qquad \tilde{y}_i^{(s)} \sim \operatorname{Poisson}(\lambda^{(s)})
$$
- $\alpha, \beta$: forma y tasa del prior; $n$: número de días.
- $\lambda^{(s)}$: tasa extraída de la posterior.
:::

:::formula[Ceros esperados bajo Poisson]
$$
\mathbb{E}[\#\{i : \tilde{y}_i = 0\} \mid \lambda] = n\,e^{-\lambda}
$$
- $n$: número de días; $\lambda$: tasa diaria.
:::

:::formula[Índice de dispersión]
$$
D = \frac{s^2}{\bar{y}}
$$
- $s^2$: varianza muestral; $\bar{y}$: media muestral.
- En una Poisson, $D$ está cerca de 1.
:::

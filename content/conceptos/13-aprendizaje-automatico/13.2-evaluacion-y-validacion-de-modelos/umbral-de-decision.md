---
id: umbral-de-decision
titulo: Umbral de decisión
titulo_en: Decision threshold
alias:
  - punto de corte
  - umbral de clasificación
modulo: 13
submodulo: '13.2'
orden: 11
nivel: basico
prerrequisitos:
  - curva-roc
relaciones:
  - tipo: relacionado
    id: matriz-de-costos-y-decisiones-sensibles-al-costo
etiquetas:
  - punto de corte
  - probabilidad predicha
  - decisión
  - compromiso entre errores
  - clasificación
resumen: >
  Valor de la puntuación o probabilidad a partir del cual el clasificador predice la clase positiva. No
  es parte del modelo: es una decisión que debe tomarse según los costos y la proporción de cada clase.
formula: '\hat y = \mathbf{1}\{\hat p(\mathbf{x}) \ge t\}, \qquad t^{*}_{\text{exactitud}} = \tfrac{1}{2}'
visualizacion:
  componente: MetricThreshold
  parametros:
    modo: costos
    valores:
      umbral: 0.5
      cfp: 1
      cfn: 1
      prevalencia: 0.2
      separacion: 2
    casos:
      - nombre: 'Créditos con errores de igual costo'
        descripcion: 'Si un falso positivo y un falso negativo cuestan lo mismo, el umbral de menor costo sobre probabilidades calibradas es 0.5.'
        valores: {umbral: 0.5, cfp: 1, cfn: 1, prevalencia: 0.2, separacion: 2}
      - nombre: 'Umbral demasiado bajo'
        descripcion: 'Con umbral 0.1 y errores iguales se rechaza a demasiados buenos pagadores, con muchos falsos positivos, y el costo medio sube.'
        valores: {umbral: 0.1, cfp: 1, cfn: 1, prevalencia: 0.2, separacion: 2}
      - nombre: 'Umbral demasiado alto'
        descripcion: 'Con umbral 0.9 casi nadie se marca como riesgoso y los falsos negativos dominan el costo.'
        valores: {umbral: 0.9, cfp: 1, cfn: 1, prevalencia: 0.2, separacion: 2}
referencias:
  - clave: hastie-esl
  - clave: bishop
publicado: true
---

## Intuición

Muchos clasificadores no dan directamente una clase, sino una probabilidad: este solicitante tiene 30 % de probabilidad de no pagar su crédito. Para decidir hay que fijar un umbral: si la probabilidad lo supera, se rechaza la solicitud. El modelo dice qué tan riesgoso es cada caso; el umbral dice a partir de qué riesgo se actúa.

Es tentador usar siempre 0.5, y es lo correcto en un caso concreto: si las probabilidades están bien calibradas y equivocarse en un sentido cuesta lo mismo que en el otro. Un solicitante con probabilidad 0.3 de no pagar tiene más probabilidad de pagar que de no pagar, así que aprobarlo es la apuesta con menos errores esperados.

Si los errores cuestan distinto, el umbral debe moverse. Rechazar a un buen cliente cuesta una venta; aprobar a uno que no pagará cuesta el crédito entero. Mover el umbral cambia la matriz de confusión y todas las métricas, aunque el modelo sea el mismo. Por eso el umbral se elige al final, con los costos y la proporción de cada clase en la población donde se usará.

## Definición

:::definicion[Umbral de decisión]
Dado un modelo que produce una puntuación o probabilidad $\hat p(\mathbf{x})$, el **umbral de decisión** $t$ define la regla
$$
\hat y(\mathbf{x}) = \mathbf{1}\{\hat p(\mathbf{x}) \ge t\}.
$$
Si $\hat p$ es la probabilidad verdadera $P(Y = 1 \mid \mathbf{x})$ y los dos errores cuestan lo mismo, el umbral que minimiza la tasa de error es $t^{*} = 1/2$.
:::

:::nota[Qué representa cada elemento]
- $\hat p(\mathbf{x})$ = la probabilidad estimada de que el solicitante no pague.
- $t$ = el riesgo a partir del cual se rechaza la solicitud.
- El costo medio = cuánto se pierde por solicitud, sumando ambos tipos de error.
:::

:::nota[Qué hace cada parámetro]
- **$t$, umbral:** si aumenta, se rechaza menos: bajan los falsos positivos y suben los falsos negativos.
- **$c_{FP}$, $c_{FN}$, costos de cada error:** si son iguales, el mejor umbral sobre probabilidades calibradas es 0.5; si no, se mueve hacia el error barato.
- **$\pi$, proporción de positivos:** cambia cuántos casos de cada clase hay y, con ello, la forma de la curva de costo.
- **$d$, separación:** si aumenta, el costo mínimo baja, pero el umbral óptimo sobre probabilidades sigue siendo el mismo.
:::

:::nota[Qué significa cada símbolo]
- $\mathbf{x}$: características del caso; $\hat p(\mathbf{x})$: probabilidad estimada; $t$: umbral; $\hat y$: decisión.
- $Y$: clase real; $\mathbf{1}\{\cdot\}$: indicadora; $c_{FP}$, $c_{FN}$: costos de los errores.
:::

## Cómo usar la visualización

La curva muestra el costo medio por caso para cada umbral de probabilidad y la línea punteada marca el umbral óptimo teórico. El punto negro es el umbral elegido, y la tabla de abajo muestra su matriz de confusión. Las probabilidades del modelo están calibradas por construcción, así que el mínimo de la curva cae cerca de donde predice la teoría, y alrededor de él la curva es casi plana. La reproducción sube el umbral desde el valor actual; con el botón de reinicio el recorrido empieza en 0.01.

Reinicia, reproduce y observa dónde está el mínimo. Carga los umbrales demasiado bajo y demasiado alto y compara la tabla. Cambia la proporción de positivos y comprueba que, con costos iguales, el óptimo teórico sigue en 0.5 y la curva casi no cambia de valor cerca de él.

## Ejemplo

Cinco solicitantes tienen probabilidades estimadas de no pagar $0.05$, $0.2$, $0.45$, $0.6$ y $0.9$, y las probabilidades están calibradas.

1. Con umbral $0.5$ se rechaza a los dos últimos.
2. Errores esperados al rechazar a quien tiene $p = 0.6$: se equivoca con probabilidad $0.4$, si resulta buen pagador. Al aprobarlo se equivocaría con probabilidad $0.6$. Rechazar es mejor.
3. Para quien tiene $p = 0.45$: rechazar falla con probabilidad $0.55$ y aprobar con $0.45$. Aprobar es mejor.
4. El número esperado de errores con umbral 0.5 es $0.05 + 0.2 + 0.45 + 0.4 + 0.1 = 1.2$.
5. Con umbral $0.3$ se rechazaría también a quien tiene $0.45$: los errores esperados serían $0.05 + 0.2 + 0.55 + 0.4 + 0.1 = 1.3$, más que con 0.5.

:::figura[Umbral demasiado bajo: con umbral 0.1 el punto queda a la izquierda del mínimo; la tabla muestra muchos falsos positivos.]{componente="MetricThreshold"}
```yaml
modo: costos
valores:
  umbral: 0.1
  cfp: 1
  cfn: 1
  prevalencia: 0.2
  separacion: 2
```
:::

## Propiedades

- **Separa modelo y decisión:** el mismo modelo sirve para decisiones distintas cambiando solo el umbral.
- **Óptimo con costos iguales:** sobre probabilidades calibradas, $t^{*} = 1/2$ minimiza la tasa de error.
- **Óptimo general:** con costos $c_{FP}$ y $c_{FN}$, $t^{*} = c_{FP}/(c_{FP} + c_{FN})$.
- **Requiere calibración:** si las probabilidades no están calibradas, el umbral óptimo teórico no coincide con el empírico y conviene elegirlo con datos de validación.
- **Recorre la curva ROC:** cada umbral es un punto de la curva ROC y de la curva precisión-recall.

:::figura[Mejor modelo, mismo umbral: con separación 3.5 el costo mínimo baja a cerca de 0.04, unas tres veces menos que con la separación de la visualización principal, y el óptimo teórico sigue en 0.5 porque los costos son iguales.]{componente="MetricThreshold"}
```yaml
modo: costos
valores:
  umbral: 0.5
  cfp: 1
  cfn: 1
  prevalencia: 0.2
  separacion: 3.5
```
:::

## Errores comunes

- **Usar 0.5 por omisión.** Solo es óptimo con probabilidades calibradas y errores de igual costo.
- **Elegir el umbral con los datos de prueba.** El umbral es un hiperparámetro y se elige con datos de validación.
- **Cambiar el modelo cuando bastaba cambiar el umbral.** Si el problema es que hay demasiadas falsas alarmas, puede bastar con subir el umbral.
- **Aplicar un umbral elegido en otra población.** Si cambia la proporción de positivos, las probabilidades y el umbral adecuado pueden cambiar.

:::figura[Umbral demasiado alto: con umbral 0.9 casi nadie se rechaza y los falsos negativos dominan el costo.]{componente="MetricThreshold"}
```yaml
modo: costos
valores:
  umbral: 0.9
  cfp: 1
  cfn: 1
  prevalencia: 0.2
  separacion: 2
```
:::

## Conexiones

Cada umbral es un punto de la [[curva-roc]] y define una [[matriz-de-confusion]]. Con errores de costo distinto, su elección es el problema de la [[matriz-de-costos-y-decisiones-sensibles-al-costo|matriz de costos]]. Su justificación con probabilidades calibradas es la regla de decisión de Bayes, que usa la [[probabilidad-condicional]] de cada clase.

## Formulario

:::formula[Regla de decisión]
$$
\hat y(\mathbf{x}) = \mathbf{1}\{\hat p(\mathbf{x}) \ge t\}
$$

- $\hat p(\mathbf{x})$: probabilidad estimada de la clase positiva; $t$: umbral; $\hat y$: decisión.
:::

:::formula[Umbral óptimo con costos iguales]
$$
t^{*} = \frac{1}{2}
$$

- Minimiza la tasa de error si $\hat p$ es la probabilidad verdadera.
:::

:::formula[Umbral óptimo con costos distintos]
$$
t^{*} = \frac{c_{FP}}{c_{FP} + c_{FN}}
$$

- $c_{FP}$: costo de un falso positivo; $c_{FN}$: costo de un falso negativo.
:::

:::formula[Error esperado de un caso]
$$
P(\text{error}) = \begin{cases} 1 - p & \text{si se predice positivo} \\ p & \text{si se predice negativo} \end{cases}
$$

- $p$: probabilidad de que el caso sea positivo.
:::

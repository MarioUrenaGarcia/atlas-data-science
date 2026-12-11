---
id: area-bajo-la-curva-roc-auc
titulo: Área bajo la curva ROC (AUC)
titulo_en: Area under the ROC curve (AUC)
alias:
  - AUC
  - AUROC
  - estadístico C
modulo: 13
submodulo: '13.2'
orden: 8
nivel: basico
prerrequisitos:
  - curva-roc
relaciones:
  - tipo: contrasta
    id: precision-promedio
etiquetas:
  - área bajo la curva
  - ordenamiento
  - Mann-Whitney
  - discriminación
  - clasificación binaria
resumen: >
  Área bajo la curva ROC. Es la probabilidad de que un positivo elegido al azar reciba una puntuación
  mayor que un negativo elegido al azar, y resume la capacidad de ordenar sin elegir un umbral.
formula: '\text{AUC} = \int_0^1 \text{TVP}\, d(\text{TFP}) = P(S^{+} > S^{-}) + \tfrac{1}{2} P(S^{+} = S^{-})'
visualizacion:
  componente: MetricThreshold
  parametros:
    modo: umbral
    metrica: auc
    vista: roc
    valores:
      umbral: 1
      separacion: 1.5
      prevalencia: 0.3
      n: 800
    casos:
      - nombre: 'Riesgo de abandono escolar'
        descripcion: 'Separación de 1.5 desviaciones: un estudiante que abandonará tiene puntuación mayor que uno que no en cerca de 86 % de los pares.'
        valores: {umbral: 1, separacion: 1.5, prevalencia: 0.3, n: 800}
      - nombre: 'Moneda al aire'
        descripcion: 'Sin separación el AUC ronda 0.5, lo mismo que asignar puntuaciones al azar.'
        valores: {umbral: 0, separacion: 0, prevalencia: 0.3, n: 800}
      - nombre: 'Separación grande'
        descripcion: 'Con separación 3 el AUC se acerca a 0.98: casi siempre el positivo queda arriba del negativo.'
        valores: {umbral: 1.5, separacion: 3, prevalencia: 0.3, n: 800}
referencias:
  - clave: hastie-esl
  - clave: murphy
publicado: true
---

## Intuición

Una universidad usa un modelo que asigna a cada estudiante una puntuación de riesgo de abandonar los estudios. Antes de decidir a partir de qué puntuación ofrecer tutorías, quiere saber si la puntuación ordena bien: si los estudiantes que abandonan tienden a tener puntuaciones más altas que los que no. Para eso no necesita un umbral.

El área bajo la curva ROC responde exactamente a esa pregunta. Si se toma al azar un estudiante que abandonó y otro que no, el AUC es la probabilidad de que el primero tenga mayor puntuación. Un AUC de 0.5 significa que la puntuación no ordena mejor que una moneda; uno de 1, que todos los que abandonan quedan por encima de todos los que no.

Que el área y esa probabilidad coincidan no es casualidad: al recorrer la curva ROC, cada paso hacia arriba es un positivo y cada paso a la derecha un negativo, y el área cuenta cuántos negativos quedan por debajo de cada positivo. Por eso el AUC no depende del umbral ni de la proporción de positivos, pero tampoco dice nada sobre si las probabilidades están bien calibradas.

## Definición

:::definicion[AUC]
El **área bajo la curva ROC** es
$$
\text{AUC} = \int_0^1 \text{TVP}\, d(\text{TFP}),
$$
y es igual a la probabilidad de que un positivo y un negativo independientes queden bien ordenados:
$$
\text{AUC} = P(S^{+} > S^{-}) + \tfrac{1}{2}P(S^{+} = S^{-}).
$$
:::

Con $n_+$ positivos y $n_-$ negativos, la estimación empírica cuenta los pares bien ordenados, contando los empates como medio:
$$
\widehat{\text{AUC}} = \frac{1}{n_+ n_-}\sum_{i : y_i = 1}\ \sum_{j : y_j = 0} \Big(\mathbf{1}\{s_i > s_j\} + \tfrac{1}{2}\mathbf{1}\{s_i = s_j\}\Big),
$$
que es el estadístico de Mann-Whitney dividido entre $n_+ n_-$.

:::nota[Qué representa cada elemento]
- $S^{+}$ = la puntuación de un estudiante que abandonará, elegido al azar.
- $S^{-}$ = la de uno que no abandonará.
- AUC = qué tan seguido el primero queda por encima del segundo.
:::

:::nota[Qué hace cada parámetro]
- **$d$, separación:** si aumenta, el AUC sube de 0.5 hacia 1. Con dos normales de varianza 1, $\text{AUC} = \Phi(d/\sqrt{2})$.
- **$t$, umbral:** no cambia el AUC; solo mueve el punto sobre la curva.
- **$\pi$, proporción de positivos:** no cambia el AUC esperado.
:::

:::nota[Qué significa cada símbolo]
- $\text{TVP}$, $\text{TFP}$: tasas de verdaderos y falsos positivos; $S^{+}$, $S^{-}$: puntuaciones de un positivo y un negativo.
- $n_+$, $n_-$: número de positivos y negativos; $s_i$: puntuación del caso $i$; $\mathbf{1}\{\cdot\}$: indicadora.
- $\Phi$: función de distribución de la normal estándar; $d$: separación entre las medias de las puntuaciones.
:::

## Cómo usar la visualización

La pestaña "Curva ROC" muestra la curva con el valor del AUC escrito; la fórmula de arriba y el panel lo repiten. La pestaña de puntuaciones muestra los dos histogramas: su traslape es lo que reduce el área. Mover el umbral cambia la matriz de confusión pero no el AUC.

Mueve el umbral y comprueba que el AUC no cambia. Baja la separación a 0 y observa que el área se acerca a 0.5. Cambia la proporción de positivos y observa que el AUC casi no se mueve, mientras la precisión del panel sí.

## Ejemplo

Hay cuatro estudiantes que abandonaron, con puntuaciones $0.9$, $0.8$, $0.6$ y $0.4$, y cuatro que no, con $0.7$, $0.55$, $0.3$ y $0.1$.

1. Hay $4 \cdot 4 = 16$ pares de un estudiante que abandonó y uno que no.
2. El de $0.9$ queda arriba de los cuatro que no abandonaron: 4 pares bien ordenados. El de $0.8$, también 4.
3. El de $0.6$ queda arriba de $0.55$, $0.3$ y $0.1$, pero abajo de $0.7$: 3 pares. El de $0.4$ queda arriba de $0.3$ y $0.1$: 2 pares.
4. $\widehat{\text{AUC}} = (4 + 4 + 3 + 2)/16 = 13/16 = 0.8125$, el mismo valor que el área bajo la escalera de la curva ROC.
5. Con dos normales de varianza 1 separadas por $d = 1.5$, el AUC teórico es $\Phi(1.5/\sqrt{2}) = \Phi(1.06) \approx 0.86$.

:::figura[Separación grande: con d = 3 la curva casi toca la esquina y el AUC se acerca a Φ(3/√2) ≈ 0.98.]{componente="MetricThreshold"}
```yaml
modo: umbral
metrica: auc
vista: roc
valores:
  umbral: 1.5
  separacion: 3
  prevalencia: 0.3
  n: 800
```
:::

## Propiedades

- **Rango e interpretación:** 0.5 es azar, 1 es orden perfecto y valores menores que 0.5 indican un orden invertido.
- **Independiente del umbral y de la prevalencia:** resume la curva entera y cada tasa se calcula dentro de una clase.
- **Solo depende del orden:** cualquier transformación creciente de las puntuaciones deja el AUC igual, así que no mide la calibración.
- **Relación con Gini:** el coeficiente de Gini de un modelo de crédito es $2\,\text{AUC} - 1$.
- **Normales con igual varianza:** $\text{AUC} = \Phi(d / \sqrt{2})$, con $d$ la distancia entre medias en desviaciones.

:::figura[Puntuaciones y traslape: la misma separación de 1.5 vista como histogramas; el AUC es la probabilidad de que un caso naranja quede a la derecha de uno azul.]{componente="MetricThreshold"}
```yaml
modo: umbral
metrica: auc
valores:
  umbral: 0.75
  separacion: 1.5
  prevalencia: 0.5
  n: 800
```
:::

## Errores comunes

- **Leer el AUC como exactitud.** Un AUC de 0.9 no significa 90 % de aciertos con ningún umbral en particular.
- **Usarlo para comparar probabilidades.** Un modelo puede tener AUC alto con probabilidades muy mal calibradas.
- **Confiar en él con positivos rarísimos.** Las diferencias en la zona de pocas falsas alarmas, que es la que importa, casi no cambian el área total.
- **Comparar AUC sin incertidumbre.** Con pocos positivos, el AUC estimado varía mucho de una muestra a otra.

:::figura[Moneda al aire: sin separación entre las clases el AUC ronda 0.5 para cualquier umbral.]{componente="MetricThreshold"}
```yaml
modo: umbral
metrica: auc
vista: roc
valores:
  umbral: 0
  separacion: 0
  prevalencia: 0.3
  n: 800
```
:::

## Conexiones

Resume la [[curva-roc]] en un número y se contrasta con la [[precision-promedio]], el resumen de la [[curva-precision-recall]]. Su cálculo para normales usa la [[distribucion-normal]], y su interpretación como probabilidad de ordenar bien un par es una [[probabilidad-condicional]] sobre pares de casos.

## Formulario

:::formula[AUC como área]
$$
\text{AUC} = \int_0^1 \text{TVP}\, d(\text{TFP})
$$

- $\text{TVP}$: sensibilidad; $\text{TFP}$: tasa de falsos positivos.
:::

:::formula[AUC como probabilidad]
$$
\text{AUC} = P(S^{+} > S^{-}) + \tfrac{1}{2} P(S^{+} = S^{-})
$$

- $S^{+}$, $S^{-}$: puntuaciones independientes de un positivo y de un negativo.
:::

:::formula[Estimación por pares]
$$
\widehat{\text{AUC}} = \frac{1}{n_+ n_-}\sum_{i : y_i = 1}\ \sum_{j : y_j = 0} \Big(\mathbf{1}\{s_i > s_j\} + \tfrac{1}{2}\mathbf{1}\{s_i = s_j\}\Big)
$$

- $n_+$, $n_-$: positivos y negativos; $s_i$, $s_j$: puntuaciones; $\mathbf{1}\{\cdot\}$: indicadora.
:::

:::formula[Dos normales de igual varianza]
$$
\text{AUC} = \Phi\Big(\frac{d}{\sqrt{2}}\Big)
$$

- $d$: distancia entre las medias de las puntuaciones en desviaciones estándar; $\Phi$: distribución normal estándar.
:::

:::formula[Coeficiente de Gini]
$$
G = 2\,\text{AUC} - 1
$$

- $G$: índice usado en riesgo de crédito; vale 0 para un modelo al azar y 1 para uno perfecto.
:::

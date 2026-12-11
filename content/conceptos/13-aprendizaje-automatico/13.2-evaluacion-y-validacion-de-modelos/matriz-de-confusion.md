---
id: matriz-de-confusion
titulo: Matriz de confusión
titulo_en: Confusion matrix
alias:
  - tabla de confusión
  - tabla de contingencia de predicciones
modulo: 13
submodulo: '13.2'
orden: 1
nivel: basico
prerrequisitos:
  - clasificacion-vs-regresion
relaciones:
  - tipo: relacionado
    id: exactitud
etiquetas:
  - verdaderos positivos
  - falsos positivos
  - falsos negativos
  - clasificación binaria
  - evaluación
resumen: >
  Tabla que cruza las clases reales con las predichas y cuenta aciertos y errores de cada tipo. De sus
  cuatro casillas salen la exactitud, la precisión, la sensibilidad y casi todas las métricas de clasificación.
formula: '\begin{pmatrix} VP & FN \\ FP & VN \end{pmatrix}, \qquad n = VP + FN + FP + VN'
visualizacion:
  componente: MetricThreshold
  parametros:
    modo: umbral
    metrica: exactitud
    valores:
      umbral: 1.2
      separacion: 2
      prevalencia: 0.3
      n: 500
    casos:
      - nombre: 'Detector de fraude'
        descripcion: '30 % de transacciones fraudulentas y un umbral intermedio: las cuatro casillas tienen casos y ningún tipo de error domina.'
        valores: {umbral: 1.2, separacion: 2, prevalencia: 0.3, n: 500}
      - nombre: 'Umbral estricto'
        descripcion: 'Con umbral 3 casi nada se marca como fraude: los falsos positivos casi desaparecen y los falsos negativos crecen.'
        valores: {umbral: 3, separacion: 2, prevalencia: 0.3, n: 500}
      - nombre: 'Umbral permisivo'
        descripcion: 'Con umbral -0.5 casi todo se marca como fraude: se capturan casi todos los fraudes a costa de muchos falsos positivos.'
        valores: {umbral: -0.5, separacion: 2, prevalencia: 0.3, n: 500}
referencias:
  - clave: james-isl
  - clave: hastie-esl
publicado: true
---

## Intuición

Un banco usa un modelo que marca transacciones como posible fraude. Al final del mes revisa qué pasó: algunas transacciones marcadas eran fraude de verdad, otras eran compras legítimas que molestaron al cliente; algunos fraudes pasaron sin marcar y la mayoría de las compras normales se dejaron pasar correctamente. Esas cuatro situaciones son distintas y cuestan distinto. Un solo número, como el porcentaje de aciertos, las mezcla.

La matriz de confusión las separa. Es una tabla de dos por dos: las filas son la clase real, fraude o no fraude, y las columnas la predicción. En la diagonal quedan los aciertos, verdaderos positivos y verdaderos negativos; fuera de ella, los dos tipos de error, falsos positivos y falsos negativos. El nombre viene de que muestra en qué se "confunde" el modelo.

Casi todas las métricas de clasificación son cocientes entre casillas de esta tabla. Además, la tabla depende del umbral con el que la puntuación del modelo se convierte en decisión: al moverlo, los casos pasan de una columna a otra.

## Definición

:::definicion[Matriz de confusión binaria]
Para un clasificador binario evaluado en $n$ casos con clase real $y_i \in \{0, 1\}$ y predicción $\hat y_i \in \{0, 1\}$, la **matriz de confusión** cuenta
$$
VP = \sum_i \mathbf{1}\{y_i = 1, \hat y_i = 1\}, \quad FN = \sum_i \mathbf{1}\{y_i = 1, \hat y_i = 0\}, \quad FP = \sum_i \mathbf{1}\{y_i = 0, \hat y_i = 1\}, \quad VN = \sum_i \mathbf{1}\{y_i = 0, \hat y_i = 0\},
$$
dispuestos como
$$
\begin{pmatrix} VP & FN \\ FP & VN \end{pmatrix},
$$
con filas según la clase real y columnas según la predicción.
:::

Si el modelo da una puntuación $s_i$, la predicción es $\hat y_i = \mathbf{1}\{s_i \ge t\}$ para un umbral $t$, y la matriz cambia con $t$.

:::nota[Qué representa cada elemento]
- $VP$ = fraudes marcados como fraude; $FN$ = fraudes que pasaron sin marcar.
- $FP$ = compras legítimas marcadas por error; $VN$ = compras legítimas que se dejaron pasar.
- $t$ = el umbral de puntuación a partir del cual se marca una transacción.
:::

:::nota[Qué hace cada parámetro]
- **$t$, umbral:** si aumenta, menos casos se predicen positivos: bajan $VP$ y $FP$, suben $FN$ y $VN$.
- **$d$, separación entre clases:** si aumenta, las puntuaciones de las dos clases se traslapan menos y ambos tipos de error disminuyen.
- **$\pi$, proporción de positivos:** si aumenta, crece la fila de positivos y cambia el peso de cada error en las métricas.
- **$n$, casos evaluados:** escala las cuentas sin cambiar las proporciones esperadas.
:::

:::nota[Qué significa cada símbolo]
- $VP$, $FN$, $FP$, $VN$: verdaderos positivos, falsos negativos, falsos positivos y verdaderos negativos.
- $y_i$: clase real del caso $i$; $\hat y_i$: clase predicha; $s_i$: puntuación del modelo; $t$: umbral.
- $\mathbf{1}\{\cdot\}$: indicadora, vale 1 si se cumple la condición; $n$: número de casos.
:::

## Cómo usar la visualización

Los histogramas muestran las puntuaciones de los negativos, en azul, y de los positivos, en naranja; la línea punteada es el umbral y todo lo que queda a su derecha se predice positivo. La tabla de abajo es la matriz de confusión con las cuatro cuentas, aciertos en verde y errores en rojo. El panel da varias métricas calculadas con esas cuentas. La reproducción baja el umbral desde la derecha.

Mueve el umbral y observa cómo los casos cambian de columna. Carga el umbral estricto y luego el permisivo y compara los dos tipos de error. Reduce la separación y observa que ningún umbral elimina los errores.

## Ejemplo

Un modelo se evalúa en 1000 transacciones, de las cuales 100 son fraude. Marca 170 transacciones: 80 son fraude y 90 no.

1. Verdaderos positivos: $VP = 80$. Falsos negativos: los fraudes no marcados, $FN = 100 - 80 = 20$.
2. Falsos positivos: $FP = 90$. Verdaderos negativos: $VN = 900 - 90 = 810$.
3. La matriz es $\begin{pmatrix} 80 & 20 \\ 90 & 810 \end{pmatrix}$, y la suma de sus casillas es 1000.
4. De ella salen, por ejemplo, la exactitud $(80 + 810)/1000 = 0.89$, la precisión $80/170 \approx 0.471$ y la sensibilidad $80/100 = 0.8$.
5. El modelo acierta el 89 % de las veces, pero más de la mitad de sus alertas son falsas: la matriz muestra lo que el porcentaje global esconde.

:::figura[Fraude raro: con 10 % de positivos, la mayor parte de la tabla son verdaderos negativos y las métricas que dependen de la columna de positivos cambian mucho con el umbral.]{componente="MetricThreshold"}
```yaml
modo: umbral
metrica: precision
valores:
  umbral: 1.3
  separacion: 2
  prevalencia: 0.1
  n: 1000
```
:::

## Propiedades

- **Cuatro números, tres grados de libertad:** con $n$ fijo, tres casillas determinan la cuarta.
- **Totales de fila fijos:** los positivos reales $VP + FN$ y los negativos reales $FP + VN$ no dependen del modelo ni del umbral.
- **Compromiso del umbral:** mover el umbral cambia falsos positivos por falsos negativos; no puede reducir ambos a la vez.
- **Base de las métricas:** exactitud, precisión, sensibilidad, especificidad, F1, MCC y kappa son funciones de las cuatro casillas.
- **Generalización:** con $K$ clases, la matriz es de $K \times K$ y la diagonal cuenta los aciertos de cada clase.

:::figura[Clases bien separadas: con separación 4 casi todos los casos caen en la diagonal para un rango amplio de umbrales.]{componente="MetricThreshold"}
```yaml
modo: umbral
metrica: exactitud
valores:
  umbral: 2
  separacion: 4
  prevalencia: 0.3
  n: 500
```
:::

## Errores comunes

- **Confundir el orden de filas y columnas.** Distintos programas ponen la clase real en filas o en columnas; hay que leer los encabezados antes de interpretar.
- **Llamar positivo a la clase "buena".** Positivo es la clase que se busca detectar, como el fraude o la enfermedad, sin juicio de valor.
- **Comparar matrices con umbrales distintos.** Dos modelos se comparan con el mismo criterio de decisión o con curvas que recorren todos los umbrales.
- **Leer solo la diagonal.** Dos modelos con los mismos aciertos totales pueden repartir sus errores de forma muy distinta.

:::figura[Clases traslapadas: con separación 0.5 cualquier umbral deja muchos casos fuera de la diagonal; el problema está en el modelo, no en el umbral.]{componente="MetricThreshold"}
```yaml
modo: umbral
metrica: exactitud
valores:
  umbral: 0.25
  separacion: 0.5
  prevalencia: 0.3
  n: 500
```
:::

## Conexiones

Organiza los resultados de un clasificador de [[clasificacion-vs-regresion|clasificación]]. De sus casillas salen la [[exactitud]], la [[precision]], la [[sensibilidad-o-recall|sensibilidad]] y la [[especificidad]], y al recorrer todos los umbrales se obtienen la [[curva-roc]] y la [[curva-precision-recall]]. Sus proporciones son estimaciones de [[probabilidad-condicional|probabilidades condicionales]], como la de acertar dado que el caso es positivo.

## Formulario

:::formula[Matriz de confusión]
$$
\begin{pmatrix} VP & FN \\ FP & VN \end{pmatrix}
$$

- Filas: clase real, positiva arriba y negativa abajo; columnas: predicción, positiva a la izquierda y negativa a la derecha.
:::

:::formula[Cuentas]
$$
VP = \sum_i \mathbf{1}\{y_i = 1, \hat y_i = 1\}, \qquad FP = \sum_i \mathbf{1}\{y_i = 0, \hat y_i = 1\}
$$

- $y_i$: clase real; $\hat y_i$: predicción; las otras dos casillas se definen igual con las combinaciones restantes.
:::

:::formula[Predicción por umbral]
$$
\hat y_i = \mathbf{1}\{s_i \ge t\}
$$

- $s_i$: puntuación del modelo para el caso $i$; $t$: umbral de decisión.
:::

:::formula[Total]
$$
n = VP + FN + FP + VN
$$

- $n$: número de casos evaluados.
:::

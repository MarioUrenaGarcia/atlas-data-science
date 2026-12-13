---
id: fuga-de-datos
titulo: Fuga de datos
titulo_en: Data leakage
alias:
  - data leakage
  - fuga de información
  - fuga del objetivo
  - target leakage
modulo: 12
submodulo: '12.4'
orden: 5
nivel: intermedio
prerrequisitos:
  - planteamiento-del-problema
etiquetas:
  - evaluación
  - validación
  - fuga
  - variables
resumen: >
  Hay fuga de datos cuando el modelo usa, al entrenarse o evaluarse, información que no estará disponible en el
  momento de predecir. La validación luce excelente y el desempeño real se desploma.
formula: '\mathcal{I}(\mathbf{x}) \subseteq \mathcal{F}_{t_0}'
visualizacion:
  componente: DatasetProblemsViz
  parametros:
    modo: fuga
    conFuga: true
referencias:
  - clave: james-isl
  - clave: hastie-esl
publicado: true
---

## Intuición

Una financiera quiere predecir qué solicitantes de crédito dejarán de pagar. En sus datos históricos hay una columna con el número de llamadas de cobranza que recibió cada cliente. El modelo descubre que esa columna predice el impago casi a la perfección, y la validación da un resultado espectacular. El problema es obvio en cuanto se piensa en el calendario: las llamadas de cobranza ocurren **después** del impago. Cuando llega un solicitante nuevo, esa columna vale cero para todos, y el modelo no sabe qué hacer.

Eso es la **fuga de datos**: información que se cuela en el entrenamiento o en la evaluación y que no existirá cuando el modelo tenga que predecir. La fuga puede venir del futuro, como las llamadas de cobranza; de la prueba hacia el entrenamiento, por ejemplo al calcular medias o codificaciones con todos los datos antes de partirlos; o de filas casi idénticas, como varias visitas de un mismo paciente repartidas entre entrenamiento y prueba. En todos los casos, el síntoma es el mismo: resultados de validación demasiado buenos para ser ciertos.

## Definición

:::definicion[Fuga de datos]
Sea $t_0$ el momento en que el modelo debe predecir y $\mathcal{F}_{t_0}$ la información disponible en ese momento. Un modelo no tiene fuga si toda la información con que se construyen sus entradas cumple

$$
\mathcal{I}(\mathbf{x}) \subseteq \mathcal{F}_{t_0},
$$

y si, además, ningún paso del ajuste (selección de variables, escalamiento, imputación, codificación, elección de hiperparámetros) usa los datos de prueba. Se distinguen:

- **Fuga del objetivo:** variables que se registran después de la respuesta o son consecuencia de ella.
- **Fuga entre particiones:** estadísticas, transformaciones o filas de la prueba que influyen en el entrenamiento.
:::

:::nota[Qué significa cada símbolo]
- $t_0$: momento de la predicción, por ejemplo la fecha de aprobación del crédito.
- $\mathcal{F}_{t_0}$: conjunto de información conocida en $t_0$.
- $\mathbf{x}$: vector de entradas del modelo para una observación.
- $\mathcal{I}(\mathbf{x})$: información que se usó para calcular esas entradas.
- $\subseteq$: "está contenido en".
:::

## Cómo usar la visualización

La línea del tiempo muestra la fecha de aprobación $t_0$: a la izquierda, lo que se sabe al aprobar (ingreso e historial); a la derecha, lo que se sabe después (impago y llamadas de cobranza). Con la fuga activada, una flecha punteada marca que una variable del futuro entra al modelo. Al reproducir, el modelo se valida con datos históricos, donde todas las columnas están llenas, y luego se usa en producción. Las barras de la izquierda comparan el área bajo la curva ROC (AUC), que mide qué tan bien ordena el riesgo; las de la derecha, la proporción de impagos que el modelo señala con probabilidad de al menos 0.5. Una lectura compara el riesgo promedio predicho en producción con la tasa real de impago.

Experimentos sugeridos: activar y desactivar la fuga y comparar las cuatro barras; cambiar la semilla y comprobar que la distancia entre validación y producción se repite.

## Ejemplo

Un modelo de impago se valida con 600 préstamos históricos.

1. Con ingreso e historial, el AUC de validación es cercano a 0.75: separa razonablemente a quienes pagan de quienes no.
2. Se agrega la columna de llamadas de cobranza. Los que no pagaron recibieron en promedio 4 llamadas y los que pagaron, casi ninguna; el AUC de validación sube a casi 1.
3. En producción, al aprobar, nadie ha recibido llamadas. La columna vale 0 para todos. El modelo con fuga aprendió un intercepto muy negativo, cercano a $-8$, que solo las llamadas compensaban; sin ellas, asigna en promedio un riesgo menor que 0.001, cuando la tasa real de impago ronda 0.23. Con el umbral 0.5 no señala a nadie: de detectar cerca del 92 % de los impagos en validación pasa a detectar 0 %.
4. El AUC en producción baja a cerca de 0.75, lo mismo que el modelo sin fuga: el modelo no es mejor; solo su evaluación prometía más. La diferencia $\Delta = \mathrm{AUC}_{\text{validación}} - \mathrm{AUC}_{\text{producción}} \approx 0.99 - 0.75 = 0.24$ es la medida del engaño.

:::figura[Modelo sin la variable de cobranza: la validación y la producción dan un AUC parecido, porque el modelo solo usa información disponible al aprobar.]{componente="DatasetProblemsViz"}
```yaml
modo: fuga
conFuga: false
```
:::

## Propiedades

- **La fuga infla la evaluación, no el modelo.** El desempeño real no mejora; solo la estimación.
- **Todo preprocesamiento se ajusta dentro del entrenamiento.** Medias para escalar, valores para imputar y codificaciones por objetivo se calculan con el entrenamiento y se aplican a la prueba; en validación cruzada, dentro de cada pliegue.
- **El orden del tiempo es parte de los datos.** En problemas temporales, la prueba debe ser posterior al entrenamiento.
- **Las filas de una misma entidad deben quedar juntas.** Si un paciente aparece en entrenamiento y en prueba, el modelo puede reconocerlo en lugar de generalizar; la [[particion-por-grupos]] evita esta fuga.

:::figura[Fuga por filas de un mismo paciente: con partición al azar, varios pacientes quedan en ambos lados y un modelo que solo los memoriza parece preciso.]{componente="DatasetProblemsViz"}
```yaml
modo: particion
tipo: grupos
semilla: 5
```
:::

## Errores comunes

- **Escalar o imputar con todos los datos antes de partir.** La media y la desviación de la prueba entran al entrenamiento; el efecto suele ser pequeño, pero con [[codificacion-por-objetivo]] o selección de variables puede ser enorme.
- **Usar variables que son consecuencia de la respuesta.** Fechas de cierre, estados de cobranza, tratamientos aplicados después del diagnóstico.
- **Celebrar un resultado demasiado bueno.** Una exactitud cercana a 1 en un problema difícil es una señal para buscar fuga antes que una noticia.

:::figura[Error de incluir una variable posterior: la validación da un AUC casi perfecto y detecta casi todos los impagos; en producción el AUC cae al nivel del modelo sin fuga y no se detecta ningún impago.]{componente="DatasetProblemsViz"}
```yaml
modo: fuga
conFuga: true
semilla: 7
```
:::

## Conexiones

La fecha de predicción se fija en el [[planteamiento-del-problema]]. La fuga aparece al usar la [[codificacion-por-objetivo]], las [[agregaciones-por-grupo]] o la [[winsorizacion]] con todos los datos, y se previene con una buena [[particion-en-entrenamiento-validacion-y-prueba]] y con la [[particion-por-grupos]]. El [[smote]] y el [[submuestreo-y-sobremuestreo]] también filtran información si se aplican antes de separar la prueba.

## Formulario

:::formula[Condición de ausencia de fuga]
$$
\mathcal{I}(\mathbf{x}) \subseteq \mathcal{F}_{t_0}
$$

- $\mathbf{x}$: entradas del modelo.
- $\mathcal{I}(\mathbf{x})$: información usada para calcularlas.
- $\mathcal{F}_{t_0}$: información disponible en el momento de predecir $t_0$.
:::

:::formula[Optimismo por fuga]
$$
\Delta = \mathrm{AUC}_{\text{validación}} - \mathrm{AUC}_{\text{producción}}
$$

- $\mathrm{AUC}$: área bajo la curva ROC; 0.5 es azar y 1 es separación perfecta.
- $\Delta$: cuánto sobreestima la validación el desempeño real.
:::

---
id: especificidad
titulo: Especificidad
titulo_en: Specificity
alias:
  - tasa de verdaderos negativos
  - TNR
modulo: 13
submodulo: '13.2'
orden: 5
nivel: basico
prerrequisitos:
  - sensibilidad-o-recall
relaciones:
  - tipo: relacionado
    id: curva-roc
etiquetas:
  - tasa de verdaderos negativos
  - falsos positivos
  - tasa de falsas alarmas
  - pruebas diagnósticas
  - clasificación
resumen: >
  Proporción de casos realmente negativos que el modelo clasifica como negativos. Es la sensibilidad de la
  clase negativa y su complemento es la tasa de falsos positivos.
formula: '\text{especificidad} = \frac{VN}{VN + FP}, \qquad \text{TFP} = 1 - \text{especificidad}'
visualizacion:
  componente: MetricThreshold
  parametros:
    modo: umbral
    metrica: especificidad
    valores:
      umbral: 2.5
      separacion: 3
      prevalencia: 0.05
      n: 2000
    casos:
      - nombre: 'Control antidopaje'
        descripcion: 'Acusar a un atleta limpio es muy grave: con umbral 2.5 la especificidad supera 0.99 y aun así se detecta a la mayoría de los que se doparon.'
        valores: {umbral: 2.5, separacion: 3, prevalencia: 0.05, n: 2000}
      - nombre: 'Umbral relajado'
        descripcion: 'Con umbral 1 la especificidad baja a cerca de 0.84: uno de cada seis atletas limpios daría positivo.'
        valores: {umbral: 1, separacion: 3, prevalencia: 0.05, n: 2000}
      - nombre: 'Prueba poco discriminante'
        descripcion: 'Con separación 1, mantener la especificidad alta obliga a dejar pasar a casi todos los que se doparon.'
        valores: {umbral: 2.5, separacion: 1, prevalencia: 0.05, n: 2000}
referencias:
  - clave: james-isl
  - clave: hastie-esl
publicado: true
---

## Intuición

En un control antidopaje, el peor error es acusar a un atleta limpio: arruina una carrera y desacredita el control. La pregunta clave es: de los atletas que no se doparon, ¿a cuántos la prueba declara limpios? Esa proporción es la especificidad. Es la misma idea que la sensibilidad, aplicada a la clase negativa.

Su complemento, la tasa de falsos positivos, es la fracción de negativos que dan una falsa alarma. Una especificidad de 0.99 significa que uno de cada cien atletas limpios da positivo; en un torneo con miles de controles, eso son decenas de acusaciones injustas. Por eso las pruebas que se usan para tomar decisiones graves necesitan especificidades muy altas.

Sensibilidad y especificidad se mueven en sentidos opuestos con el umbral: para que menos limpios den positivo hay que exigir más evidencia, y entonces se escapan más tramposos. La curva ROC muestra ese compromiso completo.

## Definición

:::definicion[Especificidad]
Con las casillas de la matriz de confusión,
$$
\text{especificidad} = \frac{VN}{VN + FP},
$$
que estima $P(\hat Y = 0 \mid Y = 0)$. Su complemento es la **tasa de falsos positivos**, $\text{TFP} = FP/(VN + FP) = 1 - \text{especificidad}$.
:::

Si se predice positivo cuando la puntuación $S$ supera $t$, la especificidad es $P(S < t \mid Y = 0)$, que crece con el umbral.

:::nota[Qué representa cada elemento]
- $VN$ = atletas limpios con resultado negativo.
- $FP$ = atletas limpios con resultado positivo, acusados injustamente.
- $VN + FP$ = todos los atletas limpios.
:::

:::nota[Qué hace cada parámetro]
- **$t$, umbral:** si aumenta, menos limpios superan el umbral y la especificidad sube, mientras la sensibilidad baja.
- **$d$, separación:** si aumenta, se puede tener especificidad alta sin sacrificar tanta sensibilidad.
- **$\pi$, proporción de positivos:** no cambia la especificidad esperada, pero sí cuántas falsas alarmas absolutas hay.
:::

:::nota[Qué significa cada símbolo]
- $VN$: verdaderos negativos; $FP$: falsos positivos; $\text{TFP}$: tasa de falsos positivos.
- $Y$: clase real; $\hat Y$: predicción; $S$: puntuación; $t$: umbral.
:::

## Cómo usar la visualización

El histograma azul son los atletas limpios y el naranja, los que se doparon. La especificidad es la parte del histograma azul que queda a la izquierda del umbral. La fórmula la calcula y la tabla muestra la fila de negativos: limpios declarados limpios y limpios acusados. En la pestaña de la curva ROC, el eje horizontal es la tasa de falsos positivos, uno menos la especificidad.

Baja el umbral y observa cómo cae la especificidad. Carga la prueba poco discriminante y observa cuánto hay que sacrificar la sensibilidad para mantener la especificidad. Abre la curva ROC y relaciona el eje horizontal con la tabla.

## Ejemplo

Se hacen 2000 controles; 100 atletas se doparon y 1900 no.

1. La prueba declara limpios a 1885 de los 1900: $VN = 1885$ y $FP = 15$.
2. Especificidad: $1885/1900 \approx 0.992$; tasa de falsos positivos $15/1900 \approx 0.0079$.
3. Si detecta a 80 de los 100 dopados, su sensibilidad es $0.8$.
4. De los $80 + 15 = 95$ positivos, 15 son atletas limpios: la precisión es $80/95 \approx 0.84$. Aun con especificidad de 0.992, uno de cada seis acusados es inocente, porque los limpios son muchos.
5. Para que la precisión llegue a 0.95 habría que reducir los falsos positivos a unos 4, es decir, especificidad de $1896/1900 \approx 0.998$.

:::figura[Umbral relajado: con umbral 1, cerca de una sexta parte del histograma azul queda a la derecha y la especificidad baja a alrededor de 0.84.]{componente="MetricThreshold"}
```yaml
modo: umbral
metrica: especificidad
valores:
  umbral: 1
  separacion: 3
  prevalencia: 0.05
  n: 2000
```
:::

## Propiedades

- **No depende de la prevalencia:** solo mira a los negativos reales.
- **Monótona en el umbral:** subir el umbral nunca reduce la especificidad.
- **Eje horizontal de la ROC:** la curva ROC usa $1 - \text{especificidad}$ en el eje horizontal.
- **Simetría con la sensibilidad:** intercambiar las etiquetas de las clases convierte una en la otra.
- **Decisiva para la precisión con positivos raros:** con $\pi$ pequeño, una especificidad apenas menor que 1 basta para llenar la columna de positivos predichos de falsas alarmas.

:::figura[Curva ROC del control: el punto del umbral actual está muy a la izquierda, con tasa de falsos positivos casi cero.]{componente="MetricThreshold"}
```yaml
modo: umbral
metrica: especificidad
vista: roc
valores:
  umbral: 2.5
  separacion: 3
  prevalencia: 0.05
  n: 2000
```
:::

## Errores comunes

- **Pensar que una especificidad alta basta para confiar en un positivo.** Con positivos raros, incluso 0.99 puede producir más falsas alarmas que aciertos.
- **Confundir especificidad con precisión.** La especificidad mira a los negativos reales; la precisión, a los positivos predichos.
- **Olvidar que se intercambia con la sensibilidad.** Mejorar una moviendo el umbral empeora la otra; solo un mejor modelo mejora ambas.
- **Leer el eje de la ROC al revés.** El eje horizontal es la tasa de falsos positivos, no la especificidad.

:::figura[Prueba poco discriminante: con separación 1 y especificidad alta, casi todo el histograma naranja queda también a la izquierda del umbral.]{componente="MetricThreshold"}
```yaml
modo: umbral
metrica: especificidad
valores:
  umbral: 2.5
  separacion: 1
  prevalencia: 0.05
  n: 2000
```
:::

## Conexiones

Es la [[sensibilidad-o-recall|sensibilidad]] de la clase negativa y se lee en la fila de negativos de la [[matriz-de-confusion]]. Su complemento es el eje horizontal de la [[curva-roc]], y junto con la sensibilidad y la prevalencia determina la [[precision]]. La [[exactitud]] es un promedio de ambas ponderado por la proporción de cada clase.

## Formulario

:::formula[Especificidad]
$$
\text{especificidad} = \frac{VN}{VN + FP}
$$

- $VN$: negativos bien clasificados; $FP$: negativos marcados como positivos.
:::

:::formula[Tasa de falsos positivos]
$$
\text{TFP} = \frac{FP}{VN + FP} = 1 - \text{especificidad}
$$

- Fracción de negativos reales que producen una falsa alarma.
:::

:::formula[Especificidad como probabilidad]
$$
\text{especificidad} = P(S < t \mid Y = 0)
$$

- $S$: puntuación; $t$: umbral; $Y = 0$: caso negativo.
:::

---
id: cambio-de-etiquetas
titulo: Cambio de etiquetas
titulo_en: Label shift
alias:
  - label shift
  - cambio de prevalencia
  - prior shift
  - cambio en la proporción de clases
modulo: 12
submodulo: '12.4'
orden: 11
nivel: intermedio
prerrequisitos:
  - cambio-en-la-distribucion-de-datos
  - teorema-de-bayes
etiquetas:
  - producción
  - prevalencia
  - calibración
  - clasificación
resumen: >
  Hay cambio de etiquetas cuando cambia la proporción de cada clase pero no cómo se ven los casos dentro de cada clase.
  Las probabilidades del modelo se corrigen con el teorema de Bayes usando la nueva proporción.
formula: '\hat{p}_{\text{nueva}} = \frac{\hat{p}\,\frac{\pi^\prime}{\pi}}{\hat{p}\,\frac{\pi^\prime}{\pi} + (1 - \hat{p})\,\frac{1 - \pi^\prime}{1 - \pi}}'
visualizacion:
  componente: DatasetProblemsViz
  parametros:
    modo: cambio
    tipo: etiquetas
    intensidad: 2
referencias:
  - clave: murphy
  - clave: bishop
publicado: true
---

## Intuición

Un modelo de diagnóstico de influenza se entrenó durante el pico de la temporada, cuando la mitad de los pacientes con fiebre la tenían. En primavera, solo uno de cada cinco la tiene. El virus no cambió: un paciente con influenza tiene los mismos síntomas y los mismos resultados de laboratorio que en invierno. Lo que cambió es cuántos pacientes la tienen.

Eso es el **cambio de etiquetas**: se mueve la proporción de las clases y se conserva el aspecto de cada clase. El modelo, sin saberlo, sigue razonando como en invierno. Ante un resultado ambiguo, piensa "mitad y mitad" cuando la respuesta sensata en primavera es "probablemente no". Sus probabilidades quedan infladas y muchas de sus alertas son falsas.

La buena noticia es que la corrección es exacta y barata. Como lo único que cambió es la proporción previa, el teorema de Bayes dice cómo reajustar cada probabilidad: se multiplica por la razón entre la proporción nueva y la vieja, y se renormaliza. No hace falta reentrenar ni conseguir etiquetas nuevas; basta con conocer o estimar la nueva proporción.

## Definición

:::definicion[Cambio de etiquetas]
Hay **cambio de etiquetas** si

$$
p_{\text{prod}}(y) \ne p_{\text{ent}}(y) \quad \text{y} \quad p_{\text{prod}}(\mathbf{x} \mid y) = p_{\text{ent}}(\mathbf{x} \mid y).
$$

Si $\pi$ y $\pi^\prime$ son las proporciones de la clase positiva en entrenamiento y en producción, y $\hat{p}$ es la probabilidad que el modelo estima con la proporción de entrenamiento, la probabilidad correcta en producción es

$$
\hat{p}_{\text{nueva}} = \frac{\hat{p}\,\frac{\pi^\prime}{\pi}}{\hat{p}\,\frac{\pi^\prime}{\pi} + (1 - \hat{p})\,\frac{1 - \pi^\prime}{1 - \pi}}.
$$

Si $\pi^\prime$ se desconoce, se estima sin etiquetas a partir de la proporción de alertas en producción, $q$, y de la sensibilidad $s$ y la especificidad $e$ medidas en validación:

$$
\hat{\pi}^\prime = \frac{q - (1 - e)}{s - (1 - e)}.
$$
:::

:::nota[Qué significa cada símbolo]
- $y$: clase; $\mathbf{x}$: entradas.
- $p(y)$: proporción de cada clase; $p(\mathbf{x} \mid y)$: aspecto de los casos dentro de cada clase.
- $\pi$, $\pi^\prime$: proporción de positivos en entrenamiento y en producción.
- $\hat{p}$: probabilidad de clase positiva que da el modelo; $\hat{p}_{\text{nueva}}$: probabilidad corregida.
- $q$: proporción de casos que el modelo marca como positivos en producción.
- $s$, $e$: sensibilidad y especificidad del modelo, que no cambian bajo este supuesto.
- $\hat{\pi}^\prime$: estimación de la nueva proporción.
:::

## Cómo usar la visualización

Llegan pacientes de producción y se acumulan en el histograma del resultado de la prueba, separados en enfermos y sanos; la forma de cada grupo es la misma que al entrenar, pero los enfermos son menos. Las barras comparan la proporción real de enfermos con el promedio de las probabilidades del modelo, sin corregir y corregidas. Las lecturas incluyen la precisión de las alertas, los casos con probabilidad de al menos 0.5.

Experimentos sugeridos: con intensidad 2, comparar el promedio sin corregir con la proporción real; activar la corrección y observar que coinciden y que la precisión sube; con intensidad 0, comprobar que la corrección no hace nada.

## Ejemplo

El modelo se entrenó con $\pi = 0.5$ y en primavera $\pi^\prime = 0.2$.

1. Un paciente recibe $\hat{p} = 0.7$. Razones: $\frac{\pi^\prime}{\pi} = 0.4$ y $\frac{1 - \pi^\prime}{1 - \pi} = 1.6$.
2. Probabilidad corregida: $\frac{0.7 \times 0.4}{0.7 \times 0.4 + 0.3 \times 1.6} = \frac{0.28}{0.76} = 0.368$.
3. En 2000 pacientes de primavera, el promedio de $\hat{p}$ sin corregir es 0.334 cuando la proporción real es 0.197; corregido es 0.201.
4. Sin corregir, el modelo marca 584 alertas con precisión 0.563; corregido, marca 321 con precisión 0.773.
5. Estimación de $\pi^\prime$ sin etiquetas: con $s = e = 0.84$ y $q = 584/2000 = 0.292$, $\hat{\pi}^\prime = \frac{0.292 - 0.16}{0.84 - 0.16} = 0.194$.

:::figura[Con la corrección activada, el promedio de las probabilidades coincide con la proporción real de enfermos y la precisión de las alertas sube.]{componente="DatasetProblemsViz"}
```yaml
modo: cambio
tipo: etiquetas
intensidad: 2
corregir: true
```
:::

## Propiedades

- **La sensibilidad y la especificidad no cambian.** Dependen de $p(\mathbf{x} \mid y)$, que se conserva; lo que cambia es la precisión, que depende de la proporción.
- **La exactitud puede quedar casi igual.** Si la regla comete errores parecidos en ambas clases, la exactitud apenas se mueve mientras la precisión cae.
- **Corregir sube la precisión y baja la sensibilidad** con el mismo umbral, porque las probabilidades bajan y menos casos lo superan; si se quiere conservar la sensibilidad, se ajusta el umbral.

:::figura[Intensidad 3, con cerca de 4 % de enfermos: sin corregir, el modelo estima 25 % y menos de una de cada cinco alertas es correcta.]{componente="DatasetProblemsViz"}
```yaml
modo: cambio
tipo: etiquetas
intensidad: 3
```
:::

## Errores comunes

- **Reentrenar cuando basta con corregir.** Si el supuesto se cumple, la fórmula de Bayes da las probabilidades exactas sin datos etiquetados nuevos.
- **Aplicar la corrección cuando cambió el aspecto de las clases.** Si llegó una variante del virus con otros síntomas, $p(\mathbf{x} \mid y)$ cambió; en general eso también cambia $p(y \mid \mathbf{x})$, y el caso es una [[deriva-de-concepto]].
- **Leer la precisión de validación como si valiera en producción.** Con otra proporción, la misma prueba tiene otra precisión, como en la [[tasa-base-y-falacia-de-la-tasa-base]].

:::figura[Error de no corregir: con intensidad 1, el modelo estima 41 % de enfermos cuando hay 35 %.]{componente="DatasetProblemsViz"}
```yaml
modo: cambio
tipo: etiquetas
intensidad: 1
```
:::

## Conexiones

Es uno de los casos del [[cambio-en-la-distribucion-de-datos]]. La corrección es el [[teorema-de-bayes]] con una nueva probabilidad previa, la misma que se aplica tras el [[submuestreo-y-sobremuestreo]]. Su efecto sobre la precisión es la [[tasa-base-y-falacia-de-la-tasa-base]] y el de las [[pruebas-diagnosticas]]. Contrasta con el [[cambio-de-covariables]], donde lo que se conserva es $p(y \mid \mathbf{x})$.

## Formulario

:::formula[Corrección por nueva proporción]
$$
\hat{p}_{\text{nueva}} = \frac{\hat{p}\,\frac{\pi^\prime}{\pi}}{\hat{p}\,\frac{\pi^\prime}{\pi} + (1 - \hat{p})\,\frac{1 - \pi^\prime}{1 - \pi}}
$$

- $\hat{p}$: probabilidad del modelo; $\hat{p}_{\text{nueva}}$: probabilidad corregida.
- $\pi$, $\pi^\prime$: proporción de positivos en entrenamiento y en producción.
:::

:::formula[Estimación de la nueva proporción]
$$
\hat{\pi}^\prime = \frac{q - (1 - e)}{s - (1 - e)}
$$

- $q$: proporción de alertas en producción.
- $s$, $e$: sensibilidad y especificidad del modelo.
:::

:::formula[Precisión con la nueva proporción]
$$
\text{precisión} = \frac{s\,\pi^\prime}{s\,\pi^\prime + (1 - e)(1 - \pi^\prime)}
$$

- $s$, $e$: sensibilidad y especificidad; $\pi^\prime$: proporción de positivos en producción.
:::

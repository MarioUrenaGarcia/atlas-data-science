---
id: validacion-cruzada-anidada
titulo: Validación cruzada anidada
titulo_en: Nested cross-validation
alias:
  - doble validación cruzada
  - validación cruzada interna y externa
modulo: 13
submodulo: '13.2'
orden: 29
nivel: basico
prerrequisitos:
  - validacion-cruzada-k-fold
relaciones:
  - tipo: relacionado
    id: busqueda-en-rejilla-de-hiperparametros
etiquetas:
  - selección de hiperparámetros
  - sesgo optimista
  - bucle interno
  - bucle externo
  - evaluación honesta
resumen: >
  Validación cruzada dentro de otra: el bucle interno elige los hiperparámetros con los datos de entrenamiento
  y el externo evalúa ese procedimiento completo en datos que no participaron en la elección.
formula: '\text{CV}_{\text{anidada}} = \frac{1}{K}\sum_{j=1}^{K} \widehat{\text{err}}_j\big(\hat d_j\big), \qquad \hat d_j = \arg\min_{d} \text{CV}^{\text{interna}}_{-j}(d)'
visualizacion:
  componente: CrossValidationViz
  parametros:
    modo: anidada
    valores:
      n: 40
      ruido: 0.4
    casos:
      - nombre: 'Elegir el grado con pocos datos'
        descripcion: 'Con 40 datos, el error reportado sin anidar es el mínimo de muchas estimaciones ruidosas y suele salir menor que el error real.'
        valores: {n: 40, ruido: 0.4}
      - nombre: 'Más datos'
        descripcion: 'Con 150 datos las estimaciones son más estables y la diferencia entre la estimación anidada y la que no anida se reduce.'
        valores: {n: 150, ruido: 0.4}
      - nombre: 'Mucho ruido'
        descripcion: 'Con ruido 0.8 las estimaciones de cada grado son muy ruidosas y elegir la menor es todavía más optimista.'
        valores: {n: 40, ruido: 0.8}
referencias:
  - clave: hastie-esl
  - clave: james-isl
publicado: true
---

## Intuición

Un analista prueba polinomios de grado 0 a 12 con validación cruzada y elige el que tiene menor error estimado. Luego reporta ese error como el desempeño esperado del modelo. Hay un problema: eligió el grado precisamente porque su estimación salió baja, y parte de lo bajo puede ser suerte. El mínimo de trece estimaciones ruidosas tiende a ser menor que el error verdadero del grado elegido, igual que el mejor de trece tiradores al azar parece mejor de lo que es.

La validación cruzada anidada separa las dos tareas. Un bucle externo divide los datos en pliegues. Para cada pliegue externo, se toma el resto de los datos y se repite ahí dentro, con su propia validación cruzada, toda la búsqueda del mejor grado. El grado elegido se entrena con esa parte y se evalúa en el pliegue externo, que no participó en ninguna decisión. El promedio de los errores externos estima el desempeño del procedimiento completo: elegir el grado y entrenar.

El costo es entrenar muchísimos modelos, pero es la manera honesta de reportar el error cuando la selección del modelo forma parte del método.

## Definición

:::definicion[Validación cruzada anidada]
Se dividen los datos en $K$ pliegues externos $F_1, \dots, F_K$. Para cada $j$:

1. Con los datos fuera de $F_j$, se hace una validación cruzada interna para cada valor candidato $d$ del hiperparámetro y se elige $\hat d_j = \arg\min_d \text{CV}^{\text{interna}}_{-j}(d)$.
2. Se entrena el modelo con $\hat d_j$ usando todos los datos fuera de $F_j$ y se calcula su error $\widehat{\text{err}}_j(\hat d_j)$ en $F_j$.

La estimación es $\text{CV}_{\text{anidada}} = \frac{1}{K}\sum_{j=1}^{K} \widehat{\text{err}}_j(\hat d_j)$.
:::

:::nota[Qué representa cada elemento]
- $d$ = el hiperparámetro que se elige, aquí el grado del polinomio.
- $\hat d_j$ = el grado elegido usando solo los datos fuera del pliegue externo $j$.
- $\widehat{\text{err}}_j(\hat d_j)$ = el error de ese modelo en datos que no influyeron en su elección.
:::

:::nota[Qué hace cada parámetro]
- **$n$, tamaño de la muestra:** si aumenta, las estimaciones de cada grado son más estables y la diferencia entre la estimación anidada y la que no anida se reduce.
- **$\sigma$, ruido:** si aumenta, las estimaciones son más ruidosas y el optimismo de elegir la menor crece.
:::

:::nota[Qué significa cada símbolo]
- $K$: número de pliegues externos; $F_j$: pliegue externo $j$; $d$: valor candidato del hiperparámetro.
- $\text{CV}^{\text{interna}}_{-j}(d)$: validación cruzada interna con los datos fuera de $F_j$; $\hat d_j$: valor elegido; $\widehat{\text{err}}_j$: error externo.
:::

## Cómo usar la visualización

Cada fila es un pliegue externo, rotulado con el grado que eligió su validación interna; las celdas naranjas son los datos de prueba externa. A la derecha está el error externo de cada pliegue. El panel compara tres números: el error que se reportaría sin anidar, el mínimo de la validación cruzada con todos los datos; la estimación anidada; y el error real del modelo elegido, medido en 400 datos nuevos. La reproducción recorre los pliegues externos.

Observa qué grado elige cada pliegue: no siempre es el mismo. Compara el error sin anidar con el real. Cambia la semilla varias veces y observa que el error sin anidar queda con frecuencia por debajo del real.

## Ejemplo

Se comparan tres modelos A, B y C con validación cruzada; sus errores verdaderos son iguales, 0.20, pero las estimaciones tienen ruido.

1. Las estimaciones salen $0.22$, $0.17$ y $0.21$. Se elige B y se reportaría $0.17$.
2. El error verdadero de B es $0.20$: el reporte es optimista por $0.03$, solo por haber elegido el mínimo.
3. Con trece candidatos en lugar de tres, el mínimo de las estimaciones tiende a quedar todavía más abajo del valor verdadero.
4. En la versión anidada, cada pliegue externo repite la elección sin ver sus propios datos y evalúa el elegido en ellos; un pliegue puede elegir B y otro C.
5. El promedio de esos errores externos estima el error de "elegir con validación cruzada y entrenar", sin el sesgo del mínimo.

:::figura[Mucho ruido: con ruido 0.8 las estimaciones de cada grado varían mucho y la diferencia entre el error sin anidar y el error real suele crecer.]{componente="CrossValidationViz"}
```yaml
modo: anidada
valores:
  n: 40
  ruido: 0.8
```
:::

## Propiedades

- **Estimación honesta del procedimiento:** evalúa la selección y el entrenamiento juntos, en datos que no influyeron en ninguno.
- **Optimismo del mínimo:** el mínimo de varias estimaciones ruidosas es, en promedio, menor que el error del candidato elegido.
- **Costo:** con $K$ pliegues externos, $k$ internos y $m$ candidatos, se entrenan del orden de $K\,k\,m$ modelos.
- **Elecciones variables:** los pliegues externos pueden elegir hiperparámetros distintos; eso muestra la inestabilidad de la selección.
- **El modelo final:** después se repite la selección con todos los datos para obtener el modelo que se usará.

:::figura[Más datos: con 150 datos las estimaciones de cada grado son más precisas y los pliegues externos tienden a elegir grados parecidos.]{componente="CrossValidationViz"}
```yaml
modo: anidada
semilla: 8
valores:
  n: 150
  ruido: 0.4
```
:::

## Errores comunes

- **Reportar la validación cruzada usada para elegir.** Es optimista; hace falta un bucle externo o un conjunto de prueba aparte.
- **Seleccionar variables fuera del bucle.** Si las variables se eligen con todos los datos, la información se filtra a los pliegues externos.
- **Esperar un único hiperparámetro de la anidada.** La validación anidada evalúa; para elegir el valor final se repite la búsqueda con todos los datos.
- **Usar pocos pliegues externos con pocos datos.** La estimación anidada también tiene varianza.

:::figura[Otra semilla: con datos distintos del mismo proceso cambian el grado elegido y los errores, pero la estimación anidada se mantiene cerca del error real.]{componente="CrossValidationViz"}
```yaml
modo: anidada
semilla: 3
valores:
  n: 40
  ruido: 0.4
```
:::

## Conexiones

Anida dos [[validacion-cruzada-k-fold|validaciones cruzadas k-fold]] para evaluar la elección de hiperparámetros que se hace con la [[busqueda-en-rejilla-de-hiperparametros|búsqueda en rejilla]] u otros métodos. Corrige el optimismo que aparece cuando se usa la [[minimizacion-del-riesgo-empirico]] para elegir entre modelos, y es la forma honesta de medir la [[generalizacion]] de todo el procedimiento.

## Formulario

:::formula[Elección interna]
$$
\hat d_j = \arg\min_{d} \text{CV}^{\text{interna}}_{-j}(d)
$$

- $d$: valor candidato; $\text{CV}^{\text{interna}}_{-j}$: validación cruzada con los datos fuera del pliegue externo $j$.
:::

:::formula[Estimación anidada]
$$
\text{CV}_{\text{anidada}} = \frac{1}{K}\sum_{j=1}^{K} \widehat{\text{err}}_j\big(\hat d_j\big)
$$

- $K$: pliegues externos; $\widehat{\text{err}}_j(\hat d_j)$: error en el pliegue $j$ del modelo elegido sin él.
:::

:::formula[Costo]
$$
\text{modelos entrenados} \approx K\,(k\,m + 1)
$$

- $k$: pliegues internos; $m$: valores candidatos; el $+1$ es el reentrenamiento con el valor elegido.
:::

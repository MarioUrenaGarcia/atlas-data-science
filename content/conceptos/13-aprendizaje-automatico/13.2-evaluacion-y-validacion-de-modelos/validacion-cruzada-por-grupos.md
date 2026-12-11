---
id: validacion-cruzada-por-grupos
titulo: Validación cruzada por grupos
titulo_en: Group cross-validation
alias:
  - group k-fold
  - validación cruzada agrupada
  - dejar un grupo fuera
modulo: 13
submodulo: '13.2'
orden: 30
nivel: basico
prerrequisitos:
  - validacion-cruzada-k-fold
relaciones:
  - tipo: relacionado
    id: validacion-cruzada-estratificada
etiquetas:
  - datos agrupados
  - fuga de información
  - pacientes
  - medidas repetidas
  - validación
resumen: >
  Variante de la validación cruzada que asigna grupos completos, como todos los registros de un paciente,
  a un mismo pliegue. Evita que el modelo se evalúe con casos casi idénticos a los que vio al entrenar.
formula: 'g(i) = g(i'') \;\Rightarrow\; i \text{ e } i'' \text{ en el mismo pliegue}'
visualizacion:
  componente: CrossValidationViz
  parametros:
    modo: grupos
    semilla: 122
    valores:
      pacientes: 15
      mediciones: 4
      efecto: 0.8
      grupos: 0
    casos:
      - nombre: 'Mediciones repetidas de pacientes'
        descripcion: 'Con pliegues al azar, las mediciones de un paciente quedan en entrenamiento y validación, y el error estimado sale menor que el de pacientes nuevos.'
        valores: {pacientes: 15, mediciones: 4, efecto: 0.8, grupos: 0}
      - nombre: 'Pacientes parecidos'
        descripcion: 'Si la variación entre pacientes es casi nula, los grupos dejan de importar y las dos estimaciones se parecen.'
        valores: {pacientes: 15, mediciones: 4, efecto: 0.05, grupos: 0}
referencias:
  - clave: hastie-esl
  - clave: kohavi
publicado: true
---

## Intuición

Un hospital tiene cuatro mediciones de cada uno de quince pacientes y quiere un modelo que prediga la respuesta a un tratamiento en pacientes nuevos. Cada paciente tiene su propia forma de responder, que ninguna variable explica. Si la validación cruzada reparte las mediciones al azar, casi siempre habrá mediciones del mismo paciente en entrenamiento y en validación. El modelo puede reconocer al paciente, por ejemplo por su edad, y copiar su respuesta de otra medición. Eso funciona en la validación, pero no con un paciente nuevo, al que nunca vio.

La validación cruzada por grupos impide esa trampa: todas las mediciones de un paciente van al mismo pliegue. Así, cuando un pliegue se usa para validar, el modelo enfrenta pacientes que no conoce, igual que en la práctica. El error estimado suele ser mayor que con pliegues al azar, y es el correcto para la pregunta que interesa.

El mismo problema aparece con varias fotos de la misma persona, varias ventas de la misma tienda o varios días del mismo sensor: siempre que los casos se agrupan y el modelo se usará en grupos nuevos.

## Definición

:::definicion[Validación cruzada por grupos]
Cada caso $i$ tiene una etiqueta de grupo $g(i)$. Los grupos distintos se reparten al azar entre los $k$ pliegues, y cada caso va al pliegue de su grupo:
$$
g(i) = g(i') \;\Rightarrow\; i \text{ e } i' \text{ quedan en el mismo pliegue}.
$$
Después se procede como en la validación cruzada k-fold. Si cada grupo es un pliegue, se llama dejar un grupo fuera.
:::

:::nota[Qué representa cada elemento]
- $g(i)$ = el paciente al que pertenece la medición $i$.
- La condición = un paciente nunca aparece a la vez en entrenamiento y validación.
- El error en pacientes nuevos = lo que se quiere estimar.
:::

:::nota[Qué hace cada parámetro]
- **Pliegues por paciente:** si se activa, la estimación deja de beneficiarse de reconocer pacientes y se acerca al error en pacientes nuevos.
- **$\tau$, variación entre pacientes:** si aumenta, reconocer al paciente da más ventaja y la diferencia entre ambas estimaciones crece; si es casi cero, los grupos dejan de importar.
- **$m$, mediciones por paciente:** si aumenta, es más probable que un paciente quede repartido entre entrenamiento y validación con pliegues al azar.
- **$G$, pacientes:** con pocos pacientes, la estimación por grupos tiene más varianza.
:::

:::nota[Qué significa cada símbolo]
- $g(i)$: grupo del caso $i$; $k$: número de pliegues; $i$, $i'$: dos casos cualesquiera.
- $\tau$: desviación del efecto propio de cada paciente; $m$: mediciones por paciente; $G$: número de pacientes.
:::

## Cómo usar la visualización

Cada fila es un pliegue y cada columna una medición; la franja inferior distingue con colores a los pacientes contiguos. Las barras de la derecha dan el error de validación de cada pliegue con un modelo de vecino más cercano que usa la dosis y la edad del paciente. El panel compara tres números: la validación cruzada al azar, la validación por pacientes y el error real en 60 pacientes nuevos. El interruptor cambia la forma de asignar los pliegues.

Con pliegues al azar, observa que las celdas naranjas de un pliegue mezclan colores de pacientes que también están en entrenamiento. Activa el interruptor y observa que cada pliegue toma pacientes completos. Compara las dos estimaciones con el error en pacientes nuevos.

## Ejemplo

Un paciente tiene cuatro mediciones con respuestas $5.1$, $5.3$, $4.9$ y $5.2$, mientras el promedio de la población a esas dosis es 4.

1. Con pliegues al azar, si la medición de $5.3$ cae en validación y las otras tres en entrenamiento, el vecino más cercano por edad es otra medición del mismo paciente y predice algo cercano a 5.1: error al cuadrado $0.04$.
2. Con pliegues por paciente, las cuatro mediciones caen juntas en validación; el vecino más cercano es otro paciente, que predice algo cercano a 4: error al cuadrado $1.69$.
3. Un paciente nuevo se parece al caso 2: nadie lo ha visto antes.
4. Promediado sobre todos, la validación al azar subestima el error real y la validación por grupos lo estima bien.
5. Con 15 pacientes y 5 pliegues por grupos, cada pliegue tiene 3 pacientes completos, 12 mediciones.

:::figura[Pliegues por paciente: cada pliegue toma pacientes completos y la estimación queda más cerca del error en pacientes nuevos que la de pliegues al azar.]{componente="CrossValidationViz"}
```yaml
modo: grupos
semilla: 4
valores:
  pacientes: 15
  mediciones: 4
  efecto: 0.8
  grupos: 1
```
:::

## Propiedades

- **Evita la fuga de información:** ningún grupo aporta datos al entrenamiento y a la validación a la vez.
- **Estimación para grupos nuevos:** responde a la pregunta correcta cuando el modelo se usará con pacientes, tiendas o personas distintas.
- **Pliegues desiguales:** si los grupos tienen tamaños distintos, los pliegues también.
- **Varianza:** con pocos grupos, la estimación es más variable que la de pliegues al azar.
- **Combinable:** existen versiones estratificadas por grupos, que además equilibran las clases.

:::figura[Pacientes parecidos: con variación entre pacientes casi nula, reconocer al paciente no ayuda y las dos estimaciones se parecen.]{componente="CrossValidationViz"}
```yaml
modo: grupos
semilla: 30
valores:
  pacientes: 15
  mediciones: 4
  efecto: 0.05
  grupos: 0
```
:::

## Errores comunes

- **Ignorar la estructura de grupos.** Es una de las causas más comunes de resultados demasiado buenos en salud, visión por computadora y comercio.
- **Agrupar por la variable equivocada.** Hay que agrupar por la unidad con la que se usará el modelo: si se usará en hospitales nuevos, se agrupa por hospital.
- **Usar grupos con datos en el tiempo sin respetar el orden.** Si se predice el futuro, además de agrupar hay que validar con datos posteriores.
- **Pensar que más mediciones por paciente siempre ayudan.** Mejoran el entrenamiento, pero no reemplazan a pacientes distintos.

:::figura[Muchas mediciones por paciente: con 8 mediciones cada paciente queda casi siempre repartido entre entrenamiento y validación con pliegues al azar, y la estimación al azar queda muy por debajo del error en pacientes nuevos.]{componente="CrossValidationViz"}
```yaml
modo: grupos
semilla: 20
valores:
  pacientes: 15
  mediciones: 8
  efecto: 0.8
  grupos: 0
```
:::

## Conexiones

Modifica la [[validacion-cruzada-k-fold]] para datos agrupados, como la [[validacion-cruzada-estratificada]] la modifica para clases desbalanceadas. Evita una forma de [[sobreajuste-y-subajuste|sobreajuste]] que la validación al azar no detecta y estima la [[generalizacion]] a grupos nuevos. La falta de [[independencia-de-eventos|independencia]] entre casos de un mismo grupo es la razón de fondo.

## Formulario

:::formula[Restricción de grupos]
$$
g(i) = g(i') \;\Rightarrow\; \text{pliegue}(i) = \text{pliegue}(i')
$$

- $g(i)$: grupo del caso $i$; todos los casos de un grupo comparten pliegue.
:::

:::formula[Estimación por grupos]
$$
\text{CV}_{\text{grupos}} = \frac{1}{k}\sum_{j=1}^{k} \frac{1}{|F_j|}\sum_{i \in F_j} L\big(y_i, \hat f_{-j}(\mathbf{x}_i)\big)
$$

- $F_j$: casos de los grupos asignados al pliegue $j$; $\hat f_{-j}$: modelo entrenado sin esos grupos; $L$: pérdida.
:::

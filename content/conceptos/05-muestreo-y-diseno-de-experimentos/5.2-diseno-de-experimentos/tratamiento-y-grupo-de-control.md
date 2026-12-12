---
id: tratamiento-y-grupo-de-control
titulo: Tratamiento y grupo de control
titulo_en: Treatment and control group
alias:
  - grupo control
  - grupo testigo
  - grupo experimental
modulo: 5
submodulo: '5.2'
orden: 3
nivel: intermedio
prerrequisitos:
  - estudios-observacionales-vs-experimentales
relaciones:
  - tipo: relacionado
    id: unidades-experimentales-y-unidades-de-observacion
etiquetas:
  - diseño de experimentos
  - comparación
  - efecto causal
  - antes y después
resumen: >
  El tratamiento es la condición cuyo efecto se quiere medir; el grupo de control recibe todo lo demás
  igual, pero sin el tratamiento. La comparación con el control separa el efecto de los cambios que
  habrían ocurrido de todos modos.
formula: '\hat{\tau} = (\bar{y}_{T,\text{después}} - \bar{y}_{T,\text{antes}}) - (\bar{y}_{C,\text{después}} - \bar{y}_{C,\text{antes}})'
visualizacion:
  componente: TrialSimulator
  parametros:
    modo: control
    porBrazo: 40
    efecto: 3
    tendencia: 5
    ruido: 6
    base: 60
    momentos: [Inicio del semestre, Fin del semestre]
    variable: Calificación de matemáticas
    unidad: puntos
    repeticiones: 300
referencias:
  - clave: montgomery-doe
    capitulo: '1'
publicado: true
---

## Intuición

Una escuela ofrece tutorías de matemáticas a 40 alumnos y al final del semestre sus calificaciones subieron 8 puntos. ¿Funcionaron las tutorías? No se puede saber con ese dato. A lo largo de un semestre los alumnos aprenden, maduran y se acostumbran a los exámenes; quizá habrían subido 5 puntos sin tutoría. El aumento observado mezcla el efecto de las tutorías con todo lo demás que cambió entre el inicio y el final.

El **grupo de control** resuelve el problema: otros 40 alumnos, asignados al azar, que viven el mismo semestre pero sin tutorías. Lo que cambie en ellos es lo que habría cambiado sin el tratamiento. La diferencia entre lo que mejoró el **grupo de tratamiento** y lo que mejoró el control es el efecto atribuible a las tutorías. El control no es un grupo que "no hace nada": es un grupo al que le pasa exactamente lo mismo, salvo el tratamiento.

## Definición

:::definicion[Tratamiento y grupo de control]
Un **tratamiento** es una condición que el investigador aplica a las unidades experimentales para medir su efecto. El **grupo de control** recibe las mismas condiciones que el grupo tratado excepto el tratamiento: sin intervención, con un placebo o con el tratamiento estándar. El efecto del tratamiento se estima comparando ambos grupos.
:::

Si cada unidad se mide antes y después, y entre ambos momentos todos experimentan un cambio común $\gamma$ (tendencia, estación, aprendizaje), el grupo tratado cambia en promedio $\gamma + \tau$ y el control en $\gamma$. El cambio del grupo tratado por sí solo estima $\gamma + \tau$; la diferencia de cambios
$$
\hat{\tau} = (\bar{y}_{T,\text{después}} - \bar{y}_{T,\text{antes}}) - (\bar{y}_{C,\text{después}} - \bar{y}_{C,\text{antes}})
$$
estima $\tau$. Para que el control represente lo que habría pasado sin tratamiento, los grupos deben formarse por aleatorización y tratarse igual en todo lo demás.

:::nota[Qué significa cada símbolo]
- $\tau$: efecto del tratamiento.
- $\gamma$: cambio que ocurre a todas las unidades entre las dos mediciones.
- $\bar{y}_{T,\text{antes}}$, $\bar{y}_{T,\text{después}}$: medias del grupo tratado en cada momento.
- $\bar{y}_{C,\text{antes}}$, $\bar{y}_{C,\text{después}}$: medias del grupo de control.
- $\hat{\tau}$: estimación del efecto con grupo de control.
:::

## Cómo usar la visualización

Las líneas delgadas unen la calificación de cada alumno al inicio y al final del semestre; las gruesas unen las medias de cada grupo. El encabezado resta el cambio del control al cambio del grupo tratado. El histograma acumula esa diferencia en 300 estudios repetidos, y la línea negra muestra lo que se estimaría mirando solo el cambio del grupo tratado.

Experimentos sugeridos:

- Observa que el grupo de control también mejora: ese aumento no se debe a las tutorías.
- Compara los histogramas: sin control, las estimaciones se centran cerca de 8; con control, cerca de 3.
- Lleva el cambio común a 0: las dos estimaciones coinciden en promedio, pero la que usa control sigue siendo la única válida sin saber de antemano que el cambio común es nulo.

## Ejemplo

Un programa de tutorías se aplica a 40 alumnos elegidos al azar; otros 40 forman el control.

1. Grupo tratado: media de 60.4 al inicio y 68.6 al final; cambio de 8.2 puntos.
2. Grupo de control: media de 59.8 al inicio y 64.9 al final; cambio de 5.1 puntos.
3. Efecto estimado: $\hat{\tau} = 8.2 - 5.1 = 3.1$ puntos.
4. Sin grupo de control se habría atribuido a las tutorías toda la mejora de 8.2 puntos, casi el triple de su efecto.

:::figura[Una campaña de ahorro de agua en 50 hogares, comparada con 50 hogares de control: en temporada de lluvias el consumo baja en todos, y solo la diferencia entre grupos mide el efecto de la campaña.]{componente="TrialSimulator"}
```yaml
modo: control
porBrazo: 50
efecto: -1.5
tendencia: -4
ruido: 5
base: 18
momentos: [Antes de la campaña, Después de la campaña]
variable: Consumo de agua
unidad: m³ por semana
repeticiones: 300
```
:::

## Propiedades

- **El control absorbe todos los cambios comunes**: tendencias, estaciones, regresión a la media y efectos de ser medido.
- **La comparación requiere grupos comparables al inicio**, lo que se logra asignando al azar.
- **El tipo de control define la pregunta**: contra no hacer nada se mide el efecto total; contra un placebo, el efecto específico; contra el tratamiento estándar, la ventaja del nuevo.
- **Un control no agrega sesgo**: si no hay cambio común, la estimación con control sigue centrada en el efecto, aunque es algo más variable.

:::figura[Propiedad sin cambio común: si las calificaciones no cambiaran por sí solas, ambas estimaciones estarían centradas en el efecto de 3 puntos; la del control es un poco más dispersa porque resta un segundo promedio.]{componente="TrialSimulator"}
```yaml
modo: control
porBrazo: 40
efecto: 3
tendencia: 0
ruido: 6
base: 60
momentos: [Inicio del semestre, Fin del semestre]
variable: Calificación de matemáticas
unidad: puntos
repeticiones: 300
```
:::

:::figura[Propiedad del tipo de control: frente a pacientes sin tratamiento, la mejoría por recibir algo y las expectativas se suman al efecto; un control con placebo y doble ciego deja solo el efecto específico.]{componente="TrialSimulator"}
```yaml
modo: cegamiento
cegamiento: abierto
control: ninguno
porBrazo: 60
efecto: 1
placebo: 2
expectativa: 1.5
evaluador: 0.5
ruido: 2
variable: Reducción del dolor
unidad: puntos
repeticiones: 300
```
:::

## Errores comunes

- **Comparar antes y después sin control.** Toda mejora natural se atribuye al tratamiento.
- **Usar como control a quienes rechazaron el tratamiento.** Los que rechazan suelen ser distintos de los que aceptan; el grupo deja de ser comparable.
- **Tratar al control de forma distinta** en algo más que el tratamiento, por ejemplo midiéndolo en otro momento o con otro evaluador.

:::figura[Error de usar como control a quienes rechazaron el tratamiento: en un programa de tutorías, aceptan sobre todo los estudiantes más motivados. La comparación con quienes lo rechazaron mezcla el efecto del programa con la motivación y lo exagera; con sorteo, la estimación se centra en el efecto real.]{componente="TrialSimulator"}
```yaml
modo: observacional
diseno: observacional
n: 300
efecto: 3
confusor:
  nombre: Motivación previa
  efectoRespuesta: 4
  efectoTratamiento: 1.5
ruido: 5
base: 70
tratamiento: Aceptaron
control: Rechazaron
variable: Calificación final
unidad: puntos
repeticiones: 300
```
:::

## Conexiones

El grupo de control es la herramienta que convierte una comparación en un [[estudios-observacionales-vs-experimentales|experimento]]. Se forma por aleatorización entre [[unidades-experimentales-y-unidades-de-observacion|unidades experimentales]] y, en ensayos clínicos, suele recibir un placebo con cegamiento. La resta de cambios entre grupos reaparece en la experimentación en línea y en el método de diferencias en diferencias.

## Formulario

:::formula[Efecto con grupo de control y mediciones antes y después]
$$
\hat{\tau} = (\bar{y}_{T,\text{después}} - \bar{y}_{T,\text{antes}}) - (\bar{y}_{C,\text{después}} - \bar{y}_{C,\text{antes}})
$$

- $\hat{\tau}$: efecto estimado del tratamiento.
- $\bar{y}_{T,\text{antes}}$, $\bar{y}_{T,\text{después}}$: medias del grupo tratado antes y después.
- $\bar{y}_{C,\text{antes}}$, $\bar{y}_{C,\text{después}}$: medias del control antes y después.
:::

:::formula[Lo que estima el cambio sin control]
$$
\mathbb{E}[\bar{y}_{T,\text{después}} - \bar{y}_{T,\text{antes}}] = \gamma + \tau
$$

- $\mathbb{E}[\cdot]$: esperanza; $\bar{y}_{T,\text{antes}}$, $\bar{y}_{T,\text{después}}$: medias del grupo tratado antes y después.
- $\gamma$: cambio común a todas las unidades; $\tau$: efecto del tratamiento.
:::

:::formula[Efecto con control solo al final]
$$
\hat{\tau} = \bar{y}_{T} - \bar{y}_{C}
$$

- $\hat{\tau}$: efecto estimado; $\bar{y}_{T}$, $\bar{y}_{C}$: medias finales del grupo tratado y del control.
- Válido cuando los grupos se forman al azar y se miden al mismo tiempo.
:::

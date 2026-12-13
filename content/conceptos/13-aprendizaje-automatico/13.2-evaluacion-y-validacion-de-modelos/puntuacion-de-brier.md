---
id: puntuacion-de-brier
titulo: Puntuación de Brier
titulo_en: Brier score
alias:
  - error cuadrático de probabilidades
  - Brier
modulo: 13
submodulo: '13.2'
orden: 14
nivel: basico
prerrequisitos:
  - perdida-logaritmica
relaciones:
  - tipo: relacionado
    id: calibracion-y-diagrama-de-confiabilidad
etiquetas:
  - pronóstico probabilístico
  - error cuadrático
  - regla de puntuación
  - meteorología
  - calibración
resumen: >
  Error cuadrático medio entre las probabilidades predichas y los resultados, codificados como 0 y 1. Evalúa
  pronósticos probabilísticos con una escala acotada entre 0 y 1.
formula: '\text{BS} = \frac{1}{n}\sum_{i=1}^{n} (\hat p_i - y_i)^2, \qquad \text{BSS} = 1 - \frac{\text{BS}}{\text{BS}_{\text{ref}}}'
visualizacion:
  componente: MetricThreshold
  parametros:
    modo: calibracion
    modelo: subconfiado
    valores:
      n: 2000
      bins: 10
    casos:
      - nombre: 'Pronóstico tímido'
        descripcion: 'Un modelo que nunca se atreve a dar probabilidades extremas tiene una puntuación de Brier peor que uno calibrado, aunque ordene igual.'
        valores: {n: 2000, bins: 10}
      - nombre: 'Intervalos gruesos'
        descripcion: 'Con 5 intervalos el diagrama es más estable, aunque muestra menos detalle de dónde falla la calibración.'
        valores: {n: 2000, bins: 5}
      - nombre: 'Intervalos finos'
        descripcion: 'Con 20 intervalos y pocos casos por intervalo, los puntos del diagrama se vuelven ruidosos.'
        valores: {n: 2000, bins: 20}
referencias:
  - clave: murphy
  - clave: degroot
publicado: true
---

## Intuición

La puntuación de Brier nació para evaluar pronósticos del tiempo. Cada día, el pronóstico dio una probabilidad de lluvia y después llovió o no. Si se codifica la lluvia como 1 y su ausencia como 0, el error de ese día es la diferencia entre la probabilidad anunciada y lo que pasó, y la puntuación de Brier es el promedio de esos errores al cuadrado. Es el error cuadrático medio de siempre, aplicado a probabilidades.

Un pronóstico perfecto, que anuncia 1 cuando llueve y 0 cuando no, tiene puntuación 0. Un pronóstico que siempre dice 0.5 tiene puntuación 0.25, sin importar el clima. Un pronóstico que siempre se equivoca con total seguridad tiene puntuación 1. A diferencia de la pérdida logarítmica, la puntuación de Brier está acotada: un error muy seguro cuesta a lo más 1, así que es menos dura con los errores aislados.

Como su escala depende de qué tan frecuente es el evento, se suele comparar con un pronóstico de referencia, típicamente la frecuencia histórica, mediante la habilidad de Brier: qué fracción del error de referencia logra eliminar el modelo.

## Definición

:::definicion[Puntuación de Brier]
Para resultados $y_i \in \{0, 1\}$ y probabilidades predichas $\hat p_i$,
$$
\text{BS} = \frac{1}{n}\sum_{i=1}^{n} (\hat p_i - y_i)^2.
$$
La **habilidad de Brier** respecto a un pronóstico de referencia es $\text{BSS} = 1 - \text{BS}/\text{BS}_{\text{ref}}$; con la referencia constante $\pi$, la proporción de positivos, $\text{BS}_{\text{ref}} = \pi(1 - \pi)$.
:::

:::nota[Qué representa cada elemento]
- $\hat p_i$ = la probabilidad de lluvia anunciada el día $i$.
- $y_i$ = 1 si llovió, 0 si no.
- $(\hat p_i - y_i)^2$ = el error cuadrático de ese pronóstico.
:::

:::nota[Qué hace cada parámetro]
- **Modelo:** el sobreconfiado y el subconfiado tienen mayor puntuación de Brier que el calibrado, aunque ordenen los días igual.
- **Recalibración:** Platt o isotónica reducen la puntuación al corregir las probabilidades.
- **$B$, intervalos del diagrama:** solo cambian el diagrama de confiabilidad, no la puntuación.
:::

:::nota[Qué significa cada símbolo]
- $\text{BS}$: puntuación de Brier; $\text{BSS}$: habilidad de Brier; $\text{BS}_{\text{ref}}$: puntuación del pronóstico de referencia.
- $\hat p_i$: probabilidad predicha; $y_i$: resultado; $n$: número de casos; $\pi$: proporción de positivos.
:::

## Cómo usar la visualización

El diagrama de confiabilidad agrupa los casos por probabilidad predicha y marca, para cada grupo, la frecuencia observada; los puntos sobre la diagonal indican buena calibración. El panel da la puntuación de Brier, la pérdida logarítmica y el error de calibración, medidos en la mitad de los datos que no se usa para recalibrar. Los selectores eligen el modelo y la recalibración. La vista abre con todos los casos de evaluación; con el botón de reinicio, la reproducción los agrega por lotes y la puntuación se estabiliza.

Con el modelo subconfiado, observa que los puntos se alejan de la diagonal y anota la puntuación de Brier. Aplica Platt y observa cuánto baja. Compara la reducción con la de la pérdida logarítmica.

## Ejemplo

Cuatro días con pronósticos de lluvia $0.9$, $0.6$, $0.2$ y $0.7$; llovió los dos primeros días.

1. Errores al cuadrado: $(0.9 - 1)^2 = 0.01$, $(0.6 - 1)^2 = 0.16$, $(0.2 - 0)^2 = 0.04$ y $(0.7 - 0)^2 = 0.49$.
2. Puntuación de Brier: $(0.01 + 0.16 + 0.04 + 0.49)/4 = 0.175$.
3. Referencia: llovió la mitad de los días, $\pi = 0.5$, así que $\text{BS}_{\text{ref}} = 0.5 \cdot 0.5 = 0.25$.
4. Habilidad de Brier: $1 - 0.175/0.25 = 0.3$: el pronóstico elimina el 30 % del error de anunciar siempre la frecuencia histórica.
5. Si el cuarto día se hubiera anunciado $0.99$, su error sería $0.98$ y la puntuación $0.2975$; en la pérdida logarítmica ese mismo cambio habría costado mucho más.

:::figura[Recalibración del modelo subconfiado: con escalamiento de Platt los puntos se acercan a la diagonal y la puntuación de Brier baja.]{componente="MetricThreshold"}
```yaml
modo: calibracion
modelo: subconfiado
metodo: platt
valores:
  n: 2000
  bins: 10
```
:::

## Propiedades

- **Acotada:** está entre 0 y 1; el pronóstico constante 0.5 obtiene 0.25.
- **Regla de puntuación propia:** su valor esperado se minimiza reportando las probabilidades verdaderas.
- **Descomposición de Murphy:** se separa en fiabilidad, que mide la calibración, resolución, que mide cuánto se alejan los pronósticos de la frecuencia general en la dirección correcta, e incertidumbre, $\pi(1 - \pi)$, que solo depende del problema.
- **Menos dura que la logarítmica:** un error muy seguro cuesta a lo más 1.
- **Es un error cuadrático medio:** las mismas herramientas de la regresión sirven para analizarla.

:::figura[Modelo sobreconfiado: probabilidades exageradas hacia 0 y 1 también empeoran la puntuación de Brier respecto al modelo calibrado.]{componente="MetricThreshold"}
```yaml
modo: calibracion
modelo: sobreconfiado
valores:
  n: 2000
  bins: 10
```
:::

## Errores comunes

- **Compararla entre eventos de distinta frecuencia.** Un evento raro tiene puntuaciones bajas incluso con pronósticos malos; conviene usar la habilidad de Brier.
- **Confundirla con la exactitud.** No cuenta aciertos: mide la distancia de las probabilidades a los resultados.
- **Aplicarla a puntuaciones que no son probabilidades.** Requiere valores entre 0 y 1 con significado de probabilidad.
- **Pensar que una puntuación baja implica buena calibración.** Puede venir de buena resolución con calibración mediocre; la descomposición separa ambas cosas.

:::figura[Modelo calibrado: los puntos siguen la diagonal; su puntuación de Brier es la referencia contra la que se comparan los otros dos.]{componente="MetricThreshold"}
```yaml
modo: calibracion
modelo: calibrado
valores:
  n: 2000
  bins: 10
```
:::

## Conexiones

Es la versión cuadrática de la [[perdida-logaritmica]] y, como ella, evalúa probabilidades y no solo decisiones. Su término de fiabilidad es lo que muestra la [[calibracion-y-diagrama-de-confiabilidad|calibración]]. Es un error cuadrático medio, como la pérdida cuadrática de la [[funcion-de-perdida-en-aprendizaje-automatico|función de pérdida]], y su valor de referencia es la [[varianza]] de una [[distribucion-de-bernoulli]].

## Formulario

:::formula[Puntuación de Brier]
$$
\text{BS} = \frac{1}{n}\sum_{i=1}^{n} (\hat p_i - y_i)^2
$$

- $\hat p_i$: probabilidad predicha; $y_i$: resultado, 0 o 1; $n$: número de casos.
:::

:::formula[Habilidad de Brier]
$$
\text{BSS} = 1 - \frac{\text{BS}}{\text{BS}_{\text{ref}}}, \qquad \text{BS}_{\text{ref}} = \pi(1 - \pi)
$$

- $\pi$: proporción de positivos; la referencia es pronosticar siempre $\pi$.
:::

:::formula[Descomposición de Murphy]
$$
\text{BS} = \underbrace{\frac{1}{n}\sum_{b} n_b(\bar p_b - \bar y_b)^2}_{\text{fiabilidad}} - \underbrace{\frac{1}{n}\sum_{b} n_b(\bar y_b - \pi)^2}_{\text{resolución}} + \underbrace{\pi(1 - \pi)}_{\text{incertidumbre}}
$$

- $b$: grupo de pronósticos con el mismo valor; $n_b$: su tamaño; $\bar p_b$: pronóstico del grupo; $\bar y_b$: frecuencia observada en él.
:::

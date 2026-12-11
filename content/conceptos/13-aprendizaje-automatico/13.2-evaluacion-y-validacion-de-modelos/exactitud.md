---
id: exactitud
titulo: Exactitud
titulo_en: Accuracy
alias:
  - tasa de aciertos
  - accuracy
modulo: 13
submodulo: '13.2'
orden: 2
nivel: basico
prerrequisitos:
  - matriz-de-confusion
relaciones:
  - tipo: contrasta
    id: coeficiente-de-correlacion-de-matthews
etiquetas:
  - tasa de aciertos
  - clases desbalanceadas
  - paradoja de la exactitud
  - métricas
  - clasificación
resumen: >
  Proporción de casos clasificados correctamente. Es fácil de interpretar, pero con clases desbalanceadas
  puede ser alta aunque el modelo nunca detecte la clase rara.
formula: '\text{exactitud} = \frac{VP + VN}{VP + FN + FP + VN}'
visualizacion:
  componente: MetricThreshold
  parametros:
    modo: umbral
    metrica: exactitud
    valores:
      umbral: 2
      separacion: 1.5
      prevalencia: 0.02
      n: 2000
    casos:
      - nombre: 'Enfermedad rara'
        descripcion: 'Con 2 % de enfermos y umbral 2, la exactitud ronda 0.97 y se detecta menos de la mitad de los enfermos; no detectar a nadie daría 0.98.'
        valores: {umbral: 2, separacion: 1.5, prevalencia: 0.02, n: 2000}
      - nombre: 'Nunca alarmar'
        descripcion: 'Con umbral 6 el modelo nunca predice positivo: la exactitud es exactamente la proporción de sanos, 0.98.'
        valores: {umbral: 6, separacion: 1.5, prevalencia: 0.02, n: 2000}
      - nombre: 'Clases equilibradas'
        descripcion: 'Con 50 % de cada clase la exactitud sí refleja lo que el modelo distingue: el máximo queda a mitad de camino entre las dos clases.'
        valores: {umbral: 0.75, separacion: 1.5, prevalencia: 0.5, n: 2000}
referencias:
  - clave: james-isl
  - clave: murphy
publicado: true
---

## Intuición

La exactitud responde a la pregunta más simple sobre un clasificador: de cada cien casos, ¿en cuántos acierta? Es el cociente entre los aciertos, positivos y negativos, y el total. Por su sencillez suele ser la primera métrica que se reporta.

Su debilidad aparece cuando una clase es mucho más frecuente que la otra. Si solo el 2 % de los pacientes tiene una enfermedad, una "prueba" que siempre dice "sano" acierta en el 98 % de los casos. Su exactitud es altísima y no sirve para nada, porque nunca encuentra a un enfermo. Este fenómeno se conoce como la paradoja de la exactitud.

Por eso la exactitud debe compararse siempre con la de un clasificador trivial, el que predice la clase mayoritaria, y complementarse con métricas que miran cada clase por separado, como la sensibilidad o la precisión, o con métricas que corrigen el desbalance, como el coeficiente de Matthews.

## Definición

:::definicion[Exactitud]
Con las casillas de la matriz de confusión,
$$
\text{exactitud} = \frac{VP + VN}{VP + FN + FP + VN} = \frac{1}{n}\sum_{i=1}^{n} \mathbf{1}\{\hat y_i = y_i\}.
$$
Su complemento, $1 - \text{exactitud}$, es la tasa de error.
:::

La exactitud de referencia es la del clasificador que siempre predice la clase más frecuente: $\max(\pi, 1 - \pi)$, donde $\pi$ es la proporción de positivos.

:::nota[Qué representa cada elemento]
- $VP + VN$ = pacientes bien clasificados, enfermos detectados más sanos descartados.
- $n$ = todos los pacientes evaluados.
- $\max(\pi, 1 - \pi)$ = lo que se logra sin mirar ningún dato, apostando siempre por la clase mayoritaria.
:::

:::nota[Qué hace cada parámetro]
- **$\pi$, proporción de positivos:** si se aleja de 1/2, sube la exactitud del clasificador trivial y la métrica pierde capacidad de distinguir modelos.
- **$t$, umbral:** desplaza casos entre las columnas; la exactitud máxima no tiene por qué coincidir con el umbral más útil.
- **$d$, separación:** si aumenta, el modelo distingue mejor y la exactitud máxima sube.
:::

:::nota[Qué significa cada símbolo]
- $VP$, $VN$: verdaderos positivos y negativos; $FP$, $FN$: falsos positivos y negativos; $n$: total.
- $y_i$: clase real; $\hat y_i$: predicción; $\mathbf{1}\{\cdot\}$: indicadora; $\pi$: proporción de positivos.
:::

## Cómo usar la visualización

Los histogramas muestran las puntuaciones de sanos y enfermos; a la derecha del umbral se predice enfermo. La fórmula de arriba calcula la exactitud con las cuentas actuales y el panel la compara con la precisión, la sensibilidad y otras métricas. La matriz de confusión de abajo muestra de dónde salen los números. La reproducción recorre los umbrales de derecha a izquierda.

Carga la enfermedad rara y observa que la exactitud es alta aunque la sensibilidad sea baja. Lleva el umbral a 6 y comprueba que la exactitud es la proporción de sanos. Pasa a clases equilibradas y observa que ahora la exactitud sí cambia con lo que el modelo distingue.

## Ejemplo

Se evalúa una prueba en 1000 personas, 20 de ellas enfermas.

1. Prueba A, que siempre dice "sano": $VP = 0$, $FN = 20$, $FP = 0$, $VN = 980$. Exactitud $980/1000 = 0.98$.
2. Prueba B detecta a 16 de los 20 enfermos y da 60 falsas alarmas: $VP = 16$, $FN = 4$, $FP = 60$, $VN = 920$. Exactitud $(16 + 920)/1000 = 0.936$.
3. La prueba A tiene mayor exactitud, pero su sensibilidad es $0/20 = 0$; la de B es $16/20 = 0.8$.
4. La exactitud de referencia es $\max(0.02, 0.98) = 0.98$: ningún modelo que solo reduzca el error total parecerá mucho mejor que la prueba inútil.
5. Para un hospital, B es mucho más útil: las 60 falsas alarmas se resuelven con una segunda prueba, mientras que los enfermos que A deja pasar no reciben tratamiento.

:::figura[Nunca alarmar: con el umbral más allá de todas las puntuaciones, ningún caso se predice positivo y la exactitud es la proporción de sanos.]{componente="MetricThreshold"}
```yaml
modo: umbral
metrica: exactitud
valores:
  umbral: 6
  separacion: 1.5
  prevalencia: 0.02
  n: 2000
```
:::

## Propiedades

- **Rango:** entre 0 y 1; vale 1 solo si no hay errores.
- **Promedio ponderado:** $\text{exactitud} = \pi \cdot \text{sensibilidad} + (1 - \pi) \cdot \text{especificidad}$.
- **Dominada por la clase mayoritaria:** con $\pi$ pequeño, la exactitud depende casi solo de la especificidad.
- **Umbral óptimo:** si las probabilidades están calibradas, la exactitud se maximiza prediciendo positivo cuando la probabilidad supera 1/2.
- **Simétrica en los errores:** cuenta igual un falso positivo que un falso negativo, aunque cuesten distinto.

:::figura[Clases equilibradas: con 50 % de cada clase la exactitud tiene un máximo claro y cambia de verdad al mover el umbral.]{componente="MetricThreshold"}
```yaml
modo: umbral
metrica: exactitud
valores:
  umbral: 0.75
  separacion: 1.5
  prevalencia: 0.5
  n: 2000
```
:::

## Errores comunes

- **Reportar exactitud con clases desbalanceadas sin referencia.** Un 98 % puede ser exactamente lo que logra no hacer nada.
- **Usarla cuando los errores cuestan distinto.** Un falso negativo en un diagnóstico de cáncer no vale lo mismo que una falsa alarma.
- **Comparar exactitudes de conjuntos con distinta proporción de clases.** La misma prueba tiene exactitudes distintas en poblaciones con distinta prevalencia.
- **Concluir que una mejora pequeña es pequeña.** Pasar de 0.98 a 0.99 de exactitud puede significar detectar la mitad de los casos raros que antes se perdían.

:::figura[Exactitud engañosa: con 5 % de positivos y un umbral alto, la exactitud supera 0.95 mientras la sensibilidad es baja; compara ambos valores en el panel.]{componente="MetricThreshold"}
```yaml
modo: umbral
metrica: sensibilidad
valores:
  umbral: 2.5
  separacion: 2
  prevalencia: 0.05
  n: 2000
```
:::

## Conexiones

Se calcula con las casillas de la [[matriz-de-confusion]] y es un promedio de la [[sensibilidad-o-recall|sensibilidad]] y la [[especificidad]] ponderado por la proporción de cada clase. Para clases desbalanceadas se complementa con la [[precision]], el [[coeficiente-de-correlacion-de-matthews]] o la [[kappa-de-cohen]], que corrige el acuerdo esperado por azar. Es la [[media-aritmetica]] de los aciertos individuales.

## Formulario

:::formula[Exactitud]
$$
\text{exactitud} = \frac{VP + VN}{VP + FN + FP + VN}
$$

- $VP$, $VN$: aciertos en cada clase; $FP$, $FN$: errores; el denominador es el total de casos.
:::

:::formula[Exactitud de referencia]
$$
\text{exactitud}_{\text{trivial}} = \max(\pi, 1 - \pi)
$$

- $\pi$: proporción de positivos; es la exactitud de predecir siempre la clase mayoritaria.
:::

:::formula[Descomposición por clase]
$$
\text{exactitud} = \pi \cdot \text{sensibilidad} + (1 - \pi) \cdot \text{especificidad}
$$

- Sensibilidad: aciertos entre los positivos; especificidad: aciertos entre los negativos.
:::

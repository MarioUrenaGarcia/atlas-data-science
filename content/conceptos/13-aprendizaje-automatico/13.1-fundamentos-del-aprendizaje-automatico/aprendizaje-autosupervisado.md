---
id: aprendizaje-autosupervisado
titulo: Aprendizaje autosupervisado
titulo_en: Self-supervised learning
alias:
  - autosupervisión
  - tarea de pretexto
modulo: 13
submodulo: '13.1'
orden: 5
nivel: basico
prerrequisitos:
  - aprendizaje-supervisado
  - aprendizaje-no-supervisado
relaciones:
  - tipo: relacionado
    id: aprendizaje-semisupervisado
etiquetas:
  - tarea de pretexto
  - datos sin etiqueta
  - enmascaramiento
  - representaciones
  - preentrenamiento
resumen: >
  Aprendizaje que fabrica sus propias etiquetas a partir de los datos: oculta una parte de cada ejemplo
  y entrena un modelo para reconstruirla, sin que una persona etiquete nada.
formula: '\hat x_t = g\big(x_{t-2}, x_{t-1}, x_{t+1}, x_{t+2}\big), \qquad \min_{g} \sum_{t \in \mathcal{V}} \big(x_t - \hat x_t\big)^2'
visualizacion:
  componente: LearningParadigms
  parametros:
    modo: autosupervisado
    valores:
      oculto: 0.15
      ruido: 0.4
    casos:
      - nombre: 'Estación meteorológica'
        descripcion: 'Una de cada siete lecturas horarias se pierde; el modelo aprendido de la propia serie las reconstruye con un error mucho menor que usar el promedio.'
        valores: {oculto: 0.15, ruido: 0.4}
      - nombre: 'Sensor con mucho ruido'
        descripcion: 'Con ruido 1.5 las lecturas vecinas informan menos y el error de reconstrucción sube, aunque sigue por debajo del promedio.'
        valores: {oculto: 0.15, ruido: 1.5}
      - nombre: 'Muchas lecturas perdidas'
        descripcion: 'Con 40 % de lecturas ocultas quedan pocos pares completos para aprender y varias lecturas tienen vecinos también ocultos.'
        valores: {oculto: 0.4, ruido: 0.4}
referencias:
  - clave: murphy
  - clave: goodfellow
publicado: true
---

## Intuición

Una estación meteorológica registra la temperatura cada hora, pero a veces el sensor falla y se pierde una lectura. Nadie tiene la temperatura real de esas horas, y sin embargo la propia serie sabe mucho de ellas: en las horas que sí se registraron, cada lectura se parece a sus vecinas. El aprendizaje autosupervisado convierte esa regularidad en una tarea de aprendizaje.

El truco es inventar etiquetas a partir de los datos. Se toma una lectura conocida, se finge que no se conoce y se usa como respuesta correcta para un modelo que solo ve las lecturas vecinas. Hay miles de estas preguntas con respuesta gratuita en cualquier serie larga. Al resolverlas, el modelo aprende cómo se comporta la temperatura, y después puede llenar los huecos reales.

La misma idea, a una escala mucho mayor, está detrás de los modelos de lenguaje que aprenden a predecir palabras ocultas de un texto, o de los modelos de imágenes que reconstruyen partes tapadas. La tarea inventada, llamada de pretexto, rara vez es el fin: lo valioso es lo que el modelo aprende para resolverla, que luego se aprovecha en otras tareas con pocas etiquetas.

## Definición

:::definicion[Aprendizaje autosupervisado]
Se tiene una muestra sin etiquetas. Se define una transformación que separa cada ejemplo en una parte visible $\mathbf{v}$ y una parte oculta $\mathbf{o}$, y se entrena un modelo $g$ que prediga $\mathbf{o}$ a partir de $\mathbf{v}$ minimizando una pérdida $L(\mathbf{o}, g(\mathbf{v}))$. La tarea de predecir $\mathbf{o}$ se llama **tarea de pretexto**; las etiquetas $\mathbf{o}$ salen de los propios datos.
:::

En una serie $x_1, \dots, x_T$ con lecturas ocultas, una tarea de pretexto natural es predecir cada lectura con sus cuatro vecinas, usando como entrenamiento las posiciones $\mathcal{V}$ donde la lectura y sus vecinas son visibles:
$$
\hat x_t = w_0 + w_1 x_{t-2} + w_2 x_{t-1} + w_3 x_{t+1} + w_4 x_{t+2}, \qquad \min_{\mathbf{w}} \sum_{t \in \mathcal{V}} (x_t - \hat x_t)^2.
$$

:::nota[Qué representa cada elemento]
- $x_t$ = la temperatura registrada en la hora $t$.
- Lectura oculta = una hora en la que el sensor falló; su valor real se compara después con la reconstrucción.
- $\mathcal{V}$ = las horas que sirven de ejemplo resuelto, porque se conocen junto con sus vecinas.
:::

:::nota[Qué hace cada parámetro]
- **$f$, fracción oculta:** qué parte de las lecturas se pierde. Si aumenta, quedan menos ejemplos completos para aprender y más lecturas con vecinas también ocultas.
- **$\sigma$, ruido de medición:** cuánto varían las lecturas alrededor del ciclo real. Si aumenta, las vecinas informan menos sobre la lectura perdida y el error de reconstrucción sube.
:::

:::nota[Qué significa cada símbolo]
- $\mathbf{v}$: parte visible del ejemplo; $\mathbf{o}$: parte oculta; $g$: modelo que predice $\mathbf{o}$.
- $x_t$: lectura en la hora $t$; $\hat x_t$: su reconstrucción; $T$: longitud de la serie.
- $w_0, \dots, w_4$: pesos aprendidos; $\mathcal{V}$: posiciones usadas para entrenar.
:::

## Cómo usar la visualización

La serie muestra 120 lecturas horarias; las franjas grises marcan las horas ocultas, cuyo valor real aparece como círculo vacío. El modelo de la fórmula se aprende con los pares completos de la propia serie, cuyo número da el panel. Cada paso de la reproducción rellena una lectura oculta con un punto de color y una línea hasta el valor real, y la fórmula muestra la cuenta con los pesos aprendidos. El panel compara el error del modelo con el de usar el promedio de la serie.

Reproduce y compara los dos errores. Sube el ruido a 1.5 y observa que la reconstrucción empeora. Oculta el 40 % de las lecturas y observa cuántos pares de entrenamiento quedan.

## Ejemplo

Se registran siete temperaturas: 14, 15, 18, 22, 25, 24 y 21 grados, pero la cuarta lectura, 22, se perdió. Se usa un modelo de un solo peso: $\hat x_t = w\, m_t$, con $m_t = (x_{t-1} + x_{t+1})/2$, el promedio de las dos vecinas.

1. Ejemplos de pretexto con la lectura y sus dos vecinas visibles: en $t = 2$, $m_2 = (14 + 18)/2 = 16$ con respuesta 15; en $t = 6$, $m_6 = (25 + 21)/2 = 23$ con respuesta 24. Las horas 3 y 5 no sirven porque una de sus vecinas es la lectura perdida.
2. Mínimos cuadrados para $w$: $w = \frac{16 \cdot 15 + 23 \cdot 24}{16^2 + 23^2} = \frac{792}{785} \approx 1.0089$.
3. Reconstrucción de la hora 4: $m_4 = (18 + 25)/2 = 21.5$ y $\hat x_4 = 1.0089 \cdot 21.5 \approx 21.69$.
4. El valor real era 22: el error es de 0.31 grados.
5. Usar el promedio de las lecturas visibles, $117 / 6 = 19.5$, daría un error de 2.5 grados. Las etiquetas del modelo salieron de la propia serie.

:::figura[Estación meteorológica: cada lectura oculta se rellena con sus cuatro vecinas, con pesos aprendidos de los pares completos de la misma serie.]{componente="LearningParadigms"}
```yaml
modo: autosupervisado
valores:
  oculto: 0.1
  ruido: 0.3
  rellenadas: 120
```
:::

## Propiedades

- **Etiquetas gratuitas:** cualquier conjunto grande sin etiquetas produce millones de ejemplos de pretexto.
- **Representaciones reutilizables:** lo aprendido en la tarea de pretexto suele servir como punto de partida para tareas con pocas etiquetas, como en el preentrenamiento de modelos de lenguaje.
- **La tarea define lo aprendido:** predecir vecinos en el tiempo enseña continuidad; predecir piezas de una imagen enseña formas.
- **Límite del ruido:** la parte de cada dato que no depende de su contexto no se puede reconstruir.
- **Entre dos paradigmas:** usa datos sin etiqueta como el aprendizaje no supervisado y se entrena como el supervisado.

:::figura[Ruido alto: con ruido 1.5 las vecinas dicen menos sobre la lectura perdida y las líneas entre la reconstrucción y el valor real se alargan.]{componente="LearningParadigms"}
```yaml
modo: autosupervisado
valores:
  oculto: 0.15
  ruido: 1.5
  rellenadas: 120
```
:::

## Errores comunes

- **Pensar que no hay etiquetas.** Sí las hay: salen de los datos. Lo que falta son etiquetas puestas por personas.
- **Juzgar el método solo por la tarea de pretexto.** Una reconstrucción perfecta de lecturas ocultas no garantiza que lo aprendido sirva para otra tarea.
- **Dejar que el modelo vea la respuesta.** Si la parte oculta se filtra entre las entradas, el modelo aprende a copiarla y no aprende nada útil.
- **Ocultar demasiado.** Si casi todo está oculto, no queda contexto del cual aprender.

:::figura[Demasiadas lecturas perdidas: con 40 % ocultas quedan pocos pares completos y varias lecturas tienen vecinas también ocultas, que el modelo sustituye por promedios.]{componente="LearningParadigms"}
```yaml
modo: autosupervisado
valores:
  oculto: 0.4
  ruido: 0.4
  rellenadas: 120
```
:::

## Conexiones

Se entrena como el [[aprendizaje-supervisado]], pero con datos sin etiqueta como el [[aprendizaje-no-supervisado]]. Comparte con el [[aprendizaje-semisupervisado]] la meta de aprovechar datos sin etiquetar. El ajuste de los pesos es una [[minimizacion-del-riesgo-empirico]] con pérdida cuadrática, una de las formas de [[funcion-de-perdida-en-aprendizaje-automatico|función de pérdida]].

## Formulario

:::formula[Tarea de pretexto]
$$
\min_{g} \sum_{i} L\big(\mathbf{o}_i, g(\mathbf{v}_i)\big)
$$

- $\mathbf{v}_i$: parte visible del ejemplo $i$; $\mathbf{o}_i$: parte oculta; $g$: modelo; $L$: pérdida.
:::

:::formula[Reconstrucción con cuatro vecinas]
$$
\hat x_t = w_0 + w_1 x_{t-2} + w_2 x_{t-1} + w_3 x_{t+1} + w_4 x_{t+2}
$$

- $\hat x_t$: lectura reconstruida en la hora $t$; $x_{t \pm k}$: lecturas vecinas; $w_0, \dots, w_4$: pesos aprendidos.
:::

:::formula[Peso único por mínimos cuadrados]
$$
w = \frac{\sum_{t \in \mathcal{V}} m_t\, x_t}{\sum_{t \in \mathcal{V}} m_t^2}, \qquad m_t = \frac{x_{t-1} + x_{t+1}}{2}
$$

- $m_t$: promedio de las dos vecinas de la hora $t$; $\mathcal{V}$: horas con la lectura y sus vecinas visibles.
:::

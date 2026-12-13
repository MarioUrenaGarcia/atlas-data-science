---
id: aprendizaje-activo
titulo: Aprendizaje activo
titulo_en: Active learning
alias:
  - active learning
  - muestreo por incertidumbre
  - consulta a un oráculo
modulo: 13
submodulo: '13.12'
orden: 4
nivel: intermedio
prerrequisitos:
  - probabilidad-condicional
  - entropia-de-shannon
relaciones:
  - tipo: contrasta
    id: autoentrenamiento
  - tipo: relacionado
    id: supervision-debil
etiquetas:
  - etiquetado eficiente
  - muestreo por incertidumbre
  - oráculo
  - presupuesto de etiquetas
resumen: >
  Esquema en el que el modelo elige qué ejemplos debe etiquetar una persona, en lugar de recibirlos
  al azar, para alcanzar una buena exactitud con muchas menos etiquetas.
formula: '\mathbf{x}^{*} = \arg\min_{\mathbf{x} \in U} \left| \hat{p}(1 \mid \mathbf{x}) - 0.5 \right|'
visualizacion:
  componente: SemiSupervisedViz
  parametros:
    modo: activo
    conjunto: anillos
    puntos: 200
    semilla: 4
referencias:
  - clave: murphy
publicado: true
---

## Intuición

Etiquetar datos cuesta: un radiólogo tarda minutos en revisar cada imagen y su tiempo es caro. Si se le dan imágenes al azar, muchas serán casos obvios que el modelo ya clasifica bien, y su trabajo apenas mejora al modelo. Sería mejor que el propio modelo le dijera: "estas son las imágenes en las que dudo; revísalas tú".

Eso es el **aprendizaje activo**. El modelo, entrenado con las pocas etiquetas que tiene, recorre los ejemplos sin etiqueta y elige el que más le conviene conocer; una persona, llamada oráculo, da su etiqueta, el modelo se reentrena y vuelve a elegir. La estrategia más común es preguntar por el ejemplo más incierto, el que está más cerca de la frontera de decisión, porque es ahí donde una etiqueta puede mover la frontera.

## Definición

:::definicion[Aprendizaje activo basado en un depósito]
Se tiene un conjunto pequeño $L$ de ejemplos etiquetados, un depósito $U$ de ejemplos sin etiqueta y un presupuesto de $B$ consultas. En cada una de las $B$ rondas:

1. Se entrena el modelo con $L$.
2. Se elige el ejemplo de $U$ con mayor valor de una función de utilidad. En el **muestreo por incertidumbre** con dos clases,
$$
\mathbf{x}^{*} = \arg\min_{\mathbf{x} \in U} \left| \hat{p}(1 \mid \mathbf{x}) - 0.5 \right|.
$$
3. Un oráculo da la etiqueta verdadera de $\mathbf{x}^{*}$ y el ejemplo pasa de $U$ a $L$.

Con más clases se usan variantes como la entropía de la predicción, $-\sum_c \hat{p}(c \mid \mathbf{x}) \log \hat{p}(c \mid \mathbf{x})$, que es máxima cuando todas las clases son igual de probables.
:::

A diferencia del autoentrenamiento, aquí todas las etiquetas nuevas son verdaderas; lo que cambia es cuáles ejemplos se etiquetan. La comparación justa es contra elegir los mismos $B$ ejemplos al azar.

:::figura[Dos lunas con un ejemplo etiquetado por clase: con 10 etiquetas el modelo que pregunta por el punto más incierto acierta en 99.5 %, y el que pregunta al azar en 94.0 %. Con 32 etiquetas, 100 % contra 99.0 %.]{componente="SemiSupervisedViz"}
```yaml
modo: activo
conjunto: lunas
puntos: 200
semilla: 2
```
:::

:::nota[Qué significa cada símbolo]
- $L$: ejemplos con etiqueta; $U$: depósito de ejemplos sin etiqueta.
- $B$: presupuesto, el número de etiquetas que se pueden pedir.
- $\hat{p}(c \mid \mathbf{x})$: probabilidad de la clase $c$ estimada por el modelo actual.
- $\mathbf{x}^{*}$: ejemplo elegido para preguntar.
- $\left| \hat{p}(1 \mid \mathbf{x}) - 0.5 \right|$: distancia de la predicción al punto de máxima duda.
- $\log$: logaritmo natural; $c$: una clase.
- $w$: peso de un vecino en el clasificador de la visualización; $d$: su distancia.
:::

## Cómo usar la visualización

Hay 200 puntos: un disco de la clase 0 rodeado por un anillo de la clase 1, y solo un punto de cada clase tiene etiqueta. El clasificador es un $k$ vecinos ponderado con $k = 5$. En cada paso, dos modelos compran una etiqueta: uno pregunta por el punto más incierto (el plano muestra sus etiquetas compradas y resalta la última) y el otro por un punto al azar. Abajo, las curvas de aprendizaje comparan la exactitud de ambos contra el número de etiquetas conocidas.

Con la semilla inicial, a las 10 etiquetas el modelo activo acierta en 95.0 % y el de muestreo al azar en 73.0 %; a las 20, 100 % contra 88.0 %. Observa que las etiquetas compradas por incertidumbre se acomodan en la zona entre el disco y el anillo, mientras que las del azar caen donde hay más puntos.

## Ejemplo

Seis piezas tienen una medición de grosor: $A = 0$ es defectuosa (clase 0) y $B = 4$ es correcta (clase 1); falta revisar las de grosor 1, 1.8, 2.5 y 3.6. El clasificador usa los $k = 2$ vecinos etiquetados más cercanos con pesos $w = 1/(d + 0.05)$, y $\hat{p}(1 \mid x)$ es el peso de los vecinos de la clase 1 entre el peso total.

1. Para $x = 1.8$: $w_A = 1/1.85 = 0.541$ y $w_B = 1/2.25 = 0.444$, así que $\hat{p} = 0.444/0.985 = 0.451$. Para las demás, $\hat{p}$ vale 0.256, 0.622 y 0.890.
2. La más incierta es $x = 1.8$, con $|0.451 - 0.5| = 0.049$. El inspector la revisa: es correcta, clase 1.
3. Ahora la pieza $x = 1$ tiene como vecinos a $A$ y a la pieza 1.8: $\hat{p} = 1.176/(0.952 + 1.176) = 0.553$, y las piezas 2.5 y 3.6 tienen $\hat{p} = 1$. Se pregunta por $x = 1$: es defectuosa.
4. Con esas dos consultas el modelo ya clasifica bien las seis piezas; antes acertaba en 5 de 6.

:::figura[El ejemplo de las piezas: la primera consulta es la pieza de grosor 1.8 y la segunda la de grosor 1. Después de ellas el modelo acierta en todas.]{componente="SemiSupervisedViz"}
```yaml
modo: activo
k: 2
presupuesto: 5
datos:
  - { x: 0, y: 0, clase: 0, dada: true }
  - { x: 4, y: 0, clase: 1, dada: true }
  - { x: 1, y: 0, clase: 0 }
  - { x: 1.8, y: 0, clase: 1 }
  - { x: 2.5, y: 0, clase: 1 }
  - { x: 3.6, y: 0, clase: 1 }
contexto: El eje horizontal es el grosor de cada pieza; la altura no se usa.
```
:::

## Propiedades

- **Ahorro de etiquetas:** cuando la frontera ocupa una parte pequeña del espacio, preguntar cerca de ella alcanza la misma exactitud con una fracción de las etiquetas que requiere el muestreo al azar.
- **Muestra sesgada:** los ejemplos elegidos no representan a la población, así que una métrica calculada sobre ellos no estima el desempeño real; para evaluar se necesita una muestra aparte elegida al azar.
- **Arranque frío:** con muy pocas etiquetas el modelo inicial puede estar muy equivocado y sus dudas apuntar a lugares poco útiles; en las primeras consultas el azar puede ganar.
- **Otras estrategias:** además de la incertidumbre existen el desacuerdo entre varios modelos (consulta por comité) y el cambio esperado del modelo; con presupuestos grandes conviene elegir lotes variados en lugar de un solo ejemplo.

:::figura[Arranque frío: con otra semilla, a las 5 etiquetas el azar acierta en 98.0 % y el modelo activo en 84.0 %; a las 10 etiquetas el activo ya va adelante, 97.5 % contra 68.5 %.]{componente="SemiSupervisedViz"}
```yaml
modo: activo
conjunto: anillos
puntos: 200
semilla: 3
```
:::

## Errores comunes

- **Evaluar el modelo con los ejemplos que eligió.** Son los casos difíciles a propósito; la exactitud sobre ellos subestima el desempeño real.
- **Suponer que siempre gana al azar.** Cuando las clases se traslapan mucho, la zona dudosa está llena de ruido y el modelo gasta consultas en puntos que nunca se podrán clasificar bien.
- **Ignorar el costo real de cada etiqueta.** Si unos ejemplos son mucho más caros de etiquetar que otros, la utilidad debe considerar también el costo.

:::figura[Dos nubes muy traslapadas: el modelo activo pasa sus primeras consultas en la zona mezclada y a las 10 etiquetas acierta en 75.5 %, contra 87.0 % del azar. Solo al final se adelanta: 90.5 % contra 85.5 % con 32 etiquetas.]{componente="SemiSupervisedViz"}
```yaml
modo: activo
conjunto: manchas
puntos: 200
ruido: 0.4
semilla: 2
```
:::

## Conexiones

El aprendizaje activo mide la duda del modelo con la [[probabilidad-condicional]] que estima, o con la [[entropia-de-shannon]] de su predicción cuando hay varias clases. Es el opuesto del [[autoentrenamiento]]: en lugar de confiar en las predicciones más seguras, pide ayuda en las más dudosas. La [[supervision-debil]] ataca el mismo problema, el costo de etiquetar, con reglas aproximadas en lugar de personas.

## Formulario

:::formula[Muestreo por incertidumbre]
$$
\mathbf{x}^{*} = \arg\min_{\mathbf{x} \in U} \left| \hat{p}(1 \mid \mathbf{x}) - 0.5 \right|
$$

- $U$: depósito de ejemplos sin etiqueta; $\hat{p}(1 \mid \mathbf{x})$: probabilidad de la clase 1 según el modelo.
- $\mathbf{x}^{*}$: ejemplo cuya predicción está más cerca de 0.5, el que se manda al oráculo.
:::

:::formula[Muestreo por entropía]
$$
\mathbf{x}^{*} = \arg\max_{\mathbf{x} \in U} \Big( -\sum_c \hat{p}(c \mid \mathbf{x}) \log \hat{p}(c \mid \mathbf{x}) \Big)
$$

- $c$: recorre las clases; $\log$: logaritmo natural.
- La entropía es máxima cuando todas las clases son igual de probables; con dos clases elige el mismo ejemplo que la regla anterior.
:::

:::formula[Clasificador del ejemplo]
$$
\hat{p}(1 \mid x) = \frac{\sum_{i \in N_k(x)} w_i\, y_i}{\sum_{i \in N_k(x)} w_i}, \qquad w_i = \frac{1}{d_i + 0.05}
$$

- $N_k(x)$: los $k$ ejemplos etiquetados más cercanos a $x$; $y_i \in \{0, 1\}$: sus etiquetas.
- $d_i$: distancia de $x$ al vecino $i$; $w_i$: su peso.
:::

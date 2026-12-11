---
id: aprendizaje-supervisado
titulo: Aprendizaje supervisado
titulo_en: Supervised learning
alias:
  - aprendizaje con etiquetas
  - aprendizaje predictivo
modulo: 13
submodulo: '13.1'
orden: 2
nivel: basico
prerrequisitos:
  - que-es-aprender-a-partir-de-datos
relaciones:
  - tipo: contrasta
    id: aprendizaje-no-supervisado
etiquetas:
  - etiquetas
  - predicción
  - entrenamiento
  - vecinos más cercanos
  - clasificación
resumen: >
  Aprendizaje en el que cada ejemplo trae la respuesta correcta, su etiqueta. El algoritmo aprende
  una regla que asigna una etiqueta a entradas nuevas y se evalúa con ejemplos que no vio.
formula: '\mathcal{D} = \{(\mathbf{x}_i, y_i)\}_{i=1}^{n}, \qquad \hat f = \arg\min_{f \in \mathcal{H}} \frac{1}{n}\sum_{i=1}^{n} L(y_i, f(\mathbf{x}_i))'
visualizacion:
  componente: LearningParadigms
  parametros:
    modo: supervisado
    datos: gaussianas
    valores:
      k: 5
      dispersion: 1
    casos:
      - nombre: 'Correos deseados y no deseados'
        descripcion: 'Dos clases que se traslapan poco: con cinco vecinos la frontera es casi recta y la exactitud en correos nuevos es alta.'
        valores: {k: 5, dispersion: 1}
      - nombre: 'Clases muy mezcladas'
        descripcion: 'Con dispersión 1.8 las clases se enciman: ni siquiera con muchos ejemplos la exactitud en datos nuevos se acerca a 1.'
        valores: {k: 15, dispersion: 1.8}
      - nombre: 'Un solo vecino'
        descripcion: 'Con k = 1 la exactitud en entrenamiento es perfecta, pero la frontera rodea cada punto y en datos nuevos se equivoca más.'
        valores: {k: 1, dispersion: 1.3}
referencias:
  - clave: james-isl
  - clave: hastie-esl
  - clave: bishop
publicado: true
---

## Intuición

Un servicio de correo quiere separar los mensajes deseados de los no deseados. Tiene miles de correos que los usuarios ya marcaron: cada uno trae sus características, como el número de enlaces o de palabras en mayúsculas, y además su etiqueta, "deseado" o "no deseado". El aprendizaje supervisado usa esos ejemplos resueltos para construir una regla que etiquete correos que nadie ha revisado.

La palabra "supervisado" alude a que cada ejemplo viene con la respuesta correcta, como si un maestro la hubiera escrito. El algoritmo compara sus predicciones con esas respuestas y ajusta la regla hasta equivocarse poco. Un método sencillo es el de los vecinos más cercanos: para un correo nuevo, se buscan los correos etiquetados más parecidos y se adopta la etiqueta que más se repite entre ellos.

El objetivo no es acertar en los correos ya etiquetados, sino en los nuevos. Por eso siempre se reserva una parte de los ejemplos para medir el desempeño con datos que el algoritmo no usó al aprender.

## Definición

:::definicion[Aprendizaje supervisado]
Se tiene una muestra etiquetada $\mathcal{D} = \{(\mathbf{x}_1, y_1), \dots, (\mathbf{x}_n, y_n)\}$ de pares independientes con distribución $P$, donde $\mathbf{x}_i \in \mathbb{R}^{d}$ son las características y $y_i$ la etiqueta. El aprendizaje supervisado busca una función $\hat f$ de una familia $\mathcal{H}$ que prediga $y$ a partir de $\mathbf{x}$ con riesgo $R(\hat f) = \mathbb{E}[L(Y, \hat f(\mathbf{X}))]$ pequeño. Una forma usual es minimizar el error promedio en la muestra:
$$
\hat f = \arg\min_{f \in \mathcal{H}} \frac{1}{n}\sum_{i=1}^{n} L(y_i, f(\mathbf{x}_i)).
$$
:::

Si $y$ toma valores en un conjunto finito de clases, la tarea es de clasificación; si es un número real, de regresión.

:::definicion[Clasificador de k vecinos más cercanos]
Para una entrada $\mathbf{x}$, sea $N_k(\mathbf{x})$ el conjunto de los $k$ ejemplos de entrenamiento más cercanos en distancia euclidiana. La predicción es la clase más frecuente entre ellos:
$$
\hat y(\mathbf{x}) = \arg\max_{c} \sum_{i \in N_k(\mathbf{x})} \mathbf{1}\{y_i = c\}.
$$
:::

:::nota[Qué representa cada elemento]
- $\mathbf{x}_i$ = las características de un ejemplo, como el número de enlaces y de mayúsculas de un correo.
- $y_i$ = su etiqueta conocida, "deseado" o "no deseado".
- $\hat f$ = la regla aprendida, que etiqueta correos nuevos.
:::

:::nota[Qué hace cada parámetro]
- **$k$, número de vecinos:** cuántos ejemplos votan. Si aumenta, la frontera se suaviza y la regla depende menos de puntos aislados; si es muy grande, ignora detalles reales de las clases.
- **Dispersión de las clases:** cuánto se mezclan los ejemplos de cada clase. Si aumenta, las clases se enciman y baja la mejor exactitud posible.
- **$n$, número de ejemplos etiquetados:** si aumenta, la regla se parece más a la frontera verdadera.
:::

:::nota[Qué significa cada símbolo]
- $\mathcal{D}$: muestra etiquetada; $n$: tamaño; $d$: número de características.
- $L$: función de pérdida; $\mathcal{H}$: familia de hipótesis; $\arg\min$: la $f$ que minimiza.
- $N_k(\mathbf{x})$: índices de los $k$ vecinos de $\mathbf{x}$; $c$: una clase; $\mathbf{1}\{\cdot\}$: indicadora.
:::

## Cómo usar la visualización

Los puntos son ejemplos etiquetados de dos clases y el fondo muestra la clase que la regla de $k$ vecinos asigna en cada lugar del plano. Cada paso de la reproducción agrega un ejemplo de cada clase. El punto grande es una consulta que se arrastra; las líneas la unen con los vecinos que deciden su clase. El panel compara la exactitud en los ejemplos de entrenamiento con la exactitud en 300 puntos nuevos.

Arrastra la consulta cerca de la frontera y observa cómo cambia el voto. Baja $k$ a 1 y comprueba que la exactitud en entrenamiento es perfecta pero la de datos nuevos baja. Reproduce y observa que la frontera se estabiliza con más ejemplos.

## Ejemplo

Se tienen cinco correos etiquetados con $(\text{enlaces}, \text{mayúsculas})$: dos deseados, $(1, 1)$ y $(2, 1)$, y tres no deseados, $(4, 3)$, $(5, 4)$ y $(3, 3)$. Llega un correo nuevo con $\mathbf{x} = (3, 2)$.

1. Distancias al cuadrado: a $(1, 1)$, $4 + 1 = 5$; a $(2, 1)$, $1 + 1 = 2$; a $(4, 3)$, $1 + 1 = 2$; a $(5, 4)$, $4 + 4 = 8$; a $(3, 3)$, $0 + 1 = 1$.
2. Con $k = 1$, el vecino más cercano es $(3, 3)$, no deseado: se predice "no deseado".
3. Con $k = 3$, los vecinos son $(3, 3)$, $(2, 1)$ y $(4, 3)$: dos no deseados y uno deseado; se predice "no deseado".
4. Con $k = 5$ votan todos: tres no deseados contra dos deseados; la predicción no cambia.
5. Si el correo nuevo hubiera sido $(1.5, 1)$, los tres vecinos más cercanos serían $(1, 1)$, $(2, 1)$ y $(3, 3)$, y la predicción con $k = 3$ sería "deseado".

:::figura[Voto de tres vecinos: como en el ejemplo del correo, la clase de la consulta la deciden los tres ejemplos unidos por líneas; al arrastrarla cambia quiénes votan.]{componente="LearningParadigms"}
```yaml
modo: supervisado
datos: gaussianas
valores:
  k: 3
  dispersion: 0.8
```
:::

## Propiedades

- **Necesita etiquetas:** su costo principal suele ser conseguir ejemplos etiquetados, a veces a mano.
- **Evaluación honesta:** el desempeño se mide en datos no usados para aprender; el error de entrenamiento es optimista.
- **Error mínimo:** cuando las clases se traslapan, existe un error mínimo, el del clasificador de Bayes, que ningún método puede bajar.
- **Consistencia de vecinos:** si $k \to \infty$ y $k/n \to 0$ al crecer $n$, el error de $k$ vecinos tiende al mínimo posible.
- **Formas de la frontera:** cada familia produce fronteras distintas; las de $k$ vecinos se adaptan a cualquier forma si hay suficientes datos.

:::figura[Frontera curva: con las dos lunas entrelazadas, la regla de vecinos sigue la forma curva de las clases, algo que una recta no puede hacer.]{componente="LearningParadigms"}
```yaml
modo: supervisado
datos: lunas
valores:
  k: 7
  dispersion: 1
```
:::

## Errores comunes

- **Evaluar con los mismos ejemplos de entrenamiento.** Con $k = 1$ la exactitud en entrenamiento es 1, salvo puntos repetidos con etiquetas distintas, y no dice nada de los datos nuevos.
- **Suponer que las etiquetas son perfectas.** Si parte de las etiquetas están mal, la regla aprende también esos errores.
- **Mezclar características en escalas distintas.** En vecinos más cercanos, una característica medida en miles domina la distancia sobre otra medida en unidades.
- **Confundir correlación con causa.** Una regla supervisada predice bien bajo la misma distribución; no dice qué pasaría si se interviniera sobre las características.

:::figura[Sobreajuste con un vecino: la frontera rodea puntos aislados de la otra clase; la exactitud en entrenamiento es 1 y la de datos nuevos es menor.]{componente="LearningParadigms"}
```yaml
modo: supervisado
datos: gaussianas
valores:
  k: 1
  dispersion: 1.4
```
:::

## Conexiones

Es la forma principal de [[que-es-aprender-a-partir-de-datos|aprender a partir de datos]] y se contrasta con el [[aprendizaje-no-supervisado]], que no tiene etiquetas. Cuando solo algunos ejemplos tienen etiqueta se usa el [[aprendizaje-semisupervisado]], y cuando las etiquetas salen de los propios datos, el [[aprendizaje-autosupervisado]]. Según la etiqueta, la tarea es de [[clasificacion-vs-regresion|clasificación o regresión]], y el criterio de error lo fija la [[funcion-de-perdida-en-aprendizaje-automatico|función de pérdida]].

## Formulario

:::formula[Muestra etiquetada]
$$
\mathcal{D} = \{(\mathbf{x}_i, y_i)\}_{i=1}^{n}
$$

- $\mathbf{x}_i \in \mathbb{R}^{d}$: vector de características del ejemplo $i$; $y_i$: su etiqueta; $n$: número de ejemplos.
:::

:::formula[Minimización del error en la muestra]
$$
\hat f = \arg\min_{f \in \mathcal{H}} \frac{1}{n}\sum_{i=1}^{n} L(y_i, f(\mathbf{x}_i))
$$

- $\hat f$: regla aprendida; $\mathcal{H}$: familia de hipótesis; $L$: pérdida; $f(\mathbf{x}_i)$: predicción para el ejemplo $i$.
:::

:::formula[Voto de k vecinos]
$$
\hat y(\mathbf{x}) = \arg\max_{c} \sum_{i \in N_k(\mathbf{x})} \mathbf{1}\{y_i = c\}
$$

- $\hat y(\mathbf{x})$: clase predicha; $c$: una clase; $N_k(\mathbf{x})$: los $k$ ejemplos más cercanos a $\mathbf{x}$.
- $\mathbf{1}\{y_i = c\}$: vale 1 si el ejemplo $i$ es de la clase $c$ y 0 si no.
:::

:::formula[Distancia euclidiana]
$$
\lVert \mathbf{x} - \mathbf{x}_i \rVert = \sqrt{\sum_{j=1}^{d} (x_j - x_{ij})^2}
$$

- $x_j$: característica $j$ de la consulta; $x_{ij}$: característica $j$ del ejemplo $i$; $d$: número de características.
:::

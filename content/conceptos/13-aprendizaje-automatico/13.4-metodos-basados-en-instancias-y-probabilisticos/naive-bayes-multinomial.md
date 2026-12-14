---
id: naive-bayes-multinomial
titulo: Naive Bayes multinomial
titulo_en: Multinomial naive Bayes
alias:
  - Bayes ingenuo multinomial
  - clasificador de textos por conteo de palabras
modulo: 13
submodulo: '13.4'
orden: 8
nivel: basico
prerrequisitos:
  - naive-bayes-gaussiano
  - distribucion-multinomial
etiquetas:
  - clasificación de textos
  - Bayes ingenuo
  - conteos
  - modelos generativos
resumen: >
  Bayes ingenuo para datos de conteo, como el número de veces que aparece cada palabra en un documento. Cada
  clase tiene una distribución sobre el vocabulario y el documento se puntúa sumando log-probabilidades.
formula: 'P(Y = c \mid d) \propto \pi_c \prod_{w \in V} \hat{P}(w \mid c)^{n_{w,d}}, \qquad \hat{P}(w \mid c) = \frac{n_{w,c} + \alpha}{n_c + \alpha |V|}'
visualizacion:
  componente: InstanceLab
  parametros:
    modo: texto
    modelo: multinomial
    alfa: 1
    documento: 0
referencias:
  - clave: murphy
  - clave: bishop
publicado: true
---

## Intuición

Un filtro de correo no deseado aprende de mensajes etiquetados. En los mensajes spam, palabras como "gratis", "oferta" y "ganar" aparecen mucho; en los legítimos, "reunión", "proyecto" e "informe". El modelo multinomial imagina que cada mensaje se escribe sacando palabras al azar de una bolsa que depende de la clase: la bolsa del spam tiene muchas "gratis" y pocas "informe", la del correo legítimo al revés.

Para clasificar un mensaje nuevo, se calcula qué tan probable es que cada bolsa lo haya producido, multiplicando la probabilidad de cada palabra tantas veces como aparece, y se combina con la frecuencia de cada clase. El orden de las palabras se ignora: el mensaje se reduce a una bolsa de palabras. Es el supuesto ingenuo, porque las palabras no son independientes, pero funciona muy bien para clasificar textos.

Como los productos de muchas probabilidades pequeñas se vuelven diminutos, en la práctica se suman logaritmos.

## Definición

:::definicion[Naive Bayes multinomial]
Con un vocabulario $V$, sea $n_{w,c}$ el número de veces que la palabra $w$ aparece en los documentos de entrenamiento de la clase $c$ y $n_c = \sum_w n_{w,c}$. Con suavizado de Laplace $\alpha \ge 0$,
$$
\hat{P}(w \mid c) = \frac{n_{w,c} + \alpha}{n_c + \alpha |V|}.
$$
Un documento $d$ con conteos $n_{w,d}$ se clasifica con
$$
\hat{y}(d) = \arg\max_c \Big(\log \hat\pi_c + \sum_{w \in V} n_{w,d} \log \hat{P}(w \mid c)\Big).
$$
:::

Las palabras ausentes del documento no contribuyen al puntaje; las repetidas contribuyen tantas veces como aparecen.

:::nota[Qué significa cada símbolo]
- $V$: vocabulario; $|V|$: su tamaño; $w$: una palabra.
- $c$: clase; $\hat\pi_c$: su proporción en los documentos de entrenamiento.
- $n_{w,c}$: conteo de la palabra $w$ en la clase $c$; $n_c$: total de palabras de la clase.
- $\alpha$: parámetro de suavizado de Laplace.
- $\hat{P}(w \mid c)$: probabilidad estimada de la palabra en la clase.
- $n_{w,d}$: veces que la palabra aparece en el documento $d$.
:::

## Cómo usar la visualización

A la izquierda, las barras muestran la probabilidad estimada de cada palabra en spam y en correo legítimo. La animación lee el mensaje palabra por palabra: la palabra actual se resalta en las barras, el panel muestra su probabilidad en cada clase y los log-puntajes acumulados, y a la derecha se actualiza la probabilidad posterior de cada clase.

Se controlan el modelo, el suavizado y el mensaje.

Experimentos sugeridos:

- Con el mensaje "gratis oferta ganar", observa que cada palabra empuja la probabilidad hacia spam.
- Elige "proyecto ganar ganar" y observa que la palabra repetida cuenta dos veces.
- Pon el suavizado en 0 y elige el mensaje con "informe": una sola palabra con conteo cero en spam anula esa clase.

## Ejemplo

Los mensajes de entrenamiento tienen 80 palabras de spam y 80 de correo legítimo, con conteos (gratis, oferta, reunión, proyecto, ganar, informe) de $(30, 25, 2, 3, 20, 0)$ y $(3, 4, 25, 30, 2, 16)$. Con $\alpha = 1$ y $|V| = 6$, el denominador es $80 + 6 = 86$.

1. En spam: $\hat P(\text{gratis}) = 31/86 = 0.360$, $\hat P(\text{oferta}) = 0.302$ y $\hat P(\text{ganar}) = 0.244$.
2. En legítimo: $0.047$, $0.058$ y $0.035$.
3. Mensaje "gratis oferta ganar", con a priori iguales: puntajes $0.360 \cdot 0.302 \cdot 0.244 = 0.0266$ y $0.047 \cdot 0.058 \cdot 0.035 = 0.000094$.
4. Probabilidad de spam: $0.0266/(0.0266 + 0.000094) = 0.996$.
5. "proyecto ganar ganar": spam $0.047 \cdot 0.244^2 = 0.0028$ y legítimo $0.360 \cdot 0.035^2 = 0.00044$; probabilidad de spam $0.86$, por la palabra repetida.

:::figura[El ejemplo del mensaje "gratis oferta ganar": palabra tras palabra, la probabilidad posterior de spam sube hasta 0.996.]{componente="InstanceLab"}
```yaml
modo: texto
modelo: multinomial
alfa: 1
documento: 0
```
:::

## Propiedades

- **Conteos, no presencia.** Repetir una palabra multiplica su efecto.
- **Clasificador lineal en los conteos.** El puntaje de cada clase es una función lineal de los $n_{w,d}$.
- **Escala.** Entrenar es contar; funciona con vocabularios de cientos de miles de palabras.
- **Necesita suavizado.** Sin él, una palabra nunca vista en una clase anula esa clase.

:::figura[Propiedad de las repeticiones: en "proyecto ganar ganar" la palabra repetida cuenta dos veces y lleva el mensaje hacia spam aunque "proyecto" sea típica del correo legítimo.]{componente="InstanceLab"}
```yaml
modo: texto
modelo: multinomial
alfa: 1
documento: 3
```
:::

## Errores comunes

- **Multiplicar probabilidades sin logaritmos.** Con documentos largos el producto se vuelve cero en aritmética de punto flotante.
- **Olvidar el suavizado.** Una palabra con conteo cero en una clase hace imposible esa clase.
- **Usarlo con presencia y ausencia.** Para datos binarios es más adecuado el modelo de Bernoulli.

:::figura[Error común: sin suavizado, la palabra "informe", que nunca apareció en spam, anula esa clase por completo en el mensaje que la contiene.]{componente="InstanceLab"}
```yaml
modo: texto
modelo: multinomial
alfa: 0
documento: 2
```
:::

## Conexiones

Usa la [[distribucion-multinomial]] para los conteos de palabras con el supuesto ingenuo del [[naive-bayes-gaussiano]], y necesita el [[suavizado-de-laplace]]. El [[naive-bayes-de-bernoulli]] usa presencia y ausencia en lugar de conteos, y ambos aproximan el [[clasificador-de-bayes-optimo]].

## Formulario

:::formula[Probabilidad de una palabra con suavizado]
$$
\hat{P}(w \mid c) = \frac{n_{w,c} + \alpha}{n_c + \alpha |V|}
$$

- $n_{w,c}$: conteo; $n_c$: total de la clase; $\alpha$: suavizado; $|V|$: vocabulario.
:::

:::formula[Puntaje de un documento]
$$
\log \hat\pi_c + \sum_{w \in V} n_{w,d} \log \hat{P}(w \mid c)
$$

- $n_{w,d}$: conteo de $w$ en el documento; $\hat\pi_c$: a priori.
:::

:::formula[Probabilidad posterior]
$$
P(Y = c \mid d) = \frac{\exp(s_c)}{\sum_{c'} \exp(s_{c'})}
$$

- $s_c$: puntaje logarítmico de la clase $c$.
:::

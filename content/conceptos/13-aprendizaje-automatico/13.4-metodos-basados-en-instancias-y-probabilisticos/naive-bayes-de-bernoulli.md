---
id: naive-bayes-de-bernoulli
titulo: Naive Bayes de Bernoulli
titulo_en: Bernoulli naive Bayes
alias:
  - Bayes ingenuo de Bernoulli
  - Bayes ingenuo binario
modulo: 13
submodulo: '13.4'
orden: 9
nivel: basico
prerrequisitos:
  - naive-bayes-multinomial
etiquetas:
  - clasificación de textos
  - Bayes ingenuo
  - variables binarias
  - modelos generativos
resumen: >
  Bayes ingenuo para variables binarias de presencia o ausencia. Cada clase tiene una probabilidad de que
  aparezca cada rasgo, y tanto los rasgos presentes como los ausentes aportan evidencia.
formula: 'P(Y = c \mid \mathbf{x}) \propto \pi_c \prod_{j=1}^{d} p_{jc}^{\,x_j}(1 - p_{jc})^{1 - x_j}, \qquad \hat{p}_{jc} = \frac{m_{jc} + \alpha}{m_c + 2\alpha}'
visualizacion:
  componente: InstanceLab
  parametros:
    modo: texto
    modelo: bernoulli
    alfa: 1
    documento: 0
referencias:
  - clave: murphy
  - clave: bishop
publicado: true
---

## Intuición

En lugar de contar cuántas veces aparece cada palabra, el modelo de Bernoulli solo pregunta si aparece o no. Cada mensaje se describe con una lista de sí y no, una por palabra del vocabulario. En los mensajes spam, la palabra "gratis" aparece en 15 de cada 20; en los legítimos, en 2 de cada 20.

La diferencia clave con el modelo multinomial es que la ausencia también cuenta. Si un mensaje no contiene "informe", eso es un poco de evidencia de spam, porque "informe" aparece en casi la mitad de los mensajes legítimos y casi nunca en spam. El modelo multinomial ignora las palabras ausentes; el de Bernoulli las usa todas.

Por eso el modelo de Bernoulli suele funcionar mejor con textos cortos y vocabularios pequeños, donde la presencia o ausencia de una palabra es lo informativo, y el multinomial con textos largos, donde las repeticiones aportan.

## Definición

:::definicion[Naive Bayes de Bernoulli]
Para rasgos binarios $x_j \in \{0, 1\}$, sea $m_{jc}$ el número de documentos de entrenamiento de la clase $c$ en que aparece el rasgo $j$ y $m_c$ el número de documentos de la clase. Con suavizado $\alpha$,
$$
\hat{p}_{jc} = \frac{m_{jc} + \alpha}{m_c + 2\alpha},
$$
y el clasificador es
$$
\hat{y}(\mathbf{x}) = \arg\max_c \Big(\log \hat\pi_c + \sum_{j=1}^{d} \big(x_j \log \hat{p}_{jc} + (1 - x_j)\log(1 - \hat{p}_{jc})\big)\Big).
$$
:::

:::nota[Qué significa cada símbolo]
- $x_j$: vale 1 si el rasgo $j$ está presente y 0 si no; $d$: número de rasgos.
- $c$: clase; $\hat\pi_c$: proporción de documentos de la clase.
- $m_{jc}$: documentos de la clase $c$ con el rasgo $j$; $m_c$: documentos de la clase.
- $\hat{p}_{jc}$: probabilidad estimada de que el rasgo $j$ aparezca en la clase $c$.
- $\alpha$: suavizado; el 2 del denominador corresponde a los dos valores posibles.
:::

## Cómo usar la visualización

Con el modelo de Bernoulli, las barras muestran la probabilidad de que cada palabra aparezca en un mensaje de cada clase. La animación recorre todo el vocabulario, no solo las palabras del mensaje: para cada palabra presente usa $p$ y para cada ausente $1 - p$. El panel indica el término actual, su probabilidad en cada clase, los log-puntajes y la probabilidad posterior.

Se controlan el modelo, el suavizado y el mensaje.

Experimentos sugeridos:

- Con "gratis oferta ganar", observa que las palabras ausentes "reunión", "proyecto" e "informe" también empujan hacia spam.
- Cambia al modelo multinomial con el mismo mensaje y compara el número de pasos: allí solo cuentan las palabras presentes.
- Elige el mensaje mezclado "gratis oferta reunión informe" y compara las probabilidades finales de los dos modelos.

## Ejemplo

De 20 mensajes de cada clase, las palabras (gratis, oferta, reunión, proyecto, ganar, informe) aparecen en $(15, 13, 1, 2, 11, 0)$ mensajes spam y en $(2, 3, 14, 16, 1, 9)$ legítimos. Con $\alpha = 1$, el denominador es $20 + 2 = 22$.

1. Probabilidades en spam: $(0.727, 0.636, 0.091, 0.136, 0.545, 0.045)$.
2. En legítimo: $(0.136, 0.182, 0.682, 0.773, 0.091, 0.455)$.
3. Mensaje "gratis oferta ganar": en spam, $0.727 \cdot 0.636 \cdot 0.545$ por las presentes y $(1 - 0.091)(1 - 0.136)(1 - 0.045)$ por las ausentes; producto $0.189$.
4. En legítimo: $0.136 \cdot 0.182 \cdot 0.091 \cdot (1 - 0.682)(1 - 0.773)(1 - 0.455) = 0.000089$.
5. Probabilidad de spam: $0.9995$; las ausencias de "reunión" y "proyecto" refuerzan el resultado.

:::figura[El ejemplo del mensaje "gratis oferta ganar" con el modelo de Bernoulli: las palabras ausentes también aportan y la probabilidad de spam llega a 0.9995.]{componente="InstanceLab"}
```yaml
modo: texto
modelo: bernoulli
alfa: 1
documento: 0
```
:::

## Propiedades

- **Ausencias informativas.** Cada palabra del vocabulario contribuye, esté o no en el documento.
- **Ignora repeticiones.** Una palabra que aparece diez veces cuenta igual que si apareciera una.
- **Costo proporcional al vocabulario.** El puntaje recorre todos los rasgos, no solo los presentes.
- **Textos cortos.** Suele superar al multinomial con documentos breves.

:::figura[Propiedad de las ausencias: en el mensaje mezclado, el modelo de Bernoulli toma en cuenta también las palabras que faltan y llega a una probabilidad de spam distinta de la del multinomial.]{componente="InstanceLab"}
```yaml
modo: texto
modelo: bernoulli
alfa: 1
documento: 2
```
:::

## Errores comunes

- **Ignorar los rasgos ausentes.** Sin el factor $1 - p$, el modelo deja de ser el de Bernoulli.
- **Aplicarlo a conteos.** Si las repeticiones importan, el modelo de Bernoulli las pierde.
- **No suavizar.** Un rasgo que nunca aparece en una clase da $\hat p = 0$ y anula la clase cuando el rasgo está presente.

:::figura[Error común: sin suavizado, "informe" nunca apareció en spam y el mensaje que la contiene recibe probabilidad cero de spam.]{componente="InstanceLab"}
```yaml
modo: texto
modelo: bernoulli
alfa: 0
documento: 2
```
:::

## Conexiones

Usa la [[distribucion-de-bernoulli]] para cada rasgo con el supuesto ingenuo, a diferencia del [[naive-bayes-multinomial]], que usa conteos. Necesita el [[suavizado-de-laplace]] y aproxima el [[clasificador-de-bayes-optimo]].

## Formulario

:::formula[Probabilidad de presencia con suavizado]
$$
\hat{p}_{jc} = \frac{m_{jc} + \alpha}{m_c + 2\alpha}
$$

- $m_{jc}$: documentos de la clase con el rasgo; $m_c$: documentos de la clase; $\alpha$: suavizado.
:::

:::formula[Puntaje de Bernoulli]
$$
\log \hat\pi_c + \sum_{j=1}^{d} \big(x_j \log \hat{p}_{jc} + (1 - x_j)\log(1 - \hat{p}_{jc})\big)
$$

- $x_j \in \{0, 1\}$: presencia del rasgo $j$.
:::

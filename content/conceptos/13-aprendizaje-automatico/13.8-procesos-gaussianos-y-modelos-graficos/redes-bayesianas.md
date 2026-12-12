---
id: redes-bayesianas
titulo: Redes bayesianas
titulo_en: Bayesian networks
alias:
  - red de creencias
  - modelo gráfico dirigido
  - DAG probabilístico
modulo: 13
submodulo: '13.8'
orden: 7
nivel: avanzado
prerrequisitos:
  - modelos-graficos-probabilisticos
  - teorema-de-bayes
etiquetas:
  - modelos gráficos
  - grafos dirigidos
  - inferencia
  - explicación alternativa
resumen: >
  Una red bayesiana es un grafo dirigido acíclico con una tabla de probabilidad condicional por nodo. Permite
  calcular la probabilidad de cualquier variable dada la evidencia observada en otras.
formula: 'P(X \mid \mathbf{e}) = \frac{\sum_{\mathbf{h}} \prod_i P(x_i \mid \mathrm{pa}(x_i))}{P(\mathbf{e})}'
visualizacion:
  componente: GraphicalModelViz
  parametros:
    modo: red
    red: aspersor
    evidencias:
      - pasto: 1
      - pasto: 1
        aspersor: 1
referencias:
  - clave: bishop
    capitulo: '8.1'
  - clave: pearl
  - clave: murphy
publicado: true
---

## Intuición

Al salir de casa se ve el pasto mojado. Puede ser que haya llovido o que se haya encendido el aspersor; las dos causas se vuelven más probables. Si después se averigua que el aspersor estuvo encendido, la lluvia vuelve a ser menos probable: el pasto ya está explicado. Este razonamiento, que va de los efectos a las causas y de una causa a otra, es el que una red bayesiana hace de manera automática.

La red describe el mundo como un grafo de causas y efectos con una tabla en cada nodo: la probabilidad de cada valor dados los valores de sus padres. Con eso queda determinada la distribución conjunta, y cualquier pregunta del tipo "qué tan probable es esto, sabiendo aquello" se responde con el teorema de Bayes aplicado a la conjunta. La evidencia se propaga en ambos sentidos de las flechas.

## Definición

:::definicion[Red bayesiana]
Una red bayesiana es un par $(G, \{P(X_i \mid \mathrm{pa}(X_i))\})$ formado por un grafo dirigido acíclico $G$ sobre las variables $X_1, \dots, X_n$ y una distribución condicional para cada variable dados sus padres. Define la conjunta
$$
P(x_1, \dots, x_n) = \prod_{i=1}^{n} P(x_i \mid \mathrm{pa}(x_i)).
$$
Dada evidencia $\mathbf{E} = \mathbf{e}$ y variables ocultas $\mathbf{H}$, la inferencia calcula
$$
P(x \mid \mathbf{e}) = \frac{P(x, \mathbf{e})}{P(\mathbf{e})} = \frac{\sum_{\mathbf{h}} P(x, \mathbf{e}, \mathbf{h})}{\sum_{x'}\sum_{\mathbf{h}} P(x', \mathbf{e}, \mathbf{h})}.
$$
:::

:::nota[Qué significa cada símbolo]
- $G$: grafo dirigido acíclico; $X_i$: variables; $x_i$: sus valores.
- $\mathrm{pa}(X_i)$: padres de $X_i$ en el grafo.
- $\mathbf{E}$: variables observadas; $\mathbf{e}$: sus valores.
- $\mathbf{H}$: variables ocultas; $\mathbf{h}$: sus valores.
- $x$, $x'$: valores de la variable consultada.
- $P(\mathbf{e})$: probabilidad de la evidencia.
:::

## Cómo usar la visualización

Cada nodo muestra la probabilidad de que la variable valga 1 como un nivel de llenado y como número; los nodos observados tienen un borde oscuro. La reproducción empieza sin evidencia, luego observa el pasto mojado y después el aspersor encendido. Las lecturas dan la probabilidad de la evidencia y las marginales posteriores.

Sin evidencia, la lluvia tiene probabilidad 0.500 y el aspersor 0.300. Al observar el pasto mojado, cuya probabilidad era 0.6471, la lluvia sube a 0.708 y el aspersor a 0.430. Al agregar que el aspersor estaba encendido, la lluvia baja a 0.320 y la nubosidad a 0.175: el aspersor explica el pasto.

## Ejemplo

En la red de diagnóstico, $P(\text{gripe}) = 0.1$, $P(\text{prueba} \mid \text{gripe}) = 0.9$, $P(\text{prueba} \mid \text{sin gripe}) = 0.05$, $P(\text{fiebre} \mid \text{gripe}) = 0.8$ y $P(\text{fiebre} \mid \text{sin gripe}) = 0.05$.

1. Con prueba positiva: $P(\text{gripe} \mid p) = \frac{0.1 \cdot 0.9}{0.1 \cdot 0.9 + 0.9 \cdot 0.05} = \frac{0.09}{0.135} = 0.667$.
2. Con prueba positiva y fiebre: $\frac{0.09 \cdot 0.8}{0.09 \cdot 0.8 + 0.045 \cdot 0.05} = \frac{0.072}{0.07425} = 0.970$.
3. Si además el paciente no tose, con $P(\text{tos} \mid \text{gripe}) = 0.7$ y $P(\text{tos} \mid \text{sin gripe}) = 0.1$, la probabilidad baja a $\frac{0.072 \cdot 0.3}{0.072 \cdot 0.3 + 0.00225 \cdot 0.9} = 0.914$.

:::figura[Red de diagnóstico con evidencia acumulada: prueba positiva, luego fiebre, luego ausencia de tos; la probabilidad de gripe pasa de 0.100 a 0.667, 0.970 y 0.914.]{componente="GraphicalModelViz"}
```yaml
modo: red
red: diagnostico
evidencias:
  - prueba: 1
  - prueba: 1
    fiebre: 1
  - prueba: 1
    fiebre: 1
    tos: 0
```
:::

## Propiedades

- **Propiedad de Markov local:** cada variable es independiente de sus no descendientes dados sus padres.
- **Explicación alternativa:** dos causas independientes de un mismo efecto se vuelven dependientes al observar el efecto; observar una baja la probabilidad de la otra.
- **Evidencia en varias direcciones:** la evidencia sobre una causa común cambia todos sus efectos.

:::figura[Pasto mojado en un día sin nubes: con la nubosidad fijada en 0, el aspersor sube a 0.836 y la lluvia apenas llega a 0.344, porque sin nubes la lluvia es rara.]{componente="GraphicalModelViz"}
```yaml
modo: red
red: aspersor
evidencias:
  - pasto: 1
    nublado: 0
```
:::

- **Complejidad:** la inferencia exacta es difícil en general (NP-difícil), pero eficiente en grafos con estructura de árbol o de ancho de árbol pequeño.

## Errores comunes

- **Pensar que la evidencia solo baja por las flechas.** Observar el pasto cambia la probabilidad de la nubosidad, que está arriba en el grafo.
- **Sumar probabilidades de causas.** Si llueve con probabilidad 0.708 dado el pasto y el aspersor estuvo encendido con 0.430, eso no suma 1 ni tiene que sumarlo: las causas no son excluyentes.
- **Confundir $P(\text{prueba} \mid \text{gripe})$ con $P(\text{gripe} \mid \text{prueba})$.** La red guarda la primera; la segunda se obtiene con el teorema de Bayes y depende de la prevalencia.

## Conexiones

Es la versión dirigida de los [[modelos-graficos-probabilisticos]] y aplica el [[teorema-de-bayes]] a una conjunta factorizada. La [[d-separacion]] lee sus independencias, y la [[eliminacion-de-variables]] hace la inferencia exacta sin enumerar toda la tabla. El razonamiento de prueba positiva es el de las [[pruebas-diagnosticas]].

## Formulario

:::formula[Conjunta de la red]
$$
P(x_1, \dots, x_n) = \prod_{i=1}^{n} P(x_i \mid \mathrm{pa}(x_i))
$$

- $x_i$: valores de las variables; $\mathrm{pa}(x_i)$: valores de sus padres.
:::

:::formula[Inferencia por enumeración]
$$
P(x \mid \mathbf{e}) = \frac{\sum_{\mathbf{h}} P(x, \mathbf{e}, \mathbf{h})}{\sum_{x'}\sum_{\mathbf{h}} P(x', \mathbf{e}, \mathbf{h})}
$$

- $\mathbf{e}$: evidencia; $\mathbf{h}$: valores de las variables ocultas; $x$: valor consultado.
:::

:::formula[Teorema de Bayes en la red de diagnóstico]
$$
P(g \mid p) = \frac{P(p \mid g)\,P(g)}{P(p \mid g)\,P(g) + P(p \mid \bar g)\,P(\bar g)}
$$

- $g$: gripe; $\bar g$: sin gripe; $p$: prueba positiva.
:::

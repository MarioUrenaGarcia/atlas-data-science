---
id: el-jardin-de-los-senderos-que-se-bifurcan
titulo: El jardín de los senderos que se bifurcan
titulo_en: The garden of forking paths
alias:
  - grados de libertad del investigador
  - multiplicidad implícita
modulo: 6
submodulo: '6.4'
orden: 41
nivel: intermedio
prerrequisitos:
  - p-hacking
etiquetas:
  - inferencia
  - reproducibilidad
  - multiplicidad
  - análisis de datos
resumen: >
  Aunque se haga un solo análisis, si su forma se eligió después de ver los datos entre muchas opciones
  razonables, el valor p pierde su significado: con otros datos se habría elegido otro camino.
formula: 'P\Big(\min_{a \in \mathcal{A}} p_a < \alpha\Big) > \alpha\quad \text{cuando el análisis } a \text{ depende de los datos}'
visualizacion:
  componente: HypothesisTestViz
  parametros:
    modo: replicacion
    escenario: senderos
    n: 30
referencias:
  - clave: gelman-bda
  - clave: mcelreath
publicado: true
---

## Intuición

El nombre viene de un cuento de Borges y lo popularizaron Andrew Gelman y Eric Loken. A diferencia del p-hacking, aquí nadie prueba deliberadamente muchas cosas: el analista hace un solo análisis, pero las decisiones que lo definieron (excluir o no un dato raro, transformar o no una variable, analizar a todos o a un subgrupo) se tomaron mirando los datos. Con otros datos, esas mismas decisiones razonables habrían llevado a otro análisis.

Por eso el valor p reportado no tiene el nivel que aparenta: implícitamente se eligió entre muchos caminos posibles el que los datos hacían más prometedor. El remedio no es la honestidad del analista, que se presupone, sino fijar el plan antes de ver los datos o reportar todos los caminos.

## Definición

:::definicion[Multiplicidad implícita]
Sea $\mathcal{A}$ el conjunto de análisis razonables y $a(\mathbf{x}) \in \mathcal{A}$ el análisis elegido en función de los datos $\mathbf{x}$. Aunque cada análisis fijo tenga nivel $\alpha$, el procedimiento completo tiene
$$
P_{H_0}\big(p_{a(\mathbf{X})} < \alpha\big) \le P_{H_0}\Big(\min_{a \in \mathcal{A}} p_a < \alpha\Big),
$$
que puede ser mucho mayor que $\alpha$.
:::

A diferencia de $k$ pruebas independientes, los análisis alternativos suelen estar muy correlacionados, de modo que la inflación es menor que $1 - (1 - \alpha)^k$, pero real.

:::nota[Qué significa cada símbolo]
- $\mathcal{A}$: conjunto de análisis razonables; $a(\mathbf{x})$: análisis elegido con los datos.
- $p_a$: valor p del análisis $a$; $\alpha$: nivel; $H_0$: hipótesis nula.
:::

## Cómo usar la visualización

Datos sin efecto, analizados de 8 maneras razonables (con o sin excluir atípicos, en escala original o de raíz, toda la muestra o la primera mitad). Cada punto es un estudio: en el eje horizontal el valor p del análisis fijado de antemano y en el vertical el menor valor p de los 8 caminos. Los puntos rojos son falsos hallazgos del análisis flexible.

Experimentos sugeridos:

1. Los puntos quedan bajo la diagonal: el camino más favorable siempre da un valor p menor.
2. La tasa de falsos hallazgos ronda el 20 %, cuatro veces el nominal.
3. Cambiar $n$: la inflación persiste con muestras pequeñas y grandes.

## Ejemplo

Estudio sin efecto con 30 observaciones y 8 análisis defendibles.

1. Si los 8 fueran independientes: $1 - 0.95^8 = 0.34$.
2. Como están correlacionados, la simulación da cerca de 0.20.
3. Un investigador que elige uno de esos caminos al ver los datos tiene, en la práctica, una tasa de falsos positivos de alrededor del 20 % y no del 5 %.
4. Con un plan de análisis prerregistrado, la tasa vuelve al 5 %.

:::figura[Estudios de 100 observaciones: la inflación no desaparece con más datos.]{componente="HypothesisTestViz"}
```yaml
modo: replicacion
escenario: senderos
n: 100
```
:::

## Propiedades

- **No requiere pruebas múltiples explícitas.**
- **Inflación menor que con análisis independientes**, pero considerable.
- **Remedios:** prerregistro, análisis de sensibilidad (reportar todos los caminos), muestras de validación.
- **Afecta también a estimaciones,** no solo a valores p: el efecto elegido tiende a exagerarse.

:::figura[Ocho análisis independientes, como ocho variables de resultado: la inflación sería mayor, cerca del 34 %.]{componente="HypothesisTestViz"}
```yaml
modo: replicacion
escenario: p-hacking
resultados: 8
parada: false
nMaximo: 30
```
:::

## Errores comunes

- **Pensar que solo afecta a quien prueba muchas cosas a propósito.** Basta con decidir a la vista de los datos.
- **Creer que un análisis "obvio" no tuvo alternativas.** Casi siempre hubo decisiones.
- **Confundir exploración con confirmación.** Explorar es legítimo si los hallazgos se confirman con datos nuevos.

:::figura[Con solo 10 observaciones por estudio la inflación sigue presente: cerca del 15 % de falsos hallazgos, tres veces el nominal.]{componente="HypothesisTestViz"}
```yaml
modo: replicacion
escenario: senderos
n: 10
```
:::

## Conexiones

Generaliza el [[p-hacking]] a decisiones no deliberadas y contribuye a la [[crisis-de-replicacion]]. Su lógica es la de las comparaciones múltiples y la de las [[malinterpretaciones-del-valor-p]].

## Formulario

:::formula[Cota de la tasa de falsos positivos]
$$
P_{H_0}\big(p_{a(\mathbf{X})} < \alpha\big) \le P_{H_0}\Big(\min_{a \in \mathcal{A}} p_a < \alpha\Big) \le |\mathcal{A}|\,\alpha
$$

- $P_{H_0}$: probabilidad cuando la nula es cierta; $\mathbf{X}$: datos; $a(\mathbf{X})$: análisis elegido después de ver los datos; $p_a$: valor p del análisis $a$; $\mathcal{A}$: conjunto de análisis posibles y $|\mathcal{A}|$ su número; $\alpha$: nivel. La última desigualdad es la cota de Bonferroni; con análisis independientes la probabilidad intermedia vale $1 - (1 - \alpha)^{|\mathcal{A}|}$.
:::

---
id: eliminacion-de-variables
titulo: Eliminación de variables
titulo_en: Variable elimination
alias:
  - inferencia exacta por eliminación
  - suma de productos
  - orden de eliminación
modulo: 13
submodulo: '13.8'
orden: 12
nivel: avanzado
prerrequisitos:
  - redes-bayesianas
etiquetas:
  - inferencia exacta
  - factores
  - modelos gráficos
  - programación dinámica
resumen: >
  La eliminación de variables calcula una marginal sumando las variables ocultas una por una: en cada paso
  multiplica solo los factores que mencionan la variable y la elimina. El orden decide el costo.
formula: 'P(q \mid \mathbf{e}) \propto \sum_{h_k}\cdots\sum_{h_1}\prod_{i} \phi_i'
visualizacion:
  componente: GraphicalModelViz
  parametros:
    modo: eliminacion
    red: aspersor
    consulta: lluvia
    evidencia:
      pasto: 1
    orden: [nublado, aspersor]
referencias:
  - clave: murphy
  - clave: bishop
    capitulo: '8.4'
publicado: true
---

## Intuición

Para saber cuánto gasta una familia en un año se pueden listar todas las compras y sumarlas, o agruparlas: primero se suma cada mes, y luego los doce subtotales. El resultado es el mismo, pero las sumas parciales son más manejables. La eliminación de variables aplica esa idea a la inferencia en modelos gráficos.

Calcular $P(\text{lluvia} \mid \text{pasto mojado})$ por enumeración exige recorrer todas las combinaciones de las variables ocultas. Pero cada factor de la red solo menciona unas pocas variables. Si se suma primero la nubosidad, solo hay que multiplicar los factores donde aparece; el resultado es un factor nuevo, más pequeño, sobre las variables que quedaban conectadas a ella. Se repite con la siguiente variable oculta hasta que solo queda la consultada. El costo depende del tamaño de los factores intermedios, y ese tamaño depende del orden.

## Definición

:::definicion[Eliminación de variables]
Sea $\Phi$ el conjunto de factores de un modelo, ya restringidos a la evidencia $\mathbf{e}$, y $h_1, \dots, h_k$ un orden de las variables ocultas. Para cada $h_j$ en ese orden:

1. Se toman los factores de $\Phi$ que contienen a $h_j$ y se multiplican: $\tau = \prod_{\phi \ni h_j}\phi$.
2. Se suma $h_j$: $\tau' = \sum_{h_j}\tau$.
3. Se reemplazan esos factores por $\tau'$.

Al final, el producto de los factores restantes es proporcional a $P(q \mid \mathbf{e})$ y se normaliza.
:::

:::nota[Qué significa cada símbolo]
- $\Phi$: conjunto de factores; $\phi$: un factor, función de unas pocas variables.
- $\mathbf{e}$: evidencia observada.
- $h_1, \dots, h_k$: variables ocultas en el orden de eliminación.
- $\tau$: producto de los factores que mencionan $h_j$; $\tau'$: resultado de sumar $h_j$.
- $\phi \ni h_j$: factores que contienen a $h_j$.
- $q$: variable consultada.
:::

## Cómo usar la visualización

La consulta es $P(\text{lluvia} = 1 \mid \text{pasto} = 1)$ en la red del aspersor, eliminando primero la nubosidad y después el aspersor. La tabla lista cada paso: qué variable se elimina, sobre qué variables es el producto, cuántas entradas tiene y qué factor queda. Las aristas de las variables eliminadas se atenúan. La reproducción ejecuta un paso a la vez.

Eliminar la nubosidad multiplica sus tres factores en una tabla de 8 entradas sobre nubosidad, aspersor y lluvia, y deja un factor sobre aspersor y lluvia. Eliminar el aspersor multiplica 4 entradas y deja un factor sobre la lluvia. Al normalizar se obtiene 0.7079, igual a la enumeración.

## Ejemplo

En la red de diagnóstico se calcula $P(\text{gripe} \mid \text{prueba} = 1, \text{fiebre} = 1)$, con la tos oculta.

1. Factores tras restringir a la evidencia: $P(g)$, $P(f = 1 \mid g)$, $P(p = 1 \mid g)$ y $P(t \mid g)$.
2. Eliminar la tos: $\sum_t P(t \mid g) = 1$ para cada $g$; el producto tiene 4 entradas y deja un factor sobre la gripe que vale 1 en sus dos valores, como debe pasar con una variable que no conecta con nada más.
3. Producto final: para $g = 1$, $0.1 \cdot 0.8 \cdot 0.9 = 0.072$; para $g = 0$, $0.9 \cdot 0.05 \cdot 0.05 = 0.00225$.
4. Normalizando, $P(\text{gripe} = 1 \mid p, f) = 0.072/0.07425 = 0.9697$.

:::figura[Red de diagnóstico con prueba positiva y fiebre: un solo paso elimina la tos con un producto de 4 entradas y el resultado es 0.9697.]{componente="GraphicalModelViz"}
```yaml
modo: eliminacion
red: diagnostico
consulta: gripe
evidencia:
  prueba: 1
  fiebre: 1
orden: [tos]
```
:::

## Propiedades

- **Exactitud:** el resultado es la marginal exacta para cualquier orden; solo cambia el costo.
- **Costo:** es exponencial en el tamaño del mayor factor intermedio; el mínimo sobre todos los órdenes es el ancho de árbol del grafo más uno.

:::figura[Otra consulta en la misma red: P(nublado = 1 | pasto = 1), eliminando la lluvia y luego el aspersor; los productos tienen 8 y 4 entradas y el resultado es 0.5758.]{componente="GraphicalModelViz"}
```yaml
modo: eliminacion
red: aspersor
consulta: nublado
evidencia:
  pasto: 1
orden: [lluvia, aspersor]
```
:::

- **Variables irrelevantes:** las variables que no son ancestros de la consulta ni de la evidencia suman 1 y pueden eliminarse sin cálculo.
- **Dificultad:** encontrar el mejor orden es NP-difícil; en la práctica se usan heurísticas como eliminar primero la variable con menos vecinos.

## Errores comunes

- **Creer que el orden no importa.** No cambia el resultado, pero sí el costo: un mal orden puede crear factores enormes.

:::figura[P(fiebre = 1 | prueba = 1) eliminando primero la gripe: el producto mezcla gripe, fiebre y tos en 8 entradas; eliminar primero la tos dejaría productos de 4. El resultado es 0.5500 en ambos casos.]{componente="GraphicalModelViz"}
```yaml
modo: eliminacion
red: diagnostico
consulta: fiebre
evidencia:
  prueba: 1
orden: [gripe, tos]
```
:::

- **Olvidar normalizar al final.** El factor que queda es proporcional a $P(q, \mathbf{e})$; hay que dividir entre su suma para obtener $P(q \mid \mathbf{e})$.
- **Repetir la eliminación para cada marginal.** Para obtener todas las marginales conviene reutilizar los factores intermedios, que es lo que hace la propagación de creencias.

## Conexiones

Responde preguntas de inferencia en [[redes-bayesianas]] usando la factorización de los [[modelos-graficos-probabilisticos]]. La [[propagacion-de-creencias]] organiza los mismos cálculos para obtener todas las marginales a la vez, y la idea de reagrupar sumas es la misma de la [[notacion-sumatoria-y-productoria]].

## Formulario

:::formula[Paso de eliminación]
$$
\tau'(\mathbf{v}) = \sum_{h_j}\prod_{\phi \ni h_j}\phi(\mathbf{v}, h_j)
$$

- $h_j$: variable eliminada; $\phi \ni h_j$: factores que la contienen; $\mathbf{v}$: demás variables de esos factores; $\tau'$: factor nuevo.
:::

:::formula[Consulta]
$$
P(q \mid \mathbf{e}) = \frac{\prod_{\phi \in \Phi_{\text{final}}}\phi(q)}{\sum_{q'}\prod_{\phi \in \Phi_{\text{final}}}\phi(q')}
$$

- $\Phi_{\text{final}}$: factores que quedan, todos sobre la variable consultada $q$; $q'$: sus valores posibles.
:::

:::formula[Costo]
$$
\mathcal{O}\big(n \cdot L^{w + 1}\big)
$$

- $n$: número de variables; $L$: valores por variable; $w$: ancho de árbol del orden elegido.
:::

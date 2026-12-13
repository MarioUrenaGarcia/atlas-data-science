---
id: algoritmo-del-bosque-aleatorio
titulo: Algoritmo del bosque aleatorio
titulo_en: Random forest algorithm
alias:
  - construcción de un bosque aleatorio
  - entrenamiento del bosque aleatorio
modulo: 13
submodulo: '13.7.1'
orden: 2
nivel: intermedio
prerrequisitos:
  - bosque-aleatorio
relaciones:
  - tipo: relacionado
    id: entropia-de-shannon
  - tipo: relacionado
    id: error-fuera-de-bolsa
etiquetas:
  - métodos de ensamble
  - muestra bootstrap
  - impureza de Gini
  - selección aleatoria de variables
  - votación
resumen: >
  Procedimiento que construye cada árbol con una muestra bootstrap, elige cada corte entre unas
  cuantas variables sorteadas minimizando la impureza de Gini y combina los árboles por votación.
formula: '\Delta G = n_t\,G(t) - n_L\,G(t_L) - n_R\,G(t_R), \qquad G = 2\hat{p}(1-\hat{p})'
visualizacion:
  componente: RandomForestLab
  parametros:
    modo: algoritmo
    conjunto: lunas
    semilla: 3
referencias:
  - clave: hastie-esl
    capitulo: '15'
  - clave: james-isl
    capitulo: '8'
publicado: true
---

## Intuición

Construir un bosque aleatorio es repetir tres veces la misma receta con un poco de azar en cada paso. Primero, cada árbol recibe su propio conjunto de datos: se sacan tantas fichas como ejemplos hay de una urna que contiene una ficha por ejemplo, devolviendo cada ficha antes de la siguiente extracción. Algunos ejemplos salen dos o tres veces y otros no salen; estos últimos quedan "fuera de bolsa".

Segundo, el árbol crece haciendo preguntas del tipo "¿la segunda variable vale a lo más 0.4?". Antes de cada pregunta se sortean unas cuantas variables, y la pregunta solo puede usar una de ellas. Entre todos los umbrales posibles de esas variables se elige el que deja grupos más puros, es decir, con mayor proporción de una sola clase. El árbol sigue dividiendo hasta que sus grupos son puros o muy pequeños.

Tercero, cuando todos los árboles están listos, un punto nuevo recorre cada árbol hasta una hoja, cada hoja vota por su clase mayoritaria y gana la clase con más votos.

## Definición

:::definicion[Construcción de un bosque aleatorio para clasificación]
Datos: $\{(\mathbf{x}_i, y_i)\}_{i=1}^{n}$ con $p$ variables y dos clases. Parámetros: número de árboles $B$, variables por corte $m$, tamaño mínimo de hoja $n_{\min}$.

Para cada árbol $b = 1, \dots, B$:

1. **Muestra bootstrap.** Se eligen $n$ índices al azar con reemplazo; $c_i$ es el número de veces que sale el ejemplo $i$. Los ejemplos con $c_i = 0$ quedan fuera de bolsa para el árbol $b$.
2. **Crecimiento.** Empezando por la raíz, en cada nodo $t$:
   a. Se sortean $m$ variables distintas entre las $p$.
   b. Para cada variable sorteada $j$ y cada umbral $s$ entre valores consecutivos de $x_j$ en el nodo, se calcula la reducción de impureza
   $$
   \Delta G = n_t\,G(t) - n_L\,G(t_L) - n_R\,G(t_R), \qquad G(t) = 2\hat{p}_t(1-\hat{p}_t),
   $$
   donde $t_L$ recibe los ejemplos con $x_j \le s$ y $t_R$ los demás.
   c. Se aplica el corte $(j, s)$ con mayor $\Delta G$ y se repite en cada hijo. Un nodo se vuelve hoja cuando es puro, cuando tiene menos de $2 n_{\min}$ ejemplos o cuando ningún corte mejora.
3. **Hojas.** Cada hoja predice la clase mayoritaria de sus ejemplos.

Predicción: $\hat{f}_B(\mathbf{x}) = \operatorname{moda}\{\hat{f}_1(\mathbf{x}), \dots, \hat{f}_B(\mathbf{x})\}$.
:::

Los conteos $n_t$, $n_L$ y $n_R$ incluyen las repeticiones de la muestra bootstrap: un ejemplo que salió tres veces pesa tres. La impureza de Gini puede sustituirse por la entropía, $-\hat{p}\log_2\hat{p} - (1-\hat{p})\log_2(1-\hat{p})$, sin cambios importantes en el resultado.

:::nota[Qué significa cada símbolo]
- $n$: número de ejemplos; $p$: número de variables; $B$: número de árboles; $m$: variables sorteadas por corte.
- $c_i$: veces que el ejemplo $i$ aparece en la muestra bootstrap.
- $t$: un nodo; $t_L$, $t_R$: sus hijos izquierdo y derecho.
- $n_t$, $n_L$, $n_R$: número de ejemplos, con repeticiones, en el nodo y en cada hijo.
- $\hat{p}_t$: proporción de la clase 1 en el nodo $t$; $G(t)$: su impureza de Gini.
- $\Delta G$: reducción de impureza ponderada que logra el corte; $j$: variable del corte; $s$: umbral.
- $n_{\min}$: número mínimo de ejemplos en cada hoja.
:::

## Cómo usar la visualización

La animación construye un bosque de 3 árboles de profundidad máxima 3 con 60 puntos de dos clases, A y B, y sortea una de las dos variables en cada corte. En el paso de la muestra bootstrap, el tamaño de cada punto indica cuántas veces salió y los anillos son los puntos fuera de bolsa. En cada corte, el rectángulo ámbar es el nodo que se divide, la línea gruesa es el corte elegido y el encabezado hace la cuenta de $\Delta G$ con los números del nodo. A la derecha crece el árbol: los nodos discontinuos todavía no se dividen y bajo cada hoja aparece su número de puntos.

Avanza paso a paso y observa que el árbol 2 corta cinco veces por $x_2$ porque el sorteo le asignó esa variable en todos sus cortes. En el último paso, dos de los tres árboles votan B en el punto marcado. Cambia la semilla: cambian la muestra, los sorteos y, con ellos, la forma de cada árbol.

## Ejemplo

Se tienen 20 puntos, 10 de cada clase, y se construye un bosque de 3 árboles de profundidad máxima 2 con $m = 1$.

1. **Árbol 1.** La muestra bootstrap de 20 extracciones contiene 13 puntos distintos; 7 quedan fuera de bolsa. Hay 11 puntos de la clase B entre los 20, así que $\hat{p} = 0.55$ y $G = 2(0.55)(0.45) = 0.495$. Se sortea $x_2$ y el mejor corte es $x_2 \le 0.40$, que deja 11 puntos B a la izquierda y 9 puntos A a la derecha: ambos hijos son puros y $\Delta G = 20 \times 0.495 - 0 - 0 = 9.9$. El árbol termina con un solo corte.
2. **Árbol 2.** La raíz tiene 12 puntos B de 20, $G = 2(0.6)(0.4) = 0.48$. Se sortea $x_1$; el mejor corte es $x_1 \le 0.90$, con 15 puntos a la izquierda (7 B, $G = 2 \cdot \tfrac{7}{15} \cdot \tfrac{8}{15} = 0.498$) y 5 puntos B a la derecha. Entonces $\Delta G = 20 \times 0.48 - 15 \times 0.498 - 5 \times 0 = 9.6 - 7.47 = 2.13$. En el hijo izquierdo se sortea $x_2$ y el corte $x_2 \le 0.17$ separa 7 puntos B de 8 puntos A.
3. **Árbol 3.** Corta en $x_1 \le 0.96$ ($\Delta G = 3.6$) y después en $x_2 \le 0.04$.
4. **Votación** en el punto $(0.5, 0.25)$: el árbol 1 lo manda a la hoja B; los árboles 2 y 3, a hojas A. El bosque predice A por 2 votos contra 1.

:::figura[El ejemplo de 20 puntos: el árbol 1 separa las clases con el corte x₂ ≤ 0.40, el árbol 2 necesita dos cortes con ΔG = 2.13 y 7.47, y en el punto marcado el bosque vota A por 2 contra 1.]{componente="RandomForestLab"}
```yaml
modo: algoritmo
conjunto: lunas
puntos: 20
arboles: 3
profundidad: 2
semilla: 5
```
:::

## Propiedades

- **Fracción fuera de bolsa.** La probabilidad de que un ejemplo no salga en $n$ extracciones es $(1 - 1/n)^n$, que tiende a $e^{-1} \approx 0.368$. Con $n = 60$ vale 0.365; en la animación el árbol 1 deja fuera 20 de 60 puntos.
- **Sin sorteo de variables es bagging.** Con $m = p$ cada corte examina todas las variables y los árboles solo se diferencian por su muestra bootstrap. En la figura los tres árboles examinan $x_1$ y $x_2$ en cada corte y dos de ellos empiezan con cortes casi iguales en $x_2$ ($x_2 \le 0.44$ y $x_2 \le 0.43$).

:::figura[Con m = p = 2 no hay sorteo: cada corte examina ambas variables. Los árboles 2 y 3 empiezan con cortes casi idénticos, x₂ ≤ 0.44 y x₂ ≤ 0.43, porque solo los distingue su muestra bootstrap.]{componente="RandomForestLab"}
```yaml
modo: algoritmo
conjunto: lunas
mtry: 2
semilla: 1
```
:::

- **Árboles sin podar.** En el bosque los árboles crecen hasta tener hojas puras o del tamaño mínimo; la animación limita la profundidad a 3 solo para que el árbol sea legible.
- **Costo.** Cada corte ordena los valores de $m$ variables, de modo que construir un árbol cuesta del orden de $m\, n \log n$ operaciones por nivel. Los árboles son independientes y se pueden entrenar en paralelo.

## Errores comunes

- **Creer que la muestra bootstrap es una submuestra sin repetición.** Tiene el mismo tamaño $n$ que los datos y repite ejemplos. En la figura, con 30 puntos, el primer árbol recibe solo 18 puntos distintos y uno de ellos aparece 5 veces.

:::figura[Muestra bootstrap de 30 extracciones: solo hay 18 puntos distintos, 12 quedan fuera de bolsa y un punto aparece 5 veces, dibujado más grande.]{componente="RandomForestLab"}
```yaml
modo: algoritmo
conjunto: lunas
puntos: 30
arboles: 2
profundidad: 2
semilla: 2
```
:::

- **Pensar que las variables se sortean una vez por árbol.** El sorteo se repite en cada corte. En la figura un solo árbol corta por $x_2$, luego por $x_1$, después otra vez por $x_2$ y finalmente por $x_1$.

:::figura[Un solo árbol de profundidad 4: los sorteos de sus cuatro cortes dan x₂, x₁, x₂ y x₁, así que el árbol usa ambas variables aunque cada corte solo pudo examinar una.]{componente="RandomForestLab"}
```yaml
modo: algoritmo
conjunto: lunas
arboles: 1
profundidad: 4
semilla: 3
```
:::

- **Contar cada ejemplo una sola vez al calcular la impureza.** Los ejemplos repetidos cuentan tantas veces como salieron; ignorarlo equivale a entrenar con otra muestra.

## Conexiones

El algoritmo concreta la idea del [[bosque-aleatorio]]: la muestra bootstrap y el sorteo de variables hacen que los árboles sean diferentes, y la votación los combina. La impureza de Gini es una alternativa a la [[entropia-de-shannon]] para medir qué tan mezclado está un nodo. Los ejemplos que la muestra deja fuera permiten calcular el [[error-fuera-de-bolsa]], y los valores de $B$, $m$, la profundidad y $n_{\min}$ son los [[hiperparametros-del-bosque-aleatorio]]. Las reducciones $\Delta G$ que se acumulan en cada variable dan la [[importancia-de-variables-en-bosques-aleatorios]].

## Formulario

:::formula[Impureza de Gini de un nodo con dos clases]
$$
G(t) = 2\hat{p}_t(1 - \hat{p}_t) = 1 - \hat{p}_t^2 - (1 - \hat{p}_t)^2
$$

- $t$: un nodo del árbol; $\hat{p}_t$: proporción de ejemplos de la clase 1 en el nodo, contando repeticiones.
- $G(t)$ vale 0 en un nodo puro y 0.5 cuando las dos clases están en igual proporción.
:::

:::formula[Reducción de impureza de un corte]
$$
\Delta G = n_t\,G(t) - n_L\,G(t_L) - n_R\,G(t_R)
$$

- $n_t$: ejemplos en el nodo, con repeticiones; $n_L$, $n_R$: ejemplos que van a cada hijo, con $n_L + n_R = n_t$.
- $G(t)$, $G(t_L)$, $G(t_R)$: impurezas de Gini del nodo y de sus hijos.
- El corte elegido es el de mayor $\Delta G$ entre las $m$ variables sorteadas.
:::

:::formula[Entropía de un nodo]
$$
H(t) = -\hat{p}_t \log_2 \hat{p}_t - (1 - \hat{p}_t)\log_2(1 - \hat{p}_t)
$$

- $\hat{p}_t$: proporción de la clase 1 en el nodo $t$; $\log_2$: logaritmo en base 2.
- Alternativa a $G(t)$; vale 0 en un nodo puro y 1 con clases equilibradas.
:::

:::formula[Probabilidad de quedar fuera de bolsa]
$$
P(c_i = 0) = \left(1 - \frac{1}{n}\right)^{n} \xrightarrow[n \to \infty]{} e^{-1} \approx 0.368
$$

- $c_i$: veces que sale el ejemplo $i$ en la muestra bootstrap; $n$: número de ejemplos y de extracciones.
- $e$: base de los logaritmos naturales.
:::

:::formula[Votación]
$$
\hat{f}_B(\mathbf{x}) = \operatorname{moda}\{\hat{f}_1(\mathbf{x}), \dots, \hat{f}_B(\mathbf{x})\}
$$

- $\hat{f}_b(\mathbf{x})$: clase de la hoja a la que llega $\mathbf{x}$ en el árbol $b$; $B$: número de árboles.
:::

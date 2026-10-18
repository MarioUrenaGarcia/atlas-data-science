---
id: dimension-vc
titulo: Dimensión VC
titulo_en: VC dimension
alias:
  - dimensión de Vapnik-Chervonenkis
  - fragmentación
  - función de crecimiento
modulo: 13
submodulo: '13.1'
orden: 19
nivel: avanzado
prerrequisitos:
  - aprendizaje-pac
relaciones:
  - tipo: relacionado
    id: complejidad-de-rademacher
etiquetas:
  - fragmentación
  - función de crecimiento
  - semiplanos
  - lema de Sauer
  - capacidad
resumen: >
  Mayor número de puntos que una clase de clasificadores puede fragmentar, es decir, separar con todas
  sus posibles etiquetas. Mide la capacidad de clases infinitas y controla cuántos datos se necesitan para aprender.
formula: '\operatorname{VC}(\mathcal{H}) = \max\{n : \Pi_{\mathcal{H}}(n) = 2^{n}\}, \qquad \Pi_{\mathcal{H}}(n) \le \sum_{i=0}^{d} \binom{n}{i}'
visualizacion:
  componente: LearningTheoryViz
  parametros:
    modo: fragmentacion
    clase: semiplanos
    puntos: [[0.25, 0.3], [0.75, 0.35], [0.45, 0.8]]
    valores:
      etiquetado: 0
    casos:
      - nombre: 'Tres sensores en triángulo'
        descripcion: 'Tres puntos que no están alineados: una recta produce los 8 etiquetados; las rectas fragmentan este conjunto.'
        valores: {etiquetado: 3}
      - nombre: 'Etiquetado separado por una recta'
        descripcion: 'El etiquetado 101 se logra con una recta que deja a los puntos 1 y 3 de un lado y al 2 del otro.'
        valores: {etiquetado: 5}
      - nombre: 'Todos de la misma clase'
        descripcion: 'El etiquetado 111 se logra con una recta que deja a todos los puntos del mismo lado.'
        valores: {etiquetado: 7}
referencias:
  - clave: murphy
  - clave: hastie-esl
publicado: true
---

## Intuición

Para medir qué tan flexible es una familia de clasificadores no basta contar sus parámetros: las rectas del plano son infinitas, y aun así son poco flexibles. La dimensión VC propone una prueba: colocar puntos y preguntar si la familia puede asignarles cualquier combinación de etiquetas. Si para cada una de las combinaciones existe un clasificador de la familia que la produce, se dice que la familia fragmenta esos puntos.

Con rectas en el plano, tres puntos que formen un triángulo se pueden fragmentar: cualquiera de las ocho combinaciones se separa con una recta. Con cuatro puntos no: si se colocan como las esquinas de un cuadrado y se etiquetan en diagonal, ninguna recta separa las dos diagonales, y con cualquier otra colocación siempre hay alguna combinación imposible. La dimensión VC de las rectas del plano es entonces 3.

El número importa porque controla la generalización. Si una familia puede fragmentar cualquier cantidad de puntos, puede explicar cualquier etiquetado, incluido el ruido, y su ajuste no garantiza nada. Si su dimensión VC es finita, el número de etiquetados distintos que produce crece solo como un polinomio en $n$, y con suficientes datos el error de entrenamiento se vuelve confiable.

## Definición

:::definicion[Fragmentación y dimensión VC]
Una clase $\mathcal{H}$ de clasificadores binarios **fragmenta** un conjunto $\{x_1, \dots, x_n\}$ si produce los $2^{n}$ etiquetados posibles de esos puntos. La **función de crecimiento** $\Pi_{\mathcal{H}}(n)$ es el mayor número de etiquetados distintos que $\mathcal{H}$ produce sobre $n$ puntos. La **dimensión VC** es
$$
\operatorname{VC}(\mathcal{H}) = \max\{n : \Pi_{\mathcal{H}}(n) = 2^{n}\},
$$
el tamaño del mayor conjunto que $\mathcal{H}$ fragmenta, o infinito si fragmenta conjuntos de cualquier tamaño.
:::

:::teorema[Lema de Sauer]
Si $\operatorname{VC}(\mathcal{H}) = d$ es finita, para todo $n$,
$$
\Pi_{\mathcal{H}}(n) \le \sum_{i=0}^{d} \binom{n}{i} \le \left(\frac{e n}{d}\right)^{d} \text{ si } n \ge d.
$$
:::

Para demostrar que la dimensión es $d$ basta encontrar un conjunto de $d$ puntos fragmentado y mostrar que ningún conjunto de $d + 1$ puntos lo es.

:::nota[Qué representa cada elemento]
- Los puntos = posiciones de tres sensores, cada uno con una etiqueta de alarma o normal.
- Un etiquetado = una combinación de alarmas, como 101.
- La clase = las rectas que dividen el plano en una zona de alarma y otra normal.
:::

:::nota[Qué hace cada parámetro]
- **Posición de los puntos:** se arrastran. Mientras los tres puntos no estén exactamente alineados, los ocho etiquetados siguen teniendo recta, aunque la recta tenga que pasar muy cerca de los puntos; solo con puntos exactamente alineados se pierde el etiquetado en que el del centro difiere de los extremos.
- **$k$, etiquetado mostrado:** elige cuál de los $2^{n}$ etiquetados se dibuja; sus dígitos en binario son las etiquetas de los puntos. Si aumenta, se recorren los etiquetados en orden.
:::

:::nota[Qué significa cada símbolo]
- $\mathcal{H}$: clase de clasificadores; $x_i$: punto $i$; $n$: número de puntos.
- $\Pi_{\mathcal{H}}(n)$: función de crecimiento; $2^{n}$: total de etiquetados.
- $d = \operatorname{VC}(\mathcal{H})$: dimensión VC; $\binom{n}{i}$: coeficiente binomial; $e$: base del logaritmo natural.
:::

## Cómo usar la visualización

La gráfica muestra los puntos con el etiquetado actual y, si existe, una hipótesis de la clase que lo produce: la recta y la zona que marca con 1. Debajo, una miniatura por cada uno de los $2^{n}$ etiquetados, con borde continuo si la clase lo produce y punteado si no. Al hacer clic en una miniatura se muestra ese etiquetado. La reproducción las recorre en orden y los puntos se pueden arrastrar.

Recorre los ocho etiquetados del triángulo y comprueba que todos tienen recta. Arrastra el punto 2 hacia el segmento que une los puntos 1 y 3 y observa cómo la recta del etiquetado 101 tiene que pasar cada vez más cerca de los puntos. En las figuras de abajo, localiza los dos etiquetados imposibles de cuatro puntos en cuadrado y el que se pierde con tres puntos alineados.

## Ejemplo

Se calcula la dimensión VC de los intervalos de la recta, $h(x) = \mathbf{1}\{a \le x \le b\}$.

1. Dos puntos $x_1 < x_2$: los etiquetados 00, 10, 01 y 11 se producen con un intervalo vacío, uno que cubre solo $x_1$, uno que cubre solo $x_2$ y uno que cubre ambos. Se fragmentan, así que la dimensión es al menos 2.
2. Tres puntos $x_1 < x_2 < x_3$: el etiquetado 101 exige cubrir $x_1$ y $x_3$ sin cubrir $x_2$, imposible para un intervalo. Ningún conjunto de tres puntos se fragmenta; la dimensión VC es 2.
3. Función de crecimiento sobre tres puntos: los intervalos producen 7 de los 8 etiquetados. El lema de Sauer da $\binom{3}{0} + \binom{3}{1} + \binom{3}{2} = 1 + 3 + 3 = 7$: la cota se alcanza.
4. Para las rectas del plano, con $d = 3$ y cuatro puntos, Sauer da $1 + 4 + 6 + 4 = 15$; en el cuadrado se producen 14, porque faltan los dos etiquetados en diagonal.
5. Con $n = 100$ puntos, las rectas producen a lo más $\sum_{i=0}^{3} \binom{100}{i} = 166{,}751$ etiquetados, una fracción ínfima de los $2^{100}$ posibles.

:::figura[Intervalos sobre tres puntos: siete etiquetados tienen borde continuo y el 101 tiene borde punteado; la dimensión VC de los intervalos es 2.]{componente="LearningTheoryViz"}
```yaml
modo: fragmentacion
clase: intervalos
puntos: [[0.2, 0.5], [0.5, 0.5], [0.8, 0.5]]
valores:
  etiquetado: 5
```
:::

## Propiedades

- **Semiplanos en $\mathbb{R}^{d}$:** tienen dimensión VC $d + 1$; en el plano, 3.
- **Polinomio contra exponencial:** con dimensión finita $d$, la función de crecimiento es a lo más del orden de $n^{d}$ en lugar de $2^{n}$.
- **Aprendibilidad:** una clase de clasificadores binarios es aprendible PAC si y solo si su dimensión VC es finita.
- **No es el número de parámetros:** la clase $\{\mathbf{1}\{\sin(\omega x) > 0\}\}$ tiene un solo parámetro y dimensión VC infinita.
- **Complejidad de muestra:** el número de datos necesario crece en proporción a $d$.

:::figura[Cuatro puntos en cuadrado: catorce de los dieciséis etiquetados tienen recta; los dos en diagonal no, así que las rectas no fragmentan este conjunto; con cuatro puntos cualesquiera ocurre lo mismo, y la dimensión VC es 3.]{componente="LearningTheoryViz"}
```yaml
modo: fragmentacion
clase: semiplanos
puntos: [[0.25, 0.25], [0.75, 0.25], [0.75, 0.75], [0.25, 0.75]]
valores:
  etiquetado: 10
```
:::

## Errores comunes

- **Exigir que se fragmente cualquier conjunto de d puntos.** Basta con que exista un conjunto de $d$ puntos fragmentado; tres puntos alineados no se fragmentan con rectas y la dimensión sigue siendo 3.
- **Confundir dimensión VC con número de parámetros.** Coinciden en muchos ejemplos lineales, pero no en general.
- **Probar la cota superior con un solo conjunto.** Para mostrar que $d + 1$ puntos no se fragmentan hay que razonar sobre todos los conjuntos de ese tamaño.
- **Aplicarla a regresión sin más.** La definición es para clasificadores binarios; para salidas reales se usan extensiones como la pseudodimensión.

:::figura[Tres puntos alineados: el etiquetado 101 no tiene recta; este conjunto no se fragmenta, aunque la dimensión VC de las rectas siga siendo 3.]{componente="LearningTheoryViz"}
```yaml
modo: fragmentacion
clase: semiplanos
puntos: [[0.2, 0.2], [0.5, 0.5], [0.8, 0.8]]
valores:
  etiquetado: 5
```
:::

## Conexiones

Extiende el [[aprendizaje-pac]] a clases infinitas y da una medida precisa de la [[capacidad-de-un-modelo]]. La [[complejidad-de-rademacher]] es una alternativa que depende de los datos, y ambas alimentan las [[cotas-de-generalizacion]]. El lema de Sauer es un resultado de conteo con coeficientes binomiales, como los de la [[distribucion-binomial]].

## Formulario

:::formula[Dimensión VC]
$$
\operatorname{VC}(\mathcal{H}) = \max\{n : \Pi_{\mathcal{H}}(n) = 2^{n}\}
$$

- $\mathcal{H}$: clase de clasificadores; $\Pi_{\mathcal{H}}(n)$: mayor número de etiquetados que la clase produce sobre $n$ puntos; $2^{n}$: total posible; $\max$: el mayor $n$ que cumple la igualdad.
:::

:::formula[Lema de Sauer]
$$
\Pi_{\mathcal{H}}(n) \le \sum_{i=0}^{d} \binom{n}{i} \le \left(\frac{e n}{d}\right)^{d}
$$

- $\Pi_{\mathcal{H}}(n)$: función de crecimiento; $n$: número de puntos; $d$: dimensión VC; $\binom{n}{i}$: coeficiente binomial; $e$: base del logaritmo natural, cerca de 2.718; la segunda desigualdad vale para $n \ge d$.
:::

:::formula[Semiplanos en d dimensiones]
$$
\mathcal{H} = \{\mathbf{x} \mapsto \mathbf{1}\{\mathbf{w}^\top \mathbf{x} > b\}\},\qquad \operatorname{VC}(\mathcal{H}) = d + 1
$$

- $\mathcal{H}$: clase de los semiplanos; $\mathbf{x} \in \mathbb{R}^{d}$: punto de entrada; $\mathbf{w} \in \mathbb{R}^{d}$: vector normal; $\mathbf{w}^\top \mathbf{x}$: producto punto; $b$: umbral; $\mathbf{1}\{\cdot\}$: indicadora, vale 1 si la condición se cumple y 0 si no; $d$: dimensión del espacio de entradas.
:::

:::formula[Crecimiento de los intervalos]
$$
\Pi(n) = \frac{n(n+1)}{2} + 1
$$

- $\Pi(n)$: número de etiquetados que los intervalos producen sobre $n$ puntos distintos de la recta; $n$: número de puntos.
:::

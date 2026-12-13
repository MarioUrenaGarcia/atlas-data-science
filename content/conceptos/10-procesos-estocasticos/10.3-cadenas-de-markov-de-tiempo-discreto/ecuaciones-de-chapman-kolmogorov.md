---
id: ecuaciones-de-chapman-kolmogorov
titulo: Ecuaciones de Chapman-Kolmogorov
titulo_en: Chapman-Kolmogorov equations
alias:
  - probabilidades de transición en n pasos
  - potencias de la matriz de transición
modulo: 10
submodulo: '10.3'
orden: 4
nivel: intermedio
prerrequisitos:
  - matriz-de-transicion
etiquetas:
  - cadenas de Markov
  - potencias de matrices
  - probabilidad total
  - transiciones en varios pasos
resumen: >
  La probabilidad de ir de i a j en m + n pasos se obtiene sumando, sobre cada estado intermedio k,
  la de ir de i a k en m pasos y de k a j en n pasos. En forma matricial, P⁽ᵐ⁺ⁿ⁾ = PᵐPⁿ.
formula: 'p_{ij}^{(m+n)} = \sum_{k \in S} p_{ik}^{(m)}\, p_{kj}^{(n)}, \qquad \mathbf{P}^{(m+n)} = \mathbf{P}^{m}\mathbf{P}^{n}'
visualizacion:
  componente: MarkovAnalysis
  parametros:
    modo: potencias
    estados:
      - Sol
      - Nube
      - Lluvia
    matriz:
      - [0.7, 0.2, 0.1]
      - [0.3, 0.4, 0.3]
      - [0.2, 0.3, 0.5]
    m: 1
    n: 2
referencias:
  - clave: ross-procesos
  - clave: norris
publicado: true
---

## Intuición

Para saber la probabilidad de que llueva dentro de tres días sabiendo que hoy está nublado, se puede pensar en todas las formas de llegar: el clima de mañana puede ser cualquiera de los tres, y desde cada uno hay que llegar a lluvia en los dos días restantes. Se suman las probabilidades de cada ruta, pesadas por la probabilidad de pasar por ese estado intermedio.

Las ecuaciones de Chapman-Kolmogorov formalizan esta idea: un recorrido largo se parte en dos tramos, y el estado en el punto de corte se suma sobre todas sus posibilidades. Funciona porque, por la propiedad de Markov, una vez que la cadena está en el estado intermedio, el segundo tramo no depende de cómo llegó ahí.

La consecuencia práctica es que las probabilidades a varios pasos son potencias de la matriz de transición. Multiplicar matrices es exactamente sumar sobre estados intermedios: la entrada $(i, j)$ del producto es el renglón $i$ de la primera matriz por la columna $j$ de la segunda.

## Definición

:::teorema[Ecuaciones de Chapman-Kolmogorov]
Sea $p_{ij}^{(n)} = P(X_{m+n} = j \mid X_m = i)$ la probabilidad de transición en $n$ pasos de una cadena homogénea. Para todos $m, n \ge 0$ y $i, j \in S$,
$$
p_{ij}^{(m+n)} = \sum_{k \in S} p_{ik}^{(m)}\, p_{kj}^{(n)}.
$$
En forma matricial, con $\mathbf{P}^{(n)} = (p_{ij}^{(n)})$: $\mathbf{P}^{(m+n)} = \mathbf{P}^{(m)}\mathbf{P}^{(n)}$, y por inducción $\mathbf{P}^{(n)} = \mathbf{P}^n$.
:::

:::demostracion
Por la ley de probabilidad total sobre el estado en el instante $m$ y por la propiedad de Markov,
$P(X_{m+n} = j \mid X_0 = i) = \sum_k P(X_m = k \mid X_0 = i)\,P(X_{m+n} = j \mid X_m = k, X_0 = i) = \sum_k p_{ik}^{(m)} p_{kj}^{(n)}$.
:::

:::nota[Qué significa cada símbolo]
- $p_{ij}^{(n)}$: probabilidad de pasar de $i$ a $j$ en exactamente $n$ pasos.
- $m$, $n$: longitudes del primer y del segundo tramo.
- $k$: estado intermedio, al final del primer tramo.
- $S$: espacio de estados.
- $X_m$: estado en el instante $m$.
- $\mathbf{P}^{(n)}$: matriz de transición en $n$ pasos.
- $\mathbf{P}^n$: potencia $n$ de la matriz de transición de un paso.
:::

## Cómo usar la visualización

Arriba aparecen $\mathbf{P}^m$, $\mathbf{P}^n$ y su producto $\mathbf{P}^{m+n}$, que se llena entrada por entrada: para cada una se resaltan el renglón de la primera matriz y la columna de la segunda. La fórmula del encabezado muestra la suma de la entrada actual con sus números. Abajo, el diagrama de rutas dibuja cada camino $i \to k \to j$ y las barras muestran cuánto aporta cada estado intermedio $k$.

Los controles fijan la longitud del primer tramo $m$ y del segundo $n$.

Experimentos sugeridos:

- Con $m = 1$ y $n = 1$, verifica que la entrada (Sol, Lluvia) de $\mathbf{P}^2$ es 0.18, como en el ejemplo.
- Aumenta $n$ a 10 y observa que los renglones de $\mathbf{P}^{m+n}$ se vuelven casi iguales: el estado inicial deja de importar.

## Ejemplo

Con la matriz del clima (Sol, Nube, Lluvia)
$$
\mathbf{P} = \begin{pmatrix} 0.7 & 0.2 & 0.1 \\ 0.3 & 0.4 & 0.3 \\ 0.2 & 0.3 & 0.5 \end{pmatrix},
$$
una agricultora quiere la probabilidad de lluvia pasado mañana si hoy hay sol:

1. Rutas por el estado de mañana: Sol, Sol, Lluvia ($0.7 \cdot 0.1 = 0.07$); Sol, Nube, Lluvia ($0.2 \cdot 0.3 = 0.06$); Sol, Lluvia, Lluvia ($0.1 \cdot 0.5 = 0.05$).
2. Suma: $p_{SL}^{(2)} = 0.07 + 0.06 + 0.05 = 0.18$.
3. Es la entrada (Sol, Lluvia) de $\mathbf{P}^2$, renglón Sol de $\mathbf{P}$ por columna Lluvia de $\mathbf{P}$.
4. Para tres días, con $m = 1$ y $n = 2$: $p_{NN}^{(3)} = 0.30 \cdot 0.25 + 0.40 \cdot 0.31 + 0.30 \cdot 0.31 = 0.292$, usando la columna Nube de $\mathbf{P}^2$, que es $(0.25, 0.31, 0.31)$.

:::figura[El ejemplo de la agricultora: con m = 1 y n = 1 se construye P² entrada por entrada; la entrada (Sol, Lluvia) vale 0.18.]{componente="MarkovAnalysis"}
```yaml
modo: potencias
estados:
  - Sol
  - Nube
  - Lluvia
matriz:
  - [0.7, 0.2, 0.1]
  - [0.3, 0.4, 0.3]
  - [0.2, 0.3, 0.5]
m: 1
n: 1
```
:::

## Propiedades

- **Potencias.** $\mathbf{P}^{(n)} = \mathbf{P}^n$; las probabilidades a $n$ pasos se calculan con $\log_2 n$ multiplicaciones elevando al cuadrado.
- **Semigrupo.** $\mathbf{P}^{m}\mathbf{P}^{n} = \mathbf{P}^{n}\mathbf{P}^{m} = \mathbf{P}^{m+n}$: el orden de los tramos no importa.
- **Desigualdad útil.** $p_{ij}^{(m+n)} \ge p_{ik}^{(m)} p_{kj}^{(n)}$ para cualquier $k$; si se puede ir de $i$ a $k$ y de $k$ a $j$, se puede ir de $i$ a $j$.
- **Distribución en $n$ pasos.** $\boldsymbol{\mu}_n = \boldsymbol{\mu}_0\mathbf{P}^n$.
- **Límite.** En cadenas irreducibles y aperiódicas, todos los renglones de $\mathbf{P}^n$ tienden a la distribución estacionaria.

:::figura[Propiedad de semigrupo: en un modelo de calificaciones crediticias, con m = 2 y n = 3 se obtiene P⁵; cambiar el orden de los tramos da la misma matriz.]{componente="MarkovAnalysis"}
```yaml
modo: potencias
estados:
  - AAA
  - BB
  - C
  - Default
matriz:
  - [0.9, 0.08, 0.02, 0]
  - [0.05, 0.85, 0.08, 0.02]
  - [0.01, 0.1, 0.79, 0.1]
  - [0, 0, 0, 1]
m: 2
n: 3
```
:::

:::figura[Propiedad límite: con un tramo largo (n = 12) los renglones de la matriz del clima ya casi no dependen del estado inicial.]{componente="MarkovAnalysis"}
```yaml
modo: potencias
estados:
  - Sol
  - Nube
  - Lluvia
matriz:
  - [0.7, 0.2, 0.1]
  - [0.3, 0.4, 0.3]
  - [0.2, 0.3, 0.5]
m: 1
n: 12
```
:::

## Errores comunes

- **Elevar al cuadrado la entrada.** $p_{ij}^{(2)} \ne (p_{ij})^2$: la segunda expresión no corresponde a ninguna ruta de dos pasos salvo cuando $i = j$. La ruta que repite el paso directo es $i \to j \to j$, con probabilidad $p_{ij}\,p_{jj}$, y es solo uno de los sumandos de $p_{ij}^{(2)} = \sum_k p_{ik}p_{kj}$.
- **Olvidar rutas.** La suma recorre todos los estados intermedios, incluidos $i$ y $j$.
- **Multiplicar en el orden equivocado con cadenas no homogéneas.** Si las matrices cambian con el tiempo, $\mathbf{P}_1\mathbf{P}_2 \ne \mathbf{P}_2\mathbf{P}_1$ en general.

:::figura[Error común: elevar al cuadrado la entrada. En un modelo de rotación de personal con m = 1 y n = 1, la entrada (Junior, Senior) de P² vale 0.6 × 0.2 + 0.2 × 0.3 + 0.2 × 0.8 = 0.34, la suma de las rutas por Junior, Medio y Senior, y no el cuadrado de 0.2.]{componente="MarkovAnalysis"}
```yaml
modo: potencias
estados:
  - Junior
  - Medio
  - Senior
matriz:
  - [0.6, 0.2, 0.2]
  - [0.1, 0.6, 0.3]
  - [0.05, 0.15, 0.8]
m: 1
n: 1
```
:::

## Conexiones

Se deduce de la [[ley-de-probabilidad-total]] y de la [[propiedad-de-markov]], y convierte la [[matriz-de-transicion]] en una herramienta de cálculo mediante la [[multiplicacion-de-matrices-como-transformacion-lineal]]. Los [[arboles-de-probabilidad]] muestran las mismas rutas desplegadas, y la [[regla-del-producto]] da la probabilidad de cada ruta.

## Formulario

:::formula[Ecuaciones de Chapman-Kolmogorov]
$$
p_{ij}^{(m+n)} = \sum_{k \in S} p_{ik}^{(m)}\, p_{kj}^{(n)}
$$

- $p_{ij}^{(m+n)}$: probabilidad de ir de $i$ a $j$ en $m + n$ pasos.
- $p_{ik}^{(m)}$: probabilidad de ir de $i$ a $k$ en $m$ pasos.
- $p_{kj}^{(n)}$: probabilidad de ir de $k$ a $j$ en $n$ pasos.
- $k$: estado intermedio; $S$: espacio de estados.
- $m$, $n$: longitudes de los tramos.
:::

:::formula[Forma matricial]
$$
\mathbf{P}^{(m+n)} = \mathbf{P}^{(m)}\mathbf{P}^{(n)}, \qquad \mathbf{P}^{(n)} = \mathbf{P}^n
$$

- $\mathbf{P}^{(n)}$: matriz de transición en $n$ pasos.
- $\mathbf{P}^n$: potencia $n$ de la matriz de un paso $\mathbf{P}$.
- $m$, $n$: longitudes de los tramos.
:::

:::formula[Distribución en n pasos]
$$
\boldsymbol{\mu}_n = \boldsymbol{\mu}_0\mathbf{P}^n
$$

- $\boldsymbol{\mu}_n$: vector fila de probabilidades en el instante $n$.
- $\boldsymbol{\mu}_0$: distribución inicial.
- $\mathbf{P}^n$: matriz de transición en $n$ pasos.
:::

:::formula[Cota por una ruta]
$$
p_{ij}^{(m+n)} \ge p_{ik}^{(m)}\, p_{kj}^{(n)}
$$

- $k$: cualquier estado intermedio.
- $p_{ij}^{(\cdot)}$: probabilidades de transición en varios pasos.
:::

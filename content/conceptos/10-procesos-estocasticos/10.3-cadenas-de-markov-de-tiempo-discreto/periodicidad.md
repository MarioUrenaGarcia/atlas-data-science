---
id: periodicidad
titulo: Periodicidad
titulo_en: Periodicity
alias:
  - periodo de un estado
  - cadena aperiódica
  - cadena periódica
modulo: 10
submodulo: '10.3'
orden: 8
nivel: intermedio
prerrequisitos:
  - irreducibilidad
etiquetas:
  - cadenas de Markov
  - periodo
  - máximo común divisor
  - convergencia
resumen: >
  El periodo de un estado es el máximo común divisor de las longitudes de los caminos que regresan a
  él. Si vale 1 el estado es aperiódico; si vale d > 1 la cadena solo puede regresar cada d pasos.
formula: 'd(i) = \operatorname{mcd}\{n \ge 1 : p_{ii}^{(n)} > 0\}'
visualizacion:
  componente: MarkovAnalysis
  parametros:
    modo: periodo
    estados:
      - Bodega
      - Tienda A
      - Tienda B
      - Tienda C
    matriz:
      - [0, 0.5, 0.3, 0.2]
      - [1, 0, 0, 0]
      - [1, 0, 0, 0]
      - [1, 0, 0, 0]
    estado: 0
    pasos: 16
referencias:
  - clave: norris
  - clave: karlin-taylor
publicado: true
---

## Intuición

Un camión de reparto sale cada mañana de la bodega hacia una de tres tiendas, elegida al azar, y al día siguiente regresa a la bodega. Aunque el destino es aleatorio, hay un ritmo rígido: el camión está en la bodega los días pares y en alguna tienda los días impares. Nunca está en la bodega un día impar.

Ese ritmo es la periodicidad. El periodo de un estado es el paso fijo con el que la cadena puede regresar a él: aquí, el camión solo puede volver a la bodega en 2, 4, 6, ... días, así que el periodo es 2. La probabilidad de estar en la bodega no se estabiliza: oscila entre 1 y 0 para siempre.

Basta un pequeño cambio para romper el ritmo. Si algún día el camión puede quedarse en la bodega, aparece un camino de regreso de longitud 1, y el máximo común divisor de las longitudes posibles pasa a ser 1. La cadena se vuelve aperiódica y la probabilidad de estar en cada lugar converge. Por eso la periodicidad es el obstáculo que, junto con la reducibilidad, impide que una cadena se estabilice.

## Definición

:::definicion[Periodo]
El periodo de un estado $i$ es
$$
d(i) = \operatorname{mcd}\{n \ge 1 : p_{ii}^{(n)} > 0\},
$$
el máximo común divisor de las longitudes de los caminos que salen de $i$ y regresan a $i$. Si $d(i) = 1$ el estado es **aperiódico**; si $d(i) > 1$, **periódico**.
:::

Todos los estados de una misma clase de comunicación tienen el mismo periodo, de modo que una cadena irreducible tiene un periodo $d$. En ese caso los estados se dividen en $d$ grupos $C_0, \dots, C_{d-1}$ y la cadena pasa de $C_r$ a $C_{r+1 \bmod d}$ en cada paso.

:::nota[Qué significa cada símbolo]
- $d(i)$: periodo del estado $i$.
- $\operatorname{mcd}$: máximo común divisor.
- $n$: longitud de un camino de regreso.
- $p_{ii}^{(n)}$: probabilidad de estar en $i$ después de $n$ pasos partiendo de $i$.
- $C_0, \dots, C_{d-1}$: grupos cíclicos de estados.
- $r + 1 \bmod d$: el grupo siguiente, contando en forma circular.
:::

## Cómo usar la visualización

Partiendo de un estado elegido, la probabilidad se esparce por el diagrama paso a paso. La gráfica de barras muestra $p_{ii}^{(n)}$ para cada $n$: solo es positiva en los múltiplos del periodo. La fórmula de arriba va calculando el máximo común divisor de las longitudes de regreso encontradas hasta el paso actual.

El control fija el estado de partida.

Experimentos sugeridos:

- Con Bodega como estado de partida, observa que las barras aparecen solo en $n$ par y que el máximo común divisor se fija en 2.
- Elige una tienda como estado de partida y verifica que su periodo también es 2: el periodo es propiedad de la clase.

## Ejemplo

El camión de reparto (Bodega, Tienda A, Tienda B, Tienda C) usa la matriz de la visualización.

1. Desde Bodega, en un paso la cadena está en alguna tienda: $p_{BB}^{(1)} = 0$.
2. En dos pasos regresa con certeza: $p_{BB}^{(2)} = 0.5 + 0.3 + 0.2 = 1$.
3. En general, $p_{BB}^{(n)} = 1$ si $n$ es par y 0 si es impar. Las longitudes de regreso son $\{2, 4, 6, \dots\}$ y su máximo común divisor es 2.
4. Los grupos cíclicos son $C_0 = \{\text{Bodega}\}$ y $C_1 = \{\text{Tienda A}, \text{Tienda B}, \text{Tienda C}\}$.
5. Si el camión se quedara en la bodega con probabilidad 0.2, aparecería la longitud 1 y el periodo sería $\operatorname{mcd}\{1, 2, \dots\} = 1$.

:::figura[El ejemplo del camión de reparto: partiendo de Bodega, el regreso solo es posible en pasos pares y el periodo es 2.]{componente="MarkovAnalysis"}
```yaml
modo: periodo
estados:
  - Bodega
  - Tienda A
  - Tienda B
  - Tienda C
matriz:
  - [0, 0.5, 0.3, 0.2]
  - [1, 0, 0, 0]
  - [1, 0, 0, 0]
  - [1, 0, 0, 0]
estado: 0
pasos: 12
```
:::

## Propiedades

- **Propiedad de clase.** Si $i \leftrightarrow j$, entonces $d(i) = d(j)$.
- **Lazos.** Si $p_{ii} > 0$, el estado es aperiódico, y con él toda su clase.
- **Ciclos de longitudes coprimas.** Si hay caminos de regreso de longitudes 3 y 4, el periodo es 1 aunque no haya lazos.
- **Positividad eventual.** Si $i$ es aperiódico, $p_{ii}^{(n)} > 0$ para todo $n$ suficientemente grande.
- **No convergencia.** En una cadena irreducible de periodo $d > 1$, $p_{ii}^{(n)}$ no converge; sí converge el promedio de $d$ pasos consecutivos.

:::figura[Propiedad de los lazos: si el camión puede quedarse en la bodega (probabilidad 0.2), aparece la longitud 1 y el periodo es 1.]{componente="MarkovAnalysis"}
```yaml
modo: periodo
estados:
  - Bodega
  - Tienda A
  - Tienda B
  - Tienda C
matriz:
  - [0.2, 0.4, 0.24, 0.16]
  - [1, 0, 0, 0]
  - [1, 0, 0, 0]
  - [1, 0, 0, 0]
estado: 0
pasos: 12
```
:::

:::figura[Propiedad de ciclos coprimos: en una ruta de autobús con un atajo, los regresos de longitud 3 y 4 dan periodo 1.]{componente="MarkovAnalysis"}
```yaml
modo: periodo
estados:
  - Terminal
  - Parada 1
  - Parada 2
  - Parada 3
matriz:
  - [0, 1, 0, 0]
  - [0, 0, 1, 0]
  - [0.5, 0, 0, 0.5]
  - [1, 0, 0, 0]
estado: 0
pasos: 20
```
:::

:::figura[Caso periódico de periodo 4: un ciclo de cuatro turnos sin atajos regresa solo cada 4 pasos.]{componente="MarkovAnalysis"}
```yaml
modo: periodo
estados:
  - Lunes
  - Martes
  - Miércoles
  - Jueves
matriz:
  - [0, 1, 0, 0]
  - [0, 0, 1, 0]
  - [0, 0, 0, 1]
  - [1, 0, 0, 0]
estado: 0
pasos: 16
```
:::

## Errores comunes

- **Tomar como periodo la longitud del regreso más corto.** Es el máximo común divisor de todas las longitudes: con regresos de 3 y 4 el periodo es 1, no 3.
- **Pensar que periódico significa determinista.** El camión elige su tienda al azar y aun así la cadena tiene periodo 2.
- **Creer que aperiódico exige lazos.** Basta con ciclos de longitudes coprimas.

:::figura[Error común: el regreso más corto no es el periodo. En la ruta de autobús el primer regreso posible es a los 3 pasos, pero el periodo es 1.]{componente="MarkovAnalysis"}
```yaml
modo: periodo
estados:
  - Terminal
  - Parada 1
  - Parada 2
  - Parada 3
matriz:
  - [0, 1, 0, 0]
  - [0, 0, 1, 0]
  - [0.5, 0, 0, 0.5]
  - [1, 0, 0, 0]
estado: 2
pasos: 24
```
:::

## Conexiones

Se define para cadenas cuya estructura se estudia con la [[irreducibilidad]] y las [[clases-de-comunicacion]]. Las [[caminatas-aleatorias-en-grafos]] bipartitos y la [[caminata-aleatoria-simple]] tienen periodo 2, porque solo regresan en un número par de pasos. El cálculo del periodo usa el máximo común divisor, y la positividad eventual se demuestra con propiedades de los números enteros vistas en [[induccion-matematica]].

## Formulario

:::formula[Periodo de un estado]
$$
d(i) = \operatorname{mcd}\{n \ge 1 : p_{ii}^{(n)} > 0\}
$$

- $d(i)$: periodo del estado $i$.
- $\operatorname{mcd}$: máximo común divisor.
- $n$: longitud de un camino de regreso.
- $p_{ii}^{(n)}$: probabilidad de regresar a $i$ en $n$ pasos.
:::

:::formula[Estructura cíclica]
$$
P(X_{n+1} \in C_{r+1 \bmod d} \mid X_n \in C_r) = 1
$$

- $C_0, \dots, C_{d-1}$: grupos cíclicos de una cadena irreducible de periodo $d$.
- $r$: índice del grupo actual.
- $X_n$: estado en el instante $n$.
- $\bmod$: residuo de la división entre $d$.
:::

:::formula[Positividad eventual]
$$
d(i) = 1 \implies \exists\, N:\ p_{ii}^{(n)} > 0 \text{ para todo } n \ge N
$$

- $N$: instante a partir del cual el regreso siempre es posible.
- $p_{ii}^{(n)}$: probabilidad de regreso en $n$ pasos.
:::

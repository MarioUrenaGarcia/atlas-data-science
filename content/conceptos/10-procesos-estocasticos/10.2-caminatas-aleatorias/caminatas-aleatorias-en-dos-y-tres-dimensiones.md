---
id: caminatas-aleatorias-en-dos-y-tres-dimensiones
titulo: Caminatas aleatorias en dos y tres dimensiones
titulo_en: Random walks in two and three dimensions
alias:
  - caminata en la red cuadrada
  - caminata en la red cúbica
  - caminata en Z^d
modulo: 10
submodulo: '10.2'
orden: 8
nivel: basico
prerrequisitos:
  - caminata-aleatoria-simple
  - vectores-y-operaciones-con-vectores
etiquetas:
  - caminatas aleatorias
  - redes
  - difusión
  - número de sitios visitados
resumen: >
  En la red ℤᵈ la caminata se mueve una unidad en una de las 2d direcciones al azar. Su distancia al
  origen crece como √n en toda dimensión, pero cuántas veces repite sitios depende de la dimensión.
formula: '\mathbf{S}_n = \sum_{i=1}^{n} \boldsymbol{\xi}_i, \qquad \mathbb{E}\big[\|\mathbf{S}_n\|^2\big] = n'
visualizacion:
  componente: RandomWalkLab
  parametros:
    modo: dimensiones
    dimension: 2
    pasos: 5000
referencias:
  - clave: durrett
  - clave: norris
publicado: true
---

## Intuición

Una gota de tinta en agua quieta se expande porque cada molécula de tinta recibe choques al azar en todas direcciones. Un modelo sencillo de ese movimiento es una partícula en una cuadrícula que en cada instante salta a una de las celdas vecinas, elegida al azar. En el plano hay cuatro vecinas; en el espacio, seis.

Dos cosas distinguen este movimiento. La primera es la que comparten todas las dimensiones: la distancia al punto de partida crece como la raíz cuadrada del tiempo. Cuadruplicar el tiempo solo duplica el alcance típico. Por eso la difusión es eficiente a distancias cortas y muy lenta a distancias largas.

La segunda depende de la dimensión. En el plano la partícula vuelve una y otra vez sobre sus propios pasos: el rastro queda lleno de rizos densos y solo una fracción decreciente de sus pasos visita sitios nuevos. En el espacio hay tantas direcciones disponibles que la mayoría de los pasos llevan a sitios que nunca había visitado, y el rastro parece una madeja suelta que se aleja.

## Definición

:::definicion[Caminata aleatoria simple en ℤᵈ]
Sean $\boldsymbol{\xi}_1, \boldsymbol{\xi}_2, \dots$ vectores aleatorios independientes, cada uno uniforme sobre los $2d$ vectores unitarios $\pm\mathbf{e}_1, \dots, \pm\mathbf{e}_d$ de $\mathbb{Z}^d$. La caminata aleatoria simple simétrica en $\mathbb{Z}^d$ es
$$
\mathbf{S}_0 = \mathbf{0}, \qquad \mathbf{S}_n = \boldsymbol{\xi}_1 + \cdots + \boldsymbol{\xi}_n.
$$
:::

Cada coordenada de $\mathbf{S}_n$ es una caminata unidimensional "perezosa", que se mueve con probabilidad $1/d$ en cada paso. Como los pasos tienen media cero, norma 1 y son independientes,
$$
\mathbb{E}[\mathbf{S}_n] = \mathbf{0}, \qquad \mathbb{E}\big[\|\mathbf{S}_n\|^2\big] = \sum_{i=1}^{n}\mathbb{E}\big[\|\boldsymbol{\xi}_i\|^2\big] = n.
$$
El **rango** $R_n$ es el número de sitios distintos visitados hasta el paso $n$.

:::nota[Qué significa cada símbolo]
- $\mathbb{Z}^d$: puntos de coordenadas enteras en dimensión $d$.
- $\mathbf{e}_j$: vector unitario en la dirección $j$.
- $\boldsymbol{\xi}_i$: paso $i$, uno de los $2d$ vectores $\pm\mathbf{e}_j$ con probabilidad $1/(2d)$.
- $\mathbf{S}_n$: posición después de $n$ pasos.
- $\|\mathbf{S}_n\|$: distancia euclidiana al origen.
- $R_n$: número de sitios distintos visitados.
:::

## Cómo usar la visualización

La caminata deja su rastro a medida que avanza: los pasos recientes en color intenso y los antiguos más tenues. El punto amarillo es el origen y el anaranjado, la posición actual. En tres dimensiones la imagen gira lentamente y la intensidad del color indica la profundidad. El panel muestra la distancia al origen junto a $\sqrt{n}$, los regresos al origen, los sitios distintos visitados y la proporción de pasos que llevaron a un sitio nuevo.

El selector cambia la dimensión; el control fija el número de pasos.

Experimentos sugeridos:

- En el plano, observa que la proporción de sitios nuevos por paso baja lentamente con el tiempo.
- Cambia al espacio y observa que esa proporción se estabiliza cerca de 0.66.
- Compara la distancia al origen con $\sqrt{n}$ en ambas dimensiones: son del mismo orden.

## Ejemplo

Un robot recolector se mueve al azar en un almacén cuadriculado muy grande, una celda por segundo, durante $n = 10000$ segundos.

1. Distancia cuadrática media: $\mathbb{E}\|\mathbf{S}_n\|^2 = 10000$, así que la distancia típica es $\sqrt{10000} = 100$ celdas.
2. Para alejarse en promedio 200 celdas necesitaría 40000 segundos, cuatro veces más.
3. Celdas distintas visitadas: en el plano el término dominante es $\pi n / \log n = 31416/9.21 \approx 3400$, pero con $n = 10000$ el valor esperado de $R_n$ es cercano a 2900: menos de un tercio de los pasos llega a una celda nueva.
4. Si el robot fuera un dron en una red tridimensional, $R_n \approx 0.66\,n = 6600$ celdas distintas.

:::figura[El ejemplo del robot: 10000 pasos en el plano; la distancia final es del orden de 100 y el rastro está lleno de rizos.]{componente="RandomWalkLab"}
```yaml
modo: dimensiones
dimension: 2
pasos: 10000
```
:::

## Propiedades

- **Escala de la raíz.** $\mathbb{E}\|\mathbf{S}_n\|^2 = n$ en toda dimensión; $\mathbf{S}_n/\sqrt{n}$ converge a una normal con covarianza $\mathbf{I}/d$.
- **Coordenadas.** Cada coordenada tiene varianza $n/d$; en el plano, girando los ejes 45 grados, las dos coordenadas nuevas son caminatas unidimensionales independientes.
- **Recurrencia.** La caminata regresa al origen con probabilidad 1 en el plano y con probabilidad 0.34 en el espacio.
- **Rango.** En el plano $R_n \sim \pi n/\log n$; en el espacio $R_n/n \to 1 - 0.3405 = 0.6595$, la probabilidad de no regresar nunca.
- **Isotropía a gran escala.** Aunque solo se mueve en direcciones de la red, a gran escala el rastro no tiene dirección preferida.

:::figura[Propiedad del rango en el espacio: con 8000 pasos en tres dimensiones, cerca de 66 % de los pasos visitan un sitio nuevo.]{componente="RandomWalkLab"}
```yaml
modo: dimensiones
dimension: 3
pasos: 8000
```
:::

## Errores comunes

- **Pensar que la distancia crece linealmente.** Crece como $\sqrt{n}$; duplicar el tiempo multiplica la distancia típica solo por 1.41.
- **Creer que en el plano la caminata "se pierde" porque el rastro se aleja.** Se aleja como $\sqrt{n}$, pero vuelve al origen con probabilidad 1; en el espacio no.
- **Suponer que las coordenadas son independientes.** En la red cuadrada, si se mueve en $x$ no se mueve en $y$; las coordenadas originales no son independientes, las giradas sí.

:::figura[Error común: crecimiento lineal. Con 2000 pasos en el plano la distancia cuadrática media es √2000 = 45; cada caminata se desvía de ese valor, pero nunca se acerca a 2000.]{componente="RandomWalkLab"}
```yaml
modo: dimensiones
dimension: 2
pasos: 2000
```
:::

## Conexiones

Extiende la [[caminata-aleatoria-simple]] a vectores, con la norma estudiada en [[vectores-y-operaciones-con-vectores]]. La diferencia entre el plano y el espacio es el tema de [[recurrencia-y-transitoriedad]]. El límite $\mathbf{S}_n/\sqrt{n}$ es una [[distribucion-normal-multivariada]] por el [[tcl-multivariado]], y a gran escala la caminata se aproxima al movimiento browniano en el plano o en el espacio.

## Formulario

:::formula[Caminata en la red]
$$
\mathbf{S}_n = \sum_{i=1}^{n} \boldsymbol{\xi}_i, \qquad \boldsymbol{\xi}_i \in \{\pm\mathbf{e}_1, \dots, \pm\mathbf{e}_d\}
$$

- $\mathbf{S}_n$: posición tras $n$ pasos.
- $\boldsymbol{\xi}_i$: paso $i$, uno de los $2d$ vectores unitarios con igual probabilidad.
- $\mathbf{e}_j$: vector unitario en la dirección $j$.
- $d$: dimensión.
:::

:::formula[Distancia cuadrática media]
$$
\mathbb{E}\big[\|\mathbf{S}_n\|^2\big] = n
$$

- $\|\mathbf{S}_n\|$: distancia euclidiana al origen.
- $\mathbb{E}$: esperanza.
- $n$: número de pasos.
:::

:::formula[Varianza de cada coordenada]
$$
\operatorname{Var}(S_n^{(j)}) = \frac{n}{d}
$$

- $S_n^{(j)}$: coordenada $j$ de $\mathbf{S}_n$.
- $n$: número de pasos.
- $d$: dimensión.
:::

:::formula[Rango en el plano]
$$
R_n \approx \frac{\pi n}{\log n}
$$

- $R_n$: sitios distintos visitados en $n$ pasos.
- $\log$: logaritmo natural.
- Es el término dominante; para $n$ moderado el valor esperado es algo menor.
:::

:::formula[Rango en el espacio]
$$
\frac{R_n}{n} \to 1 - P(\text{regreso}) = 0.6595
$$

- $R_n$: sitios distintos visitados.
- $n$: número de pasos.
- $P(\text{regreso}) = 0.3405$: probabilidad de regresar al origen en tres dimensiones.
:::

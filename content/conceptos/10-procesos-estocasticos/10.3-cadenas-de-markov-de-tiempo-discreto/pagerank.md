---
id: pagerank
titulo: PageRank
titulo_en: PageRank
alias:
  - navegante aleatorio
  - matriz de Google
  - centralidad por vector propio
modulo: 10
submodulo: '10.3'
orden: 20
nivel: intermedio
prerrequisitos:
  - distribucion-estacionaria
  - metodo-de-la-potencia
etiquetas:
  - cadenas de Markov
  - redes
  - buscadores
  - vector propio
resumen: >
  El PageRank de una página es la probabilidad estacionaria de un navegante aleatorio que con
  probabilidad d sigue un enlace al azar y con probabilidad 1 - d salta a cualquier página.
formula: '\mathbf{G} = d\,\mathbf{S} + \frac{1 - d}{m}\,\mathbf{1}\mathbf{1}^\top, \qquad \mathbf{r} = \mathbf{r}\mathbf{G}, \quad \sum_j r_j = 1'
visualizacion:
  componente: PageRank
  parametros:
    paginas:
      - Inicio
      - Blog
      - Tienda
      - Ayuda
      - Contacto
      - Foro
    enlaces:
      - [1, 2, 3]
      - [0, 5]
      - [0, 3]
      - [0]
      - [0, 3]
      - [1, 3]
    amortiguamiento: 0.85
referencias:
  - clave: newman
  - clave: norris
publicado: true
---

## Intuición

Para ordenar millones de páginas web por importancia, un buscador necesita una medida que no dependa solo del texto de cada página. La idea de PageRank es que una página es importante si la enlazan páginas importantes. Esa definición es circular, y la forma de resolverla es imaginar a un navegante que da clics al azar.

El navegante está en una página, elige uno de sus enlaces al azar y lo sigue; luego repite. Con el tiempo pasa más tiempo en las páginas a las que llegan muchos enlaces, sobre todo si vienen de páginas donde él mismo pasa mucho tiempo. Pero un navegante así podría quedar atrapado en un grupo de páginas que solo se enlazan entre sí, o en una página sin enlaces. Para evitarlo, en cada paso, con una pequeña probabilidad, se aburre y salta a una página cualquiera.

La fracción de tiempo que el navegante pasa en cada página es su PageRank. Matemáticamente es la distribución estacionaria de una cadena de Markov, y el salto aleatorio garantiza que la cadena sea irreducible y aperiódica, de modo que esa distribución existe, es única y se calcula con el método de la potencia.

## Definición

:::definicion[PageRank]
Sean $m$ páginas y $\mathbf{S}$ la matriz en la que $S_{ij} = 1/\ell_i$ si la página $i$ tiene $\ell_i$ enlaces salientes y uno de ellos va a $j$, y $S_{ij} = 1/m$ para todo $j$ si $i$ no tiene enlaces. Con un factor de amortiguamiento $d \in [0, 1)$, la **matriz de Google** es
$$
\mathbf{G} = d\,\mathbf{S} + \frac{1 - d}{m}\,\mathbf{1}\mathbf{1}^\top.
$$
El vector PageRank $\mathbf{r}$ es la distribución estacionaria de $\mathbf{G}$: $\mathbf{r}\mathbf{G} = \mathbf{r}$, $\sum_j r_j = 1$.
:::

En componentes, $r_j = \dfrac{1 - d}{m} + d\sum_{i \to j} \dfrac{r_i}{\ell_i}$, sumando sobre las páginas $i$ que enlazan a $j$ (y repartiendo uniformemente la masa de las páginas sin enlaces).

:::nota[Qué significa cada símbolo]
- $m$: número de páginas.
- $\mathbf{S}$: matriz de transición de seguir un enlace al azar.
- $\ell_i$: número de enlaces salientes de la página $i$.
- $d$: factor de amortiguamiento, probabilidad de seguir un enlace.
- $1 - d$: probabilidad de saltar a una página al azar.
- $\mathbf{1}$: vector columna de unos; $\mathbf{1}\mathbf{1}^\top$, matriz de unos.
- $\mathbf{G}$: matriz de Google.
- $\mathbf{r}$, $r_j$: vector PageRank y rango de la página $j$.
- $i \to j$: la página $i$ enlaza a la $j$.
:::

## Cómo usar la visualización

El grafo muestra seis páginas con sus enlaces; el tamaño de cada nodo es su PageRank exacto. Un navegante, el punto amarillo, salta siguiendo enlaces o, a veces, a una página cualquiera. Las barras comparan la fracción de visitas del navegante con la iteración de potencia $\mathbf{r}_k = \mathbf{r}_{k-1}\mathbf{G}$, que avanza un paso a la vez y se muestra en el encabezado.

El control de amortiguamiento cambia $d$. Los selectores y el botón agregan o quitan el enlace entre dos páginas.

Experimentos sugeridos:

- Observa que la iteración de potencia se estabiliza en unas 20 iteraciones y que las visitas del navegante se acercan a ella mucho más despacio.
- Agrega un enlace de Contacto a Tienda y observa que el rango de Tienda crece.
- Baja $d$ a 0.3 y observa que los rangos se acercan a la uniforme: el salto aleatorio domina.

## Ejemplo

Tres páginas: A enlaza a B y a C, B enlaza a C y C enlaza a A, con $d = 0.85$.

1. Ecuaciones: $r_A = 0.05 + 0.85\,r_C$; $r_B = 0.05 + 0.85 \cdot \tfrac12 r_A$; $r_C = 0.05 + 0.85(\tfrac12 r_A + r_B)$, donde $0.05 = (1 - 0.85)/3$.
2. Resolviendo: $r_A = 0.388$, $r_B = 0.215$, $r_C = 0.397$.
3. Verificación: $0.05 + 0.85 \cdot 0.397 = 0.388$.
4. C tiene el mayor rango porque recibe enlaces de A y de B; A es casi igual de importante porque recibe el único enlace de C, una página importante.
5. Con $d = 0.5$ los rangos serían $0.359$, $0.256$, $0.385$: más parejos.

:::figura[El ejemplo de tres páginas: A enlaza a B y C, B a C y C a A; el navegante pasa cerca de 39 % del tiempo en A y en C.]{componente="PageRank"}
```yaml
paginas:
  - Página A
  - Página B
  - Página C
enlaces:
  - [1, 2]
  - [2]
  - [0]
amortiguamiento: 0.85
```
:::

## Propiedades

- **Existencia y unicidad.** Con $d < 1$, $\mathbf{G}$ tiene todas sus entradas positivas, así que la cadena es irreducible y aperiódica y $\mathbf{r}$ es único.
- **Convergencia de la potencia.** El método de la potencia converge a velocidad $d^k$: el segundo valor propio de $\mathbf{G}$ tiene módulo a lo más $d$.
- **Caso extremo.** Con $d = 0$ todos los rangos son $1/m$.
- **Páginas sin enlaces.** Reparten su rango uniformemente; sin esa corrección la matriz no sería estocástica.
- **Sensibilidad.** Agregar un enlace hacia $j$ aumenta $r_j$; los cambios se propagan por la red.

:::figura[Propiedad de las páginas sin enlaces: en un sitio de tres páginas en cadena, la última no enlaza a nadie y reparte su rango entre las tres.]{componente="PageRank"}
```yaml
paginas:
  - Portada
  - Artículo
  - Archivo
enlaces:
  - [1]
  - [2]
  - []
amortiguamiento: 0.85
```
:::

:::figura[Propiedad del caso extremo: con amortiguamiento 0 el navegante siempre salta al azar y todas las páginas de la red tienen rango 1/6.]{componente="PageRank"}
```yaml
paginas:
  - Inicio
  - Blog
  - Tienda
  - Ayuda
  - Contacto
  - Foro
enlaces:
  - [1, 2, 3]
  - [0, 5]
  - [0, 3]
  - [0]
  - [0, 3]
  - [1, 3]
amortiguamiento: 0
editable: false
```
:::

## Errores comunes

- **Contar enlaces entrantes sin ponderarlos.** Un enlace desde una página de rango alto con pocos enlaces vale más que muchos enlaces desde páginas sin importancia.
- **Olvidar el salto aleatorio.** Sin él, un grupo de páginas que solo se enlazan entre sí absorbería todo el rango.
- **Pensar que el rango mide el número de visitas reales.** Es la estacionaria de un modelo de navegación, no un registro de tráfico.

:::figura[Error común: olvidar el salto aleatorio. Con amortiguamiento 0.99, dos páginas que solo se enlazan entre sí, Foro y Ayuda, concentran casi todo el rango.]{componente="PageRank"}
```yaml
paginas:
  - Inicio
  - Blog
  - Tienda
  - Ayuda
  - Foro
enlaces:
  - [1, 2]
  - [0, 4]
  - [0, 3]
  - [4]
  - [3]
amortiguamiento: 0.99
editable: false
```
:::

## Conexiones

Es la [[distribucion-estacionaria]] de una cadena construida sobre una red, y se calcula con el [[metodo-de-la-potencia]] porque $\mathbf{r}$ es un vector propio izquierdo, como en [[valores-y-vectores-propios]]. Sin salto aleatorio es una [[caminatas-aleatorias-en-grafos|caminata en un grafo]] dirigido, y el salto garantiza la [[irreducibilidad]] y la ausencia de [[periodicidad]]. La matriz $\mathbf{G}$ es una de las [[matrices-estocasticas]].

## Formulario

:::formula[Matriz de Google]
$$
\mathbf{G} = d\,\mathbf{S} + \frac{1 - d}{m}\,\mathbf{1}\mathbf{1}^\top
$$

- $\mathbf{G}$: matriz de transición del navegante.
- $d$: probabilidad de seguir un enlace.
- $\mathbf{S}$: matriz de seguir enlaces al azar.
- $m$: número de páginas.
- $\mathbf{1}\mathbf{1}^\top$: matriz de unos.
:::

:::formula[PageRank como estacionaria]
$$
\mathbf{r}\mathbf{G} = \mathbf{r}, \qquad \sum_{j} r_j = 1
$$

- $\mathbf{r}$: vector fila de rangos.
- $r_j$: rango de la página $j$.
:::

:::formula[Ecuación por página]
$$
r_j = \frac{1 - d}{m} + d\sum_{i \to j}\frac{r_i}{\ell_i}
$$

- $r_j$, $r_i$: rangos de las páginas.
- $i \to j$: páginas que enlazan a $j$.
- $\ell_i$: enlaces salientes de $i$.
- $d$: amortiguamiento; $m$: número de páginas.
:::

:::formula[Iteración de potencia]
$$
\mathbf{r}_{k+1} = \mathbf{r}_k\mathbf{G}, \qquad \mathbf{r}_0 = \tfrac{1}{m}\mathbf{1}^\top
$$

- $\mathbf{r}_k$: aproximación tras $k$ iteraciones.
- $\mathbf{r}_0$: vector uniforme inicial.
- $\mathbf{G}$: matriz de Google.
:::

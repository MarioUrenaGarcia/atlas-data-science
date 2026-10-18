---
id: diagrama-de-estados
titulo: Diagrama de estados
titulo_en: State transition diagram
alias:
  - grafo de transición
  - diagrama de transición
modulo: 10
submodulo: '10.3'
orden: 3
nivel: intermedio
prerrequisitos:
  - matriz-de-transicion
etiquetas:
  - cadenas de Markov
  - grafos dirigidos
  - representación gráfica
  - transiciones
resumen: >
  Grafo dirigido con un nodo por estado y una flecha de i a j por cada pᵢⱼ > 0, etiquetada con esa
  probabilidad. Hace visibles la estructura, los ciclos y los estados de los que no se puede salir.
formula: 'i \to j \iff p_{ij} > 0, \qquad P(i_0 \to i_1 \to \cdots \to i_n) = \prod_{k=1}^{n} p_{i_{k-1} i_k}'
visualizacion:
  componente: MarkovChainViz
  parametros:
    estados:
      - Portada
      - Producto
      - Carrito
      - Pago
    matriz:
      - [0.2, 0.7, 0.1, 0]
      - [0.3, 0.3, 0.4, 0]
      - [0.1, 0.2, 0.3, 0.4]
      - [1, 0, 0, 0]
    inicial: 0
referencias:
  - clave: norris
  - clave: ross-procesos
publicado: true
---

## Intuición

Un equipo de comercio electrónico quiere entender cómo navegan sus clientes: desde la portada pasan a ver un producto, de ahí al carrito, a veces regresan, y algunos llegan a pagar. Una tabla de probabilidades describe esto con precisión, pero es difícil de leer. Un dibujo con un círculo por página y una flecha por cada paso posible permite ver de un vistazo qué caminos existen y cuáles no.

Ese dibujo es el diagrama de estados de la cadena. Cada flecha lleva la probabilidad de recorrerla en un paso, y las flechas que salen de un mismo círculo suman 1. Una flecha que regresa al mismo círculo indica que la cadena puede quedarse donde está.

El diagrama es más que una ilustración: muchas propiedades de la cadena son propiedades del grafo. Si desde un estado no hay forma de llegar a otro siguiendo flechas, la probabilidad de hacerlo es cero sin importar los números; si un grupo de estados no tiene flechas que salgan de él, la cadena queda atrapada ahí; si las flechas forman un ciclo obligado, la cadena se mueve con un ritmo fijo. Las probabilidades exactas importan para los cálculos, pero la forma del grafo decide la estructura.

## Definición

:::definicion[Diagrama de estados]
El diagrama de estados de una cadena con matriz $\mathbf{P}$ es el grafo dirigido con conjunto de nodos $S$ y una arista $i \to j$ cada vez que $p_{ij} > 0$, etiquetada con $p_{ij}$. Las aristas $i \to i$ se dibujan como lazos.
:::

Una sucesión de estados $i_0, i_1, \dots, i_n$ es posible si y solo si cada arista $i_{k-1} \to i_k$ está en el diagrama, y en ese caso
$$
P(X_1 = i_1, \dots, X_n = i_n \mid X_0 = i_0) = \prod_{k=1}^{n} p_{i_{k-1} i_k}.
$$
Se dice que $j$ es **accesible** desde $i$ si existe un camino dirigido de $i$ a $j$ en el diagrama.

:::nota[Qué significa cada símbolo]
- $S$: estados, uno por nodo.
- $i \to j$: flecha de $i$ a $j$, presente cuando $p_{ij} > 0$.
- $p_{ij}$: etiqueta de la flecha, probabilidad de recorrerla en un paso.
- $i_0, \dots, i_n$: sucesión de estados visitados.
- $\prod$: producto de las etiquetas a lo largo del camino.
:::

## Cómo usar la visualización

El diagrama muestra una página por estado y las probabilidades sobre las flechas; el grosor crece con la probabilidad. Una ficha recorre el diagrama y la flecha que acaba de usar se resalta. El editor permite cambiar los pesos de cada renglón y ver cómo aparecen o desaparecen flechas.

Experimentos sugeridos:

- Sigue la ficha y verifica que nunca salta de Portada a Pago: no hay flecha.
- Pon en 0 el peso de Carrito a Pago y observa que la página de pago deja de visitarse: el diagrama ya no tiene camino hacia ella.
- Observa que desde Pago la ficha siempre regresa a Portada: es la única flecha que sale de ese estado.

## Ejemplo

Con las probabilidades de navegación del diagrama:

1. Camino Portada, Producto, Carrito, Pago: $0.7 \cdot 0.4 \cdot 0.4 = 0.112$.
2. Camino Portada, Producto, Producto, Carrito, Pago (el cliente ve dos productos): $0.7 \cdot 0.3 \cdot 0.4 \cdot 0.4 = 0.0336$.
3. En un clic es imposible llegar a Pago desde Portada, porque no hay flecha. En dos clics el único camino es Portada, Carrito, Pago, con probabilidad $0.1 \cdot 0.4 = 0.04$.
4. Probabilidad de estar en Pago al tercer clic: los caminos de longitud 3 que terminan en Pago pasan por Carrito en el segundo paso. Son Portada, Portada, Carrito, Pago ($0.2 \cdot 0.1 \cdot 0.4 = 0.008$); Portada, Producto, Carrito, Pago (0.112) y Portada, Carrito, Carrito, Pago ($0.1 \cdot 0.3 \cdot 0.4 = 0.012$). En total, 0.132.

:::figura[El ejemplo de la tienda en línea: la ficha recorre Portada, Producto, Carrito y Pago siguiendo las flechas del diagrama.]{componente="MarkovChainViz"}
```yaml
estados:
  - Portada
  - Producto
  - Carrito
  - Pago
matriz:
  - [0.2, 0.7, 0.1, 0]
  - [0.3, 0.3, 0.4, 0]
  - [0.1, 0.2, 0.3, 0.4]
  - [1, 0, 0, 0]
inicial: 0
semilla: 21
```
:::

## Propiedades

- **Flechas que salen suman 1.** Las etiquetas de las flechas que salen de cada nodo forman una distribución.
- **Accesibilidad.** $j$ es accesible desde $i$ si y solo si $(\mathbf{P}^n)_{ij} > 0$ para algún $n \ge 0$.
- **Estructura independiente de los valores.** Las clases de comunicación, la irreducibilidad y el periodo dependen solo de qué flechas existen, no de sus probabilidades.
- **Lazos.** Un lazo en un estado de una cadena irreducible la vuelve aperiódica.
- **Estados absorbentes.** Un nodo cuya única flecha es un lazo con probabilidad 1 es absorbente.

:::figura[Propiedad de estructura: un mantenimiento de maquinaria con estados Operando, Falla y Reparación forma un ciclo del que se sale hacia Baja; las dos clases, el ciclo y Baja, dependen solo de qué flechas existen.]{componente="MarkovAnalysis"}
```yaml
modo: clases
estados:
  - Operando
  - Falla
  - Reparación
  - Baja
matriz:
  - [0.9, 0.1, 0, 0]
  - [0, 0, 0.8, 0.2]
  - [0.95, 0, 0.05, 0]
  - [0, 0, 0, 1]
```
:::

:::figura[Propiedad de estados absorbentes: en un registro de pacientes, Alta y Defunción son nodos con un solo lazo; la ficha queda atrapada al llegar a ellos.]{componente="MarkovChainViz"}
```yaml
estados:
  - Ingreso
  - Piso
  - Terapia
  - Alta
  - Defunción
matriz:
  - [0, 0.8, 0.2, 0, 0]
  - [0, 0.6, 0.1, 0.3, 0]
  - [0, 0.3, 0.5, 0, 0.2]
  - [0, 0, 0, 1, 0]
  - [0, 0, 0, 0, 1]
inicial: 0
```
:::

## Errores comunes

- **Dibujar flechas con probabilidad 0.** Una flecha ausente es información: ese paso es imposible.
- **Olvidar los lazos.** Si $p_{ii} > 0$, el diagrama debe mostrar que la cadena puede quedarse en $i$; omitirlo cambia la cadena. Por ejemplo, si es el único lazo de una cadena que alterna entre dos estados, quitarlo la vuelve periódica.
- **Pensar que una flecha gruesa garantiza el paso.** Incluso con probabilidad 0.7 la cadena puede tomar otra flecha; el diagrama muestra posibilidades, no la trayectoria.

:::figura[Error común: olvidar el lazo. Un montacargas que alterna entre Planta y Almacén se queda en Planta con probabilidad 0.3; con el lazo, la distribución después de n pasos converge a (0.588, 0.412).]{componente="MarkovChainViz"}
```yaml
estados:
  - Planta
  - Almacén
matriz:
  - [0.3, 0.7]
  - [1, 0]
inicial: 0
```
:::

:::figura[Error común: olvidar el lazo. El mismo montacargas dibujado sin el lazo de Planta alterna estrictamente: la cadena tiene periodo 2 y la distribución después de n pasos oscila sin converger.]{componente="MarkovChainViz"}
```yaml
estados:
  - Planta
  - Almacén
matriz:
  - [0, 1]
  - [1, 0]
inicial: 0
```
:::

## Conexiones

Es la representación gráfica de la [[matriz-de-transicion]], y las sucesiones de estados que recorre la ficha son [[trayectorias-o-realizaciones]] de la cadena. Las [[caminatas-aleatorias-en-grafos]] son el caso en que las probabilidades salen de un grafo no dirigido. Las [[relaciones-y-relaciones-de-equivalencia]] dan el lenguaje para agrupar estados mutuamente accesibles, y los [[arboles-de-probabilidad]] son el diagrama desplegado en el tiempo.

## Formulario

:::formula[Flecha del diagrama]
$$
i \to j \iff p_{ij} > 0
$$

- $i \to j$: flecha del estado $i$ al $j$.
- $p_{ij}$: probabilidad de transición, etiqueta de la flecha.
:::

:::formula[Probabilidad de un camino]
$$
P(i_0 \to i_1 \to \cdots \to i_n) = \prod_{k=1}^{n} p_{i_{k-1} i_k}
$$

- $i_0, \dots, i_n$: estados del camino.
- $n$: número de pasos.
- $p_{i_{k-1} i_k}$: etiqueta de la flecha $k$.
- $\prod$: producto.
:::

:::formula[Accesibilidad]
$$
j \text{ accesible desde } i \iff (\mathbf{P}^n)_{ij} > 0 \text{ para algún } n \ge 0
$$

- $i$, $j$: estados.
- $\mathbf{P}^n$: matriz de transición en $n$ pasos; $(\mathbf{P}^n)_{ij}$ su entrada.
- $n$: número de pasos.
:::

:::formula[Flechas que salen de un nodo]
$$
\sum_{j \,:\, i \to j} p_{ij} = 1
$$

- $i$: nodo de origen.
- $j$: destinos con flecha desde $i$.
- $p_{ij}$: etiquetas de esas flechas.
:::

---
id: d-separacion
titulo: d-separación
titulo_en: d-separation
alias:
  - separación dirigida
  - caminos bloqueados
  - colisionador
modulo: 13
submodulo: '13.8'
orden: 8
nivel: avanzado
prerrequisitos:
  - redes-bayesianas
etiquetas:
  - modelos gráficos
  - independencia condicional
  - colisionador
  - caminos en grafos
resumen: >
  La d-separación decide, mirando solo el grafo, si dos variables son condicionalmente independientes en
  toda red con esa estructura: cada camino entre ellas debe quedar bloqueado por lo observado.
formula: 'X \text{ y } Y \text{ d-separadas por } Z \;\Longrightarrow\; X \perp\!\!\!\perp Y \mid Z'
visualizacion:
  componente: GraphicalModelViz
  parametros:
    modo: dseparacion
    x: aspersor
    y: lluvia
    condiciones:
      - []
      - [nublado]
      - [pasto]
      - [nublado, pasto]
referencias:
  - clave: pearl
  - clave: bishop
    capitulo: '8.2'
publicado: true
---

## Intuición

La información viaja por un grafo como el agua por tuberías con válvulas. En una cadena $A \to B \to C$, saber algo de $A$ dice algo de $C$ a través de $B$; si $B$ ya se conoce, el canal se cierra. En una bifurcación $A \leftarrow B \to C$, una causa común conecta a sus dos efectos; conocer la causa también cierra el canal. El caso especial es el colisionador $A \to B \leftarrow C$: dos causas independientes no se informan entre sí, hasta que se observa su efecto común, y entonces el canal se abre.

La d-separación aplica estas tres reglas a cada camino entre dos variables. Si todos los caminos tienen al menos una válvula cerrada, las variables son independientes dado lo observado, para cualquier elección de tablas de probabilidad compatibles con el grafo. Así se leen independencias sin hacer una sola cuenta.

## Definición

:::definicion[d-separación]
Sea $G$ un grafo dirigido acíclico y $Z$ un conjunto de nodos observados. Un camino entre $X$ y $Y$ en el grafo sin direcciones está bloqueado por $Z$ si contiene un nodo intermedio $B$ tal que

1. $B$ está en una cadena ($\to B \to$) o una bifurcación ($\leftarrow B \to$) y $B \in Z$, o
2. $B$ es un colisionador ($\to B \leftarrow$) y ni $B$ ni ninguno de sus descendientes está en $Z$.

$X$ y $Y$ están d-separados por $Z$ si todo camino entre ellos está bloqueado. En ese caso $X \perp\!\!\!\perp Y \mid Z$ en toda distribución que se factorice según $G$.
:::

:::nota[Qué significa cada símbolo]
- $G$: grafo dirigido acíclico.
- $X$, $Y$: nodos cuya dependencia se analiza.
- $Z$: conjunto de nodos observados.
- $B$: nodo intermedio de un camino.
- $\to B \to$: cadena; $\leftarrow B \to$: bifurcación; $\to B \leftarrow$: colisionador.
- $X \perp\!\!\!\perp Y \mid Z$: $X$ y $Y$ son independientes dado $Z$.
:::

## Cómo usar la visualización

El grafo es la red del aspersor, con el aspersor y la lluvia resaltados. La lista muestra los dos caminos entre ellos, cada uno con el tipo de unión y si bloquea; las aristas de caminos abiertos se resaltan. La reproducción recorre cuatro conjuntos observados.

Sin observar nada, el camino por la nubosidad, una bifurcación, está abierto y el del pasto, un colisionador, bloqueado: las variables están conectadas. Al observar la nubosidad se cierra la bifurcación y quedan d-separadas. Al observar el pasto se abre el colisionador, y con la nubosidad y el pasto observados vuelven a estar conectadas por el pasto.

## Ejemplo

Se comprueba con números la independencia que da el grafo, usando las tablas de la red del aspersor.

1. Dado nublado $= 1$, el aspersor y la lluvia están d-separados: $P(\text{lluvia} \mid \text{nublado}) = 0.800$ y $P(\text{lluvia} \mid \text{nublado}, \text{aspersor}) = 0.800$.
2. Al observar también el pasto mojado se abre el colisionador: $P(\text{lluvia} \mid \text{nublado}, \text{pasto}) = 0.9758$, pero si además el aspersor estaba encendido, baja a $0.8148$.
3. Sin observar nada: $P(\text{lluvia}) = 0.500$ y $P(\text{lluvia} \mid \text{aspersor}) = 0.300$; la bifurcación por la nubosidad los conecta.

:::figura[De la nubosidad al pasto hay dos cadenas, por el aspersor y por la lluvia: sin observar nada ambas están abiertas, al observar el aspersor queda abierta la de la lluvia y al observar ambas quedan d-separados.]{componente="GraphicalModelViz"}
```yaml
modo: dseparacion
x: nublado
y: pasto
condiciones:
  - []
  - [aspersor]
  - [aspersor, lluvia]
```
:::

## Propiedades

- **Corrección:** si dos variables están d-separadas por $Z$, son independientes dado $Z$ en toda distribución compatible con el grafo.
- **Completitud:** si no están d-separadas, existe alguna distribución compatible con el grafo en la que son dependientes dado $Z$.
- **Manto de Markov:** padres, hijos y otros padres de los hijos d-separan a un nodo del resto de la red.
- **Descendientes de un colisionador:** observar un descendiente del colisionador también abre el camino.

## Errores comunes

- **Controlar por todo lo que se pueda.** Condicionar en un colisionador crea dependencias que no existían; en el ejemplo, observar el pasto vuelve dependientes al aspersor y la lluvia aunque la nubosidad ya los separara.

:::figura[Aspersor y lluvia dado la nubosidad: están d-separados; al agregar el pasto, colisionador de los dos, el camino inferior se abre y quedan conectados.]{componente="GraphicalModelViz"}
```yaml
modo: dseparacion
x: aspersor
y: lluvia
condiciones:
  - [nublado]
  - [nublado, pasto]
```
:::

- **Concluir dependencia a partir de una arista ausente o presente.** La d-separación trata caminos completos, no aristas sueltas; dos nodos sin arista pueden ser dependientes por un camino largo.
- **Suponer que no estar d-separados implica dependencia en la distribución concreta.** Las tablas pueden cancelar efectos; la d-separación garantiza independencia, pero su ausencia solo indica dependencia posible.

## Conexiones

Lee las independencias de las [[redes-bayesianas]] y formaliza la [[independencia-condicional]]. El colisionador es la estructura detrás del sesgo de selección y de la [[paradoja-de-simpson]] en algunas de sus formas, y el criterio se usa en inferencia causal para decidir qué variables ajustar.

## Formulario

:::formula[Bloqueo en cadena y bifurcación]
$$
A \to B \to C \ \text{o} \ A \leftarrow B \to C: \quad \text{bloqueado si } B \in Z
$$

- $A$, $C$: extremos del tramo; $B$: nodo intermedio; $Z$: nodos observados.
:::

:::formula[Bloqueo en colisionador]
$$
A \to B \leftarrow C: \quad \text{bloqueado si } B \notin Z \text{ y } \mathrm{desc}(B) \cap Z = \varnothing
$$

- $\mathrm{desc}(B)$: descendientes de $B$.
:::

:::formula[Consecuencia]
$$
X \text{ y } Y \text{ d-separadas por } Z \;\Longrightarrow\; P(x \mid y, z) = P(x \mid z)
$$

- $x$, $y$, $z$: valores de $X$, $Y$ y de las variables de $Z$, con $P(y, z) > 0$.
:::

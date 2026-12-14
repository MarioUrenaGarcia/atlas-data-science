---
id: arboles-kd-y-ball-trees
titulo: Árboles KD y ball trees
titulo_en: KD trees and ball trees
alias:
  - árbol k-dimensional
  - árbol de bolas
  - búsqueda de vecinos con árboles
modulo: 13
submodulo: '13.4'
orden: 4
nivel: intermedio
prerrequisitos:
  - k-vecinos-mas-cercanos-knn
etiquetas:
  - kNN
  - estructuras de datos
  - búsqueda de vecinos
  - eficiencia
resumen: >
  Estructuras que parten el espacio de forma jerárquica para encontrar vecinos sin comparar con todos los
  puntos. El árbol KD corta por la mediana en ejes alternos; el ball tree agrupa puntos en bolas anidadas.
formula: '\text{explorar el otro lado del corte solo si } |q_j - s| < d_{\min}, \qquad \text{costo típico } O(\log n) \text{ en pocas dimensiones}'
visualizacion:
  componente: InstanceLab
  parametros:
    modo: kd-tree
    puntos: 40
referencias:
  - clave: hastie-esl
  - clave: murphy
publicado: true
---

## Intuición

Para encontrar la farmacia más cercana en un mapa no se mide la distancia a todas las farmacias del país. Primero se descarta todo lo que está en otros estados, luego otras ciudades, luego otros barrios. Un árbol KD organiza los puntos de entrenamiento de esa manera: corta el plano por la mediana de una coordenada, luego cada mitad por la mediana de la otra coordenada, y así sucesivamente, hasta que cada celda tiene pocos puntos.

Para buscar el vecino más cercano de una consulta, se baja por el árbol hasta la celda que la contiene y se toma el mejor punto encontrado como candidato. Al regresar, solo hace falta revisar una celda vecina si la línea de corte está más cerca que el mejor candidato; si no, todo ese lado del árbol se descarta sin calcular ninguna distancia.

Los ball trees siguen la misma idea con bolas en lugar de cortes por ejes: cada nodo es una bola que contiene a sus hijos, y una bola se descarta si su borde está más lejos que el mejor candidato. Funcionan mejor que los árboles KD cuando hay más dimensiones o métricas distintas a la euclidiana.

## Definición

:::definicion[Árbol KD]
Un árbol KD sobre puntos de $\mathbb{R}^d$ se construye recursivamente: en el nivel $\ell$ se elige el eje $j = \ell \bmod d$, se ordena por esa coordenada, el punto mediano se guarda en el nodo con el valor de corte $s$, y los puntos menores y mayores forman los subárboles izquierdo y derecho.
:::

En la búsqueda del vecino más cercano de $\mathbf{q}$, con mejor distancia actual $d_{\min}$, se visita primero el lado del corte que contiene a $\mathbf{q}$ y el otro lado solo si $|q_j - s| < d_{\min}$. Un ball tree guarda en cada nodo un centro $\mathbf{c}$ y un radio $r$, y descarta el nodo si $\|\mathbf{q} - \mathbf{c}\| - r \ge d_{\min}$.

:::nota[Qué significa cada símbolo]
- $d$: número de variables; $\ell$: nivel del árbol; $j$: eje del corte.
- $s$: valor de la coordenada $j$ en el punto mediano, el corte.
- $\mathbf{q}$: punto de consulta; $q_j$: su coordenada $j$.
- $d_{\min}$: distancia al mejor vecino encontrado hasta el momento.
- $\mathbf{c}$, $r$: centro y radio de la bola de un nodo del ball tree.
- $n$: número de puntos.
:::

## Cómo usar la visualización

La animación tiene dos fases. Primero construye el árbol: cada paso agrega un corte, vertical en azul o horizontal en naranja, más grueso cuanto más cerca de la raíz. Después busca el vecino más cercano del punto de consulta: los nodos visitados se iluminan, la línea une la consulta con el mejor vecino actual y el círculo discontinuo marca su distancia. El panel compara los nodos visitados con los $n$ cálculos de distancia que haría la fuerza bruta.

Se controla el número de puntos.

Experimentos sugeridos:

- Cuenta los nodos visitados con 40 puntos y compáralos con 40.
- Sube a 200 puntos y observa que los nodos visitados crecen mucho menos que $n$.
- Observa que el círculo de la mejor distancia se encoge y deja cada vez más celdas fuera de alcance.

## Ejemplo

Se buscan vecinos entre 1024 puntos en el plano.

1. Profundidad del árbol: $\log_2 1024 = 10$ niveles.
2. Fuerza bruta: 1024 distancias por consulta.
3. Árbol KD: el descenso visita unos 10 nodos y el regreso, típicamente unas decenas más; en total del orden de 20 a 40 distancias.
4. Con 1000 consultas, la fuerza bruta hace cerca de un millón de distancias y el árbol, unas decenas de miles.
5. En 50 dimensiones el árbol casi no descarta celdas, porque las bolas de búsqueda tocan casi todos los cortes, y su ventaja desaparece.

:::figura[El ejemplo con 40 puntos: el árbol se construye con cortes alternos y la búsqueda visita solo una fracción de los nodos antes de encontrar el vecino exacto.]{componente="InstanceLab"}
```yaml
modo: kd-tree
puntos: 40
```
:::

## Propiedades

- **Construcción.** $O(n \log n)$ operaciones con medianas.
- **Búsqueda.** Cerca de $O(\log n)$ en pocas dimensiones; se degrada hacia $O(n)$ en dimensiones altas.
- **Exactitud.** A diferencia de los métodos aproximados, devuelve el vecino exacto.
- **Ball trees.** Se adaptan mejor a datos concentrados en regiones de menor dimensión y a métricas generales.

:::figura[Propiedad de escalabilidad: con 160 puntos el árbol tiene más niveles, pero la búsqueda sigue visitando pocos nodos.]{componente="InstanceLab"}
```yaml
modo: kd-tree
puntos: 160
```
:::

## Errores comunes

- **Usar árboles KD en muchas dimensiones.** Con más de unas 20 variables suelen ser más lentos que la fuerza bruta.
- **Creer que el vecino está en la misma celda que la consulta.** El candidato inicial puede no ser el mejor; por eso hace falta el regreso con la prueba de distancia.
- **Reconstruir el árbol en cada consulta.** Se construye una vez y se reutiliza.

:::figura[Error común: suponer que basta la celda de la consulta. Con pocos puntos, la búsqueda tiene que regresar y abrir celdas vecinas antes de confirmar el vecino más cercano.]{componente="InstanceLab"}
```yaml
modo: kd-tree
puntos: 16
```
:::

## Conexiones

Aceleran [[k-vecinos-mas-cercanos-knn]] y sus variantes. En dimensiones altas, donde pierden eficacia por la [[maldicion-de-la-dimensionalidad]], se recurre a la [[busqueda-aproximada-de-vecinos-lsh-hnsw]]. La partición recursiva por cortes en ejes se parece a la de los árboles de decisión.

## Formulario

:::formula[Eje de corte]
$$
j = \ell \bmod d
$$

- $\ell$: nivel del nodo; $d$: número de variables.
:::

:::formula[Prueba de poda del árbol KD]
$$
|q_j - s| < d_{\min}
$$

- Se explora el otro lado del corte solo si se cumple.
- $q_j$: coordenada de la consulta; $s$: valor de corte; $d_{\min}$: mejor distancia.
:::

:::formula[Prueba de poda del ball tree]
$$
\|\mathbf{q} - \mathbf{c}\| - r \ge d_{\min}
$$

- Si se cumple, ningún punto de la bola de centro $\mathbf{c}$ y radio $r$ mejora al candidato.
:::

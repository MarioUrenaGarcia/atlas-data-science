---
id: proceso-de-poisson-espacial
titulo: Proceso de Poisson espacial
titulo_en: Spatial Poisson process
alias:
  - patrón completamente aleatorio
  - proceso de Poisson en el plano
  - aleatoriedad espacial completa
modulo: 10
submodulo: '10.4'
orden: 6
nivel: intermedio
prerrequisitos:
  - proceso-de-poisson
etiquetas:
  - procesos puntuales
  - estadística espacial
  - aleatoriedad espacial
  - conteos por cuadrantes
resumen: >
  Puntos dispersos en una región de modo que el número de puntos en cualquier zona B es Poisson con
  media λ|B| y los conteos en zonas disjuntas son independientes: el modelo de aleatoriedad espacial completa.
formula: 'N(B) \sim \text{Poisson}(\lambda |B|), \qquad N(B_1), \dots, N(B_k) \text{ independientes si } B_i \text{ disjuntos}'
visualizacion:
  componente: SpatialPointPattern
  parametros:
    modo: poisson
    puntos: 120
    celdas: 4
referencias:
  - clave: ross-procesos
  - clave: karlin-taylor
publicado: true
---

## Intuición

Un ingeniero forestal marca la posición de cada árbol en una parcela de una hectárea. Si las semillas cayeron sin preferencia por ningún lugar y sin estorbarse unas a otras, los árboles forman un patrón "completamente aleatorio": ni agrupados en manchas ni espaciados como en una huerta.

El proceso de Poisson espacial es el modelo de ese patrón. Es la versión en el plano del proceso de Poisson en el tiempo: en lugar de contar llegadas en un intervalo, se cuentan puntos en una zona, y el conteo depende solo del área de la zona, no de su forma ni de su posición. Zonas que no se enciman tienen conteos independientes.

Este modelo es la referencia de la estadística espacial. Antes de afirmar que los casos de una enfermedad se agrupan, que las tiendas de una cadena se evitan o que los árboles compiten por la luz, hay que mostrar que el patrón observado se aleja de la aleatoriedad completa. Y hay que tener cuidado: un patrón completamente aleatorio ya muestra huecos y grupos aparentes que el ojo tiende a interpretar como estructura.

## Definición

:::definicion[Proceso de Poisson espacial homogéneo]
Un proceso puntual en una región $A \subseteq \mathbb{R}^2$ es un proceso de Poisson homogéneo con intensidad $\lambda > 0$ si:

1. Para toda zona $B \subseteq A$, el número de puntos $N(B)$ tiene distribución $\text{Poisson}(\lambda |B|)$.
2. Para zonas disjuntas $B_1, \dots, B_k$, los conteos $N(B_1), \dots, N(B_k)$ son independientes.
:::

Equivalentemente: el número total $N(A)$ es $\text{Poisson}(\lambda|A|)$ y, dado $N(A) = n$, los $n$ puntos son independientes y uniformes en $A$. La distancia $D$ de un punto típico a su vecino más cercano cumple
$$
P(D \le r) = 1 - e^{-\lambda \pi r^2}, \qquad \mathbb{E}[D] = \frac{1}{2\sqrt{\lambda}}.
$$

:::nota[Qué significa cada símbolo]
- $A$: región de estudio.
- $B$, $B_i$: zonas dentro de $A$.
- $|B|$: área de la zona $B$.
- $\lambda$: intensidad, número esperado de puntos por unidad de área.
- $N(B)$: número de puntos en $B$.
- $k$: número de zonas.
- $D$: distancia al vecino más cercano.
- $r$: distancia.
- $\pi$: la constante 3.1416.
:::

## Cómo usar la visualización

Los puntos de un patrón de Poisson se colocan uno por uno en el cuadrado, dividido en celdas con su conteo escrito. El histograma de los conteos por celda se compara con la Poisson de media $\lambda|A|/c^2$. El panel muestra la razón entre la varianza y la media de los conteos, que vale cerca de 1 para un patrón completamente aleatorio.

Los controles fijan la intensidad (puntos esperados en el cuadrado) y el número de celdas por lado.

Experimentos sugeridos:

- Observa que, aunque los puntos son completamente aleatorios, aparecen grupos y huecos a simple vista.
- Aumenta las celdas por lado a 8 y verifica que el histograma sigue siendo Poisson, ahora con media más baja.

## Ejemplo

En una parcela de 1 hectárea (un cuadrado de 100 m de lado) hay árboles con intensidad $\lambda = 120$ por hectárea.

1. Número total de árboles: $\text{Poisson}(120)$, con desviación $\sqrt{120} = 11$.
2. En cada una de 16 subparcelas de 25 m por 25 m ($1/16$ de hectárea): $\text{Poisson}(7.5)$.
3. Probabilidad de que una subparcela quede vacía: $e^{-7.5} = 0.00055$.
4. Distancia media al árbol más cercano: $\frac{1}{2\sqrt{120}} = 0.0456$ de lado de parcela, es decir 4.6 m.
5. Razón varianza entre media de los 16 conteos: cercana a 1; si fuera mucho mayor indicaría agrupamiento, y mucho menor, regularidad.

:::figura[El ejemplo de la parcela: 120 árboles esperados en 16 subparcelas; los conteos siguen una Poisson de media 7.5.]{componente="SpatialPointPattern"}
```yaml
modo: poisson
puntos: 120
celdas: 4
semilla: 5
```
:::

## Propiedades

- **Uniformidad condicional.** Dado el total, los puntos son uniformes e independientes.
- **Conteos de Poisson en cualquier zona.** Con media proporcional al área, sin importar la forma.
- **Razón varianza entre media igual a 1.** Es la base de la prueba de dispersión con cuadrantes.
- **Vecino más cercano.** $P(D > r) = e^{-\lambda\pi r^2}$: la probabilidad de un disco vacío.
- **Superposición y adelgazamiento.** Como en tiempo, superponer patrones de Poisson independientes o eliminar puntos al azar produce patrones de Poisson.

:::figura[Propiedad de referencia: el patrón de Poisson (centro) frente a un patrón agregado y uno regular con el mismo número de puntos.]{componente="SpatialPointPattern"}
```yaml
modo: patrones
puntos: 120
```
:::

:::figura[Propiedad de conteos en cualquier zona: con 400 puntos y 8 celdas por lado, cada celda tiene media 6.25 y el histograma sigue siendo Poisson.]{componente="SpatialPointPattern"}
```yaml
modo: poisson
puntos: 400
celdas: 8
semilla: 6
```
:::

## Errores comunes

- **Leer los grupos aparentes como agrupamiento real.** Un patrón completamente aleatorio tiene grupos y huecos; la comparación debe hacerse con medidas como la razón de dispersión o la función K.
- **Confundir aleatorio con uniformemente espaciado.** Un patrón regular, como una plantación, tiene menos variabilidad que uno de Poisson.
- **Usar intensidad constante en una región heterogénea.** Si el suelo o la luz cambian, la intensidad varía y el modelo adecuado es no homogéneo.

:::figura[Error común: grupos aparentes. Con solo 60 puntos completamente aleatorios ya se ven manchas y espacios vacíos.]{componente="SpatialPointPattern"}
```yaml
modo: poisson
puntos: 60
celdas: 3
semilla: 21
```
:::

## Conexiones

Extiende el [[proceso-de-poisson]] del tiempo al plano, con conteos de [[distribucion-de-poisson]]. La uniformidad condicional se relaciona con la [[probabilidad-geometrica]], y el vecino más cercano sigue una [[distribucion-de-rayleigh]]. La [[estimacion-de-pi-por-monte-carlo]] usa puntos uniformes en un cuadrado, el mismo ingrediente de este proceso.

## Formulario

:::formula[Conteos en una zona]
$$
N(B) \sim \text{Poisson}(\lambda |B|)
$$

- $N(B)$: número de puntos en la zona $B$.
- $B$: zona dentro de la región de estudio.
- $\lambda$: intensidad, puntos esperados por unidad de área.
- $|B|$: área de $B$.
:::

:::formula[Independencia]
$$
N(B_1), \dots, N(B_k) \ \text{independientes si } B_i \cap B_j = \varnothing
$$

- $B_1, \dots, B_k$: zonas; $k$: su número.
- $N(B_i)$: puntos en la zona $B_i$.
- $B_i \cap B_j = \varnothing$: las zonas $i$ y $j$ no se enciman.
- $\varnothing$: conjunto vacío.
:::

:::formula[Vecino más cercano]
$$
P(D \le r) = 1 - e^{-\lambda \pi r^2}, \qquad \mathbb{E}[D] = \frac{1}{2\sqrt{\lambda}}
$$

- $D$: distancia de un punto típico a su vecino más cercano.
- $r$: radio.
- $\lambda$: intensidad.
- $\pi r^2$: área del disco de radio $r$.
- $\mathbb{E}[D]$: distancia media al vecino más cercano.
:::

:::formula[Razón de dispersión]
$$
\frac{s^2}{\bar{x}} \approx 1
$$

- $s^2$: varianza muestral de los conteos por celda.
- $\bar{x}$: media muestral de los conteos por celda.
:::

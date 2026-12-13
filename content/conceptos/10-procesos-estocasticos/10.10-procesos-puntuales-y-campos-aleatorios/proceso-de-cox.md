---
id: proceso-de-cox
titulo: Proceso de Cox
titulo_en: Cox process
alias:
  - proceso de Poisson doblemente estocástico
  - proceso de Poisson mixto
  - doubly stochastic Poisson process
modulo: 10
submodulo: '10.10'
orden: 3
nivel: avanzado
prerrequisitos:
  - funcion-de-intensidad
  - ley-de-la-varianza-total
etiquetas:
  - procesos puntuales
  - intensidad aleatoria
  - sobredispersión
  - agregación
resumen: >
  Proceso de Poisson cuya intensidad es a su vez aleatoria: dada la intensidad, los puntos son Poisson.
  Produce patrones agregados y conteos con varianza mayor que la media.
formula: 'N \mid \Lambda \sim \text{Poisson}(\Lambda), \qquad \operatorname{Var}(N(B)) = \mathbb{E}[\Lambda(B)] + \operatorname{Var}(\Lambda(B))'
visualizacion:
  componente: SpatialPointPattern
  parametros:
    modo: cox
    puntos: 100
    focos: 4
    realizaciones: 150
referencias:
  - clave: karlin-taylor
  - clave: ross-procesos
publicado: true
---

## Intuición

Durante una granizada, los impactos de granizo sobre una región caen al azar, pero no de manera uniforme: se concentran bajo los núcleos de la tormenta. Y cada tormenta es distinta: unas tienen un solo núcleo intenso, otras varios débiles, en lugares diferentes. Si se registra el número de impactos en muchas tormentas, la variación es mucho mayor que la de un proceso de Poisson con la misma media.

El proceso de Cox modela esta situación en dos etapas. Primero se sortea la intensidad, en este caso la forma de la tormenta. Después, dada esa intensidad, los puntos se colocan como un proceso de Poisson no homogéneo. Por eso se llama doblemente estocástico: hay azar en la intensidad y azar en los puntos.

La primera etapa agrega variabilidad. Por la ley de varianza total, la varianza del conteo es la del Poisson más la varianza de la intensidad. Eso produce sobredispersión en los conteos y agregación en el espacio, aun cuando, dada la intensidad, los puntos no interactúan entre sí.

## Definición

:::definicion[Proceso de Cox]
Sea $\Lambda(\mathbf{x})$ un campo aleatorio no negativo sobre $A$. Un proceso puntual $N$ es de Cox dirigido por $\Lambda$ si, condicionado a $\Lambda$, es un proceso de Poisson con función de intensidad $\Lambda(\mathbf{x})$. Para cada región $B$, con $\Lambda(B) = \int_B \Lambda(\mathbf{x})\,d\mathbf{x}$,
$$
N(B) \mid \Lambda \sim \text{Poisson}(\Lambda(B)), \quad \mathbb{E}[N(B)] = \mathbb{E}[\Lambda(B)], \quad \operatorname{Var}(N(B)) = \mathbb{E}[\Lambda(B)] + \operatorname{Var}(\Lambda(B)).
$$
:::

En la visualización, la intensidad de cada realización es la suma de $k$ focos gaussianos con centros uniformes y alturas exponenciales independientes, escaladas para que $\mathbb{E}[\Lambda(A)] = \lambda$. Entonces $\operatorname{Var}(\Lambda(A)) = \lambda^2/k$ y $\operatorname{Var}(N(A)) = \lambda + \lambda^2/k$.

:::nota[Qué significa cada símbolo]
- $\Lambda(\mathbf{x})$: intensidad aleatoria en el lugar $\mathbf{x}$.
- $\Lambda(B)$: integral de la intensidad sobre $B$, número esperado de puntos dado $\Lambda$.
- $N(B)$: número de puntos en $B$.
- $A$: región de estudio; $B$: región dentro de $A$.
- $\lambda$: número esperado de puntos en $A$.
- $k$: número de focos de intensidad.
:::

## Cómo usar la visualización

Cada realización sortea una intensidad nueva, sombreada en el fondo, y coloca puntos de Poisson con esa intensidad. Las realizaciones se suceden y el histograma acumula el número total de puntos de cada una, comparado con una Poisson de la misma media. La fórmula descompone la varianza del conteo.

Los controles fijan el número esperado de puntos y el número de focos.

Experimentos sugeridos:

- Observa que unas realizaciones tienen muchos más puntos que otras y que el histograma es mucho más ancho que la Poisson.
- Sube los focos a 10 y verifica que la varianza baja hacia $100 + 1000 = 1100$, todavía muy por encima de 100.
- Baja a un solo foco y observa realizaciones casi vacías junto a otras muy cargadas.

## Ejemplo

Los impactos de granizo en una región tienen media $\lambda = 100$ por tormenta, y cada tormenta tiene $k = 4$ núcleos con intensidades exponenciales independientes.

1. Media del conteo: $\mathbb{E}[N] = \mathbb{E}[\Lambda] = 100$.
2. Varianza de la intensidad: cada núcleo aporta $25 \cdot \operatorname{Exp}(1)$, con varianza $25^2 = 625$; los cuatro suman $\operatorname{Var}(\Lambda) = 2500 = 100^2/4$.
3. Varianza del conteo: $100 + 2500 = 2600$, con desviación 51, contra 10 en un Poisson.
4. Razón de dispersión: $2600/100 = 26$.
5. La ley del total es una binomial negativa: dado $\Lambda \sim \operatorname{Gamma}(4, \text{escala } 25)$, $N$ es binomial negativa con media 100 y varianza 2600.

:::figura[El ejemplo del granizo: con 4 núcleos, el total por tormenta tiene media 100 y varianza cercana a 2600, mucho más que la Poisson.]{componente="SpatialPointPattern"}
```yaml
modo: cox
puntos: 100
focos: 4
realizaciones: 250
semilla: 13
```
:::

## Propiedades

- **Ley de varianza total.** $\operatorname{Var}(N) = \mathbb{E}[\Lambda] + \operatorname{Var}(\Lambda) \ge \mathbb{E}[N]$: siempre hay sobredispersión, salvo que $\Lambda$ sea determinista.
- **Mezcla gamma.** Si $\Lambda(B) \sim \operatorname{Gamma}$, $N(B)$ es binomial negativa.
- **Agregación.** Si la covarianza del campo director es no negativa a las distancias consideradas, la función $K$ de un proceso de Cox estacionario está por encima de $\pi r^2$.
- **Casos particulares.** Con $\Lambda$ constante es Poisson; con $\Lambda(\mathbf{x}) = \exp(Z(\mathbf{x}))$ para un campo gaussiano $Z$ es el proceso log gaussiano de Cox.

:::figura[Propiedad de varianza total: con un solo foco de intensidad, contagios de una plaga en un huerto con media 50 por temporada tienen varianza 50 + 2500.]{componente="SpatialPointPattern"}
```yaml
modo: cox
puntos: 50
focos: 1
realizaciones: 250
```
:::

## Errores comunes

- **Usar Poisson para conteos sobredispersos.** Si la varianza de los conteos supera claramente a la media, un modelo de Poisson subestima la incertidumbre.
- **Distinguir Cox de Poisson no homogéneo con un solo patrón.** Con una sola realización, un proceso de Cox es indistinguible de un Poisson con esa intensidad; la diferencia aparece al comparar realizaciones.
- **Atribuir la agregación a contagio.** En un proceso de Cox los puntos no se atraen; se agrupan porque comparten una intensidad alta.

:::figura[Error común: un solo patrón. Cada realización con 2 focos parece un Poisson no homogéneo; solo al acumular realizaciones se ve que el total varía mucho más.]{componente="SpatialPointPattern"}
```yaml
modo: cox
puntos: 150
focos: 2
realizaciones: 40
```
:::

## Conexiones

Combina la [[funcion-de-intensidad]] de un proceso de Poisson no homogéneo con un [[campos-aleatorios|campo aleatorio]] que la dirige, y su varianza sale de la [[ley-de-la-varianza-total]]. Con intensidad gamma produce la [[distribucion-binomial-negativa]]. Es uno de los modelos de agregación de los [[procesos-puntuales]], junto con los [[procesos-de-hawkes]], que agregan por autoexcitación.

## Formulario

:::formula[Definición condicional]
$$
N(B) \mid \Lambda \sim \text{Poisson}\Big(\int_B \Lambda(\mathbf{x})\,d\mathbf{x}\Big)
$$

- $N(B)$: número de puntos en la región $B$.
- $\Lambda(\mathbf{x})$: intensidad aleatoria en el lugar $\mathbf{x}$.
- $\int_B \Lambda(\mathbf{x})\,d\mathbf{x} = \Lambda(B)$: intensidad integrada sobre $B$.
:::

:::formula[Media y varianza]
$$
\mathbb{E}[N(B)] = \mathbb{E}[\Lambda(B)], \qquad \operatorname{Var}(N(B)) = \mathbb{E}[\Lambda(B)] + \operatorname{Var}(\Lambda(B))
$$

- $N(B)$: número de puntos en $B$.
- $\Lambda(B)$: intensidad integrada, aleatoria.
- $\mathbb{E}[\Lambda(B)]$: su media; $\operatorname{Var}(\Lambda(B))$: su varianza.
:::

:::formula[Focos con alturas exponenciales]
$$
\operatorname{Var}(N(A)) = \lambda + \frac{\lambda^2}{k}
$$

- $N(A)$: número total de puntos en la región completa $A$.
- $\lambda$: número esperado de puntos.
- $k$: número de focos.
:::

:::formula[Mezcla gamma]
$$
\Lambda \sim \operatorname{Gamma}(k, \text{escala } \lambda/k) \ \Longrightarrow\ N \sim \operatorname{BinNeg}\Big(k,\ \frac{k}{k + \lambda}\Big)
$$

- $\Lambda$: intensidad integrada total.
- $k$: forma de la gamma; $\lambda/k$: su escala.
- $\lambda$: número esperado de puntos.
- $N$: número total de puntos.
- $\operatorname{BinNeg}(k, p)$: número de fracasos antes del éxito $k$ con probabilidad de éxito $p$.
:::

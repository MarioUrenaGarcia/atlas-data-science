---
id: procesos-puntuales
titulo: Procesos puntuales
titulo_en: Point processes
alias:
  - patrones de puntos
  - proceso puntual espacial
  - point process
modulo: 10
submodulo: '10.10'
orden: 1
nivel: avanzado
prerrequisitos:
  - proceso-de-poisson-espacial
etiquetas:
  - procesos puntuales
  - estadística espacial
  - función K de Ripley
  - agregación y regularidad
resumen: >
  Modelo de un conjunto aleatorio de puntos en el tiempo o en el espacio, descrito por los conteos N(B)
  en cada región; sus patrones pueden ser agregados, completamente aleatorios o regulares.
formula: 'N(B) = \#\{\text{puntos en } B\}, \qquad \Lambda(B) = \mathbb{E}[N(B)], \qquad K(r) = \pi r^2 \text{ (Poisson)}'
visualizacion:
  componente: SpatialPointPattern
  parametros:
    modo: patrones
    puntos: 120
referencias:
  - clave: karlin-taylor
  - clave: ross-procesos
publicado: true
---

## Intuición

Un ecólogo registra la posición de los nidos de una colonia de aves, un epidemiólogo la de los domicilios de casos de dengue y un biólogo la de las células en un corte de tejido. En los tres casos el dato no es una medición en lugares fijos, sino la ubicación misma de los eventos. Lo aleatorio es dónde caen los puntos y cuántos hay.

Un proceso puntual es el modelo probabilístico de esos patrones. Se describe con los conteos: para cada región, cuántos puntos caen ahí. El proceso de Poisson es el caso de referencia, sin interacción entre puntos. Frente a él, los patrones reales suelen ser agregados, cuando los puntos se atraen o comparten un ambiente favorable (casos de una enfermedad contagiosa, árboles que crecen de semillas caídas cerca del padre), o regulares, cuando se repelen (nidos territoriales, células que no pueden encimarse).

Para distinguirlos no basta con mirar. Una herramienta clásica es contar, alrededor de cada punto, cuántos vecinos hay a distancia menor que $r$, y comparar con lo que daría un patrón de Poisson. Más vecinos de los esperados indica agregación; menos, regularidad.

## Definición

:::definicion[Proceso puntual]
Un proceso puntual en una región $A \subseteq \mathbb{R}^d$ es una colección aleatoria y localmente finita de puntos $\{\mathbf{x}_1, \mathbf{x}_2, \dots\} \subset A$. Se identifica con la medida de conteo $N(B)$, el número de puntos en cada región $B \subseteq A$. Su medida de intensidad es $\Lambda(B) = \mathbb{E}[N(B)]$; si es estacionario, $\Lambda(B) = \lambda |B|$.
:::

Para un proceso estacionario e isótropo de intensidad $\lambda$, la función $K$ de Ripley y su transformación $L$ son
$$
K(r) = \frac{1}{\lambda}\,\mathbb{E}\big[\text{número de otros puntos a distancia} \le r \text{ de un punto típico}\big], \qquad L(r) = \sqrt{K(r)/\pi}.
$$
Para el proceso de Poisson en el plano, $K(r) = \pi r^2$ y $L(r) = r$.

:::nota[Qué significa cada símbolo]
- $A$: región de estudio; $d$: dimensión (1 para el tiempo, 2 para el plano).
- $\mathbf{x}_i$: ubicación del punto $i$.
- $B$: región dentro de $A$; $|B|$: su área o longitud.
- $N(B)$: número de puntos en $B$.
- $\Lambda(B)$: número esperado de puntos en $B$.
- $\lambda$: intensidad, puntos esperados por unidad de área.
- $r$: distancia.
- $K(r)$: función $K$ de Ripley.
- $L(r)$: función $L$ de Besag, que estabiliza la varianza de $K$.
:::

## Cómo usar la visualización

Se muestran tres patrones con el mismo número esperado de puntos: agregado, completamente aleatorio (Poisson) y regular. Abajo, la curva $L(r) - r$ de cada uno se compara con la línea 0 del caso de Poisson. El panel compara la razón varianza entre media de los conteos por cuadrantes y la distancia media al vecino más cercano.

El control fija el número esperado de puntos.

Experimentos sugeridos:

- Observa que la curva del patrón agregado queda por encima de 0 y la del regular por debajo.
- Verifica que la distancia media al vecino es menor en el patrón agregado y mayor en el regular que $1/(2\sqrt{\lambda})$.

## Ejemplo

En una parcela cuadrada de lado 1 hay 100 nidos. Alrededor de cada nido se cuentan los otros nidos a distancia menor que $r = 0.1$, y el promedio es 6.

1. Bajo Poisson, el número esperado de vecinos es $\lambda \pi r^2 = 100 \cdot \pi \cdot 0.01 = 3.14$.
2. Estimación de $K$: $\hat{K}(0.1) = 6/100 = 0.06$, frente a $\pi r^2 = 0.0314$.
3. Transformación: $\hat{L}(0.1) = \sqrt{0.06/\pi} = 0.138$, así que $\hat{L}(0.1) - 0.1 = 0.038 > 0$.
4. El patrón tiene casi el doble de vecinos cercanos que uno aleatorio: es agregado a esa escala.
5. Para decidir si la diferencia es significativa se simulan muchos patrones de Poisson con 100 puntos y se compara $\hat{L}$ con la banda que forman.

:::figura[El ejemplo de los nidos: el patrón agregado tiene L(r) - r positiva, el de Poisson cercana a 0 y el regular negativa.]{componente="SpatialPointPattern"}
```yaml
modo: patrones
puntos: 100
semilla: 4
```
:::

## Propiedades

- **Determinado por sus conteos.** La ley de un proceso puntual simple queda determinada por las probabilidades de vacío $P(N(B) = 0)$ para todas las regiones $B$.
- **Medida de intensidad.** $\Lambda$ resume el primer momento; la función $K$ o la correlación por pares resumen el segundo.
- **Dispersión de conteos.** La razón varianza entre media de los conteos por cuadrantes es mayor que 1 en patrones agregados, cercana a 1 en Poisson y menor que 1 en regulares.
- **Superposición y adelgazamiento.** Superponer procesos independientes suma sus intensidades; retener cada punto con probabilidad $p$ multiplica la intensidad por $p$.

:::figura[Propiedad de dispersión de conteos: en un corte de tejido con 250 células esperadas y 25 cuadrantes, los conteos de un patrón de Poisson tienen razón varianza entre media cercana a 1.]{componente="SpatialPointPattern"}
```yaml
modo: poisson
puntos: 250
celdas: 5
```
:::

:::figura[Propiedad de medida de intensidad: casos de una enfermedad con intensidad que crece de oeste a este; la mitad este concentra la mayor parte de los puntos.]{componente="SpatialPointPattern"}
```yaml
modo: intensidad
forma: gradiente
puntos: 300
```
:::

## Errores comunes

- **Atribuir la agregación a interacción.** Un patrón puede verse agregado porque la intensidad varía en el espacio (suelo fértil, zonas más pobladas), sin que los puntos se atraigan; la función $K$ supone estacionariedad.
- **Ignorar los efectos de borde.** Los puntos cerca del borde tienen menos vecinos observados; sin corrección, $\hat{K}$ subestima. La visualización evita ese sesgo tratando el cuadrado como un toro, en el que cada borde se une con el opuesto.
- **Comparar con Poisson sin considerar el número de puntos.** La variabilidad de $\hat{L}$ depende de $\lambda$; se necesita una banda de simulación.

:::figura[Error común: agregación por intensidad variable. Puntos de Poisson independientes con intensidad concentrada en un foco central parecen un racimo, aunque no interactúan.]{componente="SpatialPointPattern"}
```yaml
modo: intensidad
forma: foco
puntos: 300
semilla: 7
```
:::

## Conexiones

Generaliza el [[proceso-de-poisson-espacial]] y el [[proceso-de-poisson]] en el tiempo a cualquier patrón. La [[funcion-de-intensidad]] describe su primer momento, el [[proceso-de-cox]] produce agregación con intensidad aleatoria y los [[procesos-de-hawkes]] la producen por autoexcitación. Los [[campos-aleatorios]] son el modelo complementario, con valores medidos en lugares fijos.

## Formulario

:::formula[Medida de conteo e intensidad]
$$
N(B) = \#\{i : \mathbf{x}_i \in B\}, \qquad \Lambda(B) = \mathbb{E}[N(B)] = \lambda|B|
$$

- $N(B)$: número de puntos en la región $B$.
- $\#$: número de elementos del conjunto.
- $\mathbf{x}_i$: ubicación del punto $i$.
- $\Lambda(B)$: número esperado de puntos en $B$.
- $\lambda$: intensidad de un proceso estacionario; $|B|$: área de $B$.
:::

:::formula[Función K de Ripley]
$$
K(r) = \frac{1}{\lambda}\,\mathbb{E}[\text{otros puntos a distancia} \le r], \qquad K_{\text{Poisson}}(r) = \pi r^2
$$

- $K(r)$: función $K$ a la distancia $r$.
- $r$: radio.
- $\lambda$: intensidad.
- $\pi r^2$: área del disco de radio $r$, el valor de $K$ para un proceso de Poisson.
:::

:::formula[Función L de Besag]
$$
L(r) = \sqrt{\frac{K(r)}{\pi}}, \qquad L(r) - r \begin{cases} > 0 & \text{agregado} \\ = 0 & \text{Poisson} \\ < 0 & \text{regular} \end{cases}
$$

- $L(r)$: función $L$ a la distancia $r$.
- $K(r)$: función $K$.
- $r$: radio.
:::

:::formula[Estimador de K]
$$
\hat{K}(r) = \frac{|A|}{n^2}\sum_{i \ne j} \mathbf{1}\{\|\mathbf{x}_i - \mathbf{x}_j\| \le r\}
$$

- $\hat{K}(r)$: estimación de $K$ sin corrección de borde.
- $|A|$: área de la región de estudio.
- $n$: número de puntos observados.
- $i$, $j$: índices de dos puntos distintos.
- $\mathbf{1}\{\cdot\}$: indicadora.
- $\|\mathbf{x}_i - \mathbf{x}_j\|$: distancia entre los puntos $i$ y $j$.
:::

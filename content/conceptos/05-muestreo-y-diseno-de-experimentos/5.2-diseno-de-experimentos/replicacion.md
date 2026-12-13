---
id: replicacion
titulo: Replicación
titulo_en: Replication
alias:
  - réplicas
  - repeticiones independientes
modulo: 5
submodulo: '5.2'
orden: 5
nivel: intermedio
prerrequisitos:
  - aleatorizacion
  - unidades-experimentales-y-unidades-de-observacion
relaciones:
  - tipo: relacionado
    id: ley-debil-de-los-grandes-numeros
etiquetas:
  - error experimental
  - precisión
  - diseño de experimentos
  - réplicas
resumen: >
  Aplicar cada tratamiento a varias unidades experimentales independientes. La replicación permite
  estimar el error experimental y reduce la varianza de la comparación entre tratamientos en
  proporción a 1/r.
formula: '\operatorname{Var}(\bar{y}_{B} - \bar{y}_{A}) = \frac{2\sigma^2}{r}'
visualizacion:
  componente: FieldExperiment
  parametros:
    diseno: dca
    filas: 4
    columnas: 8
    replicas: 3
    tratamientos:
      - nombre: Solución nutritiva A
        efecto: 0
      - nombre: Solución nutritiva B
        efecto: 0.6
    gradiente:
      filas: 0
      columnas: 0
    ruido: 0.8
    base: 4
    variable: Peso de la lechuga
    unidad: hg
    nombreUnidad: Charola
    repeticiones: 300
referencias:
  - clave: montgomery-doe
    capitulo: '1'
publicado: true
---

## Intuición

Si se cultiva una sola charola de lechugas con la solución nutritiva A y otra con la solución B, y la de B pesa más, no hay forma de saber si fue por la solución o porque esa charola tuvo semillas más vigorosas, mejor luz o un poco más de agua. Con una charola por tratamiento, el efecto y la variación natural entre charolas son indistinguibles.

La **replicación** consiste en aplicar cada tratamiento a varias unidades experimentales independientes. Con tres charolas por solución, las diferencias entre charolas que recibieron lo mismo muestran cuánto varían las cosas por sí solas; ese es el **error experimental**. Y al promediar varias charolas, la variación de cada una se diluye: el promedio de tres charolas varía menos que una sola, y el de doce menos todavía. La replicación da las dos cosas que necesita una conclusión: una medida de la incertidumbre y una forma de reducirla.

## Definición

:::definicion[Replicación]
Un experimento tiene **$r$ réplicas** cuando cada tratamiento se aplica a $r$ unidades experimentales distintas, asignadas y tratadas de forma independiente. El error experimental se estima con la variación entre unidades que recibieron el mismo tratamiento:
$$
s^2 = \frac{1}{t(r-1)}\sum_{j=1}^{t}\sum_{k=1}^{r}\left(y_{jk} - \bar{y}_j\right)^2.
$$
:::

Si las respuestas de las unidades tienen varianza $\sigma^2$, la media de cada tratamiento tiene varianza $\sigma^2/r$ y la diferencia entre dos tratamientos
$$
\operatorname{Var}(\bar{y}_{B} - \bar{y}_{A}) = \frac{2\sigma^2}{r}, \qquad \operatorname{EE}(\bar{y}_{B} - \bar{y}_{A}) = \sigma\sqrt{\frac{2}{r}}.
$$
Con $r = 1$ no hay grados de libertad para estimar $\sigma^2$: el experimento puede dar una diferencia, pero no su incertidumbre.

:::nota[Qué significa cada símbolo]
- $r$: réplicas por tratamiento; $t$: número de tratamientos.
- $y_{jk}$: respuesta de la réplica $k$ del tratamiento $j$; $\bar{y}_j$: media del tratamiento $j$.
- $s^2$: estimación del error experimental, con $t(r - 1)$ grados de libertad.
- $\sigma^2$: varianza entre unidades experimentales que reciben el mismo tratamiento.
- $\operatorname{EE}$: error estándar de la diferencia entre dos tratamientos.
:::

## Cómo usar la visualización

La rejilla tiene 32 charolas; solo se usan las primeras $2r$ (las demás aparecen tenues), sorteadas entre las dos soluciones. El encabezado calcula la diferencia de medias y el histograma acumula 300 repeticiones del experimento. El control de réplicas cambia cuántas charolas recibe cada solución.

Experimentos sugeridos:

- Con 3 réplicas, observa que muchas repeticiones dan una diferencia negativa aunque la solución B es mejor.
- Sube a 12 réplicas: el error estándar observado baja aproximadamente a la mitad, porque $\sqrt{3/12} = 1/2$.
- Baja a 1 réplica: con dos charolas solo hay dos asignaciones posibles y la estimación salta entre dos valores alejados.

## Ejemplo

Las charolas pesan, en promedio, lo mismo con ambas soluciones salvo por el efecto, y la desviación estándar entre charolas es $\sigma = 0.8$ hg.

1. Con $r = 3$: $\operatorname{EE} = 0.8\sqrt{2/3} = 0.65$ hg. Un efecto real de 0.6 hg es del tamaño del error estándar.
2. Con $r = 12$: $\operatorname{EE} = 0.8\sqrt{2/12} = 0.33$ hg, la mitad.
3. Para que el error estándar fuera 0.2 hg habría que tener $r = 2\,(0.8/0.2)^2 = 32$ charolas por solución.
4. Con 3 réplicas, el error experimental se estima con $t(r-1) = 2 \cdot 2 = 4$ grados de libertad; con 12, con 22.

:::figura[El mismo experimento con 12 charolas por solución: el histograma es más angosto que con 3. Como cada sorteo reparte las mismas charolas, el error estándar observado depende también de las charolas concretas del campo.]{componente="FieldExperiment"}
```yaml
diseno: dca
filas: 4
columnas: 8
replicas: 12
tratamientos:
  - nombre: Solución nutritiva A
    efecto: 0
  - nombre: Solución nutritiva B
    efecto: 0.6
gradiente:
  filas: 0
  columnas: 0
ruido: 0.8
base: 4
variable: Peso de la lechuga
unidad: hg
nombreUnidad: Charola
repeticiones: 300
```
:::

## Propiedades

- **La varianza baja como $1/r$** y el error estándar como $1/\sqrt{r}$: cuadruplicar las réplicas reduce el error a la mitad.
- **Sin réplicas no hay estimación del error**, y ninguna prueba de significancia es posible.
- **Las réplicas deben ser unidades experimentales independientes**; medir varias veces la misma unidad no es replicar.
- **Replicar también protege contra unidades atípicas:** una charola dañada pesa menos en un promedio de doce que en un promedio de dos.

:::figura[Propiedad de las réplicas con una sola unidad: con una charola por solución solo hay dos asignaciones posibles, la estimación salta entre dos valores alejados y no hay forma de estimar el error experimental.]{componente="FieldExperiment"}
```yaml
diseno: dca
filas: 4
columnas: 8
replicas: 1
tratamientos:
  - nombre: Solución nutritiva A
    efecto: 0
  - nombre: Solución nutritiva B
    efecto: 0.6
gradiente:
  filas: 0
  columnas: 0
ruido: 0.8
base: 4
variable: Peso de la lechuga
unidad: hg
nombreUnidad: Charola
repeticiones: 300
```
:::

## Errores comunes

- **Confundir réplicas con mediciones repetidas.** Pesar diez lechugas de la misma charola no son diez réplicas: es una réplica medida diez veces.
- **Replicar solo el tratamiento nuevo.** El control necesita las mismas réplicas para que su media sea igual de precisa.
- **Elegir el número de réplicas por costumbre.** El número adecuado depende de $\sigma$ y del efecto que se quiere detectar; se calcula con un análisis de potencia.

:::figura[Error de confundir réplicas con mediciones: dos charolas por solución con diez lechugas pesadas en cada una. El análisis por lechuga declara diferencias con mucha más frecuencia de la debida, aunque la solución no tenga efecto.]{componente="TrialSimulator"}
```yaml
modo: unidades
unidadesPorBrazo: 2
observacionesPorUnidad: 10
efecto: 0
sdUnidad: 0.8
sdObservacion: 0.5
base: 4
nombreUnidad: Charola
nombreObservacion: Lechuga
variable: Peso de la lechuga
unidad: hg
repeticiones: 400
```
:::

## Conexiones

La replicación se aplica sobre [[unidades-experimentales-y-unidades-de-observacion|unidades experimentales]] y, junto con la [[aleatorizacion]], es uno de los tres principios del diseño de experimentos; el tercero es el bloqueo. La reducción de la varianza con $r$ es la [[ley-debil-de-los-grandes-numeros]] aplicada a medias de tratamientos, y el número de réplicas se determina con el poder estadístico.

## Formulario

:::formula[Varianza de la diferencia entre dos tratamientos]
$$
\operatorname{Var}(\bar{y}_{B} - \bar{y}_{A}) = \frac{2\sigma^2}{r}
$$

- $\bar{y}_{A}$, $\bar{y}_{B}$: medias de los tratamientos $A$ y $B$.
- $\sigma^2$: varianza entre unidades que reciben el mismo tratamiento.
- $r$: réplicas por tratamiento.
:::

:::formula[Estimación del error experimental]
$$
s^2 = \frac{1}{t(r-1)}\sum_{j=1}^{t}\sum_{k=1}^{r}\left(y_{jk} - \bar{y}_j\right)^2
$$

- $s^2$: estimación de $\sigma^2$; $t$: número de tratamientos; $r$: réplicas.
- $y_{jk}$: respuesta de la réplica $k$ del tratamiento $j$; $\bar{y}_j$: media del tratamiento $j$.
- $t(r-1)$: grados de libertad del error.
:::

:::formula[Réplicas para un error estándar deseado]
$$
r = 2\left(\frac{\sigma}{\operatorname{EE}}\right)^2
$$

- $r$: réplicas por tratamiento, redondeadas hacia arriba.
- $\sigma$: desviación estándar entre unidades; $\operatorname{EE}$: error estándar deseado para la diferencia.
:::

---
id: unidades-experimentales-y-unidades-de-observacion
titulo: Unidades experimentales y unidades de observación
titulo_en: Experimental units and observational units
alias:
  - unidad experimental
  - pseudorreplicación
  - unidad de análisis
modulo: 5
submodulo: '5.2'
orden: 2
nivel: intermedio
prerrequisitos:
  - estudios-observacionales-vs-experimentales
  - varianza
relaciones:
  - tipo: relacionado
    id: muestreo-por-conglomerados
  - tipo: relacionado
    id: unidad-de-observacion-y-datos-ordenados
etiquetas:
  - pseudorreplicación
  - diseño de experimentos
  - error experimental
  - unidad de análisis
resumen: >
  La unidad experimental es lo que recibe el tratamiento de forma independiente; la unidad de
  observación es lo que se mide. Tratar observaciones de una misma unidad como réplicas independientes
  subestima el error y produce falsos hallazgos.
formula: '\operatorname{Var}(\bar{y}_{T} - \bar{y}_{C}) = \frac{2}{u}\left(\sigma_u^2 + \frac{\sigma_e^2}{m}\right)'
visualizacion:
  componente: TrialSimulator
  parametros:
    modo: unidades
    unidadesPorBrazo: 4
    observacionesPorUnidad: 12
    efecto: 0
    sdUnidad: 2
    sdObservacion: 1.5
    base: 20
    nombreUnidad: Estanque
    nombreObservacion: Pez
    variable: Peso del pez
    unidad: g
    repeticiones: 400
referencias:
  - clave: montgomery-doe
    capitulo: '1'
publicado: true
---

## Intuición

Un acuicultor quiere saber si un alimento nuevo hace crecer más a los peces. Pone el alimento nuevo en 4 estanques y el de siempre en otros 4, y al final pesa 12 peces de cada estanque: 96 pesos en total. Es tentador comparar 48 peces contra 48 peces. Pero el alimento no se asignó a cada pez: se asignó a cada estanque. Los peces de un mismo estanque comparten agua, temperatura y cuidador, y crecen de forma parecida. Si uno de los estanques tuvo mejor agua, sus 12 peces pesarán más, sin que el alimento tenga nada que ver.

La **unidad experimental** es el estanque: lo que recibe el tratamiento de forma independiente. La **unidad de observación** es el pez: lo que se mide. La información sobre el efecto del alimento viene de 8 estanques, no de 96 peces. Si se analiza como si hubiera 96 réplicas, el error estándar sale demasiado pequeño y aparecen diferencias "significativas" donde no las hay. Ese error se llama **pseudorreplicación**.

## Definición

:::definicion[Unidad experimental y unidad de observación]
La **unidad experimental** es la entidad más pequeña a la que se asigna un tratamiento de manera independiente de las demás. La **unidad de observación** es la entidad sobre la que se registra la respuesta. Pueden coincidir (un paciente que recibe un fármaco y es medido) o no (un salón que recibe un método de enseñanza y cuyos alumnos se evalúan).
:::

Con $u$ unidades experimentales por tratamiento, $m$ observaciones por unidad, varianza entre unidades $\sigma_u^2$ y varianza entre observaciones de una misma unidad $\sigma_e^2$, la varianza de la diferencia entre las medias de los tratamientos es
$$
\operatorname{Var}(\bar{y}_{T} - \bar{y}_{C}) = \frac{2}{u}\left(\sigma_u^2 + \frac{\sigma_e^2}{m}\right).
$$
El análisis correcto compara las medias de las unidades experimentales: hay $2u$ valores, no $2um$. Tratar las $2um$ observaciones como independientes estima la varianza como si fuera $\frac{2}{um}(\sigma_u^2 + \sigma_e^2)$, mucho menor cuando $\sigma_u^2$ no es despreciable.

:::nota[Qué significa cada símbolo]
- $u$: unidades experimentales por tratamiento; $m$: observaciones por unidad.
- $\sigma_u^2$: varianza entre unidades experimentales del mismo tratamiento.
- $\sigma_e^2$: varianza entre observaciones de una misma unidad.
- $\bar{y}_{T}$, $\bar{y}_{C}$: medias de la respuesta con tratamiento y con control.
:::

## Cómo usar la visualización

Cada rectángulo es un estanque y cada punto un pez; los cuatro estanques de la izquierda recibieron el alimento nuevo. En esta simulación el alimento no tiene efecto. El histograma acumula el estadístico de prueba (efecto estimado entre su error estándar) de 400 experimentos con dos análisis: con los estanques como unidad (barras) y con los peces como si fueran independientes (línea negra). Como el análisis por estanques usa la $t$ de Student con $2u - 2$ grados de libertad, cada estadístico se traduce al valor normal con la misma probabilidad de cola, de modo que una sola franja, entre $-1.96$ y $1.96$, marca los valores que no son significativos al 5 % en ambos análisis.

Experimentos sugeridos:

- Observa que la línea negra se sale de la franja muchas más veces que las barras: el análisis por peces encuentra efectos inexistentes.
- Sube los peces por estanque a 40: el análisis incorrecto empeora y el correcto casi no cambia.
- Pon un efecto real de 3 g y compara cuántos experimentos lo detectan con cada análisis.

## Ejemplo

Una escuela prueba un método de lectura en 3 salones y deja otros 3 con el método habitual; en cada salón se evalúa a 25 alumnos. La desviación estándar entre salones es de 4 puntos y entre alumnos de un mismo salón, de 8.

1. Unidades experimentales: 6 salones. Unidades de observación: 150 alumnos.
2. Varianza correcta de la diferencia: $\frac{2}{3}\left(4^2 + \frac{8^2}{25}\right) = \frac{2}{3}(16 + 2.56) = 12.37$; error estándar $3.52$ puntos.
3. Varianza calculada como si los 150 alumnos fueran independientes: $\frac{2}{75}(16 + 64) = 2.13$; error estándar $1.46$.
4. Con el análisis incorrecto, una diferencia de 3 puntos parece significativa: $3/1.46 = 2.05$ supera el valor crítico de 1.98 de la $t$ con $150 - 2 = 148$ grados de libertad. Con el correcto no se distingue del azar: $3/3.52 = 0.85$, muy por debajo de 2.78, el valor crítico de la $t$ con $2 \cdot 3 - 2 = 4$ grados de libertad.

:::figura[Los salones del ejemplo con un efecto real del método de 3 puntos: con solo 3 salones por grupo, el análisis correcto detecta el efecto pocas veces, mientras que el análisis por alumnos lo declara significativo con mucha más frecuencia de la que justifican los datos.]{componente="TrialSimulator"}
```yaml
modo: unidades
unidadesPorBrazo: 3
observacionesPorUnidad: 25
efecto: 3
sdUnidad: 4
sdObservacion: 8
base: 70
nombreUnidad: Salón
nombreObservacion: Alumno
variable: Puntaje de lectura
unidad: puntos
repeticiones: 400
```
:::

## Propiedades

- **El error estándar correcto tiene un piso**: aunque $m$ crezca sin límite, $\operatorname{Var}(\bar{y}_{T} - \bar{y}_{C})$ no baja de $2\sigma_u^2/u$. Para ganar precisión hay que aumentar $u$.
- **Si $\sigma_u^2 = 0$**, las observaciones de una unidad son independientes y ambos análisis coinciden.
- **La aleatorización se hace sobre unidades experimentales**; por eso son ellas las que definen las réplicas.
- **Promediar por unidad y analizar las medias** es un análisis válido y sencillo cuando todas las unidades tienen el mismo número de observaciones.

:::figura[Propiedad del piso del error: con 40 peces por estanque, el análisis correcto no mejora apenas, porque la variación entre estanques domina; el análisis por peces se vuelve todavía más engañoso.]{componente="TrialSimulator"}
```yaml
modo: unidades
unidadesPorBrazo: 4
observacionesPorUnidad: 40
efecto: 0
sdUnidad: 2
sdObservacion: 1.5
base: 20
nombreUnidad: Estanque
nombreObservacion: Pez
variable: Peso del pez
unidad: g
repeticiones: 400
```
:::

:::figura[Propiedad sin variación entre unidades: si los estanques fueran idénticos, los dos análisis darían el mismo resultado y ambos respetarían la tasa de 5 % de falsos positivos.]{componente="TrialSimulator"}
```yaml
modo: unidades
unidadesPorBrazo: 4
observacionesPorUnidad: 12
efecto: 0
sdUnidad: 0
sdObservacion: 1.5
base: 20
nombreUnidad: Estanque
nombreObservacion: Pez
variable: Peso del pez
unidad: g
repeticiones: 400
```
:::

## Errores comunes

- **Pseudorreplicación:** contar como réplicas las mediciones repetidas de una misma unidad, como varias hojas de una misma planta o varios ratones de una misma jaula tratada.
- **Aumentar las observaciones por unidad para "ganar potencia".** Si la variación entre unidades es grande, eso casi no reduce la incertidumbre.
- **Confundir la unidad de observación con la de aleatorización en experimentos en línea**, por ejemplo analizar visitas cuando se aleatorizó a usuarios.

:::figura[Error de analizar visitas cuando se aleatorizó a usuarios: en 500 pruebas A/A, la conversión se calcula por visita y los usuarios hacen en promedio dos visitas adicionales. Los valores p se amontonan cerca de cero y muchas más pruebas que el 5 % salen significativas.]{componente="ABTestSimulator"}
```yaml
modo: aa
experimentos: 500
usuariosPorVariante: 2000
tasa: 0.1
duplicados: 2
```
:::

## Conexiones

La distinción entre unidades experimentales y de observación es la versión experimental de la diferencia entre conglomerados y unidades en el [[muestreo-por-conglomerados]], con el mismo [[efecto-de-diseno]]. Generaliza la noción de [[unidad-de-observacion-y-datos-ordenados|unidad de observación]] de la estadística descriptiva y se descompone con la [[varianza]] entre y dentro de grupos. Los diseños anidados y de parcelas divididas formalizan experimentos con varias capas de unidades, y la [[estudios-observacionales-vs-experimentales|asignación del tratamiento]] determina cuál es la unidad experimental.

## Formulario

:::formula[Varianza de la diferencia con unidades y observaciones]
$$
\operatorname{Var}(\bar{y}_{T} - \bar{y}_{C}) = \frac{2}{u}\left(\sigma_u^2 + \frac{\sigma_e^2}{m}\right)
$$

- $\bar{y}_{T}$, $\bar{y}_{C}$: medias de la respuesta con tratamiento y con control.
- $u$: unidades experimentales por tratamiento; $m$: observaciones por unidad.
- $\sigma_u^2$: varianza entre unidades; $\sigma_e^2$: varianza dentro de cada unidad.
:::

:::formula[Varianza que supone la pseudorreplicación]
$$
\frac{2}{u\,m}\left(\sigma_u^2 + \sigma_e^2\right)
$$

- $u$: unidades por tratamiento; $m$: observaciones por unidad; $u\,m$: observaciones de cada grupo, tratadas como independientes.
- $\sigma_u^2$: varianza entre unidades; $\sigma_e^2$: varianza dentro de cada unidad.
:::

:::formula[Estadístico de comparación con las unidades experimentales]
$$
t = \frac{\bar{y}_{T} - \bar{y}_{C}}{\operatorname{EE}(\bar{y}_{T} - \bar{y}_{C})} \sim t_{2u - 2} \ \text{bajo } H_0
$$

- $\bar{y}_{T}$, $\bar{y}_{C}$: medias de las unidades experimentales con tratamiento y con control.
- $\operatorname{EE}$: error estándar, la raíz de la varianza de la diferencia estimada con las medias de las $2u$ unidades.
- $t_{2u-2}$: distribución $t$ de Student con $2u - 2$ grados de libertad; $u$: unidades por tratamiento.
- $H_0$: hipótesis de que el tratamiento no tiene efecto.
- La diferencia se declara significativa al 5 % si $|t|$ supera el cuantil $0.975$ de $t_{2u-2}$.
:::

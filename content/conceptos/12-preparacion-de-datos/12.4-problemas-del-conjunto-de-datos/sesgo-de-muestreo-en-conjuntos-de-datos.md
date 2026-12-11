---
id: sesgo-de-muestreo-en-conjuntos-de-datos
titulo: Sesgo de muestreo en conjuntos de datos
titulo_en: Sampling bias in datasets
alias:
  - sesgo de muestreo
  - sampling bias
  - muestra de conveniencia
  - datos no representativos
modulo: 12
submodulo: '12.4'
orden: 14
nivel: intermedio
prerrequisitos:
  - cambio-en-la-distribucion-de-datos
etiquetas:
  - representatividad
  - selección
  - ponderación
  - recolección de datos
resumen: >
  Hay sesgo de muestreo cuando la probabilidad de que un caso entre al conjunto de datos depende de sus
  características o de la respuesta. Las medias y las relaciones estimadas dejan de representar a la población.
formula: 'P(S = 1 \mid \mathbf{x}, y) \ne \text{constante}'
visualizacion:
  componente: DatasetProblemsViz
  parametros:
    modo: sesgo
    fuerza: 2
referencias:
  - clave: lohr
  - clave: hernan-robins
publicado: true
---

## Intuición

Una cadena de tiendas quiere conocer el gasto mensual de los adultos de una ciudad y cómo cambia con la edad. Para ahorrar, usa los datos de su aplicación de lealtad: miles de registros, gratis. El problema es quién usa la aplicación. Quien gasta más en la tienda tiene más motivos para instalarla, así que la probabilidad de aparecer en los datos crece con el gasto.

El resultado es un conjunto de datos grande y engañoso. El gasto promedio de los usuarios es mucho mayor que el de la ciudad. Y algo menos obvio: la relación entre edad y gasto también sale distorsionada. Entre los jóvenes, solo entran a la muestra los que gastan mucho; entre los mayores, que ya gastan más en promedio, entran casi todos los que gastan algo arriba de lo común. La recta ajustada con la muestra queda más plana que la de la población.

Eso es el **sesgo de muestreo**: no es un problema de tamaño, sino de cómo se eligió a quién observar. Más datos del mismo mecanismo solo dan una estimación más precisa de una cantidad equivocada. Si se conoce la probabilidad de inclusión de cada caso, se puede corregir ponderando; si no, el sesgo puede quedar oculto.

## Definición

:::definicion[Sesgo de muestreo]
Sea $S = 1$ el evento de que un caso de la población entre al conjunto de datos. Hay **sesgo de muestreo** si la probabilidad de inclusión depende de los datos:

$$
P(S = 1 \mid \mathbf{x}, y) \ne \text{constante}.
$$

Entonces la distribución de la muestra, $p(\mathbf{x}, y \mid S = 1)$, difiere de la poblacional, $p(\mathbf{x}, y)$. Si la inclusión depende solo de $\mathbf{x}$, las relaciones $p(y \mid \mathbf{x})$ se conservan y el problema es un cambio de covariables; si depende de $y$, también se distorsionan las relaciones.

Cuando se conoce la probabilidad de inclusión $\pi_i$ de cada caso, la media poblacional se estima con la ponderación por probabilidad inversa:

$$
\bar{y}_{\text{pond}} = \frac{\sum_{i \in S} y_i / \pi_i}{\sum_{i \in S} 1 / \pi_i}.
$$
:::

:::nota[Qué significa cada símbolo]
- $S$: indicadora de que un caso está en la muestra; $S = 1$ si entra.
- $\mathbf{x}$: características del caso; $y$: respuesta, aquí el gasto.
- $P(S = 1 \mid \mathbf{x}, y)$: probabilidad de inclusión dadas las características y la respuesta.
- $p(\mathbf{x}, y)$: distribución en la población; $p(\mathbf{x}, y \mid S = 1)$: distribución en la muestra.
- $\pi_i$: probabilidad de inclusión del caso $i$.
- $i \in S$: los casos que están en la muestra.
- $\bar{y}_{\text{pond}}$: media ponderada que estima la media poblacional.
:::

## Cómo usar la visualización

Los puntos grises son los 1500 adultos de la ciudad, con su edad y su gasto mensual en miles de pesos; al reproducir, se van marcando en color los 200 que entran a la muestra de la aplicación. La línea punteada es la recta de gasto contra edad en la población y la continua, la ajustada con la muestra. El control fija cuánto depende la inclusión del gasto; con 0, la muestra es aleatoria. El encabezado muestra el peso con que se sortea cada persona y la diferencia de medias.

Experimentos sugeridos: con dependencia 0, comprobar que las dos rectas coinciden; subirla a 2 y luego a 4, y observar que la media de la muestra sube y la recta se aplana.

## Ejemplo

En la población, el gasto medio es 7.56 mil pesos y aumenta 0.079 mil pesos por año de edad.

1. Con muestra aleatoria (dependencia 0): media 7.45 y pendiente 0.077. Diferencias pequeñas, debidas al azar.
2. Con dependencia 2: la media de la muestra es 10.83, un 43 % más que la poblacional; la edad media sube de 44.7 a 54.9 años.
3. La pendiente baja a 0.043, casi la mitad: la muestra sugiere que el gasto casi no depende de la edad.
4. Si la aplicación registrara la probabilidad de inclusión de cada usuario, por ejemplo $\pi = 0.05$ para uno de bajo gasto y $\pi = 0.5$ para uno de alto gasto, el primero contaría 10 veces más que el segundo en $\bar{y}_{\text{pond}}$.

:::figura[Muestra aleatoria: los puntos de la muestra se reparten como la población y las dos rectas casi coinciden.]{componente="DatasetProblemsViz"}
```yaml
modo: sesgo
fuerza: 0
```
:::

## Propiedades

- **El tamaño no lo corrige.** Una muestra sesgada de un millón de casos estima con mucha precisión una cantidad incorrecta.
- **La selección por la respuesta aplana las relaciones.** Al quedarse solo con valores altos de $y$, se recorta la variación de $y$ que explica $\mathbf{x}$, y la pendiente se acerca a cero.
- **La selección por las entradas es más benigna.** Si la inclusión depende solo de $\mathbf{x}$, la relación $p(y \mid \mathbf{x})$ se estima bien dentro del rango observado, aunque la media de $y$ siga sesgada.

:::figura[Dependencia 4: la media de la muestra supera los 11 mil pesos y la pendiente baja a cerca de un tercio de la poblacional.]{componente="DatasetProblemsViz"}
```yaml
modo: sesgo
fuerza: 4
```
:::

## Errores comunes

- **Creer que muchos datos garantizan representatividad.** Los datos que una organización ya tiene casi nunca son una muestra aleatoria.
- **Corregir la media y olvidar las relaciones.** Reponderar con información incompleta puede arreglar el promedio y dejar distorsionadas las pendientes.
- **Validar con datos del mismo mecanismo.** Si la prueba también viene de la aplicación, el modelo parecerá bueno y fallará con la población general, como en el [[cambio-de-covariables]].

:::figura[Dependencia 1: el sesgo ya es visible, con una media de 9.8 mil pesos contra 7.6 de la población.]{componente="DatasetProblemsViz"}
```yaml
modo: sesgo
fuerza: 1
```
:::

## Conexiones

Es un [[cambio-en-la-distribucion-de-datos]] presente desde la recolección: la población de interés y la de los datos difieren. Cuando la inclusión depende de las entradas, equivale a un [[cambio-de-covariables]]; la corrección por probabilidad inversa es una [[media-ponderada]]. Al formular la pregunta se decide a qué población se quiere generalizar, como en el [[planteamiento-del-problema]], y las consecuencias sobre grupos poco representados se discuten en [[etica-de-datos]].

## Formulario

:::formula[Sesgo de muestreo]
$$
P(S = 1 \mid \mathbf{x}, y) \ne \text{constante}
$$

- $S$: indicadora de inclusión en la muestra.
- $\mathbf{x}$, $y$: características y respuesta del caso.
:::

:::formula[Media por probabilidad inversa]
$$
\bar{y}_{\text{pond}} = \frac{\sum_{i \in S} y_i / \pi_i}{\sum_{i \in S} 1 / \pi_i}
$$

- $y_i$: respuesta del caso $i$; $\pi_i$: su probabilidad de inclusión.
- $i \in S$: casos de la muestra.
:::

:::formula[Peso de extracción de la visualización]
$$
w(y) = e^{\gamma (y - \bar{y})/2}
$$

- $w(y)$: peso con que se sortea a una persona en cada extracción, sin reemplazo; una persona con el doble de peso tiene el doble de probabilidad de salir en cada extracción, aunque su probabilidad total de inclusión no es exactamente proporcional al peso.
- $\gamma$: dependencia de la selección respecto al gasto; $\gamma = 0$ es muestreo aleatorio.
- $y$: gasto del caso; $\bar{y}$: gasto medio de la población.
:::

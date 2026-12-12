---
id: bloqueo
titulo: Bloqueo
titulo_en: Blocking
alias:
  - bloques
  - control local
modulo: 5
submodulo: '5.2'
orden: 6
nivel: intermedio
prerrequisitos:
  - replicacion
relaciones:
  - tipo: relacionado
    id: muestreo-estratificado
etiquetas:
  - reducción de varianza
  - diseño de experimentos
  - fuentes de variación
  - control local
resumen: >
  Agrupar las unidades experimentales en bloques homogéneos y comparar los tratamientos dentro de
  cada bloque. La variación entre bloques deja de afectar la comparación y el experimento gana precisión.
formula: '\operatorname{Var}_{\text{bloques}}(\bar{y}_{B} - \bar{y}_{A}) = \frac{2\sigma_e^2}{b} \le \frac{2(\sigma_b^2 + \sigma_e^2)}{b}'
visualizacion:
  componente: FieldExperiment
  parametros:
    diseno: bloques
    disenos: [bloques, dca]
    comparar: dca
    filas: 5
    columnas: 6
    tratamientos:
      - nombre: Variedad local
        efecto: 0
      - nombre: Variedad mejorada 1
        efecto: 0.2
      - nombre: Variedad mejorada 2
        efecto: 0.35
    gradiente:
      filas: 2.5
      columnas: 0.2
    ruido: 0.2
    base: 3
    variable: Rendimiento de trigo
    unidad: t/ha
    nombreUnidad: Parcela
    nombreBloque: Bloque
    repeticiones: 300
referencias:
  - clave: montgomery-doe
    capitulo: '4'
publicado: true
---

## Intuición

Un campo de trigo baja en pendiente: las parcelas de arriba tienen suelo más seco y las de abajo, más húmedo. Si las tres variedades se sortean entre las 30 parcelas sin más, puede ocurrir que una variedad caiga sobre todo en la parte húmeda y parezca mejor de lo que es. La aleatorización evita que eso pase sistemáticamente, pero no evita que pase en un experimento concreto, y la variación por la pendiente infla el error.

El **bloqueo** aprovecha lo que ya se sabe del terreno. Se divide el campo en franjas horizontales, cada una con suelo parecido, y dentro de cada franja se sortean las tres variedades. Cada variedad aparece en todas las franjas, en lo seco y en lo húmedo por igual, y las comparaciones se hacen dentro de cada franja, donde el suelo es casi el mismo. La diferencia de humedad entre franjas se elimina de la comparación en lugar de sumarse al error. Es la misma idea que estratificar una encuesta: controlar lo que se puede controlar y sortear el resto.

## Definición

:::definicion[Bloqueo]
Un **bloque** es un grupo de unidades experimentales que se espera sean parecidas en la respuesta. **Bloquear** consiste en formar $b$ bloques y aleatorizar los $t$ tratamientos por separado dentro de cada uno, de modo que todos los tratamientos aparezcan en cada bloque. La comparación entre tratamientos se hace dentro de los bloques.
:::

Si la respuesta de una unidad del bloque $i$ con el tratamiento $j$ es $y_{ij} = \mu + \tau_j + \beta_i + \varepsilon_{ij}$, con efectos de bloque $\beta_i$ de varianza $\sigma_b^2$ y error $\varepsilon_{ij}$ de varianza $\sigma_e^2$, la diferencia entre las medias de dos tratamientos en un diseño con una unidad por bloque y tratamiento es
$$
\bar{y}_{\cdot B} - \bar{y}_{\cdot A} = \tau_B - \tau_A + (\bar{\varepsilon}_{\cdot B} - \bar{\varepsilon}_{\cdot A}),
$$
porque cada $\beta_i$ aparece una vez en cada media y se cancela. Su varianza es $2\sigma_e^2/b$, frente a aproximadamente $2(\sigma_b^2 + \sigma_e^2)/b$ si las mismas unidades se asignaran sin bloques.

:::nota[Qué significa cada símbolo]
- $b$: número de bloques; $t$: número de tratamientos.
- $y_{ij}$: respuesta en el bloque $i$ con el tratamiento $j$.
- $\mu$: media general; $\tau_j$: efecto del tratamiento $j$; $\beta_i$: efecto del bloque $i$.
- $\varepsilon_{ij}$: error experimental, con varianza $\sigma_e^2$.
- $\sigma_b^2$: varianza entre bloques.
- $\bar{y}_{\cdot j}$: media del tratamiento $j$ sobre todos los bloques.
:::

## Cómo usar la visualización

Las filas son franjas del campo, de lo seco (arriba) a lo húmedo (abajo); el tono indica la fertilidad. Con el diseño en bloques, cada franja recibe dos parcelas de cada variedad en orden aleatorio, y las líneas gruesas separan los bloques. El histograma acumula la diferencia entre la variedad mejorada 2 y la local en 300 sorteos; la línea negra muestra el diseño completamente aleatorizado.

Experimentos sugeridos:

- Compara los errores estándar de los dos diseños: el de bloques es varias veces menor.
- Cambia el diseño a completamente aleatorizado y observa cómo a veces una variedad se amontona en las franjas húmedas.
- Pon el efecto real en 0 y observa con qué frecuencia el diseño sin bloques da diferencias grandes.

## Ejemplo

Se comparan dos variedades en 4 franjas, una parcela de cada variedad por franja; los rendimientos están en toneladas por hectárea.

| Franja | Local | Mejorada | Diferencia |
| --- | --- | --- | --- |
| 1 (seca) | 1.9 | 2.2 | 0.3 |
| 2 | 2.5 | 2.9 | 0.4 |
| 3 | 3.3 | 3.5 | 0.2 |
| 4 (húmeda) | 4.0 | 4.5 | 0.5 |

1. Diferencia de medias: $\bar{y}_{\cdot B} - \bar{y}_{\cdot A} = 3.275 - 2.925 = 0.35$ t/ha, igual a la media de las diferencias por franja.
2. Las diferencias dentro de cada franja varían poco: desviación estándar $0.13$; error estándar de la media $0.13/\sqrt{4} = 0.065$.
3. Si se ignoraran las franjas, la desviación estándar dentro de cada variedad sería de unos 0.9 t/ha, por el gradiente, y el error estándar de la diferencia, $0.9\sqrt{2/4} \approx 0.64$: diez veces mayor.

:::figura[Un solo sorteo con bloques: en cada franja aparecen dos parcelas de cada variedad, en orden aleatorio.]{componente="FieldExperiment"}
```yaml
diseno: bloques
filas: 5
columnas: 6
tratamientos:
  - nombre: Variedad local
    efecto: 0
  - nombre: Variedad mejorada 1
    efecto: 0.2
  - nombre: Variedad mejorada 2
    efecto: 0.35
gradiente:
  filas: 2.5
  columnas: 0.2
ruido: 0.2
base: 3
variable: Rendimiento de trigo
unidad: t/ha
nombreUnidad: Parcela
nombreBloque: Bloque
repeticiones: 1
```
:::

## Propiedades

- **El efecto de bloque se cancela** en las comparaciones entre tratamientos, sin necesidad de conocerlo.
- **La ganancia depende de cuánto difieren los bloques**: si son iguales entre sí, el bloqueo no ayuda y cuesta algunos grados de libertad del error.
- **Bloquear por lo que se conoce, aleatorizar lo que no**: el bloqueo controla una fuente de variación identificada y la aleatorización dentro de cada bloque protege contra las demás.
- **El sujeto puede ser su propio bloque**: medir a una persona con todos los tratamientos elimina la variación entre personas.

:::figura[Propiedad sin diferencias entre bloques: en un terreno uniforme, el diseño en bloques y el completamente aleatorizado tienen prácticamente el mismo error estándar.]{componente="FieldExperiment"}
```yaml
diseno: bloques
comparar: dca
filas: 5
columnas: 6
tratamientos:
  - nombre: Variedad local
    efecto: 0
  - nombre: Variedad mejorada 1
    efecto: 0.2
  - nombre: Variedad mejorada 2
    efecto: 0.35
gradiente:
  filas: 0
  columnas: 0
ruido: 0.2
base: 3
variable: Rendimiento de trigo
unidad: t/ha
nombreUnidad: Parcela
nombreBloque: Bloque
repeticiones: 300
```
:::

:::figura[Propiedad del sujeto como bloque: doce estudiantes resuelven una prueba con y sin música. Comparar a cada uno consigo mismo elimina la enorme variación entre estudiantes.]{componente="TrialSimulator"}
```yaml
modo: medidas-repetidas
diseno: repetidas
sujetos: 12
condiciones: [Sin música, Con música]
medias: [50, 54]
entreSujetos: 10
dentro: 3
variable: Puntaje en la prueba
unidad: puntos
repeticiones: 300
```
:::

## Errores comunes

- **Bloquear en la dirección equivocada.** Si las franjas son verticales y el gradiente es horizontal, cada bloque contiene todo el gradiente y no se gana nada.
- **Ignorar los bloques en el análisis.** Si se analiza como un diseño completamente aleatorizado, la variación entre bloques regresa al error y la ganancia se pierde.
- **No aleatorizar dentro de los bloques**, por ejemplo poniendo siempre la variedad nueva en la orilla de cada franja.

:::figura[Error de bloquear en la dirección equivocada: el gradiente va de izquierda a derecha y los bloques son filas. Cada bloque contiene todo el gradiente y el error estándar es parecido al de no bloquear, incluso un poco mayor.]{componente="FieldExperiment"}
```yaml
diseno: bloques
comparar: dca
filas: 5
columnas: 6
tratamientos:
  - nombre: Variedad local
    efecto: 0
  - nombre: Variedad mejorada 1
    efecto: 0.2
  - nombre: Variedad mejorada 2
    efecto: 0.35
gradiente:
  filas: 0
  columnas: 2.5
ruido: 0.2
base: 3
variable: Rendimiento de trigo
unidad: t/ha
nombreUnidad: Parcela
nombreBloque: Bloque
repeticiones: 300
```
:::

## Conexiones

El bloqueo completa los tres principios del diseño de experimentos junto con la [[aleatorizacion]] y la [[replicacion]]. Es el equivalente experimental del [[muestreo-estratificado]]: en ambos casos se agrupan unidades parecidas para que la variación entre grupos no afecte la estimación. El diseño de bloques completos aleatorizados es su forma más sencilla, el cuadrado latino bloquea en dos direcciones y los diseños de medidas repetidas usan a cada sujeto como bloque.

## Formulario

:::formula[Modelo con bloques]
$$
y_{ij} = \mu + \tau_j + \beta_i + \varepsilon_{ij}
$$

- $y_{ij}$: respuesta de la unidad del bloque $i$ con el tratamiento $j$.
- $\mu$: media general; $\tau_j$: efecto del tratamiento $j$; $\beta_i$: efecto del bloque $i$.
- $\varepsilon_{ij}$: error experimental.
:::

:::formula[Varianza de una comparación con bloques]
$$
\operatorname{Var}(\bar{y}_{\cdot B} - \bar{y}_{\cdot A}) = \frac{2\sigma_e^2}{b}
$$

- $\bar{y}_{\cdot A}$, $\bar{y}_{\cdot B}$: medias de los tratamientos $A$ y $B$ sobre todos los bloques; el punto indica que se promedia sobre los bloques.
- $\sigma_e^2$: varianza del error dentro de los bloques; $b$: número de bloques.
:::

:::formula[Varianza sin bloques]
$$
\operatorname{Var}(\bar{y}_{B} - \bar{y}_{A}) \approx \frac{2(\sigma_b^2 + \sigma_e^2)}{b}
$$

- $\bar{y}_{A}$, $\bar{y}_{B}$: medias de los tratamientos $A$ y $B$ con asignación completamente aleatoria.
- $\sigma_b^2$: varianza entre bloques, que en este caso se suma al error; $\sigma_e^2$: varianza dentro de los bloques.
- $b$: unidades por tratamiento, las mismas que en el diseño con bloques.
:::

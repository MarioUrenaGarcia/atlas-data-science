---
id: disenos-de-medidas-repetidas
titulo: Diseños de medidas repetidas
titulo_en: Repeated measures designs
alias:
  - diseño intrasujetos
  - medidas repetidas
  - diseño dentro de sujetos
modulo: 5
submodulo: '5.2'
orden: 16
nivel: intermedio
prerrequisitos:
  - bloqueo
relaciones:
  - tipo: contrasta
    id: diseno-completamente-aleatorizado
  - tipo: relacionado
    id: datos-transversales-longitudinales-y-de-panel
etiquetas:
  - intrasujetos
  - variación entre sujetos
  - diseño de experimentos
  - datos longitudinales
resumen: >
  Cada sujeto se mide bajo todas las condiciones o en varios momentos. Comparar a cada sujeto consigo
  mismo elimina la variación entre sujetos y permite detectar efectos con muchas menos personas.
formula: '\bar{d} = \frac{1}{n}\sum_{i=1}^{n}(y_{i2} - y_{i1}), \qquad \operatorname{Var}(\bar{d}) = \frac{2\sigma_e^2}{n}'
visualizacion:
  componente: TrialSimulator
  parametros:
    modo: medidas-repetidas
    diseno: repetidas
    sujetos: 12
    condiciones: [Descanso, Café, Desvelo]
    medias: [320, 305, 360]
    entreSujetos: 40
    dentro: 15
    variable: Tiempo de reacción
    unidad: ms
    repeticiones: 300
referencias:
  - clave: montgomery-doe
    capitulo: '4'
publicado: true
---

## Intuición

Un estudio quiere saber cuánto empeora el tiempo de reacción tras una noche sin dormir. Las personas difieren muchísimo entre sí: unas reaccionan en 250 milisegundos y otras en 400, por edad, práctica o atención. Si se comparara a 12 personas desveladas con otras 12 descansadas, esas diferencias individuales enterrarían un efecto de 40 milisegundos.

En un **diseño de medidas repetidas**, las mismas 12 personas se miden descansadas, después de un café y después de desvelarse. Cada persona es su propio control: lo que importa es cuánto cambia cada una entre condiciones, y ese cambio no depende de si la persona es rápida o lenta de por sí. Es un bloqueo en el que cada sujeto es un bloque. Con el mismo número de mediciones se obtiene una comparación mucho más precisa, a cambio de cuidar el orden en que se aplican las condiciones.

## Definición

:::definicion[Diseño de medidas repetidas]
En un **diseño de medidas repetidas**, cada uno de $n$ sujetos se mide en las $t$ condiciones (o momentos) del estudio. El modelo aditivo es
$$
y_{ij} = \mu + s_i + \tau_j + \varepsilon_{ij},
$$
donde $s_i$, con varianza $\sigma_s^2$, es el nivel propio del sujeto $i$ y $\varepsilon_{ij}$, con varianza $\sigma_e^2$, la variación de una medición a otra del mismo sujeto.
:::

Para comparar dos condiciones se usan las diferencias dentro de cada sujeto, $d_i = y_{i2} - y_{i1} = (\tau_2 - \tau_1) + (\varepsilon_{i2} - \varepsilon_{i1})$, en las que $s_i$ se cancela:
$$
\operatorname{Var}(\bar{d}) = \frac{2\sigma_e^2}{n}, \qquad \text{frente a} \qquad \operatorname{Var}(\bar{y}_2 - \bar{y}_1) = \frac{2(\sigma_s^2 + \sigma_e^2)}{n}
$$
en un diseño con grupos independientes de $n$ sujetos cada uno. La correlación entre dos mediciones del mismo sujeto es $\rho = \sigma_s^2/(\sigma_s^2 + \sigma_e^2)$, y la ganancia de precisión es el factor $1 - \rho$.

:::nota[Qué significa cada símbolo]
- $n$: número de sujetos; $t$: número de condiciones.
- $y_{ij}$: medición del sujeto $i$ en la condición $j$.
- $\mu$: media general; $s_i$: nivel propio del sujeto $i$; $\tau_j$: efecto de la condición $j$.
- $\sigma_s^2$: varianza entre sujetos; $\sigma_e^2$: varianza dentro de cada sujeto.
- $d_i$: diferencia del sujeto $i$ entre dos condiciones; $\bar{d}$: su media.
- $\rho$: correlación entre dos mediciones del mismo sujeto.
:::

## Cómo usar la visualización

Cada línea delgada es una persona medida en las tres condiciones; la línea gruesa une las medias. El encabezado promedia las diferencias de cada persona entre el desvelo y el descanso. El histograma acumula esa diferencia en 300 estudios repetidos; la línea negra muestra el diseño con grupos independientes del mismo tamaño.

Experimentos sugeridos:

- Observa que las líneas están muy separadas entre sí, pero casi todas suben del descanso al desvelo.
- Compara los errores estándar: con medidas repetidas el histograma es varias veces más angosto.
- Lleva la variación entre sujetos a 0: los dos diseños se igualan, porque ya no hay nada que cancelar.

## Ejemplo

Cinco personas se miden descansadas y desveladas (ms):

| Persona | Descanso | Desvelo | Diferencia |
| --- | --- | --- | --- |
| 1 | 280 | 315 | 35 |
| 2 | 350 | 395 | 45 |
| 3 | 310 | 340 | 30 |
| 4 | 400 | 450 | 50 |
| 5 | 260 | 300 | 40 |

1. Diferencia media: $\bar{d} = (35 + 45 + 30 + 50 + 40)/5 = 40$ ms.
2. Desviación estándar de las diferencias: $s_d = 7.9$ ms; error estándar $7.9/\sqrt{5} = 3.5$ ms.
3. Si se trataran como grupos independientes, las desviaciones estándar dentro de cada condición son de unos 56 y 62 ms, y el error estándar de la diferencia sería $\sqrt{56^2/5 + 62^2/5} \approx 37$ ms, diez veces mayor.

:::figura[El ejemplo con dos mediciones por persona en una clínica de rehabilitación: la fuerza de agarre antes y después de un programa de ejercicios. Las líneas suben casi todas aunque las personas sean muy distintas.]{componente="TrialSimulator"}
```yaml
modo: medidas-repetidas
diseno: repetidas
sujetos: 10
condiciones: [Antes, Después]
medias: [28, 31]
entreSujetos: 8
dentro: 2
variable: Fuerza de agarre
unidad: kg
repeticiones: 300
```
:::

## Propiedades

- **Elimina la variación entre sujetos** de las comparaciones; la ganancia es mayor cuanto más correlacionadas están las mediciones de una persona.
- **Requiere menos sujetos** para la misma precisión, lo que importa cuando reclutar es caro.
- **Introduce efectos de orden:** aprendizaje, fatiga o arrastre de una condición a la siguiente. Se controlan contrabalanceando el orden o con un diseño cruzado.
- **Con más de dos condiciones**, el análisis supone que las diferencias entre pares de condiciones tienen la misma varianza (esfericidad); si no, se corrigen los grados de libertad o se usan modelos mixtos.

:::figura[Propiedad sin variación entre sujetos: si todas las personas tuvieran el mismo nivel propio, medirlas repetidamente no daría ventaja sobre grupos independientes.]{componente="TrialSimulator"}
```yaml
modo: medidas-repetidas
diseno: repetidas
sujetos: 12
condiciones: [Descanso, Café, Desvelo]
medias: [320, 305, 360]
entreSujetos: 0
dentro: 15
variable: Tiempo de reacción
unidad: ms
repeticiones: 300
```
:::

## Errores comunes

- **Analizar las medidas repetidas como grupos independientes.** Se desperdicia la ventaja del diseño y, en otros casos, se viola el supuesto de independencia.
- **Aplicar las condiciones siempre en el mismo orden.** Si todos se miden primero descansados y al final desvelados, el cansancio acumulado del estudio se confunde con el desvelo.
- **Ignorar la correlación entre mediciones** al calcular errores estándar con métodos que suponen independencia.

:::figura[Error de no aprovechar el emparejamiento: la vista simula el diseño de grupos independientes con el mismo número de mediciones. Su histograma (barras) es mucho más ancho que el de las diferencias por persona (línea negra), porque la variación entre personas ya no se cancela.]{componente="TrialSimulator"}
```yaml
modo: medidas-repetidas
diseno: independientes
sujetos: 12
condiciones: [Descanso, Café, Desvelo]
medias: [320, 305, 360]
entreSujetos: 40
dentro: 15
variable: Tiempo de reacción
unidad: ms
repeticiones: 300
```
:::

## Conexiones

Las medidas repetidas son un [[bloqueo]] en el que cada sujeto es un bloque, y obligan a distinguir entre [[unidades-experimentales-y-unidades-de-observacion|unidades experimentales y de observación]]: el sujeto es la unidad, sus mediciones no son réplicas independientes. Se contrastan con el [[diseno-completamente-aleatorizado]], que asigna sujetos distintos a cada condición, y producen [[datos-transversales-longitudinales-y-de-panel|datos longitudinales]]. El diseño cruzado es su versión con orden aleatorizado y periodos de lavado.

## Formulario

:::formula[Modelo de medidas repetidas]
$$
y_{ij} = \mu + s_i + \tau_j + \varepsilon_{ij}
$$

- $y_{ij}$: medición del sujeto $i$ en la condición $j$; $\mu$: media general.
- $s_i$: nivel propio del sujeto, con varianza $\sigma_s^2$.
- $\tau_j$: efecto de la condición; $\varepsilon_{ij}$: variación dentro del sujeto, con varianza $\sigma_e^2$.
:::

:::formula[Comparación por diferencias]
$$
\bar{d} = \frac{1}{n}\sum_{i=1}^{n}(y_{i2} - y_{i1}), \qquad \operatorname{Var}(\bar{d}) = \frac{2\sigma_e^2}{n}
$$

- $\bar{d}$: media de las diferencias por sujeto; $n$: número de sujetos.
- $y_{i1}$, $y_{i2}$: mediciones del sujeto $i$ en las dos condiciones.
- $\sigma_e^2$: varianza dentro del sujeto; el nivel propio $s_i$ se cancela en cada diferencia.
:::

:::formula[Comparación con grupos independientes]
$$
\operatorname{Var}(\bar{y}_2 - \bar{y}_1) = \frac{2(\sigma_s^2 + \sigma_e^2)}{n}
$$

- $\bar{y}_1$, $\bar{y}_2$: medias de dos grupos de $n$ sujetos distintos, uno por condición.
- $\sigma_s^2$: varianza entre sujetos; $\sigma_e^2$: varianza dentro del sujeto.
:::

:::formula[Correlación intrasujeto]
$$
\rho = \frac{\sigma_s^2}{\sigma_s^2 + \sigma_e^2}
$$

- $\rho$: correlación entre dos mediciones del mismo sujeto.
- $\sigma_s^2$: varianza entre sujetos; $\sigma_e^2$: varianza dentro del sujeto.
- La varianza de la comparación con medidas repetidas es $1 - \rho$ veces la de grupos independientes.
:::

---
id: diseno-cruzado
titulo: Diseño cruzado
titulo_en: Crossover design
alias:
  - diseño AB/BA
  - ensayo cruzado
  - crossover
modulo: 5
submodulo: '5.2'
orden: 17
nivel: intermedio
prerrequisitos:
  - disenos-de-medidas-repetidas
relaciones:
  - tipo: relacionado
    id: cuadrado-latino
etiquetas:
  - ensayos clínicos
  - efecto de periodo
  - arrastre
  - intrasujetos
resumen: >
  Cada participante recibe todos los tratamientos en periodos sucesivos, en un orden sorteado. El
  efecto se estima dentro de cada persona y el efecto del periodo se cancela al combinar las secuencias.
formula: '\hat{\tau} = \frac{\bar{d}_{AB} - \bar{d}_{BA}}{2}'
visualizacion:
  componente: TrialSimulator
  parametros:
    modo: cruzado
    porSecuencia: 10
    efecto: -6
    efectoPeriodo: 2
    arrastre: 0
    entreSujetos: 8
    dentro: 2
    base: 140
    tratamientos: [Placebo, Fármaco]
    variable: Presión sistólica
    unidad: mmHg
    repeticiones: 300
referencias:
  - clave: montgomery-doe
    capitulo: '4'
publicado: true
---

## Intuición

Para probar un fármaco contra la hipertensión, un ensayo cruzado da a cada paciente el fármaco durante un mes y un placebo durante otro, con un periodo de "lavado" entre ambos para que el primero deje de actuar. A la mitad de los pacientes, elegida al azar, se le da primero el placebo y luego el fármaco (secuencia AB); a la otra mitad, al revés (secuencia BA).

Como en las medidas repetidas, cada paciente se compara consigo mismo y la gran variación entre pacientes desaparece de la comparación. Pero el orden importa: en el segundo mes la presión puede bajar un poco por cualquier causa (la estación, la costumbre de medirse). Si todos recibieran el fármaco en el segundo mes, esa baja se le atribuiría al fármaco. Con las dos secuencias, el efecto del periodo aparece a favor del fármaco en una y en contra en la otra, y se cancela al promediarlas. Lo que el diseño no cancela es el **arrastre**: que el fármaco del primer mes siga actuando en el segundo.

## Definición

:::definicion[Diseño cruzado de dos periodos y dos tratamientos]
Los participantes se asignan al azar a la secuencia $AB$ (tratamiento $A$ en el periodo 1 y $B$ en el periodo 2) o a la secuencia $BA$. Con efecto del tratamiento $\tau$ (de $B$ frente a $A$), efecto del periodo $\pi$ y nivel propio $s_i$ de cada participante, las respuestas son
$$
AB:\ y_{i1} = \mu + s_i + \varepsilon_{i1},\ \ y_{i2} = \mu + s_i + \pi + \tau + \varepsilon_{i2}; \qquad BA:\ y_{i1} = \mu + s_i + \tau + \varepsilon_{i1},\ \ y_{i2} = \mu + s_i + \pi + \lambda + \varepsilon_{i2},
$$
donde $\lambda$ es el arrastre del tratamiento $B$ al segundo periodo.
:::

Las diferencias dentro de cada participante, $d_i = y_{i2} - y_{i1}$, valen en promedio $\pi + \tau$ en la secuencia $AB$ y $\pi - \tau + \lambda$ en la $BA$. El estimador
$$
\hat{\tau} = \frac{\bar{d}_{AB} - \bar{d}_{BA}}{2}
$$
tiene valor esperado $\tau - \lambda/2$: es insesgado si no hay arrastre y no depende del efecto del periodo ni de los niveles $s_i$.

:::nota[Qué significa cada símbolo]
- $A$, $B$: los dos tratamientos (por ejemplo placebo y fármaco).
- $y_{i1}$, $y_{i2}$: respuesta del participante $i$ en los periodos 1 y 2.
- $\mu$: media general; $s_i$: nivel propio del participante.
- $\tau$: efecto de $B$ frente a $A$; $\pi$: efecto del segundo periodo.
- $\lambda$: arrastre del tratamiento $B$ al periodo siguiente.
- $d_i$: diferencia entre periodos de un participante; $\bar{d}_{AB}$, $\bar{d}_{BA}$: medias por secuencia.
:::

## Cómo usar la visualización

El panel izquierdo muestra la secuencia AB y el derecho la BA; cada línea une la presión de un paciente en los dos periodos, y la línea gruesa, las medias. El encabezado combina las diferencias medias de ambas secuencias. El histograma acumula la estimación en 300 ensayos alrededor del efecto real de $-6$ mmHg.

Experimentos sugeridos:

- Observa que en la secuencia AB la presión baja del periodo 1 al 2 y en la BA sube: el fármaco está en distinto periodo en cada una.
- Comprueba que, con arrastre 0, el histograma se centra en $-6$ aunque exista un efecto de periodo de 2 mmHg.
- Lleva el arrastre a $-4$ (el fármaco sigue bajando la presión en el segundo periodo de la secuencia BA): el histograma se desplaza 2 mmHg, la mitad del arrastre.

## Ejemplo

Seis pacientes, tres por secuencia (presión en mmHg):

| Secuencia | Periodo 1 | Periodo 2 | Diferencia |
| --- | --- | --- | --- |
| AB | 150 | 146 | $-4$ |
| AB | 138 | 133 | $-5$ |
| AB | 145 | 139 | $-6$ |
| BA | 141 | 149 | 8 |
| BA | 133 | 140 | 7 |
| BA | 147 | 156 | 9 |

1. $\bar{d}_{AB} = -5$ y $\bar{d}_{BA} = 8$.
2. Efecto del fármaco: $\hat{\tau} = (-5 - 8)/2 = -6.5$ mmHg.
3. Efecto del periodo: $\hat{\pi} = (\bar{d}_{AB} + \bar{d}_{BA})/2 = 1.5$ mmHg, que el diseño separa del efecto del fármaco.
4. Si se hubiera dado el fármaco a todos en el segundo periodo, se estimaría $-5$: el periodo y el fármaco quedarían mezclados.

:::figura[Ensayo cruzado de dos analgésicos en pacientes con dolor crónico: cada paciente prueba ambos, en orden sorteado, y la comparación se hace dentro de cada paciente.]{componente="TrialSimulator"}
```yaml
modo: cruzado
porSecuencia: 8
efecto: -1.5
efectoPeriodo: -0.5
arrastre: 0
entreSujetos: 2
dentro: 0.6
base: 6
tratamientos: [Analgésico habitual, Analgésico nuevo]
variable: Intensidad del dolor
unidad: puntos
repeticiones: 300
```
:::

## Propiedades

- **Cancela la variación entre participantes** y el efecto del periodo.
- **Necesita la mitad de participantes**, o menos, que un ensayo con grupos paralelos de la misma precisión, cuando la variación entre participantes es grande.
- **El arrastre sesga la estimación** en $-\lambda/2$; se previene con periodos de lavado suficientemente largos.
- **Solo sirve para condiciones estables y tratamientos de efecto reversible**: no para enfermedades que se curan ni para tratamientos con efecto permanente.

:::figura[Propiedad de la cancelación del periodo: aunque en el segundo mes la presión baje 8 mmHg por la temporada, la estimación sigue centrada en el efecto real del fármaco.]{componente="TrialSimulator"}
```yaml
modo: cruzado
porSecuencia: 10
efecto: -6
efectoPeriodo: -8
arrastre: 0
entreSujetos: 8
dentro: 2
base: 140
tratamientos: [Placebo, Fármaco]
variable: Presión sistólica
unidad: mmHg
repeticiones: 300
```
:::

## Errores comunes

- **Omitir el periodo de lavado.** El efecto del primer tratamiento contamina el segundo periodo y sesga la comparación.
- **Analizarlo como si fueran grupos independientes**, desperdiciando la comparación dentro de cada persona.
- **Usarlo cuando la enfermedad cambia con el tiempo**: si los pacientes mejoran solos, el segundo periodo no es comparable con el primero de forma simple.

:::figura[Error de omitir el lavado: el fármaco sigue actuando en el segundo periodo de la secuencia BA (arrastre de 4 mmHg), y la estimación queda desplazada hacia cero en 2 mmHg.]{componente="TrialSimulator"}
```yaml
modo: cruzado
porSecuencia: 10
efecto: -6
efectoPeriodo: 2
arrastre: -4
entreSujetos: 8
dentro: 2
base: 140
tratamientos: [Placebo, Fármaco]
variable: Presión sistólica
unidad: mmHg
repeticiones: 300
```
:::

## Conexiones

El diseño cruzado es un diseño de [[disenos-de-medidas-repetidas|medidas repetidas]] con el orden de los tratamientos determinado por [[aleatorizacion]]. Con más tratamientos y periodos, las secuencias se organizan como un [[cuadrado-latino]], con participantes en las filas y periodos en las columnas. En ensayos clínicos se combina con el uso de placebo y el doble ciego.

## Formulario

:::formula[Estimador del efecto en el diseño cruzado]
$$
\hat{\tau} = \frac{\bar{d}_{AB} - \bar{d}_{BA}}{2}
$$

- $\hat{\tau}$: efecto estimado de $A$ frente a $B$.
- $\bar{d}_{AB}$, $\bar{d}_{BA}$: medias, en cada secuencia, de la diferencia entre la respuesta del primer periodo y la del segundo.
:::

:::formula[Estimador del efecto del periodo]
$$
\hat{\pi} = \frac{\bar{d}_{AB} + \bar{d}_{BA}}{2}
$$

- $\hat{\pi}$: estimación de $\pi$, el cambio de la respuesta en el segundo periodo común a ambas secuencias.
- $\bar{d}_{AB}$, $\bar{d}_{BA}$: medias de las diferencias entre periodos en cada secuencia.
:::

:::formula[Sesgo por arrastre]
$$
\mathbb{E}[\hat{\tau}] = \tau - \frac{\lambda}{2}
$$

- $\mathbb{E}[\hat{\tau}]$: valor esperado del estimador; $\tau$: efecto real del tratamiento.
- $\lambda$: arrastre del tratamiento $B$ al segundo periodo de la secuencia $BA$.
:::

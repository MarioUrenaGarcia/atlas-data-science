---
id: placebo-cegamiento-y-doble-ciego
titulo: Placebo, cegamiento y doble ciego
titulo_en: Placebo, blinding and double blinding
alias:
  - efecto placebo
  - estudio ciego
  - doble ciego
  - enmascaramiento
modulo: 5
submodulo: '5.2'
orden: 21
nivel: intermedio
prerrequisitos:
  - aleatorizacion
relaciones:
  - tipo: relacionado
    id: diseno-cruzado
etiquetas:
  - ensayos clínicos
  - sesgo
  - expectativas
  - medición
resumen: >
  El placebo da al grupo de control algo indistinguible del tratamiento; el cegamiento oculta quién recibe
  qué al paciente y, en el doble ciego, también a quien mide. Así se eliminan los sesgos que vienen de
  las expectativas.
formula: '\bar{y}_{T} - \bar{y}_{C} = \tau + (p_T - p_C) + \underbrace{(e_T - e_C) + (a_T - a_C)}_{\text{sesgos de expectativa}} + \text{error}'
visualizacion:
  componente: TrialSimulator
  parametros:
    modo: cegamiento
    cegamiento: abierto
    control: ninguno
    porBrazo: 60
    efecto: 1
    placebo: 2
    expectativa: 1.5
    evaluador: 1
    ruido: 2
    variable: Reducción del dolor
    unidad: puntos
    repeticiones: 300
referencias:
  - clave: montgomery-doe
    capitulo: '1'
  - clave: hernan-robins
publicado: true
---

## Intuición

En un ensayo de un analgésico, los pacientes que reciben una pastilla reportan menos dolor aunque la pastilla no contenga nada activo: tomar algo, ser atendido y esperar alivio cambian la percepción. Si el grupo de control no recibe nada, esa mejoría se le atribuye al analgésico. Además, un paciente que sabe que recibió el medicamento nuevo tiende a reportar más alivio, y un médico que sabe quién lo recibió tiende, sin querer, a calificar mejor a esos pacientes.

Tres herramientas cierran esas puertas. El **placebo** da al control una pastilla idéntica sin principio activo, de modo que ambos grupos reciben "algo". El **cegamiento** oculta al paciente qué recibió, para que sus expectativas sean iguales en ambos grupos. El **doble ciego** lo oculta también a quien mide y registra los resultados. Con las tres, la única diferencia sistemática que queda entre los grupos es el principio activo.

## Definición

:::definicion[Placebo y cegamiento]
Un **placebo** es una intervención sin el componente activo, indistinguible del tratamiento para quien la recibe. Un estudio es **simple ciego** si los participantes no saben qué tratamiento reciben, y **doble ciego** si tampoco lo saben las personas que administran los tratamientos y evalúan la respuesta.
:::

Si la respuesta observada combina el efecto del tratamiento $\tau$, la respuesta a recibir cualquier intervención $p$, un sesgo de expectativa del paciente $e$ y un sesgo del evaluador $a$, la diferencia entre grupos es
$$
\bar{y}_{T} - \bar{y}_{C} = \tau + (p_T - p_C) + (e_T - e_C) + (a_T - a_C) + \text{error}.
$$
El placebo hace $p_T = p_C$; el cegamiento del paciente, $e_T = e_C$; el del evaluador, $a_T = a_C$. Solo con las tres condiciones la diferencia estima $\tau$ sin sesgo.

:::nota[Qué significa cada símbolo]
- $\bar{y}_{T}$, $\bar{y}_{C}$: respuesta media en el grupo tratado y en el control.
- $\tau$: efecto específico del tratamiento.
- $p_T$, $p_C$: respuesta por recibir alguna intervención en cada grupo.
- $e_T$, $e_C$: sesgo de expectativa de los pacientes de cada grupo.
- $a_T$, $a_C$: sesgo de los evaluadores al medir a cada grupo.
- $\text{error}$: diferencia entre grupos debida a la variación individual de los pacientes.
:::

## Cómo usar la visualización

Cada barra apilada descompone la mejoría promedio de un grupo: efecto real (azul), respuesta placebo (verde), expectativa del paciente (amarillo) y sesgo del evaluador (naranja); los puntos grises son los pacientes. El encabezado separa la diferencia observada en efecto y sesgo, y el histograma acumula la diferencia en 300 ensayos.

Experimentos sugeridos:

- Con un ensayo abierto sin placebo, observa que la diferencia observada es más de cinco veces el efecto real.
- Cambia el control a placebo: desaparece la barra verde de diferencia, pero la expectativa y el evaluador siguen sesgando.
- Elige doble ciego con placebo: el histograma se centra en el efecto real de 1 punto.

## Ejemplo

Con los valores de la visualización (efecto 1, respuesta placebo 2, expectativa 1.5 y sesgo del evaluador 1 punto):

1. Abierto, sin placebo: diferencia esperada $1 + 2 + 1.5 + 1 = 5.5$ puntos.
2. Abierto, con placebo: $1 + 0 + 1.5 + 1 = 3.5$ puntos.
3. Simple ciego, con placebo: $1 + 0 + 0 + 1 = 2$ puntos.
4. Doble ciego, con placebo: $1$ punto, el efecto real.
5. El efecto que se reportaría sin ninguna precaución es más de cinco veces el verdadero.

:::figura[El diseño completo del ejemplo: doble ciego con placebo. Las barras de ambos grupos comparten la respuesta placebo, la expectativa del paciente y el sesgo del evaluador, y solo difieren en el efecto real.]{componente="TrialSimulator"}
```yaml
modo: cegamiento
cegamiento: doble
control: placebo
porBrazo: 60
efecto: 1
placebo: 2
expectativa: 1.5
evaluador: 1
ruido: 2
variable: Reducción del dolor
unidad: puntos
repeticiones: 300
```
:::

## Propiedades

- **El placebo no elimina la respuesta placebo:** la iguala entre grupos para que se cancele en la diferencia.
- **El cegamiento protege la medición**, sobre todo cuando la respuesta es subjetiva (dolor, ánimo, calidad de vida).
- **Con resultados objetivos** (mortalidad, análisis de laboratorio automatizados) el sesgo del evaluador es menor, pero el cegamiento sigue evitando diferencias en la atención.
- **No siempre es posible:** una cirugía o un programa de ejercicio no se pueden ocultar; se ciega al menos a quien evalúa.

:::figura[Propiedad del simple ciego: con placebo y pacientes cegados, pero evaluadores que saben quién recibió el tratamiento, queda el sesgo del evaluador.]{componente="TrialSimulator"}
```yaml
modo: cegamiento
cegamiento: simple
control: placebo
porBrazo: 60
efecto: 1
placebo: 2
expectativa: 1.5
evaluador: 1
ruido: 2
variable: Reducción del dolor
unidad: puntos
repeticiones: 300
```
:::

## Errores comunes

- **Pensar que un control sin tratamiento basta**: mide el efecto de recibir algo, no el del principio activo.
- **Romper el cegamiento sin darse cuenta**: un placebo de distinto sabor o efectos secundarios evidentes del fármaco revelan el grupo.
- **Creer que el doble ciego elimina la variación**: elimina sesgos, no el azar; la dispersión del histograma sigue dependiendo del número de pacientes.

:::figura[Error de usar un control sin tratamiento: aunque pacientes y evaluadores no supieran el grupo, el control no recibe nada y la diferencia incluye la respuesta a recibir una intervención. El histograma queda lejos del efecto real.]{componente="TrialSimulator"}
```yaml
modo: cegamiento
cegamiento: doble
control: ninguno
porBrazo: 60
efecto: 1
placebo: 2.5
expectativa: 1
evaluador: 1
ruido: 2
variable: Reducción del dolor
unidad: puntos
repeticiones: 300
```
:::

## Conexiones

El placebo define un [[tratamiento-y-grupo-de-control|grupo de control]] que solo difiere en el componente activo, y la [[aleatorizacion]] decide quién recibe cada uno. Los ensayos clínicos combinan estas herramientas con el [[diseno-cruzado]] cuando la enfermedad es estable. El análisis de los sesgos de medición se relaciona con el [[sesgo-de-seleccion]] y otros errores sistemáticos que ningún tamaño de muestra corrige.

## Formulario

:::formula[Descomposición de la diferencia entre grupos]
$$
\bar{y}_{T} - \bar{y}_{C} = \tau + (p_T - p_C) + (e_T - e_C) + (a_T - a_C) + \text{error}
$$

- $\bar{y}_{T}$, $\bar{y}_{C}$: respuesta media en el grupo tratado y en el control.
- $\tau$: efecto específico del tratamiento.
- $p_T$, $p_C$: respuesta por recibir alguna intervención en cada grupo.
- $e_T$, $e_C$: sesgo de expectativa de los pacientes de cada grupo.
- $a_T$, $a_C$: sesgo de los evaluadores al medir a cada grupo.
- $\text{error}$: diferencia debida a la variación individual.
:::

:::formula[Condiciones del doble ciego con placebo]
$$
p_T = p_C, \qquad e_T = e_C, \qquad a_T = a_C \;\Rightarrow\; \mathbb{E}[\bar{y}_{T} - \bar{y}_{C}] = \tau
$$

- $p_T = p_C$: lo garantiza el placebo; $e_T = e_C$: el cegamiento del paciente; $a_T = a_C$: el cegamiento del evaluador.
- $\bar{y}_{T}$, $\bar{y}_{C}$: respuesta media del grupo tratado y del control; $\mathbb{E}[\cdot]$: esperanza.
- Con las tres igualdades, la diferencia esperada es el efecto $\tau$.
:::

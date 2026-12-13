---
id: estudios-observacionales-vs-experimentales
titulo: Estudios observacionales vs experimentales
titulo_en: Observational versus experimental studies
alias:
  - estudio observacional
  - estudio experimental
  - experimento controlado
modulo: 5
submodulo: '5.2'
orden: 1
nivel: intermedio
prerrequisitos:
  - correlacion-no-implica-causalidad
  - muestreo-aleatorio-simple
relaciones:
  - tipo: relacionado
    id: paradoja-de-simpson
  - tipo: relacionado
    id: sesgo-de-seleccion
etiquetas:
  - causalidad
  - confusión
  - asignación del tratamiento
  - diseño de estudios
resumen: >
  En un experimento el investigador decide quién recibe el tratamiento; en un estudio observacional solo
  registra lo que cada quien eligió. Solo la asignación controlada separa el efecto de las diferencias previas.
formula: '\bar{y}_{T} - \bar{y}_{C} = \tau + \underbrace{\delta\,(\bar{z}_{T} - \bar{z}_{C})}_{\text{confusión}} + (\bar{\varepsilon}_{T} - \bar{\varepsilon}_{C})'
visualizacion:
  componente: TrialSimulator
  parametros:
    modo: observacional
    diseno: observacional
    n: 300
    efecto: 2
    confusor:
      nombre: Edad
      efectoRespuesta: -4
      efectoTratamiento: -1.5
    ruido: 2
    base: 20
    tratamiento: Hacen ejercicio
    control: No hacen ejercicio
    variable: Capacidad pulmonar
    repeticiones: 300
referencias:
  - clave: montgomery-doe
    capitulo: '1'
  - clave: hernan-robins
publicado: true
---

## Intuición

Para saber si hacer ejercicio mejora la capacidad pulmonar, una opción es medir a 300 personas, preguntarles si hacen ejercicio y comparar los grupos. Otra es sortear quiénes harán un programa de ejercicio durante seis meses y quiénes no, y comparar al final. La primera es un **estudio observacional**: cada quien eligió su grupo. La segunda es un **estudio experimental**: el investigador asignó el grupo.

La diferencia importa porque quienes eligen hacer ejercicio no son como quienes no lo hacen. Suelen ser más jóvenes, y la juventud por sí sola da mejor capacidad pulmonar. En el estudio observacional, la diferencia entre grupos mezcla el efecto del ejercicio con el efecto de la edad, y no hay manera de separarlos solo mirando los promedios. En el experimento, el sorteo reparte la edad, y cualquier otra característica, de forma pareja entre los grupos; la diferencia que queda se debe al ejercicio o al azar, y el azar se puede medir.

## Definición

:::definicion[Estudio experimental y estudio observacional]
En un **estudio experimental** el investigador asigna las unidades a los tratamientos, idealmente mediante un mecanismo aleatorio, y luego mide la respuesta. En un **estudio observacional** las unidades llegan a cada grupo por sus propias características o decisiones, y el investigador solo registra el tratamiento y la respuesta.
:::

Si la respuesta depende del tratamiento $T$ y de una variable $Z$ que también influye en quién recibe el tratamiento (un **confusor**), con $y = \beta_0 + \tau\,T + \delta\,Z + \varepsilon$, la diferencia de medias entre grupos es
$$
\bar{y}_{T} - \bar{y}_{C} = \tau + \delta\,(\bar{z}_{T} - \bar{z}_{C}) + (\bar{\varepsilon}_{T} - \bar{\varepsilon}_{C}).
$$
En un experimento aleatorizado, $\mathbb{E}[\bar{z}_{T} - \bar{z}_{C}] = 0$ para cualquier $Z$, observada o no, y la diferencia de medias estima $\tau$ sin sesgo. En un estudio observacional, $\bar{z}_{T} - \bar{z}_{C}$ puede ser sistemáticamente distinto de cero.

:::nota[Qué significa cada símbolo]
- $T$: indicadora de tratamiento (1 si la unidad lo recibe, 0 si no).
- $y$: respuesta; $\bar{y}_{T}$, $\bar{y}_{C}$: medias de tratados y controles.
- $\tau$: efecto causal del tratamiento.
- $Z$: confusor; $\bar{z}_{T}$, $\bar{z}_{C}$: su media en cada grupo.
- $\delta$: efecto del confusor sobre la respuesta.
- $\varepsilon$: variación individual no explicada; $\beta_0$: nivel base.
:::

## Cómo usar la visualización

Cada punto es una persona: el eje horizontal es su edad estandarizada y el vertical su capacidad pulmonar; el color indica si hace ejercicio. Las líneas punteadas son las medias de cada grupo. El histograma acumula la diferencia de medias de 300 estudios repetidos; la línea negra muestra los mismos estudios con asignación por sorteo.

Experimentos sugeridos:

- Observa que en el estudio observacional quienes hacen ejercicio se concentran a la izquierda (más jóvenes) y que el histograma queda lejos del efecto real de 2.
- Cambia la asignación a "Por sorteo": los colores se mezclan en todas las edades y el histograma se centra en 2.
- Lleva la influencia de la edad en quién recibe el tratamiento a 0 y el sesgo desaparece aun sin sorteo.

## Ejemplo

Supongamos que la capacidad pulmonar baja 4 unidades por cada desviación estándar de edad ($\delta = -4$) y que el ejercicio la aumenta 2 unidades ($\tau = 2$).

1. En el estudio observacional, quienes hacen ejercicio tienen una edad estandarizada media de $-0.5$ y quienes no, de $+0.5$.
2. Diferencia esperada: $2 + (-4)(-0.5 - 0.5) = 2 + 4 = 6$ unidades.
3. El estudio atribuye al ejercicio 6 unidades cuando su efecto real es 2: el triple.
4. En un experimento, las medias de edad de ambos grupos difieren solo por azar, con valor esperado 0, y la diferencia esperada es 2.

:::figura[El mismo efecto real de 2 unidades medido con asignación por sorteo: las edades de ambos grupos se mezclan y las estimaciones se centran en 2.]{componente="TrialSimulator"}
```yaml
modo: observacional
diseno: experimental
n: 300
efecto: 2
confusor:
  nombre: Edad
  efectoRespuesta: -4
  efectoTratamiento: -1.5
ruido: 2
base: 20
tratamiento: Hacen ejercicio
control: No hacen ejercicio
variable: Capacidad pulmonar
repeticiones: 300
```
:::

## Propiedades

- **La aleatorización equilibra confusores no medidos**, no solo los que se registraron.
- **Un estudio observacional puede sobrestimar o subestimar** el efecto, e incluso invertir su signo, según la dirección de la confusión.
- **Si el confusor no influye en quién recibe el tratamiento**, o no influye en la respuesta, no hay sesgo de confusión.
- **Los estudios observacionales siguen siendo necesarios** cuando no es ético o posible asignar el tratamiento, como al estudiar el tabaquismo; su análisis requiere supuestos y métodos de inferencia causal.

:::figura[Propiedad del signo invertido: un medicamento que reduce la presión en 3 unidades lo reciben sobre todo los pacientes con más riesgo, que de por sí tienen la presión más alta. Sin sorteo, el medicamento parece subirla.]{componente="TrialSimulator"}
```yaml
modo: observacional
diseno: observacional
n: 400
efecto: -3
confusor:
  nombre: Riesgo cardiovascular
  efectoRespuesta: 6
  efectoTratamiento: 2
ruido: 4
base: 130
tratamiento: Toman el medicamento
control: No lo toman
variable: Presión sistólica
repeticiones: 300
```
:::

## Errores comunes

- **Creer que una muestra grande corrige la confusión.** Con miles de personas, el estudio observacional estima con gran precisión una diferencia que no es el efecto.
- **Pensar que ajustar por las variables medidas basta.** Ajustar por la edad no ayuda si la confusión viene de una variable que no se midió, como la motivación.
- **Llamar experimento a un estudio con un grupo de comparación elegido a conveniencia.** Lo que define al experimento es que el investigador controla la asignación.

:::figura[Error de esperar que más datos corrijan la confusión: con 2000 personas el histograma es angosto, pero sigue centrado lejos del efecto real.]{componente="TrialSimulator"}
```yaml
modo: observacional
diseno: observacional
n: 2000
efecto: 2
confusor:
  nombre: Edad
  efectoRespuesta: -4
  efectoTratamiento: -1.5
ruido: 2
base: 20
tratamiento: Hacen ejercicio
control: No hacen ejercicio
variable: Capacidad pulmonar
repeticiones: 200
```
:::

## Conexiones

La distinción entre observar y experimentar es la razón práctica de que la [[correlacion-no-implica-causalidad|correlación no implique causalidad]]: un confusor produce asociación sin efecto. La confusión también está detrás de la [[paradoja-de-simpson]], y el mecanismo por el que cada unidad llega a un grupo es un caso del [[sesgo-de-seleccion]]. En el diseño de experimentos, la aleatorización, la replicación y el bloqueo son las herramientas para obtener comparaciones válidas; en estudios observacionales, la inferencia causal desarrolla métodos para aproximarse a ellas.

## Formulario

:::formula[Descomposición de la diferencia de medias]
$$
\bar{y}_{T} - \bar{y}_{C} = \tau + \delta\,(\bar{z}_{T} - \bar{z}_{C}) + (\bar{\varepsilon}_{T} - \bar{\varepsilon}_{C})
$$

- $\bar{y}_{T}$, $\bar{y}_{C}$: respuesta media de tratados y no tratados.
- $\tau$: efecto del tratamiento.
- $\delta$: efecto del confusor $Z$; $\bar{z}_{T}$, $\bar{z}_{C}$: su media por grupo.
- $\bar{\varepsilon}_{T}$, $\bar{\varepsilon}_{C}$: medias de la variación individual.
:::

:::formula[Modelo de la respuesta]
$$
y = \beta_0 + \tau\,T + \delta\,Z + \varepsilon
$$

- $y$: respuesta; $\beta_0$: nivel base.
- $T$: indicadora de tratamiento; $\tau$: efecto del tratamiento.
- $Z$: confusor; $\delta$: su efecto en la respuesta.
- $\varepsilon$: variación no explicada.
:::

:::formula[Equilibrio bajo aleatorización]
$$
\mathbb{E}[\bar{z}_{T} - \bar{z}_{C}] = 0
$$

- $\mathbb{E}[\cdot]$: esperanza sobre los sorteos posibles.
- $\bar{z}_{T}$, $\bar{z}_{C}$: media de una variable $Z$ en el grupo tratado ($T$) y en el control ($C$).
- Se cumple para cualquier variable $Z$, medida o no, cuando la asignación es por sorteo.
:::

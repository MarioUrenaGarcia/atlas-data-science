---
id: efectos-de-novedad-y-de-primacia
titulo: Efectos de novedad y de primacía
titulo_en: Novelty and primacy effects
alias:
  - efecto novedad
  - efecto de primacía
  - aversión al cambio
  - efectos transitorios
modulo: 5
submodulo: '5.3'
orden: 11
nivel: intermedio
prerrequisitos:
  - duracion-de-un-experimento
relaciones:
  - tipo: relacionado
    id: grafico-de-lineas
etiquetas:
  - efectos transitorios
  - comportamiento de usuarios
  - duración
  - largo plazo
resumen: >
  Cambios en la reacción de los usuarios con el tiempo: la novedad infla el efecto al principio y la
  primacía lo reduce mientras se acostumbran. El efecto de los primeros días no es el de largo plazo.
formula: '\tau(t) = \tau_\infty + (\tau_0 - \tau_\infty)\,e^{-t/\lambda}'
visualizacion:
  componente: ABTestSimulator
  parametros:
    modo: novedad
    tipo: novedad
    efectoFinal: 0.5
    efectoInicial: 3
    vidaMedia: 4
    dias: 28
    ruido: 0.6
    metrica: Clics por usuario
referencias:
  - clave: kohavi
publicado: true
---

## Intuición

Una red social cambia el botón de "me gusta" por uno animado y brillante. Los primeros días, los usuarios lo pulsan mucho más, por curiosidad; dos semanas después, el botón ya no sorprende y el aumento de clics es pequeño. Si la prueba A/B se hubiera detenido en la primera semana, se habría reportado un efecto varias veces mayor que el real. Ese es el **efecto de novedad**.

El fenómeno opuesto también ocurre. Un rediseño del menú puede empeorar las métricas al principio, porque los usuarios acostumbrados no encuentran las opciones donde solían estar; con el tiempo aprenden el nuevo lugar y el efecto mejora. Es el **efecto de primacía**. En ambos casos, el efecto medido cambia con el tiempo, y lo que interesa para decidir es el efecto estable, el que quedará cuando los usuarios se acostumbren.

## Definición

:::definicion[Efectos transitorios del tratamiento]
Un efecto del tratamiento que depende del tiempo de exposición $t$ puede describirse como
$$
\tau(t) = \tau_\infty + (\tau_0 - \tau_\infty)\,e^{-t/\lambda},
$$
donde $\tau_0$ es el efecto inicial, $\tau_\infty$ el efecto estable y $\lambda$ la escala de tiempo de la adaptación. Hay **efecto de novedad** si $\tau_0 > \tau_\infty$ y **efecto de primacía** si $\tau_0 < \tau_\infty$.
:::

La estimación acumulada desde el inicio hasta el día $T$ promedia el efecto de todos los días,
$$
\bar{\tau}(T) = \frac{1}{T}\sum_{t=0}^{T-1}\tau(t) = \tau_\infty + \frac{\tau_0 - \tau_\infty}{T}\sum_{t=0}^{T-1}e^{-t/\lambda},
$$
y converge a $\tau_\infty$ solo cuando $T$ es grande frente a $\lambda$. Mirar el efecto por día, o por cohortes según el día en que cada usuario empezó, revela la tendencia.

:::nota[Qué significa cada símbolo]
- $t$: días desde el inicio de la exposición.
- $\tau(t)$: efecto del tratamiento en el día $t$.
- $\tau_0$: efecto el primer día; $\tau_\infty$: efecto estable de largo plazo.
- $\lambda$: escala de tiempo de la adaptación; en $\lambda$ días la parte transitoria baja a un 37 %.
- $\bar{\tau}(T)$: estimación acumulada con los primeros $T$ días.
:::

## Cómo usar la visualización

Una línea muestra el efecto real de cada día y otra, más delgada, el efecto medido con ruido. La línea gruesa es la estimación acumulada desde el inicio, la que reportaría un tablero de resultados, y la línea punteada marca el efecto de largo plazo. Al reproducir avanzan los 28 días y el encabezado evalúa la fórmula del efecto en el día actual.

Experimentos sugeridos:

- Observa que en la primera semana la estimación acumulada está muy por encima del efecto de largo plazo.
- Aumenta $\lambda$ a 15 días: la parte transitoria tarda 15 días en bajar a 37 % de su valor inicial, y a los 28 días la estimación acumulada sigue lejos del efecto estable.
- Reduce $\lambda$ a 1 día: la novedad desaparece casi de inmediato y la estimación acumulada queda mucho más cerca del efecto estable.

## Ejemplo

Con $\tau_0 = 3$, $\tau_\infty = 0.5$ y $\lambda = 4$ días:

1. Efecto el día 0: 3; el día 4: $0.5 + 2.5\,e^{-1} = 1.42$; el día 14: $0.5 + 2.5\,e^{-3.5} = 0.58$.
2. Estimación acumulada a los 7 días: $0.5 + \frac{2.5}{7}\sum_{t=0}^{6}e^{-t/4} = 0.5 + \frac{2.5}{7} \cdot 3.73 = 1.83$.
3. A los 28 días: $0.5 + \frac{2.5}{28} \cdot 4.52 = 0.90$, todavía casi el doble del efecto estable.
4. El efecto de los últimos 7 días (del 21 al 27) es en promedio $0.51$: mirar por periodo, no acumulado, da una estimación mucho más cercana al largo plazo.

:::figura[Efecto de primacía: un nuevo menú reduce al principio las tareas completadas porque los usuarios no encuentran las opciones; con el tiempo el efecto se vuelve positivo.]{componente="ABTestSimulator"}
```yaml
modo: novedad
tipo: primacia
efectoFinal: 0.8
efectoInicial: -2
vidaMedia: 5
dias: 28
ruido: 0.5
metrica: Tareas completadas por usuario
```
:::

## Propiedades

- **La estimación acumulada mezcla el efecto transitorio con el estable**, y converge lentamente.
- **Los usuarios nuevos no tienen novedad ni primacía**: el cambio es normal para ellos; analizarlos por separado ayuda a separar efectos.
- **La duración del experimento debe ser varias veces $\lambda$** para que el efecto transitorio pese poco.
- **Los efectos transitorios se ven en el efecto por día o por cohorte**, no en el acumulado.

:::figura[Propiedad de la adaptación lenta: con λ = 15 días, la novedad tarda 15 días en bajar a 37 % de su valor inicial y a los 28 días la estimación acumulada todavía está lejos del efecto de largo plazo.]{componente="ABTestSimulator"}
```yaml
modo: novedad
tipo: novedad
efectoFinal: 0.5
efectoInicial: 3
vidaMedia: 15
dias: 28
ruido: 0.6
metrica: Clics por usuario
```
:::

## Errores comunes

- **Detener la prueba a los pocos días** con una mejora grande que en realidad es novedad.
- **Rechazar un cambio bueno por un mal arranque** de efecto de primacía.
- **Confundir un efecto transitorio con estacionalidad:** si el efecto cambia por el calendario y no por el tiempo de exposición, el análisis por cohortes lo distingue.

:::figura[Error de detener la prueba a los 7 días: la estimación acumulada ronda 1.8 clics cuando el efecto de largo plazo es 0.5.]{componente="ABTestSimulator"}
```yaml
modo: novedad
tipo: novedad
efectoFinal: 0.5
efectoInicial: 3
vidaMedia: 4
dias: 7
ruido: 0.6
metrica: Clics por usuario
```
:::

## Conexiones

Los efectos de novedad y primacía son una razón para fijar bien la [[duracion-de-un-experimento]] y para no espiar resultados. Se detectan graficando el efecto en el tiempo, como en un [[grafico-de-lineas]], y su forma exponencial es la de un decaimiento con escala $\lambda$. En el largo plazo se complementan con experimentos de retención prolongada o grupos de control que se mantienen meses.

## Formulario

:::formula[Efecto en el tiempo]
$$
\tau(t) = \tau_\infty + (\tau_0 - \tau_\infty)\,e^{-t/\lambda}
$$

- $\tau(t)$: efecto en el día $t$; $t$: días desde el inicio de la exposición.
- $\tau_0$: efecto inicial; $\tau_\infty$: efecto estable.
- $\lambda$: escala de tiempo; en $\lambda$ días la parte transitoria baja a $e^{-1} \approx 37$ % de su valor.
:::

:::formula[Estimación acumulada]
$$
\bar{\tau}(T) = \tau_\infty + \frac{\tau_0 - \tau_\infty}{T}\sum_{t=0}^{T-1}e^{-t/\lambda}
$$

- $\bar{\tau}(T)$: promedio de los efectos diarios de los primeros $T$ días; $T$: días transcurridos.
- $\tau_0$: efecto inicial; $\tau_\infty$: efecto estable; $\lambda$: escala de tiempo.
- $e$: base de los logaritmos naturales; $t$: día, de 0 a $T - 1$.
:::

:::formula[Clasificación del efecto transitorio]
$$
\tau_0 > \tau_\infty \Rightarrow \text{novedad}, \qquad \tau_0 < \tau_\infty \Rightarrow \text{primacía}
$$

- $\tau_0$: efecto inicial; $\tau_\infty$: efecto de largo plazo.
- Si el inicial es mayor hay novedad; si es menor, primacía.
:::

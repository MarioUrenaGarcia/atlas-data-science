---
id: paradoja-de-la-inspeccion
titulo: Paradoja de la inspección
titulo_en: Inspection paradox
alias:
  - paradoja del tiempo de espera
  - paradoja del autobús
  - sesgo por longitud
modulo: 10
submodulo: '10.4'
orden: 14
nivel: intermedio
prerrequisitos:
  - procesos-de-renovacion
etiquetas:
  - procesos de renovación
  - sesgo de muestreo
  - tiempos de espera
  - sesgo por longitud
resumen: >
  Un instante elegido al azar cae con más probabilidad en un intervalo largo, así que el intervalo que lo
  contiene mide en promedio E[X²]/E[X], más que la media μ de los intervalos.
formula: 'f_{\text{visto}}(x) = \frac{x f(x)}{\mu}, \qquad \mathbb{E}[\text{intervalo visto}] = \frac{\mathbb{E}[X^2]}{\mathbb{E}[X]} \ge \mu'
visualizacion:
  componente: PointProcessTimeline
  parametros:
    modo: inspeccion
    distribucion: uniforme
    media: 5
    inspecciones: 600
referencias:
  - clave: ross-procesos
  - clave: blitzstein-hwang
publicado: true
---

## Intuición

La empresa de transporte informa que los autobuses de una ruta pasan en promedio cada 5 minutos. Sin embargo, los pasajeros que llegan a la parada sin consultar horarios dicen que el intervalo entre el autobús anterior y el siguiente suele ser más largo que 5 minutos, y que esperan más de 2.5 minutos en promedio. Ambos tienen razón.

La clave está en cómo se elige el intervalo. La empresa promedia todos los intervalos por igual. El pasajero, en cambio, llega en un instante al azar, y ese instante tiene más probabilidad de caer dentro de un intervalo largo que de uno corto, simplemente porque los largos ocupan más tiempo. Un intervalo de 9 minutos "atrapa" el triple de pasajeros que uno de 3.

Ese sesgo por longitud aparece en muchos lugares: el tamaño de grupo que reporta un estudiante es mayor que el tamaño medio de los grupos, la estancia de los pacientes encontrados en un censo hospitalario es mayor que la estancia media, y un foco revisado en una inspección suele ser de los que duran más. No es una ilusión, es una forma distinta de muestrear.

## Definición

:::teorema[Paradoja de la inspección]
Sea un proceso de renovación con intervalos $X_i$ de densidad $f$, media $\mu$ y segundo momento $\mathbb{E}[X^2] < \infty$. Para un instante de inspección $t$ grande (o uniforme en una ventana larga), la longitud $L$ del intervalo que contiene a $t$ tiene densidad sesgada por longitud y media
$$
f_L(x) = \frac{x\, f(x)}{\mu}, \qquad \mathbb{E}[L] = \frac{\mathbb{E}[X^2]}{\mu} = \mu + \frac{\sigma^2}{\mu} \ge \mu.
$$
El tiempo de espera hasta la siguiente renovación tiene media $\mathbb{E}[X^2]/(2\mu)$.
:::

La igualdad $\mathbb{E}[L] = \mu$ ocurre solo si $\sigma^2 = 0$, es decir, si los intervalos son constantes.

:::nota[Qué significa cada símbolo]
- $X_i$: intervalo entre la renovación $i - 1$ y la $i$ (tiempo entre autobuses).
- $f$: densidad de los intervalos.
- $\mu$, $\sigma^2$: media y varianza de los intervalos.
- $\mathbb{E}[X^2]$: segundo momento de los intervalos.
- $t$: instante de la inspección (llegada del pasajero).
- $L$: longitud del intervalo que contiene a $t$.
- $f_L$: densidad de $L$.
:::

## Cómo usar la visualización

Los autobuses pasan como un proceso de renovación y los pasajeros llegan en instantes uniformes. Cada pasajero se marca junto con el intervalo que lo contiene. El panel izquierdo es el histograma de todos los intervalos, con su densidad $f$; el derecho es el histograma de los intervalos vistos por los pasajeros, con la densidad sesgada $x f(x)/\mu$.

Los controles cambian la ley de los intervalos y su media.

Experimentos sugeridos:

- Con intervalos uniformes de media 5, verifica que el intervalo medio visto por los pasajeros se acerca a 6.67 y la espera media a 3.33.
- Cambia a exponencial y observa que el intervalo visto mide el doble de la media.
- Cambia a casi constante y observa que la paradoja casi desaparece.

## Ejemplo

Los autobuses pasan con intervalos uniformes entre 0 y 10 minutos, así que $\mu = 5$.

1. Segundo momento: $\mathbb{E}[X^2] = \frac{10^2}{3} = 33.3$.
2. Intervalo medio visto por un pasajero: $\frac{33.3}{5} = 6.67$ minutos.
3. Espera media del pasajero: $\frac{33.3}{2 \cdot 5} = 3.33$ minutos, no 2.5.
4. Densidad sesgada: $f_L(x) = \frac{x \cdot (1/10)}{5} = \frac{x}{50}$ en $[0, 10]$: un intervalo de 8 minutos es cuatro veces más probable de ser visto que uno de 2.
5. Si la empresa redujera la variabilidad a intervalos fijos de 5 minutos, la espera media bajaría a 2.5 minutos sin agregar autobuses.

:::figura[El ejemplo de los autobuses uniformes: los intervalos vistos por los pasajeros tienen densidad creciente x/50 y media 6.67, frente a la media 5 de todos los intervalos.]{componente="PointProcessTimeline"}
```yaml
modo: inspeccion
distribucion: uniforme
media: 5
inspecciones: 1500
semilla: 10
```
:::

## Propiedades

- **Media sesgada.** $\mathbb{E}[L] = \mu + \sigma^2/\mu$: el sesgo crece con la varianza relativa.
- **Caso exponencial.** Si $X \sim \operatorname{Exp}(1/\mu)$, $\mathbb{E}[L] = 2\mu$ y la espera media es $\mu$, la misma que la de un intervalo completo, por la pérdida de memoria.
- **Edad y vida residual.** El tiempo desde el último autobús y el tiempo hasta el siguiente tienen la misma ley límite, con densidad $(1 - F(x))/\mu$.
- **Sesgo de muestreo general.** Cualquier muestreo con probabilidad proporcional al tamaño produce la densidad $x f(x)/\mathbb{E}[X]$.

:::figura[Propiedad del caso exponencial: con autobuses de Poisson cada 4 minutos en promedio, el intervalo visto mide en promedio 8 minutos y la espera media es 4.]{componente="PointProcessTimeline"}
```yaml
modo: inspeccion
distribucion: exponencial
media: 4
inspecciones: 1500
```
:::

## Errores comunes

- **Esperar $\mu/2$ en promedio.** Solo es cierto para intervalos constantes; en general la espera media es $\mathbb{E}[X^2]/(2\mu)$.
- **Concluir que la empresa miente.** Los dos promedios son correctos; responden a preguntas distintas, una por intervalo y otra por pasajero.
- **Estimar duraciones con un corte transversal.** Medir las estancias de quienes están presentes en un instante sobrestima la duración media si no se corrige por el sesgo de longitud.

:::figura[Error común: esperar μ/2. Con un tren de cercanías que pasa casi cada 3 minutos (CV 0.06), la espera media sí es cercana a 1.5 minutos.]{componente="PointProcessTimeline"}
```yaml
modo: inspeccion
distribucion: casi-constante
media: 3
inspecciones: 1000
```
:::

:::figura[Error común: estimar con un corte transversal. Con intervalos en ráfagas (lognormal, CV 2, media 2), los intervalos vistos miden en promedio cerca de 10, cinco veces la media.]{componente="PointProcessTimeline"}
```yaml
modo: inspeccion
distribucion: lognormal
media: 2
inspecciones: 1500
```
:::

## Conexiones

Es un resultado de los [[procesos-de-renovacion]] que, en el caso exponencial, se explica por la [[propiedad-de-perdida-de-memoria]] del [[proceso-de-poisson]]. Es un caso de [[sesgo-de-seleccion]] en el que la probabilidad de ser observado es proporcional al tamaño, y su media usa la [[varianza]] de los intervalos. En redes, la [[caminatas-aleatorias-en-grafos|caminata aleatoria en un grafo]] visita cada nodo en proporción a su grado, otro muestreo sesgado por tamaño.

## Formulario

:::formula[Densidad sesgada por longitud]
$$
f_L(x) = \frac{x\, f(x)}{\mu}
$$

- $f_L$: densidad de la longitud $L$ del intervalo que contiene al instante de inspección.
- $f$: densidad de los intervalos.
- $x$: longitud del intervalo.
- $\mu$: media de los intervalos.
:::

:::formula[Intervalo visto]
$$
\mathbb{E}[L] = \frac{\mathbb{E}[X^2]}{\mu} = \mu + \frac{\sigma^2}{\mu}
$$

- $L$: intervalo que contiene la inspección; $\mathbb{E}[L]$: su media.
- $X$: un intervalo cualquiera; $\mathbb{E}[X^2]$: su segundo momento.
- $\mu$, $\sigma^2$: media y varianza de los intervalos.
:::

:::formula[Espera media]
$$
\mathbb{E}[W] = \frac{\mathbb{E}[X^2]}{2\mu}
$$

- $W$: tiempo desde la inspección hasta la siguiente renovación.
- $\mathbb{E}[X^2]$: segundo momento de los intervalos.
- $\mu$: media de los intervalos.
:::

:::formula[Vida residual]
$$
f_W(w) = \frac{1 - F(w)}{\mu}
$$

- $f_W$: densidad límite de la espera $W$.
- $F$: función de distribución de los intervalos.
- $w$: tiempo de espera.
- $\mu$: media de los intervalos.
:::

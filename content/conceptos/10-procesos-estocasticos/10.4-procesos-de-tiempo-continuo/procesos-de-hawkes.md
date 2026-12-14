---
id: procesos-de-hawkes
titulo: Procesos de Hawkes
titulo_en: Hawkes processes
alias:
  - proceso autoexcitado
  - proceso de Hawkes
  - self-exciting process
modulo: 10
submodulo: '10.4'
orden: 15
nivel: avanzado
prerrequisitos:
  - proceso-de-poisson-no-homogeneo
etiquetas:
  - procesos puntuales
  - autoexcitación
  - intensidad condicional
  - réplicas
resumen: >
  Proceso puntual cuya intensidad sube con cada evento y decae después, de modo que los eventos provocan
  otros eventos y aparecen en racimos; es estable si cada evento provoca en promedio menos de uno.
formula: '\lambda(t) = \mu + \sum_{t_i < t} \alpha\, e^{-\beta (t - t_i)}, \qquad n = \frac{\alpha}{\beta} < 1'
visualizacion:
  componente: PointProcessTimeline
  parametros:
    modo: hawkes
    base: 0.5
    alfa: 1.2
    beta: 2
    horizonte: 100
referencias:
  - clave: ross-procesos
publicado: true
---

## Intuición

Después de un sismo fuerte vienen réplicas: durante horas la probabilidad de otro temblor es mucho mayor que lo normal, y poco a poco regresa al nivel de fondo. Algo parecido ocurre con las publicaciones que se vuelven virales, con las transacciones en un mercado financiero o con los delitos en un barrio: cada evento hace más probables los siguientes.

Un proceso de Poisson no puede capturar esto, porque sus llegadas no se influyen entre sí. El proceso de Hawkes agrega la autoexcitación: la intensidad tiene un nivel base y, cada vez que ocurre un evento, recibe un salto que se desvanece exponencialmente. Así, los eventos llegan en racimos.

Una forma equivalente de verlo es como un árbol genealógico. Los eventos base llegan como Poisson, son "inmigrantes", y cada evento, base o no, tiene "hijos" en el futuro cercano. Si cada evento tiene en promedio menos de un hijo, las familias se extinguen y el proceso es estable. Si tiene uno o más, el tamaño medio de cada familia es infinito y no hay régimen estacionario: con exactamente uno las familias se extinguen con probabilidad 1 pero pueden ser enormes, y con más de uno pueden crecer sin límite.

## Definición

:::definicion[Proceso de Hawkes con núcleo exponencial]
Un proceso puntual $N(t)$ con eventos en $t_1 < t_2 < \cdots$ es de Hawkes si su intensidad condicional dada la historia es
$$
\lambda(t) = \mu + \sum_{t_i < t} \alpha\, e^{-\beta(t - t_i)},
$$
es decir, $P(\text{evento en } [t, t + h) \mid \text{historia}) = \lambda(t)h + o(h)$.
:::

Cada evento genera un número $\text{Poisson}(n)$ de eventos hijos, con $n = \alpha/\beta$ la razón de ramificación. Si $n < 1$, el proceso es estacionario con tasa media
$$
\bar{\lambda} = \frac{\mu}{1 - n},
$$
una fracción $1 - n$ de los eventos son de la tasa base y cada racimo tiene en promedio $1/(1 - n)$ eventos.

:::nota[Qué significa cada símbolo]
- $N(t)$: número de eventos hasta $t$.
- $t_i$: instante del evento $i$.
- $\lambda(t)$: intensidad condicional en el instante $t$.
- $\mu$: tasa base (inmigrantes).
- $\alpha$: salto de la intensidad tras cada evento.
- $\beta$: tasa de decaimiento del salto.
- $h$: intervalo pequeño; $o(h)$: término despreciable frente a $h$.
- $n = \alpha/\beta$: número medio de hijos de cada evento.
- $\bar{\lambda}$: tasa media de eventos a largo plazo.
:::

## Cómo usar la visualización

Arriba se dibuja la intensidad $\lambda(t)$, que salta con cada evento y decae. En la línea de tiempo, los eventos base y los provocados tienen colores distintos, con arcos desde cada evento provocado hasta el que lo provocó. Abajo, el conteo se compara con las rectas $\mu t$ y $\mu t/(1 - n)$.

Los controles fijan la tasa base, el salto y el decaimiento.

Experimentos sugeridos:

- Observa que los eventos se agrupan en racimos y que la intensidad sube justo después de cada uno.
- Lleva el salto a 0 y verifica que queda un proceso de Poisson de tasa 0.5.
- Sube el salto hasta que $n$ se acerque a 1 y observa racimos enormes y un conteo que se aleja de la recta.

## Ejemplo

En una zona sísmica ocurren sismos de fondo a tasa $\mu = 0.2$ por día. Cada sismo eleva la intensidad en $\alpha = 0.8$ por día, y el exceso decae a tasa $\beta = 1$ por día.

1. Razón de ramificación: $n = 0.8/1 = 0.8$; cada sismo provoca en promedio 0.8 réplicas directas.
2. Tasa media: $\bar{\lambda} = 0.2/(1 - 0.8) = 1$ sismo por día, cinco veces la tasa de fondo.
3. Fracción de sismos de fondo: $1 - 0.8 = 0.2$; el 80 % son réplicas.
4. Cada racimo tiene en promedio $1/(1 - 0.8) = 5$ sismos.
5. El efecto de un sismo se reduce a la mitad en $\log 2/\beta = 0.69$ días: justo después de un sismo la intensidad es $0.2 + 0.8 = 1$, cinco veces el fondo, y al cabo de 0.69 días el salto ya es 0.4.

:::figura[El ejemplo sísmico: con n = 0.8 la tasa observada en 150 días se acerca a 1 sismo por día y cerca de 20 % de los sismos son de fondo; con racimos tan grandes, otras semillas pueden alejarse bastante de esos valores.]{componente="PointProcessTimeline"}
```yaml
modo: hawkes
base: 0.2
alfa: 0.8
beta: 1
horizonte: 150
semilla: 31
```
:::

## Propiedades

- **Representación en racimos.** El proceso es la superposición de un Poisson de inmigrantes y de árboles de Galton-Watson con hijos $\text{Poisson}(n)$.
- **Estabilidad.** Si $n < 1$ hay régimen estacionario; si $n \ge 1$ el tamaño medio de los racimos es infinito y no hay régimen estacionario.
- **Sobredispersión.** Los conteos en ventanas tienen varianza mayor que la media, a diferencia del Poisson.
- **Caso sin excitación.** Con $\alpha = 0$ es un proceso de Poisson homogéneo de tasa $\mu$.
- **Verosimilitud explícita.** $\log L = \sum_i \log\lambda(t_i) - \int_0^T \lambda(s)\,ds$, que permite estimar $\mu$, $\alpha$ y $\beta$ por máxima verosimilitud.

:::figura[Propiedad del caso sin excitación: llamadas a una línea de soporte con salto 0; los eventos son todos de la tasa base y la varianza entre la media de los conteos queda cerca de 1.]{componente="PointProcessTimeline"}
```yaml
modo: hawkes
base: 1
alfa: 0
beta: 1
horizonte: 100
```
:::

:::figura[Propiedad de sobredispersión: transacciones en un mercado con base 0.3, salto 3 y decaimiento 4 (n = 0.75) forman ráfagas, y la varianza de los conteos por ventana es varias veces la media.]{componente="PointProcessTimeline"}
```yaml
modo: hawkes
base: 0.3
alfa: 3
beta: 4
horizonte: 120
```
:::

## Errores comunes

- **Confundir autoexcitación con intensidad variable.** Un Poisson no homogéneo también tiene rachas, pero su intensidad no depende de los eventos pasados; distinguirlos requiere modelar la historia.
- **Ignorar la condición $n < 1$.** Con $\alpha \ge \beta$, cada evento provoca en promedio uno o más, y la tasa media $\mu/(1 - n)$ no existe.
- **Interpretar $\alpha$ como número de hijos.** El número medio de hijos es $\alpha/\beta$, el área bajo el núcleo, no el salto $\alpha$.

:::figura[Error común: ignorar n < 1. Publicaciones en una red social con salto 2.2 y decaimiento 2 (n = 1.1): los racimos no se extinguen, el conteo crece cada vez más rápido y la simulación se detiene al llegar a su tope de 3000 eventos.]{componente="PointProcessTimeline"}
```yaml
modo: hawkes
base: 0.2
alfa: 2.2
beta: 2
horizonte: 60
```
:::

## Conexiones

Generaliza el [[proceso-de-poisson-no-homogeneo]] al permitir que la intensidad dependa de la historia, y se reduce al [[proceso-de-poisson]] cuando no hay excitación. Su estructura en racimos es un [[procesos-de-ramificacion-de-galton-watson|proceso de Galton-Watson]] con hijos de [[distribucion-de-poisson]], cuya condición de extinción es $n \le 1$. Sus parámetros se estiman por [[maxima-verosimilitud]], un caso de [[estimador-y-estimacion|estimación puntual]].

## Formulario

:::formula[Intensidad condicional]
$$
\lambda(t) = \mu + \sum_{t_i < t} \alpha\, e^{-\beta(t - t_i)}
$$

- $\lambda(t)$: intensidad en el instante $t$ dada la historia.
- $\mu$: tasa base.
- $t_i$: instantes de los eventos anteriores a $t$.
- $\alpha$: salto de la intensidad por evento.
- $\beta$: tasa de decaimiento del salto.
:::

:::formula[Razón de ramificación]
$$
n = \int_0^\infty \alpha\, e^{-\beta s}\,ds = \frac{\alpha}{\beta}
$$

- $n$: número medio de eventos provocados directamente por cada evento.
- $\alpha$: salto; $\beta$: decaimiento.
- $s$: tiempo transcurrido desde el evento.
:::

:::formula[Tasa media y racimos]
$$
\bar{\lambda} = \frac{\mu}{1 - n}, \qquad \text{tamaño medio del racimo} = \frac{1}{1 - n}, \qquad n < 1
$$

- $\bar{\lambda}$: tasa media de largo plazo.
- $\mu$: tasa base.
- $n$: razón de ramificación.
:::

:::formula[Log verosimilitud]
$$
\log L = \sum_{i=1}^{N(T)} \log \lambda(t_i) - \int_0^T \lambda(s)\,ds
$$

- $L$: verosimilitud de los eventos observados; $\log$: logaritmo natural.
- $T$: fin de la ventana de observación.
- $N(T)$: número de eventos observados.
- $t_i$: instante del evento $i$.
- $\lambda(\cdot)$: intensidad condicional; $s$: variable de integración.
:::

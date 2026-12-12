---
id: duracion-de-un-experimento
titulo: Duración de un experimento
titulo_en: Experiment duration
alias:
  - cuánto tiempo correr una prueba A/B
  - duración de la prueba
modulo: 5
submodulo: '5.3'
orden: 4
nivel: intermedio
prerrequisitos:
  - efecto-minimo-detectable
relaciones:
  - tipo: relacionado
    id: datos-transversales-longitudinales-y-de-panel
etiquetas:
  - planeación
  - tráfico
  - estacionalidad semanal
  - tamaño de muestra
resumen: >
  Tiempo que debe correr una prueba A/B para reunir el tamaño de muestra necesario con el tráfico
  disponible. Se fija antes de empezar y se redondea a semanas completas para equilibrar los días de la semana.
formula: '\text{días} = \left\lceil \frac{k\,n}{T \cdot f} \right\rceil'
visualizacion:
  componente: PowerAnalysis
  parametros:
    modo: duracion
    efecto: 0.005
    tasaBase: 0.05
    alfa: 0.05
    potencia: 0.8
    traficoDiario: 4000
    asignacion: 0.5
    variable: Conversión a compra
referencias:
  - clave: kohavi
publicado: true
---

## Intuición

Una tienda quiere detectar un aumento de medio punto porcentual en su conversión de 5 %. El análisis de poder dice que necesita unos 30000 usuarios por variante. Llegan 4000 usuarios al día, pero solo la mitad entra al experimento, para no arriesgar a todos con una variante no probada. Cada día se suman 1000 usuarios a cada variante: el experimento necesita 30 días.

La **duración de un experimento** sale de esa cuenta, y se fija antes de empezar. Hay además una razón para redondearla a semanas completas: el comportamiento cambia con el día de la semana (los lunes se compra distinto que los sábados), y un experimento que termina a media semana pesa más ciertos días. Treinta días se convierten en cinco semanas. Detener antes porque "ya se ve la diferencia" o alargar porque "todavía no sale" cambia las probabilidades de error del experimento.

## Definición

:::definicion[Duración de un experimento]
Si cada una de las $k$ variantes necesita $n$ unidades, llegan $T$ usuarios elegibles por día y una fracción $f$ de ellos entra al experimento repartida por igual entre las variantes, la duración mínima es
$$
\text{días} = \left\lceil \frac{k\,n}{T \cdot f} \right\rceil,
$$
que en la práctica se redondea hacia arriba a un número entero de semanas.
:::

El tamaño $n$ por variante viene del análisis de poder, $n = 2(z_{1-\alpha/2} + z_{1-\beta})^2\sigma^2/\delta^2$, con $\delta$ el efecto mínimo que se quiere detectar. La duración crece con $1/\delta^2$: reducir a la mitad el efecto buscado cuadruplica el tiempo. También deben considerarse ciclos de negocio más largos, como quincenas o fines de mes, y que los usuarios recurrentes entran al experimento antes que los esporádicos.

:::nota[Qué significa cada símbolo]
- $k$: número de variantes, incluido el control.
- $n$: unidades necesarias por variante.
- $T$: usuarios elegibles por día.
- $f$: fracción del tráfico que entra al experimento.
- $\lceil \cdot \rceil$: redondeo hacia arriba.
- $\delta$: efecto mínimo que se quiere detectar; $\sigma$: desviación estándar de la métrica.
:::

## Cómo usar la visualización

Las barras acumulan los usuarios de cada variante día con día; la línea punteada es el tamaño necesario. Las franjas grises marcan los fines de semana. Al reproducir avanzan los días hasta completar las semanas necesarias, y el encabezado hace la cuenta de la duración.

Experimentos sugeridos:

- Observa que la meta se alcanza el día 30, al inicio de la quinta semana, y el experimento sigue hasta completarla.
- Reduce el efecto buscado a la mitad: la duración se multiplica por cuatro.
- Sube la fracción del tráfico a 1: la duración se reduce a la mitad.

## Ejemplo

Con conversión base de 5 %, efecto de 0.5 puntos, $\alpha = 0.05$ y poder de 80 %:

1. $\sigma^2 = 0.05 \cdot 0.95 = 0.0475$.
2. $n = \frac{2(1.96 + 0.84)^2 \cdot 0.0475}{0.005^2} \approx 29800$ usuarios por variante (29826 con los cuantiles exactos).
3. Con $T = 4000$ y $f = 0.5$, entran 2000 usuarios diarios, 1000 por variante.
4. Días: $\lceil 2 \cdot 29826/2000 \rceil = 30$; redondeado a semanas, 35 días.
5. Si se quisiera detectar 0.25 puntos, harían falta unos 120 días: en la práctica, se busca reducir la varianza o se acepta un efecto mínimo mayor.

:::figura[Un sitio de noticias con 30000 lectores diarios y todo el tráfico en el experimento: para detectar un aumento de 0.3 minutos de lectura con desviación estándar de 4 minutos, los 2791 usuarios por variante se reúnen en un día, pero la prueba se corre una semana completa para cubrir el ciclo semanal.]{componente="PowerAnalysis"}
```yaml
modo: duracion
efecto: 0.3
desviacion: 4
alfa: 0.05
potencia: 0.8
traficoDiario: 30000
asignacion: 1
variable: Minutos de lectura por visita
unidad: min
```
:::

## Propiedades

- **Crece con $1/\delta^2$** y con la varianza de la métrica, y decrece con el tráfico y con la fracción asignada.
- **Más variantes, más tiempo:** cada variante adicional necesita su propia muestra.
- **Las semanas completas equilibran la estacionalidad semanal** y reducen el sesgo hacia los días con más tráfico.
- **Un mínimo de una o dos semanas** es recomendable aunque el tamaño se alcance antes, para observar los ciclos y la adaptación de los usuarios.

:::figura[Propiedad de las variantes: una prueba con cuatro variantes (control y tres diseños) y el mismo efecto buscado necesita el doble de días que una con dos: 60 en lugar de 30.]{componente="PowerAnalysis"}
```yaml
modo: duracion
efecto: 0.005
tasaBase: 0.05
alfa: 0.05
potencia: 0.8
traficoDiario: 4000
asignacion: 0.5
variantes: 4
variable: Conversión a compra
```
:::

## Errores comunes

- **Detener el experimento en cuanto se ve significancia.** Revisar repetidamente sin corrección infla los falsos positivos.
- **Correrlo de lunes a jueves** y generalizar a toda la semana.
- **Alargarlo indefinidamente esperando significancia**: con suficiente tiempo cualquier diferencia diminuta se vuelve significativa, y la prueba pierde su propósito.
- **Ignorar la novedad:** en la primera semana los usuarios pueden reaccionar al cambio por curiosidad; una duración corta mide ese efecto pasajero.

:::figura[Error de detener en cuanto se ve significancia: en 400 pruebas A/A revisadas cada día durante 20 días, muchas más que el 5 % cruzan alguna vez el umbral de 0.05.]{componente="ABTestSimulator"}
```yaml
modo: espiar
experimentos: 400
revisiones: 20
usuariosPorRevision: 1000
tasa: 0.05
```
:::

## Conexiones

La duración traduce el [[efecto-minimo-detectable]] en tiempo, usando el tráfico disponible. Los ciclos semanales son un caso de estructura temporal como la de los [[datos-transversales-longitudinales-y-de-panel|datos longitudinales]]. Detener antes de tiempo es el problema de espiar resultados, que las pruebas secuenciales resuelven con fronteras de detención diseñadas para mirar los datos varias veces.

## Formulario

:::formula[Duración en días]
$$
\text{días} = \left\lceil \frac{k\,n}{T \cdot f} \right\rceil
$$

- $\lceil \cdot \rceil$: redondeo hacia arriba.
- $k$: variantes; $n$: unidades por variante; $T$: tráfico diario; $f$: fracción del tráfico en el experimento.
:::

:::formula[Unidades por variante]
$$
n = \frac{2\,(z_{1-\alpha/2} + z_{1-\beta})^2\sigma^2}{\delta^2}
$$

- $n$: unidades por variante.
- $z_{1-\alpha/2}$, $z_{1-\beta}$: cuantiles de la normal estándar para el nivel de significancia $\alpha$ y el poder $1 - \beta$.
- $\sigma$: desviación estándar de la métrica; $\delta$: efecto mínimo que se quiere detectar.
:::

:::formula[Redondeo a semanas]
$$
\text{semanas} = \left\lceil \frac{\text{días}}{7} \right\rceil
$$

- $\lceil \cdot \rceil$: redondeo hacia arriba; así cada día de la semana queda representado el mismo número de veces.
:::

---
id: muestreo-estratificado-en-monte-carlo
titulo: Muestreo estratificado en Monte Carlo
titulo_en: Stratified sampling in Monte Carlo
alias:
  - estratificación en Monte Carlo
  - Monte Carlo estratificado
modulo: 10
submodulo: '10.9'
orden: 5
nivel: intermedio
prerrequisitos:
  - estimacion-de-probabilidades-por-simulacion-monte-carlo
  - ley-de-la-varianza-total
etiquetas:
  - Monte Carlo
  - reducción de varianza
  - estratos
  - simulación
resumen: >
  Técnica que divide el dominio en estratos y toma un número fijo de puntos al azar dentro de cada uno.
  Elimina la variación entre estratos y deja solo la variación dentro de ellos.
formula: '\hat\theta_{\text{est}} = \frac{1}{K}\sum_{k=1}^{K}\frac{1}{m}\sum_{j=1}^{m} f\Big(\frac{k - 1 + U_{kj}}{K}\Big), \qquad \operatorname{Var}(\hat\theta_{\text{est}}) = \frac{1}{K^2 m}\sum_{k=1}^{K}\sigma_k^2'
visualizacion:
  componente: SimulationLab
  parametros:
    modo: estratificado
    integrando: exponencial
    evaluaciones: 20
    estratos: 4
    replicas: 300
referencias:
  - clave: ross-procesos
  - clave: lohr
publicado: true
---

## Intuición

Al estimar una integral con 20 puntos al azar en $(0, 1)$, puede ocurrir que ninguno caiga en el último cuarto del intervalo, justo donde la función es más grande. El estimador sale bajo por pura mala suerte en el reparto de los puntos. El muestreo estratificado elimina esa mala suerte desde el diseño: divide el intervalo en cuatro partes iguales y pone exactamente cinco puntos al azar en cada una.

Así, cada región del intervalo está representada en la proporción que le corresponde. Lo único que queda al azar es dónde cae cada punto dentro de su estrato. En términos de la ley de la varianza total, la varianza de una evaluación se descompone en variación entre estratos y variación dentro de ellos; la estratificación elimina por completo la primera.

La misma idea se usa en las encuestas: en vez de entrevistar personas al azar en todo el país, se fija cuántas entrevistar en cada región. En Monte Carlo, la ganancia crece con el número de estratos, porque dentro de estratos más angostos la función varía cada vez menos.

## Definición

:::definicion[Estimador estratificado]
Se divide $(0, 1)$ en $K$ estratos iguales $\big(\frac{k - 1}{K}, \frac{k}{K}\big)$ y en cada uno se toman $m$ puntos $\frac{k - 1 + U_{kj}}{K}$ con $U_{kj}$ uniformes independientes. El estimador de $\theta = \int_0^1 f(u)\,du$ con $n = Km$ evaluaciones es
$$
\hat\theta_{\text{est}} = \frac{1}{K}\sum_{k=1}^{K}\frac{1}{m}\sum_{j=1}^{m} f\Big(\frac{k - 1 + U_{kj}}{K}\Big),
$$
con varianza
$$
\operatorname{Var}(\hat\theta_{\text{est}}) = \frac{1}{K^2 m}\sum_{k=1}^{K}\sigma_k^2, \qquad \sigma_k^2 = \operatorname{Var}\big(f(U) \mid U \in \text{estrato } k\big).
$$
:::

Con asignación proporcional, como aquí, la varianza nunca es mayor que la del estimador simple $\sigma^2/n$: la diferencia es exactamente la parte de $\sigma^2$ debida a las diferencias entre las medias de los estratos.

:::nota[Qué significa cada símbolo]
- $\theta$: integral que se estima.
- $f$: función que se integra.
- $K$: número de estratos; $k$: índice del estrato.
- $m$: puntos por estrato; $j$: índice del punto.
- $U_{kj}$: uniformes en $(0, 1)$.
- $n = Km$: número total de evaluaciones.
- $\hat\theta_{\text{est}}$: estimador estratificado.
- $\sigma_k^2$: varianza de $f$ dentro del estrato $k$.
- $\sigma^2$: varianza de $f(U)$ en todo el intervalo.
:::

## Cómo usar la visualización

Arriba se dibuja la función con las fronteras de los estratos punteadas y los puntos de la última réplica, repartidos por igual entre estratos. Cada paso agrega una réplica del estimador simple y del estratificado, con el mismo número de evaluaciones, y los dos histogramas comparten el eje. El encabezado calcula la varianza estratificada con las varianzas dentro de cada estrato.

Los controles eligen la integral y el número de evaluaciones.

Experimentos sugeridos:

- Con $e^u$ y 4 estratos, verifica que el factor de reducción es cercano a 15.
- Observa en la gráfica de arriba que cada estrato tiene siempre el mismo número de puntos.
- Cambia a la función simétrica, donde las antitéticas fallaban, y verifica que la estratificación sí reduce la varianza.

## Ejemplo

Se estima $\theta = \int_0^1 e^u\,du = 1.7183$ con $n = 20$ evaluaciones, en $K = 4$ estratos con $m = 5$ puntos cada uno.

1. Estimador simple: $\operatorname{Var} = 0.2420/20 = 0.0121$.
2. Dentro de cada estrato de ancho 1/4, $e^u$ varía poco: las varianzas dentro de los estratos suman $\sum_k \sigma_k^2 = 0.0661$.
3. Varianza estratificada: $\frac{0.0661}{16 \times 5} = 0.00083$.
4. Factor de reducción: $0.0121/0.00083 = 14.6$.
5. Con 10 estratos de 2 puntos, la varianza baja a $0.00013$, un factor de 91.

:::figura[El ejemplo de e^u en 4 estratos: cada estrato recibe 5 puntos y la varianza simulada se acerca a 0.00083, contra 0.0121 del estimador simple.]{componente="SimulationLab"}
```yaml
modo: estratificado
integrando: exponencial
evaluaciones: 20
estratos: 4
replicas: 300
```
:::

## Propiedades

- **Nunca peor con asignación proporcional.** $\operatorname{Var}(\hat\theta_{\text{est}}) \le \sigma^2/n$.
- **Más estratos, menos varianza.** Para $f$ suave, la varianza estratificada decrece como $1/(K^2 m)$ por la reducción de $\sigma_k^2$.
- **Asignación de Neyman.** Poner más puntos donde $f$ varía más, $m_k \propto \sigma_k$, reduce aún más la varianza.
- **Varias dimensiones.** En $d$ dimensiones se estratifica en una rejilla, lo que lleva a las secuencias de baja discrepancia.

:::figura[Propiedad de más estratos: con 10 estratos de 2 puntos, el estimador estratificado de e^u tiene varianza cercana a 0.00013, unas 91 veces menor que el simple.]{componente="SimulationLab"}
```yaml
modo: estratificado
integrando: exponencial
evaluaciones: 20
estratos: 10
replicas: 300
```
:::

## Errores comunes

- **Pensar que solo sirve para funciones monótonas.** A diferencia de las antitéticas, funciona con la función simétrica $6u(1 - u)$, con un factor cercano a 3.4.
- **Tratar los puntos como independientes al calcular el error.** La varianza se estima estrato por estrato y se combina con la fórmula estratificada.
- **Fijar los puntos en el centro de cada estrato.** Sin el componente aleatorio dentro de cada estrato el estimador queda sesgado y no se puede medir su error.

:::figura[Error común: solo para funciones monótonas. Con la función simétrica 6u(1 - u) y 4 estratos, la varianza baja unas 3.4 veces, donde las antitéticas la duplicaban.]{componente="SimulationLab"}
```yaml
modo: estratificado
integrando: simetrica
evaluaciones: 20
estratos: 4
replicas: 300
```
:::

## Conexiones

Aplica a la [[estimacion-de-probabilidades-por-simulacion-monte-carlo|estimación por Monte Carlo]] la idea del [[muestreo-estratificado]] de las encuestas, y su ganancia se explica con la [[ley-de-la-varianza-total]]. Las [[secuencias-de-baja-discrepancia-cuasi-monte-carlo]] la llevan al extremo, y las [[variables-antiteticas]] y las [[variables-de-control]] son técnicas complementarias.

## Formulario

:::formula[Estimador estratificado]
$$
\hat\theta_{\text{est}} = \frac{1}{K}\sum_{k=1}^{K}\frac{1}{m}\sum_{j=1}^{m} f\Big(\frac{k - 1 + U_{kj}}{K}\Big)
$$

- $K$: número de estratos; $m$: puntos por estrato.
- $U_{kj}$: uniformes en $(0, 1)$.
- $f$: función que se integra.
:::

:::formula[Varianza]
$$
\operatorname{Var}(\hat\theta_{\text{est}}) = \frac{1}{K^2 m}\sum_{k=1}^{K}\sigma_k^2
$$

- $\sigma_k^2$: varianza de $f$ dentro del estrato $k$.
- $K$, $m$: estratos y puntos por estrato.
:::

:::formula[Comparación con el estimador simple]
$$
\frac{\sigma^2}{n} - \operatorname{Var}(\hat\theta_{\text{est}}) = \frac{1}{nK}\sum_{k=1}^{K}(\theta_k - \theta)^2 \ge 0
$$

- $\sigma^2$: varianza de $f(U)$; $n = Km$: evaluaciones.
- $\theta_k$: media de $f$ en el estrato $k$; $\theta$: media global.
:::

:::formula[Asignación de Neyman]
$$
m_k \propto \sigma_k
$$

- $m_k$: puntos en el estrato $k$.
- $\sigma_k$: desviación estándar de $f$ en ese estrato.
:::

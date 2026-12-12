---
id: proceso-de-poisson-compuesto
titulo: Proceso de Poisson compuesto
titulo_en: Compound Poisson process
alias:
  - suma aleatoria de Poisson
  - modelo colectivo de riesgo
modulo: 10
submodulo: '10.4'
orden: 5
nivel: intermedio
prerrequisitos:
  - proceso-de-poisson
  - varianza
etiquetas:
  - proceso de Poisson
  - sumas aleatorias
  - seguros
  - saltos
resumen: >
  Proceso S(t) que suma saltos aleatorios independientes Yᵢ en los instantes de un proceso de Poisson.
  Su media es λt E[Y] y su varianza λt E[Y²].
formula: 'S(t) = \sum_{i=1}^{N(t)} Y_i, \qquad \mathbb{E}[S(t)] = \lambda t\,\mathbb{E}[Y], \quad \operatorname{Var}(S(t)) = \lambda t\,\mathbb{E}[Y^2]'
visualizacion:
  componente: PointProcessTimeline
  parametros:
    modo: compuesto
    tasa: 1
    salto: exponencial
    media: 2
    horizonte: 10
    corridas: 200
referencias:
  - clave: ross-procesos
  - clave: karlin-taylor
publicado: true
---

## Intuición

Una aseguradora recibe reclamaciones en instantes aleatorios y cada reclamación tiene un monto distinto. Lo que le importa no es cuántas reclamaciones llegan, sino cuánto dinero suman. El total pagado hasta el día $t$ es una suma con un número aleatorio de términos, cada uno aleatorio también.

El proceso de Poisson compuesto modela exactamente eso: las reclamaciones llegan según un proceso de Poisson y cada una aporta un salto de tamaño aleatorio, independiente de los demás y del momento en que llega. La trayectoria es una escalera con escalones de altura variable.

Su media es fácil de adivinar: número esperado de reclamaciones por monto promedio. Su varianza es menos obvia: depende del segundo momento de los montos, no solo de su varianza, porque la incertidumbre viene de dos fuentes, cuántas reclamaciones llegan y cuánto vale cada una. Por eso unos pocos montos muy grandes pueden dominar el riesgo.

## Definición

:::definicion[Proceso de Poisson compuesto]
Sean $\{N(t)\}$ un proceso de Poisson con tasa $\lambda$ y $Y_1, Y_2, \dots$ variables independientes e idénticamente distribuidas, independientes de $N$. El proceso
$$
S(t) = \sum_{i=1}^{N(t)} Y_i
$$
(con $S(t) = 0$ si $N(t) = 0$) es un proceso de Poisson compuesto.
:::

Por la ley de la esperanza total y la de la varianza total,
$$
\mathbb{E}[S(t)] = \lambda t\,\mathbb{E}[Y], \qquad \operatorname{Var}(S(t)) = \lambda t\,\mathbb{E}[Y^2].
$$

:::nota[Qué significa cada símbolo]
- $S(t)$: suma acumulada de saltos hasta $t$.
- $N(t)$: número de saltos hasta $t$.
- $\lambda$: tasa de llegadas.
- $Y_i$: tamaño del salto $i$.
- $Y$: variable con la ley común de los saltos.
- $\mathbb{E}[Y]$: monto medio; $\mathbb{E}[Y^2]$: segundo momento, igual a $\operatorname{Var}(Y) + \mathbb{E}[Y]^2$.
:::

## Cómo usar la visualización

Cada llegada produce un salto en la escalera $S(t)$, con altura igual al tamaño del salto. Se repiten muchas corridas, y el histograma de $S(T)$ al final se compara con una curva normal con la media $\lambda T\,\mathbb{E}[Y]$ y la varianza $\lambda T\,\mathbb{E}[Y^2]$ exactas.

Los controles fijan la tasa, la ley de los saltos (exponencial, constante, uniforme o normal, que admite saltos negativos) y su media.

Experimentos sugeridos:

- Compara saltos constantes con saltos exponenciales de la misma media: la media de $S(T)$ es igual, pero con saltos exponenciales el histograma es el doble de ancho en varianza.
- Elige saltos normales con media positiva y observa trayectorias que suben y bajan.

## Ejemplo

Una aseguradora recibe en promedio $\lambda = 2$ reclamaciones por día, con montos exponenciales de media 3 mil pesos. Para $t = 10$ días:

1. Número esperado de reclamaciones: $\lambda t = 20$.
2. Pago esperado: $\mathbb{E}[S(10)] = 20 \cdot 3 = 60$ mil pesos.
3. Para la exponencial, $\mathbb{E}[Y^2] = 2 \cdot 3^2 = 18$, así que $\operatorname{Var}(S(10)) = 20 \cdot 18 = 360$ y la desviación es $\sqrt{360} = 19.0$ mil pesos.
4. Si todos los montos fueran exactamente de 3 mil, la varianza sería $20 \cdot 9 = 180$: la variabilidad de los montos duplica la varianza.
5. Una reserva de $60 + 2 \cdot 19 = 98$ mil pesos cubre el pago de 10 días con probabilidad cercana a 98 %, según la aproximación normal.

:::figura[El ejemplo de la aseguradora: 2 reclamaciones por día con montos exponenciales de media 3 mil; S(10) tiene media 60 y desviación 19.]{componente="PointProcessTimeline"}
```yaml
modo: compuesto
tasa: 2
salto: exponencial
media: 3
horizonte: 10
corridas: 300
```
:::

## Propiedades

- **Incrementos independientes y estacionarios.** $S(t + s) - S(s)$ tiene la ley de $S(t)$ y es independiente del pasado.
- **Momentos.** $\mathbb{E}[S(t)] = \lambda t\,\mathbb{E}[Y]$ y $\operatorname{Var}(S(t)) = \lambda t\,\mathbb{E}[Y^2]$.
- **Función generadora.** $\mathbb{E}[e^{uS(t)}] = \exp\big(\lambda t\,(M_Y(u) - 1)\big)$, con $M_Y$ la generadora de momentos de los saltos.
- **Aproximación normal.** Para $\lambda t$ grande, $S(t)$ es aproximadamente normal.
- **Saltos constantes.** Si $Y \equiv c$, $S(t) = c\,N(t)$ es un proceso de Poisson escalado.

:::figura[Propiedad de los saltos constantes: con montos fijos de 3, la suma es 3 veces un conteo de Poisson y su varianza es la mitad que con montos exponenciales.]{componente="PointProcessTimeline"}
```yaml
modo: compuesto
tasa: 2
salto: constante
media: 3
horizonte: 10
corridas: 300
```
:::

:::figura[Caso con saltos de ambos signos: en el precio de un activo con 3 noticias por día y efectos normales de media 0.5, la trayectoria sube y baja.]{componente="PointProcessTimeline"}
```yaml
modo: compuesto
tasa: 3
salto: normal
media: 0.5
horizonte: 10
corridas: 300
```
:::

## Errores comunes

- **Usar la varianza de los saltos en lugar del segundo momento.** $\operatorname{Var}(S(t)) = \lambda t\,\mathbb{E}[Y^2]$, no $\lambda t\,\operatorname{Var}(Y)$.
- **Tratar el número de saltos como fijo.** Con $N(t)$ aleatorio aparece un término adicional de variabilidad.
- **Aplicar la aproximación normal con pocos saltos.** Con $\lambda t$ pequeño y saltos asimétricos, $S(t)$ tiene un pico en 0 y una cola larga.

:::figura[Error común: aproximación normal con pocos saltos. Con 0.5 llegadas por unidad de tiempo durante 4 unidades, el histograma tiene un pico en 0 y no se parece a la normal.]{componente="PointProcessTimeline"}
```yaml
modo: compuesto
tasa: 0.5
salto: exponencial
media: 3
horizonte: 4
corridas: 400
```
:::

## Conexiones

Suma saltos en los instantes de un [[proceso-de-poisson]]; sus momentos se obtienen con la [[esperanza-matematica]] y la [[varianza]] condicionando en el número de saltos. Su generadora usa la [[funcion-generadora-de-momentos]] de los saltos, y la aproximación normal es una forma del [[teorema-central-del-limite]].

## Formulario

:::formula[Proceso compuesto]
$$
S(t) = \sum_{i=1}^{N(t)} Y_i
$$

- $S(t)$: suma acumulada de los saltos hasta $t$.
- $N(t)$: número de saltos hasta $t$, un proceso de Poisson.
- $Y_i$: tamaño del salto $i$, independiente y con la misma ley que $Y$.
- $i$: índice del salto.
:::

:::formula[Media]
$$
\mathbb{E}[S(t)] = \lambda t\,\mathbb{E}[Y]
$$

- $\mathbb{E}[S(t)]$: valor esperado de la suma hasta $t$.
- $\lambda$: tasa de llegadas; $t$: tiempo.
- $\mathbb{E}[Y]$: media de los saltos.
:::

:::formula[Varianza]
$$
\operatorname{Var}(S(t)) = \lambda t\,\mathbb{E}[Y^2] = \lambda t\big(\operatorname{Var}(Y) + \mathbb{E}[Y]^2\big)
$$

- $\operatorname{Var}(S(t))$: varianza de la suma hasta $t$.
- $\lambda$: tasa; $t$: tiempo.
- $\mathbb{E}[Y^2]$: segundo momento de los saltos.
- $\operatorname{Var}(Y)$: varianza de los saltos; $\mathbb{E}[Y]$: su media.
:::

:::formula[Generadora de momentos]
$$
\mathbb{E}\big[e^{uS(t)}\big] = \exp\big(\lambda t\,(M_Y(u) - 1)\big)
$$

- $u$: argumento de la generadora.
- $S(t)$: suma hasta $t$.
- $\lambda$: tasa; $t$: tiempo.
- $M_Y(u) = \mathbb{E}[e^{uY}]$: generadora de momentos de los saltos.
- $\exp$: función exponencial.
:::

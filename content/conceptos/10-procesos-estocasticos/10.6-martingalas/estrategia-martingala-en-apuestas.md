---
id: estrategia-martingala-en-apuestas
titulo: Estrategia martingala en apuestas y su fracaso
titulo_en: Martingale betting system
alias:
  - estrategia de doblar la apuesta
  - sistema martingala
  - doblar tras perder
modulo: 10
submodulo: '10.6'
orden: 8
nivel: avanzado
prerrequisitos:
  - teorema-de-paro-opcional
etiquetas:
  - martingalas
  - apuestas
  - ruina del jugador
  - tiempos de paro
resumen: >
  Estrategia que dobla la apuesta después de cada pérdida para recuperar todo con la primera ganancia.
  Gana poco casi siempre, pero una racha de pérdidas consume el capital y la ganancia esperada no es positiva.
formula: '\mathbb{E}[G_n] = (2p - 1)\,\mathbb{E}\Big[\sum_{k=1}^{n} H_k\Big]'
visualizacion:
  componente: MartingaleLab
  parametros:
    modo: doblar
    capital: 100
    apuestaBase: 1
    limite: 0
    p: 0.5
    rondas: 50
    jugadores: 200
    semilla: 1
referencias:
  - clave: durrett
  - clave: ross-probabilidad
publicado: true
---

## Intuición

Un apostador juega al rojo en la ruleta con la siguiente regla: apuesta un peso; si pierde, dobla la apuesta; en cuanto gana, vuelve a apostar un peso. Si pierde 1, 2 y 4 y luego gana 8, recupera los 7 perdidos y gana uno más. Cada vez que termina una racha de pérdidas, el saldo de esa racha es exactamente $+1$. Parece un método infalible.

La falla aparece en las rachas largas. Diez pérdidas seguidas cuestan $1 + 2 + \dots + 512 = 1023$ pesos, y la undécima apuesta debería ser de 1024. Ningún capital es infinito y las mesas tienen un límite. La estrategia cambia muchas ganancias pequeñas por una pérdida grande poco probable, y las dos se compensan exactamente.

El resultado de la simulación es característico: en 50 rondas, cerca de tres de cada cuatro jugadores terminan un poco arriba de su capital inicial, y una minoría termina sin nada. El promedio de todos es cero en un juego justo y negativo en la ruleta, como lo exige el teorema de paro opcional.

## Definición

:::definicion[Estrategia de doblar la apuesta]
Con apuesta base $h$, la apuesta de la ronda $k$ es $H_k = h\,2^{L_{k-1}}$, donde $L_{k-1}$ es el número de pérdidas consecutivas al terminar la ronda $k - 1$. Cada apuesta gana $H_k$ con probabilidad $p$ y pierde $H_k$ con probabilidad $1 - p$. En la práctica la apuesta se limita por el capital disponible $C_{k-1}$ y por el límite de la mesa $\ell$: $H_k = \min(h\,2^{L_{k-1}}, \ell, C_{k-1})$.
:::

Como $H_k$ se decide con la información de las rondas anteriores, la ganancia $G_n = \sum_{k=1}^{n} H_k D_k$ es una transformada de martingala, con $D_k = \pm 1$. Por el teorema de paro opcional, con apuestas acotadas:
$$
\mathbb{E}[G_n] = (2p - 1)\,\mathbb{E}\Big[\sum_{k=1}^{n} H_k\Big].
$$
Con $p = 1/2$ la ganancia esperada es cero; con $p < 1/2$ es negativa y proporcional al total apostado.

:::nota[Qué significa cada símbolo]
- $h$: apuesta base.
- $H_k$: monto apostado en la ronda $k$.
- $L_{k-1}$: pérdidas consecutivas antes de la ronda $k$.
- $p$: probabilidad de ganar cada apuesta; en el rojo de la ruleta americana, $18/38$.
- $C_{k-1}$: capital disponible antes de la ronda $k$.
- $\ell$: límite de la mesa.
- $D_k$: resultado de la ronda $k$, $+1$ si gana y $-1$ si pierde.
- $G_n$: ganancia acumulada después de $n$ rondas.
- $\sum_{k=1}^{n} H_k$: total apostado.
:::

## Cómo usar la visualización

Cada línea es el capital de un jugador que dobla tras cada pérdida; en verde, los que van arriba del capital inicial, en rojo, los que van abajo. La línea discontinua es el capital inicial y a la derecha se acumula el histograma de las ganancias. El panel muestra cuántos van ganando, la ganancia media de los que ganan y la pérdida media de los que pierden, la ganancia media de todos, la ganancia esperada $(2p - 1)$ por el total apostado, los jugadores sin dinero y la mayor apuesta.

Se controlan el capital inicial, el límite de la mesa, la probabilidad de ganar, las rondas y los jugadores.

Experimentos sugeridos:

- Con $p = 0.5$ y 50 rondas, observa que cerca del 77 % termina arriba, cerca de uno de cada cinco se arruina y la ganancia media queda cerca de 0.
- Aumenta las rondas a 200 y observa que los arruinados se vuelven casi la mitad.
- Pon un límite de mesa de 32 y observa que una racha de pérdidas ya no se puede recuperar.
- Baja $p$ a 0.47 y verifica que la ganancia media se vuelve claramente negativa.

## Ejemplo

Un jugador con capital de 63 pesos aplica la estrategia con apuesta base de 1 peso en un juego justo, $p = 1/2$.

1. Seis pérdidas seguidas cuestan $1 + 2 + 4 + 8 + 16 + 32 = 63$ pesos: todo su capital.
2. Un ciclo termina con una ganancia antes de seis pérdidas, con probabilidad $1 - (1/2)^6 = 63/64$, y deja $+1$ peso.
3. Con probabilidad $1/64$ el ciclo termina con seis pérdidas y deja $-63$ pesos.
4. Ganancia esperada por ciclo: $\frac{63}{64}(1) + \frac{1}{64}(-63) = 0$.
5. La probabilidad de al menos una racha de 6 pérdidas es 0.31 en 50 rondas y 0.80 en 200: en un horizonte largo, la ruina es lo más probable aunque cada ciclo individual casi siempre gane.

:::figura[El ejemplo con 63 pesos y 50 rondas: dos de cada tres jugadores suben despacio un peso por ciclo, pero una racha de seis pérdidas deja a cerca de uno de cada cinco sin dinero, y la ganancia media queda cerca de 0.]{componente="MartingaleLab"}
```yaml
modo: doblar
capital: 63
apuestaBase: 1
limite: 0
p: 0.5
rondas: 50
jugadores: 300
semilla: 2
```
:::

## Propiedades

- **Ganancia esperada nula o negativa.** Con apuestas acotadas, $\mathbb{E}[G_n] = (2p - 1)\,\mathbb{E}[\sum H_k]$, que nunca es positiva si $p \le 1/2$.
- **Distribución muy asimétrica.** La ganancia toma valores pequeños positivos con probabilidad alta y valores grandes negativos con probabilidad baja.
- **Límite de mesa.** Con un límite $\ell$, después de $\log_2(\ell/h) + 1$ pérdidas seguidas la estrategia ya no puede recuperar lo perdido con una sola ganancia.
- **Capital infinito.** Solo con capital y tiempo ilimitados la ganancia es $+1$ casi seguramente, pero el capital que se necesita tiene esperanza infinita, lo que viola las condiciones del paro opcional.

:::figura[Propiedad del límite de mesa: con límite de 32, después de seis pérdidas seguidas la apuesta ya no se puede doblar y las rachas dejan pérdidas que no se recuperan.]{componente="MartingaleLab"}
```yaml
modo: doblar
capital: 500
apuestaBase: 1
limite: 32
p: 0.5
rondas: 200
jugadores: 300
```
:::

## Errores comunes

- **Confundir la probabilidad de ganar con la ganancia esperada.** Que tres de cada cuatro jugadores terminen arriba no hace favorable la estrategia: las pérdidas de la minoría compensan exactamente las ganancias.
- **Creer que una racha de pérdidas hace más probable ganar.** Los giros son independientes; después de cinco rojos la probabilidad de negro sigue siendo la misma. Es la falacia del jugador.
- **Ignorar la desventaja de la casa.** En la ruleta americana $2p - 1 = -0.0526$, y doblar aumenta el total apostado, así que aumenta la pérdida esperada.

:::figura[Error común: ignorar la desventaja de la casa. Con p = 0.4737, la probabilidad del rojo, la ganancia media de los jugadores es claramente negativa.]{componente="MartingaleLab"}
```yaml
modo: doblar
capital: 100
apuestaBase: 1
limite: 0
p: 0.4737
rondas: 200
jugadores: 300
```
:::

## Conexiones

Es el ejemplo clásico de por qué el [[teorema-de-paro-opcional]] necesita condiciones: la regla "parar al primer éxito" con apuestas sin límite parece ganar siempre. La ganancia es una transformada de [[martingala]], y en la ruleta una [[submartingalas-y-supermartingalas|supermartingala]]. La probabilidad de arruinarse es una versión de la [[ruina-del-jugador-como-proceso|ruina del jugador]] y del [[problema-de-la-ruina-del-jugador]], y la longitud de las rachas de pérdidas se relaciona con el [[tiempo-de-primera-llegada]].

## Formulario

:::formula[Apuesta de la estrategia]
$$
H_k = \min\big(h\,2^{L_{k-1}},\ \ell,\ C_{k-1}\big)
$$

- $H_k$: apuesta de la ronda $k$.
- $h$: apuesta base.
- $L_{k-1}$: pérdidas consecutivas antes de la ronda $k$.
- $\ell$: límite de la mesa.
- $C_{k-1}$: capital disponible.
:::

:::formula[Ganancia como transformada de martingala]
$$
G_n = \sum_{k=1}^{n} H_k D_k
$$

- $G_n$: ganancia acumulada después de $n$ rondas.
- $H_k$: apuesta de la ronda $k$.
- $D_k$: resultado de la ronda $k$, $+1$ o $-1$.
:::

:::formula[Ganancia esperada]
$$
\mathbb{E}[G_n] = (2p - 1)\,\mathbb{E}\Big[\sum_{k=1}^{n} H_k\Big]
$$

- $p$: probabilidad de ganar cada apuesta.
- $2p - 1$: ganancia esperada por peso apostado.
- $\sum_{k=1}^{n} H_k$: total apostado en $n$ rondas.
:::

:::formula[Costo de una racha de pérdidas]
$$
h\,(1 + 2 + \dots + 2^{m-1}) = h\,(2^m - 1)
$$

- $h$: apuesta base.
- $m$: número de pérdidas consecutivas.
- $2^m - 1$: múltiplo de la apuesta base perdido en la racha.
:::

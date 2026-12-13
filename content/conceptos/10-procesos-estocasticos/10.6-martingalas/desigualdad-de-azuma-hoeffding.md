---
id: desigualdad-de-azuma-hoeffding
titulo: Desigualdad de Azuma-Hoeffding
titulo_en: Azuma-Hoeffding inequality
alias:
  - desigualdad de Azuma
  - concentración de martingalas
  - diferencias acotadas
modulo: 10
submodulo: '10.6'
orden: 7
nivel: avanzado
prerrequisitos:
  - martingala
  - desigualdad-de-hoeffding
etiquetas:
  - martingalas
  - concentración
  - desigualdades
  - colas exponenciales
resumen: >
  Si los incrementos de una martingala están acotados por constantes c_k, la probabilidad de que se
  aleje t de su inicio decae como exp(-t^2 / (2 suma de c_k^2)), aunque los incrementos sean dependientes.
formula: 'P(|M_n - M_0| \ge t) \le 2\exp\!\Big(-\frac{t^2}{2\sum_{k=1}^{n} c_k^2}\Big)'
visualizacion:
  componente: MartingaleLab
  parametros:
    modo: azuma
    juego: volado
    t: 20
    pasos: 100
    trayectorias: 500
referencias:
  - clave: durrett
  - clave: wasserman
publicado: true
---

## Intuición

La desigualdad de Hoeffding dice que una suma de variables independientes y acotadas rara vez se aleja mucho de su media: la probabilidad cae exponencialmente con el cuadrado de la distancia. Muchas cantidades de interés no son sumas independientes: la ganancia de un jugador que ajusta su apuesta según el resultado anterior, el número de colores que necesita un grafo aleatorio, el tiempo de un recorrido por una red con aristas al azar.

La desigualdad de Azuma-Hoeffding extiende la misma cota a martingalas. Basta que cada incremento esté acotado por una constante que se conoce de antemano. Las ganancias pueden depender de toda la historia; lo único que importa es que nadie apueste más de lo permitido en cada ronda. Así, un jugador que apuesta un peso o medio peso según el resultado anterior tiene la misma garantía de concentración que uno que siempre apuesta un peso.

Con 100 rondas de apuestas de un peso, la cota dice que alejarse 30 pesos o más ocurre con probabilidad menor a 0.023. El valor exacto para volados independientes es mucho menor, 0.0035, pero la cota vale para cualquier martingala con esos incrementos.

## Definición

:::teorema[Desigualdad de Azuma-Hoeffding]
Sea $(M_n)$ una martingala con $|M_k - M_{k-1}| \le c_k$ casi seguramente para cada $k$, con $c_k$ constantes. Para todo $t > 0$,
$$
P(M_n - M_0 \ge t) \le \exp\!\Big(-\frac{t^2}{2\sum_{k=1}^{n} c_k^2}\Big),
$$
y la versión de dos lados es
$$
P(|M_n - M_0| \ge t) \le 2\exp\!\Big(-\frac{t^2}{2\sum_{k=1}^{n} c_k^2}\Big).
$$
:::

La demostración acota la función generadora de momentos de cada incremento condicional por el lema de Hoeffding, $\mathbb{E}[e^{sD_k} \mid \mathcal{F}_{k-1}] \le e^{s^2 c_k^2/2}$, multiplica las cotas usando la propiedad de la torre y aplica la desigualdad de Markov a $e^{s(M_n - M_0)}$.

:::nota[Qué significa cada símbolo]
- $M_n$: martingala en el tiempo $n$; $M_0$ es su valor inicial.
- $c_k$: cota del tamaño del incremento $k$, conocida de antemano.
- $D_k = M_k - M_{k-1}$: incremento $k$.
- $t$: distancia al valor inicial que se quiere acotar, positiva.
- $\sum_{k=1}^{n} c_k^2$: suma de los cuadrados de las cotas, que hace el papel de la varianza.
- $s$: parámetro auxiliar de la función generadora en la demostración.
- $\mathcal{F}_{k-1}$: información antes del incremento $k$.
:::

## Cómo usar la visualización

Se simulan martingalas con incrementos acotados por 1. Las trayectorias que en el tiempo actual están fuera de la franja $\pm t$ cambian de color. Una gráfica lateral compara, para cada umbral, la fracción simulada con $|M_n| \ge t$ y la cota de Azuma-Hoeffding. El panel muestra la suma de $c_k^2$, la fracción simulada y la cota.

El selector elige la martingala: volados de un peso, incrementos uniformes en $[-1, 1]$, o una apuesta variable que vale medio peso después de ganar y un peso después de perder. También se controlan el umbral, los pasos y las trayectorias.

Experimentos sugeridos:

- Con volados, $t = 20$ y 100 pasos, verifica que la fracción simulada se acerca a 0.057 y la cota es 0.271.
- Cambia a incrementos uniformes y observa que la cota no cambia, pero la cola simulada se reduce porque los incrementos son más chicos en promedio.
- Cambia a la apuesta variable y observa que la cota sigue valiendo aunque los incrementos dependan del resultado anterior.

## Ejemplo

Un jugador apuesta un peso en cada uno de $n = 100$ volados justos. Sea $M_n$ su ganancia, con $M_0 = 0$ y $c_k = 1$.

1. Suma de cuadrados: $\sum_{k=1}^{100} c_k^2 = 100$.
2. Cota con $t = 20$: $2\exp(-400/200) = 2e^{-2} = 0.271$.
3. Valor exacto con la distribución binomial: $P(|M_{100}| \ge 20) = 0.057$.
4. Cota con $t = 30$: $2\exp(-900/200) = 2e^{-4.5} = 0.022$, contra el valor exacto $0.0035$.
5. Para que la cota baje de 0.05 se necesita $t \ge \sqrt{2 \cdot 100 \cdot \log 40} = 27.2$ pesos.

:::figura[El ejemplo con volados, t = 20 y 100 pasos: la fracción de trayectorias fuera de ±20 se acerca a 0.057, por debajo de la cota 0.271.]{componente="MartingaleLab"}
```yaml
modo: azuma
juego: volado
t: 20
pasos: 100
trayectorias: 1000
```
:::

## Propiedades

- **Incrementos dependientes.** No se requiere independencia: basta la propiedad de martingala y las cotas $c_k$.
- **Escala $\sqrt{n}$.** Con $c_k = c$, las desviaciones típicas son del orden de $c\sqrt{n}$; la cota depende solo de $t/(c\sqrt{n})$.
- **Desigualdad de McDiarmid.** Si $f(Y_1, \dots, Y_N)$ cambia a lo más $c_k$ al cambiar $Y_k$, la martingala de Doob de $f$ tiene incrementos acotados por $c_k$ y Azuma da la concentración de $f$ alrededor de su media.
- **Caso independiente.** Con incrementos independientes en $[-c_k, c_k]$ recupera exactamente la desigualdad de Hoeffding, $\exp\big(-2t^2/\sum (2c_k)^2\big)$.

:::figura[Propiedad de incrementos dependientes: con la apuesta variable, cada incremento depende del resultado anterior y la cola simulada sigue por debajo de la cota.]{componente="MartingaleLab"}
```yaml
modo: azuma
juego: apuesta-variable
t: 20
pasos: 100
trayectorias: 1000
```
:::

## Errores comunes

- **Usar cotas aleatorias.** Las $c_k$ deben ser constantes conocidas de antemano; si el jugador puede apostar cualquier fracción de su capital, los incrementos no tienen una cota fija y la desigualdad no aplica.
- **Tomar la cota como aproximación.** Con $t = 30$ la cota es 0.022 y la probabilidad exacta, 0.0035: es seis veces mayor. Para incrementos pequeños en promedio, como los uniformes, la distancia es todavía mayor.
- **Olvidar el factor 2 de la versión de dos lados.** La cota $\exp(-t^2/(2\sum c_k^2))$ es para un solo lado.

:::figura[Error común: la cota no es una aproximación. Con incrementos uniformes en [-1, 1] la cota es la misma que para volados, pero la cola simulada es mucho menor.]{componente="MartingaleLab"}
```yaml
modo: azuma
juego: uniforme
t: 20
pasos: 100
trayectorias: 1000
```
:::

## Conexiones

Generaliza la [[desigualdad-de-hoeffding]] de sumas independientes a [[martingala|martingalas]] y, aplicada a la [[martingala-de-doob]], da la [[desigualdad-de-mcdiarmid]]. Su demostración usa la [[desigualdad-de-markov]] sobre una exponencial. Frente a las [[desigualdades-maximales-de-doob]], que solo usan un momento, da colas exponenciales a cambio de pedir incrementos acotados. En la [[caminata-aleatoria-simple]] la cola exacta se calcula con la binomial.

## Formulario

:::formula[Azuma-Hoeffding de un lado]
$$
P(M_n - M_0 \ge t) \le \exp\!\Big(-\frac{t^2}{2\sum_{k=1}^{n} c_k^2}\Big)
$$

- $M_n$: martingala en el tiempo $n$; $M_0$: valor inicial.
- $t$: distancia, positiva.
- $c_k$: cota constante de $|M_k - M_{k-1}|$.
- $n$: número de pasos.
:::

:::formula[Azuma-Hoeffding de dos lados]
$$
P(|M_n - M_0| \ge t) \le 2\exp\!\Big(-\frac{t^2}{2\sum_{k=1}^{n} c_k^2}\Big)
$$

- $|M_n - M_0|$: distancia al valor inicial en cualquier dirección.
- $t$, $c_k$, $n$: como en la versión de un lado.
:::

:::formula[Lema de Hoeffding condicional]
$$
\mathbb{E}[e^{sD_k} \mid \mathcal{F}_{k-1}] \le e^{s^2 c_k^2/2}
$$

- $D_k$: incremento $k$, con media condicional cero y $|D_k| \le c_k$.
- $s$: parámetro real de la función generadora.
- $\mathcal{F}_{k-1}$: información antes del incremento $k$.
:::

:::formula[Umbral para un nivel de confianza]
$$
t = \sqrt{2\sum_{k=1}^{n} c_k^2\,\log(2/\delta)}
$$

- $t$: distancia que se supera con probabilidad a lo más $\delta$.
- $\delta$: probabilidad tolerada, entre 0 y 1.
- $c_k$: cotas de los incrementos.
:::

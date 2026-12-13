---
id: teorema-de-paro-opcional
titulo: Teorema de paro opcional
titulo_en: Optional stopping theorem
alias:
  - teorema de muestreo opcional
  - teorema de paro de Doob
  - optional stopping
modulo: 10
submodulo: '10.6'
orden: 4
nivel: avanzado
prerrequisitos:
  - martingala
  - tiempos-de-paro
etiquetas:
  - martingalas
  - tiempos de paro
  - juego justo
  - ruina del jugador
resumen: >
  Si M es martingala y τ es un tiempo de paro que cumple condiciones de acotamiento, entonces
  E[M_τ] = E[M_0]: ninguna regla de paro razonable convierte un juego justo en favorable.
formula: '\mathbb{E}[M_\tau] = \mathbb{E}[M_0]'
visualizacion:
  componente: MartingaleLab
  parametros:
    modo: paro-opcional
    regla: barreras
    a: 5
    b: 5
    horizonte: 200
    trayectorias: 200
referencias:
  - clave: durrett
  - clave: ross-procesos
  - clave: blitzstein-hwang
publicado: true
---

## Intuición

Un jugador entra a un juego de volados con apuestas de un peso y decide retirarse en cuanto vaya ganando 5 pesos o en cuanto vaya perdiendo 5. Otra jugadora decide retirarse después de exactamente 50 rondas. Un tercero, más ambicioso, se retira en cuanto vaya ganando un peso. ¿Alguna de estas reglas convierte el juego justo en uno favorable?

El teorema de paro opcional dice que no, siempre que la regla dependa solo de lo ya observado (sea un tiempo de paro) y que el juego no pueda durar sin control. La ganancia esperada al momento de retirarse es la misma que al entrar: cero.

El tercer jugador parece burlar el teorema, porque una caminata simétrica alcanza $+1$ con probabilidad uno y él siempre se va ganando. El truco está en que el tiempo que tarda no tiene esperanza finita y, mientras espera, puede acumular pérdidas enormes sin límite. Si su capital o su paciencia tienen un tope, la ganancia esperada vuelve a ser cero. El teorema separa con precisión las reglas que funcionan de las que solo parecen funcionar.

## Definición

:::teorema[Paro opcional]
Sea $(M_n)$ una martingala y $\tau$ un tiempo de paro respecto a la misma filtración. Si se cumple alguna de las condiciones

1. $\tau \le N$ casi seguramente para alguna constante $N$;
2. $|M_{n \wedge \tau}| \le K$ para todo $n$, con $K$ constante, y $P(\tau < \infty) = 1$;
3. $\mathbb{E}[\tau] < \infty$ y los incrementos están acotados: $|M_{n+1} - M_n| \le c$;

entonces $M_\tau$ es integrable y
$$
\mathbb{E}[M_\tau] = \mathbb{E}[M_0].
$$
:::

La idea de la demostración es que el proceso detenido $M_{n \wedge \tau}$ es martingala, de modo que $\mathbb{E}[M_{n \wedge \tau}] = \mathbb{E}[M_0]$ para todo $n$; cada condición permite pasar al límite $n \to \infty$.

:::nota[Qué significa cada símbolo]
- $M_n$: martingala, por ejemplo el capital en un juego justo.
- $\tau$: tiempo de paro, la ronda en la que se decide parar usando solo la información disponible.
- $M_\tau$: valor de la martingala en el momento de parar.
- $n \wedge \tau$: mínimo entre $n$ y $\tau$; $M_{n \wedge \tau}$ es el proceso detenido.
- $N$, $K$, $c$: constantes que acotan el tiempo, el proceso detenido o los incrementos.
- $\mathbb{E}[\tau]$: duración esperada del juego.
:::

## Cómo usar la visualización

Cada línea es una caminata simétrica que parte de 0 y se dibuja solo hasta su tiempo de paro, marcado con un punto. Las líneas que siguen sin detenerse aparecen en gris. A la derecha, un histograma muestra los valores detenidos o actuales. El panel compara el promedio de todos los valores en $\tau \wedge n$, que el teorema mantiene en 0, con el promedio de las detenidas y el de las que siguen.

El selector de regla elige entre parar en un tiempo fijo, parar al tocar las barreras $+a$ o $-b$, y parar al ir ganando un peso. Se controlan las barreras, el tiempo de paro, el horizonte y el número de trayectorias.

Experimentos sugeridos:

- Con barreras $a = b = 5$, verifica que cerca de la mitad se detiene arriba y que el promedio de $M_\tau$ queda cerca de 0.
- Con la regla de ganar uno, observa que casi todas se detienen en $+1$, pero las que siguen cargan pérdidas grandes.
- Alarga el horizonte de la regla de ganar uno y observa que el promedio de todas sigue en 0.

## Ejemplo

Un jugador con apuestas de un peso se retira al ganar $a = 3$ o al perder $b = 7$. Su capital es una caminata simétrica $S_n$ con $S_0 = 0$, y $\tau$ es la primera salida del intervalo $(-7, 3)$.

1. El tiempo de paro tiene esperanza finita y los incrementos están acotados por 1: se cumple la condición 3.
2. Paro opcional: $\mathbb{E}[S_\tau] = 0$. Si $q = P(S_\tau = 3)$, entonces $3q - 7(1 - q) = 0$.
3. Despejando: $q = 7/10 = 0.7$. Se retira ganando el 70 % de las veces, pero cuando pierde, pierde más.
4. Para la duración se usa la martingala $S_n^2 - n$: $\mathbb{E}[S_\tau^2] = \mathbb{E}[\tau]$.
5. $\mathbb{E}[S_\tau^2] = 9 \cdot 0.7 + 49 \cdot 0.3 = 21$, así que $\mathbb{E}[\tau] = 21 = ab$ rondas.

:::figura[El ejemplo con a = 3 y b = 7: cerca del 70 % de las caminatas se detiene arriba, y el promedio de los valores detenidos queda cerca de 0.]{componente="MartingaleLab"}
```yaml
modo: paro-opcional
regla: barreras
a: 3
b: 7
horizonte: 200
trayectorias: 300
```
:::

## Propiedades

- **Tiempos acotados.** Parar en un tiempo fijo, o en el mínimo entre una regla cualquiera y un tiempo fijo, siempre cumple la condición 1.
- **Ruina del jugador.** Con barreras $+a$ y $-b$, $P(S_\tau = a) = b/(a + b)$ y $\mathbb{E}[\tau] = ab$.
- **Proceso detenido.** $M_{n \wedge \tau}$ es martingala para cualquier tiempo de paro, sin condiciones adicionales: la esperanza en cada tiempo fijo $n$ es $\mathbb{E}[M_0]$.
- **Submartingalas.** Con las mismas condiciones, una submartingala cumple $\mathbb{E}[M_\tau] \ge \mathbb{E}[M_0]$ y una supermartingala, $\mathbb{E}[M_\tau] \le \mathbb{E}[M_0]$.

:::figura[Propiedad de tiempos acotados: parando en la ronda 50, el promedio de los capitales en ese momento se queda cerca de 0.]{componente="MartingaleLab"}
```yaml
modo: paro-opcional
regla: tiempo-fijo
tiempo: 50
horizonte: 100
trayectorias: 300
```
:::

## Errores comunes

- **Aplicar el teorema sin revisar las condiciones.** Con $\tau$ igual a la primera vez que la caminata vale $+1$, se tiene $M_\tau = 1$ casi seguramente y $\mathbb{E}[M_\tau] = 1 \ne 0$. El teorema no falla: $\mathbb{E}[\tau] = \infty$ y el proceso detenido no está acotado, así que ninguna condición se cumple.
- **Creer que se puede ganar con esa regla.** En cualquier horizonte finito $n$, el promedio de $M_{\tau \wedge n}$ es 0: las caminatas que ya se detuvieron valen $+1$ y las pocas que siguen compensan con pérdidas grandes.
- **Usar reglas que miran el futuro.** "Parar en el máximo de la trayectoria" no es un tiempo de paro y daría ganancia positiva; el teorema solo aplica a decisiones tomadas con la información disponible.

:::figura[Error común: parar al ir ganando uno. Casi todas las caminatas se detienen en +1, pero el promedio de todas en τ ∧ n sigue en 0 porque las que siguen cargan pérdidas grandes.]{componente="MartingaleLab"}
```yaml
modo: paro-opcional
regla: ganar-uno
horizonte: 500
trayectorias: 300
semilla: 139
```
:::

## Conexiones

Combina la [[martingala]] con los [[tiempos-de-paro]] y resuelve la [[ruina-del-jugador-como-proceso|ruina del jugador]] y el [[tiempo-de-primera-llegada]] de la [[caminata-aleatoria-simple]]. La regla de ganar uno funciona solo porque la caminata simétrica es recurrente, como se ve en [[recurrencia-y-transitoriedad]]. Explica el fracaso de la [[estrategia-martingala-en-apuestas]] y se usa en la demostración de las [[desigualdades-maximales-de-doob]].

## Formulario

:::formula[Paro opcional]
$$
\mathbb{E}[M_\tau] = \mathbb{E}[M_0]
$$

- $M_\tau$: valor de la martingala en el tiempo de paro $\tau$.
- $M_0$: valor inicial.
- Condiciones: $\tau \le N$, o $|M_{n \wedge \tau}| \le K$ con $\tau$ finito, o $\mathbb{E}[\tau] < \infty$ con incrementos acotados por $c$.
:::

:::formula[Probabilidad de salir por arriba]
$$
P(S_\tau = a) = \frac{b}{a + b}
$$

- $S_\tau$: posición de la caminata simétrica al salir del intervalo.
- $a$: barrera superior; $-b$: barrera inferior.
:::

:::formula[Duración esperada]
$$
\mathbb{E}[\tau] = ab
$$

- $\tau$: primera salida del intervalo $(-b, a)$ de una caminata simétrica que parte de 0.
- $a$, $b$: distancias a las barreras.
:::

:::formula[Martingala cuadrática]
$$
S_n^2 - n
$$

- $S_n$: caminata simétrica con pasos $\pm 1$.
- $n$: número de pasos; restarlo convierte $S_n^2$ en martingala.
:::
